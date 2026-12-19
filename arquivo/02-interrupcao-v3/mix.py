"""Sound for "Interrupção de feed" v3 (fim., the spontaneous cut): Portuguese voice-over + score + foley, all placed from events.json.
Score in F major, 100 bpm (0.6 s beats), small pitched instruments that follow the hands (style palette):
  hook       a pizzicato + marimba scroll groove, one marimba tick per flick; it STOPS dead on "Ei" (the dot lands on a glock)
  title      a held note under "Essa é a sua interrupção"; a fake fanfare on "Parabéns"; a low hit on the stamp
  diagnosis  the walk again (v04–v12): a slide-whistle harp for the spoon, five rising glock notes for the energy drinks (each can opens with a hiss),
             fast marimba when the brain goes wild, kalimba bubbles in the tub, a pizz that gives up under "TÁ BOM?"
  wheel      a marimba ostinato that speeds up with the wheel
  resign     a tired pizz, half speed
  protocol   a hard cut to room tone: "Protocolo" is said in silence; then one held note per step, very quiet
  exercise   one glock note per count (5→1), a kalimba per lit object, violins tremolo for the squeeze, a harp fall on the release
  nerd       a light walk again; ticks for the slot reels; a four-note loop inside the head that stops on the period
  end        warm chords (F – Dm – Bb – C) from "Você não foi feito…"; kalimba per clasp; three rising notes for the letters of "fim";
             a cheer on 2027; the TV-off close lands on a low hit and the held end chord
Voice: compressed, ≈10 dB (RMS) above the music; the music dips 300 Hz–4 kHz and ducks under each line. −14 LUFS is set by mux.sh.
Run from the library root: .venv/bin/python films/fim-v3/mix.py  → films/fim-v3/out/mix.wav
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, pop, thump

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
DUR = float(D['dur']); N = int(round(DUR * SR))
EV = D['ev']
rng = np.random.default_rng(7)
first = lambda typ: [e for e in EV if e['type'] == typ]
one = lambda typ, i=0: first(typ)[i]['t']
VO = {e['id']: (e['t'], e['d']) for e in first('vo')}
SC = {e['id']: e['t'] for e in first('scene')}
v0 = lambda k: VO[k][0]
v1 = lambda k: VO[k][0] + VO[k][1]
T_END = one('black')
BEAT = .6

# ================= score =================
ev = []
F2, C3, A2, Bb2, D3, G2 = 41, 48, 45, 46, 50, 43
def walk(t0, t1, vel=.45, mar=True, mvel=.15, step=1.0):
    """walking pizzicato (quarters) + soft marimba broken chord (eighths) on the beat grid; step=2 → half speed"""
    b = BEAT * step; k = int(np.ceil(t0 / b))
    while k * b < t1 - .05:
        t = k * b
        root = [F2, F2, D3, C3][(k // 4) % 4]
        chord = [[65, 69, 72], [65, 69, 72], [62, 65, 69], [60, 64, 67]][(k // 4) % 4]
        ev.append((t, 'contrabass_pizz', [root, root + 7, root + 12, root + 7][k % 4], .5 * step, vel - .08 * (k % 2), -.05, .85))
        if mar:
            for h in range(2):
                p = chord[(k * 2 + h) % 3] + (12 if (k * 2 + h) % 6 == 4 else 0)
                ev.append((t + h * b / 2, 'marimba', p, .3, mvel + .04 * (h == 0), .25, .45))
        k += 1

# --- hook: the scroll groove, a tick per flick; it stops on "Ei"
T_EI = one('ei')
walk(0, T_EI - .02, vel=.5, mvel=.17)
for e in first('flick'):
    if e['t'] < T_EI: ev.append((e['t'] + .04, 'marimba', 84 + 2 * (e.get('k', 0) % 2), .2, .3, .3, .35))
tl = [e['t'] for e in first('land') if e['t'] > T_EI][0]
ev.append((tl, 'glockenspiel', 84, 1.4, .5, 0, .45)); ev.append((tl + .01, 'vibraphone', 72, 2.4, .35, .1, .4))

# --- title: a held note under the name, the fake fanfare, the stamp
ev.append(dict(t=SC['title'] + .1, inst='violas', pitch=65, dur=v0('v03') - SC['title'] - .2, vel=.24, pan=-.1, gain=.2, attack=.6))
ev.append((v0('v02') + .05, 'contrabass_pizz', F2, .6, .45, 0, .7))
tc = one('cheer')
for i, p in enumerate([65, 69, 72, 77, 81, 84]): ev.append((tc + i * .05, 'harp', p, 1.2, .5, -.3 + .12 * i, .55))
for i, p in enumerate([77, 81, 84, 89]): ev.append((tc + .32 + i * .09, 'glockenspiel', p, .8, .35, .2, .32))
for i, p in enumerate([72, 76, 79]): ev.append((tc + .3, 'vibraphone', p, 1.8, .38, -.1 + .1 * i, .42))
ts_ = one('stamp')
ev.append((ts_, 'contrabass_pizz', 36, .6, .6, 0, .85)); ev.append((ts_, 'marimba', 60, .4, .4, -.2, .45))

# --- diagnosis: the walk from the spoon to the tower
walk(SC['spoon'] + .2, SC['wheel'] - .1, vel=.44)
tsw = one('swoop'); dsw = first('swoop')[0]['d']
for i in range(10):                                         # the airplane: a harp line that loops down to the mouth
    u = i / 9; p = int(round(84 - 22 * u + 5 * np.sin(2 * np.pi * u)))
    ev.append((tsw + u * dsw, 'harp', p, .6, .32, .5 - u, .36))
ev.append((one('gulp'), 'contrabass_pizz', 46, .3, .5, -.2, .75)); ev.append((one('gulp') + .12, 'contrabass_pizz', 41, .4, .5, -.2, .75))
for e in first('can'): ev.append((e['t'] + .08, 'glockenspiel', [77, 79, 81, 82, 84][e['i']], .7, .3 + .05 * e['i'], -.4 + .2 * e['i'], .32 + .04 * e['i']))
tw = one('wild'); dw = first('wild')[0]['d']; t = tw; k = 0
while t < tw + dw - .05:                                    # the brain goes wild: fast marimba runs
    ev.append((t, 'marimba', [72, 76, 79, 84, 79, 76, 77, 81][k % 8] + (5 if (k // 8) % 2 else 0), .15, .26, .6 * np.sin(k * .9), .4)); t += .085; k += 1
for e in first('strike'): ev.append((e['t'] + e['d'], 'contrabass_pizz', 40, .4, .45, 0, .7))
for e in first('bubbles'):
    r = np.random.default_rng(3)
    for i in range(int(e['d'] / .22)): ev.append((e['t'] + i * .22 + .08 * r.random(), 'kalimba', int(r.choice([77, 79, 81, 84, 86, 89])), .5, .22 + .1 * r.random(), r.uniform(-.6, .6), .3))
for e in first('page'): ev.append((e['t'], 'marimba', 81, .3, .3, .3, .35))
tg = one('gauge')
for i, p in enumerate([60, 59, 57, 53]): ev.append((tg + .2 + i * .22, 'contrabass_pizz', p - 12, .35, .45, 0, .7))
tp = one('pullback')
for i, p in enumerate([60, 65, 69, 72, 77, 81, 84]): ev.append((tp + i * .16, 'harp', p, 1.0, .38, -.5 + .15 * i, .42))
ev.append(dict(t=tp, inst='violins', pitch=72, dur=SC['wheel'] - tp + .4, vel=.28, pan=.2, gain=.22, attack=.6))

# --- wheel: the ostinato speeds up
tsp = one('spin'); te = tsp + first('spin')[0]['d']; t = tsp; k = 0
pat = [65, 72, 69, 72, 65, 74, 69, 74]
for e in first('flick'):
    if e.get('big'): ev.append((e['t'] + .06, 'marimba', 84, .25, .45, .3, .45))
while t < te - .05:
    rate = 6.0 + 6.0 * (t - tsp) / max(.1, te - tsp)
    ev.append((t, 'marimba', pat[k % 8] + (12 if k % 16 >= 8 and rate > 9 else 0), .2, .2 + .03 * (k % 2 == 0), .25 * np.sin(k), .42))
    if k % 4 == 0: ev.append((t, 'contrabass_pizz', [F2, F2, Bb2, C3][(k // 8) % 4], .35, .45, 0, .75))
    t += 1 / rate; k += 1

# --- resign: a tired pizz, half speed; the letter on a low note
walk(SC['resign'] + .1, one('cut') - .1, vel=.36, mar=False, step=2)
tlt = [e['t'] for e in first('slide') if e['t'] > SC['resign']][0]
ev.append((tlt + .4, 'marimba', 65, .5, .35, .3, .4)); ev.append((tlt + .55, 'marimba', 60, .7, .33, .3, .38))

# --- protocol: hard cut, then silence (room tone only) under "Protocolo"; one note on the title's dot
T_CUT = one('cut'); T_P = v0('v17')
ev.append((v1('v17') - .25, 'glockenspiel', 84, 1.4, .32, 0, .3))
# the exercise: a very quiet held bed (bowed vibraphone), one note per instruction
for i, (a, b) in enumerate([('v18', 'v19'), ('v20', 'v22'), ('v23', 'v24'), ('v25', 'v27'), ('v28', 'v28')]):
    ev.append(dict(t=v0(a) - .3, inst='vibraphone_bowed', pitch=[65, 69, 72, 65, 69][i], dur=v1(b) - v0(a) + .6, vel=.2, pan=-.1, gain=.12, attack=.8))
for e in first('flip'): ev.append((e['t'] + .45, 'contrabass_pizz', 41, .5, .5, 0, .75))
for e in first('thud'): ev.append((e['t'], 'marimba', 53, .3, .35, 0, .4))
for e in first('count'): ev.append((e['t'] - .02, 'glockenspiel', {5: 84, 4: 82, 3: 81, 2: 79, 1: 77}[e['n']], 1.0, .36, -.2 + .1 * e['n'], .34))
for e in first('lit'): ev.append((e['t'], 'kalimba', [72, 74, 76, 79, 81][e['i']], .6, .38, -.5 + .25 * e['i'], .4))
for e in first('nope'): ev.append((e['t'], 'contrabass_pizz', 42, .35, .5, .2, .75)); ev.append((e['t'] + .14, 'contrabass_pizz', 41, .45, .45, .2, .7))
for e in first('squeeze'):                                   # the squeeze: violins tremolo, rising
    ev.append(dict(t=e['t'], inst='violins_trem', pitch=72, dur=e['d'], vel=.3, pan=.15, gain=.22, attack=e['d'] * .8))
    ev.append(dict(t=e['t'] + e['d'] * .5, inst='violins_trem', pitch=77, dur=e['d'] * .5, vel=.3, pan=-.15, gain=.2, attack=e['d'] * .4))
for e in first('release'):
    for i, p in enumerate([89, 84, 81, 77, 72, 69, 65]): ev.append((e['t'] + i * .045, 'harp', p, 1.1, .42, .4 - .12 * i, .45))
for e in first('shake'):
    for i in range(8): ev.append((e['t'] + i * .1, 'marimba', [79, 84][i % 2], .12, .25, .5 * (-1) ** i, .3))
for e in first('shrug'): ev.append((e['t'], 'marimba', 72, .3, .4, -.2, .45)); ev.append((e['t'] + .2, 'marimba', 67, .4, .38, .2, .42))

# --- nerd: a light walk again until we are inside the head
walk(SC['nerd'] + .15, one('inside') - .1, vel=.38, mvel=.12)
for e in first('switch'): ev.append((e['t'], 'glockenspiel', 89, .5, .3, .3, .3))
for e in first('reelspin'):
    t = e['t']; k = 0
    while t < e['t'] + e['d']:
        ev.append((t, 'marimba', [84, 86][k % 2], .12, .14, .4 * np.sin(k * 1.3), .3)); t += .075; k += 1
for e in first('reelstop'):
    i = e['i']; p = [77, 81, 78][i]
    ev.append((e['t'], 'vibraphone', p, 1.2 if i < 2 else .7, .42, -.3 + .3 * i, .45))
    if i == 2: ev.append((e['t'] + .02, 'contrabass_pizz', 42, .4, .45, .3, .7))
for e in first('shield'):
    for i, p in enumerate([60, 59, 58]): ev.append((e['t'] + .05 + i * .12, 'contrabass_pizz', p - 12, .3, .45, .3, .7))
for e in first('keycap'): ev.append((e['t'], 'marimba', [72, 76, 79][e['i']], .25, .4, .3, .42))
for e in first('reboot'):
    for i, p in enumerate([65, 72, 77, 84]): ev.append((e['t'] + i * .06, 'glockenspiel', p, .8, .3, -.2 + .15 * i, .3))
for e in first('endnote'): ev.append((e['t'], 'vibraphone', 84 if not e.get('k') else 81, 1.4, .36, .3 if e.get('k') else -.3, .38))
# inside the head: a loop of four notes, softly, until the period lands
td0 = one('inside'); tpf = [e['t'] for e in first('period') if e['t'] > td0][0]
t = td0 + .15; k = 0
while t < tpf - .1:
    ev.append((t, 'glockenspiel', [77, 72, 74, 69][k % 4], .5, .22, -.2 + .4 * (k % 2), .26)); t += .3; k += 1
ev.append((tpf, 'contrabass_pizz', F2, .9, .6, 0, .85)); ev.append((tpf + .01, 'vibraphone', 77, 2.0, .4, 0, .42))

# --- end: warm chords from "Você não foi feito…" to the black
t0k = v0('v35') - .15
prog = [(41, [65, 69, 72]), (38, [62, 65, 69]), (46, [62, 65, 70]), (48, [64, 67, 72])]
t = t0k; i = 0
while t < T_END - .3:
    root, ch = prog[i % 4]; L = 2.4
    for j, p in enumerate(ch): ev.append((t + j * .03, 'vibraphone', p, L, .24, -.2 + .2 * j, .32))
    ev.append(dict(t=t, inst='cellos', pitch=root + 12, dur=min(L + .2, T_END - t), vel=.24, pan=-.15, gain=.2, attack=.4))
    if t > v0('v40') - .3:
        for b in range(4):
            if t + b * BEAT < T_END - .2: ev.append((t + b * BEAT, 'contrabass_pizz', root + [0, 7, 12, 7][b], .45, .4, 0, .7))
    t += L; i += 1
for e in first('jump'): ev.append((e['t'], 'harp', 72, .6, .35, .4, .38)); ev.append((e['t'] + .1, 'harp', 77, .8, .35, .5, .38))
for e in first('clasp'):
    if e.get('small'): ev.append((e['t'], 'kalimba', [72, 74, 76, 79][e['k'] % 4], .6, .4, e.get('pan', 0), .4))
    else: ev.append((e['t'], 'kalimba', 77, 1.0, .55, 0, .6))
for e in first('enddot'):
    if e['t'] > td0 + 2: ev.append((e['t'], 'glockenspiel', 89, .9, .35, .4, .32))
for e in first('bar'): ev.append((e['t'], 'marimba', [65, 69, 72, 77][e['k']], .3, .35, .2, .4))
for e in first('check'): ev.append((e['t'], 'glockenspiel', [84, 86, 89][e.get('k', 0) % 3], .7, .3, .3, .3))
for e in first('jolt'): ev.append((e['t'], 'contrabass_pizz', 36, .6, .6, 0, .85))
for e in first('coin'): ev.append((e['t'], 'glockenspiel', [88, 91, 93, 96][e['i']], .5, .28, .5, .26))
for e in first('loop'):                                     # the logo's loop: two soft notes going round
    t = e['t']; k = 0
    while t < e['t'] + e['d'] - .1: ev.append((t, 'kalimba', [77, 72][k % 2], .5, .2, -.3 + .6 * (k % 2), .25)); t += .45; k += 1
for e in first('break'): ev.append((e['t'], 'vibraphone', 84, 1.6, .4, 0, .4))
for e in first('letter'): ev.append((e['t'], 'glockenspiel', [77, 81, 84][e['i']], 1.0, .42, .2, .38))
tl3 = first('letter')[-1]['t']
for i, p in enumerate([65, 69, 72, 77]): ev.append((tl3 + .25 + i * .03, 'vibraphone', p, 2.2, .4, -.2 + .13 * i, .45))
for e in first('key'): ev.append((e['t'], 'marimba', [77, 81, 84][e['i']], .2, .3, .3, .35))
for e in first('like'): ev.append((e['t'], 'glockenspiel', 89, .7, .3, .3, .3))
for e in first('plane'):
    for i, p in enumerate([72, 76, 79, 84]): ev.append((e['t'] + i * e['d'] / 4, 'kalimba', p, .7, .4, -.3 + .2 * i, .42))
for e in first('arrive'): ev.append((e['t'], 'glockenspiel', 89, .9, .35, .2, .32))
for e in first('roll'): ev.append((e['t'], 'marimba', 77, .2, .4, .2, .45)); ev.append((e['t'] + .2, 'marimba', 81, .3, .45, .2, .5))
tch = [e['t'] for e in first('cheer') if e['t'] > tc + 5]
for t in tch:
    for i, p in enumerate([65, 69, 72, 77, 81]): ev.append((t + i * .05, 'harp', p, 1.1, .42, -.3 + .15 * i, .45))
# END: the TV-off close lands on a low hit; the held chord under the logo
for e in first('close'): ev.append((e['t'] + e['d'] * .8, 'glockenspiel', 77, 1.6, .3, 0, .3))
for i, p in enumerate([41, 53, 60, 65, 69, 72, 77]): ev.append((T_END + i * .025, 'harp', p, 3.0, .5, -.3 + .1 * i, .55))
for i, p in enumerate([65, 69, 72, 76]): ev.append((T_END + .02, 'vibraphone', p, 2.6, .4, -.2 + .13 * i, .45))
ev.append(dict(t=T_END, inst='cellos', pitch=41, dur=2.6, vel=.34, pan=0, gain=.3, attack=.08))
S.seed(5)
music = S.render(ev, dur=DUR + 3, master=False)[:N]
if len(music) < N: music = np.concatenate([music, np.zeros((N - len(music), 2), np.float32)])
music = S.room(music, size=.3, mix=.16)
# the cut before "Protocolo": the music stops dead (a 30 ms fade), room tone only until the first note after it
tq = int(T_CUT * SR); tr = int((v1('v17') - .3) * SR); fd = int(.03 * SR)
music[tq:tq + fd] *= np.linspace(1, 0, fd)[:, None]; music[tq + fd:tr] = 0

# ================= foley =================
fx = np.zeros((N, 2))
def noise_env(d, lo, hi, shape):
    n = max(1, int(d * SR)); x = bp(rng.standard_normal(n), lo, hi); u = np.arange(n) / n
    return x * shape(u)
for e in EV:
    t, typ, pan = e['t'], e['type'], e.get('pan', 0) * .7
    d = e.get('d', .3)
    if typ == 'flick': add(fx, lp(whoosh(.3 if e.get('big') else .18), 3000) * (.07 if e.get('big') else .035), t, 1.0, .3)
    elif typ == 'ei': add(fx, lp(click(pitch=.7), 3000) * .06, t, 1.0, 0)
    elif typ == 'land': add(fx, lp(thump(1.0, 140), 1200) * .12 * e.get('k', 1), t, 1.0, .1)
    elif typ == 'pop': add(fx, lp(pop(1.0), 3500) * (.05 if e.get('small') else .08), t, 1.0, pan)
    elif typ == 'snap': add(fx, lp(click(pitch=.9), 4000) * .09, t, 1.0, 0); add(fx, lp(whoosh(.25), 3000) * .05, t + .02, 1.0, 0)
    elif typ == 'stamp': add(fx, lp(thump(1.0, 90), 900) * .16, t, 1.0, -.2); add(fx, lp(click(pitch=.4), 2400) * .08, t, 1.0, -.2)
    elif typ == 'swoop':
        x = lp(whoosh(d), 2200) * .06
        for i in range(8): seg_ = x[i * len(x) // 8:(i + 1) * len(x) // 8]; add(fx, seg_, t + i * d / 8, 1.0, .6 - .15 * i)
    elif typ == 'gulp': add(fx, lp(pop(1.0), 900) * .1, t, 1.0, -.2)
    elif typ == 'can':                                       # the can opens: a click and a short hiss
        add(fx, lp(click(pitch=.7), 3500) * .05, t, 1.0, -.4 + .2 * e['i'])
        add(fx, noise_env(.22, 3000, 9000, lambda u: (1 - u) ** 2) * .03, t + .01, 1.0, -.4 + .2 * e['i'])
    elif typ == 'strike': add(fx, noise_env(d, 2000, 7000, lambda u: np.sin(np.pi * u)) * .03, t, 1.0, -.3)
    elif typ in ('slide', 'pullback', 'release', 'jump', 'fly', 'drop', 'plane'): add(fx, lp(whoosh(min(d, 1.4) if typ != 'release' else .4), 2000) * .055, t, 1.0, pan)
    elif typ == 'cut': add(fx, lp(thump(1.0, 52), 400) * .2, t, 1.0, 0)                     # the hard cut before "Protocolo"
    elif typ == 'shield': add(fx, lp(click(pitch=.9), 4500) * .08, t, 1.0, .3); add(fx, noise_env(.3, 1500, 6000, lambda u: (1 - u) ** 3) * .03, t + .02, 1.0, .3)
    elif typ == 'keycap': add(fx, lp(click(pitch=.6), 3000) * .07, t, 1.0, .3)
    elif typ == 'reboot': add(fx, lp(whoosh(.4), 3000) * .04, t, 1.0, 0)
    elif typ == 'page': add(fx, noise_env(.18, 1500, 6000, lambda u: np.sin(np.pi * u) ** 2) * .03, t, 1.0, -.2)
    elif typ == 'buzz':
        n = int(d * SR); tt = np.arange(n) / SR
        x = np.sign(np.sin(2 * np.pi * 150 * tt)) * (np.sin(2 * np.pi * 9 * tt) > -.2) * .012
        add(fx, lp(x, 1800), t, 1.0, .5)
    elif typ == 'fall': add(fx, noise_env(d, 1500, 6000, lambda u: u ** 2) * .03, t, 1.0, .2)
    elif typ == 'gauge': add(fx, lp(click(pitch=.5), 2400) * .05, t, 1.0, -.4)
    elif typ == 'spin':
        n = int(d * SR); x = bp(rng.standard_normal(n), 300, 1400) * .008 * (.7 + .3 * np.sin(np.arange(n) / SR * 2 * np.pi * 1.2))
        add(fx, x, t, 1.0, 0)
    elif typ == 'flip': add(fx, lp(whoosh(.4), 2600) * .06, t, 1.0, .2)
    elif typ == 'thud': add(fx, lp(thump(1.0, 100), 900) * .12 * e.get('k', 1), t, 1.0, .2)
    elif typ == 'creak': add(fx, noise_env(d, 400, 1600, lambda u: np.sin(np.pi * u) * (.6 + .4 * np.sin(u * 40))) * .02, t, 1.0, .2)
    elif typ == 'nope': add(fx, lp(click(pitch=.35), 2000) * .06, t, 1.0, .2)
    elif typ == 'clasp': add(fx, lp(click(pitch=.42), 2600) * (.06 if e.get('small') else .12), t, 1.0, pan)
    elif typ == 'squeeze': add(fx, noise_env(d, 200, 900, lambda u: u ** 1.5) * .02, t, 1.0, 0)
    elif typ == 'shake':
        for i in range(8): add(fx, lp(click(pitch=.6), 3000) * .03, t + i * .1, 1.0, .4 * (-1) ** i)
    elif typ in ('switch', 'tap', 'key', 'roll', 'reelstop'): add(fx, lp(click(pitch=.5 if typ != 'key' else .7), 2600) * (.05 if typ == 'key' else .08), t, 1.0, pan)
    elif typ == 'lever': add(fx, lp(click(pitch=.3), 1800) * .12, t + .2, 1.0, .5); add(fx, lp(whoosh(.25), 2500) * .04, t, 1.0, .5)
    elif typ == 'pages':
        for i in range(int(d / .09)): add(fx, noise_env(.07, 1800, 6500, lambda u: np.sin(np.pi * u)) * .022, t + i * .09, 1.0, -.2)
    elif typ == 'inside': add(fx, lp(thump(1.0, 60), 500) * .12, t, 1.0, 0)
    elif typ == 'period': add(fx, lp(thump(1.0, 80), 700) * .1, t, 1.0, 0); add(fx, lp(click(pitch=.45), 2400) * .06, t, 1.0, 0)
    elif typ == 'rain':
        r2 = np.random.default_rng(11)
        for i in range(int(d / .07)): add(fx, lp(pop(1.0), 2500) * .02 * (.5 + r2.random()), t + i * .07 + .03 * r2.random(), 1.0, r2.uniform(-.5, .5))
    elif typ == 'endline': add(fx, noise_env(d, 2500, 7000, lambda u: np.sin(np.pi * u)) * .02, t, 1.0, .4)
    elif typ == 'pulse':
        x = noise_env(d + .1, 1500, 5000, lambda u: np.sin(np.pi * u) ** 2) * .03; n = len(x)
        for i in range(n // 480): add(fx, x[i * 480:(i + 1) * 480], t + i * 480 / SR, 1.0, -.7 + 1.4 * i / max(1, n // 480))
    elif typ == 'jolt': add(fx, lp(thump(1.0, 70), 700) * .14, t, 1.0, 0)
    elif typ == 'break': add(fx, lp(click(pitch=.6), 3000) * .08, t, 1.0, 0)
    elif typ == 'letter': add(fx, lp(pop(1.0), 3000) * .05, t, 1.0, .2)
    elif typ == 'send': add(fx, lp(whoosh(.3), 3200) * .06, t, 1.0, .3)
    elif typ == 'like': add(fx, lp(pop(1.0), 3500) * .05, t, 1.0, .3)
    elif typ == 'arrive': add(fx, lp(pop(1.0), 3500) * .06, t, 1.0, .2)
    elif typ == 'close':                                     # the old TV switching off: a falling whine and a click
        n = int(d * SR); tt = np.arange(n) / SR; f = 2400 * np.exp(-tt * 6) + 300
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.linspace(1, 0, n) ** 2 * .015
        add(fx, x, t, 1.0, 0); add(fx, lp(click(pitch=.4), 2400) * .08, t + d * .8, 1.0, 0)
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
used = sorted({(e[1] if isinstance(e, tuple) else e['inst']) for e in ev})
cr = S.credits(used)
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
print('voice over music (RMS, while speaking): %.1f dB' % (20 * np.log10(np.sqrt(np.mean(voice[vmask > 0] ** 2)) / (np.sqrt(np.mean(bus[vmask > 0] ** 2)) + 1e-9))))
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3), 'instruments', used)
if os.environ.get('STEMS'):                                  # debugging: the music+foley bus and the voice, as mixed
    sf.write(os.path.join(HERE, 'out', 'stem_bus.wav'), bus.astype(np.float32), SR)
    sf.write(os.path.join(HERE, 'out', 'stem_voice.wav'), voice.astype(np.float32), SR)
