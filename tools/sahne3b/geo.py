# hafif geometri + doku yerleşimi -> dus.blend, depo.bin
import sys; sys.argv=['x']
from depo import *
from depo import DUR,DURD,A,B_,C_,YER
import numpy as np, json, struct, gzip, time
from mathutils.bvhtree import BVHTree
dg=bpy.context.evaluated_depsgraph_get()
AZ={'set':.62,'goz0':.3,'goz1':.3,'goz0p':.05,'goz1p':.05,'kedi_kafa':.30,'kedi_govde':.22,'kasalar':.55,'ortu':.42,'kedi_yuz':.6}
AG={'fon1':.42,'fon2':.42,'fon1_a':.55,'fon2_a':.55,'set':1.0,'kedi_kafa':1.5,'kedi_govde':1.3,'goz0':2.2,'goz1':2.2,'goz0p':.4,'goz1p':.4,'pencereler':.6,'ortu':1.15,'kutu1':.55,'kutu2':.55,'kutu1_yuz':.25,'kutu2_yuz':.25,'kamera_kelle':1.3,'bos':.9}
grp={}
for o in grup:
    if o['atlas'] in('S','D'): grp.setdefault(o['ad'],[]).append(o)
PEi=PE.matrix_world.inverted(); yeni=[]
for ad,os_ in grp.items():
    ms=[]
    for o in os_:
        e=o.evaluated_get(dg); me=D.meshes.new_from_object(e,depsgraph=dg)
        if ad=='ortu':
            n=int(round(len(o.data.vertices)**.5)); me=o.data.copy(); u=me.uv_layers.new(name='uv')
            for l in me.loops: u.data[l.index].uv=((l.vertex_index%n)/(n-1),(l.vertex_index//n)/(n-1))
        elif not me.uv_layers: me.uv_layers.new(name='uv')
        me.uv_layers[0].name='uv'
        if ad.startswith('kedi') and ad!='kedi_yuz':
            me.uv_layers[0].name='eski'; x=me.uv_layers.new(name='uv'); me.uv_layers.active=x; x.active_render=True
        me.transform(o.matrix_world); q=D.objects.new('n',me); C.objects.link(q); ms.append(q)
        if not me.materials: me.materials.append(o.data.materials[0])
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in ms]; bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1: bpy.ops.object.join()
    q=ms[0]; q.name='Y_'+ad; q.data.name='Y_'+ad
    if ad=='ortu':
        x=q.modifiers.new('s','SMOOTH'); x.iterations=4
    if ad in AZ: x=q.modifiers.new('d','DECIMATE'); x.ratio=AZ[ad]
    x=q.modifiers.new('t','TRIANGULATE'); x.keep_custom_normals=True
    [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(q.modifiers)]
    if ad=='ortu': q.data.polygons.foreach_set('use_smooth',[True]*len(q.data.polygons))
    q['ad']=ad; q['atlas']=os_[0]['atlas']; q['yer']=os_[0]['yer']; yeni.append(q)
for l in (yeni,): print('UCGEN',sum(len(q.data.polygons) for q in l))
# görünürlük
random.seed(3); KAM=[]
def ara(L,P,yr):
    r=[]
    for i in range(4):
        for f in(0,.35,.7,1):
            k=Vector(L[i][0]).lerp(Vector(L[i+1][0]),f); r+=[k+Vector((random.uniform(-.9,.9),random.uniform(-.4,.4),random.uniform(-.5,.5))) for _ in range(2)]
    return r
Lp={'A':(3.4,1.0),'B':(12.6,4.4),'C':(-4.6,8.4)}; Pp={'A':(0,0),'B':(4.9,9.6),'C':(-4.5,9.4)}
kl=ara(DUR,0,0); kd=ara(DURD,0,0); DON=('kedi','goz')
for y in 'ABC':
    ob=[q for q in yeni if q['yer']==y or(y=='A' and q['yer']=='P')]; sb=[q for q in ob if not q['ad'].startswith(DON+('karo','ortu'))]
    V_=[];F_=[]
    for q in sb: b=len(V_); V_+=[v.co for v in q.data.vertices]; F_+=[[b+i for i in p.vertices] for p in q.data.polygons]
    bv=BVHTree.FromPolygons(V_,F_); kay=Vector((Lp[y][0]-Pp[y][0],Lp[y][1]-Pp[y][1],0)); kams=kl[::1]+[k+kay for k in kd]; random.shuffle(kams)
    for q in ob:
        me=q.data; gz=[False]*len(me.polygons)
        for p in me.polygons:
            if q['ad'].startswith(DON): gz[p.index]=True; continue
            c=p.center; n=p.normal; vs=[me.vertices[i].co for i in p.vertices]; pts=[c]+[v.lerp(c,.12) for v in vs]
            if q['ad'].startswith('karo') or q['ad']=='ortu': gz[p.index]= n.z>-.3 if q['ad']!='ortu' else True; continue
            for k in kams:
                if n.dot((k-c).normalized())<-.03: continue
                for P_ in pts:
                    d=(k-P_).normalized(); h=bv.ray_cast(P_+n*.004+d*.004,d)
                    if h[0] is None: gz[p.index]=True; break
                if gz[p.index]: break
        a=me.attributes.new('gor','BOOLEAN','FACE'); a.data.foreach_set('value',gz); q['gor']=sum(gz)
print('GORUNEN',{q['ad']:(len(q.data.polygons),q['gor']) for q in yeni})
# UV
def edit(l):
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object and bpy.context.object.mode!='OBJECT' else 0
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in l]; bpy.context.view_layer.objects.active=l[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.context.scene.tool_settings.use_uv_select_sync=True
def sec(q): 
    b=bmesh.from_edit_mesh(q.data); L=b.faces.layers.bool.get('gor')
    for f in b.faces: f.select_set(False)
    for f in b.faces: 
        if f[L]: f.select_set(True)
    bmesh.update_edit_mesh(q.data)
for at in 'SD':
    l=[q for q in yeni if q['atlas']==at]
    for q in l:
        if q['ad']=='ortu': continue
        edit([q]); bpy.context.tool_settings.mesh_select_mode=(False,False,True); sec(q); bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=0,area_weight=.3)
    if at=='S':      # yuvarlak parçalar (ağaç, çatı): bakış yönünden tek parça açılır, dikiş azalır
        q=[q for q in l if q['ad']=='set'][0]; edit([q]); b=bmesh.from_edit_mesh(q.data); u=b.loops.layers.uv.active; L=b.faces.layers.bool.get('gor'); v=Vector((-.05,-.80,.60)).normalized(); X=Vector((0,0,1)).cross(v).normalized(); Yk=v.cross(X); gor=set(); say=0
        for f0 in b.faces:
            if f0 in gor: continue
            par=[f0]; gor.add(f0); i=0
            while i<len(par):
                for e in par[i].edges:
                    for g in e.link_faces:
                        if g not in gor: gor.add(g); par.append(g)
                i+=1
            if len(par)<60: continue
            on=[f for f in par if f[L] and f.normal.dot(v)>.12]
            if len(on)<.45*sum(1 for f in par if f[L]): continue
            say+=1; mt_=q.data.materials[f0.material_index].name; duz=sum((f.normal*f.calc_area() for f in par if f[L]),Vector()); 
            if max(f.calc_area() for f in par)>.5: continue
            kay=say*20
            for f in on:
                for lp in f.loops: c=lp.vert.co; lp[u].uv=(c.dot(X)+kay,c.dot(Yk))
        print('TEKPARCA',say); bmesh.update_edit_mesh(q.data)
    edit(l); bpy.context.tool_settings.mesh_select_mode=(False,False,True); [sec(q) for q in l]; bpy.ops.uv.average_islands_scale()
    for q in l:
        b=bmesh.from_edit_mesh(q.data); u=b.loops.layers.uv.active; k=AG.get(q['ad'],1.25 if q['ad'].startswith('karo') else 1); L=b.faces.layers.bool.get('gor')
        for f in b.faces:
            for lp in f.loops: lp[u].uv=lp[u].uv*k if f[L] else (0,0)
        bmesh.update_edit_mesh(q.data)
    t=time.time(); bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=.0016,shape_method='CONCAVE' if at=='D' else 'CONVEX'); print('PAKET',at,time.time()-t); bpy.ops.object.mode_set(mode='OBJECT')
D.libraries.write(H+'dus.blend',set(yeni),fake_user=True)
# dışa yaz
bas=[]; veri=b''
def yaz(a): # sütun sütun fark + zikzak + bayt düzlemi
    a=a.astype(np.int64); o=b''
    for j in range(a.shape[1]):
        d=np.diff(a[:,j],prepend=0); d=((d+32768)&65535)-32768; z=((d<<1)^(d>>63))&65535; o+=(z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
    return o
for q in yeni:
    me=q.data; y=q['yer']; M_=PEi if y=='P' else Matrix.Translation((-YER[y][0],-YER[y][1],0)); N=M_.to_3x3(); u=me.uv_layers['uv'].data; cn=me.corner_normals; g=me.attributes['gor'].data; hv={}; idx=[]; P=[];No=[];U=[]
    for p in me.polygons:
        if not g[p.index].value: continue
        for li in p.loop_indices:
            vi=me.loops[li].vertex_index; uv=tuple(round(x*65535) for x in u[li].uv); no=tuple(round(x*31) for x in N@cn[li].vector); key=(vi,uv,tuple(x//3 for x in no)); i=hv.get(key)
            if i is None: i=hv[key]=len(P); P.append(M_@me.vertices[vi].co); No.append(no); U.append(uv)
            idx.append(i)
    P=np.array(P); P=np.stack([P[:,0],P[:,2],-P[:,1]],1); No=np.array(No); No=np.stack([No[:,0],No[:,2],-No[:,1]],1); mn=P.min(0); ol=max((P.max(0)-mn).max(),1e-6)/65535
    veri+=yaz(np.round((P-mn)/ol))+yaz(No)+yaz(np.array(U))+yaz(np.array(idx).reshape(-1,1)); bas.append([q['ad'],q['yer'],q['atlas'],len(P),len(idx),*[round(float(x),5) for x in mn],float('%.6g'%ol)])
j=json.dumps(bas,separators=(',',':')).encode(); ham=struct.pack('<I',len(j))+j+veri; open(H+'depo.bin','wb').write(gzip.compress(ham,9,mtime=0)); print('BIN',len(ham),os.path.getsize(H+'depo.bin'),'tepe',sum(b[3] for b in bas),'ucgen',sum(b[4] for b in bas)//3)
