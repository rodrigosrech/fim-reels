# Roteiro e gancho

## O roteiro
1. Os sócios mandam um Reels que **já viralizou** (a transcrição, o link ou o vídeo) e dizem onde entra o fim.
2. O texto dele é mantido **frase por frase, na ordem**. Se for em inglês, tradução fiel para o português falado de São Paulo
   (tá, pra, né), sem enfeitar. Erros de transcrição óbvios podem ser corrigidos e são anotados ("aindata" → "ainda tá").
3. **Nenhum palavrão.** Se a referência xinga, a frase fica sem o palavrão ou o palavrão vira uma palavra leve, e isso é anotado.
   Piada pesada (sexual, ofensiva) é trocada, e a troca é proposta aos sócios, nunca decidida sozinha.
4. **A parte do fim.** é a única coisa nossa. Use o texto já aprovado (`roteiros/README.md`): o que o app faz (tira Reels, Shorts e
   "Para você" do Instagram, YouTube, TikTok e Facebook), o que continua (Direct, amigos, quem você segue) e o CTA (comenta FIM, link da
   fila de espera no Direct). Ela entra num lugar estratégico: **antes** do momento em que o vídeo libera quem assiste
   ("pode sair", "nem precisa acabar de ouvir"), porque ali muita gente sai. No fim, um lembrete curto ("Comenta FIM e …").
5. Nada inventado. Se o roteiro tiver um buraco, uma frase que não funciona, ou faltar a referência: **pergunte e não gere nada**.
6. O roteiro vai para `roteiros/NN-nome.md` no formato do `05-desliga.md` (texto linha a linha + o que é novo marcado + resumo da imagem)
   e é mostrado aos sócios. Só depois de "aprovar e produzir" começa a produção.

## O gancho (0 a ~5 s)
Os primeiros segundos **não podem parecer anúncio nem vídeo do fim.** Têm que parecer um reel aleatório que alguém posta à noite:
um experimento, uma curiosidade, uma cena 3D de "o que acontece se…".
- **3D** (Three.js, `hook.js`), com câmera na mão, luz de cena real, sem nada do design system: nem Carvão, nem Newsreader, nem logo.
- **Legenda nativa de Reels** em cima (Montserrat 800, caixa alta, fundo branco ou contorno), dizendo a pergunta ou a promessa
  ("salva esse vídeo pra quando você não conseguir dormir", "o que acontece se você atirar dentro de um tubo redondo?").
- A fala da abertura aparece em blocos curtos, estilo CapCut (`src/hooktimes.js`).
- **A virada:** num ponto forte da fala (no Desliga, o "você vai salvar"), um impacto e corte seco para o 2D do fim. É ali que o
  design system entra, com o grão de filme e o quique desligado.

Exemplos: `modelo/desliga/hook.js` (quarto escuro, boneco de teste na cama com o celular) e `arquivo/04-o-tubo/hook.js` (estúdio,
bala num tubo em espiral). Um gancho novo para cada vídeo, ligado ao tema da fala.
O render 3D é lento na nuvem (≈ 13 min para 5 s): ajuste com quadros soltos (`node core/render/still.mjs <pasta> 0.5 2 4`, ver `metodo/visual.md`)
antes de renderizar o vídeo todo, e depois use `KEEP_HOOK=1 sh build.sh` para não renderizar o gancho de novo.
