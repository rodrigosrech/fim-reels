"""Sound for «Trampolim» (fim., Criativo 06): Portuguese voice-over + a fast, tense cinematic score + clean hits, all placed from events.json.
NO noise anywhere: no whooshes, hisses, buzzes, sweeps, crackles, snares or cymbals. Every movement is a note; every hit is a sampled
drum (timpani, gran cassa, concert bass drum), a sampled brass/string stab, or a pure tone built here from sines. The gunshot too.
Score: D minor, 120 bpm (0.5 s beats). Tension from the first second; the one big request: an EXPLOSIVE hit on the turn
("Mas o que precisa voltar é você"); a turn to F major for the fim. part; a second explosion, in F major, on "volta por cima".
  hook      a low D drone, cello spiccato in sixteenths, a heartbeat; the shot: a dry drum + a short thump + a tick; the mat sinks:
            a semitone string cluster swells, a low tone bends down, a timpani roll grows; "voltar": the snap (pizz, a rising tone);
            then half a second of near silence; "Mas o que precisa voltar é…": strings and a roll suck everything in;
            the instant "você" ends: the explosion — every drum, low brass and strings, horns and violins on top, the deepest sub boom
  anos      the drive comes in with everything (Dm – B♭ – F – C); each year: a pizz + timpani, a step up
  perdas    the darker drive (Dm – B♭ – Gm – A) with violins; each thing named: glockenspiel + harp; struck: a low pizz
  sofa      the drive in sixteenths, the thumb's flicks; a timpani roll into the fim. part
  fim.      F major (F – C – Dm – B♭), the same tempo, warm: piano, pizz, strings; the app's ticks and checks as clean tones
  virar     back to D minor: a held dark chord; the phone turns (a falling tone) and lands (a thump)
  hoje      the drive again; a harp run as he stands; HOJE: a stab
  fisica    the biggest build: sixteenths, horns; "a vida" presses: an accent on every beat; the force back: a swell and a roll;
            "volta por cima": the second explosion, in F major, and the music stays major to the end
  comenta   F major, light: FIM typed (marimba), sent (kalimba)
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

# --- hook (3D): tension from the first second; the shot; the mat sinks (a swell, a roll); the snap on "voltar";
# near silence for half a second; "Mas o que precisa voltar é…" sucks everything in; on "você": the explosion
T_CUT = one('cut2d'); T_SHOT = one('shot3d'); T_HITM = one('thud3d'); st3 = first('stretch3d')[0]; T_SNAP = one('snap3d')
T_L1E, T_L2 = v1('l01'), v0('l02')
KS = 1.1
E(0, 'contrabass', 38, T_L1E + .1, .55, 0, .8, attack=.2); E(0, 'cellos', 50, T_L1E, .5, -.2, .6, attack=.3)
t = .12; k = 0                                       # the drive: spiccato sixteenths on D, growing, until the snap
while t < T_SNAP - .02:
    u = t / T_SNAP; E(t, 'cellos_spic', 50 + (7 if k % 4 == 3 else 0), BEAT / 4, (.34 + .2 * u) * (1.25 if k % 4 == 0 else 1), -.25, .5); t += BEAT / 4; k += 1
for b in range(0, int(T_SNAP / (2 * BEAT)) + 1):    # the heartbeat
    if b * 2 * BEAT + .22 < T_SNAP - .05: E(b * 2 * BEAT + .02, 'gran_cassa', 'hit', 1.0, .5, 0, .75); E(b * 2 * BEAT + .22, 'gran_cassa', 'hit', .8, .33, 0, .55)
# the shot: no noise — a dry drum, a short low thump and a hard wooden tick
E(T_SHOT, 'gran_cassa', 'hit', 1.2, .85, 0, .8); E(T_SHOT, 'timpani', 50, .8, .7, 0, .5)
addst(FX, st(tthump(95, .22, .035)), T_SHOT, .16); addst(FX, st(tclick(.5)), T_SHOT, .07)
# the bullet meets the mat: a deep thump; the mat sinks: the strings swell in a semitone cluster, a low tone bends down, a roll grows
addst(FX, st(tthump(58, .6, .14)), T_HITM, .2); E(T_HITM, 'contrabass_pizz', 38, .8, .85, 0, .7)
E(T_HITM, 'violins_trem', 74, T_SNAP - T_HITM, .5, .3, .26, attack=T_SNAP - T_HITM - .2); E(T_HITM, 'violins_trem', 75, T_SNAP - T_HITM, .48, -.3, .23, attack=T_SNAP - T_HITM - .2)
E(T_HITM + .3, 'violas', 62, T_SNAP - T_HITM - .3, .45, .1, .3, attack=1.2)
addst(FX, st(glide(st3['d'] + .3, 190, 120, vib=.015, vrate=7)), st3['t'], .03)
roll(T_HITM + .4, T_SNAP, 50, .12, .8, .65)
# "voltar": the mat snaps back — a pizz and a clean rising tone
E(T_SNAP, 'contrabass_pizz', 38, .6, .9, 0, .7); E(T_SNAP, 'timpani', 50, 1.0, .75, 0, .6); addst(FX, st(glide(.32, 150, 420, tau=.25)), T_SNAP, .06)
# half a second of near silence (only the low D hums on), then the suck-in: a string crescendo and a timpani roll into the hit
E(T_L1E + .05, 'contrabass', 38, T_CUT - T_L1E, .3, 0, .38, attack=.05)
E(T_L2 - .05, 'violins_trem', 74, T_CUT - T_L2 + .08, .62, .3, .34, attack=T_CUT - T_L2); E(T_L2 - .05, 'violins_trem', 81, T_CUT - T_L2 + .08, .6, -.3, .3, attack=T_CUT - T_L2)
E(T_L2 - .05, 'cellos', 50, T_CUT - T_L2 + .08, .55, -.2, .42, attack=T_CUT - T_L2)
roll(T_L2 + .25, T_CUT - .02, 38, .1, .7, .6)
addst(FX, st(glide(T_CUT - T_L2 - .2, 90, 240)), T_L2 + .2, .02)      # a low tone rising under the words (pure sine)
KS = 1.0
# as "você" ends: THE EXPLOSION — every drum, low brass and low strings on D minor at once, a second gran cassa, high strings and horns
# on top for bite, and the deepest sub boom of the film. Still no noise: no cymbal, no crash, no whoosh.
# (the line itself is said clean over the near silence and the swell; the hit lands the instant "você" ends, and its ring is kept short
# so that the next line, 0.8 s later, is not covered)
k_ = 1.3; root_, ch_ = DM
for inst, p, d, v, pan, gn in [('gran_cassa', 'hit', 1.3, 1.0, -.3, 1.0), ('gran_cassa', 'hit', 1.3, .95, .3, .9), ('bass_drum', None, 1.3, 1.0, 0, .95),
                               ('timpani', 38, 1.1, 1.0, 0, 1.0), ('timpani', 50, 1.0, .9, -.2, .9), ('timpani', 57, .9, .8, .2, .7)]:
    E(T_CUT + (.012 if pan > 0 and inst == 'gran_cassa' else 0), inst, p, d, v, pan, gn * k_)
for inst, p, pan, gn in [('tuba_stac', 38, 0, .75), ('trombone_stac', 50, -.25, .65), ('trombone_stac', 57, .25, .55), ('horn_stac', 62, -.35, .55),
                         ('horn_stac', 65, .35, .5), ('horn_stac', 69, 0, .45), ('cellos_spic', 50, -.25, .6), ('contrabass_pizz', 38, 0, .7)]:
    E(T_CUT, inst, p, .5, .95, pan, gn * k_)
for p, pan in ((38, 0), (50, -.2)): E(T_CUT, 'contrabass' if p == 38 else 'cellos', p, 1.0, .85, pan, .65 * k_, attack=.01, release=.4)
for p, pan in ((74, .3), (77, -.3), (81, .1)): E(T_CUT, 'violins', p, .9, .8, pan, .32 * k_, attack=.01, release=.35)
addst(FX, st(tboom(1.1, 48) * np.exp(-tt_(1.1) / .32)[:len(tboom(1.1, 48))]), T_CUT, .5)     # the deepest sub boom of the film, short
# the hit rings out; a low drone holds until the drive
T_L3 = SC['anos']
E(T_CUT + .4, 'contrabass', 38, T_L3 - T_CUT, .38, 0, .45, attack=.6); E(T_CUT + .5, 'cellos', 50, T_L3 - T_CUT - .3, .36, -.2, .38, attack=.6)

# --- anos: the drive comes in with everything (Dm – B♭ – F – C); every year flips on a pizz + timpani, a step up each time
i = bed(T_L3, SC['perdas'], MINOR, piano=1, spic=.8, cello=.9, bass=.9, heart=.9, kick=1, vel=.95, lev=.78)
for e in first('year'):
    p = [38, 41, 43, 45, 46, 48][e['k'] % 6]; accent(e['t'], p, .5); E(e['t'], 'glockenspiel', p + 48, .6, .32, .2, .2)

# --- perdas: the darker, emotional drive (Dm – B♭ – Gm – A) with violins; each thing named: a soft glockenspiel; struck: a low pizz
i = bed(SC['perdas'], SC['sofa'], DARK, i0=0, piano=.9, spic=.9, cello=1, bass=1, viola=.8, violin=.65, heart=.9, kick=.9, vel=.95, lev=.72)
for e in first('item'): E(e['t'], 'glockenspiel', [86, 84, 81, 79][e['i'] % 4], 1.0, .4, .1, .3); E(e['t'], 'harp', [74, 72, 69, 67][e['i'] % 4], 1.0, .4, -.2, .32)
for e in [e for e in first('strike') if e['t'] < SC['sofa']]: E(e['t'], 'contrabass_pizz', 38, .5, .7, 0, .55); addst(FX, st(tclick(.45)), e['t'], .04)
for e in first('count'): addst(FX, st(tclick(.8)), e['t'], .035)

# --- sofa: the drive, the thumb's flicks; a roll into the fim. part
T_T = SC['tabs']
i = bed(SC['sofa'], T_T, DARK, i0=i, piano=1, spic=1, cello=1, bass=1, viola=.8, violin=.6, heart=.9, kick=1, sixteenth=True, vel=1, lev=.62)
for e in first('flick'): addst(FX, st(tclick(.95 + .04 * (e['k'] % 3))), e['t'], .016)
pops(SC['sofa'], T_T)
roll(T_T - .9, T_T, 53, .15, .75, .6)

# --- fim.: F major (F – C – Dm – B♭), the same tempo, warm: piano, pizz, strings; the app's ticks and checks as clean tones
E(T_T, 'timpani', 53, 2.0, .65, 0, .55); E(T_T, 'gran_cassa', 'hit', 2.0, .5, 0, .45)
for p, pan in ((65, -.3), (69, .3), (72, .1)): E(T_T, 'horn', p - 12, 2.0, .5, pan, .3, attack=.05)
E(T_T, 'glockenspiel', 89, 1.4, .45, .2, .3)
i = bed(T_T, SC['app'], MAJOR, piano=.75, cello=.8, bass=.8, viola=.6, pizz=.8, kick=.4, vel=.8, lev=1.2)
i = bed(SC['app'], SC['cta'], MAJOR, i0=i, piano=.75, cello=.8, bass=.8, viola=.55, violin=.45, pizz=.8, kick=.5, vel=.8, lev=1.1)
bed(SC['cta'], SC['virar'], MAJOR, i0=i, piano=.8, cello=.85, bass=.85, viola=.7, violin=.55, pizz=.85, heart=.5, kick=.5, vel=.85, lev=.95)
E(one('fimpop'), 'glockenspiel', 89, 1.2, .45, 0, .34); E(one('fimpop'), 'timpani', 53, 1.2, .5, 0, .45)
for e in first('strike'):
    if e['t'] > T_T: addst(FX, st(tclick(.45)), e['t'], .05)
for k, e in enumerate(first('pluck')): E(e['t'], 'harp', [77, 81, 84, 89][k % 4], .9, .4, -.3 + .2 * k, .38)
for k, e in enumerate(first('check')): E(e['t'], 'marimba', [77, 81, 84][k % 3], .4, .45, .2, .38); addst(FX, st(tclick(.8)), e['t'], .03)
for e in first('drop'): addst(FX, st(tthump(95, .25)), e['t'] + e.get('d', 0), .06)
for k, e in enumerate([e for e in first('key') if e['t'] < SC['virar']]): E(e['t'], 'marimba', [81, 84, 86][k % 3], .2, .4, .3, .34); addst(FX, st(tclick(.7)), e['t'], .03)
E(first('send')[0]['t'], 'kalimba', 86, .5, .4, .3, .38)
pl = first('plane')[0]
for k, p in enumerate([77, 81, 84, 89]): E(pl['t'] + k * pl['d'] / 4, 'kalimba', p, .7, .4, -.3 + .2 * k, .38)
E(one('like'), 'glockenspiel', 91, .7, .3, .3, .26); E(one('arrive'), 'glockenspiel', 96, .9, .3, .2, .24)
P1 = one('period', 0); addst(FX, st(tthump(80)), P1, .1); E(P1, 'glockenspiel', 89, 1.0, .35, 0, .3)
pops(T_T, SC['virar'], .035)

# --- virar: back to D minor — "Mas não deixa isso continuar": a held dark chord; the phone turns (a falling tone) and lands (a thump)
T_V, T_H = SC['virar'], SC['hoje']
E(T_V, 'violins', 74, T_H - T_V, .45, .3, .3, attack=.15); E(T_V, 'violas', 65, T_H - T_V, .45, -.2, .32, attack=.15)
E(T_V, 'cellos', 50, T_H - T_V, .5, -.2, .42, attack=.15); E(T_V, 'contrabass', 38, T_H - T_V, .45, 0, .45, attack=.15)
accent(T_V, 38, .8)
tu = first('turn')[0]; addst(FX, st(glide(tu['d'], 520, 260, tau=.3)), tu['t'], .03); T_TH = one('thud'); addst(FX, st(tthump(70, .3, .07)), T_TH, .12); accent(T_TH, 38, .6)

# --- hoje: he gets up — the drive again, a harp run up as he stands; HOJE: a stab
i = bed(T_H, SC['fisica'], MINOR, piano=.95, spic=.9, cello=.9, bass=.9, pizz=.6, heart=.8, kick=.9, vel=.9, lev=.85)
s_ = first('stand')[0]
for k, p in enumerate([62, 65, 69, 72, 74, 77, 81, 86]): E(s_['t'] + k * s_['d'] / 8, 'harp', p, .6, .34, -.4 + .1 * k, .3)
T_HJ = first('hit')[0]['t']; stab(T_HJ, 38, .85)

# --- fisica: the biggest build — sixteenths, horns, heavy accents while "a vida" presses him down; the force back: a swell and a roll;
# on "volta por cima": the second explosion, in F major, and the music opens up major to the end
T_F = SC['fisica']; pu = first('push')[0]; pr = first('press')[0]; ri = first('rise')[0]; T_LA = one('launch')
i = bed(T_F, T_LA - .02, DARK, piano=1, spic=1, cello=1, bass=1, viola=.9, violin=.7, horn=.5, heart=1, kick=1, sixteenth=True, vel=1, lev=.55)
addst(FX, st(glide(pu['d'], 300, 140, vib=.01, vrate=6)), pu['t'], .025)
b = pr['t']
while b < pr['t'] + pr['d'] - .1: accent(b, 38, .75); b += BEAT
E(ri['t'], 'violins_trem', 74, ri['d'] + .05, .6, .3, .34, attack=ri['d']); E(ri['t'], 'violins_trem', 81, ri['d'] + .05, .58, -.3, .3, attack=ri['d'])
E(ri['t'], 'horn', 62, ri['d'] + .05, .55, -.1, .34, attack=ri['d'] * .8)
roll(ri['t'] + .1, T_LA - .02, 41, .12, .8, .62)
addst(FX, st(glide(ri['d'], 120, 330)), ri['t'], .018)
big_hit(T_LA, 1.15, FF)
for p, pan in ((65, -.35), (69, .35), (72, 0)): E(T_LA, 'horn', p, 1.6, .85, pan, .45, attack=.02)
for p, pan in ((77, .3), (81, -.3), (84, .1)): E(T_LA, 'violins', p, 2.0, .7, pan, .3, attack=.02)
addst(FX, st(glide(.7, 220, 880, tau=.5)), T_LA + .05, .03)              # him, thrown up: a clean tone rising
T_CO = SC['comenta']
bed(T_LA + .6, T_CO, MAJOR, piano=.8, cello=.8, bass=.8, viola=.6, violin=.5, pizz=.7, kick=.5, vel=.85, lev=1.0)

# --- comenta: F major, light — FIM typed (marimba), sent (kalimba), the field closes (a soft falling tone)
bed(T_CO, SC['logo'], MAJOR, i0=2, piano=.7, cello=.7, bass=.7, viola=.5, pizz=.7, vel=.8, lev=.95)
for k, e in enumerate([e for e in first('key') if e['t'] > SC['virar']]): E(e['t'], 'marimba', [81, 84, 86][k % 3], .2, .45, .3, .36); addst(FX, st(tclick(.7)), e['t'], .035)
E(first('send')[-1]['t'], 'kalimba', 89, .5, .45, .3, .4)
sh_ = first('shut')[0]; addst(FX, st(glide(sh_['d'], 700, 330, tau=.25)), sh_['t'], .025)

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
T_FI0, T_FI1 = v0('l07') + 2.5, v1('l07') + .05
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
# the score steps back a few dB under the key words: "O Direct", "Só sai o feed infinito"
dipf = np.ones(N); r = int(.08 * SR)
for a_, b_, db in [(v0('l07') - .05, v0('l07') + .5, -3), (T_FI0, T_FI1, -4)]:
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
