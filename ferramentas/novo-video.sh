#!/bin/sh
# Um vídeo novo a partir do modelo (Criativo 05 «Desliga»): copia modelo/desliga para videos/<pasta> sem os arquivos gerados,
# sem a voz e sem o roteiro falado (o perfil da voz fica), e troca o nome do MP4 para fim-<nome>.mp4.
#   sh ferramentas/novo-video.sh <pasta> <nome>        ex.: sh ferramentas/novo-video.sh 06-cafe cafe  →  videos/06-cafe, fim-cafe.mp4
set -e
KIT=$(cd "$(dirname "$0")/.." && pwd)
[ -n "$1" ] && [ -n "$2" ] || { echo "uso: sh ferramentas/novo-video.sh <pasta> <nome>     (ex.: 06-cafe cafe)"; exit 1; }
case "$1$2" in *[!a-z0-9-]*) echo "✗ use só letras minúsculas, números e hífen (sem acento, sem espaço)"; exit 1;; esac
D="$KIT/videos/$1"
[ ! -e "$D" ] || { echo "✗ $D já existe"; exit 1; }
mkdir -p "$KIT/videos"
cp -R "$KIT/modelo/desliga" "$D"
cd "$D"
rm -rf out entrega stills __pycache__ tools/__pycache__ film.js fim-*.mp4 poster.jpg events.json timeline.js subs.json subtitles_pt.srt \
  voice/*.wav voice/dur.json voice/gaps.json voice/gemini_raw
sed "s/^NAME=fim-desliga$/NAME=fim-$2/" build.sh > build.sh.new && mv build.sh.new build.sh
# o roteiro falado sai; o perfil da voz (a identidade do Charon), o modelo e a voz ficam
PYX="$KIT/../lemo-opuscar/.venv/bin/python"; [ -x "$PYX" ] || PYX=python3
"$PYX" - "$D/voice/script_gemini.json" <<'EOF'
import json, sys
p = sys.argv[1]; S = json.load(open(p, encoding='utf-8')); S['chunks'] = []
json.dump(S, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
EOF
echo "✓ videos/$1 criado a partir do modelo (o MP4 vai se chamar fim-$2.mp4)"
echo "  Agora: o roteiro aprovado em voice/script_gemini.json (chunks), o TREATMENT.md, o gancho (hook.js), as cenas (src/), a trilha (mix.py)"
echo "  e o CREDITS. O passo a passo está em .claude/skills/novo-criativo/SKILL.md."
