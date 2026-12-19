#!/bin/sh
# One command: «O centro» (fim.), Stick-figure Explainer, 1080×1920, 60 fps, ≈120 s.
#   sh films/fim-centro/build.sh   fonts (if missing), voice (if missing), timeline, events, picture,
#                                         score + voice mix, subtitles, master (−14 LUFS), reading check, poster
# Run from anywhere; LIB defaults to the library root two folders up. mux.sh needs ffmpeg 7 or newer on PATH.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
NAME=fim-o-centro
SIZE=1080x1920
WORKERS=${WORKERS:-4}
cd "$LIB"

# font (OFL): Jost from github.com/google/fonts
if [ ! -f "$HERE/fonts/Jost.ttf" ]; then
  mkdir -p "$HERE/fonts"
  curl -sfL -o "$HERE/fonts/Jost.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/jost/Jost%5Bwght%5D.ttf"
fi

# voice: Gemini TTS, voice "Charon" (voice/script_gemini.json): one take per chunk, cut into one WAV per line.
# The raw takes are kept in voice/gemini_raw/ (no API call while they are there; a new take needs GEMINI_API_KEY and ffmpeg on PATH);
# the cut points in voice/gemini_raw/cuts.json were placed by hand and checked by speech recognition; every last cut sits
# before the short glitch Gemini leaves at the end of each take.
if [ ! -f "$HERE/voice/l01.wav" ] || [ ! -f "$HERE/voice/l24.wav" ]; then
  "$PY" "$HERE/tools/gemini_voice.py"
fi

# timeline (voice durations → timeline.js + subs.json), events, picture
"$PY" "$HERE/tools/timeline.py"
node core/render/events.mjs "$HERE" --size $SIZE
node core/render/video.mjs "$HERE" --fps 60 --workers "$WORKERS" --size $SIZE --out "$HERE/out/video.mp4"

# score + clean pitched foley (no noise) + voice, subtitles, master
"$PY" "$HERE/mix.py"
"$PY" core/render/srt.py "$HERE/subs.json" "$HERE/subtitles_pt.srt"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 60 0      # −14 LUFS, no grain

# reading time of every on-screen text
node core/render/readcheck.mjs "$HERE" --size $SIZE > "$HERE/out/readcheck.txt" && echo "readcheck ok"

# poster: the split bullet and the untouched centre (POSTER_T s)
ffmpeg -v error -y -ss ${POSTER_T:-5.2} -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
