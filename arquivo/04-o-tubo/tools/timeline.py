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
 # A · the hook (3D): the bullet comes back; the real hurt; the list; every "later"
 ('l01', .3, 'Quando você atira uma bala dentro de um tubo redondo, ela volta.'),
 ('l02', 1.75, 'Mas não é a bala que te machuca.'),
 ('l03', None, 'O que machuca de verdade é saber exatamente o que fazer e mesmo assim fazer o contrário.'),
 ('l04', None, 'Você sabe que devia estudar. Você rola o feed.'),
 ('l05', None, 'Você sabe que devia ir embora. Você fica.'),
 ('l06', None, 'Você sabe que devia começar. Você espera a segunda-feira.'),
 ('l07', None, 'E cada "depois" é mais um tiro dentro do tubo.'),
 # B · psychologists; the shots circle for years; they all come back
 ('l08', 1.0, 'Psicólogos mediram isso.'),
 ('l09', None, 'Quase metade das pessoas que planejavam agir nunca agiu.'),
 ('l10', None, 'Os tiros não te acertam hoje.'),
 ('l11', None, 'Eles ficam girando em silêncio por anos.'),
 ('l12', 1.0, 'E aí voltam todos de uma vez, em forma de: "eu podia ter".'),
 ('l13', 1.5, 'E só volta porque foi você que atirou.'),
 # C · stop firing: 2027, the app, the CTA
 ('l14', 1.5, 'Então para de atirar no tubo e começa 2027 da forma certa.'),
 ('l15', .9, 'Por isso a gente criou o fim. Um aplicativo que tira os Reels, os Shorts e o "Para você" do Instagram, do YouTube, do TikTok e do Facebook.'),
 ('l16', None, 'O Direct, os amigos e quem você segue continuam lá. Só sai o feed infinito.'),
 ('l17', .8, 'Comenta FIM aqui embaixo que a gente te manda o link da fila de espera no Direct.'),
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
