// 모먼트에디트 · 「우리 예식 짓기」(순간 먼저) 단일 원천  [OPEN_COURSE 2026-09-25]
//
// ★★설계 명세 1(코워크 · 9/25 · docs/handoff/설계명세1_식순고르기_0925.md)의 새 코스 «open» 이
//   읽는 것은 **전부 여기 한 파일**이다 — 순간 표 · 판 칩 · 시간 표(부록 A) · 예시 넷 · 알림 셋 · 새 나레이션 문안.
//   ★명세는 「부록 A 를 ritual-data.js 한 곳에」라고 적었다. 여기로 둔 까닭(기술 판단 · 구현 보고에 적는다):
//     빌더(order-preview.html)는 ritual-data.js 를 동기로 읽지 않고 «생성된 사본»을 쓴다. 시간 셈·알림 규칙은
//     함수라 사본(JSON)으로 옮길 수 없고, 옮기면 규칙이 두 벌이 된다([THIN_WARN] 이 막으려던 그 모양).
//     그래서 빌더 · 엔진 · AI 상담 지식이 **이 파일 하나를 그대로** 읽는다. 사본이 없으니 갈라질 곳도 없다.
//   ★고객 문구 규칙 — 전각 줄표(—) 금지 · 장식 이모지 금지 · «추천 · 인기 · 베스트» 금지(사장님 9/25 · 예시라 부른다).
//     명세 원문에 줄표가 있던 자리는 가운뎃점(·)이나 문장 나누기로 바꿨다(구현 보고 «명세와 다르게 한 것»).
//
// 브라우저: <script src="/assets/ritual-open.js"></script> → window.RitualOpen (엔진보다 먼저)
// Node:    require('./assets/ritual-open.js')
(function (root, factory) {
  var O = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
  else root.RitualOpen = O;
})(typeof self !== 'undefined' ? self : this, function () {

  /* ── 순서(v4 · 고정) ────────────────────────────────────────────────────────
     ★두 분이 순서를 바꾸지 않는다(↑↓ 없음 · 사장님 9/25). 담으면 이 자리에 들어간다.
     guest(하객 맞이)는 목록에 안 보이고 늘 들어간다. entry · matjeol(맞절) · _close 는 «늘 있어요»([MATJEOL_SPLIT_1013]). */
  /* ★★[SPEECH_IN_FREE 2026-09-25 코워크 회신 둘째 판 · 사장님 결정 4] «축하의 말»을 따로 두지 않는다 —
       친구 · 가족의 축사는 «준비한 순서»의 한 판이다(덕담 뒤 · 축가 앞 [HEART_ORDER_1012 10/12 · 종전 부모님께 인사 뒤] · 10분 안 · 드물게 쓰임).
       첫째 판의 speech 칸(선언 바로 뒤)은 거뒀다. 되살리지 말 것 — 사장님 «준비한 순서만 추가 가능하게».
     ★★[SPEECH_TILE_1012 2026-10-12 사장님 «만약 축사 이벤트를 따로 추가해도 된다고 하면 추가해» → «축사로 바꾸기 (추천)»] «준비한 순서» 칸(free)이 «축사»가 됐다.
       자료: 축사 13.5/23(59%) · 실제 예식 6/8 · «덕담 또는 축사» 자리 18/23 · 자리는 덕담 뒤 · 축가 앞(17곳 중 15곳) — 위 «드물게 쓰임»과 다르다.
       영상은 식전 영상이 맡는다(자료의 영상도 대부분 예식 시작 — C · M · F · Q · N) · 깜짝 선물 · 기타는 새로 고르지 않는다(P «이벤트는 최소화»).
       키는 free 그대로 — 축사 판의 길이 · 원고(S.tx['free.p']) · 콘솔 · 마이페이지가 이미 이어져 있다 · 새 칸은 늘 speech(DEF.freeWhat).
       옛 초안의 영상 · 선물 · 기타는 그대로 돈다(무엇을 줄은 그 초안에만 보인다) · 저장된 값은 옮기지 않는다. «있을 때만» 칸 모양도 걷었다(다른 순간과 같은 칸).
     ★[PREVIDEO_ALWAYS 2026-09-25 사장님 결정 2 · 폐지] 식전 영상은 늘 있다 — 영상이 없는 날은(옛 판 · 사진 길은 PV_PHOTO_OFF_1023 으로 없어짐) 두 분이 보낸 사진으로 저희가 3분 영상을 만든다.
     ★★[PREVIDEO_PICK 2026-09-27 사장님 «식전 영상은 필수로 하지 말자 · 선택할 수 있게»] 위 결정을 뒤집는다 — 식전 영상은 담는 순간이다(여는 순간 칸).
       담으면 종전과 같다(영상이 없으면 사진으로 3분 영상 · 하객 맞이 03 과 04 사이). 안 담으면 하객 맞이 04 뒤 바로 본식.
       예시 넷은 종전처럼 담아 둔다(예시 화면이 바뀌지 않게) · 빼는 것은 두 분이 고른다. 늘 있는 것은 입장 · 닫는 인사 둘. */
  /* ★★[CAKE_TOAST_SPLIT 2026-09-27 사장님 «케이크랑 축배는 분리하는 게 좋을 거 같아 · 영상도 2개로»] 케이크 커팅(cake)과 축배(toast)는 두 순간이다.
     엔진의 줄(녹음 · 시간)은 종전 «케이크와 축배» 그대로를 두 순간에 나눠 담는다 — 새 녹음 없음 · 둘 다 담은 날 총 시간 그대로.
     옛 초안(on.toast + S.toast both/cake/toast)은 migrateCakeToast 가 두 칸으로 옮긴다. 옛 코스(open 아님)는 한 덩어리 그대로. */
  /* ★★[TABLE_GREET_1008 2026-10-08 사장님 «웨딩사진 전에 테이블 돌아다니면서 인사드리는 이벤트 추가» · 디테일 하나씩 결정]
       테이블 인사(table) — 닫는 인사(108 목례 · 박수) **뒤** · 사진 안내(26) **앞**. 두 분이 함께 테이블을 돌며 하객께 인사 · 테이블마다 1분 30초(TABLE_SEC) ·
       테이블 수는 좌석 배치도(S.tableN · 마이페이지가 orderFill 로 실어 준다 · 없으면 하객 수 ÷ 5 · 그것도 없으면 6) · 두 분 자유 · 시간이 다 되면 26 이 사진으로 모은다(새 마무리 줄 없음).
       고르기에서 다른 순간과 같은 모양 · 기본은 «기록» 예시에만 · 시간이 길어지면 그대로 두고 단체 사진 부족 알림(RANGE_40 ④) · 배웅 줄은 그대로.
       ★9/26 [NO_TABLE_ROUND] 는 «단체 사진 뒤 자리마다 찾아가기»를 뺀 결정이었다 — 이것은 그 자리가 아니라 본식 끝 · 사진 앞의 새 순간이다(옛 narr-round-open 은 되살리지 않는다).
       ★ORDER 끝에 두지만 bodySeq 는 _close 뒤에 놓는다(AFTER_CLOSE) — ORDER 를 쓰는 화면(고르기 · 흐름 · 쪽)은 bodyOrder() 로 자리를 잡는다. */
  /* ★★[SONG_BACK_1011 2026-10-11 사장님 «축가 만들자» → «‹축가› 순간 따로 · 노래만 · MR 반주»(둘 다 추천대로)] 축가가 따로 고르는 순간으로 돌아왔다.
       자리는 실전 자료 순서 그대로 — 성혼 선언 뒤 · 부모님께 인사 앞(자료 23개 중 19.5개 · 실제 예식 8곳 중 7곳 · 순간개편_근거장부.md).
       ★8/07 [TRIM_EVENTS] · 8/09 [SONG_RETIRED] · 9/25 [FREE_WHAT] «라이브 노래 · 연주는 받지 않음»을 사장님이 직접 뒤집었다(장부에 세 결정을 짚어 드린 뒤 «만들자»).
       ★악기 연주는 여전히 받지 않는다(반주는 두 분이 보낸 MR · 디렉터가 튼다) · 계약서 v1.13 3조 ①-2 와 같은 말. 옛 코스 팔레트(GADD)에는 넣지 않는다(옛 코스는 숨김). */
  /* ★★[BLESS_AFTER_DECLARE 2026-10-12 사장님 «추천대로»] 부모님 덕담은 성혼 선언 바로 뒤 — 자료집에서 덕담이 순서에 있는 다섯 곳(B · D · L · P · Q)이 모두 그 자리이고,
       셋(B · P · Q)은 선언을 읽은 아버님이 덕담까지 한 번에 한다. 종전 «서약 바로 앞 · 약속의 문을 여는 자리»(옛 가족 코스에서 온 차례)는 걷었다 — 되살리지 말 것 */
  /* ★★[HEART_ORDER_1012 2026-10-12 사장님 «1단계에서 놓친 거 없는지 … 개선 없을 때까지 추천대로 개선»] 마음의 순간 차례 = 덕담 → 준비한 순서 → 축가 → 편지 → 부모님께 인사.
       자료집에서 부모님께 인사와 축사 · 축가가 함께 있는 22곳 중 21곳이 인사를 축사 · 축가 «뒤»에 둔다(B 한 곳만 앞) · 축사는 축가 앞(17곳 중 15곳) ·
       편지 · 감사 한마디는 인사 바로 앞(D «특별 순서 → 양가 부모님께 인사» · G «감사 한마디 → 인사»). 10/11 참고식순 기준표 4장 «맞춰 본 뼈대»(감사가 마음 칸 뒤)가 결정 대기로 남아 있던 몫이다.
       종전 v4(9/25) «덕담 · 축가 → 인사 → 준비한 순서 → 편지»(준비한 순서 = 인사 뒤 · 편지 = 마지막 큰 순간)는 걷었다 — 되살리지 말 것.
       우리 컨셉: 행진이 없어 인사 뒤에는 2부 몫(케이크 · 축배)과 닫는 인사가 온다 */
  /* ★★[MATJEOL_SPLIT_1013 2026-10-13 사장님 «맞절 만들자 · 이벤트 대본이랑 포즈 관련 자료 줄 테니 우선 형태 뼈대만» · «입장 이후 맞절»]
       맞절이 입장 끝 15초([MATJEOL_1011] 10/11 «입장 끝에 늘 넣기»)에서 입장 바로 뒤의 따로 순간(matjeol)이 됐다 — 늘 있다(ALWAYS · 고를 것이 아니다 · 10/11 결정 그대로).
       뼈대만 세웠다: 줄(132 «두 분, 서로 마주 보고 맞절해 주세요.») · 시간(15초 · 본식 합은 그대로) · 이야기 장면(3초 숙이고 · 3초 멈추고 · 3초 일어나기) · 장면 영상(entry-look)은 입장 끝에 있던 것을 그대로 옮겼다.
       대본 · 포즈 자료가 오면 자료표 «맞절» 줄에 자료를 더한 뒤 CARDS.matjeol · TILE · NARR.entryBow · ritual-story 장면 · 빌더 맞절 쪽을 채운다.
       키는 bow 가 아니라 matjeol — bow 는 옛 코스 부모님께 인사 «큰절»(MODE · TONE · S.tribute) 값 이름이라 겹친다. 입장 끝 맞절(입장 몫 +15초)로 되돌리지 말 것 */
  var ORDER = ['guest', 'prevideo', 'candle', 'entry', 'matjeol', 'welcome', 'vow', 'ring', 'declare', 'bless', 'free', 'song', 'midvid', 'letter', 'tribute', 'cake', 'toast', 'table'];   // ★[SPEECH_SONG_1115 2026-11-15 대표님] 식중 영상 = 따로 넣고 빼는 순간(midvid) · 축사 · 축가 뒤 · 편지 앞
  /* ★★[TOAST_LAST_1013 2026-10-13 사장님 «축배는 마지막에 하는 게 좋을 것 같아» · «축배 코스 한 곳에 넣어 볼까? 제안 있어?» → 우선 시킨 것 전부 진행]
       축배는 닫는 인사 뒤 · 테이블 인사 앞이다(자료 D · S · AA 다섯 릴스 모두 «1부를 닫은 뒤 2부의 축배 → 테이블 인사») · 우리는 2부가 없어 닫는 인사가 1부의 끝이다.
       ★차례만 닫는 인사 뒤다 — 시간 셈 · 화면의 «본식 n / N» · 흐름 곡선은 축배를 본식 안에 둔다(APART 는 테이블 인사 하나 · TABLE_APART 그대로).
       종전 «부모님께 인사 → 축배 → 닫는 인사»(9/27 CAKE_TOAST_SPLIT · 10/12 EX_STD_1012 뼈대)는 걷었다 — 되살리지 말 것. */
  /* ★★[END_FLOW_1030 검토 167 · 사장님 10/30 확정] 본식 끝 차례를 바꿨다 — 테이블 인사(담은 날) → 축배(담은 날 · 하객은 자기 자리에서) → 잔 내려놓기 → 닫는 인사 → 사진.
       신부 대기실이 없어 하객이 앉아 있을 때 남은 일을 다 듣고, 전체 사진이 끝나면 각자 편하게 움직이게. 이름(AFTER_CLOSE)은 «본식 끝 쪽에 서는 순간»이라는 뜻으로 그대로 둔다(자리는 닫는 인사 «앞») ·
       종전 «닫는 인사 → 축배 → 테이블 인사»(TOAST_LAST_1013)는 걷었다 — 되살리지 말 것 */
  var LATE_ORDER = ['table', 'toast'];   // [END_FLOW_1030] 닫는 인사 바로 앞 차례
  var AFTER_CLOSE = { toast: 1, table: 1 };   // [TABLE_GREET_1008] · [TOAST_LAST_1013] 본식 끝에 따로 서는 순간 — ★[END_FLOW_1030 검토 167] 이제 닫는 인사 «앞»(LATE_ORDER 차례 · 이름은 옛 것 그대로)
  var APART = { table: 1 };                   // [TABLE_APART · TOAST_LAST_1013] 본식과 따로 세는 순간(시간 · «본식 뒤» 묶음 · 옅은 곡선) — 축배는 닫는 인사 뒤여도 본식 안
  var TABLE_SEC = 90;               // [TABLE_GREET_1008] 테이블당 1분 30초(사장님 결정 · 고정)
  function tableN(S) { var n = +((S || {}).tableN); if (!(n >= 1)) n = 6; return Math.min(6, Math.max(1, Math.round(n))); }   /* ★[TABLE_MAX6 2026-10-08] 상한 = 좌석 배치도 상한(mypage SEAT_ADD_CAP · 6테이블 × 5석) — 종전 12 는 좌석이 허락하지 않는 수였다 */   // [TABLE_GREET_1008] 좌석 배치도 테이블 수 · 모르면 6(30명 ÷ 5 · SEAT_PER5)
  var ALWAYS = { guest: 1, entry: 1, matjeol: 1 };   // [PREVIDEO_PICK] prevideo 는 뺐다 · [MATJEOL_SPLIT_1013] 맞절은 늘(입장 바로 뒤)
  var PRE = { guest: 1, prevideo: 1 };          // 본식 시간에 들지 않는다(하객이 앉는 동안)
  var PICKABLE = ORDER.filter(function (k) { return !ALWAYS[k]; });
  /* ★★[CAKE_OFF_1013 2026-10-13 사장님 «케익은 빼자»] 케이크 커팅은 새로 담지 않는다 — 자료 23곳 중 본식에 둔 곳 0(D 노션 템플릿 2부 한 곳) · 실제 예식 0/8 ·
       본식 끝 축하는 축배가 맡는다(예시 넷 모두). ★케이크 커팅을 새로 담게 하기 금지 — 2026-10-13 사용자 지시로 삭제(계약서 v1.14 별도 비용 줄도 함께 걷음).
       옛 초안(케이크를 담아 둔 식순)은 그대로 돈다 — ORDER · PICKABLE · SECTIONS 에서 빼지 않는다(PICKABLE 에서 빼면 ritual-cue 가 저장된 케이크를 조용히 거른다).
       새로 담는 목록은 OFFER — 고르기 칸(담겨 있을 때만 보임 · order-preview _pkShow) · 담지 않은 순간 · AI 상담. */
  /* ★★[CAKE_OLD_OFF_1017 2026-10-17 사장님 «옛식순케이크빼»] 위 «옛 초안은 그대로 돈다»를 걷었다 — 케이크를 담아 둔 옛 초안도 케이크 커팅을 내지 않는다.
       걷은 순간(RETIRED)은 S.on 에 남아 있어도 «담김»이 아니다 — onOf · picked 가 거른다(화면 ② ③ ④ · 엔진 · 당일 콘솔 · 시간 · 준비물 · 요약이 모두 이 둘을 지난다).
       저장된 S.on.cake 는 지우지 않는다(되돌리기 쉽게 · 이 거름만 걷으면 돌아온다) · 옛 코스(축배 판 both · cake)는 ritual-cue norm 이 «축배»로 옮긴다.
       ★옛 초안에 케이크를 되살리기 금지 — 2026-10-17 사용자 지시로 삭제 */
  var RETIRED = { cake: 1 };
  var OFFER = PICKABLE.filter(function (k) { return !RETIRED[k]; });

  /* ★★[ACTS_FOUR 2026-09-26 코워크 회신 6 3-5] 네 막 — 휴대폰 · PC 같게. 준비한 순서는 실제 자리(인사와 편지 사이 → 10/12 [HEART_ORDER_1012] 덕담과 축가 사이)에 «있을 때만» 칸으로. ★[SPEECH_TILE_1012] 그 칸이 «축사»가 됐다(다른 순간과 같은 칸).
       종전 [FREE_OWN] 맨 아래 따로 묶음(«특별히 준비한 것이 있다면»)은 거뒀다 — 되살리지 말 것. */
  /* ★★[ACTS_SHIFT_1013 2026-10-13 · MATJEOL_SPLIT_1013] 맞절 칸이 생겨 여는 순간이 다섯 칸 — PC 에서 감사 인사가 혼자 둘째 줄로 떨어졌다(1280 실렌더).
       막 경계를 한 칸씩 뒤로 밀어 막마다 넷(PC 한 줄 · pick-v2 «4 · 4 · 4 · 4»)을 지킨다 — 순서(ORDER)는 그대로이고 칸이 서는 막만 바뀐다(10/12 덕담 칸을 옮겨 3 · 5 를 막은 것과 같은 길).
       여는 순간 = 영상 · 화촉 · 입장 · 맞절 / 약속의 순간 = 감사 인사 · 서약 · 반지 · 선언 / 마음의 순간 = 덕담 · 축사 · 축가 · 편지 / 닫는 순간 = 부모님께 인사 · 닫는 인사 · 축배 · 테이블 인사.
       덕담은 다시 마음의 순간 첫 칸(10/12 전 자리) · 부모님께 인사는 닫는 막 첫 칸(실전 식순의 «양가 부모님께 인사 → 하객께 인사»와 같은 끝 차례) */
  var SECTIONS = [
    { n: '여는 순간', d: '예식이 시작되는 자리', ks: ['prevideo', 'candle', 'entry', 'matjeol'] },   // [MATJEOL_SPLIT_1013] 맞절은 입장 바로 뒤 칸
    { n: '약속의 순간', d: '인사를 드리고, 말과 반지로 부부가 되는 자리', ks: ['welcome', 'vow', 'ring', 'declare'] },   // [ACTS_SHIFT_1013] 감사 인사가 이 막 첫 칸 · 종전 ★[HEART_ORDER_1012] «덕담은 이 막의 끝 칸»(선언 바로 뒤 · 자료 B · P · Py · Q 는 선언과 덕담을 한 덩어리)은 PC 칸 맞춤이었다 — 덕담의 차례는 그대로 선언 바로 뒤
    { n: '마음의 순간', d: '부부가 되어 처음 건네는 마음', ks: ['bless', 'free', 'song', 'midvid', 'letter'] },   // [ACTS_SHIFT_1013] 덕담이 이 막 첫 칸(10/12 BLESS_AFTER_DECLARE 때 이 막이 다섯 칸이라 약속의 순간 끝으로 옮겼던 것을 되돌림) · [SONG_BACK_1011] 축가는 선언 뒤 · [HEART_ORDER_1012] 차례는 덕담 → 축사 → 축가 → 편지 → 부모님께 인사 그대로
    /* [ACTS_SHIFT_1013] 닫는 막 — 첫 칸이 부모님께 인사 · 케이크 칸은 옛 초안이 담아 뒀을 때만([CAKE_OFF_1013] · [CAKE_TOAST_SPLIT]) · 테이블 인사는 닫는 인사 뒤([TABLE_GREET_1008]) · 칸 차례 = 실제 차례(닫는 인사 → 축배 → 테이블 인사 · [TOAST_LAST_1013])
       ★[TABLE_APART 2026-10-08 사장님 «그냥 두고 문구만 조금»] 테이블 인사 줄은 그대로 */
    { n: '축하 · 닫는 순간', d: '부모님께 인사하고, 테이블 인사와 축배로 본식을 닫는 자리', ks: ['tribute', 'cake', 'table', 'toast', '_close'] }   // ★[CARD_ORDER_1031 식순 걷기 1라운드 GPT 3] 칸 차례 = 실제 차례(END_FLOW_1030 · 테이블 인사 → 축배 → 닫는 인사) — 옛 칸 차례(닫는 인사 → 축배 → 테이블 인사)가 남아 고르는 화면과 하나씩 만들기 차례가 달랐다
  ];

  /* ── 카드 문구(시안 2판 EV + 명세 4장 고침) ──
     n 화면 이름 · sn 짧은 이름(띠·목록) · one 한 줄 설명 · shot 남는 장면 · who 누가 · why 이 자리인 까닭 */
  /* [GUESTS_ALL 2026-09-26 사장님 · 코워크 추가 전달 2 D13] «서른 분» → «하객 모두» — 하객이 스무 분인 두 분에게 «서른»은 틀린 말이 된다(정원 글은 그대로) */
  var CARDS = {
    prevideo: { n: '식전 영상', sn: '식전 영상', one: '개식 선언 뒤, 입장 전에 두 분이 준비한 영상을 상영해요.'   /* ★[PV_AFTER_OPEN_TX02 2026-11-06 이음매 TX02 · 대본 승인] 정각 개식 뒤 · 입장 전(화촉이 있으면 화촉 전) */   /* ★[PV_PHOTO_OFF_1023 검토 158 · PV_LINK_ONE 2026-10-04 사장님 «무조건 영상»] «영상이 없으면 사진으로 저희가 …» 문장 뺌 · 되살리지 말 것 */, shot: '영상을 보는 하객들의 얼굴',   /* ★[OPEN_WORDS_1013] «끝나면 두 분이 입장해요» 금지 — 예시 넷 모두 화촉이 영상과 입장 사이 · «가족들의 얼굴» → 하객들(GUESTS_OPEN) */ who: '하객(두 분은 문 밖에서 기다려요)' },
    candle: { n: '화촉', sn: '화촉', one: '두 집을 대표해 초에 불을 붙이고, 두 분이 걸어올 길을 먼저 밝혀요.',   /* ★[OPEN_WORDS_1013] «예식의 시작을 알려요» 금지 — 화촉은 영상 뒤 · 시작은 1분 전 안내 · 개식이 알린다(나레이션 2판 «길을 밝혀»와 같은 뜻) */ shot: '초에 불이 옮겨붙는 순간 · 불빛에 비친 얼굴',   /* [DETAIL_0925 B15] 서는 분에 따라 «누가»는 빌더가 바꾼다 */ who: '양가 어머님(누가 서실지는 두 분이 정해요)' },
    entry: { n: '입장', sn: '입장', one: '두 분이 함께 걸어 들어와, 나란히 서는 첫 장면을 남겨요.',   /* [MATJEOL_SPLIT_1013] 맞절은 바로 다음 순간 — 입장 글은 10/11 전 글로(MATJEOL_1011 때 «…맞절해요»를 붙였던 자리) */ shot: '문이 열리는 순간 · 두 분의 첫 장면', who: '두 분' },
    matjeol: { n: '맞절', sn: '맞절', one: '앞에 나란히 선 두 분이 서로 마주 보고 무도회 맞절로 인사해요.', shot: '마주 보고 고개 숙인 두 분의 옆모습', who: '두 분' },   // ★[MATJEOL_SPLIT_1013] 뼈대 글 — 대본 · 포즈 자료가 오면 고친다(자료표 «맞절» · 동작 팁 J · O «사진이 남는 순간»)
    welcome: { n: '감사 인사', sn: '감사 인사', one: '두 분이 하객께 짧게 감사 인사를 드려요.', nT: '감사문', oneT: '두 분이 오늘 와 주신 분들께 드리는 감사문을 직접 읽어요(한 분 1분쯤).' /* ★[THANKS_SWAP_1122] 감사문 판(S.welcomeKind 'thanks')의 이름 · 설명 */, shot: '하객을 바라보며 인사하는 두 분', who: '두 분' },   // ★[THANKS_GREET_1013 2026-10-13 사장님 «첫인사가 감사인사 부분이잖아» → «적절한 이름으로»] 이름 «첫인사» → «감사 인사» — «감사문»은 서약 카드 선택지 이름이라 겹친다 · 키 welcome · 녹음된 나레이션 글(«첫인사를 직접 드리겠습니다»)은 3단계 녹음이 바꾼다
    bless: { n: '부모님 덕담', sn: '덕담', one: '부모님이 두 분께 덕담을 전해요(한 분 1분쯤).'   /* [B2_GEUL_23] 설명은 설명형 — 요청형 «들려주세요»가 부모님께 하는 부탁처럼 읽혔다 */, shot: '말씀하시는 부모님과 듣는 두 분', who: '부모님 한 분~네 분', why: '성혼 선언 바로 뒤예요. 부부가 된 두 분께 부모님이 건네는 첫 말씀이에요.' },   /* [BLESS_AFTER_DECLARE] 선언을 읽은 아버님이 이어서 하셔도 돼요(자료 B · P · Q) */
    vow: { n: '혼인 서약', sn: '서약', one: '두 분이 서로에게 하는 약속을 직접 읽어요(한 분 1분쯤).',   /* ★[THANKS_SWAP_1122] 서약 카드는 늘 서약 — 감사문 설명(oneT)은 감사 인사 카드(welcome)로 옮겼다 */   /* ★[VOW_DECL_DIFF 2026-10-11 사장님 «서약과 성혼선언 차이를 헷갈릴 수 있으니 · 조사한 자료를 참고해서 · 이벤트 클릭하면 나오는 설명에»] 자료 R(혼인서약서 vs 성혼선언문 · «누가 읽느냐로 구분한다») · I(성혼선언문 다섯 판 · 낭독자 = 하객 대표 · 양가 아버지) — 서약 = 두 분이 서로에게 · 본인이 읽는다 / 선언 = 하객 앞에서 부부가 되었음을 · 두 분 대신 다른 분이 읽는다. 두 설명이 «누가 · 누구에게»를 같은 자리에서 말한다(① 미리 보기 PV_DESC 와 같은 뜻) */ shot: '서로를 보며 약속하는 옆얼굴', who: '두 분' },
    ring: { n: '반지 교환', sn: '반지', one: '서로의 손에 반지를 끼워 줘요.', shot: '반지를 끼워 주는 두 손', who: '두 분' },   // [RING_STAGE] 건네는 사람 없음(반지는 단상 위)
    declare: { n: '성혼 선언', sn: '선언', one: '두 분이 정하신 한 분이 성혼 선언문을 읽어, 부부가 되었음을 하객께 알려요.',   /* [B2_GEUL_26] «읽으면 … 알려요» 조건 관계 · 읽는다는 말 두 번 고침 */   /* ★[DECLARE_ANYONE 2026-10-12 사장님 «특정한 인물을 넣어 놓지는 말자»] 누구인지는 ② «읽어 주실 분» 칸에 두 분이 적는다 · 예시는 그 칸에만 */   /* ★[DECLARE_BY_PERSON 2026-10-12 사장님] 나레이션은 선언문을 읽지 않는다 · 읽을 분이 없으면 선언을 빼고 서약으로 */   /* [VOW_DECL_DIFF] 누가 읽는지(두 분이 아니다)가 서약과 가르는 기준 · 어떤 판으로 읽을지는 ② 칩이 말한다 */   /* ★[STAGE_LINES 2026-10-06 사장님] 종전 «부부가 되었음을 알려요» → «선언은 따로 있고 이 줄은 알림인가?»로 읽혔다 · 선언문이 곧 선언 */   /* [R1-35] «누가 · 말투»는 ② 칩이 말한다 */ shot: '하객 모두가 박수 치는 넓은 장면', who: '두 분이 정하신 한 분 · 하객은 박수' },   // [DECLARE_BY_PERSON] · [DECLARE_ANYONE]
    song: { n: '축가', sn: '축가', one: '가까운 분이 부르거나, 두 분 중 한 분 또는 함께 부를 수 있어요. 반주는 보내 주신 MR로 저희가 틀어요 · 악기 연주는 받지 않아요.', shot: '부르는 모습과 듣는 얼굴들', who: '노래하실 분(가까운 분 · 두 분 중 한 분 또는 함께)' }   /* ★[NARROW_170_1030 검토 170 N1] «가족 · 친구 / 두 분이 직접» → 넓게(칩 이름은 짧게 그대로) */,   // [SONG_BACK_1011] · [SONG_SELF_1011 2026-10-11 사장님 «추천대로»] 두 분이 직접 부르는 축가도(자료 C 신랑 축가 · G 신랑이 신부에게 · Q 두 분 듀엣)
    tribute: { n: '부모님께 인사', sn: '부모님 인사', one: '부부가 되어 처음 부모님께 고마움을 전하고, 안아\u00a0드려요.',   /* ★[HUG_WORDS_1013] «안아 드려요»가 두 줄에 갈리지 않게(390 실렌더 · THANKS_GREET_1013 과 같은 방법) · 동작 말은 TRIB_ACT.how 와 같은 «안아 드려요» 하나 · «품에 안기는 순간»은 사진 줄(PV_DESC · shot)에만 */   /* [R2-37] «인사» 겹침 · 칩(꽃과 포옹 · 신랑 큰절)을 되풀이하지 않게 */ /* [BOW_GROOM] 큰절 안내는 ② «신랑 큰절» 칩을 골랐을 때 칩 아래 힌트로 옮겼다([R1-35]) · [LIST_NAMES] 띠 칩 «부모님 인사» */  shot: '부모님께 안기는 순간', who: '두 분 · 양가 부모님', why: '마음의 순간을 다 마친 뒤예요. 부부가 되어 부모님께 드리는 큰 인사라서예요(한국 예식의 오랜 차례).'   /* [ACTS_SHIFT_1013] 칸은 닫는 막 첫 칸 · 차례는 그대로 */ },   /* [BLESS_AFTER_DECLARE 10/12] «선언 다음» → «뒤» · ★[HEART_ORDER_1012] 인사는 덕담 · 준비한 순서 · 축가 · 편지 뒤(자료 17곳 중 16곳) — 그중 담은 것이 없으면 WHY_ALONE */
    /* ★[TERM_BY_SPEAKER_1013 2026-10-13 코워크 레퍼런스 모음 3-9 «결혼식 용어는 말하는 사람으로 가른다»(정태진 사회자 카드뉴스)] 서약 = 두 분 · 성혼 선언 = 제3자 · 덕담 = 부모님 · 어르신 · 축사 = 친구 · 지인.
       축사 카드의 «가족이나 친구»가 덕담(부모님)과 겹쳐 «친구나 형제자매»로 맞췄다(형제자매는 실제 예식 C «동생들 축사» · 부모님 말씀은 «부모님 덕담») ·
       카드 · 준비 목록 · 예식 이야기 · 식순 화면 · 홈 FAQ · AI 상담 지식을 함께 맞춤 · 축가(누구나 부른다)는 표 밖이라 그대로 · «가족이나 친구»로 되돌리지 말 것 ·
       ★[COURSE_ONE_PROMISE_1030 검토 169 2026-10-30 사장님] «친구나 형제자매»도 좁게 읽혀 «가까운 분»으로 넓혔다(은사 · 사촌 · 이모 · 삼촌도 부탁할 수 있게) · 덕담(부모님) / 축사(가까운 분) 나눔은 그대로 */
    free: { n: '축사', sn: '축사',   /* ★[SPEECH_TILE_1012] 옛 이름 «준비한 순서»(영상 · 깜짝 선물 · 축사 · 기타) → 축사 칸 · 옛 초안의 다른 갈래는 chipLabel 이 이름을 댄다 */ one: '친구 · 형제자매 · 은사님 등 가까운 분이 두 분께 축하의 말을 전해요.' /* [B2_GEUL_29] «(3분 안팎)» 고정값 뺌 — 길이는 ② 칸(1 ~ 10분) 한 곳이 말한다 */, shot: '말하는 분을 보며 웃는 두 분', /* [FREE_WHAT] shot 은 shotOf 가 무엇을에 따라 고른다 */  who: '축사하실 분(가까운 분 한두 분)', why: '축가 앞이에요. 축하 순서가 한자리에 이어지도록.' },   /* ★[HEART_ORDER_1012] 축사는 축가 앞(자료 13곳 중 12곳) · 축가를 안 담으면 WHY_ALONE */
    letter: { n: '편지 낭독', sn: '편지', one: '부모님께, 또는 서로에게 쓴 편지를 읽어요.', shot: '편지를 읽는 목소리와 듣는 얼굴', who: '두 분' },   // ★[LETTER_KEEP_1013 2026-10-13 사장님 «편지는 두는 게 좋을 거 같아»] 순간을 줄일 때도 편지 카드는 남긴다(자료 기본 0/23 이어도) · 빼자는 제안을 다시 올리지 않는다
    cake: { n: '케이크 커팅', sn: '케이크', one: '두 분이 나이프를 함께 잡고 케이크를 잘라요.', shot: '함께 자르는 두 손', who: '두 분' },   // [CAKE_TOAST_SPLIT]
    toast: { n: '축배', sn: '축배', one: '두 분과 하객이 자기 자리에서 잔을 들어요. 두 분이 먼저 «위하여»를 외치면 하객이 함께 화답해요. 축배 잔은 저희가 준비해요.'   /* ★[TOAST_ORDER_TX04 2026-11-06 이음매 TX04 · 대본 승인] 잔 들기 → 두 분 선창 → 하객 화답(선창을 듣고 잔을 드는 뜻 없음 · 일어서라는 지시 없음) */, shot: '모두의 잔', who: '두 분 · 하객 모두', why: '닫는 인사 바로 앞이에요. 잔을 드는 자리는 여기 하나예요.' },   /* ★[END_FLOW_1030 검토 167] 테이블 인사 → 축배 → 닫는 인사 · 하객은 자기 자리에서(일어서기는 자유 · 앞으로 모이지 않는다) */   // [CAKE_TOAST_SPLIT] · [WINE_POUR_OFF] · [CLOSE_WORDS_1013] 다른 why 처럼 «[자리]예요. [까닭]»(TOAST_LAST_1013 · 자료 AA 1 · D · S «1부를 닫은 뒤 축배»)
    _close: { n: '닫는 인사', sn: '닫는 인사', one: '두 분이 하객께 인사하며 본식을 마쳐요. 전체 단체 사진 뒤에는 촬영 후 안내, 가족 사진과 추가 촬영이 이어져요.',   /* [B2_GEUL_11] 촬영 후 안내를 빼고 가족 · 친구를 고정 두 순서로 단정하던 글 고침(POST_FLOW 차례) */   /* ★[CLOSE_WORDS_1013] «이어서 하객 모두와 한 장» 금지 — 축배 · 테이블 인사를 담은 날은 그 뒤가 사진이다(자료 DD ③ «촬영 순서 미리») */ shot: '두 분 뒤로 보이는 하객들 · 단체 사진', who: '두 분 · 하객 모두' },
    table: { n: '테이블 인사', sn: '테이블 인사', one: '두 분이 테이블을 돌며 하객께 인사해요. 다 돌면 앞으로 돌아와 남은 순서를 이어가요. 그만큼 사진 시간은 줄어요.' /* [B2_GEUL_09 · d-07] 6테이블 · 9분 고정값 뺌 — 시간은 동적 표시 한 곳 */, shot: '하객 테이블로 다가가는 두 분 · 자리에서 맞는 얼굴들', who: '두 분 · 하객 모두' }   // [TABLE_GREET_1008]
  };

  /* ── 판 칩(카드 안 · 담은 뒤에만 보인다) ──
     값은 **기존 S 키**에 그대로 쓴다 — 엔진과 연출 단계가 이미 읽는 자리라 새 번역이 없다.
       declare → 칩 없음 · S.declareWho 는 두 분이 «읽어 주실 분» 칸에 적은 글([DECLARE_ANYONE 2026-10-12] · declBy · S.declare 는 더 안 쓴다)
       tribute → S.tributeSay (새 키 · 말의 길이) — 방식(꽃·포옹)은 연출 단계의 S.tribute 그대로
       letter  → S.letter   (both 는 새 코스 칩에 없다 · 옛 코스엔 그대로)
       toast   → S.toast · S.wine (새 키 · 축배가 있을 때만) */
  var CHIPS = {
    /* ★★[DECLARE_ANYONE 2026-10-12 사장님 «예를 들어 아버지 지인 친구 뭐 이렇게 얘기한 거지 특정한 인물을 넣어 놓지는 말자»] 성혼 선언은 칩이 없다 —
       읽어 주실 분은 두 분이 칸에 직접 적는다(declBy · DECL_HINT 는 그 칸의 예시). ★읽는 분 칩 되살리지 말 것:
       10/12 첫 판(신랑 아버님 · 신부 아버님 · 친구 · 지인 · DECLARE_BY_PERSON) · 그 전 판(나레이션 · 엄숙하게 / 따뜻하게 · 하객 박수로 답하기 · 가족이 낭독) */
    /* ★★[TRIB_ONE_SAY 2026-10-06 사장님 «한마디씩 · 1분쯤씩 겹치니깐 하나로 개선»] 말의 길이는 «말로 인사» 하나 + «말 없이» — 한마디부터 1분쯤까지 두 분 마음대로.
       ★값은 long 하나로 모은다 — 시간 몫(1분쯤씩)을 넉넉한 쪽으로 잡아야 140분 시간표 · 단체 사진 표 · 본식 범위(RANGE)가 그대로다(one 으로 모으면 표가 줄어 계약 문구까지 흔들린다).
       옛 값 one 은 CHIP_OK 에서 떨어져 long 으로 읽힌다(엔진 norm 도 DEF 로) · ★«한마디씩» · «1분쯤씩» 두 칩 되살리지 말 것 */
    tribute: [['long', '말로 인사'], ['none', '말없이']],   /* [DETAIL_0925 E] 준비 목록에는 «한 분 300자 안팎»([R1-20] 1분쯤 = 300자) */
    letter: [['each', '서로에게'], ['parent', '각자 부모님께']],
    toast: [['both', '케이크와 축배'], ['toast', '축배만'], ['cake', '케이크만']],
    /* ★★[WINE_POUR_OFF 2026-09-27 사장님 «와인은 우리가 준비하는 건데 그냥 건배사를 하려고 하는 건데 · 그런 이벤트가 있다면 없애야 할 거야»]
       두 와인을 한 잔에 붓기 · 양가 와인 한 병씩을 걷었다 — 축배는 저희가 준비한 잔으로 건배사만. 값은 늘 'none'(엔진은 'none'이면 붓는 줄을 만들지 않는다 · 옛 코스와 같은 길).
       고르는 칩 · 두 분 «와인 두 병» 챙길 것 · 양가 «와인 한 병씩» 부탁도 함께 사라진다. 되살리지 말 것 */
    wine: [['none', '붓지 않음']],
    /* ★[FREE_WHAT 2026-09-25 코워크 4-4] 준비한 순서 — 무엇을 × 길이. 라이브 노래 · 연주는 받지 않는다(사장님 결정 1 · 4). */
    /* [DETAIL_0925 E] 여섯 → 넷(FREE_KIND 네 갈래와 같게). 옛 값 dance · show · hand 는 chipOf · norm 이 갈래로 옮긴다 */
    /* ★★[FREE_ETC 2026-10-06 사장님 «기타 칸 만들자 · 직접 적을 수 있게 · 길이도 직접 · 춤 공연은 빼고»] 춤 · 공연(stage) 걷음 → 기타(etc) — 무엇을 글칸(S.freeEtc) · 길이 분 칸(S.freeLen 1~10).
       옛 값 stage · dance · show 는 기타로 읽는다(FREE_OLD) · ★«춤 · 공연» 칩 되살리지 말 것 */
    free: [['speech', '축사']],   /* ★★[NO_SHOW_1116 2026-11-16 대표님 16:53 «공연은 빼자»] 무대 칩(stage)은 다시 걷었다 — 축사 · 축가 둘 중 하나(SHOW_PAIR_1116 은퇴) · ★무대 칩 되살리지 말 것 · 옛 초안 stage · dance · show 는 midMigrate 가 축사로 */   /* ★[SHOW_PAIR_1116] 선물 · 기타 칩은 걷었다(옛 초안은 midMigrate 가 정리) */   /* ★[SPEECH_SONG_1115] 영상 갈래(video)는 걷었다 — 식중 영상은 따로 넣고 빼는 순간(midvid) · 옛 초안의 free + video 는 midMigrate 가 midvid 로 옮긴다 */   /* ★[MID17_NAME 2026-11-07 재검증 재수정 · 사장님 «식중 영상» 타일] 영상 갈래 이름 = «식중 영상»(nameOf · chipLabel · 띠가 같은 말) */   // ★[R2_SPEECH_LABEL_1014] «친구 · 가족의 축사» → «축사»(칸 이름과 같게 · TERM_BY_SPEAKER_1013 덕담 = 부모님 · 콘솔 배지 «여기는 고를 수 있어요 · 축사 · 3분»)
    freeLen: [['3', '3분'], ['2', '2분'], ['1', '1분']],
    midLen: [['3', '3분'], ['2', '2분'], ['1', '1분']],   // ★[SPEECH_SONG_1115] 식중 영상 길이(1~10분 · 분을 적는다) — 축사 길이(freeLen)와 따로
    /* ★[ENTRY_SCENE 2026-09-25 코워크 회신 4-3 · 추가 전달 B7] 입장의 «첫 모습»(새 키 하나) — 서로 바라보기 · 맞절.
       소리는 같다(모습 · 영상만 달라진다) · 시간표 그대로. 새 코스에만 · 옛 코스는 norm 이 look 으로 둔다. */
    entryScene: [['look', '서로 바라보기'], ['bow', '맞절']],
    /* ★[GOODS_CHOICE 2026-09-25 사장님 결정 · 코워크 회신4 5-1] 케이크 · 부모님께 드릴 꽃은 값에 들지 않는다.
       (역사) 두 분이 직접 준비하거나 저희에게 맡기던 판 → 2026-10-06 [GOODS_STUDIO] 로 늘 저희가 준비(별도 비용).
       업체 소개는 하지 않는다(사장님 «그냥 우리가»). 새 키 둘(S.cakeBy · S.flowerBy) · 소리와 시간표는 그대로. */
    /* ★★[GOODS_STUDIO 2026-10-06 사장님 «당일 준비 케이크랑 꽃이랑 부케랑 이런 건 우리가 준비하는 걸로 하자» ·
       «기본 조화 부케는 준비 · 생화를 희망하면 별도 · 케이크 · 부모님 꽃도 별도»] 고르는 칩(직접 준비 · 맡기기) 금지 — 2026-10-06 사용자 지시로 삭제.
       키 둘(cakeBy · flowerBy)은 옛 초안 호환으로 남기되 늘 studio 다(chipOf). 두 분 «챙길 것»에 케이크 · 꽃이 다시 들어가지 않는다. */
  };
  // 준비한 순서의 무엇을 → 여는 말 · 준비할 것 · 남는 장면의 갈래(영상 / 무대 / 건네기)
  var FREE_KIND = { video: 'video', etc: 'etc', gift: 'gift', hand: 'gift', speech: 'speech' };   // ★[NO_SHOW_1116] 무대 갈래(stage) 걷음 — 옛 값은 아래 FREE_OLD 가 축사로 읽는다
  var FREE_OLD = { stage: 'speech', dance: 'speech', show: 'speech', hand: 'gift' };   // ★[NO_SHOW_1116 대표님 «공연은 빼자»] 옛 무대 값(stage · dance · show) = 축사로 읽는다(옛 [FREE_ETC] 기타 · [SHOW_PAIR_1116] 축하 공연 둘 다 은퇴) · 옛 칩 값 → 갈래
  // 칩 값 ↔ S
  function chipOf(k, S) {
    S = S || {};
    if (k === 'declare') return '';   // [DECLARE_ANYONE] 칩이 없다 — 읽는 분은 declBy(S)
    if (k === 'tribute') return CHIP_OK('tribute', S.tributeSay) ? S.tributeSay : 'long';   // [TRIB_ONE_SAY] 옛 one → long
    if (k === 'letter') return S.letter === 'parent' ? 'parent' : 'each';
    if (k === 'toast') return 'toast';   // ★[CAKE_OLD_OFF_1017] 축배 판은 «축배» 하나 — 케이크가 든 판(both · cake)은 옛 초안에도 없다(종전: 담은 두 칸에서 따라 · 안 담으면 S.toast · 기본 both)
    if (k === 'wine') return 'none';   // [WINE_POUR_OFF]
    if (k === 'free') { var fv = FREE_OLD[S.freeWhat] || S.freeWhat; return CHIP_OK('free', fv) ? fv : 'speech'; }   // [SPEECH_TILE_1012] 모르는 값 · 빈 값은 축사(옛 기본 video)
    if (k === 'freeLen') return /^(10|[1-9])$/.test(String(S.freeLen)) ? String(S.freeLen) : '3';
    if (k === 'midLen') return /^(10|[1-9])$/.test(String(S.midLen)) ? String(S.midLen) : '3';   // [SPEECH_SONG_1115] 식중 영상 길이   // [FREE_LEN10 2026-10-06 사장님] 분을 직접 적는다 · 1~10분(계약서 v1.12 ①-2 «10분 안 · 길어진 만큼 단체 사진이 준다»)
    if (k === 'entryScene') return S.entryScene === 'bow' ? 'bow' : 'look';
    if (k === 'cakeBy' || k === 'flowerBy') return 'studio';   // [GOODS_STUDIO] 늘 저희가 준비 · 옛 초안의 self 도 studio
    return '';
  }
  /* ★★[DECLARE_ANYONE 2026-10-12 사장님 «특정한 인물을 넣어 놓지는 말자» · «낭독자는 지정해야 하는 건 맞아» · «작성하는 곳에 예시로»]
     성혼 선언문 읽어 주실 분 = 두 분이 칸에 적은 글(S.declareWho). 줄바꿈 · 겹친 띄어쓰기는 한 칸으로 · 30자까지.
     옛 칩 값(10/12 첫 판) gdad · bdad 는 그 이름으로 옮기고, 그 밖의 옛 값(friend · narr · family · ask · chorus · clap)은 빈칸(아직 안 정함)으로 읽는다. */
  var DECL_MAX = 30, DECL_HINT = '예) 아버님 · 친구 · 지인';   // 사장님 말 그대로(«아버지 지인 친구») · 폰 칸 한 줄에 선다(15자)
  var DECL_OLD = { gdad: '신랑 아버님', bdad: '신부 아버님', friend: '', narr: '', family: '', ask: '', chorus: '', clap: '' };
  function declText(v) { if (typeof v !== 'string') return ''; if (Object.prototype.hasOwnProperty.call(DECL_OLD, v)) return DECL_OLD[v];
    return v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, DECL_MAX); }
  /* ★★[DECL_TITLE_1031 검토 174 · 사장님 «호칭으로 불러 드리는 게 예의» · GPT 4라운드 → 0] 읽어 주실 분 = 호칭 칩 다섯(처음엔 아무것도 안 고름 · 한 분 낭독 · 양가 두 분 낭독은 이번에 안 넣는다).
       네 부모님 호칭은 나레이션이 그 호칭으로 부른다(여는 말 «오늘의 성혼 선언은 H께서 직접 해 주시겠습니다.» · 자리로 «H께서는 자리로 돌아가셔도 좋습니다.»).
       «그 밖의 분»은 30자 칸(S.declareWho · 이름이나 관계)을 진행 대본 · 콘솔에만 쓰고 나레이션은 «신랑 신부가 부탁드린 분»(136 · 255 그대로). 이름은 소리로 읽지 않는다.
       옛 데이터 — 옛 칸 글이 네 호칭과 글자 그대로 같을 때만 그 칩 · 옛 코드 gdad · bdad 그대로 · 나머지 글(실명 · «아버님» · 관계)은 «그 밖의 분» + 글 보존 · 빈 칸은 아직 안 고름.
       ★[DECLARE_ANYONE 2026-10-12] 의 «읽는 분 칩 금지»는 이 결정(10/31)이 바꿨다 — 칩은 호칭 다섯(누가 읽는지) · 나레이션이 선언문을 읽는 갈래는 «모먼트 에디트(나레이션)» 선택지 하나뿐(DECLARE_BY_PERSON → ★[DECLARE_STUDIO_1129] 2026-11-29 대표님 «선택으로 하자 · 나레이션으로 할 수도 있게») */
  var DECL_TITLES = [['gdad', '신랑 아버님'], ['bdad', '신부 아버님'], ['gmom', '신랑 어머님'], ['bmom', '신부 어머님'], ['other', '그 밖의 분']];
  /* ★★[DECLARE_STUDIO_1129 2026-11-29 대표님 «선택으로 하자 · 나레이션으로 할 수도 있게»] 읽어 주실 분에 «모먼트 에디트(나레이션)»를 선택지로 —
       기본은 지금처럼 사람(호칭 칩 다섯 · 처음엔 아무것도 안 고름) · 코스가 고르지 않는다(코스 추천에 넣지 않는다).
       고르면 두 분이 «두 분을 한 문장으로»(60자 안팎) · «장면 하나 더(선택)»를 예식 7일 전까지 적고, 스튜디오가 다듬어 예식마다 한 줄로 녹음한다.
       글 틀 = A안(한 문장) · 장면 칸이 차 있으면 B안 · 스튜디오 이름은 맨 끝 서명 한 번(«모먼트 에디트가 하객 여러분과 함께») — 회사가 문장 주어로 선언하지 않는다.
       ★스위치(DECL_STUDIO)는 꺼 둔다 — 성우 최종 뒤 «지금 vs 바뀐 뒤» 듣기를 대표님이 승인하시면 켠다. 끄면 화면 · 대본 · 인쇄물 · 콘솔이 지금과 한 글자도 다르지 않다(scripts/audit/decl-studio.mjs 가 대조).
       ★여전히 금지(되살리지 말 것): 가족이 낭독 · 하객 합송 · 하객이 함께 답하기 · 나레이션 엄숙 · 따뜻 판(옛 30 · 31) — 나레이션 선언은 이 선택지 하나로만 */
  var DECL_STUDIO = false;
  var DECL_STUDIO_CHIP = ['studio', '모먼트 에디트(나레이션)'];
  var DECL_STUDIO_IN = '오늘의 성혼 선언은, 이 자리의 모든 분을 대신하여 모먼트 에디트가 전해 드리겠습니다.';
  var DECL_LINE_MAX = 60, DECL_LINE_CAP = 80, DECL_STUDIO_DUE = '예식 7일 전까지';
  var DECL_LINE_HINT = '예) 대학 도서관에서 처음 만난 날부터 칠 년 동안, 서로의 가장 든든한 편이 되어 주었습니다.';
  var DECL_SCENE_HINT = '예) 긴 출장 끝에는 늘 먼저 마중을 나와 있던 사람이었습니다.';
  var DECL_STUDIO_SIGN = '모먼트 에디트가 하객 여러분과 함께.';
  var DECL_STUDIO_A = '오늘 두 사람은 이 자리에 모인 가족과 벗들 앞에서, 기쁜 날도 힘든 날도 함께 걷기로 굳게 약속하였습니다. 이에 두 사람이 부부가 되었음을, 여기 계신 모든 분과 함께 엄숙히 선언합니다.';
  var DECL_STUDIO_B = '이제 두 사람은 그 마음 그대로, 일생을 함께하기로 굳게 맹세하였습니다. 이 자리에 계신 모든 분을 증인으로 모시고, 두 사람의 성혼을 엄숙히 선언합니다.';
  var DECL_STUDIO_TODO = [[6, '스튜디오가 두 분 글을 다듬어 올려요'], [5, '두 분이 다듬은 글을 확인해요'], [4, '녹음하고 받아쓰기 · 이름 · 빠르기를 검사해요'], [3, '당일 재생 목록에 넣고 선언문 카드를 인쇄해요']];
  /* ★[DECL_REC_SUNGHON_1129 부서 결정 11/29] 녹음 입력 글만 «성혼» → «성:혼»(받아쓰기 엔진 셋 점검 — 그대로면 «성원 · 성운»으로 들렸고 «성:혼»은 3/3 · 2/3 · 기록 1-1 방 «성혼_발음점검.md»)
       화면 글 · 인쇄물 · 대본은 «성혼» 그대로 — 바꾸기는 녹음용 글(cue.rec · 관리 화면 «4일 전 녹음»)에만 · 성우가 확정되면 그 목소리로 다시 점검하고 다르면 이 규칙만 바꾼다(scripts/audit/decl-studio.mjs 가 화면 · 인쇄에 «성:혼»이 없는지 본다) */
  var DECL_REC_RULES = [['성혼', '성:혼']];
  function declRecText(t) { var s = String(t || ''); DECL_REC_RULES.forEach(function (r) { s = s.split(r[0]).join(r[1]); }); return s; }
  function declTitles() { return DECL_STUDIO ? DECL_TITLES.concat([DECL_STUDIO_CHIP]) : DECL_TITLES; }
  function declStudio(S) { return !!(DECL_STUDIO && S && S.declTitle === 'studio'); }
  function declLineText(v, n) { if (typeof v !== 'string') return ''; return v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || DECL_LINE_CAP); }
  function declEnd(t, more) { t = String(t || '').trim(); if (!t) return '';   // more = 뒤에 장면이 이어진다(«~이었고,» 는 쉼표 그대로 · «~고» 는 쉼표를 붙인다)
    if (more && /,$/.test(t)) return t; if (more && /(고|며|서)$/.test(t)) return t + ','; return /[.!?。]$/.test(t) ? t : t.replace(/,$/, '') + '.'; }
  function declDateText(d) { var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[1]) + '년 ' + (+m[2]) + '월 ' + (+m[3]) + '일' : '{예식 날짜}'; }
  /* 선언문 글 — o = { groom, bride, date(YYYY-MM-DD), plain(칸이 비었을 때 쓰는 지금 예시 1) } · 이름 · 날짜가 없으면 ○○○ · {예식 날짜} 자리 */
  /* ★[DECL_NAME_1130 J-1129-192 · 대표님 11/30 14:29 «추천대로»] 부르는 말 «신랑 ○○○ 군과 신부 ○○○ 양은,» → «신랑 ○○○, 신부 ○○○ 두 사람은,» — 이름 뒤 조사(은/는)가 받침에 따라 갈리지 않게 · 맺음 «모먼트 에디트가 하객 여러분과 함께»는 그대로 · 사람이 읽는 판(DECL_REF_PRINT)은 범위 밖 · 되살리기 금지 — 11/30 대표님 */
  function declStudioText(S, o) { o = o || {}; var g = declLineText(o.groom, 20) || '○○○', b = declLineText(o.bride, 20) || '○○○', d = declDateText(o.date);
    var s2 = declEnd(declLineText(S && S.declScene)), s1 = declEnd(declLineText(S && S.declLine), !!s2), sign = d + ', ' + DECL_STUDIO_SIGN;
    if (!s1 && !s2) return (o.plain ? o.plain + ' ' : '신랑 ' + g + ', 신부 ' + b + ' 두 사람은, ' + DECL_STUDIO_A + ' ') + sign;
    return '신랑 ' + g + ', 신부 ' + b + ' 두 사람은, ' + [s1, s2].filter(Boolean).join(' ') + ' ' + (s2 ? DECL_STUDIO_B : DECL_STUDIO_A) + ' ' + sign; }
  var DECL_ASKED = '신랑 신부가 부탁드린 분', DECL_OTHER_HINT = '예) 신랑 할아버님 · 신부 언니 · 신랑 친구';
  var DECL_OTHER_NOTE = '입력하신 이름이나 관계는 진행 대본에만 담고, 나레이션에서는 ‘신랑 신부가 부탁드린 분’으로 안내해요.';
  var DECL_TONE_HEAD = ['', '다음은 두 사람이 부부가 되었음을 선언하는 성혼 선언입니다.', '이제 이 결혼식의 가장 엄숙한 순서, 성혼 선언이 있겠습니다.', '다음은 성혼 선언입니다.'];   // 담백 136 · 격식 218 · 엄숙 230 · 힘차게 231 의 앞 문장(녹음된 문장 그대로)
  function declLabel(t) { var c = declTitles().filter(function (x) { return x[0] === t; })[0]; return c ? c[1] : ''; }   // [DECLARE_STUDIO_1129] 끄면 DECL_TITLES 그대로
  function declTitleOf(S) {
    var t = S && S.declTitle; if (t && declLabel(t)) return t;
    var v = S && S.declareWho; if (typeof v !== 'string' || !v) return '';
    if (v === 'gdad' || v === 'bdad') return v;
    var tx = declText(v); for (var i = 0; i < 4; i++) if (tx === DECL_TITLES[i][1]) return DECL_TITLES[i][0];
    return tx ? 'other' : '';
  }
  function declParent(S) { var t = declTitleOf(S); return t && t !== 'other' && t !== 'studio' ? t : ''; }   // [DECLARE_STUDIO_1129] 모먼트 에디트는 부모님 호칭이 아니다
  function declHon(S) { var t = declParent(S); return t ? declLabel(t) : DECL_ASKED; }   // 나레이션이 부르는 호칭
  function declInText(i, h) { return (DECL_TONE_HEAD[i] ? DECL_TONE_HEAD[i] + ' ' : '') + '오늘의 성혼 선언은 ' + h + '께서 직접 해 주시겠습니다.'; }
  function declSeatText(h) { return h + '께서는 자리로 돌아가셔도 좋습니다.'; }
  function declInSlug(base, t) { return base + '-' + t; }   // narr-declare-in-friend(-exN) + -gdad … (새 이름 · 134 · 135 RETIRED 는 다시 쓰지 않는다)
  function declSeatSlug(S) { var t = declParent(S); return t ? 'bridge-b9-declare-seat-end-' + t : 'bridge-b9-declare-seat-end'; }
  /* 덕담과 같은 분 — 글자 추측 대신 묻는다: 바로 다음이 덕담일 때만 «성혼 선언을 읽으신 분이 첫 덕담도 이어서 하시나요?»
       네 → 자리로 생략 · 그분이 첫 덕담 / 아니요 · 안 고름 → 자리로 → 귀석 · 마이크 전달 → 디렉터 GO.
       호칭 · 순서 · 덕담 유무가 바뀌면 답은 다시 확인(열쇠 declBlessKey · 글자 없는 코드만 · 공유 주소에 실어도 된다) */
  function declBlessAsk(S, seq) { if (declStudio(S)) return false; seq = seq || bodySeq(S); var i = seq.indexOf('declare'); return i > -1 && seq[i + 1] === 'bless'; }   // [DECLARE_STUDIO_1129] 나레이션이 읽은 날은 «첫 덕담도 이어서» 물을 분이 없다
  function declBlessKey(S) { return (declTitleOf(S) || '-') + '|' + (declBlessAsk(S) ? 1 : 0); }
  function declBlessOf(S) { var v = S && S.declBless; if (v !== 'yes' && v !== 'no') return ''; return S.declBlessKey === declBlessKey(S) ? v : ''; }
  function declBy(S) {   // 화면 · 대본 · 콘솔의 «읽는 분» — 호칭 칩 이름 · «그 밖의 분»은 칸 글(비면 «그 밖의 분») · 안 고름 ''
    var t = declTitleOf(S); if (!t) return '';
    if (t !== 'other') return declLabel(t);   // [DECLARE_STUDIO_1129] studio = «모먼트 에디트(나레이션)»(켰을 때만)
    return declText(S.declareWho) || '그 밖의 분';
  }
  function CHIP_OK(k, v) { return (CHIPS[k] || []).some(function (c) { return c[0] === v; }); }
  function setChip(S, k, v) {
    if (!CHIP_OK(k, v)) return S;
    if (k === 'tribute') S.tributeSay = v;   // [DECLARE_ANYONE] declare 칩은 없다(읽는 분은 칸에 적는다 · setv)
    else if (k === 'letter') S.letter = v;
    else if (k === 'toast') S.toast = v;
    else if (k === 'wine') S.wine = v;
    else if (k === 'free') S.freeWhat = v;
    else if (k === 'freeLen') S.freeLen = v;
    else if (k === 'midLen') S.midLen = v;   // [SPEECH_SONG_1115]
    else if (k === 'freeEtc') S.freeEtc = String(v || '').slice(0, 40);   // [FREE_ETC]
    else if (k === 'entryScene') S.entryScene = v;
    else if (k === 'cakeBy' || k === 'flowerBy') S[k] = 'studio';   // [GOODS_STUDIO] 고르는 칸 없음
    return S;
  }
  /* 판 이름(목록 · 띠) — 칩 이름과 같되 둘만 다르다.
     ★[TRIBUTE_CROSS 2026-09-25 코워크 4-6] 인사 «한마디씩» + 편지 «각자 부모님께»를 함께 담으면
       인사 한마디는 **서로의** 부모님께 드린다(신랑 → 장인 · 장모님, 신부 → 시부모님) — 편지와 겹치지 않는다.
     ★준비한 순서는 «영상 · 3분»처럼 둘을 한 이름으로. */
  /* ★★[TRIB_NO_HUG_1030 검토 172 · 사장님 «전부 진행»(추천대로 10/30)] 부모님께 인사(말로 · 말없이 둘 다)의 «인사와 포옹 / 인사만» — 새 키 S.tribHug('off' = 인사만 · 그 밖은 지금 그대로 인사와 포옹).
     인사만이면 포옹 청하는 줄(256)과 그 동작 대기 · 동작 안내를 건너뛰고 맺는 말로 · 콘솔 · 미리 듣기 · 연습 · 대본 · 길이 · 카드 글이 이 하나를 본다. 새 코스만(옛 코스는 지금 그대로) */
  var HUG_SEC = { call: 4.2, act: 15, slack: 20 };   // call = 256 녹음 길이(4.18초 · ffprobe) · act + slack = 콘솔 포옹 큐의 사람 구간 35초(base − 35)
  function hugOff(S) { return !!(S && S.course === 'open' && S.tribHug === 'off' && onOf(S, 'tribute')); }
  function crossTribute(S) { return onOf(S, 'tribute') && chipOf('tribute', S) === 'long' &&   /* [TRIB_ONE_SAY] 말로 인사 + 편지 «각자 부모님께» → 서로의 부모님께 */ onOf(S, 'letter') && chipOf('letter', S) === 'parent'; }
  function chipLabel(k, S) {
    if (k === 'tribute' && crossTribute(S)) return '서로의 부모님께 말로 인사';   // [TRIB_ONE_SAY]
    if (k === 'free') return (chipOf('free', S) === 'etc' ? (String(S.freeEtc || '').trim() || '기타') : labelOf('free', chipOf('free', S))) + ' · ' + chipOf('freeLen', S) + '분';   // [FREE_ETC] 기타는 적은 이름 · 길이는 분 그대로
    if (k === 'midvid') return MID_NAME + ' · ' + chipOf('midLen', S) + '분';   // [SPEECH_SONG_1115]
    return labelOf(k, chipOf(k, S));
  }
  function labelOf(k, v) { var c = (CHIPS[k] || []).filter(function (x) { return x[0] === v; })[0]; return c ? c[1] : ''; }
  // 손으로 처음 담을 때의 기본 판(명세 5장)
  /* ★[SAVED_OK 2026-09-25 코워크 추가전달 1-2] 새 코스가 S 에 적는 값 중 옛 표(DECLARE 등)에 없는 것 — 판정은 여기 한 곳.
     «하객 박수로 답하기»(S.declare='clap')가 옛 표에 없어 ④ rowVal 이 TypeError 로 멈추고(‹기록› 예시가 ④ 를 못 열었다),
     새로고침하면 _applySaved 가 '1'(엄숙하게)로 말없이 바꿔 그대로 저장했다. */
  var SAVED_OK = { declare: ['1', '2', 'clap'] };   // [DECLARE_BY_PERSON] 옛 초안의 S.declare 값 — 더 안 쓰지만 옛 판이 읽어도 멈추지 않게 남긴다
  function savedOk(key, v) { return !!SAVED_OK[key] && SAVED_OK[key].indexOf(String(v)) > -1; }
  var DEF = { entry: 'A', declareWho: '', declare: '1', tributeSay: 'long', letter: 'each', toast: 'both', wine: 'none', candleWho: 'mothers', freeWhat: 'speech', freeLen: '3', midLen: '3', entryScene: 'look' };   // [SPEECH_TILE_1012] freeWhat 기본 = 축사

  /* ── 화촉 서는 분(연출 단계 · S.candleWho) ── */
  /* ★★[PARENTS_ENTRY_OFF 2026-10-12 사장님 «양가부모님 입장은 생략»] 화촉 «서는 분»은 10/11 전 차례로 되돌렸다 — 양가 어머님(기본) · 양가 아버님 · 양가 부모님 네 분 · 다른 두 분.
     «네 분»은 자리에서 앞으로 나와 불을 밝히는 판이다(따로 걸어 들어오는 입장 없음). 우리는 두 분 입장 한 번이 행진이라 그 앞에 걷는 순서를 하나 더 두지 않는다
     ★[CANDLE_BOW_1012 2026-10-12 사장님 «부모님 입장을 생략한다는 얘기였어 · 신랑 신부는 입장해야지»] 생략은 부모님 입장 하나 — 신랑 신부 입장은 늘 있다(ALWAYS.entry) ·
       불을 밝힌 뒤 하객께 인사는 입장이 아니라 화촉의 한 동작이라 어느 분이 서든 한다(자료 D · G · O)
     (자료 7곳 B · C · G · M · N · P · Q 의 «리마인드 입장»은 장부 «양가 부모님 입장» 줄에서 우리 컨셉으로 걸렀다).
     ★되살리지 말 것: 첫 칸 «부모님 함께 입장»(10/11 CANDLE_PARENTS_FIRST · 네 분 입장 → 하객께 인사 → 어머님 점화 · +20초) */
  /* ★★[CANDLE_FOUR_OFF_1019 검토 140 · 사장님 10/19 17:28 «양가 부모님 네 분이 화촉하는 경우는 없을 것 같으니 빼자»] 고르는 칩에서 «양가 부모님 네 분»을 뺐다.
       저장된 'parents' 는 읽을 때 기본(양가 어머님)으로 — candleWhoOf 한 곳 · 엔진은 CANDLE_WHO 에 없는 값을 기본으로 바꾼다(ritual-cue).
       네 분 판 글 · 소리(narr-candle-in-parents · narr-candle-bow-four 139)는 번호 그대로 두고 쓰지 않는다 — ★되살리지 말 것(칩 · 부탁 글 · AI 지식) */
  var CANDLE_WHO = [['mothers', '양가 어머님'], ['fathers', '양가 아버님'], ['others', '다른 두 분']];
  function candleWhoOf(S) { var w = (S && S.candleWho) || DEF.candleWho; return CANDLE_WHO.some(function (c) { return c[0] === w; }) ? w : DEF.candleWho; }   // [R2-34] 두 분짜리끼리 먼저(어머님 · 아버님) · 키는 그대로라 저장 초안과 호환   // [R1-36] 둘째만 «양가»가 빠져 한쪽 부모님인지 네 분인지 헷갈렸다(부탁 글은 «양가 어머님과 아버님께서»)

  /* ── 예시 넷(명세 5장) · on = 담는 순간(늘 있는 guest·entry 제외) · set = 판 ── */
  /* ★★[EXAMPLES_0925 2026-09-25 사장님 결정 3 · 코워크 회신 둘째 판 4-5] 기록 · 약속에 부모님께 인사를 더함 ·
       전부는 인사 한마디를 «서로의 부모님께»(편지를 각자 부모님께 쓰므로 · TRIBUTE_CROSS).
     ★식전 영상은 넷 모두 담아 둔다(PREVIDEO_PICK · 종전 PREVIDEO_ALWAYS 와 같은 화면). 옛 «준비한 순서는 어느 예시에도 없다»(9/25 «특별히 준비했을 때만 · 몇 없음»)는
       2026-10-12 [SPEECH_TILE_1012] 로 바뀌었다 — 그 칸이 축사가 되어 «정석»에 담는다.
       기록은 12~17분 그대로(«시간보다 자연스러운 예식» — 사장님). */
  /* ★[DECLARE_BY_PERSON 2026-10-12] 예시는 성혼 선언을 누가 읽을지 정하지 않는다(종전 기록 «하객 박수로 답하기» · 약속 «나레이션 · 따뜻하게» · 가족 · 간결 «나레이션 · 엄숙하게» — 나레이션 선언을 걷었다).
     읽어 주실 분은 두 분이 고르고 부탁한다 · 안 고르면 할 일에 «읽어 주실 분 정하기»가 남는다 */
  var EXAMPLES = [
    /* ★★[EX_BRIEF 2026-09-26 사장님 결정 · 코워크 회신 9/26 3-2] 넷째 «전부» → «간결» · «약속»의 부모님께 인사 → 말 없이.
         «전부»(all)는 거뒀다 — 저장된 초안의 pickFrom:'all' 은 exampleOf 가 null 이라 originOf 가 «직접 고르셨어요.»로 조용히 보인다
         (담은 순간은 그대로). 되살리지 말 것. feel = 카드의 분위기 한 줄(① 개편 [PICK_V2] 이 쓴다). */
    /* ★★[EX_STD_1012 2026-10-12 사장님 «정석 · 기록 · 가족 · 간결 (추천)» · 2단계 «스탠다드가 되는 작업이니깐 실전 자료들 잘 참고해서 완성도 높게»]
         예시 넷 = 같은 뼈대 + 예시마다 성격 한두 개(나침반 «필수는 고정 · 선택은 2~3개» — P · yoonypic · N).
         뼈대 = 화촉(자료 23/23) · 입장 · 맞절(22) · 서약(21) · 성혼 선언(21) · 부모님께 인사(23) + 우리 몫 식전 영상 · 축배(2부가 없어 본식 끝 축하 · 빼면 «끝이 조용한 편» 알림).
         ★[TOAST_LAST_1013 2026-10-13 사장님 «축배 코스 한 곳에 넣어 볼까?» → 추천 «기록» 한 곳] 축배는 뼈대에서 내려 «기록» 예시에만 둔다 — 자료 23곳 중 본식에 둔 곳 0 · 2부에 둔 곳 2(D · S) + AA 릴스 다섯 모두 2부.
           «기록»(밝고 경쾌하게 · 하객과 가까이)은 테이블 인사가 있어 «축배 → 테이블 인사»(AA 이재련 · D)가 그대로 선다 · «끝이 조용한 편» 알림은 함께 걷었다(아래 NOTICE).
         정석 = + 첫인사 · 축사 3분(«덕담 또는 축사» 자리 18/23 · 실제 예식 7/8 · [SPEECH_TILE_1012]) · 축가(19.5/23 · 실제 예식 8곳 중 7곳) — 자료의 «실패 없는 뼈대» 그대로 · 기록 = + 첫인사 · 테이블 인사(우리 고유 · 자료 D 는 2부) ·
         가족 = + 첫인사 · 덕담(B · P · Q — 선언을 읽은 아버님이 덕담까지) · 축가 · 간결 = 뼈대만(A — 축사 · 축가 없이도 «깔끔»).
         ★예시에 넣지 말 것: 반지(9/23 · 10/11 사장님 «반지교환 이런 건 코스에 빼고 원하면 넣을 수 있게» → «반지 · 케이크») · 케이크(같은 결정 · 자료는 2부 → 10/13 [CAKE_OFF_1013] 새로 담지 않는다) ·
           편지(0/23 · «서로에게 쓴 말»은 서약이 맡는다 · 10/13 [LETTER_KEEP_1013] 카드는 남긴다) — 반지 · 편지는 + 로 담는다(장부 «기본에서 내림»).
         ★«약속»(promise · 편지 중심)은 걷었다 — 저장된 초안의 pickFrom:'promise' 는 exampleOf 가 null 이라 «직접 고르셨어요.»(담은 순간은 그대로 · EX_BRIEF 와 같은 길). 되살리지 말 것.
         ★테이블 인사는 기록에만 — 6테이블 9분이라 축가와 함께면 늦어진 날 단체 사진 14분(SHORT_MIN 16 아래 · 5테이블까지는 괜찮다) · 사장님 10/12 «지금처럼»(테이블마다 한 장 따로 남기지 않는다).
         ★숫자(본식 · 테이블 인사 · 단체 사진)는 엔진이 잰다 — scripts/audit/open-course.mjs 의 WANT · SEC. 넷 모두 알림 없음 · 홈 · 계약서의 «본식 약 N~M분»(RANGE)은 아래 RANGE 주석(TOAST_LAST_1013 · 7~25). */
    /* ★★[EX_ENTRY_FEEL_1012 2026-10-12 사장님 «느낌에 맞춰 넷 다 (추천)» · 2단계 점검] 예시가 미리 누르는 입장 멘트 칩 = 그 예시의 느낌 한 줄과 같은 결.
         정석(익숙하고 편안하게) 담백하게 — 빌더 기본값(A)과 같다 · 기록(밝고 경쾌하게 · 하객과 가까이) 힘차게 12초 ·
         가족(격식 있고 뭉클하게) 다정하게 그대로(«부모님께는 여전히 아이 같은 두 사람이») · 간결(짧고 단정하게) 격식 있게 16초 —
         간결에는 첫인사가 없어 «귀한 걸음 해 주신 여러분» 감사 한마디가 입장에서 한 번 나간다(자료 M «참석 감사 멘트는 필수»).
         옛 짝(정석 격식 있게 · 기록 담백하게 · 간결 담백하게 = 가장 긴 23초)은 걷었다.
         ★멘트 글은 그대로다 — 사장님 «멘트는 대대적으로 한번 개선 작업을 할 거야 따로»(3단계) · 그때 이 짝도 함께 다시 본다. */
    { k: 'standard', nm: '정석', title: '실제 예식에서 가장 많이 하는 순서', feel: '익숙하고 편안하게 · 가장 많이 하는 순서', on: ['prevideo', 'candle', 'welcome', 'vow', 'song', 'tribute'], set: { entry: 'A', tribute: 'long', free: 'speech', narEx: { speech: 1, matjeol: 4 } } }   /* ★[NARR_GO_1122 ⑦ · NARR_종합 #7 · 대표님 11/22 «나레이션 추천대로»] 맞절 = 252 «담백하게»(간결과 같은 자료 줄) — 160 «… 맞절이 있겠습니다. 맞절은 … 인사인데요»는 예고 + 뜻풀이 + «인데요»로 말투가 가벼워졌다 · 칩 차례 · 이름은 그대로(«격식 있게» 칩을 누르면 160) */   /* ★[SPEECH_SONG_1115 2026-11-15 대표님 «축사 · 축가는 둘 중 하나»] 정석은 축가만(자료 축가 19.5/23 · 축사 13.5/23 · 대본 확인 대기) */   /* ★[REVIEW26_1023 검토 150-2 2)] 축사 «격식 있게»(174) — 선언 여는 말 136 «오늘의 성혼선언은 … 부탁드린 분께서» 1분 뒤 103 «오늘의 축사는요, … 부탁드린 분께서»(같은 틀)를 피한다 */,   // [EX_STD_1012] · [EX_ENTRY_FEEL_1012] 입장 담백하게(빌더 기본값과 같다 · 옛 격식 있게)
    { k: 'record', nm: '기록', title: '부부가 되는 순간, 모두의 박수', feel: '밝고 경쾌하게 · 하객과 가까이' /* [TABLE_GREET_1008 사장님 «기록에 넣고 소개를 바꾼다»] 옛 «단체 사진을 넉넉히» — 테이블 인사 9분이 들어 단체 사진 15~20 → [EX_STD_1012] 반지 · 케이크가 빠져 18~22 */, on: ['prevideo', 'candle', 'welcome', 'vow', 'tribute', 'toast', 'table'], set: { entry: 'B', tribute: 'none', narEx: { close: 3, matjeol: 4 } } }   /* [NARR_GO_1122 ⑦] 맞절 252 */   /* ★[REVIEW26_1023 검토 150-2 6)] 닫는 멘트 «격식 있게»(187 · «마지막까지» 없음) — 기록은 닫는 인사 뒤에 축배 · 테이블 인사가 이어진다 */,
    { k: 'family', nm: '가족', title: '부모님과 나누는 순간', feel: '격식 있고 뭉클하게 · 부모님이 말씀하세요', on: ['prevideo', 'candle', 'welcome', 'declare', 'bless', 'song', 'tribute'], set: { entry: 'E', tribute: 'long', narEx: { open: 1, candle: { mothers: 1 }, matjeol: 4, bless: 1 } } }   /* [NARR_GO_1122 ⑦] 맞절 252 */   /* ★[BASE_SWAP_1023 검토 156] 가족은 뭉클이 결이라 화촉 «뭉클하게»(91 · 지금까지 나가던 글)를 따로 고른다 */   /* ★[REVIEW26_1023 검토 150-2 3)] 덕담 «격식 있게»(232 · 박수 청 없음) — 덕담 맺는 말 24 박수 청 → 축가 → 250 박수 청이 잇달았다 */,   // ★[EX_CHIP_DEF_1019 검토 137-3] 개식 «격식 있게»(148 · U1 · «격식 있고 뭉클하게»와 맞다)   // [EX_STD_1012] + 축가 · − 반지 · 케이크
    { k: 'brief', nm: '간결', title: '짧게, 핵심만', feel: '짧고 단정하게 · 두 분의 약속에 집중', on: ['prevideo', 'candle', 'vow', 'tribute'], set: { entry: 'C', tribute: 'none', narEx: { open: 2, matjeol: 4 } } }   /* ★[BASE_SWAP_1023 검토 156] 화촉 «담백하게»는 이제 기본(옛 mothers: 1) */   /* ★[REVIEW26_1023 검토 150-1 1)] 간결 화촉 = 151 «담백하게»(단상 · 점화 안내로 끝남) — 137-3 의 «잔잔하게»는 B7 «이제»를 피하려던 것인데 ENTRY_READY_1019 로 까닭이 없어졌다 · «먼저» 두 번(149 · 152)도 풀린다 */   // ★[EX_CHIP_DEF_1019 검토 137-3] 개식 «담백하게»(149) · 화촉 «잔잔하게»(152 · 어머님일 때만) · 맞절 «담백하게»(252) — 개식 137 «박수와 함성» · 입장 C «큰 박수와 함성» 5분 안 둘을 풀었다 · 화촉 «담백하게»(«이제 …»)는 B7 «이제 …»와 85초라 «잔잔하게»   // [EX_ENTRY_FEEL_1012] 입장 격식 있게(옛 담백하게 23초) · [EX_STD_1012] + 화촉 · 부모님께 인사(말 없이) · − 반지 · 케이크(본식 8~12 그대로)
  ];
  /* ★★[COURSE_ONE_PROMISE_1030 검토 169 2026-10-30 사장님 «둘을 같이 하는 건 아니다» · 주례 없는 우리 예식] 추천 코스는 서약 · 선언 가운데 하나만 —
       정석 · 기록 · 간결 = 서약만 · 가족 = 선언만(아버님이 선언문을 읽고 덕담으로 이어지는 흐름 · 자료 B · P · Q) · 두 분이 고르기에서 둘 다 담는 것은 막지 않는다 ·
       저장된 옛 고객 식순은 그대로(예시는 누를 때만 입힌다) · 본식 상한(capEx)은 이 표에서 잰다(BODY_CAP_1030) */
  function exampleOf(k) { for (var i = 0; i < EXAMPLES.length; i++) if (EXAMPLES[i].k === k) return EXAMPLES[i]; return null; }
  // 예시를 S 에 입힌다 — 순간은 통째로 바꾸고, 판은 기본 위에 예시 값을 얹는다
  function applyExample(S, k) {
    var ex = exampleOf(k); if (!ex) return S;
    S.exv = 2;   // [BASE_SWAP_1023] 예시가 넣는 칩 번호는 새 차례
    S.on = {}; ex.on.forEach(function (x) { S.on[x] = 1; });
    thanksSet(S, false);   // [THANKS_SWAP_1122] 예시의 감사 인사는 감사 인사 판(감사문 글은 보관 칸으로)
    S.entry = ex.set.entry || DEF.entry;
    /* [DECLARE_BY_PERSON · DECLARE_ANYONE] 예시는 읽을 분을 정하지 않는다(두 분이 적는다) · 적어 둔 분은 그대로 둔다 */
    setChip(S, 'tribute', ex.set.tribute || DEF.tributeSay);
    setChip(S, 'letter', ex.set.letter || DEF.letter);
    /* ★[EX_CHIP_DEF_1019 검토 137-3] 예시가 정하는 «○○ 멘트» 칩(개식 · 화촉 · 맞절) — 예시를 누를 때만 그 예시의 기본으로(저장된 주문은 보던 글 그대로 · MOOD_ROW_OFF_1019 때처럼) ·
         정하지 않은 예시(정석 · 기록)는 세 칩을 예시 1 로 되돌린다(앞서 누른 예시의 칩이 남지 않게) · 화촉은 서는 분마다(어머님일 때만 잔잔하게 · 다른 분은 그분 기본) */
    (function () { var ne = ex.set.narEx || {}, cur = S.narEx || {};
      ['open', 'candle', 'matjeol', 'speech', 'bless', 'close'].forEach(function (k) { var v = ne[k];   /* [REVIEW26_1023 검토 150-2] 축사 · 덕담 · 닫는 멘트도 예시가 정한다(정하지 않은 예시는 예시 1 로) */ if (v && typeof v === 'object') v = v[candleWhoOf(S)] || 0; if (v) cur[k] = v; else delete cur[k]; });
      if (Object.keys(cur).length) S.narEx = cur; else delete S.narEx; })();
    S.ctSplit = 1; S.toast = toastMode(S); S.wine = 'none';   // [CAKE_TOAST_SPLIT] 케이크 · 축배는 담은 칸이 정한다 · [WINE_POUR_OFF]
    setChip(S, 'free', ex.set.free || DEF.freeWhat);
    setChip(S, 'freeLen', ex.set.freeLen || DEF.freeLen);
    S.pickFrom = k;
    return S;
  }

  /* ★★[SPEECH_SONG_1115 2026-11-15 대표님 23:05] ① 축사 · 축가는 한 카드 · 둘 중 하나 ② 식중 영상은 따로 넣고 빼는 순간(midvid · 축사 · 축가와 상관없이).
       옛 초안 — free 한 칸의 영상 갈래(S.on.free + S.freeWhat 'video' · 길이 S.freeLen) → S.on.midvid + S.midLen(free 는 빈 축사 칸으로) ·
       축사(free · speech)와 축가(song)를 둘 다 담은 초안 → 축가를 남긴다(정석 예시와 같은 쪽 · 대본 확인 대기) · 깜짝 선물 · 기타(옛 갈래)는 축가와 함께 둘 수 있다(축사가 아니다).
       부르는 곳: 엔진 norm(RitualCue) · 빌더가 초안을 읽을 때 · 담을 때(pairOn) — 저장 값을 바꾸는 곳은 여기 한 곳 */
  var PAIR = ['free', 'song'];   // ★[NO_SHOW_1116] 축사 · 축가 둘 중 하나(옛 SHOW_PAIR_1116 셋째 갈래 걷음 · 되살리지 말 것)   // 축사 · 축가 한 카드(① 칸 이름 «축사 · 축가»)
  function isSpeech(S) { return FREE_KIND[FREE_OLD[S && S.freeWhat] || (S && S.freeWhat) || DEF.freeWhat] === 'speech'; }
  function midMigrate(S) {
    if (!S || typeof S !== 'object') return S; if (!S.on) S.on = {};
    var fw = FREE_OLD[S.freeWhat] || S.freeWhat;
    if (FREE_KIND[fw] === 'video') {
      if (S.on.free) { S.on.midvid = 1; if (/^(10|[1-9])$/.test(String(S.freeLen))) S.midLen = String(S.freeLen); delete S.on.free; }
      S.freeWhat = 'speech'; if (S.freeLen != null && !S.on.free) S.freeLen = DEF.freeLen;
    }
    if (FREE_OLD[S.freeWhat] === 'speech') S.freeWhat = 'speech';   // ★[NO_SHOW_1116] 옛 무대 초안(stage · dance · show) = 축사 칸으로(켜짐 그대로 · 축가와 함께면 아래 줄이 축가를 남긴다)
    var fk2 = FREE_KIND[FREE_OLD[S.freeWhat] || S.freeWhat];
    if (fk2 === 'gift' || fk2 === 'etc') { delete S.on.free; S.freeWhat = 'speech'; }   // ★[SHOW_PAIR_1116] 선물 · 기타 = 상담 메모(빌더 칸 없음) · 옛 초안은 꺼 둔다
    if (S.on.free && S.on.song) delete S.on.free;   // 축사 · 축가 둘 중 하나 — 둘이 켜진 옛 초안은 축가를 남긴다
    return S;
  }
  /* 한 카드 안 고르기 — which = 'free'(축사) | 'song'(축가) | '' (둘 다 빼기) · 다른 쪽은 늘 꺼진다 */
  function pairSet(S, which) { if (!S.on) S.on = {}; delete S.on.free; delete S.on.song; if (which === 'free') { S.on.free = 1; S.freeWhat = 'speech'; } else if (which === 'song') S.on.song = 1; return S; }   // ★[NO_SHOW_1116] 셋째 갈래(stage) 걷음
  /* ★★[THANKS_SWAP_1122 2026-11-22 사장님 «추천대로»] 감사 인사 ↔ 감사문 둘 중 하나(축사 · 축가 PAIR 와 같은 꼴) — 엔진 순간은 welcome 하나 · 판 S.welcomeKind 'thanks' = 감사문(그 밖 = 감사 인사).
       서약 카드는 늘 서약(옛 S.vowKind · «무엇을 읽나요 · 서약 / 감사문» 칩 금지 — 2026-11-22 사용자 지시로 삭제) · 서약과 감사문은 함께 담을 수 있다 · 감사문은 신랑 먼저, 신부 다음으로([VOW_GROOM_FIRST_1122]).
       글칸은 감사 인사 칸(S.tx['welcome.g' · 'welcome.b'] · 옛 한 칸 welcomeText) — 판을 바꾸면 다른 판 글은 S.tx['welcomeAlt.g' · 'welcomeAlt.b']에 보관했다 되돌린다(현장 체크 mkc · 끝 신호 cueSig · 줄 표시 txLn 도 같이).
       옛 초안(서약 카드에서 감사문을 고른 S.vowKind 'thanks') → thanksMigrate 가 감사문 판(welcome · thanks)으로 옮긴다(서약은 빠지고 · 서약 글칸 = 감사문 글). 부르는 곳: 엔진 norm(RitualCue) · 빌더가 초안을 읽을 때 */
  var WALT = 'welcomeAlt';
  function thanksOn(S) { return !!(S && S.welcomeKind === 'thanks'); }
  function _wSwap(o, a, b) { if (!o || typeof o !== 'object') return; ['g', 'b'].forEach(function (w) { var x = o[a + '.' + w], y = o[b + '.' + w]; if (y != null && y !== '' && y !== 0) o[a + '.' + w] = y; else if (x != null) o[a + '.' + w] = (typeof x === 'string' ? '' : 0); if (x != null && x !== '' && x !== 0) o[b + '.' + w] = x; else if (y != null) o[b + '.' + w] = (typeof y === 'string' ? '' : 0); }); }
  function thanksSet(S, want) { if (!S) return S; want = !!want; if (thanksOn(S) === want) return S;
    ['tx', 'mkc', 'cueSig', 'txLn'].forEach(function (f) { if (S[f] && typeof S[f] === 'object') _wSwap(S[f], 'welcome', WALT); });
    if (want) S.welcomeKind = 'thanks'; else delete S.welcomeKind; return S; }
  function thanksMigrate(S) {
    if (!S || typeof S !== 'object') return S;
    if (S.vowKind === 'thanks' && S.on && S.on.vow) { var on = {}, tx = {}, k; for (k in S.on) on[k] = S.on[k]; for (k in (S.tx || {})) tx[k] = S.tx[k];
      delete on.vow; on.welcome = 1; S.on = on;
      ['g', 'b'].forEach(function (w) { if (tx['welcome.' + w]) tx[WALT + '.' + w] = tx['welcome.' + w]; if (tx['vow.' + w] != null) { tx['welcome.' + w] = tx['vow.' + w]; tx['vow.' + w] = ''; } }); S.tx = tx;
      if (S.vowText) { S.welcomeText = S.vowText; S.vowText = ''; }
      S.welcomeKind = 'thanks'; }
    delete S.vowKind; if (S.welcomeKind !== 'thanks') delete S.welcomeKind;
    return S; }
  function pairOf(S) { if (onOf(S, 'song')) return 'song'; if (!onOf(S, 'free')) return ''; var k = FREE_KIND[FREE_OLD[S.freeWhat] || S.freeWhat]; return k === 'speech' ? 'free' : ''; }   // [NO_SHOW_1116]

  /* ★★[NARR_ROLE_1115 2026-11-15 대본 · 릴스 방 교통정리 2차(docs runbook 나레이션_교통정리_NARR_ROLE_1115 4절 · 3351677)] «누가» — 하객이 어느 분이 나오는지 듣게.
       덕담 = 말씀하실 분 · 순서(S.blessWho 'bf,gf' · 첫 분이 먼저) · 축사 = 하시는 분(S.speechWho) · 축가 = 부르시는 분(S.songWho · 두 분 직접이면 S.songSelf).
       안 고른 날은 지금 판 줄 그대로(엔진 RitualCue 가 고른 날만 역할 줄로) · 이름은 소리로 읽지 않는다(역할만) · 새 녹음 21문장(음성 방 11/16) */
  var BLESS_WHO = [['gf', '신랑 아버님'], ['bf', '신부 아버님'], ['gm', '신랑 어머님'], ['bm', '신부 어머님']];
  var GUEST_WHO = [['gfr', '신랑 친구'], ['bfr', '신부 친구'], ['gfa', '신랑 가족'], ['bfa', '신부 가족'], ['cfr', '두 사람 친구']];
  var SONG_SELF = [['g', '신랑'], ['b', '신부'], ['c', '둘이 함께']];
  var MID_TONE = { plain: ['midvideo-in-plain', 'midvideo-out-story'], story: ['midvideo-in-story', 'midvideo-out-story'], thanks: ['midvideo-in-thanks', 'midvideo-out-thanks'] };   // 353 → 355 기본 · 352 → 355 · 351 → 354
  function _whoOk(list, v) { return list.some(function (c) { return c[0] === v; }); }
  function blessWhoOf(S) { var seen = {}; return String((S && S.blessWho) || '').split(',').filter(function (x) { if (!_whoOk(BLESS_WHO, x) || seen[x]) return false; seen[x] = 1; return true; }).slice(0, 4); }
  function speechWhoOf(S) { return S && _whoOk(GUEST_WHO, S.speechWho) ? S.speechWho : ''; }
  function songWhoOf(S) { return S && S.songBy !== 'self' && _whoOk(GUEST_WHO, S.songWho) ? S.songWho : ''; }
  function songSelfOf(S) { return S && S.songBy === 'self' && _whoOk(SONG_SELF, S.songSelf) ? S.songSelf : ''; }
  function midToneOf(S) { return (S && S.midTone && MID_TONE[S.midTone]) ? S.midTone : 'plain'; }   /* [SPEECH_SONG_1115] 식중 영상 소개 결 · 기본 plain(353 → 355) */
  function whoLabel(list, v) { var c = list.filter(function (x) { return x[0] === v; })[0]; return c ? c[1] : ''; }

  /* ── 순서 계산 ── */
  function onOf(S, k) { return !!(ALWAYS[k] || (!RETIRED[k] && S && S.on && S.on[k])); }   // [CAKE_OLD_OFF_1017] 걷은 순간은 담아 둔 옛 초안에서도 «안 담김»
  /* [CAKE_TOAST_SPLIT] 엔진 판(S.toast)은 두 칸에서 따라 정한다 — 둘 다 both · 케이크만 cake · 축배만 toast */
  function toastMode(S) { var c = onOf(S, 'cake'), t = onOf(S, 'toast'); return c && t ? 'both' : c ? 'cake' : 'toast'; }
  /* [CAKE_TOAST_SPLIT] 옛 초안 옮기기(한 번 · ctSplit 표시) — on.toast + S.toast(both · cake · 없음) → on.cake · on.toast. 되돌리지 말 것 */
  function migrateCakeToast(S) {
    if (!S || !S.on || S.ctSplit) return S;
    if (S.on.toast && !S.on.cake) { var v = S.toast; if (v === 'both' || v === 'cake' || !v) S.on.cake = 1; if (v === 'cake') delete S.on.toast; }
    S.ctSplit = 1; if (S.on.cake || S.on.toast) S.toast = toastMode(S);
    return S;
  }
  function seqOf(S) { return ORDER.filter(function (k) { return onOf(S, k); }); }       // guest 포함 · _close 제외
  /* [TABLE_GREET_1008] 본식 차례 = 담은 순간(식전 · 닫는 인사 뒤 것 제외) → 닫는 인사 → 닫는 인사 뒤 순간(테이블 인사) */
  function bodyOrder() { return ORDER.filter(function (k) { return !PRE[k] && !AFTER_CLOSE[k]; }).concat(LATE_ORDER).concat(['_close']); }   // [END_FLOW_1030] 테이블 인사 · 축배 → 닫는 인사
  function bodySeq(S) { return seqOf(S).filter(function (k) { return !PRE[k] && !AFTER_CLOSE[k]; }).concat(LATE_ORDER.filter(function (k) { return onOf(S, k); })).concat(['_close']); }   // [END_FLOW_1030] 본식 + 테이블 인사 · 축배 + 닫는 인사
  function picked(S) { return PICKABLE.filter(function (k) { return !RETIRED[k] && S && S.on && S.on[k]; }); }   // [CAKE_OLD_OFF_1017]

  /* ── 시간 표(부록 A · 초) — [대본(성우), 사람 말, 말 없는 시간, 여유] ──
     ★«축배만 · 케이크만»은 명세가 «지금 코드 길이를 옮긴 뒤 코워크가 채운다»고 비워 둔 줄이다.
       지금 값은 **코드 추정**(엔진 문안 음절 · TOAST.est)이다 — 코워크가 채우면 이 두 줄만 바꾼다.
     ★입장 B·D 는 표에 없다(예시·기본이 안 쓰는 판). 문안 음절로 추정했다.
     ★«입장 첫 장면 · 함께 불 밝히기 +15초»는 첫 장면 키가 아직 없어 넣지 않았다(구현 보고). */
  /* ★★[WALK_HALF_1106 2026-11-06 사장님 «노래 부분이 너무 길어 — 마무리 멘트(«두 분이 앞에 서면» … 한자리에 섰습니다)가 더 빠르게, 절반 정도»] 입장 걸음(«음악에 맞춰 걸어 들어와요») 시간 한 곳 —
       WALK_K 하나로 절반: 당일 어림(엔진 입장 큐 live.est · 콘솔 «예상 시간» · «실제로는 약 …») 102 → 51 · 본식 시간 표 말 없는 시간 25 → 12.5(본식 합 · 단체 사진 시간) ·
       ② 이 순간 전체 듣기 · 연습 · 크게 보기의 «음악과 함께» 장면에서 문 열린 뒤 크게 머무는 초(entry-scene SP.after) 60 → 30.
       당일 콘솔은 그대로 디렉터 GO(장면 after 1e5) · 음악 크기 · 곡선 · 잦아듦(OUTF 4초)은 그대로 · 여유(42초)는 걸음이 아니라 흔들림 몫이라 그대로 */
  var WALK_K = 0.5, WALK = { k: WALK_K, day: 102 * WALK_K, quiet: 25 * WALK_K, scene: 60 * WALK_K, was: { day: 102, quiet: 25, scene: 60 } };
  /* ★★[TOAST_EST60_1106 2026-11-06 BGM 시뮬레이션 · 축배 음악 칸 «1 ~ 1.5분»] 축배 사람 구간(잔 들기 → «위하여» → 잔 내려놓기) = 60초 한 곳 —
       엔진 축배 큐 live.est(옛 10 + 잔 내려놓기 20 = 30) · 본식 시간 표 말 없는 시간(옛 20) · 미리 듣기 «실제로는 약 1분»이 이 값을 읽는다 ·
       종전 30초면 기록 코스에서 축배 곡이 16초만 흘렀다 · 당일 콘솔은 그대로 디렉터 GO(«잔이 다 내려가면») · 여유 40초 그대로 */
  var TOAST_SEC = 60;
  var TIME = {
    prevideo: [9, 0, 180, 0],   // ★[SOURCE_FIRST_1016] 여는 말 90 = 자료 G2 121 대안 2(29음절 5.8초 · +2)
    candle: [43, 0, 60, 38],   // ★[BASE_SWAP_1023 검토 156] 기본 여는 말이 짧아졌다 — 옛 어머님 판 FF 1-2 33초 → 기본 셋 중 가장 긴 아버님 판(76음절 15.2 + 문장 사이 2.5 = 17.7) · 58 − 33 + 17.7 = 42.7 → 43 ·   // ★[SOURCE_FIRST_1016 · CANDLE_CALL_SRC_1016] 대본 25 → 58초(어머님 판 여는 말 FF 1-2 140음절 33초 + 맺는 말 4.2 + 인사 구호 11.7 + 구호 뒤 4초 둘 + 사슬 1.25) · 말 없는 시간 70 → 60(맞절 · 인사가 구호 사이 쉼으로 들어가 자리로 돌아가는 15초만 남는다)   // [PARENTS_ENTRY_OFF 2026-10-12] 판 없이 하나(입장 +20초 걷음) · [CANDLE_BOW_1012] 불을 밝힌 뒤 인사 몇 초는 여유 38초 안 · ★[CANDLE_CALL_1014] 대본 12.5 → 25초(여는 말 앞 문장 +6.3 · 인사 안내 줄 4.7 + 사슬 1.25)
    entry: { A: [23.5, 0, WALK.quiet, 42], B: [51, 0, WALK.quiet, 42], C: [30, 0, WALK.quiet, 42], D: [39, 0, WALK.quiet, 42], E: [40, 0, WALK.quiet, 42], F: [22, 0, WALK.quiet, 42] },   /* [WALK_HALF_1106] 말 없는 시간 = 걸음(옛 25) */   // ★[REVIEW31_1023 검토 157-1] E 둘째 문장(13음절)을 빼 −3.9초 · 입장 곡 시작점은 받은 소리 길이로 그 자리에서 다시 잰다(entry-scene · CLIP_LEN_CHECK 는 판 길이가 다르면 다시 묻는다)
       // ★[SOURCE_FIRST_1016] 입장 멘트 = 자료 CC2 그대로로 다시 쟀다(음절 ÷ 300/분 + 문장 사이 1.25 + 받는 말 4.8 + 사슬 1.25)   // ★[ENTRY_ARRIVE_1014] 입장 받는 말 3.25 + 사슬 1.25 = +4.5초(판마다)   // ★[ENTRY_TIME_1014] 원고 3단계 글로 다시 쟀다(음절 ÷ 300/분 + 문장 사이 1.25 + 구호 앞 쉼) — A 23 → 14(76 → 47음절) · C 16 → 12(10/14 엔진 · 39음절) · 나머지는 그대로
    matjeol: [22, 0, 12, 0],   // ★[BASE_SWAP_1023 검토 156] 기본 = «격식 있게»(87음절 17.4 + 문장 사이 1.25 × 3 = 21.2 → 22 · 마주 보기 쉼 없음) · 153 의 37(EE A-2)은 예시 2 몫 ·   // ★[REVIEW29_1023 검토 153] 여는 말 = EE A-2(145음절 29초 + 문장 사이 1.25 × 3 + 구호 앞 0.6 + 둘째 문장 뒤 쉼 3 = 36.4 → 37) ·   // [MATJEOL_SPLIT_1013] 맞절 몫(아래 BOW 와 같은 값 · 종전엔 입장 몫에 더했다) · ★[MATJEOL_4_1014] 여는 말 3 → 15초(4판 ② 네 문장 48음절 + 마주 보기 3초 · 원고 0-4 «본식 +12초»)
    welcome: [5, 40, 8, 0],   // ★[REVIEW29_1023 검토 153] 여는 말 = polarisians 7쪽(26음절 5.2초) ·   // ★[SOURCE_FIRST_1016] 여는 말 = 정형구 18음절 · 말하는 시간 = 자료 Z 3 «약 40초 분량»(번갈아 감사 인사)
    bless: [17, 153, 8, 20],
    vow: [24, 100, 8, 10],   // ★[REVIEW29_1023 검토 153] 여는 말 = 고은천 첫 · 셋째 문장 + 호명(62음절 · 옛 50 보다 +2.4초) ·   // [SOURCE_FIRST_1016] 여는 말 «다음은 …» · «천천히 하셔도 괜찮습니다»(T 33) +2.6 · 맺는 말 «두 사람의 서약이었습니다»(G3 P23) −1.6
    ring: { toDeclare: [20, 0, 80, 2], other: [20, 0, 68, 2] },
    declare: [12, 15, 8, 20],   // ★[DECLARE_BY_PERSON 2026-10-12] 누가 읽든 같다 — 여는 말 · 맺는 말 12초(136 24음절 · [DECLARE_ANYONE] 여는 말은 하나 + 57 26음절 · 쉼 포함) · 선언문 낭독 15초(66자 글 기준 · ★[DECL_REF_PRINT 2026-10-23] 지금 선언문은 참고 예시 1 · 2 = 104 · 110자라 분당 300자로 약 22초 — 모자란 7초는 뒤 여유 20초 안에서 · 늘리면 예시 시각 · 단체 사진 표 · 근거 장부가 함께 움직인다) · 마이크 · 카드 건네기 8초 · 여유 20초(읽을 분은 정면 가까운 자리 · 걸어 나오고 들어가기). 옛 나레이션 판(엄숙 16 · 따뜻 12 · 박수 30) 걷음
    tribute: { one: [26, 34.7, 40, 30], long: [26, 138.8, 40, 30], none: [26, 0, 40, 30] },   /* ★[EST_TRUE_1031] 말 없는 시간 25 → 40 — 인사 동작 15 → 30(양가 각각) */   // [SOURCE_FIRST_1016] 이름 줄 = 자료 FF 2-1(45음절 9초 · +6.2) · 구호 GG 1(−0.2)   // ★[TRIB_TIME_1014] 대본을 지금 소리로 다시 쟀다 — 이름 줄 2.8(짝 줄 3.4) + 사이 1 + 여는 말 7.4 + 구호 2.6 + 맺는 말 6.2 = 20초(옛 38 · 42.5 는 꽃 헌정 때 대본 · 말 없이 판도 대본은 같다)
    song: [8, 0, 210, 20],   // [SONG_BACK_1011] 여는 말 8초(19 narr-song · 32음절) · 노래 3분 30초(옛 실측 «축가 1곡» 210 · 자료 중앙값 3분) · 오가는 여유 20초(부르실 분이 앞으로 · MR 시작 · 인사)
    free: [12, 0, 188, 5],
    midvid: [12, 0, 188, 5],   // [SPEECH_SONG_1115] 식중 영상 — 여는 말 · 60 × 분 + 8(옛 free 영상 갈래와 같은 셈)   // [FREE_WHAT] 말 없는 시간은 길이 칩에서 — 60 × 분 + 8(3분 188 · 2분 128 · 1분 68)
    letter: { each: [21, 122, 16, 10], parent: [17, 138.8, 16, 10] },   // [SOURCE_FIRST_1016] 여는 말 첫 문장 = 자료 G1 62 · GG 1
    /* [CAKE_TOAST_SPLIT] 종전 «케이크와 축배»(both.none [41, 0, 63, 106])를 두 순간에 나눈다 — 합은 그대로.
       축배 몫 = 축배만 판(여는 말 + 잔 안내 + 선창 + 마무리 · [22, 0, 20, 40]) · 케이크 몫 = 나머지. 한쪽만이면 종전 «케이크만» · «축배만» 줄. */
    cake: { both: [19, 0, 43, 66], only: [26, 0, 35, 45] },
    toast: { both: [23, 0, TOAST_SEC, 40], only: [23, 0, TOAST_SEC, 40] },   /* [TOAST_EST60_1106] 말 없는 시간 = 축배 사람 구간(옛 20) */   // [SOURCE_FIRST_1016] 여는 말 = 자료 AA 37 · 49(+1.5) · 마무리 AA 41
    /* ★[CLOSE_BOW 2026-09-26 코워크 회신5 4-2] 다시 쟀다 — 대본 +5(108 끝 선언 44음절 + 26 새 글 65음절 − 옛 26 85음절 · 300음절/분) ·
       말 없는 시간 +11(목례 3 · 박수 8) · 여유 +2(박수 7~9초 ±1 · 목례 ±1 · 연구 B02 · D02). 인사 유무 판 차이는 그대로.
       ★처음엔 여유 +4 로 넣었는데 «전부» 예시 넉넉 합(×1.25 포함)이 25:01 로 고객 범위(RANGE 12~25 · 코워크 결정)를 넘었다.
         +3 도 25:00.1 이라 넘는다. 범위는 설계 결정이라 코드가 넓히지 않고, 여유를 +2 로 두었다(구현 보고 6 에 적음). */
    _close: { withTribute: [46, 0, 19, 15], noTribute: [46, 0, 24, 10] },   // [SOURCE_FIRST_1016] 끝 선언 DD ① · 템플릿 3 · 사진 안내 셋째 문장 DD(+1.5)
    table: [7, 0, 90, 0]   // [TABLE_GREET_1008] 여는 말 7초 · 말 없는 시간 = TABLE_SEC × 테이블 수(partsOf 가 채운다) · 마무리 말(26)은 닫는 인사 몫에 이미 들어 있다
  };
  /* [MATJEOL_1011 2026-10-11 사장님 «입장 끝에 늘 넣기»] 맞절 몫 15초 — 청하는 한 줄 3초(14음절) · 마주 보기 · 3초 숙이고 · 3초 멈추고 · 3초 일어나기 · 다시 앞 보기 12초.
     따로 여유를 두지 않는다 — 걸어 들어와 서는 차이는 입장 여유(42초)가 이미 맡는다. ★기록 예시 단체 사진이 15분 경계(넉넉 합 25.49분)라 2단계(예시 다시 짜기)에서 숫자를 한 번에 맞춘다 → [EX_STD_1012 2026-10-12] 반지 · 케이크가 빠져 기록 단체 사진 18~22(넉넉 합 21.6분 · 알림 없음) → [EX_ENTRY_FEEL_1012] 입장 힘차게(12초)로 19~22 */
  var BOW = TIME.matjeol;   // [MATJEOL_SPLIT_1013] 따로 순간이 되어 입장 몫에 더하지 않는다 — 값은 TIME.matjeol 한 곳
  /* ★[THANKS_SWAP_1122 2026-11-22 · 옛 THANKS_IN_VOW 10-11] 감사문 몫 — 여는 말 7초(133 · 29음절)뿐이고 맺는 말이 없다.
     두 분이 읽는 시간(한 분 300자쯤) · 말 없는 시간 · 여유는 서약과 같다 · 이제 감사 인사 자리(welcome)의 감사문 판이 쓴다 */
  var THANKS_TIME = [7, 100, 8, 10];   // ★[REVIEW29_1023 검토 153] 다시 쟀다 — 133 = 25음절 5초 + 문장 사이 1.25 = 6.3 → 7 그대로   // [SOURCE_FIRST_1016] 읽는 시간은 글 안내(한 분 300자쯤 · 서약과 같은 칸)를 따른다 — 자료 Z 1 은 «약 1분»(글을 짧게 쓰면 그만큼 짧다)
  /* ★★[EST_TRUE_1031] 두 분이 적어 둔 글의 읽는 시간 — 음절 ÷ 4 + 5초(분당 240음절 · 사람이 소리 내 읽는 속도) · 글이 없으면 0(종전 값을 쓴다).
       엔진(ritual-cue live.est)과 본식 합(partsOf 의 말하는 시간)이 같은 값을 쓴다 · 신랑 · 신부 칸(S.tx)을 더하고 없으면 옛 한 칸 */
  var TX_LEG = { welcome: 'welcomeText', vow: 'vowText', letter: 'letterText', tribute: 'tributeText' };
  function spokenOf(S, k) { var tx = (S && S.tx) || {};
    if (k === 'bless') return String(tx['bless.p'] || '');
    var a = String(tx[k + '.g'] || '') + String(tx[k + '.b'] || '');
    return a.trim() ? a : String((S && S[TX_LEG[k]]) || ''); }
  /* ★[B2_NA_22 2026-11-06 BATCH2 나22] «현장에서 바로 · 따로 써서 가져올게요»를 고른 분의 글은 보관만 한다 — 시간 셈에서 빼고 그분 몫은 기본 말하기 시간의 절반(지금 정해 둔 값 · B2-K23 현행) ·
       한 분만 적은 글이면 두 분 몫을 따로 셈해 더한다 · 둘 다 현장이면 기본 시간 · 보관 글 · 체크를 풀었을 때의 글은 그대로 */
  var SITE_TX = { welcome: 1, vow: 1, letter: 1 };
  function _txN(t) { return String(t || '').replace(/[\s.,!?·…~'"“”‘’()\[\]«»<>:;\-]/g, '').length; }
  function _talkBase(S, k) { var t = TIME[k]; if (k === 'welcome' && thanksOn(S)) return THANKS_TIME[1];   /* [THANKS_SWAP_1122] */ if (k === 'letter') return (t[chipOf('letter', S)] || t.each)[1]; return t && t[1] || 0; }
  function textSec(S, k) {
    var mk = (S && S.mkc) || {}, sg = SITE_TX[k] && !!mk[k + '.g'], sb = SITE_TX[k] && !!mk[k + '.b'];
    if (sg || sb) { if (sg && sb) return 0; var n1 = _txN(((S && S.tx) || {})[k + '.' + (sg ? 'b' : 'g')]); return n1 ? Math.round(n1 / 4 + 5) + Math.round(_talkBase(S, k) / 2) : 0; }   // [B2_NA_22]
    var n = _txN(spokenOf(S, k)); return n ? Math.round(n / 4 + 5) : 0; }
  function withTx(p, S, k) { var v = textSec(S, k); return v ? [p[0], v, p[2], p[3]] : p; }
  function partsOf(k, S, seq) {
    S = S || {}; seq = seq || bodySeq(S);
    var t = TIME[k], i = seq.indexOf(k);
    switch (k) {
      case 'entry': return t[String(S.entry || 'A').toUpperCase()] || t.A;   // [MATJEOL_SPLIT_1013] 맞절 몫(BOW)은 matjeol 순간이 진다 — 종전 [MATJEOL_1011] 입장 끝 +15초
      case 'vow': return withTx(t, S, 'vow');   // [EST_TRUE_1031] 적은 글 길이 · [THANKS_SWAP_1122] 서약은 늘 서약
      case 'welcome': return withTx(thanksOn(S) ? THANKS_TIME : t, S, 'welcome');   // [EST_TRUE_1031] · [THANKS_SWAP_1122] 감사문 판은 감사문 몫
      case 'ring': return seq[i + 1] === 'declare' ? t.toDeclare : t.other;
      case 'declare': return t;   // [DECLARE_BY_PERSON] 판 없이 하나
      case 'bless': {   /* ★★[COMBO_171_1030 검토 171 C04] 덕담 시간 = 말씀하실 분 수 × 한 분 1분쯤(76.5초 · 옛 고정 153 = 두 분) · 받은 원고가 더 길면 원고(300자 ≈ 1분) — 안 고르면 종전 그대로(153) · 사람별 타이머는 콘솔 그대로 */
        var bn = +((S && S.blessN) || 0), bt = String(((S && S.tx) || {})['bless.p'] || '').replace(/\s+/g, '').length, talk = t[1];
        if (bn >= 1) talk = Math.round(76.5 * Math.min(4, bn));
        if (bt) talk = Math.max(talk, textSec(S, 'bless'));   /* [EST_TRUE_1031] 원고 = 음절 ÷ 4 + 5초(종전 300자 ≈ 1분) */
        return [t[0], talk, t[2], t[3]]; }
      case 'tribute': { var tt = t[chipOf('tribute', S)];   /* ★[TRIB_NO_HUG_1030 검토 172] «인사만»이면 포옹 몫(256 소리 · 포옹 동작 · 그 여유)을 뺀다 — 넉넉 합에서 빠지는 값(소리 + 15 + 20)이 콘솔에서 걷히는 포옹 큐(소리 + 35초)와 같다 */
        if (tt[1]) tt = withTx(tt, S, 'tribute');   /* [EST_TRUE_1031] 말로 인사 날 · 적은 글 길이 */
        return hugOff(S) ? [tt[0] - HUG_SEC.call, tt[1], tt[2] - HUG_SEC.act, tt[3] - HUG_SEC.slack] : tt; }
      case 'letter': return withTx(t[chipOf('letter', S)], S, 'letter');   // [EST_TRUE_1031]
      case 'free': { var fl = +chipOf('freeLen', S);   // 축사 판: 여는 말 14 · 사람 말 60×분−20 · 걸음 12 · 여유 10(2분이면 대본 126 · 넉넉 161)
        return FREE_KIND[chipOf('free', S)] === 'speech' ? [14, 60 * fl - 20, 26, 10] : [t[0], t[1], 60 * fl + 8, t[3]]; }   /* ★[EST_TRUE_1031] 축사 걸음 12 → 26(엔진 live 60 × 분 + 20 과 같은 셈) */
      case 'midvid': { var ml = +chipOf('midLen', S); return [t[0], t[1], 60 * ml + 8, t[3]]; }   // [SPEECH_SONG_1115]
      case 'cake': return onOf(S, 'toast') ? t.both : t.only;   // [CAKE_TOAST_SPLIT]
      case 'toast': return onOf(S, 'cake') ? t.both : t.only;
      case '_close': return seq.indexOf('tribute') > -1 ? t.withTribute : t.noTribute;
      case 'table': return [t[0], 0, tableSecOf(S, seq), 0];   // [TABLE_GREET_1008] 두 분 자유라 넉넉 여유 없이 테이블 수 × 1분 30초 · [EVENT_COUNT_CAP] 본식 상한을 넘는 드문 조합이면 그만큼만 짧게
    }
    return Array.isArray(t) ? t : [0, 0, 0, 0];
  }
  /* ★★[EVENT_COUNT_CAP 검토 183 · 사장님 11/01 10:33 «이벤트 최대 몇 개까지 · 그 안에서는 자유롭게» → «추천대로 진행»]
     본식 상한을 «분 계산»(«본식을 약 3분 덜어 주세요» — 무엇을 덜지 몰라 헤맸다) 대신 «개수 규칙»으로 —
     ① 고르는 본식 순간 최대 6개(CNT_PICK · 늘 있는 입장 · 맞절 · 닫는 인사와 식전 · 하객 맞이는 안 센다)
     ② 그중 긴 순간 최대 3개(CNT_LONG · 테이블 인사는 혼자 9분이라 2개로 센다) ③ 이 안에서는 자유.
     규칙 안인데 본식 상한(capSec = 단체 사진 16분을 남긴 몫)을 넘는 드문 조합(테이블 인사 + 짧은 순간 넷 꼴)은 막지 않고
     테이블 인사 시간을 넘는 만큼만 줄인다(tableSecOf · 30초 단위 · 두 테이블 몫 아래로는 안 줄인다) — 빌더 · 콘솔 · 시간표가 같은 값을 본다.
     길이 칩을 늘리는 쪽(축사 길게 …)은 줄이기 전 값(bodyRaw)으로 재서 넘으면 무엇을 할지 말하는 창(capMsg)으로 막는다. scripts/audit/body-cap.mjs */
  var CNT_PICK = ['candle', 'welcome', 'vow', 'ring', 'declare', 'bless', 'free', 'song', 'midvid', 'letter', 'tribute', 'toast', 'table'];
  var CNT_LONG = { bless: 1, free: 1, song: 1, midvid: 1, letter: 1, tribute: 1, table: 2 };   // [SPEECH_SONG_1115] 식중 영상도 긴 순간 하나
  var CNT_MAX = 6, CNT_LONG_MAX = 3;
  function countOf(S) { var n = 0, l = 0; CNT_PICK.forEach(function (k) { if (onOf(S, k)) { n++; l += CNT_LONG[k] || 0; } }); return { n: n, long: l, max: CNT_MAX, longMax: CNT_LONG_MAX }; }
  /* 늘리는 쪽만 막는다(이미 넘은 옛 초안은 그대로 두고 빼기는 늘 된다) · '' = 통과 · 'n' = 7번째 · 'long' = 긴 순간 넷째 */
  function countNo(S0, S1) { var a = countOf(S0), b = countOf(S1); if (b.n > CNT_MAX && b.n > a.n) return 'n'; if (b.long > CNT_LONG_MAX && b.long > a.long) return 'long'; return ''; }
  var COUNT_MSG = { n: { title: '본식 순간은 6개까지예요', body: '하나 빼고 골라 주세요.' }, long: { title: '긴 순간은 3개까지예요', body: '테이블 인사는 2개로 세요 · 긴 순간 하나를 빼고 골라 주세요.' } };
  var _NOFIT = 0;
  function tableFull(S) { return TABLE_SEC * tableN(S); }
  function tableSecOf(S, seq) { var full = tableFull(S); if (_NOFIT || !S || S.course !== 'open') return full;
    seq = seq || bodySeq(S); var rest = TIME.table[0];
    seq.forEach(function (k) { if (k !== 'table') rest += lohi(partsOf(k, S, seq))[1]; });
    var room = Math.floor((capSec(S) - rest) / 30) * 30;
    return Math.min(full, Math.max(Math.min(full, TABLE_SEC * 2), room)); }
  function bodyRaw(S) { _NOFIT = 1; try { return bodySec(S); } finally { _NOFIT = 0; } }   // 테이블 인사를 줄이기 전 본식 합(길이 칩 확인용)
  function tableCut(S) { return onOf(S, 'table') ? Math.max(0, tableFull(S) - tableSecOf(S)) : 0; }   // 줄인 초(0 = 그대로)
  /* ★[RA5_TABLE_EACH 2026-11-07 규칙 감사 · 재검증 재수정] 테이블마다 몇 초 — 콘솔 지문 · 순서 카드가 같은 원천(tableSecOf)을 읽는다 ·
       줄지 않은 날 «1분 30초쯤»(종전 글 그대로) · 줄었으면 5초 단위 «약 45초 · 약 1분 20초» */
  function tableEachTxt(S, seq) { var n = tableN(S), sec = tableSecOf(S, seq) / n; if (!(n >= 1) || sec >= TABLE_SEC) return '1분 30초쯤';
    sec = Math.max(5, Math.round(sec / 5) * 5); var m = Math.floor(sec / 60), r = sec % 60;
    return '약 ' + (m ? m + '분' + (r ? ' ' + r + '초' : '') : r + '초'); }
  function lohi(p) { return [p[0] + p[1] + p[2], p[0] + 1.25 * p[1] + p[2] + p[3]]; }
  // 본식 합(초) — a = 대본 합 · b = 넉넉 합. 식전(하객 맞이·식전 영상)은 넣지 않는다.
  function bodySec(S) {
    var seq = bodySeq(S), a = 0, b = 0;
    seq.forEach(function (k) { var r = lohi(partsOf(k, S, seq)); a += r[0]; b += r[1]; });
    return [a, b];
  }
  /* ★[OPEN_RANGE] 고객에게 적는 범위(명세 8장 · 9/25 스냅 50 뒤 (가) 안) — 본식과 사진과 인사를 더해 50분.
     사이트 · 빌더 안내 · AI 상담 · 진행표가 모두 이 값을 쓴다(scripts/check-source-drift.mjs 가 열 벌을 대조).
     ★«쯤»인 까닭 — 빈 채(입장·닫는 인사만)는 2~3분이고, 가장 긴 조합의 넉넉 합은 30.5분이다.
       예시 넷(11~28분)이 모두 이 안에 든다(scripts/audit/open-course.mjs 가 전 조합을 잰다). */
  /* ★★[SNAP_50 2026-09-25] 스냅 50 으로 합이 55 → 50. 범위는 (가) 안 — 개편과 한 번에 «본식 12~25분쯤 · 사진과 인사 25~38분쯤».
     rep 은 «가운데로 적는 한 칸»(랜딩 카드 · 인사 사진 시작 시각 10:30 = 10:10 + 20)이다. 범위의 산술 가운데(22)가 아니라
     예시 넷의 가운데쯤을 사장님 표(«약 20 · 약 30»)대로 둔다. 검사(check-source-drift)가 이 값을 읽는다. */
  /* ★★[RANGE_EX4 2026-09-25 코워크 회신 2-1 (가)] 15~30 · 20~35 → 12~25 · 25~38. «예시 넷 기준»으로 좁혔다
     (기록 11:33~ · 전부 ~24:41 을 분으로 둥글림 · 둘을 더해 50). 빈 채 · 가장 긴 조합은 이 밖으로 나갈 수 있다 — 띠가
     그 판의 실제 값을 따로 보여 주므로 이 한 줄은 «대개 이만큼»이다. 가운데 한 칸(rep)은 그대로. */
  /* ★★[RANGE_40 2026-09-26 사장님 결정 · 코워크 회신 9/26 2-3] 스냅 60 으로 합이 50 → 40 · «사진과 인사» → «단체 사진».
       8 = «간결» 예시 아래 값(8:24) · 25 = 가족 예시 넉넉 합(23:37)에 1분 남짓 여유(P14 그대로) · 단체 사진 15~32 = 40 − 본식 범위(10/13 [TOAST_LAST_1013] 에 7~25 · 15~33).
       [EX_STD_1012 2026-10-12] 예시를 다시 짠 뒤에도 그대로 — 간결 8:02 · 가족 넉넉 합 23:12 · 정석 14:26~19:11 · 기록 본식 9~13(+ 테이블 인사 9).
       [EX_ENTRY_FEEL_1012 2026-10-12] 입장 멘트 짝을 바꾼 뒤에도 그대로 — 간결 7:55(«약 8분») · 가족 23:12 · 정석 14:33~19:18 · 기록 본식 9~12(+ 테이블 인사 9).
       rep 20 → 단체 사진 대표 20분(시작 10:40 = 본식 10:20 + 20). */
  /* ★[TOAST_LAST_1013 2026-10-13] 축배가 «기록» 한 곳으로 가서 «간결»이 7:13 ~ 10:17 이 됐다(축배 42 ~ 82초를 뺌) — 아래 값 8 → 7 · 단체 사진 32 → 33(합 40 그대로).
       위 값 25 는 그대로(가족 넉넉 합 21:49 · 정석 넉넉 합 21:52 · 담을수록 길어지는 판의 여유) · 계약서 v1.14 · 홈 · 빌더 · AI 상담이 같은 값을 쓴다(check-source-drift). */
  var RANGE = { body: [7, 25], photo: [15, 33], rep: 20 };
  var DAYMIN = 40;   // 본식 + 단체 사진 = DAY.total − ready − snap − farewell (ritual-data.js [DAY_PLAN] · [DAY_60]) · open-course.mjs 가 대조
  function rng(x, y) { return x === y ? ('약 ' + x + '분') : ('약 ' + x + '~' + y + '분'); }
  // 띠 한 줄에 필요한 모든 값
  /* ★★[TABLE_APART 2026-10-08 사장님 «테이블 인사는 본식 이후니까 사진과도 따로 본식과도 따로»] 보여 주는 시간을 셋으로 — 본식 · 테이블 인사 · 단체 사진.
       bodySec 은 그대로 둔다(진행표 · 콘솔 시각 · 단체 사진 몫이 «닫는 인사 + 테이블 인사까지»를 쓴다) · span 이 테이블 몫(tm)을 떼어 본식에서 뺀다.
       ★셋을 더하면 늘 DAYMIN — 본식 = (전체를 반올림) − tm 이라 «11~16 + 9 + 15~20 = 40»이 어긋나지 않는다(SPAN_SUM40 과 같은 셈).
       a · b · body · midMin = 본식만 · ta · tb = 테이블 인사까지 · tm = 테이블 인사 분(안 담으면 0 · table 은 '') */
  /* ★★[END_FLOW_1030 · BODY_CAP_1030 검토 167 2026-10-30 사장님] 닫는 인사 뒤 몫 — 40분 셈에 넣는다(본식 + 테이블 인사 + 이 몫 + 단체 사진 = 40).
       pre = 사진 전 안내(265 · 266)가 옛 사진 안내(26 · 닫는 인사 몫 46초 안)보다 긴 초(식사 있음 21 · 없음 9 · 엔진 글 길이 셈 · open-course 가 대조) ·
       online = 디지털 참석 날 온라인 인사(62 + 두 분 2분 · 엔진 live 와 같은 값). 빌더는 S 에 digital · meal 이 없어 마이페이지가 준 값을 setPost 로 싣는다 */
  var POST_SEC = { none: 5, noneNt: 0, noneNc: 0, meal: 5, mealNt: 0, mealNc: 0, mealNr: 5, mealNrNt: 0, mealNrNc: 0, online: 0 };   /* ★[CLOSE_C_GO_1122] 폐식 카메라 인사 2분(62 + 두 분) 걷음 — 온라인 날 구령 앞 감사 한 줄은 닫는 인사 큐(본식) 안이라 여기 몫 0 */   /* ★[NARR_DEPLOY_1116 검사 기대 갱신] NARR_FIX_1115_1 식사 날 마무리도 287 · 292 · 325 판 → 식사 판 몫 = 식사 없는 판 몫(엔진 셈 · body-cap 대조 · 옛 meal 12 · mealNt 6 · mealNc 2 · mealNr 10 · mealNrNt 5) */   // ★[INFO_SPLIT_200 검토 200 수정 2] 마무리 멘트 판 = 식사 없음 · 식사 + 예약 시각 · 식사 + 예약 시각 없음 × 칩(Nt · Nc) — 엔진 셈 그대로(body-cap 이 대조)
  var _POST = {};
  function setPost(o) { _POST = o || {}; }
  function _postOf(S, f) { if (S && typeof S[f] === 'boolean') return S[f]; if (f === 'guide') return S && S.guide != null ? !!S.guide : _POST.guide !== false; return !!_POST[f]; }   // ★[GUIDE_ALWAYS_202] 하객 안내는 기본 켜짐(ritual-cue gOn 과 같은 규칙)
  function postSec(S) { var m = _postOf(S, 'meal') && _postOf(S, 'mealFull'), k = m ? (_postOf(S, 'resv') ? 'meal' : 'mealNr') : 'none';   // ★[INFO_SPLIT_200] 엔진 closingOf 와 같은 조건(식사 자리 × 예약 시각 · 하객 안내 갈래 없음)
    var ex = ''; try { ex = narExCue(S || {}, 'narr-close-bow') || ''; } catch (e) { ex = ''; } if (ex === 'narr-close-bow-ex3') k += 'Nc'; else if (ex === 'narr-close-bow-ex4') k += 'Nt';   // ★[CLOSING_SRC_1031] 닫는 멘트 186 · 187 = 감사 없이 시작하는 판 · ★[CLOSING_CHEER_195] 186 «다정하게»는 응원 문장도 뺀 판(Nc · 325 ~ 328)
    return POST_SEC[k] + (_postOf(S, 'digital') ? POST_SEC.online : 0); }
  /* 본식 상한 — 예시 넷 «천천히»(hi · 테이블 인사 포함) 가운데 가장 긴 값(손으로 적지 않고 잰다) · 단체 사진 SHORT_MIN 이 늘 남게 그 아래로 자른다(디지털 참석 날은 2분 낮아진다) */
  var _CAP_EX = null;
  function capEx() { /* [EVENT_COUNT_CAP] 본식 상한에서 뺐다(참고 값으로만 남김 · 사장님 «단체 사진을 최소시간만 남기고 줄이면 된다») */ if (_CAP_EX == null) _CAP_EX = Math.max.apply(null, EXAMPLES.map(function (e) { var t = applyExample({ course: 'open' }, e.k); t.course = 'open'; return bodySec(t)[1]; })); return _CAP_EX; }
  function capSec(S) { return (DAYMIN - SHORT_MIN) * 60 - postSec(S); }   // ★[EVENT_COUNT_CAP] 단체 사진 16분(SHORT_MIN)만 남긴 몫 — 예시 넷 최장(capEx) 조건은 걷었다
  function capOver(S0, S1, raw) { var f = raw ? bodyRaw : bodySec, h0 = f(S0)[1], h1 = f(S1)[1]; return h1 > h0 + 0.5 && h1 > capSec(S1); }   // [EVENT_COUNT_CAP] raw = 길이 칩(테이블 인사로 메우지 않는다)   // 늘리는 쪽만 막는다(이미 넘은 옛 초안은 알림만 · 줄이는 것은 늘 된다)
  function capLeft(S) { return Math.max(0, Math.floor((capSec(S) - bodySec(S)[1]) / 60)); }
  var CAP_MSG = { title: '이 순간을 담으려면 다른 순간을 하나 빼 주세요', body: '사진 시간을 지키기 위해서예요.' };   // 옛 말 — capMsg 가 대신한다(남겨 둔 것은 옛 호출 대비)
  /* ★[CAP_NEED_1031 식순 걷기 1라운드 GPT 2] «하나 빼 주세요»만으로는 무엇을 얼마나 덜지 몰라 반지 하나를 빼도 또 막혔다 — 넘는 분을 재서 말한다(늘 1분 이상) */
  function capNeed(S1) { return Math.max(1, Math.ceil((bodySec(S1)[1] - capSec(S1)) / 60)); }
  function capMsg(S1, add, k) { if (add) return { title: '이 순간을 담으려면 본식을 약 ' + capNeed(S1) + '분 덜어 주세요', body: '다른 순간을 빼거나 길이를 줄여 주세요 · 사진 시간을 지키기 위해서예요.' };
    /* ★[EVENT_COUNT_CAP 6] 길이 칩 — «몇 분 덜기» 대신 할 일을 말한다(짧게 할 수 있는 다른 긴 순간 하나를 이름으로) */
    var cand = ['free', 'midvid', 'bless'].filter(function (x) { return x !== k && onOf(S1, x) && (x === 'free' ? +chipOf('freeLen', S1) > 1 : x === 'midvid' ? +chipOf('midLen', S1) > 1 : +(S1.blessN || 2) > 1); })   /* [SPEECH_SONG_1115] */
      .sort(function (a, b) { return lohi(partsOf(b, S1))[1] - lohi(partsOf(a, S1))[1]; })[0];
    var nm = cand ? nameOf(cand, S1) : '';
    return { title: '이 길이로 하려면 다른 순간을 하나 빼' + (nm ? '거나 ' + nm + _jo(nm) + ' 짧게 해' : '') + ' 주세요', body: '사진 시간을 지키기 위해서예요.' }; }
  function _jo(w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return (c >= 0 && c <= 11171 && c % 28) ? '을' : '를'; }
  function tableSec(S) { return onOf(S, 'table') ? lohi(partsOf('table', S, bodySeq(S)))[1] : 0; }
  function span(S) {
    var s = bodySec(S), ta = Math.round(s[0] / 60), tb = Math.round(s[1] / 60), ts = tableSec(S), tm = ts ? Math.max(1, Math.round(ts / 60)) : 0, a = Math.max(0, ta - tm), b = Math.max(0, tb - tm);   // [TABLE_APART]
    /* ★★[PHOTO_FLOOR0 2026-10-08 · TABLE_GREET_1008] 본식이 40분을 넘는 판(순간을 거의 다 담고 축사 10분 · 테이블 인사까지)에 «단체 사진 약 -8~2분»이 보였다 —
       0 아래로 내리지 않고, 위 값까지 0이면 «시간이 모자라요»라고 말한다. 판은 막지 않는다(사장님 «그대로 두고 알림»). */
    var pm = Math.round(postSec(S) / 60), pa = Math.max(0, DAYMIN - tb - pm), pb = Math.max(0, DAYMIN - ta - pm);   // ★[END_FLOW_1030] 닫는 인사 뒤 몫(pm)도 40분 안   // [TABLE_APART] 단체 사진 = 40 − (본식 + 테이블 인사) · ★[SPAN_SUM40 코워크 추가 점검 P2-2 2026-09-26] 반올림한 본식에서 뺀다 — 따로 반올림하면 «본식 17 + 단체 사진 24 = 41»이 보였다
    return { sec: s, a: a, b: b, ta: ta, tb: tb, tm: tm, pm: pm, pa: pa, pb: pb, body: rng(a, b), table: tm ? ('약 ' + tm + '분') : '', photo: pb > 0 ? rng(pa, pb) : '시간이 모자라요', midMin: (s[0] + s[1]) / 120 - ts / 60 };   // [PHOTO_FLOOR0] · [TABLE_APART]
  }
  /* ★★[POST_FLOW_200 검토 200 · 200 보충 2 A · 사장님 «식후 블록을 함수/표 하나에서 만들어 모든 곳이 같은 이름 · 같은 순서로»]
       식후 = 전체 단체 사진(한 장) → 촬영 후 안내 → 가족 사진 · 추가 촬영(원하시는 분들과 · END_FLOW_200 최종). 이 표 하나가 식순 화면(① 고르기 · ② 하나씩 · 예식 흐름 · 한눈에 · 완성 · 연습) ·
       당일 엔진(ritual-cue · 촬영 후 안내 → 추가 촬영 큐 차례) 이름과 차례의 원천이다. 마이페이지 · 관리 · 콘솔은 이 파일을 안 읽어 같은 이름을 한 벌 두고 scripts/audit/post-flow.mjs 가 대조한다.
       ★이름은 셋뿐 — «단체 사진» · «촬영 후 안내» · «추가 촬영»(«사진 촬영» · «기념 촬영» · «자유 사진» · «남은 분들과 자유롭게»는 화면 이름으로 쓰지 않는다 · 나레이션 문장은 따로)
       ★시간 — span.photo(40 − 본식) 안에 전체 · 가족 목표와 남는 시간이 함께 든다 · 남는 시간이 촬영 후 안내 뒤 추가 촬영(엔진 goFree)으로 간다 — 화면은 «단체 사진(전체 · 가족) · 추가 촬영 약 n분»으로 함께 적는다(40분 밖으로 빼려면 하루 계획 · 계약서가 먼저 바뀐다) */
  /* ★★[END_FLOW_200 최종 · 사장님 17:16 ~ 17:19] 전체 단체 사진(한 장) → 촬영 후 안내(그 직후 · 가족 사진 전) → 가족 사진 · 추가 촬영(남고 싶은 분) */
  var POST_FLOW = [
    { k: '_photo', n: '전체 단체 사진', sub: '한 장 · 현장 진행' },   // ★[FIX_FLOW_204 D] 행동 담당 = «현장 진행» · «두 분 동작»(«작가님» 표기 쓰지 않기)
    { k: '_after', n: '촬영 후 안내', sub: '전체 단체 사진을 마치면 · 현장 신호로 재생' },
    { k: '_extra', n: '가족 사진 · 추가 촬영', sub: '원하시는 분들과 · 남은 사진 시간 동안', dur: '남은 사진 시간 동안' }   // ★[POST_FLOW_200 회신 2] «원하는 만큼» 대신 — 40분 셈 안의 남는 시간이라는 것을 해치지 않게
  ];
  function postOf(k) { for (var i = 0; i < POST_FLOW.length; i++) if (POST_FLOW[i].k === k) return POST_FLOW[i]; return null; }
  function postDur(k, S) { var x = postOf(k); if (!x) return ''; if (k === '_photo') { try { return span(S).photo; } catch (e) { return ''; } } return x.dur || ''; }
  function postLine(k) { var x = postOf(k); return x ? x.n + ' · ' + x.sub : ''; }
  /* [TABLE_APART] 한 줄 글 — «본식 약 a~b분 · 테이블 인사 약 n분 · 단체 사진 약 c~d분»(테이블 인사를 안 담으면 가운데가 없다) · 알림 · 콘솔 · AI 상담이 같은 말을 쓴다 */
  function spanText(S) { var p = span(S); return '본식 ' + p.body + (p.tm ? ' · 테이블 인사 ' + p.table : '') + ' · 단체 사진 ' + p.photo; }
  // 카드의 «약 n분»(이 순간을 담으면)
  function momentLabel(k, S) {
    if (k === 'prevideo') return '영상 길이만큼';   // [OPEN_WORDS_1013] «끝나면 입장» 뺌(화촉을 담으면 영상 뒤가 화촉)   // [CEREMONY_AT_VIDEO 2026-10-05] 예식 시작 시각에 흐른다 — 길면 입장이 그만큼 늦어진다
    if (PRE[k]) return '본식 시간에 들지 않아요';
    var on = {}; for (var x in (S.on || {})) on[x] = S.on[x]; if (k !== '_close') on[k] = 1;
    var T = {}; for (var y in S) T[y] = S[y]; T.on = on;
    var seq = bodySeq(T), r = lohi(partsOf(k, T, seq));
    return rng(Math.max(1, Math.round(r[0] / 60)), Math.max(1, Math.round(r[1] / 60)));
  }

  /* ── 절정(세기 5 가운데 마지막) — 선언 · 편지 · 400자 인사 ── */
  /* ★★[FLOW_LINE 2026-09-26 코워크 회신 6 3-4 · 추가 전달 2 D6] 세기 3 잔잔 · 4 깊어짐 · 5 벅참.
       3 = 화촉 · 첫인사 / 4 = 입장 · 덕담 · 서약 · 반지 · 인사(한마디씩 · 말 없이) · 준비한 순서 · 케이크 · 축배 · 닫는 인사
       / 5 = 선언 · 편지 · 인사(1분쯤씩). 5 는 종전과 같아 peakOf 는 안 바뀐다.
       ★준비한 순서는 3 → 4(D6) — 3 이면 곡선이 바닥까지 꺼져 «우리가 준비한 영상이 흐름을 깨나?» 하고 걱정하게 된다. */
  var LEVEL3 = { candle: 1, welcome: 1, table: 1 };   // [TABLE_APART] 테이블 인사 = 본식이 끝난 뒤의 여운(잔잔 3) — 곡선이 천천히 내려앉는다
  /* ★두 분이 꼭대기를 고르는 길(고른 값 · 후보 목록 · level 의 고른 값 갈래) 금지 — 2026-10-08 사용자 지시로 삭제 [PEAK_PICK_OFF]
       사장님 «그래프만 바뀌는 거면 의미가 없지 · 저 기능 빼 버려» — 순서 · 시간 · 나레이션 · 진행은 그대로였고 그림 꼭대기와 ★ 만 바뀌었다.
       꼭대기는 종전대로 저절로(선언 · 편지) · 저장된 초안에 남은 고른 값은 읽지 않는다(없는 값처럼) */
  function level(k, S) { if (k === 'declare' || k === 'letter') return 5; if (k === 'vow' && S && !onOf(S, 'declare')) return 5;   /* ★[COURSE_ONE_PROMISE_1030 검토 169] 선언 없이 서약만 하는 날은 서약이 부부가 되는 순간(정점 · ★) */ if (k === 'tribute') return 4;   /* [TRIB_ONE_SAY] 말로 인사 하나 — 종전 한마디씩과 같은 4(정점은 선언 · 편지) */ return LEVEL3[k] ? 3 : 4; }
  function peakOf(S) { var p = null; bodySeq(S).forEach(function (k) { if (level(k, S) === 5) p = k; }); return p; }
  /* ★★[FLOW_DIST_1017 2026-10-17 사장님 «식순에 그래프 똑같은데 개선해 봐»] 곡선 높이 = 순간마다 세기 — 종전 세 단계(3 · 4 · 5)만 그려 예시 넷이 거의 같은 모양이었다(정석 = 가족 한 픽셀도 안 다름).
       정점 5 는 그대로 선언 · 편지(level · peakOf · ★ · «가장 벅찬 순간» 글은 안 바뀐다). 나머지는 자료집 말로 3 ~ 4.8:
       부모님께 인사 4.8(P «눈물이 가장 많이 나는 순서») · 말 없이 인사 4.5 · 축배 4.7(AA «2부 예식의 하이라이트가 축배») · 덕담 4.5(X «아버지 덕담을 듣고 눈물이 났다») · 축가 4.5 ·
       입장 4.4(B «결혼식의 하이라이트») · 서약 4.4 · 반지 4.2 · 영상 4.2 · 축사 4.0(Y «추억 소환과 뭉클함의 밸런스») · 닫는 인사 4 · 맞절 3.8 · 감사 인사 3.4 · 화촉 · 테이블 인사 3.
       ★준비한 순서(축사 · 영상 · 그 밖)는 4 아래로 내리지 않는다 — 곡선이 꺼지면 «우리가 준비한 것이 흐름을 깨나?» 걱정한다(FLOW_LINE D6). 검사 scripts/audit/flow-distinct.mjs */
  var FLOW_LV = { candle: 3, welcome: 3.4, matjeol: 3.8, _close: 4, ring: 4.2, cake: 4.2, entry: 4.4, vow: 4.4, song: 4.5, bless: 4.5, toast: 4.7, table: 3 };
  function flowLv(k, S) {
    var L = level(k, S); if (L === 5) return 5;
    if (k === 'tribute') return chipOf('tribute', S) === 'none' ? 4.5 : 4.8;
    if (k === 'free') return 4;
    if (k === 'midvid') return 4.2;   // [SPEECH_SONG_1115] 옛 free 영상 갈래 값
    return FLOW_LV[k] != null ? FLOW_LV[k] : L;
  }

  /* ══ [FLOW_LINE 2026-09-26 코워크 회신 6 3-3 · 3-4 · 추가 전달 2 D3 · D5 · 3 F1] 감동 흐름 — 한 함수가 모든 자리를 그린다 ══
     자료: 본식 순간마다 [시작 초, 길이 초, 세기] · 길이 = (대본 합 + 넉넉 합) ÷ 2 · 순서 = bodySeq.
     곡선: 감동은 빨리 차오르고(20초) 천천히 가라앉는다(70초) — 1초마다 따라가고 ±8초로 고른 뒤, 3px 간격 점을
       단조 곡선(d3 curveMonotoneX 와 같은 셈)으로 잇는다. 높이: 세기 5 = 위 끝 · 3 = 아래 끝.
     선 하나 #7A5F37 · 점 하나(가장 벅찬 순간 구간 안 · 끝 + 15초까지 가장 높은 곳) #3A2D22 + 흰 테두리.
     ★색 · 회색 «앉아서 듣기» 밑줄 · 옅은 절정 칸 · 분 눈금 · 범례는 없다(사장님 «추천대로 진행» · 곡선 A). 되살리지 말 것.
     ★시안(docs/handoff/고르기_개편시안_0926.html)의 flowSVG · envOf · curvePath 를 옮겼다 — 값을 바꾸면 시안과 갈린다. */
  function flowSegs(S) {
    var seq = bodySeq(S), t = 0, out = [];
    seq.forEach(function (k) {
      var r = lohi(partsOf(k, S, seq)), d = (r[0] + r[1]) / 2;
      out.push({ k: k, n: CARDS[k].sn, st: t, d: d, lo: r[0], hi: r[1], lv: flowLv(k, S), after: !!APART[k] });   // [FLOW_DIST_1017] 곡선 높이   // [TABLE_APART] 본식 뒤 순간 — 곡선이 옅은 톤으로 그린다 · [TOAST_LAST_1013] 축배는 닫는 인사 뒤여도 본식 톤
      t += d;
    });
    return out;
  }
  function flowPeak(sg) { var p = null; sg.forEach(function (s) { if (s.lv === 5) p = s; }); return p; }
  var FLOW_ENV = { up: 20, down: 70, blur: 8 };
  function flowEnv(sg, total) {
    var n = Math.max(1, Math.ceil(total)), e = [], cur = sg[0].lv, i = 0, t, j;
    for (t = 0; t <= n; t++) { while (i < sg.length - 1 && t >= sg[i].st + sg[i].d) i++; var L = sg[i].lv; cur += (L - cur) * (1 - Math.exp(-1 / (L > cur ? FLOW_ENV.up : FLOW_ENV.down))); e.push(cur); }
    var sm = []; for (t = 0; t <= n; t++) { var a = 0, c = 0; for (j = Math.max(0, t - FLOW_ENV.blur); j <= Math.min(n, t + FLOW_ENV.blur); j++) { a += e[j]; c++; } sm.push(a / c); }
    return sm;
  }
  function flowCurve(pts) {
    var n = pts.length, tg = [], i, d;
    for (i = 0; i < n; i++) tg.push(0);
    for (i = 1; i < n - 1; i++) {
      var h0 = pts[i][0] - pts[i - 1][0], h1 = pts[i + 1][0] - pts[i][0];
      var s0 = (pts[i][1] - pts[i - 1][1]) / (h0 || 1e-6), s1 = (pts[i + 1][1] - pts[i][1]) / (h1 || 1e-6);
      if (s0 * s1 <= 0) continue;
      var q = (s0 * h1 + s1 * h0) / (h0 + h1);
      tg[i] = (s0 > 0 ? 2 : -2) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(q));
    }
    d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) { var x0 = pts[i][0], y0 = pts[i][1], x1 = pts[i + 1][0], y1 = pts[i + 1][1], dx = (x1 - x0) / 3;
      d += ' C' + (x0 + dx).toFixed(1) + ',' + (y0 + dx * tg[i]).toFixed(1) + ' ' + (x1 - dx).toFixed(1) + ',' + (y1 - dx * tg[i + 1]).toFixed(1) + ' ' + x1.toFixed(1) + ',' + y1.toFixed(1); }
    return d;
  }
  function fesc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* opt: mini(작은 선 · 이름 · 눌러 보기 없음) · h · names(선 아래 순간 이름 · PC 띠 · ④) · label */
  /* ★[SEAL_POINTS 2026-09-26 사장님 «진사 포인트 몇 군데» · 코워크 피드백 1-3] 가장 벅찬 순간의 점 · «★ 이름»은 진사(--seal).
     SVG 속성이라 CSS 변수 대신 값 하나로 둔다(선은 금갈색 그대로 · 넓은 면 · 경고에는 쓰지 않는다). */
  var PEAK_INK = '#6B2A24';
  /* ★★[TABLE_APART 2026-10-08 사장님 «그 순간 이후 그래프 색상을 바꾼다던지 디자이너 시선으로 적절하게»] 본식이 끝난 뒤(테이블 인사)의 꼬리는 옅은 금색 —
       같은 곡선을 그대로 잇고(모양은 안 바꾼다) 색만 닫는 인사 끝에서 바뀐다(가로 그라디언트 · 같은 자리에 멈춤 둘).
       큰 곡선에만 꼬리 위 작은 이름 «테이블 인사»(이름 줄을 쓰는 띠 · 작은 곡선에는 없다) · 금색 #B89A75 는 선 전용(글은 #7A5F37) */
  /* ★★[FLOW_MOOD 2026-10-08 사장님 «너무 수학적 그래프 말고 우리 무드에 맞게» → 시안 1 «추천대로 하는데 붓선은 빼자»]
       한 굵기 선은 그대로 · 바닥 가로선(축)을 걷고 · 본식이 끝나면 점선 «여운»(옅은 금 둥근 점) · 입장 · 닫는 인사에 빈 진주 점(본식의 시작과 끝) ·
       이름은 모두 명조(선언과 같은 12.5 · 600) · 이름표는 선 · 다른 이름과 안 겹치는 자리(위 → 더 위 → 아래 · 좌우로 비켜)를 찾고 없으면 점만.
       ★붓선(굵기가 변하는 먹선)은 사장님이 뺐다 — 2026-10-08 «붓선은 빼자» · 되살리지 말 것 */
  var AFTER_INK = '#B89A75', SERIF_SVG = "'Noto Serif KR','Nanum Myeongjo',serif";
  function flowSVG(sg, w, opt) {
    opt = opt || {}; var mini = !!opt.mini, names = !!opt.names, namesOn = names;
    var h = mini ? (opt.h || 40) : (opt.h || (names ? 152 : 112));
    var tiny = mini && h < 24;
    var L = mini ? 4 : 12, R = mini ? 4 : 12, T = mini ? (tiny ? 4 : 8) : 30, B = mini ? (tiny ? 3 : 6) : (names ? 46 : 12);
    var total = 0; sg.forEach(function (s) { total += s.d; }); total = total || 1;
    var iw = w - L - R, p = flowPeak(sg);
    var y = function (lv) { return T + (h - T - B) * (5 - lv) / 2; };
    var x = function (t) { return L + iw * t / total; };
    var o = ['<svg class="flow-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + fesc((opt.label || '감동 흐름') + (mini ? '' : ' · ' + sg.map(function (x) { return CARDS[x.k].n; }).filter(function (n, i, A) { return n !== A[i - 1]; }).join(', ')) + (p ? ' · 가장 벅찬 순간 ' + CARDS[p.k].n : '')) + '">'];   // [FLOW_ONE_IMG] 순서는 이름표로
    if (!sg.length) { o.push('</svg>'); return o.join(''); }
    /* ★바닥 가로선(축) 금지 — 2026-10-08 사용자 지시로 삭제 [FLOW_MOOD] «너무 수학적 그래프 말고» */
    var env = flowEnv(sg, total), stp = Math.max(1, Math.round(total / iw * 3)), pts = [];
    for (var tt = 0; tt < env.length; tt += stp) pts.push([x(tt), y(env[tt])]);
    if ((env.length - 1) % stp) pts.push([x(env.length - 1), y(env[env.length - 1])]);
    var af = null, eg = null, cg = null; sg.forEach(function (s) { if (s.after && !af) af = s; if (s.k === 'entry') eg = s; if (s.k === '_close') cg = s; });   // [TABLE_APART] 본식 뒤 첫 순간 · [FLOW_MOOD] 본식의 시작 · 끝
    var ink = '#7A5F37', sw = (tiny ? 1.5 : (mini ? 1.8 : 2.25));
    if (af) { var tb = af.st, p1 = pts.filter(function (q) { return q[0] <= x(tb) + 0.01; }), p2 = pts.filter(function (q) { return q[0] >= x(tb) - 0.01; }), tbi = Math.min(env.length - 1, Math.round(tb)), bq = [x(tb), y(env[tbi])];
      if (!p1.length || p1[p1.length - 1][0] < bq[0] - 0.01) p1.push(bq); if (!p2.length || p2[0][0] > bq[0] + 0.01) p2.unshift(bq);
      if (p1.length > 1) o.push('<path class="flow-line" d="' + flowCurve(p1) + '" fill="none" stroke="' + ink + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"/>');
      if (p2.length > 1) o.push('<path class="flow-line flow-after-line" d="' + flowCurve(p2) + '" fill="none" stroke="' + AFTER_INK + '" stroke-width="' + (tiny ? 1.2 : (mini ? 1.4 : 1.7)) + '" stroke-linecap="round" stroke-dasharray="' + (mini ? '0.1 3.4' : '0.1 5.2') + '"/>');   // [FLOW_MOOD] 점선 여운
    } else o.push('<path class="flow-line" d="' + flowCurve(pts) + '" fill="none" stroke="' + ink + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"/>');
    var boxes = [], lab = [];
    var tw = function (t) { return t.replace(/[\s·]/g, '').length * 12.6 + (t.match(/[\s·]/g) || []).length * 4; };
    var free = function (x0, x1, yt, yb) { if (x0 < 1 || x1 > w - 1 || yt < 1) return false; for (var i = 0; i < pts.length; i++) { var q = pts[i]; if (q[0] >= x0 - 1 && q[0] <= x1 + 1 && q[1] >= yt - 2 && q[1] <= yb + 2) return false; }
      return boxes.every(function (b) { return x1 < b[0] - 6 || x0 > b[1] + 6 || yb < b[2] - 3 || yt > b[3] + 3; }); };
    var place = function (px, py, t, fill) { var W2 = tw(t), ys = [py - 11, py - 17, py + 20, py + 26], sh = [0, -0.35, 0.35, -0.6, 0.6];
      for (var a = 0; a < ys.length; a++) for (var b = 0; b < sh.length; b++) { var cx = Math.max(W2 / 2 + 2, Math.min(w - W2 / 2 - 2, px + sh[b] * W2)), x0 = cx - W2 / 2, x1 = cx + W2 / 2;
        if (free(x0, x1, ys[a] - 12, ys[a] + 2)) { boxes.push([x0, x1, ys[a] - 12, ys[a] + 2]); lab.push('<text class="flow-name" x="' + cx.toFixed(1) + '" y="' + ys[a].toFixed(1) + '" font-family="' + fesc(SERIF_SVG) + '" font-size="12.5" font-weight="600" text-anchor="middle" fill="' + fill + '">' + fesc(t) + '</text>'); return; } } };   // 자리가 없으면 점만
    if (!mini) [eg, cg].forEach(function (s) { if (!s) return; var t = Math.min(env.length - 1, Math.max(0, Math.round(s.st + s.d / 2))); s._mx = x(s.st + s.d / 2); s._my = y(env[t]);
      o.push('<circle class="flow-mark" cx="' + s._mx.toFixed(1) + '" cy="' + s._my.toFixed(1) + '" r="3.6" fill="#FAFAF8" stroke="#7A5F37" stroke-width="1.4"/>'); });   // [FLOW_MOOD] 본식의 시작 · 끝 = 빈 진주
    if (p) {
      var bt = Math.floor(p.st), hiT = Math.min(env.length - 1, Math.ceil(p.st + p.d + 15));
      for (var k2 = bt; k2 <= hiT; k2++) { if (env[k2] > env[bt]) bt = k2; }
      var cx = x(bt), cy = y(env[bt]);
      o.push('<circle class="flow-peak" data-t="' + bt + '" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (tiny ? 2.4 : (mini ? 3 : 5)) + '" fill="' + PEAK_INK + '" stroke="#fff" stroke-width="' + (mini ? 1.5 : 2) + '"/>');
      if (!mini) { var an = cx < 44 ? 'start' : (cx > w - 44 ? 'end' : 'middle'), pw0 = tw(p.n), px0 = an === 'start' ? cx : an === 'end' ? cx - pw0 : cx - pw0 / 2; boxes.push([px0, px0 + pw0, cy - 24, cy - 10]);
        lab.push('<text class="flow-name flow-peak-name" x="' + cx.toFixed(1) + '" y="' + (cy - 12).toFixed(1) + '" font-family="' + fesc(SERIF_SVG) + '" font-size="12.5" font-weight="600" text-anchor="' + an + '" fill="' + PEAK_INK + '">' + fesc(p.n) + '</text>'); }   // [FLOW_MOOD] 명조   /* [R7-08] 굵기 상한 600 */   /* ★[PEAK_COLOR 2026-10-07 사장님 «별은 유치 · 색으로만 · 고급스러운 무드»] 곡선 위 이름 앞 ★ 걷음 · 진사 글자만 */
    }
    if (!mini && !namesOn) { [cg, eg].forEach(function (s) { if (s) place(s._mx, s._my, s.k === 'entry' ? CARDS.entry.sn : CARDS._close.sn, '#7A5F37'); });
      if (af) { var at = Math.min(env.length - 1, Math.max(0, Math.round(af.st + af.d * 0.6))); place(x(af.st + af.d * 0.6), y(env[at]), af.n, '#7A5F37'); } }   // [FLOW_MOOD] 닫는 인사 · 입장 · 테이블 인사 순으로 자리를 잡는다 · [TABLE_APART] 테이블 인사 이름은 여운 꼬리 위(큰 곡선만)
    o.push(lab.join(''));
    /* ★[FLOW_NAMES_ONE 2026-10-04 사장님 «왜 부모님 인사만 내려가 있어? 다른 곳들은 안 그래»] 이름표가 앞 이름(짧은 «선언»)에 닿으면 둘째 줄로 내렸다 —
       한 이름만 툭 떨어져 보였다. 이제 한 줄 안에서 먼저 옆으로 비켜 맞춘다(제 순간 가운데에서 이름 폭의 0.6 안쪽만) · 그래도 안 되면 종전 두 줄 */
    if (names) { var lay = function (G1, cw, lim) { var LB = sg.map(function (s) { var tw = s.n.replace(/[\s·]/g, '').length * cw + (s.n.match(/[\s·]/g) || []).length * cw * 0.32, c = x(s.st + s.d / 2); return { s: s, c: c, tw: tw, l: c - tw / 2 }; }), i1;
        for (i1 = 0; i1 < LB.length; i1++) LB[i1].l = Math.max(LB[i1].l, 2, i1 ? LB[i1 - 1].l + LB[i1 - 1].tw + G1 : 2);
        for (i1 = LB.length - 1; i1 >= 0; i1--) LB[i1].l = Math.min(LB[i1].l, (i1 < LB.length - 1 ? LB[i1 + 1].l - G1 : w - 2) - LB[i1].tw);
        return LB.every(function (b, i) { return b.l >= 1.5 && b.l + b.tw <= w - 1.5 && Math.abs(b.l + b.tw / 2 - b.c) <= Math.max(b.tw * lim, 24) && (!i || b.l >= LB[i - 1].l + LB[i - 1].tw + G1 - 0.5); }) ? LB : null; };
      var nm = function (b, cx, row, fs) { return '<text x="' + cx.toFixed(1) + '" y="' + (h - B + 26 + row * 14) + '" font-size="' + fs + '" text-anchor="middle" fill="' + (b.s === p ? '#3A2D22' : '#5A554C') + '"' + (b.s === p ? ' font-weight="600"' : '') + '>' + fesc(b.s.n) + '</text>'; };
      var LB1 = lay(8, 11, 1), fs1 = 11; if (!LB1) { LB1 = lay(5, 10, 1.2); fs1 = 10; }
      if (LB1) LB1.forEach(function (b) { o.push(nm(b, b.l + b.tw / 2, 0, fs1)); });   // 한 줄
      else sg.forEach(function (s, i) { var tw = s.n.length * 10, c = Math.max(2 + tw / 2, Math.min(w - 2 - tw / 2, x(s.st + s.d / 2))); o.push(nm({ s: s }, c, i % 2, 10.5)); });   // 그래도 좁으면 번갈아 두 줄(한 이름만 떨어지지 않게 · 이름을 빼지 않는다)
      names = false; }
    /* ★[FLOW_NAMES_ONE] 옛 «앞 이름에 닿으면 둘째 줄로» 길은 걷었다 — 한 이름만 떨어져 보였고, 두 줄이 다 차면 이름이 빠졌다 */
    /* 누르는 칸 — 순간 가운데에 폭 24 이상(짧은 순간은 12px 까지 좁아진다 · WCAG 2.5.8) · 그림 안으로 붙인다 · 이웃과 겹치면 뒤 칸이 위 */
    if (!mini) { sg.forEach(function (s, i) { var x0 = x(s.st), x1 = x(s.st + s.d), hw = Math.max(24, x1 - x0), rx = Math.max(0, Math.min(w - hw, (x0 + x1) / 2 - hw / 2));
      o.push('<rect class="flow-hit" data-i="' + i + '" x="' + rx.toFixed(1) + '" y="0" width="' + hw.toFixed(1) + '" height="' + h + '" fill="transparent"/>'); }); }   // ★[FLOW_ONE_IMG 코워크 추가 점검 · 접근성] 칸은 누르거나 올려 볼 때만 — 초점 칸 · 단추 역할은 뺐다(그림 하나 = role=img 하나 · 이름 순서는 그림 이름표가 말한다)
    o.push('</svg>'); return o.join('');
  }
  /* 읽어 주는 한 줄 [D3] — 58~85% 면 «예식 뒤쪽에서 가장 벅차오르고, 마지막까지 마음이 이어져요»(이름 없이 · [R1-34]) · 그 밖은 자리 말 없이 · 이에요/예요는 받침으로 */
  var NB = ' ';
  function josaOf(w, a, b) { var c = String(w).charCodeAt(String(w).length - 1); return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? a : b; }
  function peakLine(S) {
    var sg = flowSegs(S), p = flowPeak(sg); if (!p) return null;
    var total = 0; sg.forEach(function (s) { total += s.d; });
    var pct = Math.round((p.st + p.d / 2) / (total || 1) * 100), nm = CARDS[p.k].n;
    return { k: p.k, n: nm, be: josaOf(nm, '이에요', '예요'), pct: pct, tail: (pct >= 58 && pct <= 85) ? '예식 뒤쪽에서 가장 벅차오르고, 마지막까지 마음이' + NB + '이어져요.' : '' };   // [R1-34] 뒤쪽 정점이면 이름 없이 이 한 줄(곡선 «★ 이름»이 이미 말한다)
  }
  var PEAK_NONE = '가장 벅찬 순간이 될 것을 하나 담아 보세요 · 서약 · 성혼 선언이나 편지';   /* [COURSE_ONE_PROMISE_1030] 서약도 정점이 된다(선언이 없는 날) */
  /* 순서 한 줄 [F1] — «식전 영상 →» 다음에 본식을 › 로 · 가장 벅찬 순간 뒤에 ★ */
  function orderParts(S) { var p = peakOf(S); return bodySeq(S).map(function (k) { return { k: k, n: CARDS[k].sn, peak: k === p }; }); }
  /* 준비 한 줄 [D5] — 0가지인 쪽은 뺀다 · «것 N가지»는 붙는 공백으로 */
  /* [R4-06] 선택 항목(부모님께 드릴 말 · «비워 두셔도 돼요» NOTE_TRIB)은 셈에서 뺀다 — ① · ④ 는 «두 분 8가지»인데 한눈에 보기 목록 · 미완료에는 7개였다.
     셈을 내는 곳(① prepLine · ④ · 마이페이지 «준비할 것 N가지»)이 모두 이 판정을 쓴다 */
  function prepOpt(q) { return !!q && (q.note === NOTE_TRIB || q.note === NOTE_TOAST); }   // [TOAST_SAY] 축배 한마디도 선택
  function prepCount(S) { var c = 0, pp = 0; prepList(S).forEach(function (q) { if (prepOpt(q)) return; if (q.who === 'parents') pp++; else c++; }); return { couple: c, parents: pp }; }
  /* ★★[VOICE_KIND 2026-09-27 코워크 지시 2장 · 사장님 «미리 녹음하거나 AI로 하는 부분과 직접 육성으로 얘기해야 하는 부분을 고객 입장에서 직관적으로 구분»]
     줄마다 누가 어떻게 소리 내는지 — 한 곳(여기)에서 정하고 ② · ③ · 콘솔이 같은 값을 읽는다.
       narr = 나레이션(스튜디오 나레이터) · prep = 두 분 목소리 · 미리 준비(두 분이 식장에 없을 때 · 하객 맞이 · 입장 인사 «두 분 목소리»를 골랐을 때만)
       live = 당일 직접(식장에서 사람 목소리 · 여기 글은 연습용). 말하는 사람이 가족이면 «당일 직접 · 가족» · 축사면 «당일 직접 · 축사하시는 분» */
  var VOICE_KIND = {
    narr: { lab: '나레이션', one: '스튜디오 나레이터가 읽어요' },
    prep: { lab: '두 분 목소리 · 미리 준비', one: '입장 전처럼 두 분이 아직 식장에 안 계실 때, 미리 준비한 두 분 목소리가 흘러요' },   // ★[VOICE_KIND_0928] 코워크 0928 4-1 · [R1-19] «나와요» 겹침 · «식장에 없을 때» 흐림 → 언제인지 예를 들어
    live: { lab: '당일 직접', one: '식장에서 마이크로 직접 말해요. 여기 적는 글은 연습과 대본에 써요' }
  };
  /* ★[VOICE_CLONE 2026-09-27 코워크 5-1 · 5-6 · 사장님 «3단계는 스위치를 꺼 둔 채»] 기능 스위치 — 꺼져 있으면 화면에 아무것도 안 보인다.
     켜는 것은 사장님 결정(타입캐스트 확인 · 법무 · 7장) 뒤 · 서버도 따로 잠겨 있다(VOICE_CLONE_ENABLED · PRACTICE_TTS_ENABLED).
     ★[AI_NOTICE_0928 9-1] 0927 의 알림 방식 스위치(AI_NOTICE)는 없앴다 — 식순지 뒷면 한 줄 틀(자리 · 누구 · «가운데 일부는»)이 대신한다 */
  var FEATURE = { voiceClone: false, practiceTts: false, upLive: false };   // ★[VOICE_UP_FROM 2026-09-28] upLive = 두 분 목소리 날짜 문(서버가 정한다 · 마이페이지 · 빌더가 넣는다) · 닫혀 있으면 종전 글
  /* ★[GUEST_READER 2026-09-28 코워크 0928 6-1] 하객 맞이 네 줄의 읽는 사람 — 기본 번갈아(1 · 3 신랑 · 2 · 4 신부) · S.guestOne='g'|'b' 면 한 분이 모두 읽기.
     원천 데이터(ritual-data GUEST = [때, 나레이션 글, 두 분 글])에는 읽는 사람이 없어 여기 한 곳에 둔다. 입장 인사는 [ENTRY_ALT] 그대로(한 분이 모두 읽기 없음) */
  /* ★[PREP_VOICE_0928 코워크 0928 6-7] 준비 목록 상태 — «녹음 2 · AI 1 · 빈 줄 1» · 입장 인사는 한 줄이라 «AI 목소리» 처럼 갈래 이름 · 빈 줄은 나레이션으로 나온다 */
  function voiceState(S, ks) { var up = (S && S.up) || {}, c = { rec: 0, file: 0, ai: 0, none: 0 };
    ks.forEach(function (k) { var v = up[k]; if (v && typeof v === 'object') c[v.src === 'ai' ? 'ai' : v.src === 'rec' ? 'rec' : 'file']++; else c.none++; });
    if (ks.length === 1) return c.ai ? '«AI 목소리»' : (c.rec ? '«두 분 녹음»' : c.file ? '«올린 파일»' : '«비어 있음 · 나레이션으로 나와요»');
    var o = []; if (c.rec) o.push('녹음 ' + c.rec); if (c.file) o.push('올린 파일 ' + c.file); if (c.ai) o.push('AI ' + c.ai); if (c.none) o.push('빈 줄 ' + c.none);
    return '«' + o.join(' · ') + '»' + (c.none ? ' · 빈 줄은 나레이션으로 나와요' : ''); }
  /* ★[GUEST_WHO 2026-10-02 사장님 «번갈아 · 신랑이 모두 · 신부가 모두 고르는 선택창 삭제 → 신랑신부가 직접 선택 · 이 파트는 내가 저 파트는 너가»]
     줄마다 S.guestWho[i] = 'g' | 'b' — 고른 줄은 그대로 · 안 고른 줄은 옛 S.guestOne(있으면) → 번갈아(1 · 3 신랑 · 2 · 4 신부) */
  function guestReader(S, i) { var w = S && S.guestWho && S.guestWho[i]; if (w === 'g' || w === 'b') return w; var one = S && S.guestOne; if (one === 'g' || one === 'b') return one; return i % 2 === 0 ? 'g' : 'b'; }
  function voiceKind(k, S, o) { o = o || {}; if (o.talk) return 'live'; if (o.own) return 'prep'; return 'narr'; }
  function voiceLab(k, S, o) { var v = voiceKind(k, S, o); if (v !== 'live') return VOICE_KIND[v].lab;
    if (k === 'bless') return '당일 직접 · 부모님';   // [R1-36] 덕담은 부모님이 말한다 · «가족»은 범례에 없는 말
    if (k === 'declare') return '당일 직접 · ' + (declBy(S) || '선언하실 분');   // [DECLARE_ANYONE] 두 분이 적은 분 · 안 적었으면 «선언하실 분»
    if (k === 'free') return FREE_KIND[chipOf('free', S)] === 'speech' ? '당일 직접 · 축사하시는 분' : '당일 직접';   // ★[MID17_CONSOLE 2026-11-07 MID17-10] 축사 갈래만 «축사하시는 분» — 식중 영상(영상 상영 중 콘솔 갈래 칩)이 «축사하시는 분»으로 떴다 · 영상 · 선물 · 기타는 식전 영상 자리와 같은 «당일 직접»
    if (k === 'song') return '당일 직접 · 노래해 주실 분';   // [SONG_BACK_1011]
    if (k === 'midvid') return '당일 직접';   // [SPEECH_SONG_1115] 식중 영상(옛 free 영상 갈래와 같은 말)
    return '당일 직접'; }
  function prepLine(S) { var n = prepCount(S), a = [];
    if (n.couple) a.push('두 분이 준비할' + NB + '것' + NB + n.couple + '가지'); if (n.parents) a.push('부모님께' + NB + '부탁드릴' + NB + '것' + NB + n.parents + '가지');   /* [R3-11] «부모님께 / 부탁드릴 것»으로 갈렸다 */   // 3-9 «준비할 것 N가지» · «부탁드릴 것 N가지»는 한 덩어리
    return a.join(' · '); }   /* [R4-07] 개수만 돌려준다 — 안내(PREP_WHERE)까지 한 줄로 붙이면 _ndd 가 « · » 양옆을 묶어 끊을 곳 없는 덩어리가 되고 390 에서 «두 분이»만 앞줄에 남았다. 안내는 부르는 쪽이 줄을 바꿔 붙인다 */
  var PREP_WHERE = '하나씩 만들기 마지막 «한눈에' + NB + '보기»에서 모아 봐요';   /* [STEP_NONUM_OP 2026-10-03 사장님] 걸음 번호(②)를 뺐다 */   /* [R3-11] 화면 이름이 «한눈에 / 보기»로 쪼개지지 않게 · [R4-07] prepLine 과 따로 */   // [R1-33] ② 이름은 «하나씩 만들기»   // [MOMENTS_ONE] 모아 보기는 ② 마지막 «한눈에 보기»로 옮겼다(옛 ③ 준비하기 폐지) — «③에서»는 틀린 길이었다

  /* ══ [TILE_PICK 2026-09-26 코워크 회신 6 3-5] 칸 글 — «무엇인지»만(두 줄 안) · CARDS.one 은 미리 보기 창에서 쓴다 ══ */
  var TILE = {
    prevideo: '예식이 시작되면 처음 흐르는 두 분의 영상', candle: '양가 대표 두 분이 초에 불을 밝혀요' /* [OPEN_WORDS_1013] */, entry: '두 분이 함께 걸어 들어와 나란히 서요' /* [R2-41] ② 설명(«나란히 서는 첫 장면»)과 같은 모습 */, matjeol: '서로 마주 보고 맞절해요' /* [MATJEOL_SPLIT_1013] */,
    welcome: '두 분이 하객께 짧게 감사\u00a0인사를 드려요' /* [THANKS_GREET_1013] 이름이 두 줄에 갈리지 않게(390 실렌더 «감사 / 인사를») */, bless: '부모님이 두 분께 덕담을 전해요' /* [B2_GEUL_23] */, vow: '서로에게 하는 약속을 소리 내어 읽어요',
    ring: '서로의 손에 반지를 끼워 줘요', declare: '선언문을 읽어, 두 분이 부부가 되었음을 알려요' /* [STAGE_LINES] */, song: '가까운 분이나 두 분이 직접 불러요' /* [SONG_BACK_1011] · ★[SONG_TILE_SELF_1018 인스타 섹션 검토 11] 안쪽 설명(«두 분이 직접 불러도 돼요» · SONG_SELF_1011)과 맞춤 — 칸 글만 보고 두 분이 부르는 날은 이 순간이 아니라고 여기지 않게 · «노래»는 칸 이름 «축가»가 말한다(TILE_FIT_1013 · 두 줄 안) */, tribute: '부부가 되어 처음 부모님께 드리는 인사',
    // [TILE_FREE_COMMA 코워크 회신7] 360 에서 «· 축사…»가 줄 머리로 — 칸 글만 쉼표
    // ★[TILE_SWALLOW 2026-09-26 코워크 회신8] 이 주석이 한때 free 줄 뒤에 붙어 letter · toast 두 항목을 삼켰다(칸 글이 빈 채 #872~#875) — 주석은 항목 줄 뒤에 붙이지 말 것
    free: '가까운 분이 축하의 말을 전해요' /* [SPEECH_TILE_1012] · [TERM_BY_SPEAKER_1013] · [TILE_FIT_1013] 360 폭에서 두 줄을 넘어 잘렸다(«두 분께»는 칸 이름이 말한다) */, letter: '부모님이나 서로에게 쓴 편지를 읽어요', cake: '두 분이 함께 케이크를 잘라요', toast: '다 함께 잔을 들어 «위하여»',
    _close: '두 분이 인사하고 본식을 마쳐요',
    table: '두 분이 테이블을 돌며 하객께 인사해요'   // [TABLE_GREET_1008]
  };
  /* ★[MID17_NAME 2026-11-07 재검증 재수정] 식중 영상 = free 한 칸의 영상 갈래(S.on.free + S.freeWhat 'video' · 길이 S.freeLen) — 이름 · 칸 글 · ② 머리 한 줄은 여기 한 곳(nameOf · tileOf · oneOf) */
  var MID_NAME = '식중 영상', MID_TILE = '두 분이 준비한 영상을 함께 봐요', MID_ONE = '두 분이 준비한 영상을 함께 봐요.';
  /* ★★[SPEECH_SONG_1115 2026-11-15 대표님] 식중 영상은 따로 넣고 빼는 순간(midvid) — 축사 · 축가와 함께 담을 수 있다 · 길이 S.midLen */
  CARDS.midvid = { n: MID_NAME, sn: MID_NAME, one: MID_ONE, tile: MID_TILE, shot: '함께 보며 웃는 하객들', who: '두 분' };
  var TILE_CANDLE = { parents: '양가 부모님이 초에 불을 밝혀요', fathers: '양가 아버님이 초에 불을 밝혀요', others: '두 분이 부탁한 분들이 촛불을 밝혀요' };
  for (var _tk in TILE) if (CARDS[_tk]) CARDS[_tk].tile = TILE[_tk];
  function tileOf(k, S) { if (k === 'candle') { var w = candleWhoOf(S); if (TILE_CANDLE[w]) return TILE_CANDLE[w]; if (w === 'mothers' && S && S.candleWho === 'mothers') return '양가 어머님이 초에 불을 밝혀요'; } if (k === 'midvid' || (k === 'free' && FREE_KIND[chipOf('free', S)] === 'video')) return MID_TILE;   /* ★[MID17_NAME 2026-11-07] 식중 영상 칸 글 */ if (k === 'welcome' && thanksOn(S)) return '두 분이 하객께 감사문을 읽어요';   /* [THANKS_SWAP_1122] */ return TILE[k] || ''; }   /* ★[NARROW_170_1030 검토 170] 고르기 전 카드는 «양가 대표 두 분»(169) · 어머님을 고르면 고른 분 호칭 */

  /* ══ [SAMPLE_CUT 2026-09-26 코워크 최종판 4장] 대표 한 줄 — 칸 · 미리 보기 창에서 순간마다 고정(판 칩과 상관없이 · 화촉만 서는 분을 따라)
     짧은 여는 말(10초 안)은 클립을 통째로 · 긴 다섯은 **같은 부모 클립**을 처음부터 틀다 둘째 문장 끝에서 멈춘다(새 녹음 0).
     멈출 자리는 녹음이 들어올 때 assemble 이 무음을 찾아 _recorded.json 에 적는다(cut2 · 자동생성) — 검사에 걸리면 글로.
     화면 글은 부모 클립 글의 앞 두 문장을 원천에서 센다(손으로 옮겨 적지 않는다).
     ★회신 6 의 새 녹음 다섯(sample-entry · sample-vow · sample-ring · sample-declare · sample-tribute)은 거뒀다 — 되살리지 말 것.
     slug: 소리 파일 · cut: 앞 몇 문장(0 이면 통째) · screen: 화면 글(소리는 쉼표 · 화면은 따옴표). ══ */
  var SAMPLE = {
    prevideo: { slug: 'narr-prevideo-in' }, candle: { slug: 'narr-candle-in-', who: 1 },
    entry: { slug: 'entry-A', cut: 2 }, matjeol: { slug: 'narr-entry-bow' } /* [MATJEOL_SPLIT_1013] 132 통째(14음절) · 녹음 전엔 글로 */, welcome: { slug: 'narr-welcome-in' }, bless: { slug: 'narr-bless-mid' } /* [BLESS_AFTER_DECLARE 10/12] 새 코스의 덕담 여는 말은 늘 가운데 문안(23) — «서약의 문을 여는»(22)은 옛 가족 코스만 */,
    vow: { slug: 'narr-vow-in', cut: 2 }, ring: { slug: 'narr-ring-in', cut: 2 },
    declare: { slug: 'narr-declare-in-friend' } /* [DECLARE_BY_PERSON] 옛 30 나레이션 선언 걷음 · 여는 말(녹음 전 · 글로 먼저) */, song: { slug: 'narr-song' } /* [SONG_BACK_1011] 여는 말 통째(10초 안) */, tribute: { slug: 'tribute-in' } /* ★[TRIBUTE_GO_1122] 걷는 말 기본 소리가 236(한 문장)이 됐다 — 통째로(멈출 자리 cut2Ms 가 필요 없다) */,
    free: { slug: 'narr-free-in-speech' } /* [SPEECH_TILE_1012] 103 축사 여는 말 */, midvid: { slug: 'midvideo-in-plain' } /* [SPEECH_SONG_1115] 58 식중 영상 여는 말(옛 free 영상 갈래 미리 보기와 같은 줄) */, letter: { slug: 'letter-each' },
    /* ★[CAKE_FILES_OFF_1110 사장님 11/10 «케이크는 없어졌잖아 삭제해»] 케이크 대표 줄(옛 SAMPLE_CAKE · 42 toast-both)은 걷었다 — 케이크 순간 RETIRED · 소리 파일까지 지움 · 되살리기 금지 */
    /* ★[SAMPLE_TOAST_LIVE 2026-10-03] 축배 대표 줄 = 지금 예식에서 나는 76 toast-both-b(글자 그대로 · 화면은 따옴표).
       종전 107 toast-both-pour-b 는 [WINE_POUR_OFF](09-27)가 sampleS 를 «붓지 않음»으로 바꾼 뒤 미리 보기 엔진에 없는 줄이 되어
       ① 창 축배가 글 · 소리 · 영상 셋 다 비어 있었다(되살리지 말 것). */
    /* ★[TOAST_40_OPEN_1013] 새 코스 축배는 늘 40 — 대표 줄도 40(글자 그대로 · 화면은 따옴표). 76(케이크 판 글)으로 되돌리지 말 것 */
    toast: { slug: 'toast-toast', screen: '다음은 신랑 신부의 영원한 사랑과 행복을 위하여 다 같이 축배를 들도록 하겠습니다. 신랑 신부가 선창하면 «위하여»라고 해 주세요.' },   // [NAR_ENGINE_1014] 원고 3판(닫는 인사 «마지막 박수» 뒤라 «마지막으로»를 뺐다) · 둘째 문장은 10/3 녹음 꼴(라운드 1)
    _close: { slug: 'narr-close-bow' },
    table: { slug: 'narr-table-in' }   // [TABLE_GREET_1008] 131 · 녹음 전엔 글로
  };
  function sampleOf(k, S) { var sm = SAMPLE[k]; if (k === 'welcome' && thanksOn(S)) sm = { slug: 'narr-thanks-in' };   /* [THANKS_SWAP_1122] 감사문 판 대표 줄 = 여는 말 133 통째 */ if (!sm) return null; var o = { slug: sm.slug, cut: sm.cut || 0, screen: sm.screen || '' };
    if (sm.who) o.slug = 'narr-candle-in-' + candleWhoOf(S); return o; }
  function firstSentences(t, n) { var parts = String(t || '').match(/[^.?!]+[.?!]+/g) || [String(t || '')]; return parts.slice(0, n).join(' ').replace(/\s+/g, ' ').trim(); }
  /* 대표 한 줄을 들을 때 엔진을 부를 S — 모든 순간을 담고 판은 표의 판(입장 A · 엄숙 · 서로에게 · 케이크와 축배 · 와인 두 병 · 영상) */
  function sampleS(S) { var on = {}; PICKABLE.forEach(function (k) { on[k] = 1; }); return { course: 'open', on: on, entry: 'A', entryVoice: 'nar', declare: '1', declareWho: '', declTitle: declParent(S),   /* [DECL_TITLE_1031] 대표 미리 보기도 고른 호칭 소리(빈 낭독자로 다른 소리 내지 않게) */ tributeSay: 'long', letter: 'each', toast: 'both', wine: 'none', freeWhat: 'speech', freeLen: '3', candleWho: candleWhoOf(S) }; }   // [SPEECH_TILE_1012]

  /* ══ [PREVIEW_SHEET 2026-09-26 코워크 추가 전달 3 F2] 미리 보기 창 «② 하나씩 만들기에서 고를 것» — ② 묶음 이름(G3 로 고친 이름)과 같은 말 ══ */
  var CHOOSE_AT_LISTEN = { candle: '서는 분', entry: '입장 멘트 · 입장 목소리', declare: '읽어 주실 분', tribute: '인사말'   /* [TRIB_ONE_SAY · GROOM_BOW_TIP] 인사 방식 칩 걷음 · [GOODS_STUDIO] 케이크 · 꽃은 저희가(고를 것 없음 · cake 키 걷음) */, letter: '받는 분', free: '길이' };   // ★[SPEECH_TILE_1012] 축사 칸 ② 는 길이 하나(무엇을 줄은 옛 초안에만)
  /* ★[REC_DLG 2026-09-28] 목소리 문이 열린 판(FEATURE.upLive)의 ② 입장 묶음 이름은 «어떻게 준비할까요»(VP_CHOICE) — 창도 같은 말을 쓴다(pick-v2 F2 · G3 가 잡았다) */
  /* ★[VP_NO_DIRECT 2026-09-28] 직접 녹음을 뺀 뒤 «어떻게 준비할까요»는 AI 가 켜진 예식에만 보인다(AI · 나레이션) — 꺼진 예식은 고를 것이 나레이션 하나라 칸이 없다 */
  Object.defineProperty(CHOOSE_AT_LISTEN, 'entry', { enumerable: true, get: function () { return '입장 멘트' + (FEATURE.upLive && FEATURE.voiceClone ? ' · 어떻게 준비할까요' : ''); } });   // [ENTRY_OUT_OFF] 첫 모습 없음

  /* ── 준비할 것 · [누구, 무엇, 갈래] ──
     누구: couple = «두 분이 준비할 것» · parents = «부모님께 부탁드릴 것» (이 이름 한 쌍을 ① 상자 · ② 칸 · ③ · 마이페이지에 똑같이)
     ★[DETAIL_0925 B2] 갈래: write 쓸 글 · send 보낼 것 · bring 챙길 것 · ask 부탁드릴 것 — 모두 ③ 준비하기 한 곳에 모인다.
     ★마감은 글에 «예식 3일 전까지»가 들어 있으면 3일 · 없으면 7일(prepList).
     ★케이크 · 부모님께 드릴 꽃 · 부케는 저희가 준비한다(GOODS_STUDIO 2026-10-06) — «챙길 것»에 넣지 않고 «저희가 준비해요»에 · 케이크 · 꽃 · 생화 부케는 별도 비용. */
  var CANDLE_ASK = { mothers: '양가 어머님께서', parents: '양가 어머님과 아버님께서', fathers: '양가 아버님께서' };   // [PARENTS_ENTRY_OFF 2026-10-12] 네 분이 함께 불을 밝힌다(따로 걷는 입장 없음 · 불을 밝힌 뒤 하객께 인사는 화촉의 한 동작 [CANDLE_BOW_1012])
  /* ★★[PREP_DUE 2026-09-25 코워크 회신3 3-4(a)] 마감은 글에서 읽지 않고 항목 데이터로 둔다.
     항목 = [누가, 무엇(마감 말 없이), 갈래, 마감, 마감 없을 때 한 줄]
       마감 3 = 예식 3일 전까지 · 7 = 예식 7일 전까지 · 0 = 당일 가져오기 · null = 마감 없음(한 줄로 말한다)
     ★종전엔 글에 «3일 전»이 있으면 3, 없으면 7 이었다 — 반지 · 와인까지 «예식 7일 전까지»가 붙었다.
     ★고객 화면의 마감 말은 «예식 7일 전» · «예식 3일 전» · «당일» 셋뿐이다([P12] · dueWord 한 곳에서 만든다). */
  var NOTE_READ = '당일 직접 읽어요 · 보내지 않아도 돼요', NOTE_ASK = '미리 말씀드려 두세요';
  var NOTE_TRIB = '적어 주시면 큰 글씨 카드로 드려요 · 비워 두셔도 돼요';   // ★[TRIB_CARD_SAME_1015 라운드 4] 직접 쓰는 글의 카드 말은 하나 — 감사 인사 · 서약문 · 감사문(«적어 주시면 큰 글씨 카드로 드려요»)과 같은 말(BOSS_WAY 5)
  /* ★[TOAST_SAY 2026-10-07 사장님 «다른 곳들과 다르게 텍스트박스가 아닌데 · 하나하나 확인해서 개선»] 축배도 첫인사처럼 «두 분이 할 말» 글칸 —
     참고 예시를 누르면 신랑 · 신부 칸에 들어간다. 선택 칸이다(부모님께 인사 NOTE_TRIB 와 같은 꼴) — 비워 두면 종전대로 두 분이 «위하여»만 외친다(엔진 cue2 · 나레이션이 하객 답을 청한다) */
  var NOTE_TOAST = '비워 두시면 당일 «위하여»만 외치셔도 돼요';   // ★[TRIB_CARD_OPT 2026-09-25 사장님 «칸은 두되 선택»] ③ 에 선택 칸이 생겼다
  function prepOf(k, S) {
    switch (k) {
      /* [REC_UPLOAD 2026-09-27 코워크 3-8] 준비 목록 이름 «두 분 목소리 준비» · 마감 D-7 · 스튜디오 나레이션을 고르면 빠진다(아래 조건 그대로) */
      case 'guest': return S && S.guestVoice === 'couple' ? [['couple', FEATURE.upLive ? '두 분 목소리 준비 · 하객 맞이 안내 ' + voiceState(S, ['g0', 'g1', 'g3'])   /* [GUEST_5MIN_OFF_1023] 5분 전 줄(g2)은 걷었다 */ : '하객 맞이 안내 녹음 · 대본을 드려요(휴대폰 음성 메모로 충분해요)', 'send', 7]] : [];   // [VOICE_UP_FROM] 문이 닫혀 있으면 종전 글
      case 'prevideo': return [];   /* ★★[PV_MYPAGE_1102 2026-11-02 사장님 «여기도 개선해야지 최신화 · 저기서 영상을 받을 필요도 없잖아»] 식전 영상은 마이페이지 «식전 영상» 카드가 받는다(협력사 연결형 [PV_PARTNER_1101]) — 식순에는 할 일이 없다 · «식전 영상 링크» 할 일 · 링크 칸 되살리지 말 것(마이페이지 준비 목록과 두 번 셌다) */   /* 옛 줄 [PV_DUE7_1101 2026-11-01 사장님 «식전 영상 기한, 7일 전 통일로 가자»] 마이페이지 «식전 영상» 확정 기한(예식 7일 전)과 같은 날 · 종전 사흘 전 */   /* ★[PV_LINK_ONE 2026-10-04 사장님 «(영상이나 사진) 삭제 · 무조건 영상 · 날짜는 오른쪽 한 줄»] */   // ★[PREVIDEO_FREE 2026-10-02 사장님] 길이 · 장수 규정 없음 · 링크 하나   // [PREVIDEO_NAME 4-c] ③ 도 이 글을 쓴다   // [PREVIDEO_ALWAYS]
      case 'candle': { var cw = candleWhoOf(S);
        return cw === 'others' ? [['couple', '화촉을 밝혀 주실 두 분께 부탁드리기', 'ask', null, NOTE_ASK]] : [['parents', '화촉 · ' + (CANDLE_ASK[cw] || CANDLE_ASK.mothers) + ' 불을 밝히고 ' + (cw === 'parents' ? '' : '서로 한 번, ') + '하객께' + (cw === 'parents' ? '' : ' 한 번') + ' 인사해 주세요', 'ask', null, NOTE_ASK]]   /* [LINE_R1_1014] 두 분이면 «서로 한 번, 하객께 한 번»(CANDLE_BOW_1012) */   /* [OPEN_WORDS_1013] 부탁받는 분이 «인사까지»를 미리 안다(CANDLE_BOW_1012) */; }
      case 'entry': return S && S.entryVoice === 'couple' ? [['couple', FEATURE.upLive ? '두 분 목소리 준비 · 입장 인사 ' + voiceState(S, ['entry']) : '입장 인사 녹음 · 대본을 드려요(휴대폰 음성 메모로 충분해요)', 'send', 7]] : [];   // [LISTEN_PAGE] 말투 · 첫 모습은 ② 에서 고른다
      case 'welcome': if (thanksOn(S)) return [['couple', '감사문 · 한 분 300자쯤(모두 600자쯤) · 적어 주시면 큰 글씨 카드로 드려요', 'write', 7]];   // [THANKS_SWAP_1122] 감사문 판(옛 서약 카드 감사문 줄 그대로)
        return [['couple', '감사 인사 한두 문장 · 적어 주시면 큰 글씨 카드로 드려요', 'write', 7]];   // ★[WELCOME_CARD_1014 라운드 3] 이야기 안심(«미리 적어 주신 인사말 카드를 저희가 바로 건네 드려요») · 콘솔 사다리가 약속한 카드를 준비 줄도 말한다 — 서약문 줄과 같은 말(VOW_CARD_PRINT_1014 · 실제로 인쇄)
      case 'bless': return [['parents', '덕담 원고 · 한 분 300자 안팎(1분쯤) · 받으면 큰 글씨 카드로 돌려드려요', 'ask', 7, '덕담에 넣을 이야기 하나를 골라 건네 드리면 쓰기 쉬워요']];   // ★[BLESS_STORY_NOTE_1014 원고 9장 ③ · 자료 X 1 «재료 모으기»]   // [R1-20] 400자는 약 80초라 «1분쯤»과 안 맞았다 · 끊긴 괄호 말을 끝맺음
      case 'vow': return [['couple', '서약문' + ' · 한 분 300자쯤(모두 600자쯤) · 적어 주시면 큰 글씨 카드로 드려요', 'write', 7]];   // ★[VOW_CARD_PRINT_1014 2026-10-14 사장님 «추천대로»] 실제로 인쇄한다 — 안심 «배우자분께 건네»는 종이가 있어야 된다   // [WC_LIMIT 2-5] ③ 칸과 같은 숫자 · [THANKS_IN_VOW] 감사문이면 이름만 바뀐다
      case 'ring': return [['couple', '반지 두 개 · 평소 끼던 반지여도 괜찮아요', 'bring', 0]];
      case 'declare': { if (declStudio(S)) return [['couple', '성혼 선언문 · 두 분을 한 문장으로(60자 안팎) · 장면 하나 더는 선택 · 저희가 다듬어 녹음해요', 'write', 7]];   // ★[DECLARE_STUDIO_1129] «부탁드릴 것 · 성혼 선언문 낭독» 줄은 숨긴다(읽어 줄 분이 없다)
        var dp = declBy(S);   // [DECLARE_BY_PERSON] 늘 사람이 읽는다 · [DECLARE_ANYONE] 적은 분께 부탁 · 안 적었으면 «정하기»가 할 일로 남는다(예시는 칸에만)
        return dp ? [['couple', '성혼 선언문 낭독 · ' + dp + '께 부탁드리기', 'ask', null, NOTE_ASK]] : [['couple', '성혼 선언문 읽어 주실 분 정하기', 'ask', null, NOTE_ASK]]; }
      /* [SONG_BACK_1011] 부르실 분께 부탁 · 반주(MR)는 두 분이 사흘 전까지 보낸다(준비한 순서 영상과 같은 마감) */
      case 'song': { var sgw = songWhoOf(S), sgL = sgw ? whoLabel(GUEST_WHO, sgw) : (S && S.songWho === 'etc' ? '부르실 분' : '');   /* ★[N20_SONG_ASK_1119 R3 #05 · 대기·대표님 결정] «누가» 칩을 고른 날은 «정하기»가 아니라 «그분께 부탁드리기» — 성혼 선언([DECLARE_ANYONE] «… 께 부탁드리기»)과 같은 꼴 · 고른 뒤 «다음»의 «축가 부르실 분 정하기가 남아 있어요»가 이미 고른 것을 또 하라는 말로 읽혔다 · 안 고른 날 · 두 분 직접은 종전 그대로 */
        return (S && S.songBy === 'self' ? [] : [['couple', sgL ? sgL + '께 축가 부탁드리기' : '축가 부르실 분 정하기', 'ask', null, NOTE_ASK]]).concat([   /* ★[REVIEW_166_1030 검토 166 B8] «두 분이 직접»이면 섭외 할 일은 없다(MR 준비는 그대로) */   /* [SONG_ANYONE_WORDS_1013] «불러 주실 분께 부탁드리기»는 두 분이 직접 부르는 날 틀린 말 */ ['couple', '축가 반주(MR) 파일 · 곡 이름과 함께 · 3분 안팎 한 곡', 'send', 3]]); }   // ★[SONG_3MIN 2026-10-12] 자료 B «하이라이트만 3분 안쪽» · C 3:00 · L 3분 · 시간 표 210초(TIME.song)
      case 'tribute': { var t = chipOf('tribute', S), tr = t === 'none' ? [] : [['couple', crossTribute(S) ? '서로의 부모님께 드릴 말 · 한마디부터 1분쯤까지' : '부모님께 드릴 말 · 한마디부터 1분쯤까지'   /* [TRIB_ONE_SAY] */, 'write', null, NOTE_TRIB]];
        return tr.concat(goodsPrep('tribute', S)); }
      case 'free': {   // [FREE_WHAT] 무엇을 · 길이가 곧장 반영된다
        var fk = FREE_KIND[chipOf('free', S)], n = chipOf('freeLen', S);
        if (fk === 'video') return [];   /* ★★[MID17_PREP 2026-11-07 재검증 재수정 · 사장님 식중 영상 결정] 식중 영상은 마이페이지 «식중 영상»이 링크로 받는다 — 식전 영상 [PV_MYPAGE_1102] 와 같은 결정(같은 것을 두 번 세지 않게) · 옛 할 일 [SEND_WORDS 2-8] «준비한 순서 영상(휴대폰으로 가로로 찍은 영상 · n분 안)» 되살리지 말 것 */
        if (fk === 'etc') return [['couple', '준비한 순서 알려 주기 · ' + (String(S.freeEtc || '').trim() || '무엇을 할지') + ' · ' + n + '분 · 필요한 것(음악 · 마이크 · 화면)', 'send', 7]];   // [FREE_ETC]
        if (fk === 'speech') return [['couple', '축사 원고 · 1분에 300자쯤 · 받으면 큰 글씨 카드로 돌려드려요 · 전 연인 · 술자리 이야기는 빼 주세요'   /* [LINE_R1_1014] «부탁드리기»로 열면 사흘 전 마감이 «사흘 전에 부탁해도 된다»로 읽힌다 · 덕담 줄과 같은 꼴 */   /* [SPEECH_WORDS_1013] «분당» → «1분에» · 다른 순간과 같은 «큰 글씨 카드» */, 'ask', 3]];
        return [['couple', '무엇을 누가 건넬지 알려 주기(저희가 자리를 맞춰요)', 'send', 7]];
      }
      case 'midvid': return [];   /* [SPEECH_SONG_1115] 식중 영상은 마이페이지 «상영 영상»이 링크로 받는다(옛 free 영상 갈래 MID17_PREP 와 같다) */
      case 'letter': return [['couple', chipOf('letter', S) === 'each' ? '서로에게 편지 · 한 분 400자쯤' : '부모님께 편지 · 한 분 400자쯤', 'write', null, NOTE_READ]];
      case 'cake': return goodsPrep('cake', S);   // [CAKE_TOAST_SPLIT] 케이크 준비만
      case 'toast': {
        var w = chipOf('toast', S), out = [];   // [WINE_POUR_OFF] 와인은 저희가 준비 · 붓는 연출 없음
        if (w !== 'cake') out.push(['couple', '자리마다 축배 음료 알려 주기 · 마이페이지 «좌석' + NB + '·' + NB + '음료»에서', 'send', 7]);   // [P10 코워크 회신3] «정하기» → «알려 주기»(같은 갈래 «건넬지 알려 주기»와 같은 꼴)
        if (w !== 'cake') out.push(['couple', '축배 한마디 · 한 분 한 문장쯤', 'write', null, NOTE_TOAST]);   // [TOAST_SAY] 글칸은 음료 줄 «뒤»에 — 음료 줄 번호(p:toast:0 · 두 분이 누른 «보냈어요»)가 그대로 남는다
        return out;   // [CAKE_TOAST_SPLIT] 케이크 준비는 케이크 순간으로
      }
    }
    return [];
  }
  /* [PREP_DUE · P12] 마감 말 한 곳 — 날짜를 알면 «9월 18일까지(예식 7일 전)» · 모르면 «예식 7일 전까지» ·
     당일 가져오기 · 마감 없음은 그 항목의 한 줄. 빌더 ③ · ④ · 마이페이지가 이 함수만 쓴다. */
  function dueWord(q, wed) {
    if (q.due == null) return q.note || '';
    if (q.due === 0) return '당일 가져오기';
    var m = String(wed || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return '예식 ' + q.due + '일 전까지';
    var x = new Date(+m[1], +m[2] - 1, +m[3] - q.due); return (x.getMonth() + 1) + '월 ' + x.getDate() + '일까지(예식 ' + q.due + '일 전)';
  }
  /* ★[STUDIO_PREP 2026-09-25 사장님 결정 · 코워크 회신3 P11] 케이크 · 부모님께 드릴 꽃은 스튜디오가 준비한다.
     두 분 준비 목록에 넣지 않고 «저희가 준비해요» 한 줄로 말한다. ★계약서 ⑥ · 홈페이지 «Included»에는 아직 없다(문구는 사장님 결정). */
  /* ★[GOODS_CHOICE] 위 STUDIO_PREP(«둘 다 스튜디오 · 포함»)은 버렸다 — 사장님 9/25 밤 «케이크 꽃은 별도로 돈 받아야지 · 고르게 해».
     되살리지 말 것: «저희가 준비해요 · 케이크 · 부모님께 드릴 꽃»은 값에 든 것처럼 읽힌다.
     꽃은 인사 방식이 «꽃과 포옹»일 때만(신랑 큰절은 꽃이 없다) · 케이크는 «축배만»이 아닐 때만. */
  var GOODS = [
    { k: 'cake', key: 'cakeBy', what: '케이크', need: function () { return true; } }   // [CAKE_TOAST_SPLIT]
    /* ★[FLOWER_OFF_1013 2026-10-13 사장님 «부모님 인사에서 꽃 주는 건 빼자»] «부모님께 드릴 꽃»(tribute · flowerBy) 줄 금지 — 2026-10-13 사용자 지시로 삭제.
       부모님께 인사는 다가가 인사하고 안아 드리는 것까지(TRIB_ACT) · 저희가 꽃을 준비하지 않는다(계약서 v1.15 별도 비용 줄도 걷음 · CONTRACT_V115).
       키 flowerBy 는 옛 초안 호환으로만 남는다(chipOf · setChip) */
  ];
  /* ★★[FLOWER_OFF_1013] 새 코스의 부모님께 인사 «방식» 글은 여기 하나 — 엔진 값 S.tribute 는 옛 초안 호환 이름 «flower» 그대로(뜻은 인사와 포옹).
     옛 코스(ritual-data TRIBUTE.modes · 녹음된 옛 어조 문안)는 그대로다 — 옛 예식의 소리가 바뀌지 않게.
     ritual-cue(큐 이름 · 현장 지문) · 빌더(요약 · 연출 줄) · AI 상담이 이것을 읽는다. «꽃을 건네고» · «꽃 전달» 되살리지 말 것 */
  var TRIB_ACT = { d: '인사와 포옹', how: '부모님께 다가가 인사하고 안아 드려요',
    cue: '양가 부모님은 단상에서 가장 가까운 정면 열에 앉으신 채로 → 나레이션 흐르는 동안 → 두 분이 다가가 인사 · 포옹' };
  var GOODS_COST = '별도 비용이에요';   // [GOODS_STUDIO] 식순은 상담을 다 마친 뒤 짓는다 — «상담 때 안내» 금지(2026-10-06 사장님 «식순을 준비하는 단계는 이미 상담을 전부 진행한 후야»)
  var BOUQUET = ['기본 조화 부케', '생화를 원하시면 별도 비용이에요'];   // [GOODS_STUDIO] 부케는 순간에 매이지 않는다 · «저희가 준비해요»에 늘 한 줄
  var BOUQUET_LINE = BOUQUET[0] + '는 저희가 준비해요 · ' + BOUQUET[1];
  function goodsOf(S, only) {
    return GOODS.filter(function (g) { return (!only || g.k === only) && onOf(S, g.k) && g.need(S || {}); })
      .map(function (g) { return { k: g.k, key: g.key, what: g.what, by: chipOf(g.key, S) }; });
  }
  function goodsPrep() { return []; }   // [GOODS_STUDIO] 두 분이 챙길 케이크 · 꽃은 없다(늘 저희가 준비)
  function studioOf(k, S) { return goodsOf(S, k).filter(function (g) { return g.by === 'studio'; }).map(function (g) { return g.what; }); }
  var PREP_CAT = { write: '쓸 글', send: '보낼 것', bring: '챙길 것', ask: '부탁드릴 것' };

  /* ── 알림 셋(명세 3-6) — 한 번에 하나 · 하나라도 담은 뒤에만 · 위에서부터 먼저 걸리는 것 ──
     ★규칙은 여기 한 곳이다([THIN_WARN] 과 같은 원칙). 빌더도 엔진(meta.warn)도 이 함수를 부른다.
     ★옛 코스의 warnOf(마음 자리 · 선언 · 하객 맞이)는 새 코스에서 쓰지 않는다 — 빈 채로 열면 셋이 한꺼번에 뜬다. */
  /* ★[HEAVY_0925] 앉아 듣기 = 덕담 · 서약 · 부모님께 인사 · 편지 · 축사 판의 준비한 순서. 인사를 «말없이»로 하면 앉아 듣는 순간이 아니다
       (알림 ① 뒤쪽 판이 바로 그걸 권한다 — 권한 대로 했는데 알림이 안 사라지면 거짓말이 된다). */
  var HEAVY = { bless: 1, vow: 1, tribute: 1, letter: 1 };
  function heavy(k, S) {
    if (k === 'free') return FREE_KIND[chipOf('free', S)] === 'speech';
    return !!HEAVY[k] && !(k === 'tribute' && chipOf('tribute', S) === 'none');
  }
  var NOTICE = {
    heavy: '앉아서 듣는 순간이 셋 이어져요. 반지나 선언을 담으면 중간에 숨 돌릴 틈이 생겨요. 반지는 끼고 오셔도 할 수 있어요.',   /* [DETAIL_0925 A2] «남겨 두면» → «담으면» */
    /* ★twice(«부모님께 드리는 말이 두 번 · 한마디씩으로») 금지 — 2026-10-06 사용자 지시로 «한마디씩» 판을 걷어 함께 삭제 [TRIB_ONE_SAY] */
    /* ★«끝이 조용한 편이에요 · 축배를 담으면» 알림(NOTICE.toast · 축배 담기 단추) 금지 — 2026-10-13 사용자 지시로 삭제 [TOAST_LAST_1013]
         축배는 닫는 인사 뒤의 고르는 순간이 됐고(예시는 «기록» 한 곳) · 닫는 인사가 9/26 부터 «인사!» 구호와 박수로 끝나 끝이 조용하지 않다(CLOSE_BOW) */
    /* [NOTICE_0925 코워크 4-7] 뒤쪽 사슬(인사 · 축사 · 편지) — 앞쪽(덕담 · 서약)은 위 heavy 그대로 · [BLESS_AFTER_DECLARE 10/12] 앞쪽은 이제 «서약 → 덕담» · 덕담으로 시작하면 뒤쪽 */
    heavyBack: '앉아서 듣는 순간이 셋 이어져요. 부모님께 인사를 «말없이»로 하면 중간에 숨 돌릴 틈이 생겨요.',
    /* ★[HEART_ORDER_1012 2026-10-12] 덕담 → 축사 → 편지(인사 없음)는 반지 · 선언도 «말 없이»도 못 푼다 — 그 사이 빈 자리는 축가 하나 */
    heavyMid: '앉아서 듣는 순간이 셋 이어져요. 축가를 담으면 중간에 숨 돌릴 틈이 생겨요.',
    /* ★«감사문 · 감사 인사 겹침» 알림(thanksTwice) 금지 — 2026-11-22 사용자 지시로 삭제 [THANKS_SWAP_1122] · 감사 인사 ↔ 감사문은 이제 둘 중 하나라 함께 담길 수 없다 */
    /* [NOTICE_0925 코워크 4-1] 알림 ④ — 맨 뒤 차례. N 은 내림(«약 N분»은 그보다 줄지 않는다는 뜻) */
    /* ★[RANGE_40 2026-09-26] 테이블 인사가 없어졌다([NO_TABLE_ROUND]) — 줄이는 차례는 자유 사진 → 숨 고르기 → 뒤에 고른 구도 */
    /* ★[TABLE_GREET_1008] 테이블 인사가 본식 끝(사진 앞)에 돌아왔다 — 본식 합에 들어 단체 사진이 그만큼 준다. 사장님 «그대로 두고 알림» — 이 알림 ④가 그 일을 한다 */
    short: function (n) { if (n <= 0) return '본식이 길어 단체 사진 시간이 모자라요. 순간을 하나 덜면 여유가 생겨요.';   /* [PHOTO_FLOOR0] «약 0분으로 줄어요» 대신 */
      return '천천히 진행되면 단체 사진이 약 ' + n + '분으로 줄어요. 전체 사진은 그대로 두고, 가족 구도는 앞쪽부터 담아요. 순간을 하나 덜면 여유가 생겨요.'; }
  };
  var SHORT_MIN = 16;   // [RANGE_40] 단체 사진이 이보다 짧아질 수 있으면(늦어진 날) 알림 ④ — 전체 사진 8 + 가족 구도 둘 6 + 두 분 숨 고르기 2
  /* ★[PHOTO_THANKS 2026-09-26] 감사 인사 1분은 이 문턱에 아직 안 넣었다 — 넣으면(17) 예시 «가족»(늦어진 날 16분)에 알림 ④가 새로 뜬다.
       고객 화면이 바뀌는 설계라 코워크 결정 대기(구현 보고 코드 제안). 엔진 · 마이페이지 구도 셈에는 1분이 들어가 있다. */
  /* ★[NOTICE_QUEUE 코워크 추가 점검 P2-1 2026-09-26] 걸리는 알림을 «차례대로 모두» 센다 — 앞의 것을 «괜찮아요»로 닫으면 다음 것이 뜬다.
     종전엔 첫 알림 하나만 돌려서, 앞의 것을 닫으면 뒤에 걸린 알림(④ 단체 사진 부족 포함)까지 함께 사라졌다.
     엔진(meta.warn)은 종전대로 맨 앞 하나만 본다(noticeOf). */
  function _heavyRun(S) {
    var run = [], best = [];
    bodySeq(S).forEach(function (k) { if (heavy(k, S)) { run.push(k); if (run.length > best.length) best = run.slice(); } else run = []; });
    return best;
  }
  function noticeList(S) {
    if (!picked(S).length) return [];
    var L = [], best = _heavyRun(S);
    /* ★[BLESS_AFTER_DECLARE 2026-10-12] 덕담이 성혼 선언 바로 뒤로 가서 앞쪽 사슬은 «서약으로 시작»(서약 → 덕담 · 반지 · 선언이 그 사이)뿐이다.
         덕담으로 시작하는 사슬(덕담 → 인사 → 축사 · 편지)은 뒤쪽 — 반지 · 선언은 덕담 앞이라 풀지 못하고 «인사를 말 없이»가 푼다 */
    /* [HEART_ORDER_1012] 인사가 마음의 순간 끝으로 가서 사슬에 인사가 있으면 그 사슬의 끝이 인사다 → «말 없이»가 푼다 · 인사가 없으면(덕담 → 축사 → 편지) 축가 자리 */
    if (best.length >= 3) L.push(best[0] === 'vow' ? NOTICE.heavy : best.indexOf('tribute') > -1 ? NOTICE.heavyBack : NOTICE.heavyMid);
    /* ★[TRIB_ONE_SAY 2026-10-06] «부모님께 드리는 말이 두 번» 알림 걷음 — 말로 인사 + 편지 «각자 부모님께»는 서로의 부모님께(crossTribute)라 겹치지 않는다 */
    /* [TOAST_LAST_1013] «끝이 조용한 편» 알림(QUIET_END_CLOSE)은 걷었다 — 위 NOTICE 주석 */
    var pa = span(S).pa;   // [DETAIL_0925 A2] 띠의 «단체 사진» 아래 값과 같은 반올림
    if (pa < SHORT_MIN) L.push(NOTICE.short(pa));
    return L;
  }
  function noticeOf(S) { return noticeList(S)[0] || ''; }
  /* ★[DETAIL_0925 A2] 알림 한 덩어리 — 글 · 풀어 주는 단추 · 닫기.
     key 는 «같은 상황»을 가린다(괜찮아요로 닫은 알림은 같은 상황에선 다시 안 뜬다 · 상황이 바뀌면 다시 뜬다).
     ④(사진 시간 부족)는 닫지 않는다. 단추 act = [키, 값] — 빌더가 그대로 적용한다(on:키 는 담기).
     ★[NOTE_ACT_MATCH 코워크 추가 점검 P2-5] 단추는 글과 «같은 판정»으로 고른다 — 앞쪽 사슬(덕담 · 서약으로 시작)은 «반지나 선언»,
       뒤쪽 사슬은 «인사를 «말없이»로». 종전엔 글은 앞쪽인데 사슬에 인사가 있다고 «말 없이» 단추를 달아 글과 단추가 다른 말을 했다.
     shut(선택): 닫은 key 모음 — 닫힌 것은 건너뛰고 다음 알림을 준다(P2-1). */
  function _noticeOne(msg, S) {
    var n = { msg: msg, acts: [], close: true, key: '' };
    if (msg === NOTICE.heavy || msg === NOTICE.heavyBack || msg === NOTICE.heavyMid) {
      /* [HEART_ORDER_1012] 뒤쪽 사슬은 인사로 끝난다 — 이름 셋은 인사까지(앞 셋을 부르면 인사 없이 «인사를 말 없이로»를 말하게 된다) */
      var run = _heavyRun(S), ti = run.indexOf('tribute'), three = (msg === NOTICE.heavyBack && ti > 1) ? run.slice(ti - 2, ti + 1) : run.slice(0, 3);
      n.msg = three.map(function (k) { return CARDS[k].n; }).join(' → ') + ' · 말로 듣는 순서가 셋 이어져요. ' + (msg === NOTICE.heavyBack ? '부모님께 인사를 «말없이»로 하면 중간에 숨 돌릴 틈이 생겨요.' : msg === NOTICE.heavyMid ? '축가를 담으면 중간에 숨 돌릴 틈이 생겨요.' : '반지나 선언을 담으면 중간에 숨 돌릴 틈이 생겨요. 반지는 끼고 오셔도 할 수 있어요.');
      if (msg === NOTICE.heavyBack) n.acts.push(['인사를 «말없이»로', 'tribute', 'none']);
      else if (msg === NOTICE.heavyMid) n.acts.push(['축가 담기', 'on', 'song']);   // 축가를 담았으면 이 사슬은 생기지 않는다(축가가 축사와 편지 사이)
      else { if (!onOf(S, 'ring')) n.acts.push(['반지 교환 담기', 'on', 'ring']); if (!onOf(S, 'declare')) n.acts.push(['성혼 선언 담기', 'on', 'declare']); }
      n.key = 'heavy:' + three.join(',');
    } else { n.close = false; n.key = 'short'; }   // [TOAST_LAST_1013] 축배 알림 갈래는 걷었다
    return n;
  }
  function noticeFull(S, shut) {
    var L = noticeList(S);
    for (var i = 0; i < L.length; i++) { var n = _noticeOne(L[i], S); if (!shut || !shut[n.key] || !n.close) return n; }
    return null;
  }

  /* ── 자리 문구(명세 3-3) ── */
  function slotText(k, S) {
    if (k === 'prevideo') return '예식 시작 시각 · 맨 처음';   // [OPEN_WORDS_1013] 화촉을 담으면 «입장 바로 앞»이 아니다   // [CEREMONY_AT_VIDEO]   // [ONEMIN_FIRST 2026-10-05] 1분 전 공지 → 식전 영상 → 입장
    if (PRE[k]) return '하객이 앉는 동안 · 본식 앞';
    var order = bodyOrder();   // [END_FLOW_1030] 테이블 인사 · 축배도 같은 줄(닫는 인사 앞)
    var i = order.indexOf(k), p = null, n = null, x;
    for (x = i - 1; x >= 0; x--) if (onOf(S, order[x])) { p = order[x]; break; }
    for (x = i + 1; x < order.length; x++) if (onOf(S, order[x]) || order[x] === '_close') { n = order[x]; break; }
    if (onOf(S, k) || k === '_close') { var seq = bodySeq(S); return (seq.indexOf(k) + 1) + '번째 · ' + (p ? CARDS[p].n + ' 다음' : '맨 처음'); }
    if (p && n) return '담으면 ' + CARDS[p].n + ' 다음, ' + CARDS[n].n + ' 앞에 들어가요';
    if (n) return '담으면 맨 처음, ' + CARDS[n].n + ' 앞에 들어가요';
    return p ? '담으면 ' + CARDS[p].n + ' 다음에 들어가요' : '';
  }

  /* ── 시작점 줄(명세 3-4) — 예시에서 시작했으면 무엇이 달라졌나 ── */
  function originOf(S) {
    if (!picked(S).length) return '아직 담은 순간이 없어요. 입장 · 맞절 · 닫는 인사는 늘 있어요.';   // [MATJEOL_SPLIT_1013]   // [WHY_NEIGHBOR 2-7] [PREVIDEO_PICK] 식전 영상은 이제 담는 순간
    var ex = exampleOf(S.pickFrom);
    if (!ex) return '직접 고르셨어요.';
    var base = {}, bits = [], diff = 0;
    ex.on.forEach(function (x) { base[x] = 1; });
    PICKABLE.forEach(function (x) {
      if (onOf(S, x) && !base[x]) bits.push('+ ' + CARDS[x].sn);
      if (base[x] && !onOf(S, x)) bits.push('− ' + CARDS[x].sn);
    });
    var T = applyExample({}, ex.k);
    ['declare', 'tribute', 'letter', 'free', 'freeLen', 'midLen'].forEach(function (c) {   // [CAKE_TOAST_SPLIT] 케이크 · 축배는 담은 칸이라 «+ · −»가 센다
      var home = c === 'freeLen' ? 'free' : c === 'midLen' ? 'midvid' : c;   // [SPEECH_SONG_1115]
      if (onOf(S, home) && chipOf(c, S) !== chipOf(c, T)) diff++;
    });
    if (diff) bits.push('바꾼 것 ' + diff);   // [LISTEN_PAGE 코워크 4-2] 고객 화면에 «판»을 두지 않는다
    return bits.length ? ('‹' + ex.nm + '› 예시에서 시작 · ' + bits.join(' · ')) : ('‹' + ex.nm + '› 예시 그대로');
  }
  function sameAsExample(S, k) {
    var ex = exampleOf(k); if (!ex || S.pickFrom !== k) return false;
    var a = picked(S).slice().sort().join(','), b = ex.on.slice().sort().join(',');
    return a === b;
  }

  /* ── 새 나레이션 문안(명세 7장 · 초안 · 말맛과 실청은 사장님) ──
     ★녹음 전이라 콘솔은 «문안 카드»로 지나간다(noClip). 슬러그는 엔진 FILES 맨 끝(89~99)에 붙었다.
     ★[NO_ANSWER_CLAIM] 박수 판의 둘째 줄은 «박수가 나왔다»를 전제하지 않는다 — 녹음은 현장에 반응하지 못한다. */
  var NAR = {
    /* ★★[NAR_1006 2026-10-07 코워크 회신 · 사장님 확인 · 진희 다시 녹음] 128~130 글을 바꿨다(영상 내용 · 사연을 짐작하지 않는 말) — 녹음과 같은 글.
    ★★[PV_EX_NAR 2026-10-07 사장님 녹음(진희)] 식전 영상 소개 스튜디오 나레이션 예시 2~4 — 예시 1 은 prevideoIn(90 클립) 그대로.
       [0]=다정하게 · [1]=잔잔하게 · [2]=격식 있게(이름은 pvExNames · [REVIEW24_1019] 종전 유쾌하게 · 감사하게는 두 분 목소리 판 PV_EX 에만) · 녹음은 바꿀 수 없어 어느 예식에나 맞는 말로 · 녹음 클립 128~130. 글을 고치면 다시 녹음 — 손대지 말 것 */
    pvEx: ["오늘의 두 주인공을 만나 뵙기 전에 먼저 영상으로 함께하겠습니다." /* [REVIEW28_1023 검토 152] 128 = NN «식중영상» 첫 문장(띄어쓰기만) */, "한 장면씩 여러분의 마음에도 남겨 보시길 바랍니다. 영상 함께 감상하시겠습니다.", "예식에 앞서 두 사람이 준비한 영상을 함께 보겠습니다." /* ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · MIDV_1114 v130n 새 녹음] 130 옛 글 «하객 여러분께서는 스크린에 주목해 …»(sypo0202 · 두 문장) */],   // [NAR_ENGINE_1014] 원고 4판(130) · ★[REVIEW24_1019 검토 132] 129 = 자료 T2 101~103 · 130 = 자료 G2 121 대안 2(옛 «예고편» · «고마움을 전합니다»는 영상 내용을 짐작하는 말 · 녹음 전 · 되살리지 말 것)   // [PV_REC_KEEP_1019 검토 137 덧] 137-2(두 문장 차례 바꾸기)는 걷었다 — #1307 로 지금 글 그대로 녹음이 들어왔고 이득이 작다 · 되살리지 말 것
    /* ★[REVIEW24_1019 검토 132] 스튜디오 «소개 멘트» 칩 이름 — 두 분 목소리 판(order-preview PV_EX · 예고편 · 고맙다는 인사)과 글이 갈라져 이름을 따로 둔다 · 0 = 90(PV_EX[0] 과 같은 «담백하게») */
    pvExNames: ['담백하게', '다정하게', '잔잔하게'],   // ★[B2_GEUL_01 2026-11-06 BATCH2 d-01] 예시 4(130 «하객 여러분께서는 스크린에 주목해 주시기 바랍니다» · 하객 시선 명령)는 고르는 목록에서 뺐다 — 저장된 그 선택은 기본(90 «두 사람의 이야기를 함께 만나보시겠습니다.»)으로(ritual-cue norm) · 글 · 녹음(pvEx[2] · 130)은 그대로 · 칩 되살리지 말 것
    /* ★★[NAR_1006 2026-10-07 코워크 지시 · 사장님 확인 · 진희 다시 녹음] 115 · 116 · 117 · 119 · 120 · 123 · 125 · 126 글을 바꿨다(118 · 121 · 122 · 124 는 그대로) — 녹음과 같은 글.
    ★★[GUEST_EX_NAR 2026-10-06 사장님 녹음(진희)] 하객 맞이 스튜디오 나레이션 예시 2~4 — 예시 1 은 GUEST[i][1](01~04 클립) 그대로.
       [0]=다정하게 · [1]=유쾌하게 · [2]=격식 있게 · 줄 차례 = 입장 때 · 10분 전 · 5분 전 · 1분 전.
       ★1분 전 줄은 «곧 문이 열리고»로 시작하지 않아 화촉 · 식전 영상이 먼저인 날에도 맞다(89 판이 따로 필요 없다) · AI 고지(«오늘 모든 안내는 신랑 신부가 … 목소리로 진행됩니다» · [SOURCE_FIRST_1016] 자료 G4 글)를 품는다. ★[SOURCE_BEST_1015 라운드 5] 넷 다 자료 G4 표 1 · 2 글로 다시 짰다(1분 전 = 곧 시작 · 알림 한 마디 · 휴대폰 · 사진 허락은 10분 전).
       녹음 클립 115~126(ritual-cue FILES 끝). 글을 고치면 다시 녹음해야 한다 — 손대지 말 것.
       ★★[NAR_ENGINE_1014 2026-10-14 사장님 «전부 추천대로 … 개편해»] 3단계 원고를 옮겼다 — 기립 말(입장 때 서실 것 없다는 말) 걷기(W3 · W12 · 89 · 04 와 같은 꼴) ·
         1분 전의 «양가를 대신한 감사»는 넣지 않는다(라운드 1 결정 · 개식 선언 몫) · 10분 · 5분 줄 · 126 끝 «이제, 두 사람을 기다리겠습니다»(5판 · ★라운드 5 SOURCE_BEST_1015 에서 G4 표 글로 다시 짜며 걷었다).
         소리는 받은 녹음 + 옛 통녹음에서 쉼으로 잘라 낸 문장(창고 대장 cut · 원고 7장 5) — 다시 받으면 sent-lib --patch 로 덮는다. 기립 말 되살리지 말 것 */
    guestEx: [   // ★[GUEST_TRIM_1019 검토 142 · 사장님 18:56 «(둘러보시라는) 멘트는 조금 과하다 · 절제하면서 센스 있게»] 01 둘째 «둘러보셔도 좋습니다»(하객이 할 일을 정해 주는 말 · G4 24~30) 걷고 «다시 알림» 한 문장(G4 40~48 · T2 · U1) · 02 셋째 «지켜보실 자리» 걷어 받은 녹음 글로(1분 전 착석이 맡는다) · 유쾌만 «못다 한 인사는 지금이 기회입니다»(10/10 사장님) · 되살리지 말 것 ·   // ★[GUEST_FLESH_1019 검토 138-1] 01 · 02 · 03 에 살을 붙였다(첫 문장은 녹음 글 그대로 · 기본과 같은 꼴을 말결만) ·   // ★[NAR_1007 2026-10-07 코워크 회신 · 사장님 확인] 다정하게 · 유쾌하게 여덟 줄 합쇼체(AI 글 EX_TEXT_1007 과 같은 글) · 115~122 다시 녹음(진희)
      [
      '귀한 걸음 해 주신 여러분, 고맙습니다! 오늘 모든 안내는 신랑 신부가 정성껏 고른 목소리로 진행됩니다. 예식이 시작될 때까지 편안히 기다려 주세요.',   /* ★[FINAL_APPLY_1115 대표님 FINAL2 11/14 · 안내 = 문정] 115 «고맙습니다!» · 셋째 문장 더함 · 116 «될 텐데요» → «됩니다» · 118 · 122 · 126 · 89 «바꿔 주세요» · 119 · 123 «진행돼요» + 셋째 문장 · 120 «사진으로» 뺌 */
      '잠시 후 아름다운 두 사람의 시작을 함께하게 됩니다. 오늘 하루의 자연스러운 모습을, 곁에서 마음껏 사진으로 담아 주세요.',
      '기다리시던 시작 오 분 전입니다.',
      '곧 신랑 신부의 결혼식이 시작됩니다. 하객 여러분께서는 자리에 편안히 앉아 주시고, 휴대폰은 무음으로 바꿔 주세요.'   /* [REVIEW28_1023 검토 152] 118 = T2 15 ~ 17 둘째 · 셋째 문장(이름 ①) */],
      [
      '귀한 걸음 해 주신 여러분, 고맙습니다! 오늘 모든 안내는 신랑 신부가 미리 준비한 목소리로 진행돼요. 예식이 시작될 때까지 편안히 기다려 주세요.',   /* ★[WEEKDAY_SAFE_1030 GPT 점검 1 · 사장님 «추천대로»] «바쁜 주말»은 평일 예식에 틀린 말 — 첫 문장을 다정하게 판(115) 첫 문장 소리로 빌려 온다(같은 진희 · 새 녹음 없음) */
      /* ★★[YUKWAE_MODERN_1024 · QUALITY_REVIEW_1024 사장님 2026-10-24 01:21 · 01:34 «자료에 있다고 무조건 붙이지 말고 좋은 글인지 검토해야지 · 유쾌는 너무 올드해»] 실제 자료에 있어도 옛 사회자 말투(«~하시길 바랍니다 · 간혹 ~ 하는데 · 너무나도 좋을 것 같습니다 · 사랑의 이름으로») · 청첩장 상투구는 고르지 않는다 · «유쾌하게» 칩 = 지금필름 «센스 미쳤다는 결혼식 하객 안내영상»(2025) 결 — 120 = T2 «잠시 후 예식이 시작됩니다» 시점만 · 122 = T2 + «핸드폰은 무음으로 부탁드려요»(영상 말 그대로) */ '십 분 뒤 예식이 시작됩니다. 오늘은 자연스러운 모습을 사진으로 남기니, 여러분도 곁에서 마음껏 담아 주세요.',
      '드디어 시작 오 분 전입니다.',   // [GUEST_FLESH_1019] 제안 «입장 신호를 기다리고 있습니다»는 자 W5(짐작 «기다리고 있습니다»)라 다른 판과 같은 서술어로
      '잠시 후 예식이 시작됩니다. 자리에 앉아 주시고, 휴대폰은 무음으로 바꿔 주세요.'   /* [REVIEW28_1023 검토 152] 122 = G4 표 2 «유쾌» 원문 «곧바로» 되돌림 + P 97 + G4 둘째 문장 */],
      [
      '참석해 주신 하객 여러분, 고맙습니다. 오늘 모든 안내는 신랑 신부가 미리 준비한 목소리로 진행돼요. 예식이 시작될 때까지 편안히 기다려 주세요.',
      '잠시 후 신랑 신부의 예식이 시작될 예정입니다. 오늘은 자연스러운 모습을 사진으로 남기니, 하객 여러분께서도 마음껏 담아 주시길 바랍니다.',
      '본식 시작 오 분 전입니다.',   /* ★[REVIEW26_1023 검토 150-1 6)] 둘째 문장(현장 단정 · B7 243 과 겹침) 뺌 */
      '잠시 후 신랑 신부의 결혼식이 시작될 예정입니다. 하객 여러분께서는 마련된 좌석에 앉아 주시고, 원활한 진행을 위해 휴대폰은 무음으로 바꿔 주세요.'   /* [REVIEW28_1023 검토 152] 126 = U1 «예식 10분 전 개식 예고» 둘째 · 셋째 문장(이름 ① · 띄어쓰기) */]
    ],
    guest4Pre: '다시 한번 말씀드립니다. 잠시 후 예식이 시작됩니다. 자리에 앉아 주시고, 휴대폰은 무음으로 바꿔 주세요.'   /* [REVIEW28_1023 검토 152] 89 = 04 와 같은 글(T2 22 · 23) */,
    prevideoOut: '두 사람의 진심이 여러분께 잘 전해졌기를 바랍니다.',   /* ★[PV_OUT_1019 검토 132] 식전 영상이 끝나면(디렉터 GO) 받는 한 줄 — 자료 RR 115 첫 문장 그대로 · 박수 청은 넣지 않는다(T2 105 · 개식 · 입장과 5분 안 셋 · CLAP_FEW) · 누가 만들었는지 말하지 않는다 · [PV_REC_KEEP_1019 검토 137 덧] 137-1(«믿습니다»)은 걷었다 — 139-1 이음말(263)이 261 과 화촉 여는 말 사이에 들어가 «생각» 두 번이 약 9초 · 한 문장 떨어졌다 · #1307 녹음 글 그대로 · 되살리지 말 것 */
    prevideoIn: '두 사람의 이야기를 함께 만나보시겠습니다.',   /* ★[SOURCE_FIRST_1016] 자료 WW28 감둥 실사용 그대로 · [REVIEW13_1018 검토 119 · 113] 종전 G2 121 대안 2 «본식에 앞서, …»는 개식 선언(«…시작하겠습니다!») 바로 뒤라 어긋났다 */   // ★[NAR_1006 2026-10-07 코워크 회신 · 사장님 확인] 종전 «두 분이 준비한 영상을 함께 보시겠습니다.» — «준비한»이 바로 앞 1분 전 고지(«미리 준비한 안내 음성»)와 겹쳤다 · 90 다시 녹음(진희)
    candleIn: {
      /* [REVIEW28_1023 검토 152] 91 셋째 문장 = WW5(f_olry 실사용) «양가 어머님께서 화촉에 불을 밝히실 때, …» 한 문장 그대로 — 옛 «아름다운 양가 어머님께서 화촉을 밝혀 주시겠습니다»는 II 원문 앞 절을 잘라 낸 글 */
      mothers: '이제 양가 어머님께서 두 사람의 행복한 앞날을 기원하며 축복의 불을 밝혀 주시겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.',   /* ★[SOURCE_FIRST_1016] 자료 FF 1-2 첫 두 문장 · T 68 */
      parents: '두 사람에게 삶의 첫 기둥이신 분들이, 오늘은 먼저 앞에 서십니다. 양가 부모님께서, 두 사람이 걸어갈 길을 밝혀 주시겠습니다. 단상 위로 올라와 주십시오. 준비된 초에 함께 불을 붙여 주십시오.',   /* ★[SOURCE_FIRST_1016] 자료 T 51 · T 68 */
      fathers: '두 사람에게 삶의 첫 기둥이 되어주신 양가 아버님께서 앞날을 환하게 밝히는 촛불을 밝혀주실 예정입니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.',   // ★명세 7장에 없는 판 — 4장 표의 «아버님 두 분»을 위해 같은 틀로 썼다(말맛은 사장님)
      others: '먼저 두 분께서 양가를 대표해서 화촉의 불을 밝히시겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.'
    },
    /* ★[CANDLE_FF_1014] 부모님 판 셋(어머님 · 부모님 · 아버님)은 원고 4판 앞 문장(사장님 아침 확인 4 «추천대로» · 자료 FF 1 ① 보편적 기억 · ② 반전 한 문장 · 혼주 입장을 뺀 자리를 메운다 PARENTS_ENTRY_OFF) · 다른 두 분 판(others)은 그대로(참이 아닐 수 있다) */
    candleOut: '두 가정의 따뜻한 마음이 하나의 불꽃이 되었습니다.',   /* ★[SOURCE_FIRST_1016] 자료 T1 글자 그대로(140 과 같은 글) */   // ★[CLAP_FEW 2026-09-26 사장님] 박수는 청하지 않는다 · ★[SOURCE_BEST_1015 라운드 5] 자료 G2 6 표 7 추천 1 그대로(옛 «두 집의 불이 밝혀졌습니다»는 자료에 없는 우리 글)
    /* ★★[OPEN_DECL_1014 2026-10-14 사장님 «자료집 멘트를 식순에 녹이는 게 가장 중요 · 완성도 높게»] 개식 선언(137 · 우성) — 원고 3판 + 라운드 1 결정.
         자료 BB 개식사 아홉이 모두 «…예식을 시작하겠습니다»로 시작을 알리고 · «모든 분이 증인»은 BB 다섯 · S · U1 · 감사는 개식사 몫(U1 · Q · G · S · D · T4 · 1분 전 예고엔 착석 · 휴대폰만).
         자리 = 예식 시작 시각(1분 전 · 사진 부탁 뒤) → 식전 영상 · 화촉 · 입장 앞 · 새 코스에 늘(고르는 칸 없음) · 본식 앞(하객 맞이 묶음)이라 본식 시간에 들지 않는다 */
    open: '오늘 두 사람을 축복해 주시기 위하여 먼 걸음 해 주신 하객분들께 양가를 대표하여 감사의 말씀을 드립니다. 오늘 예식은 하객 여러분께서 증인이 되어 주시는, 주례 없는 결혼식으로 진행됩니다. 지금부터 신랑과 신부의 예식을 여러분의 박수로 시작하겠습니다!',   /* ★[SOURCE_FIRST_1016] 자료 글자 그대로 — ★[REVIEW28_1023 검토 152] 출처 바로잡음: OO 25 ~ 26 · II 16 · BB 1 ⑧(옛 주석 «BB 12 · 9 · 3»은 틀림 · 글 그대로) */   // ★[OPEN_WITNESS_R6_1016 라운드 6 · SOURCE_ALL_1016] 꼬리도 자료 BB 9 글자 «하객 한 분 한 분이 결혼식의 증인»(+«이») — 영상 · 화촉을 뺀 날 손 GO 입장 E «어른의 약속을»과 «약속» 두 번 · 3초 뒤 «두 사람» 되풀이를 함께 풂   // ★[OPEN_WITNESS_1015 라운드 5] 자료 BB 93 단어 바꿈 «하객 한 분 한 분이» — «이 자리에 계신 모든 분이»가 3초 뒤 화촉 여는 말 «…계셨던 분들이»와 같은 꼴(식전 영상을 뺀 날) · 입장 B «여기 계신 모든 분»과도 겹쳤다   // ★[OPEN_TODAY_1015 라운드 4] «오늘은» 금지 — 식전 영상을 뺀 날 3초 뒤 화촉 여는 말 «늘 … 오늘은 먼저 앞에 서십니다»(91 · 92 · 93 · «늘 → 오늘은»이 그 줄의 축)와 사슬로 붙어 같은 목소리로 «오늘은» 두 번(narr-words 사슬 이음 CHAIN_ECHO_1015) · 증인 정형구는 «오늘» 없이(자료 BB ④ · S · U1) · 녹음 대기라 글만   // ★[OPEN_NO_SHOUT 검토 187 · 사장님 12:28 «추천대로»] 끝 문장 «박수와 함성으로» → «박수로»(자료 BB 3 에서 «와 함성»만 뺌 · 차분한 저녁 · 촛불 무드에서 «함성»이 해야 하는 반응처럼 들림) · 뒤 박수 쉼 그대로 · 입장 «설레게»(07 «큰 박수와 함성»)는 고객이 고르는 활기찬 판이라 그대로
    /* ★★[CANDLE_CALL_1014] 화촉 인사 부르기(138 두 분 · 139 네 분) — 맺는 말에 이어 사슬 · 자료 여섯(G «양가 어머님 맞절.» · T3 · T4 · U1 · S · Q)이 인사를 불러 준다 ·
         CANDLE_BOW_1012 «두 분이면 서로 한 번 · 하객께 한 번 · 네 분이면 하객께 한 번» · 10/10 지적 6-1(자리로)을 이 줄에 합쳤다(원고 3판 · 4판) */
    /* ★★[SOURCE_FIRST_1016 · CANDLE_CALL_SRC_1016] 인사는 실전 구호 그대로 — G 5 «양가 어머님 맞절.» · S 3 «양가 부모님 하객분들께 인사!» · G2 6 추천 1 «불을 밝혀 주신 두 분은, …» ·
         서는 분 이름만 판마다(어머님 · 아버님 · 다른 두 분 «두 분,» · 네 분) · 구호 뒤 4초는 조립기가 넣는다(build-typecast-import [CANDLE_CALL_HOLD_1016] · 맞절 · 인사 시간) */
    /* [REVIEW28_1023 검토 152] 138 · 146 · 147 셋째 문장 = U1 79 «(인사 후) 이제 양가 부모님께서는 자리에 착석해주시기 바랍니다»(OO 96 같은 글 · 서는 분 «두 분께서는» ① · 띄어쓰기) — 옛 «불을 밝혀 주신 두 분은, 이제 자리로 돌아가 …»(G2 AI 글) */
    /* ★[LISTEN_FIX_1031 검토 176 사장님 실청] 부르는 말 뒤 쉼 «양가 어머님, 맞절.» · «양가 아버님, 맞절.»(둘 같게) · 120 «셔터» 올드 → «곁에서 마음껏 사진으로 담아»(116 꼴) */
    candleBow: { two: '양가 어머님, 맞절. 양가 어머님 하객분들께 인사! 이제 두 분께서는 자리에 착석해 주시기 바랍니다.', fathers: '양가 아버님, 맞절. 양가 아버님 하객분들께 인사! 이제 두 분께서는 자리에 착석해 주시기 바랍니다.', others: '양가 대표 두 분, 맞절. 하객분들께 인사! 이제 두 분께서는 자리에 착석해 주시기 바랍니다.', four: '양가 부모님, 하객분들께 인사! 불을 밝혀 주신 네 분은, 이제 자리로 돌아가 예식을 지켜봐 주십시오.' },   /* ★[REVIEW5_1018 검토 35] «다른 두 분» 구호 첫머리 «두 분,»은 화면 · 나레이션에서 늘 신랑 신부를 부르는 말이라 «양가 대표 두 분,»으로(다른 판 «양가 어머님, 맞절.»과 같은 호칭 + 구호 꼴) · 147 다시 녹음 */
    /* ★[CANDLE_TONE_1014] 말투 묶음(원고 3-3 · 140 맺는 말 대안) — 입장 멘트를 «격식 있게»(C)로 고른 날만 화촉 맺는 말이 따라온다 · 새 고르기 칸 없음(ENTRY_OUT_TONE 과 같은 까닭) */
    candleOutFormal: '두 가정의 따뜻한 마음이 하나의 불꽃이 되었습니다.',   /* ★[SOURCE_FIRST_1016] 자료 T1 그대로 · «따뜻한»을 다시 넣었다(W1 로 빼던 것은 지난 결정) */   // ★[SOURCE_BEST_1015 라운드 5] 자료 T1 에서 «따뜻한»(W1)만 뺐다 · 옛 «양가의 촛불이 모두 켜졌습니다»
    /* ★★[TRIB_NAME_1014] 부모님께 인사 — 이름 줄(141) · 선언 바로 뒤인 날 짝 줄(142)(PAIR_DRAFT_V3 10/10 «추천대로» · 원고 5판 · 38 첫 문장은 순간 이름을 말하지 않는다) ·
         구호(143 · 원고 4판 · 사장님 아침 확인 2 «추천대로» · 자료 S 12 · G 12 · FF 2-1 · O — 꽃이 빠져 «인사»가 이 순간의 동작이 됐다) */
    tributeName: '기쁘면서도 섭섭하고, 대견하면서도 마음 한편이 뭉클하실 부모님께, 신랑 신부가 감사의 마음을 전하겠습니다.',   /* ★[TRIBUTE_GO_1122 대표님 11/22 «E가 좋은 거 같은데»] 한 문장 통째 다시 받기 테이크 5 · «부모님께,» 쉼표(소리도 거기서 쉰다) · scripts/rec141-1122.py */ tributePair: '이제 정식으로 하나가 된 두 사람이 양가 부모님께 감사의 인사를 드리는 시간을 갖겠습니다.',   /* ★[REVIEW30_1023 검토 154] 142 = WW21(sypo0202) 그대로 · 옛 G1 60 «부부가 되어 처음 드리는 인사는, 부모님께 올리겠습니다.» */   /* ★[SOURCE_FIRST_1016] 자료 G1 60(선언 → 부모님 인사 · «유지» 판정 문장) 그대로 · 옛 «부부가 되어 처음으로, 부모님께 갑니다»(PAIR_DRAFT_V3)는 걷힘 */ tributeCall: '신랑 신부, 인사!', tributeCallSay: '그 마음을 담아 신랑 신부, 인사!', tributeHug: '부모님께서는 두 사람을 따뜻하게 안아 주시기 바랍니다.',   /* [REVIEW19_1018 검토 127 보충] «따뜻한 포옹으로»를 뺐다 — 포옹 = 안다(같은 뜻 두 번) · 맺는 말 예시 2 «따뜻한 시간이었습니다»와 겹쳤다 · ★[TRIB_HUG_CALL_1018 검토 124] 인사 구호 뒤 포옹을 청하는 한 줄 — 자료 WW1(«…께서는 일어나셔서 따뜻한 포옹으로 두 사람을 안아주시기 바랍니다.») · f_olry · weddinggdh «포옹도 사회자가 하나씩 안내» · 우리 구호는 한 번 · 양가가 같은 정면 열이라 «양가» · 앉은 채로 안으셔도 맞게 «일어나셔서»는 뺐다(HUG_STAND_1014) · 분위기 판 없이 하나 */   /* ★[TRIB_CALL_SAY_1014 라운드 3] 말로 인사 날 구호(145) — 자료 GG 1 · FF 2-1 · EE 넷 자리 · T4 «마음을 담아 → 구호» 뼈대 · «그 마음»은 두 분이 방금 한 말을 받아 늘 참 · 말 없이 날은 구호만(143) */
    clapAsk: '여러분은 방금 두 사람의 약속을 함께 지켜보셨습니다. 이 약속의 증인이 되어 주신다면, 큰 박수로 답해 주십시오.',
    clapDeclare: '오늘 이 자리에서, 두 사람은 서로의 평생이 되었습니다. 이제 두 사람은 부부입니다.',
    pourMix: '두 분이 각자 고른 와인을 한 잔에 붓습니다. 한 번 어우러진 맛은 다시 나뉘지 않지요.',
    pourFamily: '양가에서 한 병씩 고른 와인을, 이제 한 잔에 모읍니다.',
    /* ★★[NAR_0925 2026-09-25 코워크 회신] 새 줄 — 이름은 부르지 않는다(나레이션은 이름을 모른다 · 사진·식순지·가족 낭독에서 불린다).
       freeIn.*·freeOut : 준비한 순서 판별 넷(FREE_WHAT · 영상 / 무대 / 선물 / 축사) · 맺는 말은 공통
       freeFail     : 영상 · 음원이 재생되지 않을 때 디렉터가 누르는 한 줄(콘솔 · 곧장 다음 순간으로)
       bowGroom     : 신랑 큰절 판(BOW_GROOM) · toastBothPour : 와인을 붓는 날의 toast-both-b(P2 · «잔이 가는 동안»을 뺀 줄) */
    /* ★[FREE_NEUTRAL 2026-09-25 코워크 회신 2-6] 영상 · 무대 · 선물은 두 분이 직접 준비한 날도 있다(두 분의 영상 · 춤 ·
       부모님께 드리는 선물). «두 분을 위해 …» · «두 분께 건넬 …»은 그날 틀린 말이라 «오늘을 위해 …»로 — 누가 준비했든 맞다.
       축사(speech)는 늘 다른 분이 하므로 그대로. 되돌리지 말 것. */
    freeIn: {
      video: '영상 한 편을 함께 보시겠습니다.',   /* [REVIEW20_1018 검토 128] «오늘을 위해 … 준비한 …이 있습니다» 틀을 뺐다 — 뒤 축가 여는 말 «오늘을 위해 틈틈이 준비한 무대»와 같은 틀이 두 번 · 누가 준비했는지 말하지 않는다(FREE_NEUTRAL) */
      stage: '오늘을 위해 준비한 작은 무대가 있습니다. 함께 보시겠습니다.',
      gift: '마음을 담은 선물을 전합니다.',   /* [REVIEW20_1018 검토 128] 위와 같은 까닭 · 제안 «… 전하는 시간입니다»는 바로 뒤 이음말 «… 이어지는 시간입니다»와 끝이 겹쳐 «전합니다»로 */
      speech: '오늘의 축사는요, 신랑 신부가 부탁드린 분께서 두 분의 새로운 출발을 축하하는 마음을 담아 진심 어린 축사를 준비해 주셨습니다.'
    },
    freeOut: '따뜻한 박수 부탁드립니다.',
    freeFail: '이 순서는 사진 시간에 함께 보겠습니다. 다음 순서로 이동하겠습니다.',   // ★[PV_RESCUE_WORDS_1015 라운드 4] «잠시 뒤» 금지 — 이 줄을 새로 쓰는 곳은 이제 식전 영상(예식 맨 앞 · PV_RESCUE_1014)이라 «잠시 뒤»가 본식 전체(7 ~ 25분) 뒤를 가리켰다 · 고객 화면 셋(식전 영상 · 준비한 순서 · 빌더 안심)은 이미 «사진 시간에 함께 보겠습니다»로 따온다 · 다시 받을 녹음 한 줄(우성)
    bowGroom: '신랑은 큰절로, 신부는 고개 숙여, 부모님께 감사를 올립니다.',
    toastBothPour: "신랑 신부의 영원한 사랑과 행복을 위하여 다 같이 축배를 드는 시간입니다. 신랑 신부가 선창하면 '위하여'라고 해 주세요.",   /* ★[SOURCE_FIRST_1016] 축배 여는 말(40)과 같은 자료 글 AA 37 · 49 */   /* ★[TOAST_COUPLE 2026-09-26 사장님] 107 · 초안 */
    /* ★★[BRIDGE_LINK 2026-10-03 사장님 녹음 받음 · 이음말_초안_20261002.md 확정본] 순간 사이 잇는 말 넷(111~114 · 진행 · 우성).
       B1(입장 도착 → 첫 순간)은 «말 없음»이 확정이다 — 입장곡이 주인공. 넣지 말 것.
       ★다음 순간이 무엇이든 맞는 말만 · 두 분 감정을 화제로 삼지 않는다 · 한 줄 2~3초. 엔진(ritual-cue build)이 이웃 두 순간이 다 있을 때만 끼운다 */
    bridge: {
      clapThanks: '정말 고맙습니다.',   /* B3 성혼 선언 박수 뒤 */
      breath: '모두 잠시, 숨을 고르셔도 좋습니다.',   /* B4 부모님께 인사 → 다음 순간 */
      videoOut: '영상은 여기까지입니다.',   /* B5 준비한 영상 끝 → 다음 순간(준비한 순서가 «영상»일 때만) */
      /* ★★[BRIDGE_MORE_1018 인스타 섹션 검토 6판(연결 멘트 56 ~ 66) · 사장님 10/18 «고정된 틀 외에도 추가해도 되니까, 자연스러운 식순 진행을 위해 다양한 각도로»]
         자료 글이 있는 이음새만 — 모두 «이웃 두 순간이 다 있을 때만»(BRIDGE_LINK 규칙 그대로) · 끼우는 자리는 ritual-cue build() 의 [BRIDGE_LINK] 블록 */
      entryReady: '오늘의 주인공들을 만나 볼 준비를 모두 마쳤습니다.',   /* ★[ENTRY_READY_1019 검토 143-1] 머리 «이제» 한 낱말 뺌 — 화촉 인사 부르기 «… 이제 자리로 돌아가 …» · 입장 A · B «… 이제 …»와 30초 안에 셋이었다(정석 · 기록 · 서는 분 셋 모두) · 되살리지 말 것 · B7 입장 앞(입장 멘트가 «입장»으로 열지 않는 날 · E 빼고) — 자료 XX1(유튜브 «4. 화촉점화»와 «5. 신랑입장» 사이 줄 · «네» 뺌) */
      faceGuests: '이제 신랑 신부는 하객 여러분을 향해 서시겠습니다.',   /* B8 맞절 → 감사 인사 — 자료 XX1(«7. 맞절» 뒤 줄 · 오타 «여러분응»만) · 명령이 아니라 중계(G2 2-4) */
      declareSeat: '선언해 주신 분께서는, 이제 자리로 돌아가 예식을 지켜봐 주십시오.',
      declareSeatEnd: '선언해 주신 분께서는 자리로 돌아가셔도 좋습니다.',   /* [REVIEW13_1018 검토 112] 선언이 마지막인 날(CLOSE_SEAM_1018 ②) — «예식을 지켜봐»는 남은 순서가 없어 틀린 날 · XX7 이상윤 · XX6 소미 */   /* B9 성혼 선언 박수 뒤 — 화촉 구호 끝 줄(자료 G2 6 추천 1 · candleBow)과 같은 꼴 · 읽은 분이 언제 들어갈지 */
      speechClap: '축사해 주신 분께 박수 부탁드립니다.',   /* B10 축사 → 다음 순간 — 자료 U1 «(축사끝) 000양에게 박수 부탁드립니다»(이름 → «축사해 주신 분께» ②) · 박수 구간 뒤 디렉터 GO */
      songLight: '이번에는 조금 산뜻한 분위기로 넘어가 보겠습니다.',   /* B11 엄숙한 순간(선언 · 축사 · 덕담) → 축가 — 자료 XX1 «14. 축가» 첫 줄(«네» 뺌 · 괄호 두 낱말 중 «산뜻한») */
      tributeCalm: '이제 분위기를 잠시 바꿔서, 조금 경건한 시간을 함께하겠습니다.',   /* B12 축가 → 부모님께 인사 — 자료 WW1(블로그 «11. 부모님/내빈 인사» 첫 줄 앞 절 · «가져보려고 하는데요» → «가져 보겠습니다») · ★[REVIEW26_1023 검토 150-2 12)] 검토 144 에서 원문 «… 가져보려고 하는데요.»로 되살렸다 · 지금 글이 맞다 */
      candleName: '먼저 오늘의 성스러운 예식을 위하여 축복의 촛불을 밝히는 순서가 있겠습니다.',   /* ★[CANDLE_NAME_1019 검토 139-1] B14 화촉 앞(영상 받는 말 · 개식 뒤) — 자료 G3 43 «예식에 앞서, 양가 어머님의 화촉 점화가 있겠습니다.»에서 개식이 먼저라 «예식에 앞서» → «이어서» · 누가는 여는 말이 말해 뺐다 · ★[REVIEW26_1023 검토 150-2 12)] 검토 144-2 에서 자료 RR «먼저 오늘의 성스러운 예식을 위하여 …»로 바꿨다 · 지금 글이 맞다 */
      toastStay: '잠시 자리를 지켜 주시면 감사하겠습니다.',   /* B13 닫는 인사 → 축배(잔이 놓이는 사이) — 자료 U1 «… 잠시 자리를 지켜주시면 감사하겠습니다» 그대로(띄어쓰기만) */
      lighter: '이제, 조금 가벼운 순서로 넘어가겠습니다.',   /* B6 편지 → 케이크(바로 붙을 때만) · ★케이크가 없어진 뒤로 나오지 않는다(CAKE_OFF_1013) · 소리 114 는 남긴다 */
    }
  };

  /* ★★[EX_MANY_1017 2026-10-17 사장님 «우리 시스템에 예시가 하나밖에 없으면 늘려서 더 좋은 예시를 고를 수 있게 하자 · 화촉도 불 붙이는 사람 외에 멘트는 하나밖에 없잖아 ·
         4개 정도 만들면 더욱 좋지 · 자료집에서 좋은 멘트들 붙여서 만들어 · 저 섹션 말고도 예시가 없는 곳 찾아보고 개선»]
       나레이션 멘트 예시 — 순간마다 예시 1(지금 글) + 예시 2 ~ 4(자료 멘트 글자 그대로 · SOURCE_FIRST_1016 · 문장마다 출처는 docs/plans/식순연구/자료그대로_1016.json).
       고르는 값 S.narEx[순간] = 1 ~ (예시 수 − 1)(예시 2 ~ · 상한은 names 수 · EX_MAX_BY_NAMES_1018) · 없거나 0 이면 예시 1 · 화면은 그 순간 쪽 «○○ 멘트» 칩 줄(order-preview _lGroups · 글이 곧 그 예시라 눌린 모양 EX_CHIP_ON).
       줄마다 소리 = 지금 slug + «-ex2 ~ -ex4»(ritual-cue FILES 맨 끝 · 번호는 한 번 붙으면 바꾸지 않는다) · null 이면 그 줄은 예시 1 글 그대로 · 같은 글은 한 소리(첫 자리 번호).
       엔진은 줄 slug 를 그대로 두고 소리 파일 · 번호 · 글만 바꾼다(ritual-cue build 끝 · 화면 · 콘솔의 slug 판정이 그대로 산다) · 녹음 전 줄은 «녹음 전이라 글로 먼저»로 흐른다.
       ★바꾼 것은 넷뿐(이름 · 날짜 · 숫자 / 사회자 · 주례 / 우리 식순에 없는 순서 / 현장 단정) — 줄이 하던 일(누가 나와 무엇을 · 구호)은 지금 글의 그 문장을 붙여 그대로 둔다.
       ★★[T3_OK_1017 2026-10-17 사장님 «16번 허락받았어» · «허락받았다니깐»] 자료 T3(«주례없는 사회자 대본» · 원본 «외부공유 절대 금지»)는 원작자 허락을 받아 예시에 넣었다 —
         4개가 안 되던 자리(화촉 아버님 · 다른 두 분 · 반지 · 덕담 · 축사)만 · 문장 단위로만(원문 통째는 저장소에 두지 않는다) ·
         성혼 선언 문장(«정식으로 부부가 되셨습니다»)은 DECLARE_BY_PERSON 과 부딪혀 쓰지 않았다 · T4 원문은 여전히 쓰지 않는다.
       ★[CANDLE_TONE_1014] «새 고르기 칸 없음»(입장 «격식 있게»에 화촉 맺는 말 대안을 묶던 결정)은 그대로 — 화촉 예시는 여는 말만 바꾼다(맺는 말 · 인사 구호는 지금 글). */
  /* ★[REVIEW8_1018 인스타 섹션 검토 8판 79 ~ 85 · 사장님 10/18 17:45 «지금 폼 그대로 업그레이드»] 예시 글 다듬기 일곱 곳 — 띄어쓰기 «지인분들께» · 외래어 «프러포즈» ·
       낱말 «더욱» · «건배를 들다» → «잔을 들다»(축배 207 은 검토 144 에서 원문 «건배를 들어»로 되살렸다 · 지금 글이 맞다) · 덕담 받는 말 «훌륭한» 뺌 ④(녹음은 덕담을 듣지 못한다) · 화촉 «예식의 시작을 알리는» 뺌 ③(개식 · 식전 영상이 먼저) ·
       화촉 어머님 «저희의» → «두 사람의» ② · 그 밖은 원문 그대로(SOURCE_FIRST_1016) */
  var NAR_EX = {
    /* 개식 선언(137) — 하객 맞이 쪽 칩 줄(at) · 2 = U1 원본(실제 예식 사회자 대본) «1부 개식 선언» · 3 = 자료 BB 3(허정인) · 4 = BB 5(박상현 «하객에게 부탁하는 3가지») · 사회자 소개는 뺐다 */
    /* ★[REVIEW7_1018 인스타 섹션 검토 77] 5 «뭉클하게» = 자료 Y3(유튜브 사회자이상윤 설명란 개식선언) 그대로 — «신랑 군과 신부 양의» → «신랑 신부의»(이름 ①) · «아름다운예식» 띄어쓰기 · 쉼표 둘 */
    /* ★[REVIEW22_1018 검토 130-2] 3(담백 · 149) 넷째 문장 «두 사람의 행복한 날을 축복해 주시기 바랍니다.» 금지 — 바로 뒤 화촉 151 «두 사람의 행복한 앞날 … 축복» · 입장 A «두 사람의 첫걸음을 … 축복해 주시기 바랍니다»와
       같은 자리 같은 말(SOURCE_FIRST_1016 같은 자리 겹침) · 남은 다섯 문장은 자료 그대로 · 창고 문장을 다시 묶었다(새 녹음 없음) */
    /* ★[REVIEW24_1019 검토 132 덧 2] 6 «차분하게» = 자료 OO 22~44(실제 예식 사회 대본) — 사회자 자기소개 · «신랑과 오랜 시간 …» · «정말 기쁩니다»(사회자 1인칭 ②) · «두 사람의 행복한 시작을 진심으로 축복합니다»(바로 뒤 화촉 «행복한 앞날 … 축복» 같은 자리 겹침)를 뺐다 · 나머지 원문 그대로 */
    open: { lab: '예식 시작 안내', at: 'guest',   /* [EASY_WORDS_1023 코워크 묶음 A-5] «개식 멘트» → «예식 시작 안내» */ names: ['힘차게', '격식 있게', '담백하게', '다정하게', '뭉클하게', '차분하게'],
      lines: { 'narr-open': [
        '바쁘신 일정 속에서도 두 사람의 결혼을 축하해 주시기 위해 먼 걸음 해 주신 친지, 하객 여러분께 신랑 신부를 대신하여 깊은 감사의 말씀을 전합니다. 여러분께서도 소중한 자리의 증인이신 만큼 진심 어린 마음으로 두 사람을 축복해 주시기 바랍니다. 그럼, 지금부터 신랑 신부의 결혼식을 시작하겠습니다.',
        '먼저 바쁜 일정 속에서도 한 걸음 와 주신 모든 하객 여러분께 신랑 신부를 대신해 깊은 감사의 마음을 전합니다. 지금 이 자리는 두 사람이 사랑으로 다져온 시간을 한 결실로 이어주는 소중한 순간입니다. 오늘 함께하신 여러분도 이들의 다음 장을 함께 여는 증인이십니다. 그럼 지금부터 신랑 신부의 결혼식을 시작하겠습니다.'   /* [REVIEW28_1023 검토 152] 149 = T2 «1부 개식 선언» 27 ~ 36 네 문장 그대로(끝말 원문 «거행하겠습니다» · 151-2 의 «거행하도록»은 출처를 U1 로 잘못 잡은 것) */,
        '여러분, 안녕하세요. 바쁘신 가운데 두 사람을 축복해 주시기 위해 이 자리에 참석해 주신 하객 여러분께 진심으로 감사의 말씀을 드립니다. 두 사람이 처음 마주했던 날의 설렘이 오늘 이 자리까지 이어졌고, 이제 두 사람은 여러분의 축복 속에서 같은 길을 걸어가려 합니다. 그럼 지금부터 신랑 신부의 행복한 결혼식을 시작하겠습니다.',
        '정연복 시인의 부부의 인연이라는 시에는 이런 말이 나옵니다. 두 사람이 만나는 것은 참으로 기막힌 인연이고, 그리고 참 기적 같은 일이라고 말합니다. 오늘 두 사람의 기적 같은 시작을 함께해 주신 여러분, 진심으로 고맙습니다. 그럼 지금부터 신랑 신부의 아름다운 예식을 시작하겠습니다.',
        '바쁘신 와중에도 두 사람의 결혼식을 빛내 주시기 위해 이 자리에 참석해 주신 친지, 하객 여러분께 양가의 가족을 대신하여 깊은 감사의 말씀을 드립니다. 오늘 예식은 조금 특별하게 진행됩니다. 신랑 신부가 진정한 주인공이 되는, 주례가 없는 예식으로 진행되는데요. 주례가 없는 것이 아니라, 이 자리에 계신 가족과 친지, 그리고 함께해 주시는 모든 분들이, 오늘의 주례 선생님이자 사랑의 증인이 되어 주시는 것입니다. 그럼 지금부터 신랑 신부의 결혼식을 시작하겠습니다.'
      ] } },
    /* 화촉 여는 말(91 ~ 94) — 서는 분마다 · 2 = G 원본(애봉네 대본) «화촉점화» · 3 = U1 원본 «화촉점화» 첫 문장 · 4 = 어머님 FF 1-1(«멈춘 시계» · 혼주 입장 구호는 지금 부르는 말로 ③) · 네 분 G 원본 «양가 부모님 입장».
       끝 «단상 위로 올라와 주십시오. 준비된 초에 함께 불을 붙여 주십시오.»는 지금 글 그대로(나와서 할 일). 예시 1 의 결이 서는 분마다 달라 이름도 판마다 · 빈 이름('')은 그 판에 없는 예시 */
    candle: { lab: '화촉 멘트',
      names: function (S) { var w = candleWhoOf(S); return w === 'mothers' ? ['담백하게', '뭉클하게', '잔잔하게', '애틋하게'] : w === 'others' ? ['담백하게', '격식 있게', '잔잔하게', '다정하게'] : w === 'fathers' ? ['격식 있게', '담백하게', '잔잔하게', '감사하게'] : ['격식 있게', '담백하게', '잔잔하게', '뭉클하게']; },
      lines: {
        'narr-candle-in-mothers': [
          '우리는 늘 엄마가 당연히 그 자리에 있는 존재라고 생각하지만, 사실 그 자리는 누군가의 수많은 포기와 사랑으로 지켜진 자리입니다. 그 시간 속에서 두 분은 한 번도 자신을 앞세우지 않고 늘 자식의 길에서 빛이 되어 주셨습니다. 양가 어머님께서 화촉에 불을 밝히실 때, 내빈 여러분들도 같은 마음으로 행복을 빌어 주시면 대단히 감사하겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.',   /* ★[BASE_SWAP_1023 검토 156] 예시 2 = 옛 기본 «뭉클하게»(91 · FF 1-2 · 37초) · 기본은 «담백하게»(151 · G 원본 · 사장님 «‹이런 역할이다›가 보이게 짧게») */
          '먼저 신랑, 신부의 앞날에 사랑과 행복의 빛을 밝히는 축복의 촛불을 점화하겠습니다. 촛불 점화를 도와주실 양가 어머님을 앞으로 모시겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.',
          "하객 여러분, 어릴 땐 엄마가 좋다며 엄마 뒤만 졸졸 쫓아다니던 우리 어린아이들이 지금은 전화 한 통도 참 쉽지 않습니다. 세월은 빠르게 흘러 어느덧 결혼할 나이가 되었지만, 아직도 '차 조심해라' 말씀하시는 우리 어머님들의 시간은 아직도 두 사람의 어린 시절에 멈춰 있는 듯합니다. 오늘은 그 멈춰 있던 시간이 어머님들을 위해 다시 흐르길 바라며, 하객분들의 따뜻한 박수와 함께 두 분을 모시겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다."
        ],
        'narr-candle-in-fathers': [
          '이제 양가 아버님께서 두 사람의 행복한 앞날을 기원하며 축복의 불을 밝혀 주시겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.',
          '먼저 신랑, 신부의 앞날에 사랑과 행복의 빛을 밝히는 축복의 촛불을 점화하겠습니다. 촛불 점화를 도와주실 양가 아버님을 앞으로 모시겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.',
          '먼저 양가 아버님의 촛불 점화가 있겠습니다. 평생을 거센 비바람으로부터 가족을 지켜내고 자녀들이 그늘 아래에서 편히 쉴 수 있도록 묵묵히 가지를 뻗어주신 우리들의 아버지입니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.'   // [T3_OK_1017] T3 «양가 부모님 입장»(어머님 → 아버님 ① · 입장 박수가 없어 «다시 한번» 뺌 ③)
        ],
        /* ★[CANDLE_FOUR_RETIRED_1023 검토 148-2] 네 분 판 예시(narr-candle-in-parents-ex2 ~ ex4)는 지웠다 — 엔진이 네 분 판을 틀지 않고(CANDLE_FOUR_OFF_1019) 글에 자료 대응이 없었다 · 소리 번호는 RETIRED 로 남긴다 · 되살리지 말 것 */
        /* ★[REVIEW4_1018 인스타 섹션 검토 26 · 사장님 «다른 곳도 최소 4개»] 맺는 말 예시(95 narr-candle-out · 입장 «격식 있게» 날의 140 은 그대로) — CANDLE_TONE_1014(«여는 말만 바꾼다»)를 자료 글로 넓혔다(ROUND_REASON_1018) ·
           2 = 자료 WW6(블로그 «(점화 후)» 줄 그대로) · 3 = 자료 WW5(블로그 3. 화촉점화 · «양가 어머님께서 밝혀주시는 한 쌍의 화촉은» → «한 쌍의 화촉에는» ① 서는 분이 판마다 다르다) ·
           4 = 자료 WW1(블로그 2. 화촉 점화 · «밝게 밝혀주고 계십니다» → «밝혀 주셨습니다» ④ 불을 다 밝힌 뒤의 줄 · «다시 한번 큰 박수 부탁드립니다»는 앞선 박수가 없어 뺐다 ④) */
        'narr-candle-out': [
          '두 사람의 예식을 위해 축복의 촛불을 밝혔습니다.',
          '한 쌍의 화촉에는, 두 사람에게 밝은 미래만 가득하길 바라는 소중한 바람이 담겨 있습니다.',
          '촛불이 밝혀졌습니다.'   /* ★[REVIEW27_1023 검토 151-2] 4 = 자료 WW1 원문 그대로(«화촉 점화 시» 문장 · 옛 «, 촛불을 밝혀 주셨습니다»는 원문을 고친 글) */
        ],
        'narr-candle-in-others': [
          '먼저 양가를 대표하는 두 분의 촛불 점화가 있겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.',   // [T3_OK_1017] T3 첫 문장(서는 분 «양가 어머님» → «양가를 대표하는 두 분» ①)
          '먼저 신랑, 신부의 앞날에 사랑과 행복의 빛을 밝히는 축복의 촛불을 점화하겠습니다. 촛불 점화를 도와주실 양가를 대표하는 두 분을 앞으로 모시겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.',
          /* ★[REVIEW5_1018 검토 54] 4 = 자료 WW11(블로그 «오빠가 수정한 대본» 화촉 · «양가 어머님의» → «양가를 대표하는 두 분의» ① · 뒤 «오늘 신랑 신부만큼 정말 많이 떨릴 두 분이십니다»는 서는 분 마음 짐작 ④) · 끝 두 문장은 지금 글 */
          '그럼 먼저, 두 사람의 앞날을 밝혀 줄 양가를 대표하는 두 분의 화촉 점화 순서가 있겠습니다. 단상 위로 올라와 주십시오. 두 분께서는 마련된 초에 함께 점화해 주시기 바랍니다.'
        ]
      } },
    /* 맞절(132) — 2 = 자료 EE A-1(박은지 · 격식형 짧은 범용 · 원문 그대로) · 3 = S 원본(게으른닭 대본) «신랑 신부 맞절» · 4 = EE A-3(세나운서 · 회상 요청형 · 원문 그대로) */
    /* ★[REVIEW7_1018 인스타 섹션 검토 76] 5 «담백하게» = 자료 Y2(유튜브 한석준 «결혼식 사회(한석준ver)» 맞절) 그대로(띄어쓰기만) — 입장 도착 뒤 나란히 선 두 분을 마주 보게 하는 말이 글 안에 있다 */
    /* ★[REVIEW24_1019 검토 132 덧 2] 6 «설레게» = 자료 EE B-1 원문 그대로 */
    matjeol: { lab: '맞절 멘트', names: ['격식 있게', '잔잔하게', '뭉클하게', '다정하게', '담백하게', '설레게'],
      lines: { 'narr-entry-bow': [
        '이어서 신랑 신부의 맞절이 있겠습니다. 맞절은 단순한 인사가 아닌, 기쁠 때나 어려울 때나 서로의 곁을 지키며 살아가겠다는 약속이며 서로를 평생의 동반자로 존중하겠다는 깊은 다짐의 표현입니다. 서로에게 예를 갖춰 그 마음을 담아 인사하겠습니다. 신랑 신부, 인사!',   /* ★[BASE_SWAP_1023 검토 156] 예시 2 = 153 의 EE A-2(«잔잔하게» · 29초 + 쉼 · 132) · 기본은 «격식 있게»(160 · 예고 → 맞절 뜻 → 구호) */
        '바로 이어서 두 사람이 부부가 되는 예를 갖추는 신랑, 신부의 맞절이 있겠습니다. 긴 시간 동안 내 곁에 있어 준 나의 사랑하는 사람이 바로 앞에 서 있습니다. 깊게 사랑하고 존경하는 나의 연인이 이제는 나의 평생 반려자가 되는 순간입니다. 이 깊은 마음을 눈과 미소에 담아 예를 갖추어 맞절하겠습니다. 신랑 신부… 맞절.',
        '신랑 신부, 처음 만났던 날, 함께 웃으면서 행복했던 지난 시간들을 회상해 주시기 바랍니다. 이제 우리 두 사람은 지난 아름다운 시간을 지나 부부라는 이름으로 새로운 여정을 시작하려 합니다. 인생에서 만날 그 어떤 순간일지라도 늘 감사하고 아껴 주며 사랑할 것을 다짐하며 서로에게 인사하겠습니다. 신랑 신부… 맞절.',
        '신랑 신부, 서로 마주 보고 서 주십시오. 평생을 함께할 동반자로서, 서로를 아끼고 존중하는 마음을 담아 인사하겠습니다. 신랑 신부… 맞절.',
        "처음 마주한 순간부터 '이 사람이면 좋겠다' 싶었던 마음, 그 마음이 오늘까지 단 한 번도 흔들리지 않았습니다. 그때의 확신 그대로 앞으로의 시간도 함께 걸어가겠다는 마음을 담아, 오늘의 첫 인사를 나누겠습니다. 신랑 신부… 맞절."
      ] } },
    /* ★[REVIEW1_1018 2026-10-18 · 인스타 섹션 검토 8] 감사 인사 여는 말(11) — 2 = 자료 PP 14(사회자 박요한 릴스 · 하객께 드리는 감사 인사) 여는 문장 ·
       «버진로드 중앙에 서서»는 뺐다(③ · 우리는 두 분이 앞 중앙에서 하객 쪽으로 돌아선다 · 큐 hint) · 띄어쓰기 · 뒤 감사문 대독은 우리 동선이 아니다(두 분이 직접 말한다) */
    /* ★[REVIEW4_1018 인스타 섹션 검토 19 · 사장님 «다른 곳도 최소 4개»] 3 = 자료 VV 54(사회자 정지윤 릴스 · 하객께 드리는 감사 인사 여는 말 · 소리 받아쓰기 + 화면 자막 조각) 그대로 ·
       뒤 «여러분들께서는 축복 가득 담긴 박수로 화답해 주시기 바랍니다 · 신랑 신부, 소중한 내빈분들께 인사!»는 뺐다(③ · 우리 순간은 절이 아니라 두 분이 말로 하는 인사 · 박수는 그 절을 받는 말) ·
       4 = 자료 II 맞절 뒤 두 줄(«신랑 신부는 하객을 향해 서주시기 바랍니다 · 이 자리에 와주신 하객분들께 인사!») — 구호 «인사!»는 «감사 인사를 드리겠습니다»로(③ 같은 까닭) · 띄어쓰기 ·
       앞 «오늘 두 주인공이 한자리에 섰습니다»는 맞절 앞에 하는 말이라 뺐다(④) */
    welcome: { lab: '감사 인사 멘트', names: ['담백하게', '다정하게', '뭉클하게', '격식 있게'],
      when: [function (S) { return !thanksOn(S); }, function (S) { return !thanksOn(S); }, function (S) { return !thanksOn(S); }],   // [THANKS_SWAP_1122] 감사문 판에는 감사문 멘트(thanks)가 선다
      lines: { 'narr-welcome-in': [
        '이제 신랑 신부가 이 자리를 가득 채워 주신 하객 여러분께 감사 인사를 올리겠습니다.',
        '여러분, 우리가 사랑하는 사람에게 줄 수 있는 가장 큰 선물은 우리의 시간이라는 말이 있습니다. 오늘 이 자리에는 신랑 신부의 새로운 출발을 축복하기 위해 귀한 시간 내어 함께해 주신 소중한 분들이 계십니다. 바로 여러분입니다. 바쁜 일정 속에서도 두 사람의 결혼을 축하하기 위해 참석해 주신 하객 여러분께 신랑 신부가 감사 인사를 드리겠습니다.',
        '이어서 두 사람이 하객 여러분께 감사의 인사를 드리겠습니다. 신랑 신부는 하객을 향해 서주시기 바랍니다.'
      ] } },
    /* 혼인 서약 여는 말(13 · 신부부터 127) — 첫 문장만 자료: 2 = G 원본 «혼인 서약» · 3 = S 원본 «혼인서약» · 4 = U1 원본 «혼인 서약(낭독형)»(«오늘의 가장 중요한 순서죠»는 뺐다 — 정점은 선언 · 편지)
       뒤 «두 분, 한 걸음씩 다가서 주세요. 신랑(신부)부터 시작하겠습니다. 천천히 하셔도 괜찮습니다.»는 지금 글 그대로(다가서기 · 누가 먼저 · 안심) · 감사문 날은 칩이 없다 */
    vow: { lab: '서약 멘트', names: ['담백하게', '격식 있게', '다정하게', '잔잔하게'],
      /* [THANKS_SWAP_1122] 서약 카드는 늘 서약 — 옛 «감사문 날엔 칩 없음»(S.vowKind) 조건을 걷었다 */
      lines: {
        'narr-vow-in': [
          '이제 두 사람이 평생의 동반자가 될 것을 약속하는 혼인 서약이 있겠습니다. 신랑 신부는 서로 마주 보고 서주시기 바랍니다. 준비되었다면, 신랑과 신부는 낭독해 주십시오.',
          '다음은 두 사람이 사랑과 신뢰로 영원히 함께하겠다는 약속, 혼인 서약 순서입니다. 신랑 신부는 서로 마주 보고 서주시기 바랍니다. 신랑 신부께서는 준비한 서약문을 천천히 읽어주시기 바랍니다.',
          '사랑하는 가족, 소중한 친구, 고마운 지인들 앞에서 평생 하나 됨을 약속하는 사랑의 서약 순서입니다. 신랑 신부는 서로 마주 보고 서주시기 바랍니다. 준비한 서약을 천천히 읽어 주세요.'
        ],
        'narr-vow-in-b': [
          '이제 두 사람이 평생의 동반자가 될 것을 약속하는 혼인 서약이 있겠습니다. 신랑 신부는 서로 마주 보고 서주시기 바랍니다. 준비되었다면, 신랑과 신부는 낭독해 주십시오.',
          '다음은 두 사람이 사랑과 신뢰로 영원히 함께하겠다는 약속, 혼인 서약 순서입니다. 신랑 신부는 서로 마주 보고 서주시기 바랍니다. 신랑 신부께서는 준비한 서약문을 천천히 읽어주시기 바랍니다.',
          '사랑하는 가족, 소중한 친구, 고마운 지인들 앞에서 평생 하나 됨을 약속하는 사랑의 서약 순서입니다. 신랑 신부는 서로 마주 보고 서주시기 바랍니다. 준비한 서약을 천천히 읽어 주세요.'
        ],
        /* ★[REVIEW5_1018 검토 46 · 사장님 «최소 4개»] 맺는 말 예시 — 2 = 자료 U1 «(혼인 서약 후)» 두 줄 그대로 · 3 = 자료 II 혼인서약서 낭독 맺는 말 그대로 · 4 = 자료 RR(«(박수유도)» 표시만 뺌) ·
           박수를 청하는 판(2 · 4)은 맺는 말 뒤 4.5초 쉼이 있어 박수가 묻히지 않는다(VOW_OUT_GAP) · 셋 다 «부부가 되었다»를 말하지 않는다(선언은 뒤 순간 몫) */
        'narr-vow-out': ['신랑, 신부 모두 서약을 마쳤습니다.', '아름다운 사랑의 서약이었습니다. 하객 여러분께서도 두 사람이 서약한 대로 행복하게 살 수 있도록 지켜봐 주시고 응원해 주시길 바랍니다.', '두 사람의 진심 어린 약속이었습니다. 큰 박수 부탁드립니다.']
      } },
    /* ★[REVIEW5_1018 검토 47 · 사장님 «최소 4개»] 감사문을 고른 날의 여는 말(133) — 서약 멘트 칩이 사라지는 날이라 따로 · 2 = 자료 Z(감사문 낭독 «이 순서를 넣은 이유: 보통 이 시간에는 혼인서약서를 낭독하지만 …») ·
       두 분의 1인칭(«저희는 … 마련했습니다»)을 나레이션 말(«오늘 두 사람은 … 마련했다고 합니다»)로 ② · 3 = 자료 VV 54 뒤 문장(감사 인사 순간이 없는 날만 · 같은 날 같은 말 두 번 막기) ·
       끝 «천천히 하셔도 괜찮습니다.»는 지금 글 */
    /* ★[REVIEW24_1019 검토 132 덧 2] 4 «뭉클하게» = 자료 PP 14(하객께 드리는 감사 · 원문 그대로) + 끝 «천천히 하셔도 괜찮습니다.» — «격식 있게»와 같은 조건(감사 인사를 끈 날만 · 켠 날은 방금 인사받은 하객께 또 감사) · 켠 날 2 · 끈 날 4 */
    thanks: { lab: '감사문 멘트', at: 'welcome', names: ['담백하게', '다정하게', '격식 있게', '뭉클하게'],   /* ★[THANKS_SWAP_1122] 줄이 서는 자리 = 감사 인사 자리(감사문 판) · 감사 인사와 함께 담길 수 없어 옛 «감사 인사를 끈 날만» 조건은 늘 참 */
      when: [function (S) { return thanksOn(S); }, function (S) { return thanksOn(S); }, function (S) { return thanksOn(S); }],   /* ★[REVIEW26_1023 검토 150-1 2)] 2 «다정하게»(228)도 감사 인사를 끈 날만 — 감사 인사 «뭉클하게»(214)와 같은 두 문장(PP 14)이라 켠 날은 1분 안에 두 번 나갔다 */
      lines: { 'narr-thanks-in': [
        '여러분, 우리가 사랑하는 사람에게 줄 수 있는 가장 큰 선물은 우리의 시간이라는 말이 있습니다. 오늘 이 자리에는 신랑 신부의 새로운 출발을 축복하기 위해 귀한 시간 내어 함께해 주신 소중한 분들이 계십니다. 이제 두 사람의 감사 인사를 듣겠습니다.',
        '바쁜 일정 속에서도 두 사람의 결혼을 축하하기 위해 참석해 주신 하객 여러분께 신랑 신부가 감사 인사를 드리겠습니다.',
        '여러분, 오늘 신랑과 신부가 걸어온 이 길은 사실 두 사람만의 힘으로 온 것이 아닙니다. 어린 시절부터 지금까지 여기 계신 한 분 한 분이 보내 주신 따뜻한 시선과 사랑이 있었기에, 두 사람이 서로를 만날 수 있었습니다. 이제 두 사람의 감사 인사를 듣겠습니다.'
      ] } },
    /* 반지 교환 여는 말(15) — ★[R11_SRC_1018 라운드 11] 1(기본) = T2 원본 «예물 교환»(옛 기본 G1 58 구글 자문을 걷었다) · 2 = S 원본 «예물교환» 첫 문장 + 지금 동작 문장 · 3 = S 원본 반지 끼우기 차례(신랑 먼저 → 신부 · 콘솔 지문과 같다 · «(예물 전달 후)» 지문은 뺐다) */
    ring: { lab: '반지 멘트', names: ['담백하게', '격식 있게', '다정하게', '잔잔하게'],
      lines: { 'narr-ring-in': [
        '먼저 신랑님께서 신부님의 손에 사랑의 반지를 끼워 주시겠습니다. 이어서 신부님께서도 신랑의 손에 약속의 반지를 끼워 주시겠습니다.',
        '먼저 신랑님께서는 다시 한번 프러포즈하는 마음으로, 신부님의 왼손 약지에 반지를 끼워 주세요. 이번에는 신부님께서도 그 마음에 답하듯, 신랑님께 반지를 끼워 주세요.',   /* ★[RING_HONOR_1031 검토 179 덧 · 사장님 실청 21:55 «신랑님 · 신부님»] 자료 S 원본(«신랑님, 다시 한번 프러포즈한다는 마음을 담아 …»)과 같은 존칭 · 둘째 문장은 «이번에는 신부»로 시작(앞 8초 동작 대기 · RING_TWO_HOLD_1023) · 녹음 = 음성 쉼(우성) */
        '이제 두 사람의 언약의 증표로 예물 교환이 있겠습니다. 신랑이 먼저 신부에게 반지를 끼워 주도록 하겠습니다. 이번에는 신부가 사랑의 마음을 담아 신랑에게 반지를 끼워 주도록 하겠습니다.'   // [T3_OK_1017] T3 «예물 교환» · 사이 «축하의 박수» 한 문장은 뺐다(한 줄로 미리 나가 끼우기 전에 박수를 청하게 된다 · CLAP_FEW)
      ]
      /* ★[NARR_R9_1018 라운드 9 2026-10-18] 반지 맺는 말(16) — 예시 4 만 T2 원본 «예물 교환» 뒤 한 줄이었다 ·
         ★[R11_SRC_1018 라운드 11] 그 T2 짝(여는 말 · 맺는 말)이 기본 글(예시 1 · D.NARR.ring)이 됐다 — 맺는 말은 넷 다 기본 글 그대로라 줄을 뺐다(소리 201 은 RETIRED · 번호 보존) ·
         U1 «… 서약의 증표로서 예물교환을 마쳤습니다»는 감사문을 고른 날(서약 없음) 틀린 말이 돼 쓰지 않았다 */
      /* ★[REVIEW4_1018 인스타 섹션 검토 27 · 사장님 «다른 곳도 최소 4개»] 맺는 말 예시 — 2 = 자료 WW8(네이버 블로그 사회자 대본 «이 반지는 변치 않는 사랑과 영원한 약속의 상징입니다 …») 앞 두 문장 그대로
         (뒤 «하객 여러분, 따뜻한 박수 부탁드립니다»는 이 자리 다음이 곧장 선언이라 박수 구간이 없다 ④) · 3 = 자료 WW7(블로그 «(모두 끼운 후)» 마무리 멘트) 그대로 ·
         4 는 기본 글 그대로(소리 201 narr-ring-out-ex4 는 RETIRED · 번호 보존 — 그 자리를 다시 쓰지 않는다) */
      , 'narr-ring-out': [
        '이 반지는 변치 않는 사랑과 영원한 약속의 상징입니다. 두 사람은 오늘 이 자리에서 서로를 평생의 동반자로 약속했습니다.',
        '이로써 신랑 신부의 반지 교환을 마쳤습니다. 두 사람의 영원한 사랑을 상징하는 이 반지와 함께 앞으로의 모든 순간을 행복하게 함께할 수 있기를 바랍니다.',
        /* ★[REVIEW7_1018 인스타 섹션 검토 75 · R14] 4 = 자료 B13(블로그 polarisians «셀프웨딩 사회자 대본&식순 샘플» 11쪽 반지 교환 끝) 그대로(띄어쓰기 · 줄 이어 붙임) ·
           «서약»이 없어 감사문 날에도 맞다 · 원문 바로 뒤 성혼 선언 줄은 쓰지 않는다 · 소리 번호는 201(쉬는 소리) 대신 새 자리(EX_SLUG_MOVED) */
        '이 반지가 두 사람이 어디에 있더라도 내 남편이, 내 아내가 곁에 있음을 잊지 않도록 해 주는 징표가 되어 주길 바랍니다.'
      ]
      } },
    /* 성혼 선언 맺는 말(박수 청 · 성혼 선언 마무리) — 2 = G 원본 «성혼 선언» 낭독 뒤 두 문장 · 수행문(«부부가 되었습니다»)은 여전히 나레이션이 말하지 않는다(DECLARE_BY_PERSON) */
    /* ★[NARR_LOOP_1018 첫 판 2026-10-18] 3 = T2 원본 «성혼 선언»(그림 글자만 뺌) · 4 = U1 원본 «(성혼 선언 후)» 받는 말(읽은 분의 선포를 «함께 선포하였습니다»로 받는다) + 지금 박수 문장 ·
       RR 39 의 «이제 부부가 …» 문장은 수행문이라 쓰지 않았다(DECLARE_BY_PERSON) */
    /* ★[REVIEW4_1018 인스타 섹션 검토 24 · R5] 여는 말 예시 2 = 자료 WW1(블로그 «주례 없는 결혼식 사회자 대본» 9. 성혼 선언 두 줄) — «이 두 사람이 온전한 부부가 되었음을 선언하는»은 뺐다(나레이션이 «부부가 되었다»를 말하지 않는다 · DECLARE_BY_PERSON) ·
       «신랑의 외할아버지께서» → «신랑 신부가 부탁드린 분께서»(① · 지금 글과 같은 말) · «신랑신부님께서는 단상 쪽을 바라보고 서주시길 바랍니다»(④ 자리 단정) · «큰 박수로 모시겠습니다»(읽는 분이 이미 앞에 있다 ④)는 뺐다 · ★[REVIEW26_1023 검토 150-2 12)] 예시 2(218)는 검토 144-5 에서 원문 «… 온전한 부부가 되었음을 선언하는 성혼선언이 있겠습니다. …»로 되살렸다 — 선언은 읽는 분이 하고 나레이션은 순서 이름만 알린다(지금 글이 맞다) */
    /* ★[REVIEW_166_1030 검토 166 · 사장님 «추천대로 진행»] 프리뷰 실화면 전수 점검 — A 띄어쓰기 6(149 · 224 · 144 · 136 · 205 · 178 · 소리 그대로 · 녹음 기록 글만) · C 표기(«말없이» · «인사말» · «영상이 끝나면» · 성혼 선언 «되었음을 알려요» · 반지 장면) · D 참고 예시 · B 동작은 order-preview 쪽 */
    /* ★[MUST_FIX_165_1024 검토 165 · 사장님 «추천대로 개선»] GPT 694줄 전수 검토 → 꼭 고칠 것 27줄만 — 151 · 154 «밝혀 주시겠습니다» · 120 «오늘은 자연스러운 모습을 사진으로 남기니» · 107 «신랑 신부의 영원한» · 189 «축배를 들겠습니다» · 165 · 168 «소중한 친구» · 153 «멈춰 있던 시간이 다시 흐르길» · 17(data) «와인을 한 잔에 부어» · 안내 «중간에 숨 돌릴 틈이 생겨요» · «미리 준비한 두 분 목소리» · 참고 예시 15칸(ritual-ref) */
    /* ★[MODERN_WORDS_1024 검토 164] 이 표(NAR_EX)와 NAR.guestEx 의 낡은 낱말만 고쳤다(거행 · 내빈 여러분들 · ~하도록 하겠습니다 · 낭독하시겠습니다 · 모셔볼 텐데요 …) · 뜻 · 칩 결 그대로 · 감정을 싣는 칩 줄(91 · 153 · 191 · 141 · 258 · 260)은 그대로 */
    declare: { lab: '선언 멘트', names: ['담백하게', '격식 있게', '엄숙하게', '힘차게'],   /* ★[REVIEW31_1023 검토 157-3] 4(231)는 박수 청 한 줄이라 «힘차게» · MOOD 밝게 3 · 뭉클 2 */   /* ★[REVIEW29_1023 검토 153] 3 «힘차게» → «엄숙하게»(글 «가장 엄숙한 순서» 그대로) */
      /* ★[DECL_TITLE_1031 검토 174] 둘째 문장은 네 말투 모두 공통형 «오늘의 성혼 선언은 H께서 직접 해 주시겠습니다.»(H = 호칭 · 이 표는 «신랑 신부가 부탁드린 분» 판) — 격식(218) 끝 «… 낭독해 주시겠습니다» · 힘차게(231) 박수 청 문장은 걷었다 · 호칭 판은 declInText */
      lines: { 'narr-declare-in-friend': ['다음은 두 사람이 부부가 되었음을 선언하는 성혼 선언입니다. 오늘의 성혼 선언은 신랑 신부가 부탁드린 분께서 직접 해 주시겠습니다.',
          /* ★[REVIEW5_1018 검토 49 · 52 · R5] 3 = 자료 XX1(유튜브 사회자 이상윤 «결혼식 스크립트» 10. 성혼선언 · «신랑(신부)의 아버님께서» → «신랑 신부가 부탁드린 분께서» ① · «아버님을 박수로 모시겠습니다» 뺌 ④ 읽는 분이 이미 앞에) ·
             4 = 자료 WW9(블로그 국제결혼 사회 대본 8. 성혼 선포 · «양가의 가족 분을 대표하여 신부 아버님께서» → «신랑 신부가 부탁드린 분께서» ① 친구가 읽는 날 «양가를 대표하여»는 틀린 말 · «선포해 주실 텐데요,» → «선포해 주시겠습니다.» · 박수 청 뺌 ④) · ★[REVIEW26_1023 검토 150-2 12)] 예시 4(231)는 검토 144-5 에서 원문(«… 선포해 주실 텐데요, 내빈 여러분들께서는 큰 박수 부탁드립니다.»)으로 되살렸다 · 지금 글이 맞다 */
          '이제 이 결혼식의 가장 엄숙한 순서, 성혼 선언이 있겠습니다. 오늘의 성혼 선언은 신랑 신부가 부탁드린 분께서 직접 해 주시겠습니다.',
          '다음은 성혼 선언입니다. 오늘의 성혼 선언은 신랑 신부가 부탁드린 분께서 직접 해 주시겠습니다.'],   /* ★[REF_GUIDED_1024 검토 163] 4(231) = 빌린 대사(디얼비 사회 대본 «다음은 … 박수와 환호 부탁드립니다!») · 옛 WW9 «… 선포해 주실 텐데요, 내빈 여러분들께서는 …» */
        'narr-declare-family-out': [
        '이상으로 성혼 선언을 마치겠습니다. 두 사람의 새로운 출발에 큰 박수 부탁드립니다.',
        '성혼이 선포되었습니다. 두 사람의 새로운 인생을 위해 큰 박수 부탁드립니다!',
        '두 사람의 약속이 확인되었습니다. 부부로서 첫 발걸음을 내딛는 두 사람에게 힘찬 박수 부탁드립니다!'   /* ★[REF_GUIDED_1024 검토 163] 4(198) = 빌린 대사(요즘웨딩 사회 대본 «부부로서 첫 발걸음을 내딛는 …») · 옛 U1 «두 사람이 영원히 하나가 됨을 … 선포하였습니다.» */
      ] } },
    /* 부모님 덕담 여는 말(23) — ★[R11_SRC_1018 라운드 11] 1(기본 · D.NARR.blessMid) = U1 원본 «덕담»(옛 예시 2 · 이름 칸 «[신부父 분]» → «부모님» ①) ·
       2 = NN 원본 «덕 담» 첫 문장(«정식으로 부부가 된»은 성혼 선언이 있는 날만 참 · 뒤 «양가를 대표하여서 우리 신랑님의 아버님께서 …»는 양가가 차례로 말씀하는 날 틀린 말 ④ · «단상으로 모시겠습니다»는 우리 자리와 다르다 ③ · 띄어쓰기) ·
       3 = OO 원본 «덕담» 두 문장(«신부의 아버지께서» → «부모님께서» ① · 띄어쓰기 · 옛 3 G1 55 구글 자문을 걷었다 · «귀한 덕담의 말씀을 부탁드리며»가 말씀을 청하는 몫이라 끝 문장을 붙이지 않았다) ·
       4 = T3 · 끝 «편히 말씀해 주십시오.»는 지금 글(말씀을 청한다) · 옛 가족 코스의 «문 여는» 판(narr-bless-open)엔 칩이 없다 */
    bless: { lab: '덕담 멘트', names: ['담백하게', '격식 있게', '다정하게', '감사하게'],
      when: [function (S) { return S.course !== 'family' && onOf(S, 'declare'); }, function (S) { return S.course !== 'family'; }, function (S) { return S.course !== 'family'; }],
      lines: { 'narr-bless-mid': [
        '다음은 정식으로 부부가 된 우리 신랑 신부의 빛나는 앞날을 축복하기 위한 덕담의 순서가 있겠습니다.',
        '다음으로 부모님께서, 사랑하는 두 사람의 앞날을 축복하기 위한 덕담을 준비하셨다고 합니다. 부부의 연을 맺은 두 사람에게, 귀한 덕담의 말씀을 부탁드리며 큰 박수로 맞아 주시기 바랍니다.',
        '오늘은 주례사 대신 부모님의 덕담을 듣겠습니다.'   /* ★[FINAL_APPLY_1115 대표님 11/14 21:18 «새 글 3» · 194 새 녹음 N194_1114 n194e_k3 · 옛 글 «오늘 결혼식은 주례가 없는 대신, 부모님께서 두 사람에게 덕담을 해 주시겠습니다.»(T3) — 뒤 절이 늘어짐 · «주례 대신»이 «줄에 대신»으로 들림] [REVIEW5_1018 검토 33] «부모님께서 … 하겠습니다»는 높임이 빠져 나레이션이 덕담하겠다는 말처럼 들린다 — «해 주시겠습니다» 한 곳만(높임 맞춤) */   // [T3_OK_1017] T3 «덕담»(«신부님의 아버님» → «부모님» ①)
      ],
      /* [T3_OK_1017] 덕담 받는 말 — T3 «(덕담 끝난 후)» 한 줄(«신부 아버님» → «부모님» ①) · 예시 4
         ★[R10_SRC_1018 라운드 10] 예시 1(기본 글 · D.NARR.blessEnd)은 U1 «덕담 끝난 후» 한 줄 — 예시 2(U1 여는 말)는 그 받는 말 그대로(null) ·
         예시 3 = OO 원본 «(덕담이 끝난 후)» 한 줄(«신부 아버님» → «부모님» ①) ·
         ★[R11_SRC_1018 라운드 11] 예시 3 여는 말이 OO 원본(«큰 박수로 맞아 주시기 바랍니다»)이 되어 «다시 한번»을 원본 그대로 되살렸다(라운드 10 은 여는 말이 박수를 청하지 않아 뺐었다) */
      'narr-bless-end': ['부모님의 소중한 말씀이셨습니다.', '오늘을 위해 훌륭한 덕담을 준비해 주신 부모님께 다시 한번 큰 박수 부탁드립니다.', '두 사람에게 귀한 말씀 전해 주신 부모님이셨습니다.']   /* ★[REVIEW5_1018 검토 44 · 51] 예시 2 = 자료 XX1(유튜브 11. 부모님덕담 «네 아버님의 소중한 말씀이셨습니다» · «네» 뺌 · «아버님» → «부모님» ① 말씀하시는 분이 판마다 다르다) */
      } },
    /* 축사 여는 말(103) — 준비한 순서가 «축사»인 날만 · 2 = S 원본 1부 «축사» 첫 문장 · 3 = S 원본 2부 «축사 & 선물증정» 첫 문장(주선자를 부르는 뒤 문장들은 이름 · 누구인지 ①이라 뺐다) */
    speech: { lab: '축사 멘트', at: 'free', names: ['담백하게', '격식 있게', '다정하게', '힘차게'],
      when: [function (S) { return FREE_KIND[S.freeWhat || DEF.freeWhat] === 'speech'; }, function (S) { return FREE_KIND[S.freeWhat || DEF.freeWhat] === 'speech'; }, function (S) { return FREE_KIND[S.freeWhat || DEF.freeWhat] === 'speech'; }],
      lines: { 'narr-free-in-speech': [
        '다음은 두 사람을 위한 축사 순서입니다.',
        '다음은 두 사람을 위해 준비된 축사 순서입니다.',
        '다음은 축사입니다. 큰 박수로 맞아 주세요!'   // ★[REF_GUIDED_1024 검토 163] 4(196) = 빌린 대사(T3 «축사» · «큰 박수» · 순서 알림 «다음은 …입니다») · 옛 T3 «이어서, 축사를 진행하겠습니다. 큰 박수 부탁드립니다.»
      ] } },
    /* ★[NARR_R9_1018 라운드 9 2026-10-18] 축가 여는 말(19) — 예시 2 = OO 원본 «축가» 첫 문장(«준비한 축가» · 누가 불러도 참 · SONG_OPEN_ANYONE_1013) ·
       «두 사람이 하나가 된 순간»은 읽는 분의 성혼 선언을 받는 말이라 선언이 있는 날만(when · DECLARE_BY_PERSON) · 가운데 두 문장(입사동기 · 곡 제목)은 사람 · 곡이 정해진 말이라 뺐다(①)
       ★[R10_SRC_1018 라운드 10] 예시 2 끝 «여러분 큰 박수 부탁드립니다.»(OO 그대로 · 띄어쓰기만)는 라운드 9 에 박수 자리를 까닭으로 뺐던 것을 되살렸다 — 박수 자리 수는 자료 멘트를 막지 않는다(SOURCE_FIRST_1016) ·
       3 = NN 원본 «축 가» 앞 두 문장(뒤 문장은 축가자 이름 · 관계 ①) · 4 = U1 원본 «축하공연» 첫 문장(뒤 문장은 이름 ① · «무대 위로 모시겠습니다»는 우리 자리가 단상이라 뺐다 ④) — 둘 다 누가 불러도 참
       ★[REVIEW23_1018 인스타 섹션 검토 9] 5 «따뜻하게» = TT 51(사회자 릴스 · 두 분이 함께 부른 날의 여는 말) 화면 자막 그대로 — 끝 «두 사람의 축가 출발합니다»의 «두 사람의»는 친구가 부르는 날 틀린 말이라 뺐다(④ · SONG_OPEN_ANYONE_1013) ·
       줄바꿈 이어 붙이고 쉼표 · 물음표만 더했다 · «설레입니다 → 설렙니다» 맞춤법만 · 두 분은 본식 내내 앞에 서 있다(«여기 서 있는 두 사람» · 부르실 분도 앞에 선다 · ritual-story 축가 장면) */
    /* ★★[SONG_DEF_NN_1023 검토 151-1 2)] 예시 1(지금 글 · D.NARR.song)이 옛 예시 3(자료 NN «유쾌하게»)이 됐다 — 예시 1 이름 «유쾌하게» · 예시 3 자리는 비운다(이름 '' · 그 자리를 고른 초안은 같은 글인 예시 1 로 흐른다 · 소리 204 는 RETIRED · 번호 보존) */
    song: { lab: '축가 멘트', names: ['담백하게', '다정하게', '', '격식 있게', '따뜻하게'],   /* ★[SONG_OPEN_PLAIN_1023 코워크 10/23] 기본(19)은 «정말 빠질 수 없는 순서죠?»를 빼 담백 → 이름 «유쾌하게» → «담백하게» · MOOD 담백 0(기본) · 밝게 4 */
      when: [function (S) { return onOf(S, 'declare'); }],
      lines: { 'narr-song': [
        '이어서 두 사람이 하나가 된 특별한 순간을 위해 준비한 축가가 있겠습니다. 여러분 큰 박수 부탁드립니다.',
        null,   /* [SONG_DEF_NN_1023] 3(204)은 예시 1 이 됐다 */
        '이제 신랑, 신부의 결혼을 축하하고 두 사람의 앞날을 축복하는 축하 공연이 있겠습니다.',   // ★[REVIEW5_1018 검토 34] 첫머리 «네,»는 사회자가 앞사람 말 · 박수를 받아 넘길 때 붙이는 말이라 녹음 나레이션에선 뺐다(④ 받을 말이 없는 자리)
        '여러분, 나란히 선 두 사람, 참 잘 어울리죠? 서로가 있어 매일이 기대가 되고, 서로가 있기에 하루하루가 설렙니다. 지금껏 그래왔던 것처럼 행복한 시간은 더욱 행복하게 즐기고, 다투거나 힘든 날에는 언제나 대화로 잘 풀어가며, 앞으로의 그 모든 날들이 오늘 이 순간처럼 빛나길 바라겠습니다. 그럼 마음을 담아 준비한 노래, 큰 박수로 맞아 주세요.'
      ]
      /* ★축가 맺는 말 예시(노래를 평하는 말 둘 · 자료 XX1 14. 축가) 금지 — 2026-10-18 인스타 섹션 바로잡기로 걷음 [SONG_END_NO_PRAISE_1018] ·
         녹음은 노래를 듣지 못해 평할 수 없다(검토 10 «노래 실력 평» 뺀 까닭과 같음 ④ · G2 1-1 평가 형용사) · 맺는 말은 부른 분에 따라 가르는 판(검토 63)에서 */
      } },
    /* 편지 «서로에게»(28 · 맺는 말 20) — S 원본 «혼인서약»(서로에게 쓴 편지로 서약을 대신한 실제 예식) · 2 = 넷째 · 다섯째 문장 · 3 = 셋째 · 다섯째 문장(서약을 안 하는 날만 — «약속을 대신»)
       맺는 말은 둘 다 S 원본 낭독 뒤 한 문장(같은 글은 한 소리) · 부모님께 편지 날엔 칩이 없다 */
    /* ★[NARR_LOOP_1018 첫 판 2026-10-18] 4 = OO 원본(편지형 서약 · 실명 지운 판) 여는 말 둘째 문장 + S 원본 할 일 문장 · 첫 문장(«평생의 약속을 나누고자»)은 서약 있는 날과 부딪혀 뺐다 → 서약 있는 날도 나온다 ·
       맺는 말 = OO «지금 이 자리에서 … 편지로 나누었습니다»(«신랑 ( ) 군과 신부 ( ) 양은» → «두 사람은» ①) */
    letter: { lab: '편지 멘트', names: ['담백하게', '다정하게', '잔잔하게', '뭉클하게'],
      when: [function (S) { return (S.letter || DEF.letter) === 'each'; }, function (S) { return (S.letter || DEF.letter) === 'each' && !onOf(S, 'vow'); }   /* [THANKS_SWAP_1122] 서약은 늘 서약 */, function (S) { return (S.letter || DEF.letter) === 'each'; }],
      lines: {
        'letter-each': [
          '두 사람의 아름다운 고백과 다짐을 따뜻한 마음으로 함께 들어 주시길 바랍니다. 그럼 지금부터 편지를 낭독해 주시기 바랍니다.',
          '그동안 서로에게 전하고 싶었던 마음을 담아, 직접 쓴 편지로 약속을 대신한다고 합니다. 그럼 지금부터 편지를 낭독해 주시기 바랍니다.',   /* ★[FINAL_APPLY_1115 대표님 FINAL2 «u177 N» · RX_1114 u177s1 새 녹음] 첫 문장 «가득» 뺌 */
          '말보다 더 솔직한 마음으로, 다짐보다 더 깊은 사랑으로 전하는 두 사람의 이야기에, 하객 여러분도 따뜻한 마음으로 함께해 주시기 바랍니다. 그럼 지금부터 편지를 낭독해 주시기 바랍니다.'
        ],
        'narr-letter-end': [
          '서로가 서로에게 전한 그 약속을 꼭 지키셔서 행복만 가득한 결혼 생활이 되기를 바라겠습니다.',
          '서로가 서로에게 전한 그 약속을 꼭 지키셔서 행복만 가득한 결혼 생활이 되기를 바라겠습니다.',
          '지금 이 자리에서 두 사람은, 서로를 향한 진심 어린 마음과 약속을 편지로 나누었습니다.'
        ]
      } },
    /* ★[REVIEW5_1018 검토 41 · R6] 부모님께 편지 날의 여는 말 — 자료 PP(사회자가 대신 읽는 판)의 여는 말을 «두 사람이 직접»으로(② 읽는 사람이 다르다) ·
       2 = PP 10 «… 제가 대신 전해드리겠습니다» · 3 = PP 26 «… 대신 전해드리도록 하겠습니다»(«빌어 → 빌려» 맞춤법) · 4 = PP 18 «신부님께서 어머님 아버님께 전하는 메시지를 전달 드리겠습니다»(«신부님께서» → «신랑 신부가» ① · 메시지 → 편지 · 두 사람이 직접 읽어 드린다 ②) ·
       편지 속 내용은 짐작하지 않는다 · 서로에게 날(letter 칩)과 같은 이름 · 그날 맞는 판만 */
    letterParent: { lab: '편지 멘트', at: 'letter', names: ['담백하게', '다정하게', '뭉클하게', '격식 있게'],
      when: [function (S) { return (S.letter || DEF.letter) === 'parent'; }, function (S) { return (S.letter || DEF.letter) === 'parent'; }, function (S) { return (S.letter || DEF.letter) === 'parent'; }],
      lines: { 'letter-parent': [
        '오늘 이 자리에 서기까지 부모님께 꼭 전하고 싶었던 두 사람의 진심을, 이제 두 사람이 직접 전해 드리겠습니다.',
        '우리가 살다 보면 부모님께 속마음을 말씀드리지 못할 때가 많습니다. 그래서 오늘 이 자리를 빌려, 부모님께 전하고 싶은 말들을 두 사람이 직접 전해 드리겠습니다.',
        '신랑 신부의 편지 낭독이 있겠습니다.'
      ] } },
    /* 부모님께 인사(이름 줄 141 · 여는 말 38 · 구호 143 · 맺는 말 39) — 2 = S 원본 «양가 부모님께 인사» 첫 문장 · 3 = U1 원본 «양가 부모님 & 하객 인사» 첫 문장 + G 원본 «오늘이 있기까지 …» + (말 없이 날 구호) U1 «존경과 감사의 마음을 담아»(구호는 지금 구호 · 양가께 한 번 ③) ·
       4 = G 원본 «양가 부모 및 내빈께 인사» 첫 문장 + 맺는 말 «양가 부모님께 부부로 처음 인사를 드리는 따뜻한 시간이었습니다.» — 성혼 선언 바로 뒤 날(짝 줄 142 «처음 드리는 인사»)엔 «처음 인사»가 겹쳐 4 가 없다 */
    /* ★[REVIEW7_1018 인스타 섹션 검토 78] 5 «격식 있게» = 자료 Y4(유튜브 고은천 «주례없는 예식 대본(기본)» 부모님 인사 첫 문장) 그대로 — 뒤 «먼저 신부측 부모님께 이동해주시기 바랍니다»는 양가에 한 번에 가는 우리 동선과 달라 뺐다(④) ·
       걸어가는 말 · 구호 · 맺는 말은 예시 1 글(줄 없음) · «이번에는»으로 열어 B12 가 빠진다(BRIDGE_SKIP_1018 ③) */
    /* ★[REVIEW24_1019 검토 132 덧 2] 6 «밝게» = 자료 PP 22(이성현 사회자) 앞 다섯 줄 — «딸을 보낸다 … 사위 …» 세 줄은 신부 측만 맞아 뺐다(①) · 화이팅 구호는 부모님 대답을 기다려 뺐다(④) · 걸어가는 말 · 구호 · 맺는 말은 예시 1 글 ·
       «다정하게»와 같은 조건(선언 바로 뒤 날 숨김 · 칩 수가 짝수로 4 / 6) */
    tribute: { lab: '인사 멘트', names: ['뭉클하게', '담백하게', '감사하게', '다정하게', '격식 있게', '밝게'],
      /* ★[REVIEW_166_1030 검토 166 B12] 성혼 선언 바로 뒤면 이름 줄이 짝 줄(142)로 바뀐다 — 이름 줄밖에 없는 칩(«격식 있게»)은 기본과 같은 글 · 소리라 숨긴다 */
      need: function (S, n) { var q = seqOf(S), i = q.indexOf('tribute'); if (!(i > 0 && q[i - 1] === 'declare')) return true; return ['tribute-in', 'tribute-call', 'tribute-call-say', 'tribute-out'].some(function (sl) { return !!(NAR_EX.tribute.lines[sl] || [])[n - 1]; }); },
      when: [null, null, function (S) { var q = seqOf(S), i = q.indexOf('tribute'); return !(i > 0 && q[i - 1] === 'declare'); }, null, function (S) { var q = seqOf(S), i = q.indexOf('tribute'); return !(i > 0 && q[i - 1] === 'declare'); }],
      lines: {
        'narr-tribute-name': [
          '다음은 양가 부모님께 감사의 인사를 드리는 순서입니다.',
          '자, 그럼 이제 부부로서 첫걸음을 내딛기 전, 지금까지 키워 주신 양가 부모님께, 감사의 인사를 올리겠습니다.',
          '이제 신랑, 신부 양가 부모님께 인사를 올리겠습니다.',
          '이번에는 부모님의 은혜에 평생 보답하겠다는 마음을 담아, 양가 부모님께 감사의 인사를 드리겠습니다.',
          '이제 부모님께 인사드릴 시간입니다. 눈물보다 웃음으로 인사드리겠습니다.'   /* ★[REF_GUIDED_1024 검토 163] 6(259) = 빌린 대사(PP 22 «눈물보다는 기쁨으로» · 옛 글 세 문장을 두 문장으로) */
        ],
        /* ★[REVIEW5_1018 검토 42 · 43 · 사장님 «최소 4개»] 걸어가는 말 — 2 = 자료 WW1(블로그 «천천히 신랑 측 혼주석으로 이동해 주시기 바랍니다» · «신랑 측 혼주석으로» → «부모님 앞으로» ④ 양가를 한 번에) · 4 = 자료 WW2(블로그 13. 그대로) ·
           말 없이 날 구호 — 2 = 자료 PP 21 · 4 = 자료 WW6(블로그 «… 앞으로 잘 살겠습니다~ 라는 마음으로» → «잘 살겠다는 마음으로» 물결 · 따옴표 없는 인용을 말로) ·
           말로 인사 날 구호(145) — 2 = 자료 PP 19(«:)» 뺌) · 3 = PP 23 · 4 = U1(«신랑 부모님께 인사!» → «신랑 신부, 인사!» ③ 양가 한 번에) — 두 분이 방금 한 말을 «이 마음»으로 받는 말이라 말로 인사 날만 */
        'tribute-in': ['신랑 신부는 천천히 부모님 앞으로 이동해 주시기 바랍니다.', '신랑 신부는 부모님을 향하여 서주시기 바랍니다.', '신랑 신부는 부모님 앞으로 가서 서 주시기 바랍니다.'],
        'tribute-call': ['신랑 신부, 사랑하는 부모님께 인사!', '존경과 감사의 마음을 담아 신랑 신부, 인사!', '오늘이 있기까지 낳아 주시고 길러 주신 은혜에 감사드리며, 앞으로 잘 살겠다는 마음을 담아 인사드리겠습니다. 신랑 신부, 부모님께 인사!'],
        'tribute-call-say': ['이제 이 마음을 다해 인사를 드리겠습니다. 신랑 신부, 부모님께 인사!', '이제 이 감사의 마음을 담아, 두 사람이 인사드리겠습니다. 신랑 신부, 부모님께 인사!', '존경과 감사의 마음, 더불어 앞으로 잘 부탁드린다는 의미를 담아 신랑 신부, 인사!'],
        'tribute-out': [null, null, '양가 부모님께 부부로 처음 인사를 드리는 따뜻한 시간이었습니다. 이제 두 분께서는 중앙으로 오셔서, 하객 여러분을 향해 서 주시기 바랍니다.']   // [R11_SRC_1018] 둘째 문장 = 기본 글(D.TRIBUTE.end)과 같은 자료 PP 19(두 분을 가운데로 부르는 몫)
      } },
    /* 닫는 인사(108) — 끝 선언 → (박수) → 구호 «신랑 신부, 하객 여러분께 인사!»는 넷 다 같다(CLOSE_BOW_CALL_1014) · 2 = 자료 DD 6(@seo.namu · 행진 뒤 조명 «이 빛처럼 …» 앞머리 ④ 뺌) ·
       3 = S 원본 «하객 인사» 두 문장 + «폐식»(«1부» ③ · 이름 ①) · 4 = G 원본 «폐식» 첫 문장 + «행진» 둘째 · 셋째 문장(행진 구호 → 지금 구호 ③ · «오랜 시간 서로를 아끼고 사랑해 온»은 모든 예식에 참이 아니라 뺐다 ④) */
    close: { lab: '닫는 멘트', at: '_close', names: ['담백하게', '잔잔하게', '다정하게', '격식 있게'],
      /* ★[REVIEW30_1023 검토 154] 186 첫 문장 «예식» → «결혼식»(G 원본 그대로) · 187 = OO «끝» 두 문장 + S 구호 · 219 «직장 동료분들» 되살림(WW3 그대로) · 184 뒤 문장 = 이상윤 «중앙으로 오셔서 …» */
      lines: { 'narr-close-bow': [
        '신랑 신부의 매일이 항상 행복하고 찬란하길 바라면서, 오늘 결혼식을 모두 마치겠습니다. 마지막까지 큰 박수 부탁드립니다. 신랑 신부, 하객 여러분께 인사!',
        '살면서 이렇게 뜨거운 응원과 축하를 받는 일이 또 얼마나 있을까요? 오늘 이 순간을 빛내 주신 여러분, 진심으로 감사드립니다. 두 사람이 앞으로 행복하게 잘 사는 모습도, 계속 지켜봐 주시고, 응원 많이 해 주시기 바랍니다. 신랑 신부, 하객 여러분께 인사!',   /* ★[IG_CLOSE_1024 사장님 릴스 · 검토 164] 186(다정하게) = 정현철 사회자 «마지막 인사» 릴스(2026-10-23 · 사장님 14:51) — «많은 분들에게» 뺌(작은 식에서 «많은» 단정 ④) · «이렇게 오늘» → «오늘» · «우리 두 사람 앞으로 … 그 모습도» → «두 사람이 앞으로 … 모습도» · 구호는 다른 칩과 같은 «신랑 신부, 하객 여러분께 인사!» · 띄어쓰기 · 옛 글(_OLD) «이것으로 신랑 신부의 결혼식을 모두 마치겠습니다. 이전에도 그랬듯이 앞으로 두 사람의 삶은 여러분의 사랑 덕분에 더욱 빛날 것입니다. 하객 여러분들께서 앞으로도 이 두 사람을 끝까지 지켜 주시고 아껴 주시길 바랍니다. …» */
        '이상으로 신랑 신부의 결혼식을 모두 마치겠습니다. 바쁘신 가운데 자리를 빛내 주신 하객 여러분께 양가 가족을 대신하여 진심으로 감사의 말씀을 드립니다. 신랑 신부, 하객 여러분께 인사!'
      ] } },   /* ★★[CLOSING_LINE_1031 검토 178 사장님 «사진은 작가님 몫»] 단체 사진 안내(26) 예시 줄(219 · 220 · 221)은 걷었다 — 새 코스는 닫는 인사 뒤 «마무리 멘트»(287 ~ 291)가 서고 사진 모으는 말은 작가님 몫 · 219 는 RETIRED(번호 · 파일 보존) · 되살리지 말 것 */
    /* 축배 여는 말(40) — 첫 문장만 자료: 2 = 자료 AA 2(구현우 · 격식 있는 호텔 예식 톤 · «잔을 채워 들어 달라»는 저희가 채워 뺐다 ④) · 3 = AA 4(정지윤 · «오늘의 하늘처럼» ④ 뺌 → «앞날도» → «앞날이») ·
       뒤 «신랑 신부가 선창하면 '위하여'라고 해 주세요.»는 지금 글 그대로(구호 · 화면 · 콘솔 큐가 «위하여»에 묶여 있다) */
    /* ★[NARR_R9_1018 라운드 9 2026-10-18] 남은 자료 AA 1(이재련 «오늘 공식적으로 … 마지막 축하 멘트, 다 함께 크게 외치겠습니다»)은 예시로 넣지 않는다 —
       미리 듣기 이음말(order-preview TALK_BRIDGE.toast)이 이미 그 문장이라 고르면 같은 말이 잇달아 두 번 들린다 */
    /* ★[REVIEW1_1018 2026-10-18 · 인스타 섹션 검토 4] 4 = 자료 SS 46(사회자 @daonvoice · 축배 선창 → 하객 «위하여!») 한 문장 그대로 —
       «제가» → «신랑 신부가»(② · 우리는 두 분이 선창한다) · 선창 문구 «'두 사람의 행복한 결혼생활을 위하여!'라고»는 뺐다(④ · 두 분이 외치는 말은 두 분이 고르는 축배 한마디라 날마다 다르다) · 띄어쓰기 ·
       이 판은 문장이 «'위하여!'라고 외쳐 주시고»로 할 일을 말해서 뒤 «신랑 신부가 선창하면 …»을 붙이지 않았다(같은 일 두 번) */
    toast: { lab: '축배 멘트', names: ['다정하게', '격식 있게', '잔잔하게', '힘차게'],
      lines: { 'toast-toast': [
        "이 잔에는 두 사람의 영원한 사랑이 이어지길 바라는 모두의 마음이 담겨있는데요. 신랑 신부가 선창하면 '위하여'라고 해 주세요.",   /* ★[REVIEW27_1023 검토 151-1 6)] 2 첫 문장 = 자료 SS 묶음 d 축배(화면 자막 «이 잔에는 / … / 모두의 마음이 담겨있는데요» 그대로) · 옛 «무궁한 행복을 기원하며 …»(원문 없음) */
        "두 분의 앞날이 맑고 따뜻하기를 바라며 축배를 들겠습니다. 신랑 신부가 선창하면 '위하여'라고 해 주세요.",
        "이제 모두 잔을 들어 주세요! 신랑 신부가 선창하면 다 함께 '위하여!'라고 힘차게 외쳐 주세요!"   /* ★[REF_GUIDED_1024 검토 163] 4(207) = 빌린 대사(SS 46 «신랑 신부가 선창 … 다 함께 '위하여!'라고 외쳐» · 따옴표는 화면 글에 남긴다) */
      ] } },
    /* 테이블 인사 여는 말(131) — 2 = S 원본 2부 끝(«이것으로 모든 순서를 마치겠습니다»는 닫는 인사가 이미 말해 뺐다) · 끝 «다 돌고 나면, 단체 사진으로 이어집니다.»는 지금 글(TABLE_NEXT_1014) */
    /* ★[NARR_R9_1018 라운드 9 2026-10-18] 3 = U1 원본 «폐회식» 테이블 인사 예고 두 문장 — 우리 식순에 없는 «아울러, 사진촬영 후,» · «와 양가부모님»만 뺐다(③ · 두 분만 돌고 사진은 그 뒤) · 띄어쓰기 */
    /* ★[R11_SRC_1018 라운드 11 2026-10-18] 위 2(S 원본 2부 끝)가 기본 글(예시 1 · D.NARR.tableIn)이 됐다 — 옛 기본(우리 글)을 걷었다 ·
       예시 2 자리는 비운다(이름 '' · 그 자리를 고른 초안은 같은 글인 예시 1 로 흐른다 · 소리 190 은 RETIRED · 번호 보존) · 3 은 그대로라 고른 초안의 뜻이 안 바뀐다 */
    /* ★[REVIEW4_1018 인스타 섹션 검토 20 · 사장님 «테이블 멘트가 2개뿐 · 최소 4개»] 4 «다정하게» = 자료 UU 53(사회자 이재련 릴스 · 축배 바로 뒤 · 소리 받아쓰기 + 화면 자막) —
       주어 «신랑 신부가»를 넣었다(사회자가 «저희»처럼 생략한 말 ②) · «또»는 감사 인사를 안 고른 날 틀린 말이라 뺐다(④) · «너무»는 화면 자막 그대로 ·
       5 «잔잔하게» = 자료 RR 119 ~ 128(«… 일일이 찾아뵙고 인사를 올려야 도리겠습니다만, 형편상 이 자리를 빌려 인사를 올리겠습니다») — 테이블을 못 도는 날의 말이라 «올려야 도리겠습니다만, 형편상 이 자리를 빌려»를 뺐다(③ · 우리는 돈다) · 주어를 넣었다 ·
       둘 다 끝 «다 돌고 나면, 단체 사진으로 이어집니다.»는 지금 글(TABLE_NEXT_1014) · 2 자리(190 RETIRED)는 그대로 비운다 · ★[REVIEW26_1023 검토 150-2 12)] 그 끝 문장은 검토 144-4 에서 걷었다(예시 글은 원문 문장만) · 지금 글이 맞다 */
    table: { lab: '테이블 멘트', names: ['담백하게', '', '격식 있게', '다정하게', '잔잔하게'],
      lines: { 'narr-table-in': [
        null,
        '신랑 신부께서 하객 여러분을 직접 찾아뵙고, 감사 인사를 드릴 예정입니다. 바쁘시더라도 조금만 기다리셨다가, 새로 시작하는 부부에게 많은 격려와 덕담 부탁드립니다.',
        '여러분, 신랑 신부가 테이블마다 직접 찾아뵈면서 감사 인사를 드릴 예정입니다. 축하한다고, 행복하라고 한마디씩 해 주시면 너무 좋을 것 같습니다.',
        '곧이어 신랑 신부가 직접 하객 여러분이 계신 곳으로 찾아가 인사드리겠습니다. 맞이하실 때에는 많은 축하와 격려 말씀 부탁드립니다.'   // ★[REVIEW5_1018 검토 53] 5 = 자료 WW10(블로그 2부 폐식 · 테이블을 도는 날의 말 그대로 · «신랑, 신부가» → «신랑 신부가» · «내빈 여러분들이» → «하객 여러분이» 같은 호칭) — 옛 5(RR 를 뒤집어 쓴 글)를 걷었다(녹음 전)
      ] } }
  };
  /* when[n − 1](S) = 그 예시가 «맞는 날» — 아닌 날은 칩에 없고 고른 값이 있어도 예시 1 로 흐른다(값은 지우지 않는다 · 다시 맞는 날이면 그대로) */
  /* names 는 배열 또는 함수(S) — 화촉처럼 서는 분마다 지금 글(예시 1)의 결이 달라 이름이 판마다 다를 때 · 빈 이름('')은 그 판에 없는 예시 */
  function narExNames(S, k) { var e = NAR_EX[k]; return !e ? [] : (typeof e.names === 'function' ? e.names(S || {}) : e.names); }
  /* ★★[EX_ROLE_HIDE_1122 2026-11-22 사장님 «축가 멘트 눌러도 변경이 없는데?»] 축가 · 축사에서 «누가»(부르시는 · 하시는 분)를 고른 날은 엔진이 역할 한 줄로 여는 말을 바꾼다(ROLE_SHIP_1117 roleSwapOf · 역할 줄이 이긴다) —
       그날 멘트 예시 칩은 눌러도 소리 · 글이 안 바뀌어 칩 줄을 숨긴다(기본 판만 · 엔진 결과는 그대로) · 덕담은 고른 예시가 이기므로 해당 없음 */
  function exRoleWins(S, k) { S = S || {}; if (S.course !== 'open') return false; if (k === 'song') return !!(songWhoOf(S) || songSelfOf(S)); if (k === 'speech') return !!speechWhoOf(S); return false; }
  function narExOk(S, k, n) { var e = NAR_EX[k], nm = narExNames(S, k); if (!e || !(n >= 1) || n >= nm.length || !nm[n]) return false; if (exRoleWins(S, k)) return false; var w = e.when && e.when[n - 1]; return (!w || !!w(S || {})) && (!e.need || !!e.need(S || {}, n)); }   // ★[REVIEW_166_1030 검토 166 B12] need = 이 판에서 실제로 쓰는 줄이 그 칩에 있나
  /* ★[BASE_SWAP_1023 검토 156] 맞절 · 화촉(어머님) 기본과 예시 2 의 자리를 맞바꿨다 — exv 2 가 없는 옛 초안에서 고른 «1»(옛 예시 2 = 지금 기본)은 0 으로 읽는다.
     빌더는 불러올 때(_applySaved) 같은 옮기기를 하고 exv 2 를 적는다 · 고르지 않은 옛 초안은 새 기본을 따른다(사장님 뜻) */
  /* 옛 초안 = 식순 화면이 저장한 S(늘 entryScene 을 싣는다) 중 exv 2 가 없는 것 — 엔진 · 검사가 손으로 만든 S(entryScene 없음)와 미리듣기 주소는 새 차례로 읽는다 */
  function exSwapped(S, k) { return !!(S && S.entryScene != null && +S.exv !== 2 && (k === 'matjeol' || (k === 'candle' && candleWhoOf(S) === 'mothers'))); }
  function narExOf(S, k) { var v = Math.floor(+((S && S.narEx) || {})[k] || 0); if (v === 1 && exSwapped(S, k)) v = 0; return narExOk(S, k, v) ? v : 0; }
  function narExList(S, k) { return narExNames(S, k).map(function (nm, i) { return [i, nm]; }).filter(function (x) { return x[0] === 0 || narExOk(S, k, x[0]); }); }
  /* 같은 글은 한 소리 — 그 글이 처음 나온 자리의 번호(편지 맺는 말: 예시 2 · 3 이 같은 글 → 둘 다 -ex2) */
  /* ★[EX_SLUG_MOVED_1018 검토 75] 쉬는 소리 번호(RETIRED · 번호 보존)를 다시 쓰지 않는다 — 그 자리에 새 글이 오면 새 이름으로(FILES 맨 끝) */
  var EX_SLUG_MOVED = { 'narr-ring-out-ex4': 'narr-ring-out-ex9' };
  function exSlugAt(slug, i) { var s = slug + '-ex' + (i + 2); return EX_SLUG_MOVED[s] || s; }
  function narExSlugN(k, slug, n) { var L = (NAR_EX[k] && NAR_EX[k].lines[slug]) || [], t = L[n - 1]; return t ? exSlugAt(slug, L.indexOf(t)) : ''; }
  function narExSlug(S, k, slug) { var n = narExOf(S, k); return (n && narExSlugN(k, slug, n)) || slug; }
  var NAR_EX_BY = {}; Object.keys(NAR_EX).forEach(function (k) { Object.keys(NAR_EX[k].lines).forEach(function (sl) { NAR_EX_BY[sl] = k; }); });
  /* 엔진(ritual-cue build 끝)이 줄마다 묻는다 — 이 줄에 고른 예시 소리가 있으면 그 slug · 없으면 '' */
  function narExKey(slug) { return NAR_EX_BY[slug] || ''; }   // [MOOD_FIT_1018] 줄 slug → 예시 순간 키
  function narExCue(S, slug) { var k = NAR_EX_BY[slug], n = k ? narExOf(S, k) : 0; return n ? narExSlugN(k, slug, n) : ''; }
  /* 소리 목록(녹음 대본 · FILES 대조 · 검사) — 같은 글은 한 번 */
  function narExClips() {
    var out = [];
    Object.keys(NAR_EX).forEach(function (k) { var e = NAR_EX[k];
      Object.keys(e.lines).forEach(function (sl) { var L = e.lines[sl], who = /^narr-candle-in-/.test(sl) ? sl.replace('narr-candle-in-', '') : '';
        L.forEach(function (t, i) { if (!t || L.indexOf(t) !== i) return; var nm = narExNames(who ? { candleWho: who } : {}, k)[i + 1] || '';
          out.push({ k: k, lab: e.lab, base: sl, slug: exSlugAt(sl, i), n: i + 1, name: nm, text: t }); }); }); });
    return out;
  }
  function narExKeys() { return Object.keys(NAR_EX); }

  /* ★★[MOOD_1018 인스타 섹션 검토 7판 67 · 68 · 사장님 10/18 «A만 반영하자» · «이런 틀은 그대로»] 나레이션 분위기 — ① 고르기 코스 카드 아래 칩 한 줄.
       다섯 중 하나를 누르면 아래 표대로 입장 멘트(entry) · 안내 멘트(guestEx) · 소개 멘트(pvEx) · 순간마다 «○○ 멘트»(narEx)를 한 번에 넣는다(값 0 = 예시 1).
       새 글은 없다 — 이미 있는 칩을 한 번에 누르는 일 · 순간 쪽 칩은 그대로 하나씩 바꿀 수 있다(바꾸면 «바꾼 곳 있음»).
       화촉은 서는 분마다 칩 이름 결이 달라 표도 서는 분마다 · 코스가 분위기를 미리 누르지 않는다(사장님 16:44 · B 안 함) ·
       «지금 그대로»(keep) = 예시 1 · 코스 입장 그대로. 고른 법(같은 이름 칩 → 가장 가까운 결 → 조회가 많은 원문)은 docs/handoff/insta-find.md 검토 68.
       ★[MOOD_FIT_1018 검토 69] 표만으로 겹치는 이음새는 ritual-cue moodFit 이 뒤 순간을 다음 예시로 넘긴다(분위기를 고른 날만) */
  var MOOD_KEYS = ['keep', 'plain', 'formal', 'warm', 'moving', 'bright'];
  var MOOD_NAME = { keep: '지금 그대로', plain: '담백하게', formal: '격식 있게', warm: '다정하게', moving: '뭉클하게', bright: '밝고 힘차게' };
  var MOOD = {
    plain: { entry: 'A', guestEx: 0, pvEx: 0, narEx: { open: 2, candle: { mothers: 0, fathers: 1, parents: 1, others: 0 }, matjeol: 4, welcome: 0, vow: 0, thanks: 0, ring: 0, declare: 0, bless: 0, speech: 0, song: 0 /* [SONG_DEF_NN_1023] 예시 1 이 «유쾌하게»가 돼 담백은 4 «축하공연이 있겠습니다» */, letter: 0, letterParent: 0, tribute: 1, close: 0, toast: 2, table: 0 } },
    formal: { entry: 'C', guestEx: 3, pvEx: 0, narEx: { open: 1, candle: { mothers: 2, fathers: 0, parents: 0, others: 1 }, matjeol: 0, welcome: 3, vow: 1, thanks: 2, ring: 1, declare: 1, bless: 1, speech: 1, song: 3, letter: 0, letterParent: 3, tribute: 4, close: 3, toast: 1, table: 2 } },
    warm: { entry: 'E', guestEx: 1, pvEx: 0, narEx: { open: 3, candle: { mothers: 2, fathers: 3, parents: 3, others: 3 }, matjeol: 3, welcome: 1, vow: 2, thanks: 1, ring: 2, declare: 0, bless: 3, speech: 1, song: 1, letter: 1, letterParent: 1, tribute: 3, close: 1, toast: 0, table: 3 } },
    moving: { entry: 'D', guestEx: 1, pvEx: 0, narEx: { open: 4, candle: { mothers: 1, fathers: 3, parents: 3, others: 2 }, matjeol: 2, welcome: 0, vow: 3, thanks: 1, ring: 3, declare: 2, bless: 3, speech: 1, song: 4 /* [SONG_DEF_NN_1023] 뭉클은 5 «따뜻하게» */, letter: 3, letterParent: 2, tribute: 0, close: 1, toast: 2, table: 4 } },
    bright: { entry: 'B', guestEx: 2, pvEx: 0, narEx: { open: 0, candle: { mothers: 0, fathers: 1, parents: 1, others: 0 }, matjeol: 0, welcome: 1, vow: 2, thanks: 1, ring: 2, declare: 3, bless: 2, speech: 3, song: 4 /* [SONG_DEF_NN_1023] 밝고 힘차게 = 예시 1(옛 3 · 같은 글) */, letter: 1, letterParent: 1, tribute: 3, close: 1, toast: 3, table: 3 } }
  };
  /* [MOOD_1018 검토 73] 분위기를 고른 날 두 분 몫 «참고 예시» 맨 위에 둘 결(RITUAL_REF kyeol) */
  /* ★[REVIEW22_1018 인스타 섹션 검토 130-1] 다정 · 뭉클의 축사 여는 말 175(«두 사람을 위해 준비된») → 174(«축하의 메시지를 전하는») ·
       다정의 덕담 3(173 → 206 «오늘을 위해 덕담을 준비해 주신») → 4(194 → 195 · 선언이 있는 날 moodFit 이 이미 고르던 짝) —
       «위해 … 준비»가 덕담 받는 말 · 축사 · 축가 여는 말로 4분 안에 네 번 나오던 것(활용형이 달라 붙은 줄 겹침 검사가 못 셌다) · 새 녹음 없음 · 173 ↔ 206 짝은 밝게에 그대로 */
  var MOOD_REF = { plain: ['담백', '짧게'], formal: ['격식', '담백'], warm: ['다정', '장면 하나'], moving: ['장면 하나', '그리움', '다정'], bright: ['유머+진심', '다정'] };
  function moodOf(S) { return (S && MOOD_NAME[S.mood]) ? S.mood : ''; }
  /* 표의 순간 값(화촉은 지금 서는 분 칸) — 0 은 넣지 않는다(예시 1) */
  function moodNarEx(S, key) { var m = MOOD[key], out = {}; if (!m) return out;
    Object.keys(m.narEx).forEach(function (k) { var v = m.narEx[k]; if (v && typeof v === 'object') v = v[candleWhoOf(S)] || 0; if (v && NAR_EX[k]) out[k] = v; });
    return out; }
  /* 지금 S 의 분위기 몫 네 칸(입장 · 안내 · 소개 · 순간 멘트) — «바꾼 곳 있음»은 이것을 고른 때 찍어 둔 값(S.moodBase)과 칸마다 대조한다 */
  function moodPart(S) { var n = {}; Object.keys((S && S.narEx) || {}).forEach(function (k) { var v = +S.narEx[k] || 0; if (v) n[k] = v; });
    return { entry: (S && S.entry) || DEF.entry, guestEx: +(S && S.guestEx) || 0, pvEx: +(S && S.pvEx) || 0, narEx: n }; }
  function moodDiff(a, b) { if (!a || !b) return false; if (a.entry !== b.entry || a.guestEx !== b.guestEx || a.pvEx !== b.pvEx) return true;
    var ks = {}; Object.keys(a.narEx || {}).concat(Object.keys(b.narEx || {})).forEach(function (k) { ks[k] = 1; });
    return Object.keys(ks).some(function (k) { return (+(a.narEx || {})[k] || 0) !== (+(b.narEx || {})[k] || 0); }); }
  /* 분위기 넣기 — opt.noEntry = 두 분이 입장 인사를 고쳐 쓰거나 확정했으면 입장 칸은 그대로(글을 덮지 않는다) */
  function moodApply(S, key, opt) { opt = opt || {};
    if (key === 'keep') { S.mood = 'keep'; return S; }
    var m = MOOD[key]; if (!m) return S;
    S.mood = key; S.exv = 2;   // [BASE_SWAP_1023]
    if (!opt.noEntry) S.entry = m.entry;
    if (m.guestEx) S.guestEx = m.guestEx; else delete S.guestEx;
    if (m.pvEx) S.pvEx = m.pvEx; else delete S.pvEx;
    var ne = moodNarEx(S, key); if (Object.keys(ne).length) S.narEx = ne; else delete S.narEx;
    return S; }
  /* «지금 그대로»로 돌아가기 — 분위기가 넣은 값만 걷는다(예시 1 · 코스 입장) */
  function moodClear(S, opt) { opt = opt || {}; var ex = exampleOf(S && S.pickFrom);
    delete S.narEx; delete S.guestEx; delete S.pvEx; if (!opt.noEntry) S.entry = (ex && ex.set && ex.set.entry) || DEF.entry; return S; }

  /* ── 남는 장면(«그날 남는 사진» · 코워크 1장 고침) — 준비한 순서는 무엇을에 따라 ── */
  var FREE_SHOT = { video: '함께 보며 웃는 하객들', etc: '두 분이 준비한 순간', gift: '선물을 건네받는 두 분', speech: '말하는 분을 보며 웃는 두 분' };   // [FREE_ETC]
  /* ★★[PHOTO_SCENE_1031 검토 173 · 사장님 아이디어 · GPT 4라운드 · 녹음 0 · 영상 새로 만들지 않음(사장님 «영상은 참고만 · 그대로»)]
     순간마다 «이 순간에 담을 수 있는 장면» — 대표 장면 1 + 다른 장면 2 + 설명 한두 줄 + 대표 그림(실사 사진 1장 · SCENE_PHOTO_1101 · 옛 판은 장면 영상의 한 장면).
     원천은 여기 하나 — 식순 화면(① 미리 보기 창 · ② 접힌 줄) · 마이페이지(summary.scenes) · 관리 화면(summary.photo · 작가 화면)이 같은 값을 읽는다.
     ★«남는 장면»(shotOf · 마이페이지 한 줄)은 대표 장면 문구 그대로다. 컷 수 · 빠짐없는 촬영 약속은 쓰지 않는다(금지 문구 목록은 scripts/audit/photo-scene.mjs BAN).
     img: 사진 파일 이름(assets/video/moments/scene/<이름>.webp · -640.webp) · null = 그림 보류(글만).
     ★★[SCENE_PHOTO_1101 검토 181 · 사장님 «영상 캡처 말고 GPT 실사 · 무드 맞춰 · 1장»] 그림은 이제 영상에서 뽑지 않는다 — 같은 커플 · 같은 공간 실사 사진 19장(사진 판 photo1101).
     파일 이름 = 장면 id(콜론 → 하이픈 · _close → close · letter:each 는 letter 를 같이 쓴다). 오픈 전 실제 스튜디오 촬영본으로 같은 이름에 덮어쓰기만 하면 된다(그때 SCENE_V · SCENE_SRC_V 를 올린다).
     영상 VIDEO_V 가 바뀌어도 사진은 다시 뽑지 않는다(scripts/build-scene-frames.mjs --check 는 사진 판 · 파일 · 크기를 잰다).
     판 갈래: vow «감사문» · letter «서로에게» · tribute «인사만»(TRIB_NO_HUG_1030). 화촉 담당 · 축가 부르는 분 · 인사 대상은 식순 값 그대로(여기서 다시 고르지 않는다).
     ★편지 «서로에게»도 그림을 둔다(letter 사진을 같이 쓴다) — 편지 사진은 신부가 읽고 신랑이 곁에서 듣는 장면이라 부모님이 나오지 않는다(부모님께 판 · 서로에게 판 모두 맞다). */
  var SCENE_V = '1101g';   // ★[SCENE_EXTRA_195 검토 195 · 사장님 23:13 «임시로 3장 정도 · 눌러야 열리게»] 11장면에 -2(예전 C판 · 어두운 판) · -3(처음 판 · 맞절만 F판을 잘라 좌우 반전) · 1장째는 지금 F판 그대로 · 옛 값 1101f   // 장면 데이터 · 그림 판(사진을 바꾸면 이 값을 올린다 — 주소 꼬리 ?v= · scripts/build-scene-frames.mjs --check 가 잰다) · ★[SCENE_PHOTO_1101F 검토 184 · 사장님 «A2 공간으로 · 우선 임시»] 보이는 9순간(SCENE_SHOW · 11장)은 아이보리 실크 드레이프 F판 · 안 보이는 8순간은 C판 그대로 · 옛 값 1101c(어두운 C안 · SCENE_PHOTO_1101C · 안 보이는 8순간에 그대로) · 1101a(밝은 판 · 01:40 보류)
  var SCENE_SRC_V = 'photo1101f';   // [SCENE_PHOTO_1101] 그림 원천 = 사진 판(옛 값 1025e = 영상 프레임)
  var SCENE_LABEL = '연출 장면 · 실제 예식 사진 아님';
  /* ★★[SCENE_AT_194 검토 194 · 사장님 «두 곳 중 한 곳에만» → 이벤트를 처음 고르는 화면에만] 고객 화면에서 장면 사진이 보이는 곳 — 한 군데 스위치.
       'pick' = ① 순간 고르는 화면(미리 보기 창 · 기본 접힘 «장면 사진 N» → 누르면 펼침 · 여러 장 넘겨 보기) · 'step' = ② 순간 쪽 «이 순간에 담을 수 있는 장면»(펼친 채 · 넘겨 보기) ·
       어느 쪽이든 보이는 글은 사진 아래 «사진의 구도와 수는 …» 한 줄 · 대표 장면 · 설명은 사진의 대체 글(alt)로만(검토 193) · 관리 · 작가 화면(sceneList)은 그대로 */
  var SCENE_AT = 'pick';
  /* [SCENE_N_194] 장면마다 사진 수 — 1장째는 <img>.webp(지금 사진 그대로) · 2장째부터 <img>-2.webp · <img>-3.webp(각각 -640 판) · 사진이 오면 이 수만 올린다(없는 수는 1) */
  var SCENE_N = { candle: 3, entry: 3, matjeol: 3, vow: 3, 'vow-thanks': 3, ring: 3, song: 3, letter: 3, tribute: 3, 'tribute-nohug': 3, toast: 3 };   // ★[SCENE_EXTRA_195] 고르는 화면에 보이는 9순간(SCENE_SHOW · 판 둘 포함 11장면) — 오픈 전 실사로 같은 이름에 갈아 끼울 임시
  var PSCENE = {
    guest: { rep: '자리에 모여 이야기하는 하객', alt: ['웰컴 음료를 든 손', '앉아 예식을 기다리는 모습'], desc: '오신 분들이 자리를 잡고 이야기를 나누는 모습을 담아요. 두 분의 입장 전, 하객들이 함께하는 시간이에요.', img: 'guest' },
    prevideo: { rep: '영상을 함께 보는 하객의 뒷모습', alt: ['영상을 바라보는 얼굴', '스크린과 하객 전경'], desc: '두 분의 영상을 함께 보는 하객들의 모습을 담아요.', img: 'prevideo' },
    candle: { rep: '초에 불을 밝히는 손', alt: ['참여하신 분들의 모습', '점화 뒤 마주하는 모습'], desc: '초에 불을 밝히는 손과 참여하신 분들의 모습을 담아요. 누가 서시는지는 두 분이 정한 구성에 따라 달라져요.', img: 'candle' },
    entry: { rep: '나란히 걸어오는 두 분', alt: ['걷는 표정', '앞에 도착해 함께 선 모습'], desc: '함께 걸어 들어오는 모습부터 앞에 나란히 서는 순간까지 담아요.', img: 'entry' },
    matjeol: { rep: '마주 보고 몸을 숙이는 두 분', alt: ['절하기 전 마주 선 모습', '일어난 뒤 눈맞춤'], desc: '서로 마주 보고 인사하는 모습과, 절 전후 마주하는 표정을 담아요.', img: 'matjeol' },
    welcome: { rep: '하객을 바라보며 인사하는 두 분', alt: ['말하는 사람의 표정', '곁에서 듣는 배우자'], desc: '하객께 감사 인사를 전하는 두 분과 그 곁의 표정을 담아요.', img: 'welcome' },
    vow: { rep: '서약을 읽는 사람과 듣는 배우자', alt: ['서약서를 잡은 손', '낭독 전후 마주하는 모습'], desc: '서로에게 약속을 읽고 듣는 모습을 담아요.', img: 'vow' },
    'vow:thanks': { rep: '하객을 향해 감사문을 읽는 두 분', alt: ['글을 읽는 표정', '감사문을 쥔 손'], desc: '오늘 와 주신 분들께 감사문을 읽는 모습을 담아요.', img: 'vow-thanks' },
    ring: { rep: '상대 손에 반지를 끼우는 손', alt: ['교환 전후 서로 보는 표정', '반지를 끼운 두 손'], desc: '서로의 손에 반지를 끼우는 장면을 중심으로 담아요. 교환 전후 마주하는 표정도 함께 살펴요.', img: 'ring' },
    declare: { rep: '선언 뒤 축하받는 두 분과 하객 전경', alt: ['선언문을 읽는 분', '선언을 듣는 두 분의 표정'], desc: '성혼 선언을 듣는 두 분과, 선언 뒤 축하를 나누는 모습을 담아요.', img: 'declare' },
    bless: { rep: '말씀을 전하는 부모님과 듣는 두 분', alt: ['듣는 두 분의 표정', '말씀 뒤 마주하는 모습'], desc: '부모님이 마음을 전하는 모습과 두 분이 듣는 표정을 담아요.', img: 'bless' },
    free: { rep: '축하의 말을 전하는 분과 듣는 두 분', alt: ['원고와 마이크를 쥔 손', '축사 뒤 마주하는 표정'], desc: '가까운 분이 준비한 말을 전하는 모습과 두 분이 듣는 표정을 담아요.', img: 'free' },
    song: { rep: '축가에 귀 기울이는 하객', alt: ['노래하는 분', '노래를 마친 뒤의 표정'], desc: '노래하는 모습과 마음을 기울여 듣는 표정을 담아요. 노래하시는 분의 구성에 맞춰 장면이 달라져요.', img: 'song' },
    letter: { rep: '편지를 펼쳐 든 손', alt: ['듣는 사람의 표정', '낭독 뒤 마주하는 모습'], desc: '편지를 읽는 모습과 그 마음을 듣는 사람의 표정을 담아요.', img: 'letter' },
    'letter:each': { rep: '편지를 읽고 듣는 두 분', alt: ['편지를 쥔 손', '낭독 뒤 마주하는 모습'], desc: '서로에게 쓴 편지를 읽고, 그 마음을 듣는 모습을 담아요.', img: 'letter' },
    tribute: { rep: '부모님과 고마움을 나누는 두 분', alt: ['고른 방식의 인사', '안아 드리는 모습'], desc: '부모님께 다가가 고마움을 전하는 모습을 담아요. 두 분이 고른 인사 방식에 맞춰 진행해요.', img: 'tribute' },
    'tribute:nohug': { rep: '부모님께 인사하는 두 분', alt: ['인사하는 옆모습', '인사를 마친 뒤 마주하는 모습'], desc: '부모님께 다가가 고마움을 전하는 모습을 담아요. 두 분이 고른 인사 방식에 맞춰 진행해요.', img: 'tribute-nohug' },
    table: { rep: '한 테이블 하객과 눈을 맞추는 두 분', alt: ['이야기하는 얼굴', '다음 테이블로 함께 이동'], desc: '두 분이 테이블을 찾아가 하객과 눈을 맞추고 이야기하는 모습을 담아요.', img: 'table' },
    toast: { rep: '각자 자리에서 잔을 드는 하객과 두 분', alt: ['잔을 든 두 분', '함께하는 하객의 표정'], desc: '각자 자리에서 잔을 드는 모습과 두 분의 축하 장면을 담아요.', img: 'toast' },
    _close: { rep: '하객을 향해 마지막 인사를 드리는 두 분', alt: ['인사 전 하객을 바라보는 모습', '박수 보내는 하객과 공간'], desc: '본식을 마치며 하객께 인사하는 모습을 담아요. 전체 단체사진은 이 뒤에 별도로 이어져요.', img: 'close' }
  };
  /* 판에 맞는 장면 열쇠(장면 id) — 없으면 '' (옛 «준비한 순서» 판 · 걷은 순간) */
  function sceneId(k, S) {
    if (k === 'welcome' && thanksOn(S)) return 'vow:thanks';   // ★[THANKS_SWAP_1122] 감사문 장면(열쇠 · 그림 이름은 옛 판 그대로)
    if (k === 'letter' && chipOf('letter', S) === 'each') return 'letter:each';
    if (k === 'tribute' && hugOff(S)) return 'tribute:nohug';
    if (k === 'free' && FREE_KIND[chipOf('free', S)] !== 'speech') return '';
    if (k === 'midvid') return '';   // [SPEECH_SONG_1115] 식중 영상 장면 표는 아직 없다(옛 free 영상 갈래와 같이 FREE_SHOT)
    return PSCENE[k] ? k : '';
  }
  function sceneImg(id) { var x = PSCENE[id]; if (!x || !x.img) return null; var n = x.img; return { src: '/assets/video/moments/scene/' + n + '.webp?v=' + SCENE_V, small: '/assets/video/moments/scene/' + n + '-640.webp?v=' + SCENE_V, asset: 'scene/' + n, from: SCENE_SRC_V }; }   // [SCENE_PHOTO_1101] 파일 이름 = PSCENE.img(장면 id 꼴) · from = 사진 판
  function sceneImgs(id) { var x = PSCENE[id]; if (!x || !x.img) return []; var n = x.img, c = Math.max(1, +SCENE_N[n] || 1), out = [];   /* [SCENE_N_194] 여러 장 */
    for (var i = 1; i <= c; i++) { var f = i === 1 ? n : n + '-' + i; out.push({ src: '/assets/video/moments/scene/' + f + '.webp?v=' + SCENE_V, small: '/assets/video/moments/scene/' + f + '-640.webp?v=' + SCENE_V, asset: 'scene/' + f }); }
    return out; }
  function sceneOf(k, S) { var id = sceneId(k, S), x = id && PSCENE[id]; if (!x) return null;
    return { id: id, k: k, rep: x.rep, alt: x.alt.slice(), desc: x.desc, img: sceneImg(id), imgs: sceneImgs(id), kind: '연출', label: SCENE_LABEL, hold: !x.img, v: SCENE_V }; }
  /* 저장한 순간만 실제 차례 — 식전(하객 맞이 · 식전 영상) → 본식(bodySeq) · 작가 화면 · 마이페이지 한 벌 */
  function sceneList(S) {
    var out = [], pre = ['guest'].concat(onOf(S, 'prevideo') ? ['prevideo'] : []), body = bodySeq(S);
    pre.concat(body).forEach(function (k, i) { var x = sceneOf(k, S); if (!x) return;
      x.pre = !!PRE[k]; x.order = i + 1; x.n = k === 'guest' ? '하객 맞이' : nameOf(k, S); x.pick = scenePick(k, S); out.push(x); });
    return out; }
  /* 장면을 바꾸는 선택값(재확인 표시의 열쇠) — 순간 · 대상 · 인사 동작만(음악 · 멘트는 넣지 않는다) */
  function scenePick(k, S) {
    if (k === 'candle') { var cw = candleWhoOf(S), cl = (CANDLE_WHO.filter(function (c) { return c[0] === cw; })[0] || [])[1]; return '서는 분 ' + (cl || cw || ''); }
    if (k === 'letter') return '받는 분 ' + chipOf('letter', S);
    if (k === 'tribute') return '인사 ' + (hugOff(S) ? '인사만' : '인사와 포옹') + (crossTribute(S) ? ' · 서로의 부모님께' : '');
    if (k === 'song') return '부르는 분 ' + (S && S.songBy === 'self' ? '두 분' : '가족 · 친구');
    if (k === 'vow') return '서약';   // [THANKS_SWAP_1122] 서약 카드는 늘 서약
    if (k === 'welcome' && thanksOn(S)) return '감사문';
    if (k === 'declare') return '읽는 분 ' + (declTitleOf(S) || '');   // [DECL_TITLE_1031] 호칭 코드(글자 없는 값 · «그 밖의 분» 글은 넣지 않는다)
    return ''; }
  /* ★★[SCENE_DRAMA_ONLY 검토 182 · 사장님 11/01 10:08 «극적인 장면이 연출되는 이벤트 말고는 사진 칸 굳이 다 넣을 필요 없다»]
     고객 화면(① 미리 보기 창 · ② 접힌 줄 · 확대 · «순간마다 담을 수 있는 장면» 링크 · 마이페이지 «예식 순서에서 남는 사진»)은 이 9순간만(판 갈래 포함 · 순간 열쇠 기준).
     빠진 8곳(하객 맞이 · 식전 영상 · 인사말 · 성혼 선언 · 덕담 · 축사 · 테이블 인사 · 닫는 인사)은 PSCENE · 그림을 지우지 않는다 — 관리 · 작가 화면(sceneList · summary.shots)은 전체 그대로.
     마이페이지(mypage.html)는 이 파일을 읽지 않아 같은 목록을 한 벌 둔다 — scripts/audit/photo-scene.mjs 가 둘을 대조한다. */
  var SCENE_SHOW = ['candle', 'entry', 'matjeol', 'vow', 'ring', 'song', 'letter', 'tribute', 'toast'];
  function sceneShow(k) { return SCENE_SHOW.indexOf(k) > -1; }
  function sceneSig(S) { return sceneList(S).map(function (x) { return x.id + (x.pick ? '=' + x.pick : ''); }).join('|'); }
  function shotOf(k, S) { var _sc = sceneOf(k, S); if (_sc) return _sc.rep;   /* ★[PHOTO_SCENE_1031] 남는 장면 = 대표 장면(원천 SCENE 하나) · 아래는 장면이 없는 옛 판만 */
    if (k === 'welcome' && thanksOn(S)) return '하객을 바라보며 읽는 두 분';   /* [THANKS_SWAP_1122] 감사문 판 */   /* ★[THANKS_SHOT_1013] 감사문을 고른 날 «남는 장면»(마이페이지 summary.scenes)이 서약 장면(«서로를 보며 약속하는 옆얼굴»)이었다 — oneOf(oneT)와 같은 갈래 */
    if (k === 'tribute' && hugOff(S)) return '부모님께 인사하는 두 분';   /* [TRIB_NO_HUG_1030] 인사만이면 «안기는 순간»이 없다 */
    return k === 'midvid' ? FREE_SHOT.video : k === 'free' ? FREE_SHOT[FREE_KIND[chipOf('free', S)]] : (CARDS[k] || {}).shot; }   // [SPEECH_SONG_1115]

  /* ── 도와주실 분(코워크 5-6) — 두 분 준비 · 마이페이지 준비 칸. [누가, 언제] ──
     ★«식사 자리로 안내할 분»은 예식 후 식사를 고른 날만이라 식순만으로는 모른다 — 마이페이지가 덧붙인다(mealGuide). */
  function helpersOf(S, opt) {
    opt = opt || {};
    var out = [];
    if (onOf(S, 'song') && S.songBy !== 'self') out.push(['축가를 불러 주실 분', '가까운 분 · 여럿이 함께 불러도 돼요']);   /* ★[NARROW_170_1030 검토 170 N2] «두 분이 직접»이면 부탁할 사람이 없다(MR 준비는 «보낼 것»에 그대로 · 166 B8 과 같은 판정) */   // [SONG_BACK_1011] MR 은 바로 위 «보낼 것»이 말한다(되풀이하지 않는다)
    if (onOf(S, 'free') && FREE_KIND[chipOf('free', S)] === 'speech') out.push(['축사해 주실 분', '가까운 분 한두 분(부모님 말씀은 덕담에서)']);   // [SPEECH_TILE_1012] 축가 줄과 같은 꼴
    else if (onOf(S, 'free') && FREE_KIND[chipOf('free', S)] !== 'video') out.push(['준비한 순서를 맡을 분', '담은 날 · 선물 전달 등을 하실 분']);   // 옛 초안의 선물 · 기타
    /* ★[RING_STAGE 2026-10-02 사장님 결정(R1-49)] 반지는 단상 위에 미리 놓아 둔다 — 건네는 사람이 없다. «반지를 건넬 아이나 가족» 줄은 걷었다([HELPER_WORDS 3-4(f)] 의 그 줄) · 되살리지 말 것 */
    out.push(['어르신을 모실 분', '사진 때 · 필요한 경우에만 · 한 분이 함께 맡아도 돼요']);   /* ★[NARROW_170_1030 N3] «양가 한 분씩»이 꼭 두 분을 세워야 하는 것처럼 읽혔다 */   // [R5-06] 바로 아래 «불러 모아 주실 분»과 같은 셈(사장님 «추천대로»)
    /* ★[H3_CALLER_HELPER 2026-09-26 코워크 최종판 5-2] 가족사진 «불러 모아 주실 분»(PHOTO_CALLER) — ③ · 마이페이지 «도와주실 분»에도.
       카드 이름은 «가족 · 친구 스냅»(#864 · GROUP_TIME_WORD) — 옛 이름 «단체 사진»으로 가리키지 않는다. */
    out.push(['가족사진 때 촬영하실 분들을 불러 모아 주실 분', '필요한 경우에만 · 한 분이 함께 맡아도 돼요 · 마이페이지 «가족' + NB + '·' + NB + '친구' + NB + '스냅»에 적어 두면 디렉터가 먼저 말씀드려요']);   // 카드 이름은 한 덩어리(1280 에서 «친구 / 스냅»으로 갈렸다)
    out.push(['축의 받을 분', '축의금을 받으실 때만 · 두 분이 정해요']);   // [HELPER_WORDS 3-4(f)]
    /* ★[MEAL_GUIDE_WORD_N06 2026-11-19 NIGHT20 #06 R3 · 대기 · 대표님 결정] 식사가 확인된 날(mealFull)만 «식사 자리» · 카페 · 미확인 날은 «예식 후 자리로 안내할 분» — 촬영 후 안내(319 · 카페 판)가 «식사»를 쓰지 않는 것과 같은 기준(meal 있음 · mealFull 아님) */
    if (opt.mealGuide) out.push([opt.mealFull === false ? '예식 후 자리로 안내할 분' : '식사 자리로 안내할 분', '예식 후 식사를 고른 날']);
    return out;
  }

  /* ★[PREP_LIST 2026-09-25 코워크 P8 · 사장님 «만듭니다»] 마이페이지 «두 분 준비 · 도와주실 분» 의 원천 — 빌더와 같은 prepOf.
     due = 예식 며칠 전까지(«사흘 전»이 적힌 것은 3 · 나머지는 7). 빌더가 저장할 때 summary.prep 로 싣는다
     (마이페이지는 이 파일을 싣지 않는다 — ritual-data 와 같은 까닭). */
  /* ★[WHY_NEIGHBOR 2026-09-25 코워크 추가전달 2-7] «이 자리인 까닭»은 이웃 순간을 담았을 때만 그 이름을 말한다.
     고정 글이라 편지를 안 담아도 «편지 앞이에요»가 나왔다. 이웃이 없으면 까닭만 말한다. */
  var WHY_ALONE = {
    bless: '부부가 된 두 분께 부모님이 건네는 첫 말씀이에요.',   // [WHY_BLESS 코워크 회신4 4-f] · [BLESS_AFTER_DECLARE] 선언을 뺐을 때 — «선언 바로 뒤»라 하지 않는다
    tribute: '부부가 된 뒤 처음 드리는 인사라서예요(한국 예식의 오랜 차례).',
    free: '축하 순서가 한자리에 모이는 자리예요.'   // [HEART_ORDER_1012] 종전 «마지막 큰 순간이 앞에 몰리지 않도록 뒤쪽에»(인사 뒤 자리)는 걷었다
  };
  /* [HEART_ORDER_1012] 이웃은 하나 또는 여럿(그중 하나라도 담았으면 이웃이 있다) — 인사의 이웃은 앞의 마음의 순간들 */
  var WHY_NEXT = { free: 'song' }, WHY_PREV = { bless: 'declare', tribute: ['bless', 'free', 'song', 'midvid', 'letter'] };   // [BLESS_AFTER_DECLARE] 덕담의 이웃은 이제 앞의 선언
  function _anyOn(S, ks) { return [].concat(ks).some(function (x) { return onOf(S, x); }); }
  function whyOf(k, S) {
    var c = CARDS[k]; if (!c || !c.why) return '';
    if (WHY_NEXT[k] && S && !_anyOn(S, WHY_NEXT[k])) return WHY_ALONE[k];
    if (WHY_PREV[k] && S && !_anyOn(S, WHY_PREV[k])) return WHY_ALONE[k];
    return c.why;
  }
  function prepList(S) {
    var out = [];
    ORDER.filter(function (k) { return onOf(S, k); }).forEach(function (k) {
      /* [R8-06 BLESS_SITE_PREP] 덕담 «원고 없이 부모님이 현장에서 바로»(빌더 S.mkc['p:bless:j'] = 'site' · j 는 prepOf 순번 · _mkItems 와 같은 꼴)면 원고 부탁을 목록에서 뺀다 —
         한눈에 보기에서만 빠지고 ① 개수 · ② 첫 쪽 · ④ · 마이페이지(summary.prep)는 받지 않을 원고의 마감을 계속 셌다. 원천 한 곳에서 거른다 */
      /* [SPEECH_SCRIPT 2026-10-07] 축사도 «원고 없이 현장에서 바로»면 원고 부탁을 뺀다(덕담과 같은 꼴 · 빌더 S.mkc['p:free:j']) */
      prepOf(k, S).forEach(function (q, j) { if ((k === 'bless' || (k === 'free' && FREE_KIND[chipOf('free', S)] === 'speech')) && (q[2] || 'send') === 'ask' && ((S && S.mkc) || {})['p:' + k + ':' + j] === 'site') return; out.push({ k: k, who: q[0], what: q[1], cat: q[2] || 'send', due: q[3] === undefined ? 7 : q[3], note: q[4] || '' }); });   /* [PREP_DUE] */
    });
    return out;
  }

  /* ★★[LISTEN_PAGE 2026-09-25 코워크 회신 4장 · 사장님 결정] ② 보고 듣기 · 순간 영상의 원천.
     SCENE      장면 영상이 없을 때 자리에 쓰는 한 줄(무엇이 보일지)
     VIDEO_READY 들어온 장면 영상 이름 — ★파일이 오면 이 목록에 이름만 더한다(① 카드 · ② · ④ 가 함께 바뀐다).
                 파일: /assets/video/moments/<이름>.mp4 (16:9 · 1280×720 · 6~10초 · 소리 없음 · [VIDEO_V8_0928]) + <이름>.webp(첫 장면)
     videoKeys  한 순간이 쓰는 장면 이름들(판에 따라 · 차례대로) — 케이크만 cake · 축배만 toast · 둘 다 cake → toast
     talkOf     사람이 말하는 자리의 글 카드(«여기서 … · 약 n분») — 보고 듣기는 그 자리를 기다리지 않고 3초 보여 주고 넘어간다 */
  /* ★[FLOWER_OFF_1013 2026-10-13 사장님] 부모님께 인사 장면 글은 꽃 없이(인사하고 안아 드려요 · [HUG_WORDS_1013]) — «꽃을 건네고» 되살리지 말 것 */
  var SCENE = {
    guest: '테이블에 앉는 하객들 사이로 촛불이 흔들려요', prevideo: '불을 낮춘 방 · 화면 빛을 받는 하객들의 뒷모습',
    candle: '두 손이 긴 초에 불을 옮겨요', entry: '문이 열리고 두 분이 함께 걸어 들어와요', matjeol: '마주 선 두 분이 천천히 고개를 숙여요' /* [MATJEOL_SPLIT_1013] */,
    welcome: '두 분이 마이크 하나로 차례로 인사해요', bless: '자리에서 마이크를 든 부모님 · 듣는 두 분의 뒷모습',
    vow: '마주 선 두 분 · 카드를 든 손', ring: '반지를 끼워 주는 두 손', declare: '촛불 속 테이블의 하객들이 박수를 쳐요',
    song: '노래하는 사람 · 귀 기울이는 얼굴들',   /* ★[SONG_ANYONE_WORDS_1013] 두 분이 직접 부르는 날도 참(SONG_SELF_1011) */   // [SONG_BACK_1011] ★[VIDEO_SET_1023] 이제 영상(song.mp4)이 있어 영상이 없을 때만 쓴다 · (옛 줄) 장면 영상이 아직 없다 — 영상이 오면 VIDEO_READY 에 이름만 더한다
    tribute: '두 분이 부모님께 인사하고 안아 드려요', free: '말하는 분을 보며 웃는 두 분' /* [SPEECH_TILE_1012] 축사 · 옛 «영상» 판은 영상(free.mp4)이 이 글 대신 나온다 · ★[VIDEO_SET_1023] 축사도 이제 영상(speech.mp4) */, letter: '편지를 펼쳐 든 손 · 듣는 사람의 어깨와 손',   /* [VIDEO_V8_0928] 장면 대본 v8 과 같게 — 첫인사 목례는 닫는 인사에만 · 준비한 순서는 부모님(사장님 결정) · 편지는 얼굴 없이 */
    cake: '두 손이 함께 나이프로 케이크를 잘라요', toast: '잔들이 함께 올라가요', _close: '두 분이 인사하고 · 하객들이 앞으로 모여요',
    table: '두 분이 테이블 사이를 걸어요 · 하객들이 자리에서 맞아요'   // [TABLE_GREET_1008] 장면 글 · ★[TABLE_VIDEO_1009 2026-10-09] 이제 영상(table.mp4)이 있어 다른 순간처럼 영상이 없을 때만 쓴다
  };
  var VIDEO_DIR = '/assets/video/moments/';
  /* ★[VIDEO_V 2026-10-23 사장님 «영상이 안 움직이는데 · 직접 확인해봐 · 개선까지»] 장면 영상 파일(mp4 · webp · 640 · end)은 같은 이름으로 바꿔 넣는다 — 주소 끝에 판 표시를 붙여
     열어 둔 탭 · 휴대폰이 옛 파일(옛 영상 · 옛 끝 장면)을 섞어 쓰지 않게 한다. moments 폴더 파일을 바꾸면 이 값을 함께 올린다(scripts/audit/asset-v.mjs 가 잰다). */
  var VIDEO_V = '?v=1116g';   /* ★[MID_OK_1116] 식중 영상(free.mp4 · webp · 640 · end) 새 판(L6 · 반지와 같은 마감) + 식중 첫 화면 그림을 한 값으로 · 옛 1116m:   /* ★[MID_OK_1116 2026-11-16 대표님 «좋아요»] 식중 첫 화면 그림 midvideo-640.webp(마이페이지 상영 영상 · 같은 폴더라 값을 올린다) · 옛 1115r:  ★[RING_OK_1115 2026-11-15 대표님 «손그림 좋네» · «영상도 완료하였으면 사이트 배포까지»] 반지 장면(ring.mp4 · webp · 640 · end)을 새 손 그림 영상으로 바꿨다 — 시작(반지가 약지 끝 마디) → 끝(약지 밑동 · 아래 손이 받침) · 카메라 고정 8초 · 다른 편은 그대로 */
  /* ★[VIDEO_IN_1003 2026-10-03 사장님 순간영상 v2 16편] 받은 mp4 그대로(H.264 High · 1280×720 · 30fps · 소리 없음 · faststart · 6~10초) +
     첫 장면 webp 두 벌(받은 표지 jpg = 첫 장면 · 1280 q80 · 640 q78 · encode-moment.sh 와 같은 값). 촬영표 17편 중 toast-pour 는 만들지 않았다(붓기 장면 없음 · 화면도 안 찾는다).
     _close 는 close · entry 는 entry → entry-look 차례(videoKeys). 이름을 빼면 그 순간은 글 한 줄(SCENE)로 돌아간다
     ★[THUMB_PICK 2026-10-03] ① 칸 그림(small · <이름>-640.webp · 칸에서만 쓴다)은 고른 장면 · 창과 영상 첫 장면(poster · <이름>.webp)은 늘 첫 장면:
       candle  9.8초          첫 장면은 초가 꺼져 있다 · 끝은 두 초 다 켜짐
       entry   8.0초          첫 장면은 손과 부케 가까이 · 문으로 들어오는 두 분
       toast   2.5초          사장님 지정 · 두 분이 잔을 가슴 높이로 든 장면(10/9 v8)
       tribute 2.8초          어머님을 안는 신부 · 곁의 신랑(자른 판 기준)
                              ★★[TRIB_HUG_CROP_1014 2026-10-14 사장님 «추천대로» · FLOWER_OFF_1013] 받은 v8 판의 «꽃 건네기» 앞 반(5.2초 컷 앞)을 자르고
                                부케를 든 오른쪽 손을 잘라(왼쪽 위 928×522 → 1280×720) «안기» 반만 남겼다(4.27초) — 칸 그림도 새로(옛 칸 그림은 부케가 보였다).
                                꽃 없이 안기는 새 영상이 오면 같은 이름으로 바꾼다(KEEP_CARD 없이 · 넷째 값으로 칸 그림을 고른다)
       prevideo 7.7초         사장님 지정 · 화면을 보는 하객 뒷모습
       나머지  첫 장면        (끝 장면은 주인공이 빠진다 · 덕담 뒷모습 · 편지 손 · 닫는 인사 발)
       ★초는 v8 받은 원본 기준(10/9 · 종전 v2 표의 6.0 · 2.0 · 6.0 은 옛 판) · 고른 다섯 편의 칸 그림은 그 원본에서 뽑아 둔 그대로다(tribute 만 10/14 자른 판에서 다시).
     ★[VID_MOVE_NOW 2026-10-09 사장님 «열자마자 움직일 수 있게»] 영상은 앞의 멈춘 구간(편마다 0.10~3.10초)을 잘라 가볍게(CRF 24 · 합 65.0MB → 21.2MB) 다시 구웠다 — 첫 장면(poster)은 자른 판의 첫 장면.
       다시 구울 때: 고른 다섯 편은 KEEP_CARD=1 sh scripts/video/encode-moment.sh 받은파일.mp4 <이름> · 나머지는 KEEP_CARD 없이(칸 그림 = 새 첫 장면) · 칸 그림을 새로 고르면 넷째 값(자른 뒤 기준 초)
     ★★[VIDEO_SET_1023 2026-10-23 사장님 «마지막 검수 거치고 문제없으면 홈페이지에 구현»] 유화판 17편으로 바꿨다(guest · prevideo · candle · entry · entry-look · welcome · vow · ring · declare · bless · speech · song · letter · tribute · close · toast · table).
       이 판은 마감(유화 결 · 끊김 보정 · 제목 두 줄 · 앞 자르기)이 끝난 파일이다 — encode-moment.sh 로 다시 굽지 않는다(smooth-dups 가 매끄러운 24fps 판에 잔상을 만든다).
       칸 그림(-640)은 모두 첫 장면 · 위 THUMB_PICK 표(KEEP_CARD)는 옛 v8 판 기록이다. 편마다 <이름>-end.webp(끝 장면) 하나가 더 있다 [VID_REST_END]. cake · free 는 옛 판 그대로(끝 장면만 새로 뽑았다).
     ★★[VID_CADENCE_1023 2026-10-23 사장님 «성혼선언 영상 끊기는 거 같은데 · 다른 영상들도 확인해 봐»] 원본은 사람을 2 · 3장마다 한 번 그리는 일이 잦다 — 성혼선언 · 닫는 인사 · 입장 · 서약 · 축가(30fps 로 늘린 옛 판) ·
       감사 인사 · 하객 맞이 · 식전 영상 · 테이블 인사를 원래 박자 24fps 로 다시 마감했다(사람 그림이 바뀌는 장만 남기고 사이를 움직임 따라 새로 그림). 검사 = video-start ⑥.
     ★[RING_SLIDE_1023 · CANDLE_LIGHT_1023 2026-10-23 사장님 «반지를 끼워 줘야 하는 거 아니야»] 반지 = 약지 끝에서 밑동까지 끼워 주는 장면(끝 장면 = 약지 밑동) ·
       화촉 = 꺼진 두 초에 불을 옮겨 붙이는 장면(옛 판은 첫 장면부터 불이 켜져 있었다).
     ★[RING_TITLE_CLEAR_1023 2026-10-23 사장님 «반지 영상 좀 더 디테일하게 검토해 봐 · 처음부터 끝까지»] 반지 판은 손을 화면 위쪽으로 올려 다시 잡았다 — 옛 판은 반지가 약지 끝에서 미끄러지는 0 ~ 4초가
       제목 두 줄(가운데 아래) 바로 밑이라 글자에 가려 보이지 않았다. 제목 자리는 17편 모두 같게 두고 그림을 옮겼다.
     ★[LETTER_TITLE_1023] 편지 판은 3.8초부터 편지지가 제목 자리로 내려온다 — 제목만 3초에 걷기 시작한다(다른 편은 5초 · 자리는 같다).
     ★[TOAST_MEDIUM_1023 2026-10-23 사장님 «하객과 함께 위하여 · 건배하고 · 마시고 · 쳐다보고» · «정원이 30명인데 인원이 너무 많아 보이면 안 되지» · «뒤에 사람들은 주인공들을 바라봐야지»]
       축배 판 = (하객이 잔을 든 채) 잔 부딪기 → 한 모금 → 서로 바라보기 → 다시 하객 쪽. 넓은 판은 두 분이 작아 허리 위 중간 크기(1.25배)로 당겨
       보이는 하객을 열 명 안팎 · 모두 두 분 쪽(뒷모습 · 옆얼굴)만 남겼다. 신랑이 렌즈를 보는 앞 1.2초는 잘랐다 · 칸 높이 10%(_VFY · 들어 올린 잔이 위 끝에 걸리지 않게).
       ★10/24 원색 판(SIGCOLOR_VIDEO_1024)으로 바꿨다 — 배경은 코발트 밤하늘 창 + 양옆 에메랄드 나무 · 같은 1.25배 · 같은 자르기.
     ★[CLOSE_HAND_FIX_1023 2026-10-23 사장님 «디테일 좀 챙기자»] 닫는 인사 7.7 ~ 8.0초(185 ~ 193장) 맞잡은 손 아래 손 하나가 생겼다 사라졌다 — 그 장들만 손 둘레를 앞뒤 장 사이 움직임으로 다시 그렸다(나머지 장 · 첫 장면 · 끝 장면은 그대로).
     ★[MATJEOL_V1_1023 2026-10-24 사장님 «맞절은 그냥 전에 만든 이걸로 하자 · 지금 것보다 이 구조가 더 괜찮은 것 같아»] 맞절 판 = 처음 만든 판(하객 뒷모습이 앞에 · 두 분이 가운데 커튼 빛 앞).
       그 판은 1.7 ~ 3.2초에 신랑이 손을 내밀었다가 흔드는 동작이 끼어 있어(맞절과 상관없는 손짓) 그 앞을 잘라 «손을 가슴에 얹고 숙이는» 데서 시작한다(80장부터 · 5.7초).
       제목은 3.5초에 걷기 시작(드레스 위에 오래 남지 않게).
     ★[SIGCOLOR_VIDEO_1024 2026-10-24 사장님 «처음 레퍼런스 틀(원색) · 고정 시그니처 색 파랑과 초록» · «뒤에 사람들은 주인공들을 바라봐야지» · «무빙이 애매하다»]
       편지 · 부모님께 인사(tribute) · 덕담(bless) · 축사(speech) · 축배 다섯 편 = 원색 그림 확정본(코발트 · 에메랄드 면 · 실제 테이블 차림)에서 만든 판 · 카메라 완전 고정(편마다 0.2% 안쪽).
       뒤 하객이 중간부터 렌즈 쪽으로 돌아앉는 자리(부모님께 인사 양옆 테이블 · 축사 뒤 가운데 두 사람)는 그 자리만 앞 0.25 ~ 1.1초(두 분 쪽을 보던 장)를 천천히 되풀이해
       끝까지 주인공 쪽을 보게 했다(신랑 옷 · 친구 손 · 카드는 그 장 그대로). 6초 판 넷은 제목을 3.5초에 걷는다.
     ★[SIGCOLOR_VOW_1024 2026-10-24] 서약도 같은 원색 판 — 오후 햇살 자국이 든 수레국화 파랑 벽 · 에메랄드 벤치 · 하객 넷은 끝까지 신부의 카드 쪽(렌즈 0).
       신랑이 읽고 카드를 내리면 신부가 카드를 들어 읽는다(4초 무렵 신랑 손이 화면 아래로 나간다 · 차례가 넘어가는 그림). 칸 높이 60%(VOW_FY_1024 · 하객 테이블이 잘리지 않게).
     ★[NO_END_FREEZE_1024 2026-10-24 사장님 «입장 8초짜리 영상인데 6초부터 멈춰 있어» · «전부 8초 · 끝부분에서 멈춰 있는 영상은 없게»] 장면 영상은 8초 안팎 · 끝까지 움직인다.
       끝에 멈춘 구간이 있던 판은 움직이는 부분을 8초에 고르게 편다(사이 그림은 앞뒤 장 움직임으로 만든다 · 속도 0.85배 이상) · 남는 정지는 맨 끝 0.3초 안. 입장 = 0.91배(7초 → 8초).
     ★★[FINAL17_1025 2026-10-25 사장님 «하나하나 확인 · 문제없으면 홈페이지에 구현»] 17편 최종판(위 판 설명은 기록) — 입장은 10/25 한 컷 판(사선 햇살 속 통로를 걸어오는 두 분 · 하객 각자 다른 박자로 박수 · 천천히 다가감 · 문 장면 없음) · 축배는 10/25 새 판(하객이 모두 두 분 앞 · 창 쪽 빛 · 하객 보며 위하여 → 서로 보며 짠 · 하객은 짝지어 짠 · 한 모금은 각자 다른 때 · 레드와인 · 천천히 다가감) · 서약 · 덕담 · 부모님께 인사는 전판 그림(오후 빛 · 파란 벽 · 크림 커튼)에
       한국인 하객을 채우고 하객 얼굴은 붓질로 뭉갰다(표정을 그리지 않는다) · 축사 · 편지는 밤 판 그대로.
       서약 = 앵글 한 번 전환(0 ~ 4초 창 역광 와이드 → 4 ~ 8초 신부 어깨 너머 신랑 · 두 컷 모두 아주 느리게 다가감 · 제목은 3초에 걷는다).
       부모님께 인사 = 아버님이 신부 등 위쪽에 손을 얹어 토닥임 · 테이블 인사 = 이 테이블 하객만 인사를 받고 다른 테이블은 식사 · 박수 없음 ·
       하객 맞이 = 초록 원피스 하객이 빼 둔 의자 앞에서 그대로 앉음(의자 관통 없음) · 앞 테이블 · 꽃 · 초는 첫 장면에 고정(늘었다 줄었다 하지 않게). */
  var VIDEO_READY = ['guest', 'prevideo', 'candle', 'entry', 'entry-look', 'welcome', 'bless', 'vow', 'ring', 'declare', 'tribute', 'free', 'letter', 'cake', 'toast', 'close', 'table', 'speech', 'song'];   // [TABLE_VIDEO_1009] 2026-10-09 사장님 «table 넣어» — 테이블 인사 영상(v8 묶음 · 10초) · ★[VIDEO_SET_1023 2026-10-23 사장님 «홈페이지에 구현»] 유화판 17편 — 축사(speech) · 축가(song) 장면 영상이 더해졌다(cake · free 는 옛 판 그대로)
  function videoKeys(k, S) {
    if (k === 'cake') return ['cake'];   // [CAKE_TOAST_SPLIT] 두 순간 · 두 영상
    if (k === 'toast') return ['toast'];
    /* ★[BOW_VIDEO_OFF 2026-09-26 코워크 회신5 4-7 · 연구 F02] 절 영상(entry-bow · tribute-bow)은 만들지 않는다 — AI 가 절 모양을 자주 틀린다.
       신랑 큰절도 인사 영상이 나온다(19편 → 17편). entry-bow · tribute-bow 이름은 되살리지 말 것.
       ★★[BALL_BOW_VIDEO_1023 2026-10-23 사장님 «맞절 부분은 브리저튼 맞절로 영상 넣어 줘 · 저기서 사진 남겨야 하니까» · «빈자리 없게» · «하객은 고개를 정면으로»] 맞절 순간만 예외 —
       entry-look 파일 자리에 «무도회 맞절» 영상을 넣었다(신랑: 왼손 뒷짐 · 오른손을 가슴에 얹으며 허리를 숙임 / 신부: 드레스 끝을 잡고 무릎을 굽힘 · 끝 3초는 사진 포즈 ·
       배경 = 두 에메랄드 기둥 사이 금빛 커튼 · 빈 의자 없이 하객이 모두 두 분을 본다). ritual-story 맞절 팁(BALL_BOW_TIP_1013 · 자료 EE 3)과 같은 동작이다.
       파일 이름(entry-look)은 그대로 둔다 — 순간 · 칸 · 검사가 이 이름을 본다. 큰절(tribute-bow)은 여전히 만들지 않는다. */
    if (k === 'entry') return ['entry'];   // [MATJEOL_SPLIT_1013] 바라보기 영상(entry-look)은 맞절 순간으로 옮겼다 — 같은 영상이 두 순간에서 되풀이되지 않게
    if (k === 'matjeol') return ['entry-look'];   // [MATJEOL_SPLIT_1013 · BALL_BOW_VIDEO_1023] 맞절 순간 = 무도회 맞절 영상(파일 이름은 entry-look 그대로)
    if (k === 'tribute') return ['tribute'];
    if (k === '_close') return ['close'];
    if (k === 'table') return ['table'];   // ★[TABLE_VIDEO_1009 2026-10-09 사장님 «table 넣어»] 테이블 인사도 영상 — 10/8 «영상 없음(장면 글 한 줄)»을 뒤집었다
    if (k === 'midvid') return ['free'];   // [SPEECH_SONG_1115] 식중 영상 장면 = free.mp4(옛 영상 갈래 그대로)
    if (k === 'free') { var fk = FREE_KIND[chipOf('free', S)]; return fk === 'video' ? ['free'] : fk === 'speech' ? ['speech'] : []; }   // ★[VIDEO_SET_1023] 축사 갈래는 축사 장면 영상(speech.mp4) · 옛 «영상» 판만 free.mp4 · 선물 · 기타는 장면 글 — [SPEECH_TILE_1012] «축사에는 장면 영상이 없다»(10/12)는 영상이 생겨 뒤집었다
    if (AFTER_CLOSE[k]) return [];   // [TABLE_GREET_1008] 닫는 인사 뒤 순간 중 영상이 없는 것은 장면 글(SCENE) 한 줄 · table 은 바로 위에서 영상
    return [k];
  }
  /* [POSTER_SMALL 2026-09-26 코워크 최종판 3-5] small = 칸용 첫 장면(640px · encode-moment.sh 가 함께 굽는다) — 칸은 영상을 돌리지 않는다 */
  function videoOf(name) { return VIDEO_READY.indexOf(name) < 0 ? null : { mp4: VIDEO_DIR + name + '.mp4' + VIDEO_V, poster: VIDEO_DIR + name + '.webp' + VIDEO_V, small: VIDEO_DIR + name + '-640.webp' + VIDEO_V, rest: VIDEO_DIR + name + '-end.webp' + VIDEO_V }; }   /* ★[VID_REST_END 2026-10-23] rest = 끝 장면 사진 — 영상이 끝나면 첫 장면이 아니라 끝 장면에 머문다(입장 · 닫는 인사가 되감기처럼 보이지 않게 · order-preview _vidRest) */
  function firstVideo(k, S) { var ks = videoKeys(k, S); for (var i = 0; i < ks.length; i++) { if (videoOf(ks[i])) return videoOf(ks[i]); } return null; }
  function secTxt(x) { return x < 55 ? ('약 ' + Math.max(10, Math.round(x / 10) * 10) + '초') : ('약 ' + Math.round(x / 60) + '분'); }
  /* [THANKS_SWAP_1122] 순간 설명 한 줄 — 감사 인사 자리가 감사문 판이면 감사문 설명(CARDS.welcome.oneT) · 그 밖은 CARDS[k].one */
  function oneOf(k, S) { var c = CARDS[k]; if (!c) return ''; if (k === 'tribute' && hugOff(S)) return '부부가 되어 처음 부모님께 고마움을 전해요.';   /* [TRIB_NO_HUG_1030] 인사만 */
    if (k === 'midvid' || (k === 'free' && FREE_KIND[chipOf('free', S)] === 'video')) return MID_ONE;   // [SPEECH_SONG_1115]   /* ★[MID17_NAME 2026-11-07] ② 머리 한 줄 — 축사 설명이 영상 날에 나오지 않게 */
    return (k === 'welcome' && thanksOn(S) && c.oneT) ? c.oneT : (c.one || ''); }
  /* [SPEECH_TILE_1012] 칸 이름 — 축사 칸(free)에 옛 초안의 영상 · 선물 · 기타가 켜져 있으면 옛 이름 «준비한 순서»(새로 담으면 늘 축사 · 빌더 opTgl) */
  function nameOf(k, S) { if (k === 'free' && S && onOf(S, 'free') && FREE_KIND[chipOf('free', S)] !== 'speech') return FREE_KIND[chipOf('free', S)] === 'video' ? MID_NAME : '준비한 순서';   /* [NO_SHOW_1116] 무대 갈래 이름 걷음 */ if (k === 'welcome' && thanksOn(S)) return CARDS.welcome.nT;   /* [THANKS_SWAP_1122] */ return CARDS[k] ? CARDS[k].n : k; }   /* ★[MID17_NAME 2026-11-07 재검증 재수정] 영상 갈래 = «식중 영상»(옛 초안만 · [SPEECH_SONG_1115] 새 식중 영상은 따로 넣고 빼는 순간 midvid · midMigrate 가 옮긴다) · 선물 · 기타(옛 초안)는 «준비한 순서» 그대로 */
  function talkOf(k, S) {
    var fk, n, p = 0;
    try { p = (partsOf(k, S) || [])[1] || 0; } catch (e) { p = 0; }
    switch (k) {
      case 'welcome': return thanksOn(S) ? '두 분이 하객께 감사문을 읽어요 · ' + secTxt(p || 100) : '두 분이 하객께 감사 인사를 해요 · ' + secTxt(p || 30);   // [THANKS_SWAP_1122]
      case 'bless': return '부모님이 덕담을 전해요 · 약 1분씩';   // [B2_GEUL_23] 설명형   // ★[R2_BLESS_TALK_1014] ④ 는 끝의 «· 약 …»를 떼고 «말하는 시간 한 분 약 1분씩»을 붙인다 — «한 분 1분쯤»이면 시간을 두 번 말했다(«씩»이 한 분 몫) · [LINE_R1_1014] «약 3분»(시간 표 합)은 한 분이 하시는 날 3분으로 읽혔다 · 카드 · 준비 줄 · ④ 대본과 같은 말
      case 'vow': return '두 분이 서약을 읽어요 · ' + secTxt(p || 100);   // [THANKS_SWAP_1122] 서약은 늘 서약
      case 'declare': { var dw = declBy(S); return (declParent(S) ? dw + '께서' : dw ? dw + josaOf(dw, '이', '가') : '선언하실 분이') + ' 성혼 선언문을 읽어요 · ' + secTxt(p || 15); }   // [DECL_TITLE_1031] 부모님은 «께서»   // [DECLARE_BY_PERSON] 늘 사람이 읽는다 · [DECLARE_ANYONE] 두 분이 적은 분
      case 'tribute': { var t = chipOf('tribute', S); if (t === 'none') return '';
        return (crossTribute(S) ? '두 분이 서로의 부모님께 고마운 말을 전해요' : '두 분이 부모님께 고마운 말을 전해요')   /* [TRIB_ONE_SAY] */ + ' · ' + secTxt(p || 30); }
      case 'letter': return (chipOf('letter', S) === 'each' ? '두 분이 서로에게 쓴 편지를 읽어요' : '두 분이 각자 부모님께 쓴 편지를 읽어요') + ' · ' + secTxt(p || 120);
      case 'song': return '축가 한 곡 · 연습에서는 건너뛰어요';   // [SONG_BACK_1011] 영상 · 기타 판 준비한 순서와 같은 꼴
      case 'toast': { var _tx = (S && S.tx) || {};   /* ★[TOAST_SAY_TALK_1013] 축배 한마디를 적었으면 그 말과 함께(자료 AA 6-1 · 감사 한 문장 + 구호) */
        /* ★[B2_FIX_NA_51 2026-11-06 재검증 재수정] 적은 분 기준 — 두 분 다 · 한 분만(«신부 한마디 뒤 두 분이 …») · 아무도(한마디 말 없이) · 시간 값은 종전 그대로 */
        var _tg = !!String(_tx['toast.g'] || '').trim(), _tb = !!String(_tx['toast.b'] || '').trim();
        return _tg && _tb ? '두 분이 한마디와 함께 «위하여!»를 외치면 하객이 함께 답해요 · 약 20초' : (_tg || _tb) ? (_tg ? '신랑' : '신부') + ' 한마디 뒤 두 분이 «위하여!»를 외치면 하객이 함께 답해요 · 약 20초' : '두 분이 «위하여!»를 외치면 하객이 함께 답해요 · 약 10초'; }   // [TOAST_COUPLE 2026-09-26 코워크 회신5 3-2] ② 말하는 자리 카드
      case 'midvid': return chipLabel('midvid', S) + ' · 연습에서는 건너뛰어요';   // [SPEECH_SONG_1115]
      case 'free': fk = FREE_KIND[chipOf('free', S)]; n = chipOf('freeLen', S);
        if (fk === 'speech') return '축사하실 분이 축하의 말을 전해요 · 약 ' + n + '분';   // [SPEECH_WORDS_1013] 카드 설명과 같은 «전해요»   // [SPEECH_TILE_1012]
        return chipLabel('free', S) + ' · 연습에서는 건너뛰어요';
    }
    return '';
  }

  return {
    SCENE: SCENE, VIDEO_DIR: VIDEO_DIR, VIDEO_READY: VIDEO_READY, videoKeys: videoKeys, videoOf: videoOf, firstVideo: firstVideo, talkOf: talkOf, oneOf: oneOf, secTxt: secTxt,
    prepList: prepList, whyOf: whyOf, PREP_CAT: PREP_CAT, dueWord: dueWord, studioOf: studioOf, goodsOf: goodsOf, TRIB_ACT: TRIB_ACT, GOODS_COST: GOODS_COST, BOUQUET: BOUQUET, BOUQUET_LINE: BOUQUET_LINE, savedOk: savedOk,
    ORDER: ORDER, ALWAYS: ALWAYS, PRE: PRE, PICKABLE: PICKABLE, RETIRED: RETIRED, OFFER: OFFER, SECTIONS: SECTIONS, CARDS: CARDS, AFTER_CLOSE: AFTER_CLOSE, LATE_ORDER: LATE_ORDER, POST_SEC: POST_SEC, setPost: setPost, postSec: postSec, capEx: capEx, capSec: capSec, capOver: capOver, capLeft: capLeft, capNeed: capNeed, capMsg: capMsg, CAP_MSG: CAP_MSG, APART: APART, TABLE_SEC: TABLE_SEC, tableN: tableN, bodyOrder: bodyOrder,   // [TABLE_GREET_1008]
    CHIPS: CHIPS, DEF: DEF, CANDLE_WHO: CANDLE_WHO, candleWhoOf: candleWhoOf, exSwapped: exSwapped, EXAMPLES: EXAMPLES, TIME: TIME, WALK: WALK /* [WALK_HALF_1106] */, TOAST_SEC: TOAST_SEC /* [TOAST_EST60_1106] */, NOTICE: NOTICE, NAR: NAR, DAYMIN: DAYMIN, RANGE: RANGE,
    FREE_KIND: FREE_KIND, SHORT_MIN: SHORT_MIN, heavy: heavy, chipLabel: chipLabel, labelOf: labelOf, crossTribute: crossTribute, hugOff: hugOff, HUG_SEC: HUG_SEC, shotOf: shotOf, countOf: countOf, countNo: countNo, COUNT_MSG: COUNT_MSG, CNT_PICK: CNT_PICK, CNT_LONG: CNT_LONG, CNT_MAX: CNT_MAX, CNT_LONG_MAX: CNT_LONG_MAX, bodyRaw: bodyRaw, tableSecOf: tableSecOf, tableFull: tableFull, tableCut: tableCut, tableEachTxt: tableEachTxt, PSCENE: PSCENE, SCENE_SHOW: SCENE_SHOW, sceneShow: sceneShow, SCENE_V: SCENE_V, SCENE_SRC_V: SCENE_SRC_V, SCENE_LABEL: SCENE_LABEL, sceneId: sceneId, sceneOf: sceneOf, sceneImg: sceneImg, sceneImgs: sceneImgs, SCENE_AT: SCENE_AT, SCENE_N: SCENE_N, sceneList: sceneList, sceneSig: sceneSig, helpersOf: helpersOf,
    MID_NAME: MID_NAME,
    midMigrate: midMigrate, pairSet: pairSet, pairOf: pairOf, PAIR: PAIR,   /* [SPEECH_SONG_1115] */
    thanksOn: thanksOn, thanksSet: thanksSet, thanksMigrate: thanksMigrate, WALT: WALT, THANKS_TIME: THANKS_TIME,   /* [THANKS_SWAP_1122] */
    BLESS_WHO: BLESS_WHO, GUEST_WHO: GUEST_WHO, SONG_SELF: SONG_SELF, MID_TONE: MID_TONE, blessWhoOf: blessWhoOf, speechWhoOf: speechWhoOf, songWhoOf: songWhoOf, songSelfOf: songSelfOf, midToneOf: midToneOf, whoLabel: whoLabel,   /* [NARR_ROLE_1115] */   /* [MID17_NAME] 빌더 ① 식중 영상 칸 · 알림이 같은 이름을 쓴다 */
    chipOf: chipOf, setChip: setChip, nameOf: nameOf, exampleOf: exampleOf, applyExample: applyExample, sameAsExample: sameAsExample,
    onOf: onOf, toastMode: toastMode, migrateCakeToast: migrateCakeToast, seqOf: seqOf, bodySeq: bodySeq, picked: picked, partsOf: partsOf, textSec: textSec, bodySec: bodySec, span: span, spanText: spanText, tableSec: tableSec, POST_FLOW: POST_FLOW, postOf: postOf, postDur: postDur, postLine: postLine, rng: rng,
    momentLabel: momentLabel, peakOf: peakOf, level: level, prepOf: prepOf, noticeOf: noticeOf, noticeFull: noticeFull, noticeList: noticeList, slotText: slotText, originOf: originOf,
    flowSegs: flowSegs, flowPeak: flowPeak, flowEnv: flowEnv, flowSVG: flowSVG, flowLv: flowLv, FLOW_LV: FLOW_LV, peakLine: peakLine, PEAK_NONE: PEAK_NONE, orderParts: orderParts, prepCount: prepCount, prepOpt: prepOpt, PREP_WHERE: PREP_WHERE, prepLine: prepLine, VOICE_KIND: VOICE_KIND, guestReader: guestReader, voiceKind: voiceKind, voiceLab: voiceLab, FEATURE: FEATURE, voiceState: voiceState,
    TILE: TILE, tileOf: tileOf, SAMPLE: SAMPLE, sampleOf: sampleOf, firstSentences: firstSentences, sampleS: sampleS, CHOOSE_AT_LISTEN: CHOOSE_AT_LISTEN, NB: NB, josaOf: josaOf,
    declBy: declBy, DECL_HINT: DECL_HINT, DECL_MAX: DECL_MAX, DECL_TITLES: DECL_TITLES, DECL_ASKED: DECL_ASKED, DECL_OTHER_HINT: DECL_OTHER_HINT, DECL_OTHER_NOTE: DECL_OTHER_NOTE, DECL_TONE_HEAD: DECL_TONE_HEAD, declLabel: declLabel, declTitleOf: declTitleOf, declParent: declParent, declHon: declHon, declInText: declInText, declSeatText: declSeatText, declInSlug: declInSlug, declSeatSlug: declSeatSlug, declBlessAsk: declBlessAsk, declBlessKey: declBlessKey, declBlessOf: declBlessOf,   // [DECL_TITLE_1031]
    DECL_STUDIO: DECL_STUDIO, DECL_STUDIO_CHIP: DECL_STUDIO_CHIP, DECL_STUDIO_IN: DECL_STUDIO_IN, DECL_LINE_MAX: DECL_LINE_MAX, DECL_LINE_CAP: DECL_LINE_CAP, DECL_STUDIO_DUE: DECL_STUDIO_DUE, DECL_LINE_HINT: DECL_LINE_HINT, DECL_SCENE_HINT: DECL_SCENE_HINT, DECL_STUDIO_TODO: DECL_STUDIO_TODO, declTitles: declTitles, declStudio: declStudio, declLineText: declLineText, declStudioText: declStudioText, declDateText: declDateText, DECL_REC_RULES: DECL_REC_RULES, declRecText: declRecText, DECL_STUDIO_A: DECL_STUDIO_A, DECL_STUDIO_B: DECL_STUDIO_B, DECL_STUDIO_SIGN: DECL_STUDIO_SIGN,   // [DECLARE_STUDIO_1129] · [DECL_REC_SUNGHON_1129]   // [DECLARE_ANYONE]
    MOOD: MOOD, MOOD_KEYS: MOOD_KEYS, MOOD_NAME: MOOD_NAME, MOOD_REF: MOOD_REF, moodOf: moodOf, moodNarEx: moodNarEx, moodPart: moodPart, moodDiff: moodDiff, moodApply: moodApply, moodClear: moodClear,
    NAR_EX: NAR_EX, narExOf: narExOf, narExOk: narExOk, narExList: narExList, narExSlug: narExSlug, narExCue: narExCue, narExKey: narExKey, narExNames: narExNames, narExClips: narExClips, narExKeys: narExKeys   // [EX_MANY_1017]
  };
});
