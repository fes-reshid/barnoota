// Landscapes: the hopping map for each land, the strip above a lesson, and the welcome poster.
{
const L = [
  { sky:['#7fd6d2', '#fff0c2'], far:'#83c08d', ground:['#a5d07c', '#82b85f'], path:'#f6dfab', edge:'#d5b173', props:['gum', 'tuft', 'gum', 'tuft', 'rock'] },
  { sky:['#79cdea', '#eafbe6'], far:'#6fb39a', ground:['#8cc878', '#66a866'], path:'#efd9a2', edge:'#c5a467', props:['reed', 'gum', 'pond', 'tuft', 'reed'] },
  { sky:['#5fcdea', '#dff8f4'], far:'#2ba7c6', ground:['#ffe5a8', '#f7cd84'], path:'#fff6df', edge:'#e2b569', props:['palm', 'brolly', 'shellp', 'palm', 'tuft'] },
  { sky:['#ff9f57', '#ffe7ad'], far:'#b4452b', ground:['#df6a3f', '#c04f2c'], path:'#ffc78a', edge:'#a43d20', props:['rock', 'mound', 'tuft', 'rock', 'mound'] },
  { sky:['#3fae93', '#d8f3bd'], far:'#2a805f', ground:['#58ab69', '#33804f'], path:'#e3bd80', edge:'#8d6236', props:['bigtree', 'fern', 'bigtree', 'fern', 'fern'] },
  { sky:['#ffd08a', '#fff3d3'], far:'#1f8fb8', ground:['#3cc0d6', '#167fa8'], path:'#ffe7b0', edge:'#e0b765', props:['coral', 'fan', 'shellp', 'coral', 'fan'] },
  { sky:['#86bdea', '#f1f8ff'], far:'#8aa9cc', ground:['#f7fbff', '#cfe0f1'], path:'#b9d2ea', edge:'#7fa3c8', props:['pine', 'snow', 'pine', 'rock', 'snow'] },
  { sky:['#1f1a4d', '#8a4a86'], far:'#4a2a5e', ground:['#7a3350', '#4b2145'], path:'#f0b67a', edge:'#3a1a3c', props:['mound', 'rock', 'gum', 'tuft', 'rock'], night:true },
];
const POND = `<ellipse cx="0" cy="-12" rx="46" ry="15" fill="#3f9fc0"/><ellipse cx="-6" cy="-15" rx="34" ry="9" fill="#7ccbe0"/><path d="M14-17q8-8 16 0q-8 6-16 0z" fill="#4aa564"/>`;
const put = (k, x, y, s) => k === 'pond' ? `<g transform="translate(${x} ${y}) scale(${s})">${POND}</g>` : Art.prop(k, x, y, s);
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The far view behind a land: w wide, ground starts at y = h.
function view(n, w, h) {
  const t = L[n], r = rnd(n * 97 + 11); let b = `<rect width="${w}" height="${h + 30}" fill="url(#sky${n})"/>`;
  const sun = [w * .78, h * .36];
  if (t.night) { for (let i = 0; i < Math.min(90, w / 9); i++) b += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * h * .8).toFixed(0)}" r="${(r() * 1.5 + .6).toFixed(1)}" fill="#fff" opacity="${(.5 + r() * .5).toFixed(2)}"/>`; b += `<circle cx="${sun[0]}" cy="${sun[1]}" r="30" fill="#fff3cf"/><circle cx="${sun[0] + 12}" cy="${sun[1] - 6}" r="26" fill="#352560"/>` + [[0, 0, 4], [-3, 40, 5], [-22, 17, 3.500], [16, 13, 4], [9, 24, 2]].map(([x, y, s]) => `<circle cx="${w * .2 + x}" cy="${h * .22 + y}" r="${s}" fill="#fff"/>`).join(''); }
  else b += `<circle cx="${sun[0]}" cy="${sun[1]}" r="52" fill="#fff" opacity=".35"/><circle cx="${sun[0]}" cy="${sun[1]}" r="34" fill="#ffd34f"/>` + [[.14, .3, 1], [.46, .18, .7]].map(([x, y, s]) => `<g transform="translate(${w * x} ${h * y}) scale(${s})" fill="#fff" opacity=".9"><ellipse cx="0" cy="0" rx="34" ry="12"/><ellipse cx="-8" cy="-9" rx="16" ry="12"/><ellipse cx="13" cy="-7" rx="13" ry="10"/></g>`).join('');
  const y = h, f = t.far, hill = (x, ww, hh, o = 1) => `<ellipse cx="${x * w}" cy="${y + 22}" rx="${ww}" ry="${hh}" fill="${f}" opacity="${o}"/>`;
  if (n === 3 || n === 7) b += `<path d="M${w * .06} ${y + 10}L${w * .1} ${y - 46}Q${w * .12} ${y - 58} ${w * .2} ${y - 58}H${w * .42}Q${w * .5} ${y - 56} ${w * .52} ${y - 40}L${w * .58} ${y + 10}Z" fill="${f}"/><path d="M${w * .2} ${y - 56}l-6 60M${w * .28} ${y - 56}l3 58M${w * .38} ${y - 56}l-2 58" stroke="#00000022" stroke-width="5"/><path d="M${w * .62} ${y + 10}l18-34q4-6 14-6h${w * .14}q8 0 12 8l16 32z" fill="${f}" opacity=".75"/>`;
  else if (n === 6) b += [[.12, 110, 96], [.42, 150, 128], [.72, 120, 92], [.98, 120, 110]].map(([x, ww, hh]) => `<path d="M${w * x - ww} ${y + 12}L${w * x} ${y - hh}L${w * x + ww} ${y + 12}Z" fill="${f}"/><path d="M${w * x - ww * .33} ${y - hh * .6}L${w * x} ${y - hh}L${w * x + ww * .33} ${y - hh * .6}L${w * x + ww * .14} ${y - hh * .7}L${w * x} ${y - hh * .54}L${w * x - ww * .16} ${y - hh * .7}Z" fill="#fff"/>`).join('');
  else if (n === 2 || n === 5) b += `<rect y="${y - 34}" width="${w}" height="70" fill="${f}"/><path d="M0 ${y - 20}H${w}M0 ${y - 4}H${w}" stroke="#fff" stroke-width="3" stroke-dasharray="34 60" opacity=".55"/><path d="M${w * .3} ${y - 30}h54l-9 13h-36z" fill="#fff"/><path d="M${w * .3 + 25} ${y - 33}v-44l28 40z" fill="#e4553a"/>`;
  else b += hill(.1, w * .3, 60, .7) + hill(.55, w * .36, 84, .6) + hill(.95, w * .3, 66, .8);
  return b;
}
const defs = n => `<defs><linearGradient id="sky${n}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${L[n].sky[0]}"/><stop offset="1" stop-color="${L[n].sky[1]}"/></linearGradient><linearGradient id="gr${n}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${L[n].ground[0]}"/><stop offset="1" stop-color="${L[n].ground[1]}"/></linearGradient></defs>`;
const ridge = (w, y) => `M0 ${y + 10}Q${w * .25} ${y - 14} ${w * .5} ${y + 4}T${w} ${y}`;

const TOP = 176, GAP = 134;
// k stops, the first at the bottom: children hop up the map towards the sky
const spots = (w, k) => Array.from({ length:k }, (_, i) => [w / 2 + Math.sin(i * 1.15 + .4) * Math.min(w * .27, 230), TOP + 86 + (k - 1 - i) * GAP]);
const height = k => TOP + 86 + (k - 1) * GAP + 140;
function land(n, w, k) {
  const t = L[n], P = spots(w, k), H = height(k), r = rnd(n * 31 + 7);
  const road = []; let d = `M${P[0]}`;
  for (let i = 1; i < k; i++) { const [a, b] = P[i-1], [c, e] = P[i]; for (let u = 0; u <= 1; u += .1) road.push([a + (c - a) * u * u * (3 - 2 * u), b + (e - b) * u]); d += `C${a} ${b - GAP * .55} ${c} ${e + GAP * .55} ${c} ${e}`; }
  const clear = (x, y) => !road.some(([a, b]) => Math.abs(a - x) < 58 && b < y + 14 && b > y - 128);      // nothing grows on the path
  const items = [];
  for (let i = 0; i < k; i++) for (const side of [-1, 1]) { const [x, y] = P[i], room = side < 0 ? x : w - x; for (let j = 0; j * 150 + 100 < room; j++) { const px = side < 0 ? room - 118 - j * 150 - r() * 26 : w - room + 118 + j * 150 + r() * 26; const py = y + 6 + r() * 54, size = .72 + r() * .3; if (px > 14 && px < w - 14 && clear(px, py)) items.push([t.props[(i + j + (side > 0 ? 2 : 0)) % 5], px, py, size]); } }
  items.sort((a, b) => a[2] - b[2]);
  return `<svg class="land" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" aria-hidden="true">${defs(n)}${view(n, w, TOP)}<path d="${ridge(w, TOP)}V${H}H0Z" fill="url(#gr${n})"/><path d="${d}" fill="none" stroke="${t.edge}" stroke-width="42" stroke-linecap="round" transform="translate(0 5)"/><path d="${d}" fill="none" stroke="${t.path}" stroke-width="38" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${t.edge}" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 20" opacity=".7"/>${items.map(i => put(...i)).join('')}</svg>`;
}
// Cropped scenery that always reaches the edges; ground takes the bottom part.
const strip = (n, w = 900, h = 150, g = 46) => `<svg class="scene" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${defs(n)}${view(n, w, h - g)}<path d="${ridge(w, h - g)}V${h}H0Z" fill="url(#gr${n})"/></svg>`;
const poster = () => { const w = 1200, h = 900, y = 640; return `<svg class="scene" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${defs(3)}<defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2fb0aa"/><stop offset=".62" stop-color="#a9e2cf"/><stop offset="1" stop-color="#fff0bd"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#dawn)"/><circle cx="600" cy="520" r="300" fill="#fff" opacity=".16"/><circle cx="600" cy="520" r="232" fill="#ffd34f"/>
  <path d="M-10 ${y + 20}L60 ${y - 74}Q80 ${y - 96} 130 ${y - 96}H330Q380 ${y - 92} 396 ${y - 60}L440 ${y + 20}Z" fill="#c25233"/><path d="M150 ${y - 94}l-12 110M220 ${y - 94}l6 110M300 ${y - 94}l-4 110" stroke="#9a3a22" stroke-width="10" opacity=".5"/><path d="M790 ${y + 20}l44-70q10-14 34-14h180q24 0 36 18l60 66z" fill="#cf6240"/>
  <path d="M0 ${y + 14}Q300 ${y - 30} 600 ${y}T1200 ${y - 6}V${h}H0Z" fill="#e0703f"/><path d="M0 ${y + 110}Q380 ${y + 50} 760 ${y + 100}T1200 ${y + 80}V${h}H0Z" fill="#c4522d"/>${[['gum', 330, 700, 1.5], ['gum', 905, 690, 1.35], ['gum', 120, 740, 1.9], ['gum', 1100, 730, 2], ['tuft', 420, 760, 1.2], ['tuft', 800, 750, 1.2], ['mound', 1000, 790, 1.2], ['rock', 230, 810, 1.4], ['tuft', 950, 850, 1.4], ['tuft', 330, 860, 1.5]].map(i => put(...i)).join('')}</svg>`; };
window.Lands = { land, spots, height, strip, poster, night:n => !!L[n].night, theme:n => L[n] };
}
