# Pofuduk'un yüz ve gövde dokusu (önden izdüşüm). Sol yarı kafa, sağ yarı gövde; 2048x1024
from PIL import Image, ImageDraw, ImageFilter
import math
S=1024; K=2; N=S*K
OR=(240,150,70); KOYU=(206,112,46); KREM=(255,226,186); PEMBE=(255,140,140)
def yumusak(boy,ciz,b):
    m=Image.new('L',(N,N),0); ciz(ImageDraw.Draw(m)); return m.filter(ImageFilter.GaussianBlur(b*K))
def yap(taban,katman):
    im=Image.new('RGB',(N,N),taban)
    for renk,m in katman: im.paste(Image.new('RGB',(N,N),renk),(0,0),m)
    return im.resize((S,S),Image.LANCZOS)
P=lambda *a:[v*N for v in a]
# kafa: u,v 0..1 ; merkez .5,.5 ; kafa yarıçapı .36 (kulaklara yer)
def el(d,cx,cy,rx,ry,f=255): d.ellipse(P(cx-rx,cy-ry,cx+rx,cy+ry),fill=f)
def cizgi(d,pts,w):
    pts=[(x*N,y*N) for x,y in pts]; d.line(pts,fill=255,width=int(w*N),joint='curve')
    for x,y in (pts[0],pts[-1]): r=w*N/2; d.ellipse((x-r,y-r,x+r,y+r),fill=255)
def yay(cx,cy,r,a0,a1,n=24): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def serit(d):
    for x,l in ((.425,.105),(.5,.125),(.575,.105)):
        y0=.15; y1=.17+l
        d.polygon([(v[0]*N,v[1]*N) for v in ((x-.027,y0),(x+.027,y0),(x+.022,y1-.02),(x+.012,y1),(x-.012,y1),(x-.022,y1-.02))],fill=255)
def yanak(d): el(d,.235,.63,.075,.04); el(d,.765,.63,.075,.04)
def kulak(d):
    for q in(-1,1): d.polygon([(v[0]*N,v[1]*N) for v in((.5+q*.185,.235),(.5+q*.335,.225),(.5+q*.312,.06))],fill=255)
def agiz(d):
    cizgi(d,yay(.4715,.668,.0285,5,170),.0105); cizgi(d,yay(.5285,.668,.0285,10,175),.0105)
def yanserit(d):
    for q in(-1,1):
        for y,a in((.50,.0),(.565,.012)): 
            x0=.5+q*.36; x1=.5+q*.285
            d.polygon([(v[0]*N,v[1]*N) for v in((x0+q*.05,y-.022),(x0+q*.05,y+.022),(x1,y+.004+a))],fill=255)
kafa=yap(OR,[(KREM,yumusak(1,lambda d:el(d,.5,.655,.135,.095),7)),(KOYU,yumusak(1,serit,3)),(PEMBE,yumusak(1,yanak,12)),((250,178,186),yumusak(1,kulak,5)),((110,52,34),yumusak(1,agiz,.7))])
govde=yap(OR,[(KREM,yumusak(1,lambda d:el(d,.5,.53,.17,.24),12))])
o=Image.new('RGB',(2048,1024)); o.paste(kafa,(0,0)); o.paste(govde,(1024,0)); o.save('kedi.png')
# göz: üstte koyu kirpik hattı, altın iris, parıltılar
g=Image.new('RGB',(N//2,N//2),(38,20,10)); d=ImageDraw.Draw(g); n=N//2
for i in range(60):
    t=i/59; r=(.40-.20*t); c=tuple(int(a+(b-a)*t) for a,b in zip((84,52,12),(176,128,40))); d.ellipse(((.5-r)*n,(.58-r*1.12)*n,(.5+r)*n,(.58+r*1.12)*n),fill=c)
d.ellipse((.27*n,.24*n,.73*n,.80*n),fill=(24,13,8)); g=g.filter(ImageFilter.GaussianBlur(5)); g.resize((256,256),Image.LANCZOS).save('goz.png')
