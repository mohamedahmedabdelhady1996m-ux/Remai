package com.remai.shell;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.RenderProcessGoneDetail;
import android.widget.FrameLayout;

import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.graphics.PathParser;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Shows the app that is packed in the APK. The first thing on screen is the page of the entrance, drawn by Android itself from outlines, so there is no blank moment and no picture. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", ORIGIN = "https://" + HOST;
    private static final int PICK = 1;
    private static final boolean SHOP = BuildConfig.HOME.equals("/shop/");
    private static final int PAGE = SHOP ? 0xFF6E0F36 : 0xFFF6D5D6;
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        String[] t = {"html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "webmanifest", "application/manifest+json", "webp", "image/webp", "png", "image/png",
            "jpg", "image/jpeg", "ico", "image/x-icon", "svg", "image/svg+xml", "woff2", "font/woff2", "ttf", "font/ttf", "wasm", "application/wasm", "onnx", "application/octet-stream", "txt", "text/plain"};
        for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]);
    }

    private FrameLayout root;
    private WebView web;
    private View room;
    private ValueCallback<Uri[]> picked;
    private Uri shot;
    private volatile String insets = "{\"top\":0,\"right\":0,\"bottom\":0,\"left\":0}";
    private boolean loaded;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(null);
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true); // for try-studio.mjs; never in the APKs people get
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        bars(!SHOP);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        root = new FrameLayout(this);
        root.setBackgroundColor(PAGE);
        setContentView(root);
        room = new First(this);
        open();
        root.addView(room, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, all) -> {
            Insets s = all.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()), k = all.getInsets(WindowInsetsCompat.Type.ime());
            boolean typing = k.bottom > s.bottom;
            root.setPadding(0, 0, 0, typing ? k.bottom : 0);
            float d = getResources().getDisplayMetrics().density;
            insets = "{\"top\":" + Math.round(s.top / d) + ",\"right\":" + Math.round(s.right / d) + ",\"bottom\":" + (typing ? 0 : Math.round(s.bottom / d)) + ",\"left\":" + Math.round(s.left / d) + "}";
            if (loaded) web.evaluateJavascript("window.dispatchEvent(new Event('remai-insets'))", null);
            else { loaded = true; web.loadUrl(ORIGIN + BuildConfig.HOME); }
            return WindowInsetsCompat.CONSUMED;
        });
        root.postDelayed(this::reveal, 9000); // whatever happens, never leave the picture over the app
    }

    /** What first.txt holds, exactly where the web page draws it: the logo for the owners' app, and for the shop the first letter of the entrance, as large as the screen (`page` in the buyer's index.html). Each line: paint, x, y, outline. A paint is one colour, or x1,y1,x2,y2 and the stops of a gradient. */
    private class First extends View {
        private final List<Path> paths = new ArrayList<>();
        private final List<Paint> paints = new ArrayList<>();
        private final Paint page = new Paint(Paint.DITHER_FLAG);
        First(Context c) {
            super(c);
            try (BufferedReader in = new BufferedReader(new InputStreamReader(getAssets().open("first.txt"), StandardCharsets.UTF_8))) {
                for (String line; (line = in.readLine()) != null; ) {
                    String[] p = line.split(" ", 4);
                    Path path = PathParser.createPathFromPathData(p[3]);
                    path.setFillType(Path.FillType.EVEN_ODD);
                    path.offset(Float.parseFloat(p[1]), Float.parseFloat(p[2]));
                    paths.add(path); paints.add(paint(p[0]));
                }
            } catch (IOException | RuntimeException e) { /* the page alone will do */ }
        }
        private Paint paint(String s) {
            Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
            if (s.startsWith("#")) { paint.setColor(Color.parseColor(s)); return paint; }
            String[] v = s.split(",");
            int n = v.length - 4;
            int[] colours = new int[n]; float[] at = new float[n];
            for (int i = 0; i < n; i++) { String[] stop = v[i + 4].split("="); at[i] = Float.parseFloat(stop[0]); colours[i] = Color.parseColor(stop[1]); }
            paint.setShader(new LinearGradient(Float.parseFloat(v[0]), Float.parseFloat(v[1]), Float.parseFloat(v[2]), Float.parseFloat(v[3]), colours, at, Shader.TileMode.CLAMP));
            return paint;
        }
        @Override protected void onSizeChanged(int w, int h, int a, int b) {
            if (SHOP) page.setColor(PAGE); else if (w > 0) page.setShader(new RadialGradient(w * .42f, h * .34f, h * .72f, new int[]{0xFFF8DCDB, 0xFFF2C6CA, 0xFFE8B1B9}, new float[]{0, .6f, 1}, Shader.TileMode.CLAMP));
        }
        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), h = getHeight(), k = Math.min(w * .9f, h * .62f) / 1560;
            c.drawRect(0, 0, w, h, page);
            if (SHOP) {
                if (paths.isEmpty()) return;
                RectF b = new RectF(); paths.get(0).computeBounds(b, true); b.inset(-3, -3);
                float wide = Math.min(w, h) * 1.02f;
                c.translate((w - wide) / 2, h * .05f); c.scale(wide / b.width(), h * .9f / b.height()); c.translate(-b.left, -b.top);
            } else { c.translate(w / 2 - 722 * k, h * .42f - 672 * k); c.scale(k, k); }
            for (int i = 0; i < paths.size(); i++) c.drawPath(paths.get(i), paints.get(i));
        }
    }
    private void bars(boolean day) {
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(day);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightNavigationBars(day);
    }
    private void reveal() {
        if (room == null) return;
        View r = room; room = null;
        r.animate().alpha(0).setDuration(SHOP ? 120 : 420).withEndAction(() -> root.removeView(r));
    }

    @SuppressLint({"SetJavaScriptEnabled"})
    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(PAGE);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "RemaiShell");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        root.addView(web, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    /** What the page may ask of the phone. Only our own page ever loads in this window. */
    private class Bridge {
        @JavascriptInterface public String insets() { return insets; }
        @JavascriptInterface public void ready() { runOnUiThread(MainActivity.this::reveal); }
        /** The entrance has opened on the light store: the phone's own bars turn dark. */
        @JavascriptInterface public void day() { runOnUiThread(() -> bars(true)); }
        @JavascriptInterface public void share(String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }
    }

    private class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath() == null ? "/" : u.getPath(), last = path.substring(path.lastIndexOf('/') + 1);
            int dot = last.lastIndexOf('.');
            String type = dot < 0 ? null : TYPES.get(last.substring(dot + 1).toLowerCase());
            boolean page = type == null;
            try {
                InputStream in = getAssets().open("www" + (page ? BuildConfig.HOME + "index.html" : path));
                Map<String, String> h = new HashMap<>();
                h.put("Cache-Control", page ? "no-store" : "max-age=31536000");
                String t = page ? "text/html" : type;
                return new WebResourceResponse(t, t.startsWith("text/") || t.contains("json") ? "utf-8" : null, 200, "OK", h, in);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
            }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            if (HOST.equals(q.getUrl().getHost())) return false;
            String s = q.getUrl().getScheme();
            if ("https".equals(s) || "tel".equals(s) || "mailto".equals(s) || "whatsapp".equals(s)) try { startActivity(new Intent(Intent.ACTION_VIEW, q.getUrl())); } catch (ActivityNotFoundException ignored) { }
            return true;
        }
        /** Android may stop the page to free memory: open it again instead of closing the app. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            root.removeView(v); v.destroy(); open(); web.loadUrl(ORIGIN + BuildConfig.HOME);
            return true;
        }
    }

    private class Chrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
            if (picked != null) picked.onReceiveValue(null);
            picked = done; shot = null;
            Intent i;
            if (p.isCaptureEnabled()) {
                File dir = new File(getCacheDir(), "camera"); dir.mkdirs();
                shot = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", new File(dir, System.currentTimeMillis() + ".jpg"));
                i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, shot).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(ClipData.newRawUri("", shot));
            } else {
                i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            }
            try { startActivityForResult(i, PICK); } catch (ActivityNotFoundException e) { picked.onReceiveValue(null); picked = null; }
            return true;
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PICK || picked == null) return;
        List<Uri> got = new ArrayList<>();
        if (result == RESULT_OK) {
            if (shot != null) got.add(shot);
            else if (data != null && data.getClipData() != null) for (int i = 0; i < data.getClipData().getItemCount(); i++) got.add(data.getClipData().getItemAt(i).getUri());
            else if (data != null && data.getData() != null) got.add(data.getData());
        }
        picked.onReceiveValue(got.isEmpty() ? null : got.toArray(new Uri[0]));
        picked = null;
    }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }
}
