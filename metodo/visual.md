# O visual do fim. (depois do gancho)

A base é o estilo **Stick-figure Explainer** da biblioteca, na versão noite: um boneco de traço off-white sobre o fundo Carvão,
cada frase com uma imagem que mostra exatamente o que é dito, a tela nunca parada. Por cima, o **design system oficial v7**
(`marca/design-system/README.md`, regras resumidas em `metodo/diretrizes.md`). O código de referência é `modelo/desliga/`.

## Onde cada regra mora no código do modelo
| Regra | Onde |
|---|---|
| Cores (tokens do design system) | `rig.js`, objeto `C` (`paper` Carvão, `ink` off-white, `mute` Pedra, `panel` Superfície, `perda`, `ganho`…) |
| Tipo: Newsreader nas frases, Inter na interface | `rig.js`: `SERIF`, `SANS`, `text()` com `serif`/`it` e `*itálico*` no meio da frase; `fontOf` limita Inter a 600 |
| Títulos e rótulos | `src/helpers.js`: `title()` (Newsreader), `label()` (Inter 600, caixa alta, +8%) |
| Logos oficiais | `brand/*.svg` → `tools/brand.py` → `src/brand.js`; desenhados por `symbol()`, `wordmark()`, `symLoader()` em `src/helpers.js` |
| Movimento-assinatura (∞ carregando, depois o corte) | `symLoader()` (traço 18 %, 1,5 s por volta, corte de 0,35 s), usado em `src/logo.js` |
| Assinatura final: só a wordmark | `main.js`, `drawEnd` |
| Selos dos apps (Ig, Yt, Tt, Fb) | `src/appicon.js`, `seal()` |
| Grão de filme em todo quadro depois do corte | `main.js`, `makeGrain()` e `grain()` |
| Sem quique depois do corte | `BOUNCE = T < T_CUT` em `main.js` (o `popS` do `rig.js` respeita) |
| Legendas (Inter 500, barra Grafite) | `main.js` |
| Cenas | `src/scenes.js` (as falas), `src/ad.js` (a parte do app: abas, o que sai em Perda, o que fica em Ganho, o CTA) |

O `film.js` é montado por `src/assemble.sh` a partir de `src/` (não edite o `film.js`).

## Regras de tela
- **Cor só com função:** Perda (#E2876F) no que a pessoa perde, Ganho (#93C99B) no que fica ou ganha, sempre num número, palavra-chave
  ou check. Todo o resto é off-white, Pedra e Superfície sobre Carvão. Sem azul, sem laranja, sem degradê, sem brilho, sem sombra.
- **Frases na tela em Newsreader 400**, o fim da frase pode ir em itálico ("A decisão é *sua.*"). Interface (botões, rótulos, números,
  legendas) em Inter até 600, números com algarismos tabulares.
- **Logo nunca digitado.** Símbolo e wordmark nunca juntos. O vídeo termina com a wordmark sozinha.
- **Apps pelos selos**, nunca pelo logo das redes.
- **Teste de leitura:** todo texto fica na tela pelo menos (caracteres / 15 + 1,5) s. O `build.sh` roda o `readcheck` e para se algum
  texto passar rápido demais. Menos texto por tela, não menos tempo.
- **Ritmo:** cenas curtas, entradas e saídas rápidas, nenhuma cena parada esperando a próxima fala.

## Conferir antes de renderizar
Quadros soltos e uma folha de contato, da pasta da biblioteca (`cd $LIB`), depois de `tools/timeline.py` e `src/assemble.sh`:
```sh
node core/render/still.mjs <pasta-do-video> 6.2 14.8 31 --size 1080x1920          # → <pasta>/stills/t_<t>.jpg
node core/render/still.mjs <pasta-do-video> --range 5:99:2 --size 1080x1920
.venv/bin/python core/render/sheet.py <pasta-do-video>/out/folha.jpg <pasta-do-video>/stills/t_*.jpg --cols 6 --w 300
```
Olhe cada cena contra o design system antes do render inteiro: é bem mais rápido corrigir um quadro do que um vídeo.
