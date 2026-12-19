"""Sound for "O tubo" (fim.): Portuguese voice-over + a tense cinematic score + clean hits, all placed from events.json.
NO noise anywhere: no whooshes, hisses, buzzes, sweeps, crackles, cymbals or room tone. Every movement is a note; every hit is a sampled
drum (timpani, gran cassa, concert bass drum), a sampled brass/string stab, or a pure tone built here from sines.
Score: C minor, 84 bpm (0.714 s beats). Tension from the first second, then a turn to E-flat major at "2027".
  hook      a low drone, a clock that ticks faster, a heartbeat on the gran cassa; the shot (a deep boom); the bullet in the tube: a pure
            whistle going round the stereo field over a string-tremolo cluster that swells; "ela volta": a timpani roll; the graze: a metal
            ping; the cut to 2D: the loudest moment (gran cassa + bass drum + two timpani + tuba, trombones, horns, low strings, a sub boom)
  after     the hit rings out; a low drone; the bullet's two tinks
  know      the motif starts: upright piano in eighths (Cm – Ab – Eb – Bb), low strings, the heartbeat
  list      it builds: cello spiccato eighths, then violins, then horns; every "você …" punchline gets a timpani + pizz accent
  shots     three shots: three heavy hits; a whistle loops into the tube for each
  psych     a breath: piano alone, a clock
  half      strings again, darker (Fm); a low brass hold on "nunca agiu"
  circle    the build: piano and spiccato in sixteenths, a gran cassa roll, the strings climbing one step per year
  back      the last ramp (timpani roll, whistles coming out) into the biggest hit; then a breath on "eu podia ter" (a high violin, one piano note)
  fired     intimate: piano chords, cellos; one vibraphone note when the gun lights up
  stop      the gun falls (a metal ping); the strings rise; "2027" lands on E-flat major (timpani, horns, glockenspiel)
  fim.      a warm pulse in E-flat (Eb – Bb – Cm – Ab): piano, pizz, strings; the app's ticks and checks as clean tones
  logo      a harp run goes round the loop; the dot lands on the last E-flat chord
Voice: compressed, ≈7 dB above the music bed (median over the windows where he speaks; the music is meant to be present, the hits louder); the music dips 300 Hz–4 kHz under each line.
−14 LUFS is set by mux.sh. Run from the library root: .venv/bin/python films/fim-tubo/mix.py  → films/fim-tubo/out/mix.wav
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
BEAT = 60 / 84
BAR = 4 * BEAT


# ---------------- clean hits: sines only ----------------
def tt_(d): return np.arange(int(round(d * SR))) / SR
def fade_in(x, n=48): x = x.copy(); x[:n] *= np.linspace(0, 1, n); return x
def fade_out(x, n=480): x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x
def norm(x): return x / (np.abs(x).max() + 1e-9)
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
def whistle(d, f0, f1, laps=0., a0=.4, a1=1., pan0=0.):
    """the bullet in the tube: a pure tone gliding f0→f1, going round the stereo field `laps` times (louder when it passes in front). Returns (N,2)"""
    t = tt_(d); u = t / d
    f = f0 * (f1 / f0) ** u
    ph = 2 * np.pi * np.cumsum(f) / SR
    lapph = 2 * np.pi * (laps * u) + pan0
    amp = (a0 + (a1 - a0) * u) * (.75 + .25 * np.cos(lapph))
    x = np.sin(ph) + .18 * np.sin(2 * ph)
    x = x * amp; x[:480] *= np.linspace(0, 1, 480); x[-960:] *= np.linspace(1, 0, 960)
    pan = .75 * np.sin(lapph)
    return np.stack([x * np.sqrt(.5 * (1 - pan)), x * np.sqrt(.5 * (1 + pan))], 1)
def addst(buf, x, at, gain=1.):
    s = int(round(at * SR)); e = min(len(buf), s + len(x))
    if e > s: buf[s:e] += x[:e - s] * gain


# ================= score =================
ev = []
KS = 1.0                                            # a section's level (set before a section, back to 1 after)
E = lambda t, inst, p, d, vel, pan=0., gain=.5, attack=None, release=None: ev.append({k: v for k, v in dict(t=t, inst=inst, pitch=p, dur=d, vel=vel, pan=pan, gain=gain * KS, attack=attack, release=release).items() if v is not None})
# chords: (bass root, [three tones around middle C])
CM, AB, EB, BB, FM = (36, [60, 63, 67]), (32, [60, 63, 68]), (39, [58, 63, 67]), (34, [58, 62, 65]), (29, [60, 65, 68])
MINOR = [CM, AB, EB, BB]
MAJOR = [EB, BB, CM, AB]

BEDK = 2.0                                          # the beds sit ~6 dB higher than the first draft: the score is meant to be present
def bed(t0, t1, prog, i0=0, piano=1., spic=0., cello=1., bass=1., viola=0., violin=0., horn=0., heart=0., pizz=0., sixteenth=False, step=1., vel=1., lev=1.):
    """one chord per `step` bars from t0 to t1. Each part's number is its level (0 = out)."""
    global KS; ks0 = KS; KS = ks0 * lev                # lev: the level of this stretch (gain only; the playing stays the same)
    piano, spic, cello, bass, viola, violin, horn, heart, pizz = [x * BEDK ** .5 for x in (piano, spic, cello, bass, viola, violin, horn, heart, pizz)]
    vel = vel * BEDK ** .25
    t = t0; i = i0
    while t < t1 - .25:
        root, ch = prog[i % len(prog)]; L = min(BAR * step, t1 - t)
        if bass: E(t, 'contrabass', root, L + .25, .5 * bass * vel, 0, .55 * bass, attack=.25)
        if cello: E(t, 'cellos', root + 12, L + .25, .5 * cello * vel, -.2, .5 * cello, attack=.3)
        if viola: E(t, 'violas', ch[1], L + .2, .5 * viola * vel, .25, .42 * viola, attack=.4)
        if violin: E(t, 'violins', ch[2] + 12, L + .2, .5 * violin * vel, .35, .4 * violin, attack=.5); E(t, 'violins', ch[0] + 12, L + .2, .45 * violin * vel, -.35, .3 * violin, attack=.5)
        if horn: E(t, 'horn', ch[0], L + .1, .5 * horn * vel, -.1, .4 * horn, attack=.5)
        n = int(round(L / (BEAT / (4 if sixteenth else 2))))
        dt = BEAT / (4 if sixteenth else 2)
        r = root + 24 if root + 24 < 58 else root + 12
        pat = [r, ch[0], ch[2], ch[0], ch[1], ch[0], ch[2], ch[0]]
        if piano:
            for k in range(n):
                tk = t + k * dt
                if tk < t1 - .05: E(tk, 'upright', pat[k % 8] + (12 if sixteenth and k % 2 else 0), dt * 1.6, (.62 if k % 8 == 0 else .5 if k % 4 == 0 else .4) * piano * vel, -.15 + .05 * (k % 8), .5 * piano)
        if spic:
            for k in range(n):
                tk = t + k * dt
                if tk < t1 - .05: E(tk, 'cellos_spic', root + 12 + (7 if k % 4 == 3 else 0), dt, (.6 if k % 4 == 0 else .45) * spic * vel, -.25, .42 * spic)
        if pizz:
            for b, iv in ((0, 0), (2, 7)):
                if t + b * BEAT < t1 - .1: E(t + b * BEAT, 'contrabass_pizz', root + iv, .6, .55 * pizz * vel, 0, .6 * pizz)
        if heart:
            for b in range(int(round(L / BEAT))):
                if b % 2 == 0 and t + b * BEAT < t1 - .1:
                    E(t + b * BEAT, 'gran_cassa', 'hit', 1.2, .4 * heart, 0, .55 * heart); E(t + b * BEAT + .22, 'gran_cassa', 'hit', 1.0, .26 * heart, 0, .4 * heart)
        t += BAR * step; i += 1
    KS = ks0
    return i

def big_hit(t, k=1., chord=CM, strings=True):
    """the loud moments: drums + low brass + low strings on the chord, and a sub boom (added to the foley bus)"""
    root, ch = chord
    E(t, 'gran_cassa', 'hit', 3.0, .95 * k, 0, 1.0 * k); E(t, 'bass_drum', None, 3.0, .9 * k, 0, .8 * k)
    E(t, 'timpani', root + 12, 2.2, .9 * k, -.2, .9 * k); E(t + .01, 'timpani', root + 19, 2.0, .8 * k, .2, .7 * k)
    E(t, 'tuba', root, 1.6, .85 * k, 0, .7 * k, attack=.01); E(t, 'trombone', root + 12, 1.5, .85 * k, -.25, .6 * k, attack=.01); E(t, 'trombone', root + 19, 1.5, .8 * k, .25, .5 * k, attack=.01)
    E(t, 'horn', ch[0], 1.6, .8 * k, -.3, .5 * k, attack=.02); E(t, 'horn', ch[1], 1.6, .75 * k, .3, .45 * k, attack=.02)
    E(t, 'contrabass', root, 2.2, .8 * k, 0, .7 * k, attack=.02); E(t, 'cellos', root + 12, 2.0, .8 * k, -.2, .6 * k, attack=.02)
    if strings: E(t, 'violins_trem', ch[2] + 12, 2.2, .7 * k, .3, .4 * k, attack=.02); E(t, 'violins_trem', ch[0] + 12, 2.2, .65 * k, -.3, .35 * k, attack=.02)
    SUBS.append((t, k))

def roll(t0, t1, pitch, v0=.15, v1=.85, gain=.8, rate=.055):
    """a timpani roll that swells: single strokes, faster as it grows"""
    t = t0
    while t < t1:
        u = (t - t0) / (t1 - t0); E(t, 'timpani', pitch, .5, v0 + (v1 - v0) * u ** 1.5, (-.15 if int(t / rate) % 2 else .15), gain)
        t += rate * (1.25 - .45 * u)

SUBS = []
FX = np.zeros((N, 2))

# --- hook (3D): tension from the first second
T_FIRE, T_WH, T_EX, T_GR, T_CUT = one('fire3d'), one('whirl'), one('exit3d'), one('graze'), one('cut2d')
E(0, 'contrabass', 36, T_CUT + .2, .55, 0, .8, attack=.3); E(0, 'cellos', 48, T_FIRE + .3, .5, -.2, .65, attack=.4)
for b in range(0, 2): E(b * BEAT * 2 + .02, 'gran_cassa', 'hit', 1.2, .5, 0, .8); E(b * BEAT * 2 + .24, 'gran_cassa', 'hit', 1.0, .34, 0, .6)
t = .05; k = 0                                    # the clock: one tick per half beat, faster in the tube, stops when the bullet comes back
while t < T_EX:
    addst(FX, np.stack([tclick(.9 if k % 2 else .75)] * 2, 1), t, .05 if t < T_FIRE else .06); k += 1
    t += BEAT / 2 if t < T_WH else BEAT / 2 * max(.45, 1 - .55 * (t - T_WH) / (T_EX - T_WH))
# the shot: a deep boom and drums
E(T_FIRE, 'gran_cassa', 'hit', 2.4, .8, 0, .8); E(T_FIRE, 'timpani', 43, 1.6, .75, 0, .6); SUBS.append((T_FIRE, .7))
# in the tube: a string cluster swells; the whistle goes round
E(T_WH, 'violins_trem', 72, T_EX - T_WH + .15, .5, .3, .34, attack=T_EX - T_WH); E(T_WH, 'violins_trem', 73, T_EX - T_WH + .15, .45, -.3, .3, attack=T_EX - T_WH)
E(T_WH, 'violas', 63, T_EX - T_WH + .1, .45, .1, .35, attack=1.4); E(T_WH, 'cellos', 48, T_EX - T_WH + .1, .5, -.2, .45, attack=.8)
addst(FX, whistle(T_EX - T_WH, 760, 1150, laps=1.5, a0=.3, a1=.75), T_WH, .05)
# "ela volta": the timpani roll, the whistle coming at us, a high violin
roll(T_EX, T_GR, 48, .12, .9, .75)
addst(FX, whistle(T_GR - T_EX + .05, 1150, 1700, laps=.4, a0=.6, a1=1., pan0=np.pi * 3), T_EX, .06)
E(T_EX, 'violins', 79, T_GR - T_EX + .1, .5, .2, .3, attack=.6)
# the graze, then the cut to 2D: the loudest moment
addst(FX, np.stack([tbell(1250, .9)] * 2, 1) * [.8, 1.], T_GR, .09)
big_hit(T_CUT, 1.0)

# --- after the cut: it rings out; the two tinks
E(T_CUT + .3, 'contrabass', 36, SC['know'] - T_CUT + .2, .38, 0, .45, attack=1.2)
E(T_CUT + 1.2, 'violas', 67, SC['know'] - T_CUT - 1.0, .3, .25, .3, attack=1.5)
E(v0('l02') + .1, 'upright', 79, 2.5, .38, .2, .4); E(v0('l02') + .1, 'upright', 72, 2.5, .3, .1, .35)
for i, e in enumerate(first('tink')): addst(FX, np.stack([tbell(2300, .5)] * 2, 1) * [.6, 1.], e['t'], .035 if i == 0 else .02)

# --- know + the list: the motif and the build
i = bed(SC['know'], SC['study'], MINOR, piano=.8, cello=.8, bass=.8, heart=.8, vel=.85, lev=1.2)
# each item of the list is a call and an answer: "você sabe que devia …" over held strings and one piano chord, the answer ("você rola o feed",
# "você fica", "você espera a segunda-feira") with the full pulse (spiccato, the heartbeat) and a new chord
T_A1, T_A2, T_A3 = one('pop', 1), one('sit') - .4, one('pop', 3)
def call(t, chord, k=1.):                           # the call: one soft piano chord over the held strings (no eighths under the words)
    r, ch = chord
    for j, p in enumerate([r + 24 if r + 24 < 58 else r + 12] + ch): E(t + .02 * j, 'upright', p, 2.4, .42 * k, -.2 + .12 * j, .42 * k)
call(SC['study'], MINOR[i % 4], .6); i = bed(SC['study'], T_A1, MINOR, i0=i, piano=0, cello=.7, bass=.9, vel=.85, lev=.45)   # the first call is the quietest ("devia" is said softly)
i = bed(T_A1, SC['leave'], MINOR, i0=i, piano=.9, spic=.8, cello=.9, bass=.9, heart=.8, vel=.9, lev=.55)
call(SC['leave'], MINOR[i % 4]); i = bed(SC['leave'], T_A2, MINOR, i0=i, piano=0, cello=1, bass=1, viola=.8, vel=.9, lev=.65)
i = bed(T_A2, SC['monday'], MINOR, i0=i, piano=.95, spic=.9, cello=1, bass=1, viola=.8, heart=.9, vel=.95, lev=.66)
call(SC['monday'], MINOR[i % 4]); i = bed(SC['monday'], T_A3, MINOR, i0=i, piano=0, cello=1, bass=1, viola=.9, violin=.6, vel=.95, lev=.6)
i = bed(T_A3, SC['shots'], MINOR, i0=i, piano=1, spic=1, cello=1, bass=1, viola=.9, violin=.7, horn=.6, heart=1, vel=1, lev=.55)
def accent(t, p=36, k=1.):
    E(t, 'timpani', p + 12, 1.4, .7 * k, 0, .7 * k); E(t, 'contrabass_pizz', p, .8, .8 * k, 0, .7 * k); E(t, 'gran_cassa', 'hit', 1.5, .55 * k, 0, .6 * k)
accent(one('turn'), 36, .8)
accent(one('pop', 1), 32, .8)                       # "rola o feed"
accent(one('sit'), 39, .85)                         # "fica"
accent(one('flipseg'), 34, .9); E(one('flipseg'), 'glockenspiel', 82, 1.0, .4, .2, .3)   # "segunda-feira"
for e in first('flip'): addst(FX, np.stack([tclick(.55)] * 2, 1), e['t'], .025)
for e in first('flick'): addst(FX, np.stack([tclick(.8)] * 2, 1), e['t'], .015)
for e in first('step'):                              # only while he is on screen (the walk off in "know" ends at the cut)
    if not (SC['study'] - .05 < e['t'] < SC['leave']): addst(FX, np.stack([tthump(140, .12, .03)] * 2, 1), e['t'], .04)
addst(FX, np.stack([tthump(80, .4)] * 2, 1), one('doorclose'), .12)
# (no note on the books: it would sit right on "devia estudar")
E(one('door'), 'vibraphone', 79, 1.6, .3, .4, .3)

# --- shots: three heavy hits, each one loops into the tube
T_SH = [e['t'] for e in first('shot')]
E(SC['shots'], 'contrabass', 34, SC['psych'] - SC['shots'], .5, 0, .55, attack=.2)
E(SC['shots'], 'violins_trem', 70, SC['psych'] - SC['shots'] - .2, .45, .3, .24, attack=2.5); E(SC['shots'], 'violins_trem', 74, SC['psych'] - SC['shots'] - .2, .4, -.3, .2, attack=2.5)
E(SC['shots'], 'cellos', 46, SC['psych'] - SC['shots'], .5, -.2, .45, attack=.3)
for k, t in enumerate(T_SH):
    E(t, 'gran_cassa', 'hit', 2.0, .75 + .05 * k, 0, .6); E(t, 'timpani', [43, 41, 36][k] + 12, 1.4, .75, 0, .55)
    E(t, 'tuba_stac', [34, 32, 36][k], .5, .8, 0, .42); E(t, 'trombone_stac', [46, 44, 48][k], .5, .75, -.2, .34)
    SUBS.append((t, .45))
for k, e in enumerate(first('loop')):
    addst(FX, whistle(min(2.2, SC['psych'] - e['t'] - .1), 880 + 60 * k, 980 + 60 * k, laps=2.2, a0=.6, a1=.15, pan0=k), e['t'], .03)

# --- psych: a breath, piano alone, a clock
KS = 2.9
E(SC['psych'], 'contrabass', 36, SC['half'] - SC['psych'] + .3, .35, 0, .42, attack=.5)
for k, p in enumerate([72, 67, 63, 67, 72, 75]): E(SC['psych'] + .1 + k * BEAT / 2, 'upright', p, .9, .42, .1, .42)
for e in first('tick'): addst(FX, np.stack([tclick(.7)] * 2, 1), e['t'], .04)

# --- half: strings again, darker; a low brass hold on "nunca agiu"
KS = 1.0
i = bed(SC['half'], one('stay'), [FM, CM], piano=.7, cello=.9, bass=.9, viola=.7, heart=.6, vel=.85, step=.5)
T_ST = one('stay'); E(T_ST, 'horn', 56, SC['circle'] - T_ST, .55, -.2, .42, attack=.3); E(T_ST, 'trombone', 41, SC['circle'] - T_ST, .55, .1, .45, attack=.3)
E(T_ST, 'contrabass', 29, SC['circle'] - T_ST + .2, .5, 0, .55, attack=.2); E(T_ST, 'cellos', 41, SC['circle'] - T_ST + .2, .5, -.2, .45, attack=.2)
E(T_ST, 'timpani', 41, 1.6, .7, 0, .6)
E(one('go'), 'marimba', 72, .4, .3, .3, .3); E(one('notes'), 'glockenspiel', 84, .7, .25, .2, .22)

# --- circle: the build, one step up per year
T_C, T_B = SC['circle'], SC['back']
i = bed(T_C, T_B, MINOR, piano=1, spic=1, cello=1, bass=1, viola=.9, heart=.9, sixteenth=True, vel=.9, step=.5, lev=.85)
climb = [67, 68, 70, 72, 74, 75, 77, 79]
YR = [e['t'] for e in first('year')]
E(T_C + .2, 'violins', climb[0], YR[0] - T_C - .1, .45, .3, .35, attack=.8)
for k, t in enumerate(YR):
    t1 = YR[k + 1] if k + 1 < len(YR) else T_B + .2
    E(t, 'violins', climb[min(k + 1, len(climb) - 1)], t1 - t + .1, .45 + .05 * k, .3, .35 + .02 * k, attack=.08)
    E(t, 'timpani', 48, .8, .35 + .05 * k, 0, .5)
E(YR[0], 'gran_cassa', 'cresc', T_B - YR[0] + 1.5, .7, 0, .5)

# --- back: the last ramp, the biggest hit, a breath on "eu podia ter"
T_SW, T_HIT, T_POD = one('swarm'), one('hit'), one('podia')
bed(T_B, T_SW, MINOR, i0=i, piano=1, spic=1, cello=1, bass=1, viola=1, violin=.8, heart=1, sixteenth=True, vel=1, step=.5, lev=.85)
roll(T_SW, T_HIT, 48, .3, 1.0, .85, rate=.05)
E(T_SW, 'violins_trem', 79, T_HIT - T_SW + .05, .7, .3, .42, attack=.5); E(T_SW, 'violins_trem', 80, T_HIT - T_SW + .05, .65, -.3, .38, attack=.5)
E(T_SW, 'cellos', 48, T_HIT - T_SW, .7, -.2, .5, attack=.3); E(T_SW, 'trombone', 55, T_HIT - T_SW, .55, .2, .4, attack=1.2)
for k in range(6):
    addst(FX, whistle(T_HIT - T_SW + .03, 900 + 70 * k, 1500 + 90 * k, laps=1.2 + .2 * k, a0=.25, a1=.9, pan0=k * 1.1), T_SW, .02)
big_hit(T_HIT, .85)
E(T_HIT, 'violins_trem', 84, 1.6, .7, 0, .35, attack=.02); E(T_HIT, 'violas', 67, 1.6, .7, .2, .4, attack=.02)
E(T_POD - .1, 'violin', 79, SC['fired'] - T_POD + .6, .4, .15, .35, attack=.9)
E(T_POD, 'upright', 63, 3.0, .45, -.1, .45); E(T_POD, 'upright', 48, 3.0, .35, -.2, .4)
E(T_POD, 'contrabass', 36, SC['fired'] - T_POD + .5, .35, 0, .4, attack=1.0)

# --- fired: intimate (and the turn to 2027): louder than the first draft
KS = 3.4
T_F = SC['fired']
for k, (r, ch) in enumerate([AB, FM, AB, BB]):
    t = T_F + .15 + k * BAR * .55
    if t < SC['stop'] - .3:
        for j, p in enumerate([r + 12] + ch): E(t + .03 * j, 'upright', p, 2.2, .42 if j else .38, -.2 + .12 * j, .42)
        E(t, 'cellos', r + 12, BAR * .6, .4, -.2, .4, attack=.4)
E(one('glint'), 'vibraphone', 79, 2.4, .4, .2, .4); E(one('glint') + .02, 'vibraphone', 84, 2.0, .25, .3, .25)

# --- stop: the gun falls; the strings rise; "2027" lands on E-flat major
KS = 2.0
T_S, T_CL, T_RS, T_RL = SC['stop'], one('clank'), one('rise'), one('roll') + .55       # the arrival lands just after "…sete" (the digit rolls on the word)
E(T_S, 'contrabass', 32, T_RS - T_S + .3, .4, 0, .45, attack=.4); E(T_S, 'cellos', 44, T_RS - T_S + .3, .4, -.2, .4, attack=.4)
addst(FX, np.stack([tbell(980, 1.2)] * 2, 1) * [1., .8], T_CL, .08); addst(FX, np.stack([tthump(110, .3)] * 2, 1), T_CL, .1)
E(T_RS, 'violins', 70, T_RL - T_RS, .45, .3, .38, attack=1.2); E(T_RS, 'violins', 74, T_RL - T_RS, .4, -.3, .32, attack=1.2)
E(T_RS, 'violas', 65, T_RL - T_RS, .45, .2, .36, attack=1.0); E(T_RS, 'cellos', 46, T_RL - T_RS, .5, -.2, .45, attack=.8)
E(T_RS, 'contrabass', 34, T_RL - T_RS, .5, 0, .5, attack=.6); E(T_RS, 'horn', 62, T_RL - T_RS, .45, -.1, .35, attack=1.5)
roll(T_RL - 1.0, T_RL, 46, .15, .6, .6)
L = SC['tabs'] - T_RL + .4
E(T_RL, 'timpani', 51, 2.0, .65, 0, .55); E(T_RL, 'gran_cassa', 'hit', 2.0, .5, 0, .45)
for p, pan in ((63, -.3), (67, .3), (70, .1), (75, .35)): E(T_RL, 'violins', p + 12 if p < 70 else p, L, .55, pan, .36, attack=.08)
E(T_RL, 'violas', 63, L, .5, .2, .38, attack=.08); E(T_RL, 'cellos', 51, L, .55, -.2, .45, attack=.05); E(T_RL, 'contrabass', 39, L, .55, 0, .5, attack=.05)
E(T_RL, 'horn', 67, L, .55, -.2, .38, attack=.1); E(T_RL, 'horn', 63, L, .5, .2, .34, attack=.1)
E(T_RL, 'glockenspiel', 82, 1.4, .45, .2, .3); E(T_RL + .02, 'glockenspiel', 87, 1.4, .35, .3, .25)
for k, p in enumerate([63, 67, 70, 75, 79]): E(T_RL + k * BEAT / 2, 'upright', p, 1.2, .45, -.2 + .1 * k, .42)

# --- fim.: a warm pulse in E-flat
KS = 1.0
T_T, T_LG = SC['tabs'], SC['logo']
i = bed(T_T, SC['app'], MAJOR, piano=.75, cello=.8, bass=.8, viola=.6, pizz=.8, vel=.8, lev=1.3)
i = bed(SC['app'], SC['cta'], MAJOR, i0=i, piano=.75, cello=.8, bass=.8, viola=.7, violin=.45, pizz=.8, vel=.8, lev=1.5)
bed(SC['cta'], T_LG, MAJOR, i0=i, piano=.8, cello=.85, bass=.85, viola=.7, violin=.55, pizz=.85, heart=.5, vel=.85, lev=1.4)
E(one('fimpop'), 'glockenspiel', 87, 1.2, .45, 0, .34); E(one('fimpop'), 'timpani', 51, 1.2, .5, 0, .45)
for e in first('strike'): addst(FX, np.stack([tclick(.45)] * 2, 1), e['t'], .05)
for k, e in enumerate(first('pluck')): E(e['t'], 'harp', [75, 79, 82, 87][k % 4], .9, .4, -.3 + .2 * k, .38)
for k, e in enumerate(first('check')): E(e['t'], 'marimba', [75, 79, 82][k % 3], .4, .45, .2, .38); addst(FX, np.stack([tclick(.8)] * 2, 1), e['t'], .03)
for e in first('drop'): addst(FX, np.stack([tthump(95, .25)] * 2, 1), e['t'] + e.get('d', 0), .06)
for k, e in enumerate(first('key')): E(e['t'], 'marimba', [77, 82, 84][k % 3], .2, .4, .3, .34); addst(FX, np.stack([tclick(.7)] * 2, 1), e['t'], .03)
E(one('send'), 'kalimba', 84, .5, .4, .3, .38)
pl = first('plane')[0]
for k, p in enumerate([75, 79, 82, 87]): E(pl['t'] + k * pl['d'] / 4, 'kalimba', p, .7, .4, -.3 + .2 * k, .38)
E(one('like'), 'glockenspiel', 89, .7, .3, .3, .26); E(one('arrive'), 'glockenspiel', 94, .9, .34, .2, .28)
P1 = one('period', 0); addst(FX, np.stack([tthump(80)] * 2, 1), P1, .1); E(P1, 'glockenspiel', 87, 1.0, .35, 0, .3)
for e in first('pop'):
    if e['t'] > T_T: addst(FX, np.stack([tthump(150, .15, .04)] * 2, 1), e['t'], .035)
    else: addst(FX, np.stack([tthump(150, .15, .04)] * 2, 1), e['t'], .03)

# --- logo: a harp run round the loop; the dot lands on the last chord
w2 = first('whirl2')[0]; n = 12
for k in range(n): E(w2['t'] + k * w2['d'] / n, 'harp', [63, 67, 70, 75, 79, 82][k % 6] + (12 if k >= 6 else 0), .8, .34, .8 * np.sin(2 * np.pi * k / n * 1.5), .34)
E(one('fold'), 'vibraphone_bowed', 79, 1.4, .35, .2, .3, attack=.4)
for e in first('letter'): E(e['t'], 'glockenspiel', [82, 87, 91][e['i']], 1.0, .38, .2, .3)
T_PER = first('period')[-1]['t']; L_END = DUR - T_PER + .5
for k, p in enumerate([39, 51, 58, 63, 67, 70, 75]): E(T_PER + k * .025, 'harp', p, L_END, .5, -.3 + .1 * k, .5)
for k, p in enumerate([63, 67, 70, 74]): E(T_PER + .02, 'vibraphone', p, L_END, .4, -.2 + .13 * k, .42)
E(T_PER, 'cellos', 51, L_END, .45, -.2, .42, attack=.08); E(T_PER, 'contrabass', 39, L_END, .45, 0, .45, attack=.08)
E(T_PER, 'violins', 79, L_END, .4, .3, .3, attack=.3); E(T_PER, 'horn', 63, L_END, .4, -.1, .3, attack=.3)
E(T_PER, 'timpani', 51, 2.5, .55, 0, .55); E(T_PER, 'gran_cassa', 'hit', 2.5, .45, 0, .5)
addst(FX, np.stack([tthump(80)] * 2, 1), T_PER, .1)

S.seed(11)
music = S.render(ev, dur=DUR + 4, master=False)[:N]
if len(music) < N: music = np.concatenate([music, np.zeros((N - len(music), 2), np.float32)])
music = S.room(music, size=.55, mix=.24)
for t, k in SUBS: addst(FX, np.stack([tboom(1.8)] * 2, 1), t, .34 * k)

# ================= voice =================
voice = np.zeros((N, 2)); vmask = np.zeros(N)
for kk, (t, d) in VO.items():
    x, sr = sf.read(os.path.join(HERE, 'voice', kk + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.25, ratio=3.0, att=.003, rel=.12)
    fr = np.sqrt((x[:len(x) // 480 * 480].reshape(-1, 480) ** 2).mean(1)); act = fr > fr.max() * 10 ** (-30 / 20)
    x = x * (10 ** (-20 / 20) / (np.sqrt(np.mean(fr[act] ** 2)) + 1e-9))      # each line's speech at the same RMS (l04 and l06 were read softer)
    s = int(round(t * SR)); e_ = min(N, s + len(x))
    voice[s:e_, 0] += x[:e_ - s]; voice[s:e_, 1] += x[:e_ - s]; vmask[s:e_] = 1

# ================= bus =================
bus = music * .9 + FX
dip = np.stack([bp(bus[:, 0], 300, 4000), bp(bus[:, 1], 300, 4000)], 1)
k = int(.25 * SR); duck = np.convolve(vmask, np.ones(k) / k, 'same')
bus = bus - dip * (.2 + .25 * duck[:, None])
bus = bus * (1 - .15 * duck[:, None])
VDB = float(os.environ.get('VDB', 7.0))            # the median gap, voice over music, over the half-second windows where he speaks
def wdb(x):
    H = int(.5 * SR); n = len(x) // H; y = x[:n * H].mean(1).reshape(n, H) if x.ndim > 1 else x[:n * H].reshape(n, H)
    return 20 * np.log10(np.sqrt((y ** 2).mean(1)) + 1e-9)
sp = np.convolve(vmask, np.ones(int(.5 * SR)) / int(.5 * SR), 'same')[:len(vmask) // int(.5 * SR) * int(.5 * SR)].reshape(-1, int(.5 * SR)).mean(1) > .8
gap = np.median(wdb(voice)[sp] - wdb(bus)[sp])
voice *= 10 ** ((VDB - gap) / 20)
mix = bus + voice
tt = np.arange(N) / SR; f = np.clip((DUR - tt) / 1.4, 0, 1) ** 1.3; mix *= f[:, None]
mix = np.stack([compress(mix[:, 0], thr=.35, ratio=2.2), compress(mix[:, 1], thr=.35, ratio=2.2)], 1)
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
used = sorted({e['inst'] for e in ev})
cr = S.credits(used)
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
print('voice over music while speaking: median %.1f dB, mean RMS %.1f dB' % (np.median(wdb(voice)[sp] - wdb(bus)[sp]), 20 * np.log10(np.sqrt(np.mean(voice[vmask > 0] ** 2)) / (np.sqrt(np.mean(bus[vmask > 0] ** 2)) + 1e-9))))
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3), 'instruments', used)
if os.environ.get('STEMS'):
    sf.write(os.path.join(HERE, 'out', 'stem_bus.wav'), bus.astype(np.float32), SR)
    sf.write(os.path.join(HERE, 'out', 'stem_fx.wav'), FX.astype(np.float32), SR)
    sf.write(os.path.join(HERE, 'out', 'stem_voice.wav'), voice.astype(np.float32), SR)
