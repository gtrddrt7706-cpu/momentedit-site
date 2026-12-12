/* 예식 미리듣기 링크 조립 — 한 곳에서만 [PREVIEW_LINK_V1]
 *
 * 식순 초안 S 를 미리듣기 화면(/console.html?mode=preview&embed=1)이 읽을 수 있는 주소로 바꾼다.
 * 부르는 곳은 둘이다 — mypage.html 의 식순 행, order-preview.html 의 완성 화면.
 * 두 곳이 각자 주소를 조립하면 한쪽만 고치는 날이 오고, 그날 한쪽 미리듣기만 조용히 낡는다.
 *
 * ★왜 '담을 것'을 세는가 (화이트리스트 · 블랙리스트가 아니다)
 *   식순 초안 S 에는 고객이 직접 쓴 글이 함께 산다 — vowText(서약문) · letterText(편지) ·
 *   welcomeText(첫인사) · up(올린 음성 파일 이름). 미리듣기는 이 글을 한 글자도 읽지 않는다.
 *   (당일까지 비밀 · 실물 낭독의 감정을 미리 소진하지 않는다 · 민감 텍스트를 밖으로 내보내지 않는다)
 *   그런데 S 를 통째로 실으면 그 글이 주소창 · 브라우저 방문기록 · 접속로그에 남는다.
 *   담을 것을 세는 쪽이 안전하다 — 나중에 S 에 새 글칸이 늘어도, 여기 손대지 않는 한 밖으로 안 나간다.
 *   ★KEYS 를 '빼는 목록'으로 뒤집지 말 것. 뒤집는 순간 새로 생긴 글칸이 기본값으로 새어 나간다.
 *
 * ★KEYS = 미리듣기 엔진(assets/ritual-cue.js)이 실제로 읽는 S 키 전부.
 *   엔진이 새 키를 읽기 시작했는데 여기 없으면, 미리듣기는 그 자리를 조용히 기본값으로 흘린다 —
 *   화면은 멀쩡한데 고객이 고른 것과 다른 예식이 들린다. 화면이 안 깨지니 아무도 모른다.
 *   그래서 scripts/build-course-story.mjs 의 [PREVIEW_KEYS] 가 매 푸시마다 엔진을 훑어 이 목록과 대조한다.
 *   목록을 고칠 일이 생기면 엔진을 먼저 보고, 검사를 통과시키려고 여기만 고치지 말 것.
 */
(function (w) {
  'use strict';

  var KEYS = [
    'course',                                  // 코스(기록·약속·가족 · 숨긴 것 미니멀·감동·축하)
    /* ★[OPEN_COURSE 2026-09-25] 새 코스(open)의 담은 순간 · 판. 빠지면 미리듣기가 고른 것과 다른 예식을 들려준다.
       on 은 {키:1} 목록일 뿐 글이 아니다. wine·tributeSay·candleWho 는 판 이름이다. */
    /* ★[ENTRY_SCENE → LOOK_HOLD 2026-09-26] entryScene(첫 모습)을 싣는다 — 종전엔 소리가 같아 엔진이 안 읽는 죽은 키였는데,
       이제 콘솔의 사람 순간(바라보기 6초 · 맞절 8초)을 가른다(코워크 회신5 4-1). 소리는 여전히 같다. */
    /* ★[ENTRY_OUT_OFF 2026-10-02] entryScene 은 다시 죽은 키다 — 맞절 판을 걷어 엔진이 안 읽는다(STORY_COVER 가 잡았다). 싣지 않는다 */
    'on', 'wine', 'tributeSay', 'candleWho', 'freeWhat', 'freeLen', 'midLen', 'blessWho', 'speechWho', 'songWho', 'songSelf',   /* [NARR_ROLE_1115] 누가 */   /* [SPEECH_SONG_1115] 식중 영상 길이 */
    'guestEx',                                 // [GUEST_EX_NAR 2026-10-06] 하객 맞이 나레이션 예시(0~3 · 숫자 · 글 아님)
    'pvEx',                                    // [PV_EX_NAR 2026-10-07] 식전 영상 소개 나레이션 예시(0~3 · 숫자)
    /* [GROUP_PHOTO 2026-09-26] 가족 구도 수(숫자 · 글 아님) — 콘솔 narr-photo-split est(3분 × 구도 수). 미리듣기는 사진 큐를 안 흘리지만 엔진이 읽으니 싣는다 */
    'photoN',
    /* [WISH_COUNT 2026-09-26 코워크 최종판 2-6] 두 분이 적은 «꼭 담고 싶은 사진» 수(0~2 · 숫자 · 글 아님) — 콘솔 end-0-photo 목표(360 + 60 × 수) */
    'photoWishN',
    'ord', 'extra',                            // 순서 조정 · 더한 순서(둘 다 키 목록일 뿐 · 글은 없다)
    /* ★[ALL_OPTIONAL 2026-08-07] 뺀 순서. 빠지면 미리듣기가 고객이 뺀 자리를 그대로 들려준다
       (화면은 멀쩡한데 들리는 예식이 다르다 — 이 파일이 15~19행에서 경고하는 바로 그 사고).
       ★값은 {키:1} 형태의 키 목록일 뿐 글이 아니다 — 서약문·편지는 여기에도 주소에도 싣지 않는다. */
    'off',                                     // 뺀 순서(키 목록)
    'entry', 'entryVoice',                     // 입장 멘트 · 입장 목소리
    /* ★[ENTRY_OUT_PICK 2026-08-12 사용자 지시 "따로따로"] 도착 직후 닫는 말을 **따로 고른다.**
       ★이 키는 한 번 막혔던 키다. 2026-08-11 에 'entryOut' 을 먼저 열어 뒀다가
         [PREVIEW_KEYS] 가 「엔진은 읽고 KEYS 에도 있는데 **값을 만드는 곳이 없다**」로 막았다
         (digital 2026-08-02 사고와 같은 꼴 · 아무도 안 채우는 키는 문이 아니라 구멍이다).
         그때 「빌더에서 묻는 화면과 함께 되살릴 것」이라 적어 뒀고, 지금 그렇게 되살린다 —
         order-preview.html 의 [ENTRY_OUT_PICK] 칩이 **같은 커밋**에서 이 값을 만든다.
       ★값은 '' 또는 A~F 한 글자뿐이다. 글이 아니다 — 서약문·편지는 여기에도 주소에도 안 싣는다.
       ★빈값이면 종전대로 S.entry 를 따라간다(이미 저장해 둔 분들의 소리가 오늘 바뀌지 않게). */
    'entryOut',                                // 도착 직후 닫는 말(빈값 = 입장 느낌 따라가기)
    /* ★[PREVIEW_UPTO 2026-08-12] 어디까지 걸어왔는지 — 미리듣기가 그 뒤를 안 들려주려고 읽는다.
       ★값은 방문한 단계 **키 목록**뿐이다(off·ord 와 같은 꼴). 고객이 쓴 글은 여기에도 안 싣는다.
       ★키를 여는 커밋과 **값을 만드는 커밋이 같다**(order-preview 의 _embedSave).
         2026-08-11 에 entryOut 을 키만 먼저 열었다가 [PREVIEW_KEYS] 에 막혔다 — 같은 실수를 안 한다. */
    'seen',                                    // 방문한 단계 키 목록(빈 배열 = 끝까지 걸었음)
    'guestVoice',                              // 하객 맞이 목소리
    /* ★[PV_INTRO 2026-10-02] 식전 영상 소개를 두 분 목소리로 하나('couple') — 값은 판 이름뿐 · 소개글(S.pvText)은 싣지 않는다(글칸) */
    'pvVoice',                                 // 식전 영상 소개 목소리
    // [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
    'ringwarm', 'ring',                        // 링 워밍 · 반지 교환
    // ★[PEAK_ONE 2026-08-07] 기록형은 서약과 편지 중 하나만 한다 — 그 선택이 S.vow 로 표현된다.
    //   빠지면 미리듣기가 늘 서약을 켠 채로 들려준다(고객이 편지를 골랐는데도).
    //   ★값은 'ok'/'off' 뿐이고 글이 아니다 — 서약문은 여기에도 주소에도 절대 싣지 않는다.
    'vow',                                     // 정점 선택(서약 켬/끔)
    /* ★[VOW_HOW 2026-10-02] 서약 읽는 방식 — 값은 'alt'|'each' 판 이름뿐(글 아님) · order-preview 의 «읽는 방식» 칩이 같은 커밋에서 만든다 */
    'vowHow',
    'vowFirst',                                // ★[VOW_FIRST 2026-10-06] 먼저 읽는 분 'g'|'b' — 여는 말 소리가 갈린다(127)
    /* ★'vowKind'(옛 «무엇을 읽나요» · THANKS_IN_VOW 10-11) 금지 — 2026-11-22 사용자 지시로 삭제 [THANKS_SWAP_1122] · 엔진이 읽지 않는 죽은 키(STORY_COVER) · 감사문은 welcomeKind */
    'welcomeKind',                             // ★[THANKS_SWAP_1122 2026-11-22] 감사 인사 ↔ 감사문 — 'thanks' = 감사문(여는 말 133 · 맺는 말 없음 · 값은 판 이름뿐 · 글 아님)
    /* ★[DECLARE_ANYONE 2026-10-12] declareWho 는 뺐다 — 이제 두 분이 칸에 적은 «읽는 분» 글(사람 이름일 수 있다)이라 공개 주소에 싣지 않는다(PREVIEW_KEYS 규칙).
       엔진은 빈칸이어도 같은 소리를 낸다(여는 말은 누가 읽든 하나 · 136). */
    'valley', 'toast', 'tribute',              // 사이 순서 · 축배 · 부모님 헌정 · ★[NO_INSTRUMENT_1116] 'song'(옛 코스 축가 종류 family · live)은 죽은 키 — 엔진이 «어쿠스틱 라이브»를 걷어 안 읽는다(STORY_COVER [PREVIEW_KEYS])
    /* ★[DECL_TITLE_1031 검토 174] 성혼 선언 읽어 주실 분의 호칭 코드('gdad'|'bdad'|'gmom'|'bmom'|'other') · 덕담 이어 하기 답('yes'|'no') · 그 답의 열쇠(코드뿐) — 여는 말 · 자리로 소리가 갈린다.
       ★«그 밖의 분» 칸 글(declareWho · 이름일 수 있다)은 여전히 싣지 않는다 */
    'declTitle', 'declBless', 'declBlessKey',
    'declHow', 'declPick',                     // ★[DECL_PREVIEW_KEYS_1205] 성혼선언 «누가»('narr' · 'person')와 나레이션 판(A · B · D · E · F) — 엔진(DECL_ENGINE_1205)이 읽는다 · 판 이름뿐 글 아님
    'tribHug',                                 // ★[TRIB_NO_HUG_1030 검토 172] 'off' = 인사만(포옹 줄 256 을 건너뛴다) — 172 때 빠져 공유 미리 듣기가 늘 포옹 줄을 들려줬다
    'songBy',                                  // ★[SONG_BY_1018] 축가 부르는 분 'friend'|'self' — 맺는 말 소리가 갈린다(210 · 250)
    'letter',                                  // 편지 낭독 대상
    'bless', 'blessProxy',                     // 부모님 덕담 · 나레이션 대독
    /* ★[BGM_INFO_1023 2026-10-23] 축사 · 편지 «음악과 함께» — 엔진이 낭독 아래 음악 크기(−20)를 가른다. 값은 { S5:{m:'bed'}, S6:{m:'bed'} } 판 이름뿐이다.
       ★옛 초안의 S.bgm 에는 «우리가 고른 곡» 기록(곡 이름 own.n)이 남아 있을 수 있다 — pick 이 'bed' 만 골라 싣는다(곡 이름은 주소에 절대 안 나간다). */
    'bgm',                                     // 음악 칸(축사 · 편지 «음악과 함께»만)
    'digital',                                 // 디지털 참석(배웅 장면이 갈린다) — ★INJECT · 식순 S 에는 없다
    /* ★[PHOTO_ASK 2026-08-16] 하객 사진 부탁 멘트 두 자리의 스위치 — ★INJECT · 식순 S 에는 없다.
       값은 **유무 boolean 뿐이다.** URL 은 절대 싣지 않는다 — 미리듣기 주소는 하객이 볼 수도 있는
       공개 링크이고, 이 저장소는 주소·큐에 고객 데이터를 안 싣는다(PREVIEW_KEYS 와 같은 규칙).
       원천은 사진 트랙의 `guideinfo.photoShareUrl` 이다(마이페이지가 저장 · guide 가 버튼으로 씀). */
    'photoShare',                              // 하객 사진 링크 유무 — ★INJECT · 식순 S 에는 없다
    /* ★[MEAL_GUIDE 2026-09-23] 식사 자리 안내 한 줄의 스위치 — ★INJECT · 식순 S 에는 없다.
       원천은 애프터 웨딩 트랙의 `diningDraft.venuePick`(모일 식당)이다. 값은 **유무 boolean 뿐** —
       식당 이름은 싣지 않는다(photoShare 와 같은 규칙). */
    'meal',                                    // 모일 식당을 골랐나 — ★INJECT · 식순 S 에는 없다
    /* ★[GUIDE_ON_1019 검토 138-2] 하객 안내 링크가 열려 있나 — 우리 «사진 올리기» 안내(5분 전 뒤 · 단체 사진 뒤)의 스위치 — ★INJECT · 식순 S 에는 없다.
       값은 유무 boolean 뿐 — 열쇠(토큰)는 싣지 않는다(photoShare 와 같은 규칙) · 원천은 production.guideToken + 예식 +30일 안 */
    'guide',
    /* ★[PHOTO_PRE_PICK_1030 PAUSE_PREF_1030 · 대본 섹션 10/30] 사진 전 안내 266(«식사는 안내된 예약 시간에 …»)을 고르는 두 값 — ★INJECT · 식순 S 에는 없다 · 유무 boolean 뿐
       mealFull = 모일 곳이 식사 자리(카페 · 다과만이 아님) · resv = 식사 예약 시각이 적혀 있다(다이닝 값 우선 · 키 없을 때만 하객 안내 옛 저장분) */
    'mealFull'   /* ★[NARR_DEPLOY_1116 검사 기대 갱신] resv(식사 예약 시각)는 뺐다 — NARR_FIX_1115_1(대표님 11/15 12:09 · 12:24) 식사 날 마무리도 287 판이라 엔진이 S.resv 를 더 읽지 않는다(죽은 키 · PREVIEW_KEYS) */
  ];

  /* ★INJECT = 엔진은 읽는데 식순 초안 S 에는 없는 키 [PREVIEW_DIGITAL]
     식순 빌더는 이 값을 묻지 않는다 — 청첩장 트랙에서 이미 정해진 것이라 다시 물으면 답이 둘이 된다.
     그래서 주소를 조립하는 이 순간에만 밖에서 받아 얹는다(url 의 두 번째 인자).
     ★S 에 써 넣지 말 것. order-preview 의 _embedSave() 가 S 를 통째로 부모에 보내 서버 초안에 굳는다 —
       청첩장 방식이 바뀌는 날 식순 초안에 박힌 옛 값만 남는다(확정 정보를 두 군데 적으면 한쪽만 고치는 날이 온다).
     이 목록이 있어야 [PREVIEW_KEYS] 검사가 "엔진은 읽는데 아무도 값을 안 만드는 키"를 잡을 수 있다.
     (2026-08-02 실제 사고: digital 이 KEYS 에만 있고 값을 넣는 곳이 없어, 디지털 참석 예식도 미리듣기는
      늘 오프라인 배웅으로 흘렀다. 검사는 '목록에 있나'만 봤고 '값이 오나'는 안 봤다.) */
  var INJECT = ['digital', 'photoShare', 'meal', 'guide', 'mealFull', 'photoN', 'photoWishN'];   /* ★[NARR_DEPLOY_1116 검사 기대 갱신] resv 뺌(위 KEYS 와 같은 까닭) */   // [PHOTO_PRE_PICK_1030] mealFull · resv 도 밖에서   // [GUIDE_ON_1019] guide 도 밖에서   // [GROUP_PHOTO 2026-09-26] photoN(가족 구도 수)은 단체 사진 트랙 값 — 관리자 «당일 콘솔»이 얹는다   // [PHOTO_ASK] 사진 링크 유무 · [MEAL_GUIDE] 모일 식당 유무도 밖에서 받아 얹는다

  /* [BGM_INFO_1023] 음악 칸 — 축사(S5) · 편지(S6)의 'bed' 만 남긴다(assets/bgm-slots.js clean 과 같은 규칙 · 이 파일은 그 파일 없이도 돈다) */
  /* ★[PREVIEW_LINK_SONGS_1101] 구간 곡 선택도 싣는다 — 구간(M1 …)은 { k } · 축사 · 편지(S5 · S6)는 { m:'bed', k } · 곡 번호(B01 꼴)만 ·
       옛 'M2_1' 꼴 · 모르는 값은 «고르지 않음»(BgmPicks.custK 와 같은 규칙) · 옛 링크(값 없음)는 그대로 기본곡 */
  var BGM_IDS = ['M1', 'M2', 'M4', 'M5', 'M6', 'M7', 'M8'], BGM_F = /^B\d{2,3}$/;
  function bgmOf(b) {
    var o = {}, n = 0; if (!b || typeof b !== 'object') return null;
    BGM_IDS.forEach(function (id) { var v = b[id]; if (v && typeof v === 'object' && BGM_F.test(String(v.k || ''))) { o[id] = { k: String(v.k) }; n++; } });
    ['S5', 'S6'].forEach(function (id) { var v = b[id]; if (v && v.m === 'bed') { o[id] = { m: 'bed' }; if (BGM_F.test(String(v.k || ''))) o[id].k = String(v.k); n++; } });
    return n ? o : null;
  }

  /* ★[B2_NA_01 2026-11-06 BATCH2 나01] 고른 나레이션 예시(S.narEx) · 테이블 수(S.tableN) · 덕담 수(S.blessN) · 성혼 선언 호칭 코드(declTitle)도 싣는다 —
       엔진은 RitualOpen(narExCue · tableN · declTitleOf)을 거쳐 읽어 위 KEYS 검사(PREVIEW_KEYS · S.xxx 만 센다)에 안 잡혔고,
       미리듣기에서 «격식 있게»(148)를 골라도 기본 137 로 흘렀다. 값은 숫자 · 코드뿐(글 아님) ·
       narEx = 예시 키 → 1 이상 정수(RitualOpen 이 있으면 narExOf 가 정한 값 · 옛 초안 맞바꿈 포함 · 없으면 같은 규칙의 짧은 판) ·
       tableN = RitualOpen.tableN 결과(1 ~ 6) · blessN = 1 ~ 4 정수 · declTitle = 호칭 코드(declTitleOf · 옛 declareWho 코드 포함) */
  var DECL_CODES = ['gdad', 'bdad', 'gmom', 'bmom', 'other'];
  function narExPick(S) {
    var nx = S && S.narEx, R = w.RitualOpen, o = {}, n = 0;
    if (!nx || typeof nx !== 'object') return null;
    var old = S.entryScene != null && +S.exv !== 2;   /* [BASE_SWAP_1023] 옛 초안의 «1» = 지금 기본(ritual-open exSwapped 와 같은 규칙) */
    Object.keys(nx).forEach(function (k) {
      if (!/^[a-zA-Z][a-zA-Z0-9]{0,23}$/.test(k)) return;
      var v;
      if (R && R.narExOf && R.NAR_EX) { if (!R.NAR_EX[k]) return; v = R.narExOf(S, k); }
      else { v = Math.floor(+nx[k]); if (!(v >= 1 && v <= 9)) return; if (old && v === 1 && (k === 'matjeol' || (k === 'candle' && (S.candleWho || 'mothers') === 'mothers'))) return; }
      if (v >= 1) { o[k] = v; n++; }
    });
    return n ? o : null;
  }
  function declPick(S) {
    var R = w.RitualOpen, t = (R && R.declTitleOf) ? R.declTitleOf(S) : (S.declTitle || ((S.declareWho === 'gdad' || S.declareWho === 'bdad') ? S.declareWho : ''));
    return DECL_CODES.indexOf(t) > -1 ? t : '';
  }

  // 고를 것만 골라 담는다. undefined·null 은 넣지 않는다 — 미리듣기 쪽 기본값이 그대로 서게(병합 주입).
  function pick(S) {
    var o = {};
    if (!S) return o;
    var _nx = narExPick(S); if (_nx) o.narEx = _nx;   /* [B2_NA_01] */
    if (S.tableN != null && +S.tableN >= 1) { var R0 = w.RitualOpen; o.tableN = (R0 && R0.tableN) ? R0.tableN(S) : Math.min(6, Math.max(1, Math.round(+S.tableN))); }   /* [B2_NA_01] */
    var _bn = Math.floor(+S.blessN); if (_bn >= 1 && _bn <= 4) o.blessN = _bn;   /* [B2_NA_01] */
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      if (k === 'bgm') { var bg = bgmOf(S.bgm); if (bg) o.bgm = bg; continue; }   /* [BGM_INFO_1023] 'bed' 만 · 옛 곡 이름 · 다른 값은 버린다 */
      if (k === 'declHow') { if (S.declHow === 'narr' || S.declHow === 'person') o.declHow = S.declHow; continue; }   /* [DECL_PREVIEW_KEYS_1205] 두 값뿐 */
      if (k === 'declPick') { if (/^[A-F]$/.test(String(S.declPick || ''))) o.declPick = S.declPick; continue; }   /* [DECL_PREVIEW_KEYS_1205] 판 글자 하나뿐 */
      if (k === 'declTitle') { var dt = declPick(S); if (dt) o.declTitle = dt; continue; }   /* [B2_NA_01] 호칭 코드만 */
      if (S[k] !== undefined && S[k] !== null) o[k] = (k === 'vowHow') ? (S[k] === 'each' ? 'each' : 'alt') : (k === 'vowFirst') ? (S[k] === 'b' ? 'b' : 'g') : (k === 'welcomeKind') ? (S[k] === 'thanks' ? 'thanks' : 'greet') : S[k];   /* [THANKS_SWAP_1122] 모르는 값은 감사 인사 */   /* [VOW_HOW] 판 이름 둘뿐 · 모르는 값은 'alt' */
    }
    return o;
  }

  /* 청첩장 상태(getMyState 의 invitation)에서 '디지털 참석'을 읽는다 [PREVIEW_DIGITAL]
     ★규칙의 원문은 서버 한 곳뿐이다 — automation/platform/85_invitation.gs 의 _invCouplesFields():
         var live = (method==='online'||method==='both'||(method==='self'&&draft.selfQR)) ? 'Y' : 'N';
       그 조건을 여기에 옮겨 적지 않는다. 옮겨 적으면 규칙이 바뀌는 날 이 사본만 옛 규칙을 지킨다.
       여기서는 서버가 이미 계산해 넘긴 '결과'만 읽는다:
         ① inv.digital            — buildInvitationState 가 같은 함수로 계산해 준 값(발행 전 초안도 유효)
         ② inv.published.urls.live — 발행된 청첩장의 라이브 주소(''이면 디지털 참석 없음)
       ①이 없는 화면(GAS 재배포 전)에서는 ②로 내려앉는다 — 미발행이면 false, 즉 오늘까지의 동작 그대로다.
       조용히 틀리는 대신 조용히 예전대로 도는 쪽을 고른 것이다(고치는 방향이 둘일 때 덜 나쁜 쪽). */
  /* ★[PHOTO_ASK 2026-08-16] 사진 링크가 «있나»만 읽는다 — 주소는 안 옮긴다.
     규칙의 원문은 마이페이지 한 곳이다(photoShareNorm: http(s) 만 · 300자).
     여기서 그 정규화를 옮겨 적지 않는다 — 옮겨 적으면 규칙이 바뀌는 날 이 사본만 옛 규칙을 지킨다.
     서버가 이미 걸러 넣은 값이 http(s) 로 시작하는지만 본다(80_production.gs 도 같은 조건으로 저장한다). */
  function photoShareOf(gi) {
    var u = gi && (gi.photoShareUrl || gi.photoShare);
    return /^https?:\/\//i.test(String(u || ''));
  }

  /* ★[MEAL_GUIDE 2026-09-23] 모일 식당을 «골랐나»만 읽는다 — 이름은 안 옮긴다.
     규칙의 원문은 서버 80_production.gs 의 하객 안내 조립이다:
       dining_on !== 'N' 이고 venuePick 이 위저드 자리표시 문구(DN_PLACEHOLDER)가 아니다.
     ★자리표시 목록을 여기 옮겨 적지 않는다 — 부르는 쪽(mypage)이 자기 DN_PLACEHOLDER 를 넘긴다.
       옮겨 적으면 선택지가 바뀌는 날 이 사본만 옛 목록을 지킨다. 목록이 안 오면 «안 골랐다»로 본다(안전한 쪽). */
  function mealOf(dd, placeholders) {
    if (!dd || String(dd.dining_on || '').trim() === 'N') return false;
    var p = String(dd.venuePick || '').trim();
    if (!p || !placeholders || !placeholders.length) return false;
    return placeholders.indexOf(p) === -1;
  }

  /* ★★[PHOTO_PRE_PICK_1030 PAUSE_PREF_1030 · 대본 섹션 10/30 14:22] 사진 전 안내 판 고르기 — 266(식사 있음)은 «식사는 안내된 예약 시간에 두 사람과 함께»라고 말한다.
       그래서 266 은 ① 모일 곳이 식사 자리 ② 예약 시각이 적혀 있다 ③ 하객 안내가 열려 있다 — 셋 다일 때만 · 다이닝은 있는데 하나라도 비면 26(중립) · 안 고른 날 265.
     mealFullOf — 식사 자리인가는 아래 diningStatusOf(지금 고른 곳의 음식 분류) 한 곳에서 판정한다 [DINE_STATUS_NI16] · 종전의 «담은 곳 설명 · 옛 식사 형태» 판정은 걷었다. */
  var CAFE_RE = /카페|디저트|베이커리|제과|다과|티룸|커피/;
  /* ★★[DINE_STATUS_NI16 2026-11-05 이음매 NI16] 식사 · 카페를 «지금 고른 곳»의 음식 분류로 한 번 판정한다 — none · undecided · cafe · meal · needs-confirmation.
       ① dining_on=N → none ② 고른 곳 없음 · 자리표시 → undecided ③ 지금 고른 곳(venuePick)의 음식 분류만 근거로 모은다 —
         목록(DINE_DB · assets/dining-data.js)의 f(음식 종류) · 지도에서 담은 곳(src=kakao)의 분류(«음식점 > 카페 > …» 토막만 · 거리 · 주소는 버린다).
         목록의 m(분위기) · 담은 곳 설명의 거리 · 가격 · 빈 값은 근거가 아니다. 목록에서 담은 곳(src=db)은 그 설명이 아니라 지금 목록의 f 를 본다.
       ④ 근거끼리 엇갈리면(카페 대 식사) needs-confirmation · 하나뿐이거나 같으면 그 값 · 근거가 없으면 needs-confirmation(목록을 아직 못 읽었을 때도 · 식사로 짐작하지 않는다).
       옛 «식사 형태»(mealType)는 지금 고른 곳과 이어진 근거가 아니라 판정에 쓰지 않는다(옛 «카페»가 지금 고른 한정식을 덮던 것). */
  function _foodKind(txt) { var t = String(txt || '').trim(); if (!t) return ''; return CAFE_RE.test(t) ? 'cafe' : 'meal'; }
  function _dbKind(name) {
    var db = (w.DINE_DB) ? w.DINE_DB : ((typeof DINE_DB !== 'undefined' && DINE_DB) ? DINE_DB : null); if (!db || !db.length) return '';
    for (var i = 0; i < db.length; i++) if (db[i] && String(db[i].n || '').trim() === name) { var f = Array.isArray(db[i].f) ? db[i].f.join(' ') : ''; return _foodKind(f); }
    return '';
  }
  /* ★[B2_FIX_NI16 2026-11-06 재검증 재수정] 옛 저장분 — 지도 장소 API 가 분류 끝 토막만 보내던 때 담은 곳(«한식 · 1.2km · 주소»)은 «>»가 없어 늘 확인 필요였다.
       첫 토막이 분명한 음식 분류 낱말일 때만 근거로 본다(카페 말 · 아래 식사 분류 목록) · 숫자가 든 토막(주소 · 거리) · 상호(«스타벅스»)는 근거가 아니다(식사로 짐작하지 않는다) */
  var MAP_MEAL_RE = /^(한식|중식|중국요리|일식|양식|분식|뷔페|한정식|아시아음식|패밀리레스토랑|레스토랑|퓨전요리|이탈리안|프랑스음식|스테이크,립|육류,고기|갈비|삼겹살|해물,생선|회|초밥,롤|샤브샤브|국수|칼국수|냉면|국밥|해장국|곰탕|설렁탕|감자탕|찌개,전골|곱창,막창|오리|장어|닭요리|돈까스,우동|족발,보쌈|쌈밥|두부전문점|순대|추어|매운탕,해물탕|게,대게|조개|복어|낙지|주꾸미|아구|베트남음식|태국음식|인도음식|멕시칸,브라질|치킨|피자|브런치)$/;
  function _mapKind(m) {   /* 지도 분류 «음식점 > 한식 > … · 1.2km · 주소» — '>' 가 든 토막만 분류로 본다(주소의 «카페거리»를 카페로 읽지 않게) */
    var parts = String(m || '').split(' · ');
    for (var i = 0; i < parts.length; i++) if (parts[i].indexOf('>') > -1) return _foodKind(parts[i]);
    var t = String(parts[0] || '').trim();   // [B2_FIX_NI16] 옛 끝 토막 꼴
    if (!t || /\d/.test(t)) return '';
    if (CAFE_RE.test(t)) return 'cafe';
    return MAP_MEAL_RE.test(t) ? 'meal' : '';
  }
  function diningStatusOf(dd, placeholders) {
    if (!dd) return 'undecided';
    if (String(dd.dining_on || '').trim() === 'N') return 'none';
    if (!mealOf(dd, placeholders)) return 'undecided';
    var p = String(dd.venuePick || '').trim(), f = Array.isArray(dd._favs) ? dd._favs : [], ev = [];
    var k = _dbKind(p); if (k) ev.push(k);
    for (var i = 0; i < f.length; i++) if (f[i] && String(f[i].n || '').trim() === p && f[i].src === 'kakao') { var mk = _mapKind(f[i].m); if (mk) ev.push(mk); }
    if (!ev.length) return 'needs-confirmation';
    for (var j = 1; j < ev.length; j++) if (ev[j] !== ev[0]) return 'needs-confirmation';
    return ev[0];
  }
  function mealFullOf(dd, placeholders) { return diningStatusOf(dd, placeholders) === 'meal'; }   /* [PHOTO_PRE_PICK_1030] 사진 전 안내 · 식사 안내 판 — 확인된 식사만 */
  /* ★★[RESV_PARSE_NI17 2026-11-05 이음매 NI17] resvOf — 식사 예약 «시각»이 있나.
       값: 다이닝 칸(reserveTime)이 null · undefined 가 아니면 그 값(빈 값 · 공백 = 지움 · 옛 값을 되살리지 않는다) · 그때만 하객 안내 옛 저장분.
       시각: 글 전체가 시각 꼴일 때만 — 13:30 · 9:05(0 ~ 23시 · 0 ~ 59분) · 13시 · 13시 30분 · 오전 / 오후 1 ~ 12시[ M분].
       «미정 · 예약 전 · 추후 안내 · 취소 · 24:80 · 오후 13시 · 13:30 취소»처럼 다른 말이 섞이거나 범위를 벗어나면 예약 없음(문장에서 숫자만 뽑지 않는다). */
  function resvTimeOk(t) {
    var s = String(t == null ? '' : t).trim(), m; if (!s) return false;
    var hm = function (h, mi, lo, hi) { h = +h; mi = (mi == null || mi === '') ? 0 : +mi; return h >= lo && h <= hi && mi >= 0 && mi <= 59; };
    if ((m = /^(\d{1,2}):(\d{2})$/.exec(s))) return hm(m[1], m[2], 0, 23);
    if ((m = /^(오전|오후)\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?$/.exec(s))) return hm(m[2], m[3], 1, 12);
    if ((m = /^(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?$/.exec(s))) return hm(m[1], m[2], 0, 23);
    return false;
  }
  function resvOf(dd, gi) {
    var t = (dd && dd.reserveTime != null) ? dd.reserveTime : (gi && gi.reserveTime);
    return resvTimeOk(t);
  }

  /* ★[CONSOLE_INJECT_1019 검토 138-0] 모일 식당 자리표시(장소가 아닌 고르기 값) 단일 원천 — 마이페이지 DN_PLACEHOLDER · 관리자 «당일 콘솔»이 같은 목록을 쓴다(console-inject.mjs 가 대조) */
  var DINE_PH = ['직접 섭외할게요', '상담 때 함께 정할게요', '장소 미정', '다이닝 없이 진행할게요'];
  /* [GUIDE_ON_1019] 하객 안내가 «열려 있나» — 열쇠가 있고 닫히지 않았다(닫힘 판정은 부르는 쪽 · 마이페이지 _guideLinkClosed · 관리자는 예식일 +30) */
  /* ★[GUIDE_ALWAYS_202 검토 202] 열쇠(guideToken)는 다이닝 · 좌석을 마친 뒤에 생겨 그 전엔 사진 올리기 안내가 빠졌다 — 모든 예식에 하객 안내가 나가니 열쇠와 상관없이 켜짐 · 예식 +30일 지나 닫힌 링크만 끔(token 인자는 옛 부르는 곳 그대로 받는다) */
  function guideOf(token, closed) { return !closed; }

  function digitalOf(inv) {
    if (!inv) return false;
    if (typeof inv.digital === 'boolean') return inv.digital;
    var u = inv.published && inv.published.urls;
    return !!(u && u.live);
  }

  // 한글이 섞여도 안전한 base64 — 받는 쪽(console.html)은 atob → decodeURIComponent(escape(...)) 로 푼다.
  function enc(o) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  }

  /* 미리듣기 주소. S 가 없거나 코스가 없으면 '' — 부르는 쪽은 이 빈 값으로 '들려줄 게 없다'를 판단한다.
     (버튼을 띄울지 말지를 두 곳이 각자 판단하면 조건이 갈라진다)
     extra = INJECT 키만 받는다(여기서도 담을 것을 센다) · 없으면 미리듣기 쪽 기본값이 그대로 선다. */
  function url(S, extra) {
    if (!S || !S.course) return '';
    var o = pick(S);
    if (extra) {
      for (var i = 0; i < INJECT.length; i++) {
        var k = INJECT[i];
        if (extra[k] !== undefined && extra[k] !== null) o[k] = extra[k];
      }
    }
    return '/console.html?mode=preview&embed=1&S=' + encodeURIComponent(enc(o));
  }

  // 초안(p.ritualDraft)에서 바로 — 마이페이지처럼 서버 초안만 쥔 곳이 쓴다. v3 초안만 미리듣기가 읽을 수 있다.
  function urlFromDraft(rd, extra) {
    if (!rd || rd._v !== 3 || !rd.S) return '';
    return url(rd.S, extra);
  }

  w.RitualPreviewLink = { KEYS: KEYS, INJECT: INJECT, pick: pick, url: url, urlFromDraft: urlFromDraft, digitalOf: digitalOf, photoShareOf: photoShareOf, mealOf: mealOf, mealFullOf: mealFullOf, diningStatusOf: diningStatusOf, resvOf: resvOf, resvTimeOk: resvTimeOk, guideOf: guideOf, DINE_PH: DINE_PH };
})(window);
