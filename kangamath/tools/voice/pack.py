"""Puts many short recordings into one MP3 file: sound/<name>.mp3.

The file is a normal MP3 that any player can play from start to end. Its opening tag holds a list of what is inside,
{name: [first byte, number of bytes, number of samples]}, so the game can pick out one recording and decode only that.
"""
import json, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor

DELAY = 1105      # samples of silence that every MP3 encoder and decoder pair adds in front


def mp3(x, rate, kbps):
    cmd = ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-']
    return subprocess.run(cmd, input=np.asarray(x, 'float32').tobytes(), capture_output=True, check=True).stdout


def unmp3(data, rate):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-'], input=data, capture_output=True, check=True).stdout
    return np.frombuffer(out, 'float32')


def write(path, clips, rate, kbps):
    """clips: {name: samples}. The first one is always "-", a tick that tells the game how late this phone's decoder runs."""
    tick = np.zeros(int(rate * .2)); tick[len(tick) // 2] = .9; clips = {'-': tick, **clips}
    with ThreadPoolExecutor(4) as pool: data = list(pool.map(lambda x: mp3(x, rate, kbps), clips.values()))
    index, at = {}, 0
    for (k, x), d in zip(clips.items(), data): index[k] = [at, len(d), len(x)]; at += len(d)
    body = b'\x00kangamath\x00' + json.dumps({'rate': rate, 'clips': index}, separators=(',', ':'), ensure_ascii=True).encode()      # a TXXX tag: title, then text
    n = len(body); frame = b'TXXX' + n.to_bytes(4, 'big') + b'\x00\x00' + body; size = len(frame)
    head = b'ID3\x03\x00\x00' + bytes((size >> s) & 127 for s in (21, 14, 7, 0)) + frame
    assert len(head) < 65536, f'{path}: the list must fit in the first 64 KB, because js/sound.js fetches that much first'
    with open(path, 'wb') as f: f.write(head + b''.join(data))
    return index, len(head) + at


def read(path):
    """-> {name: samples}, rate (used by the checks)"""
    b = open(path, 'rb').read(); size = sum((v & 127) << s for v, s in zip(b[6:10], (21, 14, 7, 0))); d = json.loads(b[b.index(b'{', 20):10 + size]); base = 10 + size
    return b, base, d['clips'], d['rate']
