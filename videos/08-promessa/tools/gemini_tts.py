"""Gemini text-to-speech → WAV (24 kHz mono 16-bit).
  python gemini_tts.py --voice Kore --out out.wav [--model gemini-3.8-flash-tts] [--style "…"] "text"   (or --file text.txt)
The API key: GEMINI_API_KEY in the environment (sent as x-goog-api-key), or a proxy that adds that header (cloud sessions).
The style is a direction read by the model, not spoken: it goes before the text, ending in a colon."""
import argparse, base64, json, os, sys, time, urllib.request, urllib.error, wave

DEFAULT_MODEL = 'gemini-3.8-flash-tts'


def synth(text, voice, model=DEFAULT_MODEL, style='', retries=4):
    body = {'contents': [{'parts': [{'text': (style.strip() + '\n\n' if style else '') + text}]}],
            'generationConfig': {'responseModalities': ['AUDIO'],
                                 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voice}}}}}
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
    hdr = {'Content-Type': 'application/json'}
    if os.environ.get('GEMINI_API_KEY'): hdr['x-goog-api-key'] = os.environ['GEMINI_API_KEY']
    for k in range(retries):
        try:
            req = urllib.request.Request(url, json.dumps(body).encode(), hdr)
            d = json.load(urllib.request.urlopen(req, timeout=180))
            part = d['candidates'][0]['content']['parts'][0]['inlineData']
            rate = 24000
            for tok in part.get('mimeType', '').split(';'):
                if tok.strip().startswith('rate='): rate = int(tok.split('=')[1])
            return base64.b64decode(part['data']), rate
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='replace')[:600]
            if e.code in (429, 500, 503) and k < retries - 1:
                wait = 20 * (k + 1); print(f'  {e.code}, retrying in {wait}s: {msg[:160]}', file=sys.stderr); time.sleep(wait); continue
            raise SystemExit(f'Gemini TTS error {e.code}: {msg}')
        except (KeyError, IndexError) as e:
            if k < retries - 1: time.sleep(5); continue
            raise SystemExit(f'Gemini TTS: no audio in the answer: {json.dumps(d)[:600]}')


def write_wav(path, pcm, rate):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('text', nargs='?'); ap.add_argument('--file'); ap.add_argument('--voice', default='Kore')
    ap.add_argument('--model', default=DEFAULT_MODEL); ap.add_argument('--style', default=''); ap.add_argument('--out', required=True)
    a = ap.parse_args()
    text = open(a.file, encoding='utf-8').read() if a.file else a.text
    pcm, rate = synth(text, a.voice, a.model, a.style)
    write_wav(a.out, pcm, rate); print(a.out, round(len(pcm) / 2 / rate, 2), 's')
