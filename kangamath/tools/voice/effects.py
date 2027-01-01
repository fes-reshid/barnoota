"""Makes sound/effects.mp3: python3 effects.py <folder of the SFX Kit package> <folder for the file>

The sounds are real ones from "SFX Kit by Wyzowl" (CC0, free for any use), from npm: @fastmotion/sfx. None of them is music.
"""
import subprocess, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pack
KIT, OUT = sys.argv[1], sys.argv[2]; RATE = 44100
MIX = {      # name: [(seconds, sound, loudness), ...]
    'tap': [(0, 'pops/pop-small-in', .8)],                                                     # a small soft pop
    'hop': [(0, 'whooshes/whoosh-fast-soft', 1)],                                              # Kanga takes off: a puff of air
    'land': [(0, 'impacts/impact-medium-soft', .85)],                                          # and lands: a soft, padded thud
    'pat': [(0, 'impacts/impact-light-soft', .7)],                                             # the joey lands
    'right': [(0, 'shimmers/shimmer-short-sparkle', 1), (0, 'whooshes/whoosh-fast-soft', .8), (.46, 'impacts/impact-medium-soft', .6)],      # glints, a hop and a landing
    'no': [(0, 'notifications/notification-failure-knock', 1)],                                # two gentle wooden knocks
    'coin': [(0, 'money/money-coin-stack', 1)],                                                # coins set down one by one
    'go': [(0, 'whooshes/whoosh-medium-soft', 1.1), (.2, 'shimmers/shimmer-medium-soft', 1)],  # the Play button
    'cheer': [(0, 'celebration/celebration-popper', .6), (.06, 'shimmers/shimmer-medium-sparkle', .8), (.3, 'celebration/celebration-applause-small', 1)],      # a party popper and warm clapping
}


def sound(name):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{KIT}/sounds/{name}.flac', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(out, 'float32').astype('float64')


clips = {}
for k, parts in MIX.items():
    got = [(int(t * RATE), sound(s) * v) for t, s, v in parts]; x = np.zeros(max(a + len(s) for a, s in got))
    for a, s in got: x[a:a + len(s)] += s
    x *= min(1, .8 / np.abs(x).max()); clips[k] = x
index, size = pack.write(f'{OUT}/effects.mp3', clips, RATE, 96)
for k, x in clips.items(): print(f'{k:6s} {len(x) / RATE:.2f} s  peak {np.abs(x).max():.2f}')
print(size, 'bytes')
