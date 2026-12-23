# Tuhfah Slides — phone app (Android + iPhone)

Turns the Tuhfatul Atfaal tajweed presentation (`../t1presentation`, live at
diinislaam.com/t1presentation) into a real app for Google Play and the App Store, using
[Capacitor](https://capacitorjs.com), the same way `../seeraa-app` wraps Seeraa Quest.

- App name: **Tuhfah Slides**
- App id / bundle id: **`com.diinislaam.tuhfahslides`** (this can never change after the
  first store upload, so change it in `capacitor.config.json`, `android/app/build.gradle` and
  the Xcode project *before* the first upload if you want a different one)

## What the app adds to the website presentation

- **Works without internet**: all the slides, the fonts and every recorded line of the poem
  are inside the app. Only the Qur'an recitations (everyayah.com) need the internet.
  A line recorded later on the website still plays from the website.
- **Whole screen, sideways**: the app opens in landscape with no status or navigation bar
  (swipe from the edge to see them for a moment), and the "Full screen" button is gone.
- **The screen stays on** while the app is open, so it never goes dark during a lesson.
- **Carries on where you stopped**: it opens on the last slide you were on.
- The controls fade away while you watch and come back when you touch the screen.

## How it fits together

```
t1presentation/index.html       the presentation (edit the slides here, as always)
tuhfatul-atfaal/assets/audio/   the recorded lines of the poem
t1presentation-app/
  scripts/build-www.mjs         copies the presentation, recordings and fonts into www/
  scripts/make-art.mjs          draws the icon, launch screen and Google Play picture
  assets/                       that artwork
  android/                      Android Studio project
  ios/                          Xcode project
```

`build-www.mjs` fails loudly if the presentation changed in a way it no longer recognises,
so the app can never quietly ship a broken copy.

## After changing the presentation

```
cd t1presentation-app
npm install        # first time only
npm run sync       # rebuild www/ and copy it into android/ and ios/
```

Every push to `main` that touches `t1presentation/`, `t1presentation-app/` or the poem
recordings also runs **GitHub → Actions → "Tuhfah Slides app"**, which builds the Android app
and checks that the iPhone app compiles. To get a **test APK** for your phone: open
**Actions → Tuhfah Slides app → Run workflow**, wait for it to finish, download
`tuhfah-slides-android-test`, unzip it and install `app-debug.apk` (allow "install unknown
apps" when asked).

## Putting it in the stores

**Google Play** (needs a Google Play developer account):

The store listing text, icon, feature graphic, screenshots and the answers for Google's
policy forms are ready in `store/` (see `store/listing.md`).

1. Once only: in GitHub, **Settings → Secrets and variables → Actions → New repository
   secret**, name `TUHFAH_KEY_PASSWORD`, value a long password (16+ characters) that you keep
   in your password manager. It protects the Play upload key.
2. **Actions → Tuhfah Slides Play release → Run workflow**. The first run makes the upload key
   and saves it, encrypted with that password, as `android/upload-key.p12.enc`. Every run
   gives a signed `app-release.aab` under **Artifacts** (`tuhfah-slides-play-release`).
3. Upload the `.aab` in the Play Console, with `assets/feature-graphic.png` and a few
   screenshots. Use Play App Signing (Google keeps the app signing key).

**App Store** (needs a Mac with Xcode and an Apple developer account):

1. `npm run sync`, then open `ios/App/App.xcodeproj` in Xcode.
2. Target **App → Signing & Capabilities** → choose your team.
3. **Product → Archive** → **Distribute App** → App Store Connect.

## Version numbers (raise them for every store update)

- Android: `versionCode` (1, 2, 3 …) and `versionName` ("1.0", "1.1" …) in `android/app/build.gradle`
- iPhone: in Xcode, target **App → General → Version / Build**

## Icon and launch screen

```
node scripts/make-art.mjs   # needs Playwright (npm i -D playwright, or a global install)
npm run assets              # makes every Android and iOS size from assets/
```
