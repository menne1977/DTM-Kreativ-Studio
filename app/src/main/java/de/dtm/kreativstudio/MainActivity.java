package de.dtm.kreativstudio;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.database.Cursor;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtSession;
import android.graphics.BitmapFactory;
import java.nio.FloatBuffer;
import java.util.Collections;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final int REQ_FILES = 1, REQ_PDF = 2, REQ_PERM = 3;
    private static final String START_URL = "https://appassets.androidplatform.net/assets/index.html";

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private PdfRenderer pdf;
    private ParcelFileDescriptor pdfFd;
    private boolean fullscreen = true;
    private File aiDir;
    private OrtEnvironment ortEnv;
    private OrtSession ortSession;
    private String ortModel;
    private volatile boolean aiRunning = false, aiCancel = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        // Zeichentablett-Modus: Verbindung zum PC im eigenen WLAN (ws://)
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        aiDir = new File(getCacheDir(), "ai");
        if (!aiDir.exists()) aiDir.mkdirs();
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .addPathHandler("/ai/", new WebViewAssetLoader.InternalStoragePathHandler(this, aiDir))
                .build();
        web.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                boolean imagesOnly = true;
                for (String t : params.getAcceptTypes()) {
                    if (t != null && t.length() > 0 && !t.startsWith("image")) imagesOnly = false;
                }
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(imagesOnly ? "image/*" : "*/*");
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE)
                    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    startActivityForResult(Intent.createChooser(i, "Datei wählen"), REQ_FILES);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        applyFullscreen();
        web.loadUrl(START_URL);
    }

    private void applyFullscreen() {
        View d = getWindow().getDecorView();
        if (fullscreen) {
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        } else {
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applyFullscreen();
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.dtmPause&&window.dtmPause()", null);
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        closePdf();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.dtmBack&&window.dtmBack())?'1':'0'", v -> {
            if (v == null || !v.contains("1")) finish();
        });
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_FILES) {
            if (fileCallback == null) return;
            Uri[] out = null;
            if (res == RESULT_OK && data != null) {
                ClipData clip = data.getClipData();
                if (clip != null && clip.getItemCount() > 0) {
                    out = new Uri[clip.getItemCount()];
                    for (int i = 0; i < clip.getItemCount(); i++) out[i] = clip.getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    out = new Uri[]{data.getData()};
                }
            }
            fileCallback.onReceiveValue(out);
            fileCallback = null;
        } else if (req == REQ_PDF && res == RESULT_OK && data != null && data.getData() != null) {
            openPdf(data.getData());
        }
    }

    // ---------- PDF ----------
    private void closePdf() {
        try { if (pdf != null) pdf.close(); } catch (Exception ignored) { }
        try { if (pdfFd != null) pdfFd.close(); } catch (Exception ignored) { }
        pdf = null;
        pdfFd = null;
    }

    private void openPdf(Uri uri) {
        try {
            closePdf();
            // In den Cache kopieren, damit auch Cloud-Dateien sicher lesbar sind
            File f = new File(getCacheDir(), "open.pdf");
            try (InputStream in = getContentResolver().openInputStream(uri);
                 OutputStream o = new FileOutputStream(f)) {
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            }
            pdfFd = ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
            pdf = new PdfRenderer(pdfFd);
            String name = displayName(uri);
            web.evaluateJavascript("window.onPdfOpened&&window.onPdfOpened(" + pdf.getPageCount() + "," + jsStr(name) + ")", null);
        } catch (Exception e) {
            closePdf();
            web.evaluateJavascript("window.onPdfError&&window.onPdfError(" + jsStr(String.valueOf(e.getMessage())) + ")", null);
        }
    }

    private String displayName(Uri uri) {
        String name = "Dokument.pdf";
        try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) name = c.getString(idx);
            }
        } catch (Exception ignored) { }
        return name;
    }

    private static String jsStr(String s) {
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ").replace("\r", " ") + "\"";
    }

    private File uniqueFile(File dir, String name) {
        File f = new File(dir, name);
        if (!f.exists()) return f;
        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name, ext = dot > 0 ? name.substring(dot) : "";
        for (int i = 2; i < 999; i++) {
            f = new File(dir, base + " (" + i + ")" + ext);
            if (!f.exists()) return f;
        }
        return f;
    }

    // ---------- KI-Hochskalieren (Real-ESRGAN / ONNX Runtime) ----------
    private byte[] readAsset(String path) throws Exception {
        try (InputStream in = getAssets().open(path); ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
            return bos.toByteArray();
        }
    }

    private OrtSession session(String model) throws Exception {
        if (ortSession != null && model.equals(ortModel)) return ortSession;
        if (ortSession != null) { try { ortSession.close(); } catch (Exception ignored) { } ortSession = null; }
        if (ortEnv == null) ortEnv = OrtEnvironment.getEnvironment();
        OrtSession.SessionOptions o = new OrtSession.SessionOptions();
        o.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT);
        int n = Math.max(1, Math.min(8, Runtime.getRuntime().availableProcessors()));
        o.setIntraOpNumThreads(n);
        ortSession = ortEnv.createSession(readAsset("models/" + model + ".onnx"), o);
        ortModel = model;
        return ortSession;
    }

    private void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    private void aiJob(String b64, String model, int scale, int id) {
        long t0 = System.currentTimeMillis();
        Bitmap src = null, dst = null;
        try {
            byte[] png = Base64.decode(b64, Base64.DEFAULT);
            BitmapFactory.Options bo = new BitmapFactory.Options();
            bo.inPreferredConfig = Bitmap.Config.ARGB_8888;
            src = BitmapFactory.decodeByteArray(png, 0, png.length, bo);
            if (src == null) throw new Exception("Bild nicht lesbar");
            int w = src.getWidth(), h = src.getHeight();
            int[] sp = new int[w * h];
            src.getPixels(sp, 0, w, 0, 0, w, h);
            src.recycle(); src = null;
            boolean alpha = false;
            for (int v : sp) if ((v >>> 24) != 255) { alpha = true; break; }
            int ow = w * scale, oh = h * scale;
            dst = Bitmap.createBitmap(ow, oh, Bitmap.Config.ARGB_8888);
            OrtSession sess = session(model);
            final int T = 128, P = 8;
            int tilesX = (w + T - 1) / T, tilesY = (h + T - 1) / T, total = tilesX * tilesY, done = 0;
            js("window.onAiProgress&&window.onAiProgress(" + id + ",0," + total + ",0)");
            for (int ty = 0; ty < tilesY; ty++) {
                for (int tx = 0; tx < tilesX; tx++) {
                    if (aiCancel) throw new InterruptedException();
                    int x0 = tx * T, y0 = ty * T, x1 = Math.min(w, x0 + T), y1 = Math.min(h, y0 + T);
                    int px0 = Math.max(0, x0 - P), py0 = Math.max(0, y0 - P), px1 = Math.min(w, x1 + P), py1 = Math.min(h, y1 + P);
                    int tw = px1 - px0, th = py1 - py0, plane = tw * th;
                    float[] in = new float[3 * plane];
                    for (int y = 0; y < th; y++) {
                        int row = (py0 + y) * w + px0, o = y * tw;
                        for (int x = 0; x < tw; x++) {
                            int c = sp[row + x];
                            in[o + x] = ((c >> 16) & 255) / 255f;
                            in[plane + o + x] = ((c >> 8) & 255) / 255f;
                            in[2 * plane + o + x] = (c & 255) / 255f;
                        }
                    }
                    float[] out;
                    try (OnnxTensor t = OnnxTensor.createTensor(ortEnv, FloatBuffer.wrap(in), new long[]{1, 3, th, tw});
                         OrtSession.Result r = sess.run(Collections.singletonMap("input", t))) {
                        FloatBuffer fb = ((OnnxTensor) r.get(0)).getFloatBuffer();
                        out = new float[fb.remaining()];
                        fb.get(out);
                    }
                    int W4 = tw * 4, H4 = th * 4, P4 = W4 * H4;
                    int rw = (x1 - x0) * scale;
                    int[] rowPx = new int[rw];
                    for (int oy = y0 * scale; oy < y1 * scale; oy++) {
                        for (int i = 0; i < rw; i++) {
                            int ox = x0 * scale + i;
                            float r, g, b;
                            if (scale == 4) {
                                int Y = (y0 - py0) * 4 + (oy - y0 * 4), X = (x0 - px0) * 4 + i, k = Y * W4 + X;
                                r = out[k]; g = out[P4 + k]; b = out[2 * P4 + k];
                            } else {
                                int Y = ((y0 - py0) * 2 + (oy - y0 * 2)) * 2, X = ((x0 - px0) * 2 + i) * 2, k = Y * W4 + X;
                                r = (out[k] + out[k + 1] + out[k + W4] + out[k + W4 + 1]) * 0.25f;
                                g = (out[P4 + k] + out[P4 + k + 1] + out[P4 + k + W4] + out[P4 + k + W4 + 1]) * 0.25f;
                                b = (out[2 * P4 + k] + out[2 * P4 + k + 1] + out[2 * P4 + k + W4] + out[2 * P4 + k + W4 + 1]) * 0.25f;
                            }
                            int a = 255;
                            if (alpha) {
                                float fx = (ox + 0.5f) / scale - 0.5f, fy = (oy + 0.5f) / scale - 0.5f;
                                int ix = (int) Math.floor(fx), iy = (int) Math.floor(fy);
                                float ax = fx - ix, ay = fy - iy;
                                int xa = Math.max(0, Math.min(w - 1, ix)), xb = Math.max(0, Math.min(w - 1, ix + 1));
                                int ya = Math.max(0, Math.min(h - 1, iy)), yb = Math.max(0, Math.min(h - 1, iy + 1));
                                float v = (sp[ya * w + xa] >>> 24) * (1 - ax) * (1 - ay) + (sp[ya * w + xb] >>> 24) * ax * (1 - ay)
                                        + (sp[yb * w + xa] >>> 24) * (1 - ax) * ay + (sp[yb * w + xb] >>> 24) * ax * ay;
                                a = Math.max(0, Math.min(255, Math.round(v)));
                            }
                            int R = Math.max(0, Math.min(255, Math.round(r * 255))), G = Math.max(0, Math.min(255, Math.round(g * 255))), B = Math.max(0, Math.min(255, Math.round(b * 255)));
                            rowPx[i] = (a << 24) | (R << 16) | (G << 8) | B;
                        }
                        dst.setPixels(rowPx, 0, rw, x0 * scale, oy, rw, 1);
                    }
                    done++;
                    long el = System.currentTimeMillis() - t0;
                    long eta = done > 0 ? el * (total - done) / done / 1000 : 0;
                    js("window.onAiProgress&&window.onAiProgress(" + id + "," + done + "," + total + "," + eta + ")");
                }
            }
            File[] old = aiDir.listFiles();
            if (old != null) for (File f : old) f.delete();
            String name = "ki_" + id + "_" + System.currentTimeMillis() + (alpha ? ".png" : ".jpg");
            try (OutputStream o = new FileOutputStream(new File(aiDir, name))) {
                dst.compress(alpha ? Bitmap.CompressFormat.PNG : Bitmap.CompressFormat.JPEG, 96, o);
            }
            dst.recycle(); dst = null;
            js("window.onAiDone&&window.onAiDone(" + id + "," + jsStr("https://appassets.androidplatform.net/ai/" + name) + ")");
        } catch (InterruptedException e) {
            js("window.onAiDone&&window.onAiDone(" + id + ",\"ERR:Abgebrochen\")");
        } catch (OutOfMemoryError e) {
            js("window.onAiDone&&window.onAiDone(" + id + ",\"ERR:Zu wenig Arbeitsspeicher – Bild verkleinern oder 2× wählen\")");
        } catch (Throwable e) {
            js("window.onAiDone&&window.onAiDone(" + id + "," + jsStr("ERR:" + e.getMessage()) + ")");
        } finally {
            if (src != null) src.recycle();
            if (dst != null) dst.recycle();
            aiRunning = false;
        }
    }

    // ---------- Brücke zu JavaScript ----------
    private EpsonLink epson;
    private EpsonLink ep() { if (epson == null) epson = new EpsonLink(MainActivity.this); return epson; }

    class Bridge {
        @JavascriptInterface public String localIp() {
            try {
                String best = "";
                for (java.net.NetworkInterface ni : java.util.Collections.list(java.net.NetworkInterface.getNetworkInterfaces())) {
                    if (!ni.isUp() || ni.isLoopback()) continue;
                    for (java.net.InetAddress a : java.util.Collections.list(ni.getInetAddresses())) {
                        if (a instanceof java.net.Inet4Address && a.isSiteLocalAddress()) {
                            String ip = a.getHostAddress();
                            String n = ni.getName();
                            if (n.startsWith("wlan") || n.startsWith("rndis") || n.startsWith("ap") || n.startsWith("swlan")) return ip;
                            if (best.isEmpty()) best = ip;
                        }
                    }
                }
                return best;
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void keepScreenOn(final boolean on) {
            runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
        }
        @JavascriptInterface public String epUdp(String host, int port, String b64, int timeout, boolean bc) { return ep().udp(host, port, b64, timeout, bc); }
        @JavascriptInterface public String epUsbList() { return ep().usbList(); }
        @JavascriptInterface public String epUsbOpen(String id, int idx) { return ep().usbOpen(id, idx); }
        @JavascriptInterface public int epUsbWrite(String b64, int timeout) { return ep().usbWrite(b64, timeout); }
        @JavascriptInterface public String epUsbRead(int max, int timeout) { return ep().usbRead(max, timeout); }
        @JavascriptInterface public void epUsbClose() { ep().usbClose(); }
        @JavascriptInterface
        public String saveFile(String b64, String name, String mime) {
            try {
                byte[] data = Base64.decode(b64, Base64.DEFAULT);
                boolean img = mime != null && mime.startsWith("image/");
                String folder = "DTM Kreativ-Studio";
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH,
                            (img ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS) + "/" + folder);
                    Uri col = img ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                    Uri u = getContentResolver().insert(col, v);
                    if (u == null) return "Kein Speicherplatz verfügbar";
                    try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(data); }
                    return "OK:" + (img ? "Bilder" : "Downloads") + "/" + folder;
                } else {
                    if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                        runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_PERM));
                        return "PERM";
                    }
                    File dir = new File(Environment.getExternalStoragePublicDirectory(
                            img ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS), folder);
                    if (!dir.exists()) dir.mkdirs();
                    File f = uniqueFile(dir, name);
                    try (OutputStream o = new FileOutputStream(f)) { o.write(data); }
                    MediaScannerConnection.scanFile(MainActivity.this, new String[]{f.getAbsolutePath()}, null, null);
                    return "OK:" + f.getAbsolutePath();
                }
            } catch (Exception e) {
                return String.valueOf(e.getMessage());
            }
        }

        @JavascriptInterface
        public void share(String b64, String name, String mime) {
            try {
                File dir = new File(getCacheDir(), "share");
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, name);
                try (OutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
                Uri u = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, u);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> startActivity(Intent.createChooser(i, "Teilen")));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Teilen fehlgeschlagen", Toast.LENGTH_SHORT).show());
            }
        }

        @JavascriptInterface
        public void print(String name) {
            runOnUiThread(() -> {
                try {
                    PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                    pm.print(name, web.createPrintDocumentAdapter(name), new PrintAttributes.Builder().build());
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Drucken nicht möglich", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void toggleFullscreen() {
            runOnUiThread(() -> { fullscreen = !fullscreen; applyFullscreen(); });
        }

        @JavascriptInterface
        public void keepScreenOn(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void exit() {
            runOnUiThread(MainActivity.this::finish);
        }

        @JavascriptInterface
        public String aiStart(String b64, String model, int scale, int id) {
            if (!("foto".equals(model) || "foto_details".equals(model) || "zeichnung".equals(model))) return "Unbekanntes Modell";
            if (scale != 2 && scale != 4) return "Ungültiger Faktor";
            if (aiRunning) return "Es läuft schon eine KI-Berechnung";
            aiRunning = true;
            aiCancel = false;
            Thread t = new Thread(() -> aiJob(b64, model, scale, id), "ki");
            t.setPriority(Thread.NORM_PRIORITY);
            t.start();
            return "OK";
        }

        @JavascriptInterface
        public void aiCancel() { aiCancel = true; }

        @JavascriptInterface
        public String aiMaxPixels() {
            long mem = Runtime.getRuntime().maxMemory();
            long px = (long) (mem * 0.4 / 4);
            return String.valueOf(Math.max(4000000L, Math.min(24000000L, px)));
        }

        @JavascriptInterface
        public void pickPdf() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/pdf");
                try {
                    startActivityForResult(Intent.createChooser(i, "PDF wählen"), REQ_PDF);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Keine Dateiauswahl gefunden", Toast.LENGTH_SHORT).show();
                }
            });
        }

        /** Rendert eine PDF-Seite und gibt sie als data:-URL (JPEG) zurück. */
        @JavascriptInterface
        public synchronized String pdfPage(int index, int dpi, double quality) {
            if (pdf == null) return "ERR:Kein PDF geöffnet";
            try {
                PdfRenderer.Page p = pdf.openPage(index);
                float scale = dpi / 72f;
                int w = Math.max(1, Math.round(p.getWidth() * scale));
                int h = Math.max(1, Math.round(p.getHeight() * scale));
                int max = 7000;
                if (w > max || h > max) {
                    float k = (float) max / Math.max(w, h);
                    w = Math.round(w * k);
                    h = Math.round(h * k);
                }
                Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
                bmp.eraseColor(Color.WHITE);
                p.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                p.close();
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                bmp.compress(Bitmap.CompressFormat.JPEG, (int) Math.round(Math.max(0.3, Math.min(1, quality)) * 100), bos);
                bmp.recycle();
                return "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
            } catch (Throwable e) {
                return "ERR:" + e.getMessage();
            }
        }
    }
}
