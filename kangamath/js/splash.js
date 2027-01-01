// The opening screen: Kanga and the joey bound across the outback while the pictures load. The bar shows real progress.
{
const box = document.getElementById('splash'), app = document.getElementById('app');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, LEAST = calm ? 0 : 2500, MOST = 6000;

// Chunky name: every letter is drawn in four layers (white edge, brown edge, side, face) so it can bounce as one piece.
const LETTERS = [...'KANGA'].map((c, i) => [c, [92, 187, 288, 390, 486][i], [150, 138, 134, 138, 150][i], [-7, -3, 0, 3, 7][i], 0]).concat([...'MATH'].map((c, i) => [c, [128, 246, 348, 454][i], 272, 0, 1]));
const layer = (cls, dy, cap) => `<g class="${cls}">${LETTERS.map(([c, x, y, r, row], i) => `<g transform="translate(${x} ${y + dy}) rotate(${r})"><text class="row${row}" style="--i:${i}"${cap || ''}>${c}</text></g>`).join('')}</g>`;
const logo = `<svg class="logo" viewBox="0 0 580 330" aria-hidden="true"><defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe45c"/><stop offset="1" stop-color="#ffbe1f"/></linearGradient><linearGradient id="reef" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4fe3da"/><stop offset="1" stop-color="#16b3ab"/></linearGradient></defs>${layer('edge', 5)}${layer('dark', 5)}${layer('side', 11)}${layer('side', 6)}${layer('face', 0)}</svg>`;

// Scenery that slides past. Each strip repeats, so it can loop without a jump.
const TILE = 800, n = Math.ceil(Math.max(innerWidth, innerHeight) / 480) + 1;      // on short screens the strips shrink to .6, so 480 wide
const slide = (cls, h, art) => `<svg class="slide ${cls}" width="${n * TILE}" height="${h}" viewBox="0 0 ${n * TILE} ${h}" aria-hidden="true">${Array.from({ length:n }, (_, i) => `<g transform="translate(${i * TILE} 0)">${art}</g>`).join('')}</svg>`;
const far = `<path d="M-1 90H0Q200 40 400 78T800 90H801V140H-1Z" fill="#9fd9bd"/><path d="M150 96L176 44Q186 28 214 28H372Q402 30 412 50L446 96Z" fill="#d9764f"/><path d="M226 30l-8 66M296 30l4 66M356 32l-2 64" stroke="#b95a38" stroke-width="7" opacity=".45"/><path d="M-1 104H0Q260 72 520 100T800 104H801V140H-1Z" fill="#7fc79c"/>`;
const near = [['gum', 90, 172, 1.25], ['tuft', 190, 176, 1], ['rock', 300, 178, .9], ['gum', 420, 170, .95], ['mound', 520, 178, .8], ['tuft', 590, 178, 1.2], ['gum', 690, 174, 1.4]].map(a => Art.prop(...a)).join('') + '<path d="M-1 176H0Q200 158 400 174T800 176H801V200H-1Z" fill="#8cc870"/>';
const road = `<rect x="-1" width="802" height="400" fill="#e0703f"/><rect x="-1" width="802" height="14" fill="#f0905a"/><path d="M0 60H800" stroke="#ffd9a0" stroke-width="9" stroke-dasharray="70 90" stroke-linecap="round" opacity=".85"/><path d="M60 26h34M330 34h22M560 24h40M700 100h50M210 104h44M460 112h26" stroke="#c4522d" stroke-width="7" stroke-linecap="round"/>`;

box.insertAdjacentHTML('afterbegin', `<div class="sun"></div>${slide('far', 140, far)}${slide('near', 200, near)}${slide('road', 400, road)}${Art.signs()}${logo}
  <div class="runner joeyrun"><i class="shade"></i><i class="puff"></i>${Art.kid('kid-leap')}</div><div class="runner"><i class="shade"></i><i class="puff"></i>${Art.side('up')}</div>`);

// Kanga and the joey run in as soon as their pictures are ready.
box.querySelectorAll('.runner').forEach((r, i) => Art.first[1 - i].decode().catch(() => {}).then(() => r.classList.add('ready')));

// ---- progress, then the Play button ----
// Phones stay silent until the first tap, so the tap on Play is also what turns the sound on.
app.inert = true;
const bar = box.querySelector('.load'), play = box.querySelector('.playbtn'), t0 = performance.now(); let got = 0, shown = 0, over = false, met = false;
const wait = [document.fonts ? document.fonts.ready : 0, new Promise(r => addEventListener('load', r)), ...Art.first.map(i => i.decode()), Sound.ready];
wait.forEach(p => Promise.resolve(p).catch(() => {}).then(() => got++));
const noise = () => {      // soft landings in step with Kanga's feet, and a hello
  if (over || !Sound.on || !Sound.awake()) return; const a = box.querySelector('.up').getAnimations?.()[0]; Sound.steps((780 - (a ? a.currentTime % 780 : 0)) / 1000);
  if (!met) { met = true; Voice.line(Say.LINES.hello, .4); }
};
const end = () => { if (over) return; over = true; Sound.hush(); Sound.play('go'); if (Sound.on) Voice.line(`${met ? '' : Say.LINES.hello + ' '}${Say.LINES.hop[Math.floor(Math.random() * 3)]}`, .25); app.inert = false; box.classList.add('off'); setTimeout(() => box.remove(), calm ? 0 : 1100); };
const ready = () => { bar.hidden = true; play.hidden = false; };
const tick = () => {
  const t = performance.now() - t0, real = t > MOST ? 1 : got / wait.length;
  shown = Math.max(shown, Math.min(real, LEAST ? t / LEAST : 1)); const p = Math.round(shown * 100);
  bar.style.setProperty('--p', shown); bar.setAttribute('aria-valuenow', p); bar.lastElementChild.textContent = p + '%';
  shown < 1 ? requestAnimationFrame(tick) : setTimeout(ready, calm ? 0 : 200);
};
tick();
Sound.ready.then(() => [0, 400, 1000].forEach(ms => setTimeout(noise, ms))).catch(() => {});      // some computers allow sound straight away
box.addEventListener('click', () => { if (!play.hidden) return end(); if (Sound.awake()) noise(); else setTimeout(noise, 120); });
addEventListener('keydown', e => { if (!over && !play.hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); end(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.hush(); });
}
