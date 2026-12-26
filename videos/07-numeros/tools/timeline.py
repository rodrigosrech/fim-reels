"""«Números» (Criativo 07). One timeline for picture, sound and subtitles: places every voice line from voice/dur.json with the gaps below (v3+: the speaker's own pauses)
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
MAX_GAP = .22                    # v5 (the faster cut): the speaker's own air between lines, capped short
PLAN = [
 # A · the hook: he wakes up, the room, a number over every object; the laptop, the jacket, the bed, the gym card
 ('l01', .25, 'E se amanhã você acordasse e, em cima de cada objeto do seu quarto, desse pra ver um número?'),
 ('l02', None, 'Não é o preço. Não é a idade. É quantas vezes você ainda vai usar aquilo na vida.'),
 ('l03', None, 'Você abre o notebook, e em cima dele tem um numerozinho brilhando: 312.'),
 ('l04', None, 'Você pisca. Continua lá.'),
 ('l05', None, 'A sua jaqueta favorita tem 24. A sua cama, 4.092.'),
 ('l06', None, 'Aí você vê o cartão da academia em cima da mesa: 7.|Você assinou faz um ano. Sete vezes. Mais sete vezes, e acabou.'),
 # B · the turn: the phone; it is maths; the profiles; the screen goes dark; the question
 ('l07', .5, 'Aí você olha pro celular. E o número dele não para de subir.'),
 ('l08', None, '1.423.500 vezes.'),
 ('l09', None, 'Isso não é mágica. É conta.|Uma pesquisa no Brasil mostrou que a gente olha pro celular 78 vezes por dia. Em 50 anos, dá isso.'),
 ('l10', None, 'E dentro dele, cada perfil também tem um número.|A influencer que você nem conhece: 3.650. O jogador: 2.920. O perfil do ex: 1.095.'),
 ('l11', .6, 'Aí a tela apaga. E no reflexo, em cima de você, também tem um número. O menor de todos.'),
 ('l12', None, 'Quantas vezes você vai olhar pro perfil dos outros, e quantas vezes você vai começar a olhar pra você?'),
 # C · fim.
 ('l13', .4, 'Por isso a gente criou o fim: um aplicativo que tira os Reels, os Shorts e o "Para você"|do Instagram, do YouTube, do TikTok e do Facebook.'),
 ('l14', None, 'O Direct, os amigos e quem você segue continuam lá. Só sai o feed infinito.'),
 ('l15', None, 'Comenta FIM aqui embaixo, que a gente te manda o link da fila de espera no Direct.'),
 # D · the guitar; Harvard; a year later; the question
 ('l16', .7, 'O violão velho no canto tem 1. Você fica um tempão sentado na cama, olhando pra esse 1.'),
 ('l17', None, 'Mas aí, na sexta, você pega o violão pela primeira vez em meses.|Toca um acorde. Fica horrível. Mas você continua.'),
 ('l18', .3, 'Por mais de 85 anos, pesquisadores de Harvard acompanharam centenas de pessoas, da adolescência até a velhice.|E o que mais fazia alguém se sentir realizado não era dinheiro, nem status, nem talento. Era com quem a pessoa passava o tempo.'),
 ('l19', .4, 'Um ano depois, você acorda, e os números sumiram.|Mas você percebe uma coisa: eles sempre estiveram lá. No seu notebook, nas suas roupas, no celular na sua mão agora.'),
 ('l20', None, 'E a maioria desses números é menor do que você imagina.'),
 ('l21', None, 'Então me diz: em qual objeto você teria medo de ver o número? E o que você vai fazer sobre isso hoje?|Me conta nos comentários. E comenta FIM, que a gente te manda o link da fila de espera.'),
]
# subtitle cues: lines listed together share one cue (short lines that would flash by otherwise); "a|b" splits a line in two cues at its longest pause
GROUPS = []
TAIL_HOLD, BLACK = 2.9, 2.4      # after the last line: the comment field (FIM typed) over the room far away, then the wordmark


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
