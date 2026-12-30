# Tepeden stüdyo: sahnenin tamamı. DIK=1 telefon yerleşimi, GUN=1 gündüz
from ortak import *
gun=os.environ.get('GUN')=='1'; dik=os.environ.get('DIK')=='1'
A,B_,C_=((3.4,1.0),(12.6,4.4),(-4.6,8.4)) if not dik else ((0,0),(4.9,9.6),(-4.5,9.4))
rA=-.2; YER={'A':A,'B':B_,'C':C_}
grup=[]                                  # (nesne, ad, atlas, yer)
def etiket(o,ad,atlas,yer): o['ad']=ad; o['atlas']=atlas; o['yer']=yer; grup.append(o); return o
class Ek:                                # blok içinde yaratılan bütün ağ nesnelerini etiketler
    def __init__(s,ad,atlas,yer): s.a=(ad,atlas,yer)
    def __enter__(s): s.o=set(D.objects)
    def __exit__(s,*_): 
        for o in set(D.objects)-s.o:
            if o.type in('MESH','CURVE') and 'ad' not in o: etiket(o,*s.a)
SARI='#ffc21a'
bet=M('bet','#8f948f' if gun else '#7d837f',.42,puruz=.16,olcek=9,leke=.1); zem=kutu(bet,(0,0,-.1),(260,260,.2),0); zem['zemin']=1
def asinmis(ad,col):
    m=M(ad,col,.55,puruz=.16,olcek=9); t=m.node_tree; o=t.nodes['Material Output']; b=t.nodes['Principled BSDF']; n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; n.inputs['Detail'].default_value=12; n.inputs['Roughness'].default_value=.72; g=t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'],n.inputs['Vector']); r=t.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.30; r.inputs['From Max'].default_value=.38; t.links.new(n.outputs[0],r.inputs[0]); tr=t.nodes.new('ShaderNodeBsdfTransparent'); mx=t.nodes.new('ShaderNodeMixShader'); t.links.new(r.outputs[0],mx.inputs[0]); t.links.new(tr.outputs[0],mx.inputs[1]); t.links.new(b.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],o.inputs['Surface']); return m
sari=asinmis('sari_',SARI); bey=asinmis('bey_','#eef0ea'); bant=M('bant','#f4f4ee',.6)
with Ek('','zemin',''):
    def yazi(s,loc,boy,mm):
        c=D.curves.new('y','FONT'); c.body=s; c.font=D.fonts.load(H+'saira-stencil-one-latin-400-normal.ttf'); c.size=boy; c.extrude=.0015; o=D.objects.new('y',c); C.objects.link(o); o.location=(*loc,.004); c.materials.append(mm); o['atlas']='zemin'; o['ad']=''; return o
    def kose(cx,cy,g,d,m,k=.09,u=.9):
        for a in(-1,1):
            for b in(-1,1): kutu(m,(cx+a*(g/2-u/2),cy+b*d/2,.004),(u,k,.006),0); kutu(m,(cx+a*g/2,cy+b*(d/2-u/2),.004),(k,u,.006),0)
    kose(*A,9,7.4,sari); yazi('1',(A[0]-6.6,A[1]-3.7) if not dik else (A[0]-6.0,A[1]-3.6),3.9,sari)
    kose(*B_,6,5.4,sari); yazi('2',(B_[0]-5.0,B_[1]-2.6) if not dik else (B_[0]+.9,B_[1]-5.3),3.9 if not dik else 3.2,sari)
    kose(*C_,6.4,5,bant,.08,.8); yazi('3',(C_[0]-5.6,C_[1]-2.5) if not dik else (C_[0]-2.6,C_[1]-5.2),3.9 if not dik else 3.2,sari)
    def kablo(pts): boru(M('kb','#17191b',.6),[(*p,.025) for p in pts],.022)
    kablo([(A[0]-4.3,A[1]-3.2),(A[0]-5.0,A[1]-1.6),(A[0]-4.5,A[1]+1.4),(A[0]-3.4,A[1]+4.3),(A[0]+1,A[1]+4.4),(A[0]+4.6,A[1]+3.2),(A[0]+5.4,A[1]+.2)]+([(A[0]+6.5,A[1]-1.7)] if not dik else [(A[0]+5.1,A[1]+.5)]))
    kablo([(B_[0]+3.7,B_[1]-2.3),(B_[0]+4.2,B_[1]-.9),(B_[0]+3.9,B_[1]+1.6),(B_[0]+3.2,B_[1]+4.4),(B_[0]+4,B_[1]+9),(B_[0]+3,B_[1]+20)])
    kablo([(A[0]+1.5,A[1]-5.0),(A[0]+3.4,A[1]-5.1),(A[0]+5.2,A[1]-4.4),(A[0]+6.4,A[1]-3.1)] if not dik else [(A[0]+3.3,A[1]-4.3),(A[0]+4.6,A[1]-3.9),(A[0]+5.4,A[1]-2.6),(A[0]+5.4,A[1]-1.0)])
    for y in((17.4,18.0) if not dik else (15.6,16.2)): kutu(bey,(0,y,.003),(160,.12,.004),0)
sy=pmal()['siyah']; mt=pmal()['metal']; ISIK={}
def softbox(ad,yer,x,y,h,hx,hy,guc,col):
    with Ek(ad,'D',yer):
        for a in range(3): q=a*2.09+.4; sil(sy,(x+math.cos(q)*.75,y+math.sin(q)*.75,.03),(x,y,.95),.022,10)
        sil(mt,(x,y,.4),(x,y,h),.028,10); y_=Vector((hx-x,hy-y,.6-h)).normalized(); bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.95,radius2=.2,depth=.6,location=Vector((x,y,h))+y_*.35); o=bpy.context.object; o.rotation_euler=(-y_).to_track_quat('Z','Y').to_euler(); ver(o,M('kasa_','#1c1f22',.6),False)
    p=Vector((x,y,h))+y_*.67; bpy.ops.mesh.primitive_plane_add(size=1.24,location=p); o=bpy.context.object; o.rotation_euler=y_.to_track_quat('Z','Y').to_euler(); o.rotation_euler.rotate_axis('Z',math.pi/4); ver(o,M('bez_','#fff6e6',.9,em=7 if not gun else 2.5,emc=col)); etiket(o,ad+'_yuz','D',yer)
    isik('AREA',p+y_*.05,(hx,hy,.6),guc,col,1.2)
def fonlu(ad,yer,cx,cy,rz,m,g=7.4,der=5.6,h=4.6,atlas='S'):
    bm=bmesh.new(); pr=[(-der/2+i*(der-1.4)/6,.02) for i in range(7)]+[(der/2-1.4+1.4*math.sin(a),.02+1.4-1.4*math.cos(a)) for a in [i*math.pi/32 for i in range(1,17)]]+[(der/2,1.42+(h-1.42)*i/3) for i in(1,2,3)]
    for x in(-g/2,g/2): [bm.verts.new((x,y,z)) for y,z in pr]
    bm.verts.ensure_lookup_table(); n=len(pr); [bm.faces.new((bm.verts[i],bm.verts[n+i],bm.verts[n+i+1],bm.verts[i+1])) for i in range(n-1)]
    me=D.meshes.new('f'); bm.to_mesh(me); o=D.objects.new('f',me); C.objects.link(o); ver(o,m); o.location=(cx,cy,0); o.rotation_euler=(0,0,rz); x=o.modifiers.new('s','SOLIDIFY'); x.thickness=.03; x.offset=-1; etiket(o,ad,atlas,yer); E=D.objects.new('e',None); C.objects.link(E); E.location=(cx,cy,0); E.rotation_euler=(0,0,rz)
    with Ek(ad+'_a','D',yer):
        for q in(-1,1):
            for w_ in(sil(mt,(q*(g/2+.12),der/2+.1,0),(q*(g/2+.12),der/2+.1,h+.2),.04,12),sil(mt,(q*(g/2+.12),der/2+.1,.3),(q*(g/2+.12),der/2+1.2,.03),.03,10)): w_.parent=E
        sil(mt,(-g/2-.3,der/2+.1,h+.08),(g/2+.3,der/2+.1,h+.08),.06,12).parent=E
# 1 Pati Yolu
fonlu('fon1','A',*A,rA,M('fon','#b9dfe9',.9,puruz=.08))
once=set(D.objects); PE=pati((A[0],A[1]-.25,0),rA,1,(-.15,0),podyum=M('pd','#4d8f4a',.9,puruz=.9,olcek=60,leke=.2)); PE['set']=1
for o in set(D.objects)-once:
    if o.type!='MESH': continue
    n=o.name.split('.')[0]; ust=o.parent
    if n.startswith('karo') or n.startswith('kedi') or n in('pencereler',): ad=n
    elif ust and ust.name.startswith('g') and ust.parent and ust.parent.name.startswith('kedi_kafa'): ad='goz0' if ust.location.x<0 else 'goz1'; ad+='p' if max(o.scale)<.05 else ''
    else: ad='set'
    etiket(o,ad,'S','P')
softbox('kutu1','A',A[0]-4.3,A[1]-3.2,3.6,A[0],A[1],300 if not gun else 160,'#ffe6c0')
# 2 örtülü
fonlu('fon2','B',B_[0],B_[1]+.5,.12,M('fon2','#3a3f44',.9,puruz=.1),5.2,4.6,4.2,'D')
o=ortu('bezC',kadife('bez','#d9376f',.75,.9),B_,[]); etiket(o,'ortu','D','B')
softbox('kutu2','B',B_[0]+3.7,B_[1]-2.3,3.4,B_[0],B_[1],360 if not gun else 120,'#ffc6d6')
# 3 boş alan
ah=pmal()['ahsap']
with Ek('bos','D','C'):
    for k in range(3): kutu(ah,(C_[0]+.7,C_[1]+.8,.1+k*.17),(2.6-.2*k,1.3,.14),.012,(0,0,.1+.06*k))
    mer=M('mer','#e8a51c',.5)
    for q in(-.35,.35): sil(mer,(C_[0]-1.4+q,C_[1]+.2,0),(C_[0]-1.4+q*.75,C_[1]+.9,2.5),.035,10); sil(mt,(C_[0]-1.4+q,C_[1]+1.7,0),(C_[0]-1.4+q*.75,C_[1]+.9,2.5),.025,8)
    for k in range(1,7): f=k/7; sil(mer,(C_[0]-1.4-.35*(1-.25*f),C_[1]+.2+.7*f,2.5*f),(C_[0]-1.4+.35*(1-.25*f),C_[1]+.2+.7*f,2.5*f),.025,8)
# film kamerası ve kasalar: yazıların uzağında
E=D.objects.new('kam',None); C.objects.link(E)
for a in('kamera_ayak','kamera_kelle'): etiket(kopya(a,E),a,'D','A')
E.location=(A[0]+1.3,A[1]-5.1,0) if not dik else (A[0]+3.1,A[1]-4.4,0); E.rotation_euler=(0,0,math.pi-.25 if not dik else math.pi+.1); E.scale=(1.15,)*3
E=D.objects.new('k',None); C.objects.link(E); etiket(kopya('kasalar',E,(0,0,0)),'kasalar','D','A'); E.location=(A[0]+7.1,A[1]-2.5,0) if not dik else (A[0]+5.4,A[1]-.4,0); E.rotation_euler=(0,0,.35)
if gun:
    dunya('#dfe9f2',.6); isik('SUN',(-7,-4,10),(0,0,0),3.4,'#fff1da',.7)
    kr=M('kr','#444444',.8)     # çatı ışıklığının gölgesi yalnız arka tarafa düşer, yazıların altına gelmez
    x0,x1,y0,y1=(-1.0,16.8,3.4,22) if not dik else (-9,10,4.4,24)
    for k in range(5): kutu(kr,(x0+(x1-x0)*k/4-10.5,(y0+y1)/2-6,15),(.42,y1-y0,.1),0).visible_camera=False
    for k in range(5): kutu(kr,((x0+x1)/2-10.5,y0+(y1-y0)*k/4-6,15),(x1-x0+.42,.42,.1),0).visible_camera=False
else: dunya('#2c3a4a',.5); isik('AREA',(-10,-6,14),(0,0,0),900,'#9db8d8',8); isik('SPOT',(C_[0]+.6,C_[1]-3.2,13),(*C_,0),2700,'#dfe9ff',.3,aci=42,yum=.4); isik('SPOT',(A[0]+.6,A[1]-5,14),(A[0],A[1]-.5,0),1700,'#fff0da',.3,aci=42,yum=.35); isik('SPOT',(B_[0]-.4,B_[1]-7.4,14),(*B_,0),1900,'#ffdbe4',.3,aci=34,yum=.35)
for l in D.objects:
    if l.type=='LIGHT': l.visible_glossy=False; l.visible_camera=False
POZ=.15
# duraklar: konum, bakış, odak (36 mm); dik ekranda dikey odak
DUR=[((1.0,-24,19),(3.6,1.0,0),36),((-.8,-11.9,8.4),(1.0,.4,.75),36),((14.9,-9.4,6.0),(16.2,3.6,1.0),36),((-9.2,-2.8,6.2),(-8.6,8.0,.5),36),((3.4,-15,31),(4.4,3.2,0),34)]
DURD=[((.2,-29,27),(.2,8.7,0),53),((-2.2,-19,11.5),(-.4,-2.4,-.4),50),((7.2,-2.6,10),(5.2,8.2,-1.9),38),((-7.2,-2.6,10),(-4.7,8.2,-2.3),38),((.2,-22,39),(.2,-1.5,0),50)]
if __name__=='__main__':
    for a in sys.argv[1:]:
        i=int(a); k,h,f=(DURD if dik else DUR)[i]; cek(f"r{'d' if dik else 'g'}{i}{'-g' if gun else ''}.png",k,h,f,*((780,1560) if dik else (1536,864)),poz=POZ)
