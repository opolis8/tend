# Publish Tend on Google Play

Everything you need is in this folder and in `release/`.

| File | Use |
| --- | --- |
| `release/tend-1.0.0.aab` | The signed Android App Bundle. Upload this to Google Play. |
| `release/tend-1.0.0.apk` | The signed APK. Use it to test on a phone before you upload. |
| `store/icon-512.png` | App icon for the store listing (512 × 512). |
| `store/feature-graphic.png` | Feature graphic (1024 × 500). |
| `store/screenshots/01..04-*.png` | Four phone screenshots (1080 × 2400). |
| `store/listing.md` | App name, short description and full description. |
| `android/tend-upload.keystore` | Your upload key. Keep it private. Never commit it. |
| `android/keystore.properties` | The passwords for the upload key. Keep it private. |

## 1. Make a Google Play Console account

1. Go to <https://play.google.com/console> and sign in with a Google account.
2. Pay the one-time **US$25** developer registration fee. This is the only cost. Google charges it once for the life of the account.
3. Complete the identity check (name, address, phone).

## 2. Closed test first (new personal accounts)

New personal developer accounts must test with **12 testers for 14 days** before they can publish to everyone.

1. Create the app in the console. Use the name `Tend — habit garden`, the default language English, and mark it as an **App**, not a game.
2. Upload `release/tend-1.0.0.aab` under **Test and release → Testing → Closed testing**.
3. Add 12 testers by email (friends or family with Android phones).
4. Send them the opt-in link. They must install Tend through the link and keep it installed.
5. After 14 days, apply for production access.

## 3. Store listing

Open **Grow users → Store presence → Main store listing** and paste the text from `store/listing.md`.

- App icon: `store/icon-512.png`
- Feature graphic: `store/feature-graphic.png`
- Phone screenshots: the four files in `store/screenshots/`
- App category: Health and fitness (or Lifestyle)
- Contact email: your email address
- Privacy policy URL: <https://opolis8.github.io/tend/privacy.html>

## 4. App content forms

Answer the forms in **Policy → App content**:

- **Privacy policy:** use the URL above.
- **Ads:** No ads.
- **App access:** All content is available without sign-in. Sync is optional.
- **Content rating:** complete the questionnaire. Tend has no violence, drugs, gambling or user-generated public content.
- **Target audience:** 13+ (or 18+). Tend is not for children under 13.
- **Data safety:** All habit data is stored on the device. Optional sync sends an end-to-end encrypted file that the developer cannot read. Say that data is encrypted in transit and that the user can choose not to use sync. No data is shared with third parties. No data is collected for advertising.
- **Government app, financial features, health:** No to these.
- **Data deletion:** Users can delete all data in the app. Starting sync again or contacting you deletes the synced file.

## 5. Publish

After the test period, go to **Production → Countries and regions**, choose the countries, and roll out the release.

## Keep your upload key safe

Back up `android/tend-upload.keystore` and the passwords in `android/keystore.properties` in a safe place (for example a password manager). You need the same key for every future update. If the key is lost, you must ask Google Play to reset the upload key.

## Build a new version

```sh
bun install
bun scripts/make-assets.mjs
bunx @capacitor/assets generate --android
bun run android:aab
```

The new AAB is at `android/app/build/outputs/bundle/release/app-release.aab`. Raise `versionCode` in `android/app/build.gradle` for every new upload.
