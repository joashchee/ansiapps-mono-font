// Font Browser: window, pages and the headless --report. docs/FONT-BROWSER.md.
// Untested until built and run on the Mac (scripts/build-font-browser.sh).
import AppKit

let args = CommandLine.arguments
func argValue(_ k: String) -> String? { if let i = args.firstIndex(of: k), i + 1 < args.count { return args[i + 1] }; return nil }
let exeURL = URL(fileURLWithPath: args[0]).resolvingSymlinksInPath()
let explicitRoot = argValue("--root") ?? ProcessInfo.processInfo.environment["ANSIAPPS_MONO_ROOT"]
guard let rootURL = Repo.find(from: exeURL.deletingLastPathComponent(), explicit: explicitRoot) ?? Repo.find(from: URL(fileURLWithPath: FileManager.default.currentDirectoryPath), explicit: nil) else {
    FileHandle.standardError.write(Data("Font Browser: cannot find the repository (fonts/ansiapps-mono.json). Pass --root <dir>.\n".utf8)); exit(2)
}
let repo = Repo(root: rootURL)

// ---- headless report ------------------------------------------------------------------
if args.contains("--report") {
    do { try repo.load { _, _ in } } catch { FileHandle.standardError.write(Data("load failed: \(error.localizedDescription)\n".utf8)); exit(2) }
    let text = formatReport(runChecks(repo, looked: []) { _ in } + [portraitSection(repo)])
    let out = argValue("--out").map { URL(fileURLWithPath: $0) } ?? repo.url("build/font-browser-report.txt")
    try? FileManager.default.createDirectory(at: out.deletingLastPathComponent(), withIntermediateDirectories: true)
    try? text.write(to: out, atomically: true, encoding: .utf8)
    print(text, terminator: "")
    exit(text.contains("\nFAIL ") ? 1 : 0)
}

// ---- the screen: the r3i6nos-ansiapps theme (docs/R3I6NOS-ANSIAPPS-THEME.md) -------------------------
// 640 x 480, 64 x 24 cells of 10 x 20 (each 8 x 16 glyph taken to 10 x 20 by nearest neighbour, as the theme does),
// the 16 colour slots keeping their roles (0 page, 1 top bar, 3 selected row, 7 text, 15 strong, 11 hint, 10 ok,
// 14 warn, 12 error). Row 0 top bar, rows 1-20 display view, 21 reply, 22 prompt, 23 status. Nothing scrolls.
let COLS = 64, ROWS = 24, SW = 640, SH = 480
var themeIndex = 0
func slot(_ i: Int) -> UInt32 { 0xFF000000 | r3Themes[themeIndex].vga[i & 15] }
func rgbOf(_ i: Int) -> (Double, Double, Double) { let v = r3Themes[themeIndex].vga[i & 15]; return (Double((v >> 16) & 255), Double((v >> 8) & 255), Double(v & 255)) }
func lum(_ i: Int) -> Double { let (r, g, b) = rgbOf(i); func f(_ x: Double) -> Double { let s = x / 255; return s <= 0.03928 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4) }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
func contrastSlots(_ a: Int, _ b: Int) -> Double { let x = lum(a), y = lum(b); return (max(x, y) + 0.05) / (min(x, y) + 0.05) }
func mix(_ i: Int, _ pct: Double) -> UInt32 { let (r, g, b) = rgbOf(i); let k = pct; return 0xFF000000 | UInt32(r * k) << 16 | UInt32(g * k) << 8 | UInt32(b * k) }

final class Canvas {
    var px = [UInt32](repeating: 0xFF000000, count: SW * SH)
    func rect(_ x: Int, _ y: Int, _ w: Int, _ h: Int, _ c: UInt32) {
        let x0 = max(0, x), x1 = min(SW, x + w), y0 = max(0, y), y1 = min(SH, y + h)
        guard x0 < x1, y0 < y1 else { return }   // wholly off the screen: nothing to draw (a reversed range traps)
        for yy in y0..<y1 { for xx in x0..<x1 { px[yy * SW + xx] = c } }
    }
    func glyph(_ g: Glyph, x: Int, y: Int, scale s: Int, fg: UInt32, bg: UInt32? = nil) {
        if let bg = bg { rect(x, y, 8 * s, 16 * s, bg) }
        for r in 0..<16 { for c in 0..<8 where g.px(r, c) { rect(x + c * s, y + r * s, s, s, fg) } }
    }
    func glyphs(_ t: String, x: Int, y: Int, scale s: Int, fg: UInt32, bg: UInt32? = nil) {
        var cx = x
        for u in t.unicodeScalars { if let g = repo.byCp[Int(u.value)] { glyph(g, x: cx, y: y, scale: s, fg: fg, bg: bg) } else if let bg = bg { rect(cx, y, 8 * s, 16 * s, bg) }; cx += 8 * s }
    }
    /// One 10 x 20 cell at pixel position (x, y).
    func cellAt(_ x: Int, _ y: Int, _ cp: Int, fg: Int, bg: Int) {
        let f = slot(fg), b = slot(bg)
        guard let g = repo.byCp[cp] ?? repo.byCp[0x3F] else { rect(x, y, 10, 20, b); return }
        for yy in 0..<20 { let sr = yy * 16 / 20; for xx in 0..<10 { let sc = xx * 8 / 10; let X = x + xx, Y = y + yy; if X >= 0 && X < SW && Y >= 0 && Y < SH { px[Y * SW + X] = g.px(sr, sc) ? f : b } } }
    }
    func cell(_ col: Int, _ row: Int, _ cp: Int, fg: Int = 7, bg: Int = 0) { cellAt(col * 10, row * 20, cp, fg: fg, bg: bg) }
    func fill(_ col: Int, _ row: Int, _ w: Int, _ h: Int, fg: Int = 7, bg: Int = 0) { for r in row..<row + h { for c in col..<col + w { cell(c, r, 32, fg: fg, bg: bg) } } }
    /// Text in cells, cut with an ellipsis when it does not fit in `w` cells; returns the cells used.
    @discardableResult func text(_ col: Int, _ row: Int, _ s: String, w: Int, fg: Int = 7, bg: Int = 0) -> Int {
        var u = Array(s.unicodeScalars.map { Int($0.value) })
        if u.count > w { u = Array(u.prefix(max(0, w - 1))) + [0x2026] }
        for (i, cp) in u.enumerated() { cell(col + i, row, cp, fg: fg, bg: bg) }
        return u.count
    }
    func image() -> CGImage? {
        let data = px.withUnsafeBufferPointer { Data(buffer: $0) }
        guard let prov = CGDataProvider(data: data as CFData) else { return nil }
        return CGImage(width: SW, height: SH, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: SW * 4, space: CGColorSpaceCreateDeviceRGB(),
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue), provider: prov, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    }
}

// ---- the input map: docs/r3i6nos-mapping.md, keyboard column ------------------------------------------
enum Act { case up, down, left, right, pageUp, pageDown, home, end, a, b, x, y, select, start, fn, firstPanel, previousPanel, mainMenu, contextMenu, l3, r3 }
let actionNames: [Act: String] = [.up: "up", .down: "down", .left: "left", .right: "right", .pageUp: "page up", .pageDown: "page down", .home: "home", .end: "end", .a: "A", .b: "B", .x: "X", .y: "Y", .select: "Select", .start: "Start", .fn: "Fn", .firstPanel: "L1 + Fn", .previousPanel: "R1 + Fn", .mainMenu: "L1 + R1", .contextMenu: "L2 + R2", .l3: "L3", .r3: "R3"]

let pageNames = ["Glyphs", "Metrics", "Confusables", "Seams", "Text", "Scales", "Colour", "Formats", "Coverage", "Game glyphs", "Portrait", "Portrait joins", "Tables", "Provenance", "Similarity", "Report"]
let pageSection: [String: String] = ["Metrics": "metrics", "Formats": "formats", "Coverage": "coverage", "Tables": "tables", "Provenance": "provenance", "Similarity": "similarity"]
let glyphPages: Set<String> = ["Glyphs", "Game glyphs"]
let drawnPages: Set<String> = ["Confusables", "Text", "Scales", "Colour"]
let lookPages: Set<String> = ["Glyphs", "Game glyphs", "Confusables", "Text", "Scales", "Colour", "Portrait"]

enum DialogKind { case main, theme, context, about, keymap }
struct Dialog { var kind: DialogKind; var title: String; var items: [(String, String)]; var sel = 0; var foot = "A choose  B back"; var pageNo = 0 }

final class Browser {
    let canvas = Canvas()
    var view: NSView?
    var loaded = false, loadMsg = "Starting", loadFrac = 0.0
    var sections: [Section] = []
    var looked = Set<String>()
    var pageIdx = 0, prevPageIdx = 0
    var reply = "", replyStyle = 11
    var scale = 3
    var gSel: [String: Int] = [:]
    var tsel: [String: Int] = [:]
    var fgSlot = 7, bgSlot = 0
    var dialog: Dialog?
    var portrait: Portrait?
    var recipe = Recipe()
    var pSel = 0
    var pRng = SplitMix(s: 1)
    var pSaves = 0
    var held = Set<String>()          // q e o u: L1 L2 R1 R2 while held
    var lastPress = "(nothing yet)"
    var current: String { pageNames[pageIdx] }

    // -- pages --
    func finding(_ p: String) -> String {
        if let sn = pageSection[p], let s = sections.first(where: { $0.name == sn }) {
            let f = s.lines.filter { $0.status == .fail }.count, k = s.lines.filter { $0.status == .skip }.count
            return f > 0 ? "FAIL \(f)" : (k > 0 ? "SKIP \(k)" : "PASS")
        }
        if p == "Portrait", let P = portrait { let n = P.conflicts(recipe).count; return (n == 0 ? "joins ok" : "\(n) conflicts") + (looked.contains(p) ? ", looked at" : "") }
        if p == "Seams" { return sections.isEmpty ? "" : "see Metrics" }
        if lookPages.contains(p) { return looked.contains(p) ? "looked at" : "not looked at" }
        return ""
    }
    func glyphList() -> [Glyph] { current == "Game glyphs" ? repo.glyphs.filter { $0.cp >= 0xF0000 && $0.cp < 0x100000 } : repo.glyphs }
    func textLines(_ p: String) -> [(Status, String)] {
        if p == "Report" { return formatReport(runChecks2()).split(separator: "\n", omittingEmptySubsequences: false).map { l in let s = String(l); let st = Status(rawValue: String(s.prefix(4))) ?? .info; return (st, Status(rawValue: String(s.prefix(4))) != nil ? String(s.dropFirst(5)) : s) } }
        if let sn = pageSection[p] { guard let s = sections.first(where: { $0.name == sn }) else { return [(.skip, "loading")] }; return s.lines.map { ($0.status, $0.text) } }
        if p == "Portrait joins" { guard let P = portrait else { return [(.skip, "the portrait parts did not load")] }; return P.data.compat.map { (Status.info, $0) } + [(.info, "From fonts/portrait-glyphs.json: how many pairs of parts in neighbouring cells join; cells of different colour models are not compared.")] }
        if p == "Seams" { return [(.skip, "The picture page is not built. Every joining glyph is tiled against its neighbours by tools/check.mjs (box, block, braille); see Metrics and the report.")] }
        return [(.info, "")]
    }
    func runChecks2() -> [Section] { sections.isEmpty ? [] : sections + [Section(name: "looked at (this session)", lines: pageNames.map { looked.contains($0) ? Line(status: .info, text: "\($0): looked at") : Line(status: .skip, text: "\($0): not looked at") })] }
    func wrap(_ s: String, _ w: Int) -> [String] { var out: [String] = []; var cur = ""; for word in s.split(separator: " ", omittingEmptySubsequences: true) { if cur.isEmpty { cur = String(word) } else if cur.count + 1 + word.count <= w { cur += " " + word } else { out.append(cur); cur = "  " + word } }; if !cur.isEmpty { out.append(cur) }; return out.isEmpty ? [""] : out }
    func displayLines(_ p: String) -> [(Status, String)] { textLines(p).flatMap { l in wrap(l.1, 60).enumerated().map { (l.0, $0.offset == 0 ? $0.element : "  " + $0.element) } } }

    // -- input --
    func say(_ s: String, _ style: Int = 11) { reply = s; replyStyle = style }

    // -- the Portrait page --
    func portraitInput(_ a: Act) {
        guard let P = portrait else { say("The portrait parts did not load.", 12); return }
        let slots = PSlot.allCases, s = slots[pSel]
        switch a {
        case .up: pSel = (pSel + slots.count - 1) % slots.count
        case .down: pSel = (pSel + 1) % slots.count
        case .home: pSel = 0
        case .end: pSel = slots.count - 1
        case .left, .right:
            let before = recipe; _ = P.step(&recipe, s, a == .right ? 1 : -1)
            if P.value(recipe, s) == P.value(before, s) { say("No other \(s.label.lowercased()) joins here.", 14) } else { say("") }
        case .pageUp, .pageDown: for _ in 0..<5 { _ = P.step(&recipe, s, a == .pageDown ? 1 : -1) }
        case .a: P.randomise(&recipe, &pRng, soft: false); say("Random portrait", 10)
        case .x: recipe = Recipe(compatOnly: recipe.compatOnly, fixHair: recipe.fixHair); say("Reset to the default", 10)
        default: break
        }
    }
    func portraitMenu(_ label: String) {
        guard let P = portrait else { return }
        switch label {
        case "Randomise all": P.randomise(&recipe, &pRng, soft: false); say("Random portrait", 10)
        case "Soft random": P.randomise(&recipe, &pRng, soft: true); say("A few parts changed", 10)
        case "Reset to the default": recipe = Recipe(compatOnly: recipe.compatOnly, fixHair: recipe.fixHair)
        case "Only compatible parts": recipe.compatOnly.toggle(); say("Only compatible parts: \(recipe.compatOnly ? "on" : "off")")
        case "Adjust hair colour": recipe.fixHair.toggle(); say("Hair colour adjusted when too close to the skin: \(recipe.fixHair ? "on" : "off")")
        case "Save a PNG":
            let px = P.render(recipe); var rgb = [UInt8](); rgb.reserveCapacity(64 * 64 * 4)
            for v in px { rgb += [UInt8((v >> 16) & 255), UInt8((v >> 8) & 255), UInt8(v & 255), 255] }
            let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 64, pixelsHigh: 64, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 64 * 4, bitsPerPixel: 32)!
            for i in 0..<(64 * 64 * 4) { rep.bitmapData![i] = rgb[i] }
            pSaves += 1; let out = repo.url("build/portrait-\(pSaves).png"); try? FileManager.default.createDirectory(at: out.deletingLastPathComponent(), withIntermediateDirectories: true)
            try? rep.representation(using: .png, properties: [:])?.write(to: out); say("Wrote build/portrait-\(pSaves).png (64 x 64)", 10)
        default: break }
    }
    func drawPortrait() {
        let c = canvas
        guard let P = portrait else { c.text(2, 3, "The portrait parts did not load (fonts/portrait-glyphs.json).", w: 60, fg: 12); return }
        let px = P.render(recipe), s = 5, ox = 12, oy = 42
        c.rect(ox - 2, oy - 2, 64 * s + 4, 64 * s + 4, slot(8))
        for y in 0..<64 { for x in 0..<64 { c.rect(ox + x * s, oy + y * s, s, s, px[y * 64 + x]) } }
        c.text(1, 1, "Portrait: a face from parts (the high-mouth layout)", w: 62, fg: 11)
        let confl = P.conflicts(recipe), hairDE = P.hairClose(recipe)
        // the slots at the right
        for (i, sl) in PSlot.allCases.enumerated() {
            let sel = i == pSel, row = 2 + i
            c.fill(34, row, 29, 1, fg: sel ? 0 : 7, bg: sel ? 3 : 0)
            c.text(35, row, sl.label, w: 12, fg: sel ? 0 : 7, bg: sel ? 3 : 0)
            let v = P.shown(recipe, sl); c.text(47, row, v, w: 16, fg: sel ? 0 : 11, bg: sel ? 3 : 0)
        }
        // swatches for the colour slots
        for (i, sl) in PSlot.allCases.enumerated() where sl.isColour {
            let col: [Int] = sl == .skin ? portraitSkins[recipe.skin] : sl == .hair ? P.effectiveHair(recipe) : sl == .lip ? (portraitLips[recipe.lip].1 ?? shadeC(portraitSkins[recipe.skin], 0.5)) : portraitBacks[recipe.back]
            c.rect(33 * 10 - 12, (2 + i) * 20 + 4, 10, 12, argb(col))
        }
        c.text(34, 18, confl.isEmpty ? "Every pair of parts joins." : "\(confl.count) pairs do not join:", w: 29, fg: confl.isEmpty ? 10 : 12)
        if let first = confl.first { c.text(34, 19, first, w: 29, fg: 12) }
        c.text(34, 20, String(format: "Hair vs skin: dE %.0f (min %.0f)%@", hairDE, P.data.minDeltaE, hairDE < P.data.minDeltaE ? (recipe.fixHair ? ", adjusted" : ", too close") : ""), w: 29, fg: hairDE < P.data.minDeltaE ? (recipe.fixHair ? 11 : 14) : 7)
    }

    func goto(_ i: Int) { if i != pageIdx { prevPageIdx = pageIdx; pageIdx = i }; say("") ; redraw() }
    func handle(_ a: Act) {
        lastPress = actionNames[a] ?? "?"
        if var d = dialog { dialogInput(&d, a); return }
        switch a {
        case .fn: goto((pageIdx + 1) % pageNames.count)
        case .firstPanel: goto(0)
        case .previousPanel: goto(prevPageIdx)
        case .mainMenu: openMain()
        case .contextMenu, .y: openContext()
        case .l3: say("This app has no virtual mouse (L3).", 14)
        case .r3: say("This app has no virtual keyboard (R3).", 14)
        case .start: if lookPages.contains(current) { looked.insert(current); say("\(current): marked looked at", 10) } else { say("Nothing here for a person to judge; Start marks a drawn page looked at.", 11) }
        case .b: say("B: nothing to go back to here. L1 + R1 opens the main menu (Quit is there).", 11)
        default: pageInput(a)
        }
        redraw()
    }
    func pageInput(_ a: Act) {
        let p = current
        if p == "Portrait" { portraitInput(a); return }
        if glyphPages.contains(p) {
            let list = glyphList(); if list.isEmpty { say("No glyphs yet.", 14); return }
            var n = gSel[p] ?? (p == "Glyphs" ? (list.firstIndex { $0.cp == 0x41 } ?? 0) : 0); let cols = gridCols(), per = cols * gridRows()
            switch a { case .left: n -= 1; case .right: n += 1; case .up: n -= cols; case .down: n += cols; case .pageUp: n -= per; case .pageDown: n += per; case .home: n = 0; case .end: n = list.count - 1
            case .a: scale = scale % 6 + 1; say("scale \(scale)x"); case .x: scale = (scale + 4) % 6 + 1; say("scale \(scale)x"); default: break }
            gSel[p] = min(max(n, 0), list.count - 1)
        } else if p == "Colour" {
            switch a { case .left: fgSlot = (fgSlot + 15) % 16; case .right: fgSlot = (fgSlot + 1) % 16; case .up: bgSlot = (bgSlot + 1) % 16; case .down: bgSlot = (bgSlot + 15) % 16; default: break }
        } else if !drawnPages.contains(p) {
            let lines = displayLines(p); var n = tsel[p] ?? 0; let per = 19
            switch a { case .up, .left: n -= 1; case .down, .right: n += 1; case .pageUp: n -= per; case .pageDown: n += per; case .home: n = 0; case .end: n = lines.count - 1; default: break }
            tsel[p] = min(max(n, 0), max(0, lines.count - 1))
        }
    }
    func gridCols() -> Int { max(1, SW / (8 * scale + 2)) }
    func gridRows() -> Int { max(1, 200 / (16 * scale + 2)) }

    // -- menus --
    func openMain() { dialog = Dialog(kind: .main, title: "Main menu", items: [("About", ""), ("Colour theme", r3Themes[themeIndex].name), ("Keymap", ""), ("Device report", ""), ("Rec demo", ""), ("Quit", "")], foot: "A choose  B back") }
    func openContext() {
        var items: [(String, String)] = []
        if lookPages.contains(current) { items.append(("Mark this page looked at", looked.contains(current) ? "yes" : "no")) }
        if glyphPages.contains(current) { for s in 1...6 { items.append(("Scale \(s)x", s == scale ? "*" : "")) } }
        if current == "Portrait" { items += [("Randomise all", ""), ("Soft random", ""), ("Reset to the default", ""), ("Only compatible parts", recipe.compatOnly ? "on" : "off"), ("Adjust hair colour", recipe.fixHair ? "on" : "off"), ("Save a PNG", "")] }
        items.append(("Write the report", ""))
        dialog = Dialog(kind: .context, title: current, items: items)
    }
    func dialogInput(_ d: inout Dialog, _ a: Act) {
        switch d.kind {
        case .about: if a == .b || a == .a || a == .mainMenu { dialog = nil }; redraw(); return
        case .keymap:
            if a == .left { d.pageNo = max(0, d.pageNo - 1) } else if a == .right { d.pageNo = min(keymapPages().count - 1, d.pageNo + 1) } else if a == .home { d.pageNo = 0 } else if a == .end { d.pageNo = keymapPages().count - 1 }
            else if a == .b && d.pageNo < keymapPages().count - 1 { dialog = nil; redraw(); return }
            else if a == .mainMenu && d.pageNo == keymapPages().count - 1 { dialog = nil; redraw(); return }
            else if a == .x || a == .select || a == .a { if d.pageNo < keymapPages().count - 1 { say("Remapping is not built (docs/r3i6nos-mapping.md, the Keymap).", 14) } }
            dialog = d; redraw(); return
        default: break
        }
        let n = d.items.count; let per = 12
        switch a {
        case .up: d.sel = (d.sel + n - 1) % n
        case .down: d.sel = (d.sel + 1) % n
        case .pageUp: d.sel = max(0, d.sel - per)
        case .pageDown: d.sel = min(n - 1, d.sel + per)
        case .home: d.sel = 0
        case .end: d.sel = n - 1
        case .b, .mainMenu, .contextMenu: dialog = nil; redraw(); return
        case .a: dialog = d; accept(d); redraw(); return
        default: break
        }
        dialog = d; redraw()
    }
    func accept(_ d: Dialog) {
        let label = d.items[d.sel].0
        switch d.kind {
        case .main:
            switch label {
            case "About": dialog = Dialog(kind: .about, title: "About", items: [])
            case "Colour theme": dialog = Dialog(kind: .theme, title: "Colour theme", items: r3Themes.map { ($0.name, $0.look) }, sel: themeIndex)
            case "Keymap": dialog = Dialog(kind: .keymap, title: "Keymap", items: [])
            case "Device report": dialog = nil; writeReport()
            case "Rec demo": dialog = nil; say("Rec demo is not built for the Font Browser yet.", 14)
            case "Quit": NSApp.terminate(nil)
            default: break }
        case .theme: themeIndex = d.sel; dialog = nil; say("Theme: \(r3Themes[themeIndex].name)", 10)
        case .context:
            if label.hasPrefix("Mark") { looked.insert(current); say("\(current): marked looked at", 10) }
            else if label.hasPrefix("Scale ") { scale = Int(label.dropFirst(6).dropLast(1)) ?? scale; say("scale \(scale)x") }
            else if label.hasPrefix("Write") { writeReport() }
            else if current == "Portrait" { portraitMenu(label) }
            dialog = nil
        default: break }
    }
    func keymapPages() -> [(String, [String])] {
        [("System inputs", ["L1 + R1  main menu          keys: ` (backquote), or Q + O", "L2 + R2  contextual menu    keys: \\ (backslash), or E + U", "Fn       next panel (page)   key: T, a tap", "L1 + Fn  first panel        keys: Q held, T", "R1 + Fn  previous panel     keys: O held, T", "R1 held  more: up/down page, left/right home/end", "L1 Q   L2 E   R1 O   R2 U   (held)", "L3 R   R3 Y   (no virtual mouse or keyboard here)", "Nothing here quits: Quit is in the main menu."]),
         ("Keys", ["D-pad     W up  S down  A left  D right", "Right stick  arrow keys; O held: PgUp PgDn Home End", "X  I or Backspace      Y  J or Tab", "B  K or Esc           A  L, Enter or Space", "Select  F              Start  H", "Left stick: none (no pointer, no text field)"]),
         ("This app: Glyphs and Game glyphs", ["D-pad / arrows   move over the glyphs", "R1 held + up/down   a screenful (Page n/m)", "A  bigger scale   X  smaller scale   (1x to 6x)", "Start  mark the page looked at", "Y  more: scale list, mark looked, report"]),
         ("This app: the other pages", ["Text pages: up/down a line, R1 held a page", "Colour: left/right the text colour,", "        up/down the background (of the 16)", "Start  mark a drawn page looked at", "Y  more"]),
         ("Test", ["Every press shows here and does nothing else.", "", "Last input: \(lastPress)", "Held now: \(held.sorted().joined(separator: " ").isEmpty ? "none" : held.sorted().map { ["q": "L1", "e": "L2", "o": "R1", "u": "R2"][$0] ?? $0 }.joined(separator: " "))", "", "L1 + R1 (Q + O) leaves the test."])]
    }

    func writeReport() {
        let text = formatReport(runChecks2()); let out = repo.url("build/font-browser-report.txt")
        try? FileManager.default.createDirectory(at: out.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? text.write(to: out, atomically: true, encoding: .utf8)
        say("Wrote build/font-browser-report.txt", 10)
    }

    // -- keyboard to actions --
    func key(down e: NSEvent) {
        guard !e.isARepeat || [123, 124, 125, 126, 13, 0, 1, 2, 116, 121].contains(Int(e.keyCode)) else { return }
        if e.modifierFlags.contains(.command) { return }
        let ch = (e.charactersIgnoringModifiers ?? "").lowercased(); let kc = Int(e.keyCode); let r1 = held.contains("o")
        if ["q", "e", "o", "u"].contains(ch) {
            held.insert(ch)
            if (ch == "q" && held.contains("o")) || (ch == "o" && held.contains("q")) { held.remove("q"); held.remove("o"); handle(.mainMenu) }
            else if (ch == "e" && held.contains("u")) || (ch == "u" && held.contains("e")) { held.remove("e"); held.remove("u"); handle(.contextMenu) }
            else { lastPress = "hold " + ch.uppercased(); if case .keymap? = dialog?.kind { redraw() } }
            return
        }
        var act: Act?
        switch kc { case 126, 125, 123, 124: act = r1 ? [126: Act.pageUp, 125: .pageDown, 123: .home, 124: .end][kc] : [126: Act.up, 125: .down, 123: .left, 124: .right][kc]
        case 116: act = .pageUp; case 121: act = .pageDown; case 115: act = .home; case 119: act = .end
        case 51: act = .x; case 48: act = .y; case 53: act = .b; case 36, 49: act = .a; default: break }
        if act == nil {
            switch ch {
            case "w": act = r1 ? .pageUp : .up; case "s": act = r1 ? .pageDown : .down; case "a": act = r1 ? .home : .left; case "d": act = r1 ? .end : .right
            case "i": act = .x; case "j": act = .y; case "k": act = .b; case "l": act = .a; case "f": act = .select; case "h": act = .start
            case "t": act = held.contains("q") ? .firstPanel : (r1 ? .previousPanel : .fn)
            case "r": act = .l3; case "y": act = .r3; case "`": act = .mainMenu; case "\\": act = .contextMenu
            default: break }
        }
        if let a = act { handle(a) }
    }
    func key(up e: NSEvent) { let ch = (e.charactersIgnoringModifiers ?? "").lowercased(); if held.remove(ch) != nil, case .keymap? = dialog?.kind { redraw() } }

    // -- drawing --
    func redraw() { draw(); view?.needsDisplay = true }
    func draw() {
        let c = canvas
        c.fill(0, 0, COLS, ROWS, fg: 7, bg: 0)
        // top bar
        c.fill(0, 0, COLS, 1, fg: 15, bg: 1)
        c.text(1, 0, "Font Browser", w: 20, fg: 15, bg: 1)
        let right = loaded ? "\(current)  \(pageIdx + 1)/\(pageNames.count)" : "loading"
        c.text(COLS - 1 - right.count, 0, right, w: right.count, fg: 15, bg: 1)
        if !loaded { drawSplash(); drawBottom(); return }
        switch current {
        case "Glyphs", "Game glyphs": drawGlyphs()
        case "Confusables": drawConfusables()
        case "Text": drawText()
        case "Scales": drawScales()
        case "Colour": drawColour()
        case "Portrait": drawPortrait()
        default: drawLines()
        }
        if let d = dialog { drawDialog(d) }
        drawBottom()
    }
    func drawSplash() {
        c0.text(8, 8, "ANSIapps Mono: Font Browser", w: 48, fg: 15)
        c0.text(8, 10, loadMsg, w: 48, fg: 11)
        let n = 48, full = Int(loadFrac * Double(n)); for i in 0..<n { c0.cell(8 + i, 12, i < full ? 0x2588 : 0x2591, fg: 11) }
    }
    var c0: Canvas { canvas }
    func drawBottom() {
        let c = canvas
        c.text(1, 21, reply, w: COLS - 2, fg: replyStyle)
        c.cell(0, 22, 0x3E, fg: 10); c.text(2, 22, promptHint(), w: COLS - 4, fg: 15)
        c.text(1, 23, "\(pageIdx + 1) of \(pageNames.count): \(current)", w: 40, fg: 7)
        let f = loaded ? finding(current) : ""; if !f.isEmpty { c.text(COLS - 1 - f.count, 23, f, w: f.count, fg: f.hasPrefix("FAIL") ? 12 : (f.contains("not") || f.hasPrefix("SKIP") ? 14 : 10)) }
    }
    func promptHint() -> String {
        if dialog != nil { return "A choose  B back  up/down move" }
        if current == "Portrait" { return "up/down slot  left/right change  A random  X reset  Y more" }
        if glyphPages.contains(current) { return "A scale+  X scale-  Y more  Start looked  T next page" }
        if current == "Colour" { return "left/right text colour  up/down background  Start looked" }
        if drawnPages.contains(current) { return "Start looked at  Y more  T next page" }
        return "up/down line  R1 up/down page  Y more  T next page"
    }
    func drawLines() {
        let c = canvas; let lines = displayLines(current); let per = 19
        let sel = min(tsel[current] ?? 0, max(0, lines.count - 1)); let page = sel / per; let pages = max(1, (lines.count + per - 1) / per)
        for i in 0..<per { let k = page * per + i; if k >= lines.count { break }
            let (st, t) = lines[k]; let colour = [Status.pass: 10, .fail: 12, .info: 11, .skip: 14][st] ?? 7
            let isSel = k == sel
            if isSel { c.fill(0, 1 + i, COLS, 1, fg: 0, bg: 3) }
            let tag = st.rawValue; c.text(1, 1 + i, tag, w: 4, fg: isSel ? 0 : colour, bg: isSel ? 3 : 0)
            c.text(6, 1 + i, t, w: COLS - 7, fg: isSel ? 0 : 7, bg: isSel ? 3 : 0) }
        if pages > 1 { let s = "Page \(page + 1)/\(pages)"; c.text(COLS - 1 - s.count, 20, s, w: s.count, fg: 11) }
    }
    func drawGlyphs() {
        let c = canvas; let list = glyphList(); let p = current
        if list.isEmpty { c.text(2, 3, "No glyphs yet.", w: 60, fg: 14); return }
        let n = min(gSel[p] ?? (p == "Glyphs" ? (list.firstIndex { $0.cp == 0x41 } ?? 0) : 0), list.count - 1); let g = list[n]
        c.text(1, 1, "U+\(hex4(g.cp))  \(g.name)", w: 62, fg: 15)
        c.text(1, 2, "[\(g.source)]\(g.joiner ? "  joiner" : "")   scale \(scale)x   glyph \(n + 1) of \(list.count)", w: 62, fg: 11)
        let dx = 10, dy = 64, ds = 8
        let guides: [Int: Int] = [0: 4, 15: 4, 2: 1, 3: 1, 5: 2, 12: 6, 14: 5]
        for r in 0..<16 { if let gs = guides[r] { c.rect(dx, dy + r * ds, 8 * ds, ds, mix(gs, 0.5)) } }
        c.glyph(g, x: dx, y: dy, scale: ds, fg: slot(15))
        let legend = ["rows 0 and 15 reserved (red)", "2 ascender, 3 cap top (blue)", "5 x-height (green)", "12 baseline (brown)", "14 descender (magenta)", "column 7 empty: side bearing"]
        for (i, t) in legend.enumerated() { c.text(17, 4 + i, t, w: 46, fg: 7) }
        // grid
        let cols = gridCols(), rows = gridRows(), pw = 8 * scale + 2, ph = 16 * scale + 2, per = cols * rows
        let first = (n / per) * per
        for k in 0..<per { let i = first + k; if i >= list.count { break }
            let x = (k % cols) * pw, y = 200 + (k / cols) * ph
            if i == n { c.rect(x, y, pw, ph, slot(3)) }
            c.glyph(list[i], x: x + 1, y: y + 1, scale: scale, fg: i == n ? slot(0) : slot(7)) }
        let pages = (list.count + per - 1) / per; if pages > 1 { let s = "Page \(first / per + 1)/\(pages)"; c.text(COLS - 1 - s.count, 20, s, w: s.count, fg: 11) }
    }
    func drawConfusables() {
        let c = canvas
        c.text(1, 1, "Distance at 1x in source pixels (minimum \(confusableMin)); a pair under it is red. At scale k it is k squared times that.", w: 62, fg: 11)
        var x = 6, y = 50
        for (a, b) in confusablePairs {
            guard let ga = repo.byCp[Int(a.unicodeScalars.first!.value)], let gb = repo.byCp[Int(b.unicodeScalars.first!.value)] else { continue }
            let d = hamming(ga, gb)
            if x + 40 > SW { x = 6; y += 70 }
            c.glyph(ga, x: x, y: y, scale: 2, fg: slot(15)); c.glyph(gb, x: x + 18, y: y, scale: 2, fg: slot(15))
            let s = "\(d)"; for (i, u) in s.unicodeScalars.enumerated() { c.cellAt(x + 6 + i * 10, y + 36, Int(u.value), fg: d < confusableMin ? 12 : 7, bg: 0) }
            x += 52
        }
    }
    func drawText() {
        let c = canvas
        c.text(1, 1, "Does it read? Look, then press Start.", w: 62, fg: 11)
        let samples = ["The quick brown fox jumps over the lazy dog.", "0123456789 Il1| O0Q rn m vv w {[()]} <> ~^ @#$%&*", "fn main() { let v = vec![1, 2, 3]; println!(\"{:?}\", v); }", "\u{250C}\u{2500}\u{2500}\u{252C}\u{2500}\u{2500}\u{2510} \u{2554}\u{2550}\u{2550}\u{2566}\u{2550}\u{2550}\u{2557} \u{2591}\u{2592}\u{2593}\u{2588}", "\u{00C0}\u{00C9}\u{00CE}\u{00D5}\u{00DC} \u{00E0}\u{00E9}\u{00EE}\u{00F5}\u{00FC} \u{00DF} \u{00E6} \u{0141} \u{0161}  \u{0416}\u{0414}\u{0429} \u{03A3}\u{03C9}"]
        var y = 50
        for sc in [1, 2] { for t in samples { if y + 16 * sc > 398 { return }; c.glyphs(t, x: 6, y: y, scale: sc, fg: slot(7)); y += 16 * sc + 4 }; y += 6 }
    }
    func drawScales() {
        let c = canvas
        c.text(1, 1, "Integer scales 1 to 6 (this screen only scales by whole numbers).", w: 62, fg: 11)
        var y = 44
        for sc in 1...6 { if y + 16 * sc > 398 { break }; c.glyphs("Hamburgefonstiv 0Oo 1lI| \u{2588}\u{2593}\u{2592}\u{2591}", x: 6, y: y, scale: sc, fg: slot(7)); y += 16 * sc + 4 }
    }
    func drawColour() {
        let c = canvas; let cr = contrastSlots(fgSlot, bgSlot)
        c.text(1, 1, String(format: "text slot %d on background slot %d: contrast %.2f : 1%@", fgSlot, bgSlot, cr, cr < 4.5 ? "  (under 4.5)" : ""), w: 62, fg: cr < 4.5 ? 14 : 10)
        var y = 50
        for sc in [1, 2, 3] { c.glyphs("The quick brown fox 0123456789 \u{2591}\u{2592}\u{2593}\u{2588}", x: 6, y: y, scale: sc, fg: slot(fgSlot), bg: slot(bgSlot)); y += 16 * sc + 6 }
        c.text(1, 12, "Adjacent cells on each of the 16 backgrounds (a seam would show as a line):", w: 62, fg: 11)
        for i in 0..<16 { if let g = repo.byCp[0x2588] { c.glyph(g, x: 6 + i * 24, y: 270, scale: 3, fg: slot(fgSlot), bg: slot(i)) } }
    }
    func drawDialog(_ d: Dialog) {
        let c = canvas
        func box(_ col: Int, _ row: Int, _ w: Int, _ h: Int, _ title: String, _ foot: String, _ pageTxt: String) {
            c.fill(col, row, w, h, fg: 7, bg: 0)
            for x in 1..<w - 1 { c.cell(col + x, row, 0x2550, fg: 7); c.cell(col + x, row + h - 1, 0x2550, fg: 7) }
            for y in 1..<h - 1 { c.cell(col, row + y, 0x2551, fg: 7); c.cell(col + w - 1, row + y, 0x2551, fg: 7) }
            c.cell(col, row, 0x2554); c.cell(col + w - 1, row, 0x2557); c.cell(col, row + h - 1, 0x255A); c.cell(col + w - 1, row + h - 1, 0x255D)
            c.text(col + 2, row, " \(title) ", w: w - 4, fg: 15)
            if !pageTxt.isEmpty { c.text(col + w - 3 - pageTxt.count, row, " \(pageTxt) ", w: pageTxt.count + 2, fg: 11) }
            c.text(col + 2, row + h - 1, " \(foot) ", w: w - 4, fg: 11)
        }
        switch d.kind {
        case .about:
            box(8, 4, 48, 14, "About", "A or B closes", "")
            let lines = ["Font Browser for ANSIapps Mono", "Version 0.1 (draft), a maintainer tool.", "", "Looks at the font; says what was and was", "not looked at. Reads only this repository.", "", "Font: SIL OFL 1.1. Tooling: MIT or Apache-2.0.", "Colour themes and the input map are the", "r3i6nos ones (MIT). No other font was read."]
            for (i, t) in lines.enumerated() { c.text(10, 6 + i, t, w: 44, fg: 7) }
        case .keymap:
            let pages = keymapPages(); let pg = pages[d.pageNo]
            box(2, 2, 60, 18, "Keymap: \(pg.0)", "left/right pages  B back  X remap (not built)", "Page \(d.pageNo + 1)/\(pages.count)")
            for (i, t) in pg.1.enumerated() { c.text(4, 4 + i, t, w: 56, fg: 7) }
        default:
            let per = 12; let w = 40, h = min(per, d.items.count) + 4; let col = (COLS - w) / 2, row = 1 + (20 - h) / 2
            let page = d.sel / per, pages = max(1, (d.items.count + per - 1) / per)
            box(col, row, w, h, d.title, d.foot, pages > 1 ? "Page \(page + 1)/\(pages)" : "")
            for i in 0..<per { let k = page * per + i; if k >= d.items.count { break }
                let sel = k == d.sel; let (l, v) = d.items[k]
                c.fill(col + 1, row + 2 + i, w - 2, 1, fg: sel ? 0 : 7, bg: sel ? 3 : 0)
                c.text(col + 2, row + 2 + i, l, w: w - 5 - v.count - 1, fg: sel ? 0 : 7, bg: sel ? 3 : 0)
                if !v.isEmpty { c.text(col + w - 2 - v.count, row + 2 + i, v, w: v.count, fg: sel ? 0 : 11, bg: sel ? 3 : 0) } }
        }
    }
}
let browser = Browser()

// ---- the window: the 640 x 480 screen, scaled by a whole number and centred -----------------------------
final class ScreenView: NSView {
    override var acceptsFirstResponder: Bool { true }
    override func keyDown(with e: NSEvent) { browser.key(down: e) }
    override func keyUp(with e: NSEvent) { browser.key(up: e) }
    override func draw(_ dirty: NSRect) {
        guard let ctx = NSGraphicsContext.current?.cgContext else { return }
        NSColor.black.setFill(); bounds.fill()
        let backing = window?.backingScaleFactor ?? 1
        let k = max(1, Int(min(bounds.width * backing / CGFloat(SW), bounds.height * backing / CGFloat(SH))))
        let w = CGFloat(SW * k) / backing, h = CGFloat(SH * k) / backing
        ctx.interpolationQuality = .none; ctx.setShouldAntialias(false)
        if let img = browser.canvas.image() { ctx.draw(img, in: CGRect(x: (bounds.width - w) / 2, y: (bounds.height - h) / 2, width: w, height: h)) }
    }
}

final class App: NSObject, NSApplicationDelegate {
    var window: NSWindow!
    func applicationDidFinishLaunching(_ n: Notification) {
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 960), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Font Browser, ANSIapps Mono"; window.center()
        let v = ScreenView(); window.contentView = v; browser.view = v
        window.makeKeyAndOrderFront(nil); window.makeFirstResponder(v)
        // The app menu has no Quit key: Quit is the main menu's (r3i6nos mapping, "no key quits").
        let menu = NSMenu(); let item = NSMenuItem(); menu.addItem(item); let sub = NSMenu()
        sub.addItem(NSMenuItem(title: "Write report", action: #selector(report), keyEquivalent: "r"))
        item.submenu = sub; NSApp.mainMenu = menu
        browser.redraw()   // the splash shows at once
        DispatchQueue.global(qos: .userInitiated).async {
            do {
                try repo.load { msg, f in DispatchQueue.main.async { browser.loadMsg = "Loading: \(msg)"; browser.loadFrac = f * 0.5; browser.redraw() } }
                let secs = runChecks(repo, looked: []) { msg in DispatchQueue.main.async { browser.loadMsg = "Checking: \(msg)"; browser.loadFrac = 0.75; browser.redraw() } } + [portraitSection(repo)]
                if let pd = try? PortraitData(repo: repo) { let P = Portrait(pd); P.glyphLookup = { repo.byCp[$0] }; DispatchQueue.main.async { browser.portrait = P } }
                DispatchQueue.main.async { browser.sections = secs; browser.loaded = true; browser.say("\(repo.glyphs.count) glyphs. L1 + R1 (Q + O or backquote) opens the menu; T is the next page."); browser.redraw() }
            } catch { DispatchQueue.main.async { browser.loadMsg = "Load failed: \(error.localizedDescription)"; browser.replyStyle = 12; browser.redraw() } }
        }
    }
    @objc func report() { browser.writeReport(); browser.redraw() }
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
}

// headless picture of a page (a check that the screen draws; no window): --shot <Page name> <out.png> [menu|keymap|theme]
if let i = args.firstIndex(of: "--shot"), i + 2 < args.count {
    do { try repo.load { _, _ in } } catch { exit(2) }
    browser.sections = runChecks(repo, looked: []) { _ in } + [portraitSection(repo)]; browser.loaded = true
    if let pd = try? PortraitData(repo: repo) { let P = Portrait(pd); P.glyphLookup = { repo.byCp[$0] }; browser.portrait = P; if let k = args.firstIndex(of: "--seed"), k + 1 < args.count, let sd = UInt64(args[k + 1]) { browser.pRng = SplitMix(s: sd); P.randomise(&browser.recipe, &browser.pRng, soft: false) } }
    browser.pageIdx = pageNames.firstIndex(of: args[i + 1]) ?? 0
    if i + 3 < args.count { switch args[i + 3] { case "menu": browser.openMain(); case "keymap": browser.dialog = Dialog(kind: .keymap, title: "Keymap", items: []); case "theme": browser.dialog = Dialog(kind: .theme, title: "Colour theme", items: r3Themes.map { ($0.name, $0.look) }); default: break } }
    browser.say("a reply line"); browser.draw()
    if let img = browser.canvas.image() { let rep = NSBitmapImageRep(cgImage: img); try? rep.representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: args[i + 2])) }
    exit(0)
}

let app = NSApplication.shared
let delegate = App()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.activate(ignoringOtherApps: true)
app.run()
