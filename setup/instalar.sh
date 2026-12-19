#!/bin/bash
# Kit fim. — instalação. Deixa pronto, AO LADO do kit (na mesma pasta que contém fim-reels/):
#   lemo-opuscar/   a biblioteca Lemo-Opuscar (render dos quadros, sampler da trilha, efeitos), fixada no commit testado com o kit
#   fim-tools/bin   ffmpeg 8+ (build estática)
#   fim-tools/asr   o reconhecimento de fala offline (Whisper small), usado pelas checagens
# Como script de setup do ambiente na nuvem (ver setup/CONFIGURAR.md), ele começa na pasta dos repositórios. À mão:
#   bash fim-reels/setup/instalar.sh            (ou: bash instalar.sh /caminho/da/pasta-base)
# Pode rodar quantas vezes quiser: o que já está instalado é pulado. Leva uns 10 minutos na primeira vez (≈ 2,5 GB).
set -e
if [ -n "$1" ]; then BASE=$1
elif [ -d fim-reels/setup ]; then BASE=$(pwd)
else BASE=$(cd "$(dirname "$0")/../.." && pwd); fi
cd "$BASE"
LIB_REPO=https://github.com/lemomo-ai/lemo-opuscar.git
LIB_COMMIT=439b98af08b04400f8fd8a8dd19cd773c0c96532          # a versão da biblioteca com que o Desliga foi feito
echo "kit fim.: instalando em $BASE"

# 1. a biblioteca (sem as demos dos estilos e a galeria: não são usadas)
if [ ! -f lemo-opuscar/core/render/video.mjs ]; then
  rm -rf lemo-opuscar
  git clone --quiet --filter=blob:none --no-checkout "$LIB_REPO" lemo-opuscar
  (cd lemo-opuscar && git sparse-checkout set --no-cone '/*' '!/styles/*/demo/' '!/styleboard/' '!/docs/' && \
    { git checkout --quiet "$LIB_COMMIT" 2>/dev/null || { git fetch --quiet origin "$LIB_COMMIT" && git checkout --quiet FETCH_HEAD; } || \
      { echo "! a versão testada da biblioteca sumiu do GitHub: usando a mais nova (main)"; git checkout --quiet main; }; })
fi
cd lemo-opuscar
[ -f node_modules/.fim-ok ] || { npm install --no-audit --no-fund --loglevel=error && touch node_modules/.fim-ok; }
# o navegador do render (na nuvem ele já vem instalado e isto não faz nada)
node node_modules/playwright-core/cli.js install chromium-headless-shell >/dev/null 2>&1 || echo "! não deu para instalar o navegador do render: se o render falhar, veja setup/CONFIGURAR.md"
# Python: numpy, scipy, soundfile, soxr, pillow, fonttools, numba (trilha) + sherpa-onnx (reconhecimento de fala)
if [ ! -x .venv/bin/python ]; then
  if command -v uv >/dev/null; then uv venv --quiet --python 3.12 .venv; else python3 -m venv .venv; fi
fi
if [ ! -f .venv/.fim-ok ]; then
  if command -v uv >/dev/null; then uv pip install --quiet --python .venv/bin/python -r requirements.txt -r requirements-music.txt sherpa-onnx
  else .venv/bin/python -m pip install --quiet --disable-pip-version-check -r requirements.txt -r requirements-music.txt sherpa-onnx; fi
  touch .venv/.fim-ok
fi
# os instrumentos da trilha (amostras CC0): orquestra de câmara, percussão, harpa, kalimba (≈ 1,1 GB)
for lib in vsco2ce vcsl freepats; do
  [ -d "core/audio/instruments/$lib" ] || sh tools/fetch.sh instruments "$lib"
done
cd "$BASE"

# 2. ffmpeg (a build estática mais nova da série 9 ou 8; a do sistema costuma ser antiga demais)
mkdir -p fim-tools/bin fim-tools/asr
if ! fim-tools/bin/ffmpeg -version >/dev/null 2>&1; then
  T=$(mktemp -d)
  for f in ffmpeg-n9.1-latest-linux64-gpl-9.1 ffmpeg-n9.0-latest-linux64-gpl-9.0 ffmpeg-n8.1-latest-linux64-gpl-8.1 ffmpeg-master-latest-linux64-gpl; do
    if curl -sfL --retry 3 -o "$T/f.tar.xz" "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/$f.tar.xz"; then
      tar -xJf "$T/f.tar.xz" -C "$T" && cp "$T/$f/bin/ffmpeg" "$T/$f/bin/ffprobe" fim-tools/bin/ && break
    fi
  done
  rm -rf "$T"
  fim-tools/bin/ffmpeg -version >/dev/null 2>&1 || { echo "✗ não deu para baixar o ffmpeg"; exit 1; }
fi

# 3. o reconhecimento de fala das checagens (só os arquivos int8: ≈ 360 MB). Sem ele o vídeo sai, mas sem as checagens de voz.
M=fim-tools/asr/sherpa-onnx-whisper-small
if [ ! -f "$M/small-encoder.int8.onnx" ]; then
  if curl -sfL --retry 3 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.tar.bz2 | tar -xjf - -C fim-tools/asr; then
    rm -f "$M/small-encoder.onnx" "$M/small-decoder.onnx"; rm -rf "$M/test_wavs"
  else echo "! não deu para baixar o reconhecimento de fala: as checagens de voz não vão rodar"; fi
fi

echo "✓ kit fim. pronto: biblioteca em $BASE/lemo-opuscar, ferramentas em $BASE/fim-tools ($(fim-tools/bin/ffmpeg -version | head -1 | cut -d' ' -f1-3))"
