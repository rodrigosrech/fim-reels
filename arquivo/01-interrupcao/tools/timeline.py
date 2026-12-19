"""One timeline for picture, sound and subtitles: places every voice line from voice/dur.json with the gaps below
(seconds of air before each line) and writes timeline.js (window.TL for the page) and subs.json (subtitle cues)."""
import json, os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dur = json.load(open(os.path.join(HERE, 'voice', 'dur.json')))
# (id, air before the line, subtitle text as written on screen)
PLAN = [
 ('v01', .45, 'Ei. Você aí, rolando.'),
 ('v02', .40, 'Essa é a sua interrupção de feed.'),
 ('v03', .65, 'Parabéns. Você chegou no fim do feed.'),
 ('v04', .55, 'Brincadeira. Ele não tem fim.'),
 ('v05', .70, 'Você abriu o app pra responder uma mensagem.'),
 ('v06', .45, 'Isso foi há 40 minutos.'),
 ('v07', .55, 'A mensagem continua lá.'),
 ('v08', .75, 'Desde então, você viu uma receita que nunca vai fazer,'),
 ('v09', .35, 'um cachorro de óculos'),
 ('v10', .25, 'e metade de uma briga de casal.'),
 ('v11', .75, 'Você não tá rolando o feed.'),
 ('v12', .35, 'O feed tá rolando você.'),
 ('v13', .80, 'E não é falta de força de vontade.'),
 ('v14', .35, 'Tem gente muito inteligente sendo paga pra você não parar.'),
 ('v15', .65, 'Cada vídeo pode ser o bom.'),
 ('v16', .30, 'Igual caça-níquel.'),
 ('v17', .65, 'E sem fim, seu cérebro nunca ouve: acabou.'),
 ('v18', 1.97, 'Protocolo de interrupção do feed.'),
 ('v19', .35, 'Agora.'),
 ('v20', .75, 'Tira o olho da tela. Olha pra longe.'),
 ('v21', .30, 'Eu conto.'),
 ('v22', .70, None), ('v23', .85, None), ('v24', .85, None), ('v25', .85, None), ('v26', .85, None),
 ('v27', .95, 'Pronto. Voltou.'),
 ('v28', .70, 'Claro que voltou.'),
 ('v29', .15, 'É disso que a gente tá falando.'),
 ('v30', .75, 'Você não precisa sair das redes.'),
 ('v31', .35, 'O Direct fica. Os amigos ficam.'),
 ('v32', .50, 'O que sai é o feed que não acaba.'),
 ('v33', .70, 'O feed não tem fim.'),
 ('v34', .30, 'A gente tem.'),
 ('v35', .90, 'Comenta FIM que a gente te manda o link da fila de espera no Direct.'),
 ('v36', .50, 'E começa 2027 sem feed infinito.'),
 ('v37', .55, 'Depois, fecha o app.'),
]
# subtitle cues: lines listed together share one cue (short lines that would flash by otherwise)
GROUPS = [['v09', 'v10'], ['v15', 'v16'], ['v18', 'v19'], ['v20', 'v21'], ['v28', 'v29'], ['v33', 'v34']]
TAIL_HOLD, BLACK = .75, 2.6      # after the last line: hold the last frame, then the black end card with the logo
KEEP = {'v01', 'v02', 'v28', 'v18', 'v22', 'v23', 'v24', 'v25', 'v26', 'v27'}   # the hook, the silence before the protocol, the countdown: not tightened
AIR = .76                                                           # every other gap, tightened for a Reel
TL, t = {}, 0.0
for i, (k, air, _) in enumerate(PLAN):
    t += air if k in KEEP else max(.15, air * AIR); TL[k] = {'t': round(t, 3), 'd': dur[k]}; t += dur[k]
END = round(t + TAIL_HOLD, 3)
TOTAL = round(END + BLACK, 3)
text = {k: s for k, _, s in PLAN}
cues, done = [], set()
order = [k for k, _, _ in PLAN]
for k in order:
    if k in done or text[k] is None: continue
    grp = next((G for G in GROUPS if G[0] == k), [k]); done.update(grp)
    t0 = TL[grp[0]]['t'] - .12; t1 = TL[grp[-1]]['t'] + TL[grp[-1]]['d'] + .45
    nxt = [TL[o]['t'] - .14 for o in order if TL[o]['t'] > TL[grp[-1]]['t'] and text[o] is not None]
    t1 = max(t1, t0 + 1.8, TL[grp[-1]]['t'] + TL[grp[-1]]['d'] + .6 - .12)
    if nxt: t1 = min(max(t1, t0 + 1.8), nxt[0]) if nxt[0] - t0 >= 1.8 else nxt[0]
    cues.append({'id': k, 't0': round(t0, 3), 't1': round(t1, 3), 'text': ' '.join(text[g] for g in grp)})
for c in cues:
    span = c['t1'] - c['t0']
    if span < 1.8: print('warning: cue', c['id'], 'is', round(span, 2), 's')
open(os.path.join(HERE, 'timeline.js'), 'w').write('window.TL=' + json.dumps(TL) + ';\nwindow.TL_END=' + str(END) + ';window.TL_TOTAL=' + str(TOTAL) + ';\nwindow.CUES=' + json.dumps(cues, ensure_ascii=False) + ';\n')
json.dump(cues, open(os.path.join(HERE, 'subs.json'), 'w'), ensure_ascii=False, indent=1)
print('timeline: end of story', END, 's, with end card', TOTAL, 's,', len(cues), 'subtitle cues')
