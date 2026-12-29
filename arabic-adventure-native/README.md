# Arabic Adventure (Android)

The React Native version of `arabic-adventure.html`. Lessons work
offline and progress is kept on the device. The app uses the internet only for ads
and for buying the full version.

App ID: `com.diinislaam.arabicadventure` (permanent once it is on Google Play).

## Develop

```sh
npm install
npm start            # Metro
npm run android      # debug build on a phone or emulator
npm test
npx tsc --noEmit
```

## Build for Google Play

1. Raise `versionCode` (and `versionName`) in `android/app/build.gradle`. Google
   Play refuses a `versionCode` it has already seen.
2. Build with the upload key, which the owner keeps and which is never committed:

```sh
cd android
export ARABIC_ADVENTURE_KEYSTORE=/path/to/arabic-adventure-upload-key.p12
export ARABIC_ADVENTURE_KEY_PASSWORD=...
./gradlew bundleRelease
```

The bundle is `android/app/build/outputs/bundle/release/app-release.aab`.
Without those two variables the build is signed with the public debug key, which
is fine for testing but is refused by Google Play.

## Tablets

Write every size for a phone. `src/zoom.tsx` multiplies them on screens 600dp wide or
more: use `const styles = useScaled(sheet)` in a component, and `useZoom()` for sizes
worked out in code.

## Ads and the full version

- `src/ads/AdSlot.tsx` is the one AdMob banner, on Home, after a finished lesson and
  in the Parent Area. **It shows Google's test ads until the real IDs are filled in**
  there and in `app.json` (`store/listing.md`, section 5).
- `FullVersionModule.kt` sells one Google Play product, `full_version`, which removes
  the ads. `src/state/FullVersionContext.tsx` keeps the answer for when the phone is
  offline. `FullVersionButton` on Home and after a lesson leads to it, but it can only
  be bought in the Parent Area, behind the grown-ups question.
- The app is for children: ad requests are marked as such, the advertising ID
  permission is removed in the manifest, and the privacy policy describes all of this.

## Generated files

| Files | Made by |
| --- | --- |
| `src/data/words.ts` | `tools/generate-glyphs.py` |
| `res/raw/snd_*.mp3`, `src/audio/manifest.ts` | `node tools/port-audio.js` |
| `res/mipmap-*`, `tools/icon/play-store-icon-512.png` | the drawings in `tools/icon/*.svg` |
