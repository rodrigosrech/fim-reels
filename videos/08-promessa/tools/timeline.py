"""«Promessa quebrada» (Criativo 08). One timeline for picture, sound and subtitles: places every voice line from voice/dur.json with the gaps below (v3+: the speaker's own pauses)
(seconds of air before each line) and writes timeline.js (window.TL for the page) and subs.json (subtitle cues).
Each line also carries its text and the pauses inside it (TL[id].p = [[start, end], …] in seconds from the line start),
so the picture can land on a word: "democracia, liberdade, felicidade e crescimento econômico"."""
import json, os
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dur = json.load(open(os.path.join(HERE, 'voice', 'dur.json')))
# (id, air before the line, subtitle text as written on screen). v3: inside a take the air is the speaker's own silence
# (voice/gaps.json, capped at MAX_GAP); a number here is a minimum (a beat the picture needs); the first line of each take sets its own air.
gaps = json.load(open(os.path.join(HERE, 'voice', 'gaps.json')))
MAX_GAP = .22                    # v5 (the faster cut): the speaker's own air between lines, capped short
PLAN = [
 # A · the hook: the interviewee at the mic; his friends, a zero over each; the babies; the mouse in the box; plenty, and no children
 ('l01', .25, 'Eu tenho 30 anos. Nenhum amigo meu tem filho. Zero. Ninguém.'),
 ('l02', None, 'Ninguém tá tendo filho.'),
 ('l03', None, 'Você sabe o quanto você tem que maltratar um mamífero pra ele parar de ter filhote? Tipo, sério.'),
 ('l04', None, 'Vamos dar um passo atrás. O PIB sobe. As pessoas têm comida suficiente, e tudo mais. E ninguém tá tendo filho.'),
 ('l05', None, 'E isso no mundo inteiro. No Ocidente, no Oriente, em todo lugar tá acontecendo.'),
 # B · the dance: the prom of 1946, the club of today; filmed; watched
 ('l06', .3, 'E tem uma coisa que acontece principalmente com quem é mais novo,|mais novo até que eu: a molecada que tem 18 anos hoje.'),
 ('l07', None, 'Tem um problema enorme: eles não dançam. Ninguém dança. Eles vão pra balada e não dançam.'),
 ('l08', None, 'Por quê? Porque você é gravado.'),
 ('l09', None, 'Se você tem 18 anos e vai pra balada, você é gravado.|Se você chega numa menina e dá errado, você é gravado.'),
 ('l10', None, 'Tudo é vigiado.'),
 # C · why: technology; what the dating apps optimise for; the rules sold
 ('l11', .4, 'Então, se você me perguntar por quê, a minha resposta é tecnologia. A minha resposta é rede social.|A minha resposta é IA. A minha resposta é algoritmo.'),
 ('l12', None, 'Você sabe o que os algoritmos dos apps de namoro fazem? Sabe como eles otimizam?'),
 ('l13', None, 'Eles não otimizam pra você conhecer o amor da sua vida.|Eles otimizam pra você continuar voltando pro app.'),
 ('l14', None, 'E hoje a gente basicamente vendeu todas as nossas regras de namoro, todas as nossas regras de convivência,|pras empresas de tecnologia, sem o nosso consentimento. Empresas que otimizam o algoritmo de anúncio delas.'),
 # D · the wild west; the generations before; let it run loose
 ('l15', .35, 'Eu acho que tem uma coisa profunda aí: a gente, como sociedade,|nunca encarou o fato de que a gente tem que cuidar da tecnologia com responsabilidade.'),
 ('l16', None, 'A gente criou a tecnologia como um velho oeste. Cada um faz o que quer.|Tipo: "ah, vende a vida amorosa da geração mais nova pras empresas, pelo lucro".'),
 ('l17', None, 'Então eu acho que o problema de verdade é que a gente, como sociedade, como governo, as gerações antes de mim,|e a minha também, não quero me excluir disso, as gerações antes de mim simplesmente deixaram a tecnologia correr solta.'),
 # E · the promise; where is it; broken
 ('l18', .35, 'A promessa era: se você deixar a tecnologia correr solta, se você deixar a internet correr solta,|vai ter democracia, liberdade, felicidade e crescimento econômico.'),
 ('l19', .3, 'E cadê isso?'),
 ('l20', .9, 'Eu acho que a minha geração tá percebendo essa promessa quebrada.'),
 # F · fim.: the answer, at the end
 ('l21', .55, 'Por isso a gente criou o fim: um aplicativo que tira os Reels, os Shorts e o "Para você"|do Instagram, do YouTube, do TikTok e do Facebook.'),
 ('l22', None, 'O Direct, os amigos e quem você segue continuam lá. Só sai o feed infinito.'),
 ('l23', None, 'Comenta FIM aqui embaixo, que a gente te manda o link da fila de espera no Direct.'),
]
# subtitle cues: lines listed together share one cue (short lines that would flash by otherwise); "a|b" splits a line in two cues at its longest pause
GROUPS = [['l01', 'l02'], ['l19', 'l20']]
TAIL_HOLD, BLACK = 2.6, 2.4      # after the last line: the comment field (FIM typed, sent), then the wordmark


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
        a_, b_ = text[k].split('|'); P = TL[k]['p']; L_ = lambda u: sum(c.isalnum() for c in u)
        f = L_(a_) / max(1, L_(a_ + b_)); D_ = TL[k]['d']                 # the split: the pause nearest to where the text splits (by letters spoken)
        sp_ = D_ - sum(r[1] - r[0] for r in P); acc, best = 0, None; last = 0
        for r in P:
            acc += r[0] - last; last = r[1]; g_ = acc / max(1e-6, sp_)
            if best is None or abs(g_ - f) < abs(best[0] - f): best = (g_, (r[0] + r[1]) / 2)
        tm = TL[k]['t'] + (best[1] if best and abs(best[0] - f) < .12 else f * D_)
        cues.append({'id': k, 't0': round(t0, 3), 't1': round(tm, 3), 'text': a_}); cues.append({'id': k + 'b', 't0': round(tm, 3), 't1': round(t1, 3), 'text': b_})
        continue
    cues.append({'id': k, 't0': round(t0, 3), 't1': round(t1, 3), 'text': ' '.join(text[g] for g in grp)})
for c in cues:
    span = c['t1'] - c['t0']
    if span < 1.8: print('warning: cue', c['id'], 'is', round(span, 2), 's')
open(os.path.join(HERE, 'timeline.js'), 'w').write('window.TL=' + json.dumps(TL, ensure_ascii=False) + ';\nwindow.TL_END=' + str(END) + ';window.TL_TOTAL=' + str(TOTAL) + ';\nwindow.CUES=' + json.dumps(cues, ensure_ascii=False) + ';\n')
json.dump(cues, open(os.path.join(HERE, 'subs.json'), 'w'), ensure_ascii=False, indent=1)
print('timeline: end of story', END, 's, with end card', TOTAL, 's,', len(cues), 'subtitle cues')
