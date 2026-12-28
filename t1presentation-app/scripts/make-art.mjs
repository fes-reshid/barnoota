// Draws the Tuhfah Slides app icon, launch screens and Google Play picture into
// t1presentation-app/assets/ (then `npm run assets` makes every Android and iOS size).
//
//   node scripts/make-art.mjs     needs Playwright with a Chromium browser
//
// The picture: تُحْفَة in gold on the presentation's deep navy, over the three
// tajweed colour dots from its title slide, inside a thin golden frame.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(APP, 'assets');
fs.mkdirSync(OUT, { recursive: true });

/* the fonts come from the app's own packages, so no internet is needed */
const font = (pkg, file) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(APP, 'node_modules/@fontsource', pkg, 'files', file)).toString('base64');
const FONTS = `@font-face{font-family:'Amiri';font-weight:700;src:url(${font('amiri', 'amiri-arabic-700-normal.woff2')})}
@font-face{font-family:'Fredoka';font-weight:600;src:url(${font('fredoka', 'fredoka-latin-600-normal.woff2')})}
@font-face{font-family:'Nunito';font-weight:700;src:url(${font('nunito', 'nunito-latin-700-normal.woff2')})}`;

const GOLD = `<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1bf"/><stop offset=".55" stop-color="#f0cf7a"/><stop offset="1" stop-color="#c99a3a"/></linearGradient>`;
const NAVY = `<radialGradient id="navy" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#28477f"/><stop offset=".6" stop-color="#13265a"/><stop offset="1" stop-color="#0b1530"/></radialGradient>`;
/* the word and the dots, centred on (512, 512) in a 1024 box */
const mark = `<text x="512" y="575" text-anchor="middle" font-family="Amiri" font-weight="700" font-size="360" fill="url(#gold)" direction="rtl">تحفة</text>
 <g transform="translate(512 700)"><circle cx="-74" r="30" fill="#1f6fd6"/><circle cx="0" r="30" fill="#2f9a43"/><circle cx="74" r="30" fill="#139088"/>
 <g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4"><circle cx="-74" r="30"/><circle cx="0" r="30"/><circle cx="74" r="30"/></g></g>`;
const frame = `<rect x="150" y="150" width="724" height="724" rx="150" fill="none" stroke="url(#gold)" stroke-width="14" stroke-opacity=".9"/>
 <rect x="178" y="178" width="668" height="668" rx="126" fill="none" stroke="#f0cf7a" stroke-opacity=".28" stroke-width="4"/>`;
const stars = [[250, 260, 5], [800, 300, 4], [770, 820, 5], [260, 790, 4], [512, 205, 4]]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6d6" opacity=".75"/>`).join('');
const bg = `<rect width="1024" height="1024" fill="url(#navy)"/>`;

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${GOLD}${NAVY}</defs>${body}</svg>`;
const FILES = {
  /* iOS and older Android: full square, no transparency */
  'icon-only.png': [1024, 1024, svg(1024, 1024, bg + stars + frame + mark), false],
  /* Android adaptive icon: the word inside the 66% safe zone, over the navy */
  'icon-foreground.png': [1024, 1024, svg(1024, 1024, `<g transform="translate(512 512) scale(.78) translate(-512 -540)">${mark}</g>`), true],
  'icon-background.png': [1024, 1024, svg(1024, 1024, bg + stars), false],
};
/* launch screen: a square that is cut to the phone's shape, so everything stays in the middle */
const splash = svg(2732, 2732, `<rect width="2732" height="2732" fill="#0b1530"/>
 <g transform="translate(1366 1250) scale(1.05) translate(-512 -560)">${frame}${mark}</g>
 <text x="1366" y="1880" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="120" fill="#ffffff" letter-spacing="2">Tuhfah Slides</text>
 <text x="1366" y="2010" text-anchor="middle" font-family="Nunito" font-weight="700" font-size="58" fill="#c9d6f2">Tuhfatul Atfaal · Tajweed</text>`);
FILES['splash.png'] = [2732, 2732, splash, false];
FILES['splash-dark.png'] = [2732, 2732, splash, false];
/* Google Play feature graphic (1024 x 500) */
FILES['feature-graphic.png'] = [1024, 500, svg(1024, 500, `<rect width="1024" height="500" fill="url(#navy)"/>
 <g transform="translate(250 250) scale(.42) translate(-512 -540)">${frame}${mark}</g>
 <text x="690" y="190" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="62" fill="#ffffff">Tuhfah Slides</text>
 <text x="690" y="285" text-anchor="middle" font-family="Amiri" font-weight="700" font-size="64" fill="url(#gold)" direction="rtl">تُحْفَةُ الْأَطْفَالِ</text>
 <text x="690" y="352" text-anchor="middle" font-family="Nunito" font-weight="700" font-size="24" fill="#c9d6f2">Every line recited · Qur'an examples · Questions</text>`), false];

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const page = await b.newPage({ deviceScaleFactor: 1 });
for (const [name, [w, h, markup, transparent]] of Object.entries(FILES)) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<!DOCTYPE html><html><head><style>${FONTS}html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${markup}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(OUT, name), omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
  console.log('drew', name);
}
await b.close();
