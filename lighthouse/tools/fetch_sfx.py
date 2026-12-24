"""Fetch this video's Epidemic Sound files from text files holding signed links (argv) into audio/sfx/."""
import re, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
N = {'7f3c8db5':'m_pizz','b9ebd7d6':'m_susp','aa5c7d76':'m_epic','93505bfe':'whoosh','6d82b75c':'hit','5c5c3085':'pop','86a42508':'boing','c7617c5a':'stamp','06dbcd9d':'ding','7f4a48d6':'waves','4db80e4f':'crash','45d90501':'gulls','e300b975':'rumble','8fb0f494':'hydra','9792b210':'clank','663d9cdd':'scratch','11f6b5c0':'sparkle','70bb6d68':'gasp','f1ccaf43':'cheer','aae0a758':'page','cfaa02f8':'marker','5a57cbea':'switch','bbcea671':'ratchet','28a7801c':'fail','65f4ee1c':'elephant','9f0a94ae':'horn','ca928db0':'beep'}
txt = ''.join(open(f, errors='ignore').read() for f in sys.argv[1:])
L = {m[1]: m[2] for m in re.finditer(r'epidemic_sound:([0-9a-f]{8})[^{}]{0,160}?(https://pdn\.epidemicsound\.com/[^"\\ ]+)', txt)}
def get(k): r = subprocess.run(['curl','-sS','-f','-m','50','-o',f'audio/sfx/{N[k]}.mp3',L[k]],capture_output=True,text=True); return N[k], r.returncode, r.stderr.strip()
print('missing links', [N[k] for k in N if k not in L])
with ThreadPoolExecutor(6) as ex:
    for r in ex.map(get, [k for k in N if k in L]): print(*r)
