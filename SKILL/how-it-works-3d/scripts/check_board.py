#!/usr/bin/env python3
"""Direction gate. Usage: python3 check_board.py storyboard.json  (exit 1 on any failure)"""
import json, sys
b = json.load(open(sys.argv[1])); D = b['duration']; bad = []
def need(ok, msg):
    if not ok: bad.append(msg)
T, S, C = b['titles'], b['speed'], b['camera']
need(T[0]['t'] == 0 and any(l.get('hi') for l in T[0]['lines']) and T[0]['sub'], 'frame 0 needs headline, accent line, support line')
need(S[0]['factor'] == 1 and S[-1]['factor'] == 1, 'start and end at real speed')
need(any(s['factor'] > 1 and s['t'] <= 3 for s in S), 'slow-down must begin by 3s')
need(all(max(a['factor'], c['factor']) == 2 * min(a['factor'], c['factor']) for a, c in zip(S, S[1:])), 'speed steps must be x2')
P = b['phase']
need(P[0] == [0, 0] and P[-1][0] == D and P[-1][1] == int(P[-1][1]), 'phase runs from [0,0] to [duration, whole number]')
need(all(c[0] > a[0] and c[1] >= a[1] for a, c in zip(P, P[1:])), 'phase keys must only move forward')
steps = [x['step'] for x in T if x.get('step')]
need(3 <= len(steps) <= 6 and steps == list(range(1, len(steps) + 1)), '3-6 numbered steps in order')
for a, c in zip(T, T[1:]): need(c['t'] - a['t'] >= 1.5, f"headline at {a['t']}s is under 1.5s")
for x in T:
    for l in x['lines']: need(len(l['t']) <= 14, f"headline line too long: {l['t']}")
    need(len(x['sub']) <= 46, f"support line too long: {x['sub']}")
for x in b['labels']:
    need(x['end'] - x['t'] >= 1.2, f"callout {x['text']} under 1.2s")
    need(sum(y['t'] < x['end'] and x['t'] < y['end'] for y in b['labels']) <= 3, 'more than 3 callouts together')
need(T[-1]['lines'] == T[0]['lines'] and T[-1].get('loop'), 'last headline repeats the first')
need(all(C[0][k] == C[-1][k] for k in ('pos', 'look', 'focus', 'aperture')) and C[-1]['t'] == D, 'camera returns to frame 0')
need(all('focus' in k and 'aperture' in k for k in C), 'every camera key needs focus and aperture')
print('\n'.join('FAIL ' + m for m in bad) or 'PASS'); sys.exit(1 if bad else 0)
