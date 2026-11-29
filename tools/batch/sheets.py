# Contact sheets: one still per exercise, 6 x 5 per page.
# Usage: python3 tools/batch/sheets.py <ids.txt> <out-dir> <label>   (stills from $RR_MEDIA/frames)
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
ids = [l.strip() for l in open(sys.argv[1]) if l.strip()]
out = sys.argv[2]; os.makedirs(out, exist_ok=True)
label = sys.argv[3] if len(sys.argv) > 3 else 'batch'
FR = os.path.join(os.environ.get('RR_MEDIA', '/home/claude/batch/media'), 'frames')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
W, H, C, R = 320, 260, 6, 5
for s in range(0, len(ids), C * R):
    page = Image.new('RGB', (W * C, H * R), (20, 22, 26)); d = ImageDraw.Draw(page)
    for k, i in enumerate(ids[s:s + C * R]):
        x, y = (k % C) * W, (k // C) * H
        p = f'{FR}/{i}.jpg'
        if os.path.exists(p):
            im = Image.open(p).convert('RGB'); im.thumbnail((W - 6, H - 30)); page.paste(im, (x + 3, y + 3))
        n = open(p[:-4] + '.txt').read() if os.path.exists(p[:-4] + '.txt') else i
        d.text((x + 6, y + H - 24), f'{s + k + 1}. {n}'[:38], font=F, fill=(47, 209, 192))
    page.save(f'{out}/{label}-sheet-{s // (C * R) + 1:02d}.jpg', quality=82)
print('sheets', (len(ids) + C * R - 1) // (C * R))
