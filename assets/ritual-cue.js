// 모먼트에디트 · 예식 큐 엔진 (★ritual-cue 공유 원천 v1 — 2026-07-31)  [CUE_ENGINE_V1]
// 고객 설정 S(코스·옵션·순서) 하나를 넣으면 '당일 재생할 큐 목록'이 나온다.
// 세 곳이 이 파일 하나를 공유한다 — 화면만 다르고 엔진은 같다(기획서 §2):
//   [쓰임 A] console.html 수동 모드 — 당일 디렉터 콘솔(메인 [다음] 1개 · 예식당 10회)
//   [쓰임 B] 코스 기본형 미리듣기 — 자동 모드 + 코스 기본 S
//   [쓰임 C] 커스텀 미리듣기 — 자동 모드 + 고객 ritualDraft.S
// 문안·시간은 절대 여기 적지 않는다 — 전부 assets/ritual-data.js에서 읽는다(단일 원천).
// 브라우저: <script src="/assets/ritual-data.js"></script><script src="/assets/ritual-cue.js"></script> (이 순서 · 동기 로드)
// Node: require("./assets/ritual-cue.js")   · 검증: node scripts/check-ritual-cue.js
//
// ★CUE_FIRE_RULE — 이 파일의 심장. 기획서 §3-A 전수 판정표를 규칙 하나로 압축한 것이다.
//   판정 기준(§3-A verbatim): "다음 큐를 낼 시점이 **사람을 기다려야** 정해지는가,
//                              아니면 앞 큐가 끝나는 순간 **이미 정해져 있는가**."
//   구현: 큐마다 '이 클립 뒤에 사람 구간(live)이 붙는가'만 적는다.
//         그러면 fire는 계산된다 — 앞 큐에 live가 있으면 manual, 없으면 chain.
//   이 규칙 하나로 「약속」(damback) 코스가 §3-A 표와 완전 일치한다.
//   ※ 큐마다 manual/chain을 손으로 적지 말 것. 코스가 5개 · 확장 축이 640조합이라
//     손으로 적으면 반드시 어긋난다. 사람 구간의 유무만이 원천이다.
(function (root, factory) {
  var D;
  /* [OPEN_COURSE] 새 코스의 순간 표·시간·알림·새 문안은 ritual-open.js 한 곳에서 읽는다(브라우저는 root.RitualOpen). */
  if (typeof module !== 'undefined' && module.exports) { D = require('./ritual-data.js'); module.exports = factory(D, require('./ritual-open.js')); }
  else { root.RitualCue = factory(root, root.RitualOpen); }   // 브라우저: ritual-data.js가 bare 전역(ENTRY·COURSES…)으로 이미 올라와 있다
})(typeof self !== 'undefined' ? self : this, function (D, O) {

  // ── 튜닝 상수 (큐시트·런북 §11-C 이관 · 숫자를 코드 본문에 흩지 않는다)
  /* ★★[LAYER7_DUCK_1108 대본 확정 · 층설정표_1108 7층] 내림 1.6초 · 올림(말 끝난 뒤) 2.0초 — 둘 다 dB 코사인(dbCos) · 첫 말은 다 낮아진 뒤 0.4초(afterMs) → leadMs = downMs + afterMs = 2.0초 ·
       현장 콘솔 · 미리 듣기 · 연습 같은 값(연습 ≠ 당일 방지) · 음악 → 말 자리마다 약 1.2초 늘어남(대본 수용) · 종전 0.4 · 1.2 · 0.8초 */
  var DUCK_ENV = { downMs: 1600, holdMs: 3500, upMs: 2000, afterMs: 400, leadMs: 2000, curve: 'dbcos' };   // ★[BGM_FIX_1030] leadMs 0.4 → 0.8초(GPT③ R1-3 · 음성은 실제 내림이 끝난 뒤에 · 박수 뒤 큐는 fadeMs 1.5초가 그 자리)   // [BGM_CONSOLE1_1023] 아래 PARAM.duck · fadeDownMs · fadeUpMs 의 한 원천 · [BGM_CONSOLE2_1023] holdMs = 이음 보호(다음 이음 큐의 음성이 이 안에 시작하면 −8 로 올리지 않는다) · leadMs = 음성보다 먼저 내리는 시간
  var PARAM = {
    spm: 300,              // 낭독 속도(음절/분) — build-dubbing-script.mjs와 같은 값이어야 한다
    gapMs: 2000,           // 클립 간 침묵 1.5~2.5초의 가운데
    duckSpeech: -20,       // 말이 주인공(서약·편지·안내) — ★[DUCK20_1122 2026-11-22 사장님 «BGM 조금 더 올리고 −20dB 까지 내려가게» · 식순 전체] −15 → −20 · 큐시트 -15~-18dB · ★[LAYER7_DUCK_1108] −16 → −15(보컬 곡은 vocalExtra −6 그대로 = −21)
    duckMusic: -8,         // 음악이 주인공(입장·축배) — 큐시트 -6~-10dB
    duckOff: -90,          // 사실상 무음
    duckRead: -23,         // ★[DUCK20_READ_1122 2026-11-22 대본 승인] −20 → −23 · 말 아래(duckSpeech)가 −20 이 된 뒤에도 두 분 · 부모님이 직접 읽는 자리는 그보다 한 칸 더 아래 · 낭독 아래 — 축사 · 편지에서 두 분이 «음악과 함께»를 고른 날만(S.bgm.S5 · S6 = 'bed') · 아니면 지금처럼 duckOff [BGM_INFO_1023]
                           // ★[BGM_CONSOLE1_1023] −20 은 «리허설 시작값» — 현장 PA 에서 귀로 다시 정한다(콘솔에는 아직 바꾸는 칸이 없다 · docs/handoff/BGM_CONSOLE_1023.md 제안)
    /* ★[BGM_CONSOLE1_1023] 낮춤 모양(엔벌로프) — 콘솔 duckTo 가 쓰는 값에 이름만 붙였다(동작 변화 0).
       downMs = 클립이 시작할 때 내리는 시간 · upMs = 클립 · 사람 구간이 끝나고 올리는 시간 · holdMs = 다음 큐가 이 안에 이어지면 올리지 않고 버티는 시간 —
       ★[BGM_CONSOLE2_1023 HOLD_LINK] 라운드 2 에서 켰다(사장님 결정 · BGM 섹션 명세) — ⓐ 이음 보호: 사람 구간이 없는 클립이 끝나고 다음 큐가 chain 이며 음성이 holdMs(3.5초) 안에 시작하면 그 크기에서 버틴다
         (입장 장면 시작 · 축배 큐는 그 연출이 제어해 빼고) · ⓑ 사람 구간 유지: live 가 있는 큐는 GO 까지 live 크기 그대로(낭독 −20 · 무음 −90 을 풀지 않는다).
       ★[BGM_CONSOLE2_1023 PRE_DUCK] leadMs — 음악을 내려야 하는 큐는 음성보다 0.4초 먼저 내린다(이어지는 큐는 사이 끝 0.4초 전에 · GO 로 여는 큐는 GO 순간 내리고 음성은 0.4초 뒤) */
    /* ★★[BGM_FIX_1030 2026-10-30 BGM 섹션 · GPT(Ultra) 합의] 곡 크기는 파일에서 맞춘다(−23 LUFS · 피크 −2 dBTP) — 엔진은 곡마다 보정하지 않는다.
       vocalExtra = 가사가 있는 곡(assets/bgm-picks.js vocal)이 깔린 동안 나레이션 · 사람 구간(−8 보다 낮은 크기)을 이만큼 더 낮춘다 · 큐 사이 −8 · 축배는 그대로
       musicTrim  = 음악 전체 크기(콘솔 «음악 볼륨» 70% = −3.1 dB 의 한 원천 · 리허설 칸 · 식순 화면 미리 듣기도 같은 값) */
    vocalExtra: -6,
    musicTrim: -3.1,
    /* ★[LISTEN_LOOK_LEVEL_1101 ② 사장님 «나레이션에 나오는 BGM 소리가 좀 작은 것 같은데?»] 곡 보정 = 구간 곡 파일(−23 LUFS)을 나레이션(−16 LUFS) 기준으로 +7 dB ·
       엔진 크기(−16 · −8 · 0)는 시판 음원 기준으로 정한 값이라 −23 파일 아래서는 26 LU 아래(약 −42 LUFS)로 너무 작았다 → 나레이션 아래 ≈ −35 · 큐 사이 ≈ −27 · 축배 ≈ −19.
       그 길 끝에 리미터(−1 dB · 20:1 · 2ms · 150ms · 곡 카드와 같다) · 당일 콘솔 · 식순 화면 미리 듣기 같은 값 · 입장 곡(−12 LUFS 따로 체계)은 손대지 않는다 · 리허설 칸 «곡 보정» */
    songGain: 7,   /* ★[BGM_DOWN3_1201 CEO 01:14 · 6-0 01:3x] 10 → 7(−3 dB) — 나레이션 새 녹음(−19 LUFS 깨끗 판 · J-1129-177)과 함께 비율을 맞춘다 · 되살리기 금지 */   /* ★[DUCK20_1122 2026-11-22 사장님 «BGM 소리를 조금만 더 올리고»] 7 → 10(+3 dB) · 말 아래는 −20 으로 더 내려가 나레이션 아래 크기는 종전보다 2 dB 작다 */
    toastLevel: 0,         // [BGM_CONSOLE2_1023 TOAST_GO] 축배 «위하여!» 뒤 GO 로 오르는 크기(리허설 칸이 덮는다 · 시작값 0)
    toastUpMs: 600,        // 그 오름 시간
    entry: { doorLeadSec: 3.0 },   // ★[BGM_CONSOLE2_1023 DOOR_LEAD] 문 여는 시간(리허설 시작값) — 콘솔 진행 막대에 «입장!» 발화 끝(하이라이트 · 출발) − 이만큼 자리에 «문 열기 시작» 표시만(새 GO · 소리 없음)
    duck: DUCK_ENV,
    fadeDownMs: DUCK_ENV.downMs,   // 더킹 페이드 다운 0.3~0.5초 — 콘솔이 이 이름으로 읽는다
    fadeUpMs: DUCK_ENV.upMs,       // 더킹 복귀 0.8~1.5초
    /* ★[CLAP_FEW 2026-09-26 사장님 · 코워크 회신5 3-1] 반지 박수가 빠져 «음악 8초 내림 + 정적 3초»가 빈 시간이 됐다 →
       내림 4초 · 정적 2.5초(연구 B11: 3~5초에 걸쳐 끄고 2~3초 정적 · 알리지 않은 정적은 2.5초까지).
       applauseMs 는 이제 «콘솔이 기다리는 시간»이 아니라 사람 순간(박수)의 est 와 미리 듣기 길이다 — 끝은 디렉터 GO. */
    declare: { preFadeMs: 4000, silenceMs: 2500, applauseMs: 8000, toLetterMs: 1500 },
    look: { lookSec: 6, bowSec: 8 },   // [LOOK_HOLD 코워크 회신5 4-1] 첫 모습 — 바라보기 6초 · 맞절 8초(연구 B11 알린 침묵 5~8초)
    bow: { closeSec: 12 },             // [CLOSE_BOW 코워크 회신5 4-2] 끝 선언 뒤 목례 · 박수 · 음악 바뀜
    letter: { postSilenceMs: 2000, musicUpMs: 4000 },
    bless: { swellAt: 150, longThreshold: 180 },   // 런북 §11-C · ★[BGM_FIX_1030] swellAt = 콘솔에 알림 한 줄만(음악은 올리지 않는다 · 옛 swellTo −10 · swellMs 8초 걷음 — 되살리지 말 것)
    read: { waitClipAt: 5, partnerHandoffAt: 30 },                              // 런북 §11-C
    /* [GATHER_WAIT 2026-08-08] photo.afterCloseMs(30초 타이머) 삭제 — 폐식 뒤 사람이 모이는
       시간을 live 로 옮겼다. 타이머로 다음 큐를 자동으로 밀던 자리라, 남겨 두면 다음 사람이
       "왜 안 쓰지" 하고 되살린다. 되살리지 말 것. */
    goodbye: { outroHoldMs: 90000, outroFadeMs: 20000 },
    guestRepeatMs: 120000,   // [GUEST_WELCOME_191] 입장 때 안내 — 2분마다 다시(10분 전 안내가 시작되면 멈춘다 · 콘솔)
    previewLiveCap: 10,    // 미리듣기에서 사람 구간을 이 초 이상 끌지 않는다(듣는 사람이 기다릴 이유가 없다)
    previewWaitMs: 1200,   // 뒤처리의 침묵(wait)만 이 길이로 줄인다(폐식 뒤 30초 대기 등)
    /* ★[RA5_PREVIEW_FADE 2026-11-07 규칙 감사 · 재검증 재수정] 음악 페이드(post 의 ms · 곡선 길이)는 줄이지 않고 이 값까지만 —
         종전엔 페이드도 1.2초로 잘라 편지 뒤 오르기 4초 · 선언 앞 내리기 4초가 툭 끊겨 미리 듣기가 실제와 다르게 들렸다(사장님 실청) · 4초 넘는 것만 4초로 · 콘솔은 그대로 */
    previewFadeMs: 4000,
    clipDir: '/assets/audio/narration/'
  };

  // ── 51클립 번호 → 파일명 (대본 `더빙_녹음_대본_최종.txt` 순서 그대로 · 인덱스+1 = 번호)
  var FILES = [
    'guest-1-arrival', 'guest-2-10min', 'guest-3-5min', 'guest-4-1min',
    'entry-A', 'entry-B', 'entry-C', 'entry-D', 'entry-E', 'entry-F',
    'narr-welcome-in', 'narr-welcome-out', 'narr-vow-in', 'narr-vow-out', 'narr-ring-in', 'narr-ring-out',
    'narr-valley-wine', 'narr-valley-cake', 'narr-song', 'narr-letter-end', 'narr-declare-family-intro',
    'narr-bless-open', 'narr-bless-mid', 'narr-bless-end', 'narr-bless-end-long', 'narr-close',
    'letter-parent', 'letter-each', 'letter-both',
    'declare-1-solemn', 'declare-2-warm', 'declare-family',
    'declare-ask-a', 'declare-ask-b', 'declare-ask-c',
    // [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
    'ringwarm-family', 'ringwarm-all',
    'tribute-in', 'tribute-out',
    'toast-toast', 'toast-cake', 'toast-both',   // [CAKE_FILES_OFF_1110] 41 · 42 지움 — 번호 자리만(되살리기 금지)
    'parents-letter',
    'end-0-photo', 'end-1a-farewell', 'end-1b-farewell-online', 'end-2-goodbye',
    'online-3-welcome', 'bridge-4-wait-emotion', 'bridge-5-wait-setup', 'bridge-6-resume',
    // ★[LEAD_OUT 2026-08-07] 사람의 시간이 스스로 닫는 말. **반드시 목록 끝에 붙인다** —
    //   번호가 인덱스+1이라 중간에 끼우면 기존 51개 파일이 전부 개명된다.
    'narr-entry-out', 'narr-ringwarm-out', 'narr-valley-out',
    'narr-song-out', 'narr-toast-out', 'narr-declare-family-out',
    // ★[FREE_SLOT 2026-08-07] 자유 한 칸 — 무엇이 들어오든 담기게 **지목하지 않는** 두 줄
    'narr-free-in', 'narr-free-out',
    /* ★[AFTER_PARTY 2026-08-08] 예식 뒤 30분 — 전환 6 + 골라 트는 판 10.
       ★반드시 목록 **끝**에 붙였다. 번호가 인덱스+1이라 중간에 끼우면 기존 음원이 전부 개명된다.
       앞 6개는 순서 고정(큐 체인) · 뒤 10개는 디렉터가 골라 트는 판(D.PHOTOCUE) */
    'narr-photo-split', 'narr-round-open', 'narr-online-in', 'narr-final-warn', 'narr-final-call', 'narr-photo-out',
    'call-family-all', 'call-parents',
    'fx-seatrow', 'fx-vshape', 'fx-clink', 'fx-wave', 'fx-surround', 'fx-lean', 'fx-clap', 'fx-selfie',
    /* ★[TOAST_SCENE 2026-08-09] 축배·케이크를 장면으로 나누며 늘어난 두 자리.
       ★반드시 목록 **끝**이다 — 번호가 인덱스+1이라 중간에 끼우면 기존 74개가 전부 개명된다.
       toast-both-b : 나이프를 걷고 잔을 쥐여 드리는 사이를 덮는 두 번째 문안
       narr-cake-out: 케이크만 고른 자리의 마무리(잔 이야기가 나가던 자리) */
    'toast-both-b', 'narr-cake-out',   // [CAKE_FILES_OFF_1110] 76 · 77 지움 — 번호 자리만(되살리기 금지)
    /* [PHOTO_COUNT 2026-08-09] 단체촬영 셔터 신호 — 목록 **끝**(번호 = 인덱스+1). */
    'fx-count',
    /* ★[ENTRY_OUT_TONE 2026-08-11] 도착 직후 멘트를 입장 느낌 B~F 로 나누며 늘어난 다섯.
       ★★여기가 **진짜 끝**이다. 처음엔 'narr-cake-out' 옆에 끼웠다가 실제로 당했다 —
         그 뒤에 있던 fx-count 가 78 → 83 으로 밀렸고, 이미 녹음된 78_fx-count.mp3 가
         제 번호를 잃었다. 그리고 새 클립 B 가 78 을 가져가 **한 번호에 두 소리**가 됐다.
         이 파일이 위에서 두 번이나 경고하는 바로 그 사고를 내가 그대로 냈다(2026-08-11 실측).
       ★다음에 늘릴 때도 「비슷한 것 옆」이 아니라 **파일 맨 끝**에 붙일 것.
         옆에 두면 읽기 좋지만, 읽기 좋으라고 번호를 밀면 이미 녹음된 소리가 이름을 잃는다.
       A 는 늘리지 않는다 — 종전 문안 그대로라 52_narr-entry-out.mp3 를 그대로 쓴다. */
    'narr-entry-out-B', 'narr-entry-out-C', 'narr-entry-out-D', 'narr-entry-out-E', 'narr-entry-out-F',
    /* ★[PHOTO_ASK 2026-08-16 사용자 확정 *"추천대로 진행해 우선 내가 실청테스트하면서 거를거니깐"*]
       하객에게 사진을 부탁하는 두 자리. **맨 끝에 붙인다** — 위 경고 그대로다.
       84 = 예식 직전(04_guest-4-1min 뒤) · 85 = 배웅(45_end-1a-farewell 뒤).
       ★두 클립 다 `S.photoShare` 가 참일 때만 나온다 — 링크를 안 넣은 두 분에게
         「보내 주세요」라고 하면 없는 버튼을 안내하는 셈이다. */
    'narr-photo-ask', 'narr-photo-send',
    /* [ROUND_MID 2026-09-12] 인사 사진 가운데 안내 — ★맨 끝에 붙인다(중간에 끼우면 앞 번호가 전부 밀린다) */
    'narr-round-mid',
    /* ★★[TOAST_NONE 2026-09-20 사장님 확정 「첫째 안」] 친구 축사 자리를 없애고 그 자리를 말로 닫는다.
       사장님 지시 *「친구부분멘트 아예 삭제」* — 하객대표 축사 클립(배역 15_toast · 7문장)을 폐지하고,
       **왜 없는지**를 한 줄로 말한다. 없는 순서를 말없이 건너뛰면 기다리던 하객이 「어? 축사는?」 한다.
       ★번호 87 — **맨 끝이다.** 중간에 끼우면 86개가 전부 개명된다(2026-08-11 에 실제로 당했다). */
    'narr-toast-none',
    /* ★★[MEAL_GUIDE 2026-09-23 코워크 세 눈 점검 · 사장님 반영] 식사 자리 안내 — 번호 88.
       신부·하객·혼주 셋이 똑같이 짚은 «가장 큰 빈자리»다. 배웅에서 「오늘의 예식은 여기까지」 뒤
       하객은 «그래서 어디로 가나»를 모른 채 문을 나선다.
       ★코워크 표에는 87 로 적혀 왔다 — 저장소 87 은 이미 narr-toast-none 이다. **맨 끝(88)에 붙인다.**
       ★모일 곳을 고른 날만 나간다(S.meal). 조건은 하객 안내 페이지가 「여기로 모여요」를 띄우는 조건과 같다
         (예식 후 식사에서 실제 식당을 골랐나 · 위저드 자리표시 문구는 식당이 아니다). */
    'guide-meal',
    /* ★★[OPEN_COURSE 2026-09-25 설계 명세 1 · 7장] 새 코스의 새 줄 11개 — 번호 89~99. **맨 끝에 붙였다.**
       중간에 끼우면 앞 88개가 전부 개명된다(2026-08-11 에 실제로 당했다).
       89 guest-4-1min-pre   : 04 의 나레이션 판 · 화촉이나 식전 영상이 먼저일 때 첫 줄만 «곧 예식을 시작하겠습니다»
                              ★명세는 «첫 줄 판 한 줄»이었다 — 04 는 여섯 문장이 한 파일이라 첫 줄만 갈아 끼울 수 없어
                                전체를 한 판 더 받는다(구현 보고 · 명세와 다르게 한 것)
       90 narr-prevideo-in  : 식전 영상 여는 말
       91~94 narr-candle-in-* : 화촉 여는 말(서는 분 넷) · 95 narr-candle-out 맺는 말
       96 declare-clap-a    : 박수 판 · 증인 청하기  · 97 declare-clap-b : 박수 뒤 선언(박수를 전제하지 않는다)
       98 toast-pour-mix    : 두 와인을 한 잔에 · 99 toast-pour-family : 양가 여는 말(사연 한 줄 없음 · 사장님 9/25) */
    'guest-4-1min-pre', 'narr-prevideo-in',
    'narr-candle-in-mothers-ex2', 'narr-candle-in-parents', 'narr-candle-in-fathers', 'narr-candle-in-others', 'narr-candle-out',   /* ★[BASE_SWAP_1023 검토 156] 91 = 이제 «뭉클하게» 칩(-ex2) · 기본 «담백하게»는 151 — 소리 번호는 글을 따라 그대로(아래 151 자리와 이름만 맞바꿈) */
    'declare-clap-a', 'declare-clap-b', 'toast-pour-mix', 'toast-pour-family',
    /* ★★[NAR_0925 2026-09-25 코워크 회신 둘째 판] 새 줄 8개 — 번호 100~107. **맨 끝에 붙였다**(위 경고 그대로).
       100~103 narr-free-in-video/stage/gift/speech : 준비한 순서 여는 말 판별 넷(FREE_WHAT · 축사는 이 판 하나 · SPEECH_IN_FREE)
       104 narr-free-out-clap : 맺는 말(공통)
       105 narr-free-fail   : 재생이 안 될 때 디렉터가 누르는 한 줄(콘솔 «재생 안 됨» · FREE_RESCUE)
       106 tribute-bow-groom: 신랑 큰절 판(BOW_GROOM)
       107 toast-both-pour-b: 와인을 붓는 날의 선창(P2 · «두 사람에게 잔이 가는 동안»을 뺀 줄 · 붓는 동안 이미 잔이 가 있다)
       ★옛 코스는 이 여덟을 한 번도 부르지 않는다 — 새 코스(open)일 때만 나간다. */
    'narr-free-in-video', 'narr-free-in-stage', 'narr-free-in-gift', 'narr-free-in-speech', 'narr-free-out-clap', 'narr-free-fail',
    'tribute-bow-groom', 'toast-both-pour-b',   // [CAKE_FILES_OFF_1110] 107 지움 — 번호 자리만(되살리기 금지)
    /* ★★[CLOSE_BOW 2026-09-26 코워크 회신5 4-2] 108 — 끝 선언 · 두 분 목례 · 마지막 박수. **맨 끝에 붙였다**(위 경고 그대로).
       녹음 전이라 텍스트 카드로 흐른다 · 재녹음은 사장님 대본 점검(7단계) 뒤 한 번에. */
    'narr-close-bow',
    /* ★★[GROUP_PHOTO 2026-09-26 코워크 회신 9/26 2-5] 109 fx-free — 골라 트는 판 한 줄(시간이 남는 날만 디렉터가 튼다) · 초안.
       **맨 끝에 붙였다**(위 경고 그대로). 녹음 전이라 텍스트 카드로 흐른다. */
    'fx-free',
    /* ★★[PHOTO_THANKS · THANKS_TEXT 2026-09-26 사장님 결정] 110 end-1c-thanks-nomeal — 식사 없는 날의 감사 인사(45 는 식사 있는 날 판).
       **맨 끝에 붙였다**(위 경고 그대로 · 폐지 번호를 되살리지 않는다). */
    'end-1c-thanks-nomeal',
    /* ★★[BRIDGE_LINK 2026-10-03 사장님 녹음 받음] 111~114 — 순간 사이 잇는 말(이음말 B3 · B4 · B5 · B6). **맨 끝에 붙였다**(위 경고 그대로).
       원천 문안은 assets/ritual-open.js NAR.bridge · 끼우는 자리는 build() 의 [BRIDGE_LINK] 블록 · 새 코스(open)에서만 */
    'bridge-b3-clap-thanks', 'bridge-b4-breath', 'bridge-b5-video-out', 'bridge-b6-lighter',
    /* ★★[GUEST_EX_NAR 2026-10-06 사장님 녹음] 115~126 — 하객 맞이 나레이션 예시 2~4(진희) · **맨 끝에 붙였다**(위 경고 그대로).
       원천 문안 assets/ritual-open.js NAR.guestEx · 고르는 값 S.guestEx(0~3 · 0 = 01~04 그대로) · 스튜디오 나레이션 판에서만 */
    'guest-ex2-1-arrival', 'guest-ex2-2-10min', 'guest-ex2-3-5min', 'guest-ex2-4-1min', 'guest-ex3-1-arrival', 'guest-ex3-2-10min', 'guest-ex3-3-5min', 'guest-ex3-4-1min', 'guest-ex4-1-arrival', 'guest-ex4-2-10min', 'guest-ex4-3-5min', 'guest-ex4-4-1min',
    /* ★★[VOW_FIRST 2026-10-06 사장님] 127 — 혼인 서약 여는 말 · 신부가 먼저일 때(«신랑부터 시작하겠습니다»를 뺀 판). **맨 끝에 붙였다**(위 경고 그대로). */
    'narr-vow-in-b',
    /* ★★[PV_EX_NAR 2026-10-07 사장님 녹음(진희)] 128~130 — 식전 영상 소개 나레이션 예시 2~4. **맨 끝에 붙였다**(위 경고 그대로) · 고르는 값 S.pvEx(0~3 · 0 = 90 그대로) · 스튜디오 나레이션 판에서만 */
    'narr-prevideo-in-ex2', 'narr-prevideo-in-ex3', 'narr-prevideo-in-ex4',
    /* ★★[TABLE_GREET_1008 2026-10-08 사장님 결정] 131 — 테이블 인사 여는 말(닫는 인사 뒤 · 사진 안내 26 앞). **맨 끝에 붙였다**(위 경고 그대로).
       원천 문안 assets/ritual-data.js NARR.tableIn · 녹음 전이라 텍스트 카드로 흐른다 · 옛 narr-round-open(단체 사진 뒤 자리 찾아가기)은 되살리지 않는다 */
    'narr-table-in',
    /* ★★[MATJEOL_1011 2026-10-11 사장님 «입장 끝에 늘 넣기»] 132 — 입장 끝 맞절 한 줄. **맨 끝에 붙였다**(위 경고 그대로).
       원천 문안 assets/ritual-data.js NARR.entryBow · 녹음 전이라 텍스트 카드로 흐른다(녹음은 3단계) */
    'narr-entry-bow-ex2',   /* ★[BASE_SWAP_1023 검토 156] 132 = 이제 «잔잔하게» 칩(-ex2 · 153 의 EE A-2 글) · 기본 «격식 있게»는 160 */
    /* ★★[THANKS_IN_VOW 2026-10-11 → THANKS_SWAP_1122 2026-11-22] 133 — 감사문 여는 말(이제 감사 인사 자리의 감사문 판 · S.welcomeKind 'thanks'). **맨 끝에 붙였다**(위 경고 그대로).
       원천 문안 assets/ritual-data.js NARR.thanksIn · 녹음 전이라 텍스트 카드로 흐른다(녹음은 3단계) */
    'narr-thanks-in',
    /* ★★[DECLARE_BY_PERSON 2026-10-12 사장님 «성혼 선언은 나레이션이 하지 않을 거야 · 아버지나 친구 지인분이 하게만»] 134 · 135 · 136 — 누가 선언하는지 알리는 여는 말.
       **맨 끝에 붙였다**(위 경고 그대로). 원천 문안 assets/ritual-data.js NARR.declareIn · 녹음 전이라 텍스트 카드로 흐른다(녹음은 3단계)
       ★[DECLARE_ANYONE 2026-10-12 사장님 «특정한 인물을 넣어 놓지는 말자»] 134 · 135(신랑 아버님 · 신부 아버님을 부르는 판)는 녹음 전에 쉰다(RETIRED · 번호 보존) — 여는 말은 136 하나 */
    'narr-declare-in-gdad', 'narr-declare-in-bdad', 'narr-declare-in-friend',
    /* ★★[OPEN_DECL_1014 · CANDLE_CALL_1014 · CANDLE_TONE_1014 · TRIB_NAME_1014 · ENTRY_ARRIVE_1014 2026-10-14 사장님 «자료집 멘트를 식순에 녹이는 게 가장 중요»] 137 ~ 144 — 원고 3 · 4 · 5판의 새 줄.
       **맨 끝에 붙였다**(위 경고 그대로). 원천 문안은 assets/ritual-open.js NAR(open · candleBow · candleOutFormal · tribute*) · ritual-data NARR.entryArrive */
    'narr-open', 'narr-candle-bow', 'narr-candle-bow-four', 'narr-candle-out-formal', 'narr-tribute-name', 'narr-tribute-pair', 'tribute-call', 'narr-entry-arrive',
    'tribute-call-say',   /* ★[TRIB_CALL_SAY_1014 라운드 3] 145 · 말로 인사 날 구호 «그 마음을 담아 신랑 신부, 인사!»(10/16 자료 GG 1 구호 그대로) */
    /* ★★[CANDLE_CALL_SRC_1016 2026-10-16 사장님 «자료집 멘트 최우선»] 146 · 147 — 화촉 인사 구호에 서는 분 이름이 들어가 판마다 글이 갈렸다(138 은 어머님 판).
       **맨 끝에 붙였다**(위 경고 그대로). 원천 문안 assets/ritual-open.js NAR.candleBow(fathers · others) · 녹음 전엔 글로 */
    'narr-candle-bow-fathers', 'narr-candle-bow-others',
    /* ★★[EX_MANY_1017 2026-10-17 사장님 «예시가 하나밖에 없으면 늘려서 더 좋은 예시를 고를 수 있게 · 4개 정도 · 자료집에서»] 148 ~ 190 — 나레이션 멘트 예시 2 ~ 4(43줄).
       **맨 끝에 붙였다**(위 경고 그대로 · 번호는 한 번 붙으면 바꾸지 않는다). 원천 문안 assets/ritual-open.js NAR_EX · 녹음 전엔 글로(진행 · 우성) */
    'narr-open-ex2', 'narr-open-ex3', 'narr-open-ex4', 'narr-candle-in-mothers',   /* [BASE_SWAP_1023] 151 = 화촉 어머님 기본(담백하게) */
    'narr-candle-in-mothers-ex3', 'narr-candle-in-mothers-ex4', 'narr-candle-in-fathers-ex2', 'narr-candle-in-fathers-ex3',
    'narr-candle-in-parents-ex2', 'narr-candle-in-parents-ex3', 'narr-candle-in-parents-ex4', 'narr-candle-in-others-ex3',
    'narr-entry-bow', 'narr-entry-bow-ex3', 'narr-entry-bow-ex4', 'narr-vow-in-ex2',   /* [BASE_SWAP_1023] 160 = 맞절 기본(격식 있게) */
    'narr-vow-in-ex3', 'narr-vow-in-ex4', 'narr-vow-in-b-ex2', 'narr-vow-in-b-ex3',
    'narr-vow-in-b-ex4', 'narr-ring-in-ex2', 'narr-ring-in-ex3', 'narr-declare-family-out-ex2',
    'narr-bless-mid-ex2', 'narr-bless-mid-ex3', 'narr-free-in-speech-ex2', 'narr-free-in-speech-ex3',
    'letter-each-ex2', 'letter-each-ex3', 'narr-letter-end-ex2', 'narr-tribute-name-ex2',
    'narr-tribute-name-ex3', 'narr-tribute-name-ex4', 'tribute-in-ex3', 'tribute-call-ex3',
    'tribute-out-ex4', 'narr-close-bow-ex2', 'narr-close-bow-ex3', 'narr-close-bow-ex4',
    'toast-toast-ex2', 'toast-toast-ex3', 'narr-table-in-ex2',
    /* ★★[T3_OK_1017 2026-10-17 사장님 «16번 허락받았어»] 191 ~ 196 — 자료 T3(원작자 허락) 예시 여섯 · **맨 끝에 붙였다**(번호는 바꾸지 않는다) ·
       원천 assets/ritual-open.js NAR_EX(화촉 아버님 4 · 다른 두 분 2 · 반지 4 · 덕담 4 여는 말 · 받는 말 · 축사 4) · 녹음 전엔 글로(진행 · 우성) */
    'narr-candle-in-fathers-ex4', 'narr-candle-in-others-ex2', 'narr-ring-in-ex4', 'narr-bless-mid-ex4', 'narr-bless-end-ex4', 'narr-free-in-speech-ex4',
    /* ★[NARR_LOOP_1018 첫 판 2026-10-18 · 자료 루프] 197 ~ 200 — 선언 맺는 말 예시 3 · 4(자료 T2 · U1) · 편지 여는 말 · 맺는 말 예시 4(자료 OO) · **맨 끝에 붙였다**(번호는 바꾸지 않는다) · 녹음 전엔 글로 */
    'narr-declare-family-out-ex3', 'narr-declare-family-out-ex4', 'letter-each-ex4', 'narr-letter-end-ex4',
    /* ★[NARR_R9_1018 라운드 9 2026-10-18 · 자료 루프] 201 ~ 203 — 반지 맺는 말 예시 4(자료 T2) · 축가 여는 말 예시 2(자료 OO · 선언 있는 날) · 테이블 인사 예시 3(자료 U1) · **맨 끝에 붙였다**(번호는 바꾸지 않는다) · 녹음 전엔 글로 */
    'narr-ring-out-ex4', 'narr-song-ex2', 'narr-table-in-ex3',
    /* ★[R10_SRC_1018 라운드 10 2026-10-18 · 자료 루프] 204 ~ 206 — 축가 여는 말 예시 3(자료 NN) · 4(자료 U1) · 덕담 받는 말 예시 3(자료 OO) · **맨 끝에 붙였다**(번호는 바꾸지 않는다) · 녹음 전엔 글로 */
    'narr-song-ex3', 'narr-song-ex4', 'narr-bless-end-ex3',
    /* ★[REVIEW1_1018 2026-10-18 · 인스타 섹션 검토] 207 · 208 — 축배 여는 말 예시 4(자료 SS 46) · 감사 인사 여는 말 예시 2(자료 PP 14) · **맨 끝에 붙였다**(번호는 바꾸지 않는다) · 녹음 전엔 글로 */
    'toast-toast-ex4', 'narr-welcome-in-ex2',
    /* ★[REVIEW23_1018 2026-10-18 · 인스타 섹션 검토 2 · 3판] 209 · 210 — 축가 여는 말 예시 5(자료 TT 51 · «따뜻하게») · 축가 맺는 말(자료 TT 52 끝 문장 · SONG_END_1018) · **맨 끝에 붙였다**(번호는 바꾸지 않는다) · 녹음 전엔 글로 */
    'narr-song-ex5', 'narr-song-end',
    /* ★[REVIEW4_1018 인스타 섹션 검토 4판 · 사장님 «최소 4개»] 211 ~ 223 — 화촉 맺는 말 2 ~ 4 · 감사 인사 3 · 4 · 반지 맺는 말 2 · 3 · 선언 여는 말 2 · 단체 사진 안내 2 ~ 4 · 테이블 4 · 5(원천 ritual-open NAR_EX · 녹음 전엔 글로) */
    'narr-candle-out-ex2', 'narr-candle-out-ex3', 'narr-candle-out-ex4', 'narr-welcome-in-ex3', 'narr-welcome-in-ex4', 'narr-ring-out-ex2', 'narr-ring-out-ex3', 'narr-declare-in-friend-ex2', 'narr-close-ex2', 'narr-close-ex3', 'narr-close-ex4', 'narr-table-in-ex4', 'narr-table-in-ex5',
    /* ★[REVIEW5_1018 인스타 섹션 검토 5판 · 사장님 «최소 4개»] 224 ~ 242 — 화촉(다른 두 분) 4 · 서약 맺는 말 2 ~ 4 · 감사문 여는 말 2 · 3 · 선언 여는 말 3 · 4 · 덕담 받는 말 2 · (축가 맺는 말 예시 둘은 병합 전에 걷음 · SONG_END_NO_PRAISE_1018) · 부모님께 편지 여는 말 2 ~ 4 · 부모님께 인사 걸음 · 구호 · 말로 인사 구호(원천 ritual-open NAR_EX · 녹음 전엔 글로) */
    'narr-candle-in-others-ex4', 'narr-vow-out-ex2', 'narr-vow-out-ex3', 'narr-vow-out-ex4', 'narr-thanks-in-ex2', 'narr-thanks-in-ex3', 'narr-declare-in-friend-ex3', 'narr-declare-in-friend-ex4', 'narr-bless-end-ex2', 'letter-parent-ex2', 'letter-parent-ex3', 'letter-parent-ex4', 'tribute-in-ex2', 'tribute-in-ex4', 'tribute-call-ex2', 'tribute-call-ex4', 'tribute-call-say-ex2', 'tribute-call-say-ex3', 'tribute-call-say-ex4',
    /* ★[BRIDGE_MORE_1018 인스타 섹션 검토 6판(연결 멘트) · 사장님 «고정된 틀 외에도 추가해도 돼»] 243 ~ 250 — 이음말 일곱(B7 ~ B13 · 원천 ritual-open NAR.bridge) · 축가 맺는 말 가족 · 친구 판(SONG_BY_1018 · 원천 D.NARR.songEndFriend) · 녹음 전엔 글로 */
    'bridge-b7-entry-ready', 'bridge-b8-face-guests', 'bridge-b9-declare-seat', 'bridge-b10-speech-clap', 'bridge-b11-song-light', 'bridge-b12-tribute-calm', 'bridge-b13-toast-stay', 'narr-song-end-friend',
    /* ★[REVIEW7_1018 인스타 섹션 검토 7판 75 ~ 78] 251 ~ 254 — 개식 5(Y3) · 맞절 5(Y2) · 반지 맺는 말 4(B13 · 201 쉬는 소리 대신 새 이름 EX_SLUG_MOVED_1018) · 부모님께 인사 5(Y4) · 녹음 전엔 글로 */
    'narr-open-ex5', 'narr-entry-bow-ex5', 'narr-ring-out-ex9', 'narr-tribute-name-ex5',
    /* ★[REVIEW13_1018 검토 112] 255 — 선언이 마지막인 날 닫는 인사 앞 B9 판(«…돌아가셔도 좋습니다.») */
    'bridge-b9-declare-seat-end',
    /* ★[TRIB_HUG_CALL_1018 검토 124] 256 — 부모님께 인사 구호 뒤 포옹 청하기(디렉터 GO) */
    'tribute-hug',
    /* ★[REVIEW24_1019 검토 132 덧 2] 257 ~ 261 — 개식 6(OO) · 맞절 6(EE B-1) · 부모님께 인사 6(PP 22) · 감사문 4(PP 14) · 식전 영상 받는 말(RR 115 · PV_OUT_1019) · 녹음 전엔 글로 */
    'narr-open-ex6', 'narr-entry-bow-ex6', 'narr-tribute-name-ex6', 'narr-thanks-in-ex4', 'narr-prevideo-out',
    /* ★[PHOTO_FREE_OPEN_1019 검토 133-3] 262 — 자유 사진 여는 말(65 뒤 · 자료 DD 폐식사 템플릿 2) · 녹음 전엔 글로 */
    'narr-photo-free',
    /* ★[CANDLE_NAME_1019 검토 139-1] 263 — 화촉 앞 이음말 B14 «이어서, 화촉 점화가 있겠습니다.»(자료 G1 52 · G3 43 · T2 · NN · WW6 · WW11) · 녹음 전엔 글로 */
    'bridge-b14-candle-name',
    /* ★[PHOTO_UP_1019 검토 138-2] 264 — 우리 «사진 올리기» 안내(5분 전 뒤 · 하객 안내가 열린 날 · 바깥 링크 날은 84) · 녹음 전엔 글로 */
    'narr-photo-upload',
    /* ★★[END_FLOW_1030 검토 167] 265 · 266 — 사진 전 안내(닫는 인사 뒤 · 하객이 앉아 있을 때 남은 일을 다 말한다) · 265 = 식사 없음 판(기본) · 266 = 식사 있음 판(식사 자리 + 예약 시각 + 하객 안내 · PHOTO_PRE_PICK_1030) · ★[PAUSE_PREF_1030] 10/30 녹음이 들어와 소리 클립이다(문안 카드 아님) */
    'narr-photo-pre', 'narr-photo-pre-meal',
    /* ★★[DECL_TITLE_1031 검토 174 · 사장님 «호칭으로 불러 드리는 게 예의»] 267 ~ 286 — 성혼 선언 여는 말 · 자리로의 호칭 판(네 부모님) ·
       여는 말 = 말투 앞 문장(녹음된 그대로) + «오늘의 성혼 선언은 H께서 직접 해 주시겠습니다.» · 자리로 = «H께서는 자리로 돌아가셔도 좋습니다.» ·
       새 녹음 8문장(공통 넷 · 자리로 넷) · 녹음 전엔 글로 · 엔진은 말투를 고른 뒤 호칭을 끼운다(build 끝) · 134 · 135(옛 호칭 여는 말 · RETIRED)는 다시 쓰지 않는다 */
    'narr-declare-in-friend-gdad', 'narr-declare-in-friend-bdad', 'narr-declare-in-friend-gmom', 'narr-declare-in-friend-bmom', 'narr-declare-in-friend-ex2-gdad', 'narr-declare-in-friend-ex2-bdad', 'narr-declare-in-friend-ex2-gmom', 'narr-declare-in-friend-ex2-bmom',
    'narr-declare-in-friend-ex3-gdad', 'narr-declare-in-friend-ex3-bdad', 'narr-declare-in-friend-ex3-gmom', 'narr-declare-in-friend-ex3-bmom', 'narr-declare-in-friend-ex4-gdad', 'narr-declare-in-friend-ex4-bdad', 'narr-declare-in-friend-ex4-gmom', 'narr-declare-in-friend-ex4-bmom',
    'bridge-b9-declare-seat-end-gdad', 'bridge-b9-declare-seat-end-bdad', 'bridge-b9-declare-seat-end-gmom', 'bridge-b9-declare-seat-end-bmom',
    /* ★★[CLOSING_LINE_1031 검토 178 사장님 19:41 «사진은 작가님 몫»] 287 ~ 291 — 닫는 인사 뒤 «마무리 멘트»(새 녹음 0 · 이미 녹음된 문장만 이어 붙임 · 원천 CLOSING_PARTS) ·
       287 예식 후 식사 없음 · 288 + 하객 안내 · 289 식사 · 카페는 있지만 조건이 빈 날 · 290 + 하객 안내 · 291 식사 있음(식사 자리 + 예약 시각 + 하객 안내) */
    'narr-closing', 'narr-closing-guide', 'narr-closing-soft', 'narr-closing-soft-guide', 'narr-closing-meal',
    /* ★★[CLOSING_SRC_1031 검토 179 사장님 21:09] 292 ~ 296 — 닫는 멘트 칩 186 · 187(«진심으로 감사») 을 고른 날의 마무리 멘트 · 47#0 «… 다시 한 번 진심으로 감사드립니다»를 빼고 시작(감사 두 번 겹침) ·
       287 ~ 291 과 같은 순서(예식 후 식사 없음 · + 하객 안내 · 조건 빔 · + 하객 안내 · 식사 있음) · 새 녹음 0 */
    'narr-closing-nt', 'narr-closing-guide-nt', 'narr-closing-soft-nt', 'narr-closing-soft-guide-nt', 'narr-closing-meal-nt',
    /* ★★[GUEST_WELCOME_191 검토 191 · 사장님 14:50 «하객 맞이를 좀 더 친절하게 — 식사 · 하객 안내로 사진 올리는 법 · 식순»] 297 ~ 316 — 새 코스 · 나레이션 판 하객 맞이(진희) ·
       문장 창고 방식(GUEST_PARTS · 한 문장 한 번 녹음 · 판마다 이어 붙임) · 297 · 298 입장 때(± 하객 안내) · 299 ~ 313 10분 전(본식 십 · 십오 · 이십 분 × 식사 경로 다섯) ·
       314 5분 전 온라인 판(03 은 되살렸다) · 315 · 316 1분 전(± 온라인) · 옛 115 ~ 126 · 89 는 쉰다 */
    'guest-w-arrival', 'guest-w-arrival-guide',
    'guest-w-10m-n10', 'guest-w-10m-n10-mgr', 'guest-w-10m-n10-mg', 'guest-w-10m-n10-mr', 'guest-w-10m-n10-m', 'guest-w-10m-n15', 'guest-w-10m-n15-mgr', 'guest-w-10m-n15-mg', 'guest-w-10m-n15-mr', 'guest-w-10m-n15-m', 'guest-w-10m-n20', 'guest-w-10m-n20-mgr', 'guest-w-10m-n20-mg', 'guest-w-10m-n20-mr', 'guest-w-10m-n20-m',
    'guest-w-5m-online', 'guest-w-1m', 'guest-w-1m-online',
    /* ★★[AFTER_PHOTO_191 검토 191 · 사장님 «촬영 종료 후 멘트도 식순에 나오게» · 191 정정 «사진은 촬영 작가님이 컨트롤»] 317 ~ 324 — 촬영 후 안내(진희 · 작가님이 촬영을 마치면 재생) ·
       317 · 318 식사 없음(± 하객 안내) · 319 · 320 카페 · 다과만(± 하객 안내) · 321 · 322 식사 · 예약 시각 있음(± 하객 안내) · 323 · 324 식사 · 예약 시각 없음(± 하객 안내) */
    'after-photo', 'after-photo-guide', 'after-photo-cafe', 'after-photo-cafe-guide', 'after-photo-resv-guide', 'after-photo-resv', 'after-photo-meal-guide', 'after-photo-meal',
    /* ★★[CLOSING_CHEER_195 검토 195 · 사장님 23:13 «좋아»] 325 ~ 328 — 닫는 멘트 칩 «다정하게»(186 · «응원 많이 해 주시기 바랍니다»)를 고른 날의 마무리 멘트 ·
       새 응원 문장(CL_CHEER)이 칩의 응원 부탁과 겹쳐 뺀 판 = 옛 292 · 293 · 295 · 296 글 그대로(새 녹음 0 · 창고 문장 이어 붙임) · 카페만 + 하객 안내 없음은 남는 문장 0 이라 판이 없다 */
    'narr-closing-nt-nc', 'narr-closing-guide-nt-nc', 'narr-closing-soft-guide-nt-nc', 'narr-closing-meal-nt-nc',
    /* ★★[INFO_SPLIT_200 검토 200 수정 2 · 사장님 18:00 «한 번에 다 안내하면 귀에 안 들어오니 나눠서» · 18:02 «추천대로»] 329 ~ 338 — 5분 전 = 시작 오 분 전 + 확인 경로 + 사진(식사 · 예약 시각 · 하객 안내 판) ± 온라인 ·
       339 ~ 341 — 마무리 멘트 식사 날 예약 시각 없는 판(칩 셋) */
    'guest-w-5m-mgr', 'guest-w-5m-mg', 'guest-w-5m-mr', 'guest-w-5m-m', 'guest-w-5m-g',
    'guest-w-5m-mgr-online', 'guest-w-5m-mg-online', 'guest-w-5m-mr-online', 'guest-w-5m-m-online', 'guest-w-5m-g-online',
    'narr-closing-mealnr', 'narr-closing-mealnr-nt', 'narr-closing-mealnr-nt-nc',
    /* [INFO_SPLIT_200] 342 ~ 344 마무리 멘트 식사 · 예약 시각 판(칩 셋) · 345 ~ 347 10분 전 식사 날 판(십 · 십오 · 이십) — 옛 291 · 296 · 328 · 300 ~ 313 의 받은 소리(경로 · 사진 문장)를 5분 전이 빌려 쓰도록 옛 판은 글 그대로 쉰다 */
    'narr-closing-mealr', 'narr-closing-mealr-nt', 'narr-closing-mealr-nt-nc', 'guest-w-10m-n10-meal', 'guest-w-10m-n15-meal', 'guest-w-10m-n20-meal',
    /* ★★[K3_SHORT_1106 결정 K3 · D03 «10분 미만 본식 길이 안내»] 348 · 349 — 예상 본식이 10분 미만인 날의 10분 전(299 · 345 대신 · 부르는 이름 299s · 345s) ·
       «약 십 분간 진행되고» 대신 길이를 말하지 않는 새 문장 하나(진희 · 녹음 대기 · 화면 글 먼저) · 10분 이상은 299 ~ 313 · 345 ~ 347 그대로 */
    'guest-w-10m-n10-short', 'guest-w-10m-n10-short-meal',
    /* ★[SEAM_WORD_1107 J06 · 대본 11/07] 350 — 맞절 → 감사 인사 기본 첫머리(215#1 «신랑 신부는 하객을 향해 서주시기 바랍니다.» → 돌아서는 1.0초 → 260#2 «이제 두 사람의 감사 인사를 듣겠습니다.» · 새 녹음 0) · 11 은 두고 쓰지 않는다 */
    'narr-welcome-in-face',
    /* ★[MID17_CLIPS_1107 대본 19:20 사장님 승인] 351 ~ 355 — 식중 영상 전용 대본(음성 쉼 MIDVIDEO_NARR_1107 새 녹음 · 우성 · 감사 단계 13 · 이야기 단계 8) */
    'midvideo-in-thanks', 'midvideo-in-story', 'midvideo-in-plain', 'midvideo-out-thanks', 'midvideo-out-story',
    /* ★[W5M_FIX_1107 대본 22:25 · 사장님 «이게 말이 안 되잖아»] 356 · 357 — 5분 전 식사 날(329 · 330 · 334 · 335 대신 · 351 ~ 355 는 식중 영상 #1635 · 대본 23:17 번호 옮김): 03#0 «시작 오 분 전입니다.» → 321#4 «식사 장소 확인과 사진 올리기는 …» (± 314#1 온라인) · 새 녹음 0 */
    'guest-w5-meal', 'guest-w5-meal-online',
    /* ★[NARR_ROLE_1115 2026-11-15 대본 · 릴스 방 교통정리 2차 확정 21문장] 358 ~ 378 — «누가» 줄(덕담 한 분 · 첫 분 · 축사 · 축가 · 두 분 직접) · 진행 우성 · 음성 방이 11/16 녹음해 넣는다(소리 오기 전엔 글로) */
    'bless-one-gf', 'bless-one-bf', 'bless-one-gm', 'bless-one-bm', 'bless-first-gf', 'bless-first-bf', 'bless-first-gm', 'bless-first-bm', 'speech-gfr', 'speech-bfr', 'speech-gfa', 'speech-bfa', 'speech-cfr', 'song-who-gfr', 'song-who-bfr', 'song-who-gfa', 'song-who-bfa', 'song-who-cfr', 'song-self-g', 'song-self-b', 'song-self-c',
    /* ★[ROLE_SHIP_1117 2026-11-17 대표님 «골랐어» · 대본 · 음성 방] 379 ~ 383 — 축사 · 축가를 안 고른 날 한 줄(5c · 11c) + 뒤 붙임 박수 한 줄 셋(A1 · B1 · C1 · 1.25초 사슬) · 366 ~ 378 은 새 멘트 글로 바뀜(옛 글은 소리 없이 쉬던 판) */
    'speech-none', 'song-none', 'clap-speech', 'clap-song', 'clap-self',
    /* ★★[NARR_GO_1122 대표님 11/22 10:02 «나레이션 추천대로» · 대본 NARR_GO_1122] 384 · 385 — 새 소리 둘(받은 소리 그대로 · 높이 · 빠르기 손대지 않음)
         384 = 13 에서 둘째 문장(«신랑 신부는 서로 마주 보고 서주시기 바랍니다.»)만 뺀 판(13#0 · #2 · #3 · 새 녹음 0 · 350 과 같은 길) — 맞절이 이미 «마주 보고 서 주십시오»(252)라고 한 날
         385 = 온라인 날 개식(우성 · 첫 문장만 새 녹음 ONLINE_GREET_1119 후보 a · 둘째 · 셋째는 137 소리 그대로 · 첫 문장 뒤 쉼 137 과 같은 1.17초) */
    'narr-vow-in-face', 'narr-open-online',
    /* ★★[CLOSE_C_GO_1122 대표님 11/22 19:17 «추천대로» · CLOSE_ONE_BOW_1122] 386 ~ 389 — 온라인 날 폐식 인사(108 · 185 · 186 · 187 판마다) 구령 앞에 감사 한 줄(CLOSE_C_TUNE r1 · 받은 소리 그대로 · 크기만) · 구령 앞 1.2초 · scripts/splice-close-c-1122.py */
    'narr-close-bow-online', 'narr-close-bow-ex2-online', 'narr-close-bow-ex3-online', 'narr-close-bow-ex4-online',
    /* ★[HOST_ARRIVAL_1205 1-0 15:31 · 대표님 13:18 방송 줄 목록(297 · 264 · 309/346~348 · 324)] 390 — 지인 사회자 날 하객 입장 때(297 사회자 판) ·
       글 «귀한 걸음 해 주신 하객 여러분, 고맙습니다. 사진은 편하게, 마음껏 담아 주세요.»(대표님 4판 글 · 소리는 새 5판 HsNu t5 · 1-1 새 녹음 · «미리 준비한 목소리로 안내» 문장 없음 · 사회자가 진행하니까) ·
       사회자 판 엔진(MC_HOST_ENGINE_1205)이 부른다 · 298 은 그대로 */
    'guest-w-arrival-host'
  ];
  var SLUG = {};
  for (var _i = 0; _i < FILES.length; _i++) SLUG[FILES[_i]] = _i + 1;

  // ── 식순 밖 클립 문안 (응답형 W2 · 폐식 후 브릿지 N).
  //   ★EXTRA_MIRROR — 이 문안의 원본은 scripts/build-dubbing-script.mjs다(2026-07-26 확정안 원문).
  //   ritual-data.js에 없는 것들이라 여기 사본을 둔다. scripts/check-ritual-cue.js가 생성기 원문과 전수 대조해
  //   한쪽만 고쳐 콘솔과 녹음 대본이 갈라지는 사고를 막는다. 고칠 땐 생성기 쪽을 먼저 고칠 것.
  var EXTRA = {
    'declare-ask-a': '오늘 예식에는 여러분이 함께 답해 주시는 순서가 한 번 있습니다. 「네, 그러겠습니다」 한마디면 됩니다.',
    'declare-ask-c': '이 약속은 두 사람만의 것이 아닙니다. 이제 두 사람은 부부입니다. 큰 박수로 두 사람을 축하해 주시기 바랍니다.',
    /* ★[ROUND_SCENE 2026-08-09] "모두 모이셨습니다"는 **모이는 중에 나가는 단정**이었다.
       25명이 앞으로 나오는 데 1분쯤 걸리는데, 그 말이 먼저 나가면 아직 걷고 있는 사람이
       "나 때문에 늦나" 하고 서두른다. 다 모였다고 말하지 말고, 무엇을 하면 되는지만 말한다.
       ★자세 다듬기(앞줄 앉기·어깨 돌리기)는 디렉터의 골라 트는 판(D.PHOTOCUE.fx)이 맡는다 —
         여기서 겹쳐 말하면 같은 지시가 두 번 나간다. 여는 말은 열기만 하고 넘긴다.
       ★"신호를 드립니다"가 78 fx-count(「찍겠습니다. 하나, 둘, 셋.」)로 이어진다. */
    /* ★[PHOTO_ASK] 1분 전 줄(04 · 89)이 «휴대폰은 … 진동 모드로 부탁드립니다»로 끝나고 이 줄이 2초 사슬로 붙는다(사진 링크를 보낸 날만).
       ★[PHOTO_ASK_R6_1016 라운드 6 · SOURCE_ALL_1016] 자료 G4 표 2 다정 «1분 전 바로 뒤» 글자에 단어 둘만 바꿈(«를 통해 → 로» · «전해 주실 → 보내실»).
         사진 허락(«마음껏 담아 …»)은 라운드 5 에서 10분 전으로 옮겼다 — 첫 문장만으로는 «무엇을 보내나»가 비어 «여러분의 시선이 담긴 장면을»이 그 자리를 채운다.
         옛 둘째 문장(«같은 장면도, 계신 곳마다 …» · 지적 4 · 플레이 01)의 뜻은 «여러분의 시선이 담긴»이 한 문장으로 말한다 · 되살리지 말 것 */
    'narr-photo-ask': '모바일 청첩장의 하객 안내에서 사진 올리기를 누르시면, 담아 주신 장면을, 신랑 신부에게 바로 선물로 보내실 수 있어요.',   /* ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · 안내 = 문정] 84 = MJ_1114 mj84n · 옛 글 «안내 페이지의 사진 올리기를 통해, 간직하신 장면을 신랑 신부에게 보내실 수 있습니다.» */
    /* ★[PHOTO_ASK] 버튼 이름을 낫표로 인용하지 않는다 — 타입캐스트가 괄호·낫표를 읽는다.
       이름을 부르는 대신 «보내 주시면 전해집니다»로 행동만 말한다. */
    /* ★[PHOTO_UP_1019 검토 138-2] 85 = 5분 전 안내와 같은 길 · 같은 이름(청첩장 속 하객 안내 → 사진 올리기)으로 한 번 더 · 바로 뒤 45 «받으신 … 에서» 되풀이를 풀었다 · 바깥 링크 날에도 맞는 말(«바로» 뺌)
       옛 글 «사진은, 받으신 안내 페이지에서 신랑 신부에게 바로 보내실 수 있습니다.» · 되살리지 말 것 */
    'narr-photo-send': '찍어 주신 사진은 모바일 청첩장의 하객 안내에서 사진 올리기로 보내 주시면, 신랑 신부에게 바로 전해져요.'   /* ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · 안내 = 문정] 85 = MJT_1114 mj41n · 옛 글 «찍어 주신 사진은 하객 안내의 사진 올리기로 공유해 주세요.» */   /* ★[QUALITY_REVIEW_1024 검토 160 고침판] 85 = 지금필름 안내영상 «식권 QR로 예쁜 사진 공유해주세요» 뿌리 · «식권 QR» → 우리 메뉴 이름 · «예쁜» 뺌(잘 나온 사진만 보내야 할 부담) · «바로» 없음(바깥 링크 날에도 맞는 말) */,
    /* ★[PHOTO_UP_1019 검토 138-2] 264 — 우리 사진 올리기(하객 안내가 열린 날 · 바깥 링크가 없는 날) · [무엇] → [어디서] → [한 동작] → [안심](웹 조사 39곳 · G2 3-3 «가입 없이»)
       «담으신»은 10분 전 «마음껏 담아»를 받는다 · 앞 03 «신랑 신부도»와 겹치지 않게 «두 분께» · «예식이 끝난 뒤에도»(하객 안내는 예식 +30일까지 열린다) */
    'narr-photo-upload': '여러분이 받으신 모바일 청첩장의 하객 안내를 통해 오늘 찍으신 사진을 바로 올리실 수 있습니다.',
    /* ★★[END_FLOW_1030 검토 167 고침 · 사장님 «자료 반영 · 완성도»] 사진 전 안내 — 자료 문장 위주(RR 폐식 · OO · G2 143) · 우리 운영에만 있는 말(쉬기 · 식사 시각 · 하객 안내 · 귀가)만 새 글(10/30 사장님 확정) · 출처는 자료그대로_1016.json */
    'narr-photo-pre': '계속해서 기념 촬영이 있겠습니다. 전체 사진 뒤에는 양가 직계 가족분들과의 기념 촬영이 이어집니다. 촬영을 마치신 분들은 편히 귀가하셔도 좋습니다. 사진 촬영을 위해, 모두 단상 앞으로 모여 주시면 감사하겠습니다.',
    'narr-photo-pre-meal': '계속해서 기념 촬영이 있겠습니다. 전체 사진 뒤에는 양가 직계 가족분들과의 기념 촬영이 이어집니다. 촬영 차례가 아닌 분들은 자리에서 편히 쉬셔도 좋습니다. 식사는 안내된 예약 시간에 두 사람과 함께 시작하겠습니다. 장소와 시간은 여러분이 받으신 모바일 청첩장의 하객 안내를 통해 확인해 주세요. 사진 촬영을 위해, 모두 단상 앞으로 모여 주시면 감사하겠습니다.',
    /* ★★[TOAST_NONE 2026-09-20 사장님 확정] 친구 축사 자리를 닫는 말.
       사장님 지시 *「친구부분멘트 아예 삭제」* 로 배역 15_toast(하객대표 7문장)를 폐지했다.
       ★없는 순서를 말없이 건너뛰지 않는다 — 기다리던 하객이 「축사는?」 하고 남는다.
         그 자리를 «빠진 것»이 아니라 «그렇게 정한 것»으로 닫는 한 줄이다.
       ★둘째 문장이 첫째 문장의 근거다 — 하객 서른 명이 서로 아는 자리라는 이 예식의 전제.
         근거 없는 안심은 쓰지 않는다는 집 규칙에 맞춘다.
       ★「축사」를 한 번만 쓴다 — 없는 것을 두 번 부르면 오히려 크게 들린다. */
    'narr-toast-none': '축사는 따로 두지 않았습니다. 두 사람을 가장 잘 아시는 분들이, 바로 여기 계신 여러분이니까요.',
    /* ★[MEAL_GUIDE] 진희(안내) · 합쇼체. 「입구에서 안내」의 근거는 문 앞 배웅 줄에 선 직원이었다.
       ★[PHOTO_THANKS 2026-09-26] 배웅 줄이 없어져 당일 흐름에서 틀지 않는다 — 식사 자리는 45 가 말한다. 번호(88)를 지키려 글은 남긴다. */
    'guide-meal': '식사하실 자리를, 가까운 곳에 마련해 두었습니다. 나가시는 길에, 입구에서 안내해 드리겠습니다.',
    /* ★[PHOTO_HANDOVER 2026-09-12] 첫 문장을 뺐다 — 바로 앞 narr-close 가 이미
       「이제 사진으로 남기겠습니다」라고 말한다. 두 큐가 붙어 나가니 같은 말을 두 번 한 셈이었다.
       ★check-echo-inrun 이 잡아 줬다(6코스 전부). 내가 해요체를 고치다 만든 겹침이다.
       이 큐가 할 일은 «사진을 예고»가 아니라 «진행을 작가님께 넘기는 것» 하나다. */
    'end-0-photo': '이제 안내에 따라 사진 촬영을 진행하겠습니다.',
    /* ★★[PHOTO_THANKS 2026-09-26 사장님 결정 · 코워크 «사장님 제안 둘» 1] 문 앞 «한 분 한 분 배웅»을 없앴다.
       전체 사진 바로 뒤에 두 분이 하객 모두께 함께 감사 인사(목례)를 드리고, 가실 분은 식사 자리로 · 가족 · 친구는 사진을 더 남긴다.
       ★둘째 문장 뒤 3초는 목례 자리다 — build-typecast-import 의 [THANKS_BOW] 가 무음으로 넣는다(다시 받을 필요 없음).
       ★식사 자리는 이 줄이 말한다 — 88 guide-meal 은 이 흐름에서 틀지 않는다(«나가시는 길에 입구에서 안내»의 근거인 배웅 줄이 없어졌다).
       ★녹음 전 — 옛 녹음은 옛 글이다. 미리 듣기는 글로 지나가고(TEXT_AUDIO_MATCH) 다시받기 목록에 오른다. 되살리지 말 것(옛 «문 앞에서 한 분 한 분 배웅»). */
    /* ★[PHOTO_END_LINE_1018 사장님 10/18 18:04 «추천대로»(결정 대기함 [110] 끝맺음)] 첫 문장 «오늘의 예식은 여기까지입니다» → «다 함께하는 촬영은 여기까지입니다» —
       이 줄은 전체 사진 뒤 · 가족사진 · 테이블 전이라 «예식이 끝났다»는 앞선 닫는 인사 · 단체 사진 안내와 «끝»이 세 번 겹쳤다 · 45(식사 있는 날)도 같은 자리라 함께 맞춤 · 46(온라인)은 그대로 ·
       결정 글 «사진은» 대신 «촬영은» — 사진 보내기 날 바로 앞 85 «사진은, 받으신 안내 페이지에서 …»와 첫 낱말이 겹친다(narr-words CHAIN_ECHO_1015) */
    'end-1a-farewell': '이제 두 사람이 하객 여러분께 감사 인사를 드리겠습니다. 곧이어 양가 직계 가족분들과 기념 촬영이 이어집니다. 촬영에 함께하실 분들께서는 끝까지 자리를 함께해 주시길 바랍니다. 이후에는 안내에 따라 촬영과 식사 장소로 이동해 주시면 됩니다.',   /* ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · 안내 = 문정] 45 · 110 첫 문장 = MJ36_1114 mj36b(누가 인사하는지 넣음) · «가족분들과의» → «가족분들과» · 옛 글 «하객 여러분께 인사를 올리겠습니다. … 끝까지 자리를 함께해 주세요. … 촬영과 피로연 장소로 …» */   /* ★[MODERN_WORDS_1024 검토 164] 45 · 110 «~오니 · 촬영 대상이신 분들» → 요즘 말 · 뜻 그대로 */
    /* ★★[THANKS_TEXT 2026-09-26 사장님 확인 · 코워크 제안 고친 판 · 덧 7] 식사 없는 날 판(110) — 1 · 2 · 3 · 4 · 7 뒤에 귀가 인사. 같은 글은 한 번 받아 두 판에 함께 쓴다([DUP_ONCE]). */
    'end-1c-thanks-nomeal': '이제 두 사람이 하객 여러분께 감사 인사를 드리겠습니다. 곧이어 양가 직계 가족분들과 기념 촬영이 이어집니다. 촬영하실 분들께서는 끝까지 자리를 함께해 주시길 바랍니다. 오늘 하루 행복한 추억 가득하세요.',
    /* ★[ONLINE_ALREADY_ENDED 2026-08-16] 이 문안은 **더 이상 쓰이지 않는다.**
       마지막 문장(「화면으로 함께해 주신 분들께도, 두 사람이 곧 인사드리겠습니다」)이
       라이브가 이미 끝난 자리에서 나가던 말이라 갈래를 접었다(위 _farewell 주석 참고).
       ★지우지는 않는다 — 46_end-1b-farewell-online.mp3 가 녹음돼 있고, 「쓰이지 않는 문안」과
         「없는 문안」은 다르다. 결정이 되돌아오면 여기가 근거가 된다. 되살릴 땐 마지막 문장부터 다시 볼 것. */
    'end-1b-farewell-online': '오늘의 예식은 여기까지입니다. 자리를 옮기시기 전에, 두고 가시는 물건이 없는지 한 번만 살펴 주십시오. 화면으로 함께해 주신 분들께도, 두 사람이 곧 인사드리겠습니다.',
    /* ★[END2_T2_1018 라운드 9 2026-10-18 · SOURCE_FIRST_1016] 앞 두 문장(우리 글 «끝까지 두 사람의 곁을 … · 여러분 덕분에, 부부로서의 첫날이 …»)을 자료 T2 «폐식 안내» 끝 문장으로 — 뜻(감사 · 오늘의 시작)이 같고 어느 날에도 참 ·
       띄어쓰기만(«함께 해주신» → «함께해 주신») · 끝 «남은 하루 행복하게 보내세요.»는 자료 DD ⑦ 그대로 · 옛 두 문장 되살리지 말 것 */
    /* ★[END_ONCE_1018 인스타 섹션 검토 6판 65] 이 줄을 듣는 것은 가족 · 따로 사진 남길 분뿐이다(나머지는 110 뒤 귀가) — «오늘의 시작을 함께해 주신 모든 분들께»(T2)는 그 자리에 없는 분까지 부른다(④) ·
       자료 U1 «끝까지 함께 해주신 하객 여러분께»의 «끝까지 함께해 주신»으로 · 뒤는 T2 그대로 */
    /* ★[REVIEW30_1023 검토 154] 47 = U1 마지막 인사 + DD ⑦ 그대로 */
    'end-2-goodbye': '끝까지 함께해 주신 하객 여러분께 다시 한 번 진심으로 감사드립니다. 남은 하루 행복하게 보내세요.',
    'online-3-welcome': '화면으로, 마음으로 함께해 주신 여러분, 고맙습니다.',   /* ★[NARR_48_PICK_1215 CEO 12/15 19:49 ① «그대로» · 0-D 19:52 측정 깨끗] 48 = 대표님 11/30 고른 판 P0071(우성 11/28 audio_31 · 빠르기 0.912 = 범위 0.878 ~ 1.10 안) · 옛 글 «화면으로 함께해 주신 여러분, 반갑고 고맙습니다.»(문정) · ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · 안내 = 문정] 48 = RX3_1114 m48a_t2 · 옛 글 «화면으로 함께해 주시는 여러분, 반갑습니다.» */   // ★[LISTEN_FIX_1031 검토 176 사장님 실청] «보고 계신 분들» → «함께해 주시는 여러분»
    /* ★[NARR_GO_1122] 385 · 384 글 — 385 는 137 첫 문장만 «현장에 자리해 주신 하객분들과, 온라인으로 함께해 주시는 분들께»(ONLINE_GREET_1119 대표님 11/19 21:58 «추천대로» · 11/22 반영 승인) · 384 는 13 의 둘째 문장을 뺀 글(소리는 13 그대로 잘라 씀) */
    'narr-open-online': '오래 기다리셨습니다. 현장과 온라인으로 함께해 주신 여러분께, 양가를 대신해 깊이 감사드립니다. 오늘은 주례 선생님을 따로 모시지 않고, 함께해 주신 모든 분이, 주례이자 사랑의 증인이 되어 주십니다. 그런 만큼, 지금부터 신랑과 신부의 예식을, 여러분의 큰 박수로 시작하겠습니다!',   /* ★[NARR_PICK_1215] 385 = 대표님 11/30 고른 4차 판 P0250 */
    /* ★[CLOSE_C_GO_1122] 386 ~ 389 글 — 폐식 판 글의 구령 바로 앞에 «현장과 화면 너머에서 함께해 주신 모든 분들, 정말 고맙습니다.» */
    'narr-close-bow-online': '이상으로 오늘의 결혼식을 마치겠습니다. 준비는 두 사람이 했지만, 오늘을 완성해 주신 건, 현장과 화면으로 함께해 주신 여러분입니다. 신랑 신부는 와 주신 한 분 한 분을, 눈에 잘 담아 주시기 바랍니다. 마지막까지 큰 박수 부탁드립니다. 신랑 신부, 하객 여러분께 인사!'   /* ★[NARR_PR1_TEXT_1205] 녹음 대본 글(1HJXn · 소리 94683c14b0bd) — 108 closeBow 를 바꿔 파생 대신 글 그대로 */,
    'narr-vow-in-face': '다음은 혼인 서약의 순서가 있겠습니다. 두 사람이 직접 준비한 사랑의 서약을, 하객 여러분과 함께 귀 기울여 듣겠습니다. 먼저 신랑님께서, 신부를 바라보며 읽어 주세요.',   // ★[NARR_384_PICK_1215] 대표님 12/15 20:44 새 1판 e14b_384_1(P0262) · 끝 «읽어 주세요»
    'bridge-4-wait-emotion': '잠시 이대로 두겠습니다. 이 시간도, 예식의 한 부분입니다.',
    'bridge-5-wait-setup': '다음 순서를 준비하고 있습니다. 끝나는 대로 이어 가겠습니다.',
    'bridge-6-resume': '기다려 주셔서 감사합니다. 이어서 진행하겠습니다.',
    /* [OPEN_COURSE] 새 줄 11개 — 원천은 assets/ritual-open.js 의 NAR 다(여기는 이름표만 붙인다 · 글자를 옮겨 적지 않는다). */
    'guest-4-1min-pre': O.NAR.guest4Pre,
    'narr-prevideo-in': O.NAR.prevideoIn,
    'narr-candle-in-mothers': O.NAR.candleIn.mothers, 'narr-candle-in-parents': O.NAR.candleIn.parents,
    'narr-candle-in-fathers': O.NAR.candleIn.fathers, 'narr-candle-in-others': O.NAR.candleIn.others,
    'narr-candle-out': O.NAR.candleOut,
    /* [OPEN_DECL_1014 · CANDLE_CALL_1014 · CANDLE_TONE_1014 · TRIB_NAME_1014 · ENTRY_ARRIVE_1014] 137 ~ 144 — 이름표만(글은 원천) */
    'narr-open': O.NAR.open, 'narr-candle-bow': O.NAR.candleBow.two, 'narr-candle-bow-four': O.NAR.candleBow.four, 'narr-candle-bow-fathers': O.NAR.candleBow.fathers, 'narr-candle-bow-others': O.NAR.candleBow.others,   /* [CANDLE_CALL_SRC_1016] */ 'narr-candle-out-formal': O.NAR.candleOutFormal,
    'narr-tribute-name': O.NAR.tributeName, 'narr-tribute-pair': O.NAR.tributePair, 'tribute-call': O.NAR.tributeCall, 'narr-entry-arrive': D.NARR.entryArrive, 'tribute-call-say': O.NAR.tributeCallSay, 'tribute-hug': O.NAR.tributeHug,   /* [TRIB_CALL_SAY_1014] 145 */
    'declare-clap-a': O.NAR.clapAsk, 'declare-clap-b': O.NAR.clapDeclare,
    'toast-pour-mix': O.NAR.pourMix, 'toast-pour-family': O.NAR.pourFamily,
    'narr-free-in-video': O.NAR.freeIn.video, 'narr-free-in-stage': O.NAR.freeIn.stage, 'narr-free-in-gift': O.NAR.freeIn.gift, 'narr-free-in-speech': O.NAR.freeIn.speech,
    'narr-free-out-clap': O.NAR.freeOut, 'narr-free-fail': O.NAR.freeFail,
    'tribute-bow-groom': O.NAR.bowGroom, 'toast-both-pour-b': O.NAR.toastBothPour,
    /* [BRIDGE_LINK] 이음말 넷 — 원천 ritual-open NAR.bridge(여기는 이름표만) */
    'bridge-b3-clap-thanks': O.NAR.bridge.clapThanks, 'bridge-b4-breath': O.NAR.bridge.breath,
    'bridge-b5-video-out': O.NAR.bridge.videoOut, 'bridge-b6-lighter': O.NAR.bridge.lighter,
    /* [BRIDGE_MORE_1018] 이음말 일곱 · 축가 맺는 말 가족 · 친구 판 */
    'bridge-b7-entry-ready': O.NAR.bridge.entryReady, 'bridge-b8-face-guests': O.NAR.bridge.faceGuests, 'bridge-b9-declare-seat': O.NAR.bridge.declareSeat, 'bridge-b9-declare-seat-end': O.NAR.bridge.declareSeatEnd,
    'bridge-b10-speech-clap': O.NAR.bridge.speechClap, 'bridge-b11-song-light': O.NAR.bridge.songLight, 'bridge-b12-tribute-calm': O.NAR.bridge.tributeCalm,
    'bridge-b13-toast-stay': O.NAR.bridge.toastStay, 'narr-song-end-friend': D.NARR.songEndFriend,
    'bridge-b14-candle-name': O.NAR.bridge.candleName,   // [CANDLE_NAME_1019]
    /* [PV_EX_NAR] 식전 영상 소개 나레이션 예시 2~4 — 원천 ritual-open NAR.pvEx */
    'narr-prevideo-out': O.NAR.prevideoOut,   // [PV_OUT_1019]
    'narr-prevideo-in-ex2': O.NAR.pvEx[0], 'narr-prevideo-in-ex3': O.NAR.pvEx[1], 'narr-prevideo-in-ex4': O.NAR.pvEx[2],
    /* [GUEST_EX_NAR] 하객 맞이 나레이션 예시 2~4 — 원천 ritual-open NAR.guestEx */
    'guest-ex2-1-arrival': O.NAR.guestEx[0][0],
    'guest-ex2-2-10min': O.NAR.guestEx[0][1],
    'guest-ex2-3-5min': O.NAR.guestEx[0][2],
    'guest-ex2-4-1min': O.NAR.guestEx[0][3],
    'guest-ex3-1-arrival': O.NAR.guestEx[1][0],
    'guest-ex3-2-10min': O.NAR.guestEx[1][1],
    'guest-ex3-3-5min': O.NAR.guestEx[1][2],
    'guest-ex3-4-1min': O.NAR.guestEx[1][3],
    'guest-ex4-1-arrival': O.NAR.guestEx[2][0],
    'guest-ex4-2-10min': O.NAR.guestEx[2][1],
    'guest-ex4-3-5min': O.NAR.guestEx[2][2],
    'guest-ex4-4-1min': O.NAR.guestEx[2][3],
    'narr-table-in': D.NARR.tableIn,   // [TABLE_GREET_1008]
    'narr-entry-bow': D.NARR.entryBow,   // [MATJEOL_1011]
    'narr-welcome-in-face': D.NARR.welcome.face,   // [SEAM_WORD_1107 J06]
    'midvideo-in-thanks': "오늘 두 사람이 부모님께 꼭 전하고 싶은 마음이 있다고 합니다.",   // [MID17_CLIPS_1107] ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · MIDV_1114/RX2_1114 새 녹음] 351 = v351c2(반쯤 알림 · 따뜻) · 옛 글 «다음은 오늘 예식에서 … 함께 보시겠습니다.»(세 문장)
    'midvideo-in-story': "두 사람이 함께 걸어온 이야기를 영상에 담았습니다. 함께 보시겠습니다.",   // [MID17_CLIPS_1107] ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · MIDV_1114/RX2_1114 새 녹음] 352 = v352n · 옛 글 «두 사람이 오늘을 위해 정성스레 준비한 영상이 있습니다. 두 사람이 함께 걸어온 이야기, 함께 보시겠습니다.»
    'midvideo-in-plain': "두 사람이 준비한 영상 한 편, 함께 보시겠습니다.",   // [MID17_CLIPS_1107] ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · MIDV_1114/RX2_1114 새 녹음] 353 = v353n · 옛 글 «오늘의 특별한 순간을 더 특별하게 만들어 줄 영상을 두 사람이 준비했습니다. 함께 보시겠습니다.»
    'midvideo-out-thanks': "영상을 준비한 두 사람에게, 따뜻한 박수 부탁드립니다.",   // [MID17_CLIPS_1107] ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · MIDV_1114/RX2_1114 새 녹음] 354 = 글 그대로 · 다시 녹음 v354
    /* ★[NARR_ROLE_1115] 358 ~ 378 «누가» 줄 — 자료 U1 176 ~ 180 · 185 ~ 187 · NN 186 · 12_축가 376 · 321 원문의 이름 칸에 역할만(SOURCE_FIRST_1016 ①) · ★[ROLE_SHIP_1117] 366 ~ 378 은 대표님 11/17 고른 새 글(축사 S1 · 축가 G2 · 두 분 직접 E1) */
    'bless-one-gf': "이제 두 사람의 행복한 가정을 기원하는 신랑 아버님의 귀중한 덕담 말씀이 있겠습니다.",
    'bless-one-bf': "이제, 신부 아버님께서, 두 사람의 행복한 가정을 기원하며 덕담을 준비해 주셨습니다.",
    'bless-one-gm': "이제, 신랑 어머님께서, 두 사람의 행복한 가정을 기원하며 덕담을 준비해 주셨습니다.",
    'bless-one-bm': "이제, 신부 어머님께서, 두 사람의 행복한 가정을 기원하며 덕담을 준비해 주셨습니다.",
    'bless-first-gf': "먼저, 신랑 아버님의 따뜻한 덕담 말씀 듣겠습니다.",
    'bless-first-bf': "먼저, 신부 아버님의 따뜻한 덕담 말씀 듣겠습니다.",
    'bless-first-gm': "먼저, 신랑 어머님의 따뜻한 덕담 말씀 듣겠습니다.",
    'bless-first-bm': "먼저, 신부 어머님의 따뜻한 덕담 말씀 듣겠습니다.",
    'speech-gfr': "신랑의 친구분께서 진심 어린 축사를 준비해 주셨습니다.",
    'speech-bfr': "신부의 친구분께서 진심 어린 축사를 준비해 주셨습니다.",
    'speech-gfa': "신랑의 가족분께서 진심 어린 축사를 준비해 주셨습니다.",
    'speech-bfa': "신부의 가족분께서 진심 어린 축사를 준비해 주셨습니다.",
    'speech-cfr': "신랑 신부의 친구분께서, 진심 어린 축사를 준비해 주셨습니다.",
    'song-who-gfr': "신랑의 친구분께서, 두 사람의 앞날을 축복하는 노래 선물을 준비해 주셨습니다.",
    'song-who-bfr': "신부의 친구분께서, 두 사람의 앞날을 축복하는 노래 선물을 준비해 주셨습니다.",
    'song-who-gfa': "신랑의 가족분께서, 두 사람의 앞날을 축복하는 노래 선물을 준비해 주셨습니다.",
    'song-who-bfa': "신부의 가족분께서, 두 사람의 앞날을 축복하는 노래 선물을 준비해 주셨습니다.",
    'song-who-cfr': "신랑 신부의 친구분께서, 두 사람의 앞날을 축복하는 노래 선물을 준비해 주셨습니다.",
    'song-self-g': "신랑이 신부를 위해 직접 부르는 축가입니다.",
    'song-self-b': "신부가 신랑을 위해 직접 부르는 축가입니다.",
    'song-self-c': "신랑 신부가 직접 부르는 축가입니다.",
    /* ★[ROLE_SHIP_1117] 대표님 11/17 고름 — 축사 S1 · 축가 G2 · 두 분 직접 E1 · 뒤 붙임 A1 · B1 · C1(릴스 방 ROLE_FOLLOW_1117) · 366 ~ 378 도 이 판 글 */
    'speech-none': "신랑 신부가 부탁드린 분께서, 진심 어린 축사를 준비해 주셨습니다.",
    'song-none': "두 사람의 앞날을 축복하는 축가입니다.",
    'clap-speech': "따뜻한 박수로 맞이해 주시기 바랍니다.",
    'clap-song': "큰 박수로 모시겠습니다.",
    'clap-self': "뜨거운 응원의 박수 부탁드립니다.",
    'midvideo-out-story': "영상을 준비한 두 사람에게 따뜻한 박수 부탁드립니다.",   // [MID17_CLIPS_1107] ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · MIDV_1114/RX2_1114 새 녹음] 355 = v355n · 옛 글 «두 사람이 얼마나 정성스럽게 오늘을 준비했는지 알 수 있었던 시간이었습니다. 따뜻한 박수 부탁드립니다.»
    'narr-thanks-in': D.NARR.thanksIn,   // [THANKS_SWAP_1122] 감사 인사 자리의 감사문 판
    'narr-declare-in-friend': D.NARR.declareIn   // [DECLARE_BY_PERSON] · [DECLARE_ANYONE] 여는 말은 하나(이름은 옛 판 그대로 · 134 · 135 는 RETIRED)
  };
  /* ★★[EX_MANY_1017] 나레이션 멘트 예시 2 ~ 4 의 글 — 원천은 ritual-open NAR_EX 하나(손으로 옮겨 적지 않는다 · narExClips 가 같은 글을 한 번만 낸다) ·
       slug = 지금 slug + «-ex2 ~ -ex4» · FILES 맨 끝에 같은 이름이 있어야 번호(파일)가 생긴다(scripts/audit/nar-ex.mjs 가 둘을 맞댄다) */
  (O.narExClips ? O.narExClips() : []).forEach(function (x) { EXTRA[x.slug] = x.text; });
  /* ★[CLOSE_C_GO_1122] 폐식 칩 판(185 · 186 · 187)의 온라인 날 글 — 칩 글에서 구령 바로 앞에 감사 한 줄(386 은 위 기본 글) */
  ['narr-close-bow-ex2', 'narr-close-bow-ex3', 'narr-close-bow-ex4'].forEach(function (k) { if (EXTRA[k]) EXTRA[k + '-online'] = EXTRA[k].replace('신랑 신부, 하객 여러분께 인사!', '현장과 화면 너머에서 함께해 주신 모든 분들, 정말 고맙습니다. 신랑 신부, 하객 여러분께 인사!'); });
  /* ★[NARR_PICK_1215] 388 · 389 = 대표님 11/30 고른 4차 판(P0251 · P0252) — 감사 줄이 칩 글 안에 들어간 녹음이라 글을 녹음에 맞춘다(글 = 소리) */
  if (EXTRA['narr-close-bow-ex3-online']) EXTRA['narr-close-bow-ex3-online'] = '살면서 이렇게 뜨거운 응원과 축하를 받는 일이 또 얼마나 있을까요? 오늘 이 순간을, 현장과 화면으로 빛내 주신 여러분, 진심으로 감사드립니다. 두 사람이 앞으로 행복하게 잘 사는 모습도, 계속 지켜봐 주시고, 응원 많이 해 주시기 바랍니다. 신랑 신부, 하객 여러분께 인사!';
  if (EXTRA['narr-close-bow-ex4-online']) EXTRA['narr-close-bow-ex4-online'] = '이상으로 신랑 신부의 결혼식을 모두 마치겠습니다. 바쁘신 가운데 현장과 화면으로 함께해 주신 하객 여러분께, 양가 가족을 대신하여 진심으로 감사의 말씀을 드립니다. 신랑 신부, 하객 여러분께 인사!';
  /* ★[CLOSE_387_REC_1206] 185 는 대표님 11/30 고른 판(«하루하루가»)으로 바뀌었고 387(온라인 판) 소리는 11/22 녹음(«매일이 항상») 그대로다 — 387 글은 녹음 글로 둔다(글 = 소리). 387 을 다시 받으면 이 줄을 뺀다 */
  if (EXTRA['narr-close-bow-ex2-online']) EXTRA['narr-close-bow-ex2-online'] = '신랑 신부의 하루하루가 행복하고 찬란하길 바라면서, 오늘 결혼식을 모두 마치겠습니다. 마지막까지 큰 박수 부탁드립니다. 현장과 화면으로 함께해 주신 모든 분들, 정말 고맙습니다. 신랑 신부, 하객 여러분께 인사!';   /* ★[GUHO_SPLICE_1215] 387 = CEO 12/18 21:12 ② 본문 고른 판(P0261 · 5SsbjD c08) + 구호 창고 판 */
  /* ★[DECL_TITLE_1031] 호칭 판 글 — 원천 ritual-open(declInText · declSeatText · 말투 앞 문장 DECL_TONE_HEAD) 하나 */
  if (O.DECL_TITLES) O.DECL_TITLES.slice(0, 4).forEach(function (t) {
    ['', '-ex2', '-ex3', '-ex4'].forEach(function (ex, i) { EXTRA[O.declInSlug('narr-declare-in-friend' + ex, t[0])] = O.declInText(i, t[1]); });
    EXTRA[O.declInSlug('bridge-b9-declare-seat-end', t[0])] = O.declSeatText(t[1]); });
  /* ★[J177_268_NEW_1201 J-1129-177 · CEO 23:05 · RECON 62f762e] 268(신부 아버님 · 기본 말투)만 새 녹음(3안 글)과 같은 글 — 다른 호칭 · 말투 갈래는 틀 그대로 · 옛 «오늘의 성혼 선언은 신부 아버님께서 직접 …» 되살리기 금지 */
  if (EXTRA['narr-declare-in-friend-bdad']) EXTRA['narr-declare-in-friend-bdad'] = '다음은 성혼선언입니다. 두 사람이 부부가 되었음을, 오늘은 신부 아버님의 목소리로 선언해 주시겠습니다.';
  /* ★★[CLOSING_LINE_1031 검토 178] 마무리 멘트 글 — 이미 녹음된 문장만(새 글 0) · 원천 문장은 그 클립의 EXTRA 하나(손으로 옮겨 적지 않는다) ·
       [줄 주인 · 문장] 묶음 — 줄 주인은 녹음한 목소리(안내 = 진희 · 진행 = 우성 · 빌려 오는 자리 그대로) */
  var _sents = function (t) { return String(t || '').match(/[^.!?]+[.!?]/g).map(function (x) { return x.trim(); }); };
  /* ★[CLOSING_SRC_1031 검토 179] 넷째 칸 = 자료 판정(src) — 사장님 대본 점검 그대로 */
  var CL_THX = ['안내', _sents(EXTRA['end-2-goodbye'])[0], '47_end-2-goodbye#0', '자료 — U1 마지막 인사 · DD ⑦'], CL_DAY = ['안내', _sents(EXTRA['end-2-goodbye'])[1], '47_end-2-goodbye#1', '자료 — U1 마지막 인사 · DD ⑦'],
    /* ★[CLOSING_ONE_VOICE_1031 검토 179 덧 · 사장님 실청 21:55] 마무리 = 진희(안내) 한 목소리 — 식사 두 문장은 266(우성) 녹음을 빌리지 않고 진희 새 녹음(셋째 칸 null = 새 녹음 · 음성 쉼) */
    CL_MEAL = [['안내', _sents(EXTRA['narr-photo-pre-meal'])[3], null, '우리 운영 · 자료 없음(우리만의 예약 식사라 자료가 없음 · 유지)'], ['안내', _sents(EXTRA['narr-photo-pre-meal'])[4], null, '우리 운영 · 자료 없음(우리만의 예약 식사라 자료가 없음 · 유지)']],
    CL_UP = ['안내', EXTRA['narr-photo-upload'], '264_narr-photo-upload#0', '자료 — G2 3-3'];
  /* ★★[CLOSING_MEAL_DUP 검토 185 · 사장님 11:39 «추천대로 진행»] 식사 있는 판(291 · 296)은 266#1 «장소와 시간은 여러분이 받으신 모바일 청첩장의 하객 안내를 통해 확인해 주세요.» 바로 뒤라
     264 «여러분이 받으신 모바일 청첩장의 하객 안내를 통해 …»가 두 문장 연속으로 겹쳤다 — 식사 판만 264 앞머리를 줄인 새 문장(진희 새 녹음 · 녹음 전엔 글로) · 식사 없는 판(288 · 290 · 293 · 295)은 264 그대로 */
  var CL_UP_MEAL = ['안내', '오늘 찍으신 사진도 그곳에서 바로 올리실 수 있습니다.', null, '자료 — G2 3-3(앞머리 «여러분이 받으신 모바일 청첩장의 하객 안내를 통해»를 «그곳에서»로 줄임 · 바로 앞 식사 줄과 겹쳐서)'];
  /* ★[CLOSING_NO_CREW_1031 검토 179 덧 · 사장님 실청 21:55 «굳이 이런 멘트 없이 작가님이 자연스럽게 안내»] 44 «여기서부터는 작가님이 안내해 드립니다.»는 마무리에서 뺐다 — 되살리지 말 것(44 녹음 · 파일은 옛 코스가 그대로 쓴다 · clip-status legacy)
       CL_CREW 는 쉬는 294(그 판에 남은 문장이 44 하나뿐이라 RETIRED)의 녹음 기록으로만 남는다 — 살아 있는 판에 넣지 않는다 */
  var CL_CREW = ['진행', EXTRA['end-0-photo'], '44_end-0-photo#0', '9/6 설계한 넘김 말 · 검토 179 덧(사장님 실청 21:55)으로 마무리에서 뺐다 · 294 녹음 기록'];
  /* ★★[CLOSING_CHEER_195 검토 195 · 사장님 23:13 «좋아» · 검토 189 후보에서 고름] 응원 한 문장(진희 새 녹음) — 감사 문장 뒤 · «남은 하루 …» 앞 · 감사 없이 시작하는 판(-nt)은 맨 앞 ·
       닫는 멘트 칩이 이미 응원을 부탁하는 날(«다정하게» 186 «… 응원 많이 해 주시기 바랍니다»)은 같은 부탁이 겹쳐 빼고(-nt-nc · 325 ~ 328) · 칩 넷 판별: 담백하게(108) · 잔잔하게(185 «행복하길 바라면서»는 바람이지 부탁이 아니다) · 격식 있게(187) = 넣음 / 다정하게(186) = 뺌 */
  var CL_CHEER = ['안내', '두 사람의 앞날에도 변함없는 응원과 축복 부탁드립니다.', null, '검토 189 자료 후보 · 사장님 확정(검토 195 · 23:13)'];
  var CLOSE_CHEER_EX = { 'narr-close-bow-ex3': 1 };   /* [CLOSING_CHEER_195] 칩 글에 이미 응원 부탁이 있는 칩 — 새 칩을 더하면 여기도 본다 */
  /* ★★[END_FLOW_200 검토 200 · 사장님 12:57 ~ 13:00 «마무리 멘트 이후 단체 사진 · 그 안내는? · 촬영 후 안내는 단체 사진 이후 · 더 찍고 싶은 분은 남아서»]
       마무리 멘트 끝 = 늘 모이기 문장(진희 새 녹음) · «남은 하루 행복하게 보내세요.»(47#1 · CL_DAY)는 촬영 후 안내 끝으로 옮겼다(식사 없는 판 · 기존 소리 그대로) — 마무리 멘트에 되살리지 말 것 */
  var CL_GA = ['안내', '이어서 단체 사진을 찍겠습니다.', null, '검토 200 · 대본 확정(사장님 12:57 · 17:08 한 문장)'];   // ★[END_FLOW_200 · 사장님 17:08 «작가님을 언급하지는 말고 · 자연스럽게 작가님이 이어받아서 진행»] 마무리 멘트 끝 = 이 한 문장 · «작가님 안내에 따라 … 모여 주세요» · «작가님이 안내해 드립니다»는 넣지 않는다(녹음 문장에 «작가님» 없음 · 10/31 «모여 달라 · 앞을 봐 달라» 멘트 없음 그대로)
  /* ★★[INFO_SPLIT_200 검토 200 수정 2] 마무리 멘트 = 칩별 감사 · 응원 + 식사 날만 «식사 시각 · 합류» 두 문장 + «이어서 단체 사진을 찍겠습니다.» —
       경로 · 사진 올리기 · «남은 하루»는 마무리에 없다(경로 · 사진은 5분 전 · 작별은 촬영 후 안내) · 하객 안내 갈래가 없어졌다 ·
       살아 있는 판 = 식사 없음 287 · 292 · 325 / 식사 · 예약 시각 342 ~ 344 / 식사 · 예약 시각 없음 339 ~ 341 · 나머지 열한 판은 쉰다(RETIRED · 글 · 받은 소리 그대로 — 5분 전이 빌려 쓴다) */
  var CL_RESV = ['안내', '식사는 안내된 예약 시각에 두 분과 함께합니다.', '321_after-photo-resv-guide#3', '검토 191 · 검토 200 수정 2(촬영 후 안내에서 마무리로 옮김 · 받은 소리 빌림)'], CL_NORESV = ['안내', '식사는 두 분과 함께합니다.', null, '검토 200 수정 2'],
    CL_JOIN = ['안내', '두 분은 남은 촬영을 마친 뒤 합류합니다.', null, '검토 200 수정 2'];
  /* ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · 안내 = 문정] 식사 날 마무리 글 — 예약 시각 있음(342 ~ 344) = «안내해 드린 시간 · 신랑 신부 · 두 사람은 … 자리합니다» 두 문장 · 없음(339 ~ 341) = 한 문장으로 합침 · 339 감사는 «진심으로» 없는 판(RX_1114 m339s1b · 342 는 47#0 그대로) ·
       옛 CL_RESV · CL_NORESV · CL_JOIN 은 옛 녹음 기록(살아 있는 판에 쓰지 않는다) */
  var CL_RESV2 = ['안내', '식사는 안내해 드린 시간에 시작됩니다.', null, '대표님 FINAL2 11/14 · [MJ_FINAL_1118] 문정 문구 확정 m7(342 · 343 · 344)'], CL_JOIN2 = ['안내', '두 사람은 남은 촬영을 마친 뒤에 자리합니다.', null, '대표님 FINAL2 11/14'],
    CL_NJ = ['안내', '신랑 신부도 남은 촬영을 마친 뒤 식사 자리에 합류합니다.', null, '대표님 FINAL2 11/14 · RX_1114 m339s3b · [MJ_FINAL_1118] 문정 문구 m6(339 · 340 · 341)'],
    CL_THX2 = ['안내', '끝까지 함께해 주신 하객 여러분께 다시 한 번 감사드립니다.', null, '대표님 FINAL2 11/14 · RX_1114 m339s1b'];
  var CLOSING_PARTS = {
    'narr-closing': [CL_THX, CL_CHEER, CL_GA], 'narr-closing-guide': [CL_THX, CL_CHEER, CL_UP, CL_GA],
    'narr-closing-soft': [CL_THX, CL_CHEER, CL_GA], 'narr-closing-soft-guide': [CL_THX, CL_CHEER, CL_UP, CL_GA],
    'narr-closing-meal': [CL_THX, CL_CHEER].concat(CL_MEAL, [CL_UP_MEAL, CL_GA]),   /* [CLOSING_MEAL_DUP] · [INFO_SPLIT_200] 쉬는 판(받은 «오늘 찍으신 사진도 …»를 5분 전이 빌린다) */
    'narr-closing-mealr': [CL_THX, CL_CHEER, CL_RESV2, CL_JOIN2, CL_GA], 'narr-closing-mealnr': [CL_THX2, CL_CHEER, CL_NJ, CL_GA],   /* [FINAL_APPLY_1115] */   /* [INFO_SPLIT_200] 식사 날 · 예약 시각 ± */
    /* [CLOSING_SRC_1031] 닫는 멘트 칩 187 «격식 있게»를 고른 날 — 47#0(감사) 없이 · [CLOSING_CHEER_195] 응원 문장이 맨 앞 */
    'narr-closing-nt': [CL_CHEER, CL_GA], 'narr-closing-guide-nt': [CL_CHEER, CL_UP, CL_GA],
    'narr-closing-soft-nt': [CL_CHEER, CL_GA], 'narr-closing-soft-guide-nt': [CL_CHEER, CL_UP, CL_GA],   /* ★[CLOSING_CHEER_195] 294 다시 쓴다 — 응원 한 문장(옛 판: 44 를 빼 남는 문장 0 이라 쉬었다 · [CLOSING_NO_CREW_1031] 44 는 여전히 없다 · CL_CREW 는 옛 녹음 기록) */
    'narr-closing-meal-nt': [CL_CHEER].concat(CL_MEAL, [CL_UP_MEAL, CL_GA]),   /* [CLOSING_MEAL_DUP] · 쉬는 판 */
    'narr-closing-mealr-nt': [CL_CHEER, CL_RESV2, CL_JOIN2, CL_GA], 'narr-closing-mealnr-nt': [CL_CHEER, CL_NJ, CL_GA],
    /* [CLOSING_CHEER_195] 칩 186 «다정하게»를 고른 날 — 감사 없이 · 응원 없이(옛 292 · 293 · 295 · 296 글 그대로) */
    'narr-closing-nt-nc': [CL_GA], 'narr-closing-guide-nt-nc': [CL_UP, CL_GA],
    'narr-closing-soft-guide-nt-nc': [CL_UP, CL_GA],
    'narr-closing-meal-nt-nc': CL_MEAL.concat([CL_UP_MEAL, CL_GA]), 'narr-closing-mealr-nt-nc': [CL_RESV2, CL_JOIN2, CL_GA], 'narr-closing-mealnr-nt-nc': [CL_NJ, CL_GA]
  };
  Object.keys(CLOSING_PARTS).forEach(function (k) { EXTRA[k] = CLOSING_PARTS[k].map(function (x) { return x[1]; }).join(' '); });
  /* ★★[GUEST_WELCOME_191 · AFTER_PHOTO_191 검토 191] 하객 맞이 · 촬영 후 안내 문장 창고 — 줄 하나 = [줄 주인 · 문장 · 빌려 오는 녹음 · 자료 판정] (CLOSING_PARTS 와 같은 모양) ·
       목소리 전부 진희(안내) · ★따옴표 없이(타입캐스트가 따옴표를 읽는다 · 191 보충 1) · 숫자는 한글(보충 2) · «장소는 … 확인해 주세요.»는 10분 전과 촬영 후가 같은 문장(보충 4) ·
       ★사진 줄은 하객 안내(guide)만 본다 — 하객 안내에는 «사진 올리기»가 늘 있다(우리 업로드가 기본 · photoShare 는 두 분이 넣은 바깥 링크 유무일 뿐 · guide.html photoShareHtml) ·
       ★식사 줄은 식사 자리(meal + mealFull) — 카페 · 다과만인 날은 «식사»라 하지 않는다(그날도 함께 이동하니 «조심히 돌아가세요»는 빼) */
  var GW_SRC = '검토 191 · GPT 6라운드 · 자료 G «스튜디오 웨딩 사전 안내 대본»';
  var gw = function (t, b) { return ['안내', t, b || null, GW_SRC]; };
  var GW = {
    hi: gw('발걸음해 주신 여러분, 고맙습니다.'), hiHost: gw('귀한 걸음 해 주신 하객 여러분, 고맙습니다.') /* [HOST_ARRIVAL_1205] 390 대표님 4판 글(1-0 16:47 · 17:00) */, voice: gw('오늘 예식은 신랑 신부가 미리 준비한 목소리로 안내해 드립니다.'), snap: gw('사진은 편하게, 마음껏 담아 주세요.'),
    up: gw('모바일 청첩장의 하객 안내에서 사진 올리기를 누르시면, 신랑 신부에게 바로 보내실 수 있습니다.'),   /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] R11 «있어요» → «있습니다»(안내 말투 하나로) */   /* ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · 안내 = 문정] 298 넷째 · 옛 글 «받으신 모바일 청첩장을 열고, 하객 안내에서 사진 올리기를 누르시면 두 분께 바로 보내실 수 있습니다.» */
    notice: gw('잠시 안내 말씀드립니다.'),   /* ★[NARR_ENG8_1218] 299 · 304 · 345 · 349 머리 = CEO 12/15 19:49 ③ 고른 판(P0256 · P0257 · P0259 · P0260) */
    ten: gw('십 분 뒤 예식이 시작됩니다.'), oTen: gw('십 분 뒤 본식을 시작하겠습니다.'),   /* [FINAL_APPLY_1115] «본식» → «예식» · oTen = 쉬는 판(-mgr · -mg · -mr · -m) 옛 글 */
    seat: gw('천천히 자리를 잡아 주세요.'),   /* [MJ_FINAL_1118] 문정 문구 확정 m3(309 · 347) */   /* [FINAL_APPLY_1115] 본식 이십 분 판(309 · 347) 끝 */
    n10: gw('약 십 분간 진행되고, 마친 뒤에는 다 함께 단체 사진 한 장을 찍습니다.'), n15: gw('약 십오 분간 진행되고, 마친 뒤에는 다 함께 단체 사진 한 장을 찍습니다.'), n20: gw('약 이십 분간 진행되고, 마친 뒤에는 다 함께 단체 사진 한 장을 찍습니다.'),   /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] R7 · R8 · R9 «기념 촬영이 있습니다» → «다 함께 단체 사진 한 장을 찍습니다»(299 · 304 · 309 · 345 ~ 347 · 형제 클립 같은 녹음) */
    oN10: gw('약 십 분간 진행되고, 마친 뒤에는 기념 촬영이 있습니다.'), oN15: gw('약 십오 분간 진행되고, 마친 뒤에는 기념 촬영이 있습니다.'), oN20: gw('약 이십 분간 진행되고, 마친 뒤에는 기념 촬영이 있습니다.'),   /* [NARR_FIX_1115_1] 쉬는 판(-mgr · -mg · -mr · -m) 옛 글 — 받은 소리 기록 */
    nShort: gw('마친 뒤에는 다 함께 단체 사진 한 장을 찍습니다.'),   /* [MJ_FINAL_1118] 문정 문구 확정 m2(348 · 349) · 앞 «예식이 시작됩니다» 와 «예식» 겹침 뺌 */   /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] R10(348 · 349) */   /* [FINAL_APPLY_1115] 옛 글 «본식을 마친 뒤에는 …» */   /* [K3_SHORT_1106] 10분 미만 본식 — 길이를 말하지 않는다(새 문장 · 녹음 대기) */
    meal: gw('식사는 단체 사진 뒤에 안내해 드립니다.'),   /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] R6(345 · 346 · 347 · 349 · 한 녹음) — 옛 «식사는 촬영을 마친 뒤, 신랑 신부와 함께합니다.»(기다리게 들림 · EARLY_EAT_OWNER_1115)는 되살리지 말 것 */ oMeal: gw('식사는 촬영 뒤에 함께합니다.'),   /* [FINAL_APPLY_1115] MJT_1114 mj32a · oMeal = 쉬는 판 옛 글 */
    mgr: gw('장소와 예약 시각은 모바일 청첩장의 하객 안내에서 확인해 주세요.'), mg: gw('장소는 모바일 청첩장의 하객 안내에서 확인해 주세요.'),
    mr: gw('장소와 예약 시각은 현장 디렉터에게 여쭤 주세요.'), m: gw('장소와 시간은 현장 디렉터에게 여쭤 주세요.'),
    five: gw('시작 오 분 전입니다.', '03_guest-3-5min#0'), online5: gw('온라인으로 함께하시는 분들은 화면과 소리를 확인해 주세요.'),
    soon: gw('잠시 후 예식이 시작됩니다.'),   /* ★[MJ_FINAL_1118 대표님 11/18 «예식 중에도 … 사진 … 없어도 될 듯»] 315 · 316 셋째 사진 문장(옛 snapOk)은 뺐다 — 사진 허락은 도착 298 «사진은 편하게, 마음껏 담아 주세요»에서 이미 나간다 · 되살리지 말 것 */   /* [FINAL_APPLY_1115] 315 · 316 «순서를» → «예식을» · 315 셋째 문장 더함 */ sit: gw('자리에 앉아 주시고, 휴대폰은 무음으로 바꿔 주세요.'), sitOn: gw('현장에 계신 분들은 마련된 자리에 앉아 주시고, 휴대폰은 소중한 시간을 위해, 무음으로 부탁드립니다.')   /* ★[NARR_ENG8_1218] 316 = CEO 12/15 19:49 ③ 고른 판(P0258 · 5SsbjD) · 315(sit)는 손대지 않는다 */,
    /* ★★[END_FLOW_200 최종 · 사장님 17:16 ~ 17:19 «식당 · 사진 업로드 충분히 · 가도 되는 타이밍 · 더 찍고 싶으면 남으라는 멘트»] 촬영 후 안내는 전체 단체 사진 직후 · 가족 사진 전 —
         «단체 사진을 마쳤습니다 → 이어서 가족 사진 → 더 남기고 싶으신 분들은 편하게 남아» · 식사 · 사진 올리기는 마무리 멘트에서 여기로 모았다 · 이동 허락은 맨 끝 ·
         옛 «끝까지 함께해 주셔서 고맙습니다» · «기념 촬영을 모두 마쳤습니다» · «따로 사진을 … 잠시 남아 주세요» · «이어서 두 분과 함께 식사합니다»는 뺐다(되살리지 말 것) */
    done: gw('단체 사진을 마쳤습니다.'), fam: gw('이어서 가족 사진을 찍겠습니다.'), stay: gw('두 분과 사진을 더 남기고 싶으신 분들은 편하게 남아 주세요.'),
    /* ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · 안내 = 문정] 317 = RX3_1114 «안내 밝게» 여섯 문장(한 톤) — 남기 → 이동 허락 → 물건 → 작별 · 옛 stay · things · goHome · day 는 319 · 324 · 쉬는 판이 쓴다 */
    stay2: gw('신랑 신부와 사진을 더 남기실 분들은 잠시 남아 주세요.'), goHome2: gw('다른 분들은 편히 돌아가셔도 좋습니다.'),   /* ★[MJ_FINAL_1118 대표님 11/18 문장별 판 «골랐어»] 317 여섯 문장 · 319 · 324 앞 셋도 317 과 같은 글 · 같은 소리(대본 MJ_319_324_HEAD_1118) */
    things2: gw('두고 가시는 물건이 없는지 한 번 살펴 주세요.'), day2: gw('남은 하루 행복하게 보내세요.'),   /* [MJ_FINAL_1118] 317 다섯째 · 여섯째 새 글(문장별 새 테이크 · 47 의 같은 글 소리를 빌리지 않는다) */
    dayMemory: gw('오늘 하루 행복한 추억 가득하시길 바랍니다.'),   /* [NARR_TEXT_SOUND_1212] 324 끝 문장 · 324 만 쓴다 */
    mealWhere: gw('식사 자리는 모바일 청첩장의 하객 안내에서 확인하실 수 있습니다.'),   /* [FINAL_APPLY_1115] 옛 324 끝 — [NARR_FIX_1115_1] 뒤로 쉬는 글(받은 소리 기록) */
    /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] 촬영 후 안내 — 식사 날 324 = 앞 셋 + R1 · R2 · R3 · 카페 · 다과만 날 319 = 앞 셋 + R4 · R5 · 물건 문장(things2)과 «먼저 식사 자리로 이동하셔도»(goMeal)는 뺐다(되살리지 말 것) */
    eatArr: gw('다른 분들은 먼저 가셔서 식사하셔도 좋습니다.'),   /* [MJ_FINAL_1118] 문정 문구 확정 m8(324) */ placeAt: gw('식사 장소는 모바일 청첩장의 하객 안내에서 확인하실 수 있습니다.'), visitAfter: gw('신랑 신부는 촬영과 정리를 마친 뒤 찾아뵙습니다.'),
    teaWhere: gw('차 한잔 함께하실 분은 모바일 청첩장의 하객 안내에서 장소를 확인해 주세요.'), greetThere: gw('신랑 신부도 촬영과 정리를 마친 뒤 그곳에서 인사드립니다.'),   /* [MJ_FINAL_1118] 319 새 글 m8b */
    mealUp5: gw('식사 장소 확인과 사진 올리기는 모바일 청첩장의 하객 안내에서 하실 수 있습니다.'),   /* [MJ_FINAL_1118] 문정 문구 확정 m5(356 · 357) */   /* [FINAL_APPLY_1115] 356 · 357 둘째 = MJ_1114 mj34b · 옛 oMealUp 은 쉬는 판(321 · 323)이 쓴다 */
    day: ['안내', '남은 하루 행복하게 보내세요.', '47_end-2-goodbye#1', '자료 — U1 마지막 인사 · DD ⑦ · [END_FLOW_200] 마무리 멘트에서 옮김(기존 소리)'],
    resv: gw('식사는 안내된 예약 시각에 두 분과 함께합니다.'), noResv: gw('식사는 두 분과 함께합니다.'),
    join: gw('두 분은 남은 촬영을 마친 뒤 합류합니다.'),
    goMeal: gw('그 밖의 분들은 먼저 식사 자리로 이동하셔도 좋습니다.'), goHome: gw('그 밖의 분들은 이제 편히 돌아가셔도 좋습니다.'),
    /* 쉬는 촬영 후 안내 판(318 · 320 ~ 323)의 옛 글 — 받은 소리 기록 · 살아 있는 판에 쓰지 않는다 */
    oDone: gw('단체 사진을 모두 마쳤습니다.'), oThx: gw('끝까지 함께해 주셔서 고맙습니다.'), oStay: gw('두 분과 따로 사진을 남기고 싶으신 분들은 잠시 남아 주세요.'), oNoResv: gw('이어서 두 분과 함께 식사합니다.'),
    oMealUp: gw('식사 장소 확인과 사진 올리기는 모바일 청첩장의 하객 안내에서 하실 수 있습니다.'), oResv: gw('식사 장소와 예약 시각은 현장 디렉터에게 여쭤 주세요.'), oPlace: gw('식사 장소는 현장 디렉터에게 여쭤 주세요.'),
    upThere: ['안내', '오늘 찍으신 사진도 그곳에서 바로 올리실 수 있습니다.', null, '자료 — G2 3-3(앞머리를 «그곳에서»로 줄임 · 바로 앞 식사 장소 줄과 겹쳐서 · CLOSING_MEAL_DUP 의 그 문장)'],
    pUp: gw('오늘 담으신 사진은 모바일 청첩장의 하객 안내에서 올리실 수 있습니다.'),
    things: gw('두고 가시는 물건이 없는지 한 번 살펴 주세요.'), bye: gw('조심히 돌아가세요.')
  };
  var GUEST_PARTS = { 'guest-w-arrival': [GW.hi, GW.voice, GW.snap], 'guest-w-arrival-host': [GW.hiHost, GW.snap] /* [HOST_ARRIVAL_1205] 390 */, 'guest-w-arrival-guide': [GW.hi, GW.voice, GW.snap, GW.up],
    'guest-w-5m-online': [GW.five, GW.online5], 'guest-w-1m': [GW.soon, GW.sit], 'guest-w-1m-online': [GW.soon, GW.sitOn],   /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] 316 + 315 셋째(새 녹음 0 · 315 와 같은 소리 · 같은 값) */
    /* ★[END_FLOW_200 최종] 앞 셋(마침 · 가족 사진 · 남아 주세요) → 식사(예약 시각 ±) → 경로(하객 안내: 장소 + 사진 · 예외 예식: 현장 디렉터 · 사진 줄 없음) → 식사 날 합류 → 물건 → 이동 허락(맨 끝) ·
         카페 · 다과만인 날은 «식사»라 하지 않고 함께 이동하니 이동 허락 · 귀가 말 없이 물건에서 끝(AFTER_PHOTO_191 그대로) */
    /* ★[INFO_SPLIT_200] 촬영 후 안내 = 남기 · 물건 · 이동 허락(+ 작별) — 식사 있음 324 · 없음 317 · 카페 · 다과만 319(함께 이동하는 날이라 이동 허락 · 귀가 말 없이 · AFTER_PHOTO_191 그대로) · 나머지 다섯 판은 쉰다(글은 옛 기록) */
    'after-photo': [GW.done, GW.fam, GW.stay2, GW.goHome2, GW.things2, GW.day2],   /* [FINAL_APPLY_1115] */ 'after-photo-meal': [GW.done, GW.fam, GW.stay2, GW.eatArr, GW.placeAt, GW.visitAfter, GW.dayMemory],   /* ★[NARR_TEXT_SOUND_1212 CEO 12/12 21:49 · 원장 P0105] 324 소리 끝 문장(12/01 AJMv6 «고름 1판» · 받아쓰기 1.000) — 글을 소리에 맞춤 */   /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] 324 */   /* ★[FINAL_APPLY_1115 대본 11/15 «319 · 324 읽은 방식 맞음»] 324 = 317 T3 1 · 2 · 3 · 5문장 + 식사 두 문장 */
    'after-photo-cafe': [GW.done, GW.fam, GW.stay2, GW.teaWhere, GW.greetThere],   /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] 319 */   /* [FINAL_APPLY_1115] 319 = 317 T3 1 · 2 · 3 · 5문장 */
    'after-photo-guide': [GW.oDone, GW.oThx, GW.oStay, GW.pUp, GW.things, GW.day], 'after-photo-cafe-guide': [GW.oDone, GW.oThx, GW.oStay, GW.pUp, GW.things],   /* 쉬는 판 — 옛 글 그대로(받은 소리를 5분 전이 빌린다) */
    'after-photo-resv-guide': [GW.oDone, GW.oThx, GW.oStay, GW.resv, GW.oMealUp, GW.things], 'after-photo-resv': [GW.oDone, GW.oThx, GW.oStay, GW.resv, GW.oResv, GW.things],
    'after-photo-meal-guide': [GW.oDone, GW.oThx, GW.oStay, GW.oNoResv, GW.oMealUp, GW.things] };
  /* ★[INFO_SPLIT_200] 10분 전 = 시작 예고 + 본식 길이 + 식사 날 «식사는 촬영 뒤에 함께합니다.» 뿐 — 확인 경로는 5분 전으로 옮겼다(-mgr · -mg · -mr 는 쉬는 판 · 글은 -m 과 같게) */
  [10, 15, 20].forEach(function (n) { var b = [GW.ten, GW['n' + n]], e = n === 20 ? [GW.seat] : [], o = [GW.oTen, GW['oN' + n]];   /* [NARR_FIX_1115_1] 쉬는 판 옛 글 */   /* [FINAL_APPLY_1115] 이십 분 판만 끝에 «아직 자리에 …» */
    GUEST_PARTS['guest-w-10m-n' + n] = b.concat(e); GUEST_PARTS['guest-w-10m-n' + n + '-meal'] = b.concat([GW.meal], e);
    /* 쉬는 판 — 옛 글 그대로(받은 경로 문장을 5분 전이 빌린다) */
    GUEST_PARTS['guest-w-10m-n' + n + '-mgr'] = o.concat([GW.oMeal, GW.mgr]); GUEST_PARTS['guest-w-10m-n' + n + '-mg'] = o.concat([GW.oMeal, GW.mg]);
    GUEST_PARTS['guest-w-10m-n' + n + '-mr'] = o.concat([GW.oMeal, GW.mr]); GUEST_PARTS['guest-w-10m-n' + n + '-m'] = o.concat([GW.oMeal, GW.m]); });
  /* ★[GW309_NEW_1201 J-1129-177 · 대표님 01:11 T309_1 · CEO 00:43] 309(이십 분 · 식사 없는 날) 새 글 — 347(식사 날)은 [GW10M_MEAL_1205] 새 글(아래) · 옛 309 «십 분 뒤 … 약 이십 분간 진행되고 … 천천히 자리를 잡아 주세요.» 되살리기 금지 — 12/01 대표님 */
  GUEST_PARTS['guest-w-10m-n20'] = [gw('하객 여러분, 십 분 뒤 예식이 시작됩니다.'), gw('예식은 이십 분쯤 이어지고, 마친 뒤에는 다 함께 단체 사진 한 장을 찍습니다.')];   /* ★[NARR_PICK_1215] 309 = 대표님 12/14 고른 새 1판 P0253(글 ㉰ · «안내된 자리에 앉아 기다려 주세요.» 뺌) */
  /* ★[GW10M_MEAL_1205 대표님 12/05 «10분 전 안내 최종 확인 · 346~348 전부 좋아» · 1-0 15:46 글] 346 · 347(식사 날) · 348(10분 미만) 새 글 — 최종 확인 판(문정 · 47-3 ⑦) 그대로 ·
       옛 346 · 347 «십 분 뒤 … 약 N 분간 진행되고 … 식사는 단체 사진 뒤에 안내해 드립니다.» · 옛 348 «십 분 뒤 … 마친 뒤에는 …»(두 문장) 되살리기 금지 */
  GUEST_PARTS['guest-w-10m-n15-meal'] = [gw('하객 여러분, 십 분 뒤 예식이 시작됩니다.'), gw('예식은 십오 분쯤 이어지고, 마친 뒤에는 다 함께 단체 사진 한 장을 찍습니다.'), gw('예식 뒤 식사 장소는 모바일 청첩장의 하객 안내에서 확인하실 수 있습니다.'), gw('자리에 앉아 잠시만 기다려 주세요.')];
  GUEST_PARTS['guest-w-10m-n20-meal'] = [gw('하객 여러분, 십 분 뒤 예식이 시작됩니다.'), gw('예식은 이십 분쯤 이어지고, 마친 뒤에는 다 함께 단체 사진 한 장을 찍습니다.'), gw('예식 뒤 식사 장소는 모바일 청첩장의 하객 안내에서 확인하실 수 있습니다.'), gw('자리에 앉아 잠시만 기다려 주세요.')];
  /* [K3_SHORT_1106] 299s · 345s = 10분 미만 본식 판(시작 예고 + 길이 없는 촬영 예고 ± 식사) */
  GUEST_PARTS['guest-w-10m-n10-short'] = [gw('하객 여러분, 십 분 뒤 예식이 시작됩니다.'), GW.nShort, gw('자리에 앉아 잠시만 기다려 주세요.')];   /* [GW10M_MEAL_1205] 348 */ GUEST_PARTS['guest-w-10m-n10-short-meal'] = [GW.ten, GW.nShort, GW.meal];
  ['guest-w-10m-n10', 'guest-w-10m-n15', 'guest-w-10m-n10-meal', 'guest-w-10m-n10-short-meal'].forEach(function (k) { GUEST_PARTS[k] = [GW.notice].concat(GUEST_PARTS[k]); });   /* ★[NARR_ENG8_1218] 고른 판 머리 «잠시 안내 말씀드립니다.» · 다른 10분 전 판(309 · 346 ~ 348)은 그대로 */
  /* ★[INFO_SPLIT_200] 5분 전 = 시작 오 분 전 + 확인 경로(식사 날 · 하객 안내 / 현장 디렉터 × 예약 시각) + 사진(하객 안내) ± 온라인(맨 끝) · 식사도 하객 안내도 없는 날은 03 · 314 그대로 */
  /* ★★[PHOTO_ALWAYS_NI02 2026-11-05 이음매 NI02] 사진 올리기 안내는 하객 안내를 끈 예외 예식에도 나간다 — 입장 때는 늘 298 · 5분 전 현장 디렉터 판(331 · 332 · 335 · 336)은
         장소 문장 뒤에 333 의 사진 문장(pUp)을 붙인다(새 녹음 0 · 창고 문장 이어 붙임) · 식사 없는 날은 하객 안내와 상관없이 333 · 334 · 온라인 문장은 늘 맨 끝 ·
         식사 장소 경로(하객 안내 / 현장 디렉터)는 종전대로 gOn 이 고른다(gOn 을 늘 참으로 바꾸지 않는다) */
  var G5 = { '-mgr': [GW.mgr, GW.upThere], '-mg': [GW.mg, GW.upThere], '-mr': [GW.mr, GW.pUp], '-m': [GW.m, GW.pUp], '-g': [GW.pUp] };
  Object.keys(G5).forEach(function (x) { GUEST_PARTS['guest-w-5m' + x] = [GW.five].concat(G5[x]); GUEST_PARTS['guest-w-5m' + x + '-online'] = [GW.five].concat(G5[x], [GW.online5]); });
  /* ★[W5M_FIX_1107 대본 22:25 · 사장님 «이게 말이 안 되잖아»] 5분 전은 본식 «전» — «장소와 예약 시각은 …»은 무엇의 장소인지가 없어 예식 장소로 들리고(10분 전 판엔 앞에 «식사는 …»이 있었다) ·
       «오늘 찍으신 · 담으신 사진»은 아직 안 찍은 때라 시제가 어긋난다 → 식사 날은 «식사 장소 확인과 사진 올리기는 …»(321#4 · 받은 소리) · 식사 없는 날은 «시작 오 분 전입니다.»만(03 · 314 와 글이 같다 — 그 클립을 쓴다) ·
       사진 올리기는 닫는 인사(288 · 326 등 · 본식 뒤라 «찍으신» 그대로)가 다시 말한다 · G5 판(329 ~ 338)은 파일을 두고 쓰지 않는다 */
  GUEST_PARTS['guest-w5-meal'] = [GW.five, GW.mealUp5]; GUEST_PARTS['guest-w5-meal-online'] = [GW.five, GW.mealUp5, GW.online5];   /* [FINAL_APPLY_1115] */
  Object.keys(GUEST_PARTS).forEach(function (k) { EXTRA[k] = GUEST_PARTS[k].map(function (x) { return x[1]; }).join(' '); });
  /* 본식 길이(5분 단위 · 녹음 판 십 · 십오 · 이십) — 테이블 인사 · 축배까지(닫는 인사 앞에 선다) · 넉넉 합의 가운데 · 6천 조합 실측 10 ~ 20(검토 191) */
  /* ★[K3_SHORT_1106] 예상 본식(넉넉 합 가운데 · guestMinOf 와 같은 자)이 10분 미만인가 — 그날은 «약 십 분간»(299 · 345)을 말하지 않는다 · 길이를 모르면(옛 판) 아니다 */
  /* ★★[NARR_GO_1122 ② · 릴스 방 NARR_종합_1119 #2 · 대표님 11/22 «나레이션 추천대로»] 10분 전 «약 N 분»은 녹음 길이로 잰다 —
       글로 잰 예상(bodySec · 음절 ÷ 300)은 실제 녹음보다 짧다(정석 23줄 합 약 25초) · 정석은 개식 ~ 폐식 동작 15분 + 나레이션 약 3분 = 약 19분인데 «약 십오 분»이라 했다.
       이 식순의 실제 줄(build) 그대로 · 개식(narr-open) ~ 닫는 인사(narr-close-bow · 목례 박수까지) · 줄마다 녹음 길이(REC_SEC · 없으면 글로 잰 값) + 사람 순간(live.est) + 쉼(gapMs) ·
       10분 미만 판(K3_SHORT_1106)도 같은 자로 · 새 코스가 아니거나(개식 없음) 셈이 안 되면 종전 bodySec 가운데 · 화면 시간(띠 · 계약 범위 RANGE)은 그대로 bodySec(이 셈은 10분 전 판 고르기에만) */
  /* [REC_SEC_TABLE] 나레이션 파일 길이(초 · 소수 한 자리) — node scripts/rec-sec.mjs --write 가 쓴다 · scripts/audit/rec-sec.mjs 가 파일과 대조(손으로 고치지 않는다) */
  var REC_SEC = {"01_guest-1-arrival":13.3,"02_guest-2-10min":10.2,"03_guest-3-5min":5.7,"04_guest-4-1min":12.1,"05_entry-A":19.8,"06_entry-B":26.9,"07_entry-C":21,"08_entry-D":35.4,"09_entry-E":25.2,"10_entry-F":17.2,"11_narr-welcome-in":4.9,"12_narr-welcome-out":3.4,"13_narr-vow-in":16.2,"14_narr-vow-out":4.2,"15_narr-ring-in":15.9,"16_narr-ring-out":4,"17_narr-valley-wine":7.9,"18_narr-valley-cake":6.4,"19_narr-song":3.8,"20_narr-letter-end":3.6,"21_narr-declare-family-intro":6.7,"22_narr-bless-open":8.4,"23_narr-bless-mid":5.8,"24_narr-bless-end":4.1,"25_narr-bless-end-long":5.4,"26_narr-close":10.8,"27_letter-parent":8.7,"28_letter-each":8.3,"29_letter-both":9.2,"30_declare-1-solemn":13.7,"31_declare-2-warm":11.5,"32_declare-family":9.4,"33_declare-ask-a":6.2,"34_declare-ask-b":16.5,"35_declare-ask-c":5.7,"36_ringwarm-family":16.7,"37_ringwarm-all":16.9,"38_tribute-in":4.4,"39_tribute-out":11,"40_toast-toast":20.3,"43_parents-letter":237.3,"44_end-0-photo":3.8,"45_end-1a-farewell":20.7,"46_end-1b-farewell-online":13.5,"47_end-2-goodbye":9,"48_online-3-welcome":3.9,"49_bridge-4-wait-emotion":5.1,"50_bridge-5-wait-setup":5.3,"51_bridge-6-resume":5.6,"52_narr-entry-out":5.8,"54_narr-valley-out":3.5,"55_narr-song-out":5.7,"56_narr-toast-out":2.4,"57_narr-declare-family-out":6.1,"58_narr-free-in":5.4,"59_narr-free-out":6.9,"60_narr-photo-split":2.2,"61_narr-round-open":12.1,"62_narr-online-in":8.5,"63_narr-final-warn":4.4,"64_narr-final-call":2.4,"65_narr-photo-out":5.1,"66_call-family-all":7,"67_call-parents":7,"68_fx-seatrow":4.1,"69_fx-vshape":3.9,"70_fx-clink":3,"71_fx-wave":4.2,"72_fx-surround":3.7,"73_fx-lean":3,"74_fx-clap":2.6,"75_fx-selfie":3.4,"78_fx-count":4.3,"79_narr-entry-out-B":4.6,"80_narr-entry-out-C":6.3,"81_narr-entry-out-D":8,"82_narr-entry-out-E":7.4,"83_narr-entry-out-F":6.7,"84_narr-photo-ask":8.9,"85_narr-photo-send":8.8,"86_narr-round-mid":10.7,"87_narr-toast-none":8,"88_guide-meal":8.7,"89_guest-4-1min-pre":10.2,"90_narr-prevideo-in":3.7,"91_narr-candle-in-mothers-ex2":30.2,"92_narr-candle-in-parents":16.9,"93_narr-candle-in-fathers":11.7,"94_narr-candle-in-others":9.5,"95_narr-candle-out":4.2,"96_declare-clap-a":9,"97_declare-clap-b":7.6,"98_toast-pour-mix":7.1,"99_toast-pour-family":4.8,"100_narr-free-in-video":2.9,"101_narr-free-in-stage":5.4,"102_narr-free-in-gift":3,"103_narr-free-in-speech":7.4,"104_narr-free-out-clap":2.7,"105_narr-free-fail":6.2,"106_tribute-bow-groom":6.1,"108_narr-close-bow":24,"109_fx-free":5,"110_end-1c-thanks-nomeal":19.3,"111_bridge-b3-clap-thanks":2.1,"112_bridge-b4-breath":3.8,"113_bridge-b5-video-out":2.3,"114_bridge-b6-lighter":3.5,"115_guest-ex2-1-arrival":14.6,"116_guest-ex2-2-10min":10.9,"117_guest-ex2-3-5min":2.9,"118_guest-ex2-4-1min":10,"119_guest-ex3-1-arrival":14.4,"120_guest-ex3-2-10min":9.1,"121_guest-ex3-3-5min":3.1,"122_guest-ex3-4-1min":7.2,"123_guest-ex4-1-arrival":13.9,"124_guest-ex4-2-10min":11.7,"125_guest-ex4-3-5min":2.5,"126_guest-ex4-4-1min":12,"127_narr-vow-in-b":16.2,"128_narr-prevideo-in-ex2":5.8,"129_narr-prevideo-in-ex3":9.9,"130_narr-prevideo-in-ex4":4.8,"131_narr-table-in":10.8,"132_narr-entry-bow-ex2":18.9,"133_narr-thanks-in":3.3,"136_narr-declare-in-friend":5.7,"137_narr-open":21.6,"138_narr-candle-bow":21.4,"139_narr-candle-bow-four":11.9,"140_narr-candle-out-formal":4.5,"141_narr-tribute-name":8.2,"142_narr-tribute-pair":7,"143_tribute-call":2.7,"144_narr-entry-arrive":5.8,"145_tribute-call-say":7.3,"146_narr-candle-bow-fathers":15.5,"147_narr-candle-bow-others":17.8,"148_narr-open-ex2":23.1,"149_narr-open-ex3":23.7,"150_narr-open-ex4":24,"151_narr-candle-in-mothers":19.2,"152_narr-candle-in-mothers-ex3":27.9,"153_narr-candle-in-mothers-ex4":35.2,"154_narr-candle-in-fathers-ex2":19.9,"155_narr-candle-in-fathers-ex3":15,"156_narr-candle-in-parents-ex2":12.6,"157_narr-candle-in-parents-ex3":14.8,"158_narr-candle-in-parents-ex4":25.5,"159_narr-candle-in-others-ex3":15.5,"160_narr-entry-bow":11.9,"161_narr-entry-bow-ex3":27.6,"162_narr-entry-bow-ex4":27.6,"163_narr-vow-in-ex2":15.2,"164_narr-vow-in-ex3":16.7,"165_narr-vow-in-ex4":14.8,"166_narr-vow-in-b-ex2":15.5,"167_narr-vow-in-b-ex3":16.7,"168_narr-vow-in-b-ex4":16.8,"169_narr-ring-in-ex2":17.9,"170_narr-ring-in-ex3":21.4,"171_narr-declare-family-out-ex2":8.2,"172_narr-bless-mid-ex2":6.4,"173_narr-bless-mid-ex3":14.3,"174_narr-free-in-speech-ex2":3.3,"175_narr-free-in-speech-ex3":4.6,"176_letter-each-ex2":8.8,"177_letter-each-ex3":9.7,"178_narr-letter-end-ex2":4.3,"179_narr-tribute-name-ex2":4.7,"180_narr-tribute-name-ex3":7.8,"181_narr-tribute-name-ex4":4.2,"182_tribute-in-ex3":4,"183_tribute-call-ex3":4.3,"184_tribute-out-ex4":10,"185_narr-close-bow-ex2":13.9,"186_narr-close-bow-ex3":21.4,"187_narr-close-bow-ex4":16.5,"188_toast-toast-ex2":13.1,"189_toast-toast-ex3":8.9,"190_narr-table-in-ex2":16.7,"191_narr-candle-in-fathers-ex4":18.7,"192_narr-candle-in-others-ex2":9.4,"193_narr-ring-in-ex4":21.3,"194_narr-bless-mid-ex4":4,"195_narr-bless-end-ex4":4.2,"196_narr-free-in-speech-ex4":5.1,"197_narr-declare-family-out-ex3":6.6,"198_narr-declare-family-out-ex4":8.4,"199_letter-each-ex4":14,"200_narr-letter-end-ex4":6.5,"202_narr-song-ex2":9,"203_narr-table-in-ex3":13.4,"204_narr-song-ex3":9.9,"205_narr-song-ex4":6.7,"206_narr-bless-end-ex3":5.9,"207_toast-toast-ex4":8.2,"208_narr-welcome-in-ex2":6.8,"209_narr-song-ex5":28.9,"210_narr-song-end":4.1,"211_narr-candle-out-ex2":4.7,"212_narr-candle-out-ex3":6.5,"213_narr-candle-out-ex4":2.5,"214_narr-welcome-in-ex3":28.8,"215_narr-welcome-in-ex4":8.7,"216_narr-ring-out-ex2":10.2,"217_narr-ring-out-ex3":11.8,"218_narr-declare-in-friend-ex2":10.6,"219_narr-close-ex2":10.4,"220_narr-close-ex3":13.5,"221_narr-close-ex4":11.2,"222_narr-table-in-ex4":12.3,"223_narr-table-in-ex5":10.5,"224_narr-candle-in-others-ex4":10.9,"225_narr-vow-out-ex2":3,"226_narr-vow-out-ex3":9.9,"227_narr-vow-out-ex4":5.7,"228_narr-thanks-in-ex2":20.4,"229_narr-thanks-in-ex3":8.9,"230_narr-declare-in-friend-ex3":11.1,"231_narr-declare-in-friend-ex4":8.8,"232_narr-bless-end-ex2":3.1,"233_letter-parent-ex2":7.6,"234_letter-parent-ex3":12,"235_letter-parent-ex4":3.4,"236_tribute-in-ex2":4.6,"237_tribute-in-ex4":4,"238_tribute-call-ex2":3.5,"239_tribute-call-ex4":11.4,"240_tribute-call-say-ex2":7.2,"241_tribute-call-say-ex3":8.2,"242_tribute-call-say-ex4":7.3,"243_bridge-b7-entry-ready":4.2,"244_bridge-b8-face-guests":4.5,"245_bridge-b9-declare-seat":5.1,"246_bridge-b10-speech-clap":9.6,"248_bridge-b12-tribute-calm":6,"249_bridge-b13-toast-stay":3.5,"250_narr-song-end-friend":7.6,"251_narr-open-ex5":24,"252_narr-entry-bow-ex5":12.7,"253_narr-ring-out-ex9":8.6,"254_narr-tribute-name-ex5":7.6,"255_bridge-b9-declare-seat-end":3.1,"256_tribute-hug":3.9,"257_narr-open-ex6":36.4,"258_narr-entry-bow-ex6":18.3,"259_narr-tribute-name-ex6":8.8,"260_narr-thanks-in-ex4":21.4,"261_narr-prevideo-out":4.3,"262_narr-photo-free":6.3,"263_bridge-b14-candle-name":2.7,"264_narr-photo-upload":7.7,"265_narr-photo-pre":18.6,"266_narr-photo-pre-meal":30.1,"267_narr-declare-in-friend-gdad":4.9,"268_narr-declare-in-friend-bdad":8.1,"269_narr-declare-in-friend-gmom":4.7,"270_narr-declare-in-friend-bmom":4.8,"271_narr-declare-in-friend-ex2-gdad":9.7,"272_narr-declare-in-friend-ex2-bdad":9.8,"273_narr-declare-in-friend-ex2-gmom":9.7,"274_narr-declare-in-friend-ex2-bmom":9.7,"275_narr-declare-in-friend-ex3-gdad":10.6,"276_narr-declare-in-friend-ex3-bdad":10.4,"277_narr-declare-in-friend-ex3-gmom":10.3,"278_narr-declare-in-friend-ex3-bmom":10.5,"279_narr-declare-in-friend-ex4-gdad":8,"280_narr-declare-in-friend-ex4-bdad":8.1,"281_narr-declare-in-friend-ex4-gmom":8,"282_narr-declare-in-friend-ex4-bmom":8,"283_bridge-b9-declare-seat-end-gdad":4.2,"284_bridge-b9-declare-seat-end-bdad":4.2,"285_bridge-b9-declare-seat-end-gmom":4.3,"286_bridge-b9-declare-seat-end-bmom":4.2,"287_narr-closing":14.6,"288_narr-closing-guide":21.1,"289_narr-closing-soft":13.8,"290_narr-closing-soft-guide":21,"291_narr-closing-meal":29.7,"292_narr-closing-nt":8.9,"293_narr-closing-guide-nt":15.5,"294_narr-closing-soft-nt":8.2,"295_narr-closing-soft-guide-nt":15.5,"296_narr-closing-meal-nt":24.2,"297_guest-w-arrival":15,"298_guest-w-arrival-guide":20.1,"299_guest-w-10m-n10":8.5,"300_guest-w-10m-n10-mgr":16.1,"301_guest-w-10m-n10-mg":15.5,"302_guest-w-10m-n10-mr":15.3,"303_guest-w-10m-n10-m":15,"304_guest-w-10m-n15":11,"305_guest-w-10m-n15-mgr":16.4,"306_guest-w-10m-n15-mg":15.8,"307_guest-w-10m-n15-mr":15.6,"308_guest-w-10m-n15-m":15.3,"309_guest-w-10m-n20":9.4,"310_guest-w-10m-n20-mgr":16.4,"311_guest-w-10m-n20-mg":15.8,"312_guest-w-10m-n20-mr":15.6,"313_guest-w-10m-n20-m":15.3,"314_guest-w-5m-online":8.3,"315_guest-w-1m":6.6,"316_guest-w-1m-online":9.6,"317_after-photo":21.1,"318_after-photo-guide":18.1,"319_after-photo-cafe":21.5,"320_after-photo-cafe-guide":15.7,"321_after-photo-resv-guide":20.8,"322_after-photo-resv":19.2,"323_after-photo-meal-guide":19.6,"324_after-photo-meal":29.6,"325_narr-closing-nt-nc":3.5,"326_narr-closing-guide-nt-nc":10.3,"327_narr-closing-soft-guide-nt-nc":10.3,"328_narr-closing-meal-nt-nc":19,"329_guest-w-5m-mgr":12.1,"330_guest-w-5m-mg":11.5,"331_guest-w-5m-mr":12.3,"332_guest-w-5m-m":12,"333_guest-w-5m-g":7.8,"334_guest-w-5m-mgr-online":17.1,"335_guest-w-5m-mg-online":16.5,"336_guest-w-5m-mr-online":17.3,"337_guest-w-5m-m-online":17,"338_guest-w-5m-g-online":12.8,"339_narr-closing-mealnr":18.2,"340_narr-closing-mealnr-nt":13.7,"341_narr-closing-mealnr-nt-nc":8.3,"342_narr-closing-mealr":22.9,"343_narr-closing-mealr-nt":17.2,"344_narr-closing-mealr-nt-nc":11.8,"345_guest-w-10m-n10-meal":14.4,"346_guest-w-10m-n15-meal":19.5,"347_guest-w-10m-n20-meal":19.3,"348_guest-w-10m-n10-short":11.2,"349_guest-w-10m-n10-short-meal":12.8,"350_narr-welcome-in-face":7.3,"351_midvideo-in-thanks":4.7,"352_midvideo-in-story":5.6,"353_midvideo-in-plain":4.1,"354_midvideo-out-thanks":4.6,"355_midvideo-out-story":4.6,"356_guest-w5-meal":9.1,"357_guest-w5-meal-online":15,"358_bless-one-gf":5.7,"359_bless-one-bf":5.9,"360_bless-one-gm":6,"361_bless-one-bm":6,"362_bless-first-gf":4.1,"363_bless-first-bf":3.9,"364_bless-first-gm":3.9,"365_bless-first-bm":4.4,"366_speech-gfr":4.7,"367_speech-bfr":4.4,"368_speech-gfa":4.8,"369_speech-bfa":4.6,"370_speech-cfr":4.7,"371_song-who-gfr":5.8,"372_song-who-bfr":5.7,"373_song-who-gfa":5.7,"374_song-who-bfa":5.7,"375_song-who-cfr":6,"376_song-self-g":3.9,"377_song-self-b":3.7,"378_song-self-c":3.3,"379_speech-none":4.8,"380_song-none":3.3,"381_clap-speech":3.3,"382_clap-song":2.4,"383_clap-self":2.9,"384_narr-vow-in-face":14.3,"385_narr-open-online":20.9,"386_narr-close-bow-online":22.8,"387_narr-close-bow-ex2-online":18.8,"388_narr-close-bow-ex3-online":23.2,"389_narr-close-bow-ex4-online":15.1,"390_guest-w-arrival-host":7};   // [REC_SEC_DATA]
  var _recPass = 0, _recMemo = {}, _recN = 0;
  function bodyRecSec(S) {
    if (_recPass || !S || !(D.COURSES[S.course] && D.COURSES[S.course].open)) return null;
    var key; try { key = JSON.stringify(S); } catch (e) { return null; }
    if (Object.prototype.hasOwnProperty.call(_recMemo, key)) return _recMemo[key];
    var r = null; _recPass = 1;
    try { var cs = build(S, { mode: 'console' }).cues, i0 = -1, i1 = -1, t = 0;
      for (var i = 0; i < cs.length; i++) { if (i0 < 0 && /^narr-open(-|$)/.test(cs[i].slug || '')) i0 = i; if (cs[i].slug === 'narr-close-bow') i1 = i; }
      if (i0 > -1 && i1 >= i0) { for (var j = i0; j <= i1; j++) { var c = cs[j], f = String(c.file || '').replace(/\.mp3$/, ''); t += (REC_SEC[f] != null ? REC_SEC[f] : (c.est || 0)) + ((c.live && c.live.est) || 0) + (c.gapMs || 0) / 1000; } r = t; }
    } catch (e) { r = null; } finally { _recPass = 0; }
    if (++_recN > 64) { _recMemo = {}; _recN = 1; }
    _recMemo[key] = r; return r; }
  function _bodyMid(S) { var b = null; try { b = O.bodySec(S); } catch (e) { b = null; } return b ? (b[0] + b[1]) / 2 : null; }
  function guestShort(S) { var r = bodyRecSec(S); if (r == null) r = _bodyMid(S); return r != null && r < 600; }
  function guestMinOf(S) { var r = bodyRecSec(S); if (r == null) r = _bodyMid(S); if (r == null) return 15; var n = Math.round((r / 60) / 5) * 5; return Math.max(10, Math.min(20, n)); }
  /* 판 고르기 — i = 0 입장 때 · 1 10분 전 · 2 5분 전 · 3 1분 전 */
  function guestPick(S, i) { S = S || {}; var mF = !!(S.meal && S.mealFull);
    if (i === 0) return 'guest-w-arrival-guide';   /* [PHOTO_ALWAYS_NI02] 입장 때 사진 방법은 늘(298) — 297 은 새 코스에서 안 쓴다(소리는 남김) */
    if (i === 1) return (guestShort(S) ? 'guest-w-10m-n10-short' : 'guest-w-10m-n' + guestMinOf(S)) + (mF ? '-meal' : '');   /* [INFO_SPLIT_200] 식사 줄만 · 경로는 5분 전 · [K3_SHORT_1106] 10분 미만 본식은 길이 없는 판(299s · 345s) */
    if (i === 2) return mF ? 'guest-w5-meal' + (S.digital ? '-online' : '') : (S.digital ? 'guest-w-5m-online' : 'guest-3-5min');   /* ★[W5M_FIX_1107] 식사 날 356 · 357 · 식사 없는 날 03 · 314(사진 줄 없이) · 옛 판 고르기(MEAL_NODIR_1107 mgr · mg · PHOTO_ALWAYS_NI02 -g)는 걷었다 */
    return S.digital ? 'guest-w-1m-online' : 'guest-w-1m'; }
  /* ★★[GUIDE_ALWAYS_202 검토 202 · 사장님 17:30 «사진 올리기는 그냥 안내해도 되는 거 아니야?»] 모바일 청첩장 하객 안내(사진 올리기 단추)는 모든 예식에 나간다 —
       하객 안내 줄은 기본 켜짐 · S.guide 를 «없음»(false · 0)으로 분명히 준 예외 예식만 끈다(관리자 당일 콘솔 «하객 안내» 칩) · 식사 경로 줄은 종전대로 식사 · 예약 조건 */
  function gOn(S) { return !S || S.guide == null ? true : !!S.guide; }
  function afterPhotoOf(S) { S = S || {};   /* ★[INFO_SPLIT_200] 식사 있음 · 없음(+ 카페) — 하객 안내 · 예약 시각 갈래 없음(경로 · 사진은 5분 전 · 식사 시각은 마무리) */
    if (S.meal && S.mealFull) return 'after-photo-meal';
    if (S.meal) return 'after-photo-cafe';
    return 'after-photo'; }

  /* 어느 판인가 — 식사 있음(266 이 서던 조건 그대로) · 식사 · 카페만(26 이 서던 자리) · 예식 후 식사 없음(265 자리) · 하객 안내가 열린 날은 264 를 «여기서부터는 …» 앞에 */
  /* ★[CLOSING_SRC_1031 검토 179] 닫는 멘트 칩 186 · 187(«진심으로 감사»)을 고른 날은 «-nt»(47#0 없이) — 108 · 185 를 고른 날은 그대로 */
  var CLOSE_THANKS_EX = { 'narr-close-bow-ex3': 1, 'narr-close-bow-ex4': 1 };
  function closingOf(S) { S = S || {}; var b = 'narr-closing';   /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · 12:24 «줄인 판으로(추천)» · EARLY_EAT_OWNER_1115 · CAFE_OPEN_OWNER_1115 · MEAL_SHORT_OWNER_1115 · 결정 기록 docs 저장소 runbook/결정기록_식사안내_1115.md] 식사 날도 식사 없는 판(287 · 292 · 325) — 식사 · 인사는 촬영 후 안내(324) 한 곳 · 옛 «식사 날 × 예약 시각» 판(339 ~ 344 · INFO_SPLIT_200 · FINAL_APPLY_1115 마무리 식사 줄)은 쉰다(글 · 소리 그대로) */   /* ★[INFO_SPLIT_200] 식사 날(식사 자리) × 예약 시각 · 하객 안내 갈래 없음 · 카페 · 다과만은 식사 없는 판 */
    var ex = ''; try { ex = (O.narExCue && O.narExCue(S, 'narr-close-bow')) || ''; } catch (e) { ex = ''; } var k = CLOSE_THANKS_EX[ex] ? b + (CLOSE_CHEER_EX[ex] ? '-nt-nc' : '-nt') : b; if (k === 'narr-closing-soft-nt-nc') k = 'narr-closing-nt-nc';   /* ★[END_FLOW_200] 186 + 카페만 + 하객 안내 없음 = 모이기 두 문장뿐(325 와 같은 글) — 판이 없어 모이기 말이 빠지던 자리 */
    return (RETIRED[k] || !CLOSING_PARTS[k]) ? '' : k; }   /* [CLOSING_CHEER_195] 186 + 카페만 + 하객 안내 없음 = 판 없음(남는 문장 0) */   /* [CLOSING_NO_CREW_1031] 쉬는 판(294 · 남는 문장 0)은 '' = 마무리 멘트 큐 없음 */

  // ── 유틸
  function syl(s) { return (String(s || '').match(/[가-힣]/g) || []).length; }
  function sylSec(s) { return Math.round((syl(s) / PARAM.spm) * 60); }   // 대본 생성기와 동일 공식
  /* ★★[PAD3 2026-09-25] 두 자리로 «채우기만» 하고 자르지 않는다 — 옛 판 ('0'+n).slice(-2) 는 100 을 «00», 107 을 «07» 로 잘라
     새 줄이 이미 녹음된 07_vow-groom 자리에 앉을 뻔했다(녹음 대본에 07_toast-both-pour-b.mp3 로 찍혀 드러났다). */
  function pad2(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function fileOf(slug) { var n = SLUG[slug]; return n ? pad2(n) + '_' + slug : ''; }
  function noOf(slug) { var n = SLUG[slug]; return n ? pad2(n) : ''; }

  // ── S 정규화 — order-preview.html:413 기본값 + COURSE_DEF(코스별 추천)
  var COURSE_DEF = {
    damback: { entry: 'A', declareWho: '', declare: '1', letter: 'parent' },
    /* ★[ASK_RETIRED 2026-09-21] declareWho 'ask' → 'narr'. 그 갈래가 폐지됐다.
       ★주석의 취지(주례도 권위자도 없다)는 narr 로도 지켜진다 — **성우는 주례가 아니다.**
         family 는 가족이 선언해 권위자 쪽에 가까우니 이 코스엔 안 맞는다. */
    gamdong: { entry: 'D', declareWho: '', declare: '1', letter: 'parent' },
    family: { entry: 'E', declareWho: '', declare: '1', letter: 'parent' },
    minimal: { entry: 'B', declareWho: '', declare: '1', letter: 'parent' },
    festive: { entry: 'F', declareWho: '', declare: '2', letter: 'parent' },
    /* ★[RECORD_COURSE] 기록형 기본값.
       entry 'F'(이야기의 시작) — 행진이 아니라 "지금부터 시작된다"는 말이라 걸어오는 동선과 맞는다.
       declareWho 'ask'(하객이 함께) — ★주례도 권위자도 없는 게 이 코스의 핵심이고, 동시에
         격식 축을 지키는 최소 형식이다. 선언을 빼면 "화보만 찍었다"가 된다. */
    record: { entry: 'F', declareWho: '', declare: '1', letter: 'parent', ring: 'off' },   // [ASK_RETIRED] 위와 같다
    /* ★[DECLARE_BY_PERSON 2026-10-12] 모든 코스의 선언 낭독자 기본값 = ''(아직 안 고름) — 옛 코스의 narr · family 도(나레이션은 선언문을 읽지 않는다) */
    /* [OPEN_COURSE] 손으로 처음 담을 때의 기본 판 — 원천은 ritual-open.js 의 DEF(명세 5장) */
    open: { entry: O.DEF.entry, declareWho: O.DEF.declareWho, declare: O.DEF.declare, letter: O.DEF.letter }
  };
  function norm(S) {
    var s = {}, k;
    for (k in (S || {})) if (Object.prototype.hasOwnProperty.call(S, k)) s[k] = S[k];
    /* ★[BASE_SWAP_1023 검토 156] 맞절 · 화촉(어머님) 기본 ↔ 예시 2 — 옛 초안(entryScene 이 있고 exv 2 가 없는 S)의 «1»은 지금 기본이라 지운다 · 그 뒤 exv 2(아래 기본값을 채워도 다시 옮기지 않게) ·
       엔진이 읽을 값은 ritual-open narExOf 의 exSwapped 와 같다 */
    if (s.narEx && s.entryScene != null && +s.exv !== 2 && O.exSwapped) { var _nx = {}; for (k in s.narEx) _nx[k] = s.narEx[k];
      if (O.exSwapped(s, 'matjeol') && +_nx.matjeol === 1) delete _nx.matjeol; if (O.exSwapped(s, 'candle') && +_nx.candle === 1) delete _nx.candle; s.narEx = _nx; }
    s.exv = 2;
    /* ★★[COURSE_LOST_LOUD 2026-09-25 코워크 Q1③ 채택] 모르는 코스는 «큰 소리로» 실패한다.
       종전엔 여기서 조용히 «약속»(damback)으로 떨어졌다 — 화면은 멀쩡한데 고객이 고른 것과 다른 예식이 흐른다
       ([COURSE_HIDDEN] 이 막으려던 바로 그 사고). 콘솔이 멈추면 당일이 더 위험하니 폴백은 남기고,
       그 사실을 meta.lostCourse 로 올려 콘솔이 틀기 전에 운영자에게 알린다(console.html).
       ★빈 값(코스를 아직 안 고른 초안)은 사고가 아니라 기본값이라 알리지 않는다. */
    if (!D.COURSES[s.course]) {
      if (s.course != null && String(s.course) !== '') {
        try { console.error('[COURSE_LOST_LOUD] 모르는 코스 «' + String(s.course) + '» — 약속 코스로 대신 흐릅니다. 식순을 확인하세요.'); } catch (e) {}
      }
      s.course = 'damback';
    }
    var cd = COURSE_DEF[s.course];
    var def = {
      /* ★[RING_OPT 2026-08-07] 반지 교환 기본값은 코스가 정한다 — 하드코딩 'on' 이었다.
         사용자 결정: "반지교환은 희망하면 추가할수있도록만 하자"(기록형 한정).
         ★seq 에서 빼지 않고 기본값만 끄는 이유 — 켰을 때 제자리(선언 앞)로 돌아와야 한다.
           seq 에서 빼면 켜는 길이 사라진다(ring 은 GADD 팔레트에 없다 · 137행). */
      entry: cd.entry, welcome: 'self', vow: 'ok', ring: (cd.ring || 'on'), declare: cd.declare, declareWho: cd.declareWho,
      valley: 'none', letter: cd.letter, bless: (s.course === 'family' ? 'on' : 'off'),
      // [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
      ringwarm: 'family', tribute: 'flower', toast: 'toast', song: 'family',
      guestVoice: 'nar', entryVoice: 'nar', blessProxy: false, digital: false, ord: null, extra: {}, tune: {}, off: {}
    };
    for (k in def) if (s[k] === undefined || s[k] === null) s[k] = def[k];
    if (!D.ENTRY[s.entry]) s.entry = cd.entry;
    /* ★★[DECLWHO_FALLBACK 2026-09-21] 폴백이 **자기 자신으로 떨어질 수 있다.**
       [ASK_RETIRED] 로 ask 를 지웠더니 코스 기본값이 ask 인 둘(감동·기록)에서
       `cd.declareWho` 도 ask 라 폴백이 헛돌고 **전 조합 검사가 3456건 터졌다.**
       ★나는 한 조합(`{declareWho:'ask'}`)만 돌려 보고 「폴백된다」고 단정했다 — 그게 틀렸다.
       ★[DECLARE_BY_PERSON 2026-10-12] 이제 그물은 «첫 갈래»가 아니라 «아직 안 고름»('')이다 — 코스 기본값도 '' 라 헛돌 일이 없고,
         부탁하지 않은 분(신랑 아버님)을 박지 않는다. 안 고른 채로도 엔진은 돈다(여는 말 136 · 할 일 «읽어 주실 분 정하기»). */
    /* ★[DECL_TITLE_1031 · TRIB_NO_HUG_1030] 호칭 칩 · 덕담 이어 하기 답(그 열쇠) · 인사만 — 판정은 원천 ritual-open(declTitleOf · declBlessOf · hugOff)이 한다.
         여기서 한 번 읽어 정리한다(엔진 · 미리듣기 주소 KEYS 가 같은 키를 본다 · 모르는 값은 지운다 · 옛 칸 글은 declTitleOf 가 호칭으로 읽는다) */
    var _dt0 = (S.declTitle || S.declareWho) && O.declTitleOf ? O.declTitleOf(S) : ''; if (_dt0) s.declTitle = _dt0; else delete s.declTitle;
    if (S.declBless === 'yes' || S.declBless === 'no') { s.declBless = S.declBless; s.declBlessKey = String(S.declBlessKey || ''); } else { delete s.declBless; delete s.declBlessKey; }
    if (S.tribHug === 'off') s.tribHug = 'off'; else delete s.tribHug;
    if (O.thanksMigrate) O.thanksMigrate(s); else { delete s.vowKind; }   /* ★★[THANKS_SWAP_1122 2026-11-22 사장님 «추천대로»] 서약 카드 «무엇을 읽나요»(vowKind)는 걷었다 — 옛 초안의 감사문(vowKind 'thanks' · 서약 담음)은 감사 인사 자리의 감사문 판(welcomeKind 'thanks')으로 옮긴다(원천 ritual-open thanksMigrate · on · tx 는 새 사본) */
    delete s.vowFirst;   /* ★★[VOW_GROOM_FIRST_1122 2026-11-22 사장님 «먼저 읽는 분은 신랑으로 고정»] 서약 · 감사문은 늘 신랑부터 — 옛 저장분 «신부부터»('b')도 여기서 지운다 · 'b' 갈래(127 · 166 ~ 168)는 이제 안 난다 */
    s.declareWho = O.declBy(s);   // ★[DECLARE_ANYONE 2026-10-12] 두 분이 적은 글(다듬어 30자) · 옛 gdad · bdad = 그 이름 · 옛 friend · narr · family · ask · chorus · clap = «아직 안 정함»('')
    if (!D.LETTER[s.letter]) s.letter = cd.letter;
    if (!s.extra) s.extra = {};
    /* ★[ALL_OPTIONAL 2026-08-07] 코스의 순서는 '추천 조합'이지 '못 빼는 목록'이 아니다.
       사용자 결정(6코스 전부): "전부 선택사항으로전환 한다 입장부분만 고정".
       ★뜻은 '전부 꺼짐'이 아니라 '전부 끌 수 있음'이다 — 코스를 고르면 그 코스의 추천 조합이
         이미 켜져 있고(= seq), 고객은 아무것도 안 해도 완성된 식순을 받는다. off 는 뺀 것만 담는다.
       ★고정은 입장 하나뿐. 예식이 시작됐다는 신호가 없으면 나머지가 전부 공중에 뜬다.
         (성혼 선언도 뺄 수 있게 열었다 — 같은 날 사용자 결정. 대신 아래 warn 이 소리 내어 알린다.) */
    if (!s.off || typeof s.off !== 'object') s.off = {};
    else { var _o = {}; for (k in s.off) if (s.off[k]) _o[k] = 1; s.off = _o; }
    delete s.off.entry;   // ★입장은 끌 수 없다 — 목록을 늘리지 말 것(늘리면 '전부 선택'이 거짓말이 된다)
    /* ★[PEAK_ONE 2026-08-07] 정점은 하나다 — 편지를 넣으면 서약을 끈다(peakOne 코스 한정).
       왜 코스 정의가 아니라 여기인가: seq/opt 만으로는 "둘 중 하나"를 표현할 수 없다.
       둘 다 켜진 조합이 만들어지는 순간 **말하는 자리가 2개**가 되고, 그때 디렉터는
       카메라를 놓아야 한다(끝을 사람이 재야 하는 자리라서). 그러면 이 코스가 성립하지 않는다.
       ★고르는 것은 고객이다 — 편지를 **더한** 쪽을 정점으로 본다(기본은 서약). */
    if (D.COURSES[s.course].peakOne && s.extra.letter) s.vow = 'off';
    /* ★★[OPEN_COURSE] 새 코스 — 담긴 것은 S.on 한 곳이다. 옛 갈래 키(ring·bless·vow)는 S.on 에서 **따라 정한다**
       (BUILD 가 그 키를 보기 때문이다 · 새 번역을 만들지 않는다). 옛 코스의 extra·off·ord 는 이 코스에 없다.
       ★옛 코스 초안에는 아무것도 안 바뀐다 — 아래는 open 일 때만 돈다(Q1 ② · 초안을 옮기지 않는다). */
    if (D.COURSES[s.course].open) {
      O.migrateCakeToast(s);   // [CAKE_TOAST_SPLIT] 옛 초안 on.toast + S.toast → on.cake · on.toast
      if (O.midMigrate) O.midMigrate(s);   // ★[SPEECH_SONG_1115] 옛 free 영상 갈래 → 식중 영상(midvid) · 축사 · 축가 둘 다 담은 옛 초안은 하나로
      var on = {};
      if (s.on && typeof s.on === 'object') for (k in s.on) if (s.on[k] && O.PICKABLE.indexOf(k) > -1 && !(O.RETIRED && O.RETIRED[k])) on[k] = 1;   // [CAKE_OLD_OFF_1017] 걷은 순간(케이크)은 옛 초안에 담겨 있어도 거른다
      s.on = on; s.extra = {}; s.off = {}; s.ord = null;
      s.ring = on.ring ? 'on' : 'off'; s.bless = on.bless ? 'on' : 'off'; s.vow = 'ok';
      s.toast = O.toastMode(s);   // [CAKE_TOAST_SPLIT] 판은 담은 두 칸이 정한다
      if (!O.CHIPS.wine.some(function (c) { return c[0] === s.wine; })) s.wine = O.DEF.wine;
      if (!O.CHIPS.tribute.some(function (c) { return c[0] === s.tributeSay; })) s.tributeSay = O.DEF.tributeSay;
      if (s.letter === 'both') s.letter = O.DEF.letter;   // 새 코스 칩에 both 가 없다(명세 4장)
      if (!O.CANDLE_WHO.some(function (c) { return c[0] === s.candleWho; })) s.candleWho = O.DEF.candleWho;
      s.freeWhat = O.chipOf('free', s);   // [FREE_WHAT] · [DETAIL_0925 E] 옛 칩 값(dance · show · hand)은 갈래(stage · gift)로 · 모르는 값은 기본
      s.freeLen = O.chipOf('freeLen', s);
      s.midLen = O.chipOf('midLen', s);   // [SPEECH_SONG_1115] 식중 영상 길이
      s.guestEx = /^[0-3]$/.test(String(s.guestEx)) ? +s.guestEx : 0;
      s.pvEx = /^[0-2]$/.test(String(s.pvEx)) ? +s.pvEx : 0;   /* ★[B2_GEUL_01 d-01] 3(130 시선 명령 예시)은 고르는 목록에서 빠졌다 — 저장된 3 은 기본 90 으로 */   // [PV_EX_NAR] 식전 영상 소개 나레이션 예시(0 = 90 그대로)   // [GUEST_EX_NAR] 하객 맞이 나레이션 예시(0 = 01~04 그대로)   // [FREE_LEN10] 1~10분(직접 적는다 · 계약서 v1.12) · 모르는 값은 기본
      /* ★[EX_MANY_1017] 나레이션 멘트 예시(S.narEx[순간] = 1 ~ (예시 수 − 1) · 0 = 예시 1) — 모르는 순간 · 범위 밖 값만 지운다 · «맞는 날»(when)은 쓸 때 본다(서약 ↔ 감사문을 오가도 고른 값은 남는다) */
      if (s.narEx && typeof s.narEx === 'object') { var _ne = {}; Object.keys(s.narEx).forEach(function (k) { var v = Math.floor(+s.narEx[k]); var _nm = O.NAR_EX && O.NAR_EX[k] && O.NAR_EX[k].names, _mx = Array.isArray(_nm) ? Math.max(3, _nm.length - 1) : 3; if (O.NAR_EX && O.NAR_EX[k] && v >= 1 && v <= _mx) _ne[k] = v; });   /* ★[EX_MAX_BY_NAMES_1018 인스타 섹션 검토 9] 상한은 그 순간 예시 수(names 배열 · 넷보다 많을 때만 늘린다 · 서는 분마다 바뀌는 names(함수)는 종전 3) — «3» 고정이라 축가 예시 5(값 4)를 고르면 저장 값이 지워져 예시 1로 돌아갔다 */ if (Object.keys(_ne).length) s.narEx = _ne; else delete s.narEx; } else delete s.narEx;
      /* [BOW_GROOM] 새 코스의 인사 방식은 꽃과 포옹(기본) · 신랑 큰절 둘이다. 옛 bow(두 분 큰절)는 닫힌 채다([BOW_RETIRED]). */
      /* ★[GROOM_BOW_TIP 2026-10-06 사장님 «신랑 큰절이라고 언급은 하지 말고 · 본인이 하고 싶으면 자연스럽게 하겠지 · 팁같이만»] 고르는 판 bowGroom 을 걷었다 — 늘 꽃과 포옹(★[FLOWER_OFF_1013] 10/13 부터 꽃 없이 인사 · 포옹 · 값 이름 flower 는 옛 초안 호환).
         옛 초안의 bowGroom 도 flower 로(큰절 여는 줄 · 방석 지문이 안 나간다) · 빌더는 «원하시면 큰절을 올리셔도 돼요» 한 줄만 · ★신랑 큰절 칩 되살리지 말 것 */
      if (s.tribute !== 'flower') s.tribute = 'flower';
      s.entryScene = 'look';   // [ENTRY_SCENE] · ★[ENTRY_OUT_OFF 2026-10-02] 새 코스에 맞절 없음 — 옛 초안의 bow 도 바라보기로
    } else {
      /* 옛 코스는 새 판이 없던 때와 **소리가 같아야** 한다 — 와인 붓기는 **값과 상관없이** 없다.
         ★빌더의 새 기본 S(wine:'mix')가 옛 초안에 섞여 들어와도 옛 예식에 붓는 말이 끼지 않게(scripts/audit/open-course.mjs 가 잡았다). */
      s.wine = 'none';
      /* ★[CAKE_OLD_OFF_1017 2026-10-17 사장님 «옛식순케이크빼»] 옛 코스 «축배 · 케이크» 판에서 케이크를 뺀다 — 둘 다 → 축배 · 케이크만 → 그 순간을 뺀다(축배를 고르지 않았다) ·
         사이 순서 케이크 → 없음. 빌더(order-preview _applySaved)가 같은 옮기기를 한다. 되돌리지 말 것 */
      if (s.toast === 'both' || s.toast === '2') s.toast = 'toast';
      else if (s.toast === 'cake') { s.toast = 'toast'; s.off.toast = 1; }
      if (s.valley === 'cake') s.valley = 'none';
      if (s.declare === 'clap') s.declare = '1';
      if (s.tribute === 'bowGroom') s.tribute = 'flower';   // [BOW_GROOM] 새 판은 새 코스에만
      s.entryScene = 'look';   // [ENTRY_SCENE] 맞절 판은 새 코스에만 — 옛 예식의 도착 멘트는 그대로
    }
    return s;
  }

  // ── 진행 순서 — order-preview.html의 defaultOrd/ordNow/curSeq를 그대로 옮긴 것(같은 결과여야 한다)
  // [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
  /* ★★[RINGWARM_RETIRED 2026-08-07] 링 워밍 폐지 — 사용자 지시 *"링워밍은 유치하고 별로인거같아 제거하자"*.
     되살리지 말 것. 이후 리뷰·리팩터링이 '빠진 순간 복원' 후보로 다루더라도 복원 금지.
     ★클립(ringwarm-family · ringwarm-all · narr-ringwarm-out)과 빌더는 **남겨 둔다**:
       ①FILES 번호가 인덱스+1이라 중간에서 빼면 그 뒤 파일이 전부 개명된다(기존 음원이 어긋난다)
       ②지우면 FILES·판정표·대본 생성기까지 연쇄로 밀린다
     팔레트(GADD)에서만 뺐다 — 그래서 **새로 넣을 길이 없다**. 그게 폐지의 실체다.
     ★부작용을 정직하게 적어 둔다: GADD 에서 빠지면 isGAdd 가 false 가 되어,
       **이미 S.extra.ringwarm 을 저장해 둔 초안에서도 이 순간이 사라진다.**
       실측으로 확인했다(옛 초안 흉내 → 0큐). 폐지 지시의 당연한 귀결이지만,
       그 고객이 있다면 화면이 조용히 달라지는 것이므로 사람이 알고 있어야 한다. */
  /* ★[RETIRED_SLUG 2026-08-08] FILES 에는 있지만 **녹음하지 않는** 슬러그.
     번호가 인덱스+1이라 폐지해도 목록에서 뺄 수 없다(빼면 뒤가 전부 개명된다).
     그래서 자리는 남기고 여기 표시한다 — 안 하면 녹음 대기 목록이
     "소리가 없으니 녹음하라"고 하고, 폐지한 것을 다시 녹음하게 된다(실제로 한 번 그렇게 나왔다).
     ★되살리려면 여기서 빼는 것만으로는 안 된다. GADD 부터 되돌려야 하고 그건 사용자 지시에 반한다. */
  var RETIRED = { 'narr-prevideo-out': 1 /* ★[PV_OUT_OFF_1122] 261 영상 받는 말 — 2026-11-22 사용자 지시로 삭제 · 되살리지 말 것 */, 'bridge-b3-clap-thanks': 1 /* ★[B3_OFF_1219] 111 선언 박수 뒤 «정말 고맙습니다.» — 2026-12-19 사용자 지시로 삭제 · 되살리지 말 것 */, 'narr-ringwarm-out': 1, 'ringwarm-family': 1, 'ringwarm-all': 1,
    /* ★★[CAKE_FILES_OFF_1110 사장님 11/10 12:42 «케이크는 없어졌잖아 삭제해» · 대본 A] 케이크 5클립(41 toast-cake · 42 toast-both · 76 toast-both-b · 77 narr-cake-out · 107 toast-both-pour-b)은
       mp3 · _src · 대장까지 지웠다 — FILES 에는 번호 자리만 남긴다(빼면 뒤 번호가 전부 밀린다) · 되살리기 금지 · 옛 초안 both → toast 옮기기는 그대로(CAKE_OLD_OFF_1017) */
    'toast-cake': 1, 'toast-both': 1, 'toast-both-b': 1, 'narr-cake-out': 1, 'toast-both-pour-b': 1,
    /* ★★[CLOSING_LINE_1031 검토 178 사장님 «사진은 작가님 몫»] 사진 «모여 달라 · 앞을 봐 달라»를 자동 식순에서 걷었다 — 265 · 266(사진 전 안내) · 262(자유 사진 여는 말) · 219(닫는 멘트 칩의 사진 줄)는
       새 코스에서만 나던 자리라 쉰다(파일 · 문안 · 번호 그대로 · 266 · 47 · 264 · 44 의 문장은 마무리 멘트 287 ~ 291 이 빌려 쓴다) · 26 · 85 · 47 은 옛 코스가 그대로 틀어 clip-status 표에 legacy · 되살리지 말 것 */
    'narr-photo-pre': 1, 'narr-photo-pre-meal': 1, 'narr-photo-free': 1, 'narr-close-ex2': 1,
    /* ★[INFO_SPLIT_200 검토 200 수정 2] 마무리 멘트 하객 안내 · 카페 판은 쉰다(경로 · 사진은 5분 전이 말한다) · 촬영 후 안내는 식사 있음 · 없음(+ 카페)만 · 10분 전 경로 판(-mgr · -mg · -mr)은 쉰다(경로는 5분 전으로) */
    'narr-closing-guide': 1, 'narr-closing-soft': 1, 'narr-closing-soft-guide': 1, 'narr-closing-guide-nt': 1, 'narr-closing-soft-nt': 1, 'narr-closing-soft-guide-nt': 1,
    'narr-closing-guide-nt-nc': 1, 'narr-closing-soft-guide-nt-nc': 1, 'narr-closing-meal': 1, 'narr-closing-meal-nt': 1, 'narr-closing-meal-nt-nc': 1,
    'guest-w-10m-n10-m': 1, 'guest-w-10m-n15-m': 1, 'guest-w-10m-n20-m': 1,
    /* ★[NARR_FIX_1115_1 대표님 11/15 12:09 «추천대로» · EARLY_EAT_OWNER_1115] 식사 날 마무리 판(339 ~ 344 · 예약 시각 ±)은 쉰다 — 식사 날도 식사 없는 판(287 · 292 · 325) · 식사 · 인사는 촬영 후 안내(324) 한 곳(파일 · 문안 그대로 · 되살리지 말 것) */
    'narr-closing-mealr': 1, 'narr-closing-mealnr': 1, 'narr-closing-mealr-nt': 1, 'narr-closing-mealnr-nt': 1, 'narr-closing-mealr-nt-nc': 1, 'narr-closing-mealnr-nt-nc': 1,
    'after-photo-guide': 1, 'after-photo-cafe-guide': 1, 'after-photo-resv-guide': 1, 'after-photo-resv': 1, 'after-photo-meal-guide': 1,
    'guest-w-5m-mgr': 1, 'guest-w-5m-mg': 1, 'guest-w-5m-g': 1, 'guest-w-5m-mgr-online': 1, 'guest-w-5m-mg-online': 1, 'guest-w-5m-g-online': 1,   /* ★[W5M_FIX_1107] 329 · 330 · 333 · 334 · 335 · 338 — 본식 전 «장소» · «찍으신 사진» 판(파일은 둔다) */
    'guest-w-5m-mr': 1, 'guest-w-5m-m': 1, 'guest-w-5m-mr-online': 1, 'guest-w-5m-m-online': 1,   /* ★[MEAL_NODIR_1107] 331 · 332 · 336 · 337 «현장 디렉터에게 여쭤 주세요» — 식사 날은 늘 mg · mgr(파일은 둔다) */
    'guest-w-10m-n10-mgr': 1, 'guest-w-10m-n10-mg': 1, 'guest-w-10m-n10-mr': 1, 'guest-w-10m-n15-mgr': 1, 'guest-w-10m-n15-mg': 1, 'guest-w-10m-n15-mr': 1, 'guest-w-10m-n20-mgr': 1, 'guest-w-10m-n20-mg': 1, 'guest-w-10m-n20-mr': 1,
    /* ★[CLOSING_CHEER_195 검토 195] 294 narr-closing-soft-nt 는 응원 한 문장 판으로 다시 쓴다(옛 판: 44 를 빼 남는 문장 0 이라 쉬었다 · CLOSING_NO_CREW_1031) */
    /* ★★[DECLARE_BY_PERSON 2026-10-12 사장님 «성혼 선언은 나레이션이 하지 않을 거야»] 나레이션이 선언문을 읽던 클립 다섯(30 엄숙 · 31 따뜻 · 32 가족 낭독 폴백 ·
       96 · 97 하객 박수 판)과 «가족께서 선언하십니다» 여는 말(21)을 쉰다 — 선언문은 아버님 · 친구 · 지인만 읽는다(여는 말은 134 · 135 · 136).
       ★32 는 [DROP_GUARD] 가 «폴백으로 실제로 나간다»고 지켜 오던 자리다 — 그 폴백(사람이 막히면 나레이션이 대신 읽기)이 이 결정으로 없어져 함께 쉰다.
       파일 · 문안은 그대로 둔다(번호 보존). 되살리지 말 것 */
    'narr-declare-family-intro': 1, 'declare-1-solemn': 1, 'declare-2-warm': 1, 'declare-family': 1, 'declare-clap-a': 1, 'declare-clap-b': 1,
    /* ★[DECLARE_ANYONE 2026-10-12 사장님 «예를 들어 아버지 지인 친구 뭐 이렇게 얘기한 거지 특정한 인물을 넣어 놓지는 말자»] 사람을 부르는 여는 말 둘(134 신랑 아버님 · 135 신부 아버님)을
       녹음 전에 쉰다 — 읽는 분은 두 분이 칸에 적고, 나레이션은 136 «신랑 신부가 부탁드린 분께서» 하나만 한다. 되살리지 말 것 */
    'narr-declare-in-gdad': 1, 'narr-declare-in-bdad': 1,
    /* ★[SRC_ALL_1023 검토 144-5] 단체 사진 안내 예시 4(221) — 자료 원문에 «모여 주시면»이 없어 뺐다(NAR_EX close 의 그 자리는 null · 예시 1 글) · 되살리지 말 것 */
    'narr-close-ex4': 1,
    /* ★★[GUEST_5MIN_OFF_1023 검토 159-1] 하객 맞이 5분 전 «목소리» 칸 넷(03 · 117 · 121 · 125) — 엔진이 틀지 않는다(위 guest) · 파일 · 문안 · 번호 그대로 · 되살리지 말 것 */
    'guest-ex2-3-5min': 1, 'guest-ex3-3-5min': 1, 'guest-ex4-3-5min': 1,   /* ★[GUEST_WELCOME_191 검토 191 보충 3] 03 «시작 오 분 전입니다.»는 되살렸다(새 코스 5분 전) — 예시 셋은 그대로 쉰다 */
    /* ★★[GUEST_WELCOME_191 검토 191] 새 코스 하객 맞이가 297 ~ 316 으로 바뀌어 옛 예시 판(115 ~ 126)과 89 를 쉰다(파일 · 문안 · 번호 그대로) · 01 · 02 · 04 는 옛 코스 · 두 분 목소리 판이 그대로 쓴다 · 되살리지 말 것 */
    'guest-ex2-1-arrival': 1, 'guest-ex2-2-10min': 1, 'guest-ex2-4-1min': 1, 'guest-ex3-1-arrival': 1, 'guest-ex3-2-10min': 1, 'guest-ex3-4-1min': 1,
    'guest-ex4-1-arrival': 1, 'guest-ex4-2-10min': 1, 'guest-ex4-4-1min': 1, 'guest-4-1min-pre': 1,
    /* ★[CANDLE_FOUR_RETIRED_1023 검토 148-2] 네 분 화촉 판(92 여는 말 · 예시 2 ~ 4 · 139 인사 안내) — 엔진은 10/19 부터 저장된 네 분을 어머님 판으로 바꿔 틀지 않는다(CANDLE_FOUR_OFF_1019) ·
       글에 자료 대응이 없어 쉰다(파일 · 문안 · 번호 그대로 · 녹음 목록 · 들어 보기에서 빠진다) · 되살리지 말 것 */
    /* ★[REVIEW26_1023 검토 150-1 3) · 150-2 1)] 단체 사진 안내 예시 3(220 · 닫는 멘트 «잔잔하게»의 짝) · B9 «… 이제 자리로 돌아가 예식을 지켜봐 주십시오.»(245 · 화촉 구호와 같은 말) — 쉰다(번호 · 파일 그대로) · B9 자리는 늘 255 · 되살리지 말 것 */
    'narr-close-ex3': 1, 'bridge-b9-declare-seat': 1,
    /* ★★[END_FLOW_1030 검토 167 2026-10-30 사장님 «소리만 뺀다»] 감사 인사 45 · 110 — 새 코스는 감사 인사를 닫는 인사가 맡아 자동 재생에서 뺐다(가족 구도 진행 · 시간 셈 _go 는 소리 없는 동작 큐가 그대로 든다) ·
       옛 코스(옛 초안)는 종전대로 튼다 · 파일 · 문안 · 번호 그대로(녹음 목록 · 들어 보기에서만 빠진다) · 되살리지 말 것 */
    'end-1a-farewell': 1, 'end-1c-thanks-nomeal': 1,
    'narr-candle-out-formal': 1,   /* [CANDLE_OUT_ONE_1023 검토 152] 140 — 95 와 같은 글 · 입장 C 갈래 걷음 · 번호 보존 */
    /* ★★[REVIEW27_1023 검토 151-1 2) ~ 4)] 원문이 아닌 글 다섯을 쉰다(파일 · 문안 · 번호 그대로 · 되살리지 말 것) — 축가 예시 3(204 · 예시 1 = D.NARR.song 이 같은 글이 됐다 · SONG_DEF_NN_1023) ·
       준비한 순서 영상 · 선물 여는 말(100 · 102 · 여는 말은 58 하나 · FREE_IN_RR_1023) · B5 «영상은 여기까지입니다»(113 · B5_OFF_1023) · 재생 안 됨 한 줄(105 · FREE_FAIL_VOICE_OFF_1023) */
    'narr-song-ex3': 1, 'narr-free-in-video': 1, 'narr-free-in-gift': 1, 'bridge-b5-video-out': 1, 'narr-free-fail': 1,
    'narr-candle-in-parents': 1, 'narr-candle-in-parents-ex2': 1, 'narr-candle-in-parents-ex3': 1, 'narr-candle-in-parents-ex4': 1, 'narr-candle-bow-four': 1,
    /* [WINE_RETIRED 2026-08-16] 사이 순서 폐지 — 잔을 드는 순간의 집은 「축배·케이크」 하나다.
       이미 녹음된 mp3 는 지우지 않는다(번호 보존 · SONG_RETIRED 와 같은 이유). */
    'narr-valley-wine': 1, 'narr-valley-cake': 1, 'narr-valley-out': 1,
    /* [ONLINE_ALREADY_ENDED 2026-08-16] 온라인 갈래 배웅 문안 — 라이브는 온라인 인사에서 이미 끝난다.
       _farewell 이 갈래를 접어(항상 end-1a) 어떤 조합에서도 안 나온다. 실청 목록에서도 빼야
       사용자가 «안 나가는 소리»를 확인하느라 시간을 뺏기지 않는다(RETIRED_OFF_SCREEN).
       ★파일·문안은 그대로 둔다 — 결정이 되돌아오면 근거가 된다(위 116행 주석). */
    'end-1b-farewell-online': 1,
    /* ★★[ENTRY_OUT_B_DROP 2026-09-20 코워크 제안 · 내가 받았다] 79 는 52 와 **뜻이 같다.**
         [52] 같은 자리에 두 사람이 있습니다.   ← 기본값(「입장과 같이」)
         [79] 두 사람이 나란히 있습니다.
       둘 다 «두 사람이 함께 서 있다» 하나다. 낱말이 달라 겹침 수치로는 안 잡히고
       **나란히 놓고 읽어야** 보인다 — 코워크가 그렇게 찾았다.
       ★무음이 안 생긴다: entryOutBy 에 폴백이 있다(`if (!entryOutBy[t]) t = 'A'`).
         B 갈래를 고른 두 분은 자동으로 52 로 간다. 실측으로 확인했다.
       ★파일·문안은 그대로 둔다 — 번호 보존 · 되살릴 결정이 오면 근거가 된다.
       ★여는 말 선택지 6 → 5. 사장님 「이벤트당 3~8」 안이다. */
    'narr-entry-out-B': 1,
    /* ★★[WELCOME_OUT_DROP 2026-09-20] 12 도 RETIRED 에 넣는다 — **큐에서 뺀 것만으로는 부족했다.**
       ★실제 낭비를 잡았다: 큐 배열에서만 빼고 여기 안 넣었더니 **재녹음 목록이 여전히 12 를 받으라고**
         했다(우성 49클립 안에 들어 있었다). 그대로 녹음하면 «안 쓸 소리»에 돈과 시간을 쓴다.
       ★[DROP_GUARD] 가 「버림은 «클립을 지운다»지 «순서를 없앤다»가 아니다」라고 경고하는데,
         그 반대도 참이다 — **순서를 없앴으면 클립도 «끈다»고 적어야** 목록에서 빠진다.
       ★25_narr-bless-end-long · 32_declare-family 는 여기 넣지 않는다.
         엔진 정적 분석으로는 「안 부른다」로 보이지만 **런타임 조건·폴백으로 실제로 나간다**
         ([DROP_GUARD] 가 「비우면 안 되는 자리」로 적어 둔 그 둘이다). */
    'narr-welcome-out': 1,
    /* ★★[ASK_RETIRED 2026-09-21 사장님 지시] 「하객이 함께 답하기」 세 클립.
       사장님 원문: *「하객한테 젤문던지는부분 네그렇습이다 그부분 삭제하자
       않될거같아 **ai성우라서 한계가잇어 자연스럽지못해**」*
       ★배역 R-declare-ask 는 「기획서 §6 결정 7 대기」로 보류돼 있었다 — **그 결정이 내려졌다.**
       ★파일·번호는 남긴다(관례). 되살릴 조건은 «문안 수정»이 아니라 **사람 목소리**다. */
    'declare-ask-a': 1, 'declare-ask-b': 1, 'declare-ask-c': 1,
    /* ★★[WAIT_BRIDGE_RETIRED 2026-09-06 사장님 결정] 대기·재개 브릿지 3클립(6문장) 폐지.
         잠시 이대로 두겠습니다 / 오늘은 서두를 일이 없습니다 /
         준비가 조금 남아 잠시 쉬어 가겠습니다 / 금방 이어집니다 /
         기다려 주셔서 감사합니다 / 이제, 멈춘 자리에서 다시 이어가겠습니다
       ★사장님 선택: 「아무 말 안 하고 다음 순서를 그냥 시작」(세 안 중 1번).
       ★근거 — Munichor & Rafaeli(2007, J.Applied Psych): 전화 대기 중 음악/사과/순번정보를 비교하니
         «정보 없는 녹음 사과»가 음악보다 나빴다. 이유는 *"배경음을 끊어 「아 맞다, 기다리고 있지」를
         깨워서"*. 우리 6문장이 정확히 그 구조다(정보량 0의 사과·감사).
       ★「금방 이어집니다」는 정정 불가능한 약속이다 — 사람 사회자라면 "조금 더 걸리겠습니다"로
         갱신하지만 녹음은 못 고친다. 25명이 각자 시간을 채워 넣고 넘기면 전원이 동시에 배신당한다.
       ★하객 다수는 아직 이상을 모른다. 안내가 모호한 정적을 «지연»이라고 공식 라벨링한다.
         관객은 서로를 보고 판단한다(Mann 2013, 박수 전염) — 25명에게 동시 방송은 씨앗을 심는 것이다.
       ★진짜 안내가 필요하면 현장의 디렉터가 사람 말로 한다. 멈추면 다음 순서의 여는 말을 다시 누른다.
       ★파일·문안은 지우지 않는다 — 번호가 밀리고(인덱스+1), 결정이 되돌아오면 근거가 된다.
         되살리려면 위 근거부터 반증할 것. 상세: docs/plans/식순연구/나레이션_최소화_근거_20260906.md */
    'bridge-4-wait-emotion': 1, 'bridge-5-wait-setup': 1, 'bridge-6-resume': 1,
    /* ★★[PHOTO_POSE_RETIRED 2026-08-17 사용자 지시] 촬영 연출 두 자리 폐지.
       ①`fx-surround`「두 분을 가운데 두고, 편하게 둘러서 주세요」
         *"올드판 포즈인거같아 주인공을 둘러싸는 것은 제거 한다 부산스럽다"* · *"이런연출안해"*
       ②`fx-count`「찍겠습니다. 하나, 둘, 셋.」
         *"이런 사진관련 하나둘셋 이런건 사진작가가 하는게 맞는거같아"*
       ★역할을 넘기는 결정이다 — 셔터 신호는 작가가 낸다. 안내 음성이 세지 않는다.
         그래서 44_end-0-photo 도 「자리는 작가님이 안내해 드립니다」로 바뀌었다(같은 커밋).
       ★파일·문안은 그대로 둔다(번호 보존 · SONG_RETIRED 와 같은 이유). 되살리지 말 것. */
    'fx-surround': 1, 'fx-count': 1,
    /* ★[PHOTO_FREE_DO 2026-09-12] 사진 호명·동선을 작가님께 넘겼다 — 2026-09-06 사장님 지시를
       뒤늦게 실행한 것이다(문안개정_20260906.md:115). PHOTOCUE 의 off:1 과 짝으로 움직인다.
       ★파일·문안은 그대로 둔다(번호 보존). 되살리지 말 것. */
    'call-family-all': 1, 'call-parents': 1, 'fx-seatrow': 1,
    /* [SONG_RETIRED 2026-08-09] 축가 팔레트 폐지 — 자리는 남기고 '녹음 안 함'으로 표시한다.
       ★이미 녹음된 mp3 는 지우지 않는다. 지우면 번호가 밀리고, 되살릴 일이 생겼을 때
         다시 녹음해야 한다. 폐지의 실체는 '새로 넣을 길이 없다'는 것이지 파일 삭제가 아니다. */
    /* ★★[ROUND_FREE 2026-09-19 사장님 지시] 인사 «돌기» 가운데 안내 폐지 —
       *"중간 20 남았다 이런 거 빼고"*. ROUND_MID(2026-09-12)로 넣었던 한 클립 3문장이다.
       ★그때의 근거(17분간 스피커가 한 마디도 안 나간다 · 순번을 알려 주면 이탈이 준다)는
         관찰로는 여전히 옳다. 다만 사장님이 «자유롭게»를 고르셨다 — 진행 상황을 방송하는 순간
         두 분의 남은 시간이 하객 25명에게 동시에 공표되고, 그 뒤로는 그 시계에 맞춰 돌게 된다.
       ★파일·문안·번호는 그대로 둔다(SONG_RETIRED 와 같은 이유). 되살리지 말 것. */
    'narr-round-mid': 1,
    /* ★★[SONG_BACK_1011 2026-10-11 사장님 «축가 만들자»] 19 narr-song 은 녹음 목록으로 돌아왔다 — 새 코스 축가의 여는 말이다.
       55 narr-song-out(«…따뜻한 박수 부탁드립니다»)은 그대로 끈다 — 새 코스 축가는 맺는 말 없이 사람 순간 뒤 디렉터 GO 로 넘어간다
       ([CLAP_FEW] 말로 청하는 박수는 입장 · 성혼 선언 · 닫는 인사 셋뿐 · 준비한 순서 104 와 같은 처방). */
    'narr-song-out': 1,
    /* ★[R11_SRC_1018 라운드 11 2026-10-18] 예시 소리 둘이 기본 글과 같은 글이 되어 쉰다 — 201 반지 맺는 말 예시 4(T2 짝이 기본 글 15 · 16 이 됐다) ·
       190 테이블 인사 예시 2(S 원본이 기본 글 131 이 됐다 · 같은 글로 받은 소리는 131 자리로 옮겨 쓴다). 파일 · 번호는 그대로 둔다(번호 보존). 되살리지 말 것 */
    'narr-ring-out-ex4': 1, 'narr-table-in-ex2': 1,
    /* ★[B11_OFF_1018 인스타 섹션 검토 7판 70 ②] 축가 앞 이음말 247 은 녹음 전에 걷었다(build [BRIDGE_SKIP_1018] 주석) · 번호 보존 · 되살리지 말 것 */
    'bridge-b11-song-light': 1 };

  /*
   ★[SONG_RETIRED 2026-08-09 사용자 지시 *"팔레트 빼자"*] 축가를 팔레트에서도 뺐다.
      2026-08-07 에 기본 선택지에서 내리고(TRIM_EVENTS) 팔레트에는 남겨 뒀는데, 그 자리마저 닫는다.
      근거는 그때 잰 그대로다 — 실측 210초로 **사람이 서 있는 시간 1위**인데 도입 7초·닫는 말 없음.
      예식 전체에서 준비 부담 대비 화면에 남는 것이 가장 적은 자리였다.
      ★없애는 것이 아니라 **옮기는 것**이다 — 노래하고 싶은 두 분은 「자유 한 칸(free)」에 넣는다.
        그 칸은 애초에 '두 사람이 따로 준비한 것'을 위해 만든 자리다.
      ★되살리지 말 것(제거 지시 보존 규칙) — 리뷰가 '유실된 기능'으로 보고 복원하기 쉬운 모양이다.
        큐 함수·문안·클립(narr-song · narr-song-out)은 **그대로 둔다**: 번호가 인덱스+1이라
        지우면 뒤 클립이 전부 개명된다. 팔레트에서만 닫힌 상태가 정상이다.
   */
  /* ★★[WINE_RETIRED 2026-08-16 사용자 지시(세 번째) *"와인세리머니도 축배랑 통합한다고 몇번이나 얘기했는데 계속 중복되고있어"*]
     사이 순서(valley)를 팔레트에서 뺐다 — 남는 갈래가 「없음」뿐이라 자리 자체가 사라진다.
     ★2026-07-27 에 코드와 큐 문구를 근거로 「와인+축배는 중복이 아니라 확장」이라 닫았던 판단을 **뒤집는다.**
       그때 회신에 스스로 적어 뒀다 — *"두 순간이 붙었을 때 하객이 어떻게 느끼는지는 실측이 아니다."*
       식을 실제로 진행하는 사람이 세 번 같은 말을 했으면, 글로 세운 근거보다 그쪽이 실측이다.
     ★2026-08-14 [CAKE_ONE_HOME] 은 케이크만 축배로 옮기고 와인을 남긴 **절반짜리**였다.
       그래서 「잔을 드는 자리」가 목록에 계속 둘로 보였다. 여기서 마저 닫는다.
     ★클립·큐 함수·문안은 **그대로 둔다** — 번호가 인덱스+1이라 지우면 뒤 클립이 전부 개명된다.
       팔레트에서만 닫힌 상태가 정상이다(SONG_RETIRED · RINGWARM_RETIRED 와 같은 처방).
     ★되살리지 말 것. 리뷰가 '유실된 기능'으로 보고 복원하기 쉬운 모양이다. */
  var GADD = { welcome: 1, bless: 1, letter: 1, tribute: 1, toast: 1, free: 1 };   // [RINGWARM_RETIRED] ringwarm 제거 · [SONG_RETIRED] song 제거 · [WINE_RETIRED] valley 제거
  /* ★★[EST_TRUE_1031 2026-10-31 BGM 섹션 · GPT 2라운드 검증] 행동별 실제 시간(live.est)
       두 분이 적어 둔 글이 있으면 그 글 길이(음절 ÷ 4 + 5초 · 분당 240음절 · RitualOpen.textSec) · 없으면 종전 값 ·
       단체 사진 앞으로 모임 = 하객 수(20명 이하 60 · 30명 75 · 40명 90 · 사이는 선형 · 칸이 없거나 비면 정원 35명 [CAP35_GATHER_1129]) */
  function txSec(S, k, d) { var v = O.textSec ? O.textSec(S, k) : 0; return v || d; }
  /* ★[EST_TRUE_1031 GATHER_FIXED] 단체 사진 모임 = 하객 30명 기준 75초. 하객 수는 아직 빌더 · 미리듣기 · 콘솔 어디서도 엔진에 안 넘어온다
     (S.guestN 을 읽으면 미리듣기 KEYS 검사 [PREVIEW_KEYS] 가 «값을 만드는 곳 없음»으로 막는다). 넘기는 곳이 생기면 그때 KEYS · INJECT 와 함께 늘린다. */
  function gatherSec(S) { return 83; }   /* ★[CAP35_GATHER_1129 J-1129-167] 정원 30 → 35명(2026-11-22 결정) — 위 선형식(20명 60 · 30명 75 · 40명 90)으로 35명 = 82.5 → 83초 · 옛 30명 기준 75 */
  var RANK = { guest: 0, entry: 10, welcome: 20, bless: 25, vow: 30, ringwarm: 35, ring: 40, declare: 50, letter: 60, tribute: 65, valley: 70, free: 75, song: 80, toast: 85 };
  function isGAdd(S, k) {
    var c = D.COURSES[S.course];
    return !!GADD[k] && c.seq.indexOf(k) < 0 && !(c.opt || []).some(function (o) { return o.k === k; });
  }
  function isOptK(S, k) {
    return (D.COURSES[S.course].opt || []).some(function (o) { return o.k === k; }) || isGAdd(S, k);
  }
  function defaultOrd(S) {
    var c = D.COURSES[S.course], s = c.seq.slice();
    (c.opt || []).slice().sort(function (a, b) { return a.at - b.at; })
      .forEach(function (o, i) { s.splice(Math.min(o.at + i, s.length), 0, o.k); });
    Object.keys(S.extra || {}).forEach(function (g) {
      if (!S.extra[g] || !isGAdd(S, g) || s.indexOf(g) > -1) return;
      var pos = s.length, gr = (RANK[g] !== undefined ? RANK[g] : 99);
      for (var i = 0; i < s.length; i++) { if ((RANK[s[i]] || 0) > gr) { pos = i; break; } }
      s.splice(pos, 0, g);
    });
    return s;
  }
  function seqOf(S) {
    if (D.COURSES[S.course].open) return O.seqOf({ on: S.on });   // [OPEN_COURSE] 순서는 고정(v4) · 담은 것(S.on)만
    var def = defaultOrd(S), o = def;
    if (Array.isArray(S.ord)) {
      o = S.ord.filter(function (k) { return def.indexOf(k) > -1; });
      def.forEach(function (k, i) { if (o.indexOf(k) < 0) o.splice(Math.min(i, o.length), 0, k); });
    }
    // [ALL_OPTIONAL] 고객이 뺀 것을 걷어낸다 — 순서 자체는 그대로라 다시 켜면 제자리로 돌아온다.
    return o.filter(function (k) { return (!isOptK(S, k) || S.extra[k]) && !S.off[k]; });
  }

  // ── 큐 하나 만들기. slug가 있으면 클립, 없으면 텍스트 전용(녹음 대상 아님)
  //
  //   live.self  = 그 자리를 사람이 직접 채운다 (화면 배지 '사람의 시간'의 근거)
  //   live.doing = 무엇을 하는 자리인가 — 'say'(직접 말한다) · 'move'(움직인다·말 없음) · 'sing'(노래)
  //     ★LIVE_DOING — self만 있고 doing이 없으면 화면이 입장·반지 교환 같은 '동작' 자리에까지
  //       "직접 말하는 시간입니다"를 띄운다(2026-07-31 실렌더에서 실제로 그랬다).
  //       고객에게 이 표시를 다는 목적이 '직접 대사하는 곳'을 알려 주는 것이므로 그건 의도를 뒤집는다.
  //       그래서 self가 있으면 doing은 필수다. check-ritual-cue.js가 전 조합에서 강제한다.
  /* [BGM_INFO_1023] 두 분이 이 음악 칸에 «음악과 함께»를 골랐나 — 저장 꼴은 { S5:{m:'bed'}, S6:{m:'bed'} } 만(assets/bgm-slots.js) · 옛 값(own · studio · warm · none)은 아니다 */
  function bgmBed(S, id) { return !!(S && S.bgm && S.bgm[id] && S.bgm[id].m === 'bed'); }
  /* [MID17_ENGINE 2026-11-07] 식전 영상 소개 슬러그 한 곳 — 두 분 목소리 판은 90 자리(두 분 소리 · 없으면 90 나레이션) · 스튜디오 나레이션 판만 예시(S.pvEx 1 · 2 → 128 · 129 · [PV_EX_NAR]) ·
       식전 영상(prevideo)과 식중 영상(free 영상 갈래 · 129 겹침)이 같은 값을 본다 */
  function pvSlugOf(S) { var px = (S && S.pvVoice === 'couple') ? 0 : (+(S && S.pvEx) || 0); return px ? 'narr-prevideo-in-ex' + (px + 1) : 'narr-prevideo-in'; }
  /* ★[DECL_ENGINE_1205] 성혼 선언 «나레이션으로» 스위치 · 글 · 소리 자리 = assets/decl-nar.js 한 곳(브라우저 window.ME_DECL_NAR · Node require) */
  function dnNar() { try { if (typeof window !== 'undefined' && window.ME_DECL_NAR) return window.ME_DECL_NAR; if (typeof module !== 'undefined' && module.exports && typeof require === 'function') return require('./decl-nar.js'); } catch (e) {} return null; }
  function declNarr(S) { var N = dnNar(); return !!(S && S.declHow === 'narr' && N && N.on && N.on()); }
  function cue(o) {
    var c = {
      slug: o.slug || '', no: o.slug ? noOf(o.slug) : '', file: o.slug ? fileOf(o.slug) : '',
      name: o.name, text: o.text || '', est: o.est || sylSec(o.text),
      duck: (o.duck === undefined ? PARAM.duckSpeech : o.duck),
      live: o.live || null, post: o.post || [], hint: o.hint || '',
      k: o.k || '', blockN: o.blockN || '', pick: o.pick || '', own: !!o.own,
      fire: o.fire || '', atMin: (o.atMin === undefined ? null : o.atMin), gapMs: o.gapMs || 0, goLeadMs: o.goLeadMs || 0,   // [PHOTO_PRE_GAP_1030] goLeadMs = 손으로 연(GO) 큐를 그만큼 쉬고 튼다   // ★[CHAIN_GAP_1014] 사슬로 이어 나갈 때 앞 줄과의 사이(밀리초 · 0 이면 PARAM.gapMs) — 원고 «1.25초 사슬» · «사이 1초»
      note: o.note || '', alt: null, act: !!o.act, actId: o.actId || '', repeatMs: o.repeatMs || 0, endHold: !!o.endHold,   /* [AFTER_PHOTO_LOOP_1102] endHold = 마지막 큐여도 저절로 끝내지 않는다(■ 끝내기까지) */   // [GUEST_WELCOME_191] repeatMs = 끝나고 그만큼 뒤 다시(다음 시각 큐가 나가면 멈춘다 · 콘솔만)   // [CLOSING_LINE_1031] actId = 소리 없는 동작 큐 이름(photo-all · photo-family · photo-free · photo-end) · [END_FLOW_1030] act = 소리 없는 동작 큐(말 없음 · 문안 카드 아님 · 사람 구간만)
      rescue: o.rescue ? { slug: o.rescue.slug || '', no: o.rescue.slug ? noOf(o.rescue.slug) : '', file: o.rescue.slug ? fileOf(o.rescue.slug) : '', name: o.rescue.name || '', text: o.rescue.text || '' } : null   // [FREE_RESCUE] 콘솔이 사람 구간 동안 «재생 안 됨»으로 쓴다
    };
    if (o.liveEnd) { c.liveEnd = true; c.note = (c.note ? c.note + ' · ' : '') + '온라인 날 · 이 멘트가 끝나면 송출 종료 · 마이크 off'; }   /* ★[CLOSE_C_GO_1122] 송출 종료 자리 */
    if (c.live && c.live.duck === undefined) c.live.duck = c.duck;
    if (c.live && !c.live.est) c.live.est = 30;
    // ★ALT_CLIP — 같은 자리에 문안이 둘인 큐. 어느 쪽이 나갈지는 앞 사람 구간이 얼마나 길었는지로 갈린다.
    //   디렉터가 고르는 것이 아니다 — 절단을 결정한 사람에게 문안 선택까지 시키면 그 1초가 사고가 된다.
    //   콘솔이 live 시작 시각을 재고 overSec을 넘겼으면 alt로 바꿔 발사한다(런북 §8 4단).
    if (o.alt) {
      c.alt = {
        overSec: o.alt.overSec, why: o.alt.why || '',
        slug: o.alt.slug, no: noOf(o.alt.slug), file: fileOf(o.alt.slug),
        name: o.alt.name || c.name, text: o.alt.text || '',
        est: o.alt.est || sylSec(o.alt.text)
      };
    }
    return c;
  }

  /* ★★[CLAP_GO 2026-09-26 사장님 · 코워크 회신5 3-1] 박수를 청한 줄 뒤에는 **사람 순간(박수)**을 둔다 → 다음 큐는 디렉터 GO.
     박수는 보통 7~9초지만 매번 크게 다르다(연구 B02 · D02) — 고정 대기(8초)로 밀면 박수를 밟거나 빈 정적이 남는다.
     ★미리 듣기는 지금과 같게 둔다(consoleOnly) — build 가 preview 에서 live 를 걷고 previewPost 를 붙인다.
     ★음악: 박수 동안 올라가 있다(live.duck) → GO 뒤 다음 큐가 1.5초에 걸쳐 내린다(fadeMs · build 가 다음 큐에 싣는다). */
  /* [BRIDGE_SKIP_1018] 이음말 판정 — 이음말로 여는 첫 낱말 · 박수를 청하는 말(«박수, 고맙습니다.»는 청하지 않는다) */
  var BRIDGE_OPEN = /^(다음은|다음으로|자 그럼 이제|이제|먼저|이어서|이번에는|그럼)(\s|,|$)/;
  var CLAP_ASK = /박수[^.!?]*(부탁|바랍니다|주시면|주십시오|주세요|맞아)|박수로[^.!?]*하겠습니다/;   // ★[B2_FIX_NI05 2026-11-06 재검증 재수정] 개식 기본 «여러분의 박수로 시작하겠습니다!»도 박수 청 — 화촉 힌트(2132)가 영상 소개 · NI04 메모와 같은 «박수가 줄기 시작하면»으로 · 지금 엔진 글에서 이 꼴은 개식 하나   // ★[MODERN_WORDS_1024 검토 164] «주세요» 더함 — 57 «큰 박수로 두 사람을 축하해 주세요.»도 박수 청이다
  /* ★[BGM_TIMING_1101] 축사 · 축가 «박수 부탁드립니다» 뒤 박수 — 성혼 선언 끝(narr-declare-end → 박수)과 같은 꼴: 박수 시작에 1.5초에 걸쳐 −8 */
  function clapUp(l) { l.upMs = 1500; return l; }
  /* ★[B2_NA_14 2026-11-06 BATCH2 나14] 편지 멘트 예시 2 ~ 4 는 받는 쪽 방향(마주 서기 · 부모님 바라보기)을 말하지 않는다 — 소리는 그대로 두고 디렉터 준비 기준에 방향을 싣는다(새 이동 순서는 만들지 않는다) */
  function letterFaceHint(S) { var n = O.narExOf ? O.narExOf(S, S.letter === 'parent' ? 'letterParent' : 'letter') : 0; return !n ? '' : S.letter === 'parent' ? '두 분이 부모님 쪽을 바라보고 편지·마이크 준비가 끝나면' : '두 분이 서로 마주 서고 편지·마이크 준비가 끝나면'; }
  /* ★[OPEN_148_NOCLAP_1206 CEO 12/06 07:52 ⑦ · 대표님 «저거 내가 왜 직접 들어야 해?» → CEO 가 규칙으로 정함] 개식 칩 2(148 narr-open-ex2)는 글에 «박수로 … 축복해 주시기 바랍니다»가 있어도
       박수 사람 순간 · 4.5초를 두지 않고 바로 이어 간다 — «말로 청하는 박수는 입장 · 성혼 선언 · 닫는 인사 셋뿐»([CLAP_FEW])이 #2017(NARR_PR1_TEXT_1205)이 글을 바꾸며 생긴 박수 판보다 나중 · 더 구체적인 규칙이다.
       #2017 전 동작(박수 칩 = 칩 1 하나 · 칩 2 는 3초 사슬)으로 돌아간다 · 글 · 소리는 그대로 */
  var OPEN_NOCLAP = { 'narr-open-ex2': 1 };
  function openAsksClap(S, t) { var k = O.narExCue ? O.narExCue(S, 'narr-open') : ''; return !(k && OPEN_NOCLAP[k]) && /박수/.test(t || ''); }
  function applause(t, est, hintNext, previewPost) {
    return { t: t, est: est, self: true, doing: 'move', duck: PARAM.duckMusic, applause: true, consoleOnly: true,
      hintNext: hintNext || '박수가 줄기 시작하면', previewPost: previewPost || [] };
  }

  // ── 블록별 큐 생성. 각 함수는 큐 배열(또는 [])을 낸다.
  //   ★live를 붙이는 자리가 곧 '수동 버튼이 생기는 자리'다(CUE_FIRE_RULE). 신중하게.
  var BUILD = {

    // 식전 하객 맞이 — 01은 문 열림(수동) · 02~04는 시각 고정(자동)
    guest: function (S, seq) {
      var vi = (S.guestVoice === 'couple') ? 2 : 1;   // GUEST[i] = [라벨, 나레이션, 두분목소리]
      /* [OPEN_COURSE] 화촉이나 식전 영상이 입장보다 먼저면 04 첫 줄 «곧 문이 열리고»가 틀린 말이 된다(문이 아직 안 열린다).
         그날만 89(guest-4-1min-pre)로 바꾼다. 두 분 목소리 판은 첫 줄이 이미 «곧 저희 예식이 시작됩니다»라 그대로 맞다. */
      /* [PREVIDEO_ALWAYS 2026-09-25] 04 의 첫 줄 판은 «뒤에 오는 것»만 본다(코워크 3장): 화촉 · 식전 영상이면 89, 바로 입장이면 지금 줄 그대로(문이 곧 열린다).
         ★«영상은 04 앞 · 04 는 영상이 끝난 뒤» 판은 2026-10-05 사장님 결정으로 뒤집혔다 [ONEMIN_FIRST] — 되살리지 말 것. */
      /* ★★[ONEMIN_FIRST 2026-10-05 사장님 «식전 영상도 시작 이후 · 1분 전 멘트 뒤에 영상» → «추천대로»] 순서를 뒤집었다 —
         03 → 04(1분 전 공지) → 식전 영상 → 입장. 영상이 예식의 첫 장면이고, 휴대폰 · 사진 공지는 불이 꺼지기 «전»에 나간다.
         ★영상이 뒤에 오면 문이 아직 안 열린다 — 나레이션 판은 89(«곧 예식을 시작하겠습니다») · 녹음은 이미 있다.
         ★★[CEREMONY_AT_VIDEO 2026-10-05 사장님 «예식 시작 시간만 정해져 있고 · 영상이 길어지면 유연하게 입장도 늦어진다 · 두 분은 5분 전에 이미 기다린다»]
           정해진 시각은 «예식 시작»(청첩장 시각) 하나다. 그 시각에 불을 낮추고 식전 영상 → 끝나면 디렉터 GO 로 두 분 입장.
           그래서 02 · 03 · 04 는 영상이 있든 없든 예식 시작 기준 −10 · −5 · −1 이다. 영상이 없는 날은 그 시각에 바로 입장.
           ★[ONEMIN_CLOCK_KEEP] «영상은 본식 시작 4분 전 · 안내는 −14 · −9 · −5» 판은 같은 날 이 결정으로 걷었다 — 되살리지 말 것 */
      var pvOn = !!(seq && seq.indexOf('prevideo') > -1);
      var gx = vi === 1 ? (+S.guestEx || 0) : 0;   // [GUEST_EX_NAR] 스튜디오 나레이션 판만 · 두 분 목소리 판은 두 분이 고른 글(S.vtext)
      var preFirst = vi === 1 && !gx && seq && (seq.indexOf('candle') > -1 || pvOn);   // 예시 2~4 의 1분 전은 «곧 문이 열리고»가 없어 89 판이 필요 없다
      var own = S.guestVoice === 'couple';
      var at = [null, -10, -5, -1], out = [];   // [CEREMONY_AT_VIDEO] 늘 예식 시작 기준
      /* ★★[GUEST_5MIN_OFF_1023 검토 159-1 · 사장님 10/23 «하객 맞이는 꼭 이 틀이 아니어도 괜찮다»] 5분 전 «목소리» 칸(03 · 117 · 121 · 125 · 두 분 판 g2)을 걷었다 —
         실제 대본 18개의 식 전 안내는 «10분 전 처음 알림 → 1분 전 ‘다시 한번’» 2 ~ 3단이고 5분 전에 따로 쓴 한 줄은 거의 없다. 5분 시점에는 사진 올리기 안내(84 · 264)만 혼자 나간다(하객 안내가 열린 날).
         GUEST[2] · NAR.guestEx[n][2] 자리와 g2 키는 남긴다(번호 · 저장된 초안 · 이미 올린 파일 보존) · 클립은 RETIRED · 되살리지 말 것 */
      var _openG = !!(D.COURSES[S.course] && D.COURSES[S.course].open);   // [PHOTO_UP_1019] 새 코스만 5분 전 뒤 · guide 조건
      /* ★★[GUEST_WELCOME_191 검토 191 · 사장님 14:50] 새 코스 · 나레이션 판 — 네 시점 모두 진희 새 문안(문장 창고 GUEST_PARTS · 판 고르기 guestPick) ·
           ① 입장 때: 2분마다 다시(repeatMs · 10분 전 안내가 시각에 나가면 멈춘다) · 하객 안내가 열린 날 사진 올리는 법 한 줄 ·
           ② 10분 전: 본식 약 십 · 십오 · 이십 분 + 기념 촬영 예고 · 식사 자리가 있으면 식사 줄 + 경로 하나(하객 안내 · 현장 디렉터 × 예약 시각) ·
           ③ 5분 전: 03(되살림) ± 온라인 · ④ 1분 전: 착석 · 무음만(새 요청 없음) ± «현장에 계신 분들은» ·
           ★옛 예시 칩(S.guestEx)은 새 코스 나레이션 판에서 읽지 않는다 · 5분 전 사진 올리기(264 · 84)는 ① 로 옮겼다 · 두 분 목소리 판 · 옛 코스는 아래 종전 그대로 */
      if (_openG && vi === 1) {
        for (var gi = 0; gi < 4; gi++) { var gsl = guestPick(S, gi);
          out.push(cue({
            k: 'guest', blockN: '하객 맞이', slug: gsl, name: '하객 맞이 · ' + D.GUEST[gi][0], text: EXTRA[gsl] || (gsl === 'guest-3-5min' ? D.GUEST[2][1] : ''), duck: PARAM.duckSpeech,
            fire: gi === 0 ? 'manual' : 'clock', atMin: at[gi], repeatMs: gi === 0 ? PARAM.guestRepeatMs : 0,
            hint: gi === 0 ? '문이 열리고 하객이 들어오기 시작하면' : '',
            note: gi === 0 ? '문이 열릴 때 누른다 · 2분마다 다시 나오고 10분 전 안내가 시작되면 멈춘다 · ★둘째 문장이 안내 음성 알림이다(AI고지_G1-4 · 계약서 서명 확인 줄과 짝) · 빼지 말 것' : ''
          }));
        }
        return out;
      }
      for (var i = 0; i < 4; i++) {
        if (i === 2) {   // [GUEST_5MIN_OFF_1023] 5분 전은 사진 올리기 안내 하나(하객 안내가 열린 날 · 새 코스)
          /* ★[B2_FIX_NA_28 2026-11-06 재검증 재수정 · 확정 규칙 «사진 올리기 안내는 늘»] 새 코스 두 분 목소리 날의 5분 전도 나레이션 판과 같은 판 고르기(guestPick) —
               식사 날은 장소 · 예약 경로(하객 안내 / 현장 디렉터) + 사진, 식사 없는 날은 사진, 온라인은 맨 끝 · 하객 안내를 끈 날에도 사진 문장이 나간다(PHOTO_ALWAYS_NI02 와 같은 창고 문장 · 새 녹음 0 · 5분 타이머는 이 큐 하나).
               종전에는 하객 안내가 열린 날 264 하나뿐이라 식사 경로가 빠지고 guide=false 날은 사진 안내가 하루 어디에도 없었다 · 옛 코스는 아래 종전 그대로 */
          if (_openG) { var g5 = guestPick(S, 2);
            out.push(cue({
              k: 'guest', blockN: '하객 맞이', slug: g5, name: '하객 맞이 · ' + D.GUEST[2][0], text: EXTRA[g5] || (g5 === 'guest-3-5min' ? D.GUEST[2][1] : ''), duck: PARAM.duckSpeech, fire: 'clock', atMin: at[2],
              note: '예식 5분 전 시각에 · 식사 날은 식사 장소 확인 · 사진 올리기 경로(하객 안내) · 식사 없는 날은 시작 예고만(W5M_FIX_1107 · 사진 올리기는 닫는 인사가 말한다)'
            }));
            continue; }
          if (_openG && gOn(S)) out.push(cue({
            k: 'guest', blockN: '하객 맞이', slug: S.photoShare ? 'narr-photo-ask' : 'narr-photo-upload', name: '사진 올리기 안내 · 5분 전',
            text: EXTRA[S.photoShare ? 'narr-photo-ask' : 'narr-photo-upload'], duck: PARAM.duckSpeech, fire: 'clock', atMin: at[2],
            note: '하객 안내가 열린 날만 나간다 · 예식 5분 전 시각에'
          }));
          continue;
        }
        out.push(cue({
          k: 'guest', blockN: '하객 맞이', slug: gx ? 'guest-ex' + (gx + 1) + '-' + ['1-arrival', '2-10min', '3-5min', '4-1min'][i] : (i === 3 && preFirst) ? 'guest-4-1min-pre' : FILES[i], name: '하객 맞이 · ' + D.GUEST[i][0],
          text: gx ? O.NAR.guestEx[gx - 1][i] : (i === 3 && preFirst) ? EXTRA['guest-4-1min-pre'] : D.GUEST[i][vi], own: own, duck: PARAM.duckSpeech,
          fire: i === 0 ? 'manual' : 'clock', atMin: at[i],
          hint: i === 0 ? '문이 열리고 하객이 들어오기 시작하면' : '',
          note: i === 0 ? '문이 열릴 때 한 번(되풀이하지 않는다 · 일찍 오신 분이 같은 인사를 여러 번 듣지 않게) · 10분 · 1분 전 안내가 시각에 이어 나온다(5분 전은 사진 올리기 안내 · 하객 안내가 열린 날만 · GUEST_5MIN_OFF_1023) · ★둘째 문장이 안내 음성 알림이다(AI고지_G1-4 · 계약서 서명 확인 줄과 짝) · 빼지 말 것' :   // ★[SRC_ALL_1023 검토 144-1] 알림은 1분 전 → 입장 직후(자료 G4 59 «발걸음해 주신 … · 오늘 모든 안내는 …»)   // ★[GUEST_ONCE_1019 검토 133-5] 옛 메모 «5~7분 간격 반복(콘솔이 자동)»은 콘솔에 반복 코드가 없어 틀린 말이었다
            '',   // ★[SOURCE_BEST_1015 라운드 5] 1분 전은 «곧 시작 · 알림 한 마디 · 휴대폰» 셋(자료 G4 분배)
          pick: own ? '두 분 목소리로 녹음' : ''
        }));
        /* ★[PHOTO_UP_1019 검토 138-2] 사진 안내는 5분 전 시각 — 10분 전 «마음껏 담아»(허락) → 5분 전 «올리는 법» → 1분 전 «자리 · 진동» · 한 시점에 한 가지(G4 40~48) ·
             바깥 링크 날(photoShare)은 84 · 옛 코스는 종전대로(1분 전 뒤 · photoShare) · ★[GUEST_5MIN_OFF_1023] 03 이 걷혀 사슬 대신 시각(위 i === 2) */
      }
      /* ★[PHOTO_ASK] 04번 «안»에 문장을 더하지 않고 별도 클립으로 뺀다.
         안에 넣으면 링크 없는 두 분에게도 나가거나, 04 를 두 벌로 만들어야 한다. */
      if (S.photoShare && !_openG) out.push(cue({
        k: 'guest', blockN: '하객 맞이', slug: 'narr-photo-ask', name: '사진 부탁 · 예식 직전',
        text: EXTRA['narr-photo-ask'], duck: PARAM.duckSpeech, fire: 'chain',
        note: '하객 안내 페이지에 사진 링크가 있을 때만 나간다'
      }));
      return out;
    },

    // [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.

    /* ★[OPEN_COURSE] 식전 영상 — 예식 시작 시각에(04 뒤 · 입장 앞 [ONEMIN_FIRST] · [CEREMONY_AT_VIDEO]) 상영한다. 영상 길이만큼 입장이 늦어진다.
       ★영상이 끝나는 때는 사람이 본다 — live 가 있어 다음 큐(화촉 또는 입장)는 manual 이다. */
    prevideo: function (S) {
      /* ★[PV_INTRO 2026-10-02 사장님 «식전 영상에 두 분이 소개글을 적어서 AI 목소리로도 할 수 있게 · 예시도»] S.pvVoice==='couple' 이면
         이 큐는 두 분 목소리 자리다(own) — 콘솔이 두 분이 만든 소리(pv)를 같은 슬러그에 물린다 · 소리가 없으면 스튜디오 나레이션 그대로(아래 글).
         소개글 자체는 엔진이 읽지 않는다(글칸은 미리듣기 주소에 싣지 않는다 · PREVIEW_KEYS) — 빌더가 화면에 보여 준다. */
      var own = !!(S && S.pvVoice === 'couple'), pslug = pvSlugOf(S);   // [MID17_ENGINE] 고르는 셈은 pvSlugOf 한 곳(식중 영상 129 겹침도 같은 값을 본다)   // [PV_EX_NAR] 스튜디오 나레이션 판만 예시를 따른다(두 분 목소리 판은 같은 슬러그에 두 분 소리를 물린다)
      return [cue({
        k: 'prevideo', blockN: '식전 영상', slug: pslug, name: '식전 영상 소개',
        text: EXTRA[pslug], duck: PARAM.duckSpeech, own: own, pick: own ? '두 분 소개글 · AI 두 분 목소리' : '',
        fire: (D.COURSES[S.course] && D.COURSES[S.course].open) ? 'chain' : 'clock', atMin: 0,   // [CEREMONY_AT_VIDEO 2026-10-05] 불을 낮추고 예식 시작 시각에 · 옛 [PREVIDEO_AT_4](본식 시작 4분 전) 걷음 · ★[OPEN_DECL_1014] 새 코스는 개식 선언(시각에)에 이어 사슬
        note: '영상 링크는 D-7 까지 받는다([PV_DUE7_1101] 마이페이지 «식전 영상» 확정 기한과 같다 · 길이 규정 없음 [PREVIDEO_FREE] · 사진으로 만드는 길은 없다 [PV_PHOTO_OFF_1023]) · 상영 중 배경음은 끈다 · 불을 낮춘다',
        /* ★[PV_RESCUE_1014 라운드 3] 같은 영상 상영인 준비한 순서(영상)처럼 [재생 안 됨](105 · FREE_RESCUE)을 든다 — 식전 영상만 실패 처리가 없었다(자료 T1 · V 3-5 돌발 «음향 · 영상 트러블») */
        rescue: { slug: '', name: '재생 안 됨 · 사진 시간으로 미룸', text: '' } /* ★[FREE_FAIL_VOICE_OFF_1023 검토 151-1 4)] 녹음 한 줄(105)은 쉰다 — 안 나온 순간은 디렉터가 말로 알린다(자료 대본에 없는 글) · 단추는 남아 미룬 순서를 사진 시간에 적는다 */,
        live: { t: '두 분이 준비한 영상 상영 (3분 안 · 두 분은 문 밖에서 대기)', est: 180, duck: PARAM.duckOff,
          fallback: '영상이 안 나오면 [재생 안 됨] · 디렉터가 «사진 시간에 함께 보겠습니다» 한 줄로 알리고 곧장 다음 순간으로' }
      })];
      /* ★«영상 받는 말»(261 narr-prevideo-out «두 사람의 진심이 여러분께 잘 전해졌기를 바랍니다») 금지 — 2026-11-22 사용자 지시로 삭제 [PV_OUT_OFF_1122]
           대표님 17:16 «빼기» · 17:33 «식전 영상 이후 다음 순간에서 고른 BGM 이 바로 나오게 · 그 후 먼저 오늘의 멘트» — 영상 끝(디렉터 GO) → 다음 순간 곡 → 곡 위로 첫 줄(화촉 날 263) · 소리는 RETIRED(번호 · 파일 보존) */
    },
    /* ★[OPEN_COURSE] 화촉 — 입장 바로 앞. 서는 분(S.candleWho)에 따라 여는 말만 달라진다(명세 7장). */
    candle: function (S) {
      var who = O.CANDLE_WHO.some(function (c) { return c[0] === S.candleWho; }) ? S.candleWho : O.DEF.candleWho;
      var nm = ''; O.CANDLE_WHO.forEach(function (c) { if (c[0] === who) nm = c[1]; });
      var BOWSL = { mothers: 'narr-candle-bow', parents: 'narr-candle-bow-four', fathers: 'narr-candle-bow-fathers', others: 'narr-candle-bow-others' };   // [CANDLE_CALL_SRC_1016]
      return [cue({
        k: 'candle', blockN: '화촉', slug: 'narr-candle-in-' + who, name: '화촉 시작',
        text: EXTRA['narr-candle-in-' + who], duck: PARAM.duckSpeech,   /* ★[GPT_R1_CANDLE] 화촉 여는 말 · 맺는 말 · 인사 안내(말 14 ~ 34초)는 말 아래(−16) — 점화 · 인사 · 자리로 행동(live)은 −8 그대로 · 가사 없는 배경이 말 알아듣기에 낫다는 근거(정확한 dB 근거는 아님) */ pick: '서는 분 · ' + nm,
        /* ★[CANDLE_BOW_1012 2026-10-12 사장님 «부모님 입장을 생략한다는 얘기였어 · 신랑 신부는 입장해야지»] 생략한 것은 부모님이 따로 걸어 들어오는 입장 하나다.
             불을 밝힌 뒤 하객께 드리는 인사는 입장이 아니라 화촉의 한 동작이다(자료 D «점화 → 어머님 맞절 → 하객 인사 → 착석» · G «어머님끼리 맞절» · O «점화 후 인사 타이밍 통일»).
             두 분이 서면 서로 한 번 · 하객께 한 번 · 네 분이면 하객께 한 번. 몇 초라 시간 표(TIME.candle 여유 38초) 안이다 */
        /* ★★[CANDLE_CALL_1014] 사람 순간을 둘로 나눴다 — ① 나와서 불을 밝힘(여기) → 맺는 말(불을 다 밝히면 · 지적 7) → 인사 안내(사슬) → ② 인사 · 자리로(인사 안내 줄 · [CANDLE_BOW_1012] 의 인사를 안내 줄이 청한다) */
        live: (who === 'parents'
          ? { t: '양가 부모님 네 분이 앞으로 나와 초에 불을 밝힘', est: 45, self: true, doing: 'move', duck: PARAM.duckMusic }   // [PARENTS_ENTRY_OFF 2026-10-12] 네 분은 자리에서 나온다(따로 걸어 들어오는 입장 없음)
          : { t: '서는 두 분이 앞으로 나와 초에 불을 밝힘', est: 45, self: true, doing: 'move', duck: PARAM.duckMusic })
      }), cue({
        k: 'candle', blockN: '화촉', slug: 'narr-candle-out', name: '화촉 마무리',   /* ★[CANDLE_OUT_ONE_1023 검토 152 엔진 1)] 입장 C 갈래(140 · 95 와 같은 글)를 걷었다 — 늘 95 · 고른 화촉 맺는 말 칩이 그대로 나간다 · 140 은 RETIRED */   // ★[CANDLE_TONE_1014] 입장 «격식 있게»면 맺는 말 대안(140)
        text: EXTRA['narr-candle-out'], duck: PARAM.duckSpeech,   // [GPT_R1_CANDLE]
        hint: '불을 다 밝히면'   // ★[CANDLE_CALL_1014] 10/10 지적 7 «때를 불을 다 밝히면으로 당김» — 옛 «두 분이 자리에 앉으시면»
      }), cue({
        k: 'candle', blockN: '화촉', slug: BOWSL[who] || 'narr-candle-bow', name: '인사 안내',   /* ★[CANDLE_CALL_SRC_1016] 서는 분마다 구호가 달라 판마다 한 줄(어머님 138 · 네 분 139 · 아버님 146 · 다른 두 분 147) */
        text: EXTRA[BOWSL[who] || 'narr-candle-bow'], duck: PARAM.duckSpeech, fire: 'chain', gapMs: 1250,   // [GPT_R1_CANDLE] · [CHAIN_GAP_1014] 원고 «맺는 말에 이어 1.25초»
        live: (who === 'parents'
          ? { t: '네 분이 하객께 인사한 뒤 자리로', est: 15, showEst: 25, self: true, doing: 'move', duck: PARAM.duckMusic }   /* ★[EST_TRUE_1031] 화면 «실제로는» = 맞절 · 인사 · 자리로 전체(네 분 25 · 두 분 30) · est 15 는 그대로(소리 안 시간과 겹쳐 셈하지 않는다) */   /* [CANDLE_CALL_SRC_1016] 인사는 구호 뒤 쉼(4초)에 들어가 자리로 돌아가는 시간만 남는다 */
          : { t: '두 분이 서로 맞절 · 하객께 인사한 뒤 자리로', est: 15, showEst: 30, self: true, doing: 'move', duck: PARAM.duckMusic })
      })];
    },

    entry: function (S) {
      var e = D.ENTRY[(S.course === 'record' && S.entry === 'E') ? 'F' : S.entry], own = S.entryVoice === 'couple';   /* ★[ENTRY_E_NODOOR_1023 검토 152 엔진 4)] 기록형 코스(문 열림 없음)엔 «문 뒤에서 함께 입장»(E)이 틀린 말 — F 로 · 칩도 숨긴다 */
      /* ★★[ENTRY_OUT_OFF 2026-10-02 사장님 지시] 새 코스 입장은 도착 큐(«두 사람이 나란히 있습니다 · 잠시, 서로를 바라봐 주세요» ·
         바라보기 / 맞절 사람 순간)를 싣지 않는다 — 문 앞 멘트 한 줄로 걸어 들어오고, 다음 순간(첫인사)이 디렉터 GO 로 연다.
         옛 코스는 저장해 둔 소리가 그대로여야 해서 종전대로 둘(도착 큐 포함)이다. 되살리지 말 것.
         ★[MATJEOL_1011 2026-10-11] 맞절만은 사장님 결정(«입장 끝에 늘 넣기»)으로 다시 들어왔다 — 132 한 줄. 바라보기 도착 큐(narr-entry-out)는 여전히 없다.
         ★[MATJEOL_SPLIT_1013 2026-10-13] 그 132 는 이제 입장 끝이 아니라 바로 다음 순간(matjeol)이 싣는다. */
      var openC = !!(D.COURSES[S.course] && D.COURSES[S.course].open);
      var entryCues = [cue({
        k: 'entry', blockN: '신랑·신부 입장', slug: 'entry-' + ((S.course === 'record' && S.entry === 'E') ? 'F' : S.entry), name: '신랑·신부 입장',
        text: own ? e.self : e.nar, own: own, duck: -12,
        fire: 'manual', hint: '신부 준비 완료 · 문 앞 대기 확인 후',
        pick: '입장 멘트 ' + e.d + (own ? ' · 두 분 목소리' : ''),
        post: [{ music: 'to', v: 0, ms: 600 }],   // "입장!" 뒤 입장곡을 풀로 — 음악이 주인공
        // ★안전 규칙 2(§3-A) — 입장 걷는 시간(실측 1분 42초)은 타이머 자동 금지. 다음 큐는 반드시 사람이 낸다.
        /* ★[RECORD_COURSE] 기록형은 행진하지 않는다 — 문·통로가 아니라 하객 사이에서 온다.
           문이 열리고 통로를 걷는 그림이 '틀에 맞춰진 예식'의 얼굴이라서다. 대신 걸어오는 동선은
           남긴다 — 사진의 시작 컷이 거기서 나온다.
           ★현장 안내를 여기 한 곳에서만 갈라 둔다. 두 군데 적으면 리허설에서 두 분이 문 앞에 선다. */
        live: { t: (S.course === 'record' ? '두 분이 하객분들 사이를 지나 가운데로 걸어옴 (문 열림 없음)' : '문 열림 · 두 분이 손잡고 입장 · 중앙까지 걸어옴'), est: (O && O.WALK ? O.WALK.day : 51) /* ★[WALK_HALF_1106] 걸음 어림 = RitualOpen.WALK 한 곳(옛 102 · 실측 1분 42초) — 당일은 그대로 디렉터 GO */, duck: 0, self: true, doing: 'move' }
      }), (function () {
        /* ★[ENTRY_OUT_PICK 2026-08-12 사용자 지시 "따로따로"] 도착 직후 멘트를 **따로 고른다.**
           옛 판(ENTRY_OUT_TONE)은 입장 느낌을 그대로 따라갔다. 같은 순간을 두 번 묻지 않으려던
           것인데, 두 말은 서 있는 자리가 다르다 — 앞엣말은 문이 열리기 전 하객에게,
           뒤엣말은 두 사람이 마주 선 뒤에 나온다. 짧게 들어와 길게 머무르고 싶을 수 있다.
           ★S.entryOut 이 비어 있으면 **종전대로 S.entry 를 따라간다.** 이미 저장해 둔 분들의
             들리는 소리가 오늘 바뀌면 안 된다. 고른 사람만 갈라진다.
           ★옛 주석이 「키만 먼저 두지 말 것 · 빌더에서 묻는 화면과 함께 되살릴 것」이라 적어 뒀고,
             그대로 했다 — order-preview.html 의 [ENTRY_OUT_PICK] 칩과 **같은 커밋**이다.
             ([PREVIEW_KEYS] 가 값 만드는 곳 없는 키를 막는다 · digital 2026-08-02 와 같은 꼴)
           ★A 는 슬러그를 안 바꾼다 — 종전 문안 그대로라 이미 녹음된 파일을 그대로 쓴다.
             바꾸면 멀쩡한 음원 하나가 이름만 달라져 통째로 다시 녹음해야 한다. */
        /* ★[ENTRY_SCENE 2026-09-25 코워크 추가 전달 B7 · F] «첫 모습»(바라보기 · 맞절)은 **소리가 같다** — 모습(영상)만 달라진다.
           한때 맞절 판에 새 도착 멘트(108)를 끼웠다가 거뒀다(녹음 전 · 병합 전). 여기에 소리 갈래를 만들지 말 것. */
        var t = String(S.entryOut || S.entry || 'A').toUpperCase();
        if (!D.NARR.entryOutBy[t]) t = 'A';
        return cue({
          k: 'entry', blockN: '신랑·신부 입장',
          slug: (t === 'A' ? 'narr-entry-out' : 'narr-entry-out-' + t), name: '입장 마무리',
          text: D.NARR.entryOutBy[t], duck: -12,
          /* ★★[LOOK_HOLD 2026-09-26 코워크 회신5 4-1 · 연구 B11] «잠시, 서로를 바라봐 주세요»가 2초 만에 끝나 다음 여는 말이 저절로 나갔다
             (맞절을 골라도 같았다). 첫 모습을 사람 순간으로 둔다 → 다음 큐는 디렉터 GO(힌트 «두 분이 다시 앞을 보면»).
             음악은 낮게 그대로(-12) · 끝은 음악이 돌아오는 것으로 알린다(다음 큐가 연다). 미리 듣기는 그대로(consoleOnly). */
          /* ★[ENTRY_OUT_OFF 2026-10-02] 맞절 판은 없다 — 이 큐는 옛 코스에만 나오고 옛 코스는 늘 바라보기다(normalize). «두 분 맞절 → 일어나 섬» 문안은 죽은 키라 걷었다 */
          live: { t: '두 분이 서로 바라봄', est: PARAM.look.lookSec,
            self: true, doing: 'move', duck: -12, consoleOnly: true, hintNext: '두 분이 다시 앞을 보면', previewPost: [] }
        });
      })()].slice(0, openC ? 1 : 2);   // [ENTRY_OUT_OFF] · ★[MATJEOL_SPLIT_1013] 맞절(132)은 이제 다음 순간 matjeol 이 싣는다 — 입장 끝 concat 으로 되돌리지 말 것
      /* ★★[ENTRY_ARRIVE_1014] 새 코스 — 입장 받는 말(144). 두 분이 앞에 서고 박수가 잦아들면 디렉터 GO · 다음 맞절(132)이 사슬로 이어진다.
         옛 «바라보기» 도착 큐(narr-entry-out)를 되살리는 것이 아니다 — 바라보기 · 맞절 사람 순간 없이 «섰다»만 받는 한 줄 */
      if (openC) entryCues.push(cue({
        k: 'entry', blockN: '신랑·신부 입장', slug: 'narr-entry-arrive', name: '입장 받는 말', text: D.NARR.entryArrive, duck: -12,
        hint: '두 분이 앞에 서고 박수가 잦아들면'
      }));
      return entryCues;
    },

    /* ★★[MATJEOL_SPLIT_1013 2026-10-13 사장님 «맞절 만들자 · 대본이랑 포즈 관련 자료 줄 테니 우선 형태 뼈대만» · «입장 이후 맞절»] 맞절은 입장 바로 뒤의 따로 순간이다(새 코스 · 늘 있음).
         줄 · 사람 순간은 [MATJEOL_1011](10/11 «입장 끝에 늘 넣기»)의 그것 그대로 — 두 분이 앞에 나란히 서면 디렉터 GO → 맞절을 청하는 한 줄(132) →
         마주 보고 맞절(3초 숙이고 · 3초 멈추고 · 3초 일어나기) → 다음 순간은 디렉터 GO(«두 분이 다시 앞을 보면»).
         [ENTRY_OUT_OFF] 의 «바라보기» 도착 큐(narr-entry-out)는 여전히 없다 · 절 영상은 만들지 않는다(BOW_VIDEO_OFF · 바라보기 영상).
         ★콘솔은 이 순간을 입장 묶음으로 잇는다 — 입장 곡이 -12 로 낮게 이어지고 다음 묶음에서 줄어든다(console ESD_BUNDLE · [ENTRY_SCENE_DAY] 그대로).
         대본 · 포즈 자료가 오면 여는 줄(NARR.entryBow) · 사람 순간 글(live.t)을 고친다 — 이야기 장면(ritual-story LIVE 키)도 같은 글로 */
    matjeol: function (S) {
      return [cue({
        k: 'matjeol', blockN: '신랑·신부 맞절', slug: 'narr-entry-bow', name: '맞절', text: D.NARR.entryBow, duck: -12,
        fire: 'chain', gapMs: 2000,   // ★[LAYER7_DUCK_1108] 1.25 → 2초(대본 확정 · #1636 맞절 뒤 환영 goLeadMs 6000 · leadDb 와는 나레이션 층 가지 위에서 하나로) · ★[ENTRY_ARRIVE_1014] 입장 받는 말(144)에 이어 사슬 · 옛 «두 분이 앞에 나란히 서면» 디렉터 GO 는 받는 말이 맡는다
        live: { t: '두 분이 마주 보고 무도회 맞절 (신랑은 가슴에 손 얹고 숙이고 · 신부는 치맛자락 잡고 무릎 굽혀 · 서로 눈맞춤)', est: 12, self: true, doing: 'move', duck: -12, hintNext: '두 분이 다시 앞을 보면' }
      })];   // [MATJEOL_1011] 의 큐 그대로 · k 와 blockN 만 맞절
    },

    welcome: function (S) {
      /* ★★[THANKS_SWAP_1122 2026-11-22 사장님 «추천대로»] 감사 인사 ↔ 감사문 둘 중 하나 — S.welcomeKind 'thanks' = 감사문(옛 서약 카드 감사문 큐를 이 자리로 옮겼다 · 옛 THANKS_IN_VOW).
         여는 말 133 → 두 분이 하객 쪽을 본 채 신랑 먼저, 신부 다음으로 읽고([VOW_GROOM_FIRST_1122] · 번갈아 판 없음) 마지막 한 문장(THANKSBOTH)은 함께 · 맺는 말 없음.
         맞절 바로 뒤라 옛 «감사 인사를 끈 날의 감사문»과 같은 이음(맞절 → 244 하객 쪽으로 → 133 · 디렉터 GO).
         ★live.t 는 ritual-story.js 의 LIVE 키다(한 글자만 달라도 장면 안내가 끊긴다 · 같은 커밋에서 함께) */
      if (S.welcomeKind === 'thanks') {
        var tKey = '하객 쪽을 보고 신랑 먼저, 신부 다음으로 감사문 낭독 · 마지막 한 문장은 함께';
        return [cue({
          k: 'welcome', blockN: '감사문', slug: 'narr-thanks-in', name: '감사문 시작', text: D.NARR.thanksIn,
          live: {
            t: tKey, est: txSec(S, 'welcome', 70), self: true, doing: 'say', peak: true, duck: PARAM.duckRead,   // [BGM_FIX_1030] M4 사람 구간 −20
            first: 'g', tv: tKey,
            both: D.THANKSBOTH, hintNext: '마지막 한 문장을 함께 읽고 나면',   // 맺는 말이 없어 다음 순간이 디렉터 GO 로 연다
            waitClipAt: PARAM.read.waitClipAt, handoffAt: PARAM.read.partnerHandoffAt,
            fallback: '멈추면 소리 없이 기다린다 · 30초 넘으면 감사문을 배우자에게 건네 이어 읽기 · 마지막 한 문장이 어긋나면 신부가 반 박자 먼저'   // ★[VOW_FB_WORDS_R7_1016 라운드 7] «마지막 합창» → «마지막 한 문장»
          }
        })];
      }
      var n = D.NARR.welcome;
      var _wf = function (a) { var c = a[0]; if (c && c.slug === 'narr-welcome-in') { c.ex = 'narr-welcome-in-face'; c.no = noOf(c.ex); c.file = fileOf(c.ex); } return a; };   // [SEAM_WORD_1107 J06] 기본 소리 = 350(예시 칩을 고르면 build 끝의 narExCue 가 덮는다)
      return _wf([
        cue({
          k: 'welcome', blockN: '감사 인사', slug: 'narr-welcome-in', name: '감사 인사 시작', text: n.face,   /* [THANKS_GREET_1013] 옛 이름 «환영·첫인사» · ★[SEAM_WORD_1107 J06] 기본 글 = 350(«…향해 서주시기 바랍니다» 가 있어 244 이음말이 붙지 않는다 · 예시 칩은 종전대로 208 · 214 · 215) */
          hint: '두 분이 중앙에서 하객 쪽으로 돌아서면 · 속으로 셋을 세고',
          live: { t: '두 분이 직접 인사 (디렉터가 핸드마이크 전달)', est: txSec(S, 'welcome', 46), self: true, doing: 'say', duck: PARAM.duckRead, fallback: '말이 막히면 미리 받아 둔 인사말 카드를 건넴' }   // [BGM_FIX_1030] M4 사람이 말하는 자리 = 낭독 아래(−20 · GPT③ R1-6) · 순간 끝까지
        })
        /* ★★[WELCOME_OUT_DROP 2026-09-20] 「지금 들으신 것이 두 사람의 첫 인사였습니다」를 **큐째로 뺀다.**
           ★문안만 지우면 안 된다 — 큐가 남아 식장에서 «소리 없는 큐»가 된다([DROP_GUARD]).
             그래서 배열에서 통째로 뺐다. 파일·번호(12)는 FILES 에 그대로 두어 뒤 번호를 안 민다.
           ★왜 빼나 — 이 줄은 **이름만 붙이고 아무것도 더하지 않는다.** 이 대본의 좋은 닫는 말은
             뜻을 더한다(「약속은 말로 끝나지 않습니다」·「함께 해낸 첫 번째 일이었습니다」).
             그리고 하객은 방금 두 사람 목소리를 들었으니 그게 첫인사였다는 걸 안다 —
             «마이크가 돌아왔다»는 신호는 **다음 클립이 시작하는 것으로 충분하다.**
           ★앞 큐(11)가 뜻을 나르도록 고쳤다: 「이 자리 첫마디는 두 사람 몫입니다」.
           ★되살릴 조건 — 실청에서 «인사가 끝난 줄 모르겠다»가 나오면. 그때는 이름이 아니라
             뜻을 더하는 문장으로 다시 쓴다. 옛 문면으로 되돌리지 말 것. */
      ]);
    },

    vow: function (S) {
      /* ★[PEAK_ONE] 서약을 끌 수 있어야 한다 — 기록형에서 편지를 정점으로 고르면 여기가 빠진다.
         norm() 이 s.vow='off' 로 만들어 주는데, 여기서 안 보면 그 결정이 조용히 무시된다.
         (ring 은 원래부터 S.ring 을 본다 — 같은 규칙을 vow 에도 둔다) */
      if (S.vow !== 'ok') return [];
      /* ★«서약 카드 안 감사문»(S.vowKind 'thanks' 갈래) 금지 — 2026-11-22 사용자 지시로 삭제 [THANKS_SWAP_1122] · 서약 카드는 늘 서약 · 감사문은 감사 인사 자리(welcome · S.welcomeKind 'thanks')로 옮겼다 */
      var n = D.NARR.vow;
      return [
        cue({
          /* ★[VOW_FIRST 2026-10-06] S.vowFirst — 'g'(기본 · 신랑부터) | 'b'(신부부터). 신부부터면 «신랑부터…»가 없는 여는 말(127) */
          k: 'vow', blockN: '혼인 서약', slug: S.vowFirst === 'b' ? 'narr-vow-in-b' : 'narr-vow-in', name: '혼인 서약 시작', text: S.vowFirst === 'b' ? n.narB : n.nar,
          live: {
            // ★[VOW_CHORUS 2026-08-04] 지문을 '각자 낭독'에서 '번갈아 → 마지막은 함께'로 바꿨다.
            //   ★이 문자열은 ritual-story.js 의 LIVE 키와 CAST_AT 의 'live:' 키이기도 하다.
            //     한 글자만 달라도 장면 안내와 배역 예시가 조용히 끊긴다 — 셋을 같은 커밋에서 고친다.
            //   both 는 함께 읽는 그 한 문장이다. 말만 하고 문장을 안 보여 주면 고객이 뭘 준비해야
            //   할지 모른다 — 화면이 소리를 설명하지 못하면 폴백이 조용했던 때와 같은 사고다.
            /* ★[VOW_HOW 2026-10-02 사장님 «서약 읽는 방식도 신랑 신부가 직접 정할 수 있게»] S.vowHow — 'alt'(기본 · 번갈아) | 'each'(각자 차례로).
               모르는 값은 'alt'. 'each' 의 문자열도 ritual-story.js 의 LIVE · CAST_AT 키다(같은 커밋에서 함께). */
            t: S.vowHow === 'each' ? '신랑 먼저, 신부 다음으로 낭독 · 마지막 한 문장은 함께' : '두 분이 한 줄씩 번갈아 낭독 · 마지막 한 문장은 함께',   /* [R2-04] «마지막 한 문장»으로 통일(VOWBOTH 는 두 문장) */ est: txSec(S, 'vow', 70), self: true, doing: 'say', peak: true, duck: PARAM.duckRead,   // [BGM_FIX_1030] M4 사람 구간 −20
            /* [VOW_FIRST] t 는 장면 열쇠라 그대로 두고(ritual-story LIVE · CAST_AT) 보여 줄 글만 tv · first 로 — 신부부터 «각자 차례로»면 «신부 먼저, 신랑 다음으로» */
            first: S.vowFirst === 'b' ? 'b' : 'g',
            tv: S.vowHow === 'each' ? (S.vowFirst === 'b' ? '신부 먼저, 신랑 다음으로 낭독 · 마지막 한 문장은 함께' : '신랑 먼저, 신부 다음으로 낭독 · 마지막 한 문장은 함께') : (S.vowFirst === 'b' ? '두 분이 한 줄씩 번갈아 낭독(신부부터) · 마지막 한 문장은 함께' : '두 분이 한 줄씩 번갈아 낭독 · 마지막 한 문장은 함께'),
            both: D.VOWBOTH,
            waitClipAt: PARAM.read.waitClipAt, handoffAt: PARAM.read.partnerHandoffAt,
            fallback: '멈추면 소리 없이 기다린다 · 30초 넘으면 서약문을 배우자에게 건네 이어 읽기 · 마지막 한 문장이 어긋나면 신부가 반 박자 먼저'
          }
        }),
        cue({
          k: 'vow', blockN: '혼인 서약', slug: 'narr-vow-out', name: '혼인 서약 마무리', text: n.end,
          /* ★[B2_FIX_NA_33 2026-11-06 재검증 재수정] 고른 맺는 말이 박수를 청하면(«잔잔하게» «… 큰 박수 부탁드립니다.») 박수 구간 — 연습 행동 줄 «하객이 박수로 축하해요.»(소리 아님 · 하객 몫 · B 에서 두 분 «다 했어요» 차례 아님) ·
               다음 여는 말은 박수가 잦아들 때 디렉터 GO(CLAP_GO · 4.5초 사슬 VOW_OUT_GAP 은 박수 없는 맺는 말에만) · 판정은 예시 글을 얹은 뒤의 글(narExCue)로 */
          live: (function () { var _vx = (O.narExCue && O.narExCue(S, 'narr-vow-out')) || '', _vt = (_vx && EXTRA[_vx]) || n.end || ''; return CLAP_ASK.test(_vt) ? applause('하객 박수 · 두 분의 서약에', PARAM.declare.applauseMs / 1000) : null; })(),
          hint: '낭독이 끝나고 2초 · 박수가 나면 잦아든 뒤'   /* [REVIEW16_1018 검토 125] 괄호 메모(55초일 수도 75초일 수도)는 콘솔 글에서 뺐다 — 까닭은 이 주석에 · [VOW_OUT_GAP_1016] 자료 G2 1-3 «서약 뒤 4 ~ 5초 여백» */
        })
      ];
    },

    ringwarm: function (S) {
      var r = D.RINGWARM[S.ringwarm] || D.RINGWARM.family;
      return [cue({
        k: 'ringwarm', blockN: '링 워밍', slug: 'ringwarm-' + S.ringwarm, name: '링 워밍', text: r.nar,
        pick: r.d,
        live: { t: '반지 주머니가 손에서 손으로 · 마지막 분이 디렉터에게', est: (S.ringwarm === 'all' ? 240 : 120), self: true, doing: 'move', note: '지연 원인 1위 · 음악을 버퍼로 깔아 둔다' }
      }), cue({
        k: 'ringwarm', blockN: '링 워밍', slug: 'narr-ringwarm-out', name: '링 워밍 마무리',
        text: D.NARR.ringwarmOut
      })];
    },

    ring: function (S) {
      if (S.ring !== 'on') return [];
      var n = D.NARR.ring;
      return [
        cue({
          k: 'ring', blockN: '반지 교환', slug: 'narr-ring-in', name: '반지 교환 시작', text: n.nar,
          note: '하객 쪽 시야 확인 · 꽃 · 장식 · 서는 자리가 두 분 손을 가리지 않게',   // ★[RING_SIGHT_1019 검토 133-6] 후기: 화병에 가려 가족이 반지 끼우는 걸 못 봤다 · 2층 하객은 식이 안 보였다
          live: { t: '신랑 먼저, 신부 다음으로 반지 끼우기', est: 30, self: true, doing: 'move', duck: -12 }   /* ★[BGM_TIMING_1101] 말없는 동작 −16 → −12(−8 은 «피아노가 아주 작게» 약속보다 크다) */
        }),
        cue({
          k: 'ring', blockN: '반지 교환', slug: 'narr-ring-out', name: '반지 교환 마무리', text: n.end,
          hint: '두 사람 모두 반지를 낀 것을 확인하면'
        })
      ];
    },

    // 성혼 선언 — 두 분이 정한 한 분이 읽는다(여는 말 → 사람 낭독 → 맺는 말 · [DECLARE_ANYONE]).
    declare: function (S) {
      /* ★★[DECLARE_BY_PERSON 2026-10-12 사장님 «성혼 선언은 나레이션이 하지 않을 거야 · 아버지나 친구 지인분이 하게만 할 거야 · 그게 싫다면 서약으로»]
         선언문은 사람만 읽는다 — S.declareWho: 'gdad'(신랑 아버님) | 'bdad'(신부 아버님) | 'friend'(친구 · 지인) | ''(아직 안 고름).
         흐름: 나레이션 여는 말(누가 선언하는지 · 134 · 135 · 136 — 안 고름은 136 «신랑 신부가 부탁드린 분») → 그분이 큰 글씨 선언문 낭독(사람 순간)
               → 나레이션 맺는 말(57 · 축하 박수만 청한다 · 수행문 «이제 두 사람은 부부입니다»는 읽은 분의 몫).
         ★나레이션이 선언문을 대신 읽는 폴백(옛 32)은 없다 — 막히면 디렉터가 카드의 다음 줄을 짚어 드린다.
         ★걷은 갈래(되살리지 말 것): 나레이션 엄숙 · 따뜻(30 · 31) · 하객 박수로 답하기(96 · 97 · DECLARE_CLAP) · 가족 낭독(21 · 32) · 하객 응답 · 합송(ASK · CHORUS_RETIRED).
           옛 초안의 그 값들은 norm 이 ''(아직 안 고름)로 읽는다. 읽어 줄 분이 없으면 성혼 선언을 빼고 서약으로 마무리한다(빌더가 한 줄로 알린다).
         ── 걷은 갈래의 지킴 기록(그 갈래가 되살아나는 날의 근거 · 지우지 말 것) ──
           ask  — [ASK_RESTORE] «다 같이 이렇게 답해 주시면 됩니다. 네, 그러겠습니다.»는 시연 구간이었다 · [NO_ANSWER_CLAIM 2026-09-12] 녹음된 나레이션은
                  현장의 답에 반응할 수 없다 — 답을 전제하는 말(«방금 그 대답까지가…»)을 넣지 말 것
           clap — 96 «증인이 되어 주신다면 박수로 답해 주십시오» → 박수 → 97 나레이션 선언(DECLARE_CLAP · 9/25)
           family — 21 «가족께서 선언하십니다» → 가족 대표 낭독 → 57(«이제 두 사람은 부부입니다 · 다 함께 축하해 주세요») · 막히면 32 폴백(나레이션이 대신 읽음) */
      /* ★★[DECLARE_ANYONE 2026-10-12 사장님 «특정한 인물을 넣어 놓지는 말자» · «낭독자는 지정해야 하는 건 맞아 · 나레이션이 안 하기 때문에»]
         읽는 분 = 두 분이 «읽어 주실 분» 칸에 적은 글(S.declareWho · O.declBy) — 칩 · 고정 목록 없음. 여는 말은 누가 읽든 하나(136 «신랑 신부가 부탁드린 분께서»).
         적은 이름은 대본 · 콘솔(디렉터가 마이크와 카드를 건넬 분)에만 쓰고 나레이션은 부르지 않는다(녹음된 소리라 이름을 말할 수 없다). */
      /* ★★[DECL_ENGINE_1205 J-1129-201 · 1-0 12/05 10:07 · 10:09(6-0 큐 꼴 확정) · 10:10] «나레이션으로»(S.declHow 'narr' · 스위치 ME_DECL_NAR.ON 켜짐)면
           사람 판 여는 말(136 · 호칭 판)과 낭독(live)을 걷고 고른 안 한 파일만 튼다 → 마무리 57(박수) 그대로.
           큐 = slug 'narr-declare-pick'(고정 · 이름판 dn 열쇠가 이 슬러그에 물린다) · c.src = assets/audio/declare/narr-{안}.mp3(나레이션 폴더 밖이라 src 직접 · c.file 없음 · 콘솔 · 예식 팩이 c.src 를 먼저 본다)
           안 = S.declPick 이 A · B · D · E · F 중 하나면 그것 · 아니면(빈 값 · 옛 'C') 'A'([DECL_FIVE_1204] · [DECL_DEF_A_1204]) · 글 = 이름 없는 판(소리와 같은 글).
           자리로 이음말(255 · 283 ~ 286)은 아래 이음 두 곳에서 뺀다(읽은 분이 없다). 스위치가 꺼져 있으면 지금 사람 판 그대로. */
      if (declNarr(S)) {
        var N = dnNar(), pk = (N.ORDER || []).indexOf(S.declPick) > -1 ? S.declPick : 'A', P = N.PICKS[pk] || {};
        var nc = cue({ k: 'declare', blockN: '성혼 선언', slug: 'narr-declare-pick', name: '성혼 선언 · 나레이션(' + (P.nm || pk) + ')',
          text: N.textOf(pk, {}), est: P.sec || 0, pick: '나레이션 · ' + pk + ' ' + (P.nm || ''), duck: PARAM.duckOff,   /* [BGM_FIX_1030] 선언은 음악 없이 — 사람 판과 같다 */
          note: '나레이션 성혼 선언(고른 안 한 파일) · 이름판이 확인됐으면 콘솔이 그 파일로' });
        nc.file = ''; nc.no = ''; nc.src = (N.AUDIO_DIR ? '/' + N.AUDIO_DIR : '/assets/audio/declare/') + 'narr-' + pk + '.mp3'; nc.declPick = pk;
        return [nc, cue({
          k: 'declare', blockN: '성혼 선언', slug: 'narr-declare-family-out', name: '성혼 선언 마무리',
          text: D.NARR.declareFamilyOut, duck: PARAM.duckOff,
          live: (function () { var a = applause('하객 박수 · 두 사람이 부부가 되었다', PARAM.declare.applauseMs / 1000); a.upMs = PARAM.declare.toLetterMs; return a; })()
        })];
      }
      var w = O.declBy(S);
      var who = w || '선언하실 분';
      var slug = 'narr-declare-in-friend';
      return [cue({
        k: 'declare', blockN: '성혼 선언', slug: slug, name: '성혼 선언 시작',
        text: EXTRA[slug], pick: '읽는 분 · ' + (w || '아직 안 정함'), duck: PARAM.duckOff,   /* ★[BGM_FIX_1030] 선언은 음악 없이 — 여는 말 · 낭독 · 맺는 말까지 −90(반지 뒤 정적을 잇는다) · 박수(GO 앞 사람 순간)와 함께 피아노가 1.5초에 −8 */   // 화촉 «서는 분 · 양가 어머님»과 같은 꼴 — 대본 «나레이션(읽는 분 · 신랑 아버님)»이 «나레이션이 낭독»으로 읽히지 않게
        note: '선언문은 나레이션이 대신 읽지 않는다 · 막히면 디렉터가 큰 글씨 카드의 다음 줄을 짚어 드림'   /* ★[NOTE_NO_DASH_1219 6-0 12/18 · 0-D] 콘솔 디렉터 메모 줄표(—) → « · » · 같은 꼴 note 7곳 함께(COURSE_WIDE) */,
        live: { t: '선언하실 분이 큰 글씨 선언문 낭독 (디렉터가 마이크 · 카드 전달)', tv: who + (O.declParent && O.declParent(S) ? '께서' : O.josaOf(who, '이', '가')) + ' 큰 글씨 선언문 낭독 (디렉터가 마이크 · 카드 전달)', who: who,   /* [DECL_TITLE_1031] 부모님은 «께서» */
          est: 45, self: true, doing: 'say', duck: PARAM.duckOff, fallback: '말이 막히면 디렉터가 큰 글씨 카드의 다음 줄을 짚어 드림 · 나레이션은 선언문을 대신 읽지 않음' }
      }), cue({
        k: 'declare', blockN: '성혼 선언', slug: 'narr-declare-family-out', name: '성혼 선언 마무리',
        text: D.NARR.declareFamilyOut, duck: PARAM.duckOff,
        live: (function () { var a = applause('하객 박수 · 두 사람이 부부가 되었다', PARAM.declare.applauseMs / 1000); a.upMs = PARAM.declare.toLetterMs; return a; })()   // [BGM_FIX_1030] 박수와 함께 −8 로 1.5초   // [CLAP_GO] «큰 박수로 축복해 주시면 감사하겠습니다» 뒤
      })];
    },

    valley: function (S) {
      if (S.valley !== 'wine' && S.valley !== 'cake') return [];
      var wine = S.valley === 'wine';
      return [cue({
        k: 'valley', blockN: wine ? '와인 세리머니' : '케이크 커팅',
        slug: wine ? 'narr-valley-wine' : 'narr-valley-cake', name: wine ? '와인 세리머니' : '케이크 커팅',
        text: wine ? D.NARR.valleyWine : D.NARR.valleyCake, duck: -12, pick: wine ? '와인' : '케이크',
        live: { t: wine ? '두 잔을 하나에 붓고 한 모금' : '함께 나이프 잡고 커팅 · 포즈', est: 30, self: true, doing: 'move' }
      }), cue({
        k: 'valley', blockN: wine ? '와인 세리머니' : '케이크 커팅',
        slug: 'narr-valley-out', name: (wine ? '와인 세리머니' : '케이크 커팅') + ' 마무리',
        text: D.NARR.valleyOut, duck: -12
      })];
    },

    song: function (S) {
      /* ★★[SONG_BACK_1011 2026-10-11 사장님 «축가 만들자» → 순간 따로 · 노래만 · MR 반주] 새 코스 축가 — 여는 말(19) → 노래(사람 순간) → 맺는 말(210) → 다음 순간은 디렉터 GO.
         ★맺는 말(55 «따뜻한 박수 부탁드립니다» · 우리 글)은 싣지 않는다([CLAP_FEW]).
         ★[SONG_END_1018 인스타 섹션 검토 10] 맺는 말은 자료 글로 되살렸다 — 210 narr-song-end(자료 TT 52 끝 문장 · 누가 불러도 참) · 박수를 청하니 박수 구간 뒤 다음 순간은 디렉터 GO([CLAP_GO]).
         ★pick 을 두지 않는다 — 고를 판이 없고, ② 이름표는 «…시작» 이름으로 «여는 말 → 시작할 때»가 된다(_lLabFix).
         ★live.t 는 장면 설명(ritual-story LIVE)의 열쇠다 — 한 글자만 바꿔도 그쪽을 같이 고친다(STORY_COVER). */
      if (D.COURSES[S.course] && D.COURSES[S.course].open) {
        var _sa = [cue({
          k: 'song', blockN: '축가', slug: 'narr-song', name: '축가 시작', text: D.NARR.song, duck: PARAM.duckSpeech, post: [{ music: 'to', v: PARAM.duckOff, ms: 1500 }],   /* ★[MEANING_R1_1102 8] 여는 말 −16 · 줄 끝 1.5초에 정적 · 정적 1초 뒤 MR(빌더 뜸 · 콘솔 live 는 음악 없음) */
          live: { t: S.songBy === 'self' ? '축가 한 곡 (두 분이 노래할 자리로 · MR 은 디렉터가 튼다)' : '축가 한 곡 (부르실 분이 앞으로 · MR 은 디렉터가 튼다)', est: 230,   /* ★[COMBO_171_1030 N2 덧붙임] «두 분이 직접»이면 콘솔 지문도 두 분 */ duck: PARAM.duckOff, self: true, doing: 'sing',
            note: '부르실 분이 짧게 인사하거나 곡을 소개하면 끝날 때까지 기다렸다가, 준비됐다는 눈짓에 MR 을 튼다 · BGM 은 완전히 끈다 · MR 은 두 분이 예식 사흘 전까지 보낸 파일 · 악기 연주는 받지 않는다',   // ★[SONG_HELLO_WAIT_1015 라운드 4] 고객 이야기(SONG_HELLO_1014 «짧게 인사나 곡 소개를 하셔도 되고, 준비되시면 반주가 시작돼요»)의 약속을 디렉터 메모에도 — 서자마자 MR 을 틀면 인사가 전주에 묻힌다(자료 U1 · V 3-1 큐 · 연출 «자기소개 시간 주기» · M 11)
            fallback: '부르시는 분이 멈춰도 MR 은 그대로 둔다 · MR 이 안 나오면 다시 튼다 · 그래도 안 되면 부르실 분께 반주 없이 부를지 묻는다' }   // ★[SONG_CALM_1014 라운드 3]목이 메거나 가사를 놓쳐도 반주는 끊지 않는다(자료 T1)
        }), cue({
          /* ★[SONG_BY_1018 인스타 섹션 검토 6판 63] 부르는 분(S.songBy) — «두 분이 직접»(self)만 TT 52 «우리 두 사람을 위해 …» · 그 밖(가족 · 친구 · 안 고름)은 «노래해 주신 분께 …»(자료 WW2) */
          k: 'song', blockN: '축가', slug: S.songBy === 'self' ? 'narr-song-end' : 'narr-song-end-friend', name: '축가 마무리', text: S.songBy === 'self' ? D.NARR.songEnd : D.NARR.songEndFriend, duck: PARAM.duckOff,   /* ★[BGM_TIMING_1101] 맺는 말 «… 박수 부탁드립니다»는 무음 그대로 · 박수(live)에서 1.5초에 −8 */
          hint: '마지막 음 · 잔향이 끝나면',   /* ★[COMBO_171_1030 검토 171 C03] 맺는 말이 «큰 박수 부탁드립니다»로 박수를 이끈다 — 박수가 잦아든 뒤 다시 청하지 않게 노래가 끝나는 순간에 */
          live: clapUp(applause('하객 박수 · 노래해 주신 분과 두 사람께', PARAM.declare.applauseMs / 1000))   // ★[SONG_END_1018 · CLAP_GO] 자료 글이 박수를 청한다 — 다음 순간은 디렉터 GO(박수가 여는 말에 묻히지 않게)
        })];
        /* ★[NARR_ROLE_1115 → ★ROLE_SHIP_1117] 옛 «19 뒤 [역할]께서 축가를 준비해 주셨습니다» 사슬은 걷었다 — 이제 19 자체를 역할 줄로 바꾸고(빌드 끝 · roleSwapOf) 그 뒤 1.25초 사슬 박수 한 줄
             가족 · 친구 = «큰 박수로 모시겠습니다.»(382) · 두 분 직접 = «뜨거운 응원의 박수 부탁드립니다.»(383) · 노래 · 정적(post) · 메모는 이 줄 뒤로 */
        var _rc2 = roleClapOf(roleSwapOf(S, 'narr-song'));
        if (_rc2 && EXTRA[_rc2]) { var _s0 = _sa[0], _sc = cue({ k: 'song', blockN: '축가', slug: _rc2, name: '축가 · 박수 청하기', text: EXTRA[_rc2], duck: _s0.duck, fire: 'chain', gapMs: 1250, post: _s0.post, live: _s0.live, note: _s0.note });
          _s0.live = null; _s0.post = []; _s0.note = ''; _sa.splice(1, 0, _sc); }
        return _sa;
      }
      return [cue({
        k: 'song', blockN: '축가', slug: 'narr-song', name: '축가 도입', text: D.NARR.song, duck: PARAM.duckMusic,
        pick: '가족·지인이 직접',   // ★[NO_INSTRUMENT_1116 2026-11-16 대표님 17:05 «악기 연주는 불가야»] 옛 초안 'live' 도 가족·지인(MR) · «어쿠스틱 라이브» 되살리지 말 것
        live: { t: '축가 1곡', est: 210, duck: PARAM.duckOff, self: true, doing: 'sing', note: 'BGM은 완전히 끈다' }
      }), cue({
        k: 'song', blockN: '축가', slug: 'narr-song-out', name: '축가 마무리',
        text: D.NARR.songOut, duck: PARAM.duckMusic
      })];
    },

    /* ★[FREE_SLOT] 자유 한 칸 — 두 분이 하고 싶은 것 하나가 들어오는 자리.
       ★무엇이 올지 모르므로 문안이 **지목하지 않는다**. "노래를"·"영상을" 이라 적는 순간
         다른 것을 넣은 예식에서 거짓말이 된다. 그게 이 두 줄이 이렇게 밋밋한 이유다.
       ★길이도 모른다 → est 는 넉넉히 잡고 끝은 사람이 낸다(앞에 live 가 있어 다음 큐가 자동 manual). */
    /* ★★[SPEECH_SONG_1115 2026-11-15 대표님] 식중 영상 = 따로 넣고 빼는 순간 — 소리 · 메모 · [재생 안 됨]은 옛 free 영상 갈래(58 → 129 → 영상) 그대로, 길이만 S.midLen · 큐 열쇠 midvid.
         자리 = 축사 · 축가 뒤 · 편지 앞(ORDER) · 이음매 새 녹음 0(축사 246 · 축가 250 박수 → 58 · 영상 → 편지 28 · 닫는 인사 108 · 2026-11-15 엔진으로 잼) */
    midvid: function (S, seq) {
      var S2 = {}; for (var _k in S) S2[_k] = S[_k]; S2.freeWhat = 'video'; S2.freeLen = O.chipOf('midLen', S);
      var cs = (BUILD.free(S2, seq) || []).map(function (c) { if (c.k === 'free') c.k = 'midvid'; return c; });
      /* ★★[NARR_ROLE_1115 2026-11-15 대본 · 릴스 방 교통정리 2차] 58 + 129 대신 353 «두 사람이 준비한 영상 한 편, 함께 보시겠습니다.» → 영상 → 355 «영상을 준비한 두 사람에게 따뜻한 박수 부탁드립니다.»(새 녹음 0 · 대표님 11/14 FINAL2 승인 소리) ·
           S.midTone story = 352 → 355 · thanks = 351 → 354 · ★부딪힘: 351 · 354 바로 뒤가 «부모님께» 편지(27 «신랑 신부가 부모님께 꼭 전하고 싶은 말이 있다고 합니다»)면 같은 말이 두 번 → 353 · 355 */
      var tone = O.midToneOf ? O.midToneOf(S) : 'plain',   /* [SPEECH_SONG_1115] 고르는 칩은 아직 없다(대본 결정 4) — 화면이 값을 만들기 전까지 주소에 싣지 않는다 */ bi = seq ? seq.indexOf('midvid') : -1, nx = bi > -1 ? seq[bi + 1] : '';
      if (tone === 'thanks' && nx === 'letter' && S.letter === 'parent') tone = 'plain';
      var pr = O.MID_TONE ? O.MID_TONE[tone] : null; if (!pr || !EXTRA[pr[0]] || !EXTRA[pr[1]] || !cs.length) return cs;
      var keep = cs.filter(function (c) { return c.live; })[0] || cs[0], ln = O.chipOf('midLen', S);
      var cIn = cue({ k: 'midvid', blockN: '식중 영상', slug: pr[0], name: '식중 영상 시작 · ' + ln + '분', text: EXTRA[pr[0]], duck: cs[0].duck, pick: (cs[0].pick ? '식중 영상 · ' + ln + '분' : cs[0].pick),   /* [SPEECH_SONG_1115] 콘솔 칩이 «축사 · n분»으로 뜨지 않게 */ live: keep.live, rescue: keep.rescue, note: keep.note });
      var cOut = cue({ k: 'midvid', blockN: '식중 영상', slug: pr[1], name: '식중 영상 마무리', text: EXTRA[pr[1]], duck: PARAM.duckOff, hint: '영상이 끝나면',
        live: clapUp(applause('하객 박수 · 영상을 준비한 두 사람께', PARAM.declare.applauseMs / 1000)) });
      return [cIn, cOut];
    },
    free: function (S, seq) {
      /* ★★[FREE_WHAT 2026-09-25 코워크 4-4] 새 코스는 무엇을 · 길이를 안다 — 여는 말이 그것을 지목해도 거짓말이 안 된다.
         (옛 판이 «지목하지 않았던» 까닭은 무엇이 올지 몰라서였다 · 옛 코스는 아래 그대로)
         ★재생이 안 되면 디렉터가 [재생 안 됨]을 누른다 — 한 줄 뒤 곧장 다음 순간으로(맺는 말은 건너뛴다 · FREE_RESCUE). */
      if (D.COURSES[S.course].open) {
        var fk = O.FREE_KIND[{ stage: 'speech', dance: 'speech', show: 'speech' }[S.freeWhat] || S.freeWhat] || 'video', len = +S.freeLen || 3;   // ★[NO_SHOW_1116] 옛 무대 값은 norm 을 거치지 않은 빌드에서도 축사로(영상으로 떨어지지 않게)   // norm 이 값을 이미 맞춰 둔다(FREE_WHAT)
        var nm = O.chipLabel('free', S);
        var play = (fk === 'video');   // 파일을 트는 판만 «재생 안 됨»이 있다 · [NO_SHOW_1116] 무대 갈래 걷음
        var LT = { video: '준비한 영상 상영 (영상은 디렉터가 튼다)',   /* ★[NO_SHOW_1116] 무대 지문(stage) 걷음 — 옛 무대 초안은 norm(midMigrate)이 축사로 */ etc: '두 분이 준비한 것 (디렉터는 필요한 것만 건넨다)',   // [FREE_ETC] 기타 = 옛 «자유 한 칸» 지문(장면 설명 열쇠 그대로)
          gift: '준비한 선물 건네기 (건넬 분이 앞으로 · 디렉터가 자리를 맞춘다)', speech: '준비한 축사 (디렉터가 마이크 전달 · 원고 큰 글씨 사본이 디렉터에게도 있다)' };
        var o = {
          k: 'free', blockN: fk === 'speech' ? '축사' : fk === 'video' ? '식중 영상' : '준비한 순서',   /* [NO_SHOW_1116] 블록 «축하 공연» 걷음 */ slug: fk === 'speech' ? 'narr-free-in-speech' : 'narr-free-in',   /* ★[FREE_IN_RR_1023 검토 151-1 3)] 영상 · 선물 · 기타 = 여는 말 하나(58 · RR 109) · 100 · 102 는 쉰다 */ name: (fk === 'speech' ? '축사 시작 · ' + len + '분' : fk === 'video' ? '식중 영상 시작 · ' + len + '분' : '준비한 순서 시작 · ' + nm),   /* [SHOW_PAIR_1116] */   /* ★[SPEECH_TILE_1012] 축사 칸(옛 준비한 순서) — 영상 · 선물 · 기타는 옛 초안에만 */   /* ★[FREE_ETC 2026-10-06] 기타는 무엇이 올지 모르는 판 — 지목하지 않는 옛 여는 말(58 · 녹음 있음) */
          text: fk === 'speech' ? EXTRA['narr-free-in-speech'] : D.NARR.freeIn, duck: fk === 'speech' ? PARAM.duckSpeech : PARAM.duckMusic, pick: nm,
          /* ★[MID17_CONSOLE 2026-11-07 MID17-10 당일 콘솔] 식중 영상 디렉터 메모 — 식전 영상 큐의 note(D-7 · 상영 중 배경음)와 같은 꼴 · 영상 사람 순간을 든 큐에 싣는다(아래 둘로 나눌 때 129 로 옮긴다).
               콘솔에 영상 파일 · 길이를 미리 여는 장치는 식전 영상에도 없다 — 새로 만들지 않고 이 한 줄로(상영본 자리 = 89_prevideo «개인코드_예식일_식중» 폴더 «미리보기…» · 식전 영상과 같다) · 불 낮추기는 식전 영상만(식중은 사장님 결정 전) */
          note: fk === 'video' ? '영상 링크는 D-7 까지 받는다(마이페이지 «식중 영상» 확정 기한과 같다 · 길이 ' + len + '분 · 상영본은 드라이브 «ME_식전영상» 안 «개인코드_예식일_식중» 폴더의 «미리보기…» 파일 · 식전 영상과 같다) · 소개 말이 끝나면 영상을 튼다 · 상영 중 배경음은 끈다' : '',   /* ★[BGM_TIMING_1101] 축사 여는 말(약 10초 긴 안내 · -ex 판 포함) −8 → −16 · 축가 여는 말(짧다)은 −8 그대로 */
          rescue: play ? { slug: '', name: '재생 안 됨 · 사진 시간으로 미룸', text: '' } /* ★[FREE_FAIL_VOICE_OFF_1023 검토 151-1 4)] 녹음 한 줄(105)은 쉰다 — 안 나온 순간은 디렉터가 말로 알린다(자료 대본에 없는 글) · 단추는 남아 미룬 순서를 사진 시간에 적는다 */ : null,
          /* live.t 는 장면 설명(ritual-story LIVE)의 열쇠라 갈래마다 **고정 문장**이다 — 무엇을 · 길이는 pick · est 가 나른다. */
          live: { t: LT[fk], est: fk === 'speech' ? 60 * len + 20 : 60 * len + 8,   /* ★[EST_TRUE_1031] 축사 +6 → +20(축사하는 분이 자리에서 나와 마이크를 받는 판 · 본식 합 TIME free 걸음 12 → 26) */ duck: (fk === 'speech' && bgmBed(S, 'S5')) ? PARAM.duckRead : fk === 'gift' ? -12 : PARAM.duckOff, self: true,   /* ★[MEANING_R1_1102 6] 선물 전달 = 이동 · 전달을 받쳐 −12 · 영상 · 무대는 정적 그대로 */   /* [BGM_INFO_1023] 축사 «음악과 함께» = 낭독 아래 −20 · 아니면 무음 그대로 */
            doing: fk === 'video' ? 'watch' : fk === 'speech' ? 'say' : 'move',
            fallback: play ? '영상 · 음원이 안 나오면 [재생 안 됨] · 디렉터가 «사진 시간에 함께 보겠습니다» 한 줄로 알리고 곧장 다음 순간으로'
              : fk === 'speech' ? len + '분을 넘기면 디렉터가 곁으로 가 마무리를 청한다' : '' }   // ★[SPEECH_FB_LEN_R7_1016 라운드 7] 늘 «3분»이던 것을 고른 길이로(큐 이름 · 진행 막대 · 고객 안심 «정해 두신 시간»과 같은 값) · ritual-story fbSrc 는 기본 3분 판
        };
        /* ★★[MID17_ENGINE 2026-11-07 사장님 결정 · 식중 영상 · 새 녹음 0] 영상 갈래 = 58 여는 말 → 129 «한 장면씩 … 영상 함께 감상하시겠습니다.»(식전 영상 소개 예시 3 녹음을 그대로) → 영상(사람 순간 · [재생 안 됨]도 이 큐).
             58 → 129 는 한 소개라 사슬 1.25초([CHAIN_GAP_1014] 원고 «사슬 1.25초» · 말끝 → 말머리 · 콘솔 · 미리 듣기가 파일 앞뒤 무음을 뺀다) · 크기는 58 과 같다.
             같은 날 식전 영상 소개로 129 가 나가면(스튜디오 나레이션 판 · pvEx 예시 3) 58 하나만 — 같은 말 두 번 금지 · 130(시선 명령 [B2_GEUL_01]) · 261(식전 영상 받는 말)은 쓰지 않는다 · 축사 · 선물 · 기타는 종전 그대로 */
        /* ★[ROLE_SHIP_1117] 축사 여는 말을 역할 줄로 바꾸는 날 — 1.25초 사슬 «따뜻한 박수로 맞이해 주시기 바랍니다.»(381) · 축사(사람 순간) · 메모는 이 줄 뒤로 */
        var _rc = fk === 'speech' ? roleClapOf(roleSwapOf(S, 'narr-free-in-speech')) : '';
        if (_rc && EXTRA[_rc]) { var _oc = { k: 'free', blockN: o.blockN, slug: _rc, name: '축사 · 박수 청하기', text: EXTRA[_rc], duck: o.duck, fire: 'chain', gapMs: 1250, live: o.live, note: o.note }; o.live = null; o.note = ''; return [cue(o), cue(_oc)]; }
        if (fk !== 'video' || (seq && seq.indexOf('prevideo') > -1 && pvSlugOf(S) === 'narr-prevideo-in-ex3')) return [cue(o)];
        var o2 = { k: 'free', blockN: o.blockN, slug: 'narr-prevideo-in-ex3', name: '식중 영상 소개', text: EXTRA['narr-prevideo-in-ex3'], duck: o.duck, fire: 'chain', gapMs: 1250, rescue: o.rescue, live: o.live, note: o.note };   // [MID17_CONSOLE] 메모는 영상 사람 순간과 함께 129 로
        o.rescue = null; o.live = null; o.note = '';
        return [cue(o), cue(o2)];
        /* ★[CLAP_FEW 2026-09-26 사장님 · 코워크 회신5 3-1] 104 narr-free-out-clap(«따뜻한 박수 부탁드립니다»)은 흐름에서 뺐다.
           클립 · 번호 · EXTRA 는 둔다(되살리려면 박수 자리 셋이 넷이 된다 — 사장님 결정이 먼저). 다음 큐는 앞 live 로 GO. */
      }
      return [cue({
        k: 'free', blockN: '자유 한 칸', slug: 'narr-free-in', name: '자유 한 칸 시작',
        text: D.NARR.freeIn, duck: PARAM.duckMusic, pick: '두 분이 정한 순서',
        live: { t: '두 분이 준비한 것 (디렉터는 필요한 것만 건넨다)', est: 120, showT: '두 분이 정한 만큼', duck: PARAM.duckOff,   /* [EST_TRUE_1031] 숫자 대신 글 · 본식 합은 120 임시값 그대로 */ self: true, doing: 'move', note: '무엇이 올지 모른다 · 음악·마이크·화면 필요 여부를 예식 전에 미리 물어 둔다(별도 리허설은 없다 [NO_REHEARSAL_1013])' }
      }), cue({
        k: 'free', blockN: '자유 한 칸', slug: 'narr-free-out', name: '자유 한 칸 마무리',
        text: D.NARR.freeOut, duck: PARAM.duckMusic
      })];
    },

    /* ★[TOAST_SCENE 2026-08-09] 한 덩어리 → **박자가 있는 장면**으로.
       옛 판은 문안 하나 + 45초짜리 사람 구간 하나 + 마무리였다. 그 45초 안에서
       잔을 집고 · 선창을 듣고 · 답하고 · 케이크를 자르고 · 포즈까지 다 일어나야 했다.
       한 덩어리라 큐 화면도 "그냥 기다려라"밖에 못 말했다.
       이제 데이터가 박자를 들고 있고(nar / nar2 · est / est2) 엔진은 그대로 편다:
         [문안] → [사람 구간] → (둘 다면) [문안2] → [사람 구간2] → [마무리]
       마무리 문안도 모드에서 고른다 — 케이크만 골랐는데 잔 이야기가 나가던 자리를 막는다. */
    /* ★★[CAKE_TOAST_SPLIT 2026-09-27] 새 코스는 케이크(cake) · 축배(toast) 두 순간이다 — 아래 _toastAll 이 만든 한 줄을 그대로 나눠 담는다.
       케이크 몫: 케이크 커팅 줄(+ 케이크만이면 여는 말 · 케이크 마무리) · 축배 몫: 여는 말(둘 다면 여기로 옮김) · 잔 안내 · 선창 · 마무리.
       (옛 기록) 둘 다 담은 날 «축사는 따로 두지 않았습니다»는 케이크 앞이 아니라 잔 안내 앞이었다 — 10/12 새 코스에서 그 줄을 뺐다([TOAST_NONE_OFF_1012] 아래).
       옛 코스는 _toastAll 그대로(한 덩어리 · 소리 같음). */
    cake: function (S) {
      if (!D.COURSES[S.course] || !D.COURSES[S.course].open) return [];
      var all = BUILD._toastAll(S);
      return all.filter(function (c) { return /^toast-(both|cake)$|^narr-cake-out$/.test(c.slug); })   // [TOAST_NONE_OFF_1012] 케이크만인 날 87 을 케이크 몫으로 옮기던 갈래는 걷었다(새 코스는 87 이 없다)
        .map(function (c) { c.k = 'cake'; c.blockN = '케이크 커팅'; return c; });
    },
    toast: function (S) {
      if (!D.COURSES[S.course] || !D.COURSES[S.course].open) return BUILD._toastAll(S);
      if (!O.onOf(S, 'toast')) return [];
      /* ★[TOAST_40_OPEN_1013 2026-10-13 닫는 순간 줄 검토 · 자료 AA] 새 코스 축배는 판(케이크를 함께 담았나)과 상관없이 40 축배 판 글로 간다.
         축배가 닫는 인사 뒤로 옮긴 뒤([TOAST_LAST_1013]) 케이크와 축배 사이에 닫는 인사가 들어가, 옛 초안(케이크 + 축배)의
         76 «두 사람에게 잔이 가는 동안»(나이프를 걷고 잔을 쥐여 드리는 사이를 덮던 줄)이 닫는 인사 뒤에 나갔다.
         케이크 몫(42)은 위 BUILD.cake 가 S 그대로 만든다 · 옛 코스는 _toastAll 그대로. 76 으로 되돌리지 말 것. */
      var T = {}; for (var _k in S) T[_k] = S[_k];
      T.toast = 'toast';
      return BUILD._toastAll(T).map(function (c) { c.blockN = '축배';
        if (c.slug === 'toast-toast') { c.name = '축배 시작'; c.pick = ''; c.duck = PARAM.duckSpeech; if (c.live) c.live.duck = PARAM.duckSpeech; }   /* ★[BGM_TIMING_1101] 여는 말 · «위하여» 차례 −8 → −16(잔 나누는 이음말 b13 −8 · «위하여» 뒤 M7 0 dB 는 그대로) */   /* [TOAST_40_OPEN_1013] 케이크가 없는데 «축배 · 케이크» · 고를 판이 없는데 «여기는 고를 수 있어요 · 축배»(CAKE_OFF_1013 · 축배 칩 없음) */
        return c; });
    },
    _toastAll: function (S) {
      var t = D.TOAST[S.toast] || D.TOAST.toast;
      /* ★★[TOAST_NONE 2026-09-20 사장님 확정 「첫째 안」] 축배 앞에서 «축사가 없는 것»을 한 줄로 닫는다.
         사장님 지시 *「친구부분멘트 아예 삭제」* 로 배역 15_toast(하객대표 7문장)를 폐지했다.
         ★왜 축배 «앞»인가 — 하객이 잔을 들기 전이 마지막으로 「축사는?」 하고 기다릴 수 있는 자리다.
           축배가 시작되면 그 물음은 이미 늦다.
         ★왜 갈래를 안 두고 «항상» 나가나 — 축사를 두지 않는 것이 이 예식의 **설계**이지
           그날의 사정이 아니다. 갈래로 두면 아무도 안 켜고, 그러면 없는 순서가 말없이 지나간다.
         ★되살릴 조건 — 하객 축사를 다시 받기로 «사장님이» 정하면, 그때 이 큐를 빼고
           15_toast 를 RETIRED 에서 꺼낸다. 문안을 고쳐서 될 일이 아니다. */
      /* ★[SPEECH_NO_NONE 코워크 추가 점검 P1-6 2026-09-26] 새 코스에서 «준비한 순서»를 축사로 담았으면 «축사는 따로 두지 않았습니다»가 거짓말이 된다 — 그날은 뺀다.
         → 2026-10-12 부터 새 코스는 늘 뺀다(아래 [TOAST_NONE_OFF_1012]) · 옛 코스는 위 TOAST_NONE 그대로. */
      /* ★★[TOAST_NONE_OFF_1012 2026-10-12 사장님 «빼기 (추천)»] 새 코스는 87 «축사는 따로 두지 않았습니다. 여기 계신 분들이, 이미 두 사람을 잘 아시니까요.»를 내지 않는다.
         ① 10/12 축사가 두 분이 고르는 순간이 됐다([SPEECH_TILE_1012]) — «축사가 없는 날»은 이 예식의 설계가 아니라 그날의 선택이다(위 TOAST_NONE 의 «설계»라는 전제가 바뀌었다).
         ② 실전 사회 대본 어디에도 «없는 순서»를 소리로 알리는 멘트는 없다(3단계 대본 검토 · 자료 23곳).
         ③ 뒷문장은 하객 마음을 짐작한다(G4 · 10/10 연결 멘트 원칙 «짐작 · 추정 빼기»).
         옛 코스(옛 초안)는 그대로 낸다 — 이미 짠 예식의 소리를 바꾸지 않는다. 새 코스에 되살리지 말 것. */
      var _old = !D.COURSES[S.course].open;   // [TOAST_NONE_OFF_1012] 87 은 옛 코스만
      var seq = (_old ? [cue({
        k: 'toast', blockN: '축배', slug: 'narr-toast-none', name: '축사 없음 안내',
        text: EXTRA['narr-toast-none'], duck: -12,
        note: '★없는 순서를 말없이 건너뛰지 않는다 · 기다리던 하객이 「축사는?」 하고 남는다(옛 코스만 · 새 코스는 [TOAST_NONE_OFF_1012])'
      })] : []).concat([cue({
        k: 'toast', blockN: '축배', slug: 'toast-' + S.toast, name: '축배', text: t.nar,   // [CAKE_OLD_OFF_1017] 옛 코스 판도 케이크가 없다 — 블록 · 큐 이름 «축배»
        duck: PARAM.duckMusic, pick: t.d, note: t.note,
        live: { t: t.cue, est: t.est, duck: PARAM.duckMusic, cheer: { level: PARAM.toastLevel, upMs: PARAM.toastUpMs }, self: true, doing: t.doing, fallback: t.fallback || '' }   // [TOAST_COUPLE] 막힐 때 한 줄   /* ★★[BGM_CONSOLE2_1023 TOAST_GO] «위하여» 동안 음악은 낮게 그대로(대기) — 두 분 · 하객의 «위하여!»가 끝나면 디렉터 GO 로 0.6초에 축배 크기(toastLevel)로 오른다(콘솔 · 미리 듣기는 종전처럼 바로) */
      })]);
      /* ★★[TOAST_WINE 2026-09-25 사장님 결정 · 와인은 축배 안으로] 축배가 있는 판에만 «붓기»를 얹는다.
         둘 다 → 케이크 뒤 · 선창 앞 / 축배만 → 선창 앞. 케이크만은 잔이 없어 안 붙는다.
         ★옛 코스는 norm 이 wine='none' 으로 두어 소리가 지금과 같다. 폐지한 17·54(valley)는 되살리지 않았다. */
      var wine = (S.toast === 'cake') ? 'none' : (S.wine || 'none');
      var pour = [];
      /* 두 와인 → 붓는 말 한 줄 · 양가 → 양가 여는 말 한 줄(«두 분이 각자 고른» 문장은 양가 판과 맞지 않아 안 붙인다).
         붓는 동안(사람의 시간)은 그 한 줄이 안고 간다 — 뒤 선창은 붓기가 끝난 걸 보고 사람이 낸다. */
      if (wine === 'mix' || wine === 'family') pour.push(cue({
        k: 'toast', blockN: '축배', slug: 'toast-pour-' + wine,
        name: wine === 'mix' ? '축배 · 두 와인 붓기' : '축배 · 양가 와인 붓기',
        text: EXTRA['toast-pour-' + wine], duck: PARAM.duckMusic, pick: wine === 'mix' ? '두 와인을 한 잔에' : '양가가 한 병씩',
        live: { t: '두 분이 두 와인을 한 잔에 붓기', est: 25, duck: PARAM.duckMusic, self: true, doing: 'move' }   /* ★[MEANING_R1_1102 12] 붓는 동안 앞 곡 0 dB → −8 · 0 dB 는 «위하여» 뒤 축배 곡만 */
      }));
      if (pour.length && S.toast === 'toast') Array.prototype.splice.apply(seq, [seq.length - 1, 0].concat(pour));   // 축배만: 선창 앞 [SPEECH_NO_NONE] 안내 줄이 없어도 같은 자리
      if (pour.length && S.toast === 'both') Array.prototype.push.apply(seq, pour);                     // 둘 다: 케이크 뒤 · 선창 앞
      /* ★[TOAST_POUR_B 2026-09-25 코워크 P2 · 사장님 답] 와인을 붓는 날은 붓는 사이에 두 분 손에 이미 잔이 있다 —
         «두 사람에게 잔이 가는 동안»을 뺀 108 로 간다. 붓지 않는 날은 지금 줄(81) 그대로. */
      var pourB = pour.length && S.toast === 'both';
      if (t.nar2) seq.push(cue({
        k: 'toast', blockN: '축배', slug: pourB ? 'toast-both-pour-b' : 'toast-both-b', name: '축배 · 잔을 들고 선창',
        text: pourB ? EXTRA['toast-both-pour-b'] : t.nar2, duck: PARAM.duckMusic, hint: '두 분 손에 잔이 들어가고 «잔 됨» 신호가 오면', note: t.note2,
        live: { t: t.cue2, est: t.est2, duck: PARAM.duckMusic, cheer: { level: PARAM.toastLevel, upMs: PARAM.toastUpMs }, self: true, doing: 'say', fallback: t.fallback2 || '' }   // [BGM_CONSOLE2_1023 TOAST_GO]
      }));
      seq.push(cue({
        k: 'toast', blockN: '축배',
        slug: t.out === 'cakeOut' ? 'narr-cake-out' : 'narr-toast-out',
        name: t.out === 'cakeOut' ? '케이크 커팅 마무리' : '축배 마무리',
        text: D.NARR[t.out], duck: PARAM.duckMusic
      }));
      return seq;
    },

    letter: function (S) {
      var l = D.LETTER[S.letter] || D.LETTER.parent;
      /* ★[BGM_INFO_1023 2026-10-23 사장님 «최선인지 한 번 더 검토해 보고 제안대로 구현» · BGM 섹션] 두 분이 «음악과 함께»를 고른 날(S.bgm.S6 = 'bed')만
         낭독 아래 음악을 아주 작게(−20 · duckRead) 깔고, 마무리 뒤 «2초 정적» 없이 4초에 걸쳐 말 아래(−16)로 올린다 — 아니면 지금 그대로(무음 · 2초 정적 뒤 4초) ·
         장면 글(ritual-story LIVE)은 live.t 로 갈린다(VOW_HOW 와 같은 꼴) */
      var bed = bgmBed(S, 'S6'), dk = bed ? PARAM.duckRead : PARAM.duckOff;
      return [
        cue({
          k: 'letter', blockN: '편지 낭독', slug: 'letter-' + S.letter, name: '편지 낭독 시작', text: l.nar,
          duck: bed ? PARAM.duckSpeech : dk, pick: l.d,   /* ★[BGM_TIMING2_1101] «음악과 함께» 여는 말은 앞 곡(M4) −16 아래 · 낭독 차례(live)는 ★[ONE_FLOW_1106] 같은 본식 곡(M4)이 −20 으로 잇는다(옛 M4S6 곡 칸 없음) */
          note: bed ? '음악이 낭독 아래 아주 작게(−20) 깔린다 — 처음부터 낮춰 두어 더킹 홀드 버튼이 필요 없다(§3-A)' : '이 구간은 애초에 무음이라 더킹 홀드 버튼이 필요 없다(§3-A)',
          live: {
            t: bed ? '두 분이 직접 편지 낭독 (음악이 아주 작게)' : '두 분이 직접 편지 낭독', est: txSec(S, 'letter', 165), self: true, doing: 'say', peak: true,
            waitClipAt: PARAM.read.waitClipAt, handoffAt: PARAM.read.partnerHandoffAt, duck: dk,
            fallback: '멈추면 소리 없이 기다린다 · 30초 넘으면 편지를 배우자에게 건네 이어 읽기'
          }
        }),
        cue({
          k: 'letter', blockN: '편지 낭독', slug: 'narr-letter-end', name: '편지 낭독 마무리', text: D.NARR.letterEnd,
          duck: dk, hint: '낭독이 끝나고 (오열이 있으면 잦아들 때까지 기다린다)',
          post: bed ? [{ music: 'next', v: PARAM.duckSpeech, ms: PARAM.letter.musicUpMs, nextMs: 3000, xf: true }]   /* ★[BGM_TIMING2_1101] «음악과 함께» 편지 끝 — 정적 없이 다음 순간 곡으로 3초 겹침(M4 재등장 없음) · 다음 곡이 같거나 없으면 종전 */
            : [{ wait: PARAM.letter.postSilenceMs }, { music: 'next', v: PARAM.duckSpeech, ms: PARAM.letter.musicUpMs, nextMs: 3000 }]   /* ★[BGM_TIMING_1101] 다음 순간이 새 곡을 열면(부모님께 인사 M5 · 테이블 M8 등) 그 곡을 무음에서 3초에 · 편지 곡(M4)은 되살리지 않는다 · 같은 곡이거나 없으면 종전(4초에 −16) */
        })
      ];
    },

    tribute: function (S, seq) {
      /* ★[FLOWER_OFF_1013 2026-10-13 사장님 «부모님 인사에서 꽃 주는 건 빼자»] 새 코스는 꽃 없이 다가가 인사 · 포옹(O.TRIB_ACT · 큐 이름 · 현장 지문) —
         옛 코스는 고른 판(TRIBUTE.modes) 그대로 · 새 코스에 «꽃 헌정 · 꽃 전달» 되살리지 말 것 */
      var open = !!D.COURSES[S.course].open;
      var m = (open && O && O.TRIB_ACT) || D.TRIBUTE.modes[S.tribute] || D.TRIBUTE.modes.flower;
      /* ★★[GROOM_PARENT_OPEN_OFF 2026-09-26 사장님 · 코워크 회신5 3-3] 새 코스에서는 «신랑 어머님 한 마디»를 뺀다.
         GROOM_PARENT(9/12)는 옛 코스의 «덕담 = 신부 부모님»에 맞춘 자리였다 — 새 코스의 덕담은 양가 누구나 해서 그 까닭이 없다.
         게다가 «말 없이»를 골라도 콘솔이 디렉터에게 마이크를 드리라고 했고, ③ · 어른 안내 어디에도 이 말이 없어
         어머님이 준비 없이 마이크를 받으시게 됐다. ★더했던 est +25 도 되돌린다(95 → 70). ★옛 코스는 그대로. */
      var GP = ' → ★신랑 어머님 한 마디(디렉터가 마이크 전달 · 길어야 20초)';
      var mcue = m.cue.replace(GP, ''), base = 70;   // ★★[STEPMOM_RETIRE 2026-09-26 사장님] 옛 코스도 같게 — 원천(ritual-data TRIBUTE)에서 한 마디를 뺐고 est 도 70(GP 때문에 더했던 25초 되돌림)
      var out = [
        cue({
          k: 'tribute', blockN: '부모님 헌정', slug: 'tribute-in', name: open ? '부모님께 인사 시작' : '부모님 헌정 시작', text: D.TRIBUTE.nar,   /* ★[TRIB_PICK_CHIP_1013] 새 코스 이름은 카드 이름과 같게(«헌정»은 꽃을 건네던 때 말) · blockN 은 순서 흐름 열쇠라 그대로 */
          /* ★★[GROOM_PARENT 2026-09-12] est 70 → 95. 헌정 끝에 «신랑 어머님 한 마디»가 붙었다.
             신부 쪽 부모는 덕담에서 말하는데 신랑 쪽 부모는 받기만 하고 있었다(사장님 결정 ④).
             ★덕담을 하나 더 주지 «않았다» — 넷이 되면 정점이 쪼개진다(PEAK_ONE).
               받는 자리에서 짧게 답하면 희소해서 오히려 세다. 길어야 20초로 못박는다.
             ★예시 음성은 27_tribute-reply(배역) 이지만 당일 콘솔은 배역 클립을 재생하지 않는다 —
               그래서 «여기 live 지문»에 자리를 만들어야 실제 예식에서 그 순간이 생긴다. */
          pick: open ? (S.tributeSay !== 'none' ? '말로 인사' : '말없이') : m.d,   /* [TRIB_PICK_CHIP_1013] 새 코스 배지 «여기는 고를 수 있어요 · ○○»는 고르는 칩 이름만 — «인사와 포옹»은 고르는 칸이 아니다(GROOM_BOW_TIP · FLOWER_OFF_1013) */   // [TRIB_ONE_SAY] 한마디부터 1분쯤까지 · 시간 몫은 1분쯤씩(140)
          /* [OPEN_COURSE] 새 코스는 인사의 «말»을 고른다(한마디씩 · 400자씩 · 말 없이). 옛 코스는 지금 그대로 말 없이다. */
          live: (open && S.tributeSay !== 'none')
            ? { t: '두 분이 부모님께 인사말을 전한 뒤 · ' + mcue, est: base + (S.tributeSay === 'long' ? 140 : 35), self: true, doing: 'say', duck: PARAM.duckRead }   /* ★[BGM_TIMING_1101] 말하는 차례 −16 → −20(다른 말하는 차례와 같게 · 이동 · 인사 · 포옹 −12 · 앞뒤 안내 −16 은 그대로) */
            : { t: mcue, est: base, self: true, doing: 'move' }
        }),
        cue({
          k: 'tribute', blockN: '부모님 헌정', slug: 'tribute-out', name: open ? '부모님께 인사 마무리' : '부모님 헌정 마무리', text: D.TRIBUTE.end,   // [TRIB_PICK_CHIP_1013]
          hint: '포옹이 끝나면',   // ★[TRIB_END_CALL_1014] 이 줄이 두 분을 가운데로 부른다(10/18 부터 자료 PP 19 «… 뒤로 돌아 이번에는 가운데로 …» · R11_SRC_1018) — 돌아온 뒤가 아니라 포옹이 끝난 자리에서 GO
          /* ★[TRIB_BACK_1014] 두 분이 앞으로 돌아오는 사람 순간 — 없으면 다음 큐(닫는 인사 «… 하객 여러분께 인사!» · 옛 코스의 다음 순간)가 2초 사슬로 걷는 중에 나갔다.
             다음 큐는 디렉터 GO(«두 분이 앞에 나란히 서면») · 미리 듣기는 걷는다(consoleOnly) */
          live: { t: '두 분이 앞으로 돌아와 나란히 섬', est: 15, self: true, doing: 'move', duck: -12, consoleOnly: true, hintNext: '두 분이 앞에 나란히 서면', previewPost: [] }
        })
      ];
      /* ★[TRIBUTE_BRIDE_FIRST 2026-10-12 1단계 점검] 양가 중 어느 쪽 먼저 — 자료 G · P · Q(와 D 첫 판)가 모두 «신부 측 → 신랑 측»이다.
         고객 화면 글은 그대로 두고 디렉터 메모(콘솔)에만 둔다 · 집안 뜻이 다르면 그대로 따른다 */
      if (open) out[0].note = '보통 신부 부모님께 먼저, 이어서 신랑 부모님께(자료 G · P · Q) · 집안 뜻이 다르면 그대로';
      /* ★★[TRIB_NAME_1014 · TRIB_CALL_1014] 새 코스 — 이름 줄(141 · 성혼 선언 바로 뒤인 날은 짝 줄 142 · PAIR_DRAFT_V3 10/10 «추천대로») → 여는 말(38 · 1초 사슬 · 디렉터 GO 한 번) →
           두 분이 부모님 앞으로(말로 인사 날은 그 자리에서 말까지) → 구호 «신랑 신부, 인사!»(143 · 디렉터 GO) → 인사 · 포옹 → 맺는 말(39 · 포옹이 끝나면).
           구호는 자료 S 12 · G 12 · FF 2-1 · O — 꽃이 빠져(FLOWER_OFF_1013) «인사»가 이 순간의 동작이 됐다.
           신랑 큰절 판(BOW_GROOM 9/25 · 큰절 줄 tribute-bow-groom)은 10/06 걷혔다(GROOM_BOW_TIP · norm 이 늘 flower) — 큰절은 원하면 이 구호에 자연스럽게.
           ★옛 코스는 종전 그대로(38 하나가 다가가 인사 · 포옹까지) */
      if (open) {
        var ti = seq ? seq.indexOf('tribute') : -1, pairT = ti > 0 && seq[ti - 1] === 'declare';
        var sayT = S.tributeSay !== 'none', at = ' · 양가 부모님은 단상에서 가장 가까운 정면 열에 앉으신 채로';
        var act = { t: '두 분이 부모님께 인사', est: 30, self: true, doing: 'move' };   /* ★[EST_TRUE_1031] 15 → 30 — 양가 각각(신부 부모님 앞 → 신랑 부모님 앞) · 본식 합은 TIME.tribute 말 없는 시간 +15 */   // [TRIB_HUG_CALL_1018] 포옹은 다음 줄(256)이 청한다 · 합계 est 는 그대로(15 + 35 = base - 20)   // 양가 차례(신부 부모님께 먼저)는 38 의 디렉터 메모
        out[0].name = '부모님 앞으로'; out[0].fire = 'chain'; out[0].gapMs = 1000;   // [CHAIN_GAP_1014] 원고 «사이 1초»
        if (sayT && O.crossTribute && O.crossTribute(S)) out[0].note = (out[0].note ? out[0].note + ' · ' : '') + '받는 분: 서로의 부모님(신랑 → 장인 · 장모님 · 신부 → 시부모님 · 편지를 각자 부모님께 써서)';   /* ★[COMBO_171_1030 검토 171 C01] 당일 콘솔에 받는 분 */
        out[0].live = sayT ? { t: '두 분이 부모님 앞으로 가서 인사말을 전함' + at, est: 20 + (O.textSec && O.textSec(S, 'tribute') || (S.tributeSay === 'long' ? 140 : 35)), self: true, doing: 'say', duck: PARAM.duckRead /* ★[BGM_TIMING_1101] 고마운 말 차례 −16 → −20(다른 말하는 차례와 같게) */, fallback: '울컥해 말이 멈추면 기다린다 · 끝까지 못 하시면 디렉터가 보고 구호(145)로 넘긴다' }   // ★[TRIB_SAY_SAFE_1014 라운드 3] 자료 P «눈물이 가장 많이 나는 순서» · T1 «천천히 하셔도 괜찮습니다» — 구호는 디렉터 GO 라 끝까지 못 해도 넘어간다
          : { t: '두 분이 부모님 앞으로 걸어감' + at, est: 20, self: true, doing: 'move', duck: out[0].duck };
        out.unshift(cue({ k: 'tribute', blockN: '부모님 헌정', slug: pairT ? 'narr-tribute-pair' : 'narr-tribute-name', name: '부모님께 인사 시작',
          text: EXTRA[pairT ? 'narr-tribute-pair' : 'narr-tribute-name'], pick: out[0].pick }));
        out[1].pick = '';
        /* ★★[TRIBUTE_GO_1122 대표님 11/22 15:50 «E가 좋은 거 같은데» · 대본 TRIBUTE_GO_1122] 부모님께 인사 장면 «규칙 판» —
             ② 걸어가는 말 기본 소리 38(«… 이동하겠습니다.») → 236(«… 이동해 주시기 바랍니다.» · 자료 WW1 · 예시 «담백하게»와 같은 소리) — 두 분께 청하는 말이 맞다 ·
             예시 칩을 고르면 build 끝의 narExCue 가 덮는다(칩 3 · 4 는 그 칩 글 · 칩 5 · 6 은 걸어가는 말이 없어 이 기본) · 옛 코스는 38 그대로 ·
             ③ 쉼 — 이름 줄(141 · 짝 줄 142 · 칩 판도 같은 자리) 뒤 1.0 → 1.7초(말끝 → 말머리 · 시범 판 pilot_1122 n141e) · 248 뒤 1.2초는 아래 B12 자리 */
        out[1].ex = 'tribute-in-ex2'; out[1].no = noOf('tribute-in-ex2'); out[1].file = fileOf('tribute-in-ex2'); if (out[1].est === sylSec(out[1].text)) out[1].est = sylSec(EXTRA['tribute-in-ex2']); out[1].text = EXTRA['tribute-in-ex2'];
        out[1].gapMs = 1700;
        out.splice(2, 0, cue({ k: 'tribute', blockN: '부모님 헌정', slug: sayT ? 'tribute-call-say' : 'tribute-call', name: '인사 구호', text: EXTRA[sayT ? 'tribute-call-say' : 'tribute-call'], duck: -14.5,   /* ★[TRIB_SAY_145_1214] 멘트 밑 −14.5 · 인사하는 동작(live)은 −12 그대로 */ // ★[TRIB_CALL_SAY_1014] 말로 인사 날은 «그 마음을 담아,»로 두 분 말을 받아 구호(145)
          hint: sayT ? '인사말이 끝나면' : '두 분이 부모님 앞에 서면', live: Object.assign({ duck: -12 }, act) }));
        /* ★[TRIB_HUG_CALL_1018 검토 124] 구호 뒤 포옹을 소리로 청한다 — 그 전엔 콘솔만 «포옹이 끝나면»을 기다리고 아무도 포옹을 청하지 않아, 두 분은 서 있고 부모님은 앉아 계신 몇 초가 생겼다.
           디렉터 GO(인사를 마치고 두 분이 고개를 들면) · 다음 tribute-out 은 그대로 «포옹이 끝나면» */
        /* ★★[TRIB_NO_HUG_1030 검토 172] «인사만»(S.tribHug 'off')이면 포옹 줄(256) · 그 동작 대기 · 동작 안내를 건너뛰고 구호 뒤 바로 맺는 말(39) — 맺는 말은 «인사가 끝나면» 디렉터 GO */
        if (O.hugOff && O.hugOff(S)) out[out.length - 1].hint = '인사가 끝나면';
        else out.splice(3, 0, cue({ k: 'tribute', blockN: '부모님 헌정', slug: 'tribute-hug', name: '포옹 청하기', text: EXTRA['tribute-hug'], duck: -14.5, fire: 'manual',   /* ★[TRIB_SAY_145_1214] */
          hint: '인사를 마치고 두 분이 고개를 들면', live: { t: '양가 부모님이 두 분을 안아 주심(앉은 채로도 · 일어나셔도)', est: base - 35, self: true, doing: 'move', duck: -12 } }));
      }
      return out;
    },

    bless: function (S, seq) {
      if (S.bless !== 'on') return [];
      var famOpen = (S.course === 'family'), afterLetter = !famOpen;
      /* ★[BLESS_PREV 2026-09-25 코워크 회신3 3-3] 새 코스(open)는 famOpen 이 늘 거짓이라 늘 «편지 뒤» 갈래였다
         (큐 «편지 뒤라 한 톤 낮춰»). 그런데 새 차례에서 덕담은 늘 편지보다 앞이다. 판정을 «바로 앞 · 바로 뒤»로 바꾼다:
         바로 앞이 편지면 편지 뒤 갈래 · 바로 뒤가 서약이면 «서약의 문을 여는» 갈래 · 둘 다 아니면 가운데 문안(편지 뒤라는 말 없이).
         ★어느 문안을 쓸지(글 자체)는 사장님 대본 점검 몫 — 코드는 판정만 고쳤다. 옛 코스는 종전 그대로.
         ★[BLESS_AFTER_DECLARE 2026-10-12] 새 코스에서 덕담은 성혼 선언 바로 뒤라 늘 가운데 문안(narr-bless-mid)이다 — «서약의 문을 여는» 갈래는 옛 코스(가족)에만 남는다. */
      if (S.course === 'open' && seq) {
        var bi = seq.indexOf('bless'), prev = bi > 0 ? seq[bi - 1] : '', next = seq[bi + 1] || '';
        afterLetter = prev === 'letter'; famOpen = !afterLetter && next === 'vow';
      }
      var out = [
        cue({
          k: 'bless', blockN: '부모님 덕담',
          slug: famOpen ? 'narr-bless-open' : 'narr-bless-mid', name: '부모님 덕담 시작',
          text: famOpen ? D.NARR.blessOpenFamily : D.NARR.blessMid,
          pick: S.blessProxy ? '나레이션이 대독' : (famOpen ? '예식의 문을 여는 자리' : afterLetter ? '편지 뒤 자리' : ''),
          live: {
            t: S.blessProxy ? '나레이션이 미리 받은 말씀을 대독' : '부모님 말씀 (디렉터가 마이크 전달)',
            est: txSec(S, 'bless', 100), self: !S.blessProxy, doing: 'say', duck: S.blessProxy ? PARAM.duckSpeech : PARAM.duckRead,   // [BGM_FIX_1030] 부모님이 말씀하시는 자리 −20(대독은 나레이션 아래 −16)
            swellAt: PARAM.bless.swellAt,   /* ★[BGM_FIX_1030] 2:30 = 콘솔 알림 한 줄만 — 음악은 순간 끝까지 그 크기(울음 · 침묵 · 시간 때문에 올리지 않는다) · 옛 swellTo · swellMs(음악 부풀리기) 금지 */
            longThreshold: PARAM.bless.longThreshold,
            /* ★[BLESS_PER_SPEAKER 2026-10-14 사장님 «추천대로»] 음악 신호(2:30) · 길었을 때(3:00)는 «한 분 말씀»마다 잰다 — 카드 «한 분 1분쯤»대로
               네 분이 하시면 덕담 전체로는 넷째 분 중에 «길었을 때» 맺는 말로 바뀌었다. 콘솔이 다음 분께 마이크를 건넬 때 [다음 분]으로 시간을 새로 잰다.
               대독(나레이션이 읽는다)은 한 번에 흐르니 종전 그대로 */
            perSpeaker: !S.blessProxy,
            fallback: S.blessProxy ? '3:00 넘으면 디렉터가 한 문장으로 받아 끊는다 · 음악은 그대로'
              : '한 분 말씀이 2:30이면 콘솔에 알림 한 줄 · 음악은 그대로 · 3:00 넘으면 디렉터가 한 문장으로 받아 끊는다 · 다음 분께 마이크를 건네면 [다음 분]'
          }
        }),
        cue({
          k: 'bless', blockN: '부모님 덕담', slug: 'narr-bless-end', name: '부모님 덕담 마무리', text: D.NARR.blessEnd,
          hint: '말씀이 끝나면 · 또는 3분을 넘겨 끊기로 하면',   // [REVIEW16_1018 검토 125] fallback «한 문장으로 받아 끊는다»와 같은 낱말
          live: applause('하객 박수 · 말씀해 주신 부모님께', PARAM.declare.applauseMs / 1000),   // ★[R10_SRC_1018 · CLAP_GO] 받는 말(자료 U1 · 예시 3 OO)이 박수를 청한다 — 다음 줄은 디렉터 GO(박수가 여는 말에 묻히지 않게) · 성혼 선언 맺는 말과 같은 박수 몫
          // 3분을 넘겼으면 '끝난 뒤 하는 말'로는 헐겁다 — 끊고 들어온 자리를 덮는 문안으로 자동 교체.
          alt: {
            overSec: PARAM.bless.longThreshold, slug: 'narr-bless-end-long',
            name: '부모님 덕담 마무리 (길었을 때)', text: D.NARR.blessEndLong,
            why: '마지막 분 말씀이 3분을 넘겨 디렉터가 받아 끊었다'   // [BLESS_PER_SPEAKER] 콘솔이 [다음 분]마다 시간을 새로 잰다
          }
        })
      ];
      /* ★[BLESS_ORDER_1012 2026-10-12 2단계 점검] 양가가 다 말씀하시면 어느 쪽 먼저 — 자료 O «양가 모두 하면 순서 미리 합의(보통 신랑 측 → 신부 측)» · D «덕담자 순서 확인».
         새 코스의 덕담은 양가 누구나 한다(GROOM_PARENT_OPEN_OFF) · 부모님께 인사(TRIBUTE_BRIDE_FIRST · 신부 측 먼저)와 차례가 반대라 같은 자리(디렉터 메모 · 콘솔)에 둔다.
         고객 화면 글은 그대로 · 집안 뜻이 다르면 그대로 따른다 · 옛 코스는 그대로 */
      if (D.COURSES[S.course].open) out[0].note = '양가 모두 말씀하시면 보통 신랑 측 먼저, 이어서 신부 측(자료 O) · 집안 뜻이 다르면 그대로';
      /* ★[NARR_ROLE_1115] 말씀하실 분을 둘 이상 고른 날 — 23(또는 고른 여는 말) 뒤 «먼저, [첫 분]의 따뜻한 덕담 말씀 듣겠습니다.»(U1 180) 사슬 1.25초 · 말씀(사람 순간)은 이 줄 뒤로 · 한 분이면 build 끝에서 23 을 역할 한 줄로 */
      var _bw = (D.COURSES[S.course].open && !S.blessProxy && O.blessWhoOf) ? O.blessWhoOf(S) : [];
      if (_bw.length >= 2 && EXTRA['bless-first-' + _bw[0]]) {
        var _b0 = out[0], _bc = cue({ k: 'bless', blockN: '부모님 덕담', slug: 'bless-first-' + _bw[0], name: '부모님 덕담 · 첫 분(' + O.whoLabel(O.BLESS_WHO, _bw[0]) + ')', text: EXTRA['bless-first-' + _bw[0]], duck: _b0.duck, fire: 'chain', gapMs: 1250, live: _b0.live,
          note: '말씀 차례: ' + _bw.map(function (x) { return O.whoLabel(O.BLESS_WHO, x); }).join(' → ') + ' · 다음 분께 마이크를 건네면 [다음 분]' });
        _b0.live = null; out.splice(1, 0, _bc);
      }
      return out;
    }
  };

  /* ★★[ROLE_SHIP_1117 2026-11-17 대표님 «골랐어» · 대본 엔진 규칙 ② ~ ④] 축사 · 축가 여는 말 바꾸기 — 한 곳에서 정한다(빌드 끝 바꾸기 · 뒤 붙임 사슬이 같은 답을 본다)
       축사(103) = 고른 날 «[역할]께서 진심 어린 축사를 준비해 주셨습니다.»(366 ~ 370) · 안 고름 · «그 밖의 분» = 379 «신랑 신부가 부탁드린 분께서 …»
       축가 가족 · 친구(19) = 고른 날 371 ~ 375 · 안 고름 · 그 밖 = 380 «두 사람의 앞날을 축복하는 축가입니다.» · 두 분 직접 = 376 ~ 378(신랑 · 신부 · 둘이 함께를 고른 날)
       ★다른 예시(여는 말 칩)를 고른 날 — «누가»를 고르면 역할 줄이 이긴다(더 구체적) · 안 고르면 고른 예시 그대로(바꾸지 않고 박수 한 줄도 붙이지 않는다) · 옛 코스는 그대로 */
  function roleSwapOf(S, slug) {
    if (!(S && D.COURSES[S.course] && D.COURSES[S.course].open)) return '';
    var ex = (O.narExCue && O.narExCue(S, slug)) || ''; if (ex && !(SLUG[ex] && EXTRA[ex])) ex = '';
    var s4 = '', w = '';
    if (slug === 'narr-free-in-speech') { w = O.speechWhoOf ? O.speechWhoOf(S) : ''; s4 = w ? 'speech-' + w : (ex ? '' : 'speech-none'); }
    else if (slug === 'narr-song') {
      if (S.songBy === 'self') { w = O.songSelfOf ? O.songSelfOf(S) : ''; s4 = w ? 'song-self-' + w : ''; }
      else { w = O.songWhoOf ? O.songWhoOf(S) : ''; s4 = w ? 'song-who-' + w : (ex ? '' : 'song-none'); } }
    return (s4 && SLUG[s4] && EXTRA[s4]) ? s4 : '';
  }
  /* 바꾼 여는 말 뒤 1.25초 사슬 박수 한 줄(릴스 방 ROLE_FOLLOW_1117 · 대표님 A1 · B1 · C1) — 축사 381 · 축가 382 · 두 분 직접 383 */
  function roleClapOf(s4) { return !s4 ? '' : /^speech-/.test(s4) ? 'clap-speech' : /^song-self-/.test(s4) ? 'clap-self' : 'clap-song'; }

  /* ★★[MC_HOST_ENGINE_1205 J-1205-03 · 1-0 15:48 · 16:26 · 6-0 과 맞춘 셋 · 대표님 13:18 «추천대로» 방송 목록 · docs operations/narration/사회자_대본_1205.md]
       지인 사회자 날(S.mc 가 «지인» · «개인 섭외» · «지인 사회자» = admin admMcLabel 과 같은 말 · 사회자 이름 칸 = S.mcName) 당일 콘솔만(새 코스) —
       방송 유지 = 입장 때 390(297 문장 1 뺀 판) + 264 사진 올리기 · 10분 전 안내(309 · 346 ~ 348 · 두 분 목소리 판이면 그 소리) · 촬영 뒤 안내(324 · 317 · after-photo 판).
       그 밖의 소리 줄은 «사회자 읽음» 사람 구간 — 소리 없는 동작 큐(act · actId 'mc-read')에 글 그대로 · 사회자가 읽는 동안 음악은 그 줄 크기 그대로 · 다 읽으면 디렉터 GO.
       그 줄 뒤에 붙던 음향(post · 박수 · 영상 · 정적)과 사람 구간(live)은 GO 뒤 따로 한 큐(actId 'mc-after')로 — 사회자 말과 박수 효과음이 겹치지 않는다.
       287(마무리)도 빼지 않고 사회자 읽음 → 단체 사진(동작 큐) → 324(식사 없으면 317) 디렉터 GO · 콘솔 새 규칙 없음(act 는 END_FLOW_1030 그대로) · 미리 듣기 · 옛 코스는 그대로 */
  var MC_HOST = { '지인': 1, '개인 섭외': 1, '지인 사회자': 1 };
  function mcHost(S) { return !!(S && MC_HOST[String(S.mc || '').trim()]); }
  function mcKeep(c) { var s = c.slug || '';
    return c.k === 'guest' && c.atMin === -10 || s === 'narr-photo-upload' || s === 'guest-w-arrival-host' || /^after-photo/.test(s); }
  function mcAfterName(c) { var L = c.live, P = c.post || [];
    if (L) return L.applause ? '박수' : /영상/.test(L.t || '') && /상영/.test(L.t || '') ? '영상 틀기' : c.name;
    if (P.some(function (x) { return x.music === 'next'; })) return '음악 바뀜';
    var m = P.filter(function (x) { return x.music === 'to'; })[0];
    return m && m.v <= -60 ? '정적' : m ? '음악 올림' : c.name; }
  function mcHostCues(cues, S) {
    var out = [], who = '사회자' + (S.mcName ? ' ' + String(S.mcName).trim() + ' 님이' : '가'), arr = false;
    var recSec = function (c) { var f = String(c.file || '').replace(/\.mp3$/, ''); return REC_SEC[f] != null ? REC_SEC[f] : (c.est || sylSec(c.text)); };
    cues.forEach(function (c) {
      /* 입장 때 첫 하객 맞이(298 · 297 · 두 분 목소리 판) = 390 혼자 · 2분 반복(298 과 같은 repeatMs) — 1-0 16:47 ② «390 → 264 사슬 풀기» */
      if (!arr && c.k === 'guest' && c.atMin == null) { arr = true;
        var h = cue({ k: 'guest', blockN: c.blockN, slug: 'guest-w-arrival-host', name: c.name, text: EXTRA['guest-w-arrival-host'], duck: c.duck, fire: c.fire || 'manual', hint: c.hint, repeatMs: c.repeatMs || PARAM.guestRepeatMs,
          note: '2분마다 다시 · 10분 전 안내가 시작되면 멈춰요' });   /* 진행자 화면에 보이는 말 — 슬러그 · 표식은 주석에만(6-0 17:13 [MC_NOTE_PLAIN_1205]) · 입장 때 안내(«미리 준비한 목소리로 안내» 문장 뺀 판) */
        h.est = recSec(h); h.mcKeep = 1; out.push(h); return; }
      /* 264 사진 올리기 = 10분 전 안내(309 · 346 ~ 348) 바로 뒤 사슬로 한 번 — 1-0 16:47 ② */
      if (c.k === 'guest' && c.atMin === -10 && (c.file || c.src)) { c.mcKeep = 1; out.push(c);
        var u = cue({ k: 'guest', blockN: c.blockN, slug: 'narr-photo-upload', name: '사진 올리기 안내', text: EXTRA['narr-photo-upload'], duck: c.duck, fire: 'chain',
          note: '10분 전 안내 바로 뒤 한 번' });   /* [MC_NOTE_PLAIN_1205] */
        u.est = recSec(u); u.mcKeep = 1; out.push(u); return; }
      if (c.act || !(c.file || c.src) || mcKeep(c)) { if (mcKeep(c)) c.mcKeep = 1; out.push(c); return; }
      var tail = !!(c.live || (c.post && c.post.length)), sec = recSec(c);
      var r = { slug: '', no: '', file: '', name: c.name, text: c.text || '', est: 0, duck: c.duck, k: c.k, blockN: c.blockN, pick: c.pick || '', own: false,
        fire: c.fire, atMin: c.atMin, gapMs: c.gapMs || 0, goLeadMs: c.goLeadMs || 0, hint: c.hint || '', note: '',   /* [MC_NOTE_PLAIN_1205 6-0 17:13] 진행자 화면에 슬러그 · 표식을 띄우지 않는다 — live.t «사회자 … 님이 읽음»이 같은 말 · 원래 소리는 mcRead 에 */
        alt: null, act: true, actId: 'mc-read', mcRead: c.ex || c.slug || '', repeatMs: 0, endHold: false, rescue: null, post: [],
        live: { t: who + ' 읽음', est: sec, self: false, doing: 'say', duck: c.duck, mc: true, hintNext: '사회자가 다 읽으면' } };
      ['fadeMs', 'fadeWith', 'leadDb', 'atSec', 'ord'].forEach(function (key) { if (c[key] != null) r[key] = c[key]; });
      out.push(r);
      if (!tail) return;
      c.slug = ''; c.no = ''; c.file = ''; delete c.src; delete c.ex; c.text = ''; c.est = 0; c.act = true; c.actId = 'mc-after'; c.alt = null; c.own = false;
      c.fire = 'manual'; c.hint = '사회자 말 끝나면 GO'; c.gapMs = 0; c.goLeadMs = 0; delete c.leadDb; delete c.fadeWith; c.atMin = null; c.repeatMs = 0;
      /* ★[MC_AFTER_NAME_1205 1-0 17:14 · 6-0 17:13] GO 한 번 더는 맞다(사회자 말 끝 → 디렉터가 음향 시작) — 카드 이름은 그 소리로:
           박수(live.applause) · 영상 틀기(영상 상영 live) · 사람 구간 없이 음향만이면 정적(음악을 거의 끔) · 음악 바뀜(다음 곡) · 음악 올림 · 그 밖의 사람 구간은 순간 이름 그대로 */
      c.name = mcAfterName(c); c.mcAfter = 1;
      /* ★[MC_ENTRY_SONG_1205 1-0 16:50 ① (나) · 6-0 16:49] 입장 — 사회자 «신랑 신부, 입장!» 읽음 → GO 뒤 이 큐가 입장 곡 장면을 연다:
           k 'entry' · slug 'entry-'+S.entry(콘솔 esdMain 이 찾는 열쇠) · songOnly(목소리 없이 곡 · 문 열림 · 줄임 = 6-3 콘솔 갈래) · 소리 주소 없음 */
      if (r.mcRead === 'entry-' + (S.entry || 'A') || (c.k === 'entry' && /^entry-[A-F]$/.test(r.mcRead))) { c.k = 'entry'; c.slug = 'entry-' + (S.entry || 'A'); c.songOnly = true; }
      out.push(c);
    });
    /* 사회자 읽음 뒤 사슬로 붙던 줄은 디렉터 GO(CUE_FIRE_RULE «앞 큐에 사람 구간이 있으면 수동»과 같은 뜻) · idx 다시 */
    for (var i = 0; i < out.length; i++) { var p = out[i - 1];
      if (p && p.actId === 'mc-read' && out[i].fire === 'chain') { out[i].fire = 'manual'; out[i].hint = p.live.hintNext; out[i].gapMs = 0; }
      out[i].idx = i; }
    return out; }

  // ── 본체
  function build(S0, opts) {
    opts = opts || {};
    var mode = opts.mode === 'preview' ? 'preview' : 'console';
    var S = norm(S0);
    var seq = seqOf(S);
    var cues = [];

    /* ★[ASK_PRECUE 2026-08-07] 응답형 예고는 '하객 맞이'에 얹혀 있었다.
       [ALL_OPTIONAL] 로 하객 맞이를 뺄 수 있게 되면서, 빼는 순간 예고가 조용히 사라지고
       하객은 답할 줄 모른 채 선언만 듣게 된다(화면은 멀쩡하다 — 가장 나쁜 종류의 구멍).
       그래서 예고는 '하객 맞이가 있으면 거기, 없으면 선언 바로 앞'에 선다. 두 번 나가지 않는다. */
    /* ★예고는 '선언이 실제로 남아 있을 때만' 나간다 — 선언을 뺐는데 예고만 나가면
       하객이 답할 준비를 한 채로 아무 일도 안 일어난다(빈 약속). S.declareWho 만 보면 이걸 놓친다. */
    var askOn = (S.declareWho === 'ask') && seq.indexOf('declare') > -1;
    var askPre = false;
    function askCue() {
      askPre = true;
      return cue({
        k: 'guest', blockN: '식전 안내', slug: 'declare-ask-a', name: '응답형 예고 (1분 전 안내 뒤)',
        text: EXTRA['declare-ask-a'],
        note: '응답형을 고른 예식에만 붙는다 · 성혼 선언 자리가 아니라 여기서 한 번 예고한다'
      });
    }

    var _openC = !!(D.COURSES[S.course] && D.COURSES[S.course].open);
    seq.forEach(function (k) {
      if (!BUILD[k]) return;
      if (_openC && O.AFTER_CLOSE && O.AFTER_CLOSE[k]) return;   // [TOAST_LAST_1013] 새 코스의 닫는 인사 뒤 순간(축배)은 아래 닫는 인사 다음에 넣는다
      if (k === 'declare' && askOn && !askPre) cues.push(askCue());
      /* ★★[PREVIDEO_AT_4 2026-09-25 코워크 3장 → CEREMONY_AT_VIDEO 2026-10-05] 식전 영상은 예식 시작 시각에 시작한다(4분 전 아님).
         ★[ONEMIN_FIRST 2026-10-05] 자리는 하객 맞이 «끝»(04 · 사진 부탁 · 식전 안내 클립 뒤)으로 옮겼다 — 공지를 다 하고 불을 낮춘 뒤 영상 → 입장.
         seq 에서는 guest 다음이라 그대로 두면 같은 자리지만, 식전 안내 클립이 guest 뒤에 붙으므로 그 뒤에 직접 박는다. */
      if (k === 'prevideo' && seq.indexOf('guest') > -1) return;
      var got = BUILD[k](S, seq) || [];   // [OPEN_COURSE] guest 가 seq 를 본다(04 판)
      for (var i = 0; i < got.length; i++) cues.push(got[i]);
      /* ★[STREAM_AT_5_N20_19 2026-11-19 · 대표님 승인 11/19 17:18 «추천대로» · #19 보고 1(가)] 온라인 날 5분 전 안내(314 · 357)부터 온라인 하객에게 하는 말이 나온다(1분 전 316 · 환영 48 도 예식 전) —
           디렉터 카드에 «송출을 먼저 켠다» 한 줄 · 소리 · 글 · 시각은 그대로 · 하객 화면 글(live.html «예식 5분 전부터»)과 운영 기획안 H-5 를 같은 PR 에서 맞춘다 */
      if (k === 'guest' && S.digital) for (var si = 0; si < got.length; si++) { if (/^guest-w(-5m|5-meal)-online$/.test(got[si].slug || '') && !got[si].hint) got[si].hint = '온라인 날 · 이 안내 전에 송출 켜기'; }
      // 하객 맞이 뒤에는 식전 고정 클립 2개가 붙는다(코스와 무관)
      if (k === 'guest') {
        if (S.digital) cues.push(cue({
          k: 'guest', blockN: '식전 안내', slug: 'online-3-welcome', name: '온라인 참석자 환영',
          text: EXTRA['online-3-welcome'], note: 'Couples 시트 digitalAttendance = Y인 날만'   /* ★[NARR_GO_48GAP_1122] 316 → 48 쉼은 콘솔 기본 2초(말끝 → 말머리 · 라이브 실측 11/19 0.88 + 앞뒤 무음 = 약 2.0초) 그대로 — gapMs 0 은 «0초»가 아니라 «기본 2초»다 · NARR_종합 #1 «0초로 붙음»은 이 값을 0초로 읽은 것(11/22 라이브에서 1초로 줄인 것을 되돌림) · 기본 개식 온라인 날은 385 가 인사해 이 줄이 빠진다 */
        }));
        if (askOn) cues.push(askCue());
        /* ★★[OPEN_DECL_1014] 개식 선언(137) — 새 코스에 늘 · 예식 시작 시각(청첩장 시각)에 · 하객 맞이 끝(1분 전 · 사진 부탁 · 식전 안내 클립 뒤) → 식전 영상 · 화촉 · 입장 앞(원고 7장 8).
           하객 맞이 묶음(PRE)이라 본식 시간에 들지 않는다 · 두 분 목소리 판이어도 이 줄은 나레이션이다(개식 감사는 진행자의 몫 · 원고 8장 8 «두 판이 같은 감사를 듣는다») */
        /* ★[OPEN_CLAP_GO_1019 검토 142-4] 박수를 청하는 개식 칩(힘차게 · 담백하게 · 다정하게) 뒤에 식전 영상 소개가 오면 — 4.5초 사슬 대신 하객 박수 사람 순간 → 디렉터 GO([CLAP_GO]).
             박수 · 함성은 보통 7 ~ 9초이고 날마다 달라(연구 B02 · D02) 4.5초면 함성 끝에 소개가 묻힌다 · 영상도 디렉터가 트는 자리 · 미리 듣기는 그대로 4.5초(consoleOnly · 아래 OPEN_GAP 이 사이를 둔다) ·
             박수를 청하지 않는 칩은 종전 사슬(OPEN_GAP_CHIP_1019) · ★[MEANING_R1_1102 20] 영상이 없는 날도 박수를 청하면 박수 사람 순간(정적 위 박수를 끝까지 받고 디렉터 GO) — 종전엔 영상 날만이라 4.5초 뒤 다음 이음말이 자동으로 나갔다 */
        var _openClap = _openC && openAsksClap(S, (O.narExCue && EXTRA[O.narExCue(S, 'narr-open')]) || EXTRA['narr-open'] || '');
        if (_openC) cues.push(cue({
          live: _openClap ? applause('하객 박수 · 예식 시작', PARAM.declare.applauseMs / 1000) : null,
          k: 'guest', blockN: '예식 시작', slug: 'narr-open', name: '개식 선언', text: EXTRA['narr-open'], duck: PARAM.duckSpeech,   // ★[OPEN_BLOCK_1014 라운드 3] 블록은 따로(자료 모두 개식을 한 순서로 둔다) — «하객 맞이»에 얹으면 콘솔이 하객 맞이 설명을 빌려 쓰고, 디지털 참석 날엔 식전 안내 뒤에 같은 설명 · 팁이 두 번 떴다
          fire: 'clock', atMin: 0, note: '예식 시작 시각 · ' + (seq.indexOf('prevideo') > -1 ? (_openClap ? '불을 낮추기 직전 · 박수가 잦아들면 [다음]으로 식전 영상 소개' : '불을 낮추기 직전 · 다음 줄(식전 영상 소개)은 이어서 나간다') : seq.indexOf('candle') > -1 ? (_openClap ? '박수가 줄기 시작하면 [다음]으로 화촉 시작' : '다음 줄(화촉 시작)은 이어서 나간다') /* ★[OPEN_CANDLE_GO_NI04 이음매 NI04] 박수 판은 화촉 첫 줄이 손으로 나간다(fire 는 그대로 · 메모만 맞춤) */ : '다음 입장은 [다음]으로(신부 준비 완료 · 문 앞 대기 확인 후)')   // ★[OPEN_MEMO_R7_1016 라운드 7] 늘 «식전 영상 소개»라던 메모를 담은 순간에 따라 — 영상을 뺀 날 틀린 말이었다 · ★[OPEN_MEMO_NAME_R8_1016 라운드 8] 괄호 안은 다음 큐의 이름 그대로(식전 영상 소개 · 화촉 시작) — 디렉터가 «다음» 줄에서 바로 찾는다
        }));
        if (seq.indexOf('prevideo') > -1) cues.push.apply(cues, BUILD.prevideo(S));   // [ONEMIN_FIRST] 공지 다음 · 입장 앞
      }
    });

    /* ★★[BRIDGE_LINK 2026-10-03 사장님 녹음 받음 · 이음말_초안_20261002.md] 순간 사이 잇는 말 — 새 코스(open)에서만 · 이웃 두 순간이 **다 있을 때만**.
         B3 성혼 선언 → 다음 순간 : 선언 끝이 하객 박수(사람 순간 applause)일 때 · 박수 뒤 첫 줄이라 디렉터 GO([CLAP_GO] 그대로)
         B4 부모님께 인사 → 다음 순간 : 인사 뒤에 다른 순간이 이어질 때
         B5 준비한 순서(영상) → 다음 순간 : 준비한 것이 «영상»일 때만 · 영상 끝(사람 순간) 뒤라 디렉터 GO
         B6 편지 → 케이크 : 편지 바로 뒤가 케이크일 때만
       ★«다음 순간»은 이 식순(seq)의 순간이다 — 닫는 인사(_close)는 순간이 아니라 늘 붙는 마무리라 세지 않는다(그 앞에서 박수 · 숨 고르기를 또 말하지 않는다).
       ★옛 코스는 소리가 종전과 같아야 한다 — 넣지 않는다. B1(입장 도착 뒤)은 «말 없음» 확정. */
    if (D.COURSES[S.course] && D.COURSES[S.course].open) {
      var _bl = [];
      for (var bi = 0; bi < cues.length; bi++) {
        var bc = cues[bi], bn = cues[bi + 1], slugB = '';
        if (!bn || bn.k === bc.k || seq.indexOf(bc.k) < 0 || seq.indexOf(bn.k) < 0) { _bl.push(bc); continue; }
        if (bc.k === 'declare' && bc.live && bc.live.applause) slugB = 'bridge-b3-clap-thanks';
        else if (bc.k === 'tribute') slugB = 'bridge-b4-breath';
        /* ★B5 «영상은 여기까지입니다»(113) 금지 — 2026-10-23 검토 151-1 4) 로 걷음 [B5_OFF_1023] · 영상이 끝나면 디렉터 GO 로 다음 순간 여는 말이 바로 나간다(자료 대본에 없는 글) */
        else if (bc.k === 'letter' && bn.k === 'cake') slugB = 'bridge-b6-lighter';
        /* ★★[BRIDGE_MORE_1018 인스타 섹션 검토 6판 · 사장님 «다양한 각도로»] 이음말 일곱 — 한 이음새에 여럿이면 차례대로(박수 · 돌려보내기 → 분위기 → 다음 순간 이름).
             B7 입장 앞(입장 멘트 E 만 «입장»으로 연다) · B8 맞절 → 감사 인사(돌아서기) · B9 선언 박수 뒤(읽은 분 자리로) · B10 축사 끝(박수 · 디렉터 GO) ·
             B11 엄숙한 순간 → 축가 · B12 축가 → 부모님께 인사 · B13 닫는 인사 → 축배는 아래 [TOAST_LAST_1013] 자리에서 */
        /* ★★[BRIDGE_SKIP_1018 인스타 섹션 검토 7판 70] 이음말은 이음새만 보고 서는데 그 뒤 첫 줄은 칩(멘트 예시)마다 다르다 — 글은 그대로 · «언제 빼는지»만.
             뒤 첫 줄은 고른 예시 글로 본다(_nxT · 예시 바꾸기는 build 끝에서 하니 여기서 미리 묻는다).
             ① B8 감사 인사 첫 줄이 «이제»로 열거나 같은 지시(«하객을 향해 서»)가 있으면 뺀다(같은 지시 두 번)
             ③ B12 부모님께 인사 첫 줄이 이음말로 열면 뺀다(예시 1 일 때만 남는다)
             ④ B9 다음 순간이 덕담이면 뺀다(아버님이 읽은 날 자리로 가자마자 다시 불려 나온다 · 그날 자리 안내는 디렉터)
             ⑤ B10 바로 뒤 줄이 박수를 청하면 뺀다(원문 박수가 남는다)
           ★[B11_OFF_1018 검토 70 ②] 축가 앞 이음말(247)은 걷었다 — 축가 여는 말 예시 셋이 이음말로 열어 이음말이 두 번 · 같은 대본의 B12 와 «분위기» 두 번 ·
             발라드 날 틀린 말(G1 원칙 7) · 앞 박수 8초가 이미 넘어가는 몫 · 녹음 전이라 RETIRED(번호 보존) · 되살리지 말 것 */
        var _nxT = (O.narExCue && bn.slug && EXTRA[O.narExCue(S, bn.slug)]) || bn.text || '';
        var _more = [];
        /* ★[COMBO_171_1030 검토 171 C02] 다음이 덕담이어도 255 를 건너뛰는 것은 «선언한 분 = 덕담하실 분(부모님)»일 때만 — 읽어 주실 분 칸이 부모님(아버님 · 어머님 …)이면 그 자리에서 이어 말씀하시고,
             친구 · 지인 · 다른 분이면 255(자리로) 뒤 디렉터 GO 로 덕담을 연다(마이크가 부모님께 넘어간 뒤) · 기존 255 그대로 */
        /* ★★[DECL_TITLE_1031 검토 174 4] 글자 추측(«아버 · 어머 · 부모»)을 걷었다 — «아버지 친구»도 같은 분으로 봐서 자리 안내가 빠졌다(GPT 큐 생성으로 확인).
             바로 다음이 덕담이면 묻는다(S.declBless · declBlessOf): 네 → 자리로 생략 · 그분이 첫 덕담 / 아니요 · 안 고름 → 자리로(호칭 판 · 그 밖의 분 255) → 귀석 · 마이크 전달 → 디렉터 GO.
             다음이 덕담이 아니면 늘 자리로 → 귀석까지 디렉터 GO 로 기다린다. ★옛 «비어 있으면 바로 덕담»(COMBO_171 C02 의 빈 칸 갈래)은 추정이라 걷었다(사장님 «미선택 → 추정하지 않음») */
        var _declStay = bc.k === 'declare' && bn.k === 'bless' && !declNarr(S) && O.declBlessOf && O.declBlessOf(S) === 'yes';   /* [DECL_ENGINE_1205] 나레이션 판은 읽은 분이 없다 */
        if (slugB === 'bridge-b3-clap-thanks' && !_declStay && !declNarr(S)) { _more.push('bridge-b9-declare-seat-end'); bn.fire = 'manual'; bn.hint = bn.k === 'bless' ? '선언하신 분이 자리로 돌아가고 마이크가 부모님께 넘어가면' : '선언하신 분이 자리로 돌아가면'; }
        if (_declStay) bn.note = (bn.note ? bn.note + ' · ' : '') + '첫 덕담 · 성혼 선언을 읽으신 ' + O.declBy(S) + '께서 그 자리에서 이어서(마이크 그대로)';   // [DECL_TITLE_1031] 네
        /* ★[B2_FIX_NA_35 2026-11-06 재검증 재수정] 축사 → 축가는 축가 여는 말이 박수를 청해도(«따뜻하게» · «다정하게») 246 «축사해 주신 분께 박수 부탁드립니다.» + 박수를 먼저 —
             여는 말의 박수는 축가 몫이라 축사하신 분 박수가 빠졌다 · 기존 녹음 246 · 그 밖의 다음 순간은 ⑤ 그대로(바로 뒤 줄이 박수를 청하면 뺀다) */
        if (bc.k === 'free' && O.FREE_KIND[S.freeWhat] === 'speech' && (bn.k === 'song' || !CLAP_ASK.test(_nxT))) _more.push('bridge-b10-speech-clap');
        if (bc.k === 'matjeol' && bn.k === 'welcome' && _nxT.indexOf('향해 서') < 0 && !(bn.k === 'welcome' && O.narExCue && O.narExCue(S, bn.slug) === 'narr-welcome-in-ex2')) _more.push('bridge-b8-face-guests');   /* ★[SEAM_WORD_1107 b 대본 11/07] 감사 인사 예시 208(«이제 신랑 신부가 … 하객 여러분께») 앞에도 244 를 붙이지 않는다 — «이제 신랑 신부 · 하객 여러분»이 연달아 겹친다 · 돌아서기는 디렉터 힌트 «맞절을 마치면» · 214 는 그대로 */   // ★[REVIEW26_1023 검토 150-2 8)] ① 은 «글 안에 ‹향해 서›가 있을 때만» 뺀다(«이제»로 열어도 돌아서라는 말이 없으면 선다) · 맞절 → 감사문(감사 인사 끈 날)에도
        if (bc.k === 'song' && bn.k === 'tribute' && !BRIDGE_OPEN.test(_nxT) && !(O.narExCue && bn.slug && O.narExCue(S, bn.slug) === 'narr-tribute-name-ex6')) _more.push('bridge-b12-tribute-calm');   // ★[REVIEW26_1023 검토 150-2 4)] 인사 «밝게»(259 «… 눈물보다는 기쁨으로 …»)는 B12 «… 경건한 시간»과 부딪친다
        if (bn.k === 'entry' && ['E', 'F'].indexOf(String(S.entry || 'A').toUpperCase()) < 0) _more.push('bridge-b7-entry-ready');   /* ★[SEAM_WORD_1107 c 대본 18:40] 입장 F(«드디어 오늘 결혼식의 주인공이 …»)도 243(«오늘의 주인공들을 …») 겹침 — E 와 같이 뺀다 · A ~ D 그대로 */
        /* ★★[CANDLE_NAME_1019 검토 139-1 · 사장님 10/19 17:28 «영상이 끝나고 바로 화촉 멘트가 나오면 어색하다»] B14 화촉 앞 «이어서, 화촉 점화가 있겠습니다.» —
             하객은 무슨 순서가 시작되는지 모른 채 긴 헌사를 들었다 · 순서 이름을 한 번(자료 G1 52 · G3 43 «명시적 식순명을 고지» · T2 40~56 · NN 54~70 · WW6 · WW11) ·
             서는 분과 상관없이 한 소리(누가 서는지는 바로 뒤 여는 말이 말한다) · 영상이 없는 날(개식 → 화촉)도 같은 자리 ·
             고른 화촉 멘트가 순서를 알리며 열면(«이제 …» · «먼저 …» · «그럼 먼저, …») BRIDGE_SKIP_1018 대로 안 끼운다 */
        /* ★[NARR_GO_1122 ⑤ · 릴스 방 NARR_종합_1119 #5 · 대표님 11/22 «나레이션 추천대로»] 식전 영상 바로 뒤에는 263 «먼저 …»을 끼우지 않는다 — 이미 순서가 지났는데 «먼저» ·
             고른 화촉 여는 말이 글 안에서 «화촉 · 촛불»을 스스로 말할 때만(가족 91 «양가 어머님께서 화촉에 불을 밝히실 때») · 영상 받는 말 뒤 3초는 여는 말이 진다 · 개식 바로 뒤(영상 없는 날)는 종전대로 263 */
        /* ★★[PV_OUT_OFF_1122 대표님 11/22 17:33 «식전 영상 이후 다음 순간에서 고른 BGM 이 바로 나오게 · 그 후 먼저 오늘의 멘트»] 식전 영상 바로 뒤 화촉이면 263 «먼저 오늘의 …»이 늘 첫 줄 —
             NARR_GO ⑤(영상 뒤 263 걷기 · 여는 말 3초)는 이 결정이 덮는다 · 고른 여는 말이 «이제 …»로 열거나 글 안에서 «화촉 · 촛불»을 말해도(91) 영상 뒤는 263 으로 순서 이름을 먼저(영상 받는 말 261 이 빠져 순서를 알리는 줄이 이것뿐) · 첫 문장부터 «촛불»이면(93) 5초 안 두 번이라 종전대로 뺀다 ·
             개식 바로 뒤(영상 없는 날)는 종전 그대로(BRIDGE_OPEN · B14_SKIP_CANDLE) */
        var _b14Pv = bc.k === 'prevideo';
        /* ★[J177_151_NEW_1201 · CEO 23:56 · 대표님 00:15 «좋아요»] 151 어머님 여는 말이 새 글(«오늘의 두 사람이 있기까지 …»)로 바뀌어 «이제»로 열지 않는다 — 영상 없는 날(개식 바로 뒤)은 종전 흐름 그대로(263 없이 개식 → 151) · 대표님이 들으신 흐름 · 영상 뒤는 종전대로 263 */
        var _b14Cue = (O.narExCue && bn.slug && O.narExCue(S, bn.slug)) || bn.slug, _b14Same = !_b14Pv && _b14Cue === 'narr-candle-in-mothers';
        if (bn.k === 'candle' && bc.k !== 'candle' && !_b14Same && (_b14Pv || !BRIDGE_OPEN.test(_nxT)) && !/촛불|화촉/.test(String(_nxT).split(/[.!?]/)[0])) _more.push('bridge-b14-candle-name');   /* B14_SKIP_CANDLE_1023(첫 문장이 «촛불 · 화촉» — 아버님 93 등)은 영상 뒤에도 그대로 · 그날은 여는 말이 곡 뜸 뒤 첫 줄 */   /* ★[B14_SKIP_CANDLE_1023 검토 152 엔진 2)] 고른 화촉 여는 말 첫 문장이 «촛불 · 화촉»을 이미 말하면 B14 를 끼우지 않는다(5초 안 «촛불» 두 번 · «밝히» 세 번) */
        var pushMore = function (sm) {
          var _pre = sm === 'bridge-b8-face-guests' || sm === 'bridge-b12-tribute-calm' || sm === 'bridge-b14-candle-name', _at = _pre ? bn : bc;   // 다음 순간 앞에 서는 줄은 그 순간 몫(순간 쪽 · 미리 듣기 자르기가 그 순간에서 들린다) · B7 은 앞 순간 몫 — 입장 첫 줄은 디렉터가 손으로 낸다(CUE_FIRE_RULE · 신부 준비 완료 뒤)
          _bl.push(cue({ k: _at.k, blockN: _at.blockN, slug: sm, name: '이음말 · ' + ({ 'bridge-b7-entry-ready': '입장 앞', 'bridge-b8-face-guests': '하객 쪽으로', 'bridge-b9-declare-seat': '읽은 분 자리로', 'bridge-b9-declare-seat-end': '읽은 분 자리로',
              'bridge-b10-speech-clap': '축사 박수', 'bridge-b12-tribute-calm': '경건하게', 'bridge-b14-candle-name': '화촉 순서 알림' })[sm],
            text: EXTRA[sm], duck: sm === 'bridge-b10-speech-clap' ? (bgmBed(S, 'S5') ? PARAM.duckSpeech : PARAM.duckOff) : PARAM.duckMusic, note: '이음말 · 이 두 순간 사이에서만(BRIDGE_MORE_1018)',   /* ★[BGM_TIMING_1101] 축사 맺는 말 — «음악 없이»면 무음 · «음악과 함께»(M4S5)면 −16 · 박수에서 −8 */
            fire: sm === 'bridge-b7-entry-ready' ? 'manual' : '', hint: sm === 'bridge-b7-entry-ready' ? '신부 준비 완료 · 문 앞 대기 확인 후(이 줄 뒤 입장 멘트는 문이 열릴 때 한 번 더 GO)' : '',   // ★[CUE_FIRE_RULE] 입장 앞은 엔진이 손으로 내는 자리 — 입장 멘트와 같은 대기
            gapMs: undefined,   /* ★[PV_OUT_OFF_1122] 영상 뒤 263 은 디렉터 GO(영상이 끝나면) · 곡 뜸은 아래 영상 뒤 정리가 싣는다 — 옛 «261 뒤 3초»(CANDLE_NAME_1019)는 261 과 함께 걷음 */   /* [CANDLE_NAME_1019] 영상 받는 말(261) 뒤 3초(화제가 바뀌는 자리 · G2 5-2 · 영상 끝 조명이 오르는 사이 RR 115) · 개식 바로 뒤면 아래 OPEN_GAP 이 정한다 · 이음말 → 여는 말은 사슬 그대로 */
            live: sm === 'bridge-b10-speech-clap' ? clapUp(applause('하객 박수 · 축사해 주신 분께', PARAM.declare.applauseMs / 1000)) : null }));   // ★[CLAP_GO] 박수를 청하니 다음 줄은 디렉터 GO
        };
        _bl.push(bc);
        /* ★[NARR_GO_1122 ④ · 릴스 방 NARR_종합_1119 #4 · 대표님 11/22 «나레이션 추천대로»] 성혼 선언 박수 뒤 — 255 «선언해 주신 분께서는 자리로 …»를 먼저, 111 «정말 고맙습니다»를 뒤에(순서만 · 소리 그대로) ·
             «정말 고맙습니다»가 먼저 나오면 누구에게 고맙다는지 첫 귀에 모른다 · 자리로 안내 → 그분께 감사 · 호칭 판(283 ~ 286)도 같은 자리 · 디렉터 GO(자리로 돌아가면)는 그대로 다음 순간이 진다 */
        var _seatFirst = slugB === 'bridge-b3-clap-thanks' && _more[0] === 'bridge-b9-declare-seat-end';
        if (_seatFirst) { _more.shift(); pushMore('bridge-b9-declare-seat-end'); }
        /* ★★[B3_OFF_1219 대표님 12/19 고른 기록 «111 정말 고맙습니다 = 빼기»] 선언 박수 뒤 «정말 고맙습니다.»(111) 줄은 식순에서 뺀다 — 2026-12-19 사용자 지시로 삭제 · 되살리지 말 것 ·
             slugB 는 그대로 자리 안내(255 · 호칭 판) · 디렉터 GO 를 정하는 표시로만 쓴다 · 소리 파일 · 번호 · 대장은 그대로(RETIRED) */
        if (slugB && slugB !== 'bridge-b3-clap-thanks') _bl.push(cue({ k: bc.k, blockN: bc.blockN, slug: slugB, name: '이음말 · ' + ({ 'bridge-b3-clap-thanks': '박수 뒤', 'bridge-b4-breath': '숨 고르기', 'bridge-b5-video-out': '영상 끝', 'bridge-b6-lighter': '가벼운 순서로' })[slugB],
          text: EXTRA[slugB], duck: slugB === 'bridge-b3-clap-thanks' ? PARAM.duckSpeech : PARAM.duckMusic, note: '이음말 · 다음 순간이 무엇이든 맞는 한 줄(BRIDGE_LINK)' }));   /* ★[MEANING_R1_1102 5] 선언 박수 뒤 나레이션 −16(박수 −8 → 0.8초 미리 낮춤) */
        _more.forEach(pushMore);
      }
      cues = _bl;
    }

    /* ★★[CLOSE_BOW 2026-09-26 코워크 회신5 4-2 · 연구 A13 · B09] 행진이 없는 예식은 끝이 흐려진다 —
       «끝 선언 → 두 분 목례 → 박수 → 음악 바뀜»을 끝 신호로 둔다. ① 카드의 «두 분이 인사를 드리고 본식을 마쳐요»가 이제 소리에도 있다.
       ★박수를 청하는 셋째 자리다([CLAP_FEW] 입장 · 성혼 선언 · 닫는 인사) — 뒤는 사람 순간 · 디렉터 GO([CLAP_GO]).
       ★108 은 녹음 전(텍스트 카드) · 미리 듣기에서는 사람 순간을 걷는다(consoleOnly). */
    /* ★★[CLOSE_SEAM_1018 인스타 섹션 검토 86 · 87] 마지막 순간이 축사 · 성혼 선언인 날 — 닫는 인사(_close)는 순간이 아니라 위 이음말 고리 밖이라 B10 · B9 가 빠졌다.
         축사하신 분이 마이크 앞에 선 채로 · 선언문을 읽으신 분이 두 분 옆에 선 채로 «이상으로 …»가 나갔다(49,152 판 중 1,548 · 768 판).
         ① 축사(FREE_KIND speech) → B10 «축사해 주신 분께 박수» · 사람 구간 박수 → 닫는 인사는 디렉터 GO(CLAP_GO 그대로).
            닫는 인사도 박수를 청해 «박수 부탁» 둘이 8초 사이로 붙는다 — 두 분 박수와 축사하신 분 박수는 대상이 달라 B10 을 빼지 않는다(실전 대본 onulin 도 잇달아 청한다).
            그 대신 닫는 멘트를 박수를 청하지 않는 예시로 넘긴다 — 분위기 날은 moodFit · 안 고른 날은 빌더 _closeFit(seamFit · 두 분이 닫는 멘트 칩을 누른 날은 그대로).
         ② 선언 박수 → B9 «선언해 주신 분께서는, 이제 자리로 …»만(B3 은 닫는 인사 앞이라 원칙대로 뺀다) · B9 뒤 닫는 인사는 디렉터 GO — 사슬이면 읽으신 분이 걸어가는 사이에 «이상으로 …»가 나간다. */
    var _cSeam = '', _cLast = cues[cues.length - 1];
    if (D.COURSES[S.course] && D.COURSES[S.course].open && _cLast && seq.indexOf(_cLast.k) > -1) {
      if (_cLast.k === 'free' && O.FREE_KIND[S.freeWhat] === 'speech') _cSeam = 'bridge-b10-speech-clap';
      else if (_cLast.k === 'declare' && _cLast.live && _cLast.live.applause && !declNarr(S)) _cSeam = 'bridge-b9-declare-seat-end';   /* [DECL_ENGINE_1205] 나레이션 판은 자리로 없음 */   // [REVIEW13_1018 검토 112] 닫는 판(남은 순서 없음)
      /* ★[REVIEW26_1023 검토 150-1 5)] 마지막 순간이 서약(감사문 아님) · 편지(서로에게) · 반지인 날 — 두 분이 마주 본 채 108 «… 하객 여러분께 인사!»가 사슬로 2 ~ 4.5초 만에 나갔다 → B8 244 «… 하객 여러분을 향해 서시겠습니다.» 뒤 108 은 디렉터 GO */
      else if ((_cLast.k === 'vow' || (_cLast.k === 'letter' && S.letter === 'each') || _cLast.k === 'ring') && !O.onOf(S, 'table')) _cSeam = 'bridge-b8-face-guests';   /* ★[SEAM_WORD_1107 c 대본 18:40] 테이블 인사가 다음이면 244 를 빼다(곧 테이블로 걸어간다 · ex3 «하객 여러분을 직접 찾아뵙고»와 겹침) · 닫는 인사 · 축배 앞 244 는 그대로 */
      if (_cSeam) cues.push(cue({ k: _cLast.k, blockN: _cLast.blockN, slug: _cSeam, name: '이음말 · ' + (_cSeam === 'bridge-b9-declare-seat-end' ? '읽은 분 자리로' : _cSeam === 'bridge-b8-face-guests' ? '하객 쪽으로' : '축사 박수'),
        text: EXTRA[_cSeam], duck: _cSeam === 'bridge-b10-speech-clap' ? (bgmBed(S, 'S5') ? PARAM.duckSpeech : PARAM.duckOff) : PARAM.duckSpeech, note: '이음말 · 마지막 순간 → 닫는 인사(CLOSE_SEAM_1018)',   /* ★[MEANING_R1_1102 4 · 5 · 7] 나레이션 −16 · 축사 «음악 없이»면 부탁 문장 정적 · 박수부터 −8 */
        live: _cSeam === 'bridge-b10-speech-clap' ? applause('하객 박수 · 축사해 주신 분께', PARAM.declare.applauseMs / 1000) : null }));   // ★[CLAP_GO] 박수를 청하니 다음 줄은 디렉터 GO
    }
    /* ★★[END_FLOW_1030 검토 167] 새 코스 끝 차례 — 테이블 인사 → (B13 · 축배 · 잔 내려놓기) → 닫는 인사 → 온라인 인사(디지털 날) → 사진 전 안내 → 사진 · 옛 코스는 종전대로 */
    if (_openC && seq.indexOf('table') > -1) cues.push(cue({   // ★[END_FLOW_1030] 본식 마지막 순간 뒤 · 축배 · 닫는 인사 앞
      k: 'table', blockN: '테이블 인사', slug: 'narr-table-in', name: '테이블 인사 · 두 분이 하객께', text: D.NARR.tableIn,
      duck: PARAM.duckSpeech,   /* ★[MEANING_R1_1102 11] 여는 말 −12 → −16 · 이동(live)은 −12 그대로 */ note: '본식 마지막 순간이 끝나면 · 보통 신부 측 테이블부터(자료 AA · 집안 뜻이 다르면 그대로) · 오늘 ' + O.tableN(S) + '테이블 × 1분 30초' + (O.tableCut && O.tableCut(S) ? ' · 본식이 길어 약 ' + Math.round(O.tableSecOf(S) / 60) + '분 안에(EVENT_COUNT_CAP)' : ''),   /* [CLOSE_WORDS_1013] 축배가 닫는 인사 뒤로 옮긴 뒤(TOAST_LAST_1013) */   /* [TABLE_GREET_1008] 테이블 수는 note 에 — live.t 는 이야기 표(ritual-story LIVE)의 열쇠라 판마다 바뀌면 안 된다(STORY_COVER) */
      live: { t: '두 분이 함께 테이블을 돌며 하객께 인사 · 테이블마다 1분 30초쯤 · 다 돌면 GO → ' + (seq.indexOf('toast') > -1 ? '축배' : '닫는 인사'), est: (O.tableSecOf ? O.tableSecOf(S) : O.TABLE_SEC * O.tableN(S)), self: true,   /* ★[EVENT_COUNT_CAP 검토 183] 시간표 · 빌더와 같은 값(본식 상한을 넘는 드문 조합이면 그만큼 짧게) */ doing: 'move', duck: -12,
        fallback: '시간이 다 되면 디렉터 GO → ' + (seq.indexOf('toast') > -1 ? '축배' : '닫는 인사') + ' · 못 들른 테이블은 닫는 인사(목례)에서 함께' }   /* [CLOSE_WORDS_1013] 배웅 줄은 9/26 PHOTO_THANKS 로 없앴다 */   /* [TABLE_GREET_1008] 사장님 «두 분 자유 · 시간 다 되면 안내 한 줄» — 디렉터가 테이블을 넘기지 않는다 */
    }));
    /* ★[RA5_TABLE_EACH 2026-11-07 규칙 감사 · 재검증 재수정] live.t 는 장면 열쇠(ritual-story LIVE)라 그대로 · 보여 줄 글(tv · 콘솔 #nName)만 실제 초로 —
         본식이 길어 줄었으면 «테이블마다 약 45초»(ritual-open tableEachTxt = tableSecOf 와 같은 원천) · 안 줄었으면 tv 없음(종전 글) */
    if (_openC && seq.indexOf('table') > -1 && O.tableEachTxt) { var _tq = cues[cues.length - 1], _te = O.tableEachTxt(S);
      if (_tq && _tq.k === 'table' && _tq.live && _te !== '1분 30초쯤') _tq.live.tv = _tq.live.t.replace('테이블마다 1분 30초쯤', '테이블마다 ' + _te); }
    if (_openC && seq.indexOf('toast') > -1 && O.onOf(S, 'toast')) cues.push(cue({ k: 'toast', blockN: '축배', slug: 'bridge-b13-toast-stay',   /* ★[END_FLOW_1030] 축배 앞이라 축배 쪽(빌더 ② · 대본이 축배 순간에 싣는다) */ name: '이음말 · 축배 앞 자리 지키기',
      text: EXTRA['bridge-b13-toast-stay'], duck: PARAM.duckSpeech /* ★[MEANING_R1_1102 12] 말 −16 → 잔 나누는 40초 −8(live) */, note: '이음말 · 잔을 나눠 드리는 동안(BRIDGE_MORE_1018 · END_FLOW_1030 축배 앞)',
      live: { t: '잔을 나눠 드리는 동안 · 하객은 자리에서 기다림', est: 40, self: false, doing: 'move', duck: PARAM.duckMusic, consoleOnly: true, hintNext: '두 분 손에 잔이 들어가고 «잔 됨» 신호가 오면', previewPost: [] } }));
    if (_openC && seq.indexOf('toast') > -1) cues.push.apply(cues, BUILD.toast(S, seq));
    if (_openC && seq.indexOf('toast') > -1) { var _to = cues[cues.length - 1];   // ★[END_FLOW_1030] 축배 뒤는 늘 닫는 인사 — 56 «편안하게 즐겨 주세요.»를 틀지 않고 잔 내려놓기(디렉터 GO)를 둔다
      /* ★[REVIEW26_1023 검토 150-1 4)] 테이블 인사가 없는 날은 56 «편안하게 즐겨 주세요.»(AA 3 · 2부 식사 자리 마무리)를 틀지 않는다 — 20초 뒤 «… 모두 단상 앞으로 모여 주시면 …»과 부딪쳤다 ·
           잔 내려놓기 사람 구간(위 TOAST_PUTDOWN_1018)은 선창 줄의 사람 구간 뒤에 그대로 이어 붙인다(시간 · 디렉터 GO 그대로) · 테이블 인사가 있는 날은 56 그대로 */
      if (_to && _to.slug === 'narr-toast-out') { var _tp = cues[cues.length - 2];
        if (_tp && _tp.k === 'toast' && _tp.live) { cues.pop(); _tp.live.t = _tp.live.t + ' → 하객이 잔을 내려놓음 · 두 분도 잔을 건넴'; _tp.live.est = (O && O.TOAST_SEC) || 60; /* ★[TOAST_EST60_1106] 축배 사람 구간 = RitualOpen.TOAST_SEC 한 곳(옛 «위하여» 10 + 잔 내려놓기 20 = 30) */ _tp.live.hintNext = '잔이 다 내려가면'; }
        else if (!_to.live) _to.live = { t: '하객이 잔을 내려놓음 · 두 분도 잔을 건넴', est: 20, self: false, doing: 'move', duck: PARAM.duckMusic, consoleOnly: true, hintNext: '잔이 다 내려가면', previewPost: [] }; } }
    cues.push(cue({
      k: '_close', blockN: '폐식·단체촬영', slug: 'narr-close-bow', name: '본식 끝 · 두 분 인사', text: D.NARR.closeBow,
      duck: PARAM.duckOff, fadeMs: 2000, goLeadMs: 3000,   /* ★[MEANING_R1_1102 14] «예식 끝» 경계 — 앞 곡(축배 팝)을 2초에 내리고 정적 1초 → 멘트는 음악 없이 → 목례 · 박수(live −8)에서 M6 */ hint: (_openC && seq.indexOf('toast') > -1) ? '잔이 다 내려가면' : (_openC && seq.indexOf('table') > -1) ? '두 분이 테이블 인사를 마치고 앞에 나란히 서면' : _cSeam === 'bridge-b9-declare-seat-end' ? '선언하신 분이 자리로 돌아가고 두 분이 나란히 서면' : _cSeam === 'bridge-b8-face-guests' ? '두 분이 하객 쪽으로 돌아서면' : '두 분이 앞에 나란히 서면',
      fire: (_cSeam === 'bridge-b9-declare-seat-end' || _cSeam === 'bridge-b8-face-guests') ? 'manual' : undefined,   // [REVIEW26_1023 검토 150-1 5)] B8 뒤도 디렉터 GO   // [CLOSE_SEAM_1018 ②] B9 뒤는 디렉터 GO   // ★[CLOSE_BOW_CALL_1014] 구호(«신랑 신부, 하객 여러분께 인사!»)로 끝난다 — 두 분이 하객 쪽으로 서 있어야 바로 목례
      live: applause('두 분이 하객께 함께 목례 → 박수 → 음악 바뀜', PARAM.bow.closeSec, '')   /* ★[BRIDGE_MORE_1018 B13] 축배가 있는 날도 박수 뒤 바로 «잠시 자리를 지켜 …»(B13) · «잔 됨» 기다림은 B13 의 사람 구간이 맡는다 */ //   // [TOAST_40_OPEN_1013] 다음이 축배면 잔 확인 뒤(GLASS_READY · 자료 AA 6-5)
    }));
    /* ★★[TOAST_LAST_1013 2026-10-13 사장님 «축배는 마지막에»] 새 코스의 축배는 닫는 인사(108 · 목례 · 박수) 뒤 · 테이블 인사 앞 — 자료 D · S · AA 의 «1부를 닫은 뒤 축배 → 테이블 인사».
         닫는 인사가 사람 순간(박수)이라 축배 첫 줄은 디렉터 GO([CLAP_GO] 그대로) · 옛 코스는 위 차례 그대로(소리를 바꾸지 않는다) */
    /* ★[BRIDGE_MORE_1018 B13 · 인스타 섹션 검토 6판 64] «결혼식을 마치겠습니다» 박수 뒤 하객이 일어서기 전에 — 잔이 놓이는 사이(«잔 됨» 신호까지) 자리를 지켜 달라는 한 줄(자료 U1) */
    /* ★[END_FLOW_1030] 디지털 참석이 있는 날 — 닫는 인사 바로 뒤에 온라인 인사(두 분 약 2분) → 라이브 종료 · 마이크 off(종전엔 사진 구간 가운데) */
    /* ★«온라인 인사»(62 · 두 분 카메라 인사 2분) 금지 — 2026-11-22 사용자 지시로 삭제 [CLOSE_C_GO_1122 · CLOSE_ONE_BOW_1122]
         대표님 15:57 «카메라 인사를 따로 두지 말고 포괄해서 같이 · 모두에게 한다는 느낌만» · 19:17 «추천대로» — 온라인 날은 폐식 인사 한 번(386 ~ 389 · 구령 앞 감사 한 줄)이 현장 · 화면 모두에게 ·
         송출 종료는 마무리 멘트 끝(아래 liveEnd) · 옛 코스(_photo)의 62 는 그대로 · 소리 62 는 옛 코스가 쓰니 RETIRED 아님 */
    /* ★★[END_FLOW_1030 검토 167] 사진 전 안내(새 녹음 · 한 클립 두 판) — 식사 있음(예식 후 식사 · 하객 안내가 있는 날) · 식사 없음(그 밖 · 카페만 포함).
         새 코스에서 26(narr-close)을 대신한다 · [PAUSE_PREF_1030] 10/30 녹음으로 소리 클립 · 사람 구간(모임 + 전체 하객 · 꼭 담고 싶은 사진)은 26 이 하던 그대로 */
    /* 식사는 있는데 하객 안내가 없는 날은 «모바일 청첩장의 하객 안내»도 «편히 귀가»도 틀린 말이라 26(옛 사진 안내 · 녹음 있음)으로 지난다 */
    /* ★[PHOTO_PRE_PICK_1030 PAUSE_PREF_1030 · 대본 섹션 10/30 14:22] 266 은 «식사는 안내된 예약 시간에»라고 말한다 — 식사 자리(카페 · 다과만 아님 · mealFull) + 예약 시각(resv) + 하객 안내(guide) 셋 다일 때만.
         다이닝은 있는데 하나라도 비면 26(중립) · 예식 후 식사를 안 고른 날 265 · 값은 RitualPreviewLink(mealFullOf · resvOf) 한 곳 · 콘솔 · 미리 듣기 · 연습하기가 같은 값을 넘긴다(console-inject) */
    /* ★★[CLOSING_LINE_1031 검토 178 사장님 19:41 «사진은 작가님 몫»] 사진 전 안내(265 · 266 · 26)를 «마무리 멘트»로 바꿨다 — 사진 «모여 달라 · 앞을 봐 달라»는 나레이션이 말하지 않는다(작가님이 이끈다).
         닫는 인사 «… 인사!» · 박수 → (디지털 날 온라인 인사 2분) → 마무리 → 작가님 촬영 · 판은 closingOf 하나(식사 있음 · 식사 · 카페만 · 예식 후 식사 없음 × 하객 안내) ·
         새 녹음 0 — 이미 녹음된 문장(47 · 266 · 264 · 44)을 이어 붙인다(CLOSING_PARTS) · 콘솔 간격: 박수 뒤 GO 에 바로 · 디지털 날은 온라인 인사 끝 2초 뒤 · 마무리 끝 → 사진(작가님 · 소리 없음) */
    var _ppre = closingOf(S);
    if (_openC && _ppre) cues.push(cue({   /* [CLOSING_NO_CREW_1031] 문장이 없는 판('')은 큐 없음 */
      k: '_close', blockN: '폐식·단체촬영', slug: _ppre, name: '마무리 멘트', text: EXTRA[_ppre],
      duck: PARAM.duckSpeech, note: '감사 · (식사 안내) · (사진 올리기) · 사진 구간은 작가님이 자연스럽게 이끈다(나레이션 없음 · 넘김 말 44 없음 · CLOSING_LINE_1031 · CLOSING_NO_CREW_1031)',
      goLeadMs: 0,   /* ★[CLOSE_C_GO_1122] 옛 PHOTO_PRE_GAP_1030(온라인 인사 끝 뒤 2초)은 62 와 함께 걷음 — 온라인 날도 닫는 인사 박수 뒤 GO 에 바로 */
      liveEnd: !!S.digital,   /* ★[CLOSE_C_GO_1122] 온라인 날 송출 종료 = 이 마무리 멘트가 끝난 뒤(콘솔 · 화면은 영상 방 CLOSE_ONE_BOW_SCREEN 이 이 값을 읽는다) */
      post: [{ music: 'to', v: PARAM.duckMusic, ms: 2000 }]
    }));
    // 폐식 — 목록 밖 고정 · ★[END_FLOW_1030] 옛 코스만(새 코스는 위 사진 전 안내가 대신한다)
    if (!_openC) cues.push(cue({
      k: '_close', blockN: '폐식·단체촬영', slug: 'narr-close', name: '단체 사진 안내', text: D.NARR.close,   /* ★[CLOSE_WORDS_1013] 이름 «폐식 · 단체촬영 전환» 금지 — 콘솔 고객판에 보인다 · blockN 은 순서 흐름 열쇠라 그대로 */
      duck: -12, note: '가장 느리게',   // ★[CLOSE_MEMO_R7_1016 라운드 7] «예식의 마지막 소리»는 47 메모(남은 분들이 듣는 마지막 소리)와 겹쳤다
      /* ★[GATHER_WAIT 2026-08-08] 사람이 모이는 시간을 큐가 알아야 한다.
         전에는 post wait 30초 뒤 다음 큐가 **자동으로** 나갔다. 그런데 이 클립이
         "모두 앞으로 나와, 두 분 곁에 서 주세요" 라고 부르는 말이 됐다([CLOSE_V2]).
         25명이 30초 만에 모인다는 보장이 없고, 안 모였는데 "모두 모이셨습니다"가
         나가면 거짓말이 된다. live 를 주면 다음 큐가 manual 로 내려와 디렉터가 보고 누른다.
         ★[CUE_FIRE_RULE] 이 전환은 규칙이 자동으로 계산한다 — 손으로 적지 않는다. */
      /* ★[POST_LIVE_DUCK 2026-08-16 · 코워크 요청 판정] `duck` 을 여기 명시한다 — 없으면 자동으로 채워진다.
         코워크 물음: *"post 가 올린 -8 을 live 가 1.2초 만에 -12 로 되돌린다. 의도인가 사고인가."*
         ★사고다. 세어서 확정했다 — post 로 음량을 «올리면서» live 가 있는 큐는 코스·모드 통틀어 12개고,
           그중 11개(entry-A~F)가 전부 `live: { …, duck: 0 }` 을 **명시**해 post 목표값을 그대로 지킨다.
           narr-close 하나만 명시가 없어 :284 의 자동 채움(`c.live.duck = c.duck`)이 -12 를 넣고,
           runPost 가 2,000ms 를 다 기다린 뒤(console.html runPost 는 st.ms 만큼 실제로 기다린다)
           live 진입에서 -12 로 1,200ms 만에 도로 내려간다. -8 에 «한 순간» 닿고 마는 셈이다.
         ★집 안에 이미 규칙이 있었다 — 올릴 거면 live 에도 같은 값을 적는다. 이 자리만 그 규칙을 빠뜨렸다.
           의도였다면 note 가 «가장 느리게»(2,000ms · entry 의 600ms 보다 느리다)라고 적을 이유가 없다.
         ★check-ritual-cue 의 [POST_LIVE_DUCK] 이 이 모양을 이제 전부 잡는다. */
      live: { t: '하객이 앞으로 모임 · 두 분을 가운데로', est: gatherSec(S), self: true, doing: 'move', duck: PARAM.duckMusic },
      post: [{ music: 'to', v: PARAM.duckMusic, ms: 2000 }]
    }));

    if (mode === 'console') {
      // 후반부(단체촬영·배웅) — 미리듣기에는 넣지 않는다. 고객이 들을 대상이 아니라 디렉터 진행이다.
      /* ★★[AFTER_PARTY 2026-08-08] 예식 뒤 30분을 세 토막으로. 옛 구조는 '단체촬영' 큐 하나(420초)였고
         그 문안이 *"스태프가 차례로 안내해 드리니 편안히 기다려 주시기 바랍니다"* 였다 — 사회자 없이
         나레이션이 이끈다는 결정과 어긋나고, 5차 리서치 실측(전체컷만 6~10분)과도 안 맞았다.
         ★live.est 근거: 전체컷 300(5분 · [DAY_PLAN]) · 가족 구도 300 · 인사 라운드 1200 · 마지막 240.
           코스에 따라 라운드가 늘어난다(본식이 짧으면 그만큼) — 그건 진행표가 현장에서 흡수한다.
         ★호명·연출은 여기 없다. 순서가 당일 유동적이라 D.PHOTOCUE 의 '골라 트는 판'이 맡는다. */
      /* ★★[ROUND_FIT 2026-08-09 · 2패스] 라운드는 손으로 더한 합이 아니라 **큐를 세어** 정한다.
         1차 판은 `_grFixed = 60+300+240+…` 처럼 고정 자리의 est 를 사람이 더했다. 하루 만에
         주석·리터럴·실제 큐 합이 셋 다 달라졌다(코드 세션 실측: 1230 · 990 · 930) —
         한 자리를 고치면 나머지를 같이 고쳐야 하는 구조는 반드시 어긋난다.
         이제 큐를 전부 밀어 넣은 **뒤에** live.est 를 합산해 남는 시간을 라운드로 준다.
         고정 자리 값을 바꾸면 라운드가 알아서 따라 움직인다. narr-photo-out 뒤의 IIFE 가 그 일을 한다.
         ★하한 10분 — 그 아래로는 '인사했다'가 성립하지 않는다(리서치 3차 · 테이블당 하한). */
      /* ★[TABLE_GREET_1008] 테이블 인사는 본식 넉넉 합(bodySec)에 들어 있어 아래 bodyMin 이 저절로 센다 — 단체 사진 몫이 그만큼 준다(별도 계산 없음) */
      /* ★★[GROUP_PHOTO · NO_TABLE_ROUND 2026-09-26 사장님 결정 · 코워크 회신 9/26 2-4 · 2-5] 단체 사진 40분 안의 모양.
         전체 하객 약 6분 + 꼭 담고 싶은 사진 둘까지 약 2분 → 가족 구도(한 구도 약 3분 · 불러 모아 주실 분)
         → 남는 시간은 자유 사진 → 두 분 숨 고르기 2분 → 마무리(환복).
         ★[PHOTO_THANKS 2026-09-26] 전체 사진 바로 뒤에 두 분 감사 인사(목례 · 약 1분)가 들어왔다 · 문 앞 배웅은 없앴다.
         ★없어진 것: 테이블 인사(narr-round-open · 두 갈래 모두) · «다 함께 마지막 한 장»(narr-final-warn · narr-final-call —
           첫 전체 사진에 합쳤다). 클립은 FILES 에 남긴다(번호를 지킨다). 되살리지 말 것.
         ★늦어진 날 줄이는 차례: 자유 사진 → 숨 고르기 → 뒤에 고른 구도. 마무리 시각은 지킨다.
         ★하루 배분은 코스와 상관없어 옛 코스도 같다. */
      /* ★★[PHOTO_GO2GO 2026-09-26 코워크 최종판 2-4 · 2-5] 사진 구간의 시간은 «GO 에서 다음 GO 까지(그 큐의 나레이션 포함)»다.
           목표 — 전체 하객 360 + 60 × 두 분이 적은 요청 수(모르면 480 · (26) 뒤 «하객이 앞으로 모임»부터 센다)
                  · 가족 구도 180 × 고른 구도 수(모르면 360 · 구도 둘 · SHORT_MIN 과 같은 가정) · 온라인 인사 120
                  · 자유 사진 = 남는 시간(최소 120 · 두 분 숨 고르기).
           ★엔진은 말(c.est)을 사람 구간(live.est)과 따로 더하는 구조다 — 그래서 아래 2패스가 사람 구간 = 목표 − 그 큐의 말 길이로 넣는다.
             회신 6 의 «말 시간 120초»는 거뒀다. 그래야 마이페이지(PHOTO_PRE 2 · PHOTO_ALL 6 + 요청) · SHORT_MIN 16 과 같은 셈이 된다.
           S.photoN(고른 구도 수) · S.photoWishN(적은 요청 수)은 관리자 «당일 콘솔» 단추가 단체 사진 트랙에서 싣는다. */
      var _pn = +S.photoN, _pw = (S.photoWishN === undefined || S.photoWishN === null || S.photoWishN === '') ? -1 : Math.max(0, Math.min(2, +S.photoWishN || 0));
      /* ★[PHOTO_THANKS 2026-09-26] 감사 인사 약 1분(말 · 목례 · 가실 분이 일어나는 시간)을 목표에 넣었다 — 자유 사진이 그만큼 준다. */
      var _thx = S.meal ? 'end-1a-farewell' : 'end-1c-thanks-nomeal';   // [THANKS_TEXT] 식사 있는 날 45 · 없는 날 110
      /* ★[WISH_AFTER_FAMILY_NI10 2026-11-05 이음매 NI10] 요청 사진 몫(wishSec)을 따로 둔다 — 요청 0 · 1 · 2 = 0 · 60 · 120초 · 미입력 = 미확정 여유 120(전체 360 + 120 = 종전 480) ·
           새 코스는 전체 사진 목표에서 빼고 가족 뒤 추가 촬영에 같은 초만큼 더한다(촬영 후 안내는 전체 한 장 직후 · 합은 그대로) · 옛 코스는 종전 */
      var _wishSec = _pw >= 0 ? 60 * _pw : 120;
      var _go = { 'end-0-photo': (_pw >= 0 ? 360 + 60 * _pw : 480), 'end-1a-farewell': 60, 'end-1c-thanks-nomeal': 60, 'narr-photo-split': (_pn > 0 ? 180 * _pn : 360), 'narr-online-in': 120 };
      /* ★★[SRC_ALL_1023 검토 144-4 · 사장님 10/23 «작가가 바로 진행»] 새 코스는 44(«여기서부터는 작가님이 안내해 드립니다»)를 틀지 않는다 — 26 «모두 단상 앞으로 모여 주시면» 뒤 작가가 바로 전체 하객 컷을 찍는다.
           전체 하객 사람 구간(모임 + 전체컷 + 꼭 담고 싶은 사진)은 26 의 사람 구간이 맡는다(아래 ROUND_FIT 이 목표를 그대로 준다) · 옛 코스는 종전 그대로 */
      var _photoOpen = !!(D.COURSES[S.course] && D.COURSES[S.course].open);
      /* ★[CLOSING_LINE_1031 검토 178] 새 코스 사진 구간은 소리 없는 동작 큐만 — 전체 하객(작가님이 모은다) → 가족 구도 → 자유 사진 → 촬영 마무리 · 디렉터 GO · 시간(_go · goFree)은 그대로 */
      if (_photoOpen) cues.push(cue({
        k: '_photo', blockN: '단체 사진', slug: '', act: true, actId: 'photo-all', name: '전체 하객 사진', text: '', est: 0, duck: -18,   /* ★[BGM_TIMING2_1101] 작가 육성 안내 −14 → −18(보컬 곡이면 −24) */
        note: '소리 없음 · 전체 단체 사진 한 장을 마치면 촬영 후 안내를 재생한다 [WISH_AFTER_FAMILY_NI10] · 두 분이 적은 꼭 담고 싶은 사진은 가족 사진 뒤(추가 촬영)',
        live: { t: '하객이 앞으로 모임 → 전체 하객 단체컷', est: _go['end-0-photo'] - _wishSec, self: true, doing: 'move', note: '작가님이 모아 바로 전체 하객 컷 [CLOSING_LINE_1031]' }
      }));
      /* ★★[END_FLOW_200] [END_FLOW_200 최종 · AFTER_BEFORE_FAMILY_200] 촬영 후 안내는 전체 단체 사진 직후 · 가족 사진 전(사장님 17:16 ~ 17:19 «가도 되는 타이밍») — 하객 모두가 계실 때 한 번 · 가족 구도는 이어서(소리 없음 · 사슬) */
      if (_photoOpen) { var _aps = afterPhotoOf(S); cues.push(cue({
        k: '_goodbye', blockN: '마무리', slug: _aps, name: '촬영 후 안내', text: EXTRA[_aps], duck: -14, fire: 'manual',
        hint: '전체 단체 사진을 마치면', note: '작가님이 전체 단체 사진(한 장)을 마치면 누른다 · 이어서 가족 사진 · 더 남고 싶은 분들과 추가 촬영(남은 사진 시간 동안 · 마지막 곡이 계속 흘러요) · 늦어진 날은 추가 촬영을 짧게(마무리 시각을 지킨다)',   // ★[END_FLOW_200 최종] 전체 단체 사진 직후 · 가족 사진 전
        post: [{ music: 'to', v: PARAM.duckMusic, ms: 1500 }]   /* ★★[AFTER_PHOTO_LOOP_1102 사장님 «음악도 계속 나와야지»] 안내 −14 → 끝나면 1.5초에 −8 → 가족 사진 · 추가 촬영이 끝나 진행 화면 ■ 끝내기까지 계속 · 끝내기 때만 3초에 잦아듦 · 자동 소거(옛 90초 → 20초) 없음 */
      })); }
      if (!_photoOpen) cues.push(cue({
        k: '_photo', blockN: '단체 사진', slug: '', act: true, actId: 'photo-all', name: '하객 모두와 한 장', text: '', est: 0,   /* ★[CREW_44_OFF_1106 대본 11/06 «작가님» 규칙] 옛 코스(숨김 · 초안 호환)도 44 «여기서부터는 작가님이 안내해 드립니다»를 틀지 않는다 — 소리 없는 동작 큐 · 시간(_go)은 그대로 · 되살리지 말 것 */   /* ★[PHOTO_CUE_NAME_1015 라운드 5] «하객컷»은 현장 말 — 콘솔 고객판 제목 · 다음 줄에 그대로 뜬다(블록 how 와 같은 말로) */ duck: -14,
        live: { t: '전체 하객 단체컷 → 두 분이 적은 꼭 담고 싶은 사진(골라 트는 판)', est: _go['end-0-photo'], note: '전체 하객 약 6분 + 꼭 담고 싶은 사진(두 분이 적은 만큼 · 하나에 1분 남짓) [GROUP_PHOTO] [WISH_COUNT]' }
      }));
      /* ★★[PHOTO_THANKS 2026-09-26 사장님 결정 · 코워크 «사장님 제안 둘» 1] 전체 사진 바로 뒤 — 두 분이 하객 모두께 함께 감사 인사(목례).
         가실 분은 여기서 식사 자리로 먼저 가시고, 가족 · 친구는 남아 사진을 더 남긴다. 옛 «문 앞에서 한 분 한 분 배웅»은 없앴다(되살리지 말 것).
         ★둘째 문장 뒤 3초 무음이 목례 자리다([THANKS_BOW] · 조립기가 넣는다). 한 큐 · 디렉터 GO 하나(앞 큐에 사람 구간이 있어 manual). */
      /* ★★[PHOTO_SEND_FIRST_1014 라운드 1 결정 · 사장님 10/14 «전부 추천대로»(아침 확인 6 «옮기기»)] 사진 보내기 안내(85)는 전체 사진 바로 뒤 · 감사 인사(110 · 45) 앞 —
           감사 인사 뒤에는 가실 분이 식사 자리 · 귀가로 먼저 가신다(PHOTO_THANKS) · 하객 모두가 계실 때 한 번 · 링크가 없으면 통째로 빠진다(감사 인사가 종전대로 디렉터 GO) */
      if (!_photoOpen && S.photoShare) cues.push(cue({   // [PHOTO_UP_1019] 옛 코스는 종전대로 링크 날 · ★[CLOSING_LINE_1031] 새 코스는 사진 구간 나레이션 0 — 사진 올리기는 마무리 멘트(264)가 말한다
        k: '_photo', blockN: '단체 사진', slug: 'narr-photo-send', name: '사진 보내기 안내',
        text: EXTRA['narr-photo-send'], duck: -14, hint: '전체 사진을 담고 나면',
        note: '하객 안내가 열린 날만 나간다(옛 코스는 사진 링크 날) · 이어서 두 분 감사 인사(사슬)'
      }));
      /* ★★[END_FLOW_1030 검토 167] 새 코스는 45 · 110 을 틀지 않는다(감사 인사는 닫는 인사가 맡는다 · 파일 · 목록은 그대로) — 그 큐가 맡던 가족 구도 진행 · 시간(_go)은 소리 없는 동작 큐(act)로 그대로 */
      if (_photoOpen) cues.push(cue({
        k: '_photo', blockN: '단체 사진', slug: '', act: true, actId: 'photo-family', name: '가족 구도', text: '', est: 0, duck: -18,   /* ★[BGM_TIMING2_1101] −14 → −18 */
        hint: '촬영 후 안내가 끝나면',   /* ★[AFTER_BEFORE_FAMILY_200] 촬영 후 안내 뒤 */
        note: '소리 없음 · 작가님이 가족 구도를 차례로 불러 모은다(호명은 골라 트는 판) · 그 밖의 분은 촬영 후 안내대로 식사 자리로 · 귀가',
        live: { t: '가족 구도(작가가 불러 모음 · 호명은 골라 트는 판)', est: _go[_thx], self: true, doing: 'move' }
      }));
      if (!_photoOpen) cues.push(cue({
        k: '_photo', blockN: '단체 사진', slug: _thx,
        name: S.meal ? '두 분 감사 인사 · 식사 자리로' : '두 분 감사 인사 · 귀가 인사', text: EXTRA[_thx], duck: -14,
        hint: '전체 사진을 담고 나면',
        note: '둘째 문장 뒤 3초 쉼에 두 분이 함께 목례 · 양가 직계 가족과 따로 사진 남길 분만 남음',
        live: { t: (S.meal ? '두 분 감사 인사(목례) · 양가 직계 가족과 따로 사진 남길 분만 남음 · 나머지는 식사 자리로'
                            : '두 분 감사 인사(목례) · 양가 직계 가족과 따로 사진 남길 분만 남음 · 나머지는 귀가') + (_photoOpen ? ' → 가족 구도(작가가 불러 모음 · 호명은 골라 트는 판)' : ''), est: _go[_thx], self: true, doing: 'move' }
      }));
      /* ★★[SPLIT_OFF_OPEN_1023 검토 148-1] 새 코스는 60(«자리를 지켜 주시기 바랍니다.»)을 틀지 않는다 — 45 · 110 «안내에 따라 이동» 뒤 «자리를 지켜» → 262 «가까이 오셔서»가 잇달아 하객이 헷갈렸다.
           가족 구도는 작가가 현장에서 부르는 일이라 녹음 줄이 없어도 된다 · 그 사람 구간(가족 구도 목표)은 감사 인사 줄이 함께 맡는다(아래 ROUND_FIT) · 옛 코스는 종전 그대로(44 · 65 와 같게) */
      if (!_photoOpen) cues.push(cue({
        k: '_photo', blockN: '단체 사진', slug: 'narr-photo-split', name: '나눠 담기 · 대기 안내', text: D.NARR.photoSplit, duck: -14,
        hint: '전체컷을 담고 나면',
        note: '★뒤 문장이 대기를 「알려진 대기」로 바꾼다 · 순번을 알려 주면 이탈이 준다(하버드)',
        live: { t: '가족 구도 · 불러 모아 주실 분과 함께(호명은 골라 트는 판)', est: _go['narr-photo-split'], self: true, doing: 'move' }
      }));
      if (!_photoOpen && S.digital) cues.push(cue({   // [END_FLOW_1030] 새 코스는 닫는 인사 바로 뒤(위)
        k: '_photo', blockN: '단체 사진', slug: 'narr-online-in', name: '온라인 인사', text: D.NARR.onlineIn, duck: PARAM.duckSpeech,   /* [MEANING_R1_1102 15] 나레이션 −16 · 두 분이 카메라에 말하는 2분은 −20 */
        note: '★[MIC_ROUTE] 두 분 마이크를 라이브로만 (현장 스피커 내림) · 끝나면 라이브 종료 + 마이크 off',
        live: { t: '온라인 인사 2분 → 라이브 종료 · 마이크 off', est: _go['narr-online-in'], self: true, doing: 'say', duck: -20 }
      }));
      var _freeOpen = !!(D.COURSES[S.course] && D.COURSES[S.course].open);   // [PHOTO_FREE_OPEN_1019]
      if (!_freeOpen) cues.push(cue({   // ★[SRC_ALL_1023 검토 144-4] 새 코스는 65(«사진 속에 그대로 남았습니다»)를 틀지 않는다 — 나눠 담기 · 온라인 인사 뒤 262 자유 사진 여는 말로 바로
        k: '_final', blockN: '단체 사진', slug: 'narr-photo-out', name: '사진 닫는 말', text: D.NARR.photoOut, duck: -12,
        note: '★예식 전체에서 마지막으로 나가는 감정이다(피크엔드) · 없으면 마무리 인사로 끝난다',
        live: { t: '자유 사진 · 남는 시간만큼 · 두 분 숨 고르기 포함', est: 0, self: true, doing: 'move' }   // 옛 코스는 종전 그대로(65 가 자유 사진)
      }));
      /* ★[PHOTO_FREE_OPEN_1019 검토 133-3] 262 자유 사진 여는 말 — 새 코스만 · 65 에 사슬로 이어 «이제 무엇을 해도 되는지»를 말한다(자료 DD 폐식사 템플릿 2) · 자유 사진(사람 순간)은 이 줄이 맡는다 */
      /* ★★[POST_FLOW_200 검토 200 · 200 보충 2 A] 새 코스의 «추가 촬영»(옛 자유 사진 · actId photo-free 그대로)은 촬영 후 안내 «뒤»로 옮겼다 — 단체 사진(전체 → 가족) → 촬영 후 안내 → 추가 촬영.
           아래 _goodbye 자리에서 넣는다 · 남는 시간(goFree)은 ROUND_FIT 이 _goFreeOpen 에 적어 둔다. 여기로 되돌리지 말 것 */
      /* [ROUND_FIT 2패스 본체 · GROUP_PHOTO · PHOTO_GO2GO] 단체 사진 창 = 본식이 끝난 뒤((26) 말이 끝난 뒤)부터 마무리 GO 까지.
         남는 시간(자유 사진) = (40 − 본식 넉넉 합) − 목표 합(전체 하객 · 가족 구도 · 온라인 인사) · 최소 120초(두 분 숨 고르기).
         ★(108) · (26) 의 말과 목례 · 박수는 본식(닫는 인사 TIME)에 들어 있어 여기서 세지 않는다 — (26) 뒤 «하객이 앞으로 모임»은
           전체 하객 사진 목표 안이다(전체 하객 약 6분에 모이는 시간도 든다). 온라인 날도 받는 큐는 (65, narr-photo-out) 하나다. */
      var _goFreeOpen = 0;   // [POST_FLOW_200]
      (function () {
        var bodyMin = D.COURSES[S.course].open ? Math.round(O.bodySec(S)[1] / 60) : (D.MIN.base[S.course] || D.MIN.base.damback);
        var budget = (D.DAY.total - D.DAY.ready - D.DAY.snap - D.DAY.farewell) - bodyMin;   // 분 · 단체 사진 몫
        var by = {}, i;
        for (i = 0; i < cues.length; i++) by[cues[i].slug] = cues[i];
        for (i = 0; i < cues.length; i++) if (cues[i].actId) by['@' + cues[i].actId] = cues[i];   // [CLOSING_LINE_1031] 소리 없는 동작 큐는 actId 로 찾는다
        var goals = 0; for (var g in _go) if (by[g] || (g === 'end-0-photo' && by['@photo-all']) || ((g === 'narr-photo-split' || g === _thx) && _photoOpen)) goals += _go[g];   // [CREW_44_OFF_1106] 전체 하객 목표는 소리 없는 큐(@photo-all · 새 · 옛 코스 모두)가 든다   // [END_FLOW_1030] 감사 인사 큐는 소리 없는 가족 구도 큐가 이어받는다(목표 그대로)
        if (_photoOpen && by[closingOf(S)]) { var _pp = by[closingOf(S)]; goals += Math.max(0, Math.round((_pp.est || 0) * (1 - String(D.NARR.close || '').length / Math.max(1, String(_pp.text || '').length)))); }   // ★[CLOSING_LINE_1031] 마무리 멘트가 26 보다 긴 몫 — 40분 셈에 마무리 길이(26 의 말은 닫는 인사 시간에 이미 있다)   // ★[END_FLOW_1030] 사진 전 안내가 26 보다 긴 몫(약 40초 − 26) — 26 의 말은 닫는 인사 시간에 이미 있다   // [SPLIT_OFF_OPEN_1023] 새 코스의 가족 구도 목표는 감사 인사 줄이 든다   // [SRC_ALL_1023] 새 코스의 전체 하객 목표는 26 이 든다
        var goFree = Math.max(120, budget * 60 - goals);
        var gather = (by['narr-close'] && by['narr-close'].live && by['narr-close'].live.est) || 0;
        function fit(c, goal, pre) { if (c && c.live) c.live.est = Math.max(10, Math.round(goal - (pre || 0) - (c.est || 0))); }
        var _pc = _photoOpen ? by['@photo-all'] : null;   // [CLOSING_LINE_1031] 전체 하객 사진(소리 없음)   // [END_FLOW_1030] 다이닝은 있는데 266 셋(식사 자리 · 예약 시각 · 하객 안내) 중 하나라도 빈 날은 26 이 사진 전 안내 자리 [PHOTO_PRE_PICK_1030]
        if (_photoOpen) { if (_pc && _pc.live) _pc.live.est = Math.max(10, _go['end-0-photo'] - _wishSec); }   /* [WISH_AFTER_FAMILY_NI10] 전체 사진 = 전체 한 장 몫만(요청 몫은 추가 촬영으로) */   // [SRC_ALL_1023] 26 의 말은 본식 몫 · 사람 구간 = 모임 + 전체 하객 목표 그대로
        else fit(by['@photo-all'], _go['end-0-photo'], gather);   // [CREW_44_OFF_1106] 옛 코스도 소리 없는 큐
        var _fam = _photoOpen ? by['@photo-family'] : by[_thx];   // [END_FLOW_1030] 새 코스는 소리 없는 가족 구도 큐
        fit(_fam, _go[_thx] + (_photoOpen ? _go['narr-photo-split'] : 0));   // [PHOTO_THANKS] · [SPLIT_OFF_OPEN_1023] 새 코스는 가족 구도까지
        if (_photoOpen && _fam && _fam.live) _fam.live.famGoal = _go['narr-photo-split'];   // [SPLIT_OFF_OPEN_1023] 그 안의 가족 구도 목표(검사 · 콘솔이 읽는다)
        fit(by['narr-photo-split'], _go['narr-photo-split']);
        fit(by['narr-online-in'], _go['narr-online-in']);
        var _fc = _photoOpen ? by['@photo-free'] : by['narr-photo-out'];   // [PHOTO_FREE_OPEN_1019] 옛 코스는 65 · ★[CLOSING_LINE_1031] 새 코스는 소리 없는 자유 사진
        fit(_fc, goFree, 0);
        if (_fc && _fc.live) _fc.live.goFree = goFree;   // 콘솔 · 검사가 읽는 «자유 사진 목표»(말 포함)
        _goFreeOpen = goFree + (_photoOpen ? _wishSec : 0);   // [POST_FLOW_200] 새 코스 추가 촬영(촬영 후 안내 뒤)이 쓴다 · [WISH_AFTER_FAMILY_NI10] 요청 몫을 같은 초만큼 더한다(goals 에 이미 들어 있어 goFree 에서 다시 빼지 않는다 · 합 그대로)
      })();
      /* ★★[ONLINE_ALREADY_ENDED 2026-08-16 사용자 지적] 배웅에서 온라인을 갈라 말하지 않는다.
         사용자 원문: *"본식끝나고 온라인 화면도 종료 한다고 우리 정했잖아 이건 그걸기억못하는듯한 진행인데"*
         결정(개편_진행판.md 「라이브는 온라인 인사에서 끝낸다」): 온라인 인사 → 두 분 마무리 인사 →
         **라이브 종료 · 마이크 off** → 이후는 현장만. 다시 켜지 않는다("○시에 다시 만나요"는 지킬 수 없는 약속).
         그런데 배웅은 그보다 한참 뒤다. 거기서 「화면으로 함께해 주신 분들께도 곧 인사드리겠습니다」라고 하면
         ①듣는 사람이 이미 없고 ②이미 끝난 인사를 «앞으로 하겠다»고 약속한다. 두 겹으로 틀렸다.
         ★그래서 digital 갈래를 접는다 — 온라인이 있든 없든 **현장 배웅은 같다.**
           온라인 하객에게 남은 것은 편지 칸뿐이고, 그건 페이지가 맡는다(방송만 끝내고 페이지는 남긴다).
         ★되살리지 말 것 — 되살리려면 「라이브를 배웅까지 켜 둔다」는 결정이 먼저 바뀌어야 한다. */
      /* ★★[PHOTO_THANKS 2026-09-26] 45(감사 인사)는 단체 사진 안으로 옮겼다(전체 사진 바로 뒤). 마지막 20분은 «배웅»이 아니라 «마무리»(환복)다.
         ★88 guide-meal 은 틀지 않는다 — 근거(«나가시는 길에 입구에서 안내» = 문 앞 배웅 줄)가 없어졌고, 식사 자리는 45 가 말한다. 되살리지 말 것. */
      /* ★[PHOTO_ASK] 끝에 두는 이유 — 단체촬영·인사 사진이 **다 끝난 뒤**다.
         그때가 하객 손에 사진이 가장 많다. 링크가 없으면 통째로 빠진다.
         ★[PHOTO_THANKS 2026-09-26] 이제 여기서 듣는 분은 남은 가족 · 친구다(가실 분은 감사 인사 뒤 식사 자리로 먼저 가셨다). 자리는 코워크 제안으로 올렸다. */
      /* ★[PHOTO_SEND_FIRST_1014] 85 는 위(전체 사진 바로 뒤 · 감사 인사 앞)로 옮겼다 — 여기 두면 가실 분이 먼저 가신 뒤라 정작 사진을 가장 많이 찍은 하객이 못 듣는다 */
      /* ★[CLOSING_LINE_1031 검토 178] 새 코스는 47(감사 · 귀가 인사)을 마무리 멘트 첫머리에서 이미 말했다 — 사진 뒤는 소리 없는 «촬영 마무리»(음악만 내린다) · 옛 코스는 종전 그대로 */
      /* ★★[AFTER_PHOTO_191 검토 191 · 191 정정 사장님 «사진은 촬영 작가님이 컨트롤»] 촬영 후 안내 — 작가님이 예정된 촬영을 모두 마치면 진행 화면에서 누른다(소리 없던 «촬영 마무리» 자리) ·
           식사(예약 시각 ±) · 경로 하나(하객 안내 · 현장 디렉터) · 두고 가시는 물건 · 식사 · 카페가 없는 날만 «조심히 돌아가세요» · 본식 시간 셈(상한)에 들지 않는다(사진 뒤 · 마무리 몫) */
      /* ★★[POST_FLOW_200 검토 200 · 200 보충 2 A] 추가 촬영 — 촬영 후 안내 뒤 · 원하시는 분들과 · 소리 없음(작가님 진행) · 남은 사진 시간 동안 · 마지막 곡이 계속 흘러요(목록으로 이어 틂 · ■ 끝내기에서만 잦아듦 [LAST_SONG_WORDS_204]) · 이름은 RitualOpen.POST_FLOW */
      if (_photoOpen && _freeOpen) { var _px = { n: '추가 촬영' }; cues.push(cue({   /* ★[AFTER_BEFORE_FAMILY_200] 콘솔은 가족 구도 · 추가 촬영이 따로 큐 — 화면 한 줄 «가족 사진 · 추가 촬영»(POST_FLOW _extra)이 둘을 묶는다 */
        k: '_goodbye', blockN: '마무리', slug: '', act: true, actId: 'photo-free', name: _px.n, text: '', est: 0, duck: -12, endHold: true,   /* [AFTER_PHOTO_LOOP_1102] 새 코스 마지막 큐 — 저절로 끝내지 않는다(■ 끝내기까지 음악) */
        hint: '가족 사진을 마치면',   /* ★[AFTER_BEFORE_FAMILY_200] */
        note: '가족 사진 뒤, 두 분이 적은 요청 사진과 추가 촬영을 진행한다 [WISH_AFTER_FAMILY_NI10]',
        live: { t: _px.n + ' · 원하시는 분들과 · 남는 시간만큼', est: Math.max(10, _goFreeOpen), goFree: _goFreeOpen - _wishSec, wishSec: _wishSec, self: true, doing: 'move' }   /* [WISH_AFTER_FAMILY_NI10] goFree = 남는 시간(자유 사진 목표 · 종전 뜻) · wishSec = 옮겨 온 요청 몫 · est = 둘의 합 */   // [ROUND_FIT] 2패스가 남는 시간을 준다(옛 자유 사진 몫 · _goFreeOpen)
      })); }
      if (!_photoOpen) cues.push(cue({
        k: '_goodbye', blockN: '마무리', slug: 'end-2-goodbye', name: '마무리 · 귀가 인사', text: EXTRA['end-2-goodbye'], duck: -14,
        /* ★[WF_FINDINGS 2026-09-12] 「하객 대부분이 나가시면」이었는데 바로 아래 note 가
           「하객이 듣는 마지막 소리」다. 대부분 나간 뒤에 틀면 정작 대부분이 못 듣는다 — 두 줄이
           서로 모순이었다. 문안도 「끝까지 함께해 주셔서」·「돌아가시는 길」이라 나가는 «중»인
           사람에게 하는 말이다. 배웅 줄이 만들어질 때 나가야 수신자와 실제 청자가 같아진다. */
        /* ★[FREE_TO_FAREWELL 2026-09-26 코워크 최종판 2-4 → PHOTO_THANKS] 자유 사진은 디렉터 GO 로 끝난다 — 늦어진 날은 자유 사진을 일찍 끝내고 여기로(마무리 시각을 지킨다). */
        hint: '자유 사진이 끝나면',   // [PHOTO_THANKS 2026-09-26] 배웅 줄이 없어졌다 — 남은 가족 · 친구와 사진을 마치면 GO(앞 큐에 사람 구간 · manual)
        note: '남은 분들이 듣는 마지막 소리 · 두 분은 이어서 편하게 환복 · 늦어진 날은 자유 사진을 일찍 끝내고 GO(마무리 시각을 지킨다)',
        post: [{ music: 'to', v: PARAM.duckMusic, ms: 1500 }, { wait: PARAM.goodbye.outroHoldMs }, { music: 'to', v: PARAM.duckOff, ms: PARAM.goodbye.outroFadeMs }]   /* ★[BGM_TIMING_1101] 마지막 곡이 피어난다 — 나레이션 끝 1.5초에 −8 → 90초 → 20초 소거(종전 −14 그대로 90초) */
      }));
    }

    // ★CUE_FIRE_RULE 적용 — 앞 큐에 사람 구간이 있으면 수동, 없으면 자동 체인.
    //   ①fire를 이미 직접 정한 큐(01 문 열림 · 02~04 시각)는 건드리지 않는다
    //   ②체인은 다음 '수동 지점'에서 반드시 멈춘다 = 러너가 fire!=='chain'을 보면 정지(안전 규칙 1)
    /* ★[DECL_SEAT_GO_NI09 2026-11-05 이음매 NI09] 255(읽은 분 자리로) 뒤 실제 다음 순서가 테이블 인사(131) · 축배 앞 이음말(249)이면 그 첫 줄을 디렉터 GO 로 —
         종전엔 사슬이라 읽은 분이 자리로 가는 동안 다음 말이 겹쳤다 · 바로 닫는 날은 닫는 인사가 이미 GO(그대로) · 249 뒤 잔 준비 GO · 닫는 인사의 원래 조건도 그대로 */
    for (var ds = 0; ds < cues.length - 1; ds++) if (cues[ds].slug === 'bridge-b9-declare-seat-end' && /^(narr-table-in|bridge-b13-toast-stay)$/.test(cues[ds + 1].slug || '') && !cues[ds + 1].fire) { cues[ds + 1].fire = 'manual'; cues[ds + 1].hint = '선언하신 분이 자리로 돌아가면'; }
    for (var i = 0; i < cues.length; i++) {
      var c = cues[i], prev = cues[i - 1];
      if (!c.fire) c.fire = (i === 0 || (prev && prev.live)) ? 'manual' : 'chain';
      /* [CLAP_GO · LOOK_HOLD] 사람 순간이 «다음을 누를 때»를 스스로 안다 — 박수 · 첫 모습 */
      if (c.fire === 'manual' && prev && prev.live && prev.live.hintNext) { c.hint = prev.live.hintNext; if (prev.live.applause) c._clapGo = 1; }   // [CLAP_SOFT_NI05] 박수 GO 표시 — 고른 멘트가 박수를 청하는지는 예시 글을 얹은 뒤 본다
      if (c.fire === 'manual' && !c.hint && prev && prev.live) c.hint = prev.live.t + ' 후';
      /* [CLAP_GO] 박수 동안 올려 둔 음악은 GO 뒤 1.5초에 걸쳐 내린다(종전 선언 post 의 toLetterMs 와 같은 값) */
      if (prev && prev.live && prev.live.applause) c.fadeMs = PARAM.declare.toLetterMs;
      c.idx = i;
    }
    /* ★[BOW_NEXT_NI01 2026-11-05 이음매 NI01] 맞절 뒤 준비 힌트는 «어디로 가나»에 맞춘다 — 맞절은 서로 눈맞춤으로 끝나 «다시 앞을 보면»은 틀린 신호였다.
         하객 쪽으로 돌아서는 안내(B8 · 감사 인사 · 감사문 서약)가 다음이면 «맞절을 마치면» · 마주 선 채 이어지는 서약 · 반지 · 서로에게 편지면 «맞절을 마치고 서로 마주 선 자세를 바로 하면».
         그 밖(부모님께 인사 · 각자 부모님께 편지)은 종전 힌트 그대로 · 녹음 · 동작 순서는 바꾸지 않는다(디렉터 힌트만) */
    for (var bw = 0; bw < cues.length - 1; bw++) {
      var bwc = cues[bw], bwn = cues[bw + 1];
      if (!(bwc.k === 'matjeol' && bwc.live && bwn.fire === 'manual' && bwn.hint === bwc.live.hintNext)) continue;
      if (bwn.slug === 'bridge-b8-face-guests' || bwn.ex === 'narr-welcome-in-face' || /향해 서/.test(bwn.text || '')) bwn.hint = '맞절을 마치면';   // [SEAM_WORD_1107 J06] 하객 쪽으로 서는 안내가 감사 인사 첫머리(350 · 예시 215)에 들어왔다 — 244 와 같은 힌트
      else if (bwn.k === 'vow' || bwn.k === 'ring' || (bwn.k === 'letter' && O.chipOf('letter', S) === 'each')) bwn.hint = '맞절을 마치고 서로 마주 선 자세를 바로 하면';
    }
    cues.forEach(function (c) { if (!/^letter-(each|parent)$/.test(c.slug || '') || /마주|바라보/.test(c.hint || '')) return; var _lfh = letterFaceHint(S); if (_lfh) c.hint = c.hint ? c.hint + ' · ' + _lfh : _lfh; });   // [B2_NA_14] 맞절 뒤 방향 힌트(BOW_NEXT_NI01)가 이미 말하면 그대로

    /* ★[OPEN_GAP_1014 라운드 3] 개식 선언(137) 뒤 다음 줄(식전 영상 소개 · 영상을 뺀 날은 화촉 · 입장)은 3초 쉬고 사슬 —
         순서(화제)가 바뀌는 자리(자료 G2 5-2 «3 ~ 3.5초») · «…예식을 시작하겠습니다»는 자료가 박수와 함께 쓰는 말이라(BB ⑥) 청하지 않아도 손뼉이 나올 수 있다 */
    for (var og = 0; og < cues.length - 1; og++) {
      /* ★[OPEN_GAP_CHIP_1019 검토 139-2] 4.5초는 박수를 청하는 칩(힘차게 · 담백하게 · 다정하게)에만 — 박수를 청하지 않는 칩(격식 있게 · 뭉클하게 · 차분하게)은 3초(OPEN_GAP_1014 값) ·
           뭉클하게 뒤 4.5초 정적이 영상 소개를 따로 떨어진 두 번째 안내로 들리게 했다 · 판정은 고른 예시 글에 «박수»가 있나 */
      if (cues[og].slug === 'narr-open' && (cues[og + 1].fire === 'chain' || (cues[og].live && cues[og].live.applause)) && !cues[og + 1].gapMs) cues[og + 1].gapMs = openAsksClap(S, (O.narExCue && EXTRA[O.narExCue(S, 'narr-open')]) || cues[og].text || EXTRA['narr-open'] || '') ? 4500 : 3000;   /* ★[SOURCE_FIRST_1016] 개식이 자료 BB 3 «여러분의 박수와 함성으로 시작하겠습니다!»로 박수를 청한다 — 박수가 잦아들 만큼(자료 G2 5-3 «4 ~ 5초») 3 → 4.5초 */
    }
    /* [OPEN_CLAP_GO_1019] 영상 소개는 BUILD.prevideo 가 새 코스에서 'chain' 을 박아 둔다 — 개식 줄에 박수 사람 순간이 있으면 여기서 디렉터 GO 로(힌트 · 음악 내림 fadeMs 는 위 [CLAP_GO] 고리가 이미 싣는다) · 미리 듣기는 아래에서 사슬(위 4.5초)로 돌아간다 */
    for (var oc = 0; oc < cues.length - 1; oc++) {
      if (cues[oc].slug === 'narr-open' && cues[oc].live && cues[oc].live.applause) { var _ocN = cues[oc + 1]; _ocN.fire = 'manual'; _ocN.hint = cues[oc].live.hintNext; }
    }
    /* ★★[PREVIDEO_AFTER_1101 사장님 «BGM 이 멈추고 식전 영상 소개 멘트가 나오는 게 집중도를 올릴 수 있을 것 같아»] 식전 영상은 음악 없이 —
         소개 큐: 하객 맞이 곡을 2초에 −90 → 정적 1초 → 소개(음악 없이) · 영상(live −90 그대로) · 받는 말도 음악 없이(올림 없음) ·
         받는 말 뒤 화촉 순간: 이음말(b14)도 음악 없이 · 화촉 첫 큐는 무음에서 M2 를 −8 로 6초 앞서 올린 뒤 멘트(leadDb · goLeadMs · 콘솔이 읽는다) ·
         고객 미리 듣기는 같은 큐 크기(dk −90)를 읽어 «무음 첫 줄»(2초 + 1초)로 · 식전 영상이 없는 날은 그대로 · 개식사(narr-open)는 건드리지 않는다 */
    cues.forEach(function (c) { if (c.slug === 'narr-close-bow') c.fadeMs = 2000; });   /* [MEANING_R1_1102 14] cue() 가 fadeMs 를 싣지 않아 여기서 */
    /* ★★[MEANING_R1_1102 원칙] 뜻으로 맞는 음악 — 기다림 · 이동 · 박수 · 행동 = 음악이 받친다(−8 ~ −12) · 나레이션 = 말 아래(−16 · 보컬 곡 −22) ·
         두 분 · 손님이 직접 말함 = −20 또는 정적 · 의식의 경계(예식 시작 · 영상 · 선언 · 축가 · 예식 끝)는 앞 음악을 내리고 정적 → 새 장면은 새 곡을 무음에서 ·
         미리 듣기(②) · 연습 · 당일 콘솔은 이 큐 값 한 표를 읽는다(따로 적지 않는다)
       4 맞절 → 감사 인사 이음말(b8) −16 · 5 선언 박수 뒤 b3 · b9 −16(박수 −8 에서 0.8초에 내림) · 9 축가 → 부모님께 인사 이음말(b12) −16 → 줄 끝 1.5초에 정적 → 정적 1초 → 부모님께 인사 곡 무음에서 6초 앞서 */
    for (var mr = 0; mr < cues.length; mr++) {
      var _mc = cues[mr], _ms = _mc.slug || '';
      /* 1 · 17 · 20 개식사 = «예식 시작» 경계 — 하객 맞이 곡을 2초에 내리고 정적 1초 → 개식사 · 박수(live)는 음악 없이 → (식전 영상 있으면 위 PREVIDEO_AFTER)
           없으면 화촉 이음말(b14)도 정적 · 화촉 첫 큐에서 정적 1초 뒤 무음에서 M2 를 6초 앞서 · 화촉도 영상도 없으면 입장 앞 이음말(b7)은 정적 위(하객 맞이 곡이 돌아오지 않는다) */
      if (_ms === 'narr-open') { _mc.duck = PARAM.duckOff; _mc.fadeMs = 2000; _mc.goLeadMs = Math.max(_mc.goLeadMs || 0, 3000); if (_mc.live) _mc.live.duck = PARAM.duckOff;
        for (var mo = mr + 1; mo < cues.length; mo++) { var _mo = cues[mo];
          if (_mo.k === 'prevideo' || _mo.k === 'entry') break;
          if (/^bridge-/.test(_mo.slug || '')) { _mo.duck = PARAM.duckOff; continue; }
          /* ★★[GAP_SWEEP_GO_1122 대표님 11/22 23:15 «나머지는 추천대로» ③] 개식 바로 뒤 사슬로 이어지는 화촉 여는 말(이음말 없이 · «담백하게» 등 · 영상 없는 날) — «음악만 6초 먼저»를 걷고
               승인한 쉼(OPEN_GAP_CHIP_1019 3초 · 말끝 → 말머리) 그대로 · 화촉 곡은 여는 말 아래에서 3초에 걸쳐 오른다(248 → 141 TRIBUTE_GAP 과 같은 규칙) ·
               이음말(263)이 사이에 있는 날(가족 판 ②)은 대표님 «지금 방식 유지 · 쉼만 조금 줄이고 · 곡은 하이라이트에서» — 판을 고른 뒤 따로(그때까지 종전 그대로) · 박수 뒤 GO 로 여는 날은 종전 그대로 */
          if (_mo.k === 'candle' && _mo.fire === 'chain' && mo === mr + 1) { _mo.gapMs = Math.max(_mo.gapMs || 0, 1000); _mo.fadeMs = 3000; break; }
          if (_mo.k === 'candle') { _mo.goLeadMs = Math.max(_mo.goLeadMs || 0, 6000); _mo.leadDb = PARAM.duckMusic; _mo.gapMs = Math.max(_mo.gapMs || 0, 1000); break; } } }
      if (_ms === 'bridge-b8-face-guests') _mc.duck = PARAM.duckSpeech;
      if (_ms === 'bridge-b3-clap-thanks' || /^bridge-b9-declare-seat-end/.test(_ms)) { _mc.duck = PARAM.duckSpeech; _mc.fadeMs = 800; }
      if (_ms === 'bridge-b12-tribute-calm') { _mc.duck = PARAM.duckSpeech; _mc.post = [{ music: 'to', v: PARAM.duckOff, ms: 1500, free: (cues[mr + 1] || {}).k === 'tribute' }];   /* ★[TRIBUTE_GAP_1122] 이름 줄로 이어지는 날 — 1.5초 내림은 걸어 두고 사슬 쉼(1.2초)을 바로 센다(기다리면 말 사이 2.7초였다) */
        var _mn = cues[mr + 1]; if (_mn && _mn.k === 'tribute') { _mn.gapMs = Math.max(_mn.gapMs || 0, 1200); _mn.fadeMs = 3000; } }   /* ★★[TRIBUTE_GAP_1122 대본 · 대표님이 고른 시범 판 소리] 248 말끝 → 1.2초 → 이름 줄 — 옛 «음악만 6초 먼저(−8 · goLeadMs 6000 · leadDb)»는 걷었다(라이브 실측 말 사이 8.7초였다) · 곡은 이름 줄 아래에서 함께 3초에 걸쳐 오른다(fadeMs · 크기는 이름 줄 duck) · 크기 · 오르는 길이는 BGM 방과 맞춘다 */   // ★[TRIBUTE_GO_1122 ③] 248 → 이름 줄 1.0 → 1.2초(시범 판 pilot_1122 n141e · 말끝 → 말머리)
    }
    /* ★★[MEANING_R2_1102 원칙 · 사장님 «도착에서 잦아듦으로 고쳐» · «이런 포인트들을 식순 전체에 녹여»] (위 MEANING_R1 원칙에 더한다)
         행진 · 이동은 음악이 끌어올린다 / 두 분이 멈춰 서서 하는 의식(맞절 등)은 음악을 빼서 «조용한 고점»(박수가 빈자리를 채운다) ·
         곡은 «장면 경계»에서만 바뀐다(행동 줄 · 두 분이 말하는 줄 도중에 목록이 다음 곡으로 넘어가지 않는다 · bgm-bed listArm · 콘솔 listGo) ·
         엄숙 → 기쁨으로 바뀌는 자리(성혼 선언 뒤)는 앞 곡을 잇지 않고 새 곡으로 올린다 · 미리 듣기(②) · 연습 · 당일 콘솔은 한 표 */
    for (var r2 = 0; r2 < cues.length; r2++) {
      var _rc = cues[r2], _rs = _rc.slug || '';
      /* [ENTRY_HUSH] 입장 직전 숨 고르기 — 나레이션 −16 · 줄 끝에서 화촉 곡을 2초에 −90 → 정적 1초 → 입장 곡은 무음에서 입장 구호 아래 −12 (겹침 0) */
      var _rp = cues[r2 - 1] || null, _rpq = !_rp || ((_rp.live && _rp.live.duck != null ? _rp.live.duck : _rp.duck) <= -60);   /* 앞 큐가 정적으로 끝났나(화촉이 없는 날 개식사 뒤 등) */
      /* [ENTRY_HUSH] b7 은 아래(식전 영상 정리 뒤 · SEAM_BG01)에서 */
      /* [ENTRY_SETTLE] 입장 곡은 «도착에서 잦아듦» — 도착 멘트 시작부터 4.5초에 걸쳐 −90(박수 아래로 · 음성은 기다리지 않는다 fadeWith) · 맞절 안내 · 맞절 = 정적 */
      if (_rs === 'narr-entry-arrive') { _rc.duck = PARAM.duckOff; _rc.fadeMs = 4500; _rc.fadeWith = true; }
      if (_rc.k === 'matjeol' && _rs === 'narr-entry-bow') { _rc.duck = PARAM.duckOff; if (_rc.live) _rc.live.duck = PARAM.duckOff; }
      /* [ENTRY_SETTLE] 하객을 향해 서시겠습니다(b8) = 정적 → 줄 끝에서 감사 인사 곡을 무음에서 뜸(6초 앞서 −8 · 종전 3초 겹침 대신) */
      if (_rs === 'bridge-b8-face-guests' && _rp && _rp.k === 'matjeol') { _rc.duck = PARAM.duckOff;   /* 맞절 바로 뒤만 — 편지 끝 이음말(b8 · 편지 «음악과 함께» 곡 아래)은 그대로 */ var _rn = cues[r2 + 1]; if (_rn && _rn.k === _rc.k) { _rn.gapMs = Math.max(_rn.gapMs || 0, 1200); _rn.fadeMs = 3000; } }   /* ★★[GAP_SWEEP_GO_1122 대표님 11/22 23:15 «추천대로» ①] 맞절 뒤 «하객 쪽으로»(244) → 다음 줄(감사문 133 · 감사 인사 여는 말) — «음악만 6초 먼저(−8)»를 걷고 말끝 → 1.2초(안내 흐름) → 다음 줄 · 곡은 그 줄 아래에서 3초에 걸쳐 오른다(TRIBUTE_GAP 과 같은 규칙 · 옛 7초) */
      /* ★[SEAM_WORD_1107 J06 · FACE_LEAD_1107] 350(«…향해 서주시기 바랍니다» 가 첫머리)이 맞절 바로 뒤 — b8 이 하던 «무음에서 감사 인사 곡을 뜸(6초 앞서 −8 · 정적 1초)»을 350 이 받는다 */
      /* ★[LAYER7_FACE_LEAD_1110] 7층과 하나로 — 6초 앞 −8(leadDb) 은 그대로 · 말 크기로 내리는 끝은 콘솔 · 미리 듣기 모두 «내림 1.6초 + 다 낮아진 뒤 0.4초»(_ldL · lpLead)라 첫 말 0.4초 앞에 −15 · 입장 받는 말 144 → 맞절 사슬 2초(LAYER7_DUCK_1108) */
      if (_rc.k === 'welcome' && _rs !== 'bridge-b8-face-guests' && _rp && _rp.k === 'matjeol' && /향해 서/.test(_rc.text || '')) {   /* ★[THANKS_LEAD_FIX_1122] 감사문 날 이음말 244(k welcome · «향해 서»)는 이 규칙 밖 — 걸리면 피아노가 4초 켜졌다 6초 꺼지고 133 앞에서 다시 켜졌다(콘솔 실측) · 뜸은 위 b8 규칙이 133 에 싣는다 */ _rc.goLeadMs = Math.max(_rc.goLeadMs || 0, 6000); _rc.leadDb = PARAM.duckMusic; _rc.gapMs = Math.max(_rc.gapMs || 0, 1000); }
      /* [DECLARE_LIFT] 성혼 선언 뒤 축하 박수 = 새 곡 — 덕담(다음 순간) 곡 · 없으면 목록 다음 곡을 강조 자리에서 −8 로 0.6초에(엄숙 → 기쁨 · 앞 곡을 멈춘 자리부터 되살리지 않는다) */
      if (_rs === 'narr-declare-family-out' && _rc.live) { _rc.live.newSong = true; _rc.live.upMs = 600; }
      /* [TRIBUTE_WALK] 부모님께 걸어가는 동작 −12(이동은 음악이 받침) → 두 분이 말하는 차례 −20 그대로 */
      /* ★[TRIBUTE_DUCK_OWNER_1115 2026-11-15 대표님 «추천대로» · BGM 결정 카드 ③ A] 부모님께 인사 구호(143 · 145) · 포옹을 청하는 줄(256) 아래 음악 −12 는 설계값 그대로 — 일반 말 아래 −15 로 맞추지 않는다(15초 견본에서 말소리가 음악보다 20 dB 넘게 위 · 걷기 · 인사로 이어지는 흐름) */
      /* ★★[TRIB_SAY_145_1214 2026-12-14 대표님 결정 ⓐ «멘트 밑 음악은 깔되 −14.5로 조금 더 낮추기» · CEO 08:02 · 위 1115 의 −12 를 덮는다] 인사 구호(143 · 145) · 포옹 청하기(256) 멘트 아래만 −12 → −14.5 ·
           곡은 그대로 «부모님께 인사»(M5) · 무음 아님 · 멘트가 끝난 뒤 인사 · 포옹 동작(live)은 −12 그대로(부모님 헌정 cue 에서 live.duck 을 적어 둔다 · :1014 자동 채움이 −14.5 를 넣지 않게) */
      if (/^tribute-in/.test(_rs) && _rc.live) _rc.live.walkDuck = PARAM.duckMove != null ? PARAM.duckMove : -12;
      /* ★[WALK_LIVE_DUCK_1116 BGM 섹션 · GPT 라운드 2 새 1] «말없이» 인사(사람 구간 = 걷기 · 인사 · 포옹뿐 · doing move)는 사람 구간 크기도 걷기 값(−12) — 콘솔은 live.duck 을 읽어 종전엔 큐 값(−15)이 났고 미리 듣기(walkDuck)와 갈렸다 · «말로 인사»(−20 말하는 차례)는 그대로 */
      if (/^tribute-in/.test(_rs) && _rc.live && _rc.live.doing === 'move') _rc.live.duck = _rc.live.walkDuck;   // 큐를 만들 때(:947) 비어 있던 live.duck 은 큐 값으로 채워져 있다 — 그 값을 걷기 값으로 바꾼다
    }
    for (var pa = 0; pa < cues.length; pa++) {
      var _pc = cues[pa]; if (_pc.k !== 'prevideo') continue;
      /* ★[PV_LEAD_NOCLAP_1106 J_A A11 · B2-쉼01 · 사장님 청취 확인] 박수를 청하지 않는 개식(칩 1 ~ 5 · 사슬 3초 · 이미 −90)에 바로 이어지는 소개는 뜸(goLeadMs 3초)을 얹지 않는다 —
           당일 콘솔에서 사슬 3초 + 뜸 3초가 겹쳐 약 6초 정적이었다(미리 듣기는 3초) · 박수를 청하는 개식(GO) · 그 밖 자리는 그대로(하객 맞이 곡 2초 내림 + 정적 1초) */
      var _pp = cues[pa - 1] || null, _pvNoClap = !!_pp && _pp.slug === 'narr-open' && _pc.fire === 'chain' && !(_pp.live && _pp.live.applause) && _pp.duck <= -60;   /* 박수 판은 여기서 아직 GO(manual) · live.applause — 미리 듣기 사슬 4.5초 전환은 이 뒤 */
      if (/^narr-prevideo-in/.test(_pc.slug || '')) { _pc.duck = PARAM.duckOff; _pc.fadeMs = 2000; if (!_pvNoClap) _pc.goLeadMs = Math.max(_pc.goLeadMs || 0, 3000); }
      /* ★★[PV_OUT_OFF_1122 대표님 11/22 17:33] 영상 끝(디렉터 GO) → 다음 순간 곡이 바로(무음에서 −8 로 6초 앞서 · leadDb) → 곡 위로 첫 줄 — 화촉 날 = 263(말 아래 −15) → 여는 말 사슬 1.2초(안내 흐름 · 취향 프로필 6) ·
           옛 «261(무음) → 이음말 무음 → 여는 말에서 곡»은 261 과 함께 걷음 · 화촉이 없는 날(입장)은 B7 이 정적을 이어받는다(SEAM_BG01 · 입장 곡은 입장 GO 에서) · 곡 크기 · 간격은 BGM 방과 맞춘다 */
      var _pq = cues[pa + 1];
      if (_pq && _pq.k !== 'prevideo' && /^narr-prevideo-in/.test(_pc.slug || '') && _pq.k === 'candle') {
        _pq.fire = 'manual'; _pq.hint = '영상이 끝나면'; _pq.gapMs = 0; _pq.goLeadMs = Math.max(_pq.goLeadMs || 0, 6000); _pq.leadDb = PARAM.duckMusic; _pq.duck = PARAM.duckSpeech;
        var _pr = cues[pa + 2]; if (_pr && _pr.k === 'candle' && /^bridge-/.test(_pq.slug || '')) { _pr.fire = 'chain'; _pr.gapMs = 1200; _pr.goLeadMs = 0; _pr.leadDb = null; } }
    }
    /* ★[SEAM_BG01 이음매 명세 · MEANING_R2_1102 ENTRY_HUSH] 입장 앞 이음말(b7) — 식전 영상 · 개식사 정리가 끝난 «뒤»에 정한다(앞 큐 크기가 확정된 뒤) ·
         앞이 정적으로 끝났으면(화촉 없는 날 영상 · 개식사 뒤) b7 도 정적을 이어받는다(−90 · 하객 맞이 곡이 다시 오르지 않는다 · 입장 GO 에서 입장 곡만) ·
         앞 곡이 들리면(화촉 있는 날) 나레이션 −16 · 줄 끝 2초에 −90 + 정적 1초 → 입장 곡은 무음에서 */
    for (var b7i = 0; b7i < cues.length; b7i++) { var _b7 = cues[b7i]; if (_b7.slug !== 'bridge-b7-entry-ready') continue; var _b7p = cues[b7i - 1] || null, _b7q = !_b7p || ((_b7p.live && _b7p.live.duck != null ? _b7p.live.duck : _b7p.duck) <= -60);
      if (_b7q) { _b7.duck = PARAM.duckOff; _b7.post = []; } else { _b7.duck = PARAM.duckSpeech; _b7.post = [{ music: 'to', v: PARAM.duckOff, ms: 2000 }, { wait: 1000 }]; _b7.hushNext = true; } }
    /* ★[VOW_OUT_GAP_1016] 서약 맺는 말(«두 사람의 서약이었습니다.» · 14) 뒤 다음 순간 여는 말은 4.5초 사슬 — 자료 G2 1-3 «서약 뒤 약 4 ~ 5초 여백»(박수 · 여운) · 맺는 말 앞 2초는 그대로 */
    for (var vg = 0; vg < cues.length - 1; vg++) {
      if (cues[vg].slug === 'narr-vow-out' && cues[vg + 1].fire === 'chain' && !cues[vg + 1].gapMs) cues[vg + 1].gapMs = 4500;
    }

    // 반지 교환 마무리 → 성혼 선언 사이는 '음악 4초에 −90 + 정적 2.5초'가 시간 고정이다(§3-A · CLAP_FEW · [BGM_FIX_1030] 그 뒤 기본 사이 없음).
    // 선언이 실제로 이 예식에 있고 바로 뒤에 붙을 때만 얹는다.
    for (var j = 0; j < cues.length - 1; j++) {
      if (cues[j].slug === 'narr-ring-out' && cues[j + 1].k === 'declare' && cues[j + 1].fire === 'chain') {
        cues[j].post = [{ music: 'to', v: PARAM.duckOff, ms: PARAM.declare.preFadeMs }, { wait: PARAM.declare.silenceMs }];
        cues[j + 1].gapNone = true;   /* ★[BGM_FIX_1030] 정적 2.5초 뒤 바로 선언 여는 말 — 기본 사이 2초를 더하지 않는다(종전 정적 4.5초) · 콘솔이 gapNone 을 본다 */
      }
    }

    /* ★★[PREVIEW_UPTO 2026-08-12 사용자 지시 · 두 번째 요청] **걸어온 데까지만 들려준다.**
       ★코스를 고르는 순간 모든 순간이 기본값으로 채워진다. 그래서 중간에 「저장 후 나가기」를 해도
         미리듣기는 폐식까지 흘렀다 — 두 분이 **본 적 없는 뒷부분**을 「고르신 순서 그대로」라며 들려준 것이다.
       ★S.seen = 빌더에서 실제로 방문한 단계 키 목록(order-preview 의 _embedSave 가 만든다).
         비어 있으면 끝까지 걸은 것이라 자르지 않는다 — 옛 초안(키 없음)도 종전대로 전부 흐른다.
       ★자르는 것은 **미리듣기뿐**이다. 디렉터 콘솔은 당일 전체를 봐야 하므로 건드리지 않는다.
       ★안 본 것이 하나도 안 남았으면 자르지 않는다 — 「여기까지」라고 말할 게 없는데 말하면 거짓이 된다. */
    var upto = null, uptoAfter = 0, uptoName = '';
    if (mode === 'preview' && S.seen && S.seen.length) {
      var seenSet = {};
      for (var q = 0; q < S.seen.length; q++) seenSet[String(S.seen[q])] = 1;
      var lastSeen = -1;
      for (var c1 = 0; c1 < cues.length; c1++) if (cues[c1].k && seenSet[cues[c1].k]) lastSeen = c1;
      var restUnseen = 0;
      /* ★[UPTO_CLOSE_FIXED 2026-08-13 점검 발견] 폐식(_close)은 「안 본 것」으로 세지 않는다.
         폐식은 고객이 방문하는 단계가 아니라 늘 붙는 고정 마무리다 — S.seen 에 실릴 길이 없다.
         이걸 세면 **고를 것을 전부 본** 고객(글 적기까지 걷고 저장 후 나간 사람)의 미리듣기가
         폐식 한 큐 때문에 잘리고, 화면은 「그 뒤는 아직 정하기 전」이라는 거짓말을 한다
         (실측: festive 전 단계 방문 → 18큐 중 폐식만 빠진 17큐 · upto=toast).
         중간 이탈은 그대로다 — 다른 안 본 순간이 하나라도 있으면 종전대로 자른다(폐식도 꼬리에 묻어 잘림).
         ★_close 하나 집기에서 _ 접두 전체로 일반화(병렬 발견 합침) — 자동 블록 키가 여섯이라
           (_close·_farewell·_final·_goodbye·_greet·_photo) 미리듣기 꼬리에 다른 것이 오는 날 같은 사고가
           재발한다. 오늘은 꼬리에 _close 뿐임을 전 코스×digital 실측 — 동작 동일 · 미래만 넓힌다. */
      for (var c2 = lastSeen + 1; c2 < cues.length; c2++) if (cues[c2].k && cues[c2].k.charAt(0) !== '_' && !seenSet[cues[c2].k]) restUnseen++;
      if (lastSeen >= 0 && restUnseen > 0) {
        upto = cues[lastSeen].k;
        /* ★세는 단위에 속지 말 것 — cues 는 한 순간에 둘씩 붙는다(들어가는 말·닫는 말).
           처음엔 남은 **큐 수**를 세어 「그 뒤 N개 순서」라고 적었다. 실측에서 7이 나왔는데
           실제로 안 들려주는 순서는 반지·헌정·선언·폐식 넷이었다 — 화면이 거짓 수를 말했다.
           ★그래서 수를 아예 말하지 않는다. 「무엇까지 들려주는가」를 이름으로 말하는 편이
             더 정확하고, 세는 단위가 바뀌어도 안 낡는다. uptoAfter 는 검사용으로만 남긴다. */
        uptoName = cues[lastSeen].blockN || '';
        uptoAfter = cues.length - (lastSeen + 1);
        cues = cues.slice(0, lastSeen + 1);
      }
    }

    /* ★★[NO_RELIFT_1102 사장님 «이어 듣기 하면 전에 틀었던 BGM 이 나오는 버그»] 정적 뒤 앞 곡을 되살리지 않는다 — 미리 듣기 · 연습 · 당일 콘솔이 읽는 한 표(duck · live.duck)에서 정한다.
         본식 곡(M4 · 감사 인사 ~ 축가 · «음악 없이» 축사 · 편지 · 앞 곡을 잇는 축배)이 −90 으로 내려간 뒤에는 같은 본식 곡 칸에서 다시 올리지 않는다(박수 · 축가 여는 말 · 축가 끝 박수 = 정적 · 박수 소리가 채운다) ·
         다시 음악이 필요한 자리는 그 순간의 곡(부모님께 인사 · 테이블 · 닫는 인사 …)이 무음에서 시작한다(엔진이 손대지 않는다) ·
         되살아날 음악이 10초 안에 다시 −90 이면 올리지 않는다(«음악과 함께» 축사 뒤 축가 여는 말 → MR · 켜졌다 꺼졌다 금지) ·
         성혼 선언 뒤 박수는 앞 곡이 아니라 새 곡(MEANING_R2 DECLARE_LIFT · live.newSong · 표에선 −8 로 남는다) · 예외는 축배 «위하여» 뒤 M7 하나(duck 이 아니라 cheer 로 돈다) */
    (function () { var b5 = S.bgm || {}, quiet = false, heard = false, prevM4 = false, lastK = '';   /* heard = 본식 곡이 한 번이라도 들렸나(시작 전 정적 · 하객을 향해 서는 이음말은 «꺼짐»이 아니다 · MEANING_R2) */
      var m4 = function (k) { if (/^(welcome|vow|ring|declare|bless|song)$/.test(k)) return true; if (k === 'free') return !(b5.S5 && b5.S5.m === 'bed'); if (k === 'letter') return !(b5.S6 && b5.S6.m === 'bed'); if (k === 'toast') return prevM4; return false; };
      var P = []; cues.forEach(function (c) { P.push({ c: c, w: 'say', est: +c.est || 0 }); (c.post || []).forEach(function (p) { if (p.music === 'to') P.push({ c: c, w: 'post', p: p, est: 0 }); }); if (c.live && c.live.duck != null) P.push({ c: c, w: 'live', est: +(c.live.est || 0) }); });
      var lv = function (x) { return x.w === 'say' ? x.c.duck : x.w === 'live' ? x.c.live.duck : x.p.v; }, set = function (x, v) { if (x.w === 'say') x.c.duck = v; else if (x.w === 'live') x.c.live.duck = v; else x.p.v = v; };
      var bedOpen = function (x) { return x.w === 'say' && ((x.c.k === 'letter' && b5.S6 && b5.S6.m === 'bed' && /^letter-/.test(x.c.slug || '')) || (x.c.k === 'free' && b5.S5 && b5.S5.m === 'bed' && (x.c.slug === 'narr-free-in-speech' || x.c.slug === 'clap-speech'))); };   /* ★[SEAM_BG02] «음악과 함께» 축사 · 편지 여는 말은 본식 곡(M4) 아래에서 말한다 — 앞이 정적이면 여는 말도 정적(M4 를 되살리지 않는다) · 낭독 · 축사(live)에서 고른 곡이 무음에서 */
      for (var j = 0; j < P.length; j++) { var x = P[j], k = x.c.k; if (k !== lastK) { prevM4 = lastK ? m4(lastK) : false; lastK = k; } var v = lv(x); if (v == null) continue;
        if (!m4(k) && !bedOpen(x)) { quiet = false; heard = false; continue; }   /* 다른 곡의 순간 — 그 곡은 무음에서 시작 · 본식 곡 정적은 여기서 끝 */
        if (v <= -60) { if (heard) quiet = true; continue; }
        if (k === 'declare') { quiet = false; heard = true; continue; }   /* 예외(선언 뒤 박수) */
        if (quiet) { set(x, -90); continue; }
        heard = true;
        /* 10초 안에 다시 정적이면(곡이 바뀌었다 돌아온 자리 포함) 올리지 않는다 — 앞이 정적일 때만 */
        var pv = j > 0 ? lv(P[j - 1]) : null; if (pv != null && pv <= -60) { var t = 0, back = false; for (var m = j; m < P.length; m++) { var y = lv(P[m]); if (y != null && y <= -60) { back = true; break; } t += P[m].est; if (t >= 10) break; }
          if (back && t < 10) { for (var n = j; n < P.length; n++) { var z = lv(P[n]); if ((z != null && z <= -60) || !m4(P[n].c.k)) break; set(P[n], -90); } quiet = true; } } }
    })();
    /* ★[ONE_FLOW_1106 ⑤] «음악과 함께» 축사 · 편지 바로 뒤 축가 여는 말 — MR 앞 정적 규칙대로 줄 시작에서 내린다(NO_RELIFT 다음에 돈다 — 먼저 돌면 «축가 뒤 정적»을 세지 못한다 · 검토 A-2)(정적 → MR) · 본식 곡이 여는 말 동안 다시 들렸다 꺼지지 않게 ·
         축사 · 편지가 없거나 «조용히»면 지금 그대로(덕담 곡이 흐르다 여는 말 −16 · NO_RELIFT E) */
    (function () { var b5 = S.bgm || {}; for (var i = 1; i < cues.length; i++) { var c = cues[i]; if (c.slug !== 'narr-song') continue; var j = i - 1; while (j >= 0 && cues[j].k === 'song') j--; var pc = j >= 0 ? cues[j] : null;
      if (pc && ((pc.k === 'free' && b5.S5 && b5.S5.m === 'bed') || (pc.k === 'letter' && b5.S6 && b5.S6.m === 'bed'))) c.duck = PARAM.duckOff; } })();

    if (mode === 'preview') {
      // 미리듣기: 전부 자동. 사람 구간은 '이런 순간이 여기 있다'만 알면 되므로 짧게 줄인다.
      for (var m = 0; m < cues.length; m++) {
        cues[m].manualInConsole = (cues[m].fire === 'manual');
        cues[m].fire = 'chain';
        /* ★[CLAP_GO · LOOK_HOLD · CLOSE_BOW] 콘솔에만 있는 사람 순간(박수 · 첫 모습)은 미리 듣기에서 걷는다 —
           «미리 듣기는 그대로»(코워크 회신5). 종전에 post 로 기다리던 자리는 previewPost 로 되돌린다(아래에서 같이 줄인다). */
        if (cues[m].live && cues[m].live.consoleOnly) { cues[m].liveDuck = cues[m].live.duck;   /* ★[NO_RELIFT_1102] 걷어도 크기는 남긴다 — 빌더의 박수 행동 줄이 콘솔과 같은 값(정적 뒤 −90)을 읽는다(없으면 기본 −8 로 되살아났다) */ cues[m].post = (cues[m].post || []).concat(cues[m].live.previewPost || []); cues[m].live = null; }
        if (cues[m].live) { cues[m].live.fullEst = cues[m].live.est; cues[m].live.est = Math.min(cues[m].live.est, PARAM.previewLiveCap); }
        // 침묵은 줄인다. 안 줄이면 폐식 뒤 30초 대기 같은 자리에서 듣는 사람이 앱을 닫는다.
        /* ★[RA5_PREVIEW_FADE] 페이드(ms)는 실제 곡선 그대로 · 4초(previewFadeMs) 넘는 것만 4초로 — 옛 Math.min(st.ms, previewWaitMs) 로 되돌리지 말 것 */
        (cues[m].post || []).forEach(function (st) {
          if (st.wait) { st.fullWait = st.wait; st.wait = Math.min(st.wait, PARAM.previewWaitMs); }
          if (st.ms) { st.fullMs = st.ms; st.ms = Math.min(st.ms, PARAM.previewFadeMs); }
        });
      }
      if (cues[0]) cues[0].fire = 'manual';   // 첫 재생만 사람이 시작(브라우저 자동재생 정책)
    }

    /* ★★[EX_MANY_1017] 고른 나레이션 멘트 예시 — 줄 slug 는 그대로 둔다(화면의 행동 줄 · 콘솔 · 이음말 판정이 slug 를 본다) ·
         소리 파일(file · no) · 글(text) · 길이(est · 글로 잰 값일 때만)만 그 예시로 · c.ex = 예시 slug(녹음 기록 · 검사가 본다) */
    if (O.narExCue) cues.forEach(function (c) { var s2 = c.slug ? O.narExCue(S, c.slug) : ''; if (!s2 || !SLUG[s2] || !EXTRA[s2]) return;
      var e0 = sylSec(c.text); c.ex = s2; c.no = noOf(s2); c.file = fileOf(s2); if (c.est === e0) c.est = sylSec(EXTRA[s2]); c.text = EXTRA[s2]; });
    /* ★[CLAP_SOFT_NI05 2026-11-05 이음매 NI05] 박수 GO 뒤 힌트는 «고른 멘트»로 정한다 — 박수를 청하지 않는 멘트(예: 덕담 받는 말 195)를 고른 날
         «박수가 줄기 시작하면»은 오지 않을 박수를 기다리게 했다 · 박수 사람 순간(live)은 그대로 둔다(현장 박수가 나올 수 있다) · 박수를 청하는 멘트로 되돌리면 종전 힌트 */
    for (var cs = 1; cs < cues.length; cs++) { var csc = cues[cs]; if (!csc._clapGo) continue; delete csc._clapGo;
      if (csc.hint === '박수가 줄기 시작하면' && !CLAP_ASK.test(String(cues[cs - 1].text || ''))) csc.hint = '다음 순서가 준비되면 · 박수가 나왔으면 잦아든 뒤'; }
    /* ★★[DECL_TITLE_1031 검토 174] 호칭 — 말투(위 narExCue)를 고른 «뒤»에 끼운다(말투 교체가 호칭 문장을 옛 문장으로 덮지 않게) ·
         슬러그(큐 열쇠)는 그대로 · 소리 파일 · 글만 호칭 판으로 · «그 밖의 분» · 안 고름은 지금 소리(136 · 218 · 230 · 231 · 255) 그대로 */
    var _dp = O.declParent ? O.declParent(S) : '';
    if (_dp) cues.forEach(function (c) { var b = c.slug === 'narr-declare-in-friend' ? (c.ex || c.slug) : c.slug === 'bridge-b9-declare-seat-end' ? c.slug : ''; if (!b) return;
      var s3 = O.declInSlug(b, _dp); if (!SLUG[s3] || !EXTRA[s3]) return;
      var e1 = sylSec(c.text); c.ex = s3; c.no = noOf(s3); c.file = fileOf(s3); if (c.est === e1) c.est = sylSec(EXTRA[s3]); c.text = EXTRA[s3]; });

    /* ★★[NARR_ROLE_1115] «누가» 한 줄 — 말투(narExCue) · 호칭 뒤에 끼운다 · 슬러그(큐 열쇠)는 그대로 · 소리 파일 · 글만 역할 판으로 ·
         덕담 한 분 = 23(기본 여는 말일 때만 · 다른 예시를 고른 날은 그 예시 그대로) → 역할 한 줄 · 축사 = 여는 말(174 · 103 …) → 역할 한 줄(U1 185 ~ 187 = 103 꼴) ·
         축사 · 축가는 ★[ROLE_SHIP_1117] roleSwapOf 한 곳(고름 → 역할 줄 · 안 고름 · 그 밖 → 379 · 380 · 다른 예시를 고른 날은 그 예시) · 덕담 안 고른 날은 지금 판 그대로 */
    if (D.COURSES[S.course] && D.COURSES[S.course].open) { var _rb = O.blessWhoOf ? O.blessWhoOf(S) : [];
      cues.forEach(function (c) { var s4 = '';
        if (c.slug === 'narr-bless-mid' && !c.ex && _rb.length === 1 && !S.blessProxy) s4 = 'bless-one-' + _rb[0];
        else if (c.slug === 'narr-free-in-speech' || c.slug === 'narr-song') s4 = roleSwapOf(S, c.slug);   /* ★[ROLE_SHIP_1117] 축사 · 축가(가족 · 친구 · 두 분 직접) — 고름 · 안 고름 모두 한 곳(roleSwapOf) */
        if (!s4 || !SLUG[s4] || !EXTRA[s4]) return;
        var e4 = sylSec(c.text); c.ex = s4; c.no = noOf(s4); c.file = fileOf(s4); if (c.est === e4) c.est = sylSec(EXTRA[s4]); c.text = EXTRA[s4]; }); }

    /* ★★[NARR_GO_1122 대표님 11/22 10:02 «나레이션 추천대로» · 대본 NARR_GO_1122] 고른 말투 · 호칭 · 역할 «뒤»에 — 슬러그(큐 열쇠)는 그대로 · 소리 파일 · 글만(받은 소리 그대로 · 높이 손대지 않음)
         ⑥ 화촉 맺는 말이 여는 말과 «밝히»를 겹치면(가족 91 «불을 밝히실 때» → 211 «촛불을 밝혔습니다») 맺는 말은 기본 95 «두 가정의 따뜻한 마음이 하나의 불꽃이 되었습니다»(같은 순간 자료 줄 · NARR_종합 #6)
         ⑧ 맞절이 이미 «마주 보고 서»라고 한 날(252 «서로 마주 보고 서 주십시오») 바로 뒤 서약 여는 말 13 은 둘째 문장 «서로 마주 보고 서주시기 바랍니다»를 뺀 384(NARR_종합 #8 · 같은 지시 두 번)
         ① 온라인 날 개식(기본 137 일 때만) = 385(«현장에 자리해 주신 하객분들과, 온라인으로 함께해 주시는 분들께» · ONLINE_GREET_1119) · 그날은 48 «화면으로 함께해 주신 여러분 …»을 뺀다(개식이 온라인 하객에게 인사한다) ·
           다른 개식 예시를 고른 온라인 날은 48 그대로(1분 전 316 뒤 콘솔 기본 2초 · NARR_GO_48GAP_1122) */
    (function () { var _txt = function (c) { return String((c && c.text) || ''); };
      for (var ni = 0; ni < cues.length; ni++) { var nc = cues[ni], np = null, nsw = '';
        for (var pj = ni - 1; pj >= 0; pj--) { if (cues[pj].slug) { np = cues[pj]; break; } }
        if (nc.slug === 'narr-candle-out' && nc.ex && /밝[히혀혔]/.test(_txt(nc)) && np && np.k === 'candle' && /밝[히혀]/.test(_txt(np))) nsw = 'narr-candle-out';   /* ★[CANDLE_OUT_BALK_1206] 211 대표님 11/30 고른 글 «불이 밝혀졌습니다»도 «밝히»와 겹친다 — 찾는 말에 «밝혀» 더함(11/22 결정 ⑥ 그대로) */
        else if (nc.slug === 'narr-vow-in' && !nc.ex && np && np.k === 'matjeol' && /마주 보고 서/.test(_txt(np))) nsw = 'narr-vow-in-face';
        else if (nc.slug === 'narr-open' && !nc.ex && S.digital && D.COURSES[S.course] && D.COURSES[S.course].open) nsw = 'narr-open-online';
        else if (nc.slug === 'narr-close-bow' && S.digital && D.COURSES[S.course] && D.COURSES[S.course].open) nsw = (nc.ex || 'narr-close-bow') + '-online';   /* ★[CLOSE_C_GO_1122] 온라인 날 폐식 인사 = 구령 앞 감사 한 줄 판(386 ~ 389) · 오프라인 날은 그대로 */
        if (!nsw || !SLUG[nsw] || !EXTRA[nsw]) continue;
        var e5 = sylSec(nc.text); if (nsw === nc.slug) delete nc.ex; else nc.ex = nsw; nc.no = noOf(nsw); nc.file = fileOf(nsw); if (nc.est === e5) nc.est = sylSec(EXTRA[nsw]); nc.text = EXTRA[nsw]; }
      if (cues.some(function (c) { return c.ex === 'narr-open-online'; })) cues = cues.filter(function (c) { return c.slug !== 'online-3-welcome'; }); })();

    if (mode === 'console' && mcHost(S) && D.COURSES[S.course] && D.COURSES[S.course].open) cues = mcHostCues(cues, S);   /* ★[MC_HOST_ENGINE_1205] 지인 사회자 날 — 아래 mcHostCues */

    /* [PREVIEW_UPTO] 자른 사실을 **결과에 실어** 보낸다 — 화면이 「이 뒤는 아직」이라고 말할 근거다.
       ★소리로는 아무 말도 만들지 않는다(새 음원 없음). 화면 글로만 닫는다. */
    var M = meta(cues, S, mode, seq);
    /* [COURSE_LOST_LOUD] 들어온 초안(S0)의 코스를 엔진이 모르면 그 키를 meta 에 싣는다 — 폴백 뒤의 S 에는 흔적이 없다.
       ★S 에 얹지 않는다: S 는 고객이 고른 값만 담는 자리다(미리듣기 KEYS 대조가 그걸 센다). */
    M.lostCourse = (S0 && S0.course != null && String(S0.course) !== '' && !D.COURSES[S0.course]) ? String(S0.course) : '';
    return { cues: cues, S: S, seq: seq, mode: mode, upto: upto, uptoName: uptoName, uptoAfter: uptoAfter, meta: M };
  }

  /* ★[THIN_WARN 2026-08-07] [ALL_OPTIONAL] 로 전부 뺄 수 있게 되면서 '입장만 남은 예식'이 만들어질 수 있다.
     막지는 않는다 — 사용자가 "전부 선택사항"이라고 결정했고, 못 빼게 하면 그 결정이 거짓말이 된다.
     대신 **소리 내어 알린다**. 화면이 이 문장을 띄우지 않으면 고객은 빈 예식을 만들어 놓고 모른다.
     ★셋 다 '예식이 성립하는가'를 보는 것이지 취향이 아니다. 취향 항목을 여기에 늘리지 말 것. */
  function warnOf(seq, S) {
    /* [OPEN_COURSE] 새 코스는 이 세 경고를 쓰지 않는다(빈 채로 열면 셋이 한꺼번에 뜬다 · 명세 3-6).
       대신 ritual-open.js 의 알림 셋 가운데 하나만 — 규칙은 그 파일 한 곳이다. */
    if (D.COURSES[S.course].open) { var n = O.noticeOf(S); return n ? [n] : []; }
    var has = {}, w = [];
    seq.forEach(function (k) { has[k] = 1; });
    if (S.extra) for (var e in S.extra) if (S.extra[e]) has[e] = 1;
    if (has.vow && S.vow !== 'ok') delete has.vow;
    if (has.ring && S.ring !== 'on') delete has.ring;
    if (has.bless && S.bless !== 'on') delete has.bless;
    if (!has.vow && !has.letter && !has.tribute && !has.bless) w.push('마음을 전하는 자리가 하나도 없어요. 서약·편지 중 하나는 두시는 편이 좋아요.');
    /* ★[DECLARE_BY_PERSON 2026-10-12 사장님 «그게 싫다면 서약으로»] 선언을 뺀 날은 서약이 예식을 맺는다 — 둘 다 없을 때만 알린다 */
    if (!has.declare && !has.vow) w.push('성혼 선언도 서약도 빠졌어요. 예식이 언제 성립했는지 하객분들이 알 수 없어요.');
    if (!has.guest) w.push('하객 맞이 안내가 빠졌어요. 시작 시점을 아무도 모른 채 입장이 시작돼요.');
    return w;
  }

  function meta(cues, S, mode, seq) {
    var manual = 0, chain = 0, clock = 0, clipSec = 0, liveSec = 0, missing = 0;
    cues.forEach(function (c) {
      if (c.fire === 'manual') manual++; else if (c.fire === 'clock') clock++; else chain++;
      clipSec += c.est; if (c.live) liveSec += c.live.est;
      if (!c.slug && !c.act) missing++;   // [END_FLOW_1030] 소리 없는 동작 큐는 «녹음 없는 자리»가 아니다
    });
    var c0 = D.COURSES[S.course];
    return {
      course: S.course, courseNm: c0.nm, mode: mode,
      total: cues.length, manual: manual, chain: chain, clock: clock,
      clipSec: clipSec, liveSec: liveSec, totalSec: clipSec + liveSec + cues.length * (PARAM.gapMs / 1000),
      noClip: missing, minLabel: (c0.open ? (function () { var p = O.span(S); return '본식 ' + p.body + (p.tm ? ' · 테이블 인사 ' + p.table : ''); })() : c0.min)   /* [TABLE_APART] 테이블 인사는 본식과 따로 */, warn: warnOf(seq, S)
    };
  }

  /* ★★[MOOD_FIT_1018 인스타 섹션 검토 7판 69] 분위기를 고른 날만 — 표대로 넣은 뒤, 사람 구간 없이(박수 정도만 두고) 바로 붙는 두 나레이션 줄이
       ① 같은 첫 낱말로 열거나(다음은 · 다음으로 · 이제 · 자 그럼 이제 · 먼저 · 이어서 · 이번에는 · 그럼) ② 둘 다 박수를 청하면(사이 줄이 «박수, 고맙습니다.»여도 같다)
       뒤 순간을 그 순간의 다음 예시로 넘긴다(첫 낱말만 갈아 끼우지 않고 예시를 고른다 · 검토 66 (나) · 21_연결멘트 G1 원칙 4 · G2 1-4 · CLAP_FEW 취지).
       넘기는 차례는 순간마다(표에 없는 순간은 0 1 2 3) · 화면 변화는 없다(순간 칩이 넘긴 예시로 눌린다) */
  var MOOD_SHIFT = { matjeol: [0, 1, 3, 2],   /* [BASE_SWAP_1023] 0 ↔ 1 */ welcome: [0, 3, 1, 2], vow: [0, 1, 2, 3], thanks: [1, 0, 2], ring: [0, 1, 3, 2], declare: [0, 1, 2, 3], bless: [0, 1, 2, 3],
    speech: [0, 3, 1, 2], song: [0, 1, 3, 4, 2], tribute: [1, 0, 3, 2], table: [0, 3, 2, 4] };
  function _fw(t) { var m = String(t || '').match(BRIDGE_OPEN); return m ? m[1] : ''; }
  function moodClash(T, only) {   /* [CLOSE_SEAM_1018] only = 그 예시 키의 이음새만 본다(seamFit) */
    var cs; try { cs = build(T, { mode: 'console' }).cues; } catch (e) { return null; }
    var gap = function (c) { return !c.live || !!c.live.applause; };
    for (var i = 0; i < cs.length - 1; i++) {
      var a = cs[i], b = cs[i + 1], via = false;
      if (!gap(a)) continue;
      if (b.slug === 'bridge-b3-clap-thanks' && cs[i + 2] && gap(b)) { via = true; b = cs[i + 2];
        /* ★[REVIEW22_1018 검토 130-4] 선언 박수 → «박수, 고맙습니다» → «선언해 주신 분께서는, …» → 다음 여는 말 — 사이 자리 줄이 하나 더 끼어도 박수 두 번은 같다(14초) */
        if (/^bridge-b9-declare-seat/.test(b.slug) && cs[i + 3]) b = cs[i + 3]; }
      else if (/^bridge-b9-declare-seat/.test(b.slug) && cs[i + 2] && gap(b)) { via = true; b = cs[i + 2]; if (b.slug === 'bridge-b3-clap-thanks' && cs[i + 3]) b = cs[i + 3]; }   /* ★[NARR_GO_1122 ④] 255 → 111 차례가 된 뒤에도 사이 두 줄을 건너 다음 여는 말을 본다 */   // ★[REVIEW26_1023 검토 150-2 5)] 선언이 마지막인 날 57 → 255 → 108 — B3 없이 B9 만 끼어도 박수 두 번은 같다(15초)
      var k = O.narExKey ? O.narExKey(b.slug) : '';
      if (!k || (a.k === b.k && !/^bridge-/.test(a.slug))) continue;
      if (only && k !== only) continue;
      var f = _fw(a.text);
      if ((!via && f && f === _fw(b.text)) || (CLAP_ASK.test(a.text) && CLAP_ASK.test(b.text))) return { k: k, at: i };
    }
    return null;
  }
  function moodFit(T) {
    if (!T || !O.MOOD || !O.MOOD[T.mood]) return T;   /* [MOOD_FIT_1018] 매개변수 이름은 T — 미리듣기 키 검사(PREVIEW_KEYS)는 엔진 build 가 읽는 S 만 센다(분위기 값은 빌더가 S.narEx 로 이미 옮긴다) */
    return _fit(T);
  }
  /* [CLOSE_SEAM_1018] 분위기를 안 고른 날 — 한 예시 키(only)의 이음새만 같은 판정으로 넘긴다(빌더 _closeFit 이 닫는 멘트 «close» 에만 쓴다) */
  function seamFit(T, only) { return T && only ? _fit(T, only) : T; }
  function _fit(T, only) {
    var tried = {};
    for (var n = 0; n < 24; n++) {
      var c = moodClash(T, only); if (!c) break;
      var k = c.k, ord = MOOD_SHIFT[k] || [0, 1, 2, 3], cur = O.narExOf(T, k);
      tried[k] = tried[k] || {}; tried[k][cur] = 1;
      var p = ord.indexOf(cur), nx = -1;
      for (var j = 1; j <= ord.length; j++) { var v = ord[(p + j) % ord.length]; if (p < 0) v = ord[j - 1]; if (v === undefined || tried[k][v]) continue; if (v === 0 || O.narExOk(T, k, v)) { nx = v; break; } }
      if (nx < 0) break;
      T.narEx = T.narEx || {}; if (nx) T.narEx[k] = nx; else delete T.narEx[k]; if (!Object.keys(T.narEx).length) delete T.narEx;
    }
    return T;
  }

  /* ★★[LAYER7_DUCK_1108] 낮춤 · 올림 곡선 한 원천 — dB 가 (1 − cos πu) / 2 로 움직인다(시작 · 끝이 부드럽다 · 층설정표 7층 «dB 코사인»).
     당일 콘솔 duckTo · 식순 화면 미리 듣기(bgm-bed ramp) · 연습이 같이 쓴다 · 지금 크기(prm.value)에서 이어 받는다 · 0.1초 미만 · 곡선이 안 되는 브라우저는 종전 지수 오름(dB 직선) */
  function dbRamp(prm, ac, to, sec) {
    if (!prm || !ac) return '';
    var now = ac.currentTime, g0 = Math.max(1e-5, +prm.value || 1e-5), g1 = Math.max(1e-5, +to || 1e-5), s = Math.max(0.02, +sec || 0), d0 = 20 * Math.log10(g0), d1 = 20 * Math.log10(g1);
    if (d0 <= -60 || d1 <= -60) return '';   /* 무음(−60 아래)에서 오르거나 무음으로 끄는 자리는 곡선 밖 — 부르는 쪽 종전 방식(dB 코사인은 무음 근처에서 1초 넘게 안 들린다 · 7층은 말 아래 낮춤 · 올림 몫) */
    /* 곡선을 setValueCurveAtTime 대신 짧은 직선(약 0.08초) 이음으로 — 곡선이 도는 동안 다른 자리(종전 방식 · 곡 끄기 · 겹침)의 cancelScheduledValues + setValueAtTime 이 «겹침» 예외로 조용히 실패하지 않게 */
    try {
      prm.cancelScheduledValues(now); prm.setValueAtTime(g0, now);
      if (s < 0.1) { prm.exponentialRampToValueAtTime(g1, now + s); return 'exp'; }
      var n = Math.max(8, Math.min(48, Math.round(s / 0.08)));
      for (var i = 1; i <= n; i++) { var w = (1 - Math.cos(Math.PI * i / n)) / 2; prm.linearRampToValueAtTime(Math.pow(10, (d0 + (d1 - d0) * w) / 20), now + s * i / n); }
      return 'cos';
    } catch (e) { return ''; }
  }


  return {
    moodFit: moodFit, moodClash: moodClash, seamFit: seamFit, MOOD_SHIFT: MOOD_SHIFT,
    build: build, norm: norm, seqOf: seqOf, PARAM: PARAM, dbRamp: dbRamp, FILES: FILES, EXTRA: EXTRA,
    COURSE_DEF: COURSE_DEF, sylSec: sylSec, fileOf: fileOf, noOf: noOf, RETIRED: RETIRED, CLOSING_PARTS: CLOSING_PARTS, closingOf: closingOf, GUEST_PARTS: GUEST_PARTS, guestPick: guestPick, guestMinOf: guestMinOf, guestShort: guestShort, bodyRecSec: bodyRecSec, REC_SEC: REC_SEC, afterPhotoOf: afterPhotoOf, version: 'cue-v1'
  };
});
