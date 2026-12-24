#!/usr/bin/env python3
"""Music bed + SFX cued from storyboard.json -> audio.wav (mastered to about -14 LUFS by ffmpeg).
Usage: python3 make_audio.py project_dir"""
import json, sys, wave, subprocess, numpy as np
d = sys.argv[1]; b = json.load(open(f'{d}/storyboard.json'))
SR = 44100; D = b['duration']; out = np.zeros(int(SR * D)); rs = np.random.RandomState(7)
def add(t, sig, gain):
    i = int(t * SR); n = min(len(sig), len(out) - i)
    if n > 0: out[i:i+n] += sig[:n] * gain
def tone(f, dur, kind='tri', decay=6.0):
    t = np.arange(int(dur * SR)) / SR; p = (t * f) % 1
    w = 4*np.abs(p-.5)-1 if kind == 'tri' else np.where(p < .25, 1.0, -1.0) if kind == 'sq' else np.sin(2*np.pi*p)
    return w * np.exp(-decay * t) * np.minimum(1, t * 400)
def noise(dur, decay, lp=1):
    n = np.convolve(rs.uniform(-1, 1, int(dur * SR)), np.ones(lp)/lp, 'same')
    return n * np.exp(-decay * np.arange(len(n)) / SR)
bpm = 120; beat = 60 / bpm
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [[53,57,60,64], [50,53,57,60], [46,50,53,57], [48,52,55,58]]   # Fmaj7 Dm7 Bbmaj7 C7
for k in range(int(D / (beat/2))):
    t = k * beat / 2; ch = chords[int(t // (beat*4)) % 4]
    add(t, tone(midi(ch[[0,2,1,3,2,1,3,2][k % 8]] + 12), .3, 'sq', 11), .07)
    if k % 2 == 0: add(t, tone(midi(ch[0] - 12), .45, 'tri', 5), .30); 
    if k % 4 == 0: add(t, tone(58, .18, 'sin', 22), .55)
    if k % 4 == 2: add(t, noise(.14, 30, 3), .22)
    add(t, noise(.04, 90), .07)
for i, s in enumerate(b['speed'][1:]):                                   # ratchet tick per speed step
    up = s['factor'] > b['speed'][i]['factor']
    add(s['t'], tone(1500 - 110*np.log2(s['factor']) if up else 600 + 110*(6-np.log2(s['factor'])), .09, 'sq', 45), .28)
for t in b['cutaway']: 
    n = noise(.5, 0.1, 9); add(t - .15, n * np.sin(np.linspace(0, np.pi, len(n))) ** 2, .8)
for x in b['titles'][1:]: add(x['t'], tone(880, .07, 'sq', 40), .2); add(x['t'] + .06, tone(1320, .1, 'sq', 35), .2)
for x in b['labels']: add(x['t'], tone(2100, .05, 'tri', 60), .25)

for x in b['bursts']: add(x['t'], tone(660, .35, 'sin', 9), .3)
out = out / np.abs(out).max() * 0.9
with wave.open(f'{d}/raw.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{d}/raw.wav','-af','loudnorm=I=-14:TP=-2.0:LRA=7','-ac','2','-ar','48000',f'{d}/audio.wav'], check=True)
import os; os.remove(f'{d}/raw.wav'); print('audio.wav', D, 's')
