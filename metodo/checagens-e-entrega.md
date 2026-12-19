# Checagens e entrega

Nada é entregue sem passar pelas checagens. No relatório de entrega, diga o que foi checado e o resultado, inclusive o que não passou.

## As checagens
`sh ferramentas/py ferramentas/checagens/checar.py <pasta-do-video> voz|mix|final|tudo` (da raiz do kit) (sai com código 1 se algo reprovar):

| Etapa | Quando | O que olha |
|---|---|---|
| `voz` | depois da voz | cada fala: sem estalo, sem silêncio digital no meio, e o reconhecimento de fala ouve o texto do roteiro (≥ 0,88) |
| `mix` | depois do `build.sh` (que roda o `mix.py` com `STEMS=1`) | voz sobre a música em cada cena (≥ 6 dB, alvo 7) e cada fala reconhecida dentro da mixagem |
| `final` | depois do `build.sh` | 1080×1920, quadros, −14 LUFS ±0,6, pico ≤ −1, nenhum buraco no áudio, cada fala ouvida no lugar certo do MP4 (no máximo 2 abaixo do limite), ruído/chiado (no máximo 10 quadros de 20 ms), estalo no fim das falas |

E mais, feitas pelo `build.sh`: o `readcheck` (tempo de leitura de cada texto na tela) e a junção do gancho 3D com o 2D.

Além das checagens automáticas, **olhe**: uma folha de contato do vídeo (um quadro a cada ~2 s) e os quadros das viradas (o corte do
gancho, a entrada do app, o logo). Confira: cada frase com a sua imagem, nada fora do design system, nenhum texto cortado na borda,
nada escondido atrás da legenda ou da interface do Instagram (deixe livres ~250 px embaixo e ~200 px em cima e à direita).

O reconhecedor de fala erra às vezes em nomes ("FIM" vira "a fim", "Reels" vira "re-us"). Se só ele errou e o texto está certo, diga isso
no relatório; não refaça a voz por causa disso.

## A entrega
`sh ferramentas/entregar.sh <pasta-do-video>` roda as checagens (`tudo`) e, se passarem, junta em `<pasta>/entrega/`:
- `fim-<nome>.mp4`: o vídeo, 1080×1920, 60 fps, H.264 + AAC, −14 LUFS;
- `fim-<nome>_legendas.srt`: as legendas (para subir como legenda no Instagram, se quiserem);
- `fim-<nome>_capa.jpg`: a capa (um quadro do gancho, antes da primeira palavra).

Mande os três pelo chat (SendUserFile) e lembre a pessoa de guardar na pasta compartilhada do Drive dos sócios. Os MP4 não vão para o git.
Depois, commit do código, do roteiro e da voz no branch do vídeo, e push.
