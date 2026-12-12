package com.alibadache.iqra;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.RecognizerIntent;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

import java.util.ArrayList;

/** اقرأ وارتقِ — غلاف WebView يعمل دون إنترنت (الواجهة في assets/www) */
public class MainActivity extends Activity {
    private static final int REQ_SPEECH = 41;
    private static final int REQ_FILE = 42;
    private static final int REQ_SAVE = 43;
    private String pendingSave;
    private byte[] pendingBytes;
    private static final int REQ_IMG = 45;
    private WebView web;
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0E3B2E);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // حفظ النجوم والإعدادات (localStorage)
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient());
        // اختيار صورة الطفل من معرض الهاتف
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                boolean image = false;
                String[] types = params.getAcceptTypes();
                if (types != null) for (String t : types) if (t != null && t.startsWith("image")) image = true;
                i.setType(image ? "image/*" : "*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, image ? "صورة" : "النسخة الاحتياطية"), REQ_FILE);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");

        // Android 15+ : affichage bord à bord — marges = barres système
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0E3B2E);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets b = insets.getInsets(
                        android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout());
                v.setPadding(b.left, b.top, b.right, b.bottom);
            } else {
                v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        setContentView(root);
        root.requestApplyInsets();
        web.loadUrl("file:///android_asset/www/index.html");

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    class Bridge {
        /** اهتزاز خفيف عند ربح النجوم */
        @JavascriptInterface
        public void vibrate() {
            try {
                Vibrator vb = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (vb == null) return;
                if (Build.VERSION.SDK_INT >= 26) vb.vibrate(VibrationEffect.createOneShot(120, VibrationEffect.DEFAULT_AMPLITUDE));
                else vb.vibrate(120);
            } catch (Exception ignored) { }
        }

        /** حفظ النسخة الاحتياطية: يختار الوالدان المكان (الهاتف أو Google Drive) */
        @JavascriptInterface
        public void saveFile(final String name, final String content) {
            runOnUiThread(() -> {
                pendingSave = content;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, REQ_SAVE); }
                catch (ActivityNotFoundException e) { pendingSave = null; sendJs("window.onSaved&&window.onSaved(false)"); }
            });
        }

        /** حفظ صورة (شهادة الحفظ) في الهاتف */
        @JavascriptInterface
        public void saveImage(final String name, final String b64) {
            runOnUiThread(() -> {
                try { pendingBytes = android.util.Base64.decode(b64, android.util.Base64.DEFAULT); } catch (Exception e) { pendingBytes = null; return; }
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("image/png");
                i.putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, REQ_IMG); }
                catch (ActivityNotFoundException e) { pendingBytes = null; sendJs("window.onSaved&&window.onSaved(false)"); }
            });
        }

        /** فتح رابط (تطبيق Claude أو المتصفح) */
        @JavascriptInterface
        public void openUrl(final String url) {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
            });
        }

        /** مشاركة نص (تقرير الحافظ إلى الشيخ أو الولي) عبر واتساب أو غيره */
        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                try { startActivity(Intent.createChooser(i, "مشاركة")); } catch (Exception ignored) { }
            });
        }

        /** التعرّف على صوت الحافظ (التسميع الذاتي) عبر خدمة التعرّف على الكلام في الهاتف */
        @JavascriptInterface
        public void listen(final String lang) {
            runOnUiThread(() -> {
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang == null ? "ar-SA" : lang);
                i.putExtra(RecognizerIntent.EXTRA_PROMPT, "سمّع ما حفظت");
                try {
                    startActivityForResult(i, REQ_SPEECH);
                } catch (ActivityNotFoundException e) {
                    sendSpeech(null);
                }
            });
        }
    }

    private void sendJs(final String js) {
        runOnUiThread(() -> web.evaluateJavascript("try{" + js + "}catch(e){}", null));
    }

    private void sendSpeech(String text) {
        String arg = text == null ? "null" : JSONObject.quote(text);
        web.evaluateJavascript("try{window.onSpeech&&window.onSpeech(" + arg + ")}catch(e){}", null);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_SPEECH) {
            String text = null;
            if (resultCode == RESULT_OK && data != null) {
                ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                if (r != null && !r.isEmpty()) text = r.get(0);
            }
            sendSpeech(text);
        } else if (requestCode == REQ_SAVE) {
            boolean ok = false;
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingSave != null) {
                try (OutputStream os = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    if (os != null) { os.write(pendingSave.getBytes(StandardCharsets.UTF_8)); ok = true; }
                } catch (Exception ignored) { }
            }
            pendingSave = null;
            sendJs("window.onSaved&&window.onSaved(" + ok + ")");
        } else if (requestCode == REQ_IMG) {
            boolean ok = false;
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingBytes != null) {
                try (OutputStream os = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    if (os != null) { os.write(pendingBytes); ok = true; }
                } catch (Exception ignored) { }
            }
            pendingBytes = null;
            sendJs("window.onSaved&&window.onSaved(" + ok + ")");
        } else if (requestCode == REQ_FILE && fileCallback != null) {
            Uri[] res = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) res = new Uri[]{data.getData()};
            fileCallback.onReceiveValue(res);
            fileCallback = null;
        }
    }

    /** Retour : ferme la fenêtre ouverte ou revient en arrière ; sur « اليوم », il faut appuyer 2 fois pour quitter */
    private void handleBack() {
        web.evaluateJavascript("(function(){try{return window.appBack();}catch(e){return 'exit';}})()", v -> {
            if (v != null && v.contains("exit")) finish();
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { handleBack(); }
}
