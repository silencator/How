"""voice_original.mp3 -> voice.wav: pauses over 0.24 s trimmed to 0.24 s (the beats in KEEP stay longer), then 1.2x with pitch kept."""
import subprocess, re, os
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
SRC, GAP, SPEED = 'audio/src/voice_original.mp3', 0.24, 1.2
KEEP = {8.421: 0.4, 20.514: 0.32, 24.109: 0.36, 61.803: 0.47, 64.188: 0.45, 89.377: 0.44, 90.479: 0.46}   # after 'The actual building', 'frighteningly close', '60 feet away', round 'the crazy part' and 'one giant push', round 'And the best part?'
err = subprocess.run(['ffmpeg','-hide_banner','-i',SRC,'-af','silencedetect=-38dB:d=0.24','-f','null','-'],capture_output=True,text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
dur = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',SRC],capture_output=True,text=True).stdout)
parts, a = [], 0.0
for s, e in zip(st, en):
    g = next((v for k, v in KEEP.items() if abs(k - s) < 0.1), GAP)
    if e - s <= g: continue
    parts.append((a, s + g/2)); a = e - g/2
parts.append((a, dur))
f = ''.join(f"[0:a]atrim={x:.4f}:{y:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st={y-x-0.004:.4f}:d=0.004[p{i}];" for i,(x,y) in enumerate(parts))
f += ''.join(f'[p{i}]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=0:a=1,atempo={SPEED}[o]'
subprocess.run(['ffmpeg','-y','-v','error','-i',SRC,'-filter_complex',f,'-map','[o]','-ar','48000','audio/voice.wav'],check=True)
