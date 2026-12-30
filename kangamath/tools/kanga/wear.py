# Everything Kanga can wear, made to fit the 3D body.
from build import *
def tint(name,bump=0,scale=60,rough=.8,sheen=.4,coat=0):
    """Cloth or rubber coloured by the 'col' attribute."""
    def b(t):
        N=t.nodes; s=N.new('ShaderNodeBsdfPrincipled'); a=N.new('ShaderNodeAttribute'); a.attribute_name='col'; t.links.new(a.outputs['Color'],s.inputs['Base Color']); s.inputs['Roughness'].default_value=rough; s.inputs['Sheen Weight'].default_value=sheen; s.inputs['Coat Weight'].default_value=coat; s.inputs['Coat Roughness'].default_value=.08
        if bump: n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; g=N.new('ShaderNodeTexCoord'); t.links.new(g.outputs['Object'],n.inputs['Vector']); u=N.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.004; t.links.new(n.outputs['Fac'],u.inputs['Height']); t.links.new(u.outputs[0],s.inputs['Normal'])
        return s
    return mat(name,b)
def sheet(name,P,col,m,thick=.006,wrap=False):
    """A grid of points (u,v,3) as cloth with thickness."""
    U,W,_=P.shape; i=np.arange(U*W).reshape(U,W); a=i if wrap else i[:-1]; b=np.roll(i,-1,0) if wrap else i[1:]; q=np.stack([a[:,:-1],b[:,:-1],b[:,1:],a[:,1:]],-1).reshape(-1,4)
    o=add_mesh(name,P.reshape(-1,3),q,m,np.broadcast_to(col,P.shape).reshape(-1,3)); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=thick; s.offset=0; return o
def tube(name,pts,r,col,m,sides=14,closed=False):
    pts=np.asarray(pts,float); n=len(pts); r=np.broadcast_to(r,(n,)); d=np.roll(pts,-1,0)-np.roll(pts,1,0) if closed else np.gradient(pts,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); ref=unit(np.cross(d[0],V(.3,.2,.9))); out=[]
    for i in range(n): ref=unit(ref-d[i]*(ref@d[i])); b=np.cross(d[i],ref); a=np.linspace(0,2*np.pi,sides,endpoint=False); out.append(pts[i]+r[i]*(np.cos(a)[:,None]*ref+np.sin(a)[:,None]*b))
    P=np.array(out); i=np.arange(n*sides).reshape(n,sides); a=i if closed else i[:-1]; b=np.roll(i,-1,0) if closed else i[1:]; q=np.stack([a,np.roll(a,-1,1),np.roll(b,-1,1),b],-1).reshape(-1,4)
    return add_mesh(name,P.reshape(-1,3),q,m,np.repeat(np.broadcast_to(col,(n,3)),sides,0))
def blob(name,g,lo,hi,h,m,colour): v,t=mesh(g,lo,hi,h); return add_mesh(name,v,t,m,colour(v) if callable(colour) else np.tile(colour,(len(v),1)))
def ray(f,c,d,off,far=.6):
    r=np.full(len(d),far)
    for _ in range(60): r=np.maximum(r-(f(c+r[:,None]*d)-off)*.8,.0)
    return r
axis=lambda z: np.stack([.045+(z-.885)*.21,0*z,z],-1)
def drape(R,ph,z,off):
    """Points on the body at angle ph (0 = front) and height z, lifted by off."""
    sh=ph.shape; ph,z=ph.ravel(),np.broadcast_to(z,sh).ravel(); d=np.stack([np.cos(ph),np.sin(ph),0*ph],-1); c=axis(z); r=ray(R['torso'],c,d,0); return (c+(r+np.broadcast_to(off,sh).ravel())[:,None]*d).reshape(*sh,3)
def bandana(R):
    u=np.linspace(-np.pi,np.pi,420,endpoint=False); v=np.linspace(0,1,80); U,W=np.meshgrid(u,v,indexing='ij'); top=1.000-.022*np.cos(U); bot=.940-.175*np.maximum(0,1-np.abs(U)/1.02)**.92-.012*np.cos(U); z=top+(bot-top)*W
    P=drape(R,U,z,.024+.009*np.sin(W*9+np.sin(U*2)*1.3)*np.exp(-W*1.6)+.004*np.sin(U*17)*W); s=U*.135; a=np.stack([s/.040,z/.040],-1); row=np.floor(a[...,1]); fx=(a[...,0]+.5*(row%2))%1-.5; fz=a[...,1]%1-.5; dot=1/(1+np.exp((np.hypot(fx,fz)-.23)/.03)); hem=(W>.955)|(W<.03)
    col=V(.50,.018,.016)+(V(.90,.86,.80)-V(.50,.018,.016))*dot[...,None]; col[hem]=V(.30,.010,.012); m=tint('bandana',.25,160); sheet('w',P,col,m,wrap=True)
    b=drape(R,np.array([np.pi*.93]),np.array([.965]),.03)[0]; blob('w',Group().add(Ell(b,(.022,.030,.024)),0),b-.05,b+.05,.004,m,V(.50,.018,.016))
def scarf(R):
    blue,yel=V(.022,.105,.42),V(.85,.50,.05); m=tint('scarf',.55,130,.9,.6)
    def stripes(s): return blue+(yel-blue)*(1/(1+np.exp((np.abs((s/.085)%1-.5)-.17)/.02)))[...,None]
    for k,(z0,r,off) in enumerate([(.985,.036,.030),(.935,.040,.040)]):
        u=np.linspace(-np.pi,np.pi,260,endpoint=False); C=drape(R,u,z0-.024*np.cos(u)+.006*np.sin(2*u+k),off); tube('w',C,r*(1+.05*np.sin(u*46)),stripes(u*.17+k*.03),m,20,True)
    v=np.linspace(0,1,150); e=np.linspace(-1,1,26); Vv,E=np.meshgrid(v,e,indexing='ij'); z=.925-.33*Vv; ph=.16+.06*Vv+E*.055/.15; P=drape(R,ph,z,.034+.010*np.cos(E*1.4)+.003*np.sin(Vv*120)); sheet('w',P,stripes(Vv*.33+.02),m,.016)
    for e0 in np.linspace(-.92,.92,11): p=drape(R,np.full(5,.22+e0*.055/.15),np.linspace(.600,.560,5),.034); tube('w',p,.0042,yel,m,8)
def cape(R):
    u=np.linspace(0,1,260); v=np.linspace(0,1,110); U,W=np.meshgrid(u,v,indexing='ij'); lo,hi=1.15+.55*W**.6,2*np.pi-1.15-.55*W**.6; ph=lo+(hi-lo)*U; z=1.000-.022*np.cos(ph)-.70*W; d=np.stack([np.cos(ph),np.sin(ph),0*ph],-1); body=drape(R,ph,z,0); r0=np.linalg.norm(body[...,:2]-axis(z)[...,:2],axis=-1)
    r=np.maximum(r0+.024,.150+.33*W**.75)+.022*np.sin(ph*13)*W**.8+.010*np.sin(ph*29+W*3)*W; P=axis(z)+r[...,None]*d; col=np.where(((W>.965)|(U<.012)|(U>.988))[...,None],V(.80,.48,.05),V(.165,.040,.46)); m=tint('cape',.12,40,.55,.7); sheet('w',P,col,m,.007)
    a=np.linspace(-np.pi,np.pi,160,endpoint=False); tube('w',drape(R,a,1.000-.022*np.cos(a),.024),.016,V(.165,.040,.46),m,14,True); b=drape(R,np.array([0.]),np.array([.975]),.040)[0]; blob('w',Group().add(Ell(b,(.012,.026,.026)),0),b-.04,b+.04,.003,plain('gold',(.85,.52,.08),.25,.5,Metallic=.8),V(1,1,1))
def boots(R):
    m=tint('boot',0,1,.28,0,.6); yel,dk=V(.95,.62,.02),V(.32,.10,.008)
    for l in R['legs']:
        k,h,b=l['knee'],l['hock'],l['ball']; f=unit((b-h)*V(1,1,0)); toe=b+f*.232; up=V(0,0,1); sd=unit(k-h); g=Group(); g.add(Cone(h+up*.018,b+up*.020,.068,.084,flat=up,squash=.86),0); g.add(Cone(b+up*.020,toe+up*.016,.084,.068,flat=up,squash=.80),.02); g.add(Cone(h+up*.02,h+sd*.115,.066,.074),.03); side=unit(np.cross(up,f)); g.add(Cone(h*V(1,1,0)-f*.012+up*.002,toe*V(1,1,0)+f*.006+up*.002,.078,.076,flat=up,squash=.26),.003); g.add(Ell((*(h[:2]),-.10),(1.5,1.5,.082)),.006,'-')
        def c(v,h=h,sd=sd): s=1/(1+np.exp((v[:,2]-.0205)/.0010)); t=(1/(1+np.exp(-((v-h)@sd-.145)/.002)))*(np.linalg.norm(v-h-np.outer((v-h)@sd,sd),axis=1)<.085)*(v[:,2]>.10); return yel+(dk-yel)*np.maximum(s,t)[:,None]
        blob('w',g,np.minimum(h,toe)-.13,np.maximum(k,toe)+.13,.004,m,c)
def onhead(R,P): return R['hp'].out(P.reshape(-1,3)).reshape(P.shape)
def tilted(P,c,deg): return (P@rot('y',deg).T)+V(*c)
def bushhat(R):
    felt,band=V(.27,.125,.045),V(.055,.022,.012); m=tint('felt',.35,90,.9,.5); a=np.linspace(0,2*np.pi,200,endpoint=False); w=np.linspace(0,1,40); A,W=np.meshgrid(a,w,indexing='ij'); c,s=np.cos(A),np.sin(A); C=(.016,0,.071)
    r=.056+.078*W; P=np.stack([r*1.06*c,r*s,.034*W**2*np.abs(s)**2.2-.012*W**1.5*np.abs(c)**2+.003*np.exp(-W*9)],-1); sheet('w',onhead(R,tilted(P,C,3)),np.where((W>.965)[...,None],felt*.6,felt),m,.0065,True)
    h=np.linspace(0,1,70); A,H=np.meshgrid(a,h,indexing='ij'); c,s=np.cos(A),np.sin(A); e=np.clip((H-.78)/.22,0,1); r=(.0575-.010*H)*np.sqrt(np.clip(1-e**2.4,0,1)); z=.078*np.minimum(H/.80,1)+.010*np.sin(e*np.pi/2); x,y=r*1.08*c,r*s; dent=np.exp(-(y/.013)**2)*np.clip((x+.05)/.05,0,1)*.018*(H>.6)*np.clip((H-.6)/.2,0,1)+.010*np.exp(-((x-.046)/.018)**2)*np.exp(-((np.abs(y)-.024)/.016)**2)*(H>.45); P=np.stack([x-.35*dent*(x>0),y,z-dent],-1)
    sheet('w',onhead(R,tilted(P,C,3)),np.where(((H>.02)&(H<.23))[...,None],band,felt),m,.005,True)
def cap(R):
    teal,yel=V(.010,.235,.205),V(.88,.45,.02); m=tint('cap',.2,140,.75,.3); a=np.linspace(0,2*np.pi,240,endpoint=False); h=np.linspace(0,1,60); A,H=np.meshgrid(a,h,indexing='ij'); t=H*np.pi/2; P=np.stack([.073*np.cos(t)*np.cos(A),.064*np.cos(t)*np.sin(A),.047*np.sin(t)],-1); seam=(np.abs(((A/(np.pi/3)+.5)%1)-.5)*np.cos(t)<.012); C=(.010,0,.049)
    sheet('w',onhead(R,tilted(P,C,-3)),np.where((seam|(H<.05))[...,None],teal*.45,teal),m,.005,True); b=onhead(R,tilted(V(0,0,.0485)[None],C,-3))[0]; blob('w',Group().add(Ell(b,(.014,.014,.009)),0),b-.03,b+.03,.003,m,yel)
    a=np.linspace(-1.02,1.02,120); w=np.linspace(0,1,40); A,W=np.meshgrid(a,w,indexing='ij'); s=A/1.02; ext=.068*np.sqrt(np.clip(1-np.abs(s)**2.6,0,1)); P=np.stack([.074*np.cos(A)+ext*W,.065*np.sin(A)*(1+.06*W),.002-.012*W*(ext/.068)-.016*s**2*W],-1); sheet('w',onhead(R,tilted(P,C,-3)),np.where((W>.95)[...,None],yel*.7,yel),m,.0065)
def wattle(R):
    a=np.linspace(0,2*np.pi,120,endpoint=False); C=(.014,0,.058); ring=lambda t: tilted(np.stack([.074*np.cos(t),.067*np.sin(t),0*t+.004*np.sin(3*t)],-1),C,14); g=tint('leaf',.1,60,.5,.1); tube('w',onhead(R,ring(a)),.0085,V(.035,.13,.030),g,10,True); hm=hairmat(); r2=np.random.default_rng(3)
    for k in range(30):     # long slim leaves
        t=np.array([k*2*np.pi/30+.05]); p=onhead(R,ring(t))[0]; q=onhead(R,ring(t+.12)*1.0)[0]; d=unit(q-p+V(0,0,r2.uniform(-.004,.012))+unit(p-R['hp'].o)*r2.uniform(.004,.012)); F=frame(d,unit(p-R['hp'].o)); blob('w',Group().add(Ell(p+d*.022,(.034,.0085,.0028),R=F),0),p-.07,p+.07,.0030,g,V(.030,.12,.030)*r2.uniform(.7,1.4))
    for k in range(17):
        t=np.array([k*2*np.pi/17]); p=onhead(R,ring(t))[0]; p=p+unit(p-R['hp'].o)*.014; r=.019 if k%2 else .0245; n=5200; u=r2.normal(size=(n,3)); u/=np.linalg.norm(u,axis=1,keepdims=True); blob('w',Group().add(Ell(p,(r*.72,)*3),0),p-.03,p+.03,.004,tint('w1'),V(.75,.23,.005)); L=r*.55*r2.uniform(.6,1.1,(n,1)); s=np.linspace(0,1,4)[None,:,None]; H=(p+u*r*.68)[:,None]+(u+r2.normal(size=(n,3))*.22)[:,None]*L[:,None]*s; add_hair('w',H,np.tile(np.array([.0008,.0008,.0009,.0013]),(n,1)),V(.97,.375,.012)*r2.uniform(.8,1.15,(n,1)),hm)
def lensframe(R,s,k=1.30):
    c,er=R['head']['eyes'][0 if s>0 else 1]; g=unit(V(.62,s*.78,.02)); u=unit(np.cross(V(0,0,1),g)); return c+g*er*k,g,u,np.cross(g,u)
def arms_of(R,m,col,edge,r=.0032):
    P=[]
    for s in(1,-1):
        c,g,u,v=lensframe(R,s); inner=c-u*s*edge*.96+v*.010 if (c-u*s*edge)[0]>c[0] else c+u*s*edge*.96+v*.010; outer=2*c-inner+v*.012; P.append(inner); tube('w',onhead(R,np.array([outer,outer+V(-.020,s*.004,.004),(-.030,s*.082,.030),(-.062,s*.070,.018)])),r*R['hp'].s,col,m)
    a,b=P; t=np.linspace(0,1,16)[:,None]; mid=(a+b)/2+V(.006,0,.020); tube('w',onhead(R,(1-t)**2*a+2*t*(1-t)*mid+t*t*b),r*R['hp'].s,col,m)
def roundg(R):
    m=tint('rim',0,1,.25,0,.8); navy=V(.018,.055,.16)
    def lens(t):
        s=t.nodes.new('ShaderNodeMixShader'); a=t.nodes.new('ShaderNodeBsdfTransparent'); b=t.nodes.new('ShaderNodeBsdfGlossy'); b.inputs['Roughness'].default_value=.03; f=t.nodes.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.12; t.links.new(f.outputs[0],s.inputs[0]); t.links.new(a.outputs[0],s.inputs[1]); t.links.new(b.outputs[0],s.inputs[2]); return s
    lm=mat('lens',lens); a=np.linspace(0,2*np.pi,80,endpoint=False)
    for s in(1,-1): c,g,u,v=lensframe(R,s); tube('w',onhead(R,c+.0365*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*v)),.0042*R['hp'].s,navy,m,14,True); q=np.linspace(0,1,8)[None,:,None]; sheet('lens',onhead(R,c+.0355*q*(np.cos(a)[:,None,None]*u+np.sin(a)[:,None,None]*v)+g*.004*(1-q**2)),V(1,1,1),lm,.0,True).modifiers.clear()
    arms_of(R,m,navy,.0365)
def star(R):
    m=tint('star',0,1,.12,0,1.); pink,wh=V(.62,.018,.10),V(.92,.90,.86); a=np.linspace(0,2*np.pi,200,endpoint=False)
    def rad(a,ro,ri): k=((a-np.pi/2)/(np.pi/5))%2; k=np.where(k>1,2-k,k); A=np.pi/5; return ro*ri*np.sin(A)/(ro*np.sin(k*A)+ri*np.sin(A-k*A))
    for s in(1,-1):
        c,g,u,v=lensframe(R,s,1.5); r=rad(a,.054,.030); ed=c+r[:,None]*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*v); tube('w',onhead(R,ed),.0045*R['hp'].s,wh,m,12,True); q=np.linspace(0,1,14)[None,:,None]; sheet('w',onhead(R,c+(ed-c)[:,None]*q+g*.007*(1-q**2)),pink,m,.004,True)
    arms_of(R,m,wh,.032)
def joey(R,h=.004,d=1.):
    """A baby looking out of the pouch."""
    g=Group(); g.add(Ell((.158,0,.350),(.112,.128,.128),dir=(.2,0,-1)),0); y=np.linspace(-1,1,9); rim=[(.268-.085*k*k,k*.114,.440+.040*k*k) for k in y]; [g.add(Cone(a,b,.020,.020),.012) for a,b in zip(rim,rim[1:])]
    H=head(baby=True); hp=Placed(H['g'],(.262,-.004,.560),rot('z',14)@rot('y',6),.92); body=Group().add(Cone((.215,0,.400),(.245,0,.530),.056,.052),0); body.add(hp,.03)
    paws=[]
    for s in(1,-1): p=Group(); p.add(Cone((.262,s*.058,.440),(.290,s*.060,.482),.018,.017),0); [p.add(Cone((.297,s*.060+o,.480),(.309,s*.060+o*1.5,.450),.0068,.0055),.005) for o in(-.010,0,.010)]; body.add(p,.008); paws.append(V(.300,s*.060,.465))
    J=dict(body=body,head=H,hp=hp,arms=[],legs=[],tail=[(-9,0,0),(-9.1,0,0)],back=lambda p:p,belly=[(Ell((.300,0,.440),(.105,.052,.088)),.008)],paws=paws); make(J,h*.7,.16*d,'joey',((.10,-.20,.36),(.46,.20,.90)))
    P=dict(body=g,head=H,hp=Placed(Ell((0,0,-50),(.1,.1,.1)),(0,0,0),np.eye(3)),arms=[],legs=[],tail=[(-9,0,0),(-9.1,0,0)],back=lambda p:p,belly=[(Ell((0,0,0),(5,5,5)),.1)],noface=True); make(P,h,.17*d,'pouch',((.02,-.17,.18),(.32,.17,.52)))
WEAR=dict(bushhat=bushhat,cap=cap,crown=wattle,round=roundg,star=star,bandana=bandana,scarf=scarf,cape=cape,boots=boots,joey=joey)
