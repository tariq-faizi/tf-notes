package com.tariqfaizi.notes;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.res.Configuration;
import android.database.Cursor;
import android.os.Build;
import android.provider.OpenableColumns;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import tf.about.AboutLinks;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.util.Base64;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.print.PdfMaker;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * TF Notes — a thin native shell. The whole app (HTML/CSS/JS/fonts) is in assets and runs offline.
 * This class provides: durable file storage for the notes, the system pickers for pictures and text files,
 * PDF/picture export through the WebView print adapter, sharing, and the hooks that make auto-save safe
 * (onPause → TN.flush). No permissions and no network access.
 */
public class MainActivity extends Activity {
    private static final int REQ_CHOOSER = 11, REQ_SAVE_TEXT = 12, REQ_PICK_TEXT = 13, REQ_SAVE_PDF = 14, REQ_SAVE_BYTES = 15, REQ_SAVE_IMAGE = 16;
    private static final long MAX_IMPORT = 2L * 1024 * 1024;

    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private ValueCallback<Uri[]> chooserCb;
    private String pendingId, pendingText, pickedText;
    private File lastPdf, pendingFile;
    private byte[] pendingBytes;
    private String sharedText;
    private boolean away, wasStopped;      // away = a picker or share sheet of our own is on top
    private final java.util.ArrayList<File> lastImages = new java.util.ArrayList<File>();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setLayoutParams(new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(true);          // bundled fonts and scripts are loaded from the assets folder
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);

        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !"file".equals(r.getUrl().getScheme());   // never navigate away from the app
            }
            @SuppressWarnings("deprecation")
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return url == null || !url.startsWith("file:");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (chooserCb != null) chooserCb.onReceiveValue(null);
                chooserCb = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("image/*");
                    go(Intent.createChooser(i, "Picture"), REQ_CHOOSER);
                } catch (Throwable t) {
                    chooserCb = null;
                    return false;
                }
                return true;
            }
        });
        readShared(getIntent());
        web.loadUrl("file:///android_asset/index.html");   // notes live in files, so a fresh load never loses anything
    }

    /* text shared from another app (Share → TF Notes) becomes a new note */
    private void readShared(Intent in) {
        try {
            if (in != null && Intent.ACTION_SEND.equals(in.getAction()) && in.getType() != null && in.getType().startsWith("text/")) {
                CharSequence t = in.getCharSequenceExtra(Intent.EXTRA_TEXT);
                String sub = in.getStringExtra(Intent.EXTRA_SUBJECT);
                if (t != null && t.length() > 0) sharedText = (sub != null && sub.length() > 0 && !t.toString().startsWith(sub) ? sub + "\n" : "") + t;
                in.setAction(Intent.ACTION_MAIN);
            }
        } catch (Throwable ignored) {}
    }
    @Override protected void onNewIntent(Intent in) {
        super.onNewIntent(in);
        readShared(in);
        if (sharedText != null) js("try{TN.foreground()}catch(e){}");
    }
    private void js(String code) { try { web.evaluateJavascript(code, null); } catch (Throwable ignored) {} }

    @Override protected void onStop() {
        if (!away) { wasStopped = true; js("try{TN.background()}catch(e){}"); }
        else js("try{TN.flush()}catch(e){}");
        super.onStop();
    }
    @Override protected void onStart() {
        super.onStart();
        away = false;
        if (wasStopped) { wasStopped = false; js("try{TN.foreground()}catch(e){}"); }
    }
    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        js("try{TN.systemTheme()}catch(e){}");
    }
    private void go(Intent i, int req) { away = true; startActivityForResult(i, req); }
    private void go(Intent i) { away = true; startActivity(i); }
    private String nameOf(Uri uri) {
        Cursor c = null;
        try {
            c = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null);
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Throwable ignored) {
        } finally { try { if (c != null) c.close(); } catch (Throwable ignored) {} }
        return null;
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(window.TN&&TN.back)?TN.back():false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
        });
    }

    @Override protected void onPause() {
        js("try{TN.flush&&TN.flush()}catch(e){}");      // auto-save: whatever is on the page is written before the app leaves the screen
        super.onPause();
    }

    @Override protected void onDestroy() {
        try { web.destroy(); } catch (Throwable ignored) {}
        super.onDestroy();
    }

    /* ---------- results from the system pickers ---------- */
    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        Uri uri = (res == RESULT_OK && data != null) ? data.getData() : null;
        if (req == REQ_CHOOSER) {
            if (chooserCb != null) { chooserCb.onReceiveValue(uri != null ? new Uri[]{uri} : null); chooserCb = null; }
            return;
        }
        final String id = pendingId; pendingId = null;
        if (id == null) return;
        if (req == REQ_SAVE_TEXT) {
            boolean ok = false;
            if (uri != null && pendingText != null) {
                try {
                    OutputStream o = getContentResolver().openOutputStream(uri, "w");
                    o.write(pendingText.getBytes("UTF-8")); o.close(); ok = true;
                } catch (Throwable ignored) {}
            }
            pendingText = null;
            callback(id, ok, null);
        } else if (req == REQ_PICK_TEXT) {
            boolean ok = false;
            if (uri != null) {
                try {
                    InputStream in = getContentResolver().openInputStream(uri);
                    byte[] b = readAll(in, MAX_IMPORT); in.close();
                    pickedText = new String(b, "UTF-8"); ok = true;
                } catch (Throwable ignored) {}
            }
            callback(id, ok, ok ? nameOf(uri) : null);
        } else if (req == REQ_SAVE_BYTES) {
            boolean ok = false;
            if (uri != null && pendingBytes != null) {
                try {
                    OutputStream o = getContentResolver().openOutputStream(uri, "w");
                    o.write(pendingBytes); o.close(); ok = true;
                } catch (Throwable ignored) {}
            }
            pendingBytes = null;
            callback(id, ok, null);
        } else if (req == REQ_SAVE_PDF || req == REQ_SAVE_IMAGE) {
            boolean ok = false;
            File src = req == REQ_SAVE_PDF ? lastPdf : pendingFile;
            pendingFile = null;
            if (uri != null && src != null && src.isFile()) {
                try {
                    InputStream in = new FileInputStream(src);
                    OutputStream o = getContentResolver().openOutputStream(uri, "w");
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                    o.close(); in.close(); ok = true;
                } catch (Throwable ignored) {}
            }
            callback(id, ok, null);
        }
    }

    private static byte[] readAll(InputStream in, long max) throws Exception {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[65536]; int n; long total = 0;
        while ((n = in.read(buf)) > 0) { total += n; if (total > max) throw new Exception("too large"); bo.write(buf, 0, n); }
        return bo.toByteArray();
    }

    private void callback(final String id, final boolean ok, final String data) {
        ui.post(new Runnable() { @Override public void run() {
            try {
                web.evaluateJavascript("TN.native._cb(" + JSONObject.quote(id) + "," + (ok ? "true" : "false") + "," + (data == null ? "null" : JSONObject.quote(data)) + ")", null);
            } catch (Throwable ignored) {}
        }});
    }

    /* ---------- book storage: one small file per key, inside the app's private folder ---------- */
    private File storeDir() { File d = new File(getFilesDir(), "store"); if (!d.isDirectory()) d.mkdirs(); return d; }
    private static String safeKey(String k) { return k == null ? "_" : k.replaceAll("[^A-Za-z0-9_\\-]", "_"); }

    private static PrintAttributes attrs(int wMils, int hMils) {
        if (wMils < 1000) wMils = 8268; if (hMils < 1000) hMils = 11693;
        return new PrintAttributes.Builder()
                .setMediaSize(new PrintAttributes.MediaSize("tfnote", "Note page", wMils, hMils))
                .setResolution(new PrintAttributes.Resolution("pdf", "pdf", 600, 600))
                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                .build();
    }
    private static String safeFile(String name) {
        String n = name == null ? "" : name.replaceAll("[\\\\/:*?\"<>|\\n\\r\\t]", " ").trim();
        if (n.length() > 60) n = n.substring(0, 60).trim();
        return n.length() == 0 ? "note" : n;
    }
    public class Bridge {
        @JavascriptInterface public String kvGet(String key) {
            File f = new File(storeDir(), safeKey(key));
            if (!f.isFile()) return null;
            try { InputStream in = new FileInputStream(f); byte[] b = readAll(in, Long.MAX_VALUE); in.close(); return new String(b, "UTF-8"); }
            catch (Throwable t) { return null; }
        }
        @JavascriptInterface public boolean kvSet(String key, String value) {
            File dir = storeDir(), f = new File(dir, safeKey(key)), tmp = new File(dir, safeKey(key) + ".tmp~");
            try {
                FileOutputStream o = new FileOutputStream(tmp);
                o.write((value == null ? "" : value).getBytes("UTF-8"));
                o.flush(); try { o.getFD().sync(); } catch (Throwable ignored) {}
                o.close();
                if (!tmp.renameTo(f)) { f.delete(); if (!tmp.renameTo(f)) return false; }
                return true;
            } catch (Throwable t) { tmp.delete(); return false; }
        }
        @JavascriptInterface public void kvDel(String key) { new File(storeDir(), safeKey(key)).delete(); }
        @JavascriptInterface public String kvKeys(String prefix) {
            JSONArray a = new JSONArray();
            String[] names = storeDir().list();
            if (names != null) for (String n : names) if (!n.endsWith(".tmp~") && (prefix == null || n.startsWith(prefix))) a.put(n);
            return a.toString();
        }
        @JavascriptInterface public void toast(final String m) {
            ui.post(new Runnable() { @Override public void run() { Toast.makeText(MainActivity.this, m, Toast.LENGTH_SHORT).show(); } });
        }
        @JavascriptInterface public void exit() { ui.post(new Runnable() { @Override public void run() { finish(); } }); }

        @JavascriptInterface public boolean isNight() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        }
        /* the status bar and the navigation bar take the colour of what is on the screen */
        @JavascriptInterface public void setBars(final String color, final boolean light) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    int c = Color.parseColor(color);
                    Window w = getWindow();
                    boolean icons = Build.VERSION.SDK_INT >= 23;      // dark icons on a light bar need Android 6
                    w.setStatusBarColor(light && !icons ? 0xff5f6368 : c);
                    w.setNavigationBarColor(light && Build.VERSION.SDK_INT < 26 ? 0xff000000 : c);
                    View d = w.getDecorView();
                    int f = d.getSystemUiVisibility();
                    if (icons) f = light ? (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
                    if (Build.VERSION.SDK_INT >= 26) f = light ? (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                    d.setSystemUiVisibility(f);
                } catch (Throwable ignored) {}
            }});
        }
        @JavascriptInterface public void keepOn(final boolean on) {
            ui.post(new Runnable() { @Override public void run() {
                try { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); } catch (Throwable ignored) {}
            }});
        }
        @JavascriptInterface public void copyText(final String text) {
            ui.post(new Runnable() { @Override public void run() {
                try { ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("TF Notes", text)); } catch (Throwable ignored) {}
            }});
        }
        @JavascriptInterface public void shareText(final String subject, final String text) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_SUBJECT, subject);
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    go(Intent.createChooser(i, subject));
                } catch (Throwable t) { Toast.makeText(MainActivity.this, "Share failed", Toast.LENGTH_SHORT).show(); }
            }});
        }
        @JavascriptInterface public String takeShared() { String t = sharedText; sharedText = null; return t; }
        /* About the developer: contact links open outside the app */
        @JavascriptInterface public void openLink(final String url) {
            ui.post(new Runnable() { @Override public void run() { away = true; if (!AboutLinks.open(MainActivity.this, url)) away = false; } });
        }

        /* text file: the user chooses where the file goes (Storage Access Framework, no storage permission needed) */
        @JavascriptInterface public void saveText(final String id, final String name, final String mime, final String text) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    pendingId = id; pendingText = text;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType(mime == null ? "text/plain" : mime);
                    i.putExtra(Intent.EXTRA_TITLE, name);
                    go(i, REQ_SAVE_TEXT);
                } catch (Throwable t) { pendingId = null; pendingText = null; callback(id, false, null); }
            }});
        }
        @JavascriptInterface public void pickText(final String id) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    pendingId = id;
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("text/*");
                    go(i, REQ_PICK_TEXT);
                } catch (Throwable t) { pendingId = null; callback(id, false, null); }
            }});
        }
        @JavascriptInterface public String takePicked() { String t = pickedText; pickedText = null; return t; }

        /* PDF: the pages are already laid out in the page (print styles); write them straight to a file */
        @JavascriptInterface public void makePdf(final String id, final String name, final int wMils, final int hMils) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    File dir = new File(getCacheDir(), "exports");
                    if (!dir.isDirectory()) dir.mkdirs();
                    File[] old = dir.listFiles();
                    if (old != null) for (File f : old) f.delete();
                    final File out = new File(dir, safeFile(name) + ".pdf");
                    PrintDocumentAdapter ad = web.createPrintDocumentAdapter(safeFile(name));
                    PdfMaker.write(ad, attrs(wMils, hMils), out, new PdfMaker.Done() {
                        @Override public void result(boolean ok, String message) {
                            lastPdf = ok ? out : null;
                            callback(id, ok, message);
                        }
                    });
                } catch (Throwable t) {
                    callback(id, false, String.valueOf(t));
                }
            }});
        }
        @JavascriptInterface public void savePdf(final String id) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    if (lastPdf == null || !lastPdf.isFile()) { callback(id, false, null); return; }
                    pendingId = id;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("application/pdf");
                    i.putExtra(Intent.EXTRA_TITLE, lastPdf.getName());
                    go(i, REQ_SAVE_PDF);
                } catch (Throwable t) { pendingId = null; callback(id, false, null); }
            }});
        }
        @JavascriptInterface public void sharePdf() {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    if (lastPdf == null || !lastPdf.isFile()) return;
                    Uri uri = new Uri.Builder().scheme("content").authority(NotesFileProvider.AUTHORITY).appendPath(lastPdf.getName()).build();
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("application/pdf");
                    i.putExtra(Intent.EXTRA_STREAM, uri);
                    i.putExtra(Intent.EXTRA_SUBJECT, lastPdf.getName());
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    go(Intent.createChooser(i, lastPdf.getName()));
                } catch (Throwable t) {
                    Toast.makeText(MainActivity.this, "Share failed", Toast.LENGTH_SHORT).show();
                }
            }});
        }
        /* 1.1 — a file made by the app itself (Word document): the user chooses where it goes */
        @JavascriptInterface public void saveBytes(final String id, final String name, final String mime, final String b64) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    pendingBytes = Base64.decode(b64, Base64.DEFAULT);
                    pendingId = id;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType(mime == null ? "application/octet-stream" : mime);
                    i.putExtra(Intent.EXTRA_TITLE, safeFile(name.replaceAll("\\.docx$", "")) + (name.endsWith(".docx") ? ".docx" : ""));
                    go(i, REQ_SAVE_BYTES);
                } catch (Throwable t) { pendingId = null; pendingBytes = null; callback(id, false, null); }
            }});
        }
        /* 1.1 — pictures: every page of the PDF that was just made is drawn to a JPEG (white background) */
        @JavascriptInterface public void makeImages(final String id, final int widthPx) {
            final File pdf = lastPdf;
            if (pdf == null || !pdf.isFile()) { callback(id, false, "no pdf"); return; }
            new Thread(new Runnable() { @Override public void run() {
                ParcelFileDescriptor fd = null; PdfRenderer r = null;
                final java.util.ArrayList<File> made = new java.util.ArrayList<File>();
                try {
                    String base = pdf.getName().replaceAll("\\.pdf$", "");
                    fd = ParcelFileDescriptor.open(pdf, ParcelFileDescriptor.MODE_READ_ONLY);
                    r = new PdfRenderer(fd);
                    int n = r.getPageCount();
                    int w = Math.max(600, Math.min(2480, widthPx));
                    for (int p = 0; p < n; p++) {
                        PdfRenderer.Page page = r.openPage(p);
                        int h = Math.max(1, Math.round(w * (float) page.getHeight() / page.getWidth()));
                        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
                        bm.eraseColor(Color.WHITE);
                        page.render(bm, null, null, PdfRenderer.Page.RENDER_MODE_FOR_PRINT);
                        page.close();
                        File out = new File(pdf.getParentFile(), base + (n > 1 ? " - " + (p + 1) : "") + ".jpg");
                        FileOutputStream o = new FileOutputStream(out);
                        boolean ok = bm.compress(Bitmap.CompressFormat.JPEG, 92, o);
                        o.close(); bm.recycle();
                        if (!ok || out.length() == 0) throw new Exception("jpeg");
                        made.add(out);
                    }
                    ui.post(new Runnable() { @Override public void run() { lastImages.clear(); lastImages.addAll(made); } });
                    callback(id, made.size() > 0, String.valueOf(made.size()));
                } catch (Throwable t) {
                    for (File f : made) f.delete();
                    callback(id, false, t.getClass().getSimpleName());
                } finally {
                    try { if (r != null) r.close(); } catch (Throwable ignored) {}
                    try { if (fd != null) fd.close(); } catch (Throwable ignored) {}
                }
            }}).start();
        }
        @JavascriptInterface public void saveImage(final String id, final int index) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    if (index < 0 || index >= lastImages.size() || !lastImages.get(index).isFile()) { callback(id, false, null); return; }
                    pendingId = id; pendingFile = lastImages.get(index);
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("image/jpeg");
                    i.putExtra(Intent.EXTRA_TITLE, pendingFile.getName());
                    go(i, REQ_SAVE_IMAGE);
                } catch (Throwable t) { pendingId = null; pendingFile = null; callback(id, false, null); }
            }});
        }
        @JavascriptInterface public void shareImages() {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    java.util.ArrayList<Uri> uris = new java.util.ArrayList<Uri>();
                    for (File f : lastImages) if (f.isFile())
                        uris.add(new Uri.Builder().scheme("content").authority(NotesFileProvider.AUTHORITY).appendPath(f.getName()).build());
                    if (uris.isEmpty()) return;
                    Intent i;
                    if (uris.size() == 1) { i = new Intent(Intent.ACTION_SEND); i.putExtra(Intent.EXTRA_STREAM, uris.get(0)); }
                    else { i = new Intent(Intent.ACTION_SEND_MULTIPLE); i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris); }
                    i.setType("image/jpeg");
                    ClipData clip = ClipData.newRawUri("TF Notes", uris.get(0));
                    for (int k = 1; k < uris.size(); k++) clip.addItem(new ClipData.Item(uris.get(k)));
                    i.setClipData(clip);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    go(Intent.createChooser(i, "TF Notes"));
                } catch (Throwable t) {
                    Toast.makeText(MainActivity.this, "Share failed", Toast.LENGTH_SHORT).show();
                }
            }});
        }
        /* the other way: the phone's own print window, where "Save as PDF" can be chosen */
        @JavascriptInterface public void printDialog(final String name, final int wMils, final int hMils) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    pm.print(safeFile(name), web.createPrintDocumentAdapter(safeFile(name)), attrs(wMils, hMils));
                } catch (Throwable t) {
                    Toast.makeText(MainActivity.this, "Print is not available on this phone", Toast.LENGTH_LONG).show();
                }
            }});
        }
    }
}
