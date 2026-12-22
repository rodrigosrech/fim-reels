---
name: novo-criativo
description: Produz um Reels novo do fim. (app que tira o feed infinito; CTA comenta FIM para a fila de espera) do roteiro à entrega, com a mesma voz (Gemini Charon), o design system oficial e o método dos criativos aprovados. Use quando pedirem um vídeo, criativo ou Reels novo do fim., mandarem um roteiro ou Reels de referência para virar vídeo, ou disserem /novo-criativo.
---

# Novo criativo do fim.

Fale em português, curto. Antes de tudo, leia `CLAUDE.md`, `metodo/diretrizes.md` e `roteiros/README.md`.
Leia os outros guias de `metodo/` na etapa em que forem usados.

## 0. Ambiente (uma vez por sessão)
- Confira se `../lemo-opuscar/.venv/bin/python`, `../fim-tools/bin/ffmpeg` e `../fim-tools/asr/sherpa-onnx-whisper-small` existem.
  Se faltar algo, rode `bash setup/instalar.sh` em segundo plano (leva ~10 min na primeira vez) e siga com o roteiro enquanto isso.
- A voz precisa da chave Gemini da pessoa, salva como network secret do ambiente (`setup/CONFIGURAR.md`).
  Teste com um pedido curto no passo 3. Se der 401/403, peça que ela salve a chave nas configurações do ambiente (nunca no chat).

## 1. Entender (não gere nada ainda)
A pessoa manda o Reels de referência (transcrição, link ou vídeo) e diz onde entra o fim. Responda, numa mensagem só:
- o que você entendeu (do que o vídeo fala, o tom, onde entra a parte do fim., a duração estimada no ritmo de 1,5×);
- o que vai ser trocado (palavrões, piada pesada) e como;
- o que falta. **Sem referência ou sem roteiro: avise e não gere nada.**

## 2. Roteiro (para aprovação)
`roteiros/NN-nome.md` no formato do `roteiros/05-desliga.md` (`metodo/gancho-e-roteiro.md`):
- o texto falado linha a linha (`l01 …`), fiel à referência, na ordem, sem palavrão; o que é novo marcado com **[novo]**;
- a parte do fim. com o texto já aprovado (`roteiros/README.md`), **antes** do momento em que o vídeo libera quem assiste;
- um lembrete "Comenta FIM e …" na última fala, quando couber;
- o resumo da imagem: o gancho (o reel aleatório de experimento/curiosidade em 3D), as cenas 2D, a parte do app, o final.

Mostre o roteiro e **espere "aprovar e produzir"**. Ajustes pedidos: só os trechos pedidos mudam. Atualize a tabela de `roteiros/README.md`.
Depois da aprovação: crie o branch `video/NN-nome`, commit do roteiro, push.

## 3. Projeto e voz
1. `sh ferramentas/novo-video.sh NN-nome nome` → `videos/NN-nome/` (cópia do modelo sem voz, sem roteiro, MP4 `fim-nome.mp4`).
2. `voice/script_gemini.json`: os `chunks` com o texto aprovado, exatamente (trechos de 3 a 7 falas, o trecho do fim. separado).
   O tom vai numa marcação curta entre colchetes (`tag`): o padrão `[fast, intense, direct]` vale para todos, e o trecho do fim. leva
   `"tag": "[fast, warm, clear]"` (`metodo/voz.md`). Desde 12/2026 o Gemini lê em voz alta qualquer direção escrita em frases (o `profile`),
   então não escreva direção fora da `tag`. Não troque voz nem modelo.
3. Em `videos/NN-nome/` (`sh ../../ferramentas/py` é o Python da biblioteca com os caminhos do kit):
   `sh ../../ferramentas/py tools/gemini_voice.py`, `sh ../../ferramentas/py tools/align_cuts.py`, de novo
   `sh ../../ferramentas/py tools/gemini_voice.py`, e `sh ../../ferramentas/py ../../ferramentas/checagens/checar.py . voz`.
   O `align_cuts.py` leva uns 5 minutos (rode em segundo plano).
   Fala reprovada: leia o que o reconhecedor ouviu e refaça o take (`gemini_voice.py --force X`, depois `align_cuts.py X` e
   `gemini_voice.py` de novo) ou use um take alternativo (`metodo/voz.md`).
   Commit da voz (`voice/`, com `gemini_raw/`).

## 4. Tratamento e imagem
1. `TREATMENT.md`: três estruturas possíveis e a escolhida, a lista de cenas (uma frase = uma imagem), o gancho, a virada.
2. `tools/timeline.py`: o `PLAN` com as falas novas (id, ar antes da fala, legenda). Ar entre falas de 0,1–0,25 s; um ou dois respiros só
   nos momentos de impacto.
3. O gancho em `hook.js` (3D, cena nova ligada ao tema; `metodo/gancho-e-roteiro.md`), a legenda nativa e os blocos de fala em `src/hooktimes.js`.
4. As cenas em `src/scenes.js` e a parte do app em `src/ad.js`, no design system (`metodo/visual.md`). Reaproveite o que serve do
   modelo (a cama, o celular, o despertador, as abas do app, o CTA, o logo) e desenhe o que o roteiro novo pede.
5. Quadros soltos e folha de contato **antes** do render (`metodo/visual.md`). Olhe e corrija até tudo estar no design system.

## 5. Trilha e render
1. `mix.py`: a trilha nova cena por cena (tensa, 110–126 bpm, a virada para o maior no fim., nenhum ruído; `metodo/trilha-e-mix.md`).
   Reescreva o cabeçalho que descreve a trilha.
2. `CREDITS`: o que foi usado (fontes, instrumentos, voz, dados citados). Nada de crédito da LemoLab.
3. `sh build.sh` (gancho 3D ≈ 13 min; depois, quando só o 2D mudou, `KEEP_HOOK=1 sh build.sh`). Rode em segundo plano.

## 6. Checar e entregar
1. `sh ferramentas/entregar.sh videos/NN-nome`: todas as checagens; se passarem, `entrega/` com `fim-nome.mp4`,
   `fim-nome_legendas.srt` e `fim-nome_capa.jpg` (`metodo/checagens-e-entrega.md`).
2. Olhe a folha de contato do MP4 final e os quadros das viradas.
3. Mande os três arquivos pelo chat (SendUserFile) com um relatório curto: duração, o que foi checado e o resultado, e qualquer coisa que
   a pessoa deva ouvir com atenção. Lembre de guardar no Drive dos sócios.
4. Commit do código e do roteiro no branch do vídeo, push. Feedback novo dos sócios vira regra em `metodo/diretrizes.md` (no `main`).
