# Kangaroo anatomy. Forward is +x, its left is +y, up is +z. About 1.6 tall.
import numpy as np
from sdf import *
FUR=V(.285,.092,.028); FURD=V(.13,.042,.017); FURL=V(.40,.165,.060); CREAM=V(.80,.62,.42); DARK=V(.075,.045,.035); PINK=V(.55,.27,.21); WHITE=V(.92,.86,.76)
def ss(d,soft): return 1/(1+np.exp(np.clip(d/soft,-40,40)))      # 1 inside, 0 outside

def head(baby=False,mood='happy'):
    """In the head's own frame; nose points to +x."""
    g=Group(); L=.80 if baby else 1.; ex,ey,ez,er=(.058,.0520,.011,.0278) if not baby else (.056,.0495,.005,.0305)
    g.add(Ell((0,0,0),(.088,.069,.070),dir=(-1,0,-.1)),0)
    g.add(Cone((.03,0,.012),(.150*L,0,-.030),.056,.034,back=True),.035)                                  # forehead to nose, nearly straight
    for s in(1,-1): g.add(Ell((.030,s*.030,-.036),(.066,.036,.046),dir=(-1,s*.25,-.35)),.035)    # cheeks
    g.add(Cone((.03,0,-.060),(.150*L,0,-.074),.034,.020,back=True),.03)                                   # lower jaw
    for s in(1,-1): g.add(Ell((.158*L,s*.015,-.050),(.040,.024,.027),dir=(-1,s*.2,-.1)),.018)    # upper lip pads
    g.add(Ell((.176*L,0,-.032),(.026,.028,.022)),.014)
    for s in(1,-1): g.add(Cone((.020,s*.052,.036),(.082,s*.040,.028),.012,.008,back=True),.022)            # brow
    # mouth: a fine groove that turns up at the back
    lips=[]; op={'happy':.0,'think':.0,'cheer':1.,'oops':.3}[mood]
    for s in(1,-1):
        xz=[(.186,-.0690),(.176,-.0705),(.162,-.0715),(.148,-.0715),(.134,-.0700),(.121,-.0665),(.110,-.0610),(.102,-.0535)]; Q=np.array([(x*L,0,z) for x,z in xz]); y=np.full(len(Q),.12)
        for _ in range(50): y=np.maximum(y-g(Q+np.outer(y,V(0,s,0)))*.8,0)      # follow the surface of the cheek
        pts=[(.197*L,0,-.068)]+[tuple(q+V(0,s*(v-.0005),0)) for q,v in zip(Q,y)]
        lip=[Cone(a,b,.0040,.0040) for a,b in zip(pts,pts[1:])]; lips+=lip
        for l in lip: g.add(l,.004,'-')
    if op: g.add(Ell((.150*L,0,-.082),(.058,.032,.015*op),R=rot('y',10)),.006,'-')
    # eye sockets with lids
    for s in(1,-1):
        c=V(ex,s*ey,ez); out=unit(V(.52,s*.84,.10)); F=frame(out)
        g.add(Ell(c,(er*1.20,)*3),.012); fwd=unit(F[1]*(-s)-F[2]*.12); R=np.stack([out,fwd,np.cross(out,fwd)])      # the corner by the nose sits lower
        g.add(Ell(c+out*er*1.02-F[2]*er*.05,(er*.72,er*1.00,er*(.74 if mood!='cheer' else .60)),R=R),.0025,'-')
    ears=Group()
    for s in(1,-1):
        up=unit(V(-.16,s*.36,1)); face=unit(V(.80,s*.60,.0)-up*(V(.80,s*.60,0)@up)); side=np.cross(up,face); R=np.stack([up,side,face]); b=V(-.030,s*.044,.048); H=.185 if not baby else .150
        e=Group(); e.add(Ell(b+up*H*.56,(H*.53,.044,.025),R=R,dir=up),0); e.add(Cone(b-up*.02,b+up*.045,.028,.026),.03)
        e.add(Ell(b+up*H*.61+face*.0175,(H*.47,.0355,.0235),R=R),.004,'-'); ears.add(e,0)
        ears.__dict__.setdefault('inner',[]).append(Ell(b+up*H*.61+face*.0175,(H*.485,.0375,.0252),R=R))
    g.add(ears,.012)
    nose=Group(); nose.add(Ell((.197*L,0,-.029),(.0145,.0235,.0145)),0); nose.add(Ell((.194*L,0,-.043),(.010,.009,.014)),.012)
    for s in(1,-1): nose.add(Ell((.2085*L,s*.0135,-.0305),(.008,.0052,.0042),R=rot('x',s*24)),.004,'-')
    eyes=[(V(ex,s*ey,ez),er) for s in(1,-1)]
    def paint(q,c,ln):   # colour and fur length, in the head frame
        x,y,z=q.T; ay=np.abs(y)
        def mix(w,col,l=None):
            nonlocal c,ln; c=c+(col-c)*w[:,None]; ln=ln if l is None else ln+(l-ln)*w
        ln=np.where(True,.0125 if not baby else .011,ln); mix(ss(-(x-.05),.018),FUR,.0055)
        mix(ss(np.abs(y)-.014,.007)*ss(-(x-.02),.02)*.35,FURD)                                      # darker bridge
        mix(ss(z+.050-.10*np.clip(x-.05,0,.2),.008),CREAM)                                           # pale throat and jaw
        stripe=np.abs((z+.040)-(-.17*(x-.02)))-.0095; mix(ss(stripe,.004)*ss(-(ay-.030),.004)*ss(-(x+.01),.02)*ss(x-.135*L,.01),WHITE)   # pale cheek stripe
        mix(ss(-(x-.150*L),.010)*ss(z+.036,.006)*.85,CREAM,.0035); mix(ss(-(x-.165*L),.008)*ss(-(z+.034),.006)*.8,DARK*1.6,.003)
        for e,r in eyes:
            d=np.linalg.norm(q-e,axis=1); mix(ss(d-r*1.36,.0045)*.55,WHITE); mix(ss(d-r*1.13,.0022),DARK,.0012)
        m=np.min([l(q) for l in lips],0); mix(ss(m-.010,.003),c,.0030); mix(ss(m-.0036,.0006),DARK*.6,.0008)
        if op: mix(ss(np.abs(((q-V(.150*L,0,-.082))/V(.060,.034,.017))**2).sum(1)-1,.06),V(.20,.03,.03),.0005)
        for i in ears.inner: mix(ss(i(q)-.0005,.0012)*ss(-(z-.075),.01),PINK*1.0,.006); 
        mix(ss(-(z-(.205 if not baby else .175)),.008)*.45,DARK*2.5)
        return c,ln
    def bald(q):         # where no fur grows
        b=np.zeros(len(q),bool); b|=nose(q)<.0022
        for e,r in eyes: b|=(np.linalg.norm(q-e,axis=1)<r*1.10)
        return b
    return dict(g=g,ears=ears,nose=nose,eyes=eyes,paint=paint,bald=bald)

def hand(g,claws,pads,w,u,n,spread=1.,curl=0.,S=1.):
    """Five clawed fingers. w wrist, u the way the hand points, n out of the palm."""
    u=unit(u); n=unit(np.asarray(n,float)-u*(np.asarray(n,float)@u)); s=np.cross(n,u); h=Group(); R=np.stack([u,s,n])
    h.add(Cone(w-u*.02*S,w+u*.02*S,.021*S,.024*S),0); h.add(Ell(w+u*.038*S,(.036*S,.033*S,.017*S),R=R,dir=u),.016*S)
    for i,(an,off,ln,r) in enumerate([(-52,-.024,.036,.0098),(-22,-.017,.050,.0098),(-3,-.001,.055,.0100),(17,.015,.050,.0096),(44,.025,.040,.0092)]):
        a=np.radians(an*spread); d=unit(u*np.cos(a)+s*np.sin(a)); d1=unit(d+n*curl*.5); d2=unit(d+n*curl*1.3)
        p0=w+(u*(.052 if 0<i<4 else .036)+s*off)*S; p1=p0+d1*ln*.55*S; p2=p1+d2*ln*.5*S
        h.add(Cone(p0-d*.012*S,p1,r*1.08*S,r*S),.010*S); h.add(Cone(p1,p2,r*S,r*.86*S),.005*S)
        c1=p2+unit(d2+n*.10)*.012*S; c2=c1+unit(d2+n*.55)*.014*S; claws.append(Group().add(Cone(p2-d2*.004*S,c1,r*.60*S,r*.44*S),0).add(Cone(c1,c2,r*.44*S,r*.10*S),.003))
        c=p2+n*r*.62*S-d2*r*.3*S; h.add(Ell(c,(r*1.05*S,r*.85*S,r*.70*S),R=np.stack([d2,np.cross(n,d2),n])),.003*S); pads.append((c,r*.95*S))
    for a,b,r in[(.030,-.013,.0135),(.030,.013,.0125),(.056,-.015,.0105),(.059,.002,.0115),(.055,.018,.0100)]: c=w+(u*a+s*b+n*.0135)*S; h.add(Ell(c,(r*S,r*S,r*.62*S),R=R),.003*S); pads.append((c,r*.92*S))
    g.add(h,.018)

def arm(side,sh,el,wr,u,n,spread=1.,curl=.2):
    g=Group(); claws=[]; pads=[]; sh,el,wr=V(*sh),V(*el),V(*wr)
    g.add(Cone(sh,el,.066,.041),0); g.add(Ell(sh+(el-sh)*.42,(.085,.052,.050),R=frame(el-sh),dir=el-sh),.03)
    g.add(Cone(el,wr,.040,.0235),.024); g.add(Ell(el+(wr-el)*.28,(.068,.040,.038),R=frame(wr-el),dir=wr-el),.024)
    hand(g,claws,pads,wr,u,n,spread,curl,1.18); return dict(g=g,claws=claws,pads=pads,sh=sh,el=el,wr=wr)

def leg(side,hip,knee,hock,ball,toe,foot_up=(0,0,1)):
    s=side; g=Group(); claws=[]; hip,knee,hock,ball,toe=[V(*x) for x in(hip,knee,hock,ball,toe)]; up=unit(foot_up); f=unit(toe-ball); lat=np.cross(up,f)*s
    g.add(Cone(hip,knee,.150,.082,flat=lat,squash=.74),0); g.add(Ell(hip+(knee-hip)*.35,(.205,.112,.165),R=frame(knee-hip),dir=knee-hip),.06)
    g.add(Cone(knee,hock,.074,.030),.05); g.add(Ell(knee+(hock-knee)*.30,(.12,.056,.064),R=frame(hock-knee),dir=hock-knee),.04)
    g.add(Cone(hock,hock+(ball-hock)*.12-up*.005,.034,.033),.02)
    g.add(Cone(hock+up*.002,ball,.031,.034,flat=up,squash=.80),.02)
    toes=[(0,.0,1.,.0265,.0195),(.030,.22,.60,.0180,.0130),(-.026,-.16,.42,.0115,.0085),(-.037,-.22,.36,.0105,.0080)]
    for off,an,ln,r0,r1 in toes:
        d=unit(f+lat*an); a=ball+lat*off-f*.01-up*(.032-r0)*.55; L=np.linalg.norm(toe-ball)*ln; b=a+d*L*.55+up*.004; c=b+d*L*.45-up*.007
        g.add(Cone(a-d*.03,b,r0,(r0+r1)/2),.014); g.add(Cone(b,c,(r0+r1)/2,r1),.008)
        claws.append(Group().add(Cone(c+up*r1*.15,c+d*r1*1.9-up*r1*.15,r1*.72,r1*.5),0).add(Cone(c+d*r1*1.9-up*r1*.15,c+d*r1*3.1-up*r1*.65,r1*.5,r1*.12),.004))
    return dict(g=g,claws=claws,hip=hip,knee=knee,hock=hock,ball=ball)

PELVIS=V(-.090,0,.365)
def torso():
    B=Group(); Z=lambda x,y,z:(x,y,z-.095)
    B.add(Ell(Z(-.090,0,.460),(.205,.205,.225),R=rot('y',-20),dir=(-.3,0,-1)),0)                  # rump
    B.add(Ell(Z(.045,0,.535),(.190,.182,.240),R=rot('y',8),dir=(.05,0,-1)),.10)                    # belly
    B.add(Cone(Z(.030,0,.560),Z(.050,0,.90),.188,.128,back=True),.10)                                        # ribs
    for s in(1,-1): B.add(Ell(Z(.050,s*.066,.945),(.080,.064,.085),dir=(.1,s*.5,-1)),.08)           # shoulders
    B.add(Ell(Z(.105,0,.885),(.072,.092,.110),dir=(.1,0,-1)),.08)                                  # chest
    B.add(Cone(Z(.045,0,.98),Z(.088,0,1.185),.094,.070,back=True),.09); return B                              # neck
def tail(T,R):
    from scipy.interpolate import PchipInterpolator as I; u=np.linspace(0,1,len(T)); w=np.linspace(0,1,30); T,R=I(u,np.array(T))(w),I(u,np.array(R))(w)-.001
    g=Group(); [g.add(Cone(a,b,r,q),.004) for a,b,r,q in zip(T,T[1:],R,R[1:])]; return g
TR=[.138,.112,.084,.063,.046,.030,.009]
def stand(armL='down',armR='down',mood='happy',kid=False):
    """Upright and alert, sitting back on the tail."""
    B=Group(); t=torso(); B.add(t,0); T=[(-.200,0,.250),(-.350,0,.150),(-.520,.010,.090),(-.690,.040,.062),(-.850,.090,.046),(-.980,.155,.035),(-1.070,.225,.028)]; B.add(tail(T,TR),.12)
    legs=[leg(s,(-.060,s*.110,.315),(.185,s*.168,.232),(-.105,s*.158,.050),(.215,s*.166,.034),(.385,s*.176,.028)) for s in(1,-1)]
    for l in legs: B.add(l['g'],.06)
    arms=[]
    for s,p in((1,armL),(-1,armR)):
        if p=='down': a=arm(s,(.065,s*.122,.850),(.040,s*.205,.660),(.225,s*.115,.615),(.55,-s*.10,-.75),(-.75,-s*.35,-.45),.75,.35)
        else: a=arm(s,(.070,s*.128,.860),(.120,s*.320,.775),(.170,s*.400,.985),(.05,s*.14,1),(1,s*.45,0),1.05,.06)
        a['pose']=p; arms.append(a)
    H=head(kid,mood); hp=Placed(H['g'],(.135,0,1.205+.045*kid),rot('z',11)@rot('y',8),2.05 if kid else 1.46)      # a joey has a big head for its size
    B.add(Cone((.075,0,1.055),(.100,0,1.180),.072,.084,back=True),.06); B.add(hp,.05)
    return dict(body=B,legs=legs,arms=arms,head=H,hp=hp,tail=T,torso=t,back=lambda p:p)
def leap(kid=False):
    """In the air: legs trailing, arms tucked, tail up behind."""
    M=rot('y',40); o=V(-.150,0,.640); tr=Placed(torso(),o-M@PELVIS,M); w=lambda *a: tr.out(np.array([a]))[0]; B=Group(); B.add(tr,0)
    T=[tuple(w(-.200,0,.250)),(-.500,0,.640),(-.655,0,.715),(-.795,0,.815),(-.915,0,.920),(-1.005,0,1.005),(-1.080,0,1.070)]; B.add(tail(T,TR),.12)
    legs=[leg(s,tuple(w(-.050,s*.110,.330)),(.115+dx,s*.165,.415),(-.195+dx,s*.158,.235),(-.345+dx*1.3,s*.162,.020),(-.420+dx*1.5,s*.166,-.130),foot_up=(.86,0,-.50)) for s,dx in((1,.05),(-1,0))]
    for l in legs: B.add(l['g'],.06)
    arms=[]
    for s in(1,-1):
        a=arm(s,tuple(w(.075,s*.122,.850)),(.255,s*.200,.760),(.425,s*.125,.735),(.60,-s*.10,-.70),(-.75,-s*.35,-.45),.7,.45); a['pose']='down'; arms.append(a)
    H=head(kid); c=w(.110,0,1.235+.03*kid)+V(.02,0,.02); hp=Placed(H['g'],tuple(c),rot('z',-10)@rot('y',14),2.05 if kid else 1.46); B.add(Cone(tuple(w(.080,0,1.06)),tuple(c+V(-.035,0,-.03)),.074,.084,back=True),.06); B.add(hp,.05)
    return dict(body=B,legs=legs,arms=arms,head=H,hp=hp,tail=T,torso=tr,back=lambda p:tr.to(p))
