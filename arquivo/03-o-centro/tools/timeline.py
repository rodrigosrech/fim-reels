"""One timeline for picture, sound and subtitles: places every voice line from voice/dur.json with the gaps below (v3+: the speaker's own pauses)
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
MAX_GAP = 1.1
PLAN = [
 # A · the bullet, the blade, the center; half of you
 ('l01', .45, 'Você atira uma bala contra uma espada.'),
 ('l02', None, 'Ela se divide em duas.'),
 ('l03', None, 'Mas olha o centro.'),
 ('l04', None, 'Nada encostou nele.'),
 ('l05', None, 'Esse é você.'),
 ('l06', None, 'Todo santo dia.'),
 ('l07', None, 'Você tá jantando com a sua família, e metade de você tá no celular.'),
 ('l08', None, 'Você tá do lado da pessoa que você ama, e metade de você ainda tá repassando o trabalho na cabeça.'),
 ('l09', None, 'Você finalmente senta pra construir o seu projeto, e metade de você tá olhando o de todo mundo.'),
 ('l10', None, 'Duas metades, dois furos, e o centro fica sem nada.'),
 ('l11', None, 'Aí a metade vira hábito, e o hábito vira um ano inteiro em que você só esteve pela metade.'),
 # B · Harvard; what stands in the way
 ('l12', .9, 'Pesquisadores de Harvard mandaram notificações pra mais de 2 mil pessoas em momentos aleatórios do dia.'),
 ('l13', None, 'Em 47% das vezes, a cabeça delas não tava no que elas estavam fazendo.'),
 ('l14', None, 'E isso nunca deixou ninguém mais feliz. Nem quando a cabeça ia pra um lugar bom.'),
 ('l15', None, 'A bala não errou porque era fraca.'),
 ('l16', None, 'Tinha alguma coisa no caminho.'),
 ('l17', None, 'No seu caso, é uma notificação, uma preocupação, um "e se".'),
 ('l18', None, 'Nunca parece que você tá errando.'),
 ('l19', None, 'Parece que você tá só fazendo várias coisas ao mesmo tempo.|Até você olhar pro centro e ver que as pessoas que você ama pararam de esperar ali.'),
 # C · take the blade away: the app; the whole bullet; the CTA
 ('l20', 1.6, 'Então tira a lâmina do caminho e começa 2027 da forma certa.'),
 ('l21', None, 'Por isso a gente criou o fim. Um aplicativo que tira os Reels, os Shorts e o "Para você" do Instagram, do YouTube, do TikTok e do Facebook.'),
 ('l22', None, 'O Direct, os amigos e quem você segue continuam lá. Só sai o feed infinito.'),
 ('l23', 1.0, 'Porque bala dividida sempre erra. E só o que está inteiro acerta o centro.'),
 ('l24', None, 'Comenta FIM aqui embaixo que a gente te manda o link da fila de espera no Direct.'),
]
# subtitle cues: lines listed together share one cue (short lines that would flash by otherwise); "a|b" splits a line in two cues at its longest pause
GROUPS = []
TAIL_HOLD, BLACK = 2.3, 2.6      # after the last line: hold the last frame, then the black end card with the logo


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


SPOKEN = {l['id']: l['text'] for ch in json.load(open(os.path.join(HERE, 'voice', 'script_gemini.json')))['chunks'] for l in ch['lines']}
TL, t = {}, 0.0
for k, air, s in PLAN:
    nat = min(MAX_GAP, gaps[k]) if k in gaps else None
    air = air if nat is None else (nat if air is None else max(air, nat))
    t += air; TL[k] = {'t': round(t, 3), 'd': dur[k], 'p': inner_pauses(k), 's': s.replace('|', ' '), 'w': SPOKEN.get(k, s)}; t += dur[k]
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
    if '|' in text[k]:
        a_, b_ = text[k].split('|'); P = TL[k]['p']; q = max(P, key=lambda r: r[1] - r[0]); tm = TL[k]['t'] + (q[0] + q[1]) / 2
        cues.append({'id': k, 't0': round(t0, 3), 't1': round(tm, 3), 'text': a_}); cues.append({'id': k + 'b', 't0': round(tm, 3), 't1': round(t1, 3), 'text': b_})
        continue
    cues.append({'id': k, 't0': round(t0, 3), 't1': round(t1, 3), 'text': ' '.join(text[g] for g in grp)})
for c in cues:
    span = c['t1'] - c['t0']
    if span < 1.8: print('warning: cue', c['id'], 'is', round(span, 2), 's')
open(os.path.join(HERE, 'timeline.js'), 'w').write('window.TL=' + json.dumps(TL, ensure_ascii=False) + ';\nwindow.TL_END=' + str(END) + ';window.TL_TOTAL=' + str(TOTAL) + ';\nwindow.CUES=' + json.dumps(cues, ensure_ascii=False) + ';\n')
json.dump(cues, open(os.path.join(HERE, 'subs.json'), 'w'), ensure_ascii=False, indent=1)
print('timeline: end of story', END, 's, with end card', TOTAL, 's,', len(cues), 'subtitle cues')
