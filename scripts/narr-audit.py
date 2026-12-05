#!/usr/bin/env python3
# 나레이션 소리 전부 받아쓰기 대조 [NARR_AUDIT_1205] (J-1205-05 ③ · 1-0 설계 docs PR #240)
#
#   python3 scripts/narr-audit.py list  > _asr/files.txt          # 대상 파일(나레이션 mp3 · declare mp3 · _src 조각 flac)
#   python3 scripts/narr-audit.py hear  --shard 0/12 --map _asr/map.json --out _asr/part-0.tsv
#   python3 scripts/narr-audit.py join  _asr/part-*.tsv --out 나레이션_받아쓰기_<날짜>.tsv --md 나레이션_받아쓰기_<날짜>.md
#   python3 scripts/narr-audit.py print --out 지문표_<날짜>.tsv      # 지문 표(경로 · 번호 · 슬러그 · sha256 · 길이초 · 마지막 커밋 · 날짜)
#
# 점수 규칙(1-0 12/05 18:00): 한글 · 숫자만 남기고 숫자는 한글 읽기로 바꿔 difflib 비슷함 · 0.85 밑 = «다름».
#   3초 밑 소리는 낱말 일치(기준 글이 들린 말 안에 통째로 있으면 1.0 · 1-0 18:22).
#   기준 글: 엔진 화면 글(있으면) → 자리 글(_src 색인 · 조각만) → _recorded 글. 어느 것을 썼는지 «기준» 칸에 적는다.
#   받아쓰기는 틀릴 수 있다(숫자 · 고유명사) — 판정이 아니라 «먼저 들어 볼 순서»다 [ASR_TRUTH · CANT_HEAR].
import argparse, difflib, glob, hashlib, json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
LIMIT = 0.85
SHORT = 3.0   # 초 — 이보다 짧으면 기준 글이 들린 말 안에 통째로 있으면 같음

def files():
    out = sorted(glob.glob('assets/audio/narration/*.mp3', root_dir=ROOT))
    out += sorted(glob.glob('assets/audio/declare/*.mp3', root_dir=ROOT))
    out += sorted(glob.glob('assets/audio/_src/**/*.flac', root_dir=ROOT, recursive=True))
    return out

def no_slug(p):
    b = os.path.basename(p)
    if p.endswith('.flac'):
        d = os.path.basename(os.path.dirname(p)); m = re.match(r'^(\d+)_(.+)$', d)
        n = os.path.splitext(b)[0]
        return (m.group(1), m.group(2) + '#' + n) if m else ('', d + '#' + n)
    m = re.match(r'^(\d+)_(.+)\.mp3$', b)
    return (m.group(1), m.group(2)) if m else ('', os.path.splitext(b)[0])

# ── 숫자 → 한글 읽기(한자어 수) · 1-0 규칙 «숫자는 한글 읽기로»
D = '영일이삼사오육칠팔구'
def ko_num(s):
    n = int(s)
    if n == 0: return '영'
    out, units, big = '', ['', '십', '백', '천'], ['', '만', '억', '조']
    g = 0
    while n > 0:
        part, n = n % 10000, n // 10000
        if part:
            t = ''
            for i in range(3, -1, -1):
                dgt = part // (10 ** i) % 10
                if dgt: t += ('' if dgt == 1 and i > 0 else D[dgt]) + units[i]
            out = t + big[g] + out
        g += 1
    return out
def norm(s):
    s = re.sub(r'\d+', lambda m: ko_num(m.group(0)), str(s or ''))
    return re.sub(r'[^가-힣]', '', s)
def score(a, b, dur=None):
    if dur is not None and dur < SHORT:   # 1-0 12/05 18:22: 3초 밑은 낱말 일치(짧은 소리는 받아쓰기가 앞뒤를 덧붙여 비율이 흔들린다)
        na, nb = norm(a), norm(b)   # 띄어쓰기가 달라도 같게 — 한글만 남긴 기준 글이 들린 말 안에 통째로 있으면 같음
        if na and na in nb: return 1.0
    a, b = norm(a), norm(b)
    if not a or not b: return 0.0
    return round(difflib.SequenceMatcher(None, a, b, autojunk=False).ratio(), 3)

def src_text():
    """_src 조각의 자리 글 — 가장 가까운 _index.json 의 «<폴더>#<n>»"""
    idx = {}
    for f in glob.glob('assets/audio/_src/**/_index.json', root_dir=ROOT, recursive=True):
        try: j = json.load(open(os.path.join(ROOT, f), encoding='utf-8'))
        except Exception: continue
        base = os.path.dirname(f)
        for k, v in (j.get('slots') or {}).items():
            t = v.get('text') if isinstance(v, dict) else v
            if '#' in k and t: idx[base + '|' + k] = str(t)
    return idx

def flac_slot(p, idx):
    d, n = os.path.basename(os.path.dirname(p)), os.path.splitext(os.path.basename(p))[0]
    cur = os.path.dirname(os.path.dirname(p))
    while cur.startswith('assets/audio/_src'):
        t = idx.get(cur + '|' + d + '#' + n)
        if t: return t
        cur = os.path.dirname(cur)
    return ''

def one(s): return re.sub(r'[\t\r\n]+', ' ', str(s or '')).strip()

def cmd_hear(a):
    from faster_whisper import WhisperModel
    M = json.load(open(a.map, encoding='utf-8'))['files'] if a.map and os.path.exists(a.map) else {}
    idx = src_text()
    k, n = (int(x) for x in a.shard.split('/'))
    todo = [p for i, p in enumerate(files()) if i % n == k]
    model = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4)
    with open(a.out, 'w', encoding='utf-8') as o:
        for i, p in enumerate(todo, 1):
            try:
                segs, info = model.transcribe(os.path.join(ROOT, p), language='ko', beam_size=5, vad_filter=False)
                heard = ' '.join(x.text.strip() for x in segs).strip(); dur = float(getattr(info, 'duration', 0) or 0) or None
            except Exception as e:
                heard = '(받아쓰기 실패: ' + type(e).__name__ + ' ' + one(e)[:120] + ')'; dur = None   # [ASR_FAIL_LOUD] 까닭을 남긴다
            e = M.get(p, {})
            screen = ' / '.join(e.get('screen') or [])
            rec = e.get('rec', '')
            slot = flac_slot(p, idx) if p.endswith('.flac') else ''
            if e.get('screen'):
                base, sc = '화면', max(score(x, heard, dur) for x in e['screen'])
            elif slot: base, sc = '자리', score(slot, heard, dur)
            elif rec: base, sc = '_recorded', score(rec, heard, dur)
            else: base, sc = '없음', 0.0
            mark = '다름' if (base != '없음' and sc < LIMIT) else ('기준 없음' if base == '없음' else '')
            o.write('\t'.join([p, one(heard), one(screen), one(rec), one(slot), base, f'{sc:.3f}', mark]) + '\n'); o.flush()
            print(f'[{i}/{len(todo)}] {p} {base} {sc:.2f} {mark} · {one(heard)[:80]}', flush=True)

HEAD = ['경로', '들린 말', '엔진 화면 글', '_recorded 글', '자리 글(_src 색인)', '기준', '비슷함', '다름', '한 글자']
def cmd_join(a):
    rows = []
    for f in a.parts:
        rows += [l.rstrip('\n').split('\t') for l in open(f, encoding='utf-8') if l.strip()]
    order = {p: i for i, p in enumerate(files())}
    rows.sort(key=lambda r: (r[7] != '다름', order.get(r[0], 1e9)))
    with open(a.out, 'w', encoding='utf-8') as o:
        o.write('\t'.join(HEAD) + '\n'); [o.write('\t'.join(r) + '\n') for r in rows]
    # ★[ONE_CHAR_1205 1-0 수습 방법 12/05 21:26 «받아쓰기는 한 글자 기준 보조»] 정리한 글(한글 · 숫자 한글 읽기)이 한 글자라도 다르면 다름 — 비율 선(0.85)은 짧은 문장의 낱말 하나를 놓쳤다(90 · 0.87)
    def strict(r):
        bases = (r[2].split(' / ') if r[5] == '화면' else [r[4]] if r[5] == '자리' else [r[3]] if r[5] == '_recorded' else [])
        return '' if not bases else ('같음' if any(norm(x) and norm(x) == norm(r[1]) for x in bases) else '다름')
    for r in rows: r.append(strict(r))
    # 산출물 내려받기가 막힌 세션도 전 줄을 읽도록 로그에 한 줄씩(들린 말 · 기준 글 자르지 않음)
    for r in rows: print('ROW\t' + '\t'.join(r))
    bad = [r for r in rows if r[7] == '다름']
    if a.md:
        L = [f'# 나레이션 받아쓰기 대조 {a.date}', '',
             f'- 모델 faster-whisper small · cpu int8 · 한국어 · beam 5 · 기준 커밋 {a.commit}',
             f'- 줄 {len(rows)} · 다름 {len(bad)} · 기준 없음 {sum(1 for r in rows if r[7] == "기준 없음")} · 점수: 한글 · 숫자만(숫자는 한글 읽기) difflib · {LIMIT} 밑 = 다름',
             '- 기준 글: 엔진 화면 글 → 자리 글(_src 조각) → _recorded 글. 받아쓰기는 숫자 · 고유명사에서 틀릴 수 있다 — 먼저 들어 볼 순서다.', '',
             '| 경로 | 기준 | 비슷함 | 들린 말 | 기준 글 |', '|---|---|---|---|---|']
        for r in bad:
            want = r[2] if r[5] == '화면' else r[4] if r[5] == '자리' else r[3]
            L.append(f'| {r[0]} | {r[5]} | {r[6]} | {r[1][:160]} | {want[:160]} |'.replace('|  |', '| |'))
        open(a.md, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    fail = [r for r in rows if r[1].startswith('(받아쓰기 실패')]
    print(f'줄 {len(rows)} · 다름 {len(bad)} · 한 글자 다름 {sum(1 for r in rows if r[8] == "다름")} · 받아쓰기 실패 {len(fail)}')
    # ★[ASR_FAIL_LOUD 2026-12-05] 첫 판(run 47505321105)은 PyAV 19 가 faster-whisper 1.2.1 의 av.open(metadata_errors=) 를
    #   거절해 1931 줄 전부가 «받아쓰기 실패»였는데 일은 초록으로 끝났다(다름 1337 = 소리를 안 들은 숫자).
    #   실패가 한 줄이라도 있으면 빨강 — 듣지 않은 대조를 «결과»로 내지 않는다.
    if fail:
        print('★받아쓰기 실패 ' + str(len(fail)) + '줄 — 예: ' + fail[0][1][:160])
        sys.exit(1)

def cmd_print(a):
    with open(a.out, 'w', encoding='utf-8') as o:
        o.write('경로\t번호\t슬러그\tsha256\t길이초\t마지막 커밋\t날짜\n')
        for p in files():
            fp = os.path.join(ROOT, p); h = hashlib.sha256(open(fp, 'rb').read()).hexdigest()
            try: dur = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', fp], capture_output=True, text=True).stdout.strip()
            except Exception: dur = ''
            lg = subprocess.run(['git', '-C', ROOT, 'log', '-1', '--format=%h\t%ad', '--date=format:%Y-%m-%d %H:%M', '--', p], capture_output=True, text=True).stdout.strip() or '\t'
            no, sl = no_slug(p)
            o.write('\t'.join([p, no, sl, h, f'{float(dur):.2f}' if dur else '', lg]) + '\n')
    print('지문 표', a.out)

ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='c', required=True)
sp.add_parser('list')
h = sp.add_parser('hear'); h.add_argument('--shard', default='0/1'); h.add_argument('--map', default=''); h.add_argument('--out', required=True)
j = sp.add_parser('join'); j.add_argument('parts', nargs='+'); j.add_argument('--out', required=True); j.add_argument('--md', default=''); j.add_argument('--date', default=''); j.add_argument('--commit', default='')
pr = sp.add_parser('print'); pr.add_argument('--out', required=True)
a = ap.parse_args()
if a.c == 'list': print('\n'.join(files()))
elif a.c == 'hear': cmd_hear(a)
elif a.c == 'join': cmd_join(a)
else: cmd_print(a)
