// 모먼트에디트 · 공용 AI 상담 위젯 (inquiry.html 예약 페이지 · mypage.html)
// 메인홈(index.html) 위젯과 같은 우측 중앙 아이콘(FAB) + 우측 드로어 디자인.
// 페이지별 설정: window.ME_ADV_PAGE = {
//   page: '예약'|'마이',                    ← /api/handoff 인계 브리핑에 표기
//   greeting: '첫 인사',
//   chips: [{ label:'질문', sched:true? }], ← 빠른질문. sched:true면 신비주의 스케줄 확인으로 라우팅
//   schedule: true|false,                   ← 예식일 가능 여부 질문을 /api/schedule-advisor로 자동 라우팅
//   customer: function(){return {name,stage,code}|null}  ← (마이) 인계 시 고객 식별 정보
//   kakaoUrl: 'URL' | function(){return 'URL'}  ← (선택) 카카오 문의 링크 재정의(마이=GAS KAKAO_URL·미설정 시 KB→메일 폴백)
//   share: { url:'https://…' }                  ← (선택) 공유 FAB 추가 — 링크만 공유(모바일 네이티브 시트·PC 복사, 메인홈과 동일 동작)
//   booking: { url:'/inquiry.html' }             ← (선택) 예약(상담 신청) 바로가기 FAB 추가(달력 아이콘 · 스택 맨 위)
//   sequence: 'trim'|'full'                      ← (선택) 진행 시간표 FAB 추가(시계 아이콘) — sequence-modal.js 로드 필요
// }
// 카톡 문의 동선: 별도 버튼 없이 이 위젯 안에서 — 드로어 하단 상시 링크 + AI가 못 풀 때 에스컬레이션 박스.
// 선택: /assets/advisor-kb.js 가 먼저 로드되면 escalation 설정(카카오 URL·상담시간)을 공유.
(function () {
  var CFG = window.ME_ADV_PAGE || {};
  var KB = window.MOMENT_ADVISOR_KB || null;
  var ESC = (KB && KB.escalation) || { kakaoUrl: 'https://pf.kakao.com/_CfxcxlX/chat', hours: '평일 10시 - 18시' };
  var PAGE = CFG.page || '예약';

  var css = ''
    + '.me-fab-stack{position:fixed;right:22px;top:50%;z-index:95;display:flex;flex-direction:column;align-items:center;gap:13px;transform:translateY(-50%);transition:opacity .55s var(--ease,ease),transform .55s var(--ease,ease)}'
    + '.me-fab-stack.hide{opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-50%) translateX(8px)}'
    + '.me-fab{display:flex;flex-direction:column;align-items:center;gap:4px;text-decoration:none;background:none;border:none;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}'
    /* 누끼 아이콘 — 원형 배경 없이 선 아이콘만(터치 영역 50px 유지) · 메인홈과 동일 */
    + '.me-fab-ico{width:50px;height:50px;display:flex;align-items:center;justify-content:center;background:none;border:none;box-shadow:none;color:var(--seal,#6B2A24);opacity:.85;transition:transform .3s var(--ease,ease),opacity .3s var(--ease,ease)}'
    + '.me-fab:hover .me-fab-ico{transform:translateY(-2px);opacity:1}'
    + '.me-fab-ico svg{width:22px;height:22px}'
    + '@media(max-width:680px){.me-fab-stack{right:6px}.me-fab-ico{width:46px;height:46px}.me-fab-ico svg{width:21px;height:21px}}'
    /* 아이콘은 항상 노출(누끼) — 스크롤 숨김 효과는 정신없어 제거 (2026-06-12 사용자 지시) */
    /* ★★[RAIL_OVERLAP_OK 2026-08-10 사용자 확인 · 2026-09-20 사장님 재확인] 이 레일이 본문 글자
       위에 겹치는 것은 **의도된 것이다.**
       > 사용자 원문: *"계획된거야"* (겹침 실측을 보고한 뒤의 답 · 2026-08-10)
       > 사장님 원문: *"우측 아이콘트랙은 손대지마 따로 여백을 두지도마 의도된거야"* (2026-09-20)
       ★고치지 말 것. 재는 사람마다 같은 결론에 닿아 같은 제안을 다시 들고 오게 되어 있다 —
         그러라고 여기 수치를 남긴다. 이미 두 세션이 각각 발견해 각각 고치려 했다.
       ★★그리고 2026-09-20 에 **네 번째로 되살아났다.** 이 주석은 멀쩡했고 merge-guard 의
         chk 도 그것을 지키고 있었는데도 그랬다. 원인이 드러났다 —
           ①종전 게이트는 «결정의 글»만 지켰다. 이 주석은 위젯 소스 안에 있고, 발견은
             index.html 을 «렌더해서 재는» 쪽에서 나온다. 재는 사람은 이 파일을 열 일이 없다.
           ②그리고 docs/handoff/design-round.md 가 §2-9 에서 「종결」이라 닫아 놓고
             세 줄 아래 §3 「다음 세션이 할 일」에서 **「다시 재라 · 선택지 3개를 내라」**고
             지시하고 있었다. round-protocol.md §6 은 제목이 아예 「보류」였다. 둘 다 닫았다.
         → 그래서 `scripts/audit/rail-overlap-intent.mjs` 를 만들었다. **극성이 거꾸로다** —
           겹침이 «사라지면» 붉는다. 누가 본문에 오른쪽 여백을 줘서 «고치면» 게이트가 잡는다.
       실측 (390px · 2026-08-10):
         글리프 띠 x 351~372 (탭 상자는 x 338~384 이지만 배경이 투명이라 칠해지는 것은 svg 뿐)
         본문은 x 20~370 → 글자가 **실제로** 아이콘에 닿는 줄: index 64 · inquiry 24 ·
         order-preview 1 · schedule 0 · mypage/guide 0(레일 없음). 합 89줄.
       ★'상자 기준'으로 세면 195개가 나온다 — 그건 과장이다. 탭 상자는 투명해 아무것도 안 가린다.
         이 둘을 섞어 세지 말 것(같은 이름의 두 숫자는 증명을 방해한다).
       ★해결책이라며 다시 오기 쉬운 것 셋과 그 결말:
         ①본문 오른쪽 여백 22~34px → 랜딩 폭이 통째로 바뀐다. 사용자가 '계획된 것'이라 했다.
         ②레일을 더 오른쪽으로/작게 → 탭 44px 규칙(check-tap-targets)이 깨진다.
         ③스크롤 자동 숨김 → **2026-06-12 사용자 지시로 이미 폐지**(바로 윗줄). 되살리지 말 것. */
    + '.me-adv-backdrop{position:fixed;inset:0;z-index:148;background:rgba(28,27,25,0.34);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0;visibility:hidden;transition:opacity .42s,visibility .42s}'
    + '.me-adv-backdrop.open{opacity:1;visibility:visible}'
    /* ★★[ADV_PANEL_TABOUT 2026-09-06 라운드 2 3번] 닫힌 패널이 «탭 순서»에 남아 있었다.
       transform 으로 밀어 두기만 하고 display:flex 를 유지하니, 화면 밖에 있어도
       닫기·질문 입력·전송 세 컨트롤이 계속 포커스를 받는다. 실측(inquiry.html · 실제 Tab 키):
       60스텝 중 57~59 가 «보이지 않는 패널 안»이었다. 키보드 사용자는 푸터를 지나
       아무것도 안 보이는 자리에서 세 번을 헤맨다. index.html 도 같은 위젯을 쓴다.

       고치는 방법은 visibility 다 — 이 값은 «포커스 가능»에서 제외된다.
       ★transition 에 visibility 를 함께 실어야 슬라이드가 살아 있다:
         닫을 때  transform 이 끝난 «뒤»에 숨긴다(.46s 지연)
         열 때    즉시 보이게 한다(.open 이 지연 0으로 덮는다)
       inert 대신 CSS 로 하는 이유 — JS 상태와 어긋날 일이 없다. 열림 표시가 .open 하나뿐이라
       그 클래스 하나로 «보임»과 «포커스 가능»이 같이 움직인다. */
    + '.me-adv-panel{position:fixed;top:0;right:0;bottom:0;z-index:150;width:452px;max-width:100vw;height:100vh;height:100dvh;background:var(--bg,#FAFAF8);border-left:1px solid var(--border,#DDD8D1);display:flex;flex-direction:column;overflow:hidden;transform:translateX(102%);visibility:hidden;transition:transform .46s cubic-bezier(0.16,1,0.3,1),visibility 0s linear .46s;will-change:transform}'
    + '.me-adv-panel.open{transform:translateX(0);visibility:visible;transition:transform .46s cubic-bezier(0.16,1,0.3,1),visibility 0s;box-shadow:-26px 0 72px rgba(28,27,25,0.20)}'
    + '.me-adv-panel:focus{outline:none}'
    /* [ADV_NOZOOM 2026-08-03] 여기 있던 `.me-adv-input{font-size:16px}`을 뺐다 — 죽은 규칙이었다.
       이 블록(36행)이 base `.me-adv-input`(아래) 보다 먼저 선언돼, 같은 특이도(0,1,0)에서
       나중에 온 base의 14px가 이겼다. 그래서 모바일에서도 14px로 렌더되고,
       iOS는 입력창 글자가 16px 미만이면 포커스 시 화면을 자동 확대한다(사용자 지적).
       → base를 16px로 올려 근본을 고쳤다. 여기에 다시 넣지 말 것(순서 때문에 또 죽는다). */
    + '@media(max-width:680px){.me-adv-panel{width:100vw;border-left:none}}'
    /* [ADV_PRINT] 인쇄할 때 떠다니는 버튼·패널이 종이에 그대로 찍혔다.
       parents.html 인쇄 미리보기에서 공유 FAB(46×46)이 편지 본문 위에 겹쳐 나왔다(스크린샷에서 발견).
       parents는 인쇄 스타일에서 nav·도구·푸터를 이미 감추는데 이 위젯만 빠져 있었다 —
       위젯 쪽에 두면 이 파일을 쓰는 네 페이지가 전부 같이 해결된다. */
    + '@media print{.me-fab-stack,.me-adv-panel,.me-adv-backdrop,.me-adv-fab{display:none !important}}'
    + '.me-adv-head{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;padding:22px 22px 19px;background:var(--bg,#FAFAF8);border-bottom:1px solid var(--hairline,rgba(28,27,25,0.18))}'
    + '.me-adv-head-t{display:flex;align-items:center;gap:13px}'
    + '.me-adv-seal{width:42px;height:42px;border-radius:50%;background:#fff;color:var(--seal,#6B2A24);border:1px solid rgba(107,42,36,0.28);display:flex;align-items:center;justify-content:center;font-family:var(--serif,Georgia,serif);font-size:15px;font-weight:500;letter-spacing:0.04em;flex:0 0 auto;box-shadow:0 2px 9px rgba(28,27,25,0.06)}'
    + '.me-adv-titles{display:flex;flex-direction:column;line-height:1.1}'
    /* [ADV_A11Y] 장식용 골드(#B89A75)가 글자에 쓰여 2.54:1이었다 → 읽는 골드 5.71:1.
       ★이 파일은 inquiry·mypage·order-preview·parents 네 페이지가 함께 쓴다(2026-07-27 확인).
         --gold-text를 정의한 페이지는 그 값을, 없는 페이지는 폴백 #7A5F37을 쓴다. */
    + '.me-adv-eyebrow{font-family:var(--serif,Georgia,serif);font-style:italic;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:var(--gold-text,#7A5F37);margin-bottom:4px}'
    + '.me-adv-title{font-family:var(--serif-ko,"Noto Serif KR",serif);font-size:19px;font-weight:500;color:var(--accent,#3A2D22);letter-spacing:0.01em;line-height:1.15}'
    /* [ADV_A11Y] 닫기 30×30 — 패널을 빠져나오는 유일한 버튼인데 가장 작았다 → 44px.
       아이콘 크기는 그대로 두고 히트영역만 넓힌다(모양 변화 없음). */
    + '.me-adv-close{background:none;border:none;cursor:pointer;color:var(--light,#75705F);padding:6px;line-height:0;border-radius:6px;transition:color .3s var(--ease,ease),background .3s var(--ease,ease);min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center}'
    + '.me-adv-close:hover{color:var(--accent,#3A2D22);background:rgba(28,27,25,0.05)}'
    + '.me-adv-close svg{width:18px;height:18px}'
    + '.me-adv-body{flex:1 1 auto;overflow-y:auto;overscroll-behavior:contain;padding:24px 22px 12px;display:flex;flex-direction:column;gap:14px;-webkit-overflow-scrolling:touch}'
    /* 메뉴는 위, 인사말 버블만 하단(입력창 쪽)으로 — 넘치면 auto가 0으로 접혀 정상 채팅 스크롤 (2026-07-07 사용자 지시) */
    + '.me-adv-greet{margin-top:auto}'
    + '.me-adv-msg{max-width:90%;font-size:14px;line-height:1.75;white-space:pre-wrap;word-break:keep-all;border-radius:12px;padding:12px 16px;font-family:var(--sans,sans-serif)}'
    + '.me-adv-msg.bot{align-self:flex-start;background:var(--bg2,#F5F3EF);color:var(--accent,#3A2D22);border-bottom-left-radius:4px}'
    + '.me-adv-msg.me{align-self:flex-end;background:var(--seal,#6B2A24);color:#fff;border-bottom-right-radius:4px}'
    + '.me-adv-typing{align-self:flex-start;display:inline-flex;gap:4px;padding:13px 15px;background:var(--bg2,#F5F3EF);border-radius:12px;border-bottom-left-radius:4px}'
    + '.me-adv-typing i{width:6px;height:6px;border-radius:50%;background:var(--gold,#B89A75);opacity:.5;animation:meAdvBlink 1.2s infinite}'
    + '.me-adv-typing i:nth-child(2){animation-delay:.2s}.me-adv-typing i:nth-child(3){animation-delay:.4s}'
    + '@keyframes meAdvBlink{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}'
    /* [ADV_INDEX_SYNC] index.html이 2026-08-01에 받은 상담 메뉴 개편을 이 파일에도 이식(2026-08-03).
       이 파일은 inquiry·parents·mypage·order-preview 네 페이지가 함께 쓰는데, 메인홈만 개편되어
       고객이 페이지를 넘나들 때 같은 패널이 다른 화면으로 보이고 있었다. 되돌리지 말 것.
       ─ 전폭 헤어라인 제거: 12줄이면 선이 12개. 이 브랜드의 주 표현수단인 여백을 12등분해 잘랐다.
       ─ 15px → 14px: 답변 버블(14px)보다 메뉴가 커서 위계가 뒤집혀 있었다. 메뉴는 내용과 같은 격.
       ─ 호버 --gold(#B89A75) → --seal: 구형은 호버하는 순간 2.54:1로 떨어져 AA 미달이었다(10.14:1).
       ─ :active 워시 추가: 폰엔 호버가 없다. 눌림 감각이 통째로 없었다.
       ─ margin -10px: 눌림 워시가 글줄 좌우로 번져야 누른 면적과 보이는 면적이 맞는다.
         글자는 칩의 padding-left:10px이 되받아 본문 22px 라인을 유지한다. */
    + '.me-adv-chips{display:flex;flex-direction:column;gap:2px;margin:2px -10px 0}'
    /* [ADV_KO_FALLBACK] 폴백을 'serif'(브라우저 기본)에서 'Noto Serif KR'로 넓힘(2026-08-03).
       order-preview.html은 :root에 --serif-ko를 정의하지 않아 이 파일의 국문 조판이
       그 페이지에서만 기기 기본 명조로 떨어졌다(iOS 애플명조 · 윈도 바탕 등 제각각).
       네 페이지 모두 Noto Serif KR 웹폰트를 이미 내려받고 있으므로 이름만 적어주면 맞는다.
       ※ 검사기 자체의 기본 serif가 같은 글꼴이라 헤드리스 렌더로는 차이가 안 보인다
         (글자폭 113.94px 동일 실측) — 이 폴백을 'serif'로 되돌리지 말 것. */
    /* [ADV_INDEX_SYNC] 한글을 Cormorant 이탤릭 대문자로 조판하던 자리. Cormorant엔 한글 글리프가
       없어 폴백으로 떨어지고, 거기 italic이 걸려 '가짜 기울임'이 되고, uppercase는 한글에 아무
       효과가 없었다. 색도 --gold(2.54:1)라 AA 미달. → 국문 소라벨 규격(--serif-ko·12px·0.08em·--sub). */
    + '.me-adv-chips-label{font-family:var(--serif-ko,"Noto Serif KR",serif);font-size:12px;font-weight:400;letter-spacing:0.08em;color:var(--sub,#5A554C);margin:10px 0 0}'
    + '.me-adv-chip{display:flex;align-items:center;justify-content:flex-start;gap:4px;width:100%;text-align:left;font-family:var(--serif-ko,"Noto Serif KR",serif);font-size:14px;font-weight:400;letter-spacing:0.01em;color:var(--accent,#3A2D22);background:none;border:none;border-radius:6px;padding:12px 10px;cursor:pointer;transition:color .3s var(--ease,ease),background .12s var(--ease,ease),padding-left .3s var(--ease,ease);line-height:1.5;word-break:keep-all}'
    + '.me-adv-chip:hover{color:var(--seal,#6B2A24);padding-left:18px}'
    + '.me-adv-chip:active{background:var(--bg2,#F5F3EF)}'
    /* [ADV_RAMP] 반px 12.5 → 13([TYPO_SCALE7]) · 라운드 30px → 999px 알약([SCALE_RADIUS6]는 2/4/6/8/12+999만 쓴다) */
    + '.me-adv-escoffer{align-self:flex-start;font-family:var(--serif-ko,"Noto Serif KR",serif);font-size:13px;color:var(--seal,#6B2A24);background:none;border:1px solid rgba(107,42,36,0.35);border-radius:999px;padding:9px 16px;cursor:pointer;transition:background .3s var(--ease,ease),border-color .3s var(--ease,ease);line-height:1.4}'
    + '.me-adv-escoffer:hover{background:rgba(107,42,36,0.05);border-color:var(--seal,#6B2A24)}'
    + '.me-adv-esc{align-self:stretch;background:#fff;border:1px solid rgba(184,154,117,0.45);border-radius:12px;padding:14px 15px;margin-top:2px}'
    + '.me-adv-esc-t{font-family:var(--serif-ko,"Noto Serif KR",serif);font-size:13px;color:var(--accent,#3A2D22);line-height:1.6;margin-bottom:11px}'
    + '.me-adv-esc-btns{display:flex;flex-direction:column;gap:8px}'
    + '.me-adv-esc-go{width:100%;cursor:pointer}'   // [H4_HANDOFF_ASK] «상담원 연결» 단추
    + '.me-adv-esc-btn{display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;text-align:center;font-family:var(--sans,sans-serif);font-size:13px;padding:11px 14px;border-radius:8px;transition:opacity .3s var(--ease,ease),transform .3s var(--ease,ease)}'
    + '.me-adv-esc-btn.kakao{background:var(--seal,#6B2A24);color:#fff;font-weight:500;letter-spacing:0.02em}'
    + '.me-adv-esc-btn.kakao:hover{opacity:.92;transform:translateY(-1px);box-shadow:0 6px 18px rgba(107,42,36,0.18)}'
    + '.me-adv-esc-btn.mail{background:var(--bg2,#F5F3EF);color:var(--accent,#3A2D22);border:1px solid var(--border,#DDD8D1)}'
    + '.me-adv-esc-btn.mail:hover{opacity:.9;transform:translateY(-1px)}'
    + '.me-adv-esc-hours{font-family:var(--serif,Georgia,serif);font-style:italic;font-size:11px;color:var(--light,#75705F);text-align:center;margin-top:9px;letter-spacing:0.04em}'
    + '.me-adv-foot{flex:0 0 auto;border-top:1px solid var(--border,#DDD8D1);padding:14px 16px;background:var(--bg,#FAFAF8)}'
    /* [ADV_A11Y] 카카오톡 문의 링크 높이 23px — '해결이 안 될 때' 마지막으로 누르는 자리다 → 44px. */
    /* [ADV_ESC_ONLY 2026-08-03] .me-adv-foot-kakao 4줄 삭제 — 상시 카톡 링크와 함께 사라진 죽은 CSS.
       에스컬레이션 시 뜨는 버튼은 별개 클래스(.me-adv-esc-btn.kakao)라 영향 없다. */
    + '.me-adv-form{display:flex;align-items:flex-end;gap:8px}'
    /* [ADV_NOZOOM] 16px 고정 — iOS는 16px 미만 입력창에 포커스하면 화면을 자동 확대한다.
       메인홈(index.html:7743)의 같은 요소도 16px이라 규격도 이쪽이 맞다. 내리지 말 것. */
    + '.me-adv-input{flex:1 1 auto;resize:none;border:1px solid var(--border,#DDD8D1);border-radius:12px;padding:12px 14px;font-family:var(--sans,sans-serif);font-size:16px;color:var(--text,#1C1B19);background:#fff;line-height:1.5;max-height:96px;outline:none;transition:border-color .3s var(--ease,ease)}'
    + '.me-adv-input:focus{border-color:var(--gold,#B89A75)}'
    + '.me-adv-send{flex:0 0 auto;width:44px;height:44px;border:none;border-radius:50%;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:opacity .3s var(--ease,ease),transform .3s var(--ease,ease)}'
    + '.me-adv-send:hover{opacity:.88;transform:translateY(-1px)}'
    + '.me-adv-send:disabled{opacity:.4;cursor:default;transform:none}'
    + '.me-adv-send svg{width:20px;height:20px}'
    /* [SHARE_COPY_FAIL] 홈 .me-toast 와 같은 모양(새 값 없음) — 홈 밖 쪽에서만 쓴다 */
    + '.me-adv-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translate(-50%,8px);z-index:300;max-width:min(420px,calc(100vw - 32px));width:max-content;padding:11px 20px;background:var(--accent,#3A2D22);color:var(--bg,#FAFAF8);font-family:var(--serif-ko,serif);font-size:13px;font-weight:400;letter-spacing:0.02em;line-height:1.5;text-align:center;word-break:keep-all;border-radius:999px;pointer-events:none;opacity:0;transition:opacity .45s var(--ease,ease),transform .45s var(--ease,ease)}'
    + '.me-adv-toast.on{opacity:1;transform:translate(-50%,0)}'
    + '@media (prefers-reduced-motion:reduce){.me-adv-toast{transition:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var SHARE = (CFG.share && CFG.share.url) ? CFG.share : null;
  var BOOK = (CFG.booking && CFG.booking.url) ? CFG.booking.url : null;
  var SEQ = CFG.sequence ? ((CFG.sequence === 'trim' || (CFG.sequence && CFG.sequence.mode === 'trim')) ? 'trim' : 'full') : null;   // 진행 시간표 FAB — sequence-modal.js가 [data-seq-open] 클릭을 받아 모달을 엶
  var GUIDE = (CFG.guide && CFG.guide.url) ? CFG.guide.url : null;   // 어른께 드리는 안내(부모님 안내문) FAB
  var wrap = document.createElement('div');
  wrap.innerHTML = ''
    + '<div class="me-fab-stack" id="meAdvStack">'
    + (BOOK ? (''
    + '  <a class="me-fab" href="' + BOOK + '" aria-label="상담 예약하기">'
    + '    <span class="me-fab-ico"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M9 14.5l2 2 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
    + '  </a>') : '')
    + (SEQ ? (''
    + '  <button class="me-fab" id="meAdvSeq" type="button" data-seq-open="' + SEQ + '" aria-label="예식 진행 시간표 보기">'
    + '    <span class="me-fab-ico"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.5V12l3 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
    + '  </button>') : '')
    + (GUIDE ? (''
    + '  <a class="me-fab" href="' + GUIDE + '" aria-label="어른께 드리는 안내 보기">'
    + '    <span class="me-fab-ico"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4.5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 9h8M8 12.5h8M8 16h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span>'
    + '  </a>') : '')
    + '  <button class="me-fab" id="meAdvFab" aria-label="상담 도우미 열기" type="button">'
    + '    <span class="me-fab-ico"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.2 7.6L3 21l1.9-5.8A8.5 8.5 0 1 1 21 11.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></span>'
    + '  </button>'
    + (SHARE ? (''
    + '  <button class="me-fab" id="meAdvShare" aria-label="페이지 공유하기" type="button">'
    + '    <span class="me-fab-ico"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.5v10.5M12 3.5 8.5 7M12 3.5 15.5 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 11H5.4A1.4 1.4 0 0 0 4 12.4v6.2A1.4 1.4 0 0 0 5.4 20h13.2a1.4 1.4 0 0 0 1.4-1.4v-6.2A1.4 1.4 0 0 0 18.6 11H17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
    + '  </button>') : '')
    + '</div>'
    + '<div class="me-adv-backdrop" id="meAdvBackdrop"></div>'
    + '<section class="me-adv-panel" id="meAdvPanel" role="dialog" aria-label="모먼트에디트 상담 도우미" aria-modal="true" tabindex="-1">'
    + '  <header class="me-adv-head">'
    + '    <div class="me-adv-head-t">'
    + '      <span class="me-adv-titles"><span class="me-adv-eyebrow">AI Wedding Concierge</span><span class="me-adv-title">상담 도우미</span></span>'
    + '    </div>'
    + '    <button class="me-adv-close" id="meAdvClose" aria-label="닫기" type="button"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>'
    + '  </header>'
    + '  <div class="me-adv-body" id="meAdvBody"></div>'
    + '  <footer class="me-adv-foot">'
    + '    <form class="me-adv-form" id="meAdvForm">'
    + '      <textarea class="me-adv-input" id="meAdvInput" rows="1" placeholder="궁금한 점을 적어주세요" aria-label="질문 입력"></textarea>'
    + '      <button type="submit" class="me-adv-send" id="meAdvSend" aria-label="전송"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2.8 11.3 20.3 4.2c.5-.2 1 .3.8.8l-4.7 15.2c-.15.5-.8.6-1.1.16l-3.4-4.8-3 2.4c-.3.24-.75.03-.76-.35l-.06-3.9-5.2-1.1c-.5-.1-.55-.8-.06-1Z" fill="none" stroke="var(--seal,#6B2A24)" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg></button>'
    + '    </form>'
    /* ★[ADV_ESC_ONLY 2026-08-03 사용자 지시] 여기 있던 상시 노출 '해결이 안 되면 카카오톡 문의'
       링크를 삭제했다. 되살리지 말 것.
       이유: 카톡 안내는 AI가 못 풀 때만 나가는 것이 설계 의도인데(2026-07-05 지시
       "중간 버튼 없이 바로 showEscalation"), 이 링크가 첫 화면부터 상시로 떠 있어
       "이 AI는 어차피 못 푼다"는 인상을 먼저 주고 카톡 직행을 유도하고 있었다.
       메인홈(index.html)에는 애초에 이 링크가 없다 — 공용 위젯만 옛 방식이 남아 있었다.
       인계 유실 없음: showEscalation()이 첫 줄에서 doHandoff()를 호출한다. */
    + '  </footer>'
    + '</section>';
  document.body.appendChild(wrap);
  /* ★[FAB_NAMES_1031] 줄 아이콘 이름표(마우스 올림 · 키보드 초점) — 줄을 만드는 세 곳(이 파일 · index.html · schedule.html)이 같은 파일 하나를 부른다 */
  if (window.meFabNames) window.meFabNames(); else if (!document.getElementById('meFabNamesJs')) { var fnS = document.createElement('script'); fnS.id = 'meFabNamesJs'; fnS.src = '/assets/fab-names.js'; fnS.async = true; document.head.appendChild(fnS); }

  var fab = document.getElementById('meAdvFab'), stackEl = document.getElementById('meAdvStack'),
      panel = document.getElementById('meAdvPanel'), backdrop = document.getElementById('meAdvBackdrop'),
      closeBtn = document.getElementById('meAdvClose'), body = document.getElementById('meAdvBody'),
      form = document.getElementById('meAdvForm'), input = document.getElementById('meAdvInput'),
      sendBtn = document.getElementById('meAdvSend');   // [ADV_ESC_ONLY] kakaoA(상시 카톡 링크) 제거 — 위 footer 주석 참조

  var started = false, sending = false, escShown = false, handoffSent = false;
  var advGen = 0;   // [C2_ADV_RESET] 대화 세대 — reset() 이 올리면 오가던 답(앞 계정의 질문에 대한 답)은 화면 · 대화에 넣지 않고 버린다
  var transcript = [];
  var lastNight = false;   // 직전 응답의 야간 플래그(식순 등 — 에스컬레이션 문구를 정직하게)
  var lastReplyAt = '';    // [B3_Q15] 서버(api/ritual-advisor.js replyWindowKST)가 실은 «다음 답변 시작» — 없으면 아래 사본으로 계산
  var mode = 'adv';   // 'adv'(/api/advisor) | 'sched'(/api/schedule-advisor 신비주의 스케줄)

  function place(el) { body.appendChild(el); }
  function scrollDown() { body.scrollTop = body.scrollHeight; }
  /* ★[ERR_CODE_GLUE 2026-10-07] «(코드 A# · …)»는 한 덩어리 — 괄호 안에서 줄이 갈리지 않게 nowrap 으로 싼다(여섯 쪽 _ecGlue · mypage _errHtml 과 같은 처리).
     글은 그대로 이스케이프해 넣는다(질문 · 답 글자는 바뀌지 않는다 · textContent 로 읽는 검사도 같다). index.html 인라인 사본과 같은 함수(ADV_TWO_COPIES) */
  function codeHtml(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }).replace(/\(코드 [^)<]*\)/g, function (c) { return '<span class="ec-code" style="white-space:nowrap">' + c + '</span>'; }); }
  function addMsg(t, who) {
    var d = document.createElement('div');
    d.className = 'me-adv-msg ' + who; d.innerHTML = codeHtml(t);
    place(d); scrollDown(); return d;
  }
  function addTyping() {
    var d = document.createElement('div');
    d.className = 'me-adv-typing'; d.innerHTML = '<i></i><i></i><i></i>';
    place(d); scrollDown(); return d;
  }

  // ── 카카오 문의 링크 — CFG.kakaoUrl(문자열|함수) → KB escalation → 메일 폴백 순.
  //    (마이) d.kakao는 비동기로 와서 캐시에 저장되므로, 열 때·누를 때마다 다시 읽는다.
  function kakaoInfo() {
    var u = '';
    try { u = (typeof CFG.kakaoUrl === 'function') ? CFG.kakaoUrl() : (CFG.kakaoUrl || ''); } catch (e) { u = ''; }
    u = String(u || ESC.kakaoUrl || 'mailto:contact@momentedit.kr');
    return { href: u, mail: u.indexOf('mailto:') === 0 };
  }
  /* ★[ADV_ESC_ONLY 2026-08-03] refreshKakaoLink() 삭제 — 상시 카톡 링크가 사라져 대상이 없다.
     카톡/이메일 주소 결정은 kakaoInfo()가 계속 담당하며, showEscalation()이 그때 읽어 쓴다. */

  /* ★★[ERR_CODE_PAGES 2026-10-07 사장님 «다른 부분들도 스크린샷으로 혹은 고객이 오류 코드 등을 알려 주면 관리자가 어떤 문제인지 알 수 있게 · 전부 개선»]
     AI 상담(A) 실패를 한 줄 + «(코드 A#)»로 — 숫자 = 무슨 일(assets/err-codes.js 표와 같은 뜻):
     429 몰림 1 · 업체 401·402·403 → 2 · 503 꺼짐(키 없음) 3 · 502 업체 실패 4(업체 HTTP 번호를 함께) · 500 서버 9 · 400 질문 0 ·
     기다리다 멈춤 5 · 연결 끊김 6 · 답이 JSON 이 아님(베르셀 504 · 함수 오류 화면) 7. index.html 위젯 · schedule.html 날짜 확인과 같은 표다 */
  function aiN(e) { return (e && e.name === 'AbortError') ? 5 : (e && e.name === 'SyntaxError') ? 7 : (e && e.name === 'TypeError' && /Failed to fetch|Load failed|Network ?Error|network connection|Internet connection/i.test(String(e.message || ''))) ? 6 : 0; }   // [ERR_N_HONEST] 6 은 fetch 가 연결을 못 한 글일 때만 · 그 밖의 스크립트 예외는 0
  function aiCode(st, j, e) {
    if (e) return 'A' + aiN(e);
    if (!j) return 'A7' + (st && st !== 200 ? ' · ' + st : '');
    var u = +(j.upstream || 0);
    if (st === 429) return 'A1'; if (st === 503) return 'A3';
    if (st === 502) return ((u === 401 || u === 402 || u === 403) ? 'A2' : 'A4') + (u ? ' · ' + u : '');
    if (st >= 500) return 'A9'; return 'A0';
  }
  function aiWord(c) { var n = c.charAt(1), off = false; try { off = n === '6' && navigator.onLine === false; } catch (x) {}
    return ({ '0': '질문을 읽지 못했어요', '1': '질문이 잠깐 많았어요', '2': 'AI 상담이 잠시 멈췄어요', '3': 'AI 상담이 꺼져 있어요', '4': 'AI가 답을 만들지 못했어요',
      '5': '답이 너무 늦어요', '6': off ? '인터넷이 끊겼어요' : '연결이 끊겼어요', '7': '서버가 잠깐 멈췄어요', '9': '서버에서 오류가 났어요' })[n] || '지금은 답하지 못했어요'; }
  /* 응답을 글로 받아 JSON 을 직접 푼다 — r.json() 이 깨진 답(HTML)에 던지는 것과 상태 번호를 함께 쥐려고 */
  var AI_RETRY_MSG = '잠깐 연결이 원활하지 않았어요. 한 번 더 물어봐 주시겠어요?';   // ★[ADVISOR_RETRY_1218] 홈 인라인 사본과 같은 글
  function aiRetry(st, j, e) { if (e) return aiN(e) >= 5; if (!j) return true; if (st === 200) return !!j.retryable || !j.reply; var u = +(j.upstream || 0); return (st === 502 && u !== 401 && u !== 402 && u !== 403) || st === 500 || st === 504; }   // [ADVISOR_RETRY_1218] 다시 물어도 소용없는 것(400 · 429 · 503 · 키)은 다시 묻지 않는다
  function aiFetch(url, body, ms) {
    var ac = (typeof AbortController !== 'undefined') ? new AbortController() : null, tm = ac ? setTimeout(function () { try { ac.abort(); } catch (e) {} }, ms) : null;
    return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ac ? ac.signal : undefined })
      .then(function (r) { return r.text().then(function (x) { if (tm) clearTimeout(tm); var j = null; try { j = JSON.parse(x); } catch (e) {} return { ok: r.ok, status: r.status, j: j }; }); },
            function (e) { if (tm) clearTimeout(tm); throw e; });
  }

  // ── 에스컬레이션: 답 못 푸는 경우 중간 버튼 없이 바로 카톡 상담 연결(showEscalation)을 띄운다(2026-07-05 사용자 지시) ──
  /* ★★[ERR_CODE_PAGES · HANDOFF_TRUTH 2026-10-07] 종전엔 /api/handoff 를 던져 두기만 하고 답을 안 기다린 채 «디렉터에게 바로 전달했어요»라 했다 —
     몰림(429) · 꺼짐(503) · 업체 실패(502) · 연결 끊김 · 서버의 delivered:false(관리자 시트에 못 넣음)에도 같은 말이었다.
     이제 답을 기다려 전달됐을 때만 «전달했어요» · 아니면 «자동 전달이 안 됐어요 · 카카오톡으로 남겨 주세요»(코드는 콘솔 · HANDOFF_NO_CODE_1219).
     답을 못 받은 것(5 늦음 · 7 깨짐)은 «결과 모름»이라 «전달됐는지 확인하지 못했어요»로 말한다(서버는 이미 넣었을 수 있다) */
  var handoffP = null;
  function doHandoff() {
    if (handoffP) return handoffP;
    if (handoffSent || transcript.length === 0) return Promise.resolve({ ok: false, code: 'A0' }); handoffSent = true;
    var payload = { messages: transcript.slice(-16), page: PAGE };
    try { var c = (typeof CFG.customer === 'function') ? CFG.customer() : null; if (c) payload.customer = c; } catch (e) {}
    try { if (typeof CFG.state === 'function') { var _hs = CFG.state(); if (_hs) payload.state = String(_hs).slice(0, CFG.stateMax || 1800); } } catch (e) {}
    handoffP = aiFetch('/api/handoff', payload, 45000).then(function (res) {
      var j = res.j || null;
      if (res.ok && j && j.ok === true && j.delivered === true) return { ok: true };
      if (res.ok && j && j.ok === true) return { ok: false, code: /^A[1-9]$/.test(String(j.ecode || '')) ? j.ecode + (j.eid ? ' · ' + String(j.eid).replace(/[^A-Z0-9]/gi, '').slice(0, 8) : '') : (j.why === 'no_hook' ? 'A3' : 'A4') };   // 서버는 받았는데 관리자 쪽(GAS)에 못 넣었다 · [HANDOFF_ECODE] api/handoff 가 GAS 까닭을 코드로 넘긴다(비밀 키 불일치 · 미배포 A3 · 몰림 A1 · 서버 오류 A9)
      return { ok: false, code: aiCode(res.status, j, null), unsure: !j };
    }, function (e) { var n = aiN(e); return { ok: false, code: 'A' + n, unsure: n !== 6 }; });
    return handoffP;
  }
  // 익명(비로그인) 모드 판정 — advExtra().embed가 false면 인계 대신 예약 유도(연락 불가 dead-end 방지 · 기획 v3 §6)
  function isAnonMode() {
    try { var x = (typeof CFG.advExtra === 'function') ? CFG.advExtra() : null; if (x && 'embed' in x) return !x.embed; } catch (e) {}
    return false;
  }
  // 야간(KST) 클라이언트 폴백 — 서버가 night 플래그를 못 실은 오류 경로에서도 문구가 정직하게(서버값 있으면 우선)
  /* ★[B3_Q15 · AFTER_HOURS_KST 2026-11-06 3차 AI 상담 Q15] 서버 replyWindowKST 의 사본 — 답변 시간은 평일 10시 - 18시(KST · ESC.hours).
     종전 nightNowKST(18시 ~ 9시만 밤)는 평일 9 ~ 10시 · 주말 낮을 답변 시간으로 보고, 금요일 밤에 «내일 영업시간에»(토요일)라 했다.
     서버가 replyAt 을 실었으면 그 값을 쓰고(무조건 «내일»이라 하지 않는다), 못 받은 오류 경로에서만 이 사본으로 센다 · scripts/audit/after-hours.mjs 가 같은 표본으로 잰다 */
  function replyWindowKST(nowMs) {
    var k = new Date((nowMs == null ? Date.now() : Number(nowMs)) + 9 * 3600 * 1000);
    var d = k.getUTCDay(), h = k.getUTCHours(), wd = (d >= 1 && d <= 5);
    if (wd && h >= 10 && h < 18) return { open: true, next: '' };
    if (wd && h < 10) return { open: false, next: '오전 10시부터' };
    if ((d >= 1 && d <= 4) || d === 0) return { open: false, next: '내일 오전 10시부터' };
    return { open: false, next: '월요일 오전 10시부터' };
  }
  function nightNowKST() { return !replyWindowKST().open; }
  function escalateOrBook() {   // 오류/폴백 공용 — 익명이면 인계 금지·예약 유도
    if (isAnonMode()) showBooking(); else showEscalation();
  }
  function showEscalation() {
    if (escShown) return; escShown = true;
    var ki = kakaoInfo(), rwNow = replyWindowKST(), night = (lastNight || !rwNow.open), nextAt = lastReplyAt || rwNow.next;
    var box = document.createElement('div'); box.className = 'me-adv-esc';
    var t = document.createElement('div'); t.className = 'me-adv-esc-t';
    t.setAttribute('role', 'status');
    /* ★★[H4_HANDOFF_ASK 2026-11-06 사장님 결정 6 · 대본] 자동 인계 금지 — 대화 · 연락처는 고객이 «상담원 연결»을 누른 뒤에만 보낸다.
       답을 못 푸는 순간에는 «상담원과 이어 드릴까요?»와 단추만 띄운다(카톡 단추는 종전처럼 바로 보인다) */
    t.textContent = '상담원과 이어 드릴까요?';
    var go = document.createElement('button'); go.type = 'button'; go.className = 'me-adv-esc-btn mail me-adv-esc-go'; go.textContent = '상담원 연결';
    go.addEventListener('click', function () {
    if (go.disabled) return; go.disabled = true; go.remove();
    t.textContent = '디렉터에게 전달하고 있어요.';   // [ERR_CODE_PAGES · HANDOFF_TRUTH] 답을 받기 전에는 «전달했어요»라 하지 않는다 · 카톡 단추는 바로 보인다
    doHandoff().then(function (r) {
      if (r.ok) {
        t.textContent = night
          ? '문의를 남겼어요. 평일 오전 10시부터 오후 6시 사이에 확인해 답해드려요.' + (nextAt ? ' 다음 답변은 ' + nextAt + ' 시작해요.' : '')   // [B3_Q15] 다음 답변 시작은 서버 값(replyAt) · 무조건 «내일» 금지
          : (ki.mail
          ? '디렉터에게 바로 전달했어요. 이메일로 이어서 문의하실 수 있어요.'
          : '디렉터에게 바로 전달했어요. 카카오톡으로 이어서 상담하실 수 있어요.');
        return;
      }
      /* ★[HANDOFF_NO_CODE_1219 CEO 00:58 «넘김 폼도 ㋮ 기준»] 손님 글에 코드 없음 · 까닭은 콘솔(SCHED_FAIL_ONE_1219 · ADVISOR_RETRY_1218 과 같은 길) */
      try { console.warn('[advisor] handoff fail', r.code); } catch (e) {}
      t.textContent = (r.unsure ? '전달됐는지 확인하지 못했어요' : '자동 전달이 안 됐어요') + ' · ' + (ki.mail ? '이메일로' : '카카오톡으로') + ' 남겨 주세요';
    });
    });
    box.appendChild(t);
    var btns = document.createElement('div'); btns.className = 'me-adv-esc-btns';
    btns.appendChild(go);   // [H4_HANDOFF_ASK]
    var k = document.createElement('a');
    k.className = 'me-adv-esc-btn ' + (ki.mail ? 'mail' : 'kakao'); k.href = ki.href;
    if (!ki.mail) k.target = '_blank';
    k.rel = 'noopener'; k.textContent = ki.mail ? '이메일로 문의하기' : '카카오톡으로 상담하기';
    btns.appendChild(k);
    box.appendChild(btns);
    if (ESC.hours) {
      var h = document.createElement('div'); h.className = 'me-adv-esc-hours';
      h.textContent = (ki.mail ? '답변 시간 ' : '카카오톡 답변 시간 ') + ESC.hours;   // [KAKAO_HOURS_LABEL 2026-10-09 D-15] «상담 가능»은 방문 상담 시간(평일 저녁 · 주말)과 부딪혀 읽혔다 · 메일로 잇는 화면(마이)은 «답변 시간»
      box.appendChild(h);
    }
    place(box); scrollDown();
  }

  // ── 예약 유도 박스(toBooking) — 익명 모드에서 인계 대신 상담 예약으로(연락 불가 인계 방지) ──
  var bookShown = false;
  function showBooking() {
    if (bookShown) return; bookShown = true;
    var box = document.createElement('div'); box.className = 'me-adv-esc';
    var t = document.createElement('div'); t.className = 'me-adv-esc-t';
    t.textContent = '이어지는 확인은 상담 예약 페이지에서 하실 수 있어요.';
    box.appendChild(t);
    var btns = document.createElement('div'); btns.className = 'me-adv-esc-btns';
    var a = document.createElement('a');
    a.className = 'me-adv-esc-btn kakao'; a.href = (CFG.booking && CFG.booking.url) || '/inquiry.html';
    a.target = '_top';   // 임베드(iframe) 안에서도 예약 페이지가 전체 창으로 열리게(작은 오버레이에 갇히지 않게)
    a.textContent = '상담 예약 페이지로';
    btns.appendChild(a); box.appendChild(btns);
    place(box); scrollDown();
  }

  // ── 신비주의 스케줄 라우팅(예약 페이지) — 예식일 가능 여부 질문은 schedule-advisor로 ──
  function dateish(s) {
    return /(\d{1,4}\s*(년|월|일|주))|내년|올해|내후년|다음\s*달|이번\s*달|봄|여름|가을|겨울|상반기|하반기|중순|월말|월초|주말|평일|(월|화|수|목|금|토|일)요일|공휴일|연휴|크리스마스|성탄/.test(s);
  }
  function slotish(s) {   // 시간대만 짧게 답할 때(예: "오후 12시 20분") 스케줄 흐름 유지
    return /(오전|오후|아침|점심|낮|저녁|늦은\s*오후|새벽|정오|\d{1,2}\s*시|\d{1,2}\s*:\s*\d{2}|시간대|타임)/.test(s);
  }
  function affirmish(s) {   // 짧은 수긍("네 그걸로 할게요")도 스케줄 흐름 유지
    s = s.trim();
    return s.length <= 16 && /(네|예|응|넵|좋아|좋습니다|그래|그걸로|이걸로|그날|확정|그렇게|할게|할께|괜찮|맞아|예약할)/.test(s);
  }
  function offTopicish(s) {   // 명백히 다른 주제면 일반 상담으로 전환
    return /(가격|비용|얼마|금액|예약금|계약금|중도금|잔금|환불|취소|수수료|주차|식사|식대|다이닝|메이크업|메이크|드레스|헤어|청첩장|영상|스냅|반려|결제|계좌|입금|보증|문의서|연락처|환불)/.test(s);
  }
  /* ★[B3_Q14 2026-11-06 3차 AI 상담 Q14] «평일에 카드 결제 가능한가요?» · «예식 7일 전에 영상 보내도 되나요?»가 일정 확인으로 갔다(평일 · 7일 + 되나요).
     다른 주제 낱말(offTopicish)이 섞였고 실제 날짜(월 · 년 · 계절 · 연휴 등)가 없으면 일정으로 보내지 않는다 — «N일 전 · N주 뒤»는 기한이지 날짜가 아니다.
     실제 날짜가 함께 있으면(«5월 3일 예식 가능한가요? 가격은요?») 종전대로 일정 확인을 막지 않는다 */
  function hardDate(s) {
    s = String(s).replace(/\d+\s*(일|주|개월|달)\s*(전|후|뒤|이내|안|째)/g, ' ');
    return /(\d{4}\s*년)|(\d{1,2}\s*월)|(\d{1,2}\s*[\/.]\s*\d{1,2})|내년|올해|내후년|다음\s*달|이번\s*달|봄|여름|가을|겨울|상반기|하반기|중순|월말|월초|연휴|크리스마스|성탄|(\d{1,2}\s*일)/.test(s);
  }
  function schedish(s) {
    if (offTopicish(s) && !hardDate(s)) return false;   // [B3_Q14]
    if (/(예식\s*일|예식\s*날짜|예식일정)/.test(s) && /(가능|확인|예약|잡|비)/.test(s)) return true;
    if (dateish(s) && /(가능|예약|비어|잡을|잡아|돼요|되나요|될까)/.test(s) && !/상담\s*(예약|일정|시간)/.test(s)) return true;
    return false;
  }
  function todayYmd() {
    var n = new Date();
    return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
  }

  // 스케줄 모드는 "끈적하게" 유지: 한번 일정 흐름에 들어가면 날짜·시간대·짧은 수긍은 계속 스케줄로 · 명백히 다른 주제(가격·환불 등)일 때만 일반 상담으로
  function routeSched(q, forceSched) {
    var stay = mode === 'sched' && !offTopicish(q) && (dateish(q) || slotish(q) || affirmish(q));
    return !!CFG.schedule && (forceSched || schedish(q) || stay);
  }
  /* ★[B3_Q26 2026-11-06 3차 AI 상담 Q26] 서버는 질문을 일반 600 · 식순 1500 · 일정 400(UTF-16 · api/advisor · ritual-advisor · schedule-advisor 의 MAX_MSG_LEN)에서
     말없이 잘랐다 — 화면엔 질문 전체가 남아 «식사는 하지 않아요» 같은 끝 조건이 버려진 줄 몰랐다. 보내기 전에 재고, 넘으면 보내지 않고 쓴 글을 그대로 둔다 */
  var MAX_Q = { adv: 600, ritual: 1500, sched: 400 }, LONG_Q = '질문이 길어요. 내용을 나눠서 보내 주세요.';
  function maxLenFor(q, forceSched) { return routeSched(q, forceSched) ? MAX_Q.sched : (/ritual-advisor/.test(String(CFG.endpoint || '')) ? MAX_Q.ritual : MAX_Q.adv); }
  function keepQ(q) { try { if (!input.value) { input.value = q; input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 96) + 'px'; } } catch (e) {} }   // [B3_Q26] 실패 때 쓴 글을 입력칸에 되돌린다(다시 적지 않게)

  function send(q, forceSched) {
    if (sending) return;
    if (q.length > maxLenFor(q, forceSched)) { addMsg(LONG_Q, 'bot'); keepQ(q); return; }   // [B3_Q26] 칩 · 다른 길로 들어와도 같은 상한
    var g = advGen;   // [C2_ADV_RESET] 이 질문이 나간 세대 — 답이 왔을 때 세대가 바뀌었으면(로그아웃) 버린다
    addMsg(q, 'me'); transcript.push({ role: 'user', content: q });
    // 스케줄 모드는 "끈적하게" 유지: 한번 일정 흐름에 들어가면 날짜·시간대·짧은 수긍은 계속 스케줄로,
    // 명백히 다른 주제(가격·환불 등)일 때만 일반 상담으로 빠진다 → 시간대만 답해도 시원한 확정 안내가 나옴.
    var useSched = routeSched(q, forceSched);   // [B3_Q26] 길이 확인(submit)과 같은 판정
    mode = useSched ? 'sched' : 'adv';
    sending = true; sendBtn.disabled = true;
    var typing = addTyping();
    if (useSched) {
      // 컨텍스트 연속성: 통합 transcript를 넘겨, 앞서 말한 날짜가 다른 엔진을 거쳤어도 유지되게 한다.
      /* [ERR_CODE_PAGES] 종전엔 r.ok 를 안 보고 «지금은 일정 확인이 어려워요» 한 줄 — 까닭(코드)은 이제 콘솔에만 남긴다(아래 SCHED_FAIL_ONE_1219) */
      /* ★[ADVISOR_RETRY_1218 · SCHED_FAIL_ONE_1219 COO 00:38 · CEO 23:56] 일정 질문 길도 일반 길과 같다 — 기술 실패는 손님 모르게 한 번 더(두 번째 15초) ·
         그래도 실패면 «잠깐 연결이 원활하지 않았어요. 한 번 더 물어봐 주시겠어요?» 글자 그대로 · 코드는 콘솔만 · 카드 0 · 대화 기록 0 ·
         점유 맵을 못 받은 답(avail:'unknown')도 서버 글만(옛 «(코드 A3/A4)» 꼬리 걷음 · 까닭은 콘솔) */
      var sTries = 0;
      var sFail = function (c) {
        typing.remove(); keepQ(q);   // [B3_Q26] 실패 때 쓴 글을 남긴다
        try { console.warn('schedule-advisor fail code', c); } catch (e) {}
        addMsg(AI_RETRY_MSG, 'bot');
        sending = false; sendBtn.disabled = false;
      };
      var sGo = function () {
        sTries++;
        aiFetch('/api/schedule-advisor', { messages: transcript.slice(-12), today: todayYmd(), page: PAGE }, sTries < 2 ? 30000 : 15000)   // [ERR_CODE_PAGES] 첫 30초 · 두 번째 15초
          .then(function (res) {
            if (g !== advGen) return;   // [C2_ADV_RESET]
            var j = res.j || {};
            if (res.ok && j.reply && !j.retryable) {
              typing.remove();
              if (j.avail === 'unknown') { try { console.warn('schedule-advisor avail unknown', j.availWhy === 'unset' ? 'A3' : 'A4'); } catch (e) {} }
              addMsg(j.reply, 'bot');
              transcript.push({ role: 'assistant', content: j.reply });
              sending = false; sendBtn.disabled = false;
              return;
            }
            if (sTries < 2 && aiRetry(res.status, res.j, null)) return sGo();   // [ADVISOR_RETRY_1218] 손님 모르게 한 번 더
            sFail(aiCode(res.status, res.j, null));   // [ERR_CODE_PAGES] 코드 판정은 그대로 · 손님 화면 대신 콘솔
          })
          .catch(function (e) {
            if (g !== advGen) return;   // [C2_ADV_RESET]
            if (sTries < 2 && aiRetry(0, null, e)) return sGo();
            sFail(aiCode(0, null, e));   // [ERR_N_HONEST] 화면 쪽 예외 A0 도 콘솔만
          });
      };
      sGo();
      return;
    }
    var advBody = { messages: transcript.slice(-14), page: PAGE };
    // (마이·식순) 로그인 고객의 실시간 상태를 함께 전송 → AI가 개인 질문에 실데이터로 답(전송 시점에 최신값으로 읽음)
    try { if (typeof CFG.state === 'function') { var _s = CFG.state(); if (_s) advBody.state = String(_s).slice(0, CFG.stateMax || 1800); } } catch (e) {}
    try { if (typeof CFG.advExtra === 'function') { var _x = CFG.advExtra(); if (_x) { for (var _k in _x) advBody[_k] = _x[_k]; } } } catch (e) {}   // 식순: embed·customer 등 판별 필드
    /* ★[ADVISOR_RETRY_1218 대표님 23:36 ㋮ · CEO 23:37] 기술 실패(빈 답 · 오류 · 끊김)는 손님 모르게 한 번 더 묻고, 그래도 실패면
       «잠깐 연결이 원활하지 않았어요. 한 번 더 물어봐 주시겠어요?» 글자 그대로(CEO 23:56 · 코드는 콘솔 · 서버 기록만 · 카드 X) · 홈 인라인 사본과 같은 판정 · 같은 글(ADV_TWO_COPIES) */
    var tries = 0;
    var failOut = function (c) {   // ★[ADVISOR_RETRY_1218 CEO 23:56] 대표님 ㋮ 글 그대로 한 줄 · 코드는 손님 화면 X(콘솔 · 서버 기록만) · 카드 X
      typing.remove(); keepQ(q);   // [B3_Q26]
      try { console.warn('advisor fail code', c); } catch (e) {}
      addMsg(AI_RETRY_MSG, 'bot');
      sending = false; sendBtn.disabled = false;
    };
    var go = function () {
      tries++;
      aiFetch(CFG.endpoint || '/api/advisor', advBody, tries < 2 ? 30000 : 15000)   // [ERR_CODE_PAGES] 30초 제한 · 깨진 답(HTML)도 상태 번호와 함께 받는다 · ★[ADVISOR_RETRY_1218 CEO 00:01] 두 번째는 15초(최악 45초) · 점 세 개는 그대로
        .then(function (res) {
          if (g !== advGen) return;   // [C2_ADV_RESET]
          var j = res.j || {};
          if (res.ok && j.reply && !j.retryable) {   // ★[ADVISOR_RETRY_1218 3-1 00:18] retryable(빈 답)은 몇 번째든 성공 길 아님 — 카드 · transcript 에 실패 글 없음
            typing.remove();
            lastNight = !!j.night; lastReplyAt = (typeof j.replyAt === 'string') ? j.replyAt.slice(0, 20) : '';   // [B3_Q15]
            addMsg(j.reply, 'bot');
            transcript.push({ role: 'assistant', content: j.reply });
            if (j.escalate && !CFG.noEscCard) showEscalation();   // 답 못 푸는 경우 카톡 연결 노출 · ★[ADVISOR_HANDOFF_LIST_1218 CEO 22:40 C1] noEscCard 페이지(inquiry)는 답 끝 카드 없음 · ★[ADVISOR_KAKAO_VAGUE_1218 COO 23:59 (가)] 계약 손님 쪽(mypage · parents · schedule) 답 끝 카드는 C1 «지금대로» · 홈 · inquiry 만 카드 0
            if (j.toBooking) showBooking();     // (식순 독립 모드 등) 인계 대신 상담 예약 유도
            sending = false; sendBtn.disabled = false;
            return;
          }
          if (tries < 2 && aiRetry(res.status, res.j, null)) return go();   // [ADVISOR_RETRY_1218] 손님 모르게 한 번 더
          try { console.warn('advisor fallback', (res.status || '?'), (j && j.error) || ''); } catch (e) {}
          failOut(aiCode(res.status, res.j, null));   // [ERR_CODE_PAGES] 코드 판정은 그대로 · 손님 화면 대신 콘솔(CEO 23:56)
        })
        .catch(function (e) {
          if (g !== advGen) return;   // [C2_ADV_RESET]
          if (tries < 2 && aiRetry(0, null, e)) return go();   // [ADVISOR_RETRY_1218]
          failOut(aiCode(0, null, e));   // [ERR_CODE_PAGES] 시간 A5 · 연결 A6 · 깨진 답 A7 · [ERR_N_HONEST] 화면 쪽 예외 A0 — 콘솔에만(CEO 23:56)
        });
    };
    go();
  }

  var _chipLab = null, _chipBox = null;
  function _chipsList() {
    var c = null;
    try { c = (typeof CFG.chips === 'function') ? CFG.chips() : CFG.chips; } catch (e) { c = null; }
    return Array.isArray(c) ? c : [];
  }
  function renderChips() {
    var chips = _chipsList();
    if (!chips.length) return;
    // [ADV_INDEX_SYNC] 'Quick Questions'(영문) → 메인홈과 같은 국문 문구. 되돌리지 말 것.
    var lab = document.createElement('div'); lab.className = 'me-adv-chips-label'; lab.textContent = '무엇이 궁금하세요?';
    var box = document.createElement('div'); box.className = 'me-adv-chips';
    chips.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'me-adv-chip'; b.textContent = c.label;
      b.addEventListener('click', function () { send(c.label, !!c.sched); });
      box.appendChild(b);
    });
    // 재렌더(함수형 칩): 기존 노드를 제자리 교체 — append만 하면 열 때마다 칩이 중복 누적됨
    if (_chipBox && _chipBox.parentNode) {
      var _par = _chipBox.parentNode;
      _par.replaceChild(box, _chipBox);
      if (_chipLab && _chipLab.parentNode) _par.replaceChild(lab, _chipLab); else _par.insertBefore(lab, box);
    }
    else { place(lab); place(box); scrollDown(); }
    _chipLab = lab; _chipBox = box;
  }

  // ── 열기/닫기 + 모바일 배경 스크롤 잠금(index.html 위젯과 동일 동작) ──
  var _lockY = 0, _locked = false;
  function lockScroll() {
    var _sbw = window.innerWidth - document.documentElement.clientWidth; if (_sbw > 0) document.documentElement.style.paddingRight = _sbw + 'px';   // 실제 스크롤바(데스크톱)만 보정 · 모바일 팬텀 거터 방지
    document.documentElement.style.overflow = 'hidden';
    if (window.innerWidth <= 680) {
      _lockY = window.scrollY || window.pageYOffset || 0;
      var b = document.body;
      b.style.position = 'fixed'; b.style.top = (-_lockY) + 'px'; b.style.left = '0'; b.style.right = '0'; b.style.width = '100%';
      _locked = true;
    }
  }
  function unlockScroll() {
    document.documentElement.style.overflow = ''; document.documentElement.style.paddingRight = '';
    if (_locked) {
      var b = document.body;
      b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; b.style.width = '';
      var html = document.documentElement, prevSB = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, _lockY);
      html.style.scrollBehavior = prevSB;
      _locked = false;
    }
  }
  var opener = null;   // [ADV_FOCUS_BACK] 패널을 연 요소 — 닫을 때 여기로 돌려준다
  function open() {
    /* [ADV_FOCUS_BACK] 연 자리를 기억해 둔다 — close() 가 여기로 포커스를 돌려준다 */
    try { var _a = document.activeElement; opener = (_a && _a !== document.body) ? _a : null; } catch (e) { opener = null; }
    panel.classList.add('open'); stackEl.classList.add('hide');
    backdrop.classList.add('open');
    lockScroll();
    try { if (typeof CFG.onOpen === 'function') CFG.onOpen(); } catch (e) {}   // 식순: 재생 중 오디오 정지 등
    if (started && typeof CFG.chips === 'function') renderChips();   // 스텝 맥락 칩 갱신(함수형일 때만 · 제자리 교체)
    if (!started) {
      started = true;
      renderChips();   // 메뉴(칩)를 위에
      var g = addMsg(CFG.greeting || '안녕하세요, 모먼트에디트 상담 도우미예요. 궁금하신 점을 무엇이든 물어보세요.', 'bot');
      g.classList.add('me-adv-greet');   // 인사말 버블은 하단(입력창 위)에 정렬
      body.scrollTop = 0;   // 첫 화면은 메뉴부터 보이게
    }
    /* [ADV_FOCUS 2026-08-15 실클릭 점검] 폰(≤680)에서는 포커스가 body 에 남아 SR·키보드 사용자가
       열린 패널을 못 찾았다. 입력창을 폰에서 안 잡는 것은 의도(키보드가 화면 반을 덮는다) —
       대신 **패널 자체**(tabindex=-1)를 잡는다. 스크립트 포커스 링은 CSS 가 끈다(ASK_FOCUS_BOX 와 같은 수법). */
    setTimeout(function () { if (window.innerWidth > 680) input.focus(); else try { panel.focus(); } catch (e) {} }, 480);
  }
  /* ★★[ADV_FOCUS_BACK 2026-09-11 점검] 닫을 때 «열었던 자리»로 포커스를 돌려준다.
     종전에는 안 돌려줬다(실측: Escape 뒤 activeElement 가 엉뚱한 A 로 남았다). 키보드·낭독기 사용자는
     쪽 맨 위부터 다시 Tab 해서 레일까지 내려와야 했다 — 열기는 쉬운데 «되돌아오기»가 비쌌다.
     ★돌려줄 자리가 화면에서 사라졌으면(레일이 다시 숨는 등) 억지로 잡지 않는다. */
  function _advRestoreFocus(el){
    /* ★[ADV_FOCUS_WAIT 2026-09-11 점검] 레일은 닫은 «뒤 약 460ms» 동안 visibility:hidden 이다
       (패널 슬라이드 .46s 와 맞춘 전환 · 실측). 그래서 tick 0 에 잡으려 하면 숨은 요소라 거부되고
       포커스는 BODY 에 남는다 — 복귀 코드가 있는데도 영영 안 돈 이유가 이것이었다.
       ★보일 때까지 프레임마다 기다렸다 잡는다(최대 ~1초). 그 사이 사용자가 다른 데를 잡았으면 뺏지 않는다. */
    if(!el) return; var tries=0;
    (function tick(){
      if(!document.contains(el)) return;
      var a=document.activeElement;
      /* ★닫은 «뒤»에도 포커스는 숨은 패널 안(입력칸)에 남아 있다 — BODY 가 아니다(실측).
         그래서 «BODY 일 때만»으로 양보하면 복귀가 영영 안 돈다. 양보는 «패널 밖»으로 옮겨갔을 때만 한다. */
      if(a && a!==document.body && !panel.contains(a)) return;
      var v=''; try{ v=getComputedStyle(el).visibility; }catch(e){ return; }
      if(v!=='hidden'){ try{ el.focus({preventScroll:true}); }catch(e){} return; }
      if(++tries>60) return;                          // 레일 전환 .46s — 1초까지만 기다린다
      requestAnimationFrame(tick);
    })();
  }
  function close() {
    panel.classList.remove('open'); stackEl.classList.remove('hide');
    backdrop.classList.remove('open');
    unlockScroll();
    var back = opener; opener = null; _advRestoreFocus(back);
  }
  // 특정 화면에서 아이콘 스택 숨김(예: 마이페이지 로그인 뷰) — CFG.hideOn()이 true인 동안 비노출
  if (typeof CFG.hideOn === 'function') {
    var syncHide = function () {
      var h = false; try { h = !!CFG.hideOn(); } catch (e) {}
      stackEl.style.display = h ? 'none' : '';
      if (h && panel.classList.contains('open')) close();
    };
    syncHide();
    setInterval(syncHide, 600);
  }

  /* ★[C2_ADV_RESET 2026-10-09 고객 여정 A~Z 점검 2라운드] 대화를 처음으로 — 마이페이지가 계정이 끝날 때(로그아웃 · 로그인 풀림) 부른다.
     종전엔 대화가 이 페이지가 살아 있는 동안 남아, 같은 탭에서 다른 계정으로 로그인해도 앞사람 질문 · 답이 보였고 다음 질문에 함께 실려 갔다.
     비우는 것: 화면 말풍선 · 다음 질문에 싣는 대화(transcript) · 인계(전달) 상태 · 일정 흐름 · 입력칸. 오가던 답은 세대(advGen)로 버린다.
     열려 있으면 닫는다(초점은 돌려주지 않는다 — 돌아갈 자리가 앞 계정의 화면이다) */
  function reset() {
    advGen++;
    opener = null;
    try { if (panel.classList.contains('open')) close(); } catch (e) {}
    transcript = []; started = false; sending = false; escShown = false; handoffSent = false; handoffP = null; bookShown = false; lastNight = false; lastReplyAt = ''; mode = 'adv';
    _chipLab = null; _chipBox = null;
    try { body.innerHTML = ''; } catch (e) {}
    try { input.value = ''; input.style.height = 'auto'; sendBtn.disabled = false; } catch (e) {}
  }

  // KAKAO_AI_FIRST(2026-07-25 사용자 지시 "카톡으로 바로 들어오게 하지 말고 AI가 1차 해결 → 안 되면 그때 카톡"):
  //   다른 화면의 '문의하기'류 버튼이 카톡 URL로 직행하지 않고 이 위젯을 열도록 공개 API를 노출한다.
  //   ask(q)는 드로어를 열고 질문을 대신 보낸다 → AI가 답하고, 못 풀면 기존 에스컬레이션(showEscalation)이 카톡을 띄운다.
  //   ★window.MEAdvisor 제거 금지 — 없어지면 호출부가 카톡 직행으로 폴백한다.
  try {
    window.MEAdvisor = {
      open: open,
      close: close,
      ask: function (q) { var g0 = advGen; open(); if (q) setTimeout(function () { if (g0 !== advGen) return; try { send(String(q), false); } catch (e) {} }, 320); },   // [C2_ADV_RESET] 그 사이 계정이 끝났으면 보내지 않는다
      reset: reset,   // [C2_ADV_RESET] 마이페이지 로그아웃 · 로그인 풀림(clearToken → _mpAcctSweep)
      available: true
    };
  } catch (e) {}

  fab.addEventListener('click', open);
  // 외부에서 상담 도우미 열기: window.meAdvOpen() 또는 [data-adv-open] 요소 클릭
  window.meAdvOpen = open;
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-adv-open]') : null;
    if (t) { e.preventDefault(); open(); }
  });
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  // [ADV_ESC_ONLY] 상시 카톡 링크와 그 클릭 핸들러 제거. 인계는 showEscalation()이 첫 줄에서 doHandoff()로 처리한다.

  // ── 공유 FAB(옵션 · CFG.share.url) — 링크만 공유(모바일 네이티브 시트·PC 복사). 복사 시 아이콘이 1.6초 체크로 바뀜. ──
  var shareBtn = document.getElementById('meAdvShare');
  if (shareBtn) {
    var _shIco = shareBtn.querySelector('.me-fab-ico');
    var _shSvg = _shIco.innerHTML;
    function shareCopied() {
      _shIco.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      setTimeout(function () { _shIco.innerHTML = _shSvg; }, 1600);
    }
    /* ★[SHARE_COPY_FAIL 2026-10-07 triage-pages #14 · ERR_CODES P4] PC(공유 시트 없음)에서 복사가 안 되면 말없이 지나갔다(.catch 빈 함수) · execCommand 는 실패해도 ✓ 였다.
       이제 index.html 공유(meShareSite)와 같은 말을 화면 아래 한 줄로 · 기기 쪽 일이라 코드는 없다. 홈은 자체 토스트(meToast)가 있어 그것을 쓰고, 없으면 같은 모양을 여기서 만든다 */
    var shareFail = function () {
      var msg = '주소창에서 직접 복사해 주세요';   // [TOAST_MIN 10/09] 홈 공유(meShareSite)와 같은 말 · 한 줄 20자 안
      if (typeof window.meToast === 'function') { window.meToast(msg); return; }
      try {
        var el = document.getElementById('meAdvToast');
        if (!el) { el = document.createElement('div'); el.id = 'meAdvToast'; el.className = 'me-adv-toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
        el.textContent = msg; if (el._t) clearTimeout(el._t);
        requestAnimationFrame(function () { el.classList.add('on'); });
        el._t = setTimeout(function () { el.classList.remove('on'); el._t = null; }, 4200);
      } catch (e) {}
    };
    shareBtn.addEventListener('click', function () {
      var data = { url: SHARE.url };   // 글 없이 링크만 — 카톡 등에서 문구가 메시지로 같이 입력되지 않게(메인홈과 동일)
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }   // 공유 시트를 닫은 것(AbortError)은 실패가 아니다
      var legacy = function () { var ok = false; try { var t = document.createElement('textarea'); t.value = data.url; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;font-size:16px'; document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); document.body.removeChild(t); } catch (e) { ok = false; } if (ok) shareCopied(); else shareFail(); };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(data.url).then(shareCopied).catch(legacy); return; }
      legacy();
    });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });

  /* ★★[ADV_FOCUS_TRAP 2026-09-11 점검] 패널은 role="dialog" aria-modal="true" 로 «모달»이라 선언한다.
     그런데 Tab 이 밖으로 샜다(실측: 3번째 Tab 에서 뒤쪽 .skip-link 로 나갔다). 선언과 동작이 어긋나면
     낭독기 사용자는 «닫지 않았는데 뒷 쪽을 읽고 있는» 상태가 된다 — 어디 있는지 알 수 없다.
     ★배경에 inert 를 걸지 않는 것은 이 파일의 기존 선택이다(위 패널 CSS 주석 — 열림 표시가 .open 하나뿐이라
       CSS 로만 움직인다). 그 선택을 지키면서 Tab 만 감는다. */
  panel.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !panel.classList.contains('open')) return;
    var f = [].slice.call(panel.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return el.offsetWidth || el.offsetHeight || el.getClientRects().length; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || a === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });

  input.addEventListener('input', function () {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 96) + 'px';
  });
  input.addEventListener('keydown', function (e) {
    if (e.isComposing || e.keyCode === 229) return;   // [B2_HOME_14] 한글 조합 중 Enter 는 글자를 마치는 키다 — 보내지 않는다(조합을 마친 뒤 Enter 만 전송 · Shift+Enter 줄바꿈 그대로)
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q || sending) return;
    if (q.length > maxLenFor(q, false)) { addMsg(LONG_Q, 'bot'); scrollDown(); return; }   // [B3_Q26] 보내지 않고 입력칸 글을 그대로 둔다
    input.value = ''; input.style.height = 'auto';
    send(q, false);
  });
})();
