package com.meltwinter.game;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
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
import java.util.Arrays;
import java.util.Locale;

/** Shows the game from the app's own files, full screen. The page address never changes, so progress stays. */
public class MainActivity extends Activity {
    private static final String HOME = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN + "/assets/game/index.html";
    private static final int PHOTO = 1, MICROPHONE = 2, KEEP = 3;
    private FrameLayout frame;
    private WebView web;
    private Phone phone;
    private ValueCallback<Uri[]> photo;
    private PermissionRequest voice;
    private boolean asking;
    private volatile Ear ear;
    private byte[] picture;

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
            // A parent picks a photo for the board of honour. The page shrinks it and keeps it on this phone.
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (photo != null) photo.onReceiveValue(null);
                photo = done;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PHOTO); }
                catch (ActivityNotFoundException e) { photo = null; return false; }
                return true;
            }
            // Voice tasks: only the microphone, only for the game's own page, and only after the phone has asked the person.
            @Override public void onPermissionRequest(PermissionRequest r) {
                boolean ours = WebViewAssetLoader.DEFAULT_DOMAIN.equals(r.getOrigin().getHost()) && Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE);
                if (!ours) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); return; }
                if (voice != null) voice.deny();
                voice = r;
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MICROPHONE);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (voice == r) voice = null; }
        });
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(HOME);
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == KEEP) {
            byte[] image = picture; picture = null;
            if (image == null || result != RESULT_OK || data == null || data.getData() == null) { tell("kept", "no"); return; }
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) { out.write(image); tell("kept", "ok"); } catch (IOException | RuntimeException e) { tell("kept", "error"); }
            return;
        }
        if (code != PHOTO || photo == null) return;
        Uri one = result == RESULT_OK && data != null ? data.getData() : null;
        photo.onReceiveValue(one == null ? null : new Uri[]{one});
        photo = null;
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] answers) {
        super.onRequestPermissionsResult(code, names, answers);
        if (code != MICROPHONE) return;
        if (asking) { asking = false; if (answers.length > 0 && answers[0] == PackageManager.PERMISSION_GRANTED) listen(); else tell("state", "denied"); }
        if (voice == null) return;
        if (answers.length > 0 && answers[0] == PackageManager.PERMISSION_GRANTED) voice.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else voice.deny();
        voice = null;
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
    @Override protected void onPause() { hush(); if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); }
    @Override protected void onDestroy() { hush(); if (web != null) { frame.removeView(web); web.destroy(); web = null; } super.onDestroy(); }

    /** Says something to the page: about the microphone (state, sound) or about a picture (kept). Texts are only our own words and base64. */
    private void tell(String what, String text) {
        String code = "kept".equals(what) ? "window.MeltShell&&MeltShell.kept&&MeltShell.kept('" + text + "')" : "window.MeltEar&&MeltEar." + what + "('" + text + "')";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); });
    }

    private void listen() { hush(); Ear e = new Ear(); ear = e; e.start(); }
    private void hush() { Ear e = ear; ear = null; if (e != null) e.on = false; }

    /** The microphone for voice tasks. The sound goes straight to the page in pieces of an eighth of a second and is not kept. */
    private class Ear extends Thread {
        volatile boolean on = true;
        @Override public void run() {
            AudioRecord r = null;
            // The source made for speech first: no phone call mode and no filters that eat a child's voice.
            for (int source : new int[]{MediaRecorder.AudioSource.VOICE_RECOGNITION, MediaRecorder.AudioSource.MIC}) {
                try {
                    int least = AudioRecord.getMinBufferSize(16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                    r = new AudioRecord(source, 16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(least, 16000));
                    if (r.getState() == AudioRecord.STATE_INITIALIZED) { r.startRecording(); if (r.getRecordingState() == AudioRecord.RECORDSTATE_RECORDING) break; }
                } catch (SecurityException | IllegalArgumentException | IllegalStateException e) { Log.e("Melt", "microphone", e); }
                if (r != null) r.release();
                r = null;
            }
            if (r == null) { if (on) tell("state", "error"); return; }
            if (on) tell("state", "on");
            byte[] piece = new byte[4000];
            while (on) {
                int got = 0;
                while (on && got < piece.length) { int n = r.read(piece, got, piece.length - got); if (n <= 0) { on = false; break; } got += n; }
                if (on) tell("sound", Base64.encodeToString(piece, Base64.NO_WRAP));
            }
            try { r.stop(); } catch (IllegalStateException e) { /* it has stopped by itself */ }
            r.release();
        }
    }

    /** What the page may ask of the phone: a copy of the progress, the microphone, a picture for the gallery. */
    private class Phone {
        private final AtomicFile file = new AtomicFile(new File(getFilesDir(), "progress.json"));
        volatile String insets = "0,0,0,0";

        @JavascriptInterface public void mic(boolean on) {
            runOnUiThread(() -> {
                if (!on) { hush(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { listen(); return; }
                asking = true;
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MICROPHONE);
            });
        }

        /** Puts a picture of the game into the gallery of this phone. Older phones ask where to put it. */
        @JavascriptInterface public void picture(String base64, String name) {
            byte[] image = Base64.decode(base64, Base64.DEFAULT);
            if (Build.VERSION.SDK_INT < 29) {
                runOnUiThread(() -> {
                    picture = image;
                    try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/jpeg").putExtra(Intent.EXTRA_TITLE, name), KEEP); }
                    catch (ActivityNotFoundException e) { picture = null; tell("kept", "error"); }
                });
                return;
            }
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, name);
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Melt the winter");
            Uri at = null;
            try {
                at = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                try (OutputStream out = getContentResolver().openOutputStream(at)) { out.write(image); }
                tell("kept", "ok");
            } catch (IOException | RuntimeException e) { Log.e("Melt", "picture", e); if (at != null) getContentResolver().delete(at, null, null); tell("kept", "error"); }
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
