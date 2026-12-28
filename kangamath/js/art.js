// KangaMath drawings. Everything is original inline SVG, so the game needs no image files.
{
const C = { fur:'#cf7a42', furD:'#a9592c', furL:'#e69a5f', cream:'#fbe3c2', pink:'#f2a38f', ink:'#3a1f1a', nose:'#47261f' };

// ---- things Kanga can wear, drawn on the front pose (viewBox 0 -40 400 560) ----
const WEAR = {
  bushhat:{ slot:'head', name:'Bush hat', cost:30, svg:`<path d="M84 74Q200 128 316 74Q306 98 268 104Q200 118 132 104Q94 98 84 74Z" fill="#7d5a34"/><path d="M138 88Q136 22 172 24Q200 40 228 24Q264 22 262 88Q200 112 138 88Z" fill="#a67a48"/><path d="M137 74Q200 98 263 74L262 90Q200 114 138 90Z" fill="#5a3d22"/><path d="M172 24Q200 40 228 24Q214 60 200 62Q186 60 172 24Z" fill="#8d6538"/>` },
  cap:{ slot:'head', name:'Sun cap', cost:20, svg:`<path d="M136 94Q134 32 200 30Q266 32 264 94Q200 76 136 94Z" fill="#1f9d8f"/><path d="M200 30Q236 34 240 85Q264 88 264 94Q266 32 200 30Z" fill="#157a70"/><path d="M130 94Q200 66 270 94Q276 108 262 110Q200 88 138 110Q124 108 130 94Z" fill="#ffc53d"/><circle cx="200" cy="31" r="7" fill="#ffc53d"/>` },
  crown:{ slot:'head', name:'Wattle crown', cost:60, svg:`<path d="M130 92Q200 58 270 92" fill="none" stroke="#3d7a45" stroke-width="12" stroke-linecap="round"/>${[[134,90],[154,76],[177,69],[200,66],[223,69],[246,76],[266,90]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%2?13:16}" fill="${i%2?'#ffe27a':'#ffc53d'}"/><circle cx="${x-4}" cy="${y-4}" r="4" fill="#fff6cf"/>`).join('')}` },
  round:{ slot:'eyes', name:'Round glasses', cost:25, svg:`<g fill="#ffffff33" stroke="#25496e" stroke-width="8"><circle cx="161" cy="146" r="31"/><circle cx="239" cy="146" r="31"/><path d="M192 142Q200 136 208 142" fill="none"/></g>` },
  star:{ slot:'eyes', name:'Star shades', cost:45, svg:`<g fill="#d93a6a" stroke="#fff" stroke-width="5" stroke-linejoin="round"><path id="kmst" d="M161 104l12 26 29 4-21 20 5 29-25-14-25 14 5-29-21-20 29-4z"/><path d="M239 104l12 26 29 4-21 20 5 29-25-14-25 14 5-29-21-20 29-4z"/></g><path d="M146 136l12-12M224 136l12-12" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>` },
  bandana:{ slot:'neck', name:'Red bandana', cost:20, svg:`<path d="M146 246Q200 282 254 246Q262 262 250 270L206 300Q200 306 194 300L150 270Q138 262 146 246Z" fill="#d6342f"/><path d="M146 246Q200 282 254 246Q260 258 254 266Q200 298 146 266Q140 258 146 246Z" fill="#a82320"/><g fill="#fff"><circle cx="182" cy="281" r="4.500"/><circle cx="200" cy="292" r="4.500"/><circle cx="218" cy="281" r="4.500"/></g>` },
  scarf:{ slot:'neck', name:'Stripy scarf', cost:35, svg:`<path d="M222 262L252 352L216 360L200 272Z" fill="#2a63b8"/><path d="M230 290l-22 8M239 316l-24 8M247 342l-28 8" stroke="#ffd45c" stroke-width="10"/><path d="M144 244Q200 280 256 244Q268 268 250 278Q200 304 150 278Q132 268 144 244Z" fill="#3a7bd5"/><path d="M168 256l-6 26M200 264v28M232 256l6 26" stroke="#ffd45c" stroke-width="10"/>` },
  cape:{ slot:'back', name:'Hero cape', cost:80, svg:`<path d="M150 250Q70 340 58 462Q120 442 150 470Q200 440 250 470Q280 442 342 462Q330 340 250 250Z" fill="#6b3fc4"/><path d="M150 250Q104 340 104 452Q120 446 134 456Q140 340 170 262ZM250 250Q296 340 296 452Q280 446 266 456Q260 340 230 262Z" fill="#55309f"/>` },
  boots:{ slot:'feet', name:'Gumboots', cost:40, svg:`<g fill="#ffc53d"><path d="M112 424Q148 412 178 428L180 474Q182 500 150 502L96 502Q76 500 84 478Q92 464 110 460Z"/><path d="M288 424Q252 412 222 428L220 474Q218 500 250 502L304 502Q324 500 316 478Q308 464 290 460Z"/></g><g fill="#e09c10"><path d="M84 484Q120 494 180 484Q178 502 150 502L96 502Q80 500 84 484ZM316 484Q280 494 220 484Q222 502 250 502L304 502Q320 500 316 484Z"/><path d="M111 424Q148 410 178 426L178 438Q148 424 111 436ZM289 424Q252 410 222 426L222 438Q252 424 289 436Z"/></g>` },
  joey:{ slot:'pouch', name:'Baby joey', cost:120, svg:'' },
};

const EYES = {
  happy:(x)=>`<ellipse cx="${x}" cy="147" rx="16" ry="20" fill="${C.ink}"/><circle cx="${x+5}" cy="139" r="6.5" fill="#fff"/><circle cx="${x-5}" cy="154" r="3.2" fill="#fff"/>`,
  think:(x)=>`<ellipse cx="${x}" cy="147" rx="16" ry="20" fill="${C.ink}"/><circle cx="${x+7}" cy="136" r="6.5" fill="#fff"/><circle cx="${x+1}" cy="150" r="3" fill="#fff"/>`,
  cheer:(x)=>`<path d="M${x-17} 153Q${x} 126 ${x+17} 153" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>`,
  oops:(x)=>`<ellipse cx="${x}" cy="150" rx="15" ry="18" fill="${C.ink}"/><circle cx="${x+4}" cy="142" r="6" fill="#fff"/><path d="M${x<200?x-16:x+16} 122L${x<200?x+12:x-12} 112" stroke="${C.furD}" stroke-width="7" stroke-linecap="round"/>`,
};
const MOUTH = {
  happy:`<path d="M178 222Q200 246 222 222" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`,
  think:`<path d="M184 226Q204 240 220 224" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`,
  cheer:`<path d="M174 220Q200 228 226 220Q224 256 200 256Q176 256 174 220Z" fill="#8c2a24"/><path d="M184 244Q200 232 216 244Q210 256 200 256Q190 256 184 244Z" fill="#f0776b"/>`,
  oops:`<path d="M182 236Q200 220 218 236" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`,
};

function head(mood, wear){
  return `<g class="k-ear k-earl"><path d="M174 90C128 66 98 14 110 -32C152 -24 190 24 196 80Z" fill="${C.fur}"/><path d="M166 76C138 56 118 20 122 -10C148 0 176 36 182 72Z" fill="${C.pink}"/></g>
  <g class="k-ear k-earr"><path d="M226 90C272 66 302 14 290 -32C248 -24 210 24 204 80Z" fill="${C.furD}"/><path d="M234 76C262 56 282 20 278 -10C252 0 224 36 218 72Z" fill="#dc8874"/></g>
  <path d="M200 66C254 66 284 102 280 148C277 180 258 194 250 216C243 246 224 262 200 262C176 262 157 246 150 216C142 194 123 180 120 148C116 102 146 66 200 66Z" fill="${C.fur}"/>
  <path d="M200 66C254 66 284 102 280 148C277 180 258 194 250 216C243 246 224 262 200 262C226 240 250 190 250 140C250 100 232 74 200 66Z" fill="${C.furD}" opacity=".45"/>
  <path d="M200 70C190 96 190 130 200 176C210 130 210 96 200 70Z" fill="${C.furL}"/>
  <ellipse cx="161" cy="148" rx="27" ry="30" fill="${C.cream}" opacity=".55"/><ellipse cx="239" cy="148" rx="27" ry="30" fill="${C.cream}" opacity=".55"/>
  <path d="M200 172C232 172 246 196 243 220C240 246 222 260 200 260C178 260 160 246 157 220C154 196 168 172 200 172Z" fill="${C.cream}"/>
  <ellipse cx="140" cy="188" rx="15" ry="10" fill="#f58f6c" opacity=".7"/><ellipse cx="260" cy="188" rx="15" ry="10" fill="#f58f6c" opacity=".7"/>
  <g class="k-eyes">${EYES[mood](161)}${EYES[mood](239)}</g>
  ${MOUTH[mood]}
  <path d="M174 190Q174 176 200 176Q226 176 226 190Q224 210 200 213Q176 210 174 190Z" fill="${C.nose}"/><ellipse cx="190" cy="185" rx="10" ry="4.5" fill="#fff" opacity=".55"/>
  ${wear.eyes?WEAR[wear.eyes].svg:''}${wear.head?WEAR[wear.head].svg:''}`;
}

const JOEY = `<g class="k-joey"><path d="M184 350C166 336 158 314 164 298C182 304 194 326 196 346ZM216 350C234 336 242 314 236 298C218 304 206 326 204 346Z" fill="${C.furL}"/><path d="M181 342C172 332 168 320 170 310C180 316 188 330 190 342ZM219 342C228 332 232 320 230 310C220 316 212 330 210 342Z" fill="${C.pink}"/>
<path d="M200 334C224 334 236 350 233 368C231 384 220 398 200 398C180 398 169 384 167 368C164 350 176 334 200 334Z" fill="${C.furL}"/><ellipse cx="200" cy="382" rx="17" ry="13" fill="${C.cream}"/><circle cx="186" cy="363" r="6" fill="${C.ink}"/><circle cx="214" cy="363" r="6" fill="${C.ink}"/><circle cx="188" cy="361" r="2.2" fill="#fff"/><circle cx="216" cy="361" r="2.2" fill="#fff"/><ellipse cx="200" cy="375" rx="7" ry="5" fill="${C.nose}"/></g>`;

// Front view. pose: 'wave' | 'cheer' | 'rest'
function front({mood='happy', pose='wave', wear={}, cls=''}={}){
  const armUpR = `<path d="M262 300C296 296 318 262 326 226C328 212 350 214 349 230C346 280 320 330 270 340Z" fill="${C.furD}"/><circle cx="338" cy="222" r="17" fill="${C.furD}"/>`;
  const armUpL = `<path d="M138 300C104 296 82 262 74 226C72 212 50 214 51 230C54 280 80 330 130 340Z" fill="${C.fur}"/><circle cx="62" cy="222" r="17" fill="${C.fur}"/>`;
  const armDnL = `<path d="M142 286C112 300 100 334 108 362C112 380 136 380 138 362C138 346 144 334 158 326Z" fill="${C.furL}"/>`;
  const armDnR = `<path d="M258 286C288 300 300 334 292 362C288 380 264 380 262 362C262 346 256 334 242 326Z" fill="${C.furD}"/>`;
  return `<svg class="kanga ${cls}" viewBox="0 -44 400 564" role="img" aria-label="Kanga the kangaroo">
  ${wear.back?WEAR[wear.back].svg:''}
  <path class="k-tail" d="M262 404C300 420 340 420 366 392C380 376 398 390 390 408C366 456 312 474 250 462Z" fill="${C.furD}"/>
  ${pose==='wave'||pose==='cheer'?`<g class="k-armr">${armUpR}</g>`:''}${pose==='cheer'?`<g class="k-arml">${armUpL}</g>`:''}
  <path d="M200 236C246 236 262 272 268 312C276 352 304 380 300 424C296 468 250 484 200 484C150 484 104 468 100 424C96 380 124 352 132 312C138 272 154 236 200 236Z" fill="${C.fur}"/>
  <path d="M200 236C246 236 262 272 268 312C276 352 304 380 300 424C296 468 250 484 200 484C252 460 262 400 246 340C238 300 236 262 200 236Z" fill="${C.furD}" opacity=".4"/>
  <path d="M200 262C230 262 240 296 244 330C250 372 260 392 256 424C250 458 226 468 200 468C174 468 150 458 144 424C140 392 150 372 156 330C160 296 170 262 200 262Z" fill="${C.cream}"/>
  <ellipse cx="120" cy="436" rx="38" ry="42" fill="${C.fur}"/><ellipse cx="280" cy="436" rx="38" ry="42" fill="${C.furD}"/>
  ${wear.pouch?JOEY:''}
  <path d="M146 380Q200 404 254 380Q264 430 236 450Q200 468 164 450Q136 430 146 380Z" fill="#f2cd9f"/><path d="M146 380Q200 404 254 380" fill="none" stroke="#d9a56c" stroke-width="7" stroke-linecap="round"/>
  <path d="M84 482C80 462 110 452 138 460C168 462 180 474 180 486C180 500 160 504 134 504C104 504 86 500 84 482Z" fill="${C.furL}"/><path d="M316 482C320 462 290 452 262 460C232 462 220 474 220 486C220 500 240 504 266 504C296 504 314 500 316 482Z" fill="${C.fur}"/>
  <path d="M100 490v10M118 492v10M282 492v10M300 490v10" stroke="${C.furD}" stroke-width="5" stroke-linecap="round"/>
  ${wear.feet?WEAR[wear.feet].svg:''}
  ${pose!=='cheer'?armDnL:''}${pose==='rest'?armDnR:''}
  ${wear.neck?WEAR[wear.neck].svg:''}
  <g class="k-head">${head(mood, wear)}</g></svg>`;
}

// Head only, for the round badge beside a question.
const bust = ({mood='happy', wear={}}={}) => `<svg class="kanga" viewBox="84 -46 232 318" aria-hidden="true"><g class="k-head">${head(mood, {head:wear.head, eyes:wear.eyes})}</g></svg>`;

// Side view, hopping to the right.
const side = (cls='') => `<svg class="hopper ${cls}" viewBox="0 -14 236 226" aria-hidden="true">
  <path class="s-tail" d="M96 140C62 146 48 184 12 184C0 186 2 202 14 202C64 204 96 192 120 168Z" fill="${C.furD}"/>
  <path d="M152 44C130 28 116 2 122 -12C142 -8 164 16 170 36Z" fill="${C.furD}"/>
  <path d="M68 142C68 104 104 92 128 78C140 70 146 62 150 56L182 84C172 100 172 116 162 138C152 170 134 184 106 184C82 184 68 166 68 142Z" fill="${C.fur}"/>
  <path d="M182 84C172 100 172 116 162 138C154 164 140 178 122 182C140 156 142 122 158 92Z" fill="${C.cream}"/>
  <path d="M146 60C140 34 164 24 182 32C200 40 212 54 222 62C232 72 224 86 210 86C196 86 186 92 174 92C158 92 148 78 146 60Z" fill="${C.fur}"/>
  <path d="M222 62C232 72 224 86 210 86C200 86 192 89 184 91C186 76 202 66 222 62Z" fill="${C.cream}"/>
  <path d="M164 38C148 18 142 -4 150 -14C168 -6 182 18 184 36Z" fill="${C.furL}"/><path d="M168 32C158 18 153 4 155 -3C166 4 175 20 177 31Z" fill="${C.pink}"/>
  <ellipse cx="188" cy="56" rx="6.5" ry="8" fill="${C.ink}"/><circle cx="190.500" cy="53" r="2.600" fill="#fff"/>
  <path d="M214 58C224 56 230 64 226 70C220 74 212 68 214 58Z" fill="${C.nose}"/><path d="M212 80Q204 82 198 77" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
  <path d="M154 104C170 108 182 118 186 132C187 141 176 143 172 136C166 128 156 126 146 122Z" fill="${C.furL}"/>
  <g class="s-leg"><path d="M76 146C76 122 98 112 118 118C140 126 144 152 128 172C112 190 78 178 76 146Z" fill="${C.furL}"/><path d="M94 170C84 184 88 200 104 201L160 203C172 203 172 189 160 188L124 184C122 178 124 174 128 168Z" fill="${C.furL}"/></g></svg>`;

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

window.Art = { C, WEAR, front, bust, side, thing, THINGS:Object.keys(THING), star, coin, icon, prop };
}
