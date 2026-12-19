# «Desliga» — fim. · Criativo 05

Roteiro aprovado: roteiros/05-desliga.md (roteiro viral do sono, fiel ao original; a chamada do fim. entra
ANTES de "desliga isso aqui, nem precisa acabar de ouvir", para quem sai do vídeo nessa hora já ter ouvido o app e o CTA).
Reels vertical 1080×1920, 60 fps, ≈1:39. Ritmo mais rápido que os anteriores (pedido: "mais dinâmicos, como no 1.5×").

## Três estruturas consideradas
1. Tudo em 2D noite, abrindo no boneco na cama. Coerente, mas o primeiro quadro já parece anúncio do fim.
2. Gravação "de pessoa" (selfie no escuro). Fiel ao formato viral, mas foge da identidade animada dos criativos.
3. **Escolhida:** gancho 3D de "experimento" (o manequim de teste do Criativo 04 deitado na cama às 01:47, rolando o feed no escuro, legenda
   nativa "Salva esse vídeo pra quando você não conseguir dormir" e a fala em blocos estilo CapCut), corte seco no "salvar" para o 2D noite,
   que acompanha a fala frase a frase e fecha no logo.

## Ritmo
- Voz com atempo 1,1 e pausas curtas (KEEP_PAUSE 0,3 s); trilha a 120 bpm (antes 84). Cada cena dura uma frase.
- Uma pausa só, de propósito: "eu vou esperar vocês tomarem a decisão" + 1,15 s de relógio (a música para e espera).

## Visual (versão 2: design system oficial do fim., v7)
- Fundo Carvão #171614 (nunca quase preto), traço off-white #F2EEE6 como única luz, sem brilho (glow), sem estrelas nem vinheta;
  grão de filme do design system por cima de todo quadro do 2D (feTurbulence 0,9, 2 oitavas, soft-light 0,7), na escala de uma tela de
  celular, parado como no app.
- Newsreader 400 nas frases ("Se *liga.*", "Por *quê?*", "Não é, *né?*", "*Errando.*", com o fim da frase em itálico); Inter 500/600 na
  interface: rótulos em caixa alta +8%, relógios e números com algarismos tabulares, legendas em Inter 500 com barra Grafite.
- Cor só com função: Perda #E2876F no que se perde (REELS, SHORTS, PARA VOCÊ riscados; "um lixo"; "Errando."; a bateria no fim);
  Ganho #93C99B no que fica (os checks do Direct, amigos e quem você segue; "8 h" de sono). O laranja provisório saiu.
- Ação: o botão de enviar e o "FIM" enviado são off-white com texto preto; campos em Superfície #2A2824.
- Logos oficiais: a wordmark se escreve no "Por isso a gente criou o fim" (o ponto pousa no "fim"); no fim do feed do app aparece o
  símbolo sozinho; o movimento-assinatura fecha o vídeo (o ∞ gira como carregamento, 18/82 em 1,5 s, e é cortado em 0,35 s: o laço
  abre e o ponto do celular desligado pousa na abertura); o cartão final assina só com a wordmark. Símbolo e wordmark nunca lado a lado.
- Apps como selos do design system ("Ig", "Yt", "Tt", "Fb" em Newsreader itálico), nunca os logos das redes.
- Movimento sem quique: as entradas continuam no tempo da voz, mas sem passar do ponto (o gancho 3D, que é um reel qualquer, mantém o seu).
- O gancho 3D não muda: ele precisa parecer um reel aleatório de experimento, não o fim.

## Cenas (2D)
salvar (ícone de salvar) · na cama (o elástico: ele tenta largar o celular e o braço volta) · "depois você volta" · ampulheta (a espera) ·
"SE LIGA." / "POR QUÊ?" carimbados · a manhã (despertador, bateria descendo: COM SONO, CANSADO, UM LIXO) · a tarefa simples ·
o botão de desligar · as placas de proibido · **fim.** (as mesmas cenas do app dos criativos 03 e 04: o app, o que fica, o CTA "Comenta FIM") ·
o presente ("se fazer um favor") · este próprio vídeo, desligado no meio · o despertador às 07:00 · o mostrador 23:00 → 07:00 (7 h, 8 h) ·
"Ainda aqui?" → "Errando." · "FIM" digitado e enviado, "Vai.", a tela se fecha numa linha e num ponto · o ∞ gira e é cortado, o ponto
pousa na abertura · a wordmark.

## Trilha (mix.py)
- Ré menor, 120 bpm, tensão desde o primeiro segundo: drone grave, spiccato em semicolcheias, coração na gran cassa, um blip puro a cada
  rolagem do feed, cluster de cordas crescendo, rufar de tímpano até o corte, o impacto mais alto no corte para o 2D.
- Pulso de piano (Rém – Si♭ – Fá – Dó), bumbo senoidal no tempo; "se liga" ×2: dois golpes de metais; "Por que…?": um Lá segurado (sem resolver).
- Maior construção nas placas de proibido; virada para Fá maior no fim. (quente, mesmo andamento); volta ao ré menor no "favor".
- A música é cortada com o celular: quase silêncio em "Desliga isso aqui agora" e volta em "vergonha"; no fim, um golpe seco no "VAI."
  e o "Tchau" é dito em silêncio. O logo fecha num acorde de Fá maior com harpa.
- Sem ruído: só instrumentos amostrados e tons puros (os efeitos de rolagem, elástico, botão e tela desligando são senoides).
- Voz ≈7 dB acima da música em todas as cenas faladas (6,2–10,9 dB medidos por cena); o grave cede ≈6 dB sob a fala.
- Nas palavras-chave a trilha recua mais 3–4 dB: "Esse vídeo" (gancho), "O Direct" e "Só sai o feed infinito" (sem piano por baixo).

## Master (tools/master.sh)
- −14 LUFS com ganho fixo + limitador de pico (−1,6 dBFS), em duas passadas (imagem, depois som). O loudnorm do ffmpeg 9 deixava
  buracos no áudio logo depois do corte (3 s no modo dinâmico); a primeira versão do master foi descartada por isso.
- A parte 3D sai em faixa de cor limitada e a 2D em faixa cheia: as duas são convertidas para a mesma faixa antes de juntar
  (senão o corte 3D→2D chegava um quadro antes).

## Dado citado
- "pelo menos umas sete, oito horas de sono": recomendação para adultos de 7 horas ou mais por noite (AASM/SRS, 2015) e 7–9 h (National Sleep
  Foundation, 2015). Fontes no arquivo CREDITS.
