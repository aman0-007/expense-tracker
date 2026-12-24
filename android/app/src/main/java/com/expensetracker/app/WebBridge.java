package com.expensetracker.app;

import android.Manifest;
import android.app.NotificationManager;
import android.app.UiModeManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Called by js/core/native-bridge.js as window.AndroidBridge.
 * Methods that take an id answer later through NativeCallbacks.resolve(id, value).
 * JavaScript calls arrive on a background thread, so anything touching the screen is posted to the main one.
 */
final class WebBridge {

    private static final String[] SMS_PERMISSIONS = {Manifest.permission.READ_SMS, Manifest.permission.RECEIVE_SMS};

    /** The open app, if any; lets the SMS receiver and notification listener reach the page. */
    private static volatile WebBridge current;

    private final MainActivity activity;
    private final WebView webView;
    private final Handler mainThread = new Handler(Looper.getMainLooper());
    private final ExecutorService background = Executors.newSingleThreadExecutor();
    private final ActivityResultLauncher<String[]> permissionRequest;
    private final ActivityResultLauncher<String> documentCreator;
    private boolean closed;
    private String permissionRequestId;
    private String saveRequestId;
    private String contentToSave;

    WebBridge(MainActivity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
        permissionRequest = activity.registerForActivityResult(
                new ActivityResultContracts.RequestMultiplePermissions(), this::onPermissionResult);
        documentCreator = activity.registerForActivityResult(
                new ActivityResultContracts.CreateDocument("application/json"), this::onDocumentCreated);
        current = this;
    }

    void close() {
        closed = true;
        background.shutdown();
        if (current == this) current = null;
    }

    // ---------- Android to page ----------

    static void smsReceived(JSONObject message) {
        WebBridge bridge = current;
        if (bridge != null) bridge.callPage("onSmsReceived(" + message + ")");
    }

    static void notificationsPending() {
        WebBridge bridge = current;
        if (bridge != null) bridge.callPage("onNotificationsPending()");
    }

    private void callPage(String call) {
        mainThread.post(() -> {
            if (!closed) webView.evaluateJavascript("window.NativeCallbacks && NativeCallbacks." + call, null);
        });
    }

    /** @param value a JavaScript literal */
    private void resolve(String id, String value) {
        callPage("resolve(" + JSONObject.quote(id) + "," + value + ")");
    }

    // ---------- Permissions ----------

    @JavascriptInterface
    public boolean hasSmsPermission() {
        for (String permission : SMS_PERMISSIONS) {
            if (activity.checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) return false;
        }
        return true;
    }

    @JavascriptInterface
    public void requestSmsPermission(String id) {
        mainThread.post(() -> {
            if (permissionRequestId != null) resolve(permissionRequestId, "false");
            permissionRequestId = id;
            permissionRequest.launch(SMS_PERMISSIONS);
        });
    }

    private void onPermissionResult(Map<String, Boolean> result) {
        if (permissionRequestId == null) return;
        resolve(permissionRequestId, String.valueOf(hasSmsPermission()));
        permissionRequestId = null;
    }

    @JavascriptInterface
    public boolean hasNotificationAccess() {
        return activity.getSystemService(NotificationManager.class)
                .isNotificationListenerAccessGranted(new ComponentName(activity, NotificationListener.class));
    }

    @JavascriptInterface
    public void openNotificationSettings() {
        String listener = new ComponentName(activity, NotificationListener.class).flattenToString();
        mainThread.post(() -> {
            try {
                activity.startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                        .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, listener));
            } catch (ActivityNotFoundException | SecurityException missingPage) {
                activity.startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
            }
        });
    }

    // ---------- Tracking ----------

    /** Answers with a JSON array as text, or null when SMS could not be read. */
    @JavascriptInterface
    public void readInbox(String id, double since) {
        background.execute(() -> {
            String messages = SmsInboxReader.read(activity.getContentResolver(), (long) since);
            resolve(id, messages == null ? "null" : JSONObject.quote(messages));
        });
    }

    @JavascriptInterface
    public String takePendingNotifications() {
        return PendingNotifications.takeAll(activity);
    }

    @JavascriptInterface
    public void configureTracking(String config) {
        try {
            TrackingConfig.save(activity, new JSONObject(config));
        } catch (JSONException error) {
            throw new IllegalArgumentException(error);
        }
    }

    // ---------- Files ----------

    /** Lets the user choose where to save; answers whether the file was written. */
    @JavascriptInterface
    public void saveFile(String id, String name, String content) {
        mainThread.post(() -> {
            if (saveRequestId != null) resolve(saveRequestId, "false");
            saveRequestId = id;
            contentToSave = content;
            documentCreator.launch(name);
        });
    }

    private void onDocumentCreated(Uri uri) {
        String id = saveRequestId;
        String content = contentToSave;
        saveRequestId = null;
        contentToSave = null;
        if (id == null) return;
        if (uri == null) {
            resolve(id, "false");
            return;
        }
        background.execute(() -> {
            try (OutputStream output = activity.getContentResolver().openOutputStream(uri, "wt")) {
                output.write(content.getBytes(StandardCharsets.UTF_8));
                resolve(id, "true");
            } catch (IOException | RuntimeException error) {
                resolve(id, "false");
            }
        });
    }

    // ---------- Look and feel ----------

    @JavascriptInterface
    public void setTheme(String theme) {
        boolean dark = "dark".equals(theme);
        mainThread.post(() -> {
            if (closed) return;
            activity.applyTheme(dark);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                // Remembered by Android, so the launch screen and date picker match too.
                activity.getSystemService(UiModeManager.class).setApplicationNightMode(
                        dark ? UiModeManager.MODE_NIGHT_YES : UiModeManager.MODE_NIGHT_NO);
            }
        });
    }

    @JavascriptInterface
    public void haptic() {
        mainThread.post(() -> webView.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY));
    }
}
