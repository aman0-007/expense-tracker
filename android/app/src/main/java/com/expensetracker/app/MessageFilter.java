package com.expensetracker.app;

import java.util.regex.Pattern;

/**
 * A quick first check, so that personal messages and one-time passwords are never handed to the page.
 * The real parsing is in js/services/message-parser.js.
 */
final class MessageFilter {

    private static final Pattern AMOUNT = Pattern.compile("(?i)(₹|\\brs\\b|\\brs\\.|\\brs\\d|\\binr)|\\b(debited|credited)\\b");
    private static final Pattern SECRET = Pattern.compile("(?i)\\b(otp|one[ -]?time password|verification code)\\b");

    private MessageFilter() {
    }

    static boolean mayBePayment(String text) {
        return text != null && AMOUNT.matcher(text).find() && !SECRET.matcher(text).find();
    }
}
