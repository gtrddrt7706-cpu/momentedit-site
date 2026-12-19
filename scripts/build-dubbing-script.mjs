#!/usr/bin/env node
// 나레이션 녹음 대본 생성기 — 식순 문안은 assets/ritual-data.js에서 직접 읽어 손으로 옮겨 적는 사고를 없앤다.
//   실행: node scripts/build-dubbing-script.mjs
//   출력: docs/plans/식순연구/더빙_녹음_대본_최종.md (설명 포함)
//         docs/plans/식순연구/더빙_녹음_대본_최종.txt (TTS 붙여넣기 전용)
// 식순 밖 클립(응답형 W2 · 폐식 후·브릿지 N · 혼주 편지 G10)은 2026-07-26 확정안 원문을 이 파일에 싣는다.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const D = require(path.join(root, 'assets/ritual-data.js'));
/* [ASK_SOURCE] 응답형 예고문(declare-ask-a)의 원천은 ritual-cue.js 의 EXTRA 다 —
   큐 엔진만 쓰는 문안이라 ritual-data 에 자리가 없다. 여기서 베끼지 말고 그쪽을 읽는다.
   ★선언을 파일 맨 위로 올렸다 — 아래 padOf 가 쓰던 것과 «같은» RC 다. 둘로 만들면 죽는다. */
const RC = require(path.join(root, 'assets/ritual-cue.js'));
/* [EX_MANY_1017] 나레이션 멘트 예시의 원천(NAR_EX · narExClips) — 글은 RC.EXTRA 로 읽는다(같은 원천) · 목록 · 이름표만 여기서 */
const RO = require(path.join(root, 'assets/ritual-open.js'));

const syl = (s) => (s.match(/[가-힣]/g) || []).length;
const sec = (s) => Math.round((syl(s) / 300) * 60);

// ── 그룹 정의. code:true = ritual-data.js에서 읽음(원천 일치 보장)
const G = [
  { n: 1, t: '식전 하객 맞이 안내방송', tone: '밝고 정중한 안내 방송체 · 천천히 · 핵심은 앞뒤로 반복', items: [
    ['G1-1', '입장 직후', 'guest-1-arrival', D.GUEST[0][1]],
    ['G1-2', '시작 10분 전', 'guest-2-10min', D.GUEST[1][1]],
    ['G1-3', '시작 5분 전', 'guest-3-5min', D.GUEST[2][1]],
    ['G1-4', '시작 1분 전', 'guest-4-1min', D.GUEST[3][1]],
  ], note: 'G1-1은 문이 열릴 때 한 번 나간다(되풀이하지 않는다 · GUEST_ONCE_1019). 숫자는 TTS 오독을 막으려 한글로 적었다.\n★G1-4의 AI 음성 고지 두 문장("오늘 예식은 미리 준비한 안내 음성으로 진행합니다"~"두 사람이 직접 정했습니다")은 빼지 말 것 — 예식 전체에서 이 고지가 나가는 유일한 자리다.' },

  { n: 2, t: '신랑·신부 입장 멘트 (6종 택1 · 전부 녹음)', tone: '첫 감동을 여는 고조되는 낭독 · 마지막 "신랑 신부, 입장!"은 또렷하고 힘 있게', items:
    Object.keys(D.ENTRY).map((k) => [`G2-${k}`, D.ENTRY[k].d, `entry-${k}`, D.ENTRY[k].nar]),
    note: '코스별 기본값: 담백 A · 감동 D · 가족 E · 미니멀 B · 축하 F. 고객이 다시 고를 수 있어 6종 모두 필요하다.' },

  { n: 3, t: '고정 순간 진행 나레이션 (블록 시작·마무리)', tone: '차분하고 유려한 진행체', items: [
    ['G3-1', '환영 시작', 'narr-welcome-in', D.NARR.welcome.nar],
    ['G3-1F', '감사 인사 시작 · 맞절 뒤 기본 (215#1 + 260#2 · SEAM_WORD_1107 J06)', 'narr-welcome-in-face', RC.EXTRA['narr-welcome-in-face']],
    ['G3-MV1', '식중 영상 여는 말 ① 감사 영상(기본) (MID17_CLIPS_1107)', 'midvideo-in-thanks', RC.EXTRA['midvideo-in-thanks']],
    ['G3-MV2', '식중 영상 여는 말 ② 두 사람 이야기 (MID17_CLIPS_1107)', 'midvideo-in-story', RC.EXTRA['midvideo-in-story']],
    ['G3-MV3', '식중 영상 여는 말 ③ 어떤 영상이든 (MID17_CLIPS_1107)', 'midvideo-in-plain', RC.EXTRA['midvideo-in-plain']],
    ['G3-MV4', '식중 영상 받는 말 · 감사(① 뒤) (MID17_CLIPS_1107)', 'midvideo-out-thanks', RC.EXTRA['midvideo-out-thanks']],
    ['G3-MV5', '식중 영상 받는 말 · 이야기(②③ 뒤) (MID17_CLIPS_1107)', 'midvideo-out-story', RC.EXTRA['midvideo-out-story']],
    ['G3-NR1', '덕담 한 분 · 신랑 아버님 (NARR_ROLE_1115)', 'bless-one-gf', RC.EXTRA['bless-one-gf']],
    ['G3-NR2', '덕담 한 분 · 신부 아버님 (NARR_ROLE_1115)', 'bless-one-bf', RC.EXTRA['bless-one-bf']],
    ['G3-NR3', '덕담 한 분 · 신랑 어머님 (NARR_ROLE_1115)', 'bless-one-gm', RC.EXTRA['bless-one-gm']],
    ['G3-NR4', '덕담 한 분 · 신부 어머님 (NARR_ROLE_1115)', 'bless-one-bm', RC.EXTRA['bless-one-bm']],
    ['G3-NR5', '덕담 여러 분 · 첫 분 신랑 아버님 (NARR_ROLE_1115)', 'bless-first-gf', RC.EXTRA['bless-first-gf']],
    ['G3-NR6', '덕담 여러 분 · 첫 분 신부 아버님 (NARR_ROLE_1115)', 'bless-first-bf', RC.EXTRA['bless-first-bf']],
    ['G3-NR7', '덕담 여러 분 · 첫 분 신랑 어머님 (NARR_ROLE_1115)', 'bless-first-gm', RC.EXTRA['bless-first-gm']],
    ['G3-NR8', '덕담 여러 분 · 첫 분 신부 어머님 (NARR_ROLE_1115)', 'bless-first-bm', RC.EXTRA['bless-first-bm']],
    ['G3-NR9', '축사 여는 말 · 신랑 친구 (NARR_ROLE_1115)', 'speech-gfr', RC.EXTRA['speech-gfr']],
    ['G3-NR10', '축사 여는 말 · 신부 친구 (NARR_ROLE_1115)', 'speech-bfr', RC.EXTRA['speech-bfr']],
    ['G3-NR11', '축사 여는 말 · 신랑 가족 (NARR_ROLE_1115)', 'speech-gfa', RC.EXTRA['speech-gfa']],
    ['G3-NR12', '축사 여는 말 · 신부 가족 (NARR_ROLE_1115)', 'speech-bfa', RC.EXTRA['speech-bfa']],
    ['G3-NR13', '축사 여는 말 · 두 사람 친구 (NARR_ROLE_1115)', 'speech-cfr', RC.EXTRA['speech-cfr']],
    ['G3-NR14', '축가 여는 말 · 신랑 친구 (NARR_ROLE_1115)', 'song-who-gfr', RC.EXTRA['song-who-gfr']],
    ['G3-NR15', '축가 여는 말 · 신부 친구 (NARR_ROLE_1115)', 'song-who-bfr', RC.EXTRA['song-who-bfr']],
    ['G3-NR16', '축가 여는 말 · 신랑 가족 (NARR_ROLE_1115)', 'song-who-gfa', RC.EXTRA['song-who-gfa']],
    ['G3-NR17', '축가 여는 말 · 신부 가족 (NARR_ROLE_1115)', 'song-who-bfa', RC.EXTRA['song-who-bfa']],
    ['G3-NR18', '축가 여는 말 · 두 사람 친구 (NARR_ROLE_1115)', 'song-who-cfr', RC.EXTRA['song-who-cfr']],
    ['G3-NR19', '축가 두 분 직접 · 신랑 (NARR_ROLE_1115)', 'song-self-g', RC.EXTRA['song-self-g']],
    ['G3-NR20', '축가 두 분 직접 · 신부 (NARR_ROLE_1115)', 'song-self-b', RC.EXTRA['song-self-b']],
    ['G3-NR21', '축가 두 분 직접 · 둘이 함께 (NARR_ROLE_1115)', 'song-self-c', RC.EXTRA['song-self-c']],
    /* ★[ROLE_SHIP_1117] 9 ~ 21 은 대표님 11/17 고른 새 글(축사 S1 · 축가 G2 · 두 분 직접 E1) · 22 ~ 26 = 안 고른 날 둘 + 뒤 붙임 박수 셋 */
    ['G3-NR22', '축사 여는 말 · 안 고른 날 · 그 밖의 분 (ROLE_SHIP_1117)', 'speech-none', RC.EXTRA['speech-none']],
    ['G3-NR23', '축가 여는 말 · 안 고른 날 · 그 밖의 분 (ROLE_SHIP_1117)', 'song-none', RC.EXTRA['song-none']],
    ['G3-NR24', '축사 뒤 붙임 박수 (ROLE_SHIP_1117)', 'clap-speech', RC.EXTRA['clap-speech']],
    ['G3-NR25', '축가 뒤 붙임 박수 · 가족 · 친구 (ROLE_SHIP_1117)', 'clap-song', RC.EXTRA['clap-song']],
    ['G3-NR26', '축가 뒤 붙임 박수 · 두 분 직접 (ROLE_SHIP_1117)', 'clap-self', RC.EXTRA['clap-self']],
    /* ★[NARR_GO_1122] 384 · 385 — 받은 소리를 잘라 붙인 판(새 녹음 = 385 첫 문장 하나 · ONLINE_GREET_1119 우성 후보 a) · 조립은 scripts/splice-narr-go-1122.py(43 처럼 전용) */
    ['G3-NG1', '혼인 서약 시작 · 맞절이 «마주 보고 서»라고 한 날 (13 둘째 문장 뺌 · NARR_GO_1122)', 'narr-vow-in-face', RC.EXTRA['narr-vow-in-face']],
    ['G3-NG2', '개식 선언 · 온라인 날 (137 첫 문장만 새 녹음 · NARR_GO_1122)', 'narr-open-online', RC.EXTRA['narr-open-online']],
    /* ★[CLOSE_C_GO_1122] 386 ~ 389 — 온라인 날 폐식 인사 · 판마다 구령 앞에 감사 한 줄(새 녹음 = 그 한 줄 · CLOSE_C_TUNE r1) · 조립 scripts/splice-close-c-1122.py */
    ['G3-CC1', '닫는 인사 · 온라인 날 (108 구령 앞 감사 한 줄 · CLOSE_C_GO_1122)', 'narr-close-bow-online', RC.EXTRA['narr-close-bow-online']],
    ['G3-CC2', '닫는 인사 예시 2 · 온라인 날 (185 · CLOSE_C_GO_1122)', 'narr-close-bow-ex2-online', RC.EXTRA['narr-close-bow-ex2-online']],
    ['G3-CC3', '닫는 인사 예시 3 · 온라인 날 (186 · CLOSE_C_GO_1122)', 'narr-close-bow-ex3-online', RC.EXTRA['narr-close-bow-ex3-online']],
    ['G3-CC4', '닫는 인사 예시 4 · 온라인 날 (187 · CLOSE_C_GO_1122)', 'narr-close-bow-ex4-online', RC.EXTRA['narr-close-bow-ex4-online']],
    ['G3-2', '환영 마무리', 'narr-welcome-out', D.NARR.welcome.end],
    ['G3-3', '혼인 서약 시작', 'narr-vow-in', D.NARR.vow.nar],
    ['G3-4', '혼인 서약 마무리', 'narr-vow-out', D.NARR.vow.end],
    ['G3-5', '반지 교환 시작', 'narr-ring-in', D.NARR.ring.nar],
    ['G3-6', '반지 교환 마무리', 'narr-ring-out', D.NARR.ring.end],
    ['G3-7', '사이 순서: 와인 유니티', 'narr-valley-wine', D.NARR.valleyWine],
    ['G3-8', '사이 순서: 케이크', 'narr-valley-cake', D.NARR.valleyCake],
    ['G3-9', '축가 도입', 'narr-song', D.NARR.song],
    ['G3-10', '편지 낭독 마무리', 'narr-letter-end', D.NARR.letterEnd],
    /* ★G3-11 «성혼 선언(가족) 도입»(21) 금지 — 2026-10-12 사용자 지시로 삭제 [DECLARE_BY_PERSON] · 읽는 분마다 여는 말(G5-5~7)이 그 자리 */
    ['G3-12', '부모님 덕담: 문 여는 버전', 'narr-bless-open', D.NARR.blessOpenFamily],
    ['G3-13', '부모님 덕담: 중간 버전', 'narr-bless-mid', D.NARR.blessMid],
    ['G3-14', '부모님 덕담 마무리', 'narr-bless-end', D.NARR.blessEnd],
    ['G3-14L', '부모님 덕담 마무리: 길었을 때', 'narr-bless-end-long', D.NARR.blessEndLong],
    /* ★[CLOSE_BOW 2026-09-26 코워크 회신5 4-2] 끝 선언 · 두 분 인사 · 마지막 박수(108) — 26 앞에 나간다. 원천 D.NARR.closeBow */
    ['G3-15a', '본식 끝 · 두 분 인사(마지막 박수)', 'narr-close-bow', D.NARR.closeBow],
    ['G3-15', '폐식 · 사진 안내', 'narr-close', D.NARR.close],
  ], note: 'G3-15(사진 안내)는 가장 느리게 · 마지막 문장 뒤 여운을 길게.\n★G3-14 / G3-14L은 택1이다. 덕담이 3분을 넘겨 디렉터가 받아 끊은 날에만 G3-14L이 나간다(런북 §8 4단 · §11-A).\n  G3-14보다 한 톤 더 낮고 느리게 · 어른의 말을 요약해 받는 문장이라 서두르면 밟는 소리가 된다.\n  둘을 같은 세션에서 이어 녹음하지 말 것 — 앞 문장의 여운이 남아 두 클립이 같은 톤이 된다.\n  ★톤을 맞추려 하지 말 것. 한 예식에서는 둘 중 하나만 나가므로 하객은 둘을 나란히 듣지 않는다 — "교체가 티 날까 봐" 같은 호흡으로 찍으면 G3-14L이 존재할 이유가 사라진다.' },

  { n: 4, t: '편지 낭독 도입', tone: '감동을 낮게 인(in)하는 정점 도입 · 도입만 성우, 본문은 부부가 직접', items:
    Object.keys(D.LETTER).map((k) => [`G4-${k}`, D.LETTER[k].d, `letter-${k}`, D.LETTER[k].nar]),
    note: '최우선 리테이크 구간. 나레이터는 프레임만 얹고 물러난다 · 낭독 뒤 해설하지 않는다.' },

  /* ★★[DECLARE_BY_PERSON 2026-10-12 사장님 «성혼 선언은 나레이션이 하지 않을 거야 · 아버지나 친구 지인분이 하게만 할 거야 · 그게 싫다면 서약으로»]
     선언문은 사람만 읽는다 — 나레이션은 순서를 여는 말(누가 읽든 한 줄 · [DECLARE_ANYONE] 사람을 부르는 G5-5 · G5-6 걷음)과 맺는 말(G12-5)만.
     ★G5-1 · G5-2(나레이션 선언 · 30 · 31) · G5-4(가족 낭독 폴백 · 32) 금지 — 사용자 지시로 삭제. 고를 수 있는 갈래가 아니라 대본에서 뺐다([ASK_RETIRED] 와 같은 까닭).
       번호 30 · 31 · 32 는 FILES 에 남겨 뒤 번호를 안 밀었다(RETIRED). */
  { n: 5, t: '성혼 선언 · 여는 말', tone: '정중하게 · 짧게 · 누가 선언하는지만 알리고 물러난다', items: [
    ['G5-7', '성혼 선언 여는 말(누가 읽든 하나)', 'narr-declare-in-friend', D.NARR.declareIn],
  ], note: '선언 여는 말 하나 — 누가 읽든 같다(읽는 분은 두 분이 칸에 적는다 · 나레이션은 이름을 부르지 않는다). 이 줄 뒤에 그분이 큰 글씨 선언문을 직접 읽는다 — 나레이션은 선언문을 읽지 않는다.\n화촉 여는 줄(«…께서 앞으로 나와 주시겠습니다»)과 같은 결로 · 동작을 시키지 않는다(«그대로 읽어 주십시오» 뺌).' },

  /* ★★[ASK_RETIRED 2026-09-21 사장님 지시] 「G5 택1 · 하객 응답」 그룹을 통째로 뺐다.
     사장님 원문: *「ai성우라서 한계가잇어 자연스럽지못해」*
     저장소가 이미 적어 둔 근거와 같다 — 한 명이 「네, 그러겠습니다」를 말하면
     군중이 아니라 한 사람의 대답으로 들리고 그 순간 예식이 우스워진다.
     ★클립 33·34·35 는 RETIRED 로 끄고 파일·번호는 남겼다.
     ★되살릴 조건은 «문안 수정»이 아니라 **사람 목소리**다. 여기 문안을 다시 적지 말 것 —
       [ASK_SOURCE] 가 경고한 그대로, 사본을 만들면 원천과 갈라진다. */

  // [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
  //   G6 자리가 통째로 빠졌다. 남은 그룹 번호(7·8…)는 일부러 그대로 둔다 — 당기면 G7-family 같은
  //   클립 ID가 전부 밀려 시트·타입캐스트 핸드오프가 함께 어긋난다. 번호는 라벨일 뿐 순서가 아니다.

  { n: 7, t: '링 워밍', tone: '온기 있는 안내 · 속도 통제 문장은 또렷하게', items:
    Object.keys(D.RINGWARM).map((k) => [`G7-${k}`, D.RINGWARM[k].d, `ringwarm-${k}`, D.RINGWARM[k].nar]),
    note: '링워밍 시간 초과는 예식 지연 원인 1위다. 반지는 리본·카드에 묶어 돌리고, 전달 담당자를 1명 지정하고, 음악을 버퍼로 깔아 둔다.' },

  { n: 8, t: '부모님 헌정', tone: '감사·헌정 · 가장 낮고 느리게(정점 사이 완충 구간)', items: [
    ['G8-in', '헌정 시작', 'tribute-in', D.TRIBUTE.nar],
    ['G8-out', '헌정 마무리', 'tribute-out', D.TRIBUTE.end],
    /* ★[TRIB_NAME_1014 · TRIB_CALL_1014 2026-10-14] 141 · 142 · 143 — 이름 줄 · 짝 줄(선언 바로 뒤) · 구호 · 새 코스만 · 문안은 RC.EXTRA(원천 ritual-open NAR) */
    ['G8-name', '부모님께 인사 · 이름 줄', 'narr-tribute-name', RC.EXTRA['narr-tribute-name']],
    ['G8-pair', '부모님께 인사 · 짝 줄 (성혼 선언 바로 뒤인 날)', 'narr-tribute-pair', RC.EXTRA['narr-tribute-pair']],
    ['G8-call', '부모님께 인사 · 구호', 'tribute-call', RC.EXTRA['tribute-call']],
    ['G8-call-say', '부모님께 인사 · 구호 (말로 인사 날)', 'tribute-call-say', RC.EXTRA['tribute-call-say']],
    ['G8-hug', '부모님께 인사 · 포옹 청하기(구호 뒤 · TRIB_HUG_CALL_1018 검토 124)', 'tribute-hug', RC.EXTRA['tribute-hug']],   // ★[TRIB_CALL_SAY_1014 라운드 3] 145
  ], note: '감동 코스에서 편지와 성혼 선언 사이의 완충이다. 감정적으로 녹음하면 세 정점이 평평해진다.' },

  /* ★[TOAST_SCENE 2026-08-09] 「둘 다」는 문안이 둘이다 — 커팅 뒤 나이프를 걷고 잔을 쥐여 드리는
     15~20초를 두 번째 문안이 덮는다. 키를 훑어 만들면 그 두 번째가 대본에서 빠진다(실제로 빠졌다).
     ★nar2 가 있는 모드는 한 줄 더 낸다. 모드를 늘려도 자동으로 따라온다 — 손으로 적지 않는다. */
  { n: 9, t: '축배·케이크', tone: '밝고 활기 · "위하여!"는 힘 있게 · 카운트(하나, 둘, 셋)는 또렷하게', items:
    Object.keys(D.TOAST).flatMap((k) => {
      const t = D.TOAST[k];
      const rows = [[`G9-${k}`, t.d, `toast-${k}`, t.nar]];
      if (t.nar2) rows.push([`G9-${k}-b`, t.d + ' · 잔을 들고 선창', 'toast-both-b', t.nar2]);
      return rows;
    }),
    note: '축배 뒤에는 폐식으로 넘어가는 온도 낙차가 커서 무음을 4~5초로 길게 준다.\n'
      + '★"다 함께 위하여, 하고 답해 주시면 됩니다"는 하객에게 답을 가르치는 문장이다 — 빼면 선창에 돌아오는 소리가 없다.\n'
      + '★"하나, 둘, 셋"은 방 전체가 같은 순간을 보게 하는 신호다. 붙여 읽지 말고 한 박씩 띄운다.' },

  { n: 10, t: '어른(혼주)께 드리는 안내 편지 낭독', tone: '격식 있고 정중한 편지 낭독 · 아주 차분하게', items: [
    ['G10', '어른께 드리는 안내(전문 통낭독)', 'parents-letter', [
      '안녕하십니까. 귀한 자녀분의 혼사를 맡게 된 모먼트에디트입니다. 예식을 준비하는 사람으로서, 어른께 먼저 인사드리는 것이 도리라 생각하여 이 글을 올립니다.',
      '한 사람을 오늘까지 길러 혼사에 이르게 하신 그 세월을, 저희가 다 알 수는 없습니다. 다만 그 시간의 무게를 짐작하기에, 이 예식을 가볍게 만들지 않겠다는 말씀을 먼저 드리고 싶습니다.',
      '궁금해하실 것들을 미리 정리해 드린 안내입니다. 천천히 살펴봐 주십시오.',
      /* ★[PARENTS_B 2026-09-19] 차례를 화면(PAR_ORDER)과 같게 뒤집고, 손님 식사 네 문장을 넣었다.
         ★[PAR_PYEBAEK_OUT 2026-09-19 사용자 지시] 폐백 세 문장은 뺐다 — 되살리지 말 것. */
      '하나, 갖출 것은 갖춘 예식. 작은 예식이라 하여 격식을 덜어내지 않습니다. 어른께 드리는 예와 인사를 갖춘 본식입니다. 정해 둔 시간 안에서, 서두르지 않게 진행합니다. 예식의 순서는 신랑 신부 뜻대로 정합니다. 부모님께 감사를 전하는 자리도 그 안에서 정하십니다. 웨딩홀처럼 인원을 미리 보증하지 않습니다. 오지 않으신 분의 몫까지 저희에게 치르시는 일은 없습니다. 오신 분들께는 핑거 푸드와 음료를 준비해 둡니다. 예식 뒤 식사는 예식에 묶어 두지 않아, 양가가 원하시는 식당에서 따로 하시고 비용도 그 식당에 바로 치르시게 됩니다. 양가의 모든 세대가 한자리에 모입니다. 가족 기록을 남기는 시간도 따로 마련했습니다. 점점 드물어지는 순간입니다. 가장 공을 들이는 순서 가운데 하나입니다. 혼주에게는 혼주의 품격을, 주인공에게는 주인공의 시간을. 저희가 예식을 준비하며 지키는 문장입니다.',   // ★[PAR_LETTER_NEW_1219 대표님 12/19 22:04 «최선이면 적용해» · CEO 22:05 «최선»] 새 편지(1안) 1-0 최종 녹음글 그대로 · 소리 assets/audio/parents-letter-1219.mp3
      '둘, 인원을 절제하는 이유. 모먼트에디트의 예식은 양가의 가장 가까운 분들을 모시는 자리입니다. 사람이 많은 자리에서는 인사를 제대로 나누기 어렵습니다. 저희는 인원을 절제하는 대신, 오신 모든 분과 눈을 맞추고 이야기를 나눌 수 있는 호흡을 둡니다. 그날 혼주께서는 오신 분들과 서두르지 않고 인사를 나누실 수 있습니다. 저희가 인원을 절제하는 이유는 소홀함이 아니라 정중함에 있습니다.',
      '셋, 오시지 못하는 분들께. 멀리 계시거나 몸이 편치 않아 못 오시는 분들께는, 원하시면 링크를 받은 분만 들어오시는 디지털 참석 자리를 따로 마련해 드립니다. 본식을 함께 보시고 축하의 말씀도 전하실 수 있습니다. 직접 모시는 자리를 대신하려는 것이 아니라, 사정이 있어 오시기 어려운 분께도 자리를 마련해 두려는 것입니다.',
      '넷, 축하의 마음. 하객분들의 축의는 청첩장에 적힌 ‘마음 전하실 곳’으로 바로 전해집니다. 오시지 못하는 분들도 디지털 참석 자리에서 같은 길로 전하실 수 있습니다.',
      '이 형식은 자녀분이 오래 고민하여 마음에 둔 방식입니다. 그 마음이 어른께 잘 전해지도록 돕는 것이 저희의 역할입니다. 결혼의 형식에 정답은 없다고 생각합니다. 모든 결정은 온전히 신랑 신부와 어른의 몫입니다. 저희는 다만, 어느 쪽을 택하시든 그 자리가 소홀하지 않도록 준비하는 사람들입니다. 예식이 어떻게 준비되고 있는지는, 신랑신부를 통해 소상히 전해 드립니다. 궁금하신 점은 이 안내 아래에서 바로 물어보실 수 있습니다.',
      '어른께, 예식을 맡은 사람으로서 인사드립니다.',   // [REVIEW21_1018 검토 129] «두 분» 걷음 — 한 분이신 집 · 화면 제목 «어른께 드리는 안내»와 한 말
      '모먼트에디트 올림.',   // ★2026-08-03 되살림 — 사용자가 이 한 줄만 따로 뽑아 보내 주셨다
    ].join('\n')],
  ], note: '★파일명 고정 `assets/audio/parents-letter.mp3` — 이 경로·이름이어야 parents.html의 듣기 버튼이 자동 재생한다.\n소제목(하나~넷) 앞뒤로 각 1.1초 무음. 없으면 3분짜리 편지의 구조가 귀에 안 들린다.\n"혼주에게는 혼주의 품격을, 주인공에게는 주인공의 시간을."은 체언 종결이라 TTS가 뚝 끊는다 · 또박또박 읽고 뒤에 1초 여백.\n최우선 리테이크: "저희가 인원을 절제하는 이유는 소홀함이 아니라 정중함에 있습니다." (혼주 설득의 정점)\n화면(parents.html) 원문은 그대로 두고, 낭독본만 소제목을 풀고 서명을 낭독형으로 다듬은 것이다.\n★2026-08-03 「모먼트에디트 올림.」 — 한 번 뺐다가 되살렸다. 화면 서명(sign-from + sign-name 「Moment Edit」)이 그 자리를 맡고 있으니 글로만 남기자고 정했는데, 사용자가 이 한 줄을 따로 뽑아 보내 주셔서 낭독에 되돌렸다. 소리로 듣는 편지는 보낸 사람 이름 없이 끝나면 덜 끝난 것처럼 들린다 — 화면 중복보다 이쪽이 크다.\n★2026-08-03 실제 수급본은 문장 38개가 아니라 **문단 9개 + 서명 1개**로 받았다(타입캐스트가 줄이 아니라 문단 단위로 나눴다). 문단 경계가 이 편지의 큰 무음 자리(하나~넷 앞뒤·문단 들머리)와 정확히 겹쳐 경계 무음 23.6초는 그대로 살렸고, 문장 사이 여백 × 28곳만 타입캐스트 자연 쉼으로 대체됐다.\n★이 클립만 조립기가 다르다 — assemble-narration.mjs는 문장 38개짜리 소스를 찾다 실패한다. 대신 `node scripts/assemble-parents-letter.mjs --in <문단 10개 폴더>`를 쓴다(여백은 manifest에서 그대로 읽어 온다).\n음원을 안 넣어도 화면은 깨지지 않는다 — 기기 내장 TTS가 대신 읽는다. 다만 품질 차가 커서 혼주용으로는 음원을 넣는 편이 낫다.' },

  { n: 11, t: '폐식 후 · 브릿지', tone: 'N0·N1·N2는 따뜻하고 느리게 · N4는 낮고 조용하게 · N5·N6는 담백하게', items: [
    // ★N0_STAY — 구 문안 '이어서 단체 사진을 촬영하겠습니다. 자리를 옮기실 때…'는 두 가지가 어긋났다:
    //   ①바로 앞 G3-15가 "자리에서 그대로"라고 앉아 있으라 했는데 "옮기실 때"라고 반대로 안내
    //   ②G3-15가 이미 "사진에 담겠습니다"로 예고했는데 한 번 더 예고(정점 직후 같은 말 두 번)
    // ★[CLOSE_V2 2026-08-08] 위 ①의 전제가 바뀌었다 — 폐식이 이제 "모두 앞으로 나와, 두 분 곁에 서 주세요"다.
    //   옛 '자리에서 그대로' 로 되돌리지 말 것.
    // ★[ROUND_SCENE 2026-08-09] "모두 모이셨습니다"를 뺐다 — 그건 **모이는 중에 나가는 단정**이다.
    //   25명이 앞으로 나오는 데 1분쯤 걸리는데 그 말이 먼저 나가면 아직 걷는 사람이 서두른다.
    //   다 모였다고 말하지 말고 무엇을 하면 되는지만 말한다. 자세 다듬기는 골라 트는 판(fx)이 맡는다.
    //   "신호를 드립니다"가 78 fx-count(「찍겠습니다. 하나, 둘, 셋.」)로 이어진다.
    /* ★[PHOTO_ASK 2026-08-16 사용자 확정] 하객에게 사진을 부탁하는 두 자리.
       ★사진 링크(guideinfo.photoShareUrl)를 넣은 두 분에게만 나간다 — 없으면 큐가 통째로 빠진다.
       ★버튼 이름을 낫표로 인용하지 않는다 — 타입캐스트가 괄호·낫표를 소리로 읽는다. */
    /* ★★[EXTRA_SOURCE 2026-09-12] 이 열 줄의 문안을 «손으로 적지 않는다» — RC.EXTRA 에서 읽는다.
       두 번 당했다. ①[ASK_SOURCE] 응답형 선언 셋이 여기 하드코딩돼 있어, 원천을 고쳐도
       녹음 대본만 한 판 뒤처진 채 게이트는 초록이었다. ②[TIC_CUT] 으로 end-2-goodbye 를
       고쳤는데 assets 쪽만 고쳐져 «글에서는 사라지고 소리에는 그대로» 남았다.
       ★NAR_MIRROR(check-ritual-mirror.js)는 order-preview.html 만 본다. 여기는 아무도 안 본다.
       그래서 사본을 맞추지 않고 «없앴다». 맞추기로 하면 세 번째가 온다. */
    ['N7', '사진 부탁 (예식 직전)', 'narr-photo-ask', RC.EXTRA['narr-photo-ask']],
    ['N8', '사진 보내기 안내 (전체 사진 뒤 · 감사 인사 앞)', 'narr-photo-send', RC.EXTRA['narr-photo-send']],   // ★[PHOTO_SEND_FIRST_1014] 자리를 옮겼다(라운드 1 결정)
    ['N7-b', '사진 올리기 안내 (5분 전 뒤 · 하객 안내가 열린 날 · PHOTO_UP_1019 검토 138-2)', 'narr-photo-upload', RC.EXTRA['narr-photo-upload']],
    ['N0', '단체촬영 개시 신호', 'end-0-photo', RC.EXTRA['end-0-photo']],
    ['N1-a', '두 분 감사 인사 · 식사 있는 날 (전체 사진 뒤)', 'end-1a-farewell', RC.EXTRA['end-1a-farewell']],   // [PHOTO_THANKS 2026-09-26] 옛 «촬영 종료 → 배웅 전환»
    ['N1-c', '두 분 감사 인사 · 식사 없는 날 (전체 사진 뒤)', 'end-1c-thanks-nomeal', RC.EXTRA['end-1c-thanks-nomeal']],   // [THANKS_TEXT] 110
    ['N1-b', '촬영 종료 → 배웅(온라인 참석이 있는 날)', 'end-1b-farewell-online', RC.EXTRA['end-1b-farewell-online']],
    ['N2', '배웅 마무리 · 귀가 인사', 'end-2-goodbye', RC.EXTRA['end-2-goodbye']],
    ['N3', '온라인 참석자 환영', 'online-3-welcome', RC.EXTRA['online-3-welcome']],
    ['N4', '감정 대기', 'bridge-4-wait-emotion', RC.EXTRA['bridge-4-wait-emotion']],
    ['N5', '준비 대기', 'bridge-5-wait-setup', RC.EXTRA['bridge-5-wait-setup']],
    ['N6', '재개', 'bridge-6-resume', RC.EXTRA['bridge-6-resume']],
    /* ★[TOAST_NONE 2026-09-20 사장님 확정] 친구 축사 자리를 닫는 말 — 축배 바로 앞에 나간다.
       ★문안은 RC.EXTRA 에서 읽는다. 여기 옮겨 적으면 두 곳이 갈린다([EXTRA_SOURCE] 에서 두 번 당했다). */
    ['N9', '축사 없음 안내 (축배 앞)', 'narr-toast-none', RC.EXTRA['narr-toast-none']],
    /* ★[MEAL_GUIDE 2026-09-23] 식사 자리 안내 — 배웅 45 뒤 · 모일 식당을 고른 날만.
       ★위 note 의 「식사·이동 정보는 넣지 않았다」와 부딪치지 않는다 — 이 줄은 **식당 이름도 길도 말하지 않는다.**
         «있다»와 «입구에서 알려 드린다»만 말하고, 회장마다 달라지는 정보는 여전히 스태프 육성이 맡는다. */
    ['N10', '식사 자리 안내 (배웅 · 고른 날만)', 'guide-meal', RC.EXTRA['guide-meal']],
    /* ★[OPEN_COURSE 2026-09-25 설계 명세 1 · 7장] 새 코스의 새 줄 11개(89~99). 문안은 RC.EXTRA(원천 assets/ritual-open.js)에서 읽는다.
       ★말맛·실청은 사장님 몫 — 여기 문안은 코워크 초안 그대로다(«아버님 두 분»만 같은 틀로 코드가 채움). */
    ['N11', '하객 맞이 1분 전 · 화촉이나 식전 영상이 먼저인 날', 'guest-4-1min-pre', RC.EXTRA['guest-4-1min-pre']],
    ['N12', '식전 영상 여는 말', 'narr-prevideo-in', RC.EXTRA['narr-prevideo-in']],
    ['N13-a', '화촉 여는 말 · 양가 어머님', 'narr-candle-in-mothers', RC.EXTRA['narr-candle-in-mothers']],
    ['N13-b', '화촉 여는 말 · 어머님과 아버님', 'narr-candle-in-parents', RC.EXTRA['narr-candle-in-parents']],
    ['N13-c', '화촉 여는 말 · 아버님 두 분', 'narr-candle-in-fathers', RC.EXTRA['narr-candle-in-fathers']],
    ['N13-d', '화촉 여는 말 · 다른 두 분', 'narr-candle-in-others', RC.EXTRA['narr-candle-in-others']],
    ['N14', '화촉 맺는 말', 'narr-candle-out', RC.EXTRA['narr-candle-out']],
    /* ★N15-a · N15-b «성혼 선언 · 박수 판»(96 · 97) 금지 — 2026-10-12 사용자 지시로 삭제 [DECLARE_BY_PERSON] · 나레이션이 선언하는 판이었다 */
    ['N16-a', '축배 · 두 와인을 한 잔에', 'toast-pour-mix', RC.EXTRA['toast-pour-mix']],
    ['N16-b', '축배 · 양가가 한 병씩(여는 말)', 'toast-pour-family', RC.EXTRA['toast-pour-family']],
    /* [NAR_0925 2026-09-25 코워크 회신 둘째 판] 100~107 */
    ['N17-a', '준비한 순서 여는 말 · 영상', 'narr-free-in-video', RC.EXTRA['narr-free-in-video']],
    ['N17-b', '준비한 순서 여는 말 · 춤 · 공연', 'narr-free-in-stage', RC.EXTRA['narr-free-in-stage']],
    ['N17-c', '준비한 순서 여는 말 · 깜짝 선물 · 전달', 'narr-free-in-gift', RC.EXTRA['narr-free-in-gift']],
    ['N17-d', '준비한 순서 여는 말 · 친구 · 가족의 축사', 'narr-free-in-speech', RC.EXTRA['narr-free-in-speech']],
    ['N17-e', '준비한 순서 맺는 말', 'narr-free-out-clap', RC.EXTRA['narr-free-out-clap']],
    ['N17-f', '준비한 순서 · 재생이 안 될 때(디렉터가 누름)', 'narr-free-fail', RC.EXTRA['narr-free-fail']],
    ['N18', '부모님께 인사 · 신랑 큰절', 'tribute-bow-groom', RC.EXTRA['tribute-bow-groom']],
    ['N19', '축배 선창 · 와인을 붓는 날', 'toast-both-pour-b', RC.EXTRA['toast-both-pour-b']],
    /* ★[BRIDGE_LINK 2026-10-03 사장님 녹음 받음] 이음말 넷(111~114) — 문안은 RC.EXTRA(원천 assets/ritual-open.js NAR.bridge) · 진행(우성) · 3_진행_후반 */
    ['N21-a', '이음말 · 성혼 선언 박수 뒤', 'bridge-b3-clap-thanks', RC.EXTRA['bridge-b3-clap-thanks']],
    ['N21-b', '이음말 · 부모님께 인사 → 다음 순간', 'bridge-b4-breath', RC.EXTRA['bridge-b4-breath']],
    ['N21-c', '이음말 · 준비한 영상 끝 → 다음 순간', 'bridge-b5-video-out', RC.EXTRA['bridge-b5-video-out']],
    ['N21-d', '이음말 · 편지 → 케이크', 'bridge-b6-lighter', RC.EXTRA['bridge-b6-lighter']],
    /* ★[GUEST_EX_NAR 2026-10-06 사장님 녹음(진희)] 하객 맞이 나레이션 예시 2~4(115~126) — 문안은 RC.EXTRA(원천 assets/ritual-open.js NAR.guestEx) · 안내(진희) · 1_안내 */
    ['N22-a', '하객 맞이 예시 2 · 다정하게 · 입장 때', 'guest-ex2-1-arrival', RC.EXTRA['guest-ex2-1-arrival']],
    ['N22-b', '하객 맞이 예시 2 · 다정하게 · 10분 전', 'guest-ex2-2-10min', RC.EXTRA['guest-ex2-2-10min']],
    ['N22-c', '하객 맞이 예시 2 · 다정하게 · 5분 전', 'guest-ex2-3-5min', RC.EXTRA['guest-ex2-3-5min']],
    ['N22-d', '하객 맞이 예시 2 · 다정하게 · 1분 전', 'guest-ex2-4-1min', RC.EXTRA['guest-ex2-4-1min']],
    ['N22-e', '하객 맞이 예시 3 · 유쾌하게 · 입장 때', 'guest-ex3-1-arrival', RC.EXTRA['guest-ex3-1-arrival']],
    ['N22-f', '하객 맞이 예시 3 · 유쾌하게 · 10분 전', 'guest-ex3-2-10min', RC.EXTRA['guest-ex3-2-10min']],
    ['N22-g', '하객 맞이 예시 3 · 유쾌하게 · 5분 전', 'guest-ex3-3-5min', RC.EXTRA['guest-ex3-3-5min']],
    ['N22-h', '하객 맞이 예시 3 · 유쾌하게 · 1분 전', 'guest-ex3-4-1min', RC.EXTRA['guest-ex3-4-1min']],
    ['N22-i', '하객 맞이 예시 4 · 격식 있게 · 입장 때', 'guest-ex4-1-arrival', RC.EXTRA['guest-ex4-1-arrival']],
    ['N22-j', '하객 맞이 예시 4 · 격식 있게 · 10분 전', 'guest-ex4-2-10min', RC.EXTRA['guest-ex4-2-10min']],
    ['N22-k', '하객 맞이 예시 4 · 격식 있게 · 5분 전', 'guest-ex4-3-5min', RC.EXTRA['guest-ex4-3-5min']],
    ['N22-l', '하객 맞이 예시 4 · 격식 있게 · 1분 전', 'guest-ex4-4-1min', RC.EXTRA['guest-ex4-4-1min']],
    /* ★[VOW_FIRST 2026-10-06 사장님 «신랑 신부 먼저 할 사람 순서»] 127 — 혼인 서약 여는 말 · 신부부터(G3-3 의 짝) · 문안은 D.NARR.vow.narB · 진행(우성) */
    ['G3-3b', '혼인 서약 시작 · 신부부터', 'narr-vow-in-b', D.NARR.vow.narB],
    /* ★[PV_EX_NAR 2026-10-07 사장님 녹음(진희)] 식전 영상 소개 나레이션 예시 2~4(128~130) — 문안은 RC.EXTRA(원천 assets/ritual-open.js NAR.pvEx) · ★[PV_HOST_1019 검토 132] 90 · 128 ~ 130 은 진행(우성) · 2_진행_전반(앞 개식 137 · 뒤 화촉이 우성 · 다시 받는다) */
    ['N23-a', '식전 영상 소개 예시 2 · 다정하게', 'narr-prevideo-in-ex2', RC.EXTRA['narr-prevideo-in-ex2']],
    ['N23-b', '식전 영상 소개 예시 3 · 잔잔하게', 'narr-prevideo-in-ex3', RC.EXTRA['narr-prevideo-in-ex3']],
    ['N23-c', '식전 영상 소개 예시 4 · 격식 있게', 'narr-prevideo-in-ex4', RC.EXTRA['narr-prevideo-in-ex4']],   // id G3- = 2_진행_전반(우성 · 13 의 짝) · [EX_NAME_HAGE 2026-10-09] 이름표 종전 «고마움을 담아» → 화면 PV_EX 와 같은 «감사하게»
    /* ★[PV_OUT_1019 검토 132] 261 식전 영상 끝 · 받는 말 — 문안은 RC.EXTRA(원천 ritual-open NAR.prevideoOut · 자료 RR 115) · 진행(우성) · 2_진행_전반 · 녹음 전엔 글로 */
    ['N25', '식전 영상 받는 말', 'narr-prevideo-out', RC.EXTRA['narr-prevideo-out']],
    /* ★[TABLE_GREET_1008 2026-10-08 사장님 결정] 131 테이블 인사 여는 말 — 닫는 인사(108) 뒤 · 사진 안내(26) 앞 · 문안은 D.NARR.tableIn · 진행(우성) · 3_진행_후반([TABLE_IN_HOST 2026-10-09] 사장님 녹음 우성 · 앞뒤 108 · 26 과 같은 목소리) */
    ['N24', '테이블 인사 · 여는 말', 'narr-table-in', RC.EXTRA['narr-table-in']],
    /* ★[MATJEOL_1011 2026-10-11 사장님 «입장 끝에 늘 넣기»] 132 입장 끝 맞절 한 줄 — 문안은 D.NARR.entryBow · 진행(우성) · 2_진행_전반(G3-) · 녹음은 3단계 */
    ['G3-16', '입장 끝 · 맞절 청하기', 'narr-entry-bow', D.NARR.entryBow],
    /* ★[THANKS_IN_VOW 2026-10-11 사장님 «서약 카드 안에서 고르기»] 133 감사문 여는 말 — 문안은 D.NARR.thanksIn · 진행(우성) · 2_진행_전반(G3-) · 녹음은 3단계 */
    ['G3-17', '감사문 · 여는 말', 'narr-thanks-in', D.NARR.thanksIn],
    /* ★[OPEN_DECL_1014 · CANDLE_CALL_1014 · CANDLE_TONE_1014 · ENTRY_ARRIVE_1014 2026-10-14] 137 · 138 · 139 · 140 · 144 — 원고 3 · 4 · 5판 새 줄 · 문안은 RC.EXTRA(원천 ritual-open NAR · ritual-data NARR) · 진행(우성) · 2_진행_전반(G3-) */
    ['G3-18', '개식 선언 (예식 시작 시각)', 'narr-open', RC.EXTRA['narr-open']],
    ['G3-19', '화촉 · 인사 구호 (어머님 두 분이 밝힌 날)', 'narr-candle-bow', RC.EXTRA['narr-candle-bow']],
    ['G3-20', '화촉 · 인사 안내 (네 분이 밝힌 날)', 'narr-candle-bow-four', RC.EXTRA['narr-candle-bow-four']],
    ['G3-21', '화촉 맺는 말 · 입장 «격식 있게»를 고른 날', 'narr-candle-out-formal', RC.EXTRA['narr-candle-out-formal']],
    ['G3-22', '입장 받는 말 (두 분이 앞에 선 뒤)', 'narr-entry-arrive', RC.EXTRA['narr-entry-arrive']],
    /* ★[CANDLE_CALL_SRC_1016] 146 · 147 — 화촉 인사 구호에 서는 분 이름이 들어가 판마다 한 줄(자료 G 5 · S 3 · G2 6) */
    ['G3-23', '화촉 · 인사 구호 (아버님 두 분이 밝힌 날)', 'narr-candle-bow-fathers', RC.EXTRA['narr-candle-bow-fathers']],
    ['G3-24', '화촉 · 인사 구호 (다른 두 분이 밝힌 날)', 'narr-candle-bow-others', RC.EXTRA['narr-candle-bow-others']],
    /* ★[SONG_END_1018 인스타 섹션 검토 10] 210 — 새 코스 축가 맺는 말(자료 TT 52 끝 문장 · 누가 불러도 참) · 문안은 원천 D.NARR.songEnd 에서 읽는다 */
    ['G3-25', '축가 마무리 · 맺는 말 (새 코스)', 'narr-song-end', D.NARR.songEnd],
    /* ★[BRIDGE_MORE_1018 인스타 섹션 검토 6판(연결 멘트)] 243 ~ 250 — 이음말 일곱(원천 ritual-open NAR.bridge · RC.EXTRA) · 축가 맺는 말 가족 · 친구 판(원천 D.NARR.songEndFriend) · 진행(우성) */
    ['G3-26', '축가 마무리 · 가족 · 친구가 부른 날', 'narr-song-end-friend', D.NARR.songEndFriend],
    ['N21-e', '이음말 · 입장 앞', 'bridge-b7-entry-ready', RC.EXTRA['bridge-b7-entry-ready']],
    ['N21-f', '이음말 · 맞절 → 감사 인사(하객 쪽으로)', 'bridge-b8-face-guests', RC.EXTRA['bridge-b8-face-guests']],
    ['N21-g', '이음말 · 선언 박수 뒤(읽은 분 자리로)', 'bridge-b9-declare-seat', RC.EXTRA['bridge-b9-declare-seat']],
    ['N21-g2', '이음말 · 선언이 마지막인 날 닫는 인사 앞(읽은 분 자리로 · REVIEW13_1018 검토 112)', 'bridge-b9-declare-seat-end', RC.EXTRA['bridge-b9-declare-seat-end']],
    ['N21-h', '이음말 · 축사 끝(박수)', 'bridge-b10-speech-clap', RC.EXTRA['bridge-b10-speech-clap']],
    /* ★[B11_OFF_1018 인스타 섹션 검토 7판 70 ②] N21-i(축가 앞 이음말 247)는 녹음 전에 걷었다 — 대본에서 뺐다(번호는 RETIRED 로 남는다) */
    ['N21-j', '이음말 · 축가 → 부모님께 인사', 'bridge-b12-tribute-calm', RC.EXTRA['bridge-b12-tribute-calm']],
    ['N21-k', '이음말 · 닫는 인사 → 축배(자리 지키기)', 'bridge-b13-toast-stay', RC.EXTRA['bridge-b13-toast-stay']],
    ['N21-l', '이음말 · 화촉 앞 순서 알림(CANDLE_NAME_1019 검토 139-1)', 'bridge-b14-candle-name', RC.EXTRA['bridge-b14-candle-name']],
  ], note: 'N1-a와 N1-b는 택1 · N4와 N5도 택1이다.\nN2는 하객이 듣는 마지막 소리다 · 정보를 0으로 두고 감정만 남겼으니 가장 느리게.\nN3 재생 조건: Couples 시트 digitalAttendance = Y인 날만. 예식 시작 직전(G1-4 뒤, 입장 전).\nN4는 지연 사유를 절대 말하지 않는다 · 틀고 나서 아무것도 하지 않는다(다음 큐는 디렉터 판단).\n식사·이동처럼 회장마다 달라지는 정보는 넣지 않았다 · 그 자리는 스태프 육성이 맡는다.\n★이 그룹이 왜 생겼나: 폐식(G3-15) 뒤로 단체 기록 30분 + 배웅 20분, 도합 50분을 클립 하나도 담당하지 않았다. 하객이 공간을 떠나는 순간이 실제 "엔드"인데, 그 구조는 가장 공들인 폐식 나레이션을 중간에 써 버리고 있었다.\nN4(감정)와 N5(준비)를 나눈 이유: 멈추는 사유가 두 종류이고 대응 톤이 정반대다. 오열로 멈춘 자리에 사무적인 멘트를 틀면 그 순간을 사고로 만들고, 장비 문제인데 감정 멘트를 틀면 우스워진다.\nN3가 삽입구가 아니라 독립 클립인 이유: 삽입구면 입장 6종 × 온라인 유무 = 12개로 녹음이 배가 된다. 빌더에 별도 토글도 만들지 않는다(이중 토글 폐지 지시).' },
  /* ★[AFTER_PARTY 2026-08-08] 아래 셋은 나중에 생긴 클립이라 대본에 없었다 —
     생성기가 51개만 알고 실제 클립은 75개였다. 대본을 읽는 사람은 51개가 전부인 줄 안다.
     ★문안은 전부 원천(D.NARR · D.PHOTOCUE)에서 읽는다. 여기 옮겨 적으면 두 곳이 갈린다. */
  { n: 12, t: '순간의 닫는 말 · 자유 한 칸', tone: '여운을 남기고 천천히 · 다음 순서를 지목하지 않는다', items: [
    ['G12-1', '입장 닫는 말', 'narr-entry-out', D.NARR.entryOut],
    /* ★[ENTRY_OUT_TONE 2026-08-11] 입장 느낌(B~F)마다 닫는 말이 다르다.
       ★손으로 적지 않는다 — D.NARR.entryOutBy 에서 뽑는다. 문안이 바뀌면 대본이 따라온다.
       A 는 위 G12-1 이 이미 담고 있어 뺀다(같은 문안 · 이미 녹음됨). */
    ...Object.keys(D.NARR.entryOutBy).filter((k) => k !== 'A')
      .map((k) => [`G12-1${k}`, `입장 닫는 말 · ${D.ENTRY[k].d}`, `narr-entry-out-${k}`, D.NARR.entryOutBy[k]]),
    ['G12-2', '와인·케이크 닫는 말', 'narr-valley-out', D.NARR.valleyOut],
    ['G12-3', '축가 닫는 말', 'narr-song-out', D.NARR.songOut],
    ['G12-4', '축배 닫는 말', 'narr-toast-out', D.NARR.toastOut],
    // [TOAST_SCENE 2026-08-09] 케이크만 고른 자리의 닫는 말 — 잔이 없는 손에 잔 이야기를 하지 않는다
    ['G12-8', '케이크 커팅 닫는 말', 'narr-cake-out', D.NARR.cakeOut],
    ['G12-5', '성혼 선언 맺는 말 · 축하 박수', 'narr-declare-family-out', D.NARR.declareFamilyOut],   // [DECLARE_BY_PERSON] 읽는 분이 누구든 같은 한 줄
    ['G12-6', '자유 한 칸 여는 말', 'narr-free-in', D.NARR.freeIn],
    ['G12-7', '자유 한 칸 닫는 말', 'narr-free-out', D.NARR.freeOut],
  ], note: '닫는 말은 그 순간을 맺기만 하고 다음을 지목하지 않는다 — 순서를 바꿔도 안 깨지게 하려는 것이다.\n★링 워밍 닫는 말은 폐지됐다(RINGWARM_RETIRED) · 녹음하지 않는다.' },

  { n: 13, t: '예식 뒤 30분 · 전환 안내', tone: '진행 안내 · 또렷하고 담백하게 · 감정을 지시하지 않는다', items: [
    ['G13-1', '나눠 담기 · 대기 안내', 'narr-photo-split', D.NARR.photoSplit],
    ['G13-2', '하객과 함께 시작', 'narr-round-open', D.NARR.roundOpen],
    /* ★[ROUND_MID 2026-09-12] 인사 사진 «가운데» 안내. 이 구간은 라이브가 1020초(17분)인데
       그동안 스피커에서 한 마디도 안 나갔다. 디렉터가 절반쯤에서 골라 튼다(체인 아님). */
    /* ★[ID_ONE 2026-09-13 점검] 이 줄이 처음 들어올 때(9/12) 바로 아래 narr-online-in 의 G13-3 을
       «그대로 베껴» 달았다. 클립 두 개가 같은 id 를 갖게 되어, --clip 으로 한 대목만 다시 조립할 때
       =G13-3 이 둘을 동시에 끌고 왔다(부분 재더빙이 조용히 엉키는 자리다).
       ★뒤에 온 이 줄에 새 번호를 준다 — G13-3 은 「디지털 참석이 있는 날만」이라는 아래 note 가
         가리키는 것이라 그쪽이 임자다. 번호를 서로 바꾸지 말 것. */
    ['G13-2b', '하객과 함께 · 가운데 안내', 'narr-round-mid', D.NARR.roundMid],
    ['G13-3', '온라인 인사로 부르기', 'narr-online-in', D.NARR.onlineIn],
    ['G13-4', '마지막 사진 예고', 'narr-final-warn', D.NARR.finalWarn],
    ['G13-5', '모이는 신호', 'narr-final-call', D.NARR.finalCall],
    ['G13-6', '마지막 닫는 말', 'narr-photo-out', D.NARR.photoOut],
    ['G13-7', '자유 사진 여는 말(65 뒤 · PHOTO_FREE_OPEN_1019 검토 133-3)', 'narr-photo-free', D.NARR.photoFree],
    ['G13-8', '사진 전 안내 · 식사 없음(닫는 인사 뒤 · END_FLOW_1030 검토 167)', 'narr-photo-pre', RC.EXTRA['narr-photo-pre']],
    ['G13-9', '사진 전 안내 · 식사 있음(예식 후 식사 · 하객 안내가 있는 날 · END_FLOW_1030 검토 167)', 'narr-photo-pre-meal', RC.EXTRA['narr-photo-pre-meal']],
  ], note: 'G13-4와 G13-5는 **한 클립으로 합치지 말 것** — 예고와 신호는 시간이 벌어져 있어야 사람이 모인다.\nG13-3은 디지털 참석이 있는 날만 나간다.' },

  { n: 14, t: '촬영 안내 · 골라 트는 판', tone: '짧고 분명하게 · 하객에게 배역을 시키지 않는다', items:
    [].concat(D.PHOTOCUE.call, D.PHOTOCUE.fx).map((g, i) => [`G14-${i + 1}`, g.k, g.slug, g.t]),
    note: '순서가 정해져 있지 않다 — 디렉터가 콘솔에서 골라 튼다. 그날 고른 것만 나가지만 전부 녹음해 둔다.\n★"다 함께 웃어 주세요" 같은 배역 지시는 넣지 않는다. 동작 하나만 준다.' },
  /* ★★[EX_MANY_1017 2026-10-17 사장님 «예시가 하나밖에 없으면 늘려서 더 좋은 예시를 고를 수 있게 · 4개 정도 · 자료집에서»] 148 ~ 190 — 나레이션 멘트 예시 2 ~ 4(43줄).
     문안은 RC.EXTRA(원천 assets/ritual-open.js NAR_EX · narExClips 가 같은 글은 한 번만) · 진행(우성) · 7_예시_멘트 · 문장마다 자료 출처는 docs/plans/식순연구/자료그대로_1016.json */
  { n: 15, t: '나레이션 멘트 예시 (두 분이 고르는 예시 2 ~ 4)', tone: '같은 순간 예시 1 과 같은 자리 · 이름표(담백 · 격식 · 다정 · 잔잔 · 뭉클 …)대로 결만 달리 · 구호(맞절! · 인사!)는 또렷하게', items:
    RO.narExClips().map((x) => { const who = (x.base.match(/^narr-candle-in-(\w+)$/) || [])[1]; const W = { mothers: '양가 어머님', fathers: '양가 아버님', parents: '양가 부모님 네 분', others: '다른 두 분' };
      return [`X-${x.slug}`, `${x.lab} 예시 ${x.n + 1} · ${x.name}${who ? ' · ' + W[who] : ''}${/-b$/.test(x.base) ? ' · 신부부터' : ''}`, x.slug, RC.EXTRA[x.slug]]; }),
    note: '고객이 순간마다 «○○ 멘트» 칩으로 고른다(안 고르면 예시 1 · 지금 녹음). 녹음 전엔 글로 먼저 보인다.\n편지 맺는 말(narr-letter-end-ex2)은 예시 2 · 3 이 같은 글이라 한 번만 녹음한다.' },
  /* ★★[DECL_TITLE_1031 검토 174 · 사장님 «호칭으로 불러 드리는 게 예의»] 267 ~ 286 — 성혼 선언 여는 말(말투 넷 × 부모님 호칭 넷) · 자리로(호칭 넷).
     앞 문장(말투)은 녹음된 그대로 빌려 쓰고 새로 받는 문장은 여덟(공통형 «오늘의 성혼 선언은 H께서 직접 해 주시겠습니다.» 넷 · «H께서는 자리로 돌아가셔도 좋습니다.» 넷) · 원천 ritual-open declInText · declSeatText */
  { n: 16, t: '성혼 선언 · 호칭 판 (읽어 주실 분이 부모님일 때)', tone: '같은 말투의 호칭 없는 판(136 · 218 · 230 · 231 · 255)과 같은 결 · 호칭은 또렷하고 공손하게', items:
    [].concat.apply([], ['gdad', 'bdad', 'gmom', 'bmom'].map((t) => ['', '-ex2', '-ex3', '-ex4'].map((ex, i) => { const sl = RO.declInSlug('narr-declare-in-friend' + ex, t);
      return [`D-${sl}`, `성혼 선언 여는 말 · ${RO.NAR_EX.declare.names[i]} · ${RO.declLabel(t)}`, sl, RC.EXTRA[sl]]; })
      .concat([[`D-${RO.declInSlug('bridge-b9-declare-seat-end', t)}`, `읽은 분 자리로 · ${RO.declLabel(t)}`, RO.declInSlug('bridge-b9-declare-seat-end', t), RC.EXTRA[RO.declInSlug('bridge-b9-declare-seat-end', t)]]]))),
    note: '두 분이 «읽어 주실 분»에서 부모님 호칭을 고른 날만 나간다(그 밖의 분 · 안 고름은 호칭 없는 판). 녹음 전엔 글로 먼저 보인다.' },
  /* ★★[CLOSING_LINE_1031 검토 178 사장님 «사진은 작가님 몫»] 287 ~ 291 — 닫는 인사 뒤 마무리 멘트 · 새 녹음 0(이미 녹음된 문장을 빌려 이어 붙인다) ·
     줄마다 화자(안내 = 진희 · 진행 = 우성 · 빌려 오는 자리의 목소리 그대로) · 원천 RC.CLOSING_PARTS */
  { n: 17, t: '마무리 멘트 (닫는 인사 뒤 · 이미 녹음된 문장 이어 붙임)', tone: '받은 녹음 그대로 — 새로 받지 않는다', items:
    Object.keys(RC.CLOSING_PARTS || {}).map((sl) => [`M-${sl}`, `마무리 멘트 · ${({ 'narr-closing': '예식 후 식사 없음', 'narr-closing-guide': '예식 후 식사 없음 · 하객 안내', 'narr-closing-soft': '식사 · 카페(조건 빔)', 'narr-closing-soft-guide': '식사 · 카페(조건 빔) · 하객 안내', 'narr-closing-meal': '식사 있음' })[sl.replace(/-nt(-nc)?$/, '')] || sl}${/-nt-nc$/.test(sl) ? ' · 감사 · 응원 없이(닫는 멘트 186 «다정하게» 고른 날 · CLOSING_CHEER_195)' : /-nt$/.test(sl) ? ' · 감사 없이(닫는 멘트 187 «격식 있게» 고른 날 · CLOSING_SRC_1031)' : ''}`, sl,
      (new Set(RC.CLOSING_PARTS[sl].map((x) => x[0])).size > 1 ? RC.CLOSING_PARTS[sl].map((x) => `${x[0]}: ${x[1]}`).join('\n') : RC.CLOSING_PARTS[sl].map((x) => x[1]).join(' '))]),   // [CLOSING_SRC_1031] 한 사람만 읽는 판은 화자 없이
    note: '닫는 인사 박수 뒤(디지털 날은 온라인 인사 뒤) 한 번 · 사진 구간은 작가님이 이끈다(나레이션 없음).' },
  /* ★★[GUEST_WELCOME_191 · AFTER_PHOTO_191 검토 191] 297 ~ 324 — 새 코스 하객 맞이(입장 때 · 10분 전 · 5분 전 온라인 · 1분 전) · 촬영 후 안내 ·
     문장 창고 방식(같은 문장은 한 번 녹음 · 판마다 이어 붙임) · 전부 진희(안내) · 원천 RC.GUEST_PARTS */
  { n: 18, t: '하객 맞이 · 촬영 후 안내 (검토 191 · 문장 창고)', tone: '차분하고 친절하게 · 안내 방송처럼 또박또박 · 감정 수식 없이', items:
    Object.keys(RC.GUEST_PARTS || {}).map((sl) => [`W-${sl}`, ({ 'guest-w-arrival': '하객 입장 때', 'guest-w-arrival-guide': '하객 입장 때 · 하객 안내', 'guest-w-arrival-host': '하객 입장 때 · 지인 사회자 날(297 사회자 판 · HOST_ARRIVAL_1205)', 'guest-w-5m-online': '5분 전 · 온라인', 'guest-w5-meal': '5분 전 · 식사(W5M_FIX_1107 · 03#0 + 321#4)', 'guest-w5-meal-online': '5분 전 · 식사 · 온라인(W5M_FIX_1107 · 03#0 + 321#4 + 314#1)', 'guest-w-1m': '1분 전', 'guest-w-1m-online': '1분 전 · 온라인', 'guest-w-10m-n10-short': '10분 전 · 본식 10분 미만(299s · K3_SHORT_1106)', 'guest-w-10m-n10-short-meal': '10분 전 · 본식 10분 미만 · 식사(345s · K3_SHORT_1106)' })[sl]
        || (/^guest-w-10m-n(\d+)(-(\w+))?$/.test(sl) ? sl.replace(/^guest-w-10m-n(\d+)(?:-(\w+))?$/, (m, n, x) => `10분 전 · 본식 약 ${n}분` + (x ? ' · 식사 ' + ({ mgr: '하객 안내 · 예약 시각', mg: '하객 안내', mr: '현장 디렉터 · 예약 시각', m: '현장 디렉터' })[x] : '')) : '')
        || '촬영 후 안내 · ' + ({ 'after-photo': '식사 없음', 'after-photo-guide': '식사 없음 · 하객 안내', 'after-photo-cafe': '카페 · 다과', 'after-photo-cafe-guide': '카페 · 다과 · 하객 안내', 'after-photo-resv-guide': '식사 · 예약 시각 · 하객 안내', 'after-photo-resv': '식사 · 예약 시각', 'after-photo-meal-guide': '식사 · 하객 안내', 'after-photo-meal': '식사' })[sl],
      sl, RC.GUEST_PARTS[sl].map((x) => x[1]).join(' ')]),
    note: '입장 때는 2분마다 다시(10분 전 안내가 시작되면 멈춤) · 판은 마이페이지 값(식사 · 예약 시각 · 하객 안내 · 디지털 참석)으로 갈린다 · 촬영 후 안내는 작가님이 촬영을 마치면 재생.' },
];

/* ★★[CAKE_FILES_OFF_1110 사장님 11/10 12:42 «케이크는 없어졌잖아 삭제해»] 케이크 5클립(41 · 42 · 76 · 77 · 107)은 녹음 · 대장에서 지웠다 — 대본에서도 뺀다
   번호는 ritual-cue FILES 자리 그대로라 뒤 번호는 안 밀린다 · 되살리기 금지 */
const CAKE_FILES_OFF = new Set(['toast-cake', 'toast-both', 'toast-both-b', 'narr-cake-out', 'toast-both-pour-b']);
for (const g of G) g.items = g.items.filter((it) => !CAKE_FILES_OFF.has(it[2]));
// ── 조립
let no = 0, totalSyl = 0;
const md = [], txt = [];
md.push('# 나레이션 녹음 대본 · 최종본 (AI 음성 입력용)', '');
md.push('> **이 파일은 자동 생성됩니다.** 손으로 고치지 말고 `node scripts/build-dubbing-script.mjs`로 다시 뽑으세요.');
md.push('> 식순 문안은 `assets/ritual-data.js`에서 직접 읽어 만들기 때문에, 이 대본과 실제 사이트 문안은 항상 같습니다.');
md.push('> 응답형(W2)·폐식 후 브릿지(N)·혼주 편지(G10)는 2026-07-26 확정안 원문이며 생성기 안에 있습니다.', '');

const rows = [];
for (const g of G) for (const it of g.items) { no++; totalSyl += syl(it[3]); rows.push([no, ...it]); }

md.push(`## 총량 · 녹음 대상 **${no}클립 · ${totalSyl.toLocaleString()}음절 ≒ ${(totalSyl / 300).toFixed(1)}분**`, '');
// [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
md.push('택1 세트가 여럿이라(입장 6종·선언 여는 말 하나(누가 읽든)·링워밍 2종·축배 3종·편지 3종·N1 2종·N4/N5 2종) **한 예식의 실제 재생량은 이보다 훨씬 적습니다.**');
md.push('하객 합송(구 G5-3)은 보류라 이 목록에 없습니다. 폐기가 아니라 보류이므로 빌더 선택지와 문안은 그대로 살아 있습니다.');
md.push('보류를 풀지는 응답형(W2)으로 2~3회 운영해 본 뒤 다시 판단합니다.', '');

// 그룹별 소계 — 손으로 적으면 클립이 늘 때 조용히 어긋난다(2026-08-01 드리프트 사고). 여기서 세어 낸다.
md.push('| 그룹 | 구간 | 클립 |', '|---|---|---|');
for (const g of G) md.push(`| ${g.n} | ${g.t} | ${g.items.length} |`);
md.push(`| | **합계** | **${no}** |`, '');

md.push('### 벤더 · 라이선스', '');
md.push('**무료 플랜은 이 용도에 쓸 수 없습니다.** 클로바더빙 무료는 상업 이용 제한, ElevenLabs 무료도 상업 이용 불가입니다.');
md.push('예식장 현장 재생을 다루는 조항이 3사 어디에도 없어 \'개인적 사용\'으로 단정할 수 없습니다. 유료 플랜으로 갑니다.', '');
md.push('### 공통 녹음 규격', '');
md.push('- 톤: 차분하고 따뜻한 성인 성우 · 낭독 속도 약 300음절/분(약간 느리게)');
md.push('- WAV 48kHz/24bit · 전 클립 **-16 LUFS / True Peak -1.5 dBTP** 동일 정규화(FFmpeg `loudnorm`)');
md.push('- 클립 앞 0.3~0.4초 · 뒤 0.8~1.0초 무음 · 페이드인 10~20ms · 페이드아웃 30~50ms');
md.push('- **무음은 SSML이 아니라 편집 단계**에서 클립 뒤 무음 길이로 처리(ElevenLabs는 v2에서만 `<break>` 지원·최대 3초, 타입캐스트·클로바는 SSML 미확인)');
md.push('- 문장 사이 기본 여백 0.8~1.2초 (★2026-08-03 실청으로 1.5~2.5에서 줄였다 · GAP_SHRUNK). 예외: 축배 뒤 4~5초 · **선언문 문장**(끝에서 두 번째) 앞 0.5초·뒤 0.8초 · 혼주 편지 소제목 앞뒤 각 1.1초');
md.push('- ★타입캐스트가 클립마다 앞뒤로 넣어 주는 0.2~0.4초 무음은 조립기가 깎아 낸다. 위에 적은 초가 곧 귀에 들리는 초다.');
// [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
md.push('- 감정군별 프리셋으로 일관성 확보: 차분(안내) · 따뜻/먹먹(편지·선언·헌정) · 밝음(입장·축배)');
md.push('- 정점은 기본보다 조금 느리게(-5~-10%), 밝은 순간은 조금 빠르게(+5~10%). 극단값은 합성 티가 난다');
md.push('- 마지막에 **식장 스피커로 실청**한다. 헤드폰에서 괜찮아도 홀 울림에서 BGM에 목소리가 묻힐 수 있다', '');
md.push('### 최우선 리테이크 8개', '');
md.push('`G4-parent` · `G4-each` · `G4-both`(편지 도입) · `G3-10`(편지 마무리) · `G3-15`(폐식) · `G2-A`(담백 코스 기본) · `W2-b`(응답형 핵심) · `G10`의 "저희가 인원을 절제하는 이유는 소홀함이 아니라 정중함에 있습니다."', '');
md.push('---', '');

txt.push(`# 나레이션 녹음 대본 · 붙여넣기 전용 (${no}클립)`);
txt.push('# 자동 생성 · node scripts/build-dubbing-script.mjs');
txt.push('');

/* ★★★[FILE_NO_SOURCE 2026-08-08] 번호를 여기서 세지 않는다 — 엔진에게 묻는다.
   무엇이 잘못됐었나: 여기서 1부터 세어 붙였는데, 당일 콘솔은 `RitualCue.fileOf(slug)`
   = **FILES 인덱스+1** 로 mp3 를 찾는다. 두 자가 달랐다.
   FILES 에는 폐지한 `narr-ringwarm-out` 이 **53번 자리에 그대로 남아** 있다 —
   중간에서 빼면 뒤 클립이 전부 개명되기 때문에 일부러 남긴 자리다(RINGWARM_RETIRED).
   대본 생성기는 그 폐지 클립을 목록에서 빼면서 번호까지 당겼다. 그래서 53번부터
   **스물두 클립이 통째로 한 칸씩 밀려** 있었다.
   ★들키지 않는 종류의 사고다 — 검사도 통과하고 대본도 멀쩡해 보인다.
     녹음해서 넣은 뒤 당일 콘솔이 54_ 를 찾는데 파일은 53_ 로 저장돼 있어,
     「다 함께」 구간 나레이션이 전부 무음으로 지나갔을 것이다.
   ★그래서 번호는 언제나 fileOf 에서 온다. 여기서 세지 않는다. */
const padOf = (file) => {
  const f = RC.fileOf(file);
  if (!f || !/^\d/.test(f)) throw new Error(`✗ ${file} 이 FILES 에 없습니다 — assets/ritual-cue.js 의 FILES 끝에 붙이세요(중간에 끼우면 뒤가 전부 개명됩니다).`);
  return f.split('_')[0];
};
for (const g of G) {
  md.push(`## 그룹 ${g.n} · ${g.t} (${g.items.length}클립)`, '');
  md.push(`**톤**: ${g.tone}`, '');
  if (g.note) { md.push(g.note.split('\n').map((l) => '> ' + l).join('\n'), ''); }
  txt.push(`\n===== 그룹 ${g.n} · ${g.t} =====`);
  for (const [id, label, file, text] of g.items) {
    const pad = padOf(file);
    md.push(`- [ ] **${pad}. ${id} · ${label}** — \`${pad}_${file}.mp3\` (${syl(text)}음절 ≒ ${sec(text)}초)`);
    md.push(text.split('\n').map((l) => '> ' + l).join('\n>\n'), '');
    txt.push(`\n[${pad}] ${id} · ${label}  →  ${pad}_${file}.mp3`);
    txt.push(text);
  }
  md.push('---', '');
}

md.push('## 녹음하지 않는 것', '');
md.push('- `self`(두 분이 직접 진행하는 1인칭 버전) · 안내방송 4 + 입장 6');
md.push('- 서약·편지·환영 예문(`EXVOW`·`EXLETTER`·`EXWEL`) · 고객이 자기 이야기로 바꿔 **본인 목소리로** 읽는다');
md.push('- 하객 응답 "네, 그러겠습니다." · 하객이 직접 말한다');
md.push('- 하객 합송 선창(구 G5-3) · 보류');
// [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
md.push('');

const outMd = path.join(root, 'docs/plans/식순연구/더빙_녹음_대본_최종.md');
const outTxt = path.join(root, 'docs/plans/식순연구/더빙_녹음_대본_최종.txt');
fs.writeFileSync(outMd, md.join('\n'));
fs.writeFileSync(outTxt, txt.join('\n') + '\n');
console.log(`생성 완료 · ${no}클립 · ${totalSyl}음절 ≒ ${(totalSyl / 300).toFixed(1)}분`);
console.log(' - ' + path.relative(root, outMd));
console.log(' - ' + path.relative(root, outTxt));
