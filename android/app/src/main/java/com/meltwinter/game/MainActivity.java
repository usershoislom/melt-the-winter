package com.meltwinter.game;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.AtomicFile;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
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
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;

/** Shows the game from the app's own files, full screen. The page address never changes, so progress stays. */
public class MainActivity extends Activity {
    private static final String HOME = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN + "/assets/game/index.html";
    private static final int PHOTO = 1, KEEP = 3;
    private FrameLayout frame;
    private WebView web;
    private Phone phone;
    private Shop shop;
    private ValueCallback<Uri[]> photo;
    private byte[] picture;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        phone = new Phone();
        shop = new Shop(this, answer -> { if (web != null) web.evaluateJavascript("window.MeltShell&&MeltShell.heard&&MeltShell.heard(" + answer + ")", null); });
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
            // A parent picks a photo for the board of honour. The page shrinks it and keeps it on this phone.
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (photo != null) photo.onReceiveValue(null);
                photo = done;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PHOTO); }
                catch (ActivityNotFoundException e) { photo = null; return false; }
                return true;
            }
            // The game needs neither the microphone nor the camera nor the place: whatever a page asks for is refused.
            @Override public void onPermissionRequest(PermissionRequest r) { r.deny(); }
        });
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(HOME);
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == KEEP) {
            byte[] image = picture; picture = null;
            if (image == null || result != RESULT_OK || data == null || data.getData() == null) { tell("no"); return; }
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) { out.write(image); tell("ok"); } catch (IOException | RuntimeException e) { tell("error"); }
            return;
        }
        if (code != PHOTO || photo == null) return;
        Uri one = result == RESULT_OK && data != null ? data.getData() : null;
        photo.onReceiveValue(one == null ? null : new Uri[]{one});
        photo = null;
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
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); shop.again(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); }
    @Override protected void onDestroy() { shop.close(); if (web != null) { frame.removeView(web); web.destroy(); web = null; } super.onDestroy(); }

    /** Tells the page whether a picture was kept: ok, no or error. */
    private void tell(String text) {
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.MeltShell&&MeltShell.kept&&MeltShell.kept('" + text + "')", null); });
    }

    /** What the page may ask of the phone: a copy of the progress, a picture for the gallery, and what Google Play sells. */
    private class Phone {
        private final AtomicFile file = new AtomicFile(new File(getFilesDir(), "progress.json"));
        volatile String insets = "0,0,0,0";

        /** Puts a picture of the game into the gallery of this phone. Older phones ask where to put it. */
        @JavascriptInterface public void picture(String base64, String name) {
            byte[] image = Base64.decode(base64, Base64.DEFAULT);
            if (Build.VERSION.SDK_INT < 29) {
                runOnUiThread(() -> {
                    picture = image;
                    try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/jpeg").putExtra(Intent.EXTRA_TITLE, name), KEEP); }
                    catch (ActivityNotFoundException e) { picture = null; tell("error"); }
                });
                return;
            }
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, name);
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Melt It");
            Uri at = null;
            try {
                at = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                try (OutputStream out = getContentResolver().openOutputStream(at)) { out.write(image); }
                tell("ok");
            } catch (IOException | RuntimeException e) { Log.e("Melt", "picture", e); if (at != null) getContentResolver().delete(at, null, null); tell("error"); }
        }

        /** The products whose prices the page wants to know, as a JSON list. Google's answer goes to MeltShell.heard(). */
        @JavascriptInterface public void shop(String json) {
            List<String> ids = new ArrayList<>();
            try { JSONArray a = new JSONArray(json); for (int i = 0; i < a.length() && i < 60; i++) ids.add(a.getString(i)); } catch (JSONException e) { Log.e("Melt", "shop", e); return; }
            runOnUiThread(() -> shop.ask(ids));
        }

        /** Opens the payment window of Google Play for one product. */
        @JavascriptInterface public void buy(String id) { runOnUiThread(() -> shop.buy(id)); }

        /** A parent writes to the makers of the game in their own mail app. Nothing is sent before they press the button there. */
        @JavascriptInterface public void mail(String to, String subject, String text) {
            runOnUiThread(() -> {
                Uri letter = Uri.parse("mailto:" + to + "?subject=" + Uri.encode(subject) + "&body=" + Uri.encode(text));
                try { startActivity(new Intent(Intent.ACTION_SENDTO, letter)); } catch (ActivityNotFoundException e) { Log.w("Melt", "no mail app"); }
            });
        }

        @JavascriptInterface public String insets() { return insets; }

        @JavascriptInterface public synchronized String load() {
            try { return new String(file.readFully(), StandardCharsets.UTF_8); } catch (IOException e) { return ""; }
        }

        @JavascriptInterface public synchronized void save(String text) {
            FileOutputStream out = null;
            try { out = file.startWrite(); out.write(text.getBytes(StandardCharsets.UTF_8)); file.finishWrite(out); }
            catch (IOException e) { if (out != null) file.failWrite(out); Log.e("Melt", "progress copy", e); }
        }
    }
}
