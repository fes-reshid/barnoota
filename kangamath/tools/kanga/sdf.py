# Shapes for the kangaroo: soft blends of simple solids, turned into one skin mesh.
import numpy as np
from skimage import measure
V=lambda *a: np.array(a,float)
def unit(v): v=np.asarray(v,float); return v/(np.linalg.norm(v)+1e-12)
def frame(x,up=(0,0,1)):
    x=unit(x); y=np.cross(up,x); y=unit(y) if np.linalg.norm(y)>1e-6 else V(0,1,0); return np.stack([x,y,np.cross(x,y)])   # rows
def rot(axis,deg):
    a=np.radians(deg); c,s=np.cos(a),np.sin(a)
    return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[axis]
class Cone:   # tapered capsule, optionally flattened across axis f
    def __init__(s,a,b,r0,r1,flat=None,squash=1.,back=False): s.a,s.b,s.r0,s.r1=V(*a),V(*b),r0,r1; s.flat=None if flat is None else unit(flat); s.sq=squash; s.dir=unit(s.b-s.a)*(-1 if back else 1)   # back: fur grows from b to a
    def __call__(s,p):
        ab=s.b-s.a; ap=p-s.a; t=np.clip(ap@ab/(ab@ab),0,1); q=ap-t[:,None]*ab
        if s.flat is not None: q=q+((q@s.flat)*(1/s.sq-1))[:,None]*s.flat
        d=np.linalg.norm(q,axis=1)-(s.r0+(s.r1-s.r0)*t); return d*(s.sq if s.flat is not None else 1)
class Ell:
    def __init__(s,c,r,R=None,dir=None): s.c,s.r=V(*c),V(*r); s.R=np.eye(3) if R is None else np.asarray(R); s.dir=None if dir is None else unit(dir)
    def __call__(s,p):
        q=(p-s.c)@s.R.T; k0=np.linalg.norm(q/s.r,axis=1); k1=np.linalg.norm(q/(s.r**2),axis=1); return np.where(k0<1e-6,-s.r.min(),k0*(k0-1)/(k1+1e-9))
def smin(a,b,k):
    if k<=0: return np.minimum(a,b)
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k/4
def smax(a,b,k): return -smin(-a,-b,k)
class Group:
    # items: (op, shape, k) with op '+' add, '-' carve
    def __init__(s,items=None): s.items=items or []
    def add(s,shape,k=.02,op='+'): s.items.append((op,shape,k)); return s
    def __call__(s,p):
        d=np.full(len(p),9.)
        for op,sh,k in s.items: d=smin(d,sh(p),k) if op=='+' else smax(d,-sh(p),k)
        return d
    def near(s,lo,hi):
        """Same shape, without added parts that are far from the box lo..hi."""
        c=(lo+hi)/2; r=np.linalg.norm(hi-lo)/2; ds=[sh(c[None])[0] if op=='+' else 0 for op,sh,k in s.items]; m=min([d for d,(op,_,_) in zip(ds,s.items) if op=='+'],default=0)
        return Group([(op,sh.near(lo,hi) if isinstance(sh,Group) else sh,k) for d,(op,sh,k) in zip(ds,s.items) if op=='-' or d<m+2.4*r+.14])
    def leaves(s):
        for op,sh,k in s.items:
            if op=='-': continue
            if isinstance(sh,(Group,Placed)): yield from sh.leaves()
            else: yield sh
class Placed:   # a group drawn in its own frame: world = o + s * M @ local
    def __init__(s,g,o,M,scale=1.): s.g,s.o,s.M,s.s=g,V(*o),np.asarray(M,float),scale
    def to(s,p): return (p-s.o)@s.M/s.s
    def out(s,p): return s.o+s.s*(np.atleast_2d(p)@s.M.T)
    def __call__(s,p): return s.g(s.to(p))*s.s
    def leaves(s):
        for l in s.g.leaves():
            w=lambda p,l=l: l(s.to(p))*s.s
            w.dir=None if getattr(l,'dir',None) is None else s.M@l.dir; yield w
def mesh(f,lo,hi,h):
    lo,hi=V(*lo),V(*hi); B=8; n=np.ceil((hi-lo)/(h*B)).astype(int); shape=n*B+1
    I=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3); c=lo+(I+.5)*h*B
    dc=np.concatenate([f(x) for x in np.array_split(c,max(1,len(c)//200000))]); vol=np.ones(shape,np.float32)
    for (i,j,k),d in zip(I,dc):
        if d<0: vol[i*B:i*B+B+1,j*B:j*B+B+1,k*B:k*B+B+1]=-1
    near=I[np.abs(dc)<h*B*1.9]; o=np.stack(np.meshgrid(*[np.arange(B+1)]*3,indexing='ij'),-1).reshape(-1,3)
    key=(near//4)@np.array([1,1000,1000000]); od=np.argsort(key,kind='stable'); near=near[od]; cuts=np.flatnonzero(np.diff(key[od]))+1
    for ch in np.split(near,cuts):
        ix=(ch[:,None]*B+o[None]).reshape(-1,3); q=lo+ix*h; g=f.near(q.min(0),q.max(0)) if isinstance(f,Group) else f; vol[ix[:,0],ix[:,1],ix[:,2]]=g(q)
    v,t,_,_=measure.marching_cubes(vol,0,spacing=(h,)*3); return v+lo,t[:,::-1]
def by_cell(p,h=.07):
    k=np.floor(p/h).astype(int)@np.array([1,4001,16008001]); o=np.argsort(k,kind='stable'); return np.split(o,np.flatnonzero(np.diff(k[o]))+1)
def normals(f,p,e=.0015):
    g=np.empty_like(p); E=e*np.eye(3)
    for ix in by_cell(p):
        q=p[ix]; F=f.near(q.min(0)-e,q.max(0)+e) if isinstance(f,Group) else f; g[ix]=np.stack([F(q+E[i])-F(q-E[i]) for i in range(3)],-1)
    return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
