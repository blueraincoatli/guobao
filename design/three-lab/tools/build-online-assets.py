"""Offline size derivatives of released artwork and OFL fonts. Run after art/font updates."""
from io import BytesIO
from pathlib import Path
from PIL import Image
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[2] / 'flow-v1'
out = root / 'cloudflare/assets/compact'
out.mkdir(exist_ok=True)

# Preserve the independent RGB channels in the packed metal surface maps.
for name, size in [('machining', (320, 320)), ('foundry-radiance', (512, 256))]:
    image = Image.open(root / 'three-lab/assets/boot' / (name + '.webp'))
    image.resize(size, Image.Resampling.LANCZOS).save(out / (name + '.webp'), lossless=True, method=4)

# One request for all 48 real parts, independent of the deal. Keep the
# alpha channel and framing of the large texture for seamless replacement.
with (root / 'three-lab/assets/hand.bin').open('wb') as pack:
    for path in sorted((root / 'three-lab/assets/cards-v3').glob('*.webp')):
        image = Image.open(path).resize((96, 96), Image.Resampling.LANCZOS)
        data = BytesIO()
        image.save(data, 'WEBP', quality=75, method=6, alpha_quality=65)
        assert len(path.stem) == 3
        pack.write(path.stem.encode('ascii'))
        pack.write(data.tell().to_bytes(2, 'little'))
        pack.write(data.getvalue())

for path in (root / 'three-lab/marks').glob('*.png'):
    image = Image.open(path)
    image.thumbnail((512, 512), Image.Resampling.LANCZOS)
    image.save(out / (path.stem + '.webp'), quality=88, method=6)

for path in (root / 'assets').glob('fighter-*.webp'):
    image = Image.open(path)
    image.thumbnail((380, 600), Image.Resampling.LANCZOS)
    image.save(out / path.name, quality=83, method=6)

texts = [''.join(chr(c) for c in range(32,127))]
for pattern in ('*.js','*.html','pages/*.js','game/*.js','three-lab/index.html','../three-lab/src/*.ts'):
    texts.extend(p.read_text(encoding='utf-8') for p in root.glob(pattern))
for source, name in [('fusion-pixel-12px-proportional-zh_hans.otf.woff2','pixel'),('Doto.ttf','digits')]:
    font = TTFont(root / 'assets/fonts' / source, recalcTimestamp=False)
    sub = subset.Subsetter()
    sub.populate(text=''.join(texts))
    sub.subset(font)
    for record in font['name'].names:
        if record.nameID in (1,3,4,6,16):
            record.string = ('GuobaoUI-' + name).encode(record.getEncoding())
    font.flavor = 'woff2'
    font.save(out / (name + '.woff2'))
