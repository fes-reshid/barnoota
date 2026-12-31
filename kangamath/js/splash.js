// The opening screen: Kanga and the joey bound across the outback while the pictures load. The bar shows real progress.
{
const box = document.getElementById('splash'), app = document.getElementById('app');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, LEAST = calm ? 0 : 2800, MOST = 6000;

// Chunky name: every letter is drawn in four layers (white edge, brown edge, side, face) so it can bounce as one piece.
const LETTERS = [...'KANGA'].map((c, i) => [c, [92, 187, 288, 390, 486][i], [150, 138, 134, 138, 150][i], [-7, -3, 0, 3, 7][i], 0]).concat([...'MATH'].map((c, i) => [c, [128, 246, 348, 454][i], 272, 0, 1]));
const layer = (cls, dy, cap) => `<g class="${cls}">${LETTERS.map(([c, x, y, r, row], i) => `<g transform="translate(${x} ${y + dy}) rotate(${r})"><text class="row${row}" style="--i:${i}"${cap || ''}>${c}</text></g>`).join('')}</g>`;
const logo = `<svg class="logo" viewBox="0 0 580 330" aria-hidden="true"><defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe45c"/><stop offset="1" stop-color="#ffbe1f"/></linearGradient><linearGradient id="reef" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4fe3da"/><stop offset="1" stop-color="#16b3ab"/></linearGradient></defs>${layer('edge', 5)}${layer('dark', 5)}${layer('side', 11)}${layer('side', 6)}${layer('face', 0)}</svg>`;

// Scenery that slides past. Each strip repeats, so it can loop without a jump.
const TILE = 800, n = Math.ceil(Math.max(innerWidth, innerHeight) / 480) + 1;      // on short screens the strips shrink to .6, so 480 wide
const slide = (cls, h, art) => `<svg class="slide ${cls}" width="${n * TILE}" height="${h}" viewBox="0 0 ${n * TILE} ${h}" aria-hidden="true">${Array.from({ length:n }, (_, i) => `<g transform="translate(${i * TILE} 0)">${art}</g>`).join('')}</svg>`;
const far = `<path d="M0 90Q200 40 400 78T800 90V140H0Z" fill="#9fd9bd"/><path d="M150 96L176 44Q186 28 214 28H372Q402 30 412 50L446 96Z" fill="#d9764f"/><path d="M226 30l-8 66M296 30l4 66M356 32l-2 64" stroke="#b95a38" stroke-width="7" opacity=".45"/><path d="M0 104Q260 72 520 100T800 104V140H0Z" fill="#7fc79c"/>`;
const near = [['gum', 90, 172, 1.25], ['tuft', 190, 176, 1], ['rock', 300, 178, .9], ['gum', 420, 170, .95], ['mound', 520, 178, .8], ['tuft', 590, 178, 1.2], ['gum', 690, 174, 1.4]].map(a => Art.prop(...a)).join('') + '<path d="M0 176Q200 158 400 174T800 176V200H0Z" fill="#8cc870"/>';
const road = `<rect width="800" height="400" fill="#e0703f"/><rect width="800" height="14" fill="#f0905a"/><path d="M0 60H800" stroke="#ffd9a0" stroke-width="9" stroke-dasharray="70 90" stroke-linecap="round" opacity=".85"/><path d="M60 26h34M330 34h22M560 24h40M700 100h50M210 104h44M460 112h26" stroke="#c4522d" stroke-width="7" stroke-linecap="round"/>`;

box.insertAdjacentHTML('afterbegin', `<div class="sun"></div>${slide('far', 140, far)}${slide('near', 200, near)}${slide('road', 400, road)}${Art.signs()}${logo}
  <div class="runner joeyrun"><i class="shade"></i><i class="puff"></i>${Art.kid('kid-leap')}</div><div class="runner"><i class="shade"></i><i class="puff"></i>${Art.side('up')}</div>`);

// ---- progress ----
app.inert = true;
const bar = box.querySelector('.load'), t0 = performance.now(); let got = 0, shown = 0, all = 1, over = false;
const step = p => Promise.resolve(p).catch(() => {}).then(() => got++);
const wait = [document.fonts ? document.fonts.ready : 0, new Promise(r => addEventListener('load', r)), ...Art.first.map(i => i.decode())]; all = wait.length; wait.forEach(step);
const end = () => { if (over) return; over = true; app.inert = false; box.classList.add('off'); setTimeout(() => box.remove(), calm ? 0 : 750); };
const tick = () => {
  const t = performance.now() - t0, real = t > MOST ? 1 : got / all, aim = Math.min(real, LEAST ? t / LEAST : 1);
  shown = Math.max(shown, aim); const p = Math.round(shown * 100);
  bar.style.setProperty('--p', shown); bar.setAttribute('aria-valuenow', p); bar.lastElementChild.textContent = p + '%';
  if (shown < 1) requestAnimationFrame(tick); else setTimeout(end, calm ? 0 : 260);
};
tick();
box.addEventListener('click', () => { if (got >= all) end(); });      // a tap skips the rest once everything is ready
}
