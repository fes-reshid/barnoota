# Arabic Adventure — Google Play listing

Everything the Play Console asks for, ready to copy. Pictures are in this folder.

## 1. Create the app

- **App name**: `Arabic Adventure for Kids`
- **Default language**: English
- **App or game**: App
- **Free or paid**: Free (a free app can't be changed to paid later)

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
• No ads and no purchases
• No account, and no email address needed
• No tracking: your child's progress stays on your device
• Works without the internet

Arabic Adventure is made by Diin Islaam (diinislaam.com).
```

| Picture | File |
| --- | --- |
| App icon | `icon-512.png` |
| Feature graphic | `feature-graphic.png` |
| Phone screenshots | `phone/01.png` … `phone/08.png` (1080 × 1920) |
| 7-inch and 10-inch tablet screenshots | `tablet/01.png` … `tablet/06.png` (1440 × 2560); use the same files for both |

## 3. Store settings

- **App category**: Education
- **Contact email**: shown publicly on Google Play. The website already uses `fesbackups@gmail.com`
- **Website**: `https://diinislaam.com`

## 4. App content (Policy and programs → App content)

- **Privacy policy**: `https://diinislaam.com/arabic-adventure-privacy.html`
- **App access**: *All functionality is available without special access.* There is no login. (The Parent
  Area only asks a times-table question, such as 7 × 8.)
- **Ads**: *No, my app does not contain ads*
- **Advertising ID**: *No*
- **Content rating**: enter your email, choose the category for educational or reference apps, and answer
  **No** to every question about violence, fear, sexuality, language, drugs, gambling, buying things,
  sharing location, and users talking to each other
- **Target audience**: tick **5 and under** and **6–8**. Google then applies its Families policy. The app
  has no ads, no purchases, no data collection and no advertising or analytics software
- **Data safety**: *Does your app collect or share any of the required user data types?* → **No**.
  Google counts data as "collected" when it leaves the device. This app has no internet permission, so
  nothing does
- **Government app**: No · **Financial features**: None · **Health**: None · **News app**: No

## 5. The release (Test and release)

1. **Testing → Internal testing → Create new release**. Accept **Play App Signing** and upload the `.aab`.
   - Release name: `1.0`
   - Release notes: `The first release of Arabic Adventure: 28 letters, 8 maps, 30 first words and a story.`
2. Install it from the link Google gives you and play one whole lesson on a real phone.
3. A **personal developer account created after 13 November 2023** must run a **closed test with at least
   12 testers for 14 days in a row** before it can apply for production.
4. Then **Production → Create new release**, using the same bundle.

For every later update, raise `versionCode` in `android/app/build.gradle` (see `../README.md`).

## Keep these true

The store text, the privacy policy, the notice in the Parent Area and the Data safety answers all say the app
has no ads, no accounts and no internet access. If an update changes that, all four have to change first.
`__tests__/privacy.test.tsx` fails if the app gains a permission.
