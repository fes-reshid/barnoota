// Builds t1presentation-app/www from the website, so the app ships the same
// Tuhfatul Atfaal presentation that diinislaam.com/t1presentation serves.
//
//   www/index.html   the presentation, adjusted for the app (see the edits below)
//   www/audio/       every recorded line of the poem (from ../tuhfatul-atfaal/assets/audio)
//   www/fonts/       Amiri, Fredoka and Nunito, so the slides look right with no internet
//
// The Qur'an recitations (everyayah.com) still stream, so those need the internet.
// Run with `npm run build` (or `npm run sync` to also copy into android/ and ios/).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.resolve(APP, '..');
const WWW = path.join(APP, 'www');
const WEB_AUDIO = 'https://diinislaam.com/tuhfatul-atfaal/assets/audio/';

/* Replace text and fail loudly if the website changed underneath us. */
function edit(s, pairs, name) {
  for (const [from, to, count = 1] of pairs) {
    const n = s.split(from).length - 1;
    if (n !== count) throw new Error(`${name}: expected ${count} × ${JSON.stringify(from)}, found ${n}`);
    s = s.split(from).join(to);
  }
  return s;
}

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(path.join(WWW, 'audio'), { recursive: true });
fs.mkdirSync(path.join(WWW, 'fonts'), { recursive: true });

/* 1. The poem's recordings, inside the app. */
const AUDIO = path.join(SITE, 'tuhfatul-atfaal/assets/audio');
const lines = new Set();
for (const f of fs.readdirSync(AUDIO)) {
  if (!/^line-\d\d[ab]\.mp3$/.test(f)) continue;
  fs.copyFileSync(path.join(AUDIO, f), path.join(WWW, 'audio', f));
  lines.add(f.slice(0, 8));
}
/* the lines recorded in both halves, without a gap from line 1 */
let ready = 0;
while (lines.has(`line-${String(ready + 1).padStart(2, '0')}a`) && lines.has(`line-${String(ready + 1).padStart(2, '0')}b`)) ready++;

/* 2. The fonts the slides use (the Qur'an font is already inside the page). */
const FONTS = [
  ['Amiri', 400, 'normal', 'amiri', ['arabic', 'latin', 'latin-ext']],
  ['Amiri', 700, 'normal', 'amiri', ['arabic', 'latin', 'latin-ext']],
  ['Fredoka', 500, 'normal', 'fredoka', ['latin', 'latin-ext']],
  ['Fredoka', 600, 'normal', 'fredoka', ['latin', 'latin-ext']],
  ['Nunito', 400, 'normal', 'nunito', ['latin', 'latin-ext']],
  ['Nunito', 400, 'italic', 'nunito', ['latin', 'latin-ext']],
  ['Nunito', 700, 'normal', 'nunito', ['latin', 'latin-ext']],
  ['Nunito', 800, 'normal', 'nunito', ['latin', 'latin-ext']],
];
const RANGES = {
  arabic: 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
};
let css = '/* Tuhfah Slides app: the slide fonts, inside the app (added by build-www.mjs) */\n';
for (const [family, weight, style, pkg, subsets] of FONTS) {
  for (const sub of subsets) {
    const file = `${pkg}-${sub}-${weight}-${style}.woff2`;
    fs.copyFileSync(path.join(APP, 'node_modules/@fontsource', pkg, 'files', file), path.join(WWW, 'fonts', file));
    css += `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url(fonts/${file}) format('woff2');unicode-range:${RANGES[sub]}}\n`;
  }
}
/* 3. App look: no "Full screen" button (the app is already full screen), the
   controls fade away while you watch, and nothing sits under a notch. */
css += `#bf{display:none!important}
#topbtn{margin-top:env(safe-area-inset-top);margin-left:env(safe-area-inset-left)}
#ctl{padding-bottom:env(safe-area-inset-bottom);padding-right:env(safe-area-inset-right)}
html,body{background:#0b1530;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
`;
fs.writeFileSync(path.join(WWW, 'app.css'), css);

/* 4. The page itself. */
let page = fs.readFileSync(path.join(SITE, 't1presentation/index.html'), 'utf8');
page = edit(page, [
  // fonts from inside the app instead of Google Fonts
  ['<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Fredoka:wght@500;600&family=Nunito:ital,wght@0,400;0,700;0,800;1,400&display=swap" rel="stylesheet">',
    '<link rel="stylesheet" href="app.css"><script>window.TUHFAH_APP=true</script>'],
  // the poem's lines play from inside the app; a line recorded later on the website still plays from there
  ["const AUD='https://diinislaam.com/tuhfatul-atfaal/assets/audio/',LINES_READY=31,",
    `const AUD='audio/',WEB_AUD='${WEB_AUDIO}',LINES_READY=${ready},`],
  ["return [{alts:[AUD+'line-'+n+'a.mp3'],hl:el},{alts:[AUD+'line-'+n+'b.mp3'],hl:el}]",
    "return [{alts:[AUD+'line-'+n+'a.mp3',WEB_AUD+'line-'+n+'a.mp3'],hl:el},{alts:[AUD+'line-'+n+'b.mp3',WEB_AUD+'line-'+n+'b.mp3'],hl:el}]"],
  ["fetch(AUD+'line-'+String(pl.dataset.line)", "fetch(WEB_AUD+'line-'+String(pl.dataset.line)"],
  // the app counts as "installed": the controls fade away while you watch
  ["if(fsEl()||navigator.standalone||", "if(window.TUHFAH_APP||fsEl()||navigator.standalone||"],
  // open where you left off
  ["history.replaceState(null,'','#'+(cur+1))}", "history.replaceState(null,'','#'+(cur+1));try{localStorage.setItem('tuhfah-slide',String(cur+1))}catch(e){}}"],
  ["const h=parseInt(location.hash.slice(1));go(h>0?h-1:0);",
    "let h=parseInt(location.hash.slice(1));if(!(h>0))try{h=parseInt(localStorage.getItem('tuhfah-slide'))}catch(e){}go(h>0&&h<=S.length?h-1:0);"],
], 't1presentation/index.html');
fs.writeFileSync(path.join(WWW, 'index.html'), page);

console.log(`www ready: the presentation, ${fs.readdirSync(path.join(WWW, 'audio')).length} recordings (lines 1-${ready} complete), ${fs.readdirSync(path.join(WWW, 'fonts')).length} font files`);
