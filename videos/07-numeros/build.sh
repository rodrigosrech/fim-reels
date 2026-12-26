#!/bin/sh
# One command: «Números» (fim., Criativo 07), all 3D (three.js, software WebGL) with a 2D layer (captions, number tags, the fim. app,
# the end card), 1080×1920, 30 fps, ≈115 s.
#   sh build.sh   fonts check, voice (if missing), logos, timeline, film.js, events, picture (five parts, rendered apart and joined
#                 losslessly), score + voice mix, subtitles, master (−14 LUFS), reading check, poster
# Run from anywhere inside the kit; the library and ffmpeg are found by ferramentas/caminhos.sh (installed by setup/instalar.sh).
# The picture is slow (≈2.7 s a frame with 4 workers: ≈2.6 h in all). Each part is kept in out/part_N.mp4 and only the missing ones
# are rendered; to redo some: PARTS="2 4" sh build.sh (parts: 1 wake…card, 2 phone and feed, 3 dark, reflection and fim., 4 guitar and
# Harvard, 5 morning, the question and the end card).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
KIT=$HERE; while [ "$KIT" != / ] && [ ! -f "$KIT/ferramentas/caminhos.sh" ]; do KIT=$(dirname "$KIT"); done
. "$KIT/ferramentas/caminhos.sh"
NAME=fim-numeros
SIZE=1080x1920
FPS=30
WORKERS=${WORKERS:-4}
cd "$LIB"

# fonts (OFL): Newsreader and Inter (the fim. app and the comment field: the .woff2 files of the fim. design system, kept in fonts/) and\n# Montserrat (the captions and the number tags)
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

# picture: five parts, cut on shot changes (the first frame of the phone, the dark screen, the guitar and the morning)
mkdir -p "$HERE/out"
CUTS=$("$PY" -c "import json,math;D=json.load(open('$HERE/events.json'));E=D['ev'];f=lambda i:[e['t'] for e in E if e['type']=='scene' and e['id']==i][0];r=lambda t:'%.6f'%(math.ceil(t*$FPS-1e-6)/$FPS);print(' '.join(['0']+[r(f(i)) for i in ('phone','dark','guitar','morning')]+['%.6f'%D['dur']]))")
set -- $CUTS; LIST="$HERE/out/parts.txt"; : > "$LIST"; N=1
while [ $# -ge 2 ]; do
  PART="$HERE/out/part_$N.mp4"
  case " $PARTS " in *" $N "*) rm -f "$PART";; esac
  [ -f "$PART" ] || node core/render/video.mjs "$HERE" --fps $FPS --workers "$WORKERS" --size $SIZE --q "from=$1&to=$2" --out "$PART"
  echo "file '$PART'" >> "$LIST"; shift; N=$((N + 1))
done
ffmpeg -v error -y -f concat -safe 0 -i "$LIST" -c copy "$HERE/out/video.mp4"

# score + clean hits (no noise) + voice, subtitles, master
STEMS=1 "$PY" "$HERE/mix.py"                      # STEMS: out/stem_*.wav too, for ferramentas/checagens/checar.py mix
"$PY" core/render/srt.py "$HERE/subs.json" "$HERE/subtitles_pt.srt"
sh "$HERE/tools/master.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4"      # −14 LUFS (fixed gain + limiter; see tools/master.sh), no grain

# reading time of every on-screen text
node core/render/readcheck.mjs "$HERE" --size $SIZE --q nogl=1 > "$HERE/out/readcheck.txt" || { cat "$HERE/out/readcheck.txt"; echo "✗ readcheck: texto rápido demais na tela (out/readcheck.txt)"; exit 1; }
echo "readcheck ok"

# poster: the wide room with a number over every object, the caption "Não é o preço." (POSTER_T s)
ffmpeg -v error -y -ss ${POSTER_T:-5.3} -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
