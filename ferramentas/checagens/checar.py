"""Checagens de um vídeo do kit fim. — as mesmas que aprovaram o Criativo 05 «Desliga».

  python checar.py <pasta-do-video> voz      depois da voz (voice/*.wav): cada fala sem estalo, sem buraco, e o reconhecimento de fala
                                             ouve o texto do roteiro (≥ 0,88 de semelhança, letra a letra)
  python checar.py <pasta-do-video> mix      depois do mix.py com STEMS=1: voz sobre a música por cena (alvo ≈ 7 dB, nunca < 6 dB),
                                             e cada fala reconhecida dentro da mixagem (a música não pode encobrir palavra)
  python checar.py <pasta-do-video> final    depois do master: duração, quadros, formato, loudness (−14 LUFS), pico, buracos no áudio,
                                             sincronia (cada fala ouvida no lugar certo do MP4), ruído/chiado e estalo no fim das falas
  python checar.py <pasta-do-video> tudo     as três

Rode com o Python da biblioteca: $LIB/.venv/bin/python (ferramentas/caminhos.sh define LIB). O modelo de reconhecimento de fala fica em
$FIM_ASR (padrão: <base>/fim-tools/asr/sherpa-onnx-whisper-small, instalado por setup/instalar.sh). Sai com código 1 se algo reprovar.
"""
import difflib, glob, json, os, re, subprocess, sys, unicodedata

import numpy as np
import soundfile as sf

KIT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ASR = os.environ.get('FIM_ASR') or os.path.join(os.path.dirname(KIT), 'fim-tools', 'asr', 'sherpa-onnx-whisper-small')
FALHAS = []


def falha(msg):
    FALHAS.append(msg); print('  ✗ ' + msg)


# ---------------- reconhecimento de fala (Whisper small, offline) ----------------
_rec = None
def rec():
    global _rec
    if _rec is None:
        import sherpa_onnx
        if not os.path.isdir(ASR): sys.exit(f'✗ modelo de reconhecimento de fala não encontrado em {ASR}: rode setup/instalar.sh')
        _rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=ASR + '/small-encoder.int8.onnx', decoder=ASR + '/small-decoder.int8.onnx',
                                                          tokens=ASR + '/small-tokens.txt', language='pt', task='transcribe', num_threads=4)
    return _rec


def ouvir(x, sr, meio=(.35, .65)):
    import soxr
    x = np.asarray(x, np.float64)
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, 16000).astype(np.float32)
    return _ouvir16(x, meio)


def _ouvir16(x, meio=(.35, .65)):
    # o Whisper corta o texto depois de ~6 tokens por segundo: fala longa é ouvida em pedaços, cortados na pausa mais funda
    # da faixa `meio` do trecho
    if len(x) > 4.5 * 16000:
        a, b = int(len(x) * meio[0]), int(len(x) * meio[1]); w = 800
        e = [np.sqrt(np.mean(x[i:i + w] ** 2)) for i in range(a, b - w, 160)]
        c = a + int(np.argmin(e)) * 160 + w // 2
        return (_ouvir16(x[:c]) + ' ' + _ouvir16(x[c:])).strip()
    x = x / (np.abs(x).max() + 1e-9) * .5
    seg = np.concatenate([np.zeros(8000, np.float32), x, np.zeros(9600, np.float32)])
    s = rec().create_stream(); s.accept_waveform(16000, seg); rec().decode_stream(s); return s.result.text.strip()


NUM = {'1': 'um', '2': 'dois', '3': 'tres', '4': 'quatro', '5': 'cinco', '6': 'seis', '7': 'sete', '8': 'oito', '9': 'nove', '10': 'dez',
       '2026': 'dois mil e vinte e seis', '2027': 'dois mil e vinte e sete'}
_U = 'zero um dois tres quatro cinco seis sete oito nove dez onze doze treze catorze quinze dezesseis dezessete dezoito dezenove'.split()
_D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
_C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']
def _ate999(n):
    if n == 100: return 'cem'
    h, r = divmod(n, 100); p = [_C[h]] if h else []
    if r: p.append(_U[r] if r < 20 else _D[r // 10] + (' e ' + _U[r % 10] if r % 10 else ''))
    return ' e '.join(p)
def por_extenso(n):
    """um número inteiro em palavras (pt-BR, sem acento): o reconhecedor às vezes escreve '4.092', o roteiro diz 'quatro mil e noventa e dois'"""
    if n == 0: return 'zero'
    m, k, r = n // 10**6, n // 1000 % 1000, n % 1000; p = []
    if m: p.append('um milhao' if m == 1 else _ate999(m) + ' milhoes')
    if k: p.append('mil' if k == 1 else _ate999(k) + ' mil')
    if r: p.append(('e ' if p and (r < 100 or r % 100 == 0) else '') + _ate999(r))
    return ' '.join(p)
def palavras(s):
    s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = re.sub(r'\d{1,3}(?:\.\d{3})+(?!\d)|\d+', lambda m: NUM.get(m.group(), por_extenso(int(m.group().replace('.', '')))) if len(m.group().replace('.', '')) <= 9 else m.group(), s)
    return ' '.join(NUM.get(w, w) for w in re.sub(r'[^a-z0-9 ]', ' ', s).split()).split()


# semelhança letra a letra entre o roteiro e o que o reconhecedor ouviu. No Desliga aprovado todas as falas deram ≥ 0,92;
# uma fala sem o seu final ou sem uma oração dá 0,70–0,86. Abaixo de LIMIAR, reprova.
LIMIAR = .88
def parecido(a, b): return difflib.SequenceMatcher(None, ' '.join(palavras(a)), ' '.join(palavras(b))).ratio()


def nota(txt, x, sr):
    """o que o reconhecedor ouviu e a semelhança com o texto. Abaixo do LIMIAR, ouve de novo com o trecho partido em outros pontos:
    com música por baixo, o Whisper às vezes inventa uma frase num pedaço curto; a música que encobre a fala de verdade reprova em todos"""
    best = None
    for meio in ((.35, .65), (.15, .4), (.6, .85)):
        h = ouvir(x, sr, meio); r = parecido(txt, h)
        if best is None or r > best[0]: best = (r, h)
        if r >= LIMIAR or len(x) <= 4.5 * sr: break
    return best


def roteiro(V):
    S = json.load(open(os.path.join(V, 'voice', 'script_gemini.json'), encoding='utf-8'))
    return [(l['id'], l['text']) for ch in S['chunks'] for l in ch['lines']]


def eventos(V): return json.load(open(os.path.join(V, 'events.json')))['ev']


def db_frames(x, w):
    n = len(x) // w
    return 20 * np.log10(np.sqrt(np.mean(x[:n * w].reshape(n, w) ** 2, 1)) + 1e-12)


# ---------------- 1. a voz, fala por fala ----------------
def voz(V):
    print('== voz: cada fala (voice/*.wav)')
    for lid, txt in roteiro(V):
        f = os.path.join(V, 'voice', lid + '.wav')
        if not os.path.exists(f): falha(f'{lid}: falta voice/{lid}.wav'); continue
        x, sr = sf.read(f); x = x.mean(1) if x.ndim > 1 else x
        db = db_frames(x, int(.01 * sr)); sp = db[db > db.max() - 30]; ref = np.percentile(sp, 90)
        if (db > max(ref + 8, -7)).any(): falha(f'{lid}: estalo (um trecho de 10 ms muito mais alto que a fala)')
        fala = np.nonzero(db > ref - 40)[0]                               # do primeiro ao último trecho com voz
        if len(fala) and (db[fala[0]:fala[-1]] < -120).any(): falha(f'{lid}: silêncio digital no meio da fala (corte ruim)')
        r, h = nota(txt, x, sr)
        print(f'  {"OK " if r >= LIMIAR else "BAIXO"} {lid} {r:.2f}  {h}')
        if r < LIMIAR: falha(f'{lid}: o reconhecimento ouviu outra coisa ({r:.2f}). Ouça; se a fala estiver certa e for só o reconhecedor, anote no relatório')


# ---------------- 2. a mixagem ----------------
def mix(V):
    print('== mix: voz sobre a música por cena (out/stem_*.wav, rode o mix.py com STEMS=1)')
    E = eventos(V)
    fv, fb = os.path.join(V, 'out', 'stem_voice.wav'), os.path.join(V, 'out', 'stem_bus.wav')
    if os.path.exists(fv) and os.path.exists(fb):
        v, sr = sf.read(fv); b, _ = sf.read(fb); v = v.mean(1) if v.ndim > 1 else v; b = b.mean(1) if b.ndim > 1 else b
        F = int(.03 * sr); n = min(len(v), len(b)) // F
        ve = np.sqrt((v[:n * F].reshape(n, F) ** 2).mean(1)); be = np.sqrt((b[:n * F].reshape(n, F) ** 2).mean(1))
        act = 20 * np.log10(ve + 1e-9) > 20 * np.log10(np.percentile(ve, 99)) - 20
        sc = [(e['t'], e['id']) for e in E if e['type'] == 'scene'] + [(n * F / sr, 'fim')]
        for (t0, sid), (t1, _) in zip(sc, sc[1:]):
            a, z = int(t0 * sr / F), int(t1 * sr / F); m = act[a:z]
            if m.sum() < 5: print(f'  {sid:<10} sem fala'); continue
            gap = 20 * np.log10(np.sqrt(np.mean(ve[a:z][m] ** 2)) + 1e-12) - 20 * np.log10(np.sqrt(np.mean(be[a:z][m] ** 2)) + 1e-12)
            print(f'  {sid:<10} voz {gap:5.1f} dB acima da música')
            if gap < 6: falha(f'cena {sid}: voz só {gap:.1f} dB acima da música (alvo ≈ 7)')
    else:
        print('  (sem stems: rode  STEMS=1 $LIB/.venv/bin/python mix.py  para esta parte)')
    print('== mix: cada fala reconhecida dentro da mixagem (out/mix.wav)')
    m, sr = sf.read(os.path.join(V, 'out', 'mix.wav')); TXT = dict(roteiro(V))
    for e in [e for e in E if e['type'] == 'vo']:
        r, h = nota(TXT[e['id']], m[int((e['t'] - .08) * sr):int((e['t'] + e['d'] + .08) * sr)], sr)
        print(f'  {"OK " if r >= LIMIAR else "BAIXO"} {e["id"]} {r:.2f}  {h}')
        if r < LIMIAR: falha(f'{e["id"]}: na mixagem a fala ficou difícil de reconhecer ({r:.2f}): baixe a música sob essa palavra')


# ---------------- 3. o vídeo final ----------------
def final(V):
    mp4 = sorted(glob.glob(os.path.join(V, 'fim-*.mp4')), key=os.path.getmtime)
    if not mp4: falha('nenhum fim-*.mp4 na pasta do vídeo'); return
    mp4 = mp4[-1]; print('== final:', os.path.basename(mp4))
    q = lambda *a: subprocess.run(['ffprobe', '-v', 'error', *a, mp4], capture_output=True, text=True).stdout
    fr = q('-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames,width,height,r_frame_rate,pix_fmt', '-of', 'json')
    s = json.loads(fr)['streams'][0]; dur = float(q('-show_entries', 'format=duration', '-of', 'csv=p=0'))
    print(f"  {s['width']}×{s['height']}, {s['r_frame_rate']} fps, {s['nb_read_frames']} quadros, {dur:.2f} s, {s['pix_fmt']}")
    if (s['width'], s['height']) != (1080, 1920): falha('o vídeo não está em 1080×1920')
    lo = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', mp4, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', lo)[-1]); P = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', lo)[-1])
    print(f'  loudness {I:.1f} LUFS, pico {P:.1f} dBFS')
    if abs(I + 14) > .6: falha(f'loudness {I:.1f} LUFS (alvo −14)')
    if P > -1.0: falha(f'pico {P:.1f} dBFS (máximo −1)')
    pk = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'packet=pts_time,duration_time', '-of', 'csv=p=0', mp4], capture_output=True, text=True).stdout.split()
    pts = [tuple(map(float, l.split(',')[:2])) for l in pk if l.count(',') >= 1 and all(l.split(',')[:2])]
    holes = [(a, b) for (a, d), (b, _) in zip(pts, pts[1:]) if b - (a + d) > .025]
    print(f'  buracos no áudio: {len(holes)}')
    if holes: falha(f'áudio com {len(holes)} buraco(s), o primeiro em {holes[0][0]:.2f} s')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32); E = eventos(V); TXT = dict(roteiro(V))
    print('  sincronia: cada fala ouvida no lugar dela no MP4')
    low = 0
    for e in [e for e in E if e['type'] == 'vo']:
        r, h = nota(TXT[e['id']], x[int((e['t'] - .05) * 48000):int((e['t'] + e['d'] + .05) * 48000)], 48000); low += r < LIMIAR
        print(f'    {"OK " if r >= LIMIAR else "BAIXO"} {e["id"]} {e["t"]:6.2f}s {r:.2f}  {h}')
    if low > 2: falha(f'{low} falas com reconhecimento baixo no MP4 final (uma ou duas podem ser só o reconhecedor: ouça)')
    # ruído/chiado (som de rádio fora de estação): quadros com espectro achatado quando há som
    hop, win = 960, 1920; wnd = np.hanning(win); fq = np.fft.rfftfreq(win, 1 / 48000); band = (fq > 200) & (fq < 16000)
    n = (len(x) - win) // hop; fl = np.zeros(n); rms = np.zeros(n)
    for i in range(n):
        sg = x[i * hop:i * hop + win] * wnd; Pw = np.abs(np.fft.rfft(sg)) ** 2 + 1e-20; Pb = Pw[band]
        fl[i] = np.exp(np.mean(np.log(Pb))) / np.mean(Pb); rms[i] = 20 * np.log10(np.sqrt(np.mean(sg ** 2)) + 1e-12)
    bad = (rms > rms.max() - 35) & (fl > .25)
    print(f'  quadros com cara de ruído: {int(bad.sum())}')
    if bad.sum() > 10: falha(f'{int(bad.sum())} quadros de 20 ms com cara de ruído/chiado (o primeiro em {np.argmax(bad) * hop / 48000:.2f} s)')
    # estalo no fim das falas (o Gemini às vezes deixa um ruído curto no fim do take)
    db = db_frames(x, 480); loud = 0
    for e in [e for e in E if e['type'] == 'vo']:
        a, b = int(e['t'] * 100), int((e['t'] + e['d']) * 100); tail = db[b - 30:b + 8].max() - np.percentile(db[a:b], 90)
        if tail > 3.5: loud += 1; falha(f'{e["id"]}: final da fala {tail:.1f} dB mais alto que a fala (estalo?)')
    print(f'  finais de fala altos: {loud}')


if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[2] not in ('voz', 'mix', 'final', 'tudo'): sys.exit(__doc__)
    V = os.path.abspath(sys.argv[1])
    for etapa in (['voz', 'mix', 'final'] if sys.argv[2] == 'tudo' else [sys.argv[2]]): globals()[etapa](V)
    print('\nRESULTADO:', 'tudo certo' if not FALHAS else f'{len(FALHAS)} problema(s)')
    for f in FALHAS: print('  -', f)
    sys.exit(1 if FALHAS else 0)
