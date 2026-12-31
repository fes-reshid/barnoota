# Cuts the renders into light layers for the game: a base per pose, and each outfit piece with its own soft shadow.
import numpy as np, sys, os, json
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as E
S,O=sys.argv[1],sys.argv[2]; os.makedirs(O,exist_ok=True); T={}
rd=lambda n: np.asarray(Image.open(f'{S}/{n}.png').convert('RGBA')).astype(np.float32)/255
def save(n,a,q=82):
    a=np.clip(a,0,1); al=a[...,3]; ys,xs=np.where(al>.012); x0,x1,y0,y1=max(xs.min()-1,0),xs.max()+2,max(ys.min()-1,0),ys.max()+2; a=a[y0:y1,x0:x1]
    im=Image.fromarray((a*255+.5).astype(np.uint8)); im.save(f'{O}/{n}.webp',quality=q,method=6,alpha_quality=88); T[n]=[int(x0),int(y0),im.width,im.height]; print(n,T[n],os.path.getsize(f'{O}/{n}.webp')//1024,'KB')
def layer(pose,it):
    B,F,M=rd(pose),rd(f'{pose}+{it}'),rd(f'{pose}+{it}.mask')[...,3]; k=(len(F)-len(B))//2; B=np.pad(B,((k,k),(0,0),(0,0))); lens=it=='round'
    m=np.clip(G(np.clip(1-E(M<.35)/2.2,0,1)*(M<.35)+(M>=.35),.8),0,1); m=np.maximum(m,M)
    lum=lambda a: G(a[...,:3].mean(-1)*a[...,3],3)+1e-3; w=G(1-np.clip(m,0,1),3)
    r=np.clip(lum(F)/lum(B),.35,1); sh=np.clip(1-r-.04,0,1)*np.clip(1-(E(M<.35)-1)/46,0,1)*B[...,3]*np.clip(w*1.0,0,1)       # only the shade the piece casts
    fa=F[...,3]*m; oa=fa+sh*(1-fa); rgb=F[...,:3]*fa[...,None]/np.maximum(oa,1e-4)[...,None]; o=np.dstack([rgb,oa])
    if lens:       # see through the glass: keep the real eye underneath, with only the change the glass makes
        pass
    return o
for p in('rest','wave-body','wave-arm','cheer','sit','leap','kid-leap','kid-sit','kid-up','kid-side'):
    if not os.path.exists(f'{S}/{p}.png'): continue
    a=rd(p)
    if p=='wave-body':     # keep a rim of fur inside the elbow, so nothing dark shows when the arm swings
        w,m=rd('wave'),rd('wave-arm'); cut=(m[...,3]<.5)&(w[...,3]>.9); k=np.clip((32-E(~cut))/12,0,1)*w[...,3]*(m[...,3]>.02); oa=k+a[...,3]*(1-k); a=np.dstack([(w[...,:3]*k[...,None]+a[...,:3]*(a[...,3]*(1-k))[...,None])/np.maximum(oa,1e-4)[...,None],oa])
    if p=='wave-arm':      # take the colours from the whole picture and fade out over the elbow, so no join shows
        w=rd('wave'); cut=(a[...,3]<.5)&(w[...,3]>.9); k=np.clip((E(~cut)-1)/16,0,1); a=np.dstack([w[...,:3],np.minimum(a[...,3],w[...,3])*(k*k*(3-2*k))])
    save(p,a)
for f in sorted(os.listdir(S)):
    if f.endswith('.mask.png') and os.path.exists(f'{S}/{f[:-9]}.png'):
        p,it=f[:-9].split('+'); a=layer(p,it)
        if it=='crown': y=(a[...,1]>a[...,2]*1.5)&(a[...,0]>a[...,1]*.8); a[...,0]=np.where(y,a[...,0]*1.34+.06,a[...,0]); a[...,1]=np.where(y,a[...,1]*1.16+.03,a[...,1])      # sunnier wattle
        n=it if p=='rest' else f'{it}-{p}'; save(n,a); T[n][1]-=(len(a)-1040)//2
json.dump(T,open(f'{O}/boxes.json','w'))
