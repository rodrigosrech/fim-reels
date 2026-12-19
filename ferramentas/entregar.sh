#!/bin/sh
# A entrega de um vídeo: roda todas as checagens e, se passarem, junta em <pasta>/entrega/ o MP4, as legendas e a capa.
#   sh ferramentas/entregar.sh videos/<pasta>        (depois de sh build.sh, que deixa o MP4, out/mix.wav e out/stem_*.wav)
set -e
KIT=$(cd "$(dirname "$0")/.." && pwd); . "$KIT/ferramentas/caminhos.sh"
[ -n "$1" ] && [ -f "$1/build.sh" ] || { echo "uso: sh ferramentas/entregar.sh videos/<pasta>"; exit 1; }
V=$(cd "$1" && pwd)
NAME=$(sed -n 's/^NAME=//p' "$V/build.sh")
for f in "$NAME.mp4" subtitles_pt.srt poster.jpg out/mix.wav; do
  [ -f "$V/$f" ] || { echo "✗ falta $f em $V: rode sh build.sh"; exit 1; }
done
"$PY" "$KIT/ferramentas/checagens/checar.py" "$V" tudo || { echo "✗ não entregue: corrija o que reprovou (lista acima) e rode de novo"; exit 1; }
mkdir -p "$V/entrega"
cp "$V/$NAME.mp4" "$V/entrega/$NAME.mp4"
cp "$V/subtitles_pt.srt" "$V/entrega/${NAME}_legendas.srt"
cp "$V/poster.jpg" "$V/entrega/${NAME}_capa.jpg"
echo "✓ entrega pronta em $V/entrega/:"; ls -la "$V/entrega"
