"""Prancha de contato: junta PNGs/JPGs em grade (QA visual). python -P sheet.py out.png w img1 img2 ..."""
import sys
from PIL import Image

out, w = sys.argv[1], int(sys.argv[2])
ims = [Image.open(p).convert('RGB') for p in sys.argv[3:]]
h = int(w * ims[0].height / ims[0].width)
cols = min(len(ims), 4)
rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * w + (cols - 1) * 6, rows * h + (rows - 1) * 6), (40, 40, 40))
for i, im in enumerate(ims):
    S.paste(im.resize((w, h), Image.LANCZOS), ((i % cols) * (w + 6), (i // cols) * (h + 6)))
S.save(out)
print(out, S.size)
