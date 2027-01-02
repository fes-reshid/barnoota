# The narrator: speaks words, and cuts pieces out of what was spoken so that they can be joined again in the game.
# The voice is Kokoro-82M (Apache 2.0), "bm_george" at speed .93, every sentence at -16 LUFS: the same as the centre's videos.
# MODELS is a folder with three files of the kokoro-onnx project on GitHub: kokoro.onnx and voices.bin (kokoro-v1.0.onnx and
# voices-v1.0.bin from its release "model-files-v1.0") and config.json (from the package itself).
#   pip install onnxruntime onnx "misaki[en]" espeakng-loader phonemizer-fork pyloudnorm scipy
import hashlib, json, os, re, warnings, numpy as np, onnxruntime as ort, pyloudnorm, scipy.signal as sg
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
warnings.filterwarnings('ignore')
MODELS = os.environ.get('MODELS', 'models') + '/'; R = 24000; VOICE, SPEED = 'bm_george', .93
LAP = .03      # pieces overlap by this much where they join. js/sound.js uses the same number

# ---- the model ----
def timed():
    """a copy of the model that also tells how long it holds each sound, so that words can be found in the recording"""
    path = MODELS + 'timed.onnx'
    if not os.path.exists(path):
        import onnx
        m = onnx.load(MODELS + 'kokoro.onnx'); m.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Clip_output_0', onnx.TensorProto.FLOAT, None)); onnx.save(m, path)
    return path
_net = _say = None
def voice(ph, speed=SPEED):
    """phonemes -> sound, [(start, end) of each phoneme]"""
    global _net
    if _net is None:
        o = ort.SessionOptions(); o.intra_op_num_threads = o.inter_op_num_threads = 1
        _net = ort.InferenceSession(timed(), o, providers=['CPUExecutionProvider']), json.load(open(MODELS + 'config.json'))['vocab'], np.load(MODELS + 'voices.bin')[VOICE]
    net, vocab, style = _net; ids = [vocab[c] for c in ph]
    feed = {'tokens':np.array([[0, *ids, 0]], np.int64), 'style':style[len(ids)].astype(np.float32), 'speed':np.array([speed], np.float32)}
    a, d = net.run(None, feed); e = np.cumsum(d.squeeze().astype(int)) * 600 / R
    return a.squeeze(), list(zip(e[:-2], e[1:-1]))

# ---- words -> phonemes ----
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split()
spell = lambda n: [ONES[n]] if n < 20 else [TENS[n // 10]] + ([ONES[n % 10]] if n % 10 else [])
FIX = {'A':'ˈA', 'amina':'əmˈiːnə', 'yusuf':'jˈuːsuːf', 'august':'ˈɔːɡəst', 'increase':'ɪnkɹˈiːs', 'decrease':'dɪkɹˈiːs', 'alternate':'ɔːltˈɜːnət', 'close (bracket)':'klˈQz', 'am':'ˌAˈɛm', 'use':'jˈuːz', '(is) at':'ˈat', 'at (the)':'at'}      # (a word it comes before or after)
def letters(text):
    global _say
    if _say is None:
        from misaki import en, espeak
        _say = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True))
    return _say(text)
def phonemes(words, end):
    """words -> phonemes, and where each word sits in them. A comma may be one of the words."""
    _, toks = letters(re.sub(r'\b([A-Z])([.?,])', r'\1 \2', re.sub(r' ([,.?])', r'\1', ' '.join(words) + ' ' + end))); ph = ''; spans = []; i = 0; cur = ''; st = None
    while i < len(words) and words[i] in ',.?': spans.append(None); i += 1
    for t in toks:
        p = t.phonemes or ''
        if t.text in (',', '.', '?'): ph = ph.rstrip() + t.text + ' '; continue
        key = t.text if t.text == 'A' else t.text.lower(); nxt = words[i + 1] if i + 1 < len(words) else ''
        if st is None and cur == '' and key == words[i].lower() or key == 'A': p = FIX.get(f'{key} ({nxt})') or FIX.get(f'({words[i - 1] if i else None}) {key}') or FIX.get(key, p)
        if st is None: st = len(ph)
        ph += p; cur += t.text
        if cur.lower() == words[i].lower():
            spans.append((st, len(ph))); i += 1; cur = ''; st = None
            while i < len(words) and words[i] in ',.?': spans.append(None); i += 1
        if t.whitespace: ph += ' '
    assert i == len(words), (words, [t.text for t in toks], i)
    return ph.strip(), spans
bare = lambda p: re.sub('[ˈˌː]', '', p); VOWELS = set('ɑɒɔəɛɜɪiʊuʌaAIOQWYæeo')
def kind(p): return 'stop' if p in 'ptkbdɡʧʤ' else 'h' if p == 'h' else 'fric' if p in 'sʃfθzʒvð' else 'vowel' if p in VOWELS else 'son'
isn = str.isdigit
def edge(w, last=False):
    """the sound a word begins or ends with"""
    return bare(letters(spell(int(w))[-1 if last else 0] if isn(w) else w)[0])[-1 if last else 0]

# ---- levels ----
_meter = pyloudnorm.Meter(R, block_size=.25); _hp = sg.butter(2, 55, 'hp', fs=R, output='sos')
def level(a):
    """the same loudness for every sentence, with its peaks kept under .8"""
    a = sg.sosfiltfilt(_hp, a); a = a * 10 ** ((-16 - _meter.integrated_loudness(np.pad(a, (R // 10, R // 10)))) / 20)
    return a * gaussian_filter1d(np.minimum(1, .8 / np.maximum(maximum_filter1d(np.abs(a), int(.006 * R)), 1e-6)), int(.002 * R))
def fades(x, i, o):
    x = x.copy(); a, b = int(i * R), int(o * R)
    if a: x[:a] *= .5 - .5 * np.cos(np.pi * np.arange(a) / a)
    if b: x[-b:] *= .5 + .5 * np.cos(np.pi * np.arange(b) / b)
    return x
def trim(a, left=True, right=True):
    """take the silence off"""
    k = np.where(10 * np.log10(np.convolve(a ** 2, np.ones(120) / 120, 'same') + 1e-12) > -55)[0]; x = a[max(0, k[0] - int(.02 * R)) if left else 0:min(len(a), k[-1] + int(.045 * R)) if right else len(a)].copy()
    if right: n = min(len(x), int(.03 * R)); x[-n:] *= np.linspace(1, 0, n)
    return x

# ---- where one word ends and the next begins ----
_lo = sg.butter(3, [90, 1800], 'bp', fs=R, output='sos'); _hi = sg.butter(4, 3800, 'hp', fs=R, output='sos'); H = 48      # steps of 2 ms
def bands(a):
    f = lambda x: 10 * np.log10(np.convolve(x * x, np.hanning(240) / np.hanning(240).sum(), 'same')[::H] + 1e-9)
    return f(sg.sosfiltfilt(_lo, a)), f(sg.sosfiltfilt(_hi, a)), f(a)
LATE = {'stop':.02, 'vowel':.06, 'fric':.105, 'son':.10, 'h':.07}      # how late the model's clock runs for each kind of first sound
def quiet(al, level, a, b, least):
    """silences (start, end) that touch a..b"""
    q = al <= level; out = []; k = max(1, a)
    while k < min(len(al) - 1, b):
        if q[k]:
            s = e = k
            while s > 0 and q[s - 1]: s -= 1
            while e < len(al) - 1 and q[e + 1]: e += 1
            if e - s >= least: out.append((s, e + 1))
            k = e + 1
        k += 1
    return out
def gap(B, t, k0, k1, span=.08):
    """t: the model's time for the gap, k0: the sound before it, k1: the sound after it -> (end of the first word, start of the second)"""
    lo, hi, al = B; kd = kind(k1); weak = k1 in 'fθvðh'; c = int((t - LATE[kd]) * R / H); sp = int(span * R / H)
    g = [r for r in quiet(al, -62 if weak else -50, c - sp, c + sp // 2, 12 if weak else 4) if abs(r[1] - c) <= sp + 15]
    if k0 in 'sʃ': g = [r for r in quiet(al, -62 if weak else -50, c - sp, c + sp, 4) if (hi[max(0, r[0] - 10):r[0] + 1] > lo[max(0, r[0] - 10):r[0] + 1]).all()] or g      # "six paw": the silence after the s, not the one before it
    if g:
        s, e = min(g, key=lambda r:abs(r[1] - c))
        if kind(k0) == 'stop':      # keep the soft puff that ends a t, k, p or d
            deep = quiet(al, -60, s, e, 3)
            if deep: s = max(s, deep[-1][0])
        return s * H / R, e * H / R
    n = len(al); w = 10
    if weak: f = -np.maximum(lo, -62)
    elif kd == 'fric': f = np.maximum(hi, -62) - np.maximum(lo, -62)
    elif kd == 'stop': m = c - sp // 2 + int(al[c - sp // 2:c + sp // 2].argmin()); return m * H / R, m * H / R
    else: f = np.maximum(lo, -62) - np.maximum(hi, -62) if kind(k0) == 'fric' else np.maximum(al, -62)
    k = np.arange(max(w, c - sp), min(n - w, c + sp)); C = np.concatenate([[0], np.cumsum(f)]); on = int(k[(((C[k + w] - C[k]) - (C[k] - C[k - w])) / w - ((k - c) * H / R / .04) ** 2 * 2.2).argmax()])
    if weak:      # f, th and h are so soft that the last of the word before can still be heard under them: wait until it has gone
        top = lo[max(0, on - 30):on + 1].max(); z = min(n - 1, on + 45)
        while on < z and lo[on] > top - 30: on += 1
    return on * H / R, on * H / R
def rest(B, a, b, k0, k1):
    """the silence at a comma or full stop, between the model's times a and b"""
    g = quiet(B[2], -62 if k1 in 'fθvðh' else -50, int((a - .1) * R / H), int(b * R / H), 4)
    if not g: return gap(B, (a + b) / 2, k0, k1)
    s, e = max(g, key=lambda r:r[1] - r[0]); return s * H / R, e * H / R
def cut(a, t, ph, sp, words, i, j, joined):
    """words[i:j] out of a spoken sentence. Joined pieces must meet without a silence, or the ear hears a "d" or a "t" between them."""
    B = bands(a); al = B[2]; s, e = 0, len(a); fi = fo = hush = 0; stop = lambda k: words[k] in ',.?'; first = lambda k: bare(ph[sp[k][0]:sp[k][1]])[0]; last = lambda k: bare(ph[sp[k][0]:sp[k][1]])[-1]
    at = lambda k: gap(B, (t[k - 1][1] + t[k][0]) / 2, last(k - 1), first(k)); pause = lambda k: rest(B, t[k - 2][1], t[k][0], last(k - 2), first(k))
    if i and not stop(i - 1):
        off, on = at(i)
        if words[i] == 'and' and on - off > .05: s = max(off, on - .2); hush = LAP      # the narrator takes a breath before "and"
        elif kind(first(i)) == 'stop': s = max(off, on - .055); hush = .055 + LAP * .6 - (on - s)      # lips or tongue closed before p, t and k: a moment of silence, so that their puff is heard
        else: s = on - LAP / 2
        s, fi = int(s * R), .005 if hush else LAP
    elif i: off, on = pause(i); s, fi = int(max(off, on - LAP - .01) * R), LAP if joined else .01
    if j < len(words):
        if stop(j - 1): off, on = pause(j); e, fo = int(min(off + .08, max(off, on - .03)) * R), .03
        elif not stop(j):
            off, _ = at(j); q = int(off * R / H); fo = LAP
            if kind(last(j - 1)) == 'stop': e = int((off + LAP / 2) * R)
            else: m = max(1, q - 45); k = m + int(np.where(al[m:q + 1] >= al[m:q + 1].max() - 10)[0][-1]); e = int(k * H + LAP / 2 * R)      # where the sound starts to close, not where it has closed
    return np.concatenate([np.zeros(int(hush * R)), fades(a[max(0, s):e], fi, fo)])

# ---- a sentence to cut each piece from ----
# The words around a piece matter, because a sound begins before the one in front of it has ended. "share ten" cut after "share"
# still holds the start of the "t", and "share | six" then sounds like "shared six". Two speech checkers heard which words do best.
EQUALS = 'equals what number'.split()      # follows a number. Before "plus" the lips would close, and "2 is" turn into "tube is"
MORE = 'it is time to hop'.split()      # follows a piece that ends its sentence, and is cut off. At the very end the voice breathes out ("nines"), and turns a closing "th" into an "s" ("Kanga Mass")
def before(w, pause=('ten', ',')):
    """the number to say before a piece that starts with this word. f, th, v and h are so soft that they need a pause: without it "ten hikers" turns into "ten bikers" """
    p = edge(w); return ['ten'] if w == 'and' else [*pause] if p in 'fθvðh' else {'vowel':['three'], 'son':['six']}.get(kind(p), ['two'])
def after(w):
    """the number to say after a piece that ends with this word"""
    p = edge(w, True); return ['one' if w in ('the', 'a') else 'eight' if kind(p) in ('vowel', 'son') or p in 'ʧʤ' else 'ten']
STOP = ',;.?'; NUMBER = re.compile(r'^(\d+( hundred( and)?| thousand( and)?)?|point \d|thousand( and)?)$')
def groups(w):
    """a phrase with every long number as one group -> [(is a number, start, end)]"""
    out = []; i = 0
    while i < len(w):
        j = i + 1
        if isn(w[i]):
            while j < len(w) and (w[j] in ('hundred', 'thousand', 'point') or isn(w[j]) and (w[j - 1] in ('hundred', 'thousand', 'and', 'point') or isn(w[j - 1]) and 'point' in w[i:j]) or w[j] == 'and' and w[j - 1] in ('hundred', 'thousand') and j + 1 < len(w) and isn(w[j + 1])): j += 1
            out.append((1, i, j))
        else: out.append((0, i, j))
        i = j
    return out
def spelt(w, i, j):
    out = []; m = []
    for x in w: m.append(len(out)); out += spell(int(x)) if isn(x) else [',' if x == ';' else x]
    m.append(len(out)); return out, m[i], m[j]
def sentence(c, *pause):
    """the sentence a recording is cut from -> words, first word, last word + 1, closing mark"""
    w, i, j = c['w'], c['i'], c['j']; body = w[i:j]; end = body[-1] if body[-1] in STOP else ''; core = body[:-1] if end else body; start = i == 0 or w[i - 1] in STOP
    if NUMBER.match(' '.join(core)):      # a number: always from the same few sentences, so they all match
        k = kind(edge(core[0])); x, _, n = spelt(core, 0, len(core)); text = ' '.join(core); th = text.startswith(('thousand', 'point')); more = ['two', 'hundred'] if text.endswith('thousand') else ['two'] if text.endswith((' and')) else []
        if end: L = ['now', 'see', 'two'] if th else ['now', 'look', '.'] if k == 'vowel' else ['now', 'plus'] if k in ('son', 'h') else ['now', 'see']; return L + x, len(L), len(L) + n, ',' if end in ',;' else '.'
        L = [] if start and not th else ['four', 'plus', 'two'] if th else ['four', ','] if k == 'vowel' else ['four', 'plus'] if k in ('son', 'h') else ['four', 'take', 'away']
        return L + x + more + EQUALS, len(L), len(L) + n, '?'
    if start and end and len(core) == 2 and re.match('[A-G]$', core[0]): x, _, n = spelt(core, 0, 2); return ['now', 'look', '.', 'square', *x], 4, 4 + n, ',' if end in ',;' else end      # "D 2," in a list
    if start and end: x, a, b = spelt(w, i, j); return x[:-1], a, min(b, len(x) - 1), x[-1]      # a whole phrase, from its own sentence
    a = max([k + 1 for k in range(i) if w[k] in STOP], default=0); b = next(k for k in range(j - 1, len(w)) if w[k] in STOP); p = w[a:b]; i -= a; j = min(j - a, b - a); q = []; I = J = None      # a piece, from its own phrase with easy numbers around it
    for n, s, e in groups(p):
        for k in range(s, e + 1):
            if k == i: I = len(q)
            if k == j: J = len(q)
            if k == e: break
            inside = i <= k < j
            if inside or not n: q.append(p[k])
            elif e <= i or s >= j:
                if k == s: q += before(p[i], *pause) if e == i else after(p[j - 1]) if s == j else ['two']
            elif k >= j and p[j - 1] == 'and': q += ['two'] if k == j else []      # the rest of a long number
            else: q.append(p[k])
    x, I, J = spelt(q, I, J); return (x[:J] + EQUALS, I, J, '?') if not end and (isn(core[-1]) or core[-1] == 'hundred') else (x, I, J, ',' if w[b] in ',;' else w[b])

def said(words, end, cache):
    """a spoken sentence, kept in a folder so that cutting again is quick -> sound, time of every word, phonemes, spans"""
    ph, sp = phonemes(words, end); k = f"{cache}/{hashlib.sha1((' '.join(words) + ph).encode()).hexdigest()[:20]}.npz"
    if not os.path.exists(k): a, m = voice(ph); np.savez(k + '.tmp.npz', a=np.round(np.clip(level(a), -1, 1) * 32000).astype('int16'), t=np.array([s and (m[s[0]][0], m[s[1] - 1][1]) for s in sp], dtype=object)); os.replace(k + '.tmp.npz', k)
    z = np.load(k, allow_pickle=True); return z['a'].astype('float64') / 32000, list(z['t']), ph, sp
def recording(c, cache):
    joined = c['k'][0] == '_'
    def say(w, i, j, end):
        if j == len(w): w, j, end = [*w, end, *MORE], j + 1, '.'
        return w, i, j, said(w, end, cache)
    w, i, j, got = say(*sentence(c))
    if joined and edge(w[i]) == 'h':
        lo = bands(cut(*got, w, i, j, joined))[0][:150]
        if np.where(lo > lo.max() - 14)[0][0] * H / R < .02: w, i, j, got = say(*sentence(c, ('now', 'see', 'ten', ',')))      # the h has gone all the same: make a longer pause
    def paused(k):
        """is there a real silence at the comma or full stop before word k?"""
        a, t, ph, sp = got; return bool(quiet(bands(a)[2], -62 if bare(ph[sp[k][0]:sp[k][1]])[0] in 'fθvðh' else -50, int((t[k - 2][1] - .1) * R / H), int(t[k][0] * R / H), 25))
    if not joined and w[j - 1] in ',.?' and not all(paused(k) for k in (i, j) if 1 < k and w[k - 1] in ',.?'):      # "A 4, B 2, E 2" comes out in one breath, so say this part on its own
        x = w[i:j - 1]; w, i, j, got = say(['now', 'look', '.', *x], 3, 3 + len(x), w[j - 1])
    return trim(cut(*got, w, i, j, joined), left=not joined, right=w[j - 1] in ',.?').astype('float32')
