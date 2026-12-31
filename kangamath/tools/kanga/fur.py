# Skin, fur and render.
import numpy as np, bpy, time
from scipy.spatial import cKDTree
from sdf import *
from model import *
rng=np.random.default_rng(7)
_g=rng.normal(size=(64,64,64)).astype(np.float32)
def noise(p,s):
    q=p*s; i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+_g[(i[:,0]+a)%64,(i[:,1]+b)%64,(i[:,2]+c)%64]*np.where(a,f[:,0],1-f[:,0])*np.where(b,f[:,1],1-f[:,1])*np.where(c,f[:,2],1-f[:,2])
    return r
def flow(leaves,p,k=.018):
    f=np.empty_like(p); D=np.stack([l.dir for l in leaves])
    for ix in by_cell(p,.10):
        q=p[ix]; c=(q.min(0)+q.max(0))/2; r=np.linalg.norm(q.max(0)-q.min(0))/2; d0=np.array([l(c[None])[0] for l in leaves]); u=np.flatnonzero(d0<d0.min()+2.4*r+8*k)
        ds=np.stack([leaves[i](q) for i in u],1); f[ix]=np.exp(-(ds-ds.min(1,keepdims=True))/k)@D[u]
    return f/(np.linalg.norm(f,axis=1,keepdims=True)+1e-9)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); out=n.new('ShaderNodeOutputMaterial'); s=build(m.node_tree); m.node_tree.links.new(s.outputs[0],out.inputs[0]); return m
def plain(name,col,rough=.5,coat=0,**kw):
    def b(t):
        s=t.nodes.new('ShaderNodeBsdfPrincipled'); s.inputs['Base Color'].default_value=(*col,1); s.inputs['Roughness'].default_value=rough; s.inputs['Coat Weight'].default_value=coat; s.inputs['Coat Roughness'].default_value=.05
        for k,v in kw.items(): s.inputs[k].default_value=v
        return s
    return mat(name,b)
def skinmat():
    def b(t):
        s=t.nodes.new('ShaderNodeBsdfPrincipled'); a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='col'; t.links.new(a.outputs['Color'],s.inputs['Base Color']); s.inputs['Roughness'].default_value=.6; return s
    return mat('skin',b)
def hairmat():
    def b(t):
        s=t.nodes.new('ShaderNodeBsdfHairPrincipled'); a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='col'; i=t.nodes.new('ShaderNodeHairInfo'); r=t.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.62; r.inputs['To Max'].default_value=1.18
        t.links.new(i.outputs['Intercept'],r.inputs['Value']); m=t.nodes.new('ShaderNodeVectorMath'); m.operation='SCALE'; t.links.new(a.outputs['Color'],m.inputs[0]); t.links.new(r.outputs[0],m.inputs['Scale']); t.links.new(m.outputs[0],s.inputs['Color'])
        s.inputs['Roughness'].default_value=.42; s.inputs['Radial Roughness'].default_value=.55; s.inputs['Random Roughness'].default_value=.2; s.inputs['Coat'].default_value=.0; return s
    return mat('hair',b)
def add_mesh(name,v,t,m,col=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],t.tolist()); me.materials.append(m)
    if smooth: me.shade_smooth()
    if col is not None: a=me.color_attributes.new('col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[col,np.ones(len(col))].astype(np.float32).ravel())
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def add_hair(name,P,rad,col,m):
    n,k,_=P.shape; h=bpy.data.hair_curves.new(name); h.add_curves([k]*n); h.attributes['position'].data.foreach_set('vector',P.astype(np.float32).ravel())
    r=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT'); r.data.foreach_set('value',rad.astype(np.float32).ravel())
    c=h.attributes.new('col','FLOAT_COLOR','CURVE'); c.data.foreach_set('color',np.c_[col,np.ones(n)].astype(np.float32).ravel()); h.materials.append(m)
    o=bpy.data.objects.new(name,h); bpy.context.collection.objects.link(o); return o
def sample(v,t,n):
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1); i=rng.choice(len(t),n,p=ar/ar.sum()); r=rng.random((n,2)); s=np.sqrt(r[:,:1]); return a[i]*(1-s)+b[i]*s*(1-r[:,1:])+c[i]*s*r[:,1:],ar.sum()/2
def grow(p,n,f,ln,clump=.55,seg=6,lift=.62,wild=.16):
    """Strands that rise, then lie down along the coat."""
    f=f+.22*np.stack([noise(p+i*9.7,9) for i in range(3)],1); f=f-(f*n).sum(1,keepdims=True)*n; f/=np.linalg.norm(f,axis=1,keepdims=True)+1e-6
    L=(ln*rng.uniform(.65,1.2,len(p)))[:,None]; j=rng.normal(size=p.shape)*wild; t=np.linspace(0,1,seg)[None,:,None]
    P=p[:,None]+L[:,None]*((n*lift)[:,None]*(t-.62*t*t)+(f*.95+j*.5)[:,None]*(.45*t+.55*t*t)+np.array([0,0,-.10])*t*t)-n[:,None]*.0008
    m=max(1,len(p)//22); c=rng.choice(len(p),m,replace=False); _,i=cKDTree(p[c]).query(p); d=np.linalg.norm(p-p[c][i],axis=1); w=(clump*np.exp(-(d/.02)**2)*rng.uniform(.3,1,len(p)))[:,None,None]; ref=P[c][i]
    return P+(ref-P)*w*t**1.5*(1-.15*(1-t))
def setup(w,h,scale,centre,yaw=32,elev=6,samples=64,transparent=True):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.max_bounces=6; c.transparent_max_bounces=8; sc.cycles_curves.shape='RIBBONS'
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.film_transparent=transparent; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'; sc.view_settings.exposure=.40
    a,e=np.radians(yaw),np.radians(elev); d=V(np.cos(a)*np.cos(e),np.sin(a)*np.cos(e),np.sin(e)); cam=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(o); sc.camera=o
    from mathutils import Vector
    D=9; o.location=V(*centre)+d*D; o.rotation_euler=Vector(-d).to_track_quat('-Z','Y').to_euler(); cam.sensor_fit='VERTICAL'; cam.lens=cam.sensor_height*D/scale if False else 50; cam.sensor_height=36; cam.lens=36*D/scale
    right=V(-np.sin(a),np.cos(a),0); up=np.cross(right,-d)*1.
    def area(name,off,size,power,col):
        l=bpy.data.lights.new(name,'AREA'); l.shape='DISK'; l.size=size; l.energy=power; l.color=col; q=bpy.data.objects.new(name,l); p=V(*centre)+off; q.location=p; q.rotation_euler=Vector(-off).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(q)
    area('key',(-right*1.6+d*2.2+V(0,0,2.2)),1.6,170,(1,.94,.84)); area('fill',(right*2.6+d*1.8+V(0,0,.4)),2.6,55,(.85,.93,1)); area('rim',(right*1.7-d*2.2+V(0,0,1.8)),1.4,105,(1,.93,.80)); area('rim2',(-right*2.2-d*1.9+V(0,0,1.2)),1.2,45,(1,.95,.88))
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; bg=wd.node_tree.nodes['Background']; bg.inputs[0].default_value=(.90,.87,.82,1); lp=wd.node_tree.nodes.new('ShaderNodeLightPath'); mr=wd.node_tree.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.50; mr.inputs['To Max'].default_value=.10; wd.node_tree.links.new(lp.outputs['Is Glossy Ray'],mr.inputs['Value']); wd.node_tree.links.new(mr.outputs[0],bg.inputs[1])
    return sc
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
