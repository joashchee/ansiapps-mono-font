// Font Browser: model, readers and checks. Reads only this repository's own
// generated outputs (fonts/, data/, provenance/, build/). It never opens another
// font (CLAUDE.md rule one). docs/FONT-BROWSER.md describes the pages.
import Foundation
import CoreText
import CoreGraphics

struct Glyph {
    let cp: Int
    let id: String
    let name: String
    let rows: [UInt8]
    let joiner: Bool
    let source: String
    func px(_ r: Int, _ c: Int) -> Bool { (rows[r] >> UInt8(7 - c)) & 1 == 1 }
    var ink: Int { rows.reduce(0) { $0 + $1.nonzeroBitCount } }
}

func hamming(_ a: Glyph, _ b: Glyph) -> Int { zip(a.rows, b.rows).reduce(0) { $0 + Int(($1.0 ^ $1.1).nonzeroBitCount) } }
func hex4(_ cp: Int) -> String { String(format: "%04X", cp) }

enum Status: String { case pass = "PASS", fail = "FAIL", info = "INFO", skip = "SKIP" }
struct Line { let status: Status; let text: String }
struct Section { let name: String; var lines: [Line] }

final class Repo {
    let root: URL
    var glyphs: [Glyph] = []
    var byCp: [Int: Glyph] = [:]
    var names: [Int: String] = [:]
    init(root: URL) { self.root = root }

    static func find(from start: URL, explicit: String?) -> URL? {
        if let e = explicit { return URL(fileURLWithPath: e) }
        var u = start
        for _ in 0..<8 {
            if FileManager.default.fileExists(atPath: u.appendingPathComponent("fonts/ansiapps-mono.json").path) { return u }
            u = u.deletingLastPathComponent()
        }
        return nil
    }
    func url(_ rel: String) -> URL { root.appendingPathComponent(rel) }

    func load(progress: (String, Double) -> Void) throws {
        progress("reading fonts/ansiapps-mono.json", 0.1)
        let data = try Data(contentsOf: url("fonts/ansiapps-mono.json"))
        guard let obj = try JSONSerialization.jsonObject(with: data) as? [String: Any], let arr = obj["glyphs"] as? [[String: Any]] else { throw NSError(domain: "fb", code: 1, userInfo: [NSLocalizedDescriptionKey: "glyph JSON has no glyphs"]) }
        var gs: [Glyph] = []
        for g in arr {
            guard let cp = g["cp"] as? Int, let hex = g["rows"] as? String else { continue }
            var rows: [UInt8] = []
            var i = hex.startIndex
            while i < hex.endIndex { let j = hex.index(i, offsetBy: 2); rows.append(UInt8(hex[i..<j], radix: 16) ?? 0); i = j }
            gs.append(Glyph(cp: cp, id: g["id"] as? String ?? "", name: g["name"] as? String ?? "", rows: rows, joiner: (g["joiner"] as? Bool) ?? false, source: g["source"] as? String ?? ""))
        }
        glyphs = gs
        for g in gs { byCp[g.cp] = g }
        progress("reading Unicode names", 0.4)
        if let nd = try? Data(contentsOf: url("data/unicode-names.json")), let no = try? JSONSerialization.jsonObject(with: nd) as? [String: Any], let nm = no["names"] as? [String: String] {
            for (k, v) in nm { if let c = Int(k, radix: 16) { names[c] = v } }
        }
        progress("ready", 1.0)
    }
}

// ---- format readers ------------------------------------------------------------
func readBDF(_ url: URL) -> [Int: [UInt8]] {
    guard let s = try? String(contentsOf: url, encoding: .ascii) else { return [:] }
    var out: [Int: [UInt8]] = [:]; var cp = -1; var rows: [UInt8] = []; var bm = false
    for l in s.split(separator: "\n", omittingEmptySubsequences: false) {
        if l.hasPrefix("ENCODING ") { cp = Int(l.dropFirst(9)) ?? -1; rows = [] }
        else if l == "BITMAP" { bm = true }
        else if l == "ENDCHAR" { bm = false; out[cp] = rows }
        else if bm, let v = UInt8(l.trimmingCharacters(in: .whitespaces), radix: 16) { rows.append(v) }
    }
    return out
}
func readPSF2(_ url: URL, order: [Int]) -> [Int: [UInt8]] {
    guard let d = try? Data(contentsOf: url), d.count > 32 else { return [:] }
    func u32(_ o: Int) -> Int { Int(d[o]) | Int(d[o+1]) << 8 | Int(d[o+2]) << 16 | Int(d[o+3]) << 24 }
    let n = u32(16), cs = u32(20), hs = u32(8)
    var out: [Int: [UInt8]] = [:]
    var p = hs + n * cs; var i = 0; var cur: [Int] = []
    var tbl: [[Int]] = []
    while p < d.count && i < n {
        if d[p] == 0xFF { tbl.append(cur); cur = []; i += 1; p += 1 }
        else { let b = d[p]; let len = b < 0x80 ? 1 : b < 0xE0 ? 2 : b < 0xF0 ? 3 : 4
            if let s = String(data: d.subdata(in: p..<min(p+len, d.count)), encoding: .utf8), let u = s.unicodeScalars.first { cur.append(Int(u.value)) }
            p += len }
    }
    for (gi, cps) in tbl.enumerated() { for cp in cps { out[cp] = Array(d[(hs + gi * cs)..<(hs + (gi + 1) * cs)]) } }
    return out
}
func readRust(_ url: URL) -> [Int: [UInt8]] {
    guard let s = try? String(contentsOf: url, encoding: .utf8) else { return [:] }
    var out: [Int: [UInt8]] = [:]
    for l in s.split(separator: "\n") where l.contains("Glyph { cp: 0x") {
        guard let a = l.range(of: "cp: 0x"), let b = l[a.upperBound...].firstIndex(of: ",") else { continue }
        let cp = Int(l[a.upperBound..<b], radix: 16) ?? -1
        guard let r0 = l.range(of: "rows: ["), let r1 = l[r0.upperBound...].firstIndex(of: "]") else { continue }
        out[cp] = l[r0.upperBound..<r1].split(separator: ",").compactMap { UInt8($0.trimmingCharacters(in: .whitespaces).dropFirst(2), radix: 16) }
    }
    return out
}
func readTTFTables(_ url: URL) -> [(String, Int)] {
    guard let d = try? Data(contentsOf: url), d.count > 12 else { return [] }
    let n = Int(d[4]) << 8 | Int(d[5]); var out: [(String, Int)] = []
    for i in 0..<n { let o = 12 + i * 16; let tag = String(bytes: d[o..<o+4], encoding: .isoLatin1) ?? "?"
        let len = Int(d[o+12]) << 24 | Int(d[o+13]) << 16 | Int(d[o+14]) << 8 | Int(d[o+15]); out.append((tag, len)) }
    return out
}
func ttfTable(_ url: URL, _ tag: String) -> Data? {
    guard let d = try? Data(contentsOf: url) else { return nil }
    let n = Int(d[4]) << 8 | Int(d[5])
    for i in 0..<n { let o = 12 + i * 16; if String(bytes: d[o..<o+4], encoding: .isoLatin1) == tag {
        func u(_ k: Int) -> Int { Int(d[k]) << 24 | Int(d[k+1]) << 16 | Int(d[k+2]) << 8 | Int(d[k+3]) }
        return d.subdata(in: u(o+8)..<(u(o+8) + u(o+12))) } }
    return nil
}

// ---- CoreText: draw each glyph from the font file and read the pixels back ----------
func coreTextRows(fontURL: URL, glyphs: [Glyph]) -> [Int: [UInt8]]? {
    guard let descs = CTFontManagerCreateFontDescriptorsFromURL(fontURL as CFURL) as? [CTFontDescriptor], let d = descs.first else { return nil }
    let font = CTFontCreateWithFontDescriptor(d, 16, nil)
    var out: [Int: [UInt8]] = [:]
    let cs = CGColorSpaceCreateDeviceGray()
    for g in glyphs {
        var chars = Array(String(UnicodeScalar(UInt32(g.cp))!).utf16)
        var gl = [CGGlyph](repeating: 0, count: chars.count)
        if !CTFontGetGlyphsForCharacters(font, &chars, &gl, chars.count) || gl[0] == 0 { continue }
        var buf = [UInt8](repeating: 0, count: 8 * 16)
        buf.withUnsafeMutableBytes { raw in
            guard let ctx = CGContext(data: raw.baseAddress, width: 8, height: 16, bitsPerComponent: 8, bytesPerRow: 8, space: cs, bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return }
            ctx.setShouldAntialias(false); ctx.setAllowsAntialiasing(false); ctx.setAllowsFontSmoothing(false); ctx.setShouldSmoothFonts(false)
            ctx.setFillColor(gray: 1, alpha: 1)
            var pos = CGPoint(x: 0, y: 3) // baseline sits 3 rows above the bottom
            CTFontDrawGlyphs(font, gl, &pos, 1, ctx)
        }
        var rows = [UInt8](repeating: 0, count: 16)
        for r in 0..<16 { for c in 0..<8 { if buf[r * 8 + c] > 127 { rows[r] |= UInt8(0x80 >> c) } } } // memory row 0 is the top of the bitmap
        out[g.cp] = rows
    }
    return out
}

// ---- the checks (the same grammar as tools/check.mjs) -----------------------------------
let confusablePairs: [(String, String)] = [("0","O"),("0","Q"),("0","D"),("O","Q"),("O","D"),("Q","D"),("1","l"),("1","I"),("1","|"),("l","I"),("l","|"),("I","|"),("i","l"),("i","j"),("i","!"),("j","!"),("5","S"),("2","Z"),("8","B"),("6","b"),("9","g"),("9","q"),("g","q"),("u","v"),("c","e"),("a","o"),("'","`"),("'","\""),("`","\""),(".",","),(":",";"),(".",":"),(",",";"),("-","_"),("-","="),("(","["),("(","{"),("[","{"),("/","\\"),("b","d"),("b","p"),("d","q"),("p","q")]
let confusableMin = 4

func isJoinerBlock(_ cp: Int) -> Bool { cp >= 0x2500 && cp <= 0x259F }

func runChecks(_ repo: Repo, looked: Set<String>, progress: (String) -> Void) -> [Section] {
    var S: [Section] = []
    let real = repo.glyphs
    // glyphs
    var s = Section(name: "glyphs", lines: [])
    s.lines.append(Line(status: .info, text: "glyph count: \(real.count)"))
    let badDim = real.filter { $0.rows.count != 16 }
    s.lines.append(Line(status: badDim.isEmpty ? .pass : .fail, text: "every glyph is 8 x 16 (\(badDim.count) are not)"))
    let noName = real.filter { $0.name.isEmpty || $0.name.hasPrefix("U+") && repo.names[$0.cp] == nil }
    s.lines.append(Line(status: noName.isEmpty ? .pass : .fail, text: noName.isEmpty ? "every glyph has a name" : "glyphs with no name: \(noName.map { hex4($0.cp) }.joined(separator: " "))"))
    S.append(s)
    // metrics
    progress("metrics")
    s = Section(name: "metrics", lines: [])
    let topBot = real.filter { !$0.joiner && !isJoinerBlock($0.cp) && ($0.rows[0] != 0 || $0.rows[15] != 0) }
    s.lines.append(Line(status: topBot.isEmpty ? .pass : .fail, text: topBot.isEmpty ? "no ink in rows 0 and 15 except joiners" : "ink in row 0 or 15: \(topBot.map { hex4($0.cp) }.joined(separator: " "))"))
    let right = real.filter { !$0.joiner && !isJoinerBlock($0.cp) && $0.rows.contains { $0 & 1 == 1 } }
    s.lines.append(Line(status: right.isEmpty ? .pass : .fail, text: right.isEmpty ? "column 7 is empty except joiners" : "ink in column 7: \(right.map { hex4($0.cp) }.joined(separator: " "))"))
    let ttf = repo.url("fonts/AnsiappsMono-Regular.ttf")
    if let hmtx = ttfTable(ttf, "hmtx") {
        var ok = true; var i = 0
        while i + 3 < hmtx.count { if Int(hmtx[i]) << 8 | Int(hmtx[i+1]) != 512 { ok = false }; i += 4 }
        s.lines.append(Line(status: ok ? .pass : .fail, text: "advance is exactly 512 units (8 pixels) in every glyph"))
    } else { s.lines.append(Line(status: .fail, text: "fonts/AnsiappsMono-Regular.ttf has no hmtx table")) }
    S.append(s)
    // confusables
    progress("confusables")
    s = Section(name: "confusables", lines: [])
    var bad = 0; var worst: (String, String, Int)? = nil
    for (a, b) in confusablePairs {
        guard let ga = repo.byCp[Int(a.unicodeScalars.first!.value)], let gb = repo.byCp[Int(b.unicodeScalars.first!.value)] else { s.lines.append(Line(status: .skip, text: "\(a) \(b): a glyph is not drawn")); continue }
        let d = hamming(ga, gb)
        if worst == nil || d < worst!.2 { worst = (a, b, d) }
        if d < confusableMin { bad += 1; s.lines.append(Line(status: .fail, text: "\"\(a)\" \"\(b)\": \(d) px apart (minimum \(confusableMin))")) }
    }
    if bad == 0, let w = worst { s.lines.append(Line(status: .pass, text: "all pairs at least \(confusableMin) px apart (closest \(w.0) \(w.1): \(w.2) px)")) }
    S.append(s)
    // formats
    progress("formats")
    s = Section(name: "formats", lines: [])
    func compare(_ label: String, _ other: [Int: [UInt8]]?, bmpOnly: Bool = false) {
        guard let o = other, !o.isEmpty else { s.lines.append(Line(status: .skip, text: "\(label): could not be read or opened")); return }
        var diff = 0; var missing = 0
        for g in real where !(bmpOnly && g.cp > 0xFFFF) {
            guard let r = o[g.cp] else { missing += 1; continue }
            if r != g.rows { diff += 1 }
        }
        s.lines.append(Line(status: diff == 0 && missing == 0 ? .pass : .fail, text: "\(label) against the pixel source: \(diff) differing glyphs, \(missing) missing"))
    }
    compare("TrueType through CoreText", coreTextRows(fontURL: ttf, glyphs: real))
    let w2 = coreTextRows(fontURL: repo.url("fonts/AnsiappsMono-Regular.woff2"), glyphs: real)
    if w2 == nil { s.lines.append(Line(status: .skip, text: "WOFF2 through CoreText: CoreText did not open it (untested)")) } else { compare("WOFF2 through CoreText", w2) }
    let w1 = coreTextRows(fontURL: repo.url("fonts/AnsiappsMono-Regular.woff"), glyphs: real)
    if w1 == nil { s.lines.append(Line(status: .skip, text: "WOFF through CoreText: CoreText did not open it (untested)")) } else { compare("WOFF through CoreText", w1) }
    compare("BDF", readBDF(repo.url("fonts/AnsiappsMono-Regular.bdf")))
    compare("PSF", readPSF2(repo.url("fonts/AnsiappsMono-Regular.psf"), order: []))
    compare("Rust table", readRust(repo.url("fonts/ansiapps_mono.rs")))
    s.lines.append(Line(status: .skip, text: "PCF: read back by the Node test only; no Mac reader used here"))
    S.append(s)
    // tables
    progress("tables")
    s = Section(name: "tables", lines: [])
    let tabs = readTTFTables(ttf)
    let expected: Set<String> = ["OS/2", "cmap", "gasp", "glyf", "head", "hhea", "hmtx", "loca", "maxp", "name", "post"]
    let extra = tabs.map { $0.0 }.filter { !expected.contains($0) }
    s.lines.append(Line(status: extra.isEmpty && !tabs.isEmpty ? .pass : .fail, text: "tables: " + tabs.map { "\($0.0) \($0.1)" }.joined(separator: ", ")))
    s.lines.append(Line(status: tabs.contains { $0.0 == "GSUB" || $0.0 == "GPOS" } ? .fail : .pass, text: "no GSUB or GPOS: no ligature or contextual substitution"))
    if let nm = ttfTable(ttf, "name") { let t = String(decoding: nm.filter { $0 != 0 }, as: UTF8.self); s.lines.append(Line(status: t.contains("SIL Open Font License") && t.contains("Reserved Font Name") ? .pass : .fail, text: "name table has the OFL notice and the reserved font name")) }
    S.append(s)
    // coverage
    progress("coverage")
    s = Section(name: "coverage", lines: [])
    func range(_ n: String, _ a: Int, _ b: Int, must: Bool = false) {
        var tot = 0, got = 0
        for cp in a...b where repo.names[cp] != nil { tot += 1; if repo.byCp[cp] != nil { got += 1 } }
        s.lines.append(Line(status: must ? (got == tot ? .pass : .fail) : .info, text: "\(n) U+\(String(a, radix: 16, uppercase: true))-\(String(b, radix: 16, uppercase: true)): \(got)/\(tot)"))
    }
    range("ASCII", 0x20, 0x7E, must: true); range("Latin-1 Supplement", 0xA0, 0xFF); range("Latin Extended-A", 0x100, 0x17F)
    range("Box Drawing", 0x2500, 0x257F, must: true); range("Block Elements", 0x2580, 0x259F, must: true); range("Braille", 0x2800, 0x28FF, must: true)
    range("Geometric Shapes", 0x25A0, 0x25FF); range("Greek and Coptic", 0x370, 0x3FF); range("Cyrillic", 0x400, 0x4FF); range("Arrows", 0x2190, 0x21FF)
    s.lines.append(Line(status: .info, text: "Arabic and Indic scripts are out of scope for a grid font"))
    S.append(s)
    // provenance
    s = Section(name: "provenance", lines: [])
    if let log = try? String(contentsOf: repo.url("provenance/LOG.md"), encoding: .utf8) {
        let rows = log.split(separator: "\n").filter { $0.hasPrefix("|") && !$0.hasPrefix("| Date") && !$0.hasPrefix("|---") }
        for src in Set(real.map { $0.source }).sorted() {
            if let r = rows.first(where: { $0.contains(src) }) {
                let cells = r.split(separator: "|", omittingEmptySubsequences: false).map { $0.trimmingCharacters(in: .whitespaces) }
                let ap = cells.count > 7 ? cells[7] : ""
                s.lines.append(Line(status: ap.isEmpty || ap.lowercased() == "pending" ? .skip : .pass, text: "\(src): entry present; approval: \(ap.isEmpty ? "none" : ap)"))
            } else { s.lines.append(Line(status: .fail, text: "\(src): no provenance entry")) }
        }
    } else { s.lines.append(Line(status: .fail, text: "provenance/LOG.md not found")) }
    S.append(s)
    // similarity
    s = Section(name: "similarity", lines: [])
    if let d = try? Data(contentsOf: repo.url("build/similarity.json")), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let fl = o["flagged"] as? [Any] {
        s.lines.append(Line(status: fl.isEmpty ? .pass : .fail, text: "scan found \(fl.count) glyph(s) flagged and not reviewed"))
    } else { s.lines.append(Line(status: .skip, text: "similarity scan not run (the maintainer runs tools/similarity.mjs)")) }
    S.append(s)
    // looked at
    s = Section(name: "looked at", lines: [])
    for p in ["Text", "Scales", "Colour", "Confusables", "Seams", "Glyphs"] {
        s.lines.append(looked.contains(p) ? Line(status: .info, text: "\(p): looked at by a person this session (a look is not a legibility claim)") : Line(status: .skip, text: "\(p): not looked at"))
    }
    s.lines.append(Line(status: .skip, text: "legibility with real readers: untested"))
    S.append(s)
    return S
}

func formatReport(_ S: [Section]) -> String {
    var out = ["# ansiapps-mono-font Font Browser report", "app: Font Browser (tools/font-browser)", "how: --report or Command-R", "for: the maintainer and Claude", ""]
    var c: [Status: Int] = [:]
    for s in S { out.append("== \(s.name) =="); for l in s.lines { out.append("\(l.status.rawValue) \(l.text)"); c[l.status, default: 0] += 1 }; out.append("") }
    out.append("== summary ==")
    out.append("PASS \(c[.pass] ?? 0)  FAIL \(c[.fail] ?? 0)  INFO \(c[.info] ?? 0)  SKIP \(c[.skip] ?? 0)")
    out.append("end")
    return out.joined(separator: "\n") + "\n"
}
