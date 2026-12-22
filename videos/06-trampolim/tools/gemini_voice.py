"""The narration, from voice/script_gemini.json: one Gemini TTS take per chunk (so the lines flow like speech and share one tone),
cut into one WAV per line at natural speed (v3: the approved spontaneous test), only pauses longer than 0.6 s inside a line shortened.
Also writes voice/gaps.json: the natural silence before each line inside its take, so the timeline can keep the speaker's own rhythm.
  python tools/gemini_voice.py [--force CHUNK ...]      raw takes are cached in voice/gemini_raw/ (no API call when present)
Writes voice/<id>.wav and voice/dur.json. Needs GEMINI_API_KEY (or a proxy that adds x-goog-api-key) only for missing takes.
Cutting: the cuts are chosen among the pauses of the take so that the speech time before each cut matches the share of the text
before it (dynamic programming, long pauses preferred); check the result with an ASR pass."""
import json, os, sys, subprocess, tempfile
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gemini_tts import synth, write_wav

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = os.path.join(HERE, 'voice'); RAW = os.path.join(V, 'gemini_raw')
S = json.load(open(os.path.join(V, 'script_gemini.json'), encoding='utf-8'))
FORCE = set(sys.argv[sys.argv.index('--force') + 1:]) if '--force' in sys.argv else set()
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
KEEP_PAUSE, TEMPO = .3, 1.1


def frames_db(x, sr, hop=.01):
    w = int(hop * sr); n = len(x) // w
    e = np.sqrt(np.mean(x[:n * w].reshape(n, w) ** 2, axis=1))
    e = np.convolve(e, np.ones(3) / 3, 'same')
    return 20 * np.log10(e + 1e-9), w


def pauses(x, sr, rel=32, min_len=.07):
    db, w = frames_db(x, sr); sil = db < db.max() - rel
    out, i, n = [], 0, len(sil)
    while i < n:
        j = i
        while j < n and sil[j] == sil[i]: j += 1
        if sil[i] and (j - i) * .01 >= min_len and i > 0 and j < n: out.append((i * w, j * w))
        i = j
    return out, sil, w


def choose_cuts(x, sr, texts):
    """K lines → K-1 pauses: the speech time before each cut should match the share of characters before it."""
    K = len(texts)
    if K == 1: return []
    P, sil, w = pauses(x, sr)
    speech = np.cumsum(~sil) * .01; tot = speech[-1]
    chars = np.array([sum(ch.isalnum() for ch in t) for t in texts], float); cum = np.cumsum(chars)[:-1] / chars.sum()
    pos = [speech[min(len(speech) - 1, ((a + b) // 2) // w)] / tot for a, b in P]
    plen = [(b - a) / sr for a, b in P]
    C = len(P); INF = 1e18
    cost = lambda j, c: 60 * (pos[c] - cum[j]) ** 2 - .9 * np.log(plen[c] / .07)
    best = np.full((K - 1, C), INF); back = np.zeros((K - 1, C), int)
    for c in range(C): best[0, c] = cost(0, c)
    for j in range(1, K - 1):
        run, arg = INF, -1
        for c in range(C):
            if c - 1 >= 0 and best[j - 1, c - 1] < run: run, arg = best[j - 1, c - 1], c - 1
            if arg >= 0: best[j, c] = run + cost(j, c); back[j, c] = arg
    c = int(np.argmin(best[K - 2])); sel = [c]
    for j in range(K - 2, 0, -1): c = back[j, c]; sel.append(c)
    return [P[c] for c in sel[::-1]]


def tighten(x, sr, keep=KEEP_PAUSE):
    """Shorten every pause longer than `keep` inside a line to `keep` (its two edges kept, its middle cut)."""
    P, _, _ = pauses(x, sr, rel=35, min_len=keep)
    out, last, h, f = [], 0, int(keep * sr / 2), int(.01 * sr)
    for a, b in P:
        l, r = x[last:a + h].copy(), x[b - h:b].copy()
        l[-f:] *= np.linspace(1, 0, f); r[:f] *= np.linspace(0, 1, f)        # no click where the middle of the pause is cut out
        out += [l, r]; last = b
    out.append(x[last:]); return np.concatenate(out)


def trim(x, sr, lead=.03, tail=.08, where=False):
    db, w = frames_db(x, sr); on = np.where(db > db.max() - 38)[0]
    a = max(0, on[0] * w - int(lead * sr)); b = min(len(x), (on[-1] + 1) * w + int(tail * sr))
    y = x[a:b].copy(); f = int(.008 * sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return (y, a, b) if where else y


def tempo(x, sr, k=TEMPO):
    if k == 1.0: return x
    x = np.concatenate([np.zeros(int(.2 * sr)), x, np.zeros(int(.4 * sr))])     # padding: atempo drops the last few hundred ms
    with tempfile.TemporaryDirectory() as d:
        i, o = os.path.join(d, 'i.wav'), os.path.join(d, 'o.wav'); sf.write(i, x, sr)
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', i, '-af', f'atempo={k}', o], check=True)
        return sf.read(o)[0]


os.makedirs(RAW, exist_ok=True)
dur, gaps = {}, {}
for ch in S['chunks']:
    raw = os.path.join(RAW, ch['id'] + '.wav')
    texts = [l['text'] for l in ch['lines']]
    if not os.path.exists(raw) and os.environ.get('VOICE_PROVISIONAL'):        # no take yet (daily quota): silent placeholders of the estimated length
        for l in ch['lines']:
            d = round(sum(c.isalnum() for c in l['text']) / 14.5 + .2, 3)
            sf.write(os.path.join(V, l['id'] + '.wav'), np.zeros(int(d * 24000), np.float32), 24000); dur[l['id']] = d
            if l is not ch['lines'][0]: gaps[l['id']] = .55
        print('provisional', ch['id']); continue
    if not os.path.exists(raw) or ch['id'] in FORCE:
        if ch.get('tag') or S.get('tag'):     # since 12/2026 the model reads any prose direction aloud: the tone goes in a short [tag] before the text
            prompt = (ch.get('tag') or S['tag']) + ' ' + '\n'.join(texts)
        else: prompt = S['profile'].replace('{extra}', ch.get('extra', '')) + '\n'.join(texts)
        pcm, rate = synth(prompt, ch.get('voice', S['voice']), S['model']); write_wav(raw, pcm, rate)
        print('take', ch['id'], round(len(pcm) / 2 / rate, 2), 's')
        cp = os.path.join(RAW, 'cuts.json')                                       # a new take: its old cut points no longer apply
        if os.path.exists(cp):
            C0 = json.load(open(cp))
            if C0.pop(ch['id'], None) is not None:
                json.dump(C0, open(cp, 'w'), indent=1); print('  cuts for', ch['id'], 'dropped: run tools/align_cuts.py', ch['id'], 'then this again')
    x, sr = sf.read(raw)
    CUTS = json.load(open(os.path.join(RAW, 'cuts.json'))) if os.path.exists(os.path.join(RAW, 'cuts.json')) else {}
    if ch['id'] in CUTS and ch['id'] not in FORCE: bounds = CUTS[ch['id']]          # checked by tools/align_cuts.py
    else: cuts = choose_cuts(x, sr, texts); bounds = [0] + [(a + b) // 2 for a, b in cuts] + [len(x)]
    prev_end = None
    for l, s, e in zip(ch['lines'], bounds[:-1], bounds[1:]):
        y, a, b = trim(x[s:e], sr, where=True)
        if prev_end is not None: gaps[l['id']] = round(max(0, s + a - prev_end) / sr / TEMPO, 3)    # the speaker's own silence before this line
        prev_end = s + b
        y = tighten(y, sr); y = trim(tempo(y, sr), sr)
        sf.write(os.path.join(V, l['id'] + '.wav'), y.astype(np.float32), sr); dur[l['id']] = round(len(y) / sr, 3)
# a line taken from another take of the same chunk (cuts.json "alt": {"l11": ["B1", start, end]}), when the main take slurred it
for k, (take, s, e) in (CUTS.get('alt') or {}).items():
    x, sr = sf.read(os.path.join(RAW, take + '.wav'))
    y = trim(tempo(tighten(trim(x[s:e], sr), sr), sr), sr)
    sf.write(os.path.join(V, k + '.wav'), y.astype(np.float32), sr); dur[k] = round(len(y) / sr, 3); print('alt take', k, 'from', take)
json.dump(dur, open(os.path.join(V, 'dur.json'), 'w'), indent=1)
json.dump(gaps, open(os.path.join(V, 'gaps.json'), 'w'), indent=1)
print('lines', len(dur), 'total speech', round(sum(dur.values()), 1), 's')
