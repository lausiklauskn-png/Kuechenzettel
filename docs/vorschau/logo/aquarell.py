# Nachbearbeitung: Farbintensität an das Logo der Privaten Akte angleichen, weiche Aquarell-Lasur, Standschatten.
import numpy as np; from PIL import Image, ImageFilter
def _rausch(n, sigma, saat):
    k = max(4, int(round(n / sigma / 1.5)))  # grobes Rauschen, in Gleitkomma weich hochgezogen: keine Stufen
    r = np.random.default_rng(saat).random((k, k)).astype(np.float32)
    b = np.asarray(Image.fromarray(r, 'F').resize((n, n), Image.BICUBIC))
    return (b - b.mean()) / (b.std() + 1e-6)
def aquarell(im, saett=1.08, hell=0.0, lasur=.03, korn=.012, schatten=.28):
    """saett: Faktor auf die Sättigung · hell: Anteil Weiß · lasur: Stärke der wolkigen Lasur · schatten: Deckkraft des Standschattens"""
    im = im.convert('RGBA'); n = im.size[0]; a = np.asarray(im).astype(np.float32) / 255; rgb, al = a[..., :3], a[..., 3]
    grau = rgb.mean(-1, keepdims=True); rgb = grau + (rgb - grau) * saett          # Sättigung
    rgb = rgb + (1 - rgb) * hell                                                    # aufhellen (Richtung Papierweiß)
    wolke = .65 * _rausch(n, n / 22, 7) + .35 * _rausch(n, n / 70, 11)              # wolkige Lasur wie Aquarell
    rgb = np.clip(rgb * (1 + lasur * wolke[..., None]) + korn * _rausch(n, n / 900, 3)[..., None], 0, 1)
    bild = Image.fromarray((np.dstack([rgb, al]) * 255).round().astype(np.uint8), 'RGBA')
    if schatten:  # ruhiger Standschatten unter der Unterkante („steht sicher“)
        bb = im.getchannel('A').getbbox(); h = bb[3] - bb[1]
        m = im.getchannel('A').transform(im.size, Image.AFFINE, (1, 0, -n * .004, 0, 1, -n * .011)).filter(ImageFilter.GaussianBlur(n * .011))
        y = np.arange(n, dtype=np.float32)[:, None]; rampe = np.clip((y - (bb[3] - h * .16)) / (h * .16), 0, 1)
        sa = (np.asarray(m).astype(np.float32) / 255 * rampe * schatten * 255).astype(np.uint8)
        s = Image.new('RGBA', im.size, (24, 62, 130, 0)); s.putalpha(Image.fromarray(sa)); s.alpha_composite(bild); bild = s
    return bild
