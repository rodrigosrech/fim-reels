#!/bin/sh
# One command: «O tubo» (fim.), a 3D hook + Stick-figure Explainer (night), 1080×1920, 60 fps, ≈86 s.
#   sh films/fim-tubo/build.sh   fonts (if missing), voice (if missing), timeline, film.js, events, picture (the 3D hook and the 2D film
#                                 rendered apart, joined losslessly), score + voice mix, subtitles, master (−14 LUFS), reading check, poster
# Run from anywhere; LIB defaults to the library root two folders up. mux.sh needs ffmpeg 7 or newer on PATH.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
NAME=fim-o-tubo
SIZE=1080x1920
FPS=60
WORKERS=${WORKERS:-4}
cd "$LIB"

# fonts (OFL): Jost (the film) and Montserrat (the hook's captions), from github.com/google/fonts
mkdir -p "$HERE/fonts"
[ -f "$HERE/fonts/Jost.ttf" ] || curl -sfL -o "$HERE/fonts/Jost.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/jost/Jost%5Bwght%5D.ttf"
[ -f "$HERE/fonts/Montserrat.ttf" ] || curl -sfL -o "$HERE/fonts/Montserrat.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf"

# voice: Gemini TTS, voice "Charon" (voice/script_gemini.json): one take per chunk, cut into one WAV per line.
# The raw takes are kept in voice/gemini_raw/ (no API call while they are there; a new take needs GEMINI_API_KEY and ffmpeg on PATH);
# the cut points in voice/gemini_raw/cuts.json were placed by hand and checked by speech recognition; every last cut sits
# before the short glitch Gemini leaves at the end of each take. l11 comes from the first take of chunk B ("alt" in cuts.json).
if [ ! -f "$HERE/voice/l01.wav" ] || [ ! -f "$HERE/voice/l17.wav" ]; then
  "$PY" "$HERE/tools/gemini_voice.py"
fi

# timeline (voice durations → timeline.js + subs.json), film.js (from src/), events
"$PY" "$HERE/tools/timeline.py"
sh "$HERE/src/assemble.sh"
node core/render/events.mjs "$HERE" --size $SIZE

# picture: the 3D hook (slow, software WebGL) and the 2D film are rendered apart, split on the first frame after the cut, then joined
SPLIT=$("$PY" -c "import json,math;E=json.load(open('$HERE/events.json'))['ev'];t=[e['t'] for e in E if e['type']=='cut2d'][0];print('%.6f'%(math.ceil(t*$FPS-1e-6)/$FPS))")
node core/render/video.mjs "$HERE" --fps $FPS --workers "$WORKERS" --size $SIZE --q "to=$SPLIT" --out "$HERE/out/part_hook.mp4"
node core/render/video.mjs "$HERE" --fps $FPS --workers "$WORKERS" --size $SIZE --q "from=$SPLIT" --out "$HERE/out/part_film.mp4"
printf "file 'part_hook.mp4'\nfile 'part_film.mp4'\n" > "$HERE/out/parts.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$HERE/out/parts.txt" -c copy "$HERE/out/video.mp4"

# score + clean hits (no noise) + voice, subtitles, master
"$PY" "$HERE/mix.py"
"$PY" core/render/srt.py "$HERE/subs.json" "$HERE/subtitles_pt.srt"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" $FPS 0      # −14 LUFS, no grain

# reading time of every on-screen text
node core/render/readcheck.mjs "$HERE" --size $SIZE > "$HERE/out/readcheck.txt" && echo "readcheck ok"

# poster: the shot, with the hook's caption (POSTER_T s)
ffmpeg -v error -y -ss ${POSTER_T:-1.0} -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
