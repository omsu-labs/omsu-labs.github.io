# Canlı sahnenin modelleri -> sahne.glb. python3 model.py [hizli]
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix
H=os.path.dirname(os.path.abspath(__file__)); HIZ='hizli' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True); C=bpy.context.collection; S=bpy.context.scene; random.seed(4)
def lin(h):
    h=h.lstrip('#'); f=lambda c:c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
MT={}
def mat(n,col='#ffffff',r=.6,m=0,tex=None):
    if n in MT: return MT[n]
    M=bpy.data.materials.new(n); M.use_nodes=True; t=M.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if tex: x=t.nodes.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(f'{H}/{tex}'); t.links.new(x.outputs[0],b.inputs['Base Color'])
    MT[n]=M; return M
def bit(o,M,bev=0,seg=2,duz=True):
    o.data.materials.clear(); o.data.materials.append(M)
    if bev: x=o.modifiers.new('b','BEVEL'); x.width=bev; x.segments=seg; x.limit_method='ANGLE'
    o.data.polygons.foreach_set('use_smooth',[duz]*len(o.data.polygons))
    if bev: o.modifiers.new('n','WEIGHTED_NORMAL')
    return o
def box(M,loc,dim,bev=.02,rot=(0,0,0),seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return bit(o,M,bev,seg)
def cyl(M,loc,r,h,bev=.0,rot=(0,0,0),v=24,r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc,rotation=rot); o=bpy.context.object; bit(o,M,bev)
    if not bev: x=o.modifiers.new('e','EDGE_SPLIT'); x.split_angle=math.radians(50)
    return o
def ball(M,loc,r,sc=(1,1,1),s=20,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=s,ring_count=s//2,radius=r,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc; return bit(o,M)
def silindir(M,p,q,r,v=8):
    p,q=Vector(p),Vector(q); d=q-p; o=cyl(M,(p+q)/2,r,d.length,0,v=v); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def tube(M,pts,rs,cyc=False,res=6,bres=4):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=bres; c.resolution_u=res; c.use_fill_caps=True; s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for i,(p,q) in enumerate(zip(s.bezier_points,pts)): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'; p.radius=rs if isinstance(rs,(int,float)) else rs[i]
    o=bpy.data.objects.new('t',c); C.objects.link(o); c.materials.append(M); return o
def birlestir(ad,os_,ust=(0,0,0)):
    dg=bpy.context.evaluated_depsgraph_get(); yeni=[]
    for o in os_:
        m=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); m.transform(o.matrix_world); n=bpy.data.objects.new('x',m); C.objects.link(n); yeni.append(n)
    for o in os_: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [n.select_set(True) for n in yeni]; bpy.context.view_layer.objects.active=yeni[0]
    if len(yeni)>1: bpy.ops.object.join()
    o=bpy.context.object; o.name=ad; o.data.name=ad; o.data.transform(Matrix.Translation(-Vector(ust))); o.location=ust; return o
G=lambda f:(lambda once:(f(),[o for o in list(bpy.data.objects) if o not in once])[1])(set(bpy.data.objects))
def grup(ad,f,ust=(0,0,0)):
    y=G(f); bpy.context.view_layer.update(); return birlestir(ad,y,ust)

metal=mat('metal','#b9c2c5',.32,.9); siyah=mat('siyah','#1b2023',.5); lastik=mat('lastik','#0e1112',.7)
cim=mat('cim','#46b06b',.6); cim2=mat('cim2','#62c582',.6); ahsap=mat('ahsap','#a8703f',.6); koyu=mat('koyu','#7a4c28',.65); yol=mat('yol','#f2bd66',.6); yol2=mat('yol2','#a86f35',.65)
duvar=mat('duvar','#fff0d2',.75); cati=mat('cati','#f4644f',.55); kapi=mat('kapi','#a8683a',.55); pen=mat('pencere','#ffd98a',.35); pembe=mat('pembe','#ff8fb1',.55); sari=mat('sari','#ffd84d',.5); beyaz=mat('beyaz','#ffffff',.6)
ZT=.62; T=.78   # tahta üstü ve karo boyu
# ---- podyum ----
def podyum():
    cyl(mat('podyum','#22343b',.35),(0,0,.2),2.75,.4,.05,v=96); 
grup('podyum',podyum)
def serit(): cyl(mat('serit','#ffb067',.4),(0,0,.07),2.765,.03,0,v=96)
grup('serit',serit)
def tahta():
    box(ahsap,(0,0,.5),(3.5,2.72,.22),.08,seg=4)
    for x in(-1.6,1.6):
        for y in(-1.21,1.21): ball(yol2,(x,y,.61),.045,(1,1,.5),12)
grup('tahta',tahta)
def karo(ix,iy,tur):
    x,y=(ix-1.5)*T,(iy-1)*T
    def f():
        box(cim if (ix+iy)%2 else cim2,(x,y,ZT+.02),(.73,.73,.16),.055,seg=3); z=ZT+.1
        if tur=='s':
            box(yol,(x,y,z+.02),(.75,.36,.1),.025); [box(yol2,(x+k,y,z+.072),(.018,.31,.004),0) for k in(-.25,0,.25)]
        if tur=='c':
            bm=bmesh.new(); m=14; ri,ro=T/2-.18,T/2+.18; R=[]; cx,cy=x-T/2,y-T/2
            for q in range(m+1):
                t=q/m*math.pi/2; c,s=math.cos(t),math.sin(t); R.append([bm.verts.new((cx+r*s,cy+r*c,z+h)) for r,h in((ri,-.03),(ro,-.03),(ro,.07),(ri,.07))])
            for a,b in zip(R,R[1:]):
                for i in range(4): bm.faces.new((a[i],a[(i+1)%4],b[(i+1)%4],b[i]))
            bm.faces.new(R[0][::-1]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('k'); bm.to_mesh(me); o=bpy.data.objects.new('k',me); C.objects.link(o); bit(o,yol,.022)
            for t in(22,45,68):
                t=math.radians(t); r=T/2; box(yol2,(cx+r*math.sin(t),cy+r*math.cos(t),z+.072),(.018,.31,.004),0,(0,0,-t))
        if not tur:
            for _ in range(5):
                a,b=random.uniform(-.27,.27),random.uniform(-.27,.27); c=random.choice([beyaz,pembe,sari])
                for k in range(5): ball(c,(x+a+.03*math.cos(k*1.2566),y+b+.03*math.sin(k*1.2566),z+.02),.021,(1,1,.6),6)
                ball(sari if c!=sari else beyaz,(x+a,y+b,z+.03),.017,s=6)
    # c: -x ve -y açık (dönüş 0)
    grup(f'karo_{ix}_{iy}_{tur or "o"}',f,(x,y,ZT))
D={(0,1):'s',(1,1):'c',(1,0):'c',(2,0):'c',(2,1):'c',(3,1):'s'}
for iy in range(3):
    for ix in range(4): karo(ix,iy,D.get((ix,iy)))
# ---- ev ----
EX,EY=2.02,.12
def ev():
    z0=.4; cyl(duvar,(EX,EY,z0+.5),.56,1.0,.05,v=40,r2=.5); 
    for k in range(7):
        z=z0+.98+k*.128; r=.80-k*.108; cyl(cati,(EX,EY,z),r,.15,0,v=32,r2=max(r-.11,.01)); m=max(5,round(r*2*math.pi/.2))
        for j in range(m):
            a=(j+(k%2)*.5)/m*2*math.pi; ball(cati,(EX+math.cos(a)*r*.985,EY+math.sin(a)*r*.985,z-.05),.108,(1,1,.72),10)
    ball(sari,(EX,EY,z0+1.93),.075,s=14); box(duvar,(EX+.36,EY+.12,z0+1.52),(.17,.17,.42),.02); box(kapi,(EX+.36,EY+.12,z0+1.74),(.21,.21,.05),.015)
    a=math.radians(-118); n=Vector((math.cos(a),math.sin(a),0)); 
    def on(b,h,r=.545): b=math.radians(b); return (EX+math.cos(b)*r,EY+math.sin(b)*r,z0+h)
    box(kapi,on(-118,.29,.53),(.32,.09,.56),.045,(0,0,math.radians(-28)),4); ball(sari,on(-109,.28,.59),.026,s=10)
    box(koyu,(EX+math.cos(a)*.62,EY+math.sin(a)*.62,z0+.02),(.44,.24,.06),.02,(0,0,math.radians(-28)))
    for b in(-72,-160): ball(kapi,on(b,.62,.505),.15,(1,1,1),18); 
grup('ev',ev,(EX,EY,0))
def pencere():
    for b in(-72,-160):
        b=math.radians(b); ball(pen,(EX+math.cos(b)*.555,EY+math.sin(b)*.555,1.02),.115,s=16)
grup('pencereler',pencere)
def agac(x,y,s,z=.4):
    cyl(koyu,(x,y,z+.3*s),.085*s,.62*s,0,v=12,r2=.065*s); ball(cim,(x,y,z+.98*s),.44*s,s=22); ball(cim2,(x-.25*s,y-.13*s,z+.8*s),.3*s,s=18); ball(cim,(x+.27*s,y-.02,z+.78*s),.29*s,s=18); ball(cim2,(x+.07*s,y-.2*s,z+1.18*s),.24*s,s=16)
def agaclar(): agac(-.95,1.75,1.25); agac(.1,2.0,1.0); agac(.95,1.75,1.5); agac(-1.9,1.35,.75)
grup('agaclar',agaclar)
def ufak():
    for x,y,s in((-1.25,-1.78,1.15),(-.88,-1.95,.8),(1.95,-1.1,1.1),(2.2,-.92,.7)):
        cyl(duvar,(x,y,.4+.1*s),.07*s,.24*s,0,v=14,r2=.055*s); ball(cati,(x,y,.4+.2*s),.18*s,(1,1,.72),18)
        for a,b,c in((-.09,-.12,.27),(.1,-.1,.27),(0,-.03,.325),(.02,-.165,.215)): ball(beyaz,(x+a*s,y+b*s,.4+c*s),.032*s,s=8)
    for i in range(26):
        a=random.uniform(3.4,6.0); r=random.uniform(2.05,2.55); x,y=math.cos(a)*r,math.sin(a)*r
        for k in range(3): o=cyl(cim,(x+(k-1)*.035,y,.45),.018,.13+random.random()*.05,0,(0,(k-1)*.35,0),v=5,r2=.001)
grup('ufak',ufak)
# ---- Pofuduk ----
def ell(bm,c,r,rot=None,s=28):
    v=bmesh.ops.create_uvsphere(bm,u_segments=s,v_segments=s//2,radius=1)['verts']; M=Matrix.Translation(c)@(rot or Matrix())@Matrix.Diagonal((*r,1)); bmesh.ops.transform(bm,matrix=M,verts=v)
def kon(bm,p,q,r0,r1,ez=1):
    p,q=Vector(p),Vector(q); v=bmesh.ops.create_cone(bm,cap_ends=True,segments=20,radius1=r0,radius2=r1,depth=(q-p).length)['verts']; M=Matrix.Translation((p+q)/2)@(q-p).to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((1,ez,1,1)); bmesh.ops.transform(bm,matrix=M,verts=v)
def kaynak(ad,bm,M,vox,it,dec,ust,uv):
    me=bpy.data.meshes.new(ad); bm.to_mesh(me); o=bpy.data.objects.new(ad,me); C.objects.link(o)
    x=o.modifiers.new('r','REMESH'); x.mode='VOXEL'; x.voxel_size=vox; x=o.modifiers.new('s','SMOOTH'); x.iterations=it; x.factor=.5; x=o.modifiers.new('d','DECIMATE'); x.ratio=dec
    dg=bpy.context.evaluated_depsgraph_get(); n=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); n.name=ad; o=bpy.data.objects.new(ad,n); C.objects.link(o); bit(o,M)
    l=n.uv_layers.new(name='UVMap'); 
    for lp in n.loops: l.data[lp.index].uv=uv(n.vertices[lp.vertex_index].co)
    o.location=ust; return o
kediM=mat('kedi',r=.62,tex=None); K0=Vector((-2.05,-.1,.4)); KS=1.0   # ayak noktası
# kafa merkezi yerelde (0,0,0), yarıçap .62
bm=bmesh.new(); ell(bm,(0,0,0),(.66,.56,.58),s=40)
for q in(-1,1):
    [ell(bm,(q*(.36+.21*t),.03,.30+.62*t),(.235*(1-t)**.8+.02,.135*(1-t)**.7+.02,.11),None,14) for t in [i/9 for i in range(10)]]
    for i,(z,l) in enumerate(((-.12,.12),(-.24,.13),(-.35,.11))): kon(bm,(q*(.55-i*.055),-.02,z+.02),(q*(.70+l*.35-i*.085),-.03,z-.055),.085,.004,.8)
kafa=kaynak('kedi_kafa',bm,kediM,.022 if not HIZ else .04,5,.42,K0+Vector((0,-.02,1.16)),lambda c:((.5+c.x/.62*.345)*.5,.5+c.z/.62*.345+.0))
bm=bmesh.new(); ell(bm,(0,0,.36),(.33,.29,.36)); ell(bm,(0,0,.24),(.36,.31,.24))
for q in(-1,1):
    ell(bm,(q*.17,-.12,.07),(.145,.21,.09)); ell(bm,(q*.30,-.10,.36),(.095,.12,.20),Matrix.Rotation(q*.35,4,'Y'))
govde=kaynak('kedi_govde',bm,kediM,.018 if not HIZ else .03,4,.4,K0,lambda c:(.5+(.5+c.x*.8)*.5,.12+c.z*.95))
ku=tube(kediM,[(.16,.22,.12),(.42,.42,.16),(.60,.40,.40),(.56,.36,.68),(.62,.34,.84)],[.075,.08,.08,.075,.05]); ku.location=K0
dg=bpy.context.evaluated_depsgraph_get(); n=bpy.data.meshes.new_from_object(ku.evaluated_get(dg)); bpy.data.objects.remove(ku); n.transform(Matrix.Translation((-.16,-.22,-.12)))
kuy=bpy.data.objects.new('kedi_kuyruk',n); C.objects.link(kuy); kuy.location=K0+Vector((.16,.22,.12)); bit(kuy,kediM)
l=n.uv_layers[0] if n.uv_layers else n.uv_layers.new(name='UVMap'); 
for lp in n.loops: l.data[lp.index].uv=(.54,.06)
def burun(): 
    bm=bmesh.new(); ell(bm,(0,-.005,0),(.05,.032,.036)); me=bpy.data.meshes.new('b'); bm.to_mesh(me); o=bpy.data.objects.new('b',me); C.objects.link(o); bit(o,mat('burun','#f2788f',.35)); o.location=kafa.location+Vector((0,-.548,-.115))
    for q in(-1,1):
        for z,dz,l in((-.14,.02,.42),(-.20,-.03,.42),(-.26,-.09,.38)): tube(mat('biyik','#fff4e4',.6),[kafa.location+Vector(v) for v in((q*.30,-.50,z),(q*.50,-.47,z+dz*.5),(q*(.30+l),-.36,z+dz))],[.006,.005,.002],res=4,bres=1)
grup('kedi_yuz',burun,tuple(kafa.location))
# ---- örtülü oyun ----
OX,OY=5.7,.5; CS=[]
def cs(o): o.modifiers.clear(); o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=.03; o.collision.cloth_friction=70; CS.append(o)
g=mat('gizli')
cs(box(g,(OX,OY+.12,1.45),(1.5,1.15,2.9),0)); cs(box(g,(OX,OY-.5,1.22),(1.56,.8,.24),0,(.18,0,0))); cs(box(g,(OX,OY-.42,2.74),(1.5,.5,.42),0)); cs(ball(g,(OX-.34,OY-.72,1.44),.085,s=14)); cs(box(g,(OX,OY,-.05),(12,12,.1),0))
RN=34 if HIZ else 50; bm=bmesh.new(); hal=[[bm.verts.new((0,0,0))]]
for k in range(1,RN+1): hal.append([bm.verts.new((3.62*k/RN*math.cos(a/(6*k)*2*math.pi),3.62*k/RN*math.sin(a/(6*k)*2*math.pi),0)) for a in range(6*k)])
for k in range(1,RN+1):
    ic,di=hal[k-1],hal[k]; n0,n1=len(ic),len(di)
    for q in range(6):
        for m in range(k):
            a=di[(q*k+m)%n1]; b=di[(q*k+m+1)%n1]; c=ic[(q*(k-1)+m)%n0]; bm.faces.new((a,b,c))
            if m<k-1: bm.faces.new((b,ic[(q*(k-1)+m+1)%n0],c))
me=bpy.data.meshes.new('ortu'); bm.to_mesh(me); ort=bpy.data.objects.new('ortu',me); C.objects.link(ort); ort.location=(OX,OY-.05,3.02); bpy.context.view_layer.objects.active=ort
cl=ort.modifiers.new('cloth','CLOTH'); s=cl.settings; s.quality=8; s.mass=.4; s.tension_stiffness=22; s.compression_stiffness=22; s.shear_stiffness=9; s.bending_stiffness=.6; s.air_damping=1.2; cs2=cl.collision_settings; cs2.use_self_collision=True; cs2.self_distance_min=.02; cs2.distance_min=.018; SON=60 if HIZ else 95; cl.point_cache.frame_end=SON
for f in range(1,SON+1): S.frame_set(f)
dg=bpy.context.evaluated_depsgraph_get(); n=bpy.data.meshes.new_from_object(ort.evaluated_get(dg)); n.transform(ort.matrix_world); n.transform(Matrix.Translation((-OX,-OY,0))); bpy.data.objects.remove(ort); [bpy.data.objects.remove(o) for o in CS]
ort=bpy.data.objects.new('ortu',n); C.objects.link(ort); ort.location=(OX,OY,.0); bit(ort,mat('ortu','#ef5d8c',.6)); x=ort.modifiers.new('s','SMOOTH'); x.iterations=2; x.factor=.4
grup('ortu_podyum',lambda:cyl(MT['podyum'],(OX,OY,-.02),2.1,.1,.03,v=80))
# ---- film kamerası (yerel: ayak ortası 0,0; -Y'ye bakar) ----
def kam():
    z=1.72; [silindir(siyah,(0,0,1.36),(math.cos(a)*.62,math.sin(a)*.62,.03),.028,10) for a in(math.pi/2,math.pi*7/6,math.pi*11/6)]; [ball(lastik,(math.cos(a)*.62,math.sin(a)*.62,.04),.05,s=10) for a in(math.pi/2,math.pi*7/6,math.pi*11/6)]
    cyl(siyah,(0,0,1.40),.11,.14,.02); cyl(metal,(0,0,1.48),.14,.04,.01); silindir(siyah,(.12,.1,1.46),(.34,.75,1.28),.02); cyl(lastik,(.355,.8,1.266),.03,.16,.01,(1.86,.0,-.3),v=14)
def kelle():
    gv=mat('kamera','#3d6570',.42); box(gv,(0,.02,1.74),(.34,.78,.42),.035,seg=3); box(gv,(0,-.03,1.97),(.2,.5,.06),.02); [silindir(siyah,(0,y,1.98),(0,y,2.12),.016) for y in(-.2,.14)]; silindir(siyah,(0,-.26,2.12),(0,.2,2.12),.024)
    for y,r in((-.09,.285),(.36,.235)): cyl(gv,(.0,y+.02,2.36),r,.15,.02,(0,math.pi/2,0),v=40); cyl(metal,(.08,y+.02,2.36),r*.3,.02,.004,(0,math.pi/2,0),v=20); [cyl(siyah,(.078,y+.02+math.cos(a)*r*.62,2.36+math.sin(a)*r*.62),r*.17,.01,0,(0,math.pi/2,0),v=14) for a in(0,2.09,4.19)]
    cyl(siyah,(0,-.5,1.76),.13,.3,.012,(math.pi/2,0,0),v=36); cyl(metal,(0,-.47,1.76),.137,.03,.003,(math.pi/2,0,0),v=36); cyl(MT['pembe'],(0,-.56,1.76),.134,.014,.002,(math.pi/2,0,0),v=36)
    for a in(0,1):
        for q in(-1,1): box(siyah,(q*.235,-.74,1.76) if a else (0,-.74,1.76+q*.18),(.02,.2,.38) if a else (.49,.2,.02),.004)
    box(siyah,(0,-.86,2.02),(.49,.24,.014),.003,(.45,0,0)); cyl(mat('mercek','#20323c',.08),(0,-.655,1.76),.118,.012,0,(math.pi/2,0,0),v=32)
    box(siyah,(-.36,.12,1.88),(.05,.52,.34),.02,(0,0,-.12)); silindir(siyah,(-.16,.12,1.8),(-.34,.12,1.86),.018); ball(mat('kirmizi','#ff3b30',.4),(-.06,.415,1.86),.018,s=10); cyl(lastik,(-.08,.46,1.86),.055,.16,.015,(math.pi/2,0,0),v=18)
grup('kamera_ayak',kam); grup('kamera_kelle',kelle,(0,0,1.48))
def ekran():
    bpy.ops.mesh.primitive_plane_add(size=1,location=(-.386,.12,1.88),rotation=(math.pi/2,0,-math.pi/2-.12)); o=bpy.context.object; o.scale=(.46,.28,1); bit(o,mat('ekran','#ffffff',.4)); 
grup('kamera_ekran',ekran,(0,0,1.48))
# ---- taşıma kasaları (yerel) ----
def kasa(z0,g,d,h,x=0,rz=0):
    gv=mat('kasa','#1f4450',.5); R=Matrix.Rotation(rz,4,'Z'); f=lambda a,b,c:tuple(R@Vector((a,b,c))+Vector((x,0,z0))); r=(0,0,rz)
    box(gv,f(0,0,h/2),(g,d,h),.02,r); [box(metal,f(0,0,z),(g+.03,d+.03,.045),.008,r) for z in(.03,h*.64,h-.03)]
    for a in(-1,1):
        for b in(-1,1): box(metal,f(a*g/2,b*d/2,h/2),(.06,.06,h),.01,r); ball(metal,f(a*g/2,b*d/2,h),.055,s=12)
        box(siyah,f(a*g*.27,-d/2-.018,h*.64),(.15,.03,.12),.01,r); box(lastik,f(a*(g/2+.03),0,h*.4),(.04,.3,.06),.015,r)
def kasalar():
    kasa(.12,1.7,1.0,.95); kasa(1.1,1.1,.8,.66,-.18,.12); [cyl(lastik,(a*.65,b*.33,.06),.06,.07,.01,(0,math.pi/2,0),v=16) for a in(-1,1) for b in(-1,1)]
    c=bpy.data.curves.new('y','FONT'); c.body='OMSU LABS'; c.size=.235; c.align_x='CENTER'; c.align_y='CENTER'; c.extrude=.002; c.resolution_u=3; c.font=bpy.data.fonts.load(f'{H}/../kasa.ttf'); o=bpy.data.objects.new('y',c); C.objects.link(o); o.location=(0,-.527,.12+.30); o.rotation_euler=(math.pi/2,0,0); c.materials.append(mat('boya','#f3efe6',.7))
grup('kasalar',kasalar)
# ---- lamba (yerel: askı noktası 0; kelle ekseni -Z) ve kiriş ----
def kol(): cyl(siyah,(0,0,-.09),.05,.2,.01,v=16); box(siyah,(0,0,-.2),(.62,.07,.05),.012); [box(siyah,(q*.3,0,-.38),(.03,.07,.4),.01) for q in(-1,1)]
grup('lamba_kol',kol)
def lk():
    cyl(siyah,(0,0,.02),.225,.5,.03,v=36); [cyl(siyah,(0,0,.10+i*.06),.238,.022,.004,v=36) for i in range(4)]; cyl(siyah,(0,0,.32),.16,.16,.05,v=30); cyl(siyah,(0,0,-.29),.255,.14,.015,v=36); [cyl(metal,(q*.27,0,0),.05,.08,.01,(0,math.pi/2,0),v=16) for q in(-1,1)]
    for q in(-1,1): box(siyah,(q*.31,0,-.45),(.014,.38,.3),.003,(0,q*-.42,0)); box(siyah,(0,q*.31,-.45),(.38,.014,.3),.003,(q*.42,0,0))
grup('lamba_kelle',lk)
def camf(): cyl(mat('lens','#ffffff',.3),(0,0,-.345),.215,.02,0,v=32)
grup('lamba_cam',camf)
def kiris():
    w=9; n=int(w*2/.5)
    for y,z in((-.21,-.18),(.21,-.18),(0,.2)): silindir(metal,(-w,y,z),(w,y,z),.038,10)
    for i in range(n):
        x0=-w+i*.5; x1=x0+.5
        for a,b in(((-.21,-.18),(0,.2)),((.21,-.18),(0,.2)),((-.21,-.18),(.21,-.18))):
            if i%2: a,b=b,a
            silindir(metal,(x0,*a),(x1,*b),.017,5)
grup('kiris',kiris)
# ---- AO: köşe rengine pişir ----
obs=[o for o in bpy.data.objects if o.type=='MESH']; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
for o in obs:
    if o.modifiers: m=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=m
W=bpy.data.worlds.new('w'); S.world=W; W.light_settings.distance=.9; S.render.engine='CYCLES'; S.cycles.samples=8 if HIZ else 48; S.render.bake.target='VERTEX_COLORS'
yerel={'kamera_ayak','kamera_kelle','kamera_ekran','kasalar','lamba_kol','lamba_kelle','lamba_cam','kiris'}
for i,o in enumerate(obs):
    if o.name in yerel: o.location.x+=40+['kamera_ayak','kasalar','lamba_kol','lamba_kelle','kiris'].index({'kamera_kelle':'kamera_ayak','kamera_ekran':'kamera_ayak','lamba_cam':'lamba_kelle'}.get(o.name,o.name))*30
z=bpy.data.meshes.new('z'); z.from_pydata([(-60,-60,0),(260,-60,0),(260,60,0),(-60,60,0)],[],[(0,1,2,3)]); zo=bpy.data.objects.new('z',z); C.objects.link(zo)
bpy.ops.object.select_all(action='DESELECT')
for o in obs: a=o.data.color_attributes.new('AO','BYTE_COLOR','POINT'); o.data.color_attributes.active_color=a; o.data.color_attributes.render_color_index=0; o.select_set(True)
bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.bake(type='AO')
bpy.data.objects.remove(zo)
for o in obs:
    if o.name in yerel: o.location.x-=40+['kamera_ayak','kasalar','lamba_kol','lamba_kelle','kiris'].index({'kamera_kelle':'kamera_ayak','kamera_ekran':'kamera_ayak','lamba_cam':'lamba_kelle'}.get(o.name,o.name))*30

import numpy as np
for o in obs:
    a=o.data.color_attributes['AO']; v=np.zeros(len(a.data)*4,np.float32); a.data.foreach_get('color',v); v=v.reshape(-1,4); print('AO',o.name,round(float(v[:,:3].mean()),2)); v[:,:3]=1-(1-v[:,:3])*.72; a.data.foreach_set('color',v.ravel())
print('UCGEN',sum(len(p.vertices)-2 for o in obs for p in o.data.polygons)); [print(o.name,sum(len(p.vertices)-2 for p in o.data.polygons)) for o in obs]
bpy.ops.export_scene.gltf(filepath=f'{H}/ham.glb',export_format='GLB',export_apply=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_active_vertex_color_when_no_material=True,export_yup=True,export_image_format='JPEG',export_jpeg_quality=88)
