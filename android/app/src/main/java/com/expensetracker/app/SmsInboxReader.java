package com.expensetracker.app;

import android.content.ContentResolver;
import android.database.Cursor;
import android.provider.Telephony.Sms;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Reads possible payment messages from the SMS inbox, newest first. */
final class SmsInboxReader {

    private static final int MAX_MESSAGES = 5000;
    private static final String[] COLUMNS = {Sms._ID, Sms.ADDRESS, Sms.BODY, Sms.DATE, Sms.DATE_SENT};

    private SmsInboxReader() {
    }

    /** @return a JSON array as text, or null when the inbox could not be read */
    static String read(ContentResolver resolver, long since) {
        JSONArray messages = new JSONArray();
        try (Cursor cursor = resolver.query(Sms.Inbox.CONTENT_URI, COLUMNS,
                Sms.DATE + " > ?", new String[]{String.valueOf(since)}, Sms.DATE + " DESC")) {
            if (cursor == null) return null;
            while (messages.length() < MAX_MESSAGES && cursor.moveToNext()) {
                String body = cursor.getString(2);
                if (!MessageFilter.mayBePayment(body)) continue;
                messages.put(toJson(cursor.getString(1), body, cursor.getLong(3), cursor.getLong(4))
                        .put("id", cursor.getLong(0)));
            }
            return messages.toString();
        } catch (RuntimeException | JSONException error) { // permission withdrawn, or a phone maker's quirk
            return null;
        }
    }

    static JSONObject toJson(String address, String body, long receivedAt, long sentAt) throws JSONException {
        return new JSONObject()
                .put("address", address == null ? "" : address)
                .put("body", body)
                .put("date", receivedAt)
                .put("sentAt", sentAt);
    }
}
