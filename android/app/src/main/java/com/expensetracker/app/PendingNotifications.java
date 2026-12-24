package com.expensetracker.app;

import android.content.Context;
import android.util.AtomicFile;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Payment notifications that arrived while the app was closed. Private to the app and never backed up. */
final class PendingNotifications {

    private static final int MAX_WAITING = 500;

    private PendingNotifications() {
    }

    static synchronized void add(Context context, String packageName, String title, String text, long date) {
        AtomicFile file = file(context);
        FileOutputStream output = null;
        try {
            JSONArray waiting = read(file);
            while (waiting.length() >= MAX_WAITING) waiting.remove(0);
            waiting.put(new JSONObject()
                    .put("packageName", packageName).put("title", title).put("text", text).put("date", date));
            output = file.startWrite();
            output.write(waiting.toString().getBytes(StandardCharsets.UTF_8));
            file.finishWrite(output);
        } catch (IOException | JSONException error) {
            file.failWrite(output); // keeps the previous contents
        }
    }

    /** Returns everything waiting as a JSON array and empties the store. */
    static synchronized String takeAll(Context context) {
        AtomicFile file = file(context);
        String waiting = read(file).toString();
        file.delete();
        return waiting;
    }

    private static JSONArray read(AtomicFile file) {
        try {
            return new JSONArray(new String(file.readFully(), StandardCharsets.UTF_8));
        } catch (IOException | JSONException missing) {
            return new JSONArray();
        }
    }

    private static AtomicFile file(Context context) {
        return new AtomicFile(new File(context.getNoBackupFilesDir(), "pending-notifications.json"));
    }
}
