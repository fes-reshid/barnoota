// KangaMath pictures. Kanga is our own 3D model, rendered once to layers in img/ (see README); everything else is inline SVG.
{
// ---- things Kanga can wear: one layer each, drawn over the body ----
const WEAR = {
  bushhat:{ slot:'head', name:'Bush hat', cost:30 }, cap:{ slot:'head', name:'Sun cap', cost:20 }, crown:{ slot:'head', name:'Wattle crown', cost:60 },
  round:{ slot:'eyes', name:'Round glasses', cost:25 }, star:{ slot:'eyes', name:'Star shades', cost:45 },
  bandana:{ slot:'neck', name:'Red bandana', cost:20 }, scarf:{ slot:'neck', name:'Stripy scarf', cost:35 },
  cape:{ slot:'back', name:'Hero cape', cost:80 }, boots:{ slot:'feet', name:'Gumboots', cost:40 }, joey:{ slot:'pouch', name:'Baby joey', cost:120 },
};
const SLOTS = ['back', 'feet', 'pouch', 'neck', 'eyes', 'head'];
// Where each layer sits: [x, y, width, height] on a 749 x 1040 page, or 1165 x 1040 for sit and leap.
const BOX = {
  rest:[63,28,677,1004], 'wave-body':[64,30,676,1002], 'wave-arm':[399,310,121,264], cheer:[3,30,738,1002], sit:[198,43,762,997], leap:[91,11,1032,1029], 'kid-leap':[85,40,545,560], 'kid-sit':[57,42,347,550], 'kid-up':[26,42,377,550], 'kid-side':[139,48,390,550], 'cape-cheer':[114,357,522,457], 'joey-cheer':[151,535,165,360], bandana:[176,345,200,226], boots:[15,863,456,188], bushhat:[124,111,250,170], cap:[173,162,158,121], cape:[114,342,522,472], crown:[159,134,200,131], joey:[143,520,200,393], round:[150,195,192,140], scarf:[159,342,250,358], star:[141,177,206,163], 'cape-wave':[114,350,522,464], 'joey-wave':[150,505,175,403],
};
const pic = (k, cls = '') => { const [x, y, w, h] = BOX[k]; return `<image href="img/${k}.webp" x="${x}" y="${y}" width="${w}" height="${h}" ${cls && `class="${cls}"`}/>`; };
const worn = (wear, slots, pose) => slots.map(s => wear[s]).filter(k => WEAR[k]).map(k => pic(BOX[`${k}-${pose}`] ? `${k}-${pose}` : k, `k-${k}`)).join('');

// The joey out of the pouch. It hops to the ground, plays, and hops back in (timed in style.css).
const KID = .8, small = (k, x, y, cls, flip = 1) => { const [a, b, w, h] = BOX[k]; return `<g transform="translate(${x} ${y}) scale(${KID * flip} ${KID})">${`<image class="${cls}" href="img/${k}.webp" x="${-w / 2}" y="${-h}" width="${w}" height="${h}"/>`}</g>`; };
const romp = `<g class="romp"><ellipse class="r-shade" cx="0" cy="-14" rx="120" ry="20" fill="#3a1f1a" opacity=".16"/><g class="r-hop">${small('kid-leap', 0, 0, 'r-out')}${small('kid-sit', 24, 0, 'r-sit')}${small('kid-up', 24, 0, 'r-up')}${small('kid-leap', 0, 0, 'r-in', -1)}</g></g>`;
const kid = (k, cls = '') => { const [, , w, h] = BOX[k]; return `<svg class="joey ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><image href="img/${k}.webp" width="${w}" height="${h}"/></svg>`; };

const kidside = () => { const [, , w, h] = BOX['kid-side'], [, , W, H] = BOX['kid-leap']; return `<svg class="joey" viewBox="0 0 ${W} ${H}" aria-hidden="true"><image class="s-sit" href="img/kid-side.webp" x="${(W - w) / 2}" y="${H - h}" width="${w}" height="${h}"/><image class="s-leap" href="img/kid-leap.webp" width="${W}" height="${H}"/></svg>`; };

// Plus, minus, times and divide as stickers that float up. Each one moves in its own way.
const SIGN = { plus:['#8fd14f', 'M-34 0H34M0-34V34'], minus:['#ff5a36', 'M-34 0H34'], times:['#18b9d8', 'M-25-25L25 25M25-25L-25 25'], divide:['#a467e0', 'M-34 0H34', '<g class="dots"><circle cy="-27" r="10"/><circle cy="27" r="10"/></g>'] };
const signs = () => `<div class="signs" aria-hidden="true">${['plus', 'minus', 'times', 'divide', 'minus', 'plus', 'divide', 'times'].map((k, i) => { const [c, d, dots = ''] = SIGN[k]; return `<span style="left:${[7, 72, 38, 78, 20, 56, 4, 64][i]}%;width:${[74, 62, 50, 70, 48, 60, 56, 78][i]}px;animation-delay:${-i * .7}s"><svg viewBox="-56 -56 112 112" class="${k}"><g class="glow"><path d="${d}"/>${dots}</g><g style="color:${c}"><path d="${d}"/>${dots}</g></svg></span>`; }).join('')}</div>`;

// Whole kangaroo. pose: 'wave' | 'cheer' | 'rest'
const front = ({ pose = 'wave', wear = {}, cls = '', out = false } = {}) => `<svg class="kanga ${cls} ${out && wear.pouch === 'joey' ? 'play' : ''}" viewBox="0 16 749 1040" role="img" aria-label="Kanga the kangaroo">
  <g fill="#3a1f1a"><ellipse cx="330" cy="962" rx="292" ry="46" opacity=".10"/><ellipse cx="290" cy="962" rx="200" ry="32" opacity=".12"/></g>
  <g class="k-all">${pose === 'wave' ? pic('wave-body') : pic(pose)}${worn(wear, ['back'], pose)}${pose === 'wave' ? `<g class="k-arm">${pic('wave-arm')}</g>` : ''}${worn(wear, SLOTS.slice(1), pose)}</g>${out && wear.pouch === 'joey' ? romp : ''}</svg>`;

// Head in a round badge, for beside a question. The ears pop out of the top.
const bust = ({ mood = 'happy', wear = {} } = {}) => `<svg class="kanga" viewBox="112 20 290 372" aria-hidden="true"><circle cx="257" cy="250" r="136" fill="#ffdc8a"/>
  <g clip-path="path('M112 0H402V250H393A136 136 0 0 1 121 250H112Z')"><g ${mood === 'think' ? 'transform="rotate(-9 257 330)"' : ''}>${pic(mood === 'cheer' ? 'cheer' : 'rest')}${worn(wear, ['neck', 'eyes', 'head'])}</g></g></svg>`;

// One thing from the shop, shown on Kanga.
const VIEW = { head:'112 20 290 250', eyes:'130 160 220 190', neck:'120 330 270 250', back:'60 300 560 540', feet:'0 780 480 270', pouch:'50 490 330 360' };
const mini = k => `<svg viewBox="${VIEW[WEAR[k].slot]}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${pic('rest')}${pic(k)}</svg>`;

// Side view. It sits until its holder has the class "hop", then it leaps.
const side = (cls = '') => `<svg class="hopper ${cls}" viewBox="91 11 1032 1029" aria-hidden="true">${pic('sit', 's-sit')}${pic('leap', 's-leap')}</svg>`;

// Load the pictures early and hold on to them, so they never blink in.
const kept = [], keep = ks => ks.forEach(k => { const i = new Image(); i.src = `img/${k}.webp`; kept.push(i); });
if (typeof document !== 'undefined') {      // the checkers in tools/ load this file without a page
  const first = ['leap', 'kid-leap', 'sit', 'rest', 'cheer', 'wave-body', 'wave-arm', 'bandana', 'joey-wave', 'kid-sit', 'kid-up']; keep(first);
  addEventListener('load', () => setTimeout(() => keep(Object.keys(BOX).filter(k => !first.includes(k))), 1500));
}

// ---- small things to count ----
const THING = {
  mango:`<path d="M10 24C6 12 18 4 28 8C38 12 38 28 28 34C20 38 12 34 10 24Z" fill="#ffb02e"/><path d="M28 8C38 12 38 28 28 34C22 37 17 36 14 32C28 30 32 18 28 8Z" fill="#f07f2f"/><path d="M27 9Q28 2 36 3Q34 10 27 9Z" fill="#3f8f4a"/>`,
  leaf:`<path d="M6 36C4 16 18 4 36 4C38 24 24 36 6 36Z" fill="#4aa564"/><path d="M36 4C38 24 24 36 6 36Z" fill="#2f8350"/><path d="M6 36L26 14" stroke="#cdebc9" stroke-width="2" stroke-linecap="round"/>`,
  shell:`<path d="M20 6C34 6 38 20 34 28L24 36H16L6 28C2 20 6 6 20 6Z" fill="#f79ab0"/><path d="M20 8v26M12 10l5 24M28 10l-5 24M6 20l10 14M34 20L24 34" stroke="#d6617f" stroke-width="2" stroke-linecap="round"/>`,
  boomerang:`<path d="M4 30C6 14 16 4 34 4C40 4 40 11 34 12C22 13 14 20 12 32C11 38 3 37 4 30Z" fill="#b5652b"/><path d="M7 26l6 2M13 14l5 5M26 6l1 6" stroke="#ffe0a3" stroke-width="2.500" stroke-linecap="round"/>`,
  paw:`<ellipse cx="20" cy="27" rx="10" ry="8" fill="#8a4a2b"/><circle cx="8" cy="17" r="4.500" fill="#8a4a2b"/><circle cx="16" cy="10" r="4.500" fill="#8a4a2b"/><circle cx="25" cy="10" r="4.500" fill="#8a4a2b"/><circle cx="33" cy="17" r="4.500" fill="#8a4a2b"/>`,
  star:`<path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffc53d" stroke="#e09c10" stroke-width="2" stroke-linejoin="round"/>`,
};
const thing = (k, cls='') => `<svg class="thing ${cls}" viewBox="0 0 40 40" aria-hidden="true">${THING[k]}</svg>`;
const star = (on=true, cls='') => `<svg class="star ${cls}" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="${on?'#ffc53d':'#e4dcd3'}" stroke="${on?'#d98f0c':'#cfc4b8'}" stroke-width="2.500" stroke-linejoin="round"/></svg>`;
const coin = `<svg class="coin" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="17" fill="#d98f0c"/><circle cx="20" cy="19" r="17" fill="#ffc53d"/><path d="M12 26C9 17 15 11 22 10C24 6 28 7 27 11C31 14 29 18 25 18C25 24 21 28 12 26Z" fill="#d98f0c"/></svg>`;

// ---- interface icons ----
const I = {
  journey:'<path d="M5 19c6 2 4-6 9-5s5-6 1-7" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-dasharray="3.500 3.500"/><path d="M17 2c-3 0-5 2-5 4.500S17 13 17 13s5-4 5-6.500S20 2 17 2z" fill="currentColor"/><circle cx="17" cy="6.500" r="1.700" fill="#fff"/><circle cx="5" cy="19" r="2.400" fill="currentColor"/>',
  practice:'<path d="M4 4.500A2.500 2.500 0 0 1 6.500 2H20v16H7a3 3 0 0 0-3 2z" fill="currentColor"/><path d="M4 20a2 2 0 0 0 2 2h14v-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 6v8M8 10h8" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>',
  kanga:'<path d="M8.500 9C4.500 7 3 3.500 4 1c4 .5 7 4 7 7zM15.500 9c4-2 5.500-5.500 4.500-8-4 .5-7 4-7 7z" fill="currentColor"/><path d="M12 6c5 0 7.500 3 7 7-.3 2.500-2 3-2.500 5-.6 2.700-2 4.500-4.500 4.500S8 20.700 7.500 18C7 16 5.300 15.500 5 13c-.5-4 2-7 7-7z" fill="currentColor"/><circle cx="9" cy="12.500" r="1.300" fill="#fff"/><circle cx="15" cy="12.500" r="1.300" fill="#fff"/><ellipse cx="12" cy="17" rx="2" ry="1.400" fill="#fff"/>',
  grownups:'<path d="M12 2l2 2.700 3.300-.5.6 3.300 3 1.500-1.500 3 1.500 3-3 1.500-.6 3.300-3.300-.5L12 22l-2-2.700-3.300.5-.6-3.300-3-1.500 1.500-3-1.500-3 3-1.500.6-3.300 3.300.5z" fill="currentColor"/><circle cx="12" cy="12" r="3.400" fill="#fff"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  rub:'<path d="M9 20l-5-5a2 2 0 0 1 0-3l8-8a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-8 8z" fill="currentColor"/><path d="M8 9l7 7" stroke="#fff" stroke-width="2"/><path d="M8 21h13" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  say:'<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16.500 8.500a5 5 0 0 1 0 7M19 5.500a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  keys:'<g fill="currentColor"><rect x="3" y="3" width="5" height="5" rx="1.500"/><rect x="9.500" y="3" width="5" height="5" rx="1.500"/><rect x="16" y="3" width="5" height="5" rx="1.500"/><rect x="3" y="9.500" width="5" height="5" rx="1.500"/><rect x="9.500" y="9.500" width="5" height="5" rx="1.500"/><rect x="16" y="9.500" width="5" height="5" rx="1.500"/><rect x="9.500" y="16" width="5" height="5" rx="1.500"/></g>',
  pencil:'<path d="M4 20l1.200-5L16 4.200a2 2 0 0 1 2.800 0l1 1a2 2 0 0 1 0 2.800L9 18.800z" fill="currentColor"/><path d="M14 6.500l3.500 3.500" stroke="#fff" stroke-width="1.800"/>',
  left:'<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  right:'<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10V7.500a4 4 0 0 1 8 0V10" fill="none" stroke="currentColor" stroke-width="2.500"/>',
  tick:'<path d="M5 13l5 5L20 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  back:'<path d="M20 5H9L2.500 12 9 19h11a1.500 1.500 0 0 0 1.500-1.500v-11A1.500 1.500 0 0 0 20 5z" fill="currentColor"/><path d="M11.500 9.500l5 5M16.500 9.500l-5 5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
};
const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

// ---- scenery, placed by its foot at (0,0) ----
const PROP = {
  gum:`<path d="M-6 0C-4-40-10-60-2-96L8-96C4-60 8-40 8 0Z" fill="#f3e4d2"/><path d="M2 0C2-40 4-60 6-96L8-96C4-60 8-40 8 0Z" fill="#cdb298"/><path d="M0-60L-26-86M4-70L28-92" stroke="#e4d0ba" stroke-width="6" stroke-linecap="round"/><ellipse cx="-28" cy="-96" rx="28" ry="19" fill="#4f9d6a"/><ellipse cx="28" cy="-100" rx="30" ry="20" fill="#3c855a"/><ellipse cx="2" cy="-116" rx="34" ry="23" fill="#62b27c"/><ellipse cx="-8" cy="-122" rx="16" ry="8" fill="#86cb98"/>`,
  tuft:`<path d="M-16 0Q-14-18-22-26Q-6-20-5 0ZM-6 0Q-4-26 0-36Q6-22 6 0ZM5 0Q8-18 22-26Q16-12 16 0Z" fill="#7aa84a"/><path d="M0 0Q2-20 0-36Q6-22 6 0Z" fill="#5c8a37"/>`,
  rock:`<path d="M-34 0Q-36-22-16-30Q6-40 24-24Q36-14 34 0Z" fill="#c9583a"/><path d="M34 0Q36-14 24-24Q14-33 2-34Q18-18 10 0Z" fill="#9d3f29"/>`,
  mound:`<path d="M-20 0C-18-30-14-62-4-70C6-76 12-60 14-44C18-30 22-14 22 0Z" fill="#b34a2c"/><path d="M4-70C10-68 12-56 14-44C18-30 22-14 22 0H8C10-26 8-50 4-70Z" fill="#8c3520"/>`,
  palm:`<path d="M-5 0Q2-44 10-80L18-78Q10-40 7 0Z" fill="#a8713c"/><path d="M14-80Q-10-104-34-82Q-10-90 14-80ZM14-80Q-4-116-28-112Q-2-104 14-80ZM14-80Q38-108 58-86Q34-92 14-80ZM14-80Q26-116 50-116Q28-104 14-80Z" fill="#2f9160"/><path d="M14-80Q-8-76-20-54Q-2-72 14-80ZM14-80Q40-78 48-54Q32-74 14-80Z" fill="#24764d"/>`,
  shellp:`<g transform="translate(-20 -38)">${THING.shell}</g>`,
  brolly:`<path d="M0 0L6-70" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M-38-58Q-26-98 8-94Q42-88 46-46Z" fill="#fff"/><path d="M-38-58Q-26-98 8-94Q-10-82-10-55ZM18-51Q22-76 8-94Q42-88 46-46Z" fill="#e4443c"/>`,
  reed:`<path d="M-8 0Q-10-40-14-62M0 0Q0-46 2-78M9 0Q12-34 18-54" stroke="#5b8c3e" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-18" y="-76" width="8" height="22" rx="4" fill="#7a4a28"/><rect x="-2" y="-94" width="8" height="24" rx="4" fill="#8f5a33"/><rect x="15" y="-68" width="8" height="20" rx="4" fill="#7a4a28"/>`,
  fern:`<path d="M0 0Q-30-30-52-22Q-34-46 0 0ZM0 0Q-20-56-40-64Q-8-64 0 0ZM0 0Q4-60 20-74Q24-40 0 0ZM0 0Q30-44 54-40Q36-14 0 0Z" fill="#2c8a5c"/><path d="M0 0Q4-60 20-74Q24-40 0 0Z" fill="#49b07a"/>`,
  bigtree:`<path d="M-12 0Q-4-60-8-110H10Q8-60 16 0Z" fill="#7a4b2f"/><ellipse cx="-24" cy="-108" rx="38" ry="28" fill="#1f7a53"/><ellipse cx="28" cy="-112" rx="38" ry="28" fill="#176645"/><ellipse cx="0" cy="-134" rx="44" ry="30" fill="#2c9466"/><ellipse cx="-12" cy="-142" rx="20" ry="10" fill="#57b887"/>`,
  coral:`<path d="M0 0V-34M0-16Q-20-20-20-44M0-24Q18-26 20-54M-20-32Q-30-36-30-48M20-40Q30-42 32-56M0-34L-4-62" stroke="#ff7f6b" stroke-width="10" fill="none" stroke-linecap="round"/>`,
  fan:`<path d="M0 0Q-44-20-36-62Q-10-84 14-74Q42-60 34-30Q24-8 0 0Z" fill="#b65ad1"/><path d="M0 0L-24-58M0 0L-4-72M0 0L18-64M0 0L30-40" stroke="#e2a5f0" stroke-width="4" stroke-linecap="round"/>`,
  pine:`<rect x="-6" y="-20" width="12" height="20" fill="#7a4b2f"/><path d="M0-112L30-66H16L38-34H20L44-10H-44L-20-34H-38L-16-66H-30Z" fill="#2c7a6b"/><path d="M0-112L30-66H16L38-34H20L44-10H4Z" fill="#1f5f55"/><path d="M0-112L16-88Q6-80 0-88Q-8-78-16-88Z" fill="#fff"/>`,
  snow:`<path d="M-34 0Q-34-24-12-24Q-2-38 14-28Q36-26 36 0Z" fill="#fff"/><path d="M36 0Q36-26 14-28Q24-14 14 0Z" fill="#c9def0"/>`,
};
const prop = (k, x, y, s=1) => `<g transform="translate(${x} ${y}) scale(${s})">${PROP[k]}</g>`;

window.Art = { WEAR, first:kept.slice(0, 11), signs, kid, kidside, front, bust, side, mini, thing, THINGS:Object.keys(THING), star, coin, icon, prop };
}
