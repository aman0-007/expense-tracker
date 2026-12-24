<div align="center">

<img src="assets/icon.svg" alt="Expense Tracker icon" width="120" />

# Expense Tracker

**Your bank SMS, turned into clear spending**

A private expense tracker for Android. It has no login, no adverts and no internet permission.

[![Publish](https://github.com/aman0-007/expense-tracker/actions/workflows/publish.yml/badge.svg)](https://github.com/aman0-007/expense-tracker/actions/workflows/publish.yml)
[![Latest version](https://img.shields.io/github/v/release/aman0-007/expense-tracker?label=version&color=c9573a)](https://github.com/aman0-007/expense-tracker/releases/latest)
[![Android 11+](https://img.shields.io/badge/Android-11%2B-1f6b4c?logo=android&logoColor=white)](https://aman0-007.github.io/expense-tracker/#install)
[![JavaScript](https://img.shields.io/badge/JavaScript-no_framework-f0b429?logo=javascript&logoColor=white)](js)
[![Chart.js](https://img.shields.io/badge/Chart.js-4-ff6384?logo=chartdotjs&logoColor=white)](https://www.chartjs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-5b667a)](LICENSE)

[**Try it and download the APK**](https://aman0-007.github.io/expense-tracker/) or see [all versions](https://github.com/aman0-007/expense-tracker/releases)

</div>

![Expense Tracker on two phones, showing the overview and a trip](.github/assets/social-preview.jpg)

- **Fills itself in:** bank SMS and alerts from Google Pay, PhonePe and Paytm become transactions, each stored once.
- **Counts only real spending:** OTPs, reminders and failed payments are skipped. Investments and transfers between your own accounts are kept apart.
- **Stays on your phone:** the Android app cannot use the internet, so your data has no way out.
- **Light and dark.**

## See it in use

| Send it a bank SMS | Follow a trip |
|---|---|
| ![Sending example messages to the app: a payment and an investment are recorded, an OTP is ignored](.github/assets/sms.gif) | ![Opening a trip, scrolling to its chart and switching to the running total](.github/assets/trip.gif) |
| A payment and an investment are recorded. An OTP is ignored. | A trip adds up its own spending, with a budget and charts. |

![Overview, transactions, a trip and analytics, in light and dark](.github/assets/screens.png)

The pictures use example data.

## What is in it

| Part | What it does |
|---|---|
| Overview | What is left this month, the monthly budget, the current trip and recent payments |
| Transactions | The full history with search and filters. Tap one to change or delete it |
| Trips | Collects spending by date, suggests tickets and hotels booked earlier, and compares past trips |
| Analytics | Spending by day, category, account and weekday, a calendar, a month-end forecast and the last six months |
| Investments | Money sent to brokers, mutual funds and deposits, shown as invested instead of spent |
| Settings | Currency, theme, your own categories, tracking switches, and backup to a file |

It knows 71 banks and card issuers by name and sender code. A bank that is not in the list is still recorded, under the name found in its message. Correct a shop's category once and it is used from then on.

## Install it

1. Download the APK from [the website](https://aman0-007.github.io/expense-tracker/) and open it. Allow your browser to install apps when Android asks.
2. Allow SMS access when the app asks, or skip it and add payments by hand. Alerts from payment apps are switched on separately, in Settings.
3. If Android blocks SMS access, open the phone's Settings › Apps › Expense Tracker, tap ⋮ and choose **Allow restricted settings**, then try again.

To update, install the new APK over the old one. Your data stays.

## Your privacy

- The text of an SMS or alert is read on the phone and is not kept. Only the amount, shop, date, account, category and reference number are stored.
- Alerts that arrive while the app is closed wait in its private storage until you next open it, and are then deleted.
- The app is left out of Android's cloud backup. A direct transfer to a new phone is allowed.
- SMS access and notification access are both optional and can be switched off in Settings.

## Run it

Needs Node.js 22. The Android build also needs JDK 17 and the Android SDK.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Checks message reading, duplicates, trips, dates and totals |
| `npm run build` | Writes the website, with the app as a live demo, to `dist/` |
| `npm run icons` | Writes the PNG icons from `assets/icon.svg` |
| `cd android && ./gradlew assembleDebug` | Builds an APK for testing. The web app is packed in by itself |

## Publish it

`.github/workflows/publish.yml` runs on every push to `main`. It tests the code, builds the signed APK, and publishes the website with that APK. If a test fails, the last good version stays online.

When a push has a new version number, the workflow also tags it and adds the APK to [Releases](https://github.com/aman0-007/expense-tracker/releases). Every version stays there, while the website offers only the latest.

A copy of this repository needs this once, under Settings:

1. **Pages › Source:** choose *GitHub Actions*.
2. **Secrets and variables › Actions:** add the repository secrets `ANDROID_KEYSTORE_BASE64` (the keystore file as base64, with key alias `expense-tracker`) and `ANDROID_KEYSTORE_PASSWORD`.

Keep the keystore safe, because Android only accepts an update signed with the same key. For each new version, raise `versionCode` and `versionName` in `android/app/build.gradle`, `version` in `package.json`, and the number at the bottom of Settings in `index.html`. The tests check that the three agree.

## Where things are

The app uses plain scripts, loaded in the order given in `index.html`, because Android opens it straight from a file.

```
.github/             The publish workflow, issue forms and README pictures
index.html, css/     The app's page and styles
js/core/             Formatting, dates, state, the database and the bridge to Android
js/data/             Banks, payment apps, brokers, categories and sample data
js/services/         Reading messages, categories, duplicates, transfers, trips, analytics and backup
js/ui/               Pages, forms, charts and shared components
tests/               Run against the same scripts the app loads
website/             The download page and its live demo
scripts/             Builds the website and the icons, and writes release notes
android/             The Android app: shows the page, and reads SMS and alerts
```

## Common changes

- **Add a bank:** add a row to `js/data/banks.js` with its name, the sender codes in its SMS (the `HDFCBK` in `VM-HDFCBK`) and its other names. Put its logo in `assets/banks/` and name the file at the end of the row. Without a logo the app shows initials.
- **Add a payment app:** add it to `PAYMENT_APPS` in the same file, by package name.
- **Add a broker or investment app:** add a row to `js/data/investments.js`.
- **Support a new message format:** add the message to `tests/message-parser.test.js` first, then change `js/services/message-parser.js`.
- **Change which shops belong to a category:** `js/services/categorizer.js`.
- **Change colours:** `css/base.css` holds every colour, once for the light theme and once for the dark one.
- **Change the icon:** edit `assets/icon.svg`, run `npm run icons`, and make the same change in `android/app/src/main/res/drawable/ic_launcher_foreground.xml` and `ic_launcher_monochrome.xml`.

## Problems and missed messages

Please [open an issue](https://github.com/aman0-007/expense-tracker/issues/new/choose). Issues are public, so change names, account numbers and amounts before you paste a message.

## Licence

[MIT](LICENSE) © 2026 aman0-007.

This does not cover work that belongs to others. Chart.js (MIT) and the Inter font (SIL Open Font License) are included. Bank and app logos are trademarks of their owners and are used only to identify accounts; [their sources are listed here](assets/banks/README.md).
