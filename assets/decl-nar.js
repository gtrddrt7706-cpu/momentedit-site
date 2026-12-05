/* ★★[DECL_NAR_PICK_1204 J-1129-200/201] 성혼 선언 «나레이션으로» · «문구 고르기»(다섯 · [DECL_FIVE_1204] C 뺌) — 글 · 짧은 이름 · 길이(초) · 소리 자리를 읽는 한 곳.
   결정: 대표님 11/30 23:13(사회자 없음 · 나레이션 + 가족/지인 두 길) · 12/4 12:39(6안 모두 선택지 · 기본 C · «추천대로») · 12:41(맺음 한 줄 · 날짜 자동).
   글 · 길이 원천: 1-0 설계서 docs operations/plans/J-201_성혼선언_이름판_설계서_v1.md «문구 고르기 화면용 표»(길이 = 이름 판 값 · 1-0 이 다시 주면 여기 한 곳만 고친다).
   ★[DECL_NAR_ON] 기능 스위치 — 꺼진 채 들어간다. 당일 엔진(1부 ritual-cue)이 고른 안을 틀 수 있게 된 날 같은 PR 에서 켠다(꺼져 있으면 화면은 종전 «읽어 주실 분» 판 그대로).
   이름 · 날짜는 화면에서만 채운다: 이름 = 고객 시트 한글 이름(2~4자) · 날짜 = 예식일(화면엔 숫자) · 없으면 이름 없는 판(«신랑 신부 두 사람은,» · «오늘,»).
   «▶ 들어 보기» = 이름 없는 기본 판 소리 assets/audio/declare/narr-{안}.mp3 — 받은 안만 READY 에 적는다(없으면 ▶ 흐림 + 아래 알림 한 줄).
   ★[DECL_NAR_TEXT3_1204 부장 12:52 판정 · 1-0 설계서 ae3a734 «나레이션으로일 때 빌더 글 셋»] 순간 머리 설명(HEAD · head) · 부탁드릴 것 자리 안내(prepNote) · 흐름 보기 줄(flowOf) ·
     길이 = 고른 안 값(sec).
   ★★[DECL_FIVE_1204 대표님 12/4 23:36 · 부장 23:37 · 23:38] C 는 통째로 빠졌다(옛 C · 새 «격식» 모두) — 안은 A · B · D · E · F 다섯.
     D 는 «…부부가 되었음을 선언합니다.»에서 끝(맺음 · 날짜 자리 없음 · 본문에 {close} 없음) · 다른 넷은 공용 맺음(CLOSE) 그대로.
     ★[DECL_DEF_A_1204 대표님 23:55 «추천대로» · 부장 23:55] 기본값 DEF = 'A' — 빌더 처음 = A 눌림 · 옛 초안 declPick 'C'(또는 없음)도 기본 A(빌더 불러오기 'C' → '' · GAS _dnNow_ DN_DEF 'A' 가 같은 뜻).
     지킴: DEF 가 PICKS 에 없으면(빈 값 · 옛 'C') 안 고름 = pickOf '' (GAS notPicked 와 같은 뜻).
     (지킴이 걸려) 안 고름일 때 «이렇게 읽어요» 글은 첫 안(ORDER[0]) 예시로 보이되 칩은 안 눌림. 안내 한 줄은 넣지 않는다(부장 23:38 (나)). */
(function (root) {
  var ON = true;   /* [DECL_NAR_ON] ★[DECL_NAR_ON_1205 부장 12/5 10:08] 켬 — 1-8 엔진(당일 진행이 고른 안을 튼다) 병합 뒤에 병합 */
  var ORDER = ['A', 'B', 'D', 'E', 'F'];   /* [DECL_FIVE_1204] C 없음 */
  var DEF = 'A';   /* [DECL_DEF_A_1204] 대표님 12/4 23:55 «추천대로» — GAS DN_DEF 와 같은 값(dn-admin ⑬) */
  /* body = 머리(«신랑 ○○○ 군, 신부 ○○○ 양은,») 뒤 글 · {close} = 맺음 자리(날짜 또는 «오늘» + CLOSE) · 본문에 {close} 가 없는 안(D)은 맺음 · 날짜 없이 끝난다
     ★[DECL_FIVE_1204] D 글 = 1-0(부장 23:37 · 대표님 23:36) «…선언합니다.»까지 · ★[DECL_D2_1204 대표님 23:53 «D 오키» · 부장 23:53 · 23:54 바로잡음] 소리 = 이름 없는 판 narr-D.mp3(11.5초 · 이름은 다른 안과 같은 꼴)
       sec 13.5 = 1-0 설계서(docs #216 04afea5) 어림 · 화면은 spanOf 가 반올림(«약 14초» · 시안 WgMb 18판) */
  var PICKS = {
    A: { nm: '담백', sec: 27, body: '오늘 이 자리에 함께한 모든 분 앞에서 서로의 평생을 약속했습니다. 웃는 날에도, 지친 날에도, 평범한 하루에도 서로의 곁을 지키겠다는 약속입니다. 이 약속을 지켜본 여러분이 오늘의 증인이십니다. 이에 두 사람이 부부가 되었음을 선언합니다. {close}' },
    B: { nm: '따뜻', sec: 32, body: '서로 다른 길을 걸어와 오늘 한자리에 섰습니다. 두 사람을 길러 주신 부모님과, 곁을 지켜 준 가족과 벗들이 이 순간을 함께 지켜보고 계십니다. 좋은 날에는 함께 웃고, 어려운 날에는 서로 기대어 살아가겠다는 두 사람의 약속을, 여러분의 따뜻한 마음으로 받아 주십시오. 이제 두 사람이 부부가 되었음을 선언합니다. {close}' },
    D: { nm: '짧고 굵게', sec: 13.5, body: '오늘 여러분 앞에서 서로의 평생이 되기로 약속했습니다. 이 약속으로, 두 사람이 부부가 되었음을 선언합니다.' },   /* [DECL_FIVE_1204] 맺음 · 날짜 없음 · [DECL_D2_1204] sec 13.5 어림 */
    E: { nm: '시적인 한 줄', sec: 27, body: '오늘부터 같은 쪽을 바라보며 걷기로 했습니다. 같은 창으로 아침을 맞고, 같은 식탁에서 하루를 나누며, 서로의 이름을 가장 많이 부르는 사람이 되겠다고 약속했습니다. 이 약속이 오래도록 빛나기를 바라며, 두 사람이 부부가 되었음을 선언합니다. {close}' },
    F: { nm: '웃음 살짝', sec: 28, body: '오늘 서로에게 평생을 약속했습니다. 리모컨은 누가 쥘지, 저녁 메뉴는 누가 고를지는 앞으로 천천히 정하기로 하고, 단 하나만은 오늘 정했습니다. 어떤 날에도 서로의 편이 되겠다는 것입니다. 이 든든한 약속과 함께, 두 사람이 부부가 되었음을 선언합니다. {close}' }
  };
  var HEAD = '나레이션이 두 분의 이름과 예식일을 넣어 성혼을 선언해요';   /* 순간 머리 설명(안마다 head 가 있으면 그것) */
  var CLOSE = ', 모먼트 에디트가 하객 여러분과 함께.';   /* 맺음 = 날짜(또는 «오늘») + 이 줄 */
  var READY = { A: 1, B: 1, D: 1, E: 1, F: 1 };   /* 받은 소리 — ★[DECL_SOUND5_1204 1-0 23:53 · 부장 23:54] 다섯 모두(docs ef25bb7 · SHA256 같음 · 48k 모노 192k · A 26.5 · B 31.5 · D 11.5 · E 27.3 · F 28.5초) */
  var AUDIO_DIR = 'assets/audio/declare/';

  function nmOk(n) { return /^[가-힣]{2,4}$/.test(n || ''); }
  function pickOf(v) { return PICKS[v] ? v : (PICKS[DEF] ? DEF : ''); }   /* [DECL_FIVE_1204] '' = 안 고름(DEF 가 안에 없으면 기본도 없다) */
  function showOf(v) { return pickOf(v) || ORDER[0]; }   /* «이렇게 읽어요» 예시 — 안 고름이면 첫 안 */
  /* 예식일 «YYYY-MM-DD…» → «2027년 1월 6일» · 못 읽으면 '' */
  function dateOf(w) { var m = String(w || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[1]) + '년 ' + (+m[2]) + '월 ' + (+m[3]) + '일' : ''; }
  /* 조각 목록 — t = 글 · nm = 이름 · dt = 날짜 */
  function parts(v, o) {
    o = o || {}; var p = PICKS[showOf(v)], g = String(o.groom || '').replace(/\s/g, ''), b = String(o.bride || '').replace(/\s/g, ''), named = nmOk(g) && nmOk(b), dt = dateOf(o.date), out = [];
    if (named) out.push({ t: '신랑 ' }, { nm: g }, { t: ' 군, 신부 ' }, { nm: b }, { t: ' 양은, ' }); else out.push({ t: '신랑 신부 두 사람은, ' });
    p.body.split(/(\{close\})/).forEach(function (s) {
      if (!s) return;
      if (s === '{close}') { if (dt) out.push({ dt: dt }); else out.push({ t: '오늘' }); out.push({ t: CLOSE }); return; }
      out.push({ t: s });
    });
    return out;
  }
  /* 글 한 줄(인쇄 · 검사용) */
  function textOf(v, o) { return parts(v, o).map(function (x) { return x.t || x.nm || x.dt || ''; }).join('').replace(/\s{2,}/g, ' ').trim(); }
  function spanOf(v) { v = pickOf(v); return v ? Math.round(PICKS[v].sec) : 0; }   /* 순간 길이(초 · 화면 값 = 반올림 · [DECL_D2_1204] D 13.5 → 14) = 고른 안 sec · [DECL_FIVE_1204] 안 고름 = 0(길이 표시 없음) */
  function headOf(v) { v = pickOf(v); return (v && PICKS[v].head) || HEAD; }
  function flowOf(v) { v = pickOf(v); return v ? '나레이션(' + PICKS[v].nm + ') · 약 ' + spanOf(v) + '초' : '나레이션'; }   /* «성혼 선언 · » 뒤 글 · [DECL_FIVE_1204] 안 고름 = «나레이션»만(새 글 없음) */
  function audioOf(v) { v = pickOf(v); return v && READY[v] ? AUDIO_DIR + 'narr-' + v + '.mp3' : ''; }

  var API = { ON: ON, ORDER: ORDER, DEF: DEF, PICKS: PICKS, CLOSE: CLOSE, READY: READY, AUDIO_DIR: AUDIO_DIR, pickOf: pickOf, showOf: showOf, spanOf: spanOf, headOf: headOf, flowOf: flowOf, dateOf: dateOf, nmOk: nmOk, parts: parts, textOf: textOf, audioOf: audioOf,
    on: function () { return !!API.ON; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root) root.ME_DECL_NAR = API;
})(typeof window !== 'undefined' ? window : null);
