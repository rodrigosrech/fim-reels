"""ASR-guided cut points for the Gemini takes: for each line in order, try the pauses after the previous cut and keep the one whose
segment transcribes closest to the line's text (Whisper via sherpa-onnx). Writes voice/gemini_raw/cuts.json, which gemini_voice.py
uses in place of its proportional guess. Run with a Python that has sherpa_onnx, soundfile, soxr; WHISPER_DIR = a sherpa-onnx Whisper model.
  python tools/align_cuts.py [CHUNK ...]"""
import json, os, re, sys, difflib, unicodedata
import numpy as np, soundfile as sf, soxr, sherpa_onnx
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = os.path.join(HERE, 'voice'); RAW = os.path.join(V, 'gemini_raw')
S = json.load(open(os.path.join(V, 'script_gemini.json'), encoding='utf-8'))
M = os.environ['WHISPER_DIR']; pre = os.path.basename(M).replace('sherpa-onnx-whisper-', '')
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f'{M}/{pre}-encoder.int8.onnx', decoder=f'{M}/{pre}-decoder.int8.onnx',
                                                 tokens=f'{M}/{pre}-tokens.txt', language='pt', task='transcribe', num_threads=int(os.environ.get('ASR_THREADS', 4)))
NUM = {'5': 'cinco', '4': 'quatro', '3': 'tres', '2': 'dois', '1': 'um', '40': 'quarenta', '2027': 'dois mil e vinte e sete'}
def norm(s):
    w = re.sub(r'[^a-z0-9 ]', ' ', unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()).split()
    return ' '.join(NUM.get(x, x) for x in w).split()
def asr(x, sr):
    s = rec.create_stream(); s.accept_waveform(16000, soxr.resample(x.astype(np.float32), sr, 16000)); rec.decode_stream(s); return s.result.text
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
score = lambda t, h: difflib.SequenceMatcher(None, norm(t), norm(h)).ratio()
path = os.environ.get('CUTS_OUT') or os.path.join(RAW, 'cuts.json'); cuts = json.load(open(path)) if os.path.exists(path) else {}
only = set(sys.argv[1:])
for ch in S['chunks']:
    if only and ch['id'] not in only: continue
    x, sr = sf.read(os.path.join(RAW, ch['id'] + '.wav')); P = pauses(x, sr); L = ch['lines']
    # where the first line starts: skip anything before it that doesn't belong (a breath, a laugh)
    nch = lambda t: sum(c.isalnum() for c in t)
    cps = sum(nch(l['text']) for l in L) / (len(x) / sr)                       # characters per second of this take
    plen = {(a + b) // 2: (b - a) / sr for a, b in P}
    prev, bounds = 0, [0]
    for j, l in enumerate(L[:-1]):
        cand = [c for c in plen if c > prev + int(.25 * sr)][:9]
        nxt = L[j + 1]['text']; win = int((nch(nxt) / cps * 1.35 + .35) * sr)
        def s_(c):
            end = max([d for d in plen if c < d <= c + win] or [min(len(x), c + win)])
            return score(l['text'], asr(x[prev:c], sr)) + score(nxt, asr(x[c:end], sr)) + .08 * min(plen[c] / .3, 1)
        best = max(cand, key=s_)
        bounds.append(best); prev = best
    bounds.append(len(x)); cuts[ch['id']] = bounds
    print(ch['id'], [round(b / sr, 2) for b in bounds])
json.dump(cuts, open(path, 'w'), indent=1)
