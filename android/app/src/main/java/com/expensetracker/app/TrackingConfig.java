package com.expensetracker.app;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

/** The page's tracking switches and list of payment apps, kept here so they also apply while the app is closed. */
final class TrackingConfig {

    private static final String SMS = "sms";
    private static final String NOTIFICATIONS = "notifications";
    private static final String PACKAGES = "packages";

    private TrackingConfig() {
    }

    static void save(Context context, JSONObject config) throws JSONException {
        JSONArray list = config.getJSONArray(PACKAGES);
        Set<String> packages = new HashSet<>();
        for (int i = 0; i < list.length(); i++) packages.add(list.getString(i));
        preferences(context).edit()
                .putBoolean(SMS, config.getBoolean(SMS))
                .putBoolean(NOTIFICATIONS, config.getBoolean(NOTIFICATIONS))
                .putStringSet(PACKAGES, packages)
                .apply();
    }

    static boolean isSmsEnabled(Context context) {
        return preferences(context).getBoolean(SMS, false);
    }

    static boolean isPaymentApp(Context context, String packageName) {
        SharedPreferences preferences = preferences(context);
        return preferences.getBoolean(NOTIFICATIONS, false)
                && preferences.getStringSet(PACKAGES, Collections.emptySet()).contains(packageName);
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("tracking", Context.MODE_PRIVATE);
    }
}
