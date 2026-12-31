import sys,time,numpy as np,bpy
from fur import *
def coat(R,p):
    """Colour and fur length of the body at points p (head handled in its own frame)."""
    c=np.tile(FUR,(len(p),1)); ln=np.full(len(p),.026); p0=p; p=R['back'](p0); x,y,z=p.T
    def mix(w,col,l=None):
        nonlocal c,ln; c=c+(np.asarray(col)-c)*w[:,None]; ln=ln if l is None else ln+(l-ln)*w
    back=ss((x+.15)+.10*(z-.5),.05); mix(back*.45,FURD)
    if 'belly' in R:
        for sh,soft in R['belly']: mix(ss(sh(p),soft),CREAM,.030)
    p=p0
    for q in R.get('paws',[]): mix(ss(np.linalg.norm(p-q,axis=1)-.030,.004)*.8,DARK*2.2,.004)
    T=R['tail']; tl=[Cone(a,b,.01,.01) for a,b in zip(T,T[1:])]; dt=np.min([t(p) for t in tl],0); along=np.linalg.norm(p-V(*T[0]),axis=1); w=ss(dt-.10,.012)*ss(-(along-.30),.06); mix(w,FUR*.9,.013); mix(w*ss(-(along-.85),.08)*.7,DARK*2.2)
    for l in R['legs']:
        s=Cone(l['knee'],l['hock'],.09,.05)(p); mix(ss(s,.012)*.55,FURL,.018); f=np.minimum(Cone(l['hock'],l['ball'],.05,.05)(p),Cone(l['ball'],l['ball']+(l['ball']-l['hock'])*.6,.055,.055)(p)); mix(ss(f,.008),FURL*.85,.010); t=Cone(l['ball'],l['ball']+unit(l['ball']-l['hock'])*.2,.055,.055)(p); mix(ss(t,.012)*.75,DARK*2.2,.007)
    for a in R['arms']:
        d=Cone(a['el'],a['wr'],.05,.035)(p); mix(ss(d,.015)*.35,FURL,.015); u=unit(a['wr']-a['el']); h=np.linalg.norm(p-(a['wr']+u*.05),axis=1)-.105; mix(ss(h,.018)*.88,DARK*2.0,.0065)
        for q,r in a['pads']: mix(ss(np.linalg.norm(p-q,axis=1)-r*1.05,.002),PINK*.55,.0008)
    c*=1+.10*noise(p,11)[:,None]+.07*noise(p,37)[:,None]; return np.clip(c,.01,.95),ln
def make(R,h=.004,density=1.,name='roo',box=((-1.20,-.62,-.32),(1.06,.62,1.80)),split=None):
    t0=time.time(); B=R['body']; H=R['head']; hp=R['hp']; f=Group([('+',B,0)])
    for a in R['arms']: f.add(a['g'],.035)
    v,t=mesh(f,*box,h); n=normals(f,v); print('mesh',len(v),round(time.time()-t0,1))
    leaves=[l for l in f.leaves() if getattr(l,'dir',None) is not None]
    def look(p):
        c,ln=coat(R,p); q=hp.to(p); near=hp(p); w=ss(np.minimum(near-.004,9),.012)*ss(-(q[:,2]+.095+.35*np.clip(-q[:,0],0,1)),.012); hc,hl=H['paint'](q,np.tile(FUR,(len(p),1)),np.full(len(p),.012)); return c+(hc-c)*w[:,None],ln+(hl*hp.s-ln)*w,q
    c,ln,q=look(v); S=skinmat()
    def fore(p,at):      # beyond the elbow of the waving arm
        a=R['arms'][split]; e=a['wr']+(a['wr']-a['el'])*.9; lo=Cone(a['el'],e,.04,.04)(p); return (lo<.13)&(lo<Cone(a['sh'],a['el'],.05,.04)(p)-at)&(R['torso'](p)>.03)
    if split is None: add_mesh(name+'-skin',v,t,S,c*.55)
    else:
        A,Z=fore(v,-.012),fore(v,.020); add_mesh('fore-skin',v,t[A[t].all(1)],S,c*.55); add_mesh(name+'-skin',v,t[~Z[t].any(1)],S,c*.55)
    N=int(520000*density); p,area=sample(v,t,N); pn=normals(f,p); pc,pl,pq=look(p); ok=~H['bald'](pq)
    keep=rng.random(N)<np.clip(.35+pl/.02,.35,1); fine=pl<.0095; ok&=pl>.0016
    # small extra coat where fur is short (face, paws), so skin never shows
    p2,_=sample(v,t,int(N*1.6)); d2=hp(p2)<.012
    if 'paws' in R: d2[:]=False
    for a in R['arms']: d2|=np.linalg.norm(p2-(a['wr']+unit(a['wr']-a['el'])*.05),axis=1)<.13
    p2=p2[d2]; c2,l2,q2=look(p2); o2=(~H['bald'](q2))&(l2>.0016); p=np.r_[p[ok],p2[o2]]; pc=np.r_[pc[ok],c2[o2]]; pl=np.r_[pl[ok],l2[o2]]; pn=normals(f,p)
    pl=pl*R.get('fluff',1); F=flow(leaves,p); P=grow(p,pn,F,pl); k=P.shape[1]; w=np.interp(pl,[.002,.012,.03],[.00042,.00062,.00085])[:,None]*np.linspace(1,.25,k)[None]*R.get('thick',1)
    pc=np.clip(pc*rng.uniform(.80,1.22,(len(p),1)),.01,.97); hm=hairmat()
    if split is None: add_hair(name+'-fur',P,w,pc,hm)
    else: A,Z=fore(p,-.004),~fore(p,.012); add_hair('fore-fur',P[A],w[A],pc[A],hm); add_hair(name+'-fur',P[Z],w[Z],pc[Z],hm); print('fur',len(p),round(time.time()-t0,1))
    if R.get('noface'): return dict(f=f)
    # nose, eyes, claws
    off=lambda g: Placed(g,hp.o,hp.M,hp.s); nb=hp.out((.197,0,-.034))[0]; nv,nt=mesh(off(H['nose']),nb-.06,nb+.06,.0016); add_mesh(name+'-nose',nv,nt,plain('nose',(.028,.018,.016),.38,.35))
    for e,r in H['eyes']: eye(name,hp.out(e)[0],r*hp.s,hp)
    cl=plain('claw',(.022,.018,.017),.32,.3)
    for ia,part in enumerate(R['arms']+R['legs']):
        for g in part['claws']:
            a=g.items[0][1].a; cv,ct=mesh(g,a-.085,a+.085,.0016); add_mesh('fore-claw' if ia==split else name+'-claw',cv,ct,cl)
    return dict(f=f,look=look)
def cam(yaw,elev):
    a,e=np.radians(yaw),np.radians(elev); return V(np.cos(a)*np.cos(e),np.sin(a)*np.cos(e),np.sin(e)),V(-np.sin(a),np.cos(a),0)
CAM=cam(32,6)
def eye(name,c,r,hp):
    """Dark brown eye with a big soft pupil and a clear, wet surface."""
    s=1 if hp.to(c[None])[0,1]>0 else -1; look=unit(hp.M@V(.66,s*.75,.04)); bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=r,location=c); o=bpy.context.object; o.name=name+'-eye'; o.data.shade_smooth()
    n=len(o.data.vertices); co=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',co); u=co.reshape(-1,3)/r; an=np.degrees(np.arccos(np.clip(u@look,-1,1)))
    g=lambda a,k: 1/(1+np.exp((an-a)/k)); col=np.tile(V(.030,.014,.010),(n,1)); col+=(V(.120,.040,.012)-col)*g(50,3)[:,None]; col+=(V(.004,.003,.003)-col)*g(33,3)[:,None]
    a=o.data.color_attributes.new('col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[col,np.ones(n)].astype(np.float32).ravel())
    def b(t):
        s=t.nodes.new('ShaderNodeBsdfPrincipled'); a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='col'; t.links.new(a.outputs['Color'],s.inputs['Base Color']); s.inputs['Roughness'].default_value=.34; s.inputs['Specular IOR Level'].default_value=.22; return s
    o.data.materials.append(mat('eye',b))
    gl=mat('glint',lambda t: t.nodes.new('ShaderNodeEmission')); gl.node_tree.nodes['Emission'].inputs[1].default_value=2.2      # a small light high in each eye
    d,rt=CAM; up=np.cross(rt,-d); mid=unit(look*.55+d*.45)
    for off,k in((up*.44-rt*.30,.205),(-up*.40+rt*.26,.085)):
        h=unit(mid+off); bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=1,location=c+h*r*.985); q=bpy.context.object; q.name=name+'-glint'; q.data.shade_smooth(); q.data.materials.append(gl); F=frame(h); q.scale=(r*.04,r*k,r*k*1.12)
        from mathutils import Matrix; q.rotation_euler=Matrix(F.T.tolist()).to_euler()
    return o
BELLY=lambda: [(Ell((.235,0,.455),(.135,.122,.33),R=rot('y',4)),.020),(Ell((.165,0,.835),(.095,.070,.22),R=rot('y',2)),.016)]
