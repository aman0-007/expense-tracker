package com.expensetracker.app;

import android.annotation.SuppressLint;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/** Hosts the web app. Everything the page can ask of Android is in {@link WebBridge}. */
public class MainActivity extends ComponentActivity {

    /** Kept from version 1: the page's address decides which saved data it can see. */
    private static final String START_PAGE = "file:///android_asset/public/index.html";

    private static final int LIGHT_BACKGROUND = 0xFFF9F8F6;
    private static final int DARK_BACKGROUND = 0xFF111318;

    private FrameLayout root;
    private WebView webView;
    private WebBridge bridge;
    private ValueCallback<Uri[]> fileCallback;

    private final ActivityResultLauncher<String[]> filePicker =
            registerForActivityResult(new ActivityResultContracts.OpenDocument(), uri -> {
                if (fileCallback == null) return;
                fileCallback.onReceiveValue(uri == null ? null : new Uri[]{uri});
                fileCallback = null;
            });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        root = new FrameLayout(this);
        // Keep the page clear of the system bars, camera cut-out and keyboard.
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, windowInsets) -> {
            Insets insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        webView = createWebView();
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        bridge = new WebBridge(this, webView);
        webView.addJavascriptInterface(bridge, "AndroidBridge");
        webView.loadUrl(START_PAGE);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                webView.evaluateJavascript("Boolean(window.NativeCallbacks && NativeCallbacks.onBackPressed())", handled -> {
                    if (!"true".equals(handled)) moveTaskToBack(true);
                });
            }
        });
    }

    @SuppressLint("SetJavaScriptEnabled") // only our own bundled page is ever loaded
    private WebView createWebView() {
        WebView view = new WebView(this);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(false);

        view.setBackgroundColor(getColor(R.color.background)); // no white flash while loading
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        view.setVerticalScrollBarEnabled(false);
        view.setHorizontalScrollBarEnabled(false);

        view.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView page, WebResourceRequest request) {
                return true; // the app never leaves its own page
            }

            @Override
            public boolean onRenderProcessGone(WebView page, RenderProcessGoneDetail detail) {
                recreate(); // Android reclaimed the page's memory: reload instead of crashing
                return true;
            }
        });
        view.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView page, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                filePicker.launch(new String[]{"*/*"}); // many file apps do not label .json files correctly
                return true;
            }
        });
        return view;
    }

    /** Colours the system bars to match the theme chosen in the app. */
    void applyTheme(boolean dark) {
        // Not R.color.background: that follows the phone's theme, which can differ from the app's.
        int background = dark ? DARK_BACKGROUND : LIGHT_BACKGROUND;
        root.setBackgroundColor(background);
        webView.setBackgroundColor(background);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), root);
        bars.setAppearanceLightStatusBars(!dark);
        bars.setAppearanceLightNavigationBars(!dark);
    }

    @Override
    protected void onDestroy() {
        bridge.close();
        root.removeAllViews();
        webView.destroy();
        super.onDestroy();
    }
}
