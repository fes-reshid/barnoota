# studio.py pose=rest|wave|cheer|sit|leap|kid-sit|kid-up|kid-side|kid-leap items=a,b out=dir [h d px spp]
import os
from wear import *
q=dict(a.split('=') for a in sys.argv[1:]); pose=q['pose']; items=[i for i in q.get('items','').split(',') if i]; out=q['out']; h,d,px,spp=float(q.get('h',.006)),float(q.get('d',.35)),int(q.get('px',560)),int(q.get('spp',24)); clear()
import build; build.CAM=build.cam(-60,5) if pose in('sit','kid-side') or pose.endswith('leap') else build.cam(32,6)
kid=pose.startswith('kid-'); R=leap(kid) if pose.endswith('leap') else stand('up' if pose in('wave','cheer','kid-up') else 'down','up' if pose in('cheer','kid-up') else 'down','cheer' if pose in('cheer','kid-up') else 'happy',kid)
if kid: R.update(fluff=1.35,thick=1.7)
R['belly']=BELLY(); make(R,h,d,split=0 if pose=='wave' else None)
big=.23*kid      # room for the joey's bigger head and ears
if pose in('sit','kid-side') or pose.endswith('leap'): sc=setup(round(px*1.12),px,1.72+big,V(-.17,0,.790+big*.42) if 'leap' not in pose else V(-.115,0,.735+big*.42),-60,5,spp)
else: a=np.radians(32); sc=setup(round(px*.72),px,1.72+big,V(-np.sin(a)*.115,np.cos(a)*.115,.768+big*.42),32,6,spp)
if 'tall' in q: k=int(q['tall']); sc.render.resolution_y+=2*k; sc.camera.data.sensor_height*=(px+2*k)/px      # same scale, k more rows above and below
base=list(bpy.data.objects); body=[o for o in base if o.type in('MESH','CURVES')]
def shot(name): t=time.time(); sc.render.filepath=f'{out}/{name}.png'; bpy.ops.render.render(write_still=True); print('render',name,round(time.time()-t,1),flush=True)
fore=[o for o in body if o.name.startswith('fore')]
have=lambda n: os.path.exists(f'{out}/{n}.png')       # carry on where an earlier run stopped
if not have(pose): shot(pose)
if fore and not have(pose+'-arm'):
    for o in fore: o.visible_camera=False
    shot(pose+'-body')
    for o in body: o.visible_camera=o in fore
    shot(pose+'-arm')
    for o in body: o.visible_camera=True
white=mat('white',lambda t: t.nodes.new('ShaderNodeEmission')); c=sc.cycles
for it in items:
    if have(f'{pose}+{it}'): continue
    (WEAR[it](R,h,d) if it=='joey' else WEAR[it](R)); new=[o for o in bpy.data.objects if o not in base]; keep=[list(o.data.materials) for o in new]
    claws=[o for o in body if '-claw' in o.name] if it=='boots' else []
    for o in claws: o.hide_render=True
    for o in body: o.is_holdout=True
    for o in new:
        if o.name.startswith('lens'): o.hide_render=True
        for i in range(len(o.data.materials)): o.data.materials[i]=white
    c.samples,c.use_denoising=16,False; shot(f'{pose}+{it}.mask'); c.samples,c.use_denoising=spp,True
    for o in body: o.is_holdout=False
    for o,ms in zip(new,keep):
        o.hide_render=False
        for i,m in enumerate(ms): o.data.materials[i]=m
    im=bpy.data.images.load(f'{out}/{pose}+{it}.mask.png'); a=np.array(im.pixels[:]).reshape(im.size[1],im.size[0],4)[...,3]; ys,xs=np.where(a>.02); H,W=a.shape; pad=64; r=sc.render      # only draw the part that changes
    r.use_border,r.use_crop_to_border=True,False; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=[float(np.clip(v,0,1)) for v in((xs.min()-pad)/W,(xs.max()+pad)/W,(ys.min()-pad)/H,(ys.max()+pad)/H)]
    shot(f'{pose}+{it}'); r.use_border=False
    for o in claws: o.hide_render=False
    for o in new: bpy.data.objects.remove(o)
