# python3 zuschnitt.py roh.png ziel.png groesse [rand]  – auf Alpha-Kasten zuschneiden, quadratisch mittig, verkleinern
import sys; from PIL import Image
def zuschnitt(src, n, rand=.06):
    im = Image.open(src).convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox(); im = im.crop(bb)
    s = int(round(max(im.size) / (1 - 2 * rand))); q = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    q.alpha_composite(im, ((s - im.size[0]) // 2, (s - im.size[1]) // 2)); return q.resize((n, n), Image.LANCZOS)
if __name__ == '__main__': zuschnitt(sys.argv[1], int(sys.argv[3]), float(sys.argv[4]) if len(sys.argv) > 4 else .06).save(sys.argv[2])
