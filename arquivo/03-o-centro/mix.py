"""Sound for "O centro" (fim.): Portuguese voice-over + a calm score + clean pitched hits, all placed from events.json.
NO noise anywhere: no whooshes, hisses, buzzes, sweeps, crackles or room tone. Every movement is a note; every hit is a pure
tone built here from sines (thumps, clicks, an inharmonic bell for the blade), with no noise transient.
Score: slow (72 bpm, 0.833 s beats), D minor until the family leaves, then F major from "2027" to the logo.
  hook      no pulse: a low cello under the slow-motion shot, a deep thump for the shot, a bell for the blade, two soft holes,
            and one vibraphone note on the empty centre
  halves    a slow bed (Dm – Bb – F – C): cello root, bowed vibraphone on top, harp in eighths, a contrabass pizz on 1 and 3;
            every "half" is two kalimba notes split hard left and right
  Harvard   the harp stops; a glockenspiel ping for every phone; harp notes as the heads float away
  happy     a pad only; the needle does not move (a dull tick)
  obstacles a low pulse again; a notification on the glock, a low worry note, a harp question for "e se"
  centre    the score empties when he looks at the centre: one held note, pizz steps going away, one low note on the empty spot
  turn      the blade lifts on a rising harp; "2027" starts the F major bed (F – C – Dm – Bb)
  whole     the bed drops to a held C under the split replay; the whole bullet lands on a full F chord with the glock
  end       the CTA in a light bed; the target folds into the logo on a harp run; the dot lands on the last chord
Voice: compressed, ≈10 dB (RMS) above the music; the music dips 300 Hz–4 kHz and ducks under each line. −14 LUFS is set by mux.sh.
Run from the library root: .venv/bin/python films/fim-centro/mix.py  → films/fim-centro/out/mix.wav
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
BEAT = 60 / 72
BAR = 4 * BEAT


# ---------------- clean hits: sines only ----------------
def tt_(d): return np.arange(int(round(d * SR))) / SR
def fade_in(x, n=48): x[:n] *= np.linspace(0, 1, n); return x
def norm(x): return x / (np.abs(x).max() + 1e-9)
def tclick(pitch=1.0):
    """a small wooden tick: three short sine resonances and a little body; no noise transient"""
    d = .06; t = tt_(d)
    x = sum(a * np.sin(2 * np.pi * f * pitch * t) * np.exp(-t / tau) for f, a, tau in [(2900, .6, .010), (4600, .35, .006), (1500, .4, .016)])
    x += .5 * np.sin(2 * np.pi * 190 * pitch * t) * np.exp(-t / .01)
    return norm(fade_in(x, 24))
def tthump(f=70, d=.35, tau=.07):
    """a soft low hit: a sine with a small pitch drop; no noise"""
    t = tt_(d); x = np.sin(2 * np.pi * f * t * (1 - .3 * t)) * np.exp(-t / tau)
    return norm(fade_in(x))
def tbell(f=420, d=1.6):
    """the blade: an inharmonic bell made of sines (metal partials), long and clean"""
    t = tt_(d)
    x = sum(a * np.sin(2 * np.pi * f * r * t + ph) * np.exp(-t / tau)
            for r, a, tau, ph in [(1, .55, .55, 0), (2.756, .45, .32, .3), (5.404, .3, .17, .9), (8.933, .18, .09, 1.7), (1.502, .2, .4, .5)])
    return norm(fade_in(x, 30))
def tboom(d=1.2):
    """the shot in slow motion: a very low sine that falls, with a soft attack; no noise"""
    t = tt_(d); f = 52 * (1 - .25 * t / d)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .35) + .35 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.exp(-t / .12)
    return norm(fade_in(x, 120))


# ================= score =================
ev = []
MINOR = [(38, [62, 65, 69]), (46, [62, 65, 70]), (41, [60, 65, 69]), (48, [60, 64, 67])]    # Dm – Bb – F – C
MAJOR = [(41, [65, 69, 72]), (48, [64, 67, 72]), (38, [62, 65, 69]), (46, [62, 65, 70])]    # F – C – Dm – Bb
def bed(t0, t1, prog, harp=True, pizz=True, pad=True, cello=True, vel=1.0, i0=0, step=1):
    """the slow bed, one chord per bar from t0 to t1. harp: eighth-note arpeggio; pizz: contrabass on 1 and 3; pad: bowed vibraphone"""
    t = t0; i = i0
    while t < t1 - .3:
        root, ch = prog[i % len(prog)]; L = min(BAR * step, t1 - t)
        if cello: ev.append(dict(t=t, inst='cellos', pitch=root + 12, dur=L + .3, vel=.22 * vel, pan=-.15, gain=.22, attack=.35))
        if pad: ev.append(dict(t=t, inst='vibraphone_bowed', pitch=ch[2], dur=L + .2, vel=.3 * vel, pan=.2, gain=.3, attack=.3))
        if harp:
            pat = [root + 24, ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1], ch[0]]
            for k in range(int(8 * step)):
                tk = t + k * BEAT / 2
                if tk < t1 - .1: ev.append((tk, 'harp', pat[k % 8], .9, (.24 if k % 4 == 0 else .17) * vel, -.35 + .1 * (k % 8), .36))
        if pizz:
            for b, iv in ((0, 0), (2, 7)):
                if t + b * BEAT < t1 - .1: ev.append((t + b * BEAT, 'contrabass_pizz', root + iv, .6, .4 * vel, 0, .62))
        t += BAR * step; i += 1
    return i

# --- hook: no pulse
T_FIRE = one('fire'); T_CLANG = one('clang'); T_CEN = one('centre')
ev.append(dict(t=.05, inst='cellos', pitch=38, dur=SC['you'] - .2, vel=.2, pan=0, gain=.24, attack=1.2))
ev.append(dict(t=T_FIRE + .1, inst='violas', pitch=57, dur=T_CLANG - T_FIRE - .05, vel=.16, pan=-.2, gain=.2, attack=1.6))
ev.append(dict(t=T_FIRE + .4, inst='vibraphone_bowed', pitch=69, dur=T_CLANG - T_FIRE - .3, vel=.22, pan=.25, gain=.24, attack=1.2))
ev.append((T_CLANG, 'glockenspiel', 86, 1.4, .3, .2, .28))
ev.append(dict(t=one('zoom'), inst='cellos', pitch=45, dur=2.2, vel=.22, pan=.1, gain=.22, attack=.6))
for i, p in enumerate([62, 69]): ev.append((one('lift') + i * .22, 'harp', p, 1.0, .3, .3, .38))
ev.append((T_CEN, 'vibraphone', 62, 2.6, .34, 0, .4)); ev.append((T_CEN + .02, 'vibraphone', 69, 2.4, .22, .15, .3))

# --- you
ev.append((one('ring'), 'vibraphone', 74, 1.8, .3, .1, .34))
for e in first('page'): ev.append((e['t'], 'marimba', [62, 65, 67, 69, 72, 74, 77][e['i'] % 7] + (12 if e['i'] >= 7 else 0), .2, .14 + .01 * e['i'], .3, .3))
i = bed(SC['you'], SC['dinner'], MINOR, harp=False, vel=.8)

# --- the three halves + count + the year
i = bed(SC['dinner'], SC['count'], MINOR, i0=i)
i = bed(SC['count'], SC['year26'], MINOR, harp=False, i0=i, vel=.85)
i = bed(SC['year26'], SC['harvard'], MINOR, i0=i, vel=.9)
for e in first('half'):
    ev.append((e['t'], 'kalimba', 74, .9, .42, -.85, .42)); ev.append((e['t'] + .05, 'kalimba', 69, .9, .42, .85, .42))
r = first('replay')[0]
for k, p in enumerate([81, 77, 74, 69, 65]): ev.append((r['t'] + k * r['d'] / 5, 'harp', p, .6, .26, .4 - .15 * k, .34))
for e in first('block'): ev.append((e['t'], 'marimba', [57, 62, 65][e['i']], .3, .3, -.2 + .2 * e['i'], .38))
for e in first('count'): ev.append((e['t'], 'glockenspiel' if e['i'] < 2 else 'vibraphone', [81, 81, 50][e['i']], 1.2 if e['i'] == 2 else .7, .3 if e['i'] < 2 else .4, 0, .3 if e['i'] < 2 else .45))
for e in first('tick'): ev.append((e['t'], 'marimba', [62, 65, 67, 69, 72, 74, 77][e['i'] % 7], .2, .2, .2, .3))
r = first('run')[0]; t = r['t']; k = 0
while t < r['t'] + r['d'] - .05: ev.append((t, 'kalimba', [74, 77, 81, 77][k % 4], .4, .18, -.5 + (k % 8) * .14, .26)); t += .2; k += 1

# --- Harvard: no harp; a ping per phone; harp notes as the heads float
i = bed(SC['harvard'], SC['happy'], MINOR, harp=False, i0=i, vel=.85)
for e in first('ping'): ev.append((e['t'], 'glockenspiel', [86, 89, 93, 91, 84][e['i'] % 5], .5, .16, -.6 + .07 * (e['i'] % 18), .2))
ev.append(dict(t=one('stamp'), inst='cellos', pitch=38, dur=3.0, vel=.3, pan=0, gain=.28, attack=.05))
ev.append((one('stamp'), 'vibraphone', 62, 2.4, .36, 0, .38))
for e in first('float'): ev.append((e['t'], 'harp', [74, 77, 81, 84, 86, 89][e['k'] % 6], .9, .2, -.4 + .07 * e['k'], .3))

# --- happy: a pad only; the needle does not move
ev.append(dict(t=SC['happy'], inst='vibraphone_bowed', pitch=65, dur=SC['way'] - SC['happy'] + .3, vel=.26, pan=-.1, gain=.28, attack=.8))
ev.append(dict(t=SC['happy'], inst='cellos', pitch=46, dur=SC['way'] - SC['happy'] + .3, vel=.2, pan=.1, gain=.22, attack=.8))
for k, p in enumerate([65, 69, 72, 77]): ev.append((one('beach') + k * .14, 'kalimba', p, .9, .3, -.3 + .2 * k, .34))
ev.append((one('needle') + .1, 'marimba', 53, .3, .3, 0, .4))

# --- obstacles: a low pulse; the bullet flies on a slow swell
i = bed(SC['way'], SC['fine'], MINOR, harp=False, pad=False, i0=i, vel=.75, step=2)
w = first('whiz')[1]
ev.append(dict(t=w['t'], inst='violas', pitch=62, dur=w['d'], vel=.18, pan=-.2, gain=.2, attack=w['d'] * .8))
ev.append((first('drop')[0]['t'], 'contrabass_pizz', 38, .8, .55, 0, .7))
for k, p in enumerate([88, 84]): ev.append((one('ding') + k * .16, 'glockenspiel', p, .8, .3, .3, .3))
ev.append(dict(t=one('worry'), inst='vibraphone_bowed', pitch=57, dur=1.8, vel=.3, pan=-.2, gain=.3, attack=.3))
for k, p in enumerate([62, 65, 70]): ev.append((one('whatif') + k * .2, 'harp', p, 1.0 if k < 2 else 1.6, .3, .3, .38))

# --- fine and juggle: the bed with the harp again
i = bed(SC['fine'], one('look'), MINOR, i0=i, vel=.85)
for e in first('miss'): ev.append((e['t'], 'marimba', [69, 72, 74, 77, 74, 72, 69][e['i'] % 7], .2, .2, -.4 + .12 * e['i'], .3))
ev.append((first('check')[0]['t'], 'kalimba', 81, .6, .3, .2, .34)); ev.append((first('check')[0]['t'] + .14, 'kalimba', 86, .8, .3, .2, .34))
for e in first('toss'): ev.append((e['t'], 'marimba', [74, 77, 81, 77][(e['i'] // 4) % 4], .2, .22, .3 if (e['i'] // 4) % 2 else -.3, .32))

# --- centre: the score empties; the family walks away
T_LOOK = one('look'); T_BL = SC['blade']
ev.append(dict(t=T_LOOK, inst='vibraphone_bowed', pitch=62, dur=T_BL - T_LOOK, vel=.28, pan=0, gain=.3, attack=.6))
ev.append(dict(t=T_LOOK, inst='cellos', pitch=38, dur=T_BL - T_LOOK + .3, vel=.2, pan=0, gain=.24, attack=.9))
for k, e in enumerate(first('step')): ev.append((e['t'], 'contrabass_pizz', [50, 45][k % 2], .4, .32 * (1 - .06 * k), .3 + .04 * k, .5))
ev.append((one('empty'), 'vibraphone', 57, 3.0, .3, 0, .36))

# --- the turn: the blade lifts, 2027
T_ROLL = one('roll')
for k, p in enumerate([60, 65, 69, 72]): ev.append((first('lift')[1]['t'] + k * .18, 'harp', p, 1.2, .3, -.2 + .15 * k, .4))
ev.append(dict(t=T_BL, inst='cellos', pitch=48, dur=T_ROLL - T_BL + .2, vel=.22, pan=0, gain=.24, attack=.5))
ev.append((T_ROLL, 'marimba', 77, .3, .4, .2, .45)); ev.append((T_ROLL + .2, 'marimba', 81, .4, .45, .2, .5))
for k, p in enumerate([65, 69, 72, 77]): ev.append((T_ROLL + .2 + k * .03, 'vibraphone', p, 2.4, .3, -.2 + .13 * k, .36))
T_WH = SC['whole']
i = bed(T_ROLL + .2, T_WH, MAJOR, i0=0)
for e in first('fimpop'):
    for k, p in enumerate([65, 69, 72, 77]): ev.append((e['t'] + k * .03, 'vibraphone', p, 1.8, .36, -.2 + .13 * k, .4))
    ev.append((e['t'], 'glockenspiel', 84, 1.0, .3, 0, .3))
for e in first('strike'): ev.append((e['t'], 'marimba', 60, .25, .32, .2, .4))
for e in first('pluck'): ev.append((e['t'], 'kalimba', [84, 86, 88, 89][e['k'] % 4], .5, .32, -.5 + .33 * e['k'], .36))
for e in first('check')[1:]: ev.append((e['t'], 'kalimba', [77, 81, 84, 89][e['k'] % 4], .6, .32, .2, .36))
dp = first('drop')[1]
for k, p in enumerate([84, 81, 77, 72, 69]): ev.append((dp['t'] + k * dp['d'] / 5, 'harp', p, .5, .26, .3 - .12 * k, .32))

# --- whole: the bed drops to a held C under the replay, the whole bullet lands on F
T_IMP = one('impact')
ev.append(dict(t=T_WH, inst='cellos', pitch=48, dur=T_IMP - T_WH + .1, vel=.26, pan=0, gain=.26, attack=.4))
ev.append(dict(t=T_WH + .4, inst='violas', pitch=60, dur=T_IMP - T_WH - .4, vel=.2, pan=-.2, gain=.22, attack=2.0))
ev.append(dict(t=T_WH + .4, inst='vibraphone_bowed', pitch=67, dur=T_IMP - T_WH - .4, vel=.24, pan=.2, gain=.24, attack=2.0))
ev.append((one('clang', 1), 'glockenspiel', 86, .9, .2, .2, .2))
for k, p in enumerate([41, 53, 60, 65, 69, 72, 77]): ev.append((T_IMP + k * .025, 'harp', p, 2.6, .45, -.3 + .1 * k, .5))
for k, p in enumerate([65, 69, 72, 77]): ev.append((T_IMP + .02, 'vibraphone', p, 2.4, .4, -.2 + .13 * k, .42))
ev.append((T_IMP, 'glockenspiel', 89, 1.6, .42, 0, .4))
ev.append(dict(t=T_IMP, inst='cellos', pitch=41, dur=2.4, vel=.32, pan=0, gain=.3, attack=.05))
T_LG = SC['logo']
bed(SC['cta'], T_LG, MAJOR, harp=False, vel=.75)
for e in first('key'): ev.append((e['t'], 'marimba', [77, 81, 84][e['i']], .2, .26, .3, .32))
ev.append((one('send'), 'kalimba', 84, .5, .32, .3, .36))
pl = first('plane')[0]
for k, p in enumerate([72, 76, 79, 84]): ev.append((pl['t'] + k * pl['d'] / 4, 'kalimba', p, .7, .36, -.3 + .2 * k, .38))
ev.append((one('like'), 'glockenspiel', 89, .7, .26, .3, .26)); ev.append((one('arrive'), 'glockenspiel', 93, .9, .3, .2, .28))

# --- the logo: the target folds into the lemniscate, the dot lands on the last chord
fo = first('fold')[0]
for k, p in enumerate([65, 69, 72, 77, 81, 84]): ev.append((fo['t'] + k * fo['d'] / 6, 'harp', p, .9, .3, -.3 + .12 * k, .38))
for e in first('letter'): ev.append((e['t'], 'glockenspiel', [77, 81, 84][e['i']], 1.0, .34, .2, .32))
T_PER = first('period')[-1]['t']; L_END = DUR - T_PER + .5
for k, p in enumerate([41, 53, 60, 65, 69, 72, 77]): ev.append((T_PER + k * .025, 'harp', p, L_END, .46, -.3 + .1 * k, .52))
for k, p in enumerate([65, 69, 72, 76]): ev.append((T_PER + .02, 'vibraphone', p, L_END, .36, -.2 + .13 * k, .42))
ev.append(dict(t=T_PER, inst='cellos', pitch=41, dur=L_END, vel=.3, pan=0, gain=.28, attack=.08))

S.seed(7)
music = S.render(ev, dur=DUR + 3, master=False)[:N]
if len(music) < N: music = np.concatenate([music, np.zeros((N - len(music), 2), np.float32)])
music = S.room(music, size=.4, mix=.2)

# ================= foley: pure tones only =================
fx = np.zeros((N, 2))
for e in EV:
    t, typ, pan = e['t'], e['type'], e.get('pan', 0) * .7
    if typ == 'fire': add(fx, tboom() * .3, t, 1.0, -.1)
    elif typ == 'clang': add(fx, tbell(420 if t < 20 else 470) * (.16 if t < 20 else .09), t, 1.0, .1)
    elif typ == 'holes':
        add(fx, tthump(110, .25) * .1, t, 1.0, -.45); add(fx, tthump(104, .25) * .1, t + .1, 1.0, .45)
    elif typ == 'pop': add(fx, lp(pop(1.0), 3500) * (.04 if e.get('small') else .06), t, 1.0, pan)
    elif typ == 'page': add(fx, tclick(.7) * .02, t, 1.0, .2)
    elif typ == 'half': add(fx, tclick(.5) * .04, t, 1.0, 0)
    elif typ == 'block': add(fx, tthump(120, .2) * .07, t, 1.0, 0)
    elif typ == 'tick': add(fx, tclick(.6) * .03, t, 1.0, .1)
    elif typ == 'stamp': add(fx, tthump(90) * .15, t, 1.0, 0); add(fx, tclick(.4) * .06, t, 1.0, 0)
    elif typ == 'needle': add(fx, tclick(.35) * .05, t, 1.0, 0)
    elif typ == 'drop':
        if e.get('d'): add(fx, tthump(95, .25) * .06, t + e['d'], 1.0, .2)
        else: add(fx, tthump(70, .4) * .16, t, 1.0, .1); add(fx, tbell(560, 1.0) * .05, t + .02, 1.0, .1)
    elif typ == 'miss': add(fx, tclick(.55) * .04, t, 1.0, -.3 + .1 * e['i'])
    elif typ == 'check': add(fx, tclick(.8) * .03, t, 1.0, .2)
    elif typ == 'toss': add(fx, tclick(.6) * .02, t, 1.0, .2)
    elif typ == 'step': add(fx, tthump(140, .12, .03) * .04, t, 1.0, .3)
    elif typ == 'roll': add(fx, tclick(.5) * .05, t, 1.0, .2)
    elif typ == 'strike': add(fx, tclick(.45) * .05, t, 1.0, .1)
    elif typ == 'period': add(fx, tthump(80) * .1, t, 1.0, 0); add(fx, tclick(.45) * .04, t, 1.0, 0)
    elif typ == 'impact': add(fx, tthump(60, .6) * .22, t, 1.0, 0); add(fx, tclick(.4) * .05, t, 1.0, 0)
    elif typ == 'key': add(fx, tclick(.7) * .03, t, 1.0, .3)
    elif typ == 'send': add(fx, tclick(.8) * .04, t, 1.0, .3)
    elif typ in ('like', 'arrive'): add(fx, lp(pop(1.0), 3500) * .04, t, 1.0, .2)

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
