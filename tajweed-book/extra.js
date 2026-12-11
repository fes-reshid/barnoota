/* Tuhfatul Atfaal online book: recitation, whole-ayah view, more examples,
   quick-check questions, and makhraj/sifat. Loaded after the main script. */
(function () {
  'use strict';
  var X, R;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var AR = /([؀-ۿ](?:[؀-ۿً-ٰٟۖ-ۭ\s·]*[؀-ۿً-ٰٟ])?)/g;
  var tx = function (s) { return esc(s).replace(AR, '<span class="ara" lang="ar" dir="rtl">$1</span>'); };
  var LET = 'ABC';

  Promise.all([fetch('data.json').then(function (r) { return r.json(); }), fetch('extra.json').then(function (r) { return r.json(); })])
    .then(function (a) { R = a[0].rules; X = a[1]; wait(); });
  function wait() { if (document.querySelector('article.lesson')) init(); else setTimeout(wait, 150); }

  /* ---------- sounds (made in the browser) ---------- */
  var AC = null;
  function ac() { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, t0, d, type, v) { var a = ac(); if (!a) return; var t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.05); }
  function happy() { try { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.09, 0.45, 'triangle', 0.2); }); tone(1319, 0.38, 0.6, 'sine', 0.1); } catch (e) {} }
  function sad() { try { tone(240, 0, 0.2, 'square', 0.05); tone(190, 0.18, 0.32, 'square', 0.05); } catch (e) {} }
  function confetti(el) { var cols = ['#e0457b', '#f1d48a', '#2e7d32', '#1565c0', '#ef6c00', '#8e24aa']; for (var k = 0; k < 28; k++) { var c = document.createElement('i'); c.className = 'xcf'; c.style.background = cols[k % 6]; c.style.setProperty('--x', (Math.random() * 400 - 200) + 'px'); c.style.setProperty('--y', (Math.random() * -260 + 40) + 'px'); el.appendChild(c); (function (c) { setTimeout(function () { c.remove(); }, 1400); })(c); } }

  /* ---------- recitation ---------- */
  var REC = ['Husary_128kbps', 'Alafasy_128kbps'], au = new Audio(), qBtn = null;
  function stopA() { au.pause(); if (qBtn) qBtn.classList.remove('playing'); qBtn = null; }
  function recite(b) {
    ac(); if (qBtn === b) { stopA(); return; } stopA(); qBtn = b; b.classList.add('playing');
    var p = b.dataset.ayah.split(':'), f = ('00' + p[0]).slice(-3) + ('00' + p[1]).slice(-3) + '.mp3', k = 0;
    var go = function () { au.src = 'https://everyayah.com/data/' + REC[k] + '/' + f; var pr = au.play(); if (pr && pr.catch) pr.catch(function () {}); };
    au.onerror = function () { if (++k < REC.length) go(); else stopA(); }; au.onended = stopA; go();
  }
  var ayBtn = function (key) { return '<button class="xau" data-ayah="' + key + '" aria-label="Recite the ayah" title="Recite the ayah">🔊</button>'; };
  var wholeBtn = function () { return '<button class="xwa" title="See the whole ayah">📖 Whole ayah</button>'; };

  /* ---------- whole-ayah pop-up ---------- */
  var KX = {
    izhar_n: 'Noon sakinah or tanween before a throat letter (ء ه ع ح غ خ): read the noon clearly, with no ghunnah.',
    izhar_m: 'Meem sakinah before any letter except م and ب: read the meem clearly (Izhar shafawi).',
    lam_q: 'The lam of al- before a moon letter: the lam is read clearly (Lam qamariyyah).',
    lam_f: 'The lam of a verb (like qul): always read clearly.',
    idgham_ghunnah: 'Noon sakinah or tanween before ي ن م و: merge it into the next letter, with ghunnah.',
    idgham_wo_ghunnah: 'Noon sakinah or tanween before ل or ر: merge it completely, with no ghunnah.',
    iqlab: 'Noon sakinah or tanween before ب: change it to a hidden meem, with ghunnah.',
    ikhafa: 'Noon sakinah or tanween before one of the 15 ikhfa letters: hide it, with ghunnah.',
    ikhafa_shafawi: 'Meem sakinah before ب: hide the meem, with ghunnah (Ikhfa shafawi).',
    idgham_shafawi: 'Meem sakinah before another م: merge them, with ghunnah (Idgham shafawi).',
    ghunnah: 'Noon or meem with a shaddah: hold the ghunnah for 2 counts.',
    laam_shamsiyah: 'The lam of al- before a sun letter: the lam is silent and the next letter has a shaddah.',
    idgham_mutajanisayn: 'Two letters from the same makhraj meet (Mutajanisan): the first merges into the second.',
    idgham_mutaqaribayn: 'Two letters close in makhraj meet (Mutaqariban): the first merges into the second.',
    madda_normal: 'Natural madd (including the small waw or ya after a ha): stretch for 2 counts.',
    madd_t: 'Natural madd: a madd letter after its matching vowel. Stretch for 2 counts.',
    madd_end: 'Natural madd at the end of a word: stretch for 2 counts.',
    badal: 'Madd badal: a hamza comes before the madd letter. Stretch for 2 counts.',
    muttasil: 'Madd wajib muttasil: the hamza is in the same word as the madd letter. Stretch for 4 or 5 counts.',
    munfasil: "Madd ja'iz munfasil: the madd letter ends the word and the next word starts with hamza. 2, 4 or 5 counts.",
    madda_permissible: "Madd 'arid lis-sukun: stopping here makes the last letter sakin. Stretch for 2, 4 or 6 counts.",
    madda_necessary: 'Madd lazim: a shaddah or sukun after the madd letter in the same word. Always 6 counts.',
    leen: 'Leen: waw or ya sakinah after a fathah, when you stop on the word.',
    ham_wasl: 'Hamzat al-wasl: written but silent when you join it to the word before.',
    slnt: 'This letter is written but not read.'
  };
  var CHN = ['the Introduction', 'Chapter 1', 'Chapter 2', 'Chapter 3', 'Chapter 4', 'Chapter 5', 'Chapter 6', 'Chapter 7', 'Chapter 8', 'the whole poem'];
  var pop, ayt;
  function openAyah(el) {
    var key = el.dataset.key; if (!X.ayat[key]) return;
    var sec = el.closest('section.chap'), lv = sec ? +sec.id.replace('ch', '') : 9;
    var here = {}; el.querySelectorAll('.exq [class^=t-]').forEach(function (s) { here[s.className.split(' ')[0].replace('t-', '')] = 1; });
    var ref = (el.querySelector('.exr') || el).textContent.trim();
    pop.querySelector('.xr').textContent = ref; pop.querySelector('.xau').dataset.ayah = key;
    ayt.innerHTML = X.ayat[key]; var n = ayt.textContent.length; ayt.className = 'xt' + (n > 260 ? ' l' : n > 130 ? ' m' : '');
    var seen = {};
    ayt.querySelectorAll('[data-c]').forEach(function (s) { var c = +s.dataset.c, k = s.className.replace('t-', ''); var on = c <= lv || (here[k] && k.indexOf('madd') === 0); s.classList.toggle('off', !on); if (on && c > 0) seen[k] = 1; });
    if (el.dataset.w) { var w = el.dataset.w.split('-').map(Number), ws = ayt.querySelectorAll('.w'); for (var i = w[0]; i <= w[1]; i++) if (ws[i]) ws[i].classList.add('hw'); }
    pop.querySelector('.xl').innerHTML = Object.keys(seen).filter(function (k) { return R[k]; }).map(function (k) { return '<span data-r="' + k + '" style="background:' + R[k][2] + '">' + esc(R[k][0]) + '</span>'; }).join('');
    pop.querySelector('.xn').textContent = lv === 0 ? 'Colours will appear as you study each chapter.' : 'Tap any colour to see its rule. ' + (lv >= 9 ? 'All the rules of the poem are coloured.' : 'Colours show the rules studied up to ' + CHN[lv] + '.');
    var bx = pop.querySelector('.xi'); bx.className = 'xi'; bx.innerHTML = '';
    pop.classList.add('open'); document.body.style.overflow = 'hidden';
  }
  function closeAyah() { if (qBtn && pop.contains(qBtn)) stopA(); pop.classList.remove('open'); document.body.style.overflow = ''; }
  function showRule(sp) {
    var k = sp.dataset.k, c = sp.className.split(' ')[0].replace('t-', ''), r = R[c];
    ayt.querySelectorAll('.sel').forEach(function (x) { x.classList.remove('sel'); }); sp.classList.add('sel');
    var nx = sp.nextSibling; while (nx && nx.nodeType === 1 && nx.dataset && nx.dataset.k === k) { nx.classList.add('sel'); nx = nx.nextSibling; }
    if (!sp.nextSibling) { var pw = sp.parentElement.nextSibling; while (pw && pw.nodeType !== 1) pw = pw.nextSibling; if (pw && pw.firstChild === pw.firstElementChild && pw.firstElementChild && pw.firstElementChild.dataset.k === k) pw.firstElementChild.classList.add('sel'); }
    var bx = pop.querySelector('.xi'); bx.style.setProperty('--k', c === 'silent' ? '#9a9a9a' : (r ? r[2] : '#17324d'));
    bx.innerHTML = '<b>' + esc(c === 'silent' ? 'Silent letter' : (r ? r[0] : c)) + '</b>' + tx(KX[k] || (r ? r[1] : ''));
    bx.className = 'xi'; void bx.offsetWidth; bx.className = 'xi show';
  }

  /* ---------- building blocks ---------- */
  function card(m) {
    return '<div class="ex" data-key="' + m.key + '" data-w="' + m.w[0] + '-' + m.w[1] + '"><div class="exq">' + m.html + '</div><span class="exr">' + esc(m.ref) + '</span><br><span class="rl" style="background:' + R[m.rule][2] + '">' + esc(R[m.rule][0]) + '</span><div class="xb">' + ayBtn(m.key) + wholeBtn() + '</div></div>';
  }
  function question(q, col) {
    if (q.t === 'word') {
      return '<div class="xqc" data-ans="' + q.ans + '"><p class="xqt">Which word has <b style="color:' + R[q.rule][2] + '">' + esc(R[q.rule][0]) + '</b>?</p><div class="xops">' +
        q.items.map(function (it, i) { return '<button class="xo xw" data-i="' + i + '" data-html="' + esc(it.html) + '"><b>' + LET[i] + '</b><span class="xow" lang="ar" dir="rtl">' + it.plain + '</span></button>'; }).join('') +
        '</div><p class="xfb"></p><p class="xwhy">' + tx(q.why) + '</p></div>';
    }
    var e = q.e;
    return '<div class="xqc" data-ans="' + q.ans + '"><p class="xqt">Which rule is in this word?</p><div class="ex xqw" data-key="' + e.key + '" data-w="' + e.w[0] + '-' + e.w[1] + '" data-html="' + esc(e.html) + '"><div class="exq">' + e.plain + '</div><span class="exr">' + esc(e.ref) + '</span><div class="xb">' + ayBtn(e.key) + wholeBtn() + '</div></div><div class="xops">' +
      q.opts.map(function (r, i) { return '<button class="xo" data-i="' + i + '"><b>' + LET[i] + '</b>' + esc(R[r][0]) + '</button>'; }).join('') +
      '</div><p class="xfb"></p><p class="xwhy">' + tx(q.why) + '</p></div>';
  }
  function mkCards(list) { return '<div class="xmk">' + list.map(function (m) { return '<div class="xmc"><h5>' + esc(m[0]) + '<small>' + esc(m[1]) + '</small></h5><p class="xma" lang="ar" dir="rtl">' + m[2] + '</p><p>' + tx(m[3]) + '</p></div>'; }).join('') + '</div>'; }
  function makhraj() {
    var M = X.mk, h = '<div class="xsec"><p class="sub">🗣️ Makhraj: where each letter comes from</p>' + mkCards(M.makhraj) +
      '<p class="sub">🎵 Ṣifāt: how each letter sounds</p>' + mkCards(M.sifat);
    M.groups.forEach(function (g) {
      h += '<p class="sub">' + esc(g[0]) + ' <small class="xsm">' + esc(g[1]) + '</small></p><div class="exs">' + g[2].map(function (e) {
        return '<div class="ex" data-key="' + e[0] + '"><div class="exq">' + e[1] + '</div><span class="exr">' + esc(e[2]) + '</span><p class="exn">' + tx(e[3]) + '</p><div class="xb">' + ayBtn(e[0]) + wholeBtn() + '</div></div>';
      }).join('') + '</div>';
    });
    h += '<div class="xq"><h4>🎯 Makhraj and ṣifāt check</h4>' + M.qs.map(function (q) {
      return '<div class="xqc" data-ans="' + q[2] + '"><p class="xqt">' + tx(q[0]) + '</p><div class="xops">' + q[1].map(function (o, i) { return '<button class="xo" data-i="' + i + '"><b>' + LET[i] + '</b>' + tx(o) + '</button>'; }).join('') + '</div><p class="xfb"></p><p class="xwhy">' + tx(q[3]) + '</p></div>';
    }).join('') + '</div></div>';
    return h;
  }

  function init() {
    var css = document.createElement('style');
    css.textContent = [
      '.xb{display:flex;gap:6px;justify-content:center;margin-top:6px}',
      '.xau,.xwa{border:0;border-radius:16px;cursor:pointer;font:800 12px Nunito,sans-serif;padding:5px 10px;background:#eef2f8;color:#17324d}',
      '.xau{width:32px;height:30px;padding:0;font-size:14px}',
      '.xau.playing{background:#e0457b;color:#fff;animation:xbeat 1s infinite}@keyframes xbeat{50%{transform:scale(1.12)}}',
      '.xau:hover,.xwa:hover{filter:brightness(.95)}',
      '.xsm{font:600 13px Nunito,sans-serif;color:#8a7a5a;text-transform:none;letter-spacing:0}',
      '.xmore{margin-top:6px}',
      '.xq{margin:14px 0 6px;background:#fff;border:1.5px solid var(--line);border-radius:18px;padding:10px 14px}',
      '.xq h4{margin:2px 0 6px;font:600 18px Fredoka,sans-serif;color:var(--navy)}',
      '.xqc{position:relative;border-top:1px dashed var(--line);padding:10px 0}.xqc:first-of-type{border-top:0}',
      '.xqt{margin:0 0 6px;font:700 16px Nunito,sans-serif;color:var(--navy)}',
      '.xqw{cursor:default;max-width:340px;margin:0 auto 8px}',
      '.xops{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}',
      '.xo{display:flex;align-items:center;gap:8px;border:2px solid var(--line);background:#fff;border-radius:14px;padding:6px 12px;font:800 14px Nunito,sans-serif;color:var(--navy);cursor:pointer}',
      '.xo b{width:24px;height:24px;border-radius:50%;background:var(--navy);color:#fff;font:700 12px/24px Fredoka,sans-serif;text-align:center;flex:none}',
      '.xo:hover{border-color:#c9b88d}.xo.right{background:#e9f6ea;border-color:#2e7d32}.xo.right b{background:#2e7d32}',
      '.xo.wrong{background:#fde7e7;border-color:#e53935;animation:shake .35s}.xo.wrong b{background:#e53935}',
      '.xqc.xdone .xo:not(.right):not(.wrong){opacity:.45}',
      '.xow{font:400 26px/1.7 AQ,Amiri,serif}',
      '.xfb{margin:6px 0 0;font:700 15px Nunito,sans-serif;text-align:center;min-height:0}.xfb.ok{color:#2e7d32}.xfb.no{color:#c62828}',
      '.xwhy{display:none;margin:6px 0 0;padding:8px 12px;border-radius:12px;background:#f6f2e6;font-size:14px;line-height:1.6}.xqc.xdone .xwhy{display:block}',
      '.xwhy .ara,.xmc .ara,.xi .ara{font-size:1.25em}',
      '.xcf{position:absolute;left:50%;top:40%;width:10px;height:10px;border-radius:3px;pointer-events:none;animation:xcf 1.2s ease-out forwards}@keyframes xcf{to{transform:translate(var(--x),var(--y)) rotate(540deg);opacity:0}}',
      '.xmk{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}',
      '.xmc{background:#fff;border:1.5px solid var(--line);border-top:5px solid #00897b;border-radius:14px;padding:8px 12px}',
      '.xmc h5{margin:0;font:600 16px Fredoka,sans-serif;color:#00897b}.xmc h5 small{display:block;font:600 12px Nunito,sans-serif;color:#8a7a5a}',
      '.xma{margin:2px 0;font:400 24px/1.8 AQ,Amiri,serif;text-align:center;color:#222}.xmc p:last-child{margin:0;font-size:13.5px;line-height:1.65}',
      '#xpop{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(6,12,30,.6);opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s}',
      '#xpop.open{opacity:1;visibility:visible;transition:opacity .25s}',
      '#xpop .xc{width:min(900px,100%);max-height:90vh;overflow-y:auto;background:#fffdf7;border-radius:20px;border-top:7px solid #1f7a8c;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,.4)}',
      '#xpop .xh{display:flex;align-items:center;gap:10px;margin:0 0 4px;font:600 17px Fredoka,sans-serif;color:#9a7a3a}',
      '#xpop .xh .xau{width:40px;height:38px;font-size:17px}#xpop .xx{margin-left:auto;border:0;background:#eef1f7;border-radius:50%;width:38px;height:38px;font-size:17px;cursor:pointer}',
      '.xt{direction:rtl;text-align:center;font:400 36px/2.2 AQ,Amiri,serif;color:#1b2333;margin:4px 0 8px}.xt.m{font-size:30px}.xt.l{font-size:25px}',
      '.xt .off{color:inherit!important}.xt [data-k]:not(.off){cursor:pointer;border-radius:6px}.xt [data-k].sel{background:rgba(0,0,0,.07);box-shadow:0 0 0 3px rgba(0,0,0,.07)}',
      '.xt .w.hw{background:rgba(31,122,140,.13);border-radius:10px}.xt .an{color:#9a7a3a}',
      '.xi{display:none;margin:0 auto 8px;max-width:720px;padding:8px 14px;border-radius:12px;background:#fff;border:1.5px solid #eee;border-left:7px solid var(--k);font:500 15px/1.6 Nunito,sans-serif}.xi.show{display:block}.xi b{display:block;font:600 17px Fredoka,sans-serif;color:var(--k)}',
      '.xl{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 6px}.xl span{cursor:pointer;padding:3px 10px;border-radius:12px;color:#fff;font:800 12px Nunito,sans-serif}',
      '.xn{margin:0;text-align:center;font-size:13px;color:#776}',
      '@media(max-width:520px){.xt{font-size:28px}.xt.m{font-size:24px}.xt.l{font-size:21px}.xow{font-size:23px}}'
    ].join('\n');
    document.head.appendChild(css);

    pop = document.createElement('div'); pop.id = 'xpop';
    pop.innerHTML = '<div class="xc"><p class="xh"><span class="xr"></span>' + ayBtn('1:1') + '<button class="xx" aria-label="Close">✕</button></p><div class="xt" lang="ar"></div><div class="xi"></div><div class="xl"></div><p class="xn"></p></div>';
    document.body.appendChild(pop); ayt = pop.querySelector('.xt');

    document.querySelectorAll('article.lesson').forEach(function (art) {
      var id = art.id;
      // the book's own examples: recitation and whole-ayah buttons
      (X.ex[id] || []).forEach(function (kw, i) {
        var e = art.querySelectorAll('.exs .ex')[i]; if (!e || !kw[0]) return;
        e.dataset.key = kw[0]; if (kw[1]) e.dataset.w = kw[1][0] + '-' + kw[1][1];
        e.insertAdjacentHTML('beforeend', '<div class="xb">' + ayBtn(kw[0]) + wholeBtn() + '</div>');
      });
      var anchor = art.querySelector('.exs') || art.querySelector('.how') || art.querySelector('.remember');
      var add = '';
      if (id === 'L20') add += makhraj();
      var mo = X.more[id];
      if (mo && mo.length) {
        var juz = mo.every(function (m) { return +m.key.split(':')[0] >= 58; });
        add += '<p class="sub">More examples <small class="xsm">' + (juz ? 'from' : 'mostly from') + ' Juz ʿAmma, Tabārak and Qad Samiʿa</small></p><div class="exs xmore">' + mo.map(card).join('') + '</div>';
      }
      var qs = X.q[id];
      if (qs) add += '<div class="xq"><h4>🎯 Quick check</h4>' + qs.map(question).join('') + '</div>';
      if (add && anchor) anchor.insertAdjacentHTML('afterend', '<div class="xadd">' + add + '</div>');
    });
    var hint = document.querySelectorAll('.lesson .hint');
    hint.forEach(function (h) { if (/switch its colours/.test(h.textContent)) h.textContent = 'Tap an example to switch its colours off and on. 🔊 recites the ayah, 📖 shows the whole ayah.'; });

    // capture phase, so the book's own click handler does not also toggle the card
    document.addEventListener('click', function (e) {
      var t = e.target;
      var b = t.closest('.xau'); if (b) { e.stopPropagation(); recite(b); return; }
      var w = t.closest('.xwa'); if (w) { e.stopPropagation(); openAyah(w.closest('.ex')); return; }
      if (t.closest('.xqw')) { e.stopPropagation(); return; }
      var o = t.closest('.xo');
      if (o) {
        e.stopPropagation(); var q = o.closest('.xqc'); if (q.classList.contains('xdone')) return; ac();
        var ans = +q.dataset.ans, i = +o.dataset.i, ok = i === ans, ops = q.querySelectorAll('.xo');
        q.classList.add('xdone'); o.classList.add(ok ? 'right' : 'wrong'); ops[ans].classList.add('right');
        var fb = q.querySelector('.xfb'); fb.className = 'xfb ' + (ok ? 'ok' : 'no');
        fb.textContent = ok ? '✓ Correct! Maa shaa Allah!' : '✗ Not quite. The answer is ' + LET[ans] + '.';
        var wd = q.querySelector('.xqw'); if (wd) wd.querySelector('.exq').innerHTML = wd.dataset.html;
        if (o.classList.contains('xw')) { var rb = ops[ans]; rb.querySelector('.xow').innerHTML = rb.dataset.html; }
        if (ok) { happy(); confetti(q); } else sad();
        return;
      }
      if (pop.classList.contains('open')) {
        var sp = t.closest('.xt [data-k]'); if (sp && !sp.classList.contains('off')) { showRule(sp); return; }
        var ch = t.closest('.xl span'); if (ch) { var s2 = ayt.querySelector('.t-' + ch.dataset.r + ':not(.off)'); if (s2) showRule(s2); return; }
        if (t === pop || t.closest('.xx')) closeAyah();
      }
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop.classList.contains('open')) closeAyah(); });
  }
})();
