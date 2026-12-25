import UIKit
import WebKit

/// Shows the game from the app's own files, full screen. The page address never changes, so progress stays.
class GameViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private static let home = URL(string: "melt://game/index.html")!
    private let progress = ProgressFile()
    private let tap = UIImpactFeedbackGenerator(style: .light)
    private var web: WKWebView!

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    override func viewDidLoad() {
        super.viewDidLoad()
        let snow = UIColor(named: "Snow")
        view.backgroundColor = snow
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(GameFiles(), forURLScheme: "melt")
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.add(Weak(self), name: "melt")
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = snow
        web.scrollView.backgroundColor = snow
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.allowsLinkPreview = false
        #if DEBUG
        web.isInspectable = true
        #endif
        view.addSubview(web)
        open()
    }

    /// The saved copy goes into the page before the game starts. shell.js decides which copy is newer.
    private func open() {
        let scripts = web.configuration.userContentController
        scripts.removeAllUserScripts()
        if let copy = progress.load(), let data = try? JSONEncoder().encode(copy), let text = String(data: data, encoding: .utf8) {
            scripts.addUserScript(WKUserScript(source: "window.__meltSave=\(text)", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        web.load(URLRequest(url: Self.home))
    }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let what = m["what"] as? String else { return }
        switch what {
        case "save": if let text = m["text"] as? String { progress.save(text) }
        case "tap": tap.impactOccurred()
        case "copy": if let text = m["text"] as? String { UIPasteboard.general.string = text }
        default: break
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.scheme == "melt" ? .allow : .cancel)
    }

    /// The device ran out of memory for the page: open it again from the saved copy.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { open() }
}

/// Lets the page talk to the screen without keeping the screen alive forever.
private class Weak: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ t: WKScriptMessageHandler) { target = t }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { target?.userContentController(c, didReceive: m) }
}

/// A second copy of the progress, kept in the app's own folder and in the device backup.
private class ProgressFile {
    private let queue = DispatchQueue(label: "progress")
    private let url: URL = {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("progress.json")
    }()
    func load() -> String? { queue.sync { try? String(contentsOf: url, encoding: .utf8) } }
    func save(_ text: String) { queue.async { try? text.write(to: self.url, atomically: true, encoding: .utf8) } }
}

/// Serves the files of the game folder inside the app at melt://game/.
private class GameFiles: NSObject, WKURLSchemeHandler {
    private static let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json", "png": "image/png", "jpg": "image/jpeg", "svg": "image/svg+xml", "webp": "image/webp", "woff2": "font/woff2", "mp3": "audio/mpeg", "m4a": "audio/mp4", "wasm": "application/wasm"]
    private let root = Bundle.main.resourceURL!.appendingPathComponent("game").standardizedFileURL

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!, file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else { task.didFailWithError(URLError(.fileDoesNotExist)); return }
        let type = Self.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": type, "Content-Length": String(data.count)])!)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
