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
MAX_GAP = 1.0
PLAN = [
 # A · the roast
 ('l01', .50, 'Eeei, seu bostinha.'),
 ('l02', None, 'Essa é a sua interrupção de feed.'),
 ('l03', None, 'Parabéns, você chegou oficialmente no fim da porra da internet.'),
 ('l04', None, 'Agora o algoritmo tá te dando esgoto emocional de colherzinha,'),
 ('l05', None, 'e o seu sistema nervoso tá tremendo igual um guaxinim na Ritalina.'),
 ('l06', None, 'Você não tá relaxando.'),
 ('l07', None, 'Você tá engolindo vídeo atrás de vídeo sem nenhum botão de parar.'),
 ('l08', None, 'Você tá tomando um banho de cortisol'),
 ('l09', None, 'e se perguntando por que o seu peito parece que foi atropelado por um gorila de patins.'),
 ('l10', None, 'Se você ainda tá rolando, não é porque tá procurando alguma coisa.'),
 ('l11', None, 'Você tá se maltratando digitalmente, com acompanhamento de dopamina vencida.'),
 ('l12', None, 'Então olha o que a gente vai fazer agora, antes que o seu cérebro derreta de vez.'),
 # B · the protocol (a dry cut to silence before it)
 ('l13', 2.0, 'Isso se chama Protocolo de Interrupção de Feed.'),
 ('l14', None, 'Primeiro, coloca o celular na mesa. Tipo, com a tela pra baixo.'),
 ('l15', None, 'É, continua me ouvindo, mas coloca a porra do celular na mesa.'),
 ('l16', None, 'Agora eu quero que você olhe em volta. Acha cinco coisas que não estão pegando fogo.'),
 ('l17', None, 'E a sua lista de tarefas não conta.'),
 ('l18', None, 'E agora fala em voz alta: quatro cores, três texturas, dois sons e um cheiro.'),
 ('l19', None, 'Isso se chama orientação. Lembra o seu cérebro que você tá aqui.'),
 ('l20', None, 'Você não tá preso em nenhuma simulação esquisita.'),
 ('l21', None, 'Agora junta as palmas das mãos e aperta com força. Muita força.'),
 ('l22', None, 'Segura. Pode tremer.'),
 ('l23', None, 'Sente essa pressão... e solta.'),
 ('l24', None, 'Dá uma chacoalhadinha, vai.'),
 # C · the nerd explanation, the absolution
 ('l25', .70, 'Como eu sou nerd, vou te contar por que isso funciona.'),
 ('l26', None, 'Rolar o feed sequestra a sua amígdala.'),
 ('l27', None, 'Enche o seu corpo de estresse, de cortisol, e dá curto-circuito no seu córtex pré-frontal,'),
 ('l28', None, 'e é por isso que de repente você esquece como piscar, como comer, ou como ter esperança.'),
 ('l29', None, 'Mas esse reset liga o seu nervo vago, pela interocepção e pela consciência bilateral.'),
 ('l30', None, 'Traduzindo: você acabou de voltar pro seu corpo.'),
 ('l31', None, 'Ele interrompe o ciclo de dopamina que te deixa preso, caçando a próxima dose.'),
 ('l32', None, 'É basicamente uma massagem cardíaca no sistema nervoso.'),
 ('l33', None, 'Você não foi feito pra ser uma caçamba cheia de vídeo curto.'),
 ('l34', None, 'Você é um ser humano, porra. Com limites.'),
 # D · the app
 ('l35', .80, 'E olha, eu sei: você vai passar esse vídeo e o próximo já aparece. Sempre aparece.'),
 ('l36', None, 'Mas e se o feed acabasse de verdade?'),
 ('l37', None, 'E não, eu não vou te mandar apagar o app.'),
 ('l38', None, 'A gente criou o fim. Um app que tira os Reels, os Shorts e o "Para você" do Instagram, do YouTube, do TikTok e do Facebook.'),
 ('l39', None, 'O Direct, os amigos e quem você segue continuam lá. Só sai o feed infinito.'),
 ('l40', None, 'Comenta FIM aqui embaixo que a gente te manda o link da fila de espera no Direct.'),
 ('l41', 1.0, 'E começa 2027 sem feed infinito.'),
 ('l42', 1.4, 'O feed não tem fim. A gente tem.'),
]
# subtitle cues: lines listed together share one cue (short lines that would flash by otherwise)
GROUPS = [['l22', 'l23']]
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


SPOKEN = {l['id']: l['text'] for ch in json.load(open(os.path.join(HERE, 'voice', 'script_gemini.json')))['chunks'] for l in ch['lines']}
TL, t = {}, 0.0
for k, air, s in PLAN:
    nat = min(MAX_GAP, gaps[k]) if k in gaps else None
    air = air if nat is None else (nat if air is None else max(air, nat))
    t += air; TL[k] = {'t': round(t, 3), 'd': dur[k], 'p': inner_pauses(k), 's': s, 'w': SPOKEN.get(k, s)}; t += dur[k]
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
