package com.expensetracker.app;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/** Saves payment notifications from known apps until the page collects them. Nothing is ever logged. */
public class NotificationListener extends NotificationListenerService {

    @Override
    public void onNotificationPosted(StatusBarNotification posted) {
        if (posted == null || !TrackingConfig.isPaymentApp(this, posted.getPackageName())) return;

        Notification notification = posted.getNotification();
        if ((notification.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;

        Bundle extras = notification.extras;
        String title = text(extras, Notification.EXTRA_TITLE);
        String body = text(extras, Notification.EXTRA_BIG_TEXT);
        if (body.isEmpty()) body = text(extras, Notification.EXTRA_TEXT);
        if (!MessageFilter.mayBePayment(title + " " + body)) return;

        PendingNotifications.add(this, posted.getPackageName(), title, body, posted.getPostTime());
        WebBridge.notificationsPending();
    }

    private static String text(Bundle extras, String key) {
        CharSequence value = extras.getCharSequence(key);
        return value == null ? "" : value.toString();
    }
}
