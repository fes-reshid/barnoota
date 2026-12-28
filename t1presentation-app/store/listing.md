# Tuhfah Slides — Google Play listing

Everything the Play Console asks for, ready to copy. Pictures are in this folder.

## Main store listing (Grow → Store presence → Main store listing)

**App name** (max 30): `Tuhfah Slides`

**Short description** (max 80):

```
Learn tajweed with Tuhfatul Atfaal: listen, see Qur'an examples, answer quizzes.
```

**Full description** (max 4000):

```
Tuhfah Slides is a beautiful, animated presentation of Tuhfatul Atfaal (تُحْفَةُ الْأَطْفَالِ), the classic poem of tajweed rules by Sulayman al-Jamzuri, made for children, students and teachers.

Go through the poem lesson by lesson:
• Listen to the lines of the poem, recited half-line by half-line
• Read each line with its English meaning and a clear explanation
• See the rule in colour-coded examples from the Qur'an, many from Juz 'Amma, Tabarak and Qad Sami'a, and tap an example to read and hear the whole ayah
• Answer tap-to-answer questions with sounds and explanations
• Learn Noon Sakinah and Tanween (Izhar, Idgham, Iqlab, Ikhfa), Ghunnah, Meem Sakinah, the Lam of Al, the kinds of Madd and more

Made for the classroom and for home:
• 305 slides that fill the whole screen, in landscape
• The screen stays on during the lesson
• Opens on the slide where you stopped
• Works without internet: the slides and the poem recordings are inside the app (the Qur'an recitations stream, so they need the internet)
• No ads, no account, no tracking

From diinislaam.com, where the same presentation is free on the web.
```

**App icon**: `icon-512.png` · **Feature graphic**: `feature-graphic.png`

**Phone screenshots**: `phone/01.png` … `phone/06.png` (1920 × 1080)

**7-inch and 10-inch tablet screenshots**: `tablet/01.png` … `tablet/06.png` (2560 × 1600)

## Store settings

- **App category**: Education
- **Contact details**: your email address (and website `https://diinislaam.com`)

## Policy forms (Policy → App content)

- **Privacy policy**: `https://diinislaam.com/privacy-policy.html` (it has a Tuhfah Slides section)
- **App access**: All functionality is available without special access (no login)
- **Ads**: No, my app does not contain ads
- **Content rating**: category *Reference, News, or Educational*; answer **No** to every
  question (no violence, no user interaction or sharing, no purchases, no location) → rated for everyone
- **Target audience**: the app is for children and adults. If you tick children's ages, Google
  checks it against the Families policy; the app meets it (no ads, no data collected, no
  third-party SDKs)
- **Data safety**: *Does your app collect or share any of the required user data types?* → **No**.
  (The app only keeps the last slide and the sound on/off setting on the phone itself.)
- **Government app**: No · **Financial features**: None · **Health**: None
- **News app**: No

## The release (Test and release)

1. Get the signed bundle: GitHub → **Actions → Tuhfah Slides Play release → Run workflow**
   (needs the `TUHFAH_KEY_PASSWORD` secret once), then download `tuhfah-slides-play-release`
   and unzip it to get `app-release.aab`.
2. Choose a track, **Create new release**, accept **Play App Signing**, upload `app-release.aab`.
   - Release name: `1.0`
   - Release notes: `First release of Tuhfah Slides.`
3. **A new personal developer account** must first run a **closed test with at least 12 testers
   for 14 days** before Google allows a production release. Start with **Closed testing**
   (add testers' Gmail addresses), then apply for production from the Dashboard.
   An organisation account can go straight to **Production**.

For every later update, raise `versionCode` (2, 3 …) and `versionName` in
`android/app/build.gradle`, run the release workflow again and upload the new `.aab`.
