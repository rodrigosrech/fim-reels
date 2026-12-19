"""Sound for «Desliga» (fim.): Portuguese voice-over + a fast, tense cinematic score + clean hits, all placed from events.json.
NO noise anywhere: no whooshes, hisses, buzzes, sweeps, crackles, snares or cymbals. Every movement is a note; every hit is a sampled
drum (timpani, gran cassa, concert bass drum), a sampled brass/string stab, or a pure tone built here from sines.
Score: D minor, 120 bpm (0.5 s beats): faster than the earlier films (the brief: «mais dinâmico»). Tension from the first second;
a turn to F major for the fim. part and the advice; the music stops dead twice (the phone goes off) and ends on silence before the logo.
  hook      a low D drone, cello spiccato in sixteenths, a heartbeat; each swipe of the feed is a small pure blip; a semitone string
            cluster swells; a timpani roll into "salvar"; the save icon: a glockenspiel; the cut to 2D: the loudest hit
  save      the hit rings out over a low drone
  bed       the motif: piano in eighths (Dm – B♭ – F – C), bass, heartbeat, a clean sine kick on the beat; the rubber band: a rising tone, a boing
  later     spiccato joins
  wait      the music stops and waits: a held low D, a high violin, the clock ticks
  seliga    "Agora sim": a hit, and the full drive (Dm – B♭ – Gm – A) with violins on top; "se liga" ×2: two brass stabs; "Por que…?": a held A
  morning   the alarm as a quiet marimba pattern; each battery bar drops on a pizz + timpani, a step lower each time
  task      the drive again, darker
  easy      sarcasm: one held chord, the power button's click
  inbed     the biggest build: sixteenths, horns, an accent on every no-sign, a timpani roll into the turn
  fim.      F major (F – C – Dm – B♭), the same tempo, warm: piano, pizz, strings; the app's ticks and checks as clean tones
  favor     back to D minor, lighter
  off       tension, then the music is cut with the phone: near silence on "Desliga isso aqui agora"; it comes back on "vergonha"
  hours     F major again: one marimba note per hour on the dial
  still     a low tremolo; "ERRANDO": a heavy hit
  bye       the last drive; one dry stab on "VAI.", then nothing: "Tchau" is said in silence, the screen folds on a low sine
  logo      a harp run round the loop; the dot lands on the last F major chord
Voice: compressed, ≈7 dB above the music bed (median over the windows where he speaks); the music dips 300 Hz–4 kHz under each line.
−14 LUFS is set by tools/master.sh. build.sh runs it; by hand: $PY mix.py (LIB set by ferramentas/caminhos.sh) → out/mix.wav
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit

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
BEAT = 60 / 120
BAR = 4 * BEAT


# ---------------- clean hits: sines only ----------------
def tt_(d): return np.arange(int(round(d * SR))) / SR
def fade_in(x, n=48): x = x.copy(); x[:n] *= np.linspace(0, 1, n); return x
def fade_out(x, n=480): x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x
def norm(x): return x / (np.abs(x).max() + 1e-9)
def st(x, l=1., r=1.): return np.stack([x * l, x * r], 1)
def tclick(pitch=1.0):
    """a small wooden tick: three short sine resonances and a little body"""
    d = .06; t = tt_(d)
    x = sum(a * np.sin(2 * np.pi * f * pitch * t) * np.exp(-t / tau) for f, a, tau in [(2900, .6, .010), (4600, .35, .006), (1500, .4, .016)])
    x += .5 * np.sin(2 * np.pi * 190 * pitch * t) * np.exp(-t / .01)
    return norm(fade_in(x, 24))
def tthump(f=70, d=.35, tau=.07):
    t = tt_(d); x = np.sin(2 * np.pi * f * t * (1 - .3 * t)) * np.exp(-t / tau)
    return norm(fade_in(x))
def tbell(f=420, d=1.6):
    """metal: an inharmonic bell made of sines"""
    t = tt_(d)
    x = sum(a * np.sin(2 * np.pi * f * r * t + ph) * np.exp(-t / tau)
            for r, a, tau, ph in [(1, .55, .55, 0), (2.756, .45, .32, .3), (5.404, .3, .17, .9), (8.933, .18, .09, 1.7), (1.502, .2, .4, .5)])
    return norm(fade_in(x, 30))
def tboom(d=1.6, f0=52):
    """a very low falling sine with a soft attack: the sub under the big hits"""
    t = tt_(d); f = f0 * (1 - .3 * t / d)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .45) + .35 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.exp(-t / .14)
    return norm(fade_in(x, 120))
def glide(d, f0, f1, vib=0., vrate=0., tau=None, h2=.15):
    """a pure tone gliding f0→f1 (exponential), optional vibrato and decay: the rubber band, the swipes, the power-down"""
    t = tt_(d); u = t / d
    f = f0 * (f1 / f0) ** u * (1 + vib * np.sin(2 * np.pi * vrate * t) * (1 - u))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + h2 * np.sin(2 * ph)
    if tau: x *= np.exp(-t / tau)
    return norm(fade_out(fade_in(x, 96), min(len(x) // 3, 960)))
def addst(buf, x, at, gain=1.):
    s = int(round(at * SR)); e = min(len(buf), s + len(x))
    if s < 0: x = x[-s:]; s = 0
    if e > s: buf[s:e] += x[:e - s] * gain


# ================= score =================
ev = []
KS = 1.0                                            # a section's level (set before a section, back to 1 after)
E = lambda t, inst, p, d, vel, pan=0., gain=.5, attack=None, release=None: ev.append({k: v for k, v in dict(t=t, inst=inst, pitch=p, dur=d, vel=vel, pan=pan, gain=gain * KS, attack=attack, release=release).items() if v is not None})
# chords: (bass root, [three tones around middle C])
DM, BB, FF, CC, GM, AA = (38, [62, 65, 69]), (34, [62, 65, 70]), (41, [60, 65, 69]), (36, [60, 64, 67]), (43, [62, 67, 70]), (33, [61, 64, 69])
MINOR = [DM, BB, FF, CC]                             # i – VI – III – VII
DARK = [DM, BB, GM, AA]                              # i – VI – iv – V: it never rests
MAJOR = [FF, CC, DM, BB]                             # F: I – V – vi – IV

FX = np.zeros((N, 2))
FXL = np.zeros((N, 2))                               # the phone's own sounds when it goes off: never gated
SUBS = []
BEDK = 2.0
def bed(t0, t1, prog, i0=0, piano=1., spic=0., cello=1., bass=1., viola=0., violin=0., horn=0., heart=0., pizz=0., kick=0., sixteenth=False, step=1., vel=1., lev=1.):
    """one chord per `step` bars from t0 to t1. Each part's number is its level (0 = out)."""
    global KS; ks0 = KS; KS = ks0 * lev
    piano, spic, cello, bass, viola, violin, horn, heart, pizz = [x * BEDK ** .5 for x in (piano, spic, cello, bass, viola, violin, horn, heart, pizz)]
    vel = vel * BEDK ** .25
    t = t0; i = i0
    while t < t1 - .2:
        root, ch = prog[i % len(prog)]; L = min(BAR * step, t1 - t)
        if bass: E(t, 'contrabass', root, L + .2, .5 * bass * vel, 0, .55 * bass, attack=.15)
        if cello: E(t, 'cellos', root + 12, L + .2, .5 * cello * vel, -.2, .5 * cello, attack=.2)
        if viola: E(t, 'violas', ch[1], L + .15, .5 * viola * vel, .25, .42 * viola, attack=.3)
        if violin: E(t, 'violins', ch[2] + 12, L + .15, .5 * violin * vel, .35, .4 * violin, attack=.35); E(t, 'violins', ch[0] + 12, L + .15, .45 * violin * vel, -.35, .3 * violin, attack=.35)
        if horn: E(t, 'horn', ch[0], L + .1, .5 * horn * vel, -.1, .4 * horn, attack=.3)
        dt = BEAT / (4 if sixteenth else 2); n = int(round(L / dt))
        r = root + 24 if root + 24 < 58 else root + 12
        pat = [r, ch[0], ch[2], ch[0], ch[1], ch[0], ch[2], ch[0]]
        if piano:
            for k in range(n):
                tk = t + k * dt
                if tk < t1 - .05: E(tk, 'upright', pat[k % 8] + (12 if sixteenth and k % 2 else 0), dt * 1.6, (.62 if k % 8 == 0 else .5 if k % 4 == 0 else .4) * piano * vel, -.15 + .05 * (k % 8), .5 * piano)
        if spic:
            for k in range(int(round(L / (BEAT / 4)))):
                tk = t + k * BEAT / 4
                if tk < t1 - .05: E(tk, 'cellos_spic', root + 12 + (7 if k % 4 == 3 else 0), BEAT / 4, (.6 if k % 4 == 0 else .42) * spic * vel, -.25, .42 * spic)
        if pizz:
            for b, iv in ((0, 0), (2, 7)):
                if t + b * BEAT < t1 - .1: E(t + b * BEAT, 'contrabass_pizz', root + iv, .5, .55 * pizz * vel, 0, .6 * pizz)
        nb = int(round(L / BEAT))
        if heart:
            for b in range(nb):
                if b % 2 == 0 and t + b * BEAT < t1 - .1:
                    E(t + b * BEAT, 'gran_cassa', 'hit', 1.0, .4 * heart, 0, .55 * heart); E(t + b * BEAT + .2, 'gran_cassa', 'hit', .8, .26 * heart, 0, .4 * heart)
        if kick:
            for b in range(nb):
                if t + b * BEAT < t1 - .1: addst(FX, st(tthump(56, .3, .06)), t + b * BEAT, (.11 if b == 0 else .075) * kick * KS)
        t += BAR * step; i += 1
    KS = ks0
    return i

def big_hit(t, k=1., chord=DM, strings=True):
    """the loud moments: drums + low brass + low strings on the chord, and a sub boom (added to the foley bus)"""
    root, ch = chord
    E(t, 'gran_cassa', 'hit', 3.0, .95 * k, 0, 1.0 * k); E(t, 'bass_drum', None, 3.0, .9 * k, 0, .8 * k)
    E(t, 'timpani', root + 12, 2.2, .9 * k, -.2, .9 * k); E(t + .01, 'timpani', root + 19, 2.0, .8 * k, .2, .7 * k)
    E(t, 'tuba', root, 1.6, .85 * k, 0, .7 * k, attack=.01); E(t, 'trombone', root + 12, 1.5, .85 * k, -.25, .6 * k, attack=.01); E(t, 'trombone', root + 19, 1.5, .8 * k, .25, .5 * k, attack=.01)
    E(t, 'horn', ch[0], 1.6, .8 * k, -.3, .5 * k, attack=.02); E(t, 'horn', ch[1], 1.6, .75 * k, .3, .45 * k, attack=.02)
    E(t, 'contrabass', root, 2.2, .8 * k, 0, .7 * k, attack=.02); E(t, 'cellos', root + 12, 2.0, .8 * k, -.2, .6 * k, attack=.02)
    if strings: E(t, 'violins_trem', ch[2] + 12, 2.2, .7 * k, .3, .4 * k, attack=.02); E(t, 'violins_trem', ch[0] + 12, 2.2, .65 * k, -.3, .35 * k, attack=.02)
    SUBS.append((t, k))

def stab(t, root, k=1.):
    """a short brass + low string stab (no long ring): the stamps, the last word"""
    E(t, 'tuba_stac', root, .5, .85 * k, 0, .55 * k); E(t, 'trombone_stac', root + 12, .5, .8 * k, -.2, .45 * k); E(t, 'horn_stac', root + 24, .5, .75 * k, .2, .4 * k)
    E(t, 'cellos_spic', root + 12, .3, .8 * k, -.25, .5 * k); E(t, 'contrabass_pizz', root, .6, .8 * k, 0, .6 * k)
    E(t, 'gran_cassa', 'hit', 1.4, .7 * k, 0, .65 * k); E(t, 'timpani', root + 12, 1.2, .75 * k, 0, .6 * k)
    SUBS.append((t, .45 * k))

def accent(t, p=38, k=1.):
    E(t, 'timpani', p + 12, 1.2, .7 * k, 0, .7 * k); E(t, 'contrabass_pizz', p, .7, .8 * k, 0, .7 * k); E(t, 'gran_cassa', 'hit', 1.3, .5 * k, 0, .55 * k)

def roll(t0, t1, pitch, v0=.15, v1=.85, gain=.8, rate=.05):
    """a timpani roll that swells: single strokes, faster as it grows"""
    t = t0
    while t < t1:
        u = (t - t0) / (t1 - t0); E(t, 'timpani', pitch, .5, v0 + (v1 - v0) * u ** 1.5, (-.15 if int(t / rate) % 2 else .15), gain)
        t += rate * (1.25 - .45 * u)

def pops(t0, t1, g=.03):
    for e in first('pop'):
        if t0 <= e['t'] < t1: addst(FX, st(tthump(150, .15, .04)), e['t'], g)

MUTE = []                                            # stretches where the music is cut dead (the phone goes off): (t0, t1)

# --- hook (3D): tension from the first second
KS = 1.1
T_CUT, T_SV = one('cut2d'), one('save3d')
E(0, 'contrabass', 38, T_CUT + .2, .55, 0, .8, attack=.25); E(0, 'cellos', 50, T_CUT + .1, .5, -.2, .6, attack=.35)
t = .35; k = 0                                       # the drive under the swiping: spiccato sixteenths on D, growing
while t < T_CUT - .05:
    u = t / T_CUT; E(t, 'cellos_spic', 50 + (7 if k % 4 == 3 else 0), BEAT / 4, (.34 + .16 * u) * (1.25 if k % 4 == 0 else 1), -.25, .5); t += BEAT / 4; k += 1
for b in range(0, int(T_CUT / (2 * BEAT))):           # the heartbeat; it stops before "Esse vídeo você vai salvar" (a breath before the roll)
    if b * 2 * BEAT + .22 < v0('l02') - .1: E(b * 2 * BEAT + .02, 'gran_cassa', 'hit', 1.0, .5, 0, .75); E(b * 2 * BEAT + .22, 'gran_cassa', 'hit', .8, .33, 0, .55)
for e in first('swipe3d'):                           # each swipe of the feed: a tiny pure blip, a step higher each time
    addst(FX, st(glide(.07, 1100 + 40 * e['k'], 1500 + 40 * e['k'], tau=.03)), e['t'], .022); addst(FX, st(tclick(1.1)), e['t'], .015)
E(1.4, 'violins_trem', 74, T_CUT - 1.3, .42, .3, .22, attack=T_CUT - 1.5); E(1.4, 'violins_trem', 75, T_CUT - 1.3, .4, -.3, .19, attack=T_CUT - 1.5)
E(2.2, 'violas', 62, T_CUT - 2.1, .45, .1, .3, attack=1.5)
roll(T_SV - .25, T_CUT, 50, .12, .85, .7)               # (it starts after "vídeo": under it, it took the word)
E(T_SV, 'glockenspiel', 86, 1.2, .5, 0, .36); addst(FX, st(tthump(170, .15, .04)), T_SV, .03)
KS = 1.0
big_hit(T_CUT, 1.0, DM)

# --- save: the hit rings out over a low drone
E(T_CUT + .3, 'contrabass', 38, SC['bed'] - T_CUT, .38, 0, .45, attack=.8)
E(T_CUT + .8, 'violas', 69, SC['bed'] - T_CUT - .6, .3, .25, .28, attack=1.0)
E(v0('l03') + .05, 'upright', 74, 2.0, .36, .2, .38); E(v0('l03') + .05, 'upright', 69, 2.0, .3, .1, .32)
pops(T_CUT, SC['bed'])

# --- bed + later: the motif, then spiccato
i = bed(SC['bed'], SC['later'], MINOR, piano=.8, cello=.8, bass=.8, heart=.7, kick=.6, vel=.85, lev=1.18)
for e in first('flick'): addst(FX, st(tclick(.95 + .04 * (e['k'] % 3))), e['t'], .016)
for e in first('zz'): E(e['t'], 'vibraphone', 81, 1.2, .32, .3, .3); E(e['t'] + .18, 'vibraphone', 77, 1.2, .28, .35, .28)
s_ = first('stretch')[0]; addst(FX, st(glide(s_['d'], 260, 820, vib=.02, vrate=9)), s_['t'], .035)
T_BO = one('boing'); addst(FX, st(glide(.55, 330, 150, vib=.25, vrate=14, tau=.2)), T_BO, .07); E(T_BO, 'contrabass_pizz', 38, .6, .8, 0, .6)
i = bed(SC['later'], SC['wait'], MINOR, i0=i, piano=.85, spic=.7, cello=.85, bass=.85, heart=.75, kick=.7, vel=.9, lev=1.05)
addst(FX, st(tclick(1.25)), one('tap'), .03); E(one('save'), 'glockenspiel', 86, 1.0, .45, .1, .32)
for e in first('whoosh'):                           # no air: a harp glissando up
    n_ = 8
    for k in range(n_): E(e['t'] + k * e['d'] / n_, 'harp', [62, 65, 69, 72, 74, 77, 81, 84][k], .6, .32, -.4 + .1 * k, .3)
pops(SC['bed'], SC['wait'])

# --- wait: the music stops and waits; the clock
T_W, T_SL = SC['wait'], SC['seliga']
E(T_W, 'contrabass', 38, T_SL - T_W + .1, .35, 0, .42, attack=.1); E(T_W + .3, 'violin', 81, T_SL - T_W - .2, .3, .2, .24, attack=.8)
for e in first('tick'): addst(FX, st(tclick(.72 if e['k'] % 2 else .86)), e['t'], .05)

# --- seliga: "Agora sim" — the drive; "se liga" ×2: two stabs; "Por que…?": a held A
T_H1, T_H2 = first('hit')[0]['t'], first('hit')[1]['t']
accent(T_SL, 38, 1.0); E(T_SL, 'horn', 62, 1.2, .6, -.2, .4, attack=.02)
i = bed(T_SL, T_H1 - .02, DARK, piano=1, spic=1, cello=1, bass=1, viola=.8, violin=.6, heart=.9, kick=1, vel=.95, lev=.72)
stab(T_H1, 38, 1.0); stab(T_H2, 41, 1.05)
T_Y, T_MO = min(e['t'] for e in first('pop') if e['t'] > T_H2), SC['morning']
E(T_H2 + .25, 'violins_trem', 76, T_MO - T_H2, .5, .3, .3, attack=.6); E(T_H2 + .25, 'violins_trem', 81, T_MO - T_H2, .45, -.3, .26, attack=.6)
E(T_H2 + .2, 'contrabass', 33, T_MO - T_H2, .5, 0, .5, attack=.3); E(T_H2 + .2, 'cellos', 45, T_MO - T_H2, .5, -.2, .45, attack=.3)
E(T_H2 + .2, 'horn', 61, T_MO - T_H2 - .2, .45, .1, .32, attack=.5)
addst(FX, st(tthump(150, .15, .04)), T_Y, .03)

# --- morning: the alarm (quiet), the battery drops
i = bed(T_MO, SC['task'], MINOR, piano=.85, cello=.8, bass=.8, pizz=.8, heart=.6, kick=.7, vel=.85, lev=1.1)
al = first('alarm')[0]; t = al['t']; k = 0
while t < al['t'] + al['d']:                        # the alarm: four fast marimba notes, a rest, fading
    u = (t - al['t']) / al['d']
    for j in range(4): E(t + j * BEAT / 4, 'marimba', 86 if j % 2 == 0 else 81, .2, .45, .3, .3 * (1 - .7 * u))
    t += BEAT * 2; k += 1
for e in first('batt'):
    p = [45, 41, 38][e['i'] % 3]; accent(e['t'], p, .75); E(e['t'], 'marimba', p + 36, .4, .4, .2, .3); E(e['t'] + .1, 'marimba', p + 31, .5, .36, .2, .28)
pops(T_MO, SC['task'])

# --- task: the drive, darker
i = bed(SC['task'], SC['easy'], DARK, piano=1, spic=.9, cello=1, bass=1, viola=.8, heart=.8, kick=.9, vel=.95, lev=.64)
addst(FX, st(glide(.45, 700, 260, tau=.3)), one('shrink'), .03)
for k in range(3): E(one('write') + k * .12, 'marimba', [74, 77, 81][k], .3, .4, .2, .3)
pops(SC['task'], SC['easy'])

# --- easy: sarcasm — one held chord, the click
T_E, T_IB = SC['easy'], SC['inbed']
E(T_E, 'violins', 70, T_IB - T_E, .4, .3, .3, attack=.2); E(T_E, 'violas', 65, T_IB - T_E, .4, -.2, .32, attack=.2)
E(T_E, 'cellos', 46, T_IB - T_E, .45, -.2, .4, attack=.2); E(T_E, 'contrabass', 34, T_IB - T_E, .4, 0, .42, attack=.2)
T_CK = one('click'); addst(FX, st(tclick(.6)), T_CK, .06); addst(FX, st(glide(.25, 320, 90, tau=.1)), T_CK + .02, .05)
pops(T_E, T_IB)

# --- inbed: the biggest build, an accent on every no-sign, a roll into the turn
T_T = SC['tabs']
i = bed(T_IB, T_T, DARK, piano=1, spic=1, cello=1, bass=1, viola=1, violin=.7, horn=.6, heart=1, kick=1, sixteenth=True, vel=1, lev=.55)
for k, e in enumerate([e for e in first('cross') if e['t'] < T_T]): accent(e['t'], [38, 41, 43][k % 3], .85 + .05 * k)
roll(T_T - 1.1, T_T, 53, .15, .8, .65)
E(T_T - 1.1, 'violins_trem', 81, 1.15, .4, .3, .3, attack=1.0); E(T_T - 1.1, 'violins_trem', 84, 1.15, .38, -.3, .26, attack=1.0)

# --- fim.: F major, warm, same tempo
E(T_T, 'timpani', 53, 2.0, .65, 0, .55); E(T_T, 'gran_cassa', 'hit', 2.0, .5, 0, .45)
for p, pan in ((65, -.3), (69, .3), (72, .1)): E(T_T, 'horn', p - 12, 2.0, .5, pan, .3, attack=.05)
E(T_T, 'glockenspiel', 89, 1.4, .45, .2, .3)
i = bed(T_T, SC['app'], MAJOR, piano=.75, cello=.8, bass=.8, viola=.6, pizz=.8, kick=.4, vel=.8, lev=1.2)
i = bed(SC['app'], SC['cta'], MAJOR, i0=i, piano=.75, cello=.8, bass=.8, viola=.55, violin=.45, pizz=.8, kick=.5, vel=.8, lev=1.1)   # (under "feed infinito")
bed(SC['cta'], SC['favor'], MAJOR, i0=i, piano=.8, cello=.85, bass=.85, viola=.7, violin=.55, pizz=.85, heart=.5, kick=.5, vel=.85, lev=.95)
E(one('fimpop'), 'glockenspiel', 89, 1.2, .45, 0, .34); E(one('fimpop'), 'timpani', 53, 1.2, .5, 0, .45)
for e in first('strike'): addst(FX, st(tclick(.45)), e['t'], .05)
for k, e in enumerate(first('pluck')): E(e['t'], 'harp', [77, 81, 84, 89][k % 4], .9, .4, -.3 + .2 * k, .38)
for k, e in enumerate(first('check')): E(e['t'], 'marimba', [77, 81, 84][k % 3], .4, .45, .2, .38); addst(FX, st(tclick(.8)), e['t'], .03)
for e in first('drop'): addst(FX, st(tthump(95, .25)), e['t'] + e.get('d', 0), .06)
for k, e in enumerate(first('key')): E(e['t'], 'marimba', [81, 84, 86][k % 3], .2, .4, .3, .34); addst(FX, st(tclick(.7)), e['t'], .03)
E(first('send')[0]['t'], 'kalimba', 86, .5, .4, .3, .38)
pl = first('plane')[0]
for k, p in enumerate([77, 81, 84, 89]): E(pl['t'] + k * pl['d'] / 4, 'kalimba', p, .7, .4, -.3 + .2 * k, .38)
E(one('like'), 'glockenspiel', 91, .7, .3, .3, .26); E(one('arrive'), 'glockenspiel', 96, .9, .3, .2, .24)
P1 = one('period', 0); addst(FX, st(tthump(80)), P1, .1); E(P1, 'glockenspiel', 89, 1.0, .35, 0, .3)
pops(T_T, SC['favor'], .035)

# --- favor: D minor again, lighter
T_FV, T_OF = SC['favor'], SC['off']
i = bed(T_FV, T_OF, MINOR, piano=.9, cello=.85, bass=.85, viola=.6, heart=.6, kick=.6, vel=.85, lev=1.05)
for k, e in enumerate(first('gift')):
    E(e['t'], 'glockenspiel', [86, 89][k], 1.0, .42, .1, .32)
    for j, p in enumerate([62, 65, 69] if k == 0 else [65, 69, 72]): E(e['t'] + .03 * j, 'harp', p + 12, 1.2, .38, -.2 + .2 * j, .32)
for e in first('cross'):
    if e['t'] > T_FV: accent(e['t'], 41, .7)
pops(T_FV, T_OF)

# --- off: tension, then the phone goes off and the music with it
T_O1 = first('off')[0]['t']; T_AL = SC['alarm']; T_VG = [e['t'] for e in first('pop') if e['t'] > T_AL][0]   # back on "vergonha"
i = bed(T_OF, T_O1, DARK, piano=.9, spic=.9, cello=1, bass=1, viola=.8, heart=.9, kick=.9, vel=.9, lev=.75)
E(T_OF, 'violins_trem', 74, T_O1 - T_OF, .45, .3, .28, attack=1.5)
addst(FXL, st(tclick(.55)), T_O1, .07); addst(FXL, st(glide(.35, 220, 50, tau=.15, h2=.3)), T_O1 + .01, .12)
MUTE.append((T_O1 + .02, T_VG - .02))

# --- alarm: back on "vergonha" with a hit; the time rolls, the switch goes on
accent(T_VG, 38, 1.0); E(T_VG, 'horn', 62, 1.0, .55, -.2, .36, attack=.02)
i = bed(T_VG, SC['hours'], MINOR, piano=.9, spic=.8, cello=.9, bass=.9, pizz=.7, heart=.8, kick=.9, vel=.9, lev=.93)
rl = first('roll')[0]
for k, p in enumerate([74, 77, 81, 84, 86, 89]): E(rl['t'] + k * rl['d'] / 6, 'marimba', p, .25, .42, -.2 + .08 * k, .3)
T_SET = one('set'); E(T_SET, 'glockenspiel', 86, 1.0, .45, .1, .32); E(T_SET + .12, 'glockenspiel', 93, 1.0, .4, .2, .28); addst(FX, st(tclick(.8)), T_SET, .04)
pops(T_VG, SC['hours'])

# --- hours: F major again; one marimba note per hour on the dial
T_HR = SC['hours']; T_F2 = SC['favor2']; T_STL = SC['still']
i = bed(T_HR, T_STL, MAJOR, piano=.85, cello=.8, bass=.8, viola=.6, pizz=.8, kick=.6, vel=.85, lev=1.1)
sw = first('sweep')[0]
for k, p in enumerate([65, 67, 69, 70, 72, 74, 76, 77]): E(sw['t'] + (k + .5) * sw['d'] / 8, 'marimba', p + 12, .3, .45, -.3 + .08 * k, .3)
hp_ = [e for e in first('pop') if T_HR < e['t'] < T_F2]
for k, e in enumerate(hp_): E(e['t'], 'kalimba', [84, 89, 77, 81, 84, 89][k % 6], .6, .4, -.2 + .1 * k, .32)
for k, e in enumerate(first('gift')):
    if e['t'] > T_F2: E(e['t'], 'vibraphone', 81, 1.4, .4, .2, .34)

# --- still: a low tremolo; "ERRANDO": a heavy hit
T_ER = first('hit')[2]['t']; T_BY = SC['bye']
E(T_STL, 'contrabass', 38, T_ER - T_STL + .1, .45, 0, .5, attack=.3); E(T_STL, 'cellos', 50, T_ER - T_STL + .1, .45, -.2, .42, attack=.3)
E(T_STL, 'violins_trem', 74, T_ER - T_STL, .45, .3, .28, attack=.8); E(T_STL, 'violins_trem', 75, T_ER - T_STL, .4, -.3, .24, attack=.8)
pops(T_STL, T_ER)
big_hit(T_ER, .8, DM)

# --- bye: the last drive; a dry stab on "VAI.", then nothing
T_VAI = [e['t'] for e in first('pop') if e['t'] > T_BY][-1]; T_TC = first('off')[1]['t']; T_LG = SC['logo']
bed(T_ER + .8, T_VAI - .02, DARK, piano=.9, spic=1, cello=.9, bass=.9, viola=.8, heart=.9, kick=1, vel=.95, lev=.66)
E(one('type'), 'marimba', 86, .15, .4, .3, .3); E(one('type') + .1, 'marimba', 89, .15, .4, .3, .3); E(one('type') + .2, 'marimba', 93, .15, .4, .3, .3)
E(first('send')[1]['t'], 'kalimba', 89, .5, .45, .3, .38)
stab(T_VAI, 38, .9)
MUTE.append((T_VAI + .3, T_LG - .02))
addst(FXL, st(glide(.4, 160, 42, tau=.2, h2=.2)), T_TC, .1)          # the screen folds: a low sine, under "Tchau"

# --- logo: a harp run round the loop; the dot lands on the last F major chord
w2 = first('whirl2')[0]; n_ = 12
for k in range(n_): E(w2['t'] + k * w2['d'] / n_, 'harp', [65, 69, 72, 77, 81, 84][k % 6] + (12 if k >= 6 else 0), .8, .34, .8 * np.sin(2 * np.pi * k / n_ * 1.5), .34)
for e in first('letter'): E(e['t'], 'glockenspiel', [84, 89, 93][e['i']], 1.0, .38, .2, .3)
T_PER = first('period')[-1]['t']; L_END = DUR - T_PER + .5
for k, p in enumerate([41, 53, 60, 65, 69, 72, 77]): E(T_PER + k * .025, 'harp', p, L_END, .5, -.3 + .1 * k, .5)
for k, p in enumerate([65, 69, 72, 76]): E(T_PER + .02, 'vibraphone', p, L_END, .4, -.2 + .13 * k, .42)
E(T_PER, 'cellos', 53, L_END, .45, -.2, .42, attack=.08); E(T_PER, 'contrabass', 41, L_END, .45, 0, .45, attack=.08)
E(T_PER, 'violins', 81, L_END, .4, .3, .3, attack=.3); E(T_PER, 'horn', 65, L_END, .4, -.1, .3, attack=.3)
E(T_PER, 'timpani', 53, 2.5, .55, 0, .55); E(T_PER, 'gran_cassa', 'hit', 2.5, .45, 0, .5)
addst(FX, st(tthump(80)), T_PER, .1)

# "Só sai o feed infinito": the piano and the pizz step out under the product's key words (their notes took "feed")
T_FI0, T_FI1 = v0('l16') + 2.5, v1('l16') + .05
ev[:] = [e for e in ev if not (e['inst'] in ('upright', 'contrabass_pizz') and T_FI0 <= e['t'] < T_FI1)]

S.seed(5)
music = S.render(ev, dur=DUR + 4, master=False)[:N]
if len(music) < N: music = np.concatenate([music, np.zeros((N - len(music), 2), np.float32)])
music = S.room(music, size=.5, mix=.22)
for t, k in SUBS: addst(FX, st(tboom(1.6)), t, .34 * k)
# the cuts: the music (and its room) stops dead with the phone; the foley keeps its own sounds
gate = np.ones(N)
for a, b in MUTE:
    s, e = int(a * SR), int(b * SR); f = int(.025 * SR)
    gate[s:e] = 0; gate[s:s + f] = np.linspace(1, 0, f); gate[max(s, e - f):e] = np.linspace(0, 1, e - max(s, e - f))
music = music * gate[:, None]
# the score steps back a few dB under the key words: "Esse vídeo", "O Direct", "Só sai o feed infinito"
dipf = np.ones(N); r = int(.08 * SR)
for a_, b_, db in [(v0('l02') - .05, v0('l02') + .6, -3), (v0('l16') - .05, v0('l16') + .5, -3), (T_FI0, T_FI1, -4)]:
    s0, s1 = int(a_ * SR), int(b_ * SR); k_ = 10 ** (db / 20)
    dipf[s0:s1] = np.minimum(dipf[s0:s1], k_); dipf[s0 - r:s0] = np.minimum(dipf[s0 - r:s0], np.linspace(1, k_, r)); dipf[s1:s1 + r] = np.minimum(dipf[s1:s1 + r], np.linspace(k_, 1, r))
music = music * dipf[:, None]
FX = FX * gate[:, None] + FXL                         # the beat's foley and the subs stop too; the power-down stays

# ================= voice =================
voice = np.zeros((N, 2)); vmask = np.zeros(N)
for kk, (t, d) in VO.items():
    x, sr = sf.read(os.path.join(HERE, 'voice', kk + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.25, ratio=3.0, att=.003, rel=.12)
    fr = np.sqrt((x[:len(x) // 480 * 480].reshape(-1, 480) ** 2).mean(1)); act = fr > fr.max() * 10 ** (-30 / 20)
    x = x * (10 ** (-20 / 20) / (np.sqrt(np.mean(fr[act] ** 2)) + 1e-9))      # each line's speech at the same RMS
    s = int(round(t * SR)); e_ = min(N, s + len(x))
    voice[s:e_, 0] += x[:e_ - s]; voice[s:e_, 1] += x[:e_ - s]; vmask[s:e_] = 1

# ================= bus =================
bus = music * .9 + FX
dip = np.stack([bp(bus[:, 0], 300, 4000), bp(bus[:, 1], 300, 4000)], 1)
k = int(.25 * SR); duck = np.convolve(vmask, np.ones(k) / k, 'same')
bus = bus - dip * (.2 + .25 * duck[:, None])
bus = bus * (1 - .15 * duck[:, None])
low = np.stack([lp(bus[:, 0], 220), lp(bus[:, 1], 220)], 1)
bus = bus - low * (.55 * duck[:, None])               # the low end steps back under the words too (it masked the consonants)
VDB = float(os.environ.get('VDB', 7.0))            # the median gap, voice over music, over the half-second windows where he speaks
def wdb(x):
    H = int(.5 * SR); n = len(x) // H; y = x[:n * H].mean(1).reshape(n, H) if x.ndim > 1 else x[:n * H].reshape(n, H)
    return 20 * np.log10(np.sqrt((y ** 2).mean(1)) + 1e-9)
sp = np.convolve(vmask, np.ones(int(.5 * SR)) / int(.5 * SR), 'same')[:len(vmask) // int(.5 * SR) * int(.5 * SR)].reshape(-1, int(.5 * SR)).mean(1) > .8
wb = wdb(bus); ok = sp & (wb > -70)                 # (the windows where the music is cut out are left out of the median)
gap = np.median(wdb(voice)[ok] - wb[ok])
voice *= 10 ** ((VDB - gap) / 20)
mix = bus + voice
tt = np.arange(N) / SR; f = np.clip((DUR - tt) / 1.4, 0, 1) ** 1.3; mix *= f[:, None]
mix = np.stack([compress(mix[:, 0], thr=.35, ratio=2.2), compress(mix[:, 1], thr=.35, ratio=2.2)], 1)
mix = np.stack([limit(mix[:, 0], .72), limit(mix[:, 1], .72)], 1)   # peak ≤ −2.9 dBFS, headroom for the master's fixed gain (tools/master.sh)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
used = sorted({e['inst'] for e in ev})
cr = S.credits(used)
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
print('voice over music while speaking: median %.1f dB' % np.median(wdb(voice)[ok] - wdb(bus)[ok]))
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3), 'instruments', used)
if os.environ.get('STEMS'):
    sf.write(os.path.join(HERE, 'out', 'stem_bus.wav'), bus.astype(np.float32), SR)
    sf.write(os.path.join(HERE, 'out', 'stem_fx.wav'), FX.astype(np.float32), SR)
    sf.write(os.path.join(HERE, 'out', 'stem_voice.wav'), voice.astype(np.float32), SR)
