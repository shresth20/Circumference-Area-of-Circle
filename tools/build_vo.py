#!/usr/bin/env python3
"""Swifty's voice-over: one recording of the whole script cut into the game's clips.

    python3 tools/build_vo.py <master.mp3> [tools/vo/words.json]

The master is one take of every spoken line, in the order `spoken()` lists
them (each distinct line once). words.json is its transcript with word
timestamps: [[word, start_s, end_s], ...], made on this computer with an
open-source speech-to-text model (faster-whisper "small.en"); no online
service is called by this script.

For each spoken key it writes:
  assets/VO/en/<key>.webm        the line, trimmed (Opus in WebM, 48 kHz mono)
  voiceOver.en.files[key]        its file (keys sharing a line share a clip)
  voiceOver.en.cues[key]         when each word of the line (as the Typer
                                 cuts it: a word plus its spaces) is heard,
                                 in ms from the clip's start
then rebuilds locales/locales.js. js/pages.js types each word as it is heard
and fires each animation beat (onPhrase) on the word that names it.

Needs python3 with numpy, and ffmpeg (libopus) on PATH. Build-time only:
its output is committed, so the game never needs it.
"""
import difflib
import json
import os
import re
import subprocess
import sys

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOC = os.path.join(ROOT, 'locales', 'locales.json')
OUT = os.path.join(ROOT, 'assets', 'VO', 'en')
SR = 48000

# keys that are labels, options or screen-reader text: never spoken
NOT_SAID = ('lbl', 'opt', 'sym', 'th', 'a11y', 'eTitle', 'eC', 'eA',
            'p3ColsC', 'p3ColsD', 'p3ColsDiv', 'p3Row1About', 'p3Row1Cue',
            'c1Row2', 'c1Put', 'c1Row3', 'q1Row')
FEEDBACK = ['fbCorrect', 'fbNotQuite', 'fbAutoRight', 'praiseWellDone',
            'praiseExcellent', 'praiseAwesome', 'praiseFantastic', 'praisePerfect']


def spoken(en):
    """[(text, [keys])] in recording order."""
    keys = list(en)
    keys = keys[keys.index('p01Hey'):]
    keys = [k for k in keys if k in ('e1', 'e2') or not k.startswith(NOT_SAID)]
    keys += FEEDBACK
    order, by = [], {}
    for k in keys:
        v = en[k]
        if not isinstance(v, str):
            continue
        if v not in by:
            by[v] = []
            order.append(v)
        by[v].append(k)
    return [(v, by[v]) for v in order]


# ---------- words to comparable tokens ----------
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()


def say_int(n):
    if n < 20:
        return [ONES[n]]
    if n < 100:
        return [TENS[n // 10]] + (say_int(n % 10) if n % 10 else [])
    if n < 1000:
        return say_int(n // 100) + ['hundred'] + (['and'] + say_int(n % 100) if n % 100 else [])
    return say_int(n // 1000) + ['thousand'] + (say_int(n % 1000) if n % 1000 else [])


SAME = {'centre': 'center', 'centres': 'centers', 'centimetres': 'centimeters',
        'centimetre': 'centimeter', 'metres': 'meters', 'metre': 'meter',
        'learnt': 'learned', 'cm': 'centimeters', 'm': 'meters', 'riyas': 'rias'}


def tokens(word):
    w = word.lower().replace('π', ' pi ').replace('’', "'")
    w = re.sub(r'(\d),(\d{3})', r'\1\2', w)
    out = []
    for part in re.split(r'[\s\-–]+', w):
        if re.fullmatch(r'[.,]\d+', part):          # ".14" of "3 .14"
            out += ['point'] + [ONES[int(c)] for c in part[1:]] if part[0] == '.' else say_int(int(part[1:]))
            continue
        for p in re.findall(r'\d+(?:\.\d+)?|[a-z\']+', part):
            if p[0].isdigit():
                if '.' in p:
                    a, b = p.split('.')
                    out += say_int(int(a)) + ['point'] + [ONES[int(c)] for c in b]
                else:
                    out += say_int(int(p))
            else:
                p = p.replace("'", '')
                if p:
                    out.append(SAME.get(p, p))
    return out


# ---------- audio ----------
def decode(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def db_frames(x, hop):
    n = len(x) // hop
    f = x[:n * hop].reshape(n, hop)
    return 20 * np.log10(np.sqrt((f ** 2).mean(axis=1)) + 1e-9)


def main():
    master = sys.argv[1]
    words_path = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'tools', 'vo', 'words.json')
    data = json.load(open(LOC, encoding='utf-8'))
    en = data['en']
    lines = spoken(en)
    heard = json.load(open(words_path))

    # transcript tokens -> word index
    tt, tw = [], []
    for i, (w, _s, _e) in enumerate(heard):
        for t in tokens(w):
            tt.append(t)
            tw.append(i)
    # script tokens -> (line, display word)
    et, ew = [], []
    shown = []
    for li, (text, _keys) in enumerate(lines):
        dw = re.findall(r'\S+\s*', text)
        shown.append(dw)
        for wi, w in enumerate(dw):
            for t in tokens(w):
                et.append(t)
                ew.append((li, wi))

    sm = difflib.SequenceMatcher(None, et, tt, autojunk=False)
    hit = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            hit[a + k] = tw[b + k]
    print('matched %d of %d script tokens' % (len(hit), len(et)))

    # per line: each display word's start, and the line's end
    starts = [[None] * len(dw) for dw in shown]
    ends = [None] * len(lines)
    seen_tok = [[0, 0] for _ in lines]
    used = [set() for _ in lines]
    for i, (li, wi) in enumerate(ew):
        seen_tok[li][0] += 1
        if i in hit:
            seen_tok[li][1] += 1
            hw = heard[hit[i]]
            # several shown words said as one heard word ("twenty-two" for
            # "22") share it: only the first takes its start, the rest are
            # spread over it below
            if starts[li][wi] is None and hit[i] not in used[li]:
                starts[li][wi] = hw[1]
            used[li].add(hit[i])
            ends[li] = hw[2] if ends[li] is None else max(ends[li], hw[2])

    x = decode(master)
    hop = SR // 100                                   # 10 ms frames
    db = db_frames(x, hop)
    thr = max(-50.0, np.percentile(db, 98) - 38)
    loud = db > thr

    QUIET = 12                                        # a pause: >= 120 ms below thr

    def onset(t, floor):
        """the first loud frame after the last pause before t"""
        f, run = int(t * 100), 0
        while f > int(floor * 100):
            run = run + 1 if not loud[f - 1] else 0
            if run >= QUIET:
                break
            f -= 1
        while f < len(loud) - 1 and not loud[f]:
            f += 1
        return f / 100

    def offset(t, ceil):
        """the end of the last loud frame before the first pause after t"""
        f, run, last = int(t * 100), 0, int(t * 100)
        while f < min(len(loud), int(ceil * 100)):
            if loud[f]:
                run, last = 0, f + 1
            else:
                run += 1
                if run >= QUIET:
                    break
            f += 1
        return last / 100

    def islands(a, b):
        """[start, end] of each stretch of speech between pauses in a..b"""
        out, f, cur, run = [], int(a * 100), None, 0
        for f in range(int(a * 100), min(len(loud), int(b * 100))):
            if loud[f]:
                if cur is None:
                    cur = [f / 100, f / 100]
                cur[1], run = (f + 1) / 100, 0
            elif cur is not None:
                run += 1
                if run >= QUIET:
                    out.append(cur)
                    cur, run = None, 0
        if cur is not None:
            out.append(cur)
        return out

    bad = []
    spans = []
    for li in range(len(lines)):
        total, got = seen_tok[li]
        st = starts[li]
        if st[0] is None or ends[li] is None or got < total * 0.6:
            bad.append((li, lines[li][0], got, total))
            spans.append(None)
            continue
        spans.append([st[0], ends[li]])
    li = 0
    while li < len(spans):
        if spans[li] is None and li > 0 and spans[li - 1]:
            j = li
            while j < len(spans) and spans[j] is None:
                j += 1
            a = spans[li - 1][0]
            b = spans[j][1] if j < len(spans) else len(x) / SR
            isl = islands(a - 0.05, b + 0.3)
            if len(isl) == j - li + 1 + (1 if j < len(spans) else 0):
                for n, k in enumerate(range(li - 1, min(j + 1, len(spans)))):
                    spans[k] = list(isl[n])
                    starts[k] = [isl[n][0]] + [None] * (len(starts[k]) - 1)
                bad = [t for t in bad if not (li <= t[0] < j)]
                print('placed from the pauses:', [lines[k][0] for k in range(li - 1, min(j + 1, len(spans)))])
            li = j
        li += 1
    if bad:
        for li, text, got, total in bad:
            print('NOT FOUND in the recording (%d/%d words): %s' % (got, total, text))

    def longest_pause(a, b):
        """(start, end) of the longest quiet run in a..b, or None"""
        best, f0, run = None, None, 0
        for f in range(int(a * 100), min(len(loud), int(b * 100))):
            if not loud[f]:
                if run == 0:
                    f0 = f
                run += 1
                if best is None or run > best[1] - best[0]:
                    best = (f0, f + 1)
            else:
                run = 0
        return (best[0] / 100, best[1] / 100) if best and best[1] - best[0] >= 8 else None

    os.makedirs(OUT, exist_ok=True)
    vo = data['voiceOver']['en']
    files, cues = {}, {}
    report = []
    real = [i for i, s in enumerate(spans) if s]
    for n, li in enumerate(real):
        text, keys = lines[li]
        s0, s1 = spans[li]
        prev_end = spans[real[n - 1]][1] if n else 0.0
        next_start = spans[real[n + 1]][0] if n + 1 < len(real) else len(x) / SR
        lo = (prev_end + s0) / 2 if n else max(0.0, s0 - 0.5)
        hi = (s1 + next_start) / 2 if n + 1 < len(real) else min(len(x) / SR, s1 + 0.6)
        # the break before this line is the longest pause around it: the
        # transcript's word edges there can be off by half a second
        gap = longest_pause(prev_end - 0.3, s0 + 0.8) if n else None
        on = gap[1] if gap else max(lo, onset(s0 + 0.08, lo))
        if gap:
            lo = max(gap[0], gap[1] - 0.5)
        gap2 = longest_pause(s1 - 0.3, next_start + 0.8) if n + 1 < len(real) else None
        off = gap2[0] if gap2 else min(hi, max(s1, offset(s1 - 0.1, hi)))
        if gap2:
            hi = min(gap2[1], gap2[0] + 0.5)
        c0 = max(lo, on - 0.06)
        c1 = min(hi, off + 0.14)
        # each display word: its heard start, unheard ones placed between
        st = list(starts[li])
        st[0] = on
        last = st[0]
        for i in range(1, len(st)):
            if st[i] is not None:
                st[i] = max(st[i], last)
                last = st[i]
        known = [i for i, v in enumerate(st) if v is not None]
        for i in range(len(st)):
            if st[i] is None:
                a = max(k for k in known if k < i)
                bs = [k for k in known if k > i]
                if bs:
                    b = bs[0]
                    st[i] = st[a] + (st[b] - st[a]) * (i - a) / (b - a)
                else:
                    st[i] = st[a] + 0.25 * (i - a)
        ms = [int(round(max(0.0, v - c0) * 1000)) for v in st]
        name = keys[0] + '.webm'
        dur = c1 - c0
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', '%.3f' % c0, '-t', '%.3f' % dur,
                        '-i', master, '-ac', '1', '-ar', '48000',
                        '-af', 'afade=t=in:d=0.015,afade=t=out:st=%.3f:d=0.04' % max(0, dur - 0.04),
                        '-c:a', 'libopus', '-b:a', '48k', '-application', 'voip',
                        os.path.join(OUT, name)], check=True)
        for k in keys:
            files[k] = name
            cues[k] = ms
        report.append('%6.2fs %-18s %s' % (dur, keys[0], text))

    vo['files'] = files
    vo['cues'] = cues
    vo['rev'] = str(int(vo.get('rev') or '1') + 1)
    with open(LOC, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')
    with open(os.path.join(ROOT, 'locales', 'locales.js'), 'w', encoding='utf-8') as f:
        f.write('window.GAME_LOCALES=')
        f.write(open(LOC, encoding='utf-8').read())
        f.write(';\n')
    print('\n'.join(report))
    print('%d clips for %d keys, rev %s' % (len(set(files.values())), len(files), vo['rev']))


if __name__ == '__main__':
    main()
