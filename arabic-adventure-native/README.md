# Arabic Adventure (Android)

The React Native version of `arabic-adventure.html`. It works fully offline:
progress is kept on the device, and the released app has no internet permission.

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

## Generated files

| Files | Made by |
| --- | --- |
| `src/data/words.ts` | `tools/generate-glyphs.py` |
| `res/raw/snd_*.mp3`, `src/audio/manifest.ts` | `node tools/port-audio.js` |
| `res/mipmap-*`, `tools/icon/play-store-icon-512.png` | the drawings in `tools/icon/*.svg` |
