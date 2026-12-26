"""Sound for «Promessa quebrada» (fim., Criativo 08): his voice (Charon) over a documentary score + clean hits, placed from events.json.
NO noise anywhere: no whooshes, hisses, crackles, projector rattle, snares or cymbals. Every movement is a note; every hit is a sampled
drum (timpani, gran cassa, concert bass drum), a sampled brass/string stab, or a pure tone built here from sines (the film cuts: a tick).
Score: 116 bpm. D minor for the argument; F major only for what was promised (the old prom, the promise) and for the fim. part.
  open       piano and low strings, quiet; a zero over each friend: a low marimba and pizz note each, falling; "Ninguém": a low accent
  lab        cold: one high violin over the piano; every press of the lever a wooden marimba knock
  plenty     the drive starts (spiccato, heartbeat); the headline lands on a brass stab; the map: a harp run, a glockenspiel note per region
  the prom   a swing in F major (walking pizz, vibraphone and piano on the off-beats): the past, dancing
  the club   cut dead; a muffled pulse (a pure low kick) under a held chord; the phones: clean beeps; the 49%: a stab; the boy: a wrong
             harp cluster; the views: a rising violin tremolo; "Tudo é vigiado": the big hit
  why        the drive, bigger; the four words: four accents, the last one a stab
  dating     1949: soft (vibraphone, harp, pizz); the app: the drive and its swipes (short high tones); the headline: a stab
  sold       a stab on each stamp; the ads: sixteenths and a clean kick
  the west   a gallop on the timpani under low brass and spiccato; the explosion: a drum hit and a sub
  family     piano and cellos, melancholy; the table today: almost nothing; the train runs loose: the drive back and a roll
  promise    F major, an anthem: strings, horns, the four words rising on glockenspiel and timpani; "E cadê isso?": the whole score winds
             down like a stopped tape (a pitch fall, tonal) and stops; a second of silence under his voice
  broken     one low held chord, a high violin; the crack: a glass-like bell (sines)
  fim.       F major, warm (piano, pizz, strings); the app's marks as clean tones; the wordmark on a harp run and the last chord
Voice: compressed, ≈7 dB above the music bed (median over the windows where he speaks), scene by scene; the music dips 300 Hz–4 kHz
under each line. −14 LUFS is set by tools/master.sh. build.sh runs it; by hand: $PY mix.py (LIB set by ferramentas/caminhos.sh) → out/mix.wav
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

MUTE = []                                            # stretches where the music is cut dead: (t0, t1)
STOPS = []                                           # tape stops: (t0, d) — the music winds down to nothing over d seconds

# ================= «Promessa quebrada»: the score =================
T_END = one('black')
def evs(typ, a=0., b=1e9): return [e for e in first(typ) if a <= e['t'] < b]
for e in first('cut'):                               # the film cuts: a small tick and a low touch (a projector's gate, as tones)
    addst(FX, st(tclick(.55)), e['t'], .022); addst(FX, st(tthump(120, .12, .03)), e['t'], .02)

# A · the interviewee and his friends; the babies (D minor, quiet)
i = bed(0.05, SC['lab'], MINOR, piano=.45, cello=.5, bass=.45, lev=.75)
E(0.05, 'cellos', 50, 3.0, .35, -.2, .35, attack=1.2)
for e in evs('reveal'):
    for k in range(6): E(e['t'] + k * .06, 'harp', [86, 81, 77, 74, 69, 65][k], .8, .26, .3 - .1 * k, .26)
for e in evs('tag', 0, SC['lab']):
    k = e.get('k', 0); E(e['t'], 'marimba', [62, 60, 58, 57, 55][k % 5], .6, .5, -.3 + .15 * k, .42); E(e['t'], 'contrabass_pizz', [50, 48, 46, 45, 43][k % 5], .6, .55, 0, .42)
for e in evs('low'): accent(e['t'], 38, .7); E(e['t'], 'cellos', 38 + 12, 1.6, .45, 0, .4, attack=.05)

# B · the lab: cold (a high violin over a thin piano); the lever: wooden knocks
i = bed(SC['lab'], SC['plenty'], MINOR, i0=i, piano=.6, cello=.6, bass=.5, viola=.4, lev=.9)
E(SC['lab'] + .1, 'violin', 86, SC['plenty'] - SC['lab'], .4, .3, .34, attack=.5)
for e in evs('lever'): E(e['t'], 'marimba', 45, .3, .55, -.1, .4); addst(FX, st(tclick(.4)), e['t'], .03)

# C · plenty, the headline, the map: the drive starts
i = bed(SC['plenty'], SC['prom46'], DARK, piano=.6, spic=.7, cello=.65, bass=.55, heart=.4, lev=.95)
T_C1 = evs('card')[0]['t']; stab(T_C1, 38, .6)
for e in evs('map'):
    for k in range(8): E(e['t'] + k * .04, 'harp', [62, 65, 69, 74, 77, 81, 86, 89][k], .7, .3, -.3 + .08 * k, .28)
for e in evs('region'): E(e['t'], 'glockenspiel', [81, 84, 88][e['k'] % 3], 1.0, .4, -.2 + .2 * e['k'], .34)
for e in evs('num'): accent(e['t'], 38, .8)
for e in evs('tag', SC['plenty'], SC['prom46']): E(e['t'], 'marimba', 50, .6, .55, .2, .45); E(e['t'], 'contrabass_pizz', 38, .6, .6, 0, .45)

# D · the prom, 1946 and 1961: a swing in F major (walking pizz; vibraphone and piano on the off-beats)
SW = .62                                             # the swing: the off-beat eighth lands at 62 % of the beat
WALK = [41, 45, 48, 50, 46, 50, 53, 55, 41, 45, 48, 51]
CH_SW = [[65, 69, 72, 74], [65, 70, 74, 77], [65, 69, 72, 75]]
t = SC['prom46']; k = 0
while t < SC['club'] - .05:
    E(t, 'contrabass_pizz', WALK[k % len(WALK)], BEAT, .6, 0, .55)
    if k % 2 == 1:
        for j, p in enumerate(CH_SW[(k // 4) % 3]): E(t + j * .008, 'vibraphone', p, BEAT * .8, .34, -.2 + .13 * j, .26)
    if t + SW * BEAT < SC['club'] - .05: E(t + SW * BEAT, 'upright', CH_SW[(k // 4) % 3][k % 3], BEAT * .4, .36, .2, .3)
    t += BEAT; k += 1
E(SC['prom46'], 'harp', 53, .8, .4, 0, .3)
MUTE.append((SC['club'], SC['club'] + .32))           # cut dead into the club

# E · the club: a muffled pulse under a held chord; phones up; the boy; everything watched
T_REC = evs('rec')[0]['t']; T_TOW = one('tower'); T_WHY = SC['why']
t = SC['club'] + .32
while t < T_TOW - .05: addst(FX, st(tthump(52, .32, .07)), t, .09); t += BEAT
for p, inst, gn in [(38, 'contrabass', .45), (50, 'cellos', .4), (53, 'violas', .3)]: E(SC['club'] + .32, inst, p, T_REC - SC['club'], .38, 0, gn, attack=.5)
i = bed(T_REC, T_TOW, DARK, piano=.4, spic=.75, cello=.6, bass=.5, violin=.3, heart=.3, lev=.9)
for e in evs('rec'):
    for j in range(2): addst(FX, st(glide(.09, 1760, 1760, tau=.05, h2=.05)), e['t'] + j * .16, .014)
T_C2 = evs('card')[1]['t']; stab(T_C2, 41, .5)
for e in evs('turn'):
    for j, p in enumerate([50, 56, 61, 63, 68]): E(e['t'] + j * .022, 'harp', p, 1.0, .5, -.2 + .1 * j, .4)
for e in evs('counter'):
    n_ = 10
    for j in range(n_): E(e['t'] + j * e['d'] / n_, 'violins_trem', 62 + j, e['d'] / n_ + .25, .3 + .35 * j / n_, .3, .26 + .16 * j / n_, attack=.05)
    addst(FX, st(glide(e['d'], 220, 660, h2=.08)), e['t'], .016)
roll(T_TOW - 1.0, T_TOW - .02, 50, .12, .75, .65)
big_hit(T_TOW, .75, DM)
E(T_TOW + .4, 'cellos', 50, T_WHY - T_TOW, .38, -.2, .38, attack=.6); E(T_TOW + .4, 'contrabass', 38, T_WHY - T_TOW, .38, 0, .42, attack=.6)

# F · why: the drive, bigger; four words, four accents (the last a stab)
i = bed(T_WHY, SC['call'], DARK, piano=.6, spic=.85, cello=.7, bass=.6, violin=.35, heart=.5, kick=.5, lev=1.0)
for e in evs('word', T_WHY, SC['call']):
    if e['k'] < 3: accent(e['t'], [38, 41, 43][e['k']], .75)
    else: stab(e['t'], 38, .7)

# G · dating, 1949–1950: soft; then the app: the drive and its swipes; the headline
i = bed(SC['call'], SC['app'], MINOR, piano=.6, pizz=.5, spic=.3, cello=.55, bass=.5, viola=.3, lev=.9)
for k in range(6): E(SC['call'] + .05 + k * BEAT, 'vibraphone', [74, 77, 81, 77, 74, 69][k], BEAT * 1.4, .3, .2, .24)
i = bed(SC['app'], SC['sold'], DARK, piano=.55, spic=.8, cello=.6, bass=.55, heart=.35, kick=.6, lev=.95)
t = SC['app'] + .55
while t < SC['sold'] - .1: addst(FX, st(glide(.08, 1300, 1900, tau=.04, h2=.05)), t, .009); t += .62
T_C3 = evs('card')[2]['t']; stab(T_C3, 41, .6)
for e in evs('phone'): E(e['t'], 'kalimba', 81, .5, .35, .3, .3)

# H · sold: a stab on each stamp (the cards: a soft harp); the ads: sixteenths and a clean kick
i = bed(SC['sold'], SC['ads'], DARK, piano=.5, spic=.6, cello=.6, bass=.55, heart=.5, lev=.9)
for e in evs('paper'):
    for j in range(3): E(e['t'] + j * .04, 'harp', [62, 69, 74][j], .6, .28, .2, .24)
for e in evs('stamp'): stab(e['t'], [38, 34][e.get('k', 0) % 2], .8)
i = bed(SC['ads'], SC['west0'], DARK, piano=.55, spic=1., cello=.65, bass=.6, violin=.35, kick=.8, sixteenth=True, lev=.95)

# I · the wild west, 1903: a gallop on the timpani under low brass and spiccato; the explosion
T_FAM = SC['family']
i = bed(SC['west0'], T_FAM, DARK, piano=.35, spic=.8, cello=.65, bass=.55, horn=.3, lev=.95)
t = SC['west0']; k = 0
while t < T_FAM - .1:
    root = DARK[(k // 4) % 4][0]
    for off, v in ((0, .5), (.5, .32), (.75, .34)):
        if t + off * BEAT < T_FAM - .1: E(t + off * BEAT, 'timpani', root + 12, .4, v, -.1 if off else .1, .5)
    if k % 2 == 0: E(t, 'tuba_stac', root, .4, .5, 0, .32); E(t, 'trombone_stac', root + 12, .4, .45, -.2, .26)
    t += BEAT; k += 1
T_BOOM = SC['west2'] + .6; E(T_BOOM, 'gran_cassa', 'hit', 2.0, .8, 0, .8); E(T_BOOM, 'timpani', 50, 1.6, .8, 0, .7); SUBS.append((T_BOOM, .5))

# J · the family, 1950: piano and cellos, melancholy; the table today: almost nothing; the train runs loose: the drive back, a roll
i = bed(T_FAM, SC['today'], MINOR, piano=.6, cello=.6, bass=.45, violin=.3, lev=.8)
E(SC['today'], 'violin', 81, SC['loose'] - SC['today'] + .3, .4, .3, .34, attack=.3); E(SC['today'], 'contrabass', 38, SC['loose'] - SC['today'] + .3, .5, 0, .6, attack=.2)
E(SC['today'], 'cellos', 50, SC['loose'] - SC['today'] + .3, .45, -.2, .5, attack=.2); E(SC['today'], 'violas', 53, SC['loose'] - SC['today'] + .3, .4, .25, .4, attack=.2)
i = bed(SC['loose'], SC['promise'], DARK, piano=.55, spic=.9, cello=.7, bass=.6, heart=.5, lev=1.0)
roll(SC['promise'] - 1.1, SC['promise'] - .03, 53, .12, .7, .6)

# K · the promise: F major, an anthem; the four words rising; "E cadê isso?": the tape stops
T_ROLL = one('roll'); T_BRK = SC['broken']
i = bed(SC['promise'], T_ROLL + .9, MAJOR, piano=.8, spic=.5, cello=.7, bass=.6, violin=.5, horn=.35, kick=.5, lev=1.0)
E(SC['promise'], 'harp', 53, .8, .4, 0, .34)
for e in evs('word', SC['promise'], T_BRK):
    k = e['k']; E(e['t'], 'glockenspiel', [77, 81, 84, 89][k], 1.0, .42, -.2 + .13 * k, .34); E(e['t'], 'timpani', [41, 45, 48, 53][k] + 12, 1.0, .6, 0, .55)
STOPS.append((T_ROLL, .8)); MUTE.append((T_ROLL + .8, T_BRK + .05))

# L · broken: one low chord, a high violin; the crack: a glass-like bell
E(T_BRK + .05, 'contrabass', 38, SC['fim'] - T_BRK, .55, 0, .7, attack=.3); E(T_BRK + .05, 'cellos', 50, SC['fim'] - T_BRK, .5, -.2, .6, attack=.4)
E(T_BRK + .2, 'violas', 53, SC['fim'] - T_BRK - .1, .45, .25, .5, attack=.5); E(T_BRK + .4, 'violin', 81, SC['fim'] - T_BRK - .3, .4, .3, .36, attack=.5)
for k in range(int((SC['fim'] - T_BRK) / BEAT)): E(T_BRK + .05 + k * BEAT, 'upright', [62, 65, 69, 65][k % 4], BEAT * 1.5, .4, -.1, .4)
for e in evs('crack'): addst(FXL, st(tbell(1650, .9)), e['t'], .03); addst(FXL, st(tbell(2210, .7)), e['t'] + .03, .02); addst(FXL, st(tclick(1.2)), e['t'], .03)
roll(SC['fim'] - .9, SC['fim'] - .03, 53, .1, .55, .5)

# M · fim.: F major, warm; the app's marks as clean tones
i = bed(SC['fim'], T_END, MAJOR, piano=1., pizz=.7, cello=.5, bass=.5, violin=.3, kick=.4, lev=.9)
T_FP = one('fimpop'); E(T_FP, 'glockenspiel', 89, 1.2, .45, 0, .34); E(T_FP, 'timpani', 53, 1.2, .5, 0, .45)
for k in range(8): E(T_FP - .3 + k * .035, 'harp', [65, 69, 72, 77, 81, 84, 89, 93][k], .9, .32, -.3 + .08 * k, .3)
for e in first('chip'): addst(FX, st(tthump(150, .15, .04)), e['t'], .03)
for e in first('strike'): addst(FX, st(glide(.22, 900, 420, tau=.12)), e['t'], .022); addst(FX, st(tclick(.45)), e['t'], .035)
for e in first('seal'): E(e['t'], 'marimba', [77, 81, 84, 89][e['k'] % 4], .4, .45, -.3 + .2 * e['k'], .36)
for e in first('swap'):
    for k in range(3): E(e['t'] + k * .05, 'harp', [72, 77, 81][k], .7, .3, .2, .28)
for e in first('check'): E(e['t'], 'marimba', [77, 81, 84][e['k'] % 3], .4, .45, .2, .38); addst(FX, st(tclick(.8)), e['t'], .03)
for e in first('drop'): addst(FX, st(glide(e.get('d', .6), 520, 260, tau=.3, h2=.05)), e['t'], .014)
for e in first('key'): E(e['t'], 'marimba', [81, 84, 86][e['i'] % 3], .2, .4, .3, .34); addst(FX, st(tclick(.7)), e['t'], .03)
for e in first('send'): E(e['t'], 'kalimba', 86, .5, .4, .3, .38)
for e in first('arrive'): E(e['t'], 'glockenspiel', 91, .7, .3, .3, .26); E(e['t'] + .14, 'glockenspiel', 96, .9, .3, .2, .24)

# N · the wordmark: a harp run as it is written, the last F major chord on its period
T_LG = one('logo')
for k in range(10): E(T_LG + .1 + k * .05, 'harp', [65, 69, 72, 77, 81, 84, 89, 93, 96, 101][k], .8, .34, -.4 + .09 * k, .32)
T_PER = T_END + .74; L_END = DUR - T_PER + .5
for k, p in enumerate([41, 53, 60, 65, 69, 72, 77]): E(T_PER + k * .025, 'harp', p, L_END, .5, -.3 + .1 * k, .5)
for k, p in enumerate([65, 69, 72, 76]): E(T_PER + .02, 'vibraphone', p, L_END, .4, -.2 + .13 * k, .42)
E(T_PER, 'cellos', 53, L_END, .45, -.2, .42, attack=.08); E(T_PER, 'contrabass', 41, L_END, .45, 0, .45, attack=.08)
E(T_PER, 'violins', 81, L_END, .4, .3, .3, attack=.3); E(T_PER, 'horn', 65, L_END, .4, -.1, .3, attack=.3)
E(T_PER, 'timpani', 53, 2.5, .55, 0, .55); addst(FX, st(tthump(80)), T_PER, .1)

def tape_stop(x, t0, d):
    """the stretch [t0, t0+d] played by a tape slowing to a halt: every pitch falls with it (tonal, no noise)"""
    s, n = int(round(t0 * SR)), int(round(d * SR)); src = x[s:s + n].copy()
    sp = (1 - np.linspace(0, 1, n)) ** 1.4; pos = np.cumsum(sp); pos = pos / pos[-1] * (n * .55)
    out = np.stack([np.interp(pos, np.arange(n), src[:, c]) for c in range(x.shape[1])], 1) * ((1 - np.linspace(0, 1, n)) ** .6)[:, None]
    x[s:s + n] = out

S.seed(5)
music = S.render(ev, dur=DUR + 4, master=False)[:N]
if len(music) < N: music = np.concatenate([music, np.zeros((N - len(music), 2), np.float32)])
music = S.room(music, size=.5, mix=.22)
for t_, d_ in STOPS: tape_stop(music, t_, d_)
for t, k in SUBS: addst(FX, st(tboom(1.6)), t, .34 * k)
# the cuts: the music (and its room) stops dead into the club and after the tape stop
gate = np.ones(N)
for a, b in MUTE:
    s, e = int(a * SR), int(b * SR); f = int(.025 * SR)
    gate[s:e] = 0; gate[s:s + f] = np.linspace(1, 0, f); gate[max(s, e - f):e] = np.linspace(0, 1, e - max(s, e - f))
music = music * gate[:, None]
for t_, d_ in STOPS: tape_stop(FX, t_, d_)
FX = FX * gate[:, None] + FXL                         # the foley and the subs stop too; the crack stays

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
# scene by scene: the music steps back where it covers the voice (the drive, the gallop, the anthem, the fim. part),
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
