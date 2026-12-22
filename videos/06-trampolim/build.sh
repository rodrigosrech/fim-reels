#!/bin/sh
# One command: «Trampolim» (fim., Criativo 06): a 3D hook (the bullet and the indestructible trampoline) + 2D animation in the
# fim. design system (v7), 1080×1920, 60 fps, ≈52 s.
#   sh build.sh   fonts check, voice (if missing), logos, timeline, film.js, events, picture (the 3D hook and the 2D film rendered
#                 apart, joined losslessly), score + voice mix, subtitles, master (−14 LUFS), reading check, poster
# Run from anywhere inside the kit; the library and ffmpeg are found by ferramentas/caminhos.sh (installed by setup/instalar.sh).
# Skip the slow 3D hook render when only the 2D part changed: KEEP_HOOK=1 sh build.sh (reuses out/part_hook.mp4).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
KIT=$HERE; while [ "$KIT" != / ] && [ ! -f "$KIT/ferramentas/caminhos.sh" ]; do KIT=$(dirname "$KIT"); done
. "$KIT/ferramentas/caminhos.sh"
NAME=fim-trampolim
SIZE=1080x1920
FPS=60
WORKERS=${WORKERS:-4}
cd "$LIB"

# fonts (OFL): Newsreader and Inter (the film: the .woff2 files of the fim. design system, kept in fonts/) and Montserrat (the hook's captions)
mkdir -p "$HERE/fonts"
for f in Newsreader.woff2 Newsreader-Italic.woff2 Inter.woff2; do [ -f "$HERE/fonts/$f" ] || { echo "missing fonts/$f (from the fim. design system)"; exit 1; }; done
[ -f "$HERE/fonts/Montserrat.ttf" ] || curl -sfL -o "$HERE/fonts/Montserrat.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf"

# voice: Gemini TTS, voice "Charon" (voice/script_gemini.json): one take per chunk, cut into one WAV per line.
# The raw takes are kept in voice/gemini_raw/ (no API call while they are there; a new take needs GEMINI_API_KEY and ffmpeg on PATH);
# the cut points in voice/gemini_raw/cuts.json were placed by hand and checked by speech recognition; every last cut sits
# before the short glitch Gemini leaves at the end of each take (B and D are the second takes; the first ones are kept as B0/D0).
FIRST=$("$PY" -c "import json;S=json.load(open('$HERE/voice/script_gemini.json'));L=[l['id'] for c in S['chunks'] for l in c['lines']];print(L[0],L[-1]) if L else 0")
[ -n "$FIRST" ] || { echo "✗ voice/script_gemini.json ainda sem falas: escreva nele o roteiro aprovado (metodo/voz.md)"; exit 1; }
if [ ! -f "$HERE/voice/${FIRST% *}.wav" ] || [ ! -f "$HERE/voice/${FIRST#* }.wav" ]; then
  "$PY" "$HERE/tools/gemini_voice.py"
fi

# the official logos (brand/*.svg) → src/brand.js (paths + the symbol's measured centre line)
"$PY" "$HERE/tools/brand.py"

# timeline (voice durations → timeline.js + subs.json), film.js (from src/), events
"$PY" "$HERE/tools/timeline.py"
sh "$HERE/src/assemble.sh"
node core/render/events.mjs "$HERE" --size $SIZE

# picture: the 3D hook (slow, software WebGL) and the 2D film are rendered apart, split on the first frame after the cut, then joined
SPLIT=$("$PY" -c "import json,math;E=json.load(open('$HERE/events.json'))['ev'];t=[e['t'] for e in E if e['type']=='cut2d'][0];print('%.6f'%(math.ceil(t*$FPS-1e-6)/$FPS))")
[ -n "$KEEP_HOOK" ] && [ -f "$HERE/out/part_hook.mp4" ] || node core/render/video.mjs "$HERE" --fps $FPS --workers "$WORKERS" --size $SIZE --q "to=$SPLIT" --out "$HERE/out/part_hook.mp4"
node core/render/video.mjs "$HERE" --fps $FPS --workers "$WORKERS" --size $SIZE --q "from=$SPLIT" --out "$HERE/out/part_film.mp4"
# joined in one colour range: the 3D part comes out tagged limited (tv), the 2D part full (pc); a plain concat made ffmpeg
# reinitialise its filters at the cut and lose a frame there
ffmpeg -v error -y -i "$HERE/out/part_hook.mp4" -i "$HERE/out/part_film.mp4" \
  -filter_complex "[0:v]scale=out_range=pc,format=yuvj420p,setparams=range=pc[a];[1:v]scale=out_range=pc,format=yuvj420p,setparams=range=pc[b];[a][b]concat=n=2:v=1:a=0[v]" \
  -map "[v]" -c:v libx264 -preset slow -crf 12 -color_range pc "$HERE/out/video.mp4"

# score + clean hits (no noise) + voice, subtitles, master
STEMS=1 "$PY" "$HERE/mix.py"                      # STEMS: out/stem_*.wav too, for ferramentas/checagens/checar.py mix
"$PY" core/render/srt.py "$HERE/subs.json" "$HERE/subtitles_pt.srt"
sh "$HERE/tools/master.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4"      # −14 LUFS (fixed gain + limiter; see tools/master.sh), no grain

# reading time of every on-screen text
node core/render/readcheck.mjs "$HERE" --size $SIZE > "$HERE/out/readcheck.txt" || { cat "$HERE/out/readcheck.txt"; echo "✗ readcheck: texto rápido demais na tela (out/readcheck.txt)"; exit 1; }
echo "readcheck ok"

# poster: the dummy aiming at the trampoline with the top caption, before the first spoken word (POSTER_T s)
ffmpeg -v error -y -ss ${POSTER_T:-0.18} -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
