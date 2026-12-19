"""Sound for "Interrupção de feed" (fim.): Portuguese voice-over + score + foley, all placed from events.json.
Score: F major, 100 bpm (0.6 s beats), small pitched instruments that follow the hands (style palette):
  A  0–9     a walking pizzicato + marimba that STOPS on "Ei." (the interruption); a fake fanfare on "Parabéns", a deflating pizz on "Brincadeira"
  B  9–17    the walk again, lighter; harp up on the pull-back; a vibraphone note on "a mensagem continua lá"
  C  17–24   the walk with a glockenspiel blip for every post
  D/E 24–35  the swipe ticks, a harp sweep as the line bends, a marimba ostinato that speeds up with the wheel, low hits on the jolts
  F  35–39   reel ticks, a lever clack, two winning notes and one that misses
  G  39–42   a four-note loop inside the head; then a hard cut and real silence (room tone only) before "Protocolo"
  count      one high note per number, a harp chord when the line gets its end
  K–M 62–84  vibraphone and soft strings; a kalimba for every handshake; the letters of "fim" on three rising notes; a light pizz to the end
  END        the cut to black lands on a low soft hit and a held chord
Voice: compressed, ≈10 dB (RMS) above the music; the music dips 300 Hz–4 kHz and ducks under each line. −14 LUFS is set by mux.sh.
Run from the library root: .venv/bin/python films/fim-interrupcao/mix.py  → films/fim-interrupcao/out/mix.wav
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, pop, thump, step

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
DUR = float(D['dur']); N = int(round(DUR * SR))
EV = D['ev']
rng = np.random.default_rng(7)
first = lambda typ: [e for e in EV if e['type'] == typ]
one = lambda typ: first(typ)[0]['t']
VO = {e['id']: (e['t'], e['d']) for e in first('vo')}
T_END = one('black')
BEAT = .6

# ================= score =================
ev = []
F2, C3, A2, Bb2, D3, G2 = 41, 48, 45, 46, 50, 43
def walk(t0, t1, vel=.5, mar=True, mvel=.17, bass=(F2, C3, D3, C3)):
    """walking pizzicato (quarters) + soft marimba broken chord (eighths) on the beat grid"""
    k = int(np.ceil(t0 / BEAT))
    while k * BEAT < t1 - .05:
        t = k * BEAT; b = k % 16
        root = [F2, F2, D3 - 12 + 12, C3][(k // 4) % 4]
        chord = [[65, 69, 72], [65, 69, 72], [62, 65, 69], [60, 64, 67]][(k // 4) % 4]
        ev.append((t, 'contrabass_pizz', [root, root + 7, root + 12, root + 7][k % 4], .5, vel - .08 * (k % 2), -.05, .85))
        if mar:
            for h in range(2):
                p = chord[(k * 2 + h) % 3] + (12 if (k * 2 + h) % 6 == 4 else 0)
                ev.append((t + h * BEAT / 2, 'marimba', p, .3, mvel + .04 * (h == 0), .25, .45))
        k += 1
# A: walking from frame 0, stops dead on "Ei." (the dot lands)
walk(0, one('land') - .02)
ev.append((one('land'), 'glockenspiel', 84, 1.2, .5, .2, .45)); ev.append((one('land') + .01, 'vibraphone', 72, 2.2, .35, .1, .4))
# the fake fanfare on "Parabéns", the deflate on "Brincadeira"
tc = one('cheer')
for i, p in enumerate([65, 69, 72, 77, 81, 84]): ev.append((tc + i * .05, 'harp', p, 1.2, .5, -.3 + .12 * i, .55))
for i, p in enumerate([77, 81, 84, 89]): ev.append((tc + .32 + i * .09, 'glockenspiel', p, .8, .35, .2, .32))
for i, p in enumerate([72, 76, 79]): ev.append((tc + .3, 'vibraphone', p, 1.8, .38, -.1 + .1 * i, .42))
td = one('deflate')
for i, p in enumerate([53, 52, 51, 48]): ev.append((td + i * .17, 'contrabass_pizz', p - 12 + 12, .4 + .2 * (i == 3), .5, 0, .8))
# B, C: walking again
tw = VO['v04'][0] + .95
walk(tw, one('pan') + .1, vel=.45)
walk(one('pan') + .9, VO['v06'][0] + .1, vel=.36, mvel=.13)
for i, p in enumerate([60, 65, 69, 72, 77, 81, 84]): ev.append((one('pullback') + i * .16, 'harp', p, 1.0, .38, -.5 + .15 * i, .42))
ev.append((one('measure'), 'marimba', 77, .6, .4, .3, .5)); ev.append((one('measure') + .12, 'marimba', 81, .6, .35, .35, .45))
ev.append(dict(t=VO['v06'][0] + .2, inst='cellos', pitch=53, dur=2.6, vel=.28, pan=-.1, gain=.26, attack=.5))
ev.append((VO['v07'][0] + .55, 'vibraphone', 69, 2.4, .32, .2, .38)); ev.append((VO['v07'][0] + .57, 'vibraphone', 74, 2.4, .28, .25, .32))
walk(one('hop') + .85, one('brake'), vel=.44)
POSTP = {'cook': 84, 'dog': 88, 'couple': 91}
for e in first('pop'):
    if 'kind' in e: ev.append((e['t'], 'glockenspiel', POSTP[e['kind']], .6, .35, .45, .32))
ev.append((one('yank') + .05, 'contrabass_pizz', 53, .3, .5, -.2, .7)); ev.append((one('yank') + .2, 'contrabass_pizz', 41, .5, .55, -.2, .8))
# D: two flicks, the bend, the wheel
for e in first('flick'): ev.append((e['t'] + .06, 'marimba', 84, .25, .45, .3, .45))
tb = one('bend'); db = first('bend')[0]['d']
for i, p in enumerate([53, 57, 60, 65, 69, 72, 77, 81]): ev.append((tb + i * db / 8, 'harp', p, 1.2, .4, -.4 + .1 * i, .45))
ev.append(dict(t=tb, inst='violins', pitch=72, dur=db + .6, vel=.3, pan=.2, gain=.24, attack=db * .9))
ts = one('spin'); te = one('shrink')
t = ts; k = 0
pat = [65, 72, 69, 72, 65, 74, 69, 74]
while t < te - .05:                                  # ostinato: rate follows the wheel (faster after each jolt)
    rate = 7.0
    for j in first('jolt'):
        if t > j['t']: rate += 2.5
    ev.append((t, 'marimba', pat[k % 8] + (12 if k % 16 >= 8 and rate > 10 else 0), .2, .2 + .03 * (k % 2 == 0), .25 * np.sin(k), .42))
    if k % 4 == 0: ev.append((t, 'contrabass_pizz', [F2, F2, Bb2, C3][(k // 8) % 4], .35, .45, 0, .75))
    t += 1 / rate; k += 1
for e in first('jolt'):
    ev.append((e['t'], 'contrabass_pizz', 36, .6, .65, 0, .9)); ev.append((e['t'], 'glockenspiel', 89, .7, .38, .1, .3))
ev.append(dict(t=one('run'), inst='violas', pitch=60, dur=first('run')[0]['d'] + 1.0, vel=.26, pan=-.2, gain=.2, attack=.6))
# F: the slot machine
for e in first('reelspin'):
    t = e['t']; k = 0
    while t < e['t'] + e['d']:
        ev.append((t, 'marimba', [84, 86][k % 2], .12, .14, .4 * np.sin(k * 1.3), .3)); t += .075; k += 1
for e in first('reelstop'):
    i = e['i']; p = [77, 81, 78][i]
    ev.append((e['t'], 'vibraphone', p, 1.2 if i < 2 else .7, .42, e.get('pan', 0), .45))
    if i == 2: ev.append((e['t'] + .02, 'contrabass_pizz', 42, .4, .45, .3, .7))
# G: inside the head, a loop of four notes, softly
td0 = one('inside'); tcut = one('cut')
t = td0; k = 0
while t < tcut - .1:
    ev.append((t, 'glockenspiel', [77, 72, 74, 69][k % 4], .5, .22, -.2 + .4 * (k % 2), .26)); t += .3; k += 1
ev.append((one('enddot'), 'vibraphone', 84, 1.4, .3, .5, .35))
# Protocol: "Agora." gets one low note
ev.append((one('agora'), 'contrabass_pizz', F2, .8, .6, 0, .85)); ev.append((one('agora'), 'marimba', 65, .5, .35, 0, .4))
# countdown: one note per number, falling; a harp chord when the line gets its end
for e in first('node'): ev.append((e['t'] - .28, 'glockenspiel', [84, 82, 81, 79, 77][e['k']], 1.0, .36, -.2 + .1 * e['k'], .34))
te_ = one('endline')
for i, p in enumerate([53, 60, 65, 69, 72, 77]): ev.append((te_ + .1 + i * .04, 'harp', p, 1.3, .45, -.3 + .12 * i, .5))
ev.append(dict(t=te_ + .1, inst='cellos', pitch=53, dur=1.2, vel=.26, pan=0, gain=.2, attack=.3))
# J: "Voltou." / the shrug
tv = one('turn')
ev.append((tv, 'contrabass_pizz', 48, .35, .5, 0, .75)); ev.append((tv + .17, 'contrabass_pizz', 41, .5, .5, 0, .75))
tsh = one('shrug')
ev.append((tsh, 'marimba', 72, .3, .4, -.2, .45)); ev.append((tsh + .2, 'marimba', 67, .4, .38, .2, .42))
# K–M: warm chords (F – Dm – Bb – C – F …), kalimba per handshake, the drop, the letters
t0k = VO['v30'][0] - .1
prog = [(41, [65, 69, 72]), (38, [62, 65, 69]), (46, [62, 65, 70]), (48, [64, 67, 72])]
t = t0k; i = 0
while t < T_END - .3:
    root, ch = prog[i % 4]; L = 2.4
    for j, p in enumerate(ch): ev.append((t + j * .03, 'vibraphone', p, L, .24, -.2 + .2 * j, .32))
    ev.append(dict(t=t, inst='cellos', pitch=root + 12, dur=L + .2, vel=.24, pan=-.15, gain=.2, attack=.4))
    if t > one('lift') - .2:
        for b in range(4): ev.append((t + b * BEAT, 'contrabass_pizz', root + [0, 7, 12, 7][b], .45, .4, 0, .7))
    t += L; i += 1
for e in first('clasp'):
    if e.get('small'): ev.append((e['t'], 'kalimba', [72, 74, 76, 79][e['k'] % 4], .6, .4, e.get('pan', 0), .4))
    else: ev.append((e['t'], 'kalimba', [77, 81][e['k']], 1.0, .62, e.get('pan', 0), .7))
ev.append((one('drop') + .05, 'glockenspiel', 79, .6, .3, -.5, .3)); ev.append((one('drop') + .25, 'glockenspiel', 74, .7, .28, -.6, .28))
for e in first('letter'): ev.append((e['t'], 'glockenspiel', [77, 81, 84][e['i']], 1.0, .42, .2, .38))
tl = first('letter')[-1]['t']
for i, p in enumerate([65, 69, 72, 77]): ev.append((tl + .25 + i * .03, 'vibraphone', p, 2.2, .4, -.2 + .13 * i, .45))
te2 = one('envelope'); de = first('envelope')[0]['d']
for i, p in enumerate([72, 76, 79, 84]): ev.append((te2 + i * de / 4, 'kalimba', p, .7, .45, -.3 + .2 * i, .45))
ev.append((one('arrive'), 'glockenspiel', 89, .9, .35, .2, .32))
ev.append((one('roll'), 'marimba', 77, .2, .4, .2, .45)); ev.append((one('roll') + .2, 'marimba', 79, .3, .45, .2, .5))
ev.append((one('letgo'), 'harp', 72, 1.0, .35, .3, .4)); ev.append((one('letgo') + .06, 'harp', 69, 1.0, .33, .2, .38))
# END: the cut to black lands on a held chord
for i, p in enumerate([41, 53, 60, 65, 69, 72, 77]): ev.append((T_END + i * .025, 'harp', p, 3.0, .5, -.3 + .1 * i, .55))
for i, p in enumerate([65, 69, 72, 76]): ev.append((T_END + .02, 'vibraphone', p, 2.6, .4, -.2 + .13 * i, .45))
ev.append(dict(t=T_END, inst='cellos', pitch=41, dur=2.6, vel=.34, pan=0, gain=.3, attack=.08))
S.seed(5)
music = S.render(ev, dur=DUR + 3, master=False)[:N]
if len(music) < N: music = np.concatenate([music, np.zeros((N - len(music), 2), np.float32)])
music = S.room(music, size=.3, mix=.16)

# ================= foley =================
fx = np.zeros((N, 2))
for e in EV:
    t, typ, pan = e['t'], e['type'], e.get('pan', 0) * .7
    if typ == 'step': add(fx, lp(step(1.0), 2600) * .035, t, 1.0, pan + .1 * (int(t * 10) % 2 * 2 - 1))
    elif typ == 'fall': n = int(e['d'] * SR); add(fx, bp(rng.standard_normal(n), 1500, 6000) * (np.arange(n) / n) ** 2 * .03, t, 1.0, .2)
    elif typ == 'land': add(fx, lp(thump(1.0, 140), 1200) * .12, t, 1.0, .2); add(fx, lp(click(pitch=.4), 2400) * .05, t + .005, 1.0, .2)
    elif typ in ('erase', 'regrow', 'endline'): n = int(e['d'] * SR); add(fx, bp(rng.standard_normal(n), 2500, 7000) * np.sin(np.pi * np.arange(n) / n) * .02, t, 1.0, .4)
    elif typ in ('pan', 'pullback', 'pushin', 'hop', 'travel', 'lift'): add(fx, lp(whoosh(min(e['d'], 1.6)), 1800) * .055, t, 1.0, 0)
    elif typ == 'pop': add(fx, lp(pop(1.0), 3500) * (.05 if e.get('small') else .09), t, 1.0, pan)
    elif typ == 'yank': add(fx, lp(whoosh(.5), 2600) * .08, t, 1.0, -.4)
    elif typ == 'brake': add(fx, hp(bp(rng.standard_normal(int(.25 * SR)), 2000, 6000), 1500) * np.linspace(1, 0, int(.25 * SR)) * .02, t, 1.0, 0)
    elif typ == 'flick': add(fx, lp(whoosh(.2), 3000) * .05, t, 1.0, .3)
    elif typ == 'bend': add(fx, lp(whoosh(e['d']), 1500) * .06, t, 1.0, 0)
    elif typ == 'close': add(fx, lp(click(pitch=.38), 2200) * .1, t, 1.0, 0)
    elif typ == 'spin':
        n = int(e['d'] * SR); x = bp(rng.standard_normal(n), 300, 1400) * .008 * (.7 + .3 * np.sin(np.arange(n) / SR * 2 * np.pi * 1.2))
        add(fx, x, t, 1.0, 0)
    elif typ == 'clasp': add(fx, lp(click(pitch=.42), 2600) * (.06 if e.get('small') else .12), t, 1.0, pan)
    elif typ == 'pulse':
        d = e['d'] + .1; n = int(d * SR); x = bp(rng.standard_normal(n), 1500, 5000) * np.sin(np.pi * np.arange(n) / n) ** 2 * .03
        for i in range(n // 480): add(fx, x[i * 480:(i + 1) * 480], t + i * 480 / SR, 1.0, -.7 + 1.4 * i / max(1, n // 480))
    elif typ == 'jolt': add(fx, lp(thump(1.0, 70), 700) * .14, t, 1.0, 0)
    elif typ == 'shrink': add(fx, lp(whoosh(e['d']), 2200) * .05, t, 1.0, 0)
    elif typ == 'lever': add(fx, lp(click(pitch=.3), 1800) * .12, t + .2, 1.0, .5); add(fx, lp(whoosh(.25), 2500) * .04, t, 1.0, .5)
    elif typ == 'reelstop': add(fx, lp(click(pitch=.5), 2400) * .08, t, 1.0, pan)
    elif typ == 'dive':
        n = int(e['d'] * SR); add(fx, bp(rng.standard_normal(n), 800, 5000) * (np.arange(n) / n) ** 3 * .07, t, 1.0, 0)
    elif typ == 'inside': add(fx, lp(thump(1.0, 60), 500) * .12, t, 1.0, 0)
    elif typ == 'cut': add(fx, lp(thump(1.0, 52), 400) * .2, t, 1.0, 0)
    elif typ == 'drop':
        add(fx, lp(whoosh(.6), 1200) * .05, t, 1.0, -.6); add(fx, lp(thump(1.0, 90), 700) * .06, t + 1.0, 1.0, -.6)
    elif typ == 'letter': add(fx, lp(pop(1.0), 3000) * .05, t, 1.0, .2)
    elif typ == 'envelope': add(fx, hp(bp(rng.standard_normal(int(.12 * SR)), 2000, 6000), 1500) * np.linspace(1, 0, int(.12 * SR)) * .02, t, 1.0, -.2)
    elif typ == 'letgo': add(fx, lp(whoosh(.3), 2600) * .04, t, 1.0, 0)
    elif typ == 'black': add(fx, lp(thump(1.0, 48), 380) * .2, t, 1.0, 0)
# room tone everywhere (the only sound in the silence before "Protocolo")
room = lp(rng.standard_normal(N), 400, 2) * .0035
fx += np.stack([room, np.roll(room, 977)], 1)

# ================= voice =================
voice = np.zeros((N, 2)); vmask = np.zeros(N)
for k, (t, d) in VO.items():
    x, sr = sf.read(os.path.join(HERE, 'voice', k + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.25, ratio=3.0, att=.003, rel=.12)
    s = int(round(t * SR)); e_ = min(N, s + len(x))
    voice[s:e_, 0] += x[:e_ - s]; voice[s:e_, 1] += x[:e_ - s]; vmask[s:e_] = 1

# ================= bus =================
bus = music * .9 + fx
dip = np.stack([bp(bus[:, 0], 300, 4000), bp(bus[:, 1], 300, 4000)], 1)
k = int(.25 * SR); duck = np.convolve(vmask, np.ones(k) / k, 'same')
bus = bus - dip * (.3 + .3 * duck[:, None])
bus = bus * (1 - .3 * duck[:, None])
rv = np.sqrt(np.mean(voice[vmask > 0] ** 2)); rm = np.sqrt(np.mean(bus[vmask > 0] ** 2)) + 1e-9
voice *= (rm * 10 ** (10 / 20)) / (rv + 1e-9)
mix = bus + voice
tt = np.arange(N) / SR; f = np.clip((DUR - tt) / 1.4, 0, 1) ** 1.3; mix *= f[:, None]
mix = np.stack([compress(mix[:, 0], thr=.35, ratio=2.2), compress(mix[:, 1], thr=.35, ratio=2.2)], 1)
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
used = ['contrabass_pizz', 'marimba', 'kalimba', 'glockenspiel', 'harp', 'vibraphone', 'violins', 'violas', 'cellos']
cr = S.credits(used)
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
print('voice over music (RMS, while speaking): %.1f dB' % (20 * np.log10(np.sqrt(np.mean(voice[vmask > 0] ** 2)) / (np.sqrt(np.mean(bus[vmask > 0] ** 2)) + 1e-9))))
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3))
if os.environ.get('STEMS'):                                  # debugging: the music+foley bus and the voice, as mixed
    sf.write(os.path.join(HERE, 'out', 'stem_bus.wav'), bus.astype(np.float32), SR)
    sf.write(os.path.join(HERE, 'out', 'stem_voice.wav'), voice.astype(np.float32), SR)
