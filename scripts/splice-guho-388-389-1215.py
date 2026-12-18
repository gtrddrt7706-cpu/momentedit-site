#!/usr/bin/env python3
# ★[GUHO_SPLICE_1215 CEO 12/15 20:58 «388 · 389 = ① · 그대로»] 온라인 폐식 인사 388 · 389
#   본문 = 대표님 11/30 고른 4차 판(picks/<slug>/4차_본문원본_<sha>.mp3 · 받은 소리 그대로)
#   구호 «신랑 신부, 하객 여러분께 인사!» = 문장 창고 한 판(108 · 185 · 186 · 187 과 같은 flac) — 4차 판 안 구호만 걷어 갈아 끼운다(GUHO_ONE_TAKE)
#   앞 문장 → 구호 쉼 = 4차 판의 그 쉼 그대로 · 구호 크기 = 4차 판 구호 말소리 중앙값에 맞춤(크기만) · 높이 · 빠르기 손대지 않음
#   꼬리 0.40초 · 5ms 페이드 · 같은 입력이면 같은 결과 · 쓰기: python3 scripts/splice-guho-388-389-1215.py [--check]
import os, sys, glob, subprocess, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = os.path.join(ROOT, 'assets/audio/narration'); SR = 48000; TAIL = 0.40
GUHO = os.path.join(ROOT, 'assets/audio/_src/186_narr-close-bow-ex3/3.flac')
SLUGS = ['387_narr-close-bow-ex2-online', '388_narr-close-bow-ex3-online', '389_narr-close-bow-ex4-online']   # 387 = CEO 12/18 21:12 ② 같은 방식(본문 = 12/15 엔진 고른 판 P0261)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, dtype=np.float32).copy()
def save(x, f): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', str(SR), '-ac', '1', f], input=x.astype(np.float32).tobytes(), check=True)
def frames_db(x, w=0.01):
    n = int(SR * w); m = len(x) // n; f = x[:m * n].reshape(m, n); return 20 * np.log10(np.sqrt((f ** 2).mean(1)) + 1e-9), n
def speech(x, thr=-60):
    db, n = frames_db(x); i = np.where(db > thr)[0]; return i[0] * n / SR, (i[-1] + 1) * n / SR
def runs(x, thr=-45, gap=0.45):
    db, n = frames_db(x); on = db > thr; segs = []; i = 0; m = len(on); g = int(gap / 0.01)
    while i < m:
        if on[i]:
            j = i
            while j < m and (on[j] or on[j:j + g].any()): j += 1
            segs.append([i * n / SR, j * n / SR]); i = j
        else: i += 1
    return segs
def med(x):
    db, _ = frames_db(x, 0.02); v = db[db > -40]; return float(np.median(v)) if len(v) else -30.0
S = lambda t: int(round(t * SR))
def build(slug):
    src = sorted(glob.glob(os.path.join(ROOT, 'assets/audio/_src/picks', slug, '*_본문원본_*.mp3')))[0]
    x = load(src); g = runs(x); c0, c1 = g[-1]; assert 2.0 < c1 - c0 < 3.6, (slug, '구호 길이', g[-1])
    u = load(GUHO); a, b = speech(u); u = u[max(0, S(a - 0.02)):S(b + 0.02)]
    u = u * (10 ** ((med(x[S(c0):S(c1)]) - med(u)) / 20))
    fi = int(0.005 * SR); u[:fi] *= np.linspace(0, 1, fi); u[-fi:] *= np.linspace(1, 0, fi)
    ua = runs(u)[0][0]   # 구호 말머리(−45)를 4차 판 구호 말머리 자리에 맞춘다 → 앞 쉼이 4차 판과 같다
    head = x[:S(c0 - ua)].copy(); head[-fi:] *= np.linspace(1, 0, fi)
    y = np.concatenate([head, u, np.zeros(S(TAIL), np.float32)])
    return y, src, c0 - g[-2][1]
if __name__ == '__main__':
    for slug in SLUGS:
        y, src, pre = build(slug); gg = runs(y)
        print(slug, round(len(y) / SR, 2), '초 · 구호 앞 쉼', round(gg[-1][0] - gg[-2][1], 2), '(4차 판', round(pre, 2), ')')
        if '--check' not in sys.argv: save(y, os.path.join(N, slug + '.mp3'))
