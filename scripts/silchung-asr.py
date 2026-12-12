# 실청판 줄 받아쓰기 · 음악 섞임 검사 [SILCHUNG_ASR_1206] — CEO 12/06 14:38 «실청판 239줄 세 가지 검사» ②③
#   병합하지 않는 시험 가지 · 저장소에 아무것도 쓰지 않는다 · 결과는 로그 «ROW\t…» 줄
#   소리: lines.json 의 dir 'p' = _asr_in/p/<f> · 그 밖 = 사이트 main 의 같은 이름 파일(sha256 앞 12 가 실청판과 같을 때만 · 다르면 «파일 다름»)
#   ② 들린 말 vs 화면 글(t): 한글만 남기고 숫자는 한글로 읽어 difflib 0.95(규정 54-2) · 3초 밑은 통째 포함 · 한 글자(완전 같음)
#   ③ 음악 섞임: 말이 없는 구간(VAD 밖) 20ms 창 RMS 의 95번째 값(dBFS) · -45 dB 넘으면 «의심»
import difflib, glob, hashlib, json, os, re, sys
import numpy as np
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
def score(a, b, dur):
    na, nb = norm(a), norm(b)
    if dur is not None and dur < 3.0 and na and na in nb: return 1.0
    if not na or not nb: return 0.0
    return round(difflib.SequenceMatcher(None, na, nb, autojunk=False).ratio(), 3)
one = lambda s: re.sub(r'[\t\r\n]+', ' ', str(s or '')).strip()
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
k, n = (int(x) for x in sys.argv[1].split('/'))
L = json.load(open('_asr_in/lines.json', encoding='utf-8'))
cand = {}
for p in glob.glob('assets/audio/**/*.mp3', recursive=True): cand.setdefault(os.path.basename(p), []).append(p)
todo = [x for i, x in enumerate(L) if i % n == k]
from faster_whisper import WhisperModel, decode_audio
from faster_whisper.vad import get_speech_timestamps, VadOptions
model = WhisperModel(os.environ.get('ASR_MODEL', 'small'), device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4)
bad = 0
for x in todo:
    f, t = x.get('f') or '', x.get('t') or ''
    head = ['ROW', x['id'], x['no'], f]
    if not f: print('\t'.join(head + ['', '소리 없음', '', '', '', '', '', one(t)]), flush=True); continue
    if x.get('dir') in ('p', 'a', 'm'):
        path = '_asr_in/' + x['dir'] + '/' + f
        if sha(path)[:12] != x.get('sha'):
            print('\t'.join(head + [path, '파일 다름(' + sha(path)[:12] + ' ≠ ' + str(x.get('sha')) + ')', '', '', '', '', '', one(t)]), flush=True); continue
    else:
        hit = [p for p in cand.get(f, []) if sha(p)[:12] == x.get('sha')]
        if not hit:
            print('\t'.join(head + ['', '파일 다름(main ' + ','.join(sha(p)[:12] for p in cand.get(f, [])) + ' ≠ 실청판 ' + str(x.get('sha')) + ')', '', '', '', '', '', one(t)]), flush=True); continue
        path = hit[0]
    try:
        a = decode_audio(path, sampling_rate=16000); dur = len(a) / 16000
        segs, info = model.transcribe(a, language='ko', beam_size=5, vad_filter=False)
        heard = ' '.join(s.text.strip() for s in segs).strip()
        sp = get_speech_timestamps(a, VadOptions(min_silence_duration_ms=300, speech_pad_ms=60))
        mask = np.ones(len(a), bool)
        for s in sp: mask[max(0, s['start']):s['end']] = False
        mask[:800] = False; mask[-800:] = False
        q = a[mask]; w = 320
        if len(q) >= w * 5:
            r = np.sqrt(np.mean(q[:len(q) // w * w].reshape(-1, w) ** 2, axis=1) + 1e-12)
            bg = 20 * np.log10(np.percentile(r, 95) + 1e-9); gap = len(q) / 16000
        else: bg, gap = None, len(q) / 16000
        sc = score(t, heard, dur); same = norm(t) == norm(heard)
        mus = '' if bg is None else ('의심' if bg > -45 else '')
        print('\t'.join(head + [path, '통과' if sc >= 0.95 else '미달', f'{sc:.3f}', '같음' if same else '다름', f'{dur:.1f}', '' if bg is None else f'{bg:.1f}', f'{gap:.1f}' + (' ' + mus if mus else ''), one(t), one(heard)]), flush=True)
    except Exception as e:
        bad += 1; print('\t'.join(head + [path, '(받아쓰기 실패 ' + type(e).__name__ + ' ' + one(e)[:100] + ')']), flush=True)
sys.exit(1 if bad else 0)
