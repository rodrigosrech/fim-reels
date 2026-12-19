# A voz do fim.

Todos os vídeos têm a mesma voz: **Gemini TTS, voz Charon** (modelo `gemini-3.8-flash-tts`). Homem de 30 e poucos anos, paulista,
falando direto com a câmera, de perto, rápido, um pouco impaciente, meio brincando, nunca agressivo, nunca locutor.
Os sócios ouviram várias vozes (inclusive gratuitas e offline) e escolheram esta: não troque sem eles pedirem.

## Onde a voz é definida
`voice/script_gemini.json` de cada vídeo:
- `model` e `voice`: `gemini-3.8-flash-tts` e `Charon`. Não mexa.
- `profile`: o perfil de áudio (quem fala, a cena, as notas de direção). **É a identidade da voz: copie do modelo sem mudar**,
  exceto a frase da cena (`## THE SCENE`), que descreve o vídeo do momento, e a lista de palavras com peso em `Delivery`.
  `{extra}` é onde entra a direção de cada trecho.
- `chunks`: o roteiro em trechos de 3 a 7 falas (A, B, C, D…). Cada trecho vira **um take** do Gemini, para as falas soarem como
  uma fala corrida, com o mesmo tom. Cada fala tem `id` (`l01`, `l02`…) e `text`, exatamente o texto aprovado.
  O `extra` de cada trecho diz, em inglês, como ele soa ("playful", "two sharp knocks", "short and final").
  O trecho do fim. (o app e o CTA) é sempre um trecho próprio, um pouco mais caloroso e claro, e diz que "fim" e "FIM" são a palavra
  portuguesa *fim*.

## Gerar e cortar
Do diretório do vídeo (o `build.sh` faz o passo 1 sozinho quando faltam as falas). `sh ../../ferramentas/py` é o Python da biblioteca
com os caminhos do kit:
1. `sh ../../ferramentas/py tools/gemini_voice.py` pede um take por trecho que ainda não tem (`voice/gemini_raw/A.wav`…) e corta em falas.
   Os takes ficam guardados: rodar de novo não gasta API. Para refazer um take: `--force B` (os cortes antigos de B saem do
   `cuts.json`; rode `align_cuts.py B` e este passo de novo).
2. `sh ../../ferramentas/py tools/align_cuts.py` acha os cortes pelo ouvido (reconhecimento de fala) e tira o estalo que o Gemini deixa no fim do take.
   Grava `voice/gemini_raw/cuts.json` (uns 5 minutos). Depois rode de novo o passo 1 para recortar com esses pontos.
   No Desliga, os cortes dele caíram nos mesmos lugares que os feitos à mão.
3. `sh ../../ferramentas/py ../../ferramentas/checagens/checar.py . voz`: cada fala sem estalo, sem buraco, e o reconhecimento ouve o texto do roteiro.

O corte encurta pausas internas maiores que 0,3 s e acelera tudo em 1,1× (`TEMPO`), o ritmo de 1,5× que os sócios pediram.
O `timeline.py` encaixa as falas com 0,1–0,25 s entre elas; só um ou dois momentos de impacto têm silêncio.

## Quando um take sai ruim
O Gemini às vezes pula uma palavra, repete, troca uma palavra, cria um sotaque estranho ou acaba com um ruído.
- O `checar.py voz` reprova a fala (semelhança < 0,88). Leia o que o reconhecedor ouviu: se faltou ou sobrou palavra, refaça o take
  (`--force <trecho>`). Se só o reconhecedor errou (nome próprio, "FIM", "Reels"), anote no relatório.
- Uma fala ruim num take bom: peça outro take com outro nome (por exemplo `B1`) e use só aquela fala com `"alt"` no `cuts.json`:
  `"alt": {"l11": ["B1", início, fim]}` (em amostras, 24 kHz).
- Corte à mão: edite os números do trecho em `cuts.json` (o primeiro é 0, o último é o fim do take) e rode o `gemini_voice.py` de novo.

## A chave da API
O Gemini TTS tem cota gratuita diária. A chave de cada pessoa fica como **network secret do ambiente** (`setup/CONFIGURAR.md`):
o proxy da sessão coloca o cabeçalho `x-goog-api-key` nos pedidos para `generativelanguage.googleapis.com`. Nada de chave em arquivo,
variável de ambiente ou chat. Erro 429 = cota do dia acabou: espere ou continue no dia seguinte; o `gemini_voice.py` tenta de novo sozinho
algumas vezes. Para adiantar a animação sem voz: `VOICE_PROVISIONAL=1` cria falas mudas com a duração estimada (nunca entregue assim).
