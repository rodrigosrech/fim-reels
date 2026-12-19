"""One timeline for picture, sound and subtitles: places every voice line from voice/dur.json with the gaps below
(seconds of air before each line) and writes timeline.js (window.TL for the page) and subs.json (subtitle cues).
Each line also carries its text and the pauses inside it (TL[id].p = [[start, end], …] in seconds from the line start),
so the picture can land on a word: "quatro cores, três texturas, dois sons e um cheiro"."""
import json, os
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dur = json.load(open(os.path.join(HERE, 'voice', 'dur.json')))
# (id, air before the line, subtitle text as written on screen)
PLAN = [
 # the hook
 ('v01', .50, 'Ei, dedão no automático.'),
 ('v02', .30, 'Essa é a sua interrupção de feed.'),
 ('v03', .40, 'Parabéns. Você chegou oficialmente no fim do feed.'),
 # the diagnosis, in hyperbole
 ('v04', .55, 'O algoritmo tá te dando vídeo de colherzinha,'),
 ('v05', .20, 'e o seu cérebro tá igual criança depois do quinto brigadeiro.'),
 ('v06', .45, 'Você não tá descansando.'),
 ('v07', .80, 'Você tá maratonando receita que nunca vai fazer'),
 ('v08', .20, 'e metade de briga de desconhecido.'),
 ('v09', .45, 'Você tá tomando um banho de dopamina'),
 ('v10', .65, 'e se perguntando por que não consegue ler três páginas sem pegar o celular.'),
 # the turn
 ('v11', .55, 'Se você ainda tá rolando, não é porque tá bom.'),
 ('v12', .25, 'É porque não acaba.'),
 ('v13', 1.10, 'Você não tá rolando o feed.'),
 ('v14', .25, 'O feed tá rolando você.'),
 ('v15', .55, 'Então é isso que a gente vai fazer agora,'),
 ('v16', .15, 'antes que o seu dedão peça demissão.'),
 # the protocol (a hard cut and a breath of silence before it; air after each instruction to do it)
 ('v17', 2.15, 'Isso se chama Protocolo de Interrupção de Feed.'),
 ('v18', .55, 'Primeiro: vira o celular com a tela pra baixo.'),
 ('v19', .80, 'É, continua me ouvindo. Mas vira o celular.'),
 ('v20', .70, 'Agora olha em volta. Acha cinco coisas que não têm tela.'),
 ('v21', .45, 'O carregador não conta.'),
 ('v22', .55, 'Agora fala em voz alta: quatro cores, três texturas, dois sons e um cheiro.'),
 ('v23', .85, 'Isso se chama orientação. Lembra o seu cérebro que você tá aqui.'),
 ('v24', .30, 'Você não mora dentro do feed.'),
 ('v25', .60, 'Agora junta as palmas das mãos e aperta com força.'),
 ('v26', .60, 'Segura. Aperta mais.'),
 ('v27', .75, 'E solta. Dá uma chacoalhadinha.'),
 ('v28', .75, 'Pronto. Pode desvirar o celular. Se é que você virou.'),
 # the nerd part
 ('v29', .60, 'Como eu sou nerd, vou te contar por que isso funciona.'),
 ('v30', .40, 'O feed funciona igual caça-níquel: cada vídeo pode ser o bom.'),
 ('v31', .45, 'E ele não acaba.'),
 ('v32', .25, 'Livro tem última página. Série tem crédito.'),
 ('v33', .30, 'O feed não. Seu cérebro nunca ouve: acabou.'),
 ('v34', .55, 'Esse reset faz o que o feed nunca faz: põe um ponto final.'),
 # absolution
 ('v35', 1.65, 'Você não foi feito pra ser caçamba de vídeo curto.'),
 ('v36', .35, 'Você é gente. E gente tem limite.'),
 ('v37', .55, 'E não, não é falta de força de vontade.'),
 ('v38', .25, 'Tem engenheiro muito inteligente sendo pago pra você não parar.'),
 # fim. and the CTA
 ('v39', .65, 'O feed não tem fim. A gente tem.'),
 ('v40', .45, 'O fim. tira só o feed infinito. O Direct, os amigos e quem você segue ficam.'),
 ('v41', .55, 'Me faz um favor: comenta FIM que a gente te manda o link da fila de espera no Direct.'),
 ('v42', .80, 'E começa 2027 sem feed infinito.'),
 ('v43', .45, 'Depois, fecha o app.'),
]
# subtitle cues: lines listed together share one cue (short lines that would flash by otherwise)
GROUPS = [['v13', 'v14'], ['v15', 'v16'], ['v26', 'v27'], ['v31', 'v32']]
TAIL_HOLD, BLACK = .65, 2.6      # after the last line: hold the last frame, then the black end card with the logo


def inner_pauses(k, rel=30, min_len=.07):
    x, sr = sf.read(os.path.join(HERE, 'voice', k + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    w = int(.01 * sr); n = len(x) // w
    e = np.convolve(np.sqrt(np.mean(x[:n * w].reshape(n, w) ** 2, 1)), np.ones(3) / 3, 'same'); db = 20 * np.log10(e + 1e-9)
    sil = db < db.max() - rel; out, i = [], 0
    while i < n:
        j = i
        while j < n and sil[j] == sil[i]: j += 1
        if sil[i] and (j - i) * .01 >= min_len and i > 3 and j < n - 3: out.append([round(i * .01, 3), round(j * .01, 3)])
        i = j
    return out


TL, t = {}, 0.0
for k, air, s in PLAN:
    t += air; TL[k] = {'t': round(t, 3), 'd': dur[k], 'p': inner_pauses(k), 's': s}; t += dur[k]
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
open(os.path.join(HERE, 'timeline.js'), 'w').write('window.TL=' + json.dumps(TL, ensure_ascii=False) + ';\nwindow.TL_END=' + str(END) + ';window.TL_TOTAL=' + str(TOTAL) + ';\nwindow.CUES=' + json.dumps(cues, ensure_ascii=False) + ';\n')
json.dump(cues, open(os.path.join(HERE, 'subs.json'), 'w'), ensure_ascii=False, indent=1)
print('timeline: end of story', END, 's, with end card', TOTAL, 's,', len(cues), 'subtitle cues')
