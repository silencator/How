"""Mix voice + music + SFX for the lighthouse short.  python3 tools/mix.py  ->  audio/mix_pre.wav
Levels are relative to the voice's speech RMS. Final loudness (-14 LUFS, -1.5 dBTP) is done with ffmpeg loudnorm."""
import json, subprocess, numpy as np, os
SR, TOTAL = 48000, 77.5
D = os.path.join(os.path.dirname(__file__), '..', 'audio')

def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

def db(x): return 10 ** (x / 20)
N = int(TOTAL * SR)
voice = load(f'{D}/voice.wav')[:N]
voice = np.pad(voice, ((0, N - len(voice)), (0, 0)))
# level ride: the ElevenLabs take gets quieter towards the end, so a slow gain curve (8 s windows, every 2 s) keeps the voice at one level (no pitch or speed change)
_w = np.sqrt((voice[:N // 960 * 960].reshape(-1, 960, 2) ** 2).mean((1, 2))); _t = (np.arange(len(_w)) + 0.5) * 0.02
def _lev(c): s = _w[np.abs(_t - c) < 4]; s = s[s > s.max() * 0.05]; return np.sqrt((s ** 2).mean())
_c = np.arange(0, len(voice) / SR + 2, 2.0); _l = np.array([_lev(min(c, len(voice) / SR - 1)) for c in _c]); _ref = np.sqrt((_l ** 2).mean())
voice = voice * np.interp(np.arange(N) / SR, _c, np.clip(_ref / _l, db(-6), db(6)))[:, None].astype(np.float32)
mono = np.abs(voice).mean(1)
# speech envelope (20 ms windows) for ducking + reference level
win = 960; env = np.sqrt((mono[:N // win * win].reshape(-1, win) ** 2).mean(1))
active = env > env.max() * db(-30)
vref = np.sqrt((env[active] ** 2).mean())
speak = np.repeat(active.astype(np.float32), win); speak = np.pad(speak, (0, N - len(speak)))
# smooth: fast attack (40 ms), slow release (350 ms) done as a one-pole on a 1 ms grid
s = speak[::48]; out = np.zeros_like(s); g = 0.0
for i, v in enumerate(s):
    a = 1 - np.exp(-1 / (40 if v > g else 350)); g += (v - g) * a; out[i] = g
speakS = np.interp(np.arange(N), np.arange(len(out)) * 48, out)

def rms(x): return np.sqrt((x ** 2).mean() + 1e-12)
bus = np.zeros((N, 2), np.float32)

def place(x, at, src_from=0.0, dur=None, gain_db=0.0, fade_in=0.01, fade_out=0.05, norm=True):
    x = x[int(src_from * SR):]
    if dur is not None: x = x[:int(dur * SR)]
    x = x.copy()
    if norm:  # loudest 50 ms window of the sound -> voice speech RMS
        m = np.abs(x).mean(1); w = 2400; k = len(m) // w * w
        x *= vref / (np.sqrt((m[:k].reshape(-1, w) ** 2).mean(1)).max() + 1e-9)
    fi, fo = int(fade_in * SR), int(fade_out * SR)
    if fi: x[:fi] *= np.linspace(0, 1, fi)[:, None]
    if fo: x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    i = int(at * SR); j = min(N, i + len(x))
    if j > i: bus[i:j] += x[:j - i] * db(gain_db)

def bed(x, at, end, src_from, under_db, gap_db, fade_in=0.3, fade_out=0.15):
    """music/ambience bed, normalised by RMS, ducked under speech"""
    seg = x[int(src_from * SR):]
    need = int((end - at) * SR)
    while len(seg) < need: seg = np.concatenate([seg, x])
    seg = seg[:need].copy(); seg *= vref / rms(seg)
    fi, fo = int(fade_in * SR), int(fade_out * SR)
    seg[:fi] *= np.linspace(0, 1, fi)[:, None]; seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
    i = int(at * SR); sp = speakS[i:i + need]
    gain = db(gap_db) + (db(under_db) - db(gap_db)) * sp
    bus[i:i + need] += seg * gain[:, None]

S = lambda n: load(f'{D}/sfx/{n}.mp3')
SFX = {n: S(n) for n in 'm_pizz m_susp m_epic whoosh hit pop boing stamp ding waves crash gulls rumble hydra clank scratch sparkle gasp cheer page marker switch ratchet fail elephant horn beep'.split()}
whoosh, hit = SFX['whoosh'], SFX['hit']

# --- music: playful hook / tension while the sea comes closer / playful engineers / the big explanation / record stop on "one giant push" / the move / quiet question, warm end ---
bed(SFX['m_pizz'], 0.0, 12.86, 0.0, -18, -12, fade_in=0.01, fade_out=0.1)
bed(SFX['m_susp'], 12.9, 15.0, 0.0, -17, -11, fade_in=0.05, fade_out=0.1)
bed(SFX['m_pizz'], 15.02, 19.8, 12.0, -19, -13, fade_in=0.05, fade_out=0.1)
bed(SFX['m_susp'], 19.84, 26.4, 3.0, -17, -11, fade_in=0.1, fade_out=0.1)
bed(SFX['m_pizz'], 26.5, 38.7, 19.0, -18, -12, fade_in=0.05, fade_out=0.12)
bed(SFX['m_epic'], 38.8, 49.3, 8.0, -18, -12, fade_in=0.15, fade_out=0.08)
bed(SFX['m_susp'], 49.45, 51.84, 0.0, -18, -12, fade_in=0.05, fade_out=0.02)     # stops dead: they did not do it with one push
bed(SFX['m_epic'], 52.3, 73.0, 20.0, -18, -11, fade_in=0.05, fade_out=0.12)       # silence on "and the best part?"
bed(SFX['m_epic'], 74.0, TOTAL, 44.0, -18, -9, fade_in=0.05, fade_out=0.06)
for a, b, o, g in ((0, 6.9, 0, -28), (9.16, 12.9, 8, -27), (12.9, 15.0, 14, -19), (15.06, 19.86, 24, -26), (19.86, 26.5, 34, -18), (30.86, 32.0, 50, -28), (35.4, 38.8, 55, -28), (49.3, 52.2, 60, -28), (61.16, 73.1, 20, -28), (73.12, TOTAL, 40, -24)): bed(SFX['waves'], a, b, o, g, g + 5, fade_in=0.08, fade_out=0.1)
for a, b, o in ((2.44, 6.9, 5), (9.16, 13.8, 20), (16.76, 19.8, 44), (30.86, 33.6, 60), (63.52, 72.9, 80)): bed(SFX['gulls'], a, b, o, -31, -25, fade_in=0.08, fade_out=0.2)
for a, b, o, g in ((0.6, 3.8, 5, -16), (5.52, 6.9, 12, -16), (52.4, 56.6, 20, -17), (61.2, 62.4, 30, -17), (65.4, 66.75, 40, -17)): bed(SFX['rumble'], a, b, o, g, g + 3, fade_in=0.15, fade_out=0.15)

# --- action sounds (time = when the sound hits) ---
def onset(x):      # seconds to the loudest 10 ms
    m = np.abs(x).mean(1); k = len(m) // 480 * 480; return float(np.argmax((m[:k].reshape(-1, 480) ** 2).mean(1))) * 0.01
HP, WP = min(onset(hit), 0.6), onset(whoosh)
def pop(t, g=-12): on("pop", t, g, 0.18, 0.02)
def boom(t, g, d=1.2): place(hit, t - HP, src_from=0.0, dur=d + HP, gain_db=g, fade_in=0.0, fade_out=d * 0.5)
def on(n, t, g, d, lead=0.06):   # the loudest moment of sound n lands on t
    x = SFX[n]; o = onset(x); l = min(lead, o, t); place(x, t - l, src_from=o - l, dur=d + l, gain_db=g, fade_in=min(0.02, l / 2 + 0.001), fade_out=d * 0.5)
pop(0.96, -14); on('boing', 1.22, -14, 0.25); on('gasp', 1.62, -13, 0.6, 0.1)
on('horn', 2.6, -19, 0.9, 0.1); boom(3.2, -13, 0.8)
on('stamp', 4.22, -5, 0.25, 0.02); on('fail', 4.24, -20, 0.4, 0.05)
on('stamp', 5.02, -5, 0.25, 0.02); on('clank', 5.05, -16, 0.4, 0.03)
boom(6.16, -7, 1.0); pop(6.14, -9)
on('page', 7.05, -14, 0.4); on('marker', 7.3, -20, 0.8, 0.1); on('stamp', 8.32, -9, 0.2, 0.02); pop(8.56, -7); on('ding', 8.62, -18, 0.6)
for i in range(9): on('ratchet', 9.25 + i * 0.115, -21, 0.09, 0.01)
on('ding', 10.32, -19, 0.4); pop(10.66, -9); on('sparkle', 11.1, -19, 0.8)
on('boing', 12.35, -19, 0.25)
on('crash', 13.36, -10, 1.0, 0.1); on('crash', 13.95, -12, 1.0, 0.1); on('gasp', 14.4, -16, 0.6, 0.1)
on('switch', 15.1, -14, 0.3, 0.05); on('stamp', 15.76, -4, 0.24, 0.02); boom(15.78, -12, 0.7); on('cheer', 16.0, -19, 0.9, 0.2)
for i in range(12): on('ratchet', 16.95 + i * 0.13, -20, 0.1, 0.01)
on('ding', 18.55, -17, 0.5); on('sparkle', 19.0, -21, 0.7)
pop(19.98, -10)
for i in range(13): on('ratchet', 20.05 + i * 0.14, -20, 0.1, 0.01)
on('crash', 21.05, -14, 1.0, 0.1); on('crash', 22.2, -8, 1.0, 0.1); on('crash', 23.05, -7, 0.8, 0.1); on('crash', 23.6, -9, 0.9, 0.1); boom(23.05, -14, 0.8)
on('page', 24.4, -17, 0.4)
on('stamp', 25.4, -3, 0.24, 0.02); boom(25.41, -6, 1.1); on('crash', 25.56, -12, 0.9, 0.1)
on('boing', 26.75, -15, 0.25); on('marker', 27.8, -16, 0.6, 0.1); on('ding', 28.42, -19, 0.4)
on('fail', 29.0, -15, 0.8, 0.1)
on('marker', 30.2, -16, 0.55, 0.1); on('ding', 30.75, -18, 0.4)
boom(31.3, -13, 0.8)
on('boing', 32.3, -14, 0.25); on('boing', 33.0, -14, 0.25)
boom(34.56, -4, 1.1); on('stamp', 34.56, -4, 0.2, 0.02); on('boing', 34.62, -8, 0.26, 0.02); on('gasp', 34.85, -17, 0.5, 0.1)
pop(35.45, -10); on('elephant', 35.75, -12, 0.8, 0.15); pop(35.64, -10)
for i in range(9): on('ratchet', 36.85 + i * 0.13, -20, 0.1, 0.01)
on('ding', 38.02, -16, 0.6)
place(SFX['rumble'], 39.5, src_from=10.0, dur=1.05, gain_db=-14, fade_in=0.05, fade_out=0.15)
for i in range(5): on('scratch', 39.55 + i * 0.2, -19, 0.17, 0.04)
on('clank', 40.55, -11, 0.5, 0.03)
place(SFX['hydra'], 41.15, src_from=0.2, dur=0.95, gain_db=-13, fade_in=0.05, fade_out=0.15); pop(41.34, -12); pop(41.4, -12)
place(SFX['hydra'], 42.12, src_from=1.2, dur=1.3, gain_db=-12, fade_in=0.05, fade_out=0.2); pop(42.98, -8)
for i in range(6): on('clank', 44.2 + i * 0.1, -18, 0.1, 0.01)
for i in range(4): on('clank', 44.95 + i * 0.12, -14, 0.14, 0.01)
on('sparkle', 45.95, -20, 0.6); on('stamp', 46.42, -7, 0.2, 0.02); on('clank', 46.44, -14, 0.5, 0.03)
for i in range(6): pop(47.64 + i * 0.05, -14)
pop(47.82, -8); on('clank', 48.44, -10, 0.5, 0.03); pop(48.44, -9)
on('ding', 49.84, -17, 0.5)
for i in range(4): on('stamp', 50.7 + i * 0.3, -18, 0.15, 0.02)
pop(51.36, -8); on('stamp', 51.88, -2, 0.25, 0.02); on('fail', 51.9, -18, 0.35, 0.05)
on('sparkle', 52.55, -13, 0.9); on('ding', 52.55, -13, 0.6); boom(52.5, -12, 0.8)
place(SFX['hydra'], 52.6, src_from=0.4, dur=0.95, gain_db=-12, fade_in=0.05, fade_out=0.15); pop(52.98, -9)
place(SFX['hydra'], 53.75, src_from=1.6, dur=1.0, gain_db=-14, fade_in=0.05, fade_out=0.2)
for i in range(3):
    t = 54.9 + i * 0.62; place(SFX['hydra'], t, src_from=0.4 + i, dur=0.4, gain_db=-13, fade_in=0.03, fade_out=0.08); on('clank', t + 0.42, -11, 0.18, 0.02); on('ding', t + 0.44, -19, 0.2, 0.02)
for i in range(8): on('beep', 56.95 + i * 0.12, -21, 0.09, 0.01)
pop(57.32, -9)
for i in range(4): on('beep', 58.1 + i * 0.3, -21, 0.1, 0.01)
on('ding', 59.0, -19, 0.4)
for i in range(13): on('page', 59.55 + i * 0.112, -17, 0.1, 0.02)
for i in range(9): on('ratchet', 61.25 + i * 0.12, -20, 0.1, 0.01)
on('stamp', 62.38, -3, 0.24, 0.02); boom(62.39, -7, 1.0); on('cheer', 62.75, -14, 1.1, 0.3)
on('page', 63.6, -11, 0.4); on('stamp', 63.78, -9, 0.2, 0.02)
boom(66.75, -8, 0.9); on('cheer', 67.0, -14, 1.3, 0.3); on('ding', 66.85, -16, 0.6)
for i in range(6): on('ratchet', 67.55 + i * 0.13, -20, 0.1, 0.01)
on('ding', 68.36, -16, 0.6); pop(67.64, -12)
on('stamp', 69.96, -6, 0.2, 0.02); boom(69.97, -13, 0.7)
on('gasp', 71.85, -17, 0.4, 0.1); on('stamp', 72.32, -2, 0.25, 0.02); on('clank', 72.33, -11, 0.5, 0.03)
on('switch', 74.4, -10, 0.3, 0.05); on('sparkle', 74.6, -17, 1.0)
on('sparkle', 76.1, -14, 1.0); on('ding', 76.12, -13, 0.7)

# --- a sound on every transition (out/cuts.json comes from `node render.mjs --cuts`, so picture and sound never drift apart) ---
for t, kind in json.load(open(os.path.join(os.path.dirname(__file__), '..', 'out', 'cuts.json'))):
    k = kind.split()[0]; g = {'whip': -12, 'zoom': -13}.get(k, -19)
    t0 = t - WP
    place(whoosh, max(0, t0), src_from=max(0, -t0), dur=WP + 0.45, gain_db=g, fade_in=0.05, fade_out=0.3)      # its peak lands on the cut

mix = voice + bus
peak = np.abs(mix).max()
if peak > 0.98: mix *= 0.98 / peak
out = f'{D}/mix_pre.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', out], input=mix.astype(np.float32).tobytes())
print('wrote', out, f'{len(mix)/SR:.2f}s  sfx-bus peak {20*np.log10(np.abs(bus).max()+1e-9):.1f} dBFS')
