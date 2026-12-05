# 큰 모델 다시 받아쓰기 [ASR_LARGE_1205] — 1-0 12/05 22:46: «받아쓰기 틀림 의심» 줄 · 어미 후보 줄만 large-v3 로 다시
#   대상 = scripts/narr-asr-large.list · 기준 글 · 점수 · 한 글자는 narr-audit.py 와 같은 함수(그 파일을 고치지 않고 읽어 쓴다)
#   저장소에 아무것도 쓰지 않는다 · 결과는 로그 «LARGE\t…» 줄(산출물 내려받기 막힌 방도 읽게)
import json, os, sys
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'narr-audit.py')
src = open(P, encoding='utf-8').read()
ns = {'__file__': P, '__name__': 'narr_audit_lib'}
exec(compile(src[:src.index('ap = argparse.ArgumentParser()')], P, 'exec'), ns)
norm, score, one, flac_slot, src_text, ROOT, LIMIT = (ns[k] for k in ('norm', 'score', 'one', 'flac_slot', 'src_text', 'ROOT', 'LIMIT'))
model_name, lst, mp = sys.argv[1], sys.argv[2], sys.argv[3]
todo = [l.strip() for l in open(lst, encoding='utf-8') if l.strip()]
M = json.load(open(mp, encoding='utf-8'))['files']
idx = src_text()
from faster_whisper import WhisperModel
model = WhisperModel(model_name, device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4)
bad = 0
for p in todo:
    try:
        segs, info = model.transcribe(os.path.join(ROOT, p), language='ko', beam_size=5, vad_filter=False)
        heard = ' '.join(x.text.strip() for x in segs).strip(); dur = float(getattr(info, 'duration', 0) or 0) or None
    except Exception as e:
        heard = '(받아쓰기 실패: ' + type(e).__name__ + ' ' + one(e)[:120] + ')'; dur = None; bad += 1
    e = M.get(p, {})
    slot = flac_slot(p, idx) if p.endswith('.flac') else ''
    if e.get('screen'): base, bases = '화면', e['screen']
    elif slot: base, bases = '자리', [slot]
    elif e.get('rec'): base, bases = '_recorded', [e['rec']]
    else: base, bases = '없음', []
    sc = max((score(x, heard, dur) for x in bases), default=0.0)
    same = any(norm(x) and norm(x) == norm(heard) for x in bases)
    print('\t'.join(['LARGE', p, one(heard), base, f'{sc:.3f}', '다름' if (bases and sc < LIMIT) else '', '같음' if same else ('다름' if bases else ''), one(bases[0] if bases else '')]), flush=True)
sys.exit(1 if bad else 0)
