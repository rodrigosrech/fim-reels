#!/bin/sh
# The master for «Trampolim»: master.sh video.mp4 mix.wav out.mp4
# Same picture and audio settings as core/render/mux.sh (x264 slow crf 19, 60 fps, AAC 256k, −14 LUFS, true-peak limiter at
# −1.6 dBFS run at 192 kHz), but the loudness is set with one fixed gain measured here instead of ffmpeg's loudnorm: with this
# mix, ffmpeg 9 left holes in the audio timestamps right after the cut (3 s with loudnorm's dynamic mode, 10 ms with the video filters
# in the same pass).
# Checks at the end: no hole in the audio packets, loudness and true peak.
set -e
LC_ALL=C; export LC_ALL
V="$1"; A="$2"; O="$3"
I=$(ffmpeg -hide_banner -nostats -i "$A" -af ebur128=peak=true -f null - 2>&1 | awk '$1 == "I:" { v = $2 } END { print v }')
G=$(awk -v i="$I" 'BEGIN { printf "%.2f", -14 - i }')
LIM=$(awk 'BEGIN { printf "%.4f", 10 ^ (-1.6 / 20) }')
echo "master: mix $I LUFS, gain $G dB"
TMP="$O.$$.part.mp4"; TV="$O.$$.v.mp4"; trap 'rm -f "$TMP" "$TV"' EXIT
# two passes: the picture alone, then the sound on the copied picture (in one pass with the video filters, ffmpeg dropped 10 ms of audio)
ffmpeg -y -loglevel error -i "$V" -vf "fps=60,format=yuv420p" -c:v libx264 -preset slow -crf 19 -r 60 -an "$TV"
ffmpeg -y -loglevel error -i "$TV" -i "$A" -map 0:v -map 1:a -c:v copy \
  -af "volume=${G}dB,aresample=192000,alimiter=limit=$LIM:attack=10:release=200:level=disabled:latency=1,aresample=48000" \
  -c:a aac -b:a 256k -movflags +faststart -shortest "$TMP"
mv -f "$TMP" "$O"
HOLES=$(ffprobe -v error -select_streams a -show_entries packet=pts_time -of csv=p=0 "$O" | awk -F, 'NR > 1 && $1 - p > .025 { n++ } { p = $1 } END { print n + 0 }')
echo "master: holes in the audio: $HOLES"
ffmpeg -hide_banner -nostats -i "$O" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | head -2
[ "$HOLES" = 0 ] || { echo "master: the audio has holes" >&2; exit 1; }
echo "$O"
