"""Records the narrator for the whole game and packs the sound files (about half an hour on 4 cores the first time).

    node list.js > work/list.json
    MODELS=<folder, see speak.py> python record.py work ../../sound
    node ../check-voice.js

work/ keeps every spoken sentence, so a second run only speaks what is new. effects.py makes the remaining file, effects.mp3.
"""
import json, os, re, subprocess, sys
from multiprocessing import Pool
import numpy as np
import pack, speak

WORK, OUT = sys.argv[1], sys.argv[2]; KBPS = 48; HERE = os.path.dirname(os.path.abspath(__file__))
NUMBER = re.compile(r'^_?(\d+( hundred( and)?| thousand( and)?)?|point \d|thousand( and)?)[_,.]$')      # shared by Years 1 to 7
QUICK = {'Ready to hop?', 'Well done!', 'Great thinking!', 'Fantastic!', 'Super hopping!', 'Three stars!'}      # these sound better a little faster


def one(c): return c['k'], speak.recording(c, WORK + '/cache')


def lines():
    """the set lines of the opening screen, praise and the finish screen"""
    said = subprocess.run(['node', '-e', "require('../../js/say.js'); const l = globalThis.Say.LINES; console.log(JSON.stringify([l.hello, ...l.hop, ...l.praise, ...l.well, ...l.stars].filter(Boolean)))"], cwd=HERE, capture_output=True, text=True, check=True).stdout; out = {}
    for t in json.loads(said):
        ph, _ = speak.letters(t.replace('’', "'").replace('KangaMath', 'Kanga Math')); out[t] = speak.trim(speak.level(speak.voice(ph, 1 if t in QUICK else speak.SPEED)[0]))
    return out


if __name__ == '__main__':
    os.makedirs(WORK + '/cache', exist_ok=True); os.makedirs(OUT, exist_ok=True); todo = json.load(open(WORK + '/list.json')); done = {}
    with Pool(4) as pool:
        for k, x in pool.imap_unordered(one, todo, 8):
            done[k] = x
            if len(done) % 100 == 0: print(len(done), 'of', len(todo), flush=True)
    files = {'lines': lines(), 'numbers': {c['k']: done[c['k']] for c in todo if NUMBER.match(c['k']) and any(c['l'])}}
    for y in range(8): files[f'year-{y}'] = {c['k']: done[c['k']] for c in todo if y in c['l'] and (y == 0 or not NUMBER.match(c['k']))}
    for name, clips in files.items(): print(f"{name:8s} {len(clips):4d} recordings {sum(map(len, clips.values())) / speak.R / 60:5.1f} minutes {pack.write(f'{OUT}/{name}.mp3', clips, speak.R, 64 if name == 'lines' else KBPS)[1] / 1e6:.2f} MB", flush=True)
