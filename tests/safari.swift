// Le moteur WebKit fourni par macOS, pour voir et mesurer une page (Playwright n’a pas WebKit ici).
// Attention : sur macOS 13 c'est celui de Safari 16.6, pas forcément celui du Safari installé.
// swiftc -O tests/safari.swift -o /tmp/safari && /tmp/safari <url> <largeur> <hauteur> [<attente ms> <javascript ou -> <capture.png ou ->]...
import Cocoa
import WebKit
let a = CommandLine.arguments
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let W = Double(a[2])!, H = Double(a[3])!
let conf = WKWebViewConfiguration(); conf.websiteDataStore = .nonPersistent()
class J: NSObject, WKScriptMessageHandler { func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) { print("ERREUR", m.body) } }
conf.userContentController.add(J(), name: "err")
conf.userContentController.addUserScript(WKUserScript(source: "addEventListener('error',e=>webkit.messageHandlers.err.postMessage(String(e.message)+' '+(e.filename||'')));addEventListener('unhandledrejection',e=>webkit.messageHandlers.err.postMessage('rejet '+e.reason))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
let v = WKWebView(frame: NSRect(x: 0, y: 0, width: W, height: H), configuration: conf)
let s = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
if v.responds(to: s) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void; unsafeBitCast(v.method(for: s), to: F.self)(v, s, false) }
let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.borderless], backing: .buffered, defer: false)
w.contentView = v; w.ignoresMouseEvents = true; w.orderBack(nil)
v.load(URLRequest(url: URL(string: a[1])!))
var i = 4
func suite() {
  if i + 2 >= a.count { exit(0) }
  let ms = Int(a[i])!, js = a[i+1], png = a[i+2]; i += 3
  DispatchQueue.main.asyncAfter(deadline: .now() + .milliseconds(ms)) {
    let photo = {
      if png == "-" { suite(); return }
      v.takeSnapshot(with: nil) { im, e in
        if let im = im, let t = im.tiffRepresentation, let r = NSBitmapImageRep(data: t) { try! r.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: png)) } else { print("photo ratée", e as Any) }
        suite()
      }
    }
    if js == "-" { photo() } else { v.evaluateJavaScript(js) { r, e in if let r = r { print(r) }; if let e = e as NSError? { print("js", e.userInfo) }; photo() } }
  }
}
suite()
DispatchQueue.main.asyncAfter(deadline: .now() + 90) { print("trop long"); exit(1) }
app.run()
