#!/usr/bin/env python3
"""
Image pipeline for Yogara (run after adding or replacing photos):

    pip install pillow
    python3 scripts/optimize_images.py

For every photo in public/images/poses and public/images/hero it
  1. shrinks the original in place (max 1100 px wide for poses, 2000 for hero),
     flattens transparency and re-saves it as a progressive JPEG,
  2. writes WebP copies at several widths into an `optimized/` sub-folder, and
  3. for poses, writes optimized/manifest.json with the intrinsic size and a tiny
     blurred placeholder (LQIP) per photo, which the app uses for instant previews.

It is idempotent: running it again on already optimised files changes nothing important.
"""
import base64, io, json, os, sys
from PIL import Image, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'images')
SETS = {
    'poses': {'max': 1100, 'widths': [320, 480, 720], 'manifest': True},
    'hero': {'max': 2000, 'widths': [800, 1280, 1920], 'manifest': False},
}
EXT = ('.jpg', '.jpeg', '.png')

def flatten(im):
    im = ImageOps.exif_transpose(im)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGB', im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert('RGB')

def resized(im, width):
    if im.width <= width:
        return im.copy()
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)

def lqip(im):
    small = resized(im, 24)
    buf = io.BytesIO()
    small.save(buf, 'WEBP', quality=40, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()

def main():
    saved_total = 0
    for name, cfg in SETS.items():
        folder = os.path.join(ROOT, name)
        out = os.path.join(folder, 'optimized')
        os.makedirs(out, exist_ok=True)
        manifest = {}
        for f in sorted(os.listdir(folder)):
            if not f.lower().endswith(EXT) or f.startswith(('.', '_')):
                continue
            path = os.path.join(folder, f)
            stem = os.path.splitext(f)[0]
            before = os.path.getsize(path)
            im = flatten(Image.open(path))
            master = resized(im, cfg['max'])
            if before > 150_000 or master.size != im.size or Image.open(path).mode != 'RGB':
                tmp = path + '.tmp'
                master.save(tmp, 'JPEG', quality=82, optimize=True, progressive=True)
                if os.path.getsize(tmp) < before or master.size != im.size:
                    os.replace(tmp, path)
                else:
                    os.remove(tmp)
            after = os.path.getsize(path)
            saved_total += before - after
            widths = [w for w in cfg['widths'] if w < master.width] + [master.width]
            for w in widths:
                resized(master, w).save(os.path.join(out, f'{stem}-{w}.webp'), 'WEBP', quality=78, method=6)
            if cfg['manifest']:
                manifest[stem] = {'w': master.width, 'h': master.height, 'widths': widths, 'lqip': lqip(master)}
            print(f'{name}/{f}: {before // 1024} KB -> {after // 1024} KB, webp {widths}')
        if cfg['manifest']:
            with open(os.path.join(out, 'manifest.json'), 'w') as fh:
                json.dump(manifest, fh, separators=(',', ':'), sort_keys=True)
    print(f'Saved {saved_total // 1024} KB on the originals alone.')

if __name__ == '__main__':
    sys.exit(main())
