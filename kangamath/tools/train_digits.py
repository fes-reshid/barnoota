"""Trains the small network that reads handwritten digits in KangaMath.

    pip install jax numpy
    python train_digits.py mnist.npz ../js/reader-weights.js

It learns from MNIST plus made-up pen strokes drawn the way children write
(plain-stick 1, open 4, two-stroke 5 ...), rendered exactly as js/reader.js
renders them. Class 10 means "not one digit": scribbles, half digits and two
digits side by side, which is what lets the reader split "12" into 1 and 2.
"""
import base64, multiprocessing as mp, sys, time
import numpy as np, jax, jax.numpy as jnp

rng = np.random.default_rng(7)
MNIST, OUT = sys.argv[1], sys.argv[2]
EPOCHS = int(sys.argv[3]) if len(sys.argv) > 3 else 14

# --- pen strokes -----------------------------------------------------------
def arc(cx, cy, rx, ry, a0, a1, n=9):
    t = np.radians(np.linspace(a0, a1, n))
    return [(cx + rx * np.cos(a), cy + ry * np.sin(a)) for a in t]

# Each digit: several ways to write it; each way is a list of strokes. y runs down.
WAYS = {
 0: [[arc(.5,.5,.36,.5,-90,-450,13)], [arc(.5,.5,.45,.48,-60,-400,13)], [arc(.5,.5,.36,.5,-100,250,13)], [arc(.5,.5,.3,.5,-90,-430,13)]],
 1: [[[(.5,0),(.5,.5),(.5,1)]], [[(.5,0),(.5,.5),(.5,1)]], [[(.6,0),(.5,.5),(.4,1)]], [[(.3,.22),(.5,0),(.5,.5),(.5,1)]], [[(.3,.2),(.5,0),(.5,1)],[(.25,1),(.75,1)]], [[(.45,0),(.55,1)]]],
 2: [[[(.12,.25),(.3,.03),(.65,.02),(.82,.25),(.6,.55),(.1,1),(.1,1),(.5,.98),(.9,.98)]],
     [[(.12,.2),(.45,0),(.8,.2),(.65,.55),(.25,.9),(.1,.95),(.2,.82),(.45,.92),(.9,.98)]],
     [[(.15,.1),(.6,0),(.8,.25),(.5,.6),(.1,.98),(.1,1),(.85,1)]]],
 3: [[[(.15,.12),(.5,0),(.8,.2),(.6,.43),(.38,.47),(.38,.47),(.7,.55),(.85,.75),(.55,1),(.12,.88)]],
     [[(.15,.02),(.8,.02),(.8,.02),(.42,.4),(.42,.4),(.8,.55),(.8,.85),(.45,1),(.12,.88)]],
     [[(.1,.1),(.6,.02),(.75,.25),(.35,.45),(.35,.47),(.8,.6),(.7,.95),(.1,.95)]]],
 4: [[[(.4,0),(.1,.6),(.1,.62),(.9,.62)],[(.65,.3),(.62,1)]],
     [[(.15,0),(.12,.5),(.12,.52),(.85,.52)],[(.72,0),(.7,1)]],
     [[(.65,1),(.65,0),(.65,0),(.08,.65),(.08,.67),(.92,.67)]],
     [[(.6,0),(.08,.62),(.08,.63),(.9,.63)],[(.6,.02),(.6,1)]],
     [[(.2,.05),(.15,.45),(.4,.55),(.75,.45)],[(.78,.02),(.72,1)]]],
 5: [[[(.85,.02),(.25,.02),(.25,.02),(.2,.42),(.2,.42),(.6,.36),(.85,.65),(.6,.97),(.12,.9)]],
     [[(.25,.04),(.2,.42),(.2,.42),(.6,.38),(.85,.68),(.55,1),(.12,.9)],[(.25,.03),(.85,.02)]],
     [[(.3,.1),(.2,.45),(.22,.44),(.7,.42),(.8,.75),(.4,1),(.1,.85)],[(.28,.06),(.9,0)]]],
 6: [[[(.7,.02),(.3,.3),(.12,.7),(.35,.98),(.75,.9),(.8,.65),(.5,.52),(.18,.7)]],
     [[(.45,0),(.18,.45),(.15,.8),(.5,1),(.82,.78),(.55,.55),(.18,.75)]],
     [[(.3,0),(.15,.5),(.2,.9),(.6,.98),(.8,.75),(.5,.55),(.2,.65)]]],
 7: [[[(.1,.03),(.85,.03),(.85,.04),(.55,.5),(.35,1)]], [[(.1,.1),(.12,.02),(.88,.02),(.88,.03),(.5,1)]],
     [[(.1,.03),(.85,.03),(.85,.04),(.4,1)],[(.35,.5),(.8,.5)]], [[(.12,.02),(.8,.02),(.8,.03),(.75,1)]]],
 8: [[[(.8,.15),(.5,0),(.2,.2),(.45,.45),(.8,.72),(.5,1),(.17,.75),(.5,.48),(.8,.2),(.68,.05)]],
     [arc(.5,.24,.26,.24,-90,280,9), arc(.5,.74,.34,.27,-90,280,9)],
     [[(.5,.48),(.2,.25),(.5,0),(.8,.25),(.5,.48),(.15,.75),(.5,1),(.85,.75),(.5,.48)]]],
 9: [[[(.8,.2),(.5,0),(.18,.22),(.4,.5),(.75,.35),(.8,.15),(.8,.16),(.75,1)]],
     [arc(.42,.26,.32,.26,0,-360,9), [(.76,.05),(.74,1)]],
     [[(.78,.18),(.45,.02),(.15,.3),(.45,.5),(.78,.2),(.78,.22),(.72,.75),(.3,1)]],
     [[(.75,.25),(.55,.02),(.05,.4),(.1,.5),(.5,.48),(.85,.2),(.85,.2),(.65,1)]]],
}

def spline(p, k=5):
    p = np.asarray(p, float)
    if len(p) < 3: return p
    q = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]])
    t = np.linspace(0, 1, k, endpoint=False)[:, None]
    seg = [.5*((2*q[i]) + (q[i+1]-q[i-1])*t + (2*q[i-1]-5*q[i]+4*q[i+1]-q[i+2])*t**2 + (3*q[i]-q[i-1]-3*q[i+1]+q[i+2])*t**3)
           for i in range(1, len(q)-2)]
    return np.vstack(seg + [p[-1:]])

def digit(d, jitter=.045):
    way = WAYS[d][rng.integers(len(WAYS[d]))]
    a, sh, sx = np.radians(rng.normal(0, 7)), rng.normal(0, .14), np.exp(rng.normal(0, .22))
    m = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) @ np.array([[sx, -sh], [0, 1]])
    out = []
    for s in way:
        s = np.asarray(s, float) + rng.normal(0, .02, 2)
        out.append(spline(s + rng.normal(0, jitter, s.shape)) @ m.T)
    return out

def junk():
    k = rng.random()
    if k < .5:                                   # two digits side by side
        a, b = digit(rng.integers(10)), digit(rng.integers(10))
        right = max(s[:,0].max() for s in a); left = min(s[:,0].min() for s in b)
        off = np.array([right - left + rng.uniform(.08, .6), rng.normal(0, .1)])
        return a + [s + off for s in b]
    if k < .72:                                  # scribble
        n = rng.integers(6, 16)
        return [spline(rng.random((n, 2)))]
    if k < .86:                                  # wide marks, dashes, waves
        n = rng.integers(2, 7)
        return [spline(np.c_[np.linspace(0, 1, n), rng.normal(0, .12, n)])]
    return [spline(rng.random((rng.integers(2, 5), 2))) for _ in range(rng.integers(2, 5))]

def render(strokes):
    """Same sums as render() in js/reader.js: fit into 28x28, centre the ink, soft pen."""
    pts = np.vstack(strokes); lo, hi = pts.min(0), pts.max(0)
    s = 18 / max((hi - lo).max(), 1e-6)
    A, B = [], []
    for k in strokes:
        k = (k - lo) * s
        if len(k) == 1: k = np.vstack([k, k])
        A.append(k[:-1]); B.append(k[1:])
    A, B = np.vstack(A), np.vstack(B)
    L = np.hypot(*(B - A).T)
    c = ((A + B) / 2 * L[:, None]).sum(0) / L.sum() if L.sum() > 0 else A.mean(0)
    A, B = A - c + 14, B - c + 14
    yy, xx = np.mgrid[0:28, 0:28] + .5
    P = np.stack([xx.ravel(), yy.ravel()], 1)[:, None]
    d = B - A
    t = np.clip(((P - A) * d).sum(-1) / np.maximum((d**2).sum(-1), 1e-9), 0, 1)
    D = np.sqrt(((A + t[..., None] * d - P) ** 2).sum(-1)).min(1)
    return D

def pen(D, r): return np.clip(r + .5 - D, 0, 1)

def synth_part(job):
    global rng
    n, seed = job
    rng = np.random.default_rng(seed)
    X, y = np.zeros((n, 28, 28), np.float32), np.zeros(n, np.int32)
    for i in range(n):
        c = rng.integers(0, 13)
        c = 10 if c >= 10 else c
        X[i] = pen(render(junk() if c == 10 else digit(c)), rng.uniform(1.0, 1.6)).reshape(28, 28)
        y[i] = c
    return X, y

def synth(n, seed, parts=16):
    with mp.get_context('fork').Pool() as pool:      # before JAX starts its threads
        got = pool.map(synth_part, [(n // parts, seed + i) for i in range(parts)])
    return np.concatenate([g[0] for g in got]), np.concatenate([g[1] for g in got])

# --- data ------------------------------------------------------------------
t0 = time.time()
z = np.load(MNIST)
Xm, ym = z['x_train'].astype(np.float32) / 255, z['y_train'].astype(np.int32)
Xt, yt = z['x_test'].astype(np.float32) / 255, z['y_test'].astype(np.int32)
Xs, ys = synth(66000, 100)
Xv, yv = synth(6000, 900)
X, Y = np.concatenate([Xm, Xs]), np.concatenate([ym, ys])
print(f'{len(X)} samples in {time.time()-t0:.0f}s', flush=True)

# --- network: conv8 - pool - conv16 - pool - dense48 - dense11 --------------
def init(key):
    k = jax.random.split(key, 4)
    he = lambda k, s, f: jax.random.normal(k, s) * np.sqrt(2 / f)
    return dict(c1=he(k[0], (3,3,1,8), 9), b1=jnp.zeros(8), c2=he(k[1], (3,3,8,16), 72), b2=jnp.zeros(16),
                d1=he(k[2], (784,48), 784), b3=jnp.zeros(48), d2=he(k[3], (48,11), 48), b4=jnp.zeros(11))

def net(p, x, key=None):
    conv = lambda x, w, b: jax.nn.relu(jax.lax.conv_general_dilated(x, w, (1,1), 'SAME', dimension_numbers=('NHWC','HWIO','NHWC')) + b)
    pool = lambda x: jax.lax.reduce_window(x, -jnp.inf, jax.lax.max, (1,2,2,1), (1,2,2,1), 'VALID')
    x = pool(conv(x[..., None], p['c1'], p['b1']))
    x = pool(conv(x, p['c2'], p['b2'])).reshape(len(x), -1)
    if key is not None:
        k1, k2 = jax.random.split(key); x = x * jax.random.bernoulli(k1, .85, x.shape) / .85
    x = jax.nn.relu(x @ p['d1'] + p['b3'])
    if key is not None: x = x * jax.random.bernoulli(k2, .8, x.shape) / .8
    return x @ p['d2'] + p['b4']

def warp(x, key):
    """Small random turn, slant, stretch and shift."""
    k = jax.random.split(key, 6); n = len(x)
    a = jax.random.normal(k[0], (n,)) * .12; sh = jax.random.normal(k[1], (n,)) * .12
    sx = jnp.exp(jax.random.normal(k[2], (n,)) * .12); sy = jnp.exp(jax.random.normal(k[3], (n,)) * .06)
    sf = jax.random.normal(k[4], (n, 2)) * .8
    g = jnp.stack(jnp.meshgrid(jnp.arange(28.), jnp.arange(28.), indexing='ij')) - 13.5
    def one(im, a, sh, sx, sy, s):
        y, xx = g[0] / sy, g[1] / sx
        xx = xx + sh * y
        u, v = jnp.cos(a)*y - jnp.sin(a)*xx, jnp.sin(a)*y + jnp.cos(a)*xx
        return jax.scipy.ndimage.map_coordinates(im, [u + 13.5 + s[0], v + 13.5 + s[1]], 1)
    return jax.vmap(one)(x, a, sh, sx, sy, sf)

def loss(p, x, y, key):
    lp = jax.nn.log_softmax(net(p, x, key)); q = jax.nn.one_hot(y, 11) * .96 + .04 / 11
    return -(q * lp).sum(1).mean()

@jax.jit
def step(p, m, v, i, x, y, key, lr):
    k1, k2 = jax.random.split(key)
    l, g = jax.value_and_grad(loss)(p, warp(x, k1), y, k2)
    m = jax.tree.map(lambda m, g: .9*m + .1*g, m, g); v = jax.tree.map(lambda v, g: .999*v + .001*g*g, v, g)
    p = jax.tree.map(lambda p, m, v: p - lr * (m/(1-.9**i)) / (jnp.sqrt(v/(1-.999**i)) + 1e-8), p, m, v)
    return p, m, v, l

pred = jax.jit(lambda p, x: net(p, x).argmax(1))
def acc(p, X, Y): return np.mean(np.concatenate([np.asarray(pred(p, X[i:i+1000])) for i in range(0, len(X), 1000)]) == Y)

p = init(jax.random.PRNGKey(1)); m = jax.tree.map(jnp.zeros_like, p); v = m
key, i, B, total = jax.random.PRNGKey(2), 0, 128, EPOCHS * (len(X) // 128)
for e in range(EPOCHS):
    o = rng.permutation(len(X))
    for j in range(0, len(X) - B + 1, B):
        i += 1; key, k = jax.random.split(key); b = o[j:j+B]
        p, m, v, l = step(p, m, v, i, X[b], Y[b], k, 2e-3 * .5 * (1 + np.cos(np.pi * i / total)))
    print(f'epoch {e+1}: loss {l:.3f}  mnist test {acc(p, Xt, yt):.4f}  pen strokes {acc(p, Xv, yv):.4f}  {time.time()-t0:.0f}s', flush=True)

# --- save as 8-bit weights ---------------------------------------------------
out, q = [], {}
for name in ['c1','b1','c2','b2','d1','b3','d2','b4']:
    w = np.asarray(p[name]); s = float(np.abs(w).max() / 127) or 1.
    i8 = np.round(w / s).astype(np.int8); q[name] = i8.astype(np.float32) * s
    out.append(f"  {name}: [{s:.8g}, '{base64.b64encode(i8.tobytes()).decode()}']")
print(f'8-bit: mnist test {acc(q, Xt, yt):.4f}  pen strokes {acc(q, Xv, yv):.4f}')
open(OUT, 'w').write('// Made by tools/train_digits.py. Each entry: scale, then base64 of the 8-bit weights.\nwindow.KM_WEIGHTS = {\n' + ',\n'.join(out) + '\n};\n')
