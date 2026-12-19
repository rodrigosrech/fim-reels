#!/bin/sh
# Confere se o kit está pronto nesta sessão: biblioteca, Python, ffmpeg, reconhecimento de fala, o render (um quadro do modelo)
# e a voz (um pedido curto ao Gemini TTS com a chave salva no ambiente).
#   sh ferramentas/conferir.sh            (sem a voz: sh ferramentas/conferir.sh --sem-voz)
KIT=$(cd "$(dirname "$0")/.." && pwd); . "$KIT/ferramentas/caminhos.sh"
OK=1; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok() { echo "✓ $1"; }; ruim() { echo "✗ $1"; OK=0; }
ok "biblioteca: $LIB ($(cd "$LIB" && git rev-parse --short HEAD 2>/dev/null))"
"$PY" -c "import numpy, scipy, soundfile, soxr, PIL, numba, sherpa_onnx" 2>/dev/null && ok "Python e pacotes" || ruim "faltam pacotes no Python da biblioteca: rode bash setup/instalar.sh"
for i in vsco2ce vcsl freepats; do [ -d "$LIB/core/audio/instruments/$i" ] || ruim "faltam os instrumentos $i: rode bash setup/instalar.sh"; done
ffmpeg -version 2>/dev/null | head -1 | grep -q "version" && ok "$(ffmpeg -version | head -1 | cut -d' ' -f1-3)" || ruim "sem ffmpeg"
[ -f "$FIM_ASR/small-encoder.int8.onnx" ] && ok "reconhecimento de fala" || ruim "sem o reconhecimento de fala em $FIM_ASR: rode bash setup/instalar.sh"
# o render: um quadro do modelo, numa cópia temporária
cp -R "$KIT/modelo/desliga" "$T/m" && rm -rf "$T/m/out"
if "$PY" "$T/m/tools/brand.py" >/dev/null && sh "$T/m/src/assemble.sh" >/dev/null && \
   (cd "$LIB" && node core/render/still.mjs "$T/m" 30 --size 1080x1920 --out "$T/q" >/dev/null 2>&1) && ls "$T"/q/*.jpg >/dev/null 2>&1; then
  ok "render (um quadro do modelo em 30 s)"
else ruim "o render não funcionou: rode  cd $LIB && node core/render/still.mjs $KIT/modelo/desliga 30  para ver o erro"; fi
if [ "$1" != "--sem-voz" ]; then
  if "$PY" "$KIT/modelo/desliga/tools/gemini_tts.py" --voice Charon --out "$T/v.wav" "Teste." >/dev/null 2>"$T/err"; then ok "voz (Gemini, Charon)"
  else ruim "voz: $(tail -c 300 "$T/err"). Erro 401/403: a chave da Gemini não está salva no ambiente (setup/CONFIGURAR.md, passo 4). 429: a cota do dia acabou."; fi
fi
[ $OK = 1 ] && echo "kit pronto." || { echo "kit com problema (acima)."; exit 1; }
