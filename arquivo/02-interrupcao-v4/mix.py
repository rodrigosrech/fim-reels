"""Sound for "Interrupção de feed" v4 (fim.): Portuguese voice-over + score + a few clean, pitched foley hits, all placed from events.json.
v4 has NO noise anywhere: no whooshes, hisses, buzzes, sweeps, crackles or room tone (the v3 noise effects sounded like a radio off
its station). Every movement is a note; every hit is a pure tone (sine clicks and thumps, built here, with no noise transient).
Score in F major, 100 bpm (0.6 s beats), small pitched instruments that follow the hands (style palette):
  hook       a pizzicato + marimba scroll groove, one marimba tick per flick; it STOPS dead on "Eeei" (the dot lands on a glock)
  title      a held note under "Essa é a sua interrupção"; a fake fanfare on "Parabéns"; a low hit on the stamp
  roast      the walk (l04–l12), and a note for every gag: the spoon's harp loop, the raccoon's tremolo, the gulps, the bubbles,
             the gorilla's run-up and crash, the magnifier, the knife, the drips and the plop
  protocol   a hard cut to silence: "Protocolo" is said with nothing under it; then one very quiet held note per step
  exercise   one glock note per count (5→1), a kalimba per checked object, violins tremolo for the squeeze, a harp fall on the release
  nerd       a light walk again; small motifs for the anatomy (a rising cello as stress fills, a heartbeat pizz, a vagus arpeggio)
  end + app  warm chords (F – Dm – Bb – C) from "Você não foi feito…" to the black; pizz from the app pitch on
Voice: compressed, ≈10 dB (RMS) above the music; the music dips 300 Hz–4 kHz and ducks under each line. −14 LUFS is set by mux.sh.
Run from the library root: .venv/bin/python films/fim-v4/mix.py  → films/fim-v4/out/mix.wav
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, pop

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
DUR = float(D['dur']); N = int(round(DUR * SR))
EV = D['ev']
first = lambda typ: [e for e in EV if e['type'] == typ]
one = lambda typ, i=0: first(typ)[i]['t']
VO = {e['id']: (e['t'], e['d']) for e in first('vo')}
SC = {e['id']: e['t'] for e in first('scene')}
v0 = lambda k: VO[k][0]
v1 = lambda k: VO[k][0] + VO[k][1]
T_END = one('black')
BEAT = .6


# ---------------- clean hits: sines only ----------------
def tt_(d): return np.arange(int(round(d * SR))) / SR
def tclick(pitch=1.0):
    """a small wooden/plastic tick: three short sine resonances and a little body; no noise transient"""
    d = .06; t = tt_(d)
    x = sum(a * np.sin(2 * np.pi * f * pitch * t) * np.exp(-t / tau) for f, a, tau in [(2900, .6, .010), (4600, .35, .006), (1500, .4, .016)])
    x += .5 * np.sin(2 * np.pi * 190 * pitch * t) * np.exp(-t / .01)
    x[:24] *= np.linspace(0, 1, 24)
    return x / (np.abs(x).max() + 1e-9)
def tthump(f=70, d=.35):
    """a soft low hit: a sine with a small pitch drop; no noise"""
    t = tt_(d); x = np.sin(2 * np.pi * f * t * (1 - .3 * t)) * np.exp(-t / .07)
    x[:48] *= np.linspace(0, 1, 48)
    return x / (np.abs(x).max() + 1e-9)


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
def run_(t0, d, notes, step, inst='marimba', vel=.25, pan=0, gain=.4, length=.15):
    t = t0; k = 0
    while t < t0 + d - .02: ev.append((t, inst, notes[k % len(notes)], length, vel, pan * (1 if k % 2 else -1), gain)); t += step; k += 1

# --- hook: the scroll groove, a tick per flick; it stops on "Eeei"
T_EI = one('ei')
walk(0, T_EI - .02, vel=.5, mvel=.17)
for e in first('flick'):
    if e['t'] < T_EI: ev.append((e['t'] + .04, 'marimba', 84 + 2 * (e.get('k', 0) % 2), .2, .3, .3, .35))
tl = [e['t'] for e in first('land') if e['t'] > T_EI][0]
ev.append((tl, 'glockenspiel', 84, 1.4, .5, 0, .45)); ev.append((tl + .01, 'vibraphone', 72, 2.4, .35, .1, .4))

# --- title: a held note under the name, the fake fanfare, the stamp
ev.append(dict(t=SC['title'] + .1, inst='violas', pitch=65, dur=v0('l03') - SC['title'] - .2, vel=.24, pan=-.1, gain=.2, attack=.6))
ev.append((v0('l02') + .05, 'contrabass_pizz', F2, .6, .45, 0, .7))
tc = one('cheer')
for i, p in enumerate([65, 69, 72, 77, 81, 84]): ev.append((tc + i * .05, 'harp', p, 1.2, .5, -.3 + .12 * i, .55))
for i, p in enumerate([77, 81, 84, 89]): ev.append((tc + .32 + i * .09, 'glockenspiel', p, .8, .35, .2, .32))
for i, p in enumerate([72, 76, 79]): ev.append((tc + .3, 'vibraphone', p, 1.8, .38, -.1 + .1 * i, .42))
for e in first('stamp'): ev.append((e['t'], 'contrabass_pizz', 36, .6, .6, 0, .85)); ev.append((e['t'], 'marimba', 60, .4, .4, -.2, .45))

# --- the roast: the walk from the spoon to the cut, with a note for every gag
T_CUT = one('cut')
walk(SC['spoon'] + .2, SC['gorilla'] + .1, vel=.44)
walk(SC['more'] + .1, T_CUT - .15, vel=.42)
for e in first('swoop'):                                    # the airplane spoon: a harp line that loops down to the mouth
    for i in range(10):
        u = i / 9; p = int(round(84 - 22 * u + 5 * np.sin(2 * np.pi * u)))
        ev.append((e['t'] + u * e['d'], 'harp', p, .6, .32, .5 - u, .36))
for e in first('gulp'):
    s_ = e.get('small')
    ev.append((e['t'], 'contrabass_pizz', 46 if not s_ else 53 + 2 * (e.get('k', 0) % 3), .3, .5 if not s_ else .32, -.2, .75 if not s_ else .45))
    if not s_: ev.append((e['t'] + .12, 'contrabass_pizz', 41, .4, .5, -.2, .75))
for e in first('yuck'):
    for i, p in enumerate([60, 59, 58]): ev.append((e['t'] + i * .1, 'marimba', p, .2, .3, -.2, .4))
for e in first('shiver'): run_(e['t'], e['d'], [77, 78], .06, vel=.16, pan=.4, gain=.3, length=.08)
for e in first('rattle'):
    for i, p in enumerate([88, 86, 88, 86]): ev.append((e['t'] + i * .05, 'kalimba', p, .3, .3, .4, .34))
for e in first('strike'):
    for i, p in enumerate([79, 76, 72]): ev.append((e['t'] + i * .07, 'marimba', p, .18, .3, -.3, .4))
for e in first('nope'):
    k = .6 if e.get('soft') else 1
    ev.append((e['t'], 'contrabass_pizz', 42, .35, .5 * k, .2, .75 * k)); ev.append((e['t'] + .14, 'contrabass_pizz', 41, .45, .45 * k, .2, .7 * k))
for e in first('bubbles'):
    r = np.random.default_rng(3)
    for i in range(int(e['d'] / .22)): ev.append((e['t'] + i * .22 + .08 * r.random(), 'kalimba', int(r.choice([77, 79, 81, 84, 86, 89])), .5, .22 + .1 * r.random(), r.uniform(-.6, .6), .3))
for e in first('quest'): ev.append((e['t'], 'glockenspiel', 79, .5, .3, .3, .3)); ev.append((e['t'] + .14, 'glockenspiel', 84, .7, .32, .3, .32))
for e in first('rush'):                                     # the gorilla's run-up: a rising marimba run and a pizz pulse
    n = int(e['d'] / .07)
    for i in range(n): ev.append((e['t'] + i * .07, 'marimba', 60 + int(i * 24 / max(1, n)), .12, .15 + .2 * i / n, .6 - 1.2 * i / n, .38))
for e in first('smash'):
    ev.append((e['t'], 'contrabass_pizz', 36, .8, .7, 0, .9)); ev.append((e['t'] + .01, 'cellos', 36, .5, .5, 0, .4))
    for i, p in enumerate([60, 61, 66]): ev.append((e['t'], 'marimba', p, .4, .42, -.3 + .3 * i, .4))
for e in first('stars'):
    for i in range(int(e['d'] / .18)): ev.append((e['t'] + i * .18, 'glockenspiel', [96, 93, 91, 93][i % 4], .4, .18, .5 * np.sin(i), .2))
for e in first('stream'):
    t = e['t']; k = 0
    while t < e['t'] + e['d']: ev.append((t, 'marimba', [84, 81, 79, 81][k % 4], .12, .12, .3, .3)); t += .48; k += 1
for e in first('pullback'):
    for i, p in enumerate([60, 65, 69, 72, 77, 81, 84]): ev.append((e['t'] + i * .16, 'harp', p, 1.0, .38, -.5 + .15 * i, .42))
for e in first('saw'): ev.append((e['t'], 'marimba', [72, 74][e['k'] % 2], .12, .25, .2, .35))
for e in first('fly'): run_(e['t'], e['d'], [93, 94], .09, inst='kalimba', vel=.12, pan=.5, gain=.18, length=.12)
for e in first('drip'):
    r = np.random.default_rng(9); t = e['t']
    while t < e['t'] + e['d']: ev.append((t, 'kalimba', int(r.choice([84, 81, 79, 77])), .4, .25, r.uniform(-.2, .6), .32)); t += .45 + .2 * r.random()
for e in first('plop'):
    ev.append((e['t'], 'contrabass_pizz', 38, .6, .6, .3, .85)); ev.append((e['t'] + .02, 'marimba', 53, .5, .4, .3, .45))
    for i, p in enumerate([72, 67, 64, 60]): ev.append((e['t'] + .12 + i * .09, 'marimba', p, .2, .28, .3, .36))

# --- the protocol: hard cut to silence; "Protocolo" is said over nothing; one note on the title's dot
for e in first('titledot'): ev.append((e['t'], 'glockenspiel', 84, 1.4, .32, 0, .3))
GROUPS = [('l14', 'l15'), ('l16', 'l18'), ('l19', 'l20'), ('l21', 'l24')]
for i, (a, b) in enumerate(GROUPS):                         # a very quiet held bed (bowed vibraphone), one note per instruction
    ev.append(dict(t=v0(a) - .3, inst='vibraphone_bowed', pitch=[65, 69, 72, 65][i], dur=v1(b) - v0(a) + .6, vel=.2, pan=-.1, gain=.12, attack=.8))
for e in first('lower'):
    for i, p in enumerate([77, 74, 72, 69]): ev.append((e['t'] + i * e['d'] / 4, 'harp', p, .5, .3, .1, .34))
for e in first('flip'):
    for i, p in enumerate([65, 69, 72]): ev.append((e['t'] + i * .08, 'harp', p, .5, .32, .2, .36))
    ev.append((e['t'] + .45, 'contrabass_pizz', 41, .5, .5, 0, .75))
for e in first('thud'): ev.append((e['t'], 'marimba', 53, .3, .35 * min(1.3, e.get('k', 1)), 0, .4))
for e in first('peek'): ev.append((e['t'], 'vibraphone', 79, .8, .25, .2, .28))
for e in first('count'): ev.append((e['t'] - .02, 'glockenspiel', {5: 84, 4: 82, 3: 81, 2: 79, 1: 77}[e['n']], 1.0, .36, -.2 + .1 * e['n'], .34))
for e in first('lit'): ev.append((e['t'], 'kalimba', [72, 74, 76, 79, 81][e['i']], .6, .38, -.5 + .25 * e['i'], .4))
for e in first('drop'):
    for i, p in enumerate([84, 81, 77]): ev.append((e['t'] + i * e['d'] / 3, 'harp', p, .5, .3, .2, .34))
for e in first('cage'):
    for i, p in enumerate([60, 63, 66]): ev.append((e['t'] + i * .06, 'marimba', p, .3, .3, -.2, .38))
for e in first('shatter'):
    for i, p in enumerate([96, 93, 89, 86, 84, 81]): ev.append((e['t'] + i * .05, 'glockenspiel', p, .6, .28, -.5 + .2 * i, .28))
for e in first('squeeze'):
    ev.append(dict(t=e['t'], inst='violins_trem', pitch=72, dur=e['d'], vel=.3, pan=.15, gain=.22, attack=e['d'] * .8))
    ev.append(dict(t=e['t'] + e['d'] * .5, inst='violins_trem', pitch=77, dur=e['d'] * .5, vel=.3, pan=-.15, gain=.2, attack=e['d'] * .4))
for e in first('release'):
    for i, p in enumerate([89, 84, 81, 77, 72, 69, 65]): ev.append((e['t'] + i * .045, 'harp', p, 1.1, .42, .4 - .12 * i, .45))
for e in first('shake'):
    for i in range(8): ev.append((e['t'] + i * .1, 'marimba', [79, 84][i % 2], .12, .25, .5 * (-1) ** i, .3))

# --- the nerd: a light walk; small motifs for the anatomy
walk(SC['nerd'] + .15, SC['dumpster'] - .1, vel=.34, mvel=.11)
for e in first('switch'): ev.append((e['t'], 'glockenspiel', 89, .5, .3, .3, .3))
for e in first('sneak'):
    for i, p in enumerate([53, 55, 53, 55]): ev.append((e['t'] + i * e['d'] / 4, 'contrabass_pizz', p, .2, .35, .4, .55))
for e in first('grab'): ev.append((e['t'], 'marimba', 72, .2, .4, .3, .45))
for e in first('run'): run_(e['t'], e['d'], [72, 76, 79, 76], .1, vel=.16, pan=.3, gain=.3, length=.1)
for e in first('fill'): ev.append(dict(t=e['t'], inst='cellos', pitch=53, dur=e['d'] + .3, vel=.3, pan=-.1, gain=.22, attack=e['d'] * .7)); ev.append(dict(t=e['t'] + e['d'] * .5, inst='cellos', pitch=58, dur=e['d'] * .5 + .3, vel=.28, pan=.1, gain=.18, attack=e['d'] * .4))
for e in first('spark'):
    r = np.random.default_rng(4); t = e['t']
    while t < e['t'] + e['d']: ev.append((t, 'glockenspiel', int(r.choice([90, 91, 94, 95])), .15, .1 + .06 * r.random(), r.uniform(-.5, .5), .14)); t += .11 + .1 * r.random()
for e in first('drain'):
    for i, p in enumerate([84, 81, 79, 77, 74, 72, 69, 65]): ev.append((e['t'] + i * e['d'] / 8, 'harp', p, .6, .3, -.2 + .05 * i, .34))
for e in first('nerve'):
    for i, p in enumerate([65, 69, 72, 77, 81]): ev.append((e['t'] + i * e['d'] / 5, 'vibraphone', p, 1.2, .32, 0, .36))
for e in first('beat'):
    t = e['t']
    while t < e['t'] + e['d']: ev.append((t, 'contrabass_pizz', 41, .2, .42, 0, .6)); ev.append((t + .18, 'contrabass_pizz', 41, .2, .32, 0, .5)); t += .9
for e in first('bilat'):
    t = e['t']; k = 0
    while t < e['t'] + e['d']: ev.append((t, 'marimba', [72, 77][k % 2], .25, .28, -.7 if k % 2 == 0 else .7, .38)); t += 1 / 3; k += 1
for e in first('float'):
    for i, p in enumerate([77, 81, 84, 81, 77]): ev.append((e['t'] + i * e['d'] / 5, 'harp', p, .8, .26, -.3 + .15 * i, .3))
for e in first('check'): ev.append((e['t'], 'glockenspiel', [84, 86, 89][e.get('k', 0) % 3], .7, .3, .3, .3))
for e in first('push'): ev.append((e['t'], 'contrabass_pizz', 43, .3, .45, -.1, .7))
for e in first('wake'):
    for i, p in enumerate([65, 69, 72, 77, 81]): ev.append((e['t'] + i * .05, 'harp', p, 1.0, .4, -.3 + .15 * i, .42))
# the loop of dopamine: four soft notes going round, until the period lands
tp_l = [e['t'] for e in first('period') if e['t'] > SC['loop']][0]
t = SC['loop'] + .15; k = 0
while t < tp_l - .1: ev.append((t, 'glockenspiel', [77, 72, 74, 69][k % 4], .5, .2, -.2 + .4 * (k % 2), .24)); t += .3; k += 1
for e in first('period'): ev.append((e['t'], 'contrabass_pizz', F2, .9, .55, 0, .8)); ev.append((e['t'] + .01, 'vibraphone', 77, 2.0, .38, 0, .4))

# --- end and the app: warm chords from "Você não foi feito…" to the black; the pizz joins at the app
t0k = v0('l33') - .15
prog = [(41, [65, 69, 72]), (38, [62, 65, 69]), (46, [62, 65, 70]), (48, [64, 67, 72])]
t = t0k; i = 0
while t < T_END - .3:
    root, ch = prog[i % 4]; L = 2.4
    for j, p in enumerate(ch): ev.append((t + j * .03, 'vibraphone', p, L, .24, -.2 + .2 * j, .32))
    ev.append(dict(t=t, inst='cellos', pitch=root + 12, dur=min(L + .2, T_END - t), vel=.24, pan=-.15, gain=.2, attack=.4))
    if t > v0('l38') - .3:
        for b in range(4):
            if t + b * BEAT < T_END - .2: ev.append((t + b * BEAT, 'contrabass_pizz', root + [0, 7, 12, 7][b], .45, .4, 0, .7))
    t += L; i += 1
for e in first('jump'): ev.append((e['t'], 'harp', 72, .6, .35, .4, .38)); ev.append((e['t'] + .1, 'harp', 77, .8, .35, .5, .38))
for e in first('clasp'):
    if e.get('small'): ev.append((e['t'], 'kalimba', [72, 74, 76, 79][e['k'] % 4], .6, .4, e.get('pan', 0), .4))
    else: ev.append((e['t'], 'kalimba', 77, 1.0, .55, 0, .6))
for e in first('endline'): ev.append((e['t'], 'harp', 81, .6, .3, .4, .34)); ev.append((e['t'] + .2, 'harp', 84, .8, .3, .4, .34))
for e in first('enddot'): ev.append((e['t'], 'glockenspiel', 89, .9, .35, .4, .32))
for e in first('swipe'): ev.append((e['t'] + .1, 'marimba', [79, 81, 84][e['k'] % 3], .2, .3, .3, .38))
for e in first('empty'): ev.append((e['t'], 'vibraphone', 65, 1.6, .26, 0, .3))
for e in first('slide'):
    for i, p in enumerate([77, 74, 72]): ev.append((e['t'] + i * e['d'] / 3, 'harp', p, .5, .3, .2, .34))
for e in first('boing'): ev.append((e['t'], 'contrabass_pizz', 48, .25, .45, .2, .6)); ev.append((e['t'] + .12, 'contrabass_pizz', 55, .35, .45, .2, .6))
for e in first('fimpop'):
    for i, p in enumerate([65, 69, 72, 77]): ev.append((e['t'] + i * .03, 'vibraphone', p, 1.8, .38, -.2 + .13 * i, .42))
    ev.append((e['t'], 'glockenspiel', 84, 1.0, .35, 0, .34))
for e in first('pluck'): ev.append((e['t'], 'kalimba', [84, 86, 88, 89][e['k'] % 4], .5, .35, -.5 + .33 * e['k'], .38))
for e in first('loop'):
    t = e['t']; k = 0
    while t < e['t'] + e['d'] - .1: ev.append((t, 'kalimba', [77, 72][k % 2], .5, .2, -.3 + .6 * (k % 2), .25)); t += .45; k += 1
for e in first('break'): ev.append((e['t'], 'vibraphone', 84, 1.6, .4, 0, .4))
for e in first('letter'): ev.append((e['t'], 'glockenspiel', [77, 81, 84][e['i']], 1.0, .42, .2, .38))
for e in first('key'): ev.append((e['t'], 'marimba', [77, 81, 84][e['i']], .2, .3, .3, .35))
for e in first('send'): ev.append((e['t'], 'kalimba', 84, .5, .35, .3, .38))
for e in first('like'): ev.append((e['t'], 'glockenspiel', 89, .7, .3, .3, .3))
for e in first('plane'):
    for i, p in enumerate([72, 76, 79, 84]): ev.append((e['t'] + i * e['d'] / 4, 'kalimba', p, .7, .4, -.3 + .2 * i, .42))
for e in first('arrive'): ev.append((e['t'], 'glockenspiel', 89, .9, .35, .2, .32))
for e in first('roll'): ev.append((e['t'], 'marimba', 77, .2, .4, .2, .45)); ev.append((e['t'] + .2, 'marimba', 81, .3, .45, .2, .5))
for t in [e['t'] for e in first('cheer') if e['t'] > tc + 5]:
    for i, p in enumerate([65, 69, 72, 77, 81]): ev.append((t + i * .05, 'harp', p, 1.1, .42, -.3 + .15 * i, .45))
# END: the held chord under the logo
for i, p in enumerate([41, 53, 60, 65, 69, 72, 77]): ev.append((T_END + i * .025, 'harp', p, 3.0, .5, -.3 + .1 * i, .55))
for i, p in enumerate([65, 69, 72, 76]): ev.append((T_END + .02, 'vibraphone', p, 2.6, .4, -.2 + .13 * i, .45))
ev.append(dict(t=T_END, inst='cellos', pitch=41, dur=2.6, vel=.34, pan=0, gain=.3, attack=.08))
S.seed(5)
music = S.render(ev, dur=DUR + 3, master=False)[:N]
if len(music) < N: music = np.concatenate([music, np.zeros((N - len(music), 2), np.float32)])
music = S.room(music, size=.3, mix=.16)
# the cut before "Protocolo": the music stops dead (a 30 ms fade), silence until the dot on the title
tq = int(T_CUT * SR); tr = int((first('titledot')[0]['t'] - .05) * SR); fd = int(.03 * SR)
music[tq:tq + fd] *= np.linspace(1, 0, fd)[:, None]; music[tq + fd:tr] = 0

# ================= foley: pure tones only =================
fx = np.zeros((N, 2))
for e in EV:
    t, typ, pan = e['t'], e['type'], e.get('pan', 0) * .7
    if typ == 'ei': add(fx, tclick(.7) * .06, t, 1.0, 0)
    elif typ == 'land': add(fx, tthump(140) * .12 * e.get('k', 1), t, 1.0, .1)
    elif typ == 'pop': add(fx, lp(pop(1.0), 3500) * (.05 if e.get('small') else .08), t, 1.0, pan)
    elif typ == 'snap': add(fx, tclick(.9) * .08, t, 1.0, 0)
    elif typ == 'stamp': add(fx, tthump(90) * .16, t, 1.0, -.2); add(fx, tclick(.4) * .07, t, 1.0, -.2)
    elif typ == 'gulp': add(fx, lp(pop(1.0), 900) * (.1 if not e.get('small') else .05), t, 1.0, -.2)
    elif typ in ('cut', 'black'): add(fx, tthump(50) * .2, t, 1.0, 0)
    elif typ == 'smash': add(fx, tthump(60, .5) * .22, t, 1.0, 0)
    elif typ == 'plop': add(fx, tthump(75) * .14, t, 1.0, .3)
    elif typ == 'thud': add(fx, tthump(100) * .12 * min(1.4, e.get('k', 1)), t, 1.0, .2)
    elif typ == 'nope': add(fx, tclick(.35) * .05, t, 1.0, .2)
    elif typ in ('clasp', 'grab'): add(fx, tclick(.42) * (.05 if e.get('small') else .1), t, 1.0, pan)
    elif typ == 'shake':
        for i in range(8): add(fx, tclick(.6) * .025, t + i * .1, 1.0, .4 * (-1) ** i)
    elif typ in ('switch', 'tap', 'key', 'roll', 'swipe', 'saw'): add(fx, tclick(.5 if typ != 'key' else .7) * (.04 if typ in ('key', 'saw', 'swipe') else .07), t, 1.0, pan)
    elif typ == 'push': add(fx, tthump(85) * .1, t, 1.0, 0)
    elif typ == 'period': add(fx, tthump(80) * .1, t, 1.0, 0); add(fx, tclick(.45) * .05, t, 1.0, 0)
    elif typ == 'rain':
        r2 = np.random.default_rng(11)
        for i in range(int(e.get('d', 1) / .07)): add(fx, lp(pop(1.0), 2500) * .02 * (.5 + r2.random()), t + i * .07 + .03 * r2.random(), 1.0, r2.uniform(-.5, .5))
    elif typ == 'break': add(fx, tclick(.6) * .07, t, 1.0, 0)
    elif typ in ('letter', 'like', 'arrive'): add(fx, lp(pop(1.0), 3500) * .05, t, 1.0, .2)
    elif typ == 'send': add(fx, tclick(.8) * .05, t, 1.0, .3)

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
if os.environ.get('STEMS'):
    sf.write(os.path.join(HERE, 'out', 'stem_bus.wav'), bus.astype(np.float32), SR)
    sf.write(os.path.join(HERE, 'out', 'stem_fx.wav'), fx.astype(np.float32), SR)
    sf.write(os.path.join(HERE, 'out', 'stem_voice.wav'), voice.astype(np.float32), SR)
