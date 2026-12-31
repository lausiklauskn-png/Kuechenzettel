# Misst den Kontrast (statt ihn zu schätzen):  python3 kontrast.py
# Masken aus derselben Szene: node render.mjs a m-zeichen.png 2048 '{"maske":"zeichen"}'  und  … m-deckel.png … '{"maske":"deckel"}'
import numpy as np; from PIL import Image, ImageFilter
ALT='/tmp/claude-0/s/310528423918/scratchpad/bau/docs/vorschau/logo/'
QUELLEN={'Bisher':'bisher-quelle-2048.png','A':'A/logo-quelle-2048.png','B':'B/logo-quelle-2048.png'}
lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def Y(rgb): return lin(np.asarray(rgb,float))@[.2126,.7152,.0722]
def Ls(y): return np.where(y>.008856,116*np.cbrt(y)-16,903.3*y)
def lab(rgb):
    x,y,z=(lin(np.asarray(rgb,float))@np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]]).T)/[.95047,1,1.08883]
    f=lambda t: np.cbrt(t) if t>.008856 else 7.787*t+16/116
    return np.array([116*f(y)-16,500*(f(x)-f(y)),200*(f(y)-f(z))])
wcag=lambda a,b: (max(a,b)+.05)/(min(a,b)+.05)
def kasten(im,anteil=.92):
    bb=im.getchannel('A').point(lambda v:255 if v>150 else 0).getbbox(); k=max(bb[2]-bb[0],bb[3]-bb[1]); s=int(round(k/anteil)); return s,(bb[0]+bb[2])//2,(bb[1]+bb[3])//2
def setz(im,geo,n):  # wie motiv() in fertig.py, mit gegebenem Kasten (damit Bild und Masken deckungsgleich bleiben)
    s,cx,cy=geo; q=Image.new(im.mode,(s,s),0); q.paste(im,(s//2-cx,s//2-cy)); return q.resize((n,n),Image.LANCZOS)
def mittel(rgb,w):  # gewichtetes Mittel im linearen Licht → sRGB
    l=(lin(rgb)*w[...,None]).sum((0,1))/w.sum(); return np.where(l<=.0031308,l*12.92,1.055*l**(1/2.4)-.055)
def messen(datei,n):
    im=Image.open(datei).convert('RGBA'); geo=kasten(im)
    mz=Image.open('m-zeichen.png').getchannel('R'); md=Image.open('m-deckel.png').getchannel('R')
    r=24  # Umfeld des Zeichens (Schein, Prägekante) zählt weder zum Zeichen noch zum Deckel
    nah=mz.filter(ImageFilter.GaussianBlur(r)).point(lambda v:255 if v>6 else 0)
    innen=md.filter(ImageFilter.GaussianBlur(20)).point(lambda v:255 if v>250 else 0)     # Deckel ohne den äußeren Streifen
    if n: im,mz,md,nah,innen=[setz(x,geo,n) for x in (im,mz,md,nah,innen)]
    a=np.asarray(im).astype(float)/255; rgb=a[...,:3]*a[...,3:]+1-a[...,3:]   # auf Weiß
    z,d,na,inn=[np.asarray(x).astype(float)/255 for x in (mz,md,nah,innen)]
    blau=(rgb[...,2]>rgb[...,0]).astype(float)
    wz=z**3; wd=np.clip(d-na,0,1)**3; wr=np.clip(d-inn,0,1)**3*(d>.9)
    f={'zeichen':mittel(rgb,wz),'schleife':mittel(rgb,wz*blau),'blaetter':mittel(rgb,wz*(1-blau)),'deckel':mittel(rgb,wd),'rand':mittel(rgb,wr)}
    yd=Y(f['deckel']); aus={'L_deckel':float(Ls(yd)),'L_rand':float(Ls(Y(f['rand']))),'rand_weiss':wcag(Y(f['rand']),1)}
    for k in ('zeichen','schleife','blaetter'): aus[k+'_wcag']=wcag(Y(f[k]),yd); aus[k+'_dL']=float(Ls(Y(f[k]))-Ls(yd)); aus[k+'_dE']=float(np.linalg.norm(lab(f[k])-lab(f['deckel'])))
    # Abstand je Bildpunkt (statt der Mittel): wie viel vom Zeichen hebt sich mit ΔE>25 vom Deckel ab
    px=rgb[wz>.5]; dl=lab(f['deckel']); aus['anteil_dE25']=float(np.mean([np.linalg.norm(lab(p)-dl)>25 for p in px[::max(1,len(px)//3000)]]))
    return aus,f
if __name__=='__main__':
    sp=['L_deckel','L_rand','rand_weiss','zeichen_wcag','zeichen_dL','schleife_wcag','schleife_dL','schleife_dE','blaetter_wcag','blaetter_dE','anteil_dE25']
    for n in (0,40):
        print(f'\n--- {"volle Größe (2048)" if not n else f"verkleinert auf {n} px"} ---'); print(' '*8+' '.join(s.rjust(13) for s in sp))
        for name,d in QUELLEN.items():
            w,f=messen(d,n); print(name.ljust(8)+' '.join(f'{w[s]:13.2f}' for s in sp))
    # Wasserzeichen: Buch halb durchsichtig auf (242,245,250), Text #5a6b7d darüber
    G=np.array([242,245,250])/255; T=np.array([0x5a,0x6b,0x7d])/255; print('\n--- Wasserzeichen: Text #5a6b7d auf Grund (242,245,250); ohne Buch %.2f:1 ---'%wcag(Y(T),Y(G)))
    print('          '+' '.join(f'{int(p*100):>3d}% Mittel/dunkelst'.rjust(22) for p in (.18,.26,.34))+'   4,5:1 bis Deckkraft (Mittel / dunkelste Stelle)')
    for name,d in QUELLEN.items():
        im=Image.open(d.replace('logo-quelle-2048','logo-1024') if name!='Bisher' else ALT+'logo-1024.png').convert('RGBA').resize((512,512),Image.LANCZOS); a=np.asarray(im).astype(float)/255
        m=a[...,3]>.98; farben=a[...,:3][m]; ys=Y(farben); dunkel=farben[np.argsort(ys)[int(len(ys)*.02)]]; mit=mittel(a[...,:3],m.astype(float))
        k=lambda farbe,p: wcag(Y(T),Y(G*(1-p)+farbe*p))
        def grenze(farbe):
            for p in np.arange(0,1.001,.005):
                if k(farbe,p)<4.5: return p-.005
            return 1
        print(name.ljust(10)+' '.join(f'{k(mit,p):10.2f} / {k(dunkel,p):5.2f}   ' for p in (.18,.26,.34))+f'   {grenze(mit)*100:.0f} % / {grenze(dunkel)*100:.0f} %')
