# Misst Sättigung/Helligkeit/Kontrast eines Motivs (Pixel, die deutlich von Weiß abweichen; Alpha beachtet)
import sys, numpy as np, colorsys; from PIL import Image
def motiv(f, kreis=None):
    im=Image.open(f).convert('RGBA'); a=np.asarray(im).astype(float)/255; rgb=a[...,:3]*a[...,3:]+1-a[...,3:]
    mx=rgb.max(-1); mn=rgb.min(-1); s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    m=(s>.12)&(a[...,3]>.5)
    if kreis: # nur innerer Kreis (Pro-Ring ausblenden)
        n=im.size[0]; y,x=np.mgrid[:n,:n]; m&=((x-n/2)**2+(y-n/2)**2)<(kreis*n/2)**2
    return rgb[m]
def werte(p):
    mx=p.max(-1); mn=p.min(-1); S=(mx-mn)/mx; L=(mx+mn)/2; Y=p@[.2126,.7152,.0722]
    h=np.array([colorsys.rgb_to_hsv(*q)[0] for q in p[::max(1,len(p)//20000)]])*360
    kalt=(h>150)&(h<270); warm=(h<60)
    ps=p[::max(1,len(p)//20000)]; mxs=ps.max(-1); Ss=(mxs-ps.min(-1))/mxs
    return dict(S=S.mean(),V=mx.mean(),L=L.mean(),Y=Y.mean(),Ystd=Y.std(),Yp5=np.percentile(Y,5),Yp95=np.percentile(Y,95),S_kalt=Ss[kalt].mean(),V_kalt=mxs[kalt].mean(),S_warm=Ss[warm].mean() if warm.any() else 0,V_warm=mxs[warm].mean() if warm.any() else 0,warm_anteil=warm.mean())
if __name__=='__main__':
    for f in sys.argv[1:]:
        k=None
        if ':' in f: f,k=f.split(':'); k=float(k)
        w=werte(motiv(f,k)); print(f.split('/')[-1].ljust(24),' '.join(f'{a}={b:.3f}' for a,b in w.items()))
