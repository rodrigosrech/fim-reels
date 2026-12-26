"""The archive footage of «Promessa quebrada»: footage.json -> out/footage/<id>/0001.jpg … (24 fps, 1000×750, the film window).

The films are public domain (Prelinger Archives and The Great Train Robbery, 1903, all on the Internet Archive). The MP4s are not in
git (they are big): download each item's MP4 (the "item" in footage.json, https://archive.org/details/<item>) into one folder and pass it.
    python tools/footage.py --src /path/to/films            # extracts what is missing
    python tools/footage.py --src /path/to/films --force    # all again
    python tools/footage.py --sheet out/footage_sheet.jpg   # first, middle and last frame of every clip, to check the picks
"""
import argparse, json, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = shutil.which('ffmpeg') or os.path.join(HERE, '../../../fim-tools/bin/ffmpeg')

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--src'); ap.add_argument('--force', action='store_true'); ap.add_argument('--sheet'); ap.add_argument('--only')
    a = ap.parse_args()
    clips = json.load(open(os.path.join(HERE, 'footage.json')))
    if a.only: clips = [c for c in clips if c['id'] in a.only.split(',')]
    out = os.path.join(HERE, 'out', 'footage')
    if a.src:
        for c in clips:
            d = os.path.join(out, c['id']); n = round(c['dur'] * 24)
            if not a.force and os.path.isdir(d) and len(os.listdir(d)) >= n: continue
            shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
            vf = (f"crop={c['crop']}," if c.get('crop') else '') + 'fps=24,scale=1000:750:flags=lanczos,unsharp=5:5:0.35,setsar=1'
            subprocess.run([FF, '-v', 'error', '-y', '-ss', str(c['ss']), '-i', os.path.join(a.src, c['src']), '-t', str(c['dur'] + .1),
                            '-vf', vf, '-frames:v', str(n), '-q:v', '3', os.path.join(d, '%04d.jpg')], check=True)
            print(c['id'], len(os.listdir(d)), 'frames')
    if a.sheet:
        import glob; tiles = []
        for c in clips:
            fs = sorted(glob.glob(os.path.join(out, c['id'], '*.jpg')))
            if fs: tiles += [fs[0], fs[len(fs) // 2], fs[-1]]
        lst = os.path.join(out, '_sheet.txt')
        with open(lst, 'w') as f:
            for p in tiles: f.write(f"file '{p}'\nduration 1\n")
        subprocess.run([FF, '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', 'scale=320:240,tile=6x%d' % ((len(tiles) + 5) // 6),
                        '-frames:v', '1', a.sheet], check=True)
        os.remove(lst); print('sheet', a.sheet)

if __name__ == '__main__': sys.exit(main())
