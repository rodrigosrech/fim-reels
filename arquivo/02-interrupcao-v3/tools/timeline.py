"""One timeline for picture, sound and subtitles: places every voice line from voice/dur.json with the gaps below (v3: the speaker's own pauses)
(seconds of air before each line) and writes timeline.js (window.TL for the page) and subs.json (subtitle cues).
Each line also carries its text and the pauses inside it (TL[id].p = [[start, end], …] in seconds from the line start),
so the picture can land on a word: "quatro cores, três texturas, dois sons e um cheiro"."""
import json, os
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dur = json.load(open(os.path.join(HERE, 'voice', 'dur.json')))
# (id, air before the line, subtitle text as written on screen). v3: inside a take the air is the speaker's own silence
# (voice/gaps.json, capped at MAX_GAP); a number here is a minimum (a beat the picture needs); the first line of each take sets its own air.
gaps = json.load(open(os.path.join(HERE, 'voice', 'gaps.json')))
MAX_GAP = 1.0
PLAN = [
 # the hook
 ('v01', .50, 'E aí, seu bostinha.'),
 ('v02', None, 'Essa aqui é a sua interrupção de feed.'),
 ('v03', None, 'Parabéns: você chegou oficialmente no fim da porra do feed.'),
 # the diagnosis, in hyperbole
 ('v04', None, 'O algoritmo tá te dando vídeo bosta de colherzinha, com aviãozinho e tudo,'),
 ('v05', None, 'e o seu cérebro tá igual um pinscher que tomou cinco energéticos, caralho.'),
 ('v06', None, 'Você não tá descansando, não.'),
 ('v07', .80, 'Você tá maratonando receita que você nunca vai fazer na vida'),
 ('v08', None, 'e assistindo briga de desconhecido no pelo, sem camisinha emocional.'),
 ('v09', None, 'Você tá tomando um banho de dopamina'),
 ('v10', .62, 'e ainda se pergunta por que não consegue ler três páginas sem pegar a merda do celular.'),
 # the turn
 ('v11', .60, 'Se você ainda tá rolando, não é porque tá bom, tá?'),
 ('v12', None, 'É porque não acaba.'),
 ('v13', 1.45, 'Você não tá rolando o feed.'),
 ('v14', None, 'O feed é que tá rolando você.'),
 ('v15', None, 'Então presta atenção no que caralho a gente vai fazer agora,'),
 ('v16', None, 'antes que o seu dedão peça demissão.'),
 # the protocol (a dry cut to silence before it)
 ('v17', 2.25, 'Isso aqui se chama Protocolo de Interrupção de Feed.'),
 ('v18', None, 'Primeiro: vira o celular. Tipo, com a tela pra baixo.'),
 ('v19', None, 'É, continua me ouvindo, mas vira a porra do celular.'),
 ('v20', None, 'Agora olha em volta e acha cinco coisas que não têm tela.'),
 ('v21', None, 'E não, o carregador não conta, espertinho.'),
 ('v22', None, 'Agora fala em voz alta, sério: quatro cores, três texturas, dois sons e um cheiro.'),
 ('v23', None, 'Isso se chama orientação. Lembra o seu cérebro que você tá aqui.'),
 ('v24', None, 'Você não mora dentro do feed, porra.'),
 ('v25', None, 'Agora junta as palmas das mãos e aperta. Mas aperta com força mesmo.'),
 ('v26', None, 'Segura. Segura mais um pouco.'),
 ('v27', None, 'E solta. Dá aquela chacoalhadinha, seu bostinha.'),
 ('v28', None, 'Pronto. Pode desvirar o celular. Se é que você virou, né.'),
 # the nerd explanation
 ('v29', .70, 'Como eu sou nerd, vou te explicar por que essa merda funciona.'),
 ('v30', None, 'O feed funciona igualzinho um caça-níquel: cada vídeo pode ser o bom.'),
 ('v31', None, 'E ele não acaba.'),
 ('v32', None, 'Livro tem última página. Série tem crédito.'),
 ('v33', None, 'O feed não. O seu cérebro nunca ouve o tal do "acabou".'),
 ('v34', None, 'Esse reset faz o que o feed nunca faz: põe um ponto final.'),
 ('v34b', None, 'É tipo um ctrl+alt+del no cérebro.'),
 # absolution
 ('v35', None, 'Você não foi feito pra ser caçamba de vídeo curto, cara.'),
 ('v36', None, 'Você é gente, porra. E gente tem limite.'),
 ('v37', None, 'E não, não é falta de força de vontade.'),
 ('v38', None, 'Tem um monte de engenheiro muito bem pago trabalhando pra você não parar. Sério.'),
 # the brand line, the app, the CTA
 ('v39', None, 'O feed não tem fim. A gente tem.'),
 ('v40', None, 'O fim. tira só o feed infinito. O Direct, os amigos, quem você segue: fica tudo.'),
 ('v41', None, 'Me faz um favor: comenta FIM aqui embaixo que a gente te manda o link da fila de espera no Direct.'),
 ('v42', .60, 'E começa 2027 sem essa merda de feed infinito.'),
 ('v43', None, 'Agora fecha a porra do app.'),
]
# subtitle cues: lines listed together share one cue (short lines that would flash by otherwise)
GROUPS = [['v11', 'v12'], ['v13', 'v14'], ['v15', 'v16'], ['v31', 'v32']]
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
    nat = min(MAX_GAP, gaps[k]) if k in gaps else None
    air = air if nat is None else (nat if air is None else max(air, nat))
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
