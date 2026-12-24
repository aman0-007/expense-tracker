# Expense Tracker

A private expense tracker for Android 11 and newer, which also runs in any modern browser. On Android it records payments by reading bank SMS and payment app notifications. Nothing leaves the device: the Android app does not even have permission to use the internet.

**[Try it and download the APK](https://aman0-007.github.io/expense-tracker/)**

## Features

- **Automatic tracking (Android).** Bank SMS and alerts from apps such as Google Pay, PhonePe and Paytm become transactions. A payment announced by both the app and the bank is stored once.
- **Many banks.** Public, private, small finance, payments, foreign, regional and co-operative banks and card issuers are recognised by sender and by name. A bank that is not in the list is still recorded, under the name found in its message.
- **Only completed payments.** OTPs, reminders, mandates, money requests, failed payments, offers and confirmations from insurers, funds and lenders are ignored.
- **Trips.** Start a trip and its spending is added up by itself, with a budget, charts and a comparison of past trips.
- **Investments.** Payments to brokers, mutual funds and deposits are shown as invested, not spent; add a broker in `js/data/investments.js`.
- **Own transfers.** Money moved between your own accounts is recognised, or can be marked by hand, and is not counted as income or spending.
- **Learns categories.** Correct a merchant's category once and it is used from then on.
- **Budget and analytics.** Monthly budget, spending by day, category, weekday and account, and a month-end forecast.
- **Backup.** Export to and import from a JSON file.
- **Light and dark themes.**

## Privacy

- The text of an SMS or notification is read on the device and is not kept in your transactions. Only the amount, merchant, date, account, category and reference number are stored.
- Payment notifications that arrive while the app is closed wait in the app's private storage until it is next opened, and are then deleted.
- The app is excluded from cloud backup. A direct transfer to a new phone is allowed.

## Android permissions

SMS access and notification access are both optional and can be switched off in Settings.

When the app is installed from an APK file, newer Android versions may block these permissions. Open the phone's Settings › Apps › Expense Tracker, tap ⋮ and choose **Allow restricted settings**, then turn the switch on again.

## Development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # message parsing, duplicate detection, dates, analytics
npm run build    # website with a live demo, in dist/
npm run icons    # regenerate the app icons from assets/icon.svg
```

To build the Android app you need JDK 17 and the Android SDK:

```bash
cd android
./gradlew assembleDebug
```

The build packs the web app into the APK by itself.

## Publishing

Every push to `main` runs the tests, builds the signed APK and publishes the website with that APK (`.github/workflows/publish.yml`). A tag such as `v2.4.0` also creates a GitHub release. It needs a one-time set-up in the repository settings:

1. **Pages › Source:** choose *GitHub Actions*.
2. **Secrets and variables › Actions:** add `ANDROID_KEYSTORE_BASE64` (the keystore file as base64, key alias `expense-tracker`) and `ANDROID_KEYSTORE_PASSWORD`.

Keep the keystore safe: Android only accepts an update signed with the same key. Raise `versionCode` and `versionName` in `android/app/build.gradle`, and `version` in `package.json`, for each new version.

## Structure

The web app uses plain scripts, loaded in the order given in `index.html`, because the Android app opens it straight from a file.

```
index.html
css/                 base, components, navigation, pages, responsive
js/
  core/              formatting, dates, state, IndexedDB, bridge to Android
  data/              banks and payment apps, categories, sample data
  services/          message parser, categoriser, category memory,
                     duplicate detection, own transfers, trips,
                     tracking, transactions, settings, backup, analytics
  ui/                pages, forms, charts and shared components
  app.js             start-up
website/             the download page and its live demo
scripts/             website build, app icons
tests/               run against the same scripts the app loads
android/app/src/main/java/com/expensetracker/app/
  MainActivity         hosts the page
  WebBridge            everything the page can ask of Android
  SmsInboxReader, SmsReceiver
  NotificationListener, PendingNotifications
  TrackingConfig, MessageFilter
```

### Adding a bank

Add a row to `js/data/banks.js` with its name, the sender codes used in its SMS (the `HDFCBK` in `VM-HDFCBK`) and other names it goes by. Put its logo in `assets/banks/` and name the file at the end of the row; without one the app shows its initials. Payment apps are in the same file, listed by package name. If a message is not understood, add it to `tests/message-parser.test.js` first.

## License

MIT. Chart.js (MIT) and the Inter font (SIL Open Font License) are included. Bank logos are trademarks of their owners; see `assets/banks/README.md` for sources.
