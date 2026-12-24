package com.expensetracker.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.provider.Telephony.Sms;
import android.telephony.SmsMessage;

import org.json.JSONException;

/**
 * Shows a payment immediately while the app is open.
 * When it is closed nothing is needed: the next start reads new messages from the inbox.
 */
public class SmsReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction()) || !TrackingConfig.isSmsEnabled(context)) return;

        SmsMessage[] parts = Sms.Intents.getMessagesFromIntent(intent);
        if (parts == null || parts.length == 0 || parts[0] == null) return;

        StringBuilder body = new StringBuilder(); // long messages arrive in parts
        for (SmsMessage part : parts) {
            if (part != null && part.getMessageBody() != null) body.append(part.getMessageBody());
        }
        if (!MessageFilter.mayBePayment(body.toString())) return;

        try {
            WebBridge.smsReceived(SmsInboxReader.toJson(parts[0].getOriginatingAddress(), body.toString(),
                    System.currentTimeMillis(), parts[0].getTimestampMillis()));
        } catch (JSONException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
