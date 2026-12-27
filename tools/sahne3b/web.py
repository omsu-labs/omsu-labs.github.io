# pişen dokular -> web boyları (b: bilgisayar, t: telefon)
import numpy as np, os, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None; H='./'; O=H+'cikti/'; os.makedirs(O,exist_ok=True)
def ac(f):
    import subprocess
    return Image.open(f).convert('RGB') if Image.open(f).mode=='RGB' else Image.fromarray((np.array(Image.open(f))[...,:3]).astype('uint8'))
def dikis(im):   # iç içe geçen yeşil parçaların arasında kalan kara çizgiyi komşu renkle kapat
    from scipy import ndimage as nd
    a=np.asarray(im).astype('f4'); L=a.max(2); mx=nd.maximum_filter(L,9); yesil=nd.maximum_filter(((a[...,1]>a[...,0]*1.25)&(a[...,1]>a[...,2]*1.25)&(L>50)).astype('u1'),9); k=(L<mx*.30)&(yesil>0)&(mx>60); w=(~k&(L>mx*.45)).astype('f4'); s=nd.gaussian_filter(w,2.6)+1e-5; b=np.stack([nd.gaussian_filter(a[...,i]*w,2.6)/s for i in range(3)],2); a[k]=b[k]; return Image.fromarray(a.clip(0,255).astype('uint8'))
def benek(im):   # bant köşelerindeki küçük kara noktaları kapat
    from scipy import ndimage as nd
    a=np.asarray(im).astype('f4'); L=a.max(2); mx=nd.maximum_filter(L,21); boya=nd.maximum_filter((L>nd.minimum_filter(nd.uniform_filter(L,61),1)*1.5).astype('u1'),15); k=(L<mx*.33)&(mx>70)&(boya>0); lb,n=nd.label(k); b=nd.sum(k,lb,range(1,n+1)); ob=nd.find_objects(lb); say=0
    for i,(c,o) in enumerate(zip(b,ob)):
        h=o[0].stop-o[0].start; w=o[1].stop-o[1].start
        if c<260 and max(h,w)<22:
            y0,y1,x0,x1=max(o[0].start-7,0),o[0].stop+7,max(o[1].start-7,0),o[1].stop+7; p=a[y0:y1,x0:x1]; q=nd.binary_dilation(lb[y0:y1,x0:x1]==i+1,iterations=2); w_=(~q).astype('f4'); s_=nd.gaussian_filter(w_,3)+1e-4; f=np.stack([nd.gaussian_filter(p[...,j]*w_,3)/s_ for j in range(3)],2); p[q]=f[q]; say+=1
    print('benek',say); return Image.fromarray(a.clip(0,255).astype('uint8'))
def yaz(f,ad,b,q):
    if not os.path.exists(H+f): print('yok',f); return
    i=ac(H+f)
    if ad.startswith('gunduz') : x=np.asarray(i).astype('f4')/255; x=np.clip(x*np.array([1.13,1.115,1.08])-.055*x**4,0,1); i=Image.fromarray((x*255+.5).astype('uint8'))
    i=i; i=dikis(i) if f.startswith('at-S') else benek(i) if f.startswith('zem') else i; i.resize(b,Image.LANCZOS).save(O+ad+'.webp',quality=q,method=6); print(ad,b,os.path.getsize(O+ad+'.webp')//1024,'KB')
for g,m in(('n','gece'),('g','gunduz')):
    yaz(f'at-S{g}.png',f'{m}-dekor-b',(3072,3072),84); yaz(f'at-S{g}.png',f'{m}-dekor-t',(2048,2048),80)
    yaz(f'at-D{g}.png',f'{m}-esya-b',(2560,2560),84); yaz(f'at-D{g}.png',f'{m}-esya-t',(1536,1536),80)
    yaz(f'zem-l{g}.png',f'{m}-zemin-b',(4096,3072),91); yaz(f'zem-d{g}.png',f'{m}-zemin-t',(1760,2240),88)
    yaz(f'zem-l{g}.png',f'{m}-zemin-k',(2048,1536),88)
    yaz(f'uzak-l{g}.png',f'{m}-uzak-b',(1024,665),88); yaz(f'uzak-d{g}.png',f'{m}-uzak-t',(1024,665),86)
    if os.path.exists(H+f'oran-{g}1.exr'):
        import subprocess
        a=[np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',H+f'oran-{g}{k}.exr','-f','rawvideo','-pix_fmt','gbrpf32le','-'],capture_output=True).stdout,'<f4').reshape(3,512,512).mean(0) for k in(1,0)]
        r=np.clip(a[0]/np.maximum(a[1],1e-4),0,1); r[a[1]<2e-3]=1; Image.fromarray((r*255).astype('uint8')).resize((256,256),Image.LANCZOS).save(O+m+'-golge.webp',quality=88)
