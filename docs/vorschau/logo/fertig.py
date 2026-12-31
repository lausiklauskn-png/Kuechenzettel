# Deckel trägt das Zeichen der Privaten Akte (pa-motiv.png, freigestellt aus icons/icon-512.png).
# Erzeugt alle Lieferdateien aus den Roh-Rendern (roh-a/b/c.png) und prüft sie.   python3 fertig.py
import os, math, subprocess, sys, numpy as np; from PIL import Image, ImageDraw, ImageChops, ImageFilter
from zuschnitt import zuschnitt; from aquarell import aquarell; import mess
V='/home/user/lausiklauskn-png/private-akte/'; Z='final/'; os.makedirs(Z+'pro', exist_ok=True)
aquarell(Image.open('roh-a.png')).save('a-aquarell.png'); A='a-aquarell.png'
def motiv(n, anteil):  # Motiv auf n×n, größte Kante = anteil·n (Standschatten zählt nicht zum Kasten)
    im=Image.open(A); bb=im.getchannel('A').point(lambda v:255 if v>150 else 0).getbbox(); k=max(bb[2]-bb[0],bb[3]-bb[1]); s=int(round(k/anteil))
    q=Image.new('RGBA',(s,s),(0,0,0,0)); cx=(bb[0]+bb[2])//2; cy=(bb[1]+bb[3])//2; q.alpha_composite(im,(s//2-cx,s//2-cy)) if min(s//2-cx,s//2-cy)>=0 else q.paste(im,(s//2-cx,s//2-cy))
    return q.resize((n,n),Image.LANCZOS)
def anteil(f, kreis=None):
    im=Image.open(f).convert('RGBA'); w=Image.new('RGBA',im.size,(255,255,255,255)); w.alpha_composite(im); a=np.asarray(w.convert('RGB')).astype(int)
    m=(a.max(-1)-a.min(-1))>40
    if kreis: n=im.size[0]; y,x=np.mgrid[:n,:n]; m&=((x-n/2)**2+(y-n/2)**2)<(kreis*n/2)**2
    ys,xs=np.where(m); return max(xs.max()-xs.min(),ys.max()-ys.min())/im.size[0]
def scheibe(n, ant):
    g=Image.new('RGBA',(n*4,n*4),(0,0,0,0)); ImageDraw.Draw(g).ellipse((0,0,n*4-1,n*4-1),fill=(255,255,255,255)); g=g.resize((n,n),Image.LANCZOS)
    aus=Image.new('RGBA',(n,n),(0,0,0,0)); aus.alpha_composite(g); aus.alpha_composite(motiv(n,ant)); aus.putalpha(g.getchannel('A')); return aus
def weiss(n, ant):
    aus=Image.new('RGBA',(n,n),(255,255,255,255)); aus.alpha_composite(motiv(n,ant)); return aus.convert('RGB')
def pro_rund(n, ant):
    """Pro-Zeichen: Ring in den Farben des Vorbilds (je Winkel aus logo-pro-rund.png), nach innen weich ins Weiße; Verlauf (t je Radius) am Vorbild gemessen."""
    q=np.asarray(Image.open(V+'bilder/logo-pro-rund.png').convert('RGB').resize((512,512),Image.LANCZOS)).astype(np.float32)/255
    wk=np.radians(np.arange(720)/2); ring=np.array([q[int(256+.487*512*math.sin(a)),int(256+.487*512*math.cos(a))] for a in wk])
    rs=np.linspace(0,.5,101); t=[]
    for r in rs:  # Winkel, an denen im Vorbild kein Motiv liegt
        v=[]
        for g in (84,88,92,96,198,202,206,264,268,272,276,338,342):
            a=math.radians(g); p=q[min(511,int(256+r*512*math.sin(a))),min(511,int(256+r*512*math.cos(a)))]; rg=ring[g*2]
            v.append(np.clip(np.linalg.norm(1-p)/max(1e-3,np.linalg.norm(1-rg)),0,1))
        t.append(np.median(v))
    t=np.array(t); t[rs<.34]=0; t=np.maximum.accumulate(t)
    m=n*2; y,x=np.mgrid[:m,:m].astype(np.float32); dx=(x-m/2+.5)/m; dy=(y-m/2+.5)/m; r=np.hypot(dx,dy); a=(np.degrees(np.arctan2(dy,dx))%360*2).astype(int)%720
    tt=np.interp(np.clip(r,0,.5),rs,t)[...,None]; rgb=1-(1-ring[a])*tt
    al=np.clip((.5-r)*m+.5,0,1)
    bild=Image.fromarray((np.dstack([rgb,al])*255).astype(np.uint8),'RGBA').resize((n,n),Image.LANCZOS); bild.alpha_composite(motiv(n,ant)); 
    al2=Image.new('L',(n*4,n*4),0); ImageDraw.Draw(al2).ellipse((0,0,n*4-1,n*4-1),fill=255); bild.putalpha(al2.resize((n,n),Image.LANCZOS)); return bild
for k in 'bc': zuschnitt(f'roh-{k}.png',512).save(f'entwurf-{k}.png')
motiv(512,.92).save('entwurf-a.png')
# --- basic (PWA, auf Weiß)
motiv(1024,.92).save(Z+'logo-1024.png')
motiv(192,.92).save(Z+'logo-basic-192.webp',lossless=True); motiv(120,.92).save(Z+'logo-basic-120.webp',lossless=True)
RUND=.76; scheibe(192,RUND).save(Z+'logo-basic-rund.png'); scheibe(120,RUND).save(Z+'logo-basic-120-rund.webp',lossless=True)
for name,n,ant in (('icon-192.png',192,.86),('icon-512.png',512,.86),('icon-maskable-512.png',512,.66),('apple-touch-icon.png',180,.86),('favicon-32.png',32,.92)): weiss(n,ant).save(Z+name)
weiss(256,.92).save(Z+'favicon.ico',sizes=[(16,16),(32,32),(48,48)])
# --- pro (APK): farbiger Rand, innen weiß – Regel private-akte CLAUDE.md „App-Symbol ohne weißen Rand“ + tools/native/symbol-pro.py
PRO=.70; pro_rund(768,PRO).save('pro-rund-768.png'); pro_rund(192,PRO).save(Z+'logo-pro-rund.png'); pro_rund(120,PRO).save(Z+'logo-pro-120.webp',quality=92)
subprocess.run([sys.executable,'symbol-pro.py'],check=True,stdout=subprocess.DEVNULL)
pro_rund(256,PRO).save(Z+'pro/icon.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
# --- Prüfung
print('Motivanteil Vorbild → neu:  rund %.2f → %.2f · icon-512 %.2f → %.2f · maskable %.2f → %.2f · pro-rund %.2f → %.2f'%(anteil(V+'bilder/logo-basic-rund.png'),anteil(Z+'logo-basic-rund.png'),
  anteil(V+'icons/icon-512.png'),anteil(Z+'icon-512.png'),anteil(V+'icons/icon-maskable-512.png'),anteil(Z+'icon-maskable-512.png'),anteil(V+'bilder/logo-pro-rund.png',.72),anteil(Z+'logo-pro-rund.png',.72)))
soll={'logo-1024.png':(1024,1),'logo-basic-192.webp':(192,1),'logo-basic-120.webp':(120,1),'logo-basic-rund.png':(192,1),'logo-basic-120-rund.webp':(120,1),'logo-pro-rund.png':(192,1),'logo-pro-120.webp':(120,1),
 'icon-192.png':(192,0),'icon-512.png':(512,0),'icon-maskable-512.png':(512,0),'apple-touch-icon.png':(180,0),'favicon-32.png':(32,0),'../entwurf-a.png':(512,1),'../entwurf-b.png':(512,1),'../entwurf-c.png':(512,1)}
ok=True
for f,(n,tr) in soll.items():
    im=Image.open(Z+f); e=im.convert('RGBA').getpixel((0,0)); gut=im.size==(n,n) and (e[3]==0)==bool(tr) and (tr or (im.mode=='RGB' and e[:3]==(255,255,255))); ok&=gut
    print('OK ' if gut else 'FEHLER',f,im.size,im.mode,'Ecke',e)
for d in ('mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi'):
    for f in ('ic_launcher.png','ic_launcher_round.png','ic_launcher_background.png','ic_launcher_foreground.png'):
        a=Image.open(V+f'android/app/src/main/res/mipmap-{d}/{f}'); b=Image.open(Z+f'pro/mipmap-{d}/{f}'); gut=a.size==b.size and a.mode==b.mode; ok&=gut
        if not gut: print('FEHLER',d,f,a.size,a.mode,b.size,b.mode)
print('20 Android-Symbole: Maße und Modus wie im Vorbild geprüft'); print('ico:',Image.open(Z+'favicon.ico').info['sizes'],Image.open(Z+'pro/icon.ico').info['sizes'])
print('ALLES OK' if ok else 'FEHLER VORHANDEN')
