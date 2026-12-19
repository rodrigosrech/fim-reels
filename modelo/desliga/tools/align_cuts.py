"""Where to cut each Gemini take into lines, by ear (speech recognition), and the end-of-take glitch.
For each chunk, in order, it tries the pauses near the expected end of each line and keeps the one whose two sides transcribe closest
to the two lines' text (Whisper small via sherpa-onnx). Then it moves the take's last cut before the short loud burst Gemini often leaves
at the very end of a take (≈ 0.17 s, ≈ −4 dB, with a frame of digital silence inside). Writes voice/gemini_raw/cuts.json, which
tools/gemini_voice.py uses in place of its proportional guess.
  sh ../../ferramentas/py tools/align_cuts.py [CHUNK ...]      then tools/gemini_voice.py again, and ferramentas/checagens/checar.py . voz
Each cut is looked for among the pauses near where an even pace (by characters) would put it, ±30 % of the line (at least ±1 s).
The model: $FIM_ASR (set by ferramentas/caminhos.sh; installed by setup/instalar.sh). A chunk you fixed by hand: leave it out of the list."""
import json, os, sys
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIT = HERE
while KIT != '/' and not os.path.exists(os.path.join(KIT, 'ferramentas', 'caminhos.sh')): KIT = os.path.dirname(KIT)
sys.path.insert(0, os.path.join(KIT, 'ferramentas', 'checagens'))
from checar import ouvir, parecido                       # the same ears and the same score as the checks

V = os.path.join(HERE, 'voice'); RAW = os.path.join(V, 'gemini_raw')
S = json.load(open(os.path.join(V, 'script_gemini.json'), encoding='utf-8'))


def pauses(x, sr, rel=32, min_len=.04):
    w = int(.01 * sr); n = len(x) // w
    e = np.convolve(np.sqrt(np.mean(x[:n * w].reshape(n, w) ** 2, 1)), np.ones(3) / 3, 'same'); db = 20 * np.log10(e + 1e-9)
    sil = db < db.max() - rel; out, i = [], 0
    while i < n:
        j = i
        while j < n and sil[j] == sil[i]: j += 1
        if sil[i] and (j - i) * .01 >= min_len and i > 0 and j < n: out.append((i * w, j * w))
        i = j
    return out


def end_burst(x, sr):
    """the sample where the end-of-take burst starts (or len(x) when there is none)"""
    w = int(.005 * sr); tail = x[-int(.6 * sr):]; n = len(tail) // w
    db = 20 * np.log10(np.sqrt(np.mean(tail[:n * w].reshape(n, w) ** 2, 1)) + 1e-9)
    i = n - 1
    while i > 0 and (db[i] > -12 or db[i] < -150): i -= 1
    onset = len(x) - len(tail) + (i + 1) * w
    return onset - int(.012 * sr) if len(x) - onset > .05 * sr else len(x)


nch = lambda t: sum(c.isalnum() for c in t)
path = os.path.join(RAW, 'cuts.json'); cuts = json.load(open(path)) if os.path.exists(path) else {}
only = set(sys.argv[1:])
for ch in S['chunks']:
    if only and ch['id'] not in only: continue
    x, sr = sf.read(os.path.join(RAW, ch['id'] + '.wav')); x = x.mean(1) if x.ndim > 1 else x
    last = end_burst(x, sr); L = [l['text'] for l in ch['lines']]
    plen = {(a + b) // 2: (b - a) / sr for a, b in pauses(x, sr) if (a + b) // 2 < last}
    C = sorted(plen)
    # where each line should end if the rest of the take were spoken at an even pace (characters → time), from the last cut on
    guess = lambda frm, j: frm + (last - frm) * nch(L[j]) / sum(nch(t) for t in L[j:])
    nearest = lambda t, after: min([c for c in C if c > after] or [last], key=lambda c: abs(c - t))
    prev, bounds = 0, [0]
    for j in range(len(L) - 1):
        g = guess(prev, j); W = max(1.0 * sr, .3 * (g - prev))
        cand = [c for c in C if c > prev + .25 * sr and abs(c - g) <= W] or [nearest(g, prev + .25 * sr)]
        def s_(c):
            # left: the whole line; right: the first 2 s after the cut against the best-matching opening words of the next line
            # (a wrong cut leaves a word of one line on the other side, and both scores drop)
            h = ouvir(x[c:min(last, c + 2 * sr)], sr); w = L[j + 1].split()
            right = max(parecido(' '.join(w[:k]), h) for k in range(1, len(w) + 1))
            return parecido(L[j], ouvir(x[prev:c], sr)) + right + .08 * min(plen.get(c, 0) / .3, 1)   # a real silence beats a gap in a breath
        best = max(cand, key=s_)
        bounds.append(best); prev = best
    bounds.append(last); cuts[ch['id']] = bounds
    print(ch['id'], [round(b / sr, 2) for b in bounds], '' if last == len(x) else f'(end burst cut: {round((len(x) - last) / sr, 2)} s)', flush=True)
json.dump(cuts, open(path, 'w'), indent=1)
