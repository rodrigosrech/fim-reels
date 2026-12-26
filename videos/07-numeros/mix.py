"""Sound for «Números» (fim., Criativo 07): Portuguese voice-over + a tense, emotional score + clean hits, all placed from events.json.
NO noise anywhere: no whooshes, hisses, buzzes, sweeps, crackles, snares or cymbals. Every movement is a note; every hit is a sampled
drum (timpani, gran cassa, concert bass drum), a sampled brass/string stab, or a pure tone built here from sines.
Score: 116 bpm. D minor while the numbers come in; F major for the fim. part, the guitar's good chords, Harvard and the morning.
  wake/room  piano and pizz in D minor, the cellos under; every tag pops on its own glockenspiel note; the pull-out: a harp run up
  desk…card  the spiccato joins; the laptop's lid a soft rising tone; the drawer: marimba knocks
  phone      the drive (D minor that never rests, heartbeat); the counter climbs on a rising violin tremolo and a pure tone, a timpani
             roll, and lands on the loudest hit; "78 × 365 × 50": three brass stabs; "dá isso": an accent; the dive: a harp run up
  feed       sixteenths and a clean kick; each scroll a run of tiny blips; a timpani accent on each profile
  dark       the music stops dead with the screen
  reflection one held chord, low, a high solo violin; a soft roll into the fim. part
  fim.       F major, warm: piano, pizz, strings; the app's ticks and checks as clean tones
  guitar     sparse D minor; the first chord a harp cluster (wrong); then F major, chord by chord, and the score turns
  Harvard    the pulse in F major, bigger; a roll and a warm brass chord on "com quem"
  morning    piano and vibraphone; the ghosts of the tags on vibraphone
  question   D minor once more; F major from the comment field; the wordmark on a harp run and the last chord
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
BEAT = 60 / 116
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

# ================= «Números»: the score =================
T_DESK, T_PHONE, T_FEED, T_DARK, T_REFL, T_APP, T_GTR, T_ROAD, T_MORN, T_OUT = [SC[k] for k in ('desk', 'phone', 'feed', 'dark', 'reflex', 'app', 'guitar', 'road', 'morning', 'out')]
T_END = one('black')
GL = [74, 77, 79, 81, 84, 86, 89, 91, 93, 96]          # D minor pentatonic up high (D F G A C: also F major's): one note per tag
def tagnote(e):
    k = e.get('k', 0); p = GL[k % len(GL)]
    if e.get('tiny'): E(e['t'], 'glockenspiel', 98, .9, .24, .2, .22); return
    if e.get('low'):
        E(e['t'], 'marimba', p - 24, .6, .55, -.1, .45); E(e['t'], 'contrabass_pizz', 38 + [0, 5, 7, 3][k % 4], .6, .6, 0, .45); return
    v = .52 if e.get('big') else .32 if e.get('soft') else .42
    E(e['t'], 'glockenspiel', p, 1.0, v, -.3 + .06 * k, .3 if e.get('soft') else .38)
    if e.get('big'): E(e['t'], 'marimba', p - 12, .5, .5, .1, .4); addst(FX, st(tthump(150, .15, .04)), e['t'], .03)
for e in first('tag'): tagnote(e)
for e in first('pulse'): E(e['t'], 'vibraphone', 81 if not e.get('soft') else 86, 1.0, .3, .2, .26)
for e in first('strike'): addst(FX, st(glide(.22, 900, 420, tau=.12)), e['t'], .025); addst(FX, st(tclick(.45)), e['t'], .04)
for e in first('blink'): addst(FX, st(tclick(1.3)), e['t'], .014)

# A · the wake and the room (D minor, curious: piano and pizz, the cellos under; the spiccato joins at the desk)
i = bed(.3, T_DESK, MINOR, piano=.55, pizz=.45, cello=.5, bass=.45, lev=.85)
for e in first('rise'): addst(FX, st(glide(e['d'], 180, 360, tau=None, h2=.1)), e['t'], .012)
for e in first('whoosh'):                               # no air: a harp glissando up as the camera pulls out
    for k in range(10): E(e['t'] + k * e['d'] / 10, 'harp', [62, 65, 69, 72, 74, 77, 81, 84, 86, 89][k], .8, .3, -.4 + .08 * k, .3)
i = bed(T_DESK, T_PHONE, MINOR, i0=i, piano=.6, spic=.35, pizz=.5, cello=.55, bass=.5, lev=.9)
for e in first('lid'): addst(FX, st(glide(e['d'], 240, 520, h2=.1)), e['t'], .014)
for e in first('drawer'):
    for k in range(3): E(e['t'] + k * .06, 'marimba', (50 if e.get('shut') else 55) - 2 * k, .2, .45, 0, .32)
    if e.get('shut'): addst(FX, st(tthump(110, .2, .04)), e['t'] + e['d'], .05)
for e in first('drop'): addst(FX, st(tthump(95, .25)), e['t'] + e.get('d', 0), .05)

# B · the phone: D minor that never rests, the drive (spiccato, heartbeat); the counter climbs on a rising string line and a pure tone
i = bed(T_PHONE, T_FEED, DARK, piano=.6, spic=.8, cello=.7, bass=.6, violin=.3, heart=.55, lev=1.0)
for e in first('pick'):
    if e.get('guitar'): E(e['t'], 'harp', 50, .6, .35, 0, .3)
    else: addst(FX, st(tclick(.9)), e['t'], .03)
for e in first('swivel'): addst(FX, st(glide(e['d'], 300, 240, h2=.05)), e['t'], .008)
c = first('count')[0]; n_ = 12
for k in range(n_): E(c['t'] + k * c['d'] / n_, 'violins_trem', 62 + k, c['d'] / n_ + .25, .35 + .4 * k / n_, .3, .3 + .2 * k / n_, attack=.05)
addst(FX, st(glide(c['d'], 220, 880, h2=.08)), c['t'], .022)
roll(c['t'] + c['d'] - 1.2, c['t'] + c['d'] - .02, 50, .15, .8, .7)
big_hit(one('counthit'), .8, DM)
for e in first('eq'): stab(e['t'], [38, 41, 43][e['k']], .62)
accent(one('equals'), 38, 1.)
d_ = first('dive')[0]; addst(FX, st(glide(d_['d'], 300, 1400, h2=.1)), d_['t'], .03)
for k in range(8): E(d_['t'] + k * d_['d'] / 8, 'harp', [62, 65, 69, 74, 77, 81, 86, 89][k], .6, .3, .2, .28)

# C · inside the feed: sixteenths, a clean kick; every scroll a run of tiny pure blips; a stop on each profile
i = bed(T_FEED, T_DARK, DARK, i0=i, piano=.6, spic=1., cello=.7, bass=.6, violin=.4, heart=.4, kick=.8, sixteenth=True, lev=1.0)
for e in first('scroll'):
    t = e['t']; k = 0
    while t < e['t'] + e['d']: addst(FX, st(glide(.05, 1400 + 90 * (k % 5), 1500 + 90 * (k % 5), tau=.02)), t, .008); t += .065; k += 1
for e in first('stop'): accent(e['t'], [38, 41, 43][e['k'] % 3], .8)

# D · the screen goes dark: the music is cut dead with it, and stays out until his reflection
i = bed(T_DARK, T_REFL + .4, DARK, i0=i, piano=.5, spic=.6, cello=.6, bass=.5, lev=.8)
T_OFF = one('off'); MUTE.append((T_OFF, T_REFL + .15))
addst(FXL, st(glide(.28, 320, 90, tau=.1)), T_OFF, .05); addst(FXL, st(tclick(.6)), T_OFF, .05)

# E · the reflection and the question: one held chord, low, a high violin over it
T_Q1 = T_APP - .1
E(T_REFL + .15, 'contrabass', 38, T_Q1 - T_REFL, .4, 0, .5, attack=.6); E(T_REFL + .15, 'cellos', 50, T_Q1 - T_REFL, .38, -.2, .45, attack=.8)
E(T_REFL + .4, 'violas', 57, T_Q1 - T_REFL - .3, .32, .25, .32, attack=1.); E(T_REFL + 1.2, 'violin', 81, T_Q1 - T_REFL - 1.1, .26, .3, .2, attack=1.2)
roll(T_APP - 1.1, T_APP - .03, 53, .1, .55, .5)

# F · fim.: F major, warm (piano, pizz, strings, a soft kick); the app's marks as clean tones
i = bed(T_APP, T_GTR, MAJOR, piano=1., pizz=.7, cello=.5, bass=.5, violin=.3, kick=.4, lev=.9)
T_FP = one('fimpop'); E(T_FP, 'glockenspiel', 89, 1.2, .45, 0, .34); E(T_FP, 'timpani', 53, 1.2, .5, 0, .45)
for k in range(8): E(T_FP - .3 + k * .035, 'harp', [65, 69, 72, 77, 81, 84, 89, 93][k], .9, .32, -.3 + .08 * k, .3)
for e in first('chip'): addst(FX, st(tthump(150, .15, .04)), e['t'], .03)
for e in first('seal'): E(e['t'], 'marimba', [77, 81, 84, 89][e['k'] % 4], .4, .45, -.3 + .2 * e['k'], .36)
for e in first('swap'):
    for k in range(3): E(e['t'] + k * .05, 'harp', [72, 77, 81][k], .7, .3, .2, .28)
for e in first('check'): E(e['t'], 'marimba', [77, 81, 84][e['k'] % 3], .4, .45, .2, .38); addst(FX, st(tclick(.8)), e['t'], .03)
for e in first('key'): E(e['t'], 'marimba', [81, 84, 86][e['i'] % 3], .2, .4, .3, .34); addst(FX, st(tclick(.7)), e['t'], .03)
for e in first('send'): E(e['t'], 'kalimba', 86, .5, .4, .3, .38)
for e in first('arrive'): E(e['t'], 'glockenspiel', 91, .7, .3, .3, .26); E(e['t'] + .14, 'glockenspiel', 96, .9, .3, .2, .24)

# G · the guitar, at night: sparse (D minor); the first chord is wrong (a harp cluster); then F major, chord by chord, and the score turns with it
gs = [e for e in first('strum')]; T_GOOD = min(e['t'] for e in gs if not e.get('bad'))
i = bed(T_GTR, T_GOOD, MINOR, piano=.4, cello=.4, bass=.35, lev=.7)
for e in gs:
    if e.get('bad'):
        for k, p in enumerate([50, 56, 61, 63, 68]): E(e['t'] + k * .022, 'harp', p, 1.0, .5, -.2 + .1 * k, .42)
    else:
        ch = [[53, 57, 60, 65, 69], [48, 55, 60, 64, 67], [50, 57, 62, 65, 69]][e['k'] % 3]
        for k, p in enumerate(ch): E(e['t'] + k * .02, 'harp', p, 1.2, .5, -.2 + .1 * k, .42)
for e in first('gain'): E(e['t'] + .05, 'glockenspiel', [84, 86, 89][e['k'] % 3], .8, .36, .3, .3)
i = bed(T_GOOD, T_ROAD, MAJOR, piano=.5, pizz=.4, cello=.5, bass=.45, violin=.3, lev=.8)

# H · Harvard: the pulse comes back, in F major and bigger; the lone ones fade on a low pizz; "com quem": a roll and the warm chord
E(T_ROAD, 'harp', 53, .8, .4, 0, .34)
T_WARM = first('warm')[0]
i = bed(T_ROAD, T_MORN, MAJOR, piano=.8, spic=.5, cello=.7, bass=.6, violin=.45, horn=.25, kick=.6, lev=1.0)
for e in first('dim'): E(e['t'], 'contrabass_pizz', [45, 43, 41][e['k'] % 3], .7, .55, 0, .5)
roll(T_WARM['t'] - .9, T_WARM['t'] + .05, 53, .12, .7, .6)
big_hit(T_WARM['t'] + .05, .5, FF, strings=True)
for k, p in enumerate([65, 69, 72, 77]): E(T_WARM['t'] + .05, 'horn', p - 12, 2.5, .45, -.3 + .2 * k, .32, attack=.15)

# I · a year later: morning, gentle (piano, vibraphone); the ghosts are vibraphone notes; "menor": a small falling tone
i = bed(T_MORN, T_OUT, MAJOR, piano=.5, pizz=.3, cello=.4, bass=.4, lev=.75)
for e in first('wake'): E(e['t'], 'vibraphone', 77, 1.2, .32, .2, .3); E(e['t'] + .2, 'vibraphone', 84, 1.2, .3, .3, .28)
for e in first('ghost'): E(e['t'], 'vibraphone', [77, 81, 84, 86, 89][e['k'] % 5], 1.4, .32, -.2 + .1 * e['k'], .3)
for e in first('shrink'):
    addst(FX, st(glide(.5, 700, 300, tau=.35)), e['t'], .02)
    for k in range(4): E(e['t'] + k * .12, 'glockenspiel', [93, 89, 86, 81][k], .6, .3, .2, .24)

# J · the question, then "comenta FIM": tension one last time (D minor), F major from the comment field to the wordmark
T_CF = [e['t'] for e in first('pop') if e['t'] > T_OUT][0]
i = bed(T_OUT, T_CF, MINOR, piano=.6, spic=.4, cello=.6, bass=.5, violin=.3, lev=.9)
i = bed(T_CF, T_END, MAJOR, piano=.8, pizz=.5, cello=.5, bass=.5, violin=.35, lev=.9)
E(T_CF, 'kalimba', 81, .5, .4, .2, .34)

# the wordmark: a harp run as it is written, the last F major chord on its period
T_LG = one('logo')
for k in range(10): E(T_LG + .1 + k * .05, 'harp', [65, 69, 72, 77, 81, 84, 89, 93, 96, 101][k], .8, .34, -.4 + .09 * k, .32)
T_PER = T_END + .74; L_END = DUR - T_PER + .5
for k, p in enumerate([41, 53, 60, 65, 69, 72, 77]): E(T_PER + k * .025, 'harp', p, L_END, .5, -.3 + .1 * k, .5)
for k, p in enumerate([65, 69, 72, 76]): E(T_PER + .02, 'vibraphone', p, L_END, .4, -.2 + .13 * k, .42)
E(T_PER, 'cellos', 53, L_END, .45, -.2, .42, attack=.08); E(T_PER, 'contrabass', 41, L_END, .45, 0, .45, attack=.08)
E(T_PER, 'violins', 81, L_END, .4, .3, .3, attack=.3); E(T_PER, 'horn', 65, L_END, .4, -.1, .3, attack=.3)
E(T_PER, 'timpani', 53, 2.5, .55, 0, .55); addst(FX, st(tthump(80)), T_PER, .1)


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
# scene by scene: the music steps back where it covers the voice (the drive under the phone and the feed, the fim. part, Harvard),
# measured like ferramentas/checagens/checar.py mix (30 ms frames, the frames where he speaks), so every scene ends near VSC dB
VSC = float(os.environ.get('VSC', 7.8))
def scene_gaps(v, b):
    F = int(.03 * SR); n = min(len(v), len(b)) // F; vm, bm = v[:n * F].mean(1), b[:n * F].mean(1)
    ve = np.sqrt((vm.reshape(n, F) ** 2).mean(1)); be = np.sqrt((bm.reshape(n, F) ** 2).mean(1))
    act = 20 * np.log10(ve + 1e-9) > 20 * np.log10(np.percentile(ve, 99)) - 20
    sc = sorted(SC.items(), key=lambda x: x[1]) + [('fim', n * F / SR)]; out = []
    for (sid, t0), (_, t1) in zip(sc, sc[1:]):
        a_, z_ = int(t0 * SR / F), int(t1 * SR / F); m = act[a_:z_]
        g_ = None if m.sum() < 5 else 20 * np.log10(np.sqrt(np.mean(ve[a_:z_][m] ** 2)) + 1e-12) - 20 * np.log10(np.sqrt(np.mean(be[a_:z_][m] ** 2)) + 1e-12)
        out.append((sid, t0, t1, g_))
    return out
lev = np.ones(N); rr = int(.3 * SR)
for sid, t0, t1, g_ in scene_gaps(voice, bus):
    if g_ is None: continue
    db = float(np.clip(g_ - VSC, -14, 5))                 # quieter where the voice is covered; louder (≤ 5 dB) where it has room
    k_ = 10 ** (db / 20); s0, s1 = int(t0 * SR), min(N, int(t1 * SR)); lev[s0:s1] = k_
lev = np.convolve(np.pad(lev, (rr, rr), mode='edge'), np.ones(rr) / rr, 'same')[rr:-rr][:N]   # 0.3 s ramps across the cuts
bus = bus * lev[:, None]
print('voice over music by scene:', ', '.join('%s %.1f' % (sid, g_) for sid, _, _, g_ in scene_gaps(voice, bus) if g_ is not None))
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
