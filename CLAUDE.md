# Kit fim. — instruções para o Claude

Este repositório é a fábrica dos Reels do **fim.**, o app que tira o vídeo curto infinito (Reels, Shorts, "Para você") do Instagram,
YouTube, TikTok e Facebook e mantém o Direct, os amigos e quem você segue. Lançamento em 31/12/2026. Os vídeos existem para encher
a **fila de espera**: o CTA é sempre "comenta FIM que a gente te manda o link da fila de espera no Direct".

Três pessoas produzem com este kit (os sócios e os primos). Todo vídeo tem que sair com a **mesma voz, a mesma identidade e o
mesmo estilo** dos que já foram aprovados. O modelo é o Criativo 05 «Desliga» (`modelo/desliga/`).

Fale com a pessoa em português do Brasil, de forma direta e curta.

## Primeira sessão de alguém (ou "configura o kit")
Use a skill **`/configurar-kit`** (`.claude/skills/configurar-kit/SKILL.md`): instala, cria o ambiente `fim-reels`, pede a chave da
Gemini pelo formulário seguro, testa a voz, o render e o acesso ao GitHub.

## Para fazer um vídeo novo
Use a skill **`/novo-criativo`** (`.claude/skills/novo-criativo/SKILL.md`): ela tem o passo a passo completo, do roteiro à entrega.
Leia antes, sempre: `metodo/diretrizes.md` (o feedback acumulado dos sócios) e as regras abaixo.

## Regras que não se quebram
1. **Roteiro validado, sem inventar.** O vídeo parte de um Reels que já viralizou (os sócios mandam). Ele é mantido frase por frase,
   na ordem; a única coisa nossa é a parte do fim. (o que o app faz + o CTA), posta num lugar estratégico (antes do momento em que o
   vídeo libera quem está assistindo). Nenhum palavrão. Se faltar o roteiro ou a referência, **avise e não gere nada**.
2. **Aprovação antes de produzir.** Primeiro diga o que entendeu; depois escreva o roteiro em `roteiros/` e espere "aprovar e produzir".
3. **Ritmo de 1,5×.** Os sócios assistiam os primeiros vídeos acelerados. Falas coladas (0,1–0,25 s entre elas), cena = uma frase,
   trilha a 110–126 bpm.
4. **Gancho que não parece anúncio.** Os primeiros segundos parecem um reel aleatório de experimento/curiosidade (3D, legenda nativa
   de Reels, fala em blocos estilo CapCut). O visual do fim. só entra no corte.
5. **A voz é sempre a mesma:** Gemini TTS, voz **Charon**, com o perfil de `metodo/voz.md`. Nunca outra voz, nunca outro modelo de voz
   sem os sócios pedirem.
6. **Design system oficial v7** (`marca/design-system/`): fundo Carvão, off-white como única luz, Newsreader (frases) e Inter (interface),
   Perda/Ganho só em números e palavras-chave, logos oficiais, símbolo e wordmark nunca lado a lado, vídeo assina só com a wordmark,
   grão de filme, sem brilho e sem quique. Detalhes em `metodo/diretrizes.md` e no README do design system.
7. **Trilha emocional, tensa e "apelativa"**, feita em código com instrumentos amostrados; **nenhum ruído** (nada de chiado, estática,
   "rádio fora de estação": efeitos são tons puros). Voz ≈ 7 dB acima da música em toda cena falada.
8. **Checagens antes de entregar** (`ferramentas/checagens/checar.py ... tudo` e o `readcheck`): só entregue o que passou, e diga o que
   foi checado. Se algo não passou, diga isso.
9. **Créditos:** os vídeos são do fim.; nada de crédito da LemoLab/Lemo-Opuscar no vídeo. O arquivo `CREDITS` de cada vídeo lista
   fontes, instrumentos, voz e dados citados.
10. **Segredos:** a chave da Gemini fica só como "network secret" do ambiente (o proxy coloca no pedido). Nunca peça para colarem
    chave no chat, nunca grave chave em arquivo ou variável de ambiente.

## Onde está o quê
| Pasta | O que tem |
|---|---|
| `metodo/` | o método: `diretrizes.md` (feedback dos sócios, a fonte da verdade), `voz.md`, `gancho-e-roteiro.md`, `visual.md`, `trilha-e-mix.md`, `checagens-e-entrega.md` |
| `marca/design-system/` | o design system oficial (Cauã, v7): README, tokens, componentes, fontes, logos |
| `roteiros/` | os roteiros (aprovados e históricos) e o `README.md` com o status de cada um |
| `modelo/desliga/` | o projeto completo do Criativo 05, ponto de partida de todo vídeo novo |
| `videos/` | um projeto por vídeo novo (`sh ferramentas/novo-video.sh <pasta> <nome>`) |
| `ferramentas/` | `novo-video.sh` (vídeo novo a partir do modelo), `entregar.sh` (checa e junta a entrega), `conferir.sh` (o kit está pronto?), `py` (o Python da biblioteca com os caminhos do kit), `caminhos.sh`, `checagens/checar.py` |
| `arquivo/` | o código dos criativos 01–04 (visual antigo, antes do design system: use só como referência de técnica, nunca de estilo) |
| `setup/` | `instalar.sh` (biblioteca, ffmpeg, reconhecimento de fala) e `CONFIGURAR.md` (o ambiente na nuvem) |

## Ambiente
- **"Confere se o kit está pronto"** (ou no começo de toda sessão de produção): `sh ferramentas/conferir.sh`. Ele testa a biblioteca, o
  Python, o ffmpeg, o reconhecimento de fala, o render (um quadro do modelo) e a voz (um pedido curto ao Gemini).
- A biblioteca **Lemo-Opuscar** (render, sampler, efeitos) fica em `../lemo-opuscar`, e o ffmpeg e o reconhecimento de fala em
  `../fim-tools`, instalados por `setup/instalar.sh`. Se não estiverem lá, rode `bash setup/instalar.sh` (leva ~10 min na 1ª vez).
- Os `build.sh` acham tudo sozinhos (`ferramentas/caminhos.sh`). Python: `../lemo-opuscar/.venv/bin/python`.
- A biblioteca tem seus próprios guias (`../lemo-opuscar/AGENTS.md`, `TECHNIQUE.md`, `core/README.md`): consulte para comandos e
  técnica, mas o estilo e o método deste kit mandam. Nunca edite `core/` ou `styles/` da biblioteca: copie para o vídeo.
- O render 3D do gancho é lento na nuvem (WebGL por software: ~13 min para 5 s). Quando só o 2D mudou: `KEEP_HOOK=1 sh build.sh`.
- Os MP4 finais não vão para o git (são grandes): entregue pelo chat e guarde no Drive dos sócios. O código, a voz e o roteiro vão.

## Git (três pessoas no mesmo repositório)
- **Um vídeo = uma pasta `videos/NN-nome/` = um branch `video/NN-nome`.** Nunca mexa na pasta de outro vídeo.
- **Reservar o número** ("reserva o próximo número"): no `main`, `git pull`, o próximo número livre em `roteiros/README.md` com o status
  "em produção" e o nome de quem pediu, commit, push. Se o push for recusado, `git pull --rebase` e tente de novo.
- Um commit por etapa (roteiro aprovado, voz, animação, entrega) e push no branch do vídeo.
- **"Junta no main"** (o vídeo foi aprovado): atualize o status em `roteiros/README.md` para "aprovado e entregue", faça o merge do branch
  no `main` e push (se o push for recusado, `git pull --rebase` e de novo).
- **Feedback novo dos sócios que vale para todos** ("anota nas diretrizes"): grave em `metodo/diretrizes.md`, com a data, direto no `main`.
- Nunca faça commit de MP4, de `out/` ou de chave. O `.gitignore` já cobre os gerados.
