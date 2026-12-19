# Sourced by every build.sh of the kit (". ferramentas/caminhos.sh" with KIT set): where the library and the tools are.
# Layout (cloud sessions and setup/instalar.sh): the kit, the library and the tools side by side in one folder:
#   <base>/fim-reels   this kit
#   <base>/lemo-opuscar   the Lemo-Opuscar library (render, sampler, sfx), pinned by setup/instalar.sh
#   <base>/fim-tools      ffmpeg (bin/) and the speech-recognition model (asr/)
# Override any of them with LIB, FIM_TOOLS, FIM_ASR. By hand, from any folder inside the kit: . <kit>/ferramentas/caminhos.sh
if [ -z "$KIT" ]; then KIT=$(pwd); while [ "$KIT" != / ] && [ ! -f "$KIT/ferramentas/caminhos.sh" ]; do KIT=$(dirname "$KIT"); done; fi
BASE=$(dirname "$KIT")
LIB=${LIB:-$BASE/lemo-opuscar}
FIM_TOOLS=${FIM_TOOLS:-$BASE/fim-tools}
FIM_ASR=${FIM_ASR:-$FIM_TOOLS/asr/sherpa-onnx-whisper-small}
[ -d "$FIM_TOOLS/bin" ] && PATH="$FIM_TOOLS/bin:$PATH"
export KIT LIB FIM_TOOLS FIM_ASR PATH
[ -f "$LIB/core/render/video.mjs" ] || { echo "✗ biblioteca não encontrada em $LIB. Rode: bash $KIT/setup/instalar.sh (veja setup/CONFIGURAR.md)"; exit 1; }
[ -x "$LIB/.venv/bin/python" ] || { echo "✗ $LIB/.venv sem Python. Rode: bash $KIT/setup/instalar.sh"; exit 1; }
v=$(ffmpeg -version 2>/dev/null | head -1 | sed -n 's/^ffmpeg version n\{0,1\}\([0-9]*\).*/\1/p')
[ -n "$v" ] && [ "$v" -ge 7 ] 2>/dev/null || echo "! ffmpeg 7 ou mais novo não encontrado no PATH (ou versão de desenvolvimento): o master pode falhar. Rode setup/instalar.sh."
PY="$LIB/.venv/bin/python"
