# Kit fim. — Reels

A fábrica dos Reels do **fim.**: a mesma voz, a mesma identidade e o mesmo método dos criativos já aprovados, para que três pessoas
consigam produzir no mesmo padrão. Quem produz é o Claude (Claude Code na nuvem), seguindo as regras deste repositório. Você manda a
referência, aprova o roteiro e confere o vídeo.

## Começar
1. Configure a sua conta uma vez: **[`setup/CONFIGURAR.md`](setup/CONFIGURAR.md)**. O jeito rápido é abrir uma sessão no
   claude.ai/code com este repositório e colar o prompt de lá: o Claude instala tudo, cria o seu ambiente e pede a sua chave da Gemini.
2. Depois, para cada vídeo: uma sessão no claude.ai/code com o repositório `fim-reels` e o ambiente `fim-reels`.

## Fazer um vídeo
1. Digite **`/novo-criativo`** e mande o Reels de referência: o link, o vídeo ou a transcrição. Diga se tem algo especial
   (onde a chamada do fim. deve entrar, o que não pode faltar).
2. O Claude diz o que entendeu. Corrija se precisar.
3. Ele escreve o **roteiro** (fiel à referência, sem palavrão, com a parte do fim.). Leia com calma: é a etapa mais importante.
   Peça ajustes ou responda **"aprovar e produzir"**.
4. Ele produz sozinho (voz, gancho 3D, animação, trilha, mixagem) e roda as checagens. Leva algumas horas de sessão; você pode
   fechar e voltar depois.
5. Ele manda o vídeo, as legendas e a capa, com um relatório do que foi checado. **Assista inteiro, com som.**
   Ajustes: diga o que mudar ("a música está alta no começo", "essa cena está lenta").
6. Aprovado: salve os três arquivos na pasta do Drive dos sócios e peça **"junta no main"**.

## As regras (o Claude já segue; vale você saber)
- **Roteiro validado:** só Reels que já viralizaram, mantidos frase por frase. Nada inventado. **Nenhum palavrão.**
- **A parte do fim.:** o que o app faz (tira Reels, Shorts e "Para você" do Instagram, YouTube, TikTok e Facebook; Direct, amigos e quem
  você segue continuam) e o CTA **"comenta FIM"** para o link da fila de espera no Direct, **antes** do momento em que o vídeo libera quem assiste.
- **Gancho:** os primeiros segundos parecem um reel qualquer de experimento ou curiosidade, não um anúncio.
- **Ritmo:** rápido, como os primeiros vídeos acelerados em 1,5×.
- **Voz:** sempre o Charon (Gemini). **Trilha:** tensa e emocional, nunca com chiado. Voz bem acima da música.
- **Visual:** o design system oficial do fim. (`marca/design-system/`).

Tudo isso, em detalhe: [`metodo/`](metodo/). O feedback dos sócios fica em **[`metodo/diretrizes.md`](metodo/diretrizes.md)**:
recebeu um feedback novo que vale para todos os vídeos? Peça ao Claude "anota nas diretrizes: …". Ele grava no `main` e os três passam a seguir.

## Como os três trabalham juntos
- **Um vídeo, uma pasta, um branch.** Cada vídeo fica em `videos/NN-nome/` (número do criativo + nome curto), num branch `video/NN-nome`.
  Ninguém mexe na pasta do outro.
- **Reserve o número antes de começar:** peça "reserva o próximo número para o vídeo X". O Claude põe a linha em `roteiros/README.md`
  no `main`, para dois vídeos não saírem com o mesmo número.
- **Os vídeos prontos (MP4) não vão para o GitHub**, são grandes: ficam no Drive dos sócios. No GitHub fica o que faz o vídeo
  (roteiro, voz, código), que permite refazer ou ajustar qualquer um depois.
- **A chave da Gemini é de cada um** e fica só no ambiente de cada um. Nunca no chat, nunca num arquivo.

## O que tem aqui
| | |
|---|---|
| `CLAUDE.md` | as regras para o Claude |
| `.claude/skills/novo-criativo/` | o passo a passo de produção (o `/novo-criativo`) |
| `metodo/` | o método: diretrizes, voz, gancho e roteiro, visual, trilha e mix, checagens e entrega |
| `marca/design-system/` | o design system oficial do fim. (v7) |
| `roteiros/` | todos os roteiros, com o status de cada um |
| `modelo/desliga/` | o Criativo 05 «Desliga» completo: o ponto de partida de todo vídeo |
| `videos/` | os vídeos novos |
| `arquivo/` | os criativos 01–04 (visual antigo, só referência) |
| `ferramentas/` | criar vídeo, checar, entregar |
| `setup/` | instalação e configuração |

## Créditos e licenças
- A animação, a trilha e a mixagem usam a biblioteca **Lemo-Opuscar** by Lemomo (LemoLab), github.com/lemomo-ai/lemo-opuscar,
  instalada à parte pelo `setup/instalar.sh` (os guias dela não fazem parte deste repositório). Parte do código dos vídeos é adaptada do
  código dela, sob a licença MIT: o motor dos bonecos (`rig.js`, adaptado do estilo Stick-figure Explainer) e o uso do sampler e dos
  efeitos. Aviso de copyright e licença: [`LICENSES/MIT-Lemo-Opuscar.txt`](LICENSES/MIT-Lemo-Opuscar.txt).
- Os vídeos são do fim. e não levam crédito da biblioteca.
- Fontes Newsreader, Inter, Montserrat e Jost: SIL Open Font License 1.1 (o texto da licença fica ao lado de cada fonte).
- Instrumentos VSCO 2 CE, VCSL e FreePats (CC0), baixados pelo `setup/instalar.sh`. Voz: Gemini TTS (Google).
- Cada vídeo tem o seu `CREDITS`.
