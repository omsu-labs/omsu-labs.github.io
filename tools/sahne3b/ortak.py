import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise
H='./'; bpy.ops.wm.open_mainfile(filepath=H+'taban.blend'); S=bpy.context.scene; C=bpy.context.collection; D=bpy.data; random.seed(7)
ASIL={o.name:o for o in D.objects}
for o in ASIL.values(): o.hide_render=True
def lin(h):
    h=h.lstrip('#'); f=lambda c:c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def M(ad,col,r=.6,met=0,ss=0,puruz=0,olcek=60,leke=0,sheen=0,coat=0,em=0,emc=None):
    m=D.materials.new(ad); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; I=b.inputs
    I['Base Color'].default_value=lin(col); I['Roughness'].default_value=r; I['Metallic'].default_value=met
    if ss: I['Subsurface Weight'].default_value=ss; I['Subsurface Radius'].default_value=(.12,.06,.04); I['Subsurface Scale'].default_value=.6
    if coat: I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.12
    if sheen: I['Sheen Weight'].default_value=sheen; I['Sheen Roughness'].default_value=.35; I['Sheen Tint'].default_value=lin(col)
    if em: I['Emission Color'].default_value=lin(emc or col); I['Emission Strength'].default_value=em
    tc=t.nodes.new('ShaderNodeTexCoord')
    if puruz:
        n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=olcek; n.inputs['Detail'].default_value=6; t.links.new(tc.outputs['Object'],n.inputs['Vector'])
        u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=puruz; u.inputs['Distance'].default_value=.02; t.links.new(n.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],I['Normal'])
    if leke:
        n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=8; t.links.new(tc.outputs['Object'],n.inputs['Vector'])
        h=t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value=lin(col); mr=t.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7; mr.inputs['To Min'].default_value=1-leke; mr.inputs['To Max'].default_value=1+leke; t.links.new(n.outputs[0],mr.inputs[0]); t.links.new(mr.outputs[0],h.inputs['Value']); t.links.new(h.outputs[0],I['Base Color'])
    return m
def ver(o,m,duz=True):
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[duz]*len(o.data.polygons)); return o
def kutu(m,loc,dim,bev=.02,rot=(0,0,0),seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); ver(o,m,False)
    if bev: x=o.modifiers.new('b','BEVEL'); x.width=bev; x.segments=seg; o.data.polygons.foreach_set('use_smooth',[True]*6); o.modifiers.new('n','WEIGHTED_NORMAL')
    return o
def sil(m,p,q,r,v=20):
    p,q=Vector(p),Vector(q); d=q-p; bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d.length,location=(p+q)/2); o=bpy.context.object; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); ver(o,m); x=o.modifiers.new('e','EDGE_SPLIT'); x.split_angle=.8; return o
def disk(m,loc,r,h,bev=.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=160,radius=r,depth=h,location=loc); o=bpy.context.object; ver(o,m); x=o.modifiers.new('b','BEVEL'); x.width=bev; x.segments=4; x.limit_method='ANGLE'; o.modifiers.new('n','WEIGHTED_NORMAL'); return o
def boru(m,pts,r):
    c=D.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=5; s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    o=D.objects.new('t',c); C.objects.link(o); c.materials.append(m); return o
def isik(tip,loc,hedef,guc,col='#ffffff',boy=1,aci=40,yum=.5,boy2=None):
    l=D.lights.new('l',tip); l.energy=guc; l.color=lin(col)[:3]; o=D.objects.new('l',l); C.objects.link(o); o.location=loc; o.rotation_euler=(Vector(hedef)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if tip=='AREA': l.shape='RECTANGLE'; l.size=boy; l.size_y=boy2 or boy
    elif tip=='SPOT': l.spot_size=math.radians(aci); l.spot_blend=yum; l.shadow_soft_size=boy
    elif tip=='SUN': l.angle=math.radians(boy)
    else: l.shadow_soft_size=boy
    return o
def dunya(col,g):
    w=D.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=lin(col); w.node_tree.nodes['Background'].inputs[1].default_value=g; S.world=w
# --- Pati Yolu dekoru, yeni malzemeler
_pm={}
def pmal():
    if _pm: return _pm
    _pm.update(cim=M('p1','#3f9a56',.8,puruz=.5,olcek=70,leke=.12),cim2=M('p2','#6db95f',.8,puruz=.5,olcek=70,leke=.12),ahsap=M('p3','#9a6236',.55,puruz=.25,olcek=30,leke=.15),koyu=M('p4','#6b4226',.7,puruz=.4,olcek=30,leke=.1),yol=M('p5','#e8b05a',.7,puruz=.35,olcek=50,leke=.08),yol2=M('p6','#9a6231',.7),duvar=M('p7','#f3e3c4',.8,puruz=.45,olcek=26,leke=.05),cati=M('p8','#d9503a',.55,puruz=.3,olcek=40,leke=.16),kapi=M('p9','#8f5730',.55,puruz=.3,leke=.1),pencere=M('p10','#ffd27a',.4,em=3.2,emc='#ffb95a'),pembe=M('p11','#f590b0',.6),sari=M('p12','#f7cf4e',.6),beyaz=M('p13','#fbf7ee',.6),burun=M('p14','#e8788c',.35),biyik=M('p15','#fff4e4',.6),lastik=M('p16','#15181a',.7),metal=M('p17','#aeb6ba',.28,.95),siyah=M('p18','#23272a',.45,puruz=.1,olcek=120),lens=M('p19','#fff3da',.3,em=6,emc='#ffe7bd'),serit=M('p20','#ffb067',.4,em=2))
    k=M('kedi_','#ffffff',.72,ss=.12,puruz=.28,olcek=140,sheen=.35); t=k.node_tree; x=t.nodes.new('ShaderNodeTexImage'); x.image=D.images.load('./kedi.png'); g=t.nodes.new('ShaderNodeHueSaturation'); g.inputs['Saturation'].default_value=1.02; g.inputs['Value'].default_value=.86; t.links.new(x.outputs[0],g.inputs['Color']); t.links.new(g.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']); t.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value=lin('#ffd9a8'); _pm['kedi']=k; return _pm
def malzemele(o):
    P=pmal()
    for i,s in enumerate(o.data.materials):
        n=s.name.split('.')[0]
        if n in P: o.data.materials[i]=P[n]
def kopya(ad,ust,loc=None):
    a=ASIL[ad]; o=a.copy(); o.data=a.data.copy(); o.hide_render=False; C.objects.link(o); malzemele(o); o.parent=ust
    if loc is not None: o.location=loc
    return o
def agacYap(ust,x,y,s,z=.4):
    P=pmal(); sil(P['koyu'],(x,y,z),(x,y,z+.7*s),.075*s).parent=ust
    for m,c,r in((P['cim'],(0,0,.98),.44),(P['cim2'],(-.25,-.13,.8),.3),(P['cim'],(.27,-.02,.78),.29),(P['cim2'],(.07,-.2,1.18),.24)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=int(os.environ.get('AGAC',5)),radius=1); o=bpy.context.object; me=o.data
        for v in me.vertices:
            q=v.co*4.2+Vector((x*3,y*2,c[2]*5)); d=noise.cell(q*2.2)*.03+ .10*noise.noise(q*.45)+.055*abs(noise.noise(q*2.3)); v.co*=1+d
        ver(o,m); o.scale=(r*s,)*3; o.location=(x+c[0]*s,y+c[1]*s,z+c[2]*s); o.parent=ust
def pati(loc=(0,0,0),rz=0,s=1,bak=(0,0),podyum=None):
    E=D.objects.new('pati',None); C.objects.link(E)
    for ad in ASIL:
        if ad in('ev','pencereler','ufak','tahta') or ad.startswith('karo'): kopya(ad,E)
    kf=kopya('kedi_kafa',E); yz=kopya('kedi_yuz',E); kopya('kedi_govde',E); kopya('kedi_kuyruk',E)
    for o in(kf,yz): o.rotation_euler=(bak[1],0,bak[0])
    g=D.materials.new('goz'); g.use_nodes=True; b=g.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin('#1d0f08'); b.inputs['Roughness'].default_value=.06; b.inputs['Coat Weight'].default_value=1; ak=M('ak','#ffffff',.3,em=1.4)
    for q in(-1,1):
        B=D.objects.new('g',None); C.objects.link(B); B.parent=kf; B.location=(q*.238,-.468,-.035); B.rotation_euler=(0,0,q*.40)
        for mm,sc,p in((g,(.128,.08,.16),(0,0,0)),(ak,(.036,.012,.04),(.036,-.074,.06)),(ak,(.017,.01,.019),(-.044,-.072,-.058))):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1); e=bpy.context.object; ver(e,mm); e.scale=sc; e.location=p; e.parent=B
    for a in((-.95,1.75,1.25),(.1,2.0,1.0),(.95,1.75,1.5),(-1.9,1.35,.75)): agacYap(E,*a)
    if podyum: disk(podyum,(0,0,.2),2.75,.4,.06).parent=E
    # çim: yalnız dekorun çevresinde kısa tüy
    E.location=loc; E.rotation_euler=(0,0,rz); E.scale=(s,)*3; return E
def ortu(ad,m,loc,kutular,R=3.4,ust=3.1,n=84,kare=70,zemin=0,rz=0):
    yol=H+ad+'.blend'
    if os.path.exists(yol):
        with D.libraries.load(yol) as (a,b): b.meshes=[ad]
        me=b.meshes[0]; me.transform(Matrix.Translation((*loc,zemin))); return _ortu(me,m)
    cs=[]
    for l,d in kutular+[((0,0,-.05),(14,14,.1))]:
        o=kutu(m,(loc[0]+l[0],loc[1]+l[1],zemin+l[2]),d,.06); bpy.context.view_layer.objects.active=o; o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=.025; o.collision.cloth_friction=40; cs.append(o)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=n,y_subdivisions=n,size=2*R,location=(loc[0],loc[1],zemin+ust),rotation=(0,0,.35)); o=bpy.context.object
    c=o.modifiers.new('cl','CLOTH'); s=c.settings; s.quality=7; s.mass=.35; s.tension_stiffness=20; s.compression_stiffness=20; s.shear_stiffness=8; s.bending_stiffness=.9; s.air_damping=1.4; c.collision_settings.use_self_collision=True; c.collision_settings.self_distance_min=.02; c.collision_settings.distance_min=.02; c.point_cache.frame_end=kare
    for f in range(1,kare+1): S.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); me=D.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); D.objects.remove(o); [D.objects.remove(x) for x in cs]; me.name=ad; me.transform(Matrix.Translation((-loc[0],-loc[1],-zemin))); D.libraries.write(yol,{me}); me.transform(Matrix.Translation((*loc,zemin))); S.frame_set(1); return _ortu(me,m)
def _ortu(me,m):
    o=D.objects.new('ortu2',me); C.objects.link(o); ver(o,m); x=o.modifiers.new('s','SMOOTH'); x.iterations=3; x=o.modifiers.new('u','SUBSURF'); x.levels=x.render_levels=1; x=o.modifiers.new('k','SOLIDIFY'); x.thickness=.012; return o
def kadife(ad,col,r=.8,sheen=1): return M(ad,col,r,sheen=sheen,puruz=.12,olcek=220)
def cek(cikti,kam,hedef,odak,W,Hh,sp=96,fst=None,netlik=None,kaydir=(0,0),poz=0,gor='AgX - Medium High Contrast'):
    c=D.cameras.new('k'); o=D.objects.new('k',c); C.objects.link(o); o.location=kam; o.rotation_euler=(Vector(hedef)-Vector(kam)).to_track_quat('-Z','Y').to_euler(); c.sensor_fit='HORIZONTAL' if W>=Hh else 'VERTICAL'; c.sensor_width=c.sensor_height=36; c.lens=odak; c.shift_x,c.shift_y=kaydir
    if fst: c.dof.use_dof=True; c.dof.aperture_fstop=fst; c.dof.focus_distance=netlik or (Vector(hedef)-Vector(kam)).length
    S.camera=o; R=S.render; R.engine='CYCLES'; R.resolution_x,R.resolution_y=W,Hh; R.resolution_percentage=int(os.environ.get('YUZDE',100)); y=S.cycles; y.samples=int(os.environ.get('SP',sp)); y.use_denoising=True; y.denoiser='OPENIMAGEDENOISE'; y.max_bounces=4; y.use_adaptive_sampling=True; y.adaptive_threshold=.05; y.sample_clamp_indirect=6; y.caustics_reflective=y.caustics_refractive=False
    S.view_settings.view_transform='AgX'; S.view_settings.look=gor; S.view_settings.exposure=poz; R.image_settings.file_format='PNG'; R.filepath=H+cikti; bpy.ops.render.render(write_still=True); print('CEKTI',cikti)
