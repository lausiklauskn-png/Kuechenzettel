# Vergleichsbogen Vorbild / neu, basic und pro, 40 / 120 / 512
import sys; from PIL import Image, ImageDraw
V='/home/user/lausiklauskn-png/private-akte/'; Z=(sys.argv[1] if len(sys.argv)>1 else 'final').rstrip('/')+'/'   # python3 bogen.py A
b=Image.new('RGB',(1560,1090),(222,238,240)); d=ImageDraw.Draw(b)
def setz(f,s,x,y):
    im=Image.open(f).convert('RGBA').resize((s,s),Image.LANCZOS); b.paste(im,(x,y),im)
M='mipmap-xxxhdpi/ic_launcher.png'
reihen=[('basic Vorbild',V+'bilder/logo-basic-rund.png',V+'bilder/logo-basic-120.webp',V+'icons/icon-512.png'),('basic NEU',Z+'logo-basic-rund.png',Z+'logo-basic-120-rund.webp',Z+'icon-512.png'),
        ('pro Vorbild',V+'bilder/logo-pro-rund.png',V+'bilder/logo-pro-120.webp',V+'android/app/src/main/res/'+M),('pro NEU',Z+'logo-pro-rund.png',Z+'logo-pro-120.webp',Z+'pro/'+M)]
for i,(n,r,k,g) in enumerate(reihen):
    x=20+i*385; d.text((x,8),n+':  40 px · 40 px · 120 px · darunter 512 (pro: Android-Symbol)',fill=(20,40,70)); setz(k,40,x,30); setz(r,40,x+60,30); setz(k,120,x+120,30); setz(g,360,x,170)
d.text((20,545),'NEU: transparent (Wasserzeichen-Vorlage) · 40 px ×6 basic / pro · maskable · Android adaptiv (Hinter+Vordergrund) · rund',fill=(20,40,70))
w=Image.open(Z+'logo-1024.png').resize((420,420),Image.LANCZOS); b.paste(w,(20,570),w)
for j,f in enumerate((Z+'logo-basic-120-rund.webp',Z+'logo-pro-120.webp')):
    im=Image.open(f).convert('RGBA').resize((40,40),Image.LANCZOS).resize((240,240),Image.NEAREST); b.paste(im,(460+j*250,570),im)
b.paste(Image.open(Z+'favicon-32.png').resize((128,128),Image.NEAREST),(460,830))
b.paste(Image.open(Z+'icon-maskable-512.png').resize((240,240),Image.LANCZOS),(970,570))
im=Image.open(Z+'pro/mipmap-xxxhdpi/ic_launcher_foreground.png').convert('RGBA'); bg=Image.open(Z+'pro/mipmap-xxxhdpi/ic_launcher_background.png').convert('RGBA'); bg.alpha_composite(im); b.paste(bg.resize((240,240)),(1230,570))
setz(Z+'pro/mipmap-xxxhdpi/ic_launcher_round.png',192,970,830); setz(V+'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png',192,1230,830); d.text((1230,1030),'(Vorbild rund)',fill=(20,40,70))
b.save(Z+'bogen-final.png')
