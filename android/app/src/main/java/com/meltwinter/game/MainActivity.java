package com.meltwinter.game;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.util.AtomicFile;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import androidx.webkit.WebViewAssetLoader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/** Shows the game from the app's own files, full screen. The page address never changes, so progress stays. */
public class MainActivity extends Activity {
    private static final String HOME = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN + "/assets/game/index.html";
    private FrameLayout frame;
    private WebView web;
    private Phone phone;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        phone = new Phone();
        frame = new FrameLayout(this);
        frame.setBackgroundColor(getColor(R.color.snow));
        setContentView(frame);
        frame.setOnApplyWindowInsetsListener((v, all) -> { measure(all); return all; });
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        openGame();
    }

    private void openGame() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.snow));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(phone, "MeltNative");
        WebViewAssetLoader files = new WebViewAssetLoader.Builder().addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return files.shouldInterceptRequest(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !WebViewAssetLoader.DEFAULT_DOMAIN.equals(r.getUrl().getHost()); }
            // The phone ran out of memory for the page: open it again, progress is in the saved copy.
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { frame.removeView(v); v.destroy(); if (v == web) { web = null; if (!isFinishing()) openGame(); } return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) { if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.e("Melt", m.message() + " @" + m.sourceId() + ":" + m.lineNumber()); return true; }
        });
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(HOME);
    }

    /** Tells the page how much the camera cut-out covers, and lifts it above the keyboard. */
    @SuppressWarnings("deprecation")
    private void measure(WindowInsets all) {
        float d = getResources().getDisplayMetrics().density;
        int l, t, r, b, keys = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = all.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.systemBars());
            l = i.left; t = i.top; r = i.right; b = i.bottom; keys = all.getInsets(WindowInsets.Type.ime()).bottom;
        } else { l = all.getSystemWindowInsetLeft(); t = all.getSystemWindowInsetTop(); r = all.getSystemWindowInsetRight(); b = all.getSystemWindowInsetBottom(); }
        frame.setPadding(0, 0, 0, keys);
        phone.insets = String.format(Locale.ROOT, "%.1f,%.1f,%.1f,%.1f", t / d, r / d, (keys > 0 ? 0 : b) / d, l / d);
        if (web != null) web.evaluateJavascript("window.MeltShell&&MeltShell.insets(" + phone.insets + ")", null);
    }

    @SuppressWarnings("deprecation")
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    private void back() {
        if (web == null) { moveTaskToBack(true); return; }
        web.evaluateJavascript("!!(window.MeltShell&&MeltShell.back())", done -> { if (!"true".equals(done)) moveTaskToBack(true); });
    }

    @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }
    @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) fullScreen(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onPause() { if (web != null) web.onPause(); phone.hush(); super.onPause(); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); }
    @Override protected void onDestroy() { if (web != null) { frame.removeView(web); web.destroy(); web = null; } phone.close(); super.onDestroy(); }

    /** What the page may ask of the phone: keep a copy of the progress and read a task aloud. */
    private class Phone {
        private final AtomicFile file = new AtomicFile(new File(getFilesDir(), "progress.json"));
        volatile String insets = "0,0,0,0";
        private TextToSpeech voice;
        private boolean ready;
        private Runnable waiting;

        @JavascriptInterface public String insets() { return insets; }

        @JavascriptInterface public synchronized String load() {
            try { return new String(file.readFully(), StandardCharsets.UTF_8); } catch (IOException e) { return ""; }
        }

        @JavascriptInterface public synchronized void save(String text) {
            FileOutputStream out = null;
            try { out = file.startWrite(); out.write(text.getBytes(StandardCharsets.UTF_8)); file.finishWrite(out); }
            catch (IOException e) { if (out != null) file.failWrite(out); Log.e("Melt", "progress copy", e); }
        }

        @JavascriptInterface public void speak(String text, String lang, float rate) {
            runOnUiThread(() -> {
                // Without a voice for this language it stays silent: a wrong one would garble the words.
                Runnable say = () -> { if (voice.setLanguage(Locale.forLanguageTag(lang)) < TextToSpeech.LANG_AVAILABLE) { Log.w("Melt", "no voice for " + lang); return; } voice.setSpeechRate(rate); voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "task"); };
                if (ready) { say.run(); return; }
                waiting = say;
                if (voice == null) voice = new TextToSpeech(MainActivity.this, code -> runOnUiThread(() -> { ready = code == TextToSpeech.SUCCESS && voice != null; if (ready && waiting != null) waiting.run(); waiting = null; }));
            });
        }

        @JavascriptInterface public void hush() { runOnUiThread(() -> { waiting = null; if (ready) voice.stop(); }); }

        void close() { if (voice != null) { voice.shutdown(); voice = null; ready = false; } }
    }
}
