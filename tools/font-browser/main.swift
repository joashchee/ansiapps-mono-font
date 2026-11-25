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
    let text = formatReport(runChecks(repo, looked: []) { _ in })
    let out = argValue("--out").map { URL(fileURLWithPath: $0) } ?? repo.url("build/font-browser-report.txt")
    try? FileManager.default.createDirectory(at: out.deletingLastPathComponent(), withIntermediateDirectories: true)
    try? text.write(to: out, atomically: true, encoding: .utf8)
    print(text, terminator: "")
    exit(text.contains("\nFAIL ") ? 1 : 0)
}

// ---- drawing helpers ---------------------------------------------------------------------
func blit(_ g: Glyph, in ctx: CGContext, x: CGFloat, y: CGFloat, scale s: CGFloat, fg: NSColor, bg: NSColor? = nil) {
    if let bg = bg { ctx.setFillColor(bg.cgColor); ctx.fill(CGRect(x: x, y: y, width: 8 * s, height: 16 * s)) }
    ctx.setFillColor(fg.cgColor)
    for r in 0..<16 { for c in 0..<8 where g.px(r, c) { ctx.fill(CGRect(x: x + CGFloat(c) * s, y: y + CGFloat(15 - r) * s, width: s, height: s)) } }
}
func blitText(_ t: String, repo: Repo, in ctx: CGContext, x: CGFloat, y: CGFloat, scale s: CGFloat, fg: NSColor, bg: NSColor? = nil) {
    var cx = x
    for u in t.unicodeScalars { if let g = repo.byCp[Int(u.value)] { blit(g, in: ctx, x: cx, y: y, scale: s, fg: fg, bg: bg) } else if let bg = bg { ctx.setFillColor(bg.cgColor); ctx.fill(CGRect(x: cx, y: y, width: 8 * s, height: 16 * s)) }; cx += 8 * s }
}
func luminance(_ c: NSColor) -> CGFloat {
    let r = c.usingColorSpace(.sRGB) ?? c
    func f(_ v: CGFloat) -> CGFloat { v <= 0.03928 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4) }
    return 0.2126 * f(r.redComponent) + 0.7152 * f(r.greenComponent) + 0.0722 * f(r.blueComponent)
}
func contrast(_ a: NSColor, _ b: NSColor) -> CGFloat { let la = luminance(a), lb = luminance(b); return (max(la, lb) + 0.05) / (min(la, lb) + 0.05) }

// ---- pages ---------------------------------------------------------------------------------------
final class PageView: NSView {
    enum Kind { case glyphs, confusables, text, scales, colour, report }
    var kind: Kind = .report
    var scale: CGFloat = 3
    var selected = 0x41
    var rowOffset = 0
    let headerH: CGFloat = 200   // label line plus the 128 px detail, above the grid
    func visibleRows() -> Int { max(1, Int((bounds.height - headerH) / (16 * scale + 6))) }
    func totalRows() -> Int { (repo.glyphs.count + gridCols() - 1) / gridCols() }
    func clampOffset() { rowOffset = min(max(rowOffset, 0), max(0, totalRows() - visibleRows())) }
    func revealSelected() { let i = repo.glyphs.firstIndex { $0.cp == selected } ?? 0; let r = i / gridCols(); if r < rowOffset { rowOffset = r } else if r >= rowOffset + visibleRows() { rowOffset = r - visibleRows() + 1 }; clampOffset() }
    override func scrollWheel(with e: NSEvent) { guard kind == .glyphs else { return }; rowOffset -= Int((e.scrollingDeltaY / (e.hasPreciseScrollingDeltas ? 16 : 1)).rounded()); clampOffset(); needsDisplay = true }
    var fg = NSColor.labelColor, bg = NSColor.textBackgroundColor
    var sections: [Section] = []
    var onLooked: ((String) -> Void)?
    override var isFlipped: Bool { false }
    override var acceptsFirstResponder: Bool { true }
    override func draw(_ dirty: NSRect) {
        guard let ctx = NSGraphicsContext.current?.cgContext else { return }
        ctx.setShouldAntialias(false); ctx.interpolationQuality = .none
        NSColor.textBackgroundColor.setFill(); bounds.fill()
        switch kind {
        case .glyphs: drawGlyphs(ctx)
        case .confusables: drawConfusables(ctx)
        case .text: drawTextPage(ctx)
        case .scales: drawScales(ctx)
        case .colour: drawColour(ctx)
        case .report: break
        }
    }
    func label(_ t: String, _ x: CGFloat, _ y: CGFloat) { (t as NSString).draw(at: NSPoint(x: x, y: y), withAttributes: [.font: NSFont.monospacedSystemFont(ofSize: 11, weight: .regular), .foregroundColor: NSColor.secondaryLabelColor]) }
    func gridCols() -> Int { max(1, Int((bounds.width - 20) / (8 * scale + 6))) }
    func drawGlyphs(_ ctx: CGContext) {
        let cols = gridCols(); let cw = 8 * scale + 6, ch = 16 * scale + 6
        let top = bounds.height - headerH
        clampOffset()
        let first = rowOffset * cols
        for (k, g) in repo.glyphs.dropFirst(first).enumerated() {
            let x = 10 + CGFloat(k % cols) * cw, y = top - CGFloat(k / cols + 1) * ch
            if y < 0 { break }
            if g.cp == selected { NSColor.selectedContentBackgroundColor.withAlphaComponent(0.4).setFill(); NSRect(x: x - 3, y: y - 3, width: cw, height: ch).fill() }
            blit(g, in: ctx, x: x, y: y, scale: scale, fg: NSColor.labelColor)
        }
        if let g = repo.byCp[selected] {
            label("U+\(hex4(g.cp))  \(g.name)  [\(g.source)]\(g.joiner ? "  joiner" : "")   scale \(Int(scale))", 10, bounds.height - 20)
            label("page \(rowOffset / visibleRows() + 1)/\((totalRows() + visibleRows() - 1) / visibleRows())  keys 1-6 scale, arrows move, PgUp/PgDn page, wheel scrolls, L looks, Cmd-R report", 10, bounds.height - 36)
            // detail with guide rows: reserved 0 and 15, ascender 2, cap 3, x-height 5, baseline 12, descender 14
            let ds: CGFloat = 8, dx: CGFloat = 10, dy = bounds.height - 44 - 16 * ds
            let guides: [Int: NSColor] = [0: .systemRed, 15: .systemRed, 2: .systemBlue, 3: .systemBlue, 5: .systemGreen, 12: .systemOrange, 14: .systemPurple]
            for r in 0..<16 { for c in 0..<8 { if let gc = guides[r] { gc.withAlphaComponent(0.15).setFill(); NSRect(x: dx + CGFloat(c) * ds, y: dy + CGFloat(15 - r) * ds, width: ds, height: ds).fill() } } }
            blit(g, in: ctx, x: dx, y: dy, scale: ds, fg: NSColor.labelColor)
            label("rows: red 0 and 15 reserved, blue 2 ascender and 3 cap, green 5 x-height, orange 12 baseline, purple 14 descender", dx + 8 * ds + 14, dy + 6)
        }
    }
    func drawConfusables(_ ctx: CGContext) {
        var y = bounds.height - 60; var x: CGFloat = 12
        label("Hamming distance at 1x in source pixels (minimum \(confusableMin)); red is under the minimum; scale k multiplies it by k squared", 10, bounds.height - 20)
        for (a, b) in confusablePairs {
            guard let ga = repo.byCp[Int(a.unicodeScalars.first!.value)], let gb = repo.byCp[Int(b.unicodeScalars.first!.value)] else { continue }
            let d = hamming(ga, gb)
            if x + 8 * 4 * 2 + 70 > bounds.width { x = 12; y -= 16 * 4 + 24 }
            blit(ga, in: ctx, x: x, y: y - 16 * 4, scale: 4, fg: NSColor.labelColor); blit(gb, in: ctx, x: x + 8 * 4 + 4, y: y - 16 * 4, scale: 4, fg: NSColor.labelColor)
            (d < confusableMin ? NSColor.systemRed : NSColor.secondaryLabelColor).setFill()
            ("\(d) px" as NSString).draw(at: NSPoint(x: x, y: y - 16 * 4 - 16), withAttributes: [.font: NSFont.monospacedSystemFont(ofSize: 11, weight: .regular), .foregroundColor: d < confusableMin ? NSColor.systemRed : NSColor.secondaryLabelColor])
            x += 8 * 4 * 2 + 28
        }
    }
    func drawTextPage(_ ctx: CGContext) {
        let samples = ["The quick brown fox jumps over the lazy dog.", "0123456789 Il1| O0Q rn m vv w {[()]} <> ~^ @#$%&*", "fn main() { let v = vec![1, 2, 3]; println!(\"{:?}\", v); }", "\u{250C}\u{2500}\u{2500}\u{252C}\u{2500}\u{2500}\u{2510} \u{2554}\u{2550}\u{2550}\u{2566}\u{2550}\u{2550}\u{2557} \u{2591}\u{2592}\u{2593}\u{2588}", "\u{00C0}\u{00C9}\u{00CE}\u{00D5}\u{00DC} \u{00E0}\u{00E9}\u{00EE}\u{00F5}\u{00FC} \u{00DF} \u{00E6} \u{0141} \u{0161}"]
        var y = bounds.height - 40
        label("Does it read? Look, then press L. (80 x 25 and 48 x 25 screens follow with Phase 1 approval.)", 10, bounds.height - 18)
        for sc: CGFloat in [1, 2, 3] { for t in samples { y -= 16 * sc + 6; if y < 0 { return }; blitText(t, repo: repo, in: ctx, x: 10, y: y, scale: sc, fg: NSColor.labelColor) }; y -= 12 }
    }
    func drawScales(_ ctx: CGContext) {
        var y = bounds.height - 30
        label("Integer scales 1 to 6, then a non-integer scale (a warning: it blurs or skips pixels)", 10, bounds.height - 18)
        for sc: CGFloat in [1, 2, 3, 4, 5, 6] { y -= 16 * sc + 6; if y < 0 { break }; blitText("Hamburgefonstiv 0Oo 1lI| \u{2588}\u{2593}\u{2592}\u{2591}", repo: repo, in: ctx, x: 10, y: y, scale: sc, fg: NSColor.labelColor) }
        if y > 40 { y -= 30; ctx.saveGState(); ctx.setShouldAntialias(true); ctx.interpolationQuality = .high; ctx.scaleBy(x: 1.5, y: 1.5); blitText("1.5x is not an integer scale", repo: repo, in: ctx, x: 10 / 1.5, y: y / 1.5, scale: 1, fg: NSColor.systemOrange); ctx.restoreGState() }
    }
    func drawColour(_ ctx: CGContext) {
        let c = contrast(fg, bg)
        label(String(format: "foreground and background (Colour panel below): contrast %.2f : 1 %@", c, c < 4.5 ? "(under 4.5, flagged INFO)" : ""), 10, bounds.height - 18)
        var y = bounds.height - 40
        for sc: CGFloat in [1, 2, 4] { y -= 16 * sc + 6; blitText("The quick brown fox 0123456789 \u{2591}\u{2592}\u{2593}\u{2588}", repo: repo, in: ctx, x: 10, y: y, scale: sc, fg: fg, bg: bg) }
        y -= 16 * 3 + 12; label("Adjacent cells with different backgrounds (seams show as a line between them)", 10, y + 16 * 3 + 2)
        for i in 0..<12 { let b = NSColor(calibratedHue: CGFloat(i) / 12, saturation: 0.6, brightness: 0.8, alpha: 1); if let g = repo.byCp[0x2588 - (i % 2 == 0 ? 0 : 0)] { blit(g, in: ctx, x: 10 + CGFloat(i) * 8 * 3, y: y, scale: 3, fg: fg, bg: b) } }
    }
    override func keyDown(with e: NSEvent) {
        guard kind == .glyphs else { if e.characters?.lowercased() == "l" { onLooked?("page") }; return }
        let idx = repo.glyphs.firstIndex { $0.cp == selected } ?? 0; let cols = gridCols(); var n = idx
        switch e.keyCode { case 123: n -= 1; case 124: n += 1; case 125: n += cols; case 126: n -= cols; case 116: n -= cols * visibleRows(); case 121: n += cols * visibleRows(); default:
            if let ch = e.characters, let v = Int(ch), v >= 1 && v <= 6 { scale = CGFloat(v) } else if e.characters?.lowercased() == "l" { onLooked?("Glyphs") } }
        n = min(max(n, 0), repo.glyphs.count - 1); selected = repo.glyphs[n].cp; revealSelected(); needsDisplay = true
    }
    override func mouseDown(with e: NSEvent) {
        guard kind == .glyphs else { return }
        let p = convert(e.locationInWindow, from: nil); let cols = gridCols(); let cw = 8 * scale + 6, ch = 16 * scale + 6
        let col = Int((p.x - 10) / cw); let row = Int(((bounds.height - headerH) - p.y) / ch); let i = (row + rowOffset) * cols + col
        if col >= 0, col < cols, row >= 0, i < repo.glyphs.count { selected = repo.glyphs[i].cp; needsDisplay = true; window?.makeFirstResponder(self) }
    }
}

// ---- app ---------------------------------------------------------------------------------------------
let pageNames = ["Glyphs", "Metrics", "Confusables", "Seams", "Text", "Scales", "Colour", "Formats", "Coverage", "Game glyphs", "Tables", "Provenance", "Similarity", "Report"]
let pageSection: [String: String] = ["Metrics": "metrics", "Formats": "formats", "Coverage": "coverage", "Tables": "tables", "Provenance": "provenance", "Similarity": "similarity"]

final class App: NSObject, NSApplicationDelegate, NSTableViewDataSource, NSTableViewDelegate {
    var window: NSWindow!
    let table = NSTableView()
    let content = NSView()
    let status = NSTextField(labelWithString: "Starting")
    let progress = NSProgressIndicator()
    let page = PageView()
    let textScroll = NSScrollView()
    let textView = NSTextView()
    let fgWell = NSColorWell(), bgWell = NSColorWell()
    var sections: [Section] = []
    var looked = Set<String>()
    var current = "Glyphs"

    func applicationDidFinishLaunching(_ n: Notification) {
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1100, height: 720), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Font Browser, ANSIapps Mono"; window.center()
        let split = NSSplitView(); split.isVertical = true; split.dividerStyle = .thin
        let col = NSTableColumn(identifier: NSUserInterfaceItemIdentifier("p")); col.width = 260; table.addTableColumn(col); table.headerView = nil; table.dataSource = self; table.delegate = self
        let sc = NSScrollView(); sc.documentView = table; sc.hasVerticalScroller = true; sc.widthAnchor.constraint(equalToConstant: 270).isActive = true
        content.wantsLayer = true
        status.translatesAutoresizingMaskIntoConstraints = false; progress.translatesAutoresizingMaskIntoConstraints = false; progress.isIndeterminate = false; progress.minValue = 0; progress.maxValue = 1
        page.translatesAutoresizingMaskIntoConstraints = false; textScroll.translatesAutoresizingMaskIntoConstraints = false
        textView.isEditable = false; textView.font = NSFont.monospacedSystemFont(ofSize: 12, weight: .regular); textScroll.documentView = textView; textScroll.hasVerticalScroller = true
        content.addSubview(page); content.addSubview(textScroll); content.addSubview(status); content.addSubview(progress)
        NSLayoutConstraint.activate([
            status.leadingAnchor.constraint(equalTo: content.leadingAnchor, constant: 10), status.bottomAnchor.constraint(equalTo: content.bottomAnchor, constant: -6),
            progress.leadingAnchor.constraint(equalTo: status.trailingAnchor, constant: 10), progress.centerYAnchor.constraint(equalTo: status.centerYAnchor), progress.widthAnchor.constraint(equalToConstant: 200),
            page.leadingAnchor.constraint(equalTo: content.leadingAnchor), page.trailingAnchor.constraint(equalTo: content.trailingAnchor), page.topAnchor.constraint(equalTo: content.topAnchor), page.bottomAnchor.constraint(equalTo: status.topAnchor, constant: -6),
            textScroll.leadingAnchor.constraint(equalTo: page.leadingAnchor), textScroll.trailingAnchor.constraint(equalTo: page.trailingAnchor), textScroll.topAnchor.constraint(equalTo: page.topAnchor), textScroll.bottomAnchor.constraint(equalTo: page.bottomAnchor)])
        fgWell.color = .labelColor; bgWell.color = .textBackgroundColor
        split.addArrangedSubview(sc); split.addArrangedSubview(content)
        window.contentView = split
        page.onLooked = { [weak self] _ in self?.markLooked() }
        table.reloadData(); window.makeKeyAndOrderFront(nil)
        let menu = NSMenu(); let item = NSMenuItem(); menu.addItem(item); let sub = NSMenu()
        sub.addItem(NSMenuItem(title: "Write report", action: #selector(writeReport), keyEquivalent: "r"))
        sub.addItem(NSMenuItem(title: "Quit", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        item.submenu = sub; NSApp.mainMenu = menu
        showPage("Glyphs")
        // fast start: the window is up; load off the main thread
        DispatchQueue.global(qos: .userInitiated).async {
            do {
                try repo.load { msg, f in DispatchQueue.main.async { self.status.stringValue = "Loading: \(msg)"; self.progress.doubleValue = f } }
                let secs = runChecks(repo, looked: []) { msg in DispatchQueue.main.async { self.status.stringValue = "Checking: \(msg)" } }
                DispatchQueue.main.async { self.sections = secs; self.status.stringValue = "\(repo.glyphs.count) glyphs. Pick a page; L marks it looked at; Command-R writes the report."; self.progress.doubleValue = 1; self.table.reloadData(); self.showPage(self.current) }
            } catch { DispatchQueue.main.async { self.status.stringValue = "Load failed: \(error.localizedDescription)" } }
        }
    }
    func finding(_ p: String) -> String {
        if let sn = pageSection[p], let s = sections.first(where: { $0.name == sn }) {
            let f = s.lines.filter { $0.status == .fail }.count, k = s.lines.filter { $0.status == .skip }.count
            return f > 0 ? "FAIL \(f)" : (k > 0 ? "SKIP \(k)" : "PASS")
        }
        if p == "Game glyphs" { return "SKIP (no data yet)" }
        if p == "Seams" { return sections.isEmpty ? "" : "see Metrics" }
        return looked.contains(p) ? "looked at" : (["Text", "Scales", "Colour", "Confusables", "Glyphs"].contains(p) ? "not looked at" : "")
    }
    func numberOfRows(in t: NSTableView) -> Int { pageNames.count }
    func tableView(_ t: NSTableView, viewFor c: NSTableColumn?, row: Int) -> NSView? {
        let tf = NSTextField(labelWithString: "\(pageNames[row])   \(finding(pageNames[row]))"); tf.lineBreakMode = .byTruncatingTail; return tf
    }
    func tableViewSelectionDidChange(_ n: Notification) { let r = table.selectedRow; if r >= 0 { showPage(pageNames[r]) } }
    func markLooked() { looked.insert(current); status.stringValue = "\(current): marked looked at"; table.reloadData() }
    func showPage(_ p: String) {
        current = p
        let drawn: [String: PageView.Kind] = ["Glyphs": .glyphs, "Confusables": .confusables, "Text": .text, "Scales": .scales, "Colour": .colour]
        if let k = drawn[p] { page.kind = k; page.isHidden = false; textScroll.isHidden = true; page.needsDisplay = true; window.makeFirstResponder(page) }
        else {
            page.isHidden = true; textScroll.isHidden = false
            var t = ""
            if p == "Report" { t = formatReport(runChecks2()) }
            else if let sn = pageSection[p], let s = sections.first(where: { $0.name == sn }) { t = "== \(s.name) ==\n" + s.lines.map { "\($0.status.rawValue) \($0.text)" }.joined(separator: "\n") }
            else if p == "Seams" { t = "SKIP Seams: tiling every joining glyph against its eight neighbours is run by tools/check.mjs (the box, block and braille checks) and its result is in the report; the picture page is not built yet.\n" }
            else if p == "Game glyphs" { t = "SKIP Game glyphs: the Plane 15 set does not exist yet (roadmap).\n" }
            else { t = sections.isEmpty ? "Loading..." : "" }
            textView.string = t
        }
    }
    func runChecks2() -> [Section] { sections.isEmpty ? [] : sections + [Section(name: "looked at (this session)", lines: pageNames.map { looked.contains($0) ? Line(status: .info, text: "\($0): looked at") : Line(status: .skip, text: "\($0): not looked at") })] }
    @objc func writeReport() {
        let text = formatReport(runChecks2())
        let out = repo.url("build/font-browser-report.txt")
        try? FileManager.default.createDirectory(at: out.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? text.write(to: out, atomically: true, encoding: .utf8)
        status.stringValue = "Wrote \(out.path)"
    }
}

let app = NSApplication.shared
let delegate = App()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.activate(ignoringOtherApps: true)
app.run()
