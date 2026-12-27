import AppKit
import WebKit
import Foundation

// Run with a local copy of the complete game. No Safari or user profile data is used.
final class Check: NSObject, WKNavigationDelegate {
    let file: URL
    let script: String
    let view: WKWebView
    init(html: String, js: String) throws {
        file = URL(fileURLWithPath: html)
        script = try String(contentsOfFile: js, encoding: .utf8)
        let conf = WKWebViewConfiguration()
        conf.websiteDataStore = WKWebsiteDataStore.nonPersistent()
        let dimensions = CommandLine.arguments.dropFirst(3).compactMap { Double($0) }
        let width = dimensions.first ?? 1024
        let height = dimensions.dropFirst().first ?? 768
        view = WKWebView(frame: NSRect(x:0, y:0, width:width, height:height), configuration:conf)
        super.init()
        view.navigationDelegate = self
    }
    func run() {
        view.loadFileURL(file, allowingReadAccessTo: file)
        DispatchQueue.main.asyncAfter(deadline: .now()+35){ print("TIMEOUT");exit(2) }
    }
    func webView(_ webView: WKWebView,didFailProvisionalNavigation navigation: WKNavigation!,withError error: Error){print(error);exit(1)}
    func webView(_ webView: WKWebView,didFinish navigation: WKNavigation!) {
        webView.evaluateJavaScript(script) { value,error in
            if let e=error { print(e as NSError);exit(1) }
            print(value ?? "No return value")
            if let text = value as? String, let data = text.data(using: .utf8),
               let fields = try? JSONSerialization.jsonObject(with: data) as? [String:Any],
               let warnings = fields["warnings"] as? [String], !warnings.isEmpty { exit(1) }
            exit(0)
        }
    }
}
let app=NSApplication.shared
app.setActivationPolicy(.prohibited)
let test=try Check(html:CommandLine.arguments[1],js:CommandLine.arguments[2])
test.run()
app.run()
