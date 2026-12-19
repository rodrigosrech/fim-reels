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
MAX_GAP = .4                     # v5 (the faster cut): the speaker's own air between lines, capped short
PLAN = [
 # A · the hook (3D, the dummy in bed at 01:47) → the cut on "salvar"; save it for later; the wait
 ('l01', .25, 'Eu vou fazer um favor pra sociedade, tá? Nesse momento. E pra mim também.'),
 ('l02', None, 'Esse vídeo você vai salvar.'),
 ('l03', .45, 'Você vai salvar, não precisa ouvir agora.'),
 ('l04', None, 'Mas você vai salvar pros dias que você tá enrolando no celular e que você quer dormir.'),
 ('l05', None, 'Que você sabe que você precisa dormir e mesmo assim você não consegue sair do celular.'),
 ('l06', None, 'Então, se não é o caso de agora, não escuta agora. Salva, aí depois você volta quando você precisar, tá?'),
 ('l07', None, 'Então, eu vou esperar vocês tomarem a decisão.'),
 # B · "agora sim": the scolding; tomorrow morning; the simple task
 ('l08', 1.15, 'Agora sim, se você está aqui e você está mexendo no celular e você não está dormindo,|você sabe que precisa dormir, se liga. Se liga.'),
 ('l09', None, 'Por que você está fazendo isso com a sua vida?'),
 ('l10', None, 'Você sabe que amanhã você vai acordar arrependido de ter ficado no celular até mais tarde,'),
 ('l11', None, 'de não ter dormido, porque você vai acordar com sono,|você vai acordar cansado, você vai acordar se sentindo um lixo,'),
 ('l12', None, 'se sentindo, tipo assim, uma pessoa incompetente, de não conseguir fazer uma tarefa simples,|que é o quê? Largar o celular e dormir.'),
 ('l13', None, 'É muito difícil desligar e dormir? Não é, né?'),
 ('l14', None, 'Não devia nem estar deitado na cama com ele,|você não devia nem ter sentado com o celular na mão, deitado na cama com o celular na mão.'),
 # C · fim. (before "nem precisa acabar de ouvir", where people leave)
 ('l15', .45, 'Por isso a gente criou o fim. Um aplicativo que tira os Reels, os Shorts e o "Para você"|do Instagram, do YouTube, do TikTok e do Facebook.'),
 ('l16', None, 'O Direct, os amigos e quem você segue continuam lá. Só sai o feed infinito.'),
 ('l17', None, 'Comenta FIM aqui embaixo que a gente te manda o link da fila de espera no Direct.'),
 # D · do yourself a favour: turn it off; the alarm; 7–8 hours; still here?
 ('l18', .45, 'Então você pode se fazer um favor. Não é me fazer: se fazer um favor.'),
 ('l19', None, 'Desliga isso aqui, nem precisa acabar de ouvir o que eu tô falando.'),
 ('l20', None, 'Desliga isso aqui agora, toma vergonha na cara,|bota seu despertador, vê aí a hora que você precisa acordar, tá?'),
 ('l21', None, 'Calcula aí seu tempo de sono, que você precisa de pelo menos umas 7, 8 horas de sono|pra saber, pra conseguir viver, fazer as suas coisas que você precisa fazer, tá?'),
 ('l22', None, 'Então se faça esse favor aí.'),
 ('l23', None, 'Se você ainda tá vendo isso aqui, você continua errando.'),
 ('l24', None, 'Comenta FIM e desliga. O que você tá fazendo aqui ainda? Vai. Tchau.'),
]
# subtitle cues: lines listed together share one cue (short lines that would flash by otherwise); "a|b" splits a line in two cues at its longest pause
GROUPS = []
TAIL_HOLD, BLACK = 2.1, 2.2      # after the last line: hold the last frame, then the black end card with the logo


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
