# GUN=.. python3 pisir.py S|D|zemin|oran  -> doğrusal exr + görünen png
import sys; is_=sys.argv[1]; sys.argv=['x']
from depo import *
import numpy as np, time
gk='g' if gun else 'n'; SPP=int(os.environ.get('SP',16)); OL=float(os.environ.get('OL',1))
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=4; c.sample_clamp_indirect=6; c.caustics_reflective=c.caustics_refractive=False; c.use_adaptive_sampling=False
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=POZ; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_depth='16'
for o in grup:
    if o['atlas'] in('S','D'): o.hide_render=True
with D.libraries.load(H+'dus.blend') as (a,b): b.objects=[n for n in a.objects if n.startswith('Y_')]
Y=[]
for o in b.objects:
    C.objects.link(o); Y.append(o)
    for i,m in enumerate(o.data.materials):
        k=m.name if m.name in D.materials and D.materials[m.name].library is None and not m.name.endswith('_y') else m.name
        t=[x for x in D.materials if x.name==k.rsplit('.',1)[0] and x is not m] if '.' in k else []
        if t: o.data.materials[i]=t[0]
_t=D.materials['kedi_'].node_tree; _u=_t.nodes.new('ShaderNodeUVMap'); _u.uv_map='eski'; [_t.links.new(_u.outputs[0],n.inputs['Vector']) for n in _t.nodes if n.type=='TEX_IMAGE']
for o in Y:
    if 'uv' in o.data.uv_layers: o.data.uv_layers.active=o.data.uv_layers['uv']; o.data.uv_layers['uv'].active_render=True
if dik:   # telefon yerleşimi: hafif modeller geniş yerleşimde durur, burada asıl nesneler kullanılır
    for o in Y: o.hide_render=True
    for o in grup: o.hide_render=False
print('MALZEME',sorted({m.name for o in Y for m in o.data.materials}))
def kamera(k,h): 
    q=D.cameras.new('k'); o=D.objects.new('k',q); C.objects.link(o); o.location=k; o.rotation_euler=(Vector(h)-Vector(k)).to_track_quat('-Z','Y').to_euler(); S.camera=o; return o
def ust(cx,cy,g,d,W,Hh,yol):   # tepeden dik bakış
    o=kamera((cx,cy,30),(cx,cy,0)); o.rotation_euler=(0,0,0); o.data.type='ORTHO'; o.data.ortho_scale=max(g,d); o.data.clip_end=100; S.render.resolution_x,S.render.resolution_y=W,Hh; S.render.resolution_percentage=100; S.render.filepath=yol; bpy.ops.render.render(write_still=True)
t0=time.time(); kp='d' if dik else 'l'
if is_=='zemin':
    for o in D.objects:
        if o.type in('MESH','CURVE') and not o.get('zemin') and o.get('atlas')!='zemin': o.visible_camera=False
    if dik: ust(0,4,22,28,round(1760*OL),round(2240*OL),H+f'zem-{kp}{gk}.png')
    else: ust(4.5,4,40,30,round(4096*OL),round(3072*OL),H+f'zem-{kp}{gk}.png')
    c.samples=48; ust(5,40,200,130,1024,round(1024*.65),H+f'uzak-{kp}{gk}.png')
elif is_=='oran':
    ks=[o for o in Y if o['ad'].startswith(('kedi','goz'))]; E=PE.location
    for k in(1,0):
        for o in ks: o.visible_camera=False; o.hide_render=not k
        o=kamera((E.x,E.y,30),(E.x,E.y,0)); o.rotation_euler=(0,0,rA); o.data.type='ORTHO'; o.data.ortho_scale=6; o.data.clip_end=100; S.view_settings.view_transform='Raw'; S.view_settings.look='None'; S.view_settings.exposure=0; S.render.image_settings.file_format='OPEN_EXR'; S.render.resolution_x=S.render.resolution_y=512; c.samples=64; S.render.filepath=H+f'oran-{gk}{k}.exr'; bpy.ops.render.render(write_still=True)
else:
    k,h,_=DUR[1] if is_=='S' else ((4,-20,14),(6,2,0),0); kamera(k,h); S.render.bake.view_from='ACTIVE_CAMERA'
    N=round((4096 if is_=='S' else 3072)*OL); im=D.images.new('p',N,N,float_buffer=True,alpha=False); l=[o for o in Y if o['atlas']==is_]; ml={m for o in l for m in o.data.materials}
    for m in ml: n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n
    def birles(ls):
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ls]; bpy.context.view_layer.objects.active=ls[0]; bpy.ops.object.join(); return [ls[0]]
    def pis(ls,temiz):
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ls]; bpy.context.view_layer.objects.active=ls[0]; bpy.ops.object.bake(type='COMBINED',margin=int(6*OL)+2,use_clear=temiz)
    if is_=='S':   # kedi gölgesi ayrı tutulur: dekor kedisiz pişer
        ks=[o for o in l if o['ad'].startswith(('kedi','goz'))]; ot=[o for o in l if o not in ks]
        ks=birles(ks); ot=birles(ot)
        for o in ks: o.hide_render=True
        pis(ot,True)
        for o in ks: o.hide_render=False
        pis(ks,False)
    else: pis(birles(l),True)
    im.save_render(H+f'at-{is_}{gk}.png',scene=S)
print('BITTI',is_,gk,round(time.time()-t0))
