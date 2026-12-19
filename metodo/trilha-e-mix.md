# Trilha e mixagem

A trilha é composta em código (`mix.py` do vídeo) com instrumentos amostrados da biblioteca (VSCO 2 CE, VCSL, FreePats: cordas,
piano, metais, tímpano, marimba, harpa…) e tons puros feitos de senoides. Os sócios pediram música **emocional, tensa e apelativa**.

## Regras
- **Andamento 110–126 bpm** (o Desliga é 120 bpm, Ré menor). Tensão desde o primeiro segundo.
- **Uma virada para o maior na parte do fim.** (o app, o CTA): mesma velocidade, mais quente (no Desliga, Fá maior).
- **Paradas secas** em um ou dois momentos de impacto (o celular apaga, "Tchau" dito no silêncio).
- **Nenhum ruído.** Nada de whoosh, chiado, estática, varredura, crepitar, caixa ou prato. Os sócios ouviram um "barulho de rádio fora
  de estação" num vídeo antigo e isso não pode voltar. Todo movimento é uma nota; todo impacto é um tambor amostrado (tímpano, gran cassa,
  bumbo), um ataque de metais ou cordas, ou um tom puro.
- **Voz ≈ 7 dB acima da música** (mediana nas janelas em que ele fala), nunca menos de 6 dB em cena nenhuma. A música abre espaço na faixa
  300 Hz–4 kHz e no grave debaixo de cada fala. A voz passa por compressão.
- **Loudness final −14 LUFS, pico ≤ −1 dBFS** (feito pelo `tools/master.sh` com ganho fixo e limitador; sem `loudnorm`, que deixou
  buracos no áudio com o ffmpeg 9).

## Como fazer
- Parta do `mix.py` do modelo: a estrutura (eventos por cena tirados do `events.json`, o `E(...)` que agenda notas, os impactos limpos,
  o ducking da voz) continua; a música de cada cena é nova, pensada para a fala daquela cena. O cabeçalho do `mix.py` descreve a trilha
  cena por cena: reescreva para o vídeo novo.
- O `build.sh` roda o `mix.py` com `STEMS=1`, que grava também `out/stem_voice.wav`, `out/stem_bus.wav` e `out/stem_fx.wav`, que o `checar.py mix` usa para medir
  a voz sobre a música em cada cena.
- Se uma cena der menos de 6 dB, baixe a música dela (ou tire instrumento da faixa média), não suba a voz.
