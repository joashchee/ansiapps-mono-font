// The Portrait page's model (docs/FONT-BROWSER.md, docs/PORTRAIT-PARTS.md): the portrait parts from fonts/portrait-glyphs.json, a recipe (one choice per slot and
// the colours), the assembly into the 4 x 8 grid of the high-mouth layout, the join check from each part's `joins` lists, the colour rule for the hair, and the
// render to 64 x 64 pixels. No other font and no network: it reads this repository's own generated outputs.
import Foundation

struct PPart { let name: String; let cp: Int; let family: String; let kind: String; let alias: Bool; let joins: [String: [String: [String]]] }

final class PortraitData {
    var byName: [String: PPart] = [:]
    var grid: [[[String]]] = []                 // the high layout: rows of cells, each a list of kinds
    var minDeltaE = 20.0
    var jawFill: [String: Bool] = [:]
    var compat: [String] = []                   // the sidecar's compatibility matrix as text lines
    var partCount: Int { byName.count }
    init(repo: Repo) throws {
        let data = try Data(contentsOf: repo.url("fonts/portrait-glyphs.json"))
        guard let o = try JSONSerialization.jsonObject(with: data) as? [String: Any], let ps = o["parts"] as? [[String: Any]], let lay = o["layouts"] as? [String: Any], let high = lay["high"] as? [[Any]] else {
            throw NSError(domain: "fb", code: 2, userInfo: [NSLocalizedDescriptionKey: "fonts/portrait-glyphs.json has no parts or no high layout"]) }
        for p in ps {
            guard let name = p["name"] as? String, let cp = p["codePoint"] as? Int, let fam = p["family"] as? String, let kind = p["kind"] as? String else { continue }
            byName[name] = PPart(name: name, cp: cp, family: fam, kind: kind, alias: (p["alias"] as? Bool) ?? false, joins: (p["joins"] as? [String: [String: [String]]]) ?? [:])
        }
        grid = high.map { row in row.map { cell in (cell as? [String]) ?? [cell as? String ?? ""] } }
        if let cm = o["compatibility"] as? [[String: Any]] { for m in cm { if (m["compared"] as? Bool) == false { continue }; if let a = m["a"] as? String, let b = m["b"] as? String, let d = m["dir"] as? String, let n = m["compatible"] as? Int, let t = m["of"] as? Int, t > 0 { compat.append("\(a) \(d == "h" ? "beside" : "above") \(b): \(n) of \(t) pairs join") } } }
        if let cr = o["colourRules"] as? [String: Any], let hv = cr["hairVsSkin"] as? [String: Any], let m = hv["minDeltaE"] as? Double { minDeltaE = m }
        if let fams = o["families"] as? [String: Any], let hs = fams["hairside"] as? [String: Any], let jf = hs["jawFill"] as? [String: Bool] { jawFill = jf }
    }
    /// Ids of a family's parts: the part names matching a pattern, with the prefix and the suffix cut off, sorted.
    func ids(_ prefix: String, _ suffix: String, exclude: [String] = []) -> [String] {
        byName.keys.filter { $0.hasPrefix(prefix) && $0.hasSuffix(suffix) }.map { String($0.dropFirst(prefix.count).dropLast(suffix.count)) }.filter { id in !exclude.contains { id.contains($0) } }.sorted()
    }
}

// ---- colour -----------------------------------------------------------------------------------------------------------
func labOf(_ c: [Int]) -> (Double, Double, Double) {
    func lin(_ v: Int) -> Double { let s = Double(v) / 255; return s <= 0.04045 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4) }
    let r = lin(c[0]), g = lin(c[1]), b = lin(c[2])
    let x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
    func f(_ t: Double) -> Double { t > 216.0 / 24389.0 ? cbrt(t) : (24389.0 / 27.0 * t + 16) / 116 }
    return (116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z)))
}
func deltaE(_ a: [Int], _ b: [Int]) -> Double { let x = labOf(a), y = labOf(b); return ((x.0 - y.0) * (x.0 - y.0) + (x.1 - y.1) * (x.1 - y.1) + (x.2 - y.2) * (x.2 - y.2)).squareRoot() }
/// The hair colour moved toward black or white (whichever is farther from the skin) in steps until it differs from the skin by at least `min`.
func fixHairColour(_ hair: [Int], skin: [Int], min: Double) -> [Int] {
    if deltaE(hair, skin) >= min { return hair }
    let toward = labOf(skin).0 > 55 ? [0, 0, 0] : [255, 255, 255]
    for k in 1...20 { let c = (0..<3).map { hair[$0] + (toward[$0] - hair[$0]) * k / 20 }; if deltaE(c, skin) >= min { return c } }
    return toward
}
func hexColour(_ h: Int) -> [Int] { [(h >> 16) & 255, (h >> 8) & 255, h & 255] }
func shadeC(_ c: [Int], _ k: Double) -> [Int] { c.map { Int((Double($0) * k).rounded()) } }
func mixC(_ a: [Int], _ b: [Int], _ t: Double) -> [Int] { (0..<3).map { Int((Double(a[$0]) * (1 - t) + Double(b[$0]) * t).rounded()) } }
let portraitSkins = [0xF6D2B0, 0xEBB98E, 0xD79B6E, 0xB77A52, 0x8D5A3A, 0x5E3B28, 0xF2C9C0, 0xC9A27E].map(hexColour)
let portraitHairs = [0x1E1A1A, 0x4A2F20, 0x7A4A22, 0xC9A044, 0xD9D2C8, 0xA63A2A, 0x3C4E7A, 0x6B3F86, 0x2E7D5B, 0x909090].map(hexColour)
let portraitLips: [(String, [Int]?)] = [("line", nil), ("rose", hexColour(0xD06A7A)), ("red", hexColour(0xC23B4B)), ("berry", hexColour(0x9A3050)), ("brown rose", hexColour(0xB05A58))]
let portraitBacks = [0x2B3A55, 0x56706B, 0x7A5A4F, 0x4A4A66, 0x9AB0C4, 0xC8B68A, 0x3C2F3C, 0x6A8F5A].map(hexColour)
let portraitBlush = hexColour(0xE88A8A)

// ---- the recipe ---------------------------------------------------------------------------------------------------------
enum PSlot: Int, CaseIterable {
    case hairTop, hairSide, ear, eye, brow, bridge, nose, mouth, chin, jaw, cheek, mark, skin, hair, lip, back
    var label: String { ["Hair top", "Hair sides", "Ears", "Eyes", "Brows", "Bridge", "Nose", "Mouth", "Chin", "Jaw", "Cheek edge", "Cheek mark", "Skin", "Hair colour", "Lip colour", "Backdrop"][rawValue] }
    var isColour: Bool { rawValue >= PSlot.skin.rawValue }
}
struct Recipe {
    var hairTop = "dome", hairSide = "none", ear = "none", eye = "round", brow = "thin", bridge = "shade_long", nose = "small", mouth = "smile", chin = "round", jaw = "round", cheek = "w4", mark = "none"
    var skin = 2, hair = 1, lip = 2, back = 0
    var fixHair = true, compatOnly = true
    init() {}
    init(compatOnly: Bool, fixHair: Bool) { self.compatOnly = compatOnly; self.fixHair = fixHair }
}

final class Portrait {
    let data: PortraitData
    init(_ d: PortraitData) { data = d }

    // options of a slot, in the order the keys step through
    lazy var options: [PSlot: [String]] = {
        var o: [PSlot: [String]] = [:]
        o[.hairTop] = ["none"] + Array(Set(data.ids("portrait.hair.", ".L").map { String($0.split(separator: "_").first ?? "") })).sorted()
        o[.hairSide] = ["none"] + Array(Set(data.ids("portrait.hairside.", ".L").map { String($0.split(separator: "_").first ?? "") })).sorted()
        o[.ear] = ["none"] + Array(Set(data.ids("portrait.side.", ".L").map { String($0.split(separator: "_").first ?? "") })).sorted()
        let eyes = data.ids("portrait.eye.", ".L")
        o[.eye] = Array(Set(eyes.map { String($0.split(separator: "_").first ?? "") })).sorted()
        o[.brow] = Array(Set(eyes.map { String($0.split(separator: "_").last ?? "") })).sorted()
        o[.bridge] = ["none"] + data.ids("portrait.bridge.", ".L")
        let nm = data.ids("portrait.nosemouth.", ".L")
        o[.nose] = Array(Set(nm.map { String($0.split(separator: "_").first ?? "") })).sorted()
        o[.mouth] = Array(Set(nm.map { String($0.split(separator: "_").last ?? "") })).sorted()
        o[.chin] = ["none"] + data.ids("portrait.chin.", ".L")
        o[.jaw] = Array(Set(data.ids("portrait.jaw.", "_a.L"))).sorted()
        o[.cheek] = data.ids("portrait.cheek.", "_a.L", exclude: ["_eu", "_el"]).sorted()
        o[.mark] = ["none"] + data.ids("portrait.cheek.", "_b.L").sorted()
        o[.skin] = (0..<portraitSkins.count).map(String.init); o[.hair] = (0..<portraitHairs.count).map(String.init)
        o[.lip] = (0..<portraitLips.count).map(String.init); o[.back] = (0..<portraitBacks.count).map(String.init)
        return o
    }()
    func value(_ r: Recipe, _ s: PSlot) -> String {
        switch s {
        case .hairTop: return r.hairTop; case .hairSide: return r.hairSide; case .ear: return r.ear; case .eye: return r.eye; case .brow: return r.brow; case .bridge: return r.bridge
        case .nose: return r.nose; case .mouth: return r.mouth; case .chin: return r.chin; case .jaw: return r.jaw; case .cheek: return r.cheek; case .mark: return r.mark
        case .skin: return String(r.skin); case .hair: return String(r.hair); case .lip: return String(r.lip); case .back: return String(r.back)
        }
    }
    func set(_ r: inout Recipe, _ s: PSlot, _ v: String) {
        switch s {
        case .hairTop: r.hairTop = v; case .hairSide: r.hairSide = v; if v != "none" { r.ear = "none" }; case .ear: r.ear = v; if v != "none" { r.hairSide = "none" }
        case .eye: r.eye = v; case .brow: r.brow = v; case .bridge: r.bridge = v; case .nose: r.nose = v; case .mouth: r.mouth = v; case .chin: r.chin = v; case .jaw: r.jaw = v
        case .cheek: r.cheek = v; case .mark: r.mark = v; case .skin: r.skin = Int(v) ?? 0; case .hair: r.hair = Int(v) ?? 0; case .lip: r.lip = Int(v) ?? 0; case .back: r.back = Int(v) ?? 0
        }
    }
    /// The text shown for a slot's value (colour slots name their swatch).
    func shown(_ r: Recipe, _ s: PSlot) -> String {
        switch s {
        case .skin: return "tone \(r.skin + 1)"; case .hair: return "colour \(r.hair + 1)" + (effectiveHair(r) != portraitHairs[r.hair] ? " (adjusted)" : ""); case .lip: return portraitLips[r.lip].0; case .back: return "colour \(r.back + 1)"
        default: return value(r, s)
        }
    }

    // colours
    func skinC(_ r: Recipe, _ side: String) -> [Int] { side == "L" ? portraitSkins[r.skin] : (0..<3).map { Int((Double(portraitSkins[r.skin][$0]) * [0.8, 0.77, 0.84][$0]).rounded()) } }
    func effectiveHair(_ r: Recipe) -> [Int] { r.fixHair ? fixHairColour(portraitHairs[r.hair], skin: portraitSkins[r.skin], min: data.minDeltaE) : portraitHairs[r.hair] }
    func hairC(_ r: Recipe, _ side: String) -> [Int] { let h = effectiveHair(r); return side == "L" ? h : shadeC(h, 0.8) }
    func hairClose(_ r: Recipe) -> Double { deltaE(portraitHairs[r.hair], portraitSkins[r.skin]) }

    // the assembly: the part in each cell of the 4 x 8 grid, or nil where the cell is blank
    func cells(_ r: Recipe) -> [[PPart?]] {
        func p(_ name: String) -> PPart? { data.byName[name] }
        let ear = r.ear != "none" ? r.ear : nil, hs = r.hairSide != "none" ? r.hairSide : nil
        var g = Array(repeating: Array(repeating: PPart?.none, count: 8), count: 4)
        let top = ["a", "b", "c", "d"]
        for c in 0..<8 { let tier = c < 4 ? top[c] : top[7 - c], side = c < 4 ? "L" : "R"; if r.hairTop != "none" { g[0][c] = p("portrait.hair.\(r.hairTop)_\(tier).\(side)") } }
        for (c, side) in [(0, "L"), (7, "R")] {
            if let hs = hs { g[1][c] = p("portrait.hairside.\(hs)_a.\(side)"); g[2][c] = p("portrait.hairside.\(hs)_b.\(side)"); g[3][c] = p("portrait.hairend.\(hs).\(side)") }
            else if let ear = ear { g[1][c] = p("portrait.side.\(ear)_a.\(side)"); g[2][c] = p("portrait.side.\(ear)_b.\(side)") }
        }
        for (side, cheekA, cheekB, eye, bridge, jaA, jaB, chinC) in [("L", 1, 2, 2, 3, 1, 2, 3), ("R", 6, 5, 5, 4, 6, 5, 4)] {
            let eu = ear != nil ? "\(r.cheek)_eu" : r.cheek, el = ear != nil ? "\(r.cheek)_el" : r.cheek
            g[1][cheekA] = p("portrait.cheek.\(eu)_a.\(side)"); g[2][cheekA] = p("portrait.cheek.\(el)_a.\(side)")
            if r.mark != "none" { g[2][cheekB] = p("portrait.cheek.\(r.mark)_b.\(side)") }
            g[1][eye] = p("portrait.eye.\(r.eye)_\(r.brow).\(side)")
            if r.bridge != "none" { g[1][bridge] = p("portrait.bridge.\(r.bridge).\(side)") }
            g[2][bridge] = p("portrait.nosemouth.\(r.nose)_\(r.mouth).\(side)")
            if r.chin != "none" { g[3][chinC] = p("portrait.chin.\(r.chin).\(side)") }
            g[3][jaA] = p("portrait.jaw.\(r.jaw)_a.\(side)"); g[3][jaB] = p("portrait.jaw.\(r.jaw)_b.\(side)")
        }
        return g
    }
    /// Pairs of touching parts that do not join (from the parts' join lists), as text.
    func conflicts(_ g: [[PPart?]]) -> [String] {
        var out: [String] = []
        let dirs: [(Int, Int, String)] = [(0, 1, "right"), (0, -1, "left"), (1, 0, "bottom"), (-1, 0, "top")]
        for r in 0..<4 { for c in 0..<8 {
            guard let a = g[r][c] else { continue }
            for (dr, dc, name) in dirs {
                let r2 = r + dr, c2 = c + dc; guard r2 >= 0, r2 < 4, c2 >= 0, c2 < 8, let b = g[r2][c2], let table = a.joins[name] else { continue }
                for (key, list) in table where key.split(separator: "/").contains(Substring(b.kind)) { if !list.contains(b.name) { out.append("\(short(a.name)) \(name) \(short(b.name))") } }
            }
        } }
        return out
    }
    func short(_ n: String) -> String { n.replacingOccurrences(of: "portrait.", with: "") }
    func conflicts(_ r: Recipe) -> [String] { conflicts(cells(r)) }

    // stepping and random
    func step(_ r: inout Recipe, _ s: PSlot, _ dir: Int) -> Bool {
        guard let opts = options[s], !opts.isEmpty else { return false }
        let cur = opts.firstIndex(of: value(r, s)) ?? 0, saved = r
        for k in 1...opts.count {
            let i = ((cur + dir * k) % opts.count + opts.count) % opts.count; var t = saved; set(&t, s, opts[i])
            if s.isColour || !r.compatOnly || conflicts(t).isEmpty { r = t; return i != cur }
        }
        r = saved; return false
    }
    func randomise(_ r: inout Recipe, _ rng: inout SplitMix, soft: Bool) {
        for s in PSlot.allCases where !soft || rng.next() % 4 == 0 {
            guard let opts = options[s], !opts.isEmpty else { continue }
            for _ in 0..<40 { var t = r; set(&t, s, opts[Int(rng.next() % UInt64(opts.count))]); if s.isColour || !r.compatOnly || conflicts(t).isEmpty { r = t; break } }
        }
        if r.compatOnly && !conflicts(r).isEmpty { r = Recipe() }
    }

    // the render: 64 x 64 ARGB
    func render(_ r: Recipe) -> [UInt32] {
        let g = cells(r), back = portraitBacks[r.back], hs = r.hairSide != "none" ? r.hairSide : nil
        var px = [UInt32](repeating: 0, count: 64 * 64)
        let lipBase = portraitLips[r.lip].1
        let hairSideLeft = hairC(r, "L")
        _ = hairSideLeft
        for row in 0..<4 { for col in 0..<8 {
            let side = col < 4 ? "L" : "R", skin = skinC(r, side), hairc = hairC(r, side)
            var ink = skin, paper = back
            let part = g[row][col]
            let kind = part?.kind ?? (data.grid[row][col].first ?? "")
            let family = part?.family ?? String(kind.split(separator: ".").first ?? "")
            switch family {
            case "hair": ink = r.hairTop == "bald" ? skin : hairc; paper = back
            case "hairside", "hairend": ink = hairc; paper = back
            case "side": ink = skin; paper = back
            case "cheek":
                if kind.hasSuffix(".a") { ink = skin; paper = hs != nil ? hairc : back }
                else { ink = (r.mark == "blush") ? mixC(portraitBlush, skin, 0.45) : shadeC(skin, 0.78); paper = skin }
            case "eye": ink = shadeC(skin, 0.5); paper = skin
            case "bridge": ink = shadeC(skin, 0.62); paper = skin
            case "nosemouth": ink = lipBase.map { mixC(side == "L" ? $0 : shadeC($0, 0.85), skin, 0.15) } ?? shadeC(skin, 0.5); paper = skin
            case "chin": ink = shadeC(skin, 0.72); paper = skin
            case "jaw": ink = skin; paper = (hs != nil && (data.jawFill[hs!] ?? false)) ? hairc : back
            default: ink = skin; paper = back
            }
            // a blank cell inside the face is skin, one outside is the backdrop
            if part == nil { let inside = ["eye", "bridge", "nosemouth", "chin"].contains(family) || (family == "cheek" && kind.hasSuffix(".b")); paper = inside ? skin : back }
            if part == nil && row == 1 && (col == 0 || col == 7) { paper = back }
            guard let part = part, let glyph = repoGlyph(part.cp) else { for y in 0..<16 { for x in 0..<8 { px[(row * 16 + y) * 64 + col * 8 + x] = argb(paper) } }; continue }
            for y in 0..<16 { for x in 0..<8 { px[(row * 16 + y) * 64 + col * 8 + x] = argb(glyph.px(y, x) ? ink : paper) } }
        } }
        return px
    }
    var glyphLookup: ((Int) -> Glyph?)?
    func repoGlyph(_ cp: Int) -> Glyph? { glyphLookup?(cp) }
}
func argb(_ c: [Int]) -> UInt32 { 0xFF000000 | UInt32(c[0]) << 16 | UInt32(c[1]) << 8 | UInt32(c[2]) }

/// A small seeded generator (the page's random and the self-test's, so a test run is reproducible).
struct SplitMix { var s: UInt64; mutating func next() -> UInt64 { s &+= 0x9E3779B97F4A7C15; var z = s; z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9; z = (z ^ (z >> 27)) &* 0x94D049BB133111EB; return z ^ (z >> 31) } }

/// The report section for the Portrait page: the parts load, every option resolves, the defaults and many random recipes assemble without a conflict, and the hair colour rule holds.
func portraitSection(_ repo: Repo) -> Section {
    var lines: [Line] = []
    func add(_ st: Status, _ t: String) { lines.append(Line(status: st, text: t)) }
    guard let data = try? PortraitData(repo: repo) else { add(.fail, "fonts/portrait-glyphs.json did not load"); return Section(name: "portrait", lines: lines) }
    let P = Portrait(data); P.glyphLookup = { repo.byCp[$0] }
    add(.info, "\(data.partCount) portrait parts from fonts/portrait-glyphs.json; \(data.grid.count) x \(data.grid.first?.count ?? 0) cells in the high layout")
    add(.info, "options: " + PSlot.allCases.filter { !$0.isColour }.map { "\($0.label) \(P.options[$0]?.count ?? 0)" }.joined(separator: ", "))
    var missing: [String] = []; let def = Recipe(), g = P.cells(def)
    for r in 0..<4 { for c in 0..<8 where g[r][c] == nil && !(data.grid[r][c].first ?? "").hasPrefix("side") && !(data.grid[r][c].first ?? "").hasPrefix("neck") && !(def.mark == "none" && (data.grid[r][c].first ?? "") == "cheek.L.b") && !(def.mark == "none" && (data.grid[r][c].first ?? "") == "cheek.R.b") && !(data.grid[r][c].first ?? "").hasPrefix("hair") { missing.append("\(r),\(c)") } }
    add(missing.isEmpty ? .pass : .fail, missing.isEmpty ? "the default recipe fills every cell it should" : "the default recipe has empty cells at \(missing.joined(separator: " "))")
    let dc = P.conflicts(def); add(dc.isEmpty ? .pass : .fail, dc.isEmpty ? "the default recipe has no join conflict" : "the default recipe has conflicts: \(dc.prefix(3).joined(separator: "; "))")
    var rng = SplitMix(s: 20261125), bad = 0, hairBad = 0, firstBad = ""
    for _ in 0..<300 { var r = Recipe(); P.randomise(&r, &rng, soft: false); let c = P.conflicts(r); if !c.isEmpty { bad += 1; if firstBad.isEmpty { firstBad = c[0] } }
        if P.data.minDeltaE > deltaE(P.effectiveHair(r), portraitSkins[r.skin]) + 0.0001 { hairBad += 1 } }
    add(bad == 0 ? .pass : .fail, bad == 0 ? "300 random recipes, joins checked: no conflict" : "\(bad) of 300 random recipes have a conflict, e.g. \(firstBad)")
    add(hairBad == 0 ? .pass : .fail, hairBad == 0 ? "the hair colour rule holds for every random recipe with the adjustment on" : "\(hairBad) random recipes have hair too close to the skin")
    // every step through every non-colour slot from the default stays conflict free
    var stepBad = 0; for s in PSlot.allCases where !s.isColour { var r = Recipe(); for _ in 0..<(P.options[s]?.count ?? 0) { _ = P.step(&r, s, 1); if !P.conflicts(r).isEmpty { stepBad += 1 } } }
    add(stepBad == 0 ? .pass : .fail, stepBad == 0 ? "stepping through every slot keeps the joins" : "\(stepBad) steps made a conflict")
    // the join data is self-consistent: every name a list mentions is a part
    var dangling = 0; for p in data.byName.values { for (_, t) in p.joins { for (_, l) in t { for n in l where data.byName[n] == nil { dangling += 1 } } } }
    add(dangling == 0 ? .pass : .fail, dangling == 0 ? "every partner named in a join list is a part" : "\(dangling) join lists name a part that does not exist")
    return Section(name: "portrait", lines: lines)
}
