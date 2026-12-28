# Arabic Adventure — Google Play listing

Everything the Play Console asks for, ready to copy. Pictures are in this folder.

## 1. Create the app

- **App name**: `Arabic Adventure for Kids`
- **Default language**: English
- **App or game**: App
- **Free or paid**: **Free**. The full version is sold inside the app (section 6). Don't choose Paid: people
  would then have to pay before trying it, and a free app can't be changed to paid later

## 2. Main store listing (Grow → Store presence → Main store listing)

**App name** (max 30): `Arabic Adventure for Kids`

**Short description** (max 80):

```
Meet all 28 Arabic letters: hear them, trace them, play and read first words.
```

**Full description** (max 4000):

```
Arabic Adventure takes your child on a journey through the 28 Arabic letters, one friendly stop at a time.

Follow the path across 8 colourful maps, from Makkah Gate to Madinah Gate. Every letter has its own little lesson, so children always know what to do next:

• Meet the letter and see how its shape changes in a word
• Listen to its name and find the right one
• Trace it with a finger
• Match it to its picture
• Colour it in
• Play a game: hunt for leaves, pop bubbles or turn over matching petals
• Read it in a real Arabic word

ALONG THE WAY
• 30 first words: the classroom, fruits, toys, the body and colours
• A short Arabic story, with a question at the end
• Reviews that bring back earlier letters
• Stars, coins and badges to collect
• A certificate with your child's name for every finished map
• A final challenge at Madinah Gate

EASY FOR BEGINNERS
New words come with vowel marks, a picture, the English meaning and a button to hear them. The instructions are in English, so your child does not need to know any Arabic to begin. When a letter is hard, the app offers fewer and bigger choices.

FOR PARENTS AND TEACHERS
The Parent Area shows which letters are going well, what your child did this week and what to practise next.

SAFE FOR CHILDREN
• No account, and no email address needed
• Your child's name and progress stay on your device
• Lessons work without the internet
• No ads inside lessons, and no full-screen ads to close

FREE, WITH AN OPTIONAL FULL VERSION
Every lesson is free. The free version shows one small ad, rated for all ages, on the home screen, after a finished lesson and in the Parent Area. A grown-up can remove all ads with a single payment in the Parent Area. It is not a subscription.

Arabic Adventure is made by Diin Islaam (diinislaam.com).
```

| Picture | File |
| --- | --- |
| App icon | `icon-512.png` |
| Feature graphic | `feature-graphic.png` |
| Phone screenshots | `phone/01.png` … `phone/08.png` (1080 × 1920) |
| 7-inch and 10-inch tablet screenshots | `tablet/01.png` … `tablet/06.png` (1080 × 1920); use the same files for both |

## 3. Store settings

- **App category**: Education
- **Contact email**: shown publicly on Google Play. The website already uses `fesbackups@gmail.com`
- **Website**: `https://diinislaam.com`

## 4. App content (Policy and programs → App content)

- **Privacy policy**: `https://diinislaam.com/arabic-adventure-privacy.html`
- **App access**: *All functionality is available without special access.* There is no login. (The Parent
  Area only asks a times-table question, such as 7 × 8.)
- **Ads**: *Yes, my app contains ads*
- **Advertising ID**: *No*. (The app removes that permission; Google Play does not allow it in an app
  that is only for children.)
- **Content rating**: enter your email, choose the category for educational or reference apps, and answer
  **No** to every question about violence, fear, sexuality, language, drugs, gambling,
  sharing location, and users talking to each other. Answer **Yes** if it asks whether the app sells digital
  goods: it sells the full version
- **Target audience**: tick **5 and under** and **6–8** only. Google then applies its Families policy. For
  the ads question, answer that the ads come from **Google AdMob**, which is on Google's list of approved ad
  networks for children's apps
- **Data safety**: *Does your app collect or share any of the required user data types?* → **Yes**. This is
  all from AdMob, following Google's own disclosure page for its ads software
  (<https://developers.google.com/admob/android/privacy/play-data-disclosure>; check it on the day you fill
  in the form):
  - *Is all of the user data encrypted in transit?* **Yes**
  - *Accounts*: the app does not let people create an account
  - *Can users ask for their data to be deleted?* **No** (we never hold it)
  - Tick these four data types. For each: **Collected** and **Shared**; not processed ephemerally; required;
    purposes **Advertising or marketing**, **Analytics** and **Fraud prevention, security, and compliance**

    | Section | Data type | Why |
    | --- | --- | --- |
    | Location | Approximate location | Google can estimate it from the IP address |
    | App activity | App interactions | opening the app, tapping an ad |
    | App info and performance | Diagnostics | how the app and the ads software run |
    | Device or other IDs | Device or other IDs | app set ID, not the advertising ID |
  - Do **not** tick *Name*: the child's first name never leaves the device
  - Payment details don't need declaring, because Google Play's own billing handles them. The app doesn't send
    purchase history anywhere either; it only asks Google Play whether the full version is owned
- **Government app**: No · **Financial features**: None · **Health**: None · **News app**: No

## 5. AdMob (before the public release)

Set up like Hisnul Muslim, in the same AdMob account: one adaptive banner at the top of the screen. The app is
built with Google's **test** ads until these two IDs are filled in. They are not secret.

1. In [AdMob](https://apps.admob.com): **Apps → Add app → Android**. It is not on a store yet, so answer *No*,
   and name it `Arabic Adventure`. Copy the **App ID** (`ca-app-pub-…~…`) into `../app.json`, `android_app_id`.
   Every app needs its own, so don't reuse the Hisnul Muslim IDs: that app is not marked as a children's app.
2. **Ad units → Add ad unit → Banner**. Copy the **ad unit ID** (`ca-app-pub-…/…`) into `BANNER_UNIT_ID` in
   `../src/ads/AdSlot.tsx`.
3. **Blocking controls → Sensitive categories**: block everything that doesn't suit your families, such as
   dating, gambling, alcohol, astrology and religion.
4. `https://diinislaam.com/app-ads.txt` already lists your AdMob account. Put `https://diinislaam.com` as the
   website on the Google Play listing, so that AdMob can match the two.
5. After the app is live, link it to its Google Play page in AdMob. Ads may be limited until then.

Never tap your own real ads; AdMob can close an account for that.

## 6. Selling the full version

1. **Payments profile**: Play Console → Settings → Payments profile. Google needs this, with your bank and tax
   details, before you can sell anything.
2. Upload the `.aab` to Internal testing first (section 7). Products can't be added before Google has seen an
   app that sells something.
3. **Monetize with Play → Products → One-time products → Create**:
   - **Product ID**: `full_version` (exactly this; it can never be changed or reused)
   - **Name**: `Full version`
   - **Description**: `Removes all ads, for good. Every lesson is free either way.`
   - **Price**: your choice. The app shows whatever you set, in each family's own currency
   - If it asks for a purchase option, add one of the type **Buy**
   - **Activate** it. Until it is active, the Parent Area says it can't be bought right now
4. Install the test version with the Google account that owns the Play Console. Google treats it as a test
   buyer, so the payment sheet offers a test card and charges nothing. On Home, tap **Grown-ups: buy full version**, answer the
   question, then tap **Buy full version**. Check that the ads disappear. Other accounts can be added under **License testing** in the Play Console settings.

Refunds are made in Play Console → Order management. The ads come back the next time the app checks.

## 7. The release (Test and release)

1. **Testing → Internal testing → Create new release**. Accept **Play App Signing** and upload the `.aab`.
   - Release name: `1.0`
   - Release notes: `The first release of Arabic Adventure: 28 letters, 8 maps, 30 first words and a story.`
2. Install it from the link Google gives you and play one whole lesson on a real phone.
3. A **personal developer account created after 13 November 2023** must run a **closed test with at least
   12 testers for 14 days in a row** before it can apply for production.
4. **Production → Create new release** needs a new bundle built with your real AdMob IDs (section 5) and a
   higher `versionCode`. The test one only shows Google's "Test Ad" and earns nothing.

For every later update, raise `versionCode` in `android/app/build.gradle` (see `../README.md`).

## Keep these true

The store text, the privacy policy, the notice in the Parent Area and the Data safety answers all say that the app
has no accounts, that names and progress stay on the device, that ads are rated for all ages, not personalised and
never in a lesson, and that every lesson is free. If an update changes that, all four have to change first.
`__tests__/privacy.test.tsx` fails if the app asks for a new permission or an ad appears on another screen.
