# Erzeugt alle Lieferdateien aus den Roh-Rendern (roh-a/b/c.png) und prüft sie.
import os; from PIL import Image, ImageDraw, ImageChops
from zuschnitt import zuschnitt
V='/home/user/lausiklauskn-png/private-akte/'; Z='final/'; os.makedirs(Z, exist_ok=True)
def anteil(f):  # Anteil des Motivs (nicht-weiss) an der Kante im Vorbild
    im=Image.open(f).convert('RGBA'); w=Image.new('RGBA',im.size,(255,255,255,255)); w.alpha_composite(im)
    bb=ImageChops.difference(w.convert('RGB'),Image.new('RGB',im.size,(255,255,255))).point(lambda v:255 if v>24 else 0).convert('L').getbbox()
    return max(bb[2]-bb[0],bb[3]-bb[1])/im.size[0]
def scheibe(n, motiv):
    g=Image.new('RGBA',(n*4,n*4),(0,0,0,0)); ImageDraw.Draw(g).ellipse((0,0,n*4-1,n*4-1),fill=(255,255,255,255)); g=g.resize((n,n),Image.LANCZOS)
    m=zuschnitt('roh-a.png',n,(1-motiv)/2); aus=Image.new('RGBA',(n,n),(0,0,0,0)); aus.alpha_composite(g); aus.alpha_composite(m)
    aus.putalpha(g.getchannel('A')); return aus
def weiss(n, motiv):
    aus=Image.new('RGBA',(n,n),(255,255,255,255)); aus.alpha_composite(zuschnitt('roh-a.png',n,(1-motiv)/2)); return aus.convert('RGB')
for k in 'abc': zuschnitt(f'roh-{k}.png',512).save(f'entwurf-{k}.png')
zuschnitt('roh-a.png',1024,.04).save(Z+'logo-1024.png')
zuschnitt('roh-a.png',192,.04).save(Z+'logo-basic-192.webp',lossless=True)
zuschnitt('roh-a.png',120,.04).save(Z+'logo-basic-120.webp',lossless=True)
ar=anteil(V+'bilder/logo-basic-rund.png'); print('Vorbild Motivanteil rund',round(ar,3))
scheibe(192,min(ar,.70)).save(Z+'logo-basic-rund.png')
scheibe(120,min(ar,.70)).save(Z+'logo-basic-120-rund.webp',lossless=True)   # Zugabe: wie das Vorbild-webp (weisse Scheibe) fuer den Kopf
for name,n in (('icon-192.png',192),('icon-512.png',512),('icon-maskable-512.png',512),('apple-touch-icon.png',180),('favicon-32.png',32)):
    a=anteil(V+'icons/'+name); print('Vorbild Motivanteil',name,round(a,3)); weiss(n,min(a,.86) if n>32 else .9).save(Z+name)
print('--- Pruefung')
soll={'logo-1024.png':(1024,True),'logo-basic-192.webp':(192,True),'logo-basic-120.webp':(120,True),'logo-basic-rund.png':(192,True),'logo-basic-120-rund.webp':(120,True),
 'icon-192.png':(192,False),'icon-512.png':(512,False),'icon-maskable-512.png':(512,False),'apple-touch-icon.png':(180,False),'favicon-32.png':(32,False)}
ok=True
for f,(n,tr) in list(soll.items())+[(f'../entwurf-{k}.png',(512,True)) for k in 'abc']:
    im=Image.open(Z+f); rg=im.convert('RGBA'); ecke=rg.getpixel((0,0)); durch=ecke[3]==0
    gut=im.size==(n,n) and durch==tr and (tr or (im.mode=='RGB' and ecke[:3]==(255,255,255))); ok&=gut
    print('OK ' if gut else 'FEHLER',f,im.size,im.mode,'Ecke',ecke,os.path.getsize(Z+f),'B')
print('ALLES OK' if ok else 'FEHLER VORHANDEN')
