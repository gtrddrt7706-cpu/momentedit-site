#!/usr/bin/env node
/* ★★[BGM_INFO_1023 2026-10-23 사장님 «BGM 까지는 ‹우리가 고른 곡›으로 안 해도 될 것 같아» · «최선인지 한 번 더 검토해 보고 제안대로 구현» · BGM 섹션 안]
   식순 화면(order-preview.html) ② 순간 쪽 «음악» 줄 · ④ 한눈에 보기 «음악» 묶음 · 엔진(축사 · 편지 «음악과 함께») — 진짜 화면을 띄워 잰다(390 · 1280).
   0 원천(assets/bgm-slots.js) — 칸 10 · 덮는 순간 · 순간마다 한 줄(명세 문구 그대로) · 고르기는 축사 · 편지만(«음악 없이» · «음악과 함께») · 참고 값(크기 단계 둘 · 박수 줄 57 · 108 · 131 · 263 · 137)
     · 옛 값(own · warm · none · studio)은 읽을 때 버린다(get · clean) · 미리 듣기 주소는 'bed' 만 싣는다(곡 이름은 절대 안 나간다)
     · 엔진(assets/ritual-cue.js) — 'bed' 면 축사 사람 구간 · 편지 첫 큐 · 사람 구간 · 마무리 큐가 −20(duckRead) · 마무리 뒤 «2초 정적» 없이 4초 · 편지 장면 글 판 · 나머지 큐는 한 글자도 같다
   1 순간마다 한 줄 — 하객 맞이 · 식전 영상 · 화촉 · 맞절 · 감사 인사(S4 첫) · 서약 · 반지 · 선언 · 덕담(«앞 순서 곡이 그대로 이어져요» · 링크 없음) · 부모님께 인사 · 닫는 인사 · 축배 · 테이블 인사
     · 없음(입장 = 입장 음악 줄 그대로 · 축가) · 카드 · 꺾쇠 · 단추 없음 · 고르기 칸 맨 아래 · 이름표 «음악» 14px 같은 왼쪽 선 · 가로 넘침 없음
   2 축사 · 편지 칩 둘 — 처음엔 안 눌린 모양 · 아래 한 줄이 지금 상태 · 고르면 아래 줄이 바뀌고 S.bgm · 엔진 duck −90 ↔ −20 · «음악 없이»는 적지 않는다 · 칸 높이 그대로
   3 감사 인사를 빼면 안내 한 줄이 혼인 서약으로 옮긴다
   4 ④ «음악» 묶음 — «입장 곡 · …» + «음악과 함께»를 고른 칸 · «나머지는 스튜디오가 준비해요» / «나머지 음악은 스튜디오가 준비해요» · «보낼 것»에 음악 줄 없음
   5 옛 초안 — 저장된 own · warm · studio · none 은 불러올 때 버린다(곡 이름이 화면 어디에도 없다) · 옛 이 기기 보관함(me-bgm-song)을 지운다
   6 옛 초안 «영상» 축사(freeWhat video)는 «영상에 입힌 소리로 흘러요» 한 줄 · 요약에 안 센다 · 엔진도 무음 그대로
   8 ?mk=letter — 로그인 없이 편지 쪽이 바로 열린다(그냥 연 화면만) · 초안의 마지막 순간이 같아도 [BGM_JUMP_SAME]
   ★★[BGM_R1_1023 2026-10-23 BGM 섹션 라운드 1 «안내는 ‹흐름›으로 · 고르기에는 고를 것만»] 1 · 3 · 5 · 6 · 8 을 새 꼴로 —
     고를 것이 없는 음악 안내는 «고르기»에 없다 · «흐름»의 채운 점 줄 하나(li.q[data-bgm] · 입장 «음악에 맞춰 걸어 들어와요»와 같은 글자 크기 · 굵기 · 색 · 단추 · data-ml 없음) · 자리(맨 앞 · 영상 줄 앞 · 이음말 뒤 · 목례 뒤 · 위하여 뒤) ·
     «이 순간 전체 듣기 · n줄»의 n 은 엔진 나레이션 줄 수 그대로(음악 줄을 세지 않는다) · «고르기» 음악 줄은 입장 · 축사 · 편지만(이름표 «입장 음악 · 축사 음악 · 편지 음악») ·
     ④ 입장 곡을 안 골랐으면 «입장 곡 · 고르지 않으시면 스튜디오가 준비해요» + «채우기»(입장 쪽 · 미완료 셈 그대로 · R1_POLISH_1130 #7 옛 «이동하기») · 골랐으면 곡 이름(이동하기 없음)
   ★★[BGM_R2_1023 2026-10-23 BGM 섹션 라운드 2 «다듬기 셋»] 흐름 음악 줄은 «행동» 줄보다 한 단계 조용하다 — 점 · 글자 크기 · 들여쓰기는 입장 «음악에 맞춰 걸어 들어와요»와 같고 글만 굵기 400 · var(--sub)(행동 줄 500 · --accent) ·
     «맨 앞»은 모든 칸 한 규칙(쪽의 첫 줄이 넘어가는 이음말이면 그 바로 뒤 · 아니면 맨 앞 — 화촉 · 감사 인사 · 축가 바로 뒤 부모님께 인사) · 문구 셋 짧게(폰 390 에서 한 줄)
   ★★[BGM_R3_1023 2026-10-23 BGM 섹션 라운드 3 «다른 섹션 작업에 깨지지 않게»] 식전 영상은 흐름 음악 줄이 없다(다음 줄과 같은 말) — 링크 칸 아래 한 줄(12.5px · --sub)이 맡는다 ·
     닫는 인사 · 축배 자리는 글자가 아니라 줄의 큐 열쇠(of)로 찾는다(글을 바꿔도 자리 그대로 · 열쇠가 바뀌면 hit:false) · 9 = 코스(예시 넷 + 전부) × 조합 전부에서 «못 찾아 맨 앞으로 물러남» 0 ·
     첫 줄이 이음말(화면 이름 «다음 순서로 넘어가며» · 대본 이름 «이음말 · …»)인데 열쇠(bridge-)가 어긋나면 빨강 · 편지 «음악과 함께» 장면은 기본 글에서 한 대목만 바꾼 글(못 찾으면 빨강)
   종료 코드 0 통과 · 1 실패 · 2 재지 못함 · BF_MOD = 돌연변이 확인용(그 판의 bgm-form.js 로 잰다) · RC_MOD = 그 판의 ritual-cue.js · BS_MOD = 그 판의 bgm-slots.js · OP_MOD = 그 판의 order-preview.html · SHOT = 그림 폴더 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const MOD = process.env.BF_MOD || '', RCM = process.env.RC_MOD || '', BSM = process.env.BS_MOD || '', OPM = process.env.OP_MOD || '', SHOT = process.env.SHOT || '';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 700)}`); if (!c) fail++; };
const G = (t) => String(t).replace(/[«»]/g, '');   /* 화면은 «» 를 글꼴로 바꿔 글에서 지운다(GUIL_OFF) */

/* 명세 표 — 순간마다 흐름 줄 하나 · 자리 [BGM_R1_1023] */
const CONT = '감사 인사부터 피아노가 조용히 이어져요';   /* [BGM_R2_1023] */
const ONE = { guest: '하객이 앉는 동안 잔잔한 연주가 흘러요', candle: '화촉을 밝히는 동안 밝고 우아한 곡이 흘러요', matjeol: '두 분이 앞에 서시면 음악이 잦아들고, 맞절은 조용히 · 본식 피아노는 감사 인사부터 잔잔하게 깔려요' /* [PIANO_WORD_1106] 옛 «감사 인사 곡이 시작돼요» */ /* ★[MEANING_R2_1102] */,
  welcome: '이 순간부터 피아노가 아주 작게 흘러요', vow: CONT, ring: CONT, declare: '선언문을 읽는 동안은 음악 없이, 축하 박수와 함께 새 곡이 시작돼요' /* ★[MEANING_R1_1102 5] · [MEANING_R2_1102 DECLARE_LIFT] */, bless: CONT,
  song: '여는 말과 박수 때는 피아노가 작게 이어지고, 노래하는 동안은 보내 주신 MR 만 흘러요' /* ★[SCREEN_SOUND_1102] 소리가 나면 화면에 쓴다 */,
  tribute: '인사드리는 동안 밝고 따뜻한 곡이 흘러요', _close: '박수와 함께 힘 있는 곡이 시작돼요', toast: '«위하여!»에 맞춰 신나는 곡이 시작돼요', table: '테이블 인사 동안 재즈가 흘러요' /* ★[MEANING_R1_1102 11] */ };
const AT = { guest: 'top', candle: 'top', matjeol: 'top', welcome: 'top', vow: 'top', ring: 'top', declare: 'top', bless: 'top', song: 'top', tribute: 'top', _close: 'bow', toast: 'cheers', table: 'top' };
/* [BGM_R2_1023] 기본 식순(전부 담음)에서 첫 줄이 넘어가는 이음말인 쪽 — 화촉(263 화촉 순서 알림) · 감사 인사(맞절에서 «하객 쪽으로») */
const HEADB = { candle: 1, welcome: 1 };   /* ★[BGM_AUDIT_CANDLE_1023] 이 순간들은 «첫 줄이 이음말일 때가 있는» 쪽 — 기대는 고정값이 아니라 그 쪽 첫 줄(음악 줄 빼고)을 보고 정한다(R3 규칙 그대로) · 화촉은 고른 여는 말이 «촛불 · 화촉»을 먼저 말하면 B14 이음말이 없다(B14_SKIP_CANDLE_1023) */
const NAME = { welcome: '감사 인사', vow: '혼인 서약', ring: '반지 교환', declare: '성혼 선언', bless: '덕담' };
const PVSND = '보내 주신 영상은 영상 소리 그대로 틀어요 · 배경 음악은 영상에 넣어 주세요';   /* [BGM_R3_1023] 식전 영상 링크 칸 아래 한 줄 */
const NOTE = { S5: { none: '축사 동안은 음악 없이 목소리만 들려요', bed: '축사 동안 잔잔한 연주곡이 아주 작게 흘러요', unset: '고르지 않으시면 축사 동안 음악 없이 목소리만 들려요' },
  S6: { none: '편지 동안은 음악 없이 두 분 목소리만 들려요', bed: '편지 동안 잔잔한 연주곡이 아주 작게 흘러요', unset: '고르지 않으시면 편지 동안 음악 없이 두 분 목소리만 들려요' } };   /* [BGM_R4_1023] unset = 아직 안 누름 */
const REST = '그 밖의 음악은 스튜디오가 준비해요', EN0 = '입장 곡 · 고르지 않으시면 스튜디오가 준비해요 [채우기]';
const ENUP = '입장 곡 · 곡 파일을 올려 주시면 맞춰 드려요 [채우기]', ENREC = '입장 곡 · 스튜디오가 고른 곡 중에서 골라 주세요 [채우기]';   /* [R1_POLISH_1130 #7 GO_VERB] «이동하기» → 빈 칸 «채우기» */   /* [BGM_R5_1023] 칩만 누르고 곡이 없을 때 */
const TALK = { none: '말씀하시는 동안은 음악 없이 목소리만 들려요', bed: '말씀하시는 동안 잔잔한 연주곡이 아주 작게 흘러요' };   /* [BGM_R5_1023] 축사 · 편지 흐름 음악 줄 */   /* [BGM_R4_1023] 요약 */

/* 0 원천 · 엔진 · 미리 듣기 주소 — 브라우저 없이 */
const B = require(BSM || path.join(ROOT, 'assets/bgm-slots.js'));
const RC = require(RCM || path.join(ROOT, 'assets/ritual-cue.js')), RO = require(path.join(ROOT, 'assets/ritual-open.js')), ST = require(path.join(ROOT, 'assets/ritual-story.js'));
{ const ids = B.SLOTS.map((s) => s.id).join(' '), ks = {}; B.SLOTS.forEach((s) => s.ks.forEach((k) => { ks[k] = s.id; }));
  ok('0 칸 10 · 덮는 순간 그대로(하객 맞이 S1 · 화촉 S2 · 입장 · 맞절 S3 · 감사 인사 ~ 덕담 S4 · 축사 S5 · 편지 S6 · 부모님께 인사 S7 · 닫는 인사 S8 · 축배 S9 · 테이블 인사 S10)',
    ids === 'S1 S2 S3 S4 S5 S6 S7 S8 S9 S10' && JSON.stringify(ks) === JSON.stringify({ guest: 'S1', candle: 'S2', entry: 'S3', matjeol: 'S3', welcome: 'S4', vow: 'S4', ring: 'S4', declare: 'S4', bless: 'S4', free: 'S5', letter: 'S6', tribute: 'S7', _close: 'S8', toast: 'S9', table: 'S10' }), { ids, ks });
  const all = () => true, V = (k, o) => B.viewOf(k, Object.assign({ onOf: all, seq: ['welcome', 'vow', 'ring', 'declare', 'bless'], freeKind: 'speech', nameOf: (x) => NAME[x] || x }, o || {}));
  const badL = Object.keys(ONE).filter((k) => { const v = V(k); return !v || v.kind !== 'flow' || v.t !== ONE[k] || v.at !== AT[k]; });
  ok('0 [BGM_R1_1023 · BGM_R2_1023] 순간마다 흐름 줄 하나 — 명세 표 문구 · 자리 그대로(«말 아래» · «터져요» 없음 · 테이블 인사 «하루를 마무리» · 감사 인사 «목소리 뒤로 피아노가 아주 작게 흘러요» · 서약 ~ 덕담 «감사 인사부터 피아노가 조용히 이어져요» · 부모님께 인사 «인사드리는 동안 …»)',
    badL.length === 0 && !/어머님|개식/.test(ONE.candle) && !/식사/.test(ONE.table) && !B.SLOTS.some((s) => /말 아래|터져요|곡으로 닫아요|잔잔한 피아노가 아주|부모님께 인사드리는/.test(s.one || '')) && !/흐르던 피아노가 아주 작게/.test(B.LINE.cont), badL.map((k) => [k, V(k)]));
  /* 자리 — 엔진 줄 차례로 «이 줄 앞에» 번호 */
  const S0 = (a) => a.map((x) => Object.assign({ slug: '', txt: '' }, x));
  ok('0 [BGM_R3_1023] 식전 영상은 흐름 음악 줄이 없다(다음 줄 «여기서 두 분의 영상이 흘러요»와 같은 말) · 옛 «영상» 축사는 그대로', V('prevideo') === null && V('free', { freeKind: 'video' }).kind === 'flow', V('prevideo'));
  const FA = typeof B.flowAt !== 'function' ? { none: 'flowAt 없음' } : { video: B.flowAt('video', S0([{ slug: 'narr-prevideo-in' }, { skip: true, txt: '여기서 두 분의 영상이 흘러요' }, { slug: 'narr-prevideo-out' }])), video0: B.flowAt('video', S0([{ slug: 'a' }, { slug: 'b' }])),
    bridge: B.flowAt('bridge', S0([{ slug: 'bridge-b14-candle-name' }, { slug: 'narr-candle-in' }])), bridge0: B.flowAt('bridge', S0([{ slug: 'narr-candle-in' }])),
    bow: B.flowAt('bow', S0([{ slug: 'narr-close-bow' }, { quiet: true, txt: '두 분이 하객께 목례 · 박수', of: 'narr-close-bow' }, { slug: 'b13' }])),
    cheers: B.flowAt('cheers', S0([{ slug: 'toast-toast', txt: '… 위하여 …' }, { talk: true, txt: '여기서 두 분이 «위하여!»를 외치면', of: 'toast-toast' }, { slug: 'narr-toast-out' }])), top: B.flowAt('top', S0([{}, {}])),
    /* [BGM_R2_1023] 맨 앞 = 첫 줄이 이음말이면 그 뒤 — 모든 칸 한 규칙(감사 인사 «하객 쪽으로» · 축가 뒤 부모님께 인사 «경건하게» · 못 찾은 자리도) */
    topB8: B.flowAt('top', S0([{ slug: 'bridge-b8-face-guests' }, { slug: 'narr-welcome-in' }])), topB12: B.flowAt('top', S0([{ slug: 'bridge-b12-tribute-calm' }, { slug: 'narr-tribute-name' }])),
    topMid: B.flowAt('top', S0([{ slug: 'narr-vow-in' }, { slug: 'bridge-b8-face-guests' }])), videoB: B.flowAt('video', S0([{ slug: 'bridge-b14-candle-name' }, { slug: 'a' }])),
    bowB: B.flowAt('bow', S0([{ slug: 'bridge-b9-declare-seat-end' }, { slug: 'narr-close-bow' }])), cheersB: B.flowAt('cheers', S0([{ slug: 'bridge-b13-toast-stay' }, { slug: 'x' }])) };
  /* [BGM_R3_1023] 글자가 아니라 큐 열쇠(of) — 글을 바꿔도 자리 그대로 · 열쇠가 다르면 «못 찾음»(hit:false · 맨 앞) */
  const FF = typeof B.flowFind !== 'function' ? { none: 'flowFind 없음' } : {
    bowTxt: B.flowFind('bow', S0([{ slug: 'narr-close-bow' }, { quiet: true, txt: '두 분이 하객께 인사하고 박수를 받아요', of: 'narr-close-bow' }, { slug: 'b13' }])),
    bowKey: B.flowFind('bow', S0([{ slug: 'narr-close-x' }, { quiet: true, txt: '두 분이 하객께 목례 · 박수', of: 'narr-close-x' }, { slug: 'b13' }])),
    cheersTxt: B.flowFind('cheers', S0([{ slug: 'toast-toast' }, { talk: true, txt: '여기서 두 분이 잔을 들어요', of: 'toast-toast' }, { slug: 'narr-toast-out' }])),
    cheersKey: B.flowFind('cheers', S0([{ slug: 'x' }, { talk: true, txt: '여기서 두 분이 «위하여!»를 외치면', of: 'x' }, { slug: 'y', txt: '위하여' }])),
    top: B.flowFind('top', S0([{ slug: 'bridge-b8-face-guests' }, {}])) };
  ok('0 [BGM_R3_1023] 자리는 큐 열쇠로 — 목례 · 위하여 줄 글을 바꿔도 같은 자리(hit) · 열쇠가 다르면 글이 같아도 «못 찾음»(hit:false · 맨 앞) · 맨 앞은 늘 찾음',
    !FF.none && FF.bowTxt.hit && FF.bowTxt.i === 2 && !FF.bowKey.hit && FF.bowKey.i === 0 && FF.cheersTxt.hit && FF.cheersTxt.i === 2 && !FF.cheersKey.hit && FF.top.hit && FF.top.i === 1, FF);
  ok('0 [BGM_R1_1023 · BGM_R2_1023] 자리 — 영상 줄 바로 앞 · 목례 줄 뒤 · «위하여!» 차례 뒤 · 맨 앞 = 첫 줄이 넘어가는 이음말이면 그 바로 뒤(화촉 · 감사 인사 · 부모님께 인사 · 못 찾은 자리 모두) · 아니면 맨 앞 · 가운데 이음말은 상관없다',
    FA.video === 1 && FA.video0 === 0 && FA.bridge === 1 && FA.bridge0 === 0 && FA.bow === 2 && FA.cheers === 2 && FA.top === 0
    && FA.topB8 === 1 && FA.topB12 === 1 && FA.topMid === 0 && FA.videoB === 1 && FA.bowB === 1 && FA.cheersB === 1 && B.SLOTS.every((s) => !s.at || s.at !== 'bridge'), FA);
  ok('0 고르기는 축사 · 편지만 — «음악 없이»(기본 · 먼저) · «음악과 함께» · 나머지 칸은 고르기 없음 · 입장은 흐름 줄 없음(입장 음악 줄 그대로) · 축가는 흐름 줄 [SCREEN_SOUND_1102]',
    B.SLOTS.filter((s) => s.picks.length).map((s) => s.id + ':' + s.picks.join('/')).join() === 'S5:none/bed,S6:none/bed' && B.label(B.slot('S5'), 'none') === '음악 없이' && B.label(B.slot('S5'), 'bed') === '음악과 함께'
    && V('free').kind === 'pick' && V('letter').kind === 'pick' && V('entry').kind === 'entry' && V('song') && V('song').kind === 'flow');
  ok('0 [BGM_R4_1023] 축사 · 편지 아래 한 줄 여섯(안 누름 «고르지 않으시면 …» · 음악 없이 · 음악과 함께 «… 동안 잔잔한 연주곡이 아주 작게 흘러요») · «아래 · 깔려요 · 오르골» 없음', ['S5', 'S6'].every((id) => ['none', 'bed', 'unset'].every((m) => B.lineOf(B.slot(id), m) === NOTE[id][m])) && !B.SLOTS.some((x) => /아래 밝은|깔려요|오르골|걸음에 맞춰|목소리 뒤로|«인사!»와|울려 퍼져요/.test(JSON.stringify([x.one, x.lines]))));
  ok('0 옛 «영상» 축사 = 흐름 줄 «영상에 입힌 소리로 흘러요»(영상 줄 앞) · 옛 선물 · 기타 = 줄 없음 · 감사 인사를 빼면 서약이 첫 줄을 받고 반지는 «혼인 서약부터…»',
    V('free', { freeKind: 'video' }).kind === 'flow' && V('free', { freeKind: 'video' }).t === '영상에 입힌 소리로 흘러요' && V('free', { freeKind: 'video' }).at === 'video' && V('free', { freeKind: 'gift' }) === null && V('free', { freeKind: 'etc' }) === null
    && V('vow', { onOf: (k) => k !== 'welcome' }).t === ONE.welcome && V('ring', { onOf: (k) => k !== 'welcome' }).t === '혼인 서약부터 피아노가 조용히 이어져요');
  const r4 = B.slot('S4').ref, cl = B.SLOTS.flatMap((s) => (s.ref.clap || []).map((c) => c.no)).join();
  /* [BGM_CONSOLE1_1023] 131 박수 줄은 걷었다(대본 157 로 «큰 박수로 맞이해 주십시오»가 빠졌다) · 108 은 «목례 · 박수 뒤 힘 있게 시작»(엔진 narr-close-bow live 와 같은 차례) */
  ok('0 참고 값 그대로 — S4 크기 단계 둘 · 박수 줄 57 · 108(목례 · 박수 뒤) · S2 영상 끝 · 91 앞(PREVIDEO_SONG_1122 · 옛 «이음말 263 뒤») · 개식 인사(137)',
    r4.levels.length === 2 && r4.levels[0].lv === '작게' && r4.levels[1].lv === '아주 작게 · 거의 들리지 않게' && cl === '57,108' && B.slot('S8').ref.clap[0].up === '목례 · 박수 뒤 힘 있게 시작' && !B.slot('S10').ref.clap && /식전 영상이 끝나면/.test(B.slot('S2').ref.from) && /91/.test(B.slot('S2').ref.from) && /137/.test(B.slot('S1').ref.note), { r4, cl });
  const OLD = { S1: { m: 'own', own: { n: '옛 곡', a: '가수', d: 200 } }, S5: { m: 'studio' }, S6: { m: 'none' }, S7: { m: 'warm' }, S10: { m: 'own' } };
  ok('0 옛 값은 버린다 — get: own · studio · none · warm → 기본 · clean: «음악과 함께»만 남고 곡 이름은 사라진다',
    B.get({ bgm: OLD }, 'S5').m === 'none' && !B.get({ bgm: OLD }, 'S5').set && B.get({ bgm: OLD }, 'S1').m === null && B.clean(OLD) === undefined
    && JSON.stringify(B.clean(Object.assign({}, OLD, { S6: { m: 'bed', own: { n: 'x' } } }))) === '{"S6":{"m":"bed"}}' && B.get({ bgm: { S1: { m: 'bed' } } }, 'S1').m === null);
  /* 엔진 */
  /* ★[SPEECH_SONG_1115 2026-11-15 대표님] 축사 · 축가는 함께 담지 못한다 — 옛 ALL(전부 담음 · 축사 → 축가 → 편지)을 둘로 나눈다(같은 이웃을 그대로 잰다):
       ALL = 축사 쪽(축가 · 식중 영상 빼고 · 축사 → 편지 · 옛 nbS 판과 같은 이웃) · SONG = 축가 쪽(축사 · 식중 영상 빼고 · 축가 → 편지 · 옛 ALL 의 편지 이웃) */
  const ALL = {}; RO.PICKABLE.forEach((k) => { if (k !== 'song' && k !== 'midvid') ALL[k] = 1; });
  const SONG = {}; RO.PICKABLE.forEach((k) => { if (k !== 'free' && k !== 'midvid') SONG[k] = 1; });
  const bld = (bgm, x) => { const S = Object.assign({ course: 'open', on: Object.assign({}, ALL) }, x || {}); if (S.on.free) RO.setChip(S, 'free', (x && x.freeWhat) || 'speech'); if (bgm) S.bgm = bgm; return RC.build(S, { mode: 'console' }).cues; };
  const pick = (cs) => { const fr = cs.find((c) => c.k === 'free' && c.live), l0 = cs.find((c) => c.k === 'letter' && c.live), le = cs.find((c) => c.slug === 'narr-letter-end');
    return { free: fr && fr.live.duck, l0: l0 && l0.duck, l0live: l0 && l0.live.duck, lt: l0 && l0.live.t, le: le && le.duck, post: le && JSON.stringify(le.post) }; };
  const n0 = pick(bld(null)), n0g = pick(bld(null, { on: Object.assign({}, SONG) })), nb = pick(bld({ S5: { m: 'bed' }, S6: { m: 'bed' } }, { on: Object.assign({}, SONG) })), nbF = pick(bld({ S5: { m: 'bed' }, S6: { m: 'bed' } })), nbS = nbF, n5 = pick(bld({ S5: { m: 'bed' } })), n5g = pick(bld({ S5: { m: 'bed' } }, { on: Object.assign({}, SONG) })), nOld = bld(OLD), nNone = bld(null);
  ok('0 엔진 기본(음악 없이) — 축사 사람 구간 −90 · 편지 첫 큐(앞이 축가) · 사람 구간 · 마무리 −90 · 마무리 뒤 2초 정적 → 다음 곡(next)',
    n0.free === -90 && n0g.l0 === -90 && n0.l0live === -90 && n0.le === -90 && n0.lt === '두 분이 직접 편지 낭독' && n0.post === /* [LAYER7_DUCK_1108] 다음 곡 −15 · ★[DUCK20_1122] −20 */ '[{"wait":2000},{"music":"next","v":-20,"ms":4000,"nextMs":3000}]', n0);   /* ★[BGM_TIMING_1101] 정적 뒤 다음 순간 곡을 무음에서 3초(next) · 같은 곡이거나 없으면 종전 4초에 −16 */
  ok('0 엔진 «음악과 함께» — 축사 −20 · 편지 첫 큐 −16(앞 곡 아래) · 사람 구간 · 마무리 −20(duckRead) · 끝은 정적 없이 다음 곡으로 3초 겹침 · 편지 장면 글 판(«음악이 아주 작게») · 축사만 고르면 편지는 그대로',
    RC.PARAM.duckRead === -23 /* ★[DUCK20_READ_1122] */ && nbF.free === -23 && nb.l0 === -90 && nbS.l0 === -20 /* ★[DUCK20_1122] −15 → −20 · ★[LAYER7_DUCK_1108] 말 아래 −16 → −15(옛 −16 기대 은퇴) */ && nb.l0live === -23 && nb.le === -23 && nb.post === '[{"music":"next","v":-20,"ms":4000,"nextMs":3000,"xf":true}]'   /* ★[BGM_TIMING2_1101] 여는 말은 앞 곡(M4) −16 아래 · 낭독 차례 −20 · 끝은 정적 없이 다음 곡으로 3초 겹침 */   /* ★[SEAM_BG02] 앞이 축가(정적 끝)면 여는 말 −90 · 축가가 없으면 −16 */
    && nb.lt === '두 분이 직접 편지 낭독 (음악이 아주 작게)' && n5.free === -23 && n5g.l0 === -90 && n5.lt === '두 분이 직접 편지 낭독' && n5g.lt === '두 분이 직접 편지 낭독', { nb, nbF, n5, n5g });   /* [SPEECH_SONG_1115] «축사만 고르면 편지는 그대로» — 축사 쪽 n5 · 축가 쪽 n5g(앞이 축가) 둘 다 */
  const same = (a, b) => a.length === b.length && a.every((c, i) => JSON.stringify(c) === JSON.stringify(b[i]));
  const bedCs = bld({ S5: { m: 'bed' }, S6: { m: 'bed' } }), touched = bedCs.filter((c, i) => JSON.stringify(c) !== JSON.stringify(nNone[i])).map((c) => c.slug);
  ok('0 엔진 — 옛 값(own · studio · none · warm)은 기본과 한 글자도 같다 · «음악과 함께»가 바꾸는 큐는 축사(여는 말 · 맺는 말) · 편지 넷뿐(축가 여는 말은 어느 쪽이든 −90 · ONE_FLOW_1106 ⑤)',
    same(nOld, nNone) && bedCs.length === nNone.length && touched.join() === 'clap-speech,bridge-b10-speech-clap,letter-each,narr-letter-end', touched);   /* ★[ROLE_SHIP_1117] 축사 여는 말을 역할 줄(안 고른 날 379)로 바꾸면 말씀(사람 구간)이 뒤 붙임 박수 381 큐로 옮겨 «음악과 함께»가 바꾸는 큐도 그쪽(옛 기대: narr-free-in-speech) */   /* ★[ONE_FLOW_1106 ⑤] «음악과 함께» 축사 · 편지 바로 뒤 축가 여는 말도 줄 시작에서 정적 → MR — «음악 없이»와 같은 −90 이라 바꾸는 큐에서 빠진다 */   /* ★[NO_RELIFT_1102] 축가 여는 말(narr-song)도 — 축사 «음악 없이» 뒤엔 정적 그대로(−90) · «음악과 함께» 뒤엔 −16 */   /* ★[BGM_TIMING_1101] 축사 맺는 말(b10)도 — «음악 없이» −90 · «음악과 함께» −16 */
  /* ★[SPEECH_SONG_1115] 식중 영상(midvid · 옛 «영상» 축사가 옮겨 오는 곳)은 축사 «음악과 함께»가 남아 있어도 영상 동안 무음 그대로(옛 기대: free 영상 갈래 −90) */
  const mvd = (cs) => { const c = cs.find((x) => x.k === 'midvid' && x.live && x.rescue); return c ? c.live.duck : null; };
  const vidNew = mvd(bld({ S5: { m: 'bed' } }, { on: Object.assign({}, ALL, { midvid: 1 }) })), vidOld = mvd(bld({ S5: { m: 'bed' } }, { freeWhat: 'video' }));
  ok('0 엔진 — 식중 영상(midvid · 옛 «영상» 축사도 옮겨서)은 «음악과 함께»가 남아 있어도 무음 그대로', vidNew === -90 && vidOld === -90, { vidNew, vidOld });
  const sc = ST.LIVE['두 분이 직접 편지 낭독 (음악이 아주 작게)'], s0 = ST.LIVE['두 분이 직접 편지 낭독'];
  ok('0 장면 글 — 편지 «음악과 함께» 판은 «이 자리에는 안내 음성이 없어요. 음악이 아주 작게 흐르고 두 분의 목소리가 주인공이에요.» · 기본 판은 그대로 · 팁 · 안심은 같다',
    !!sc && /이 자리에는 안내 음성이 없어요\. 음악이 아주 작게 흐르고 두 분의 목소리가 주인공이에요\.$/.test(sc.scene) && /음악도 안내 음성도 없어요/.test(s0.scene) && sc.tip === s0.tip && sc.safe === s0.safe && sc.who === s0.who);
  const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'assets/ritual-preview-link.js'), 'utf8'))(w); const PL = w.RitualPreviewLink;
  const u1 = PL.pick({ course: 'open', bgm: Object.assign({}, OLD, { S5: { m: 'bed' } }) }), u2 = PL.pick({ course: 'open', bgm: OLD });
  ok('0 미리 듣기 주소 — «음악과 함께»만 싣는다 · 옛 곡 이름은 절대 안 나간다', JSON.stringify(u1.bgm) === '{"S5":{"m":"bed"}}' && u2.bgm === undefined && !/옛 곡|own/.test(JSON.stringify([u1, u2])), { u1, u2 });
}

let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('skip bgm-form: 브라우저가 없어 화면은 재지 못함(원천 · 엔진은 쟀다)'); process.exit(fail ? 1 : 2); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const p = (MOD && u === '/assets/bgm-form.js') ? MOD : (RCM && u === '/assets/ritual-cue.js') ? RCM : (BSM && u === '/assets/bgm-slots.js') ? BSM : (OPM && u === '/order-preview.html') ? OPM : path.join(ROOT, u);
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch(); } catch (e) { console.log('skip bgm-form: 브라우저 ' + e.message); srv.close(); process.exit(fail ? 1 : 2); }
const ALLK = ['candle', 'free', 'letter', 'tribute', 'toast', 'table', 'prevideo', 'ring', 'bless', 'declare', 'vow', 'welcome'];   /* ★[SPEECH_SONG_1115] 축가는 축사와 함께 담지 못한다 — 축가 쪽은 그 자리에서 pairSet 으로 바꿔 잰다(옛 기대: 축사 · 축가 함께) */
const PAIR = (pg, w) => pg.evaluate((w) => { RitualOpen.pairSet(S, w); try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); }, w);
async function openPage(W, q, ctx0) {
  const ctx = ctx0 || await br.newContext({ viewport: { width: W, height: 900 }, hasTouch: W < 1000 }); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/*', (rt) => { const u = rt.request().url(); if (!u.startsWith('http://127.0.0.1:' + port)) return rt.fulfill({ status: 200, body: '' }); return rt.continue(); });
  await pg.goto(`http://127.0.0.1:${port}/order-preview.html${q || ''}`, { waitUntil: 'load' }); await pg.waitForTimeout(800);
  return { ctx, pg, errs };
}
const clickNext = async (p) => { if (await p.isVisible('#next')) await p.click('#next'); else await p.click('.pk-go'); };
async function walk(pg) { await clickNext(pg); await pg.waitForTimeout(400); await clickNext(pg); await pg.waitForTimeout(500);
  await pg.evaluate((all) => { all.forEach((k) => { S.on[k] = 1; }); try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); render(); }, ALLK);
  await clickNext(pg); await pg.waitForTimeout(1200); }
const go = async (pg, k) => { await pg.evaluate((k) => mkGo(k), k); await pg.waitForTimeout(500); };
const look = (pg) => pg.evaluate(() => { const row = document.querySelector('.ls-bgm'), vars = document.querySelector('.mk-pick .ls-vars'), gl = row && row.querySelector('.gl'), gl0 = vars && vars.querySelector('.ls-cg:not(.ls-bgm) .gl');
  const t = (x) => x ? x.textContent.replace(/[\s ]+/g, ' ').trim() : '';
  return { row: !!row, slot: row && row.getAttribute('data-slot'), last: !!(row && vars && vars.lastElementChild === row), mu: !!document.querySelector('.ls-mu'),
    txt: row ? t(row.querySelector('.bgm-line')) : '', note: row ? t(row.querySelector('.bgm-note')) : '', btns: row ? row.querySelectorAll('button:not(.op-chip)').length : 0, old: !!document.querySelector('.bgm-sum,.bgm-card,.bgm-cv,[data-fk^="bgmup:"],[data-fk^="bgmopen:"]'),
    chips: row ? [...row.querySelectorAll('.op-chip')].map((b) => b.textContent.trim() + (b.getAttribute('aria-checked') === 'true' ? '*' : '')) : [], rowH: row ? Math.round(((row.querySelector('.bgm-note') ? row.querySelector('.bgm-note').getBoundingClientRect().bottom : row.getBoundingClientRect().bottom) - row.getBoundingClientRect().top) * 10) / 10 : 0,   /* [BGM_PREVIEW_1024] 칩 · 아래 한 줄까지 — «음악과 함께» 아래 곡 고르기가 펼쳐지는 것은 명세(bgm-preview 가 잰다) */
    noteFs: row && row.querySelector('.bgm-note') ? getComputedStyle(row.querySelector('.bgm-note')).fontSize : '',
    glX: gl ? Math.round(gl.getBoundingClientRect().left) : null, glX0: gl0 ? Math.round(gl0.getBoundingClientRect().left) : null, glFs: gl ? getComputedStyle(gl).fontSize : '',
    bgm: JSON.stringify(S.bgm === undefined ? null : S.bgm), hz: document.documentElement.scrollWidth > innerWidth + 1, head: (document.querySelector('#mkHead') || { textContent: '' }).textContent,
    gl: gl ? t(gl) : '', gls: vars ? [...vars.querySelectorAll('.ls-cg > .gl')].map(t) : [],
    /* [BGM_R1_1023] 흐름 음악 줄 — 몇 개 · 글 · 칸 · 자리(앞뒤 줄) · 단추 · 모양(글자 크기 · 굵기 · 색 · 들여쓰기 · 점 색) · 나레이션 줄 수 · 알약 n */
    ...(() => { const lis = [...document.querySelectorAll('.mk-flow > li')], bq = [...document.querySelectorAll('.mk-flow > li[data-bgm]')], q0 = bq[0] || null, qi = q0 ? lis.indexOf(q0) : -1, qa = q0 && q0.querySelector('.qa');
      const cs = qa ? getComputedStyle(qa) : null, lcs = q0 ? getComputedStyle(q0) : null, pill = document.querySelector('.mk-hbtn[data-mp]'), m = pill ? /· (\d+)줄/.exec(pill.textContent) : null;
      return { fq: bq.length, ftxt: q0 ? t(q0) : '', fslot: q0 ? q0.getAttribute('data-bgm') : '', fi: qi, fcls: q0 ? q0.className : '',
        prev: qi > 0 ? t(lis[qi - 1]) : '', prevCls: qi > 0 ? lis[qi - 1].className : '', next: qi > -1 && qi < lis.length - 1 ? t(lis[qi + 1]) : '', nextCls: qi > -1 && qi < lis.length - 1 ? lis[qi + 1].className : '',
        first: (() => { const f = lis.find((x) => !x.hasAttribute('data-bgm')); return f ? t(f) : ''; })(),   /* [BGM_AUDIT_CANDLE_1023] 그 쪽 첫 줄(음악 줄 빼고) */
        fbtn: q0 ? q0.querySelectorAll('button,[data-ml],svg').length : 0, flook: cs ? [cs.fontSize, cs.fontWeight, cs.color, lcs.paddingLeft, lcs.fontSize, getComputedStyle(q0, '::after').backgroundColor].join('|') : '',
        flines: qa ? Math.round(qa.getBoundingClientRect().height / parseFloat(getComputedStyle(qa).lineHeight)) : 0,
        nN: document.querySelectorAll('.mk-flow > li.n').length, pillN: m ? +m[1] : null }; })() }; });
const eng = (pg) => pg.evaluate(async () => { const g = await engine(); const cs = g.RitualCue.build(JSON.parse(JSON.stringify(S)), { mode: 'console' }).cues, fr = cs.find((c) => c.k === 'free' && c.live), l0 = cs.find((c) => c.k === 'letter' && c.live), le = cs.find((c) => c.slug === 'narr-letter-end'), mv = cs.find((c) => c.k === 'midvid' && c.live && c.rescue);
  return { free: fr ? fr.live.duck : null, l0: l0 ? l0.live.duck : null, lt: l0 ? l0.live.t : '', le: le ? le.duck : null, mid: mv ? mv.live.duck : null }; });   /* [SPEECH_SONG_1115] mid = 식중 영상 영상 동안 */
const hideFixed = (pg) => pg.evaluate(() => { const st = document.createElement('style'); st.id = 'bfShot'; st.textContent = '.nav,.nav *,.ls-mini{visibility:hidden!important;opacity:0!important}'; document.head.appendChild(st); });
const showFixed = (pg) => pg.evaluate(() => { const st = document.getElementById('bfShot'); if (st) st.remove(); });
async function shot(pg, W, name, sel) { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await hideFixed(pg);
  const box = await pg.evaluate((sel) => { if (!sel) { const a = document.querySelector('.mk-pg .mk-h') || document.querySelector('.mk-pick'), z = document.querySelector('.mk-flowsec') || document.querySelector('.mk-pick'); if (!a || !z) return null;   /* [BGM_R1_1023] 순간 머리 ~ 흐름 끝(고르기 · 흐름 음악 줄 함께) */
      const r0 = a.getBoundingClientRect(), r1 = z.getBoundingClientRect(); return { x: 0, y: Math.max(0, r0.top + scrollY - 12), width: innerWidth, height: Math.min(2600, r1.bottom - r0.top + 24) }; }
    const a = document.querySelector(sel); if (!a) return null; const r = a.getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top + scrollY - 12), width: innerWidth, height: Math.min(2600, r.height + 24) }; }, sel);
  if (box) await pg.screenshot({ path: path.join(SHOT, `${name}-${W}.png`), clip: box, fullPage: true }); await showFixed(pg); }
const sumLook = (pg) => pg.evaluate(() => { const secs = [...document.querySelectorAll('.mk-sum .mk-sec')], send = secs.find((s) => /^보낼 것/.test((s.querySelector('h4') || {}).textContent || '')), mus = document.querySelector('.mk-sum .mk-bgm');
  const t = (x) => x.textContent.replace(/[\s ]+/g, ' ').trim();
  return { sends: send ? [...send.querySelectorAll('.mk-vn')].map(t) : [], rows: mus ? [...mus.querySelectorAll('li:not(.bgm-seg)')].map((li) => t(li.querySelector('.mk-vn') || li).replace(li.classList.contains('bgm-pk') ? / · (고르지 않으시면 )?‹[^›]*›$/ : /$^/, '') + (li.querySelector('button') ? ' [' + t(li.querySelector('button')) + ']' : '')) : [],   /* [BGM_PREVIEW_1024] 구간 곡 줄(bgm-seg) · 축사 · 편지 곡 이름은 bgm-preview 가 잰다 */ hz: document.documentElement.scrollWidth > innerWidth + 1,
    todoN: (() => { try { return _mkTodoN(); } catch (e) { return null; } })(), vlist: !!(mus && mus.querySelector('ul.mk-vlist')),
    keep: !!mus && [...mus.querySelectorAll('.mk-vn')].every((x) => getComputedStyle(x).wordBreak === 'keep-all'),   /* [BGM_R4_1023] */
    order: secs.map((s) => (s.querySelector('h4') || {}).textContent || '') }; });

try {
  for (const W of [390, 1280]) {
    const { ctx, pg, errs } = await openPage(W); await walk(pg);
    /* 1 순간마다 [BGM_R1_1023] — 입장 먼저(입장 «음악에 맞춰 걸어 들어와요» 줄이 모양 기준) */
    const bad = [], seen = {}, REFQ = {};
    await go(pg, 'entry'); REFQ.look = await pg.evaluate(() => { const q = [...document.querySelectorAll('.mk-flow > li.q')].find((x) => /음악에 맞춰 걸어 들어와요/.test(x.textContent)), qa = q && q.querySelector('.qa'); if (!q) return ''; const cs = getComputedStyle(qa), lcs = getComputedStyle(q);
      return [cs.fontSize, cs.fontWeight, cs.color, lcs.paddingLeft, lcs.fontSize, getComputedStyle(q, '::after').backgroundColor].join('|'); });
    /* [BGM_R2_1023] 음악 줄 모양 = 입장 행동 줄(500 · --accent)에서 글만 400 · --sub(#5A554C) — 크기 · 들여쓰기 · 점은 같다 */
    const SUB = 'rgb(90, 85, 76)', ref = REFQ.look.split('|'), quiet = ref.length === 6 ? [ref[0], '400', SUB, ref[3], ref[4], ref[5]].join('|') : '';
    const lookOk = (L) => !!quiet && ref[1] === '500' && ref[2] === 'rgb(58, 45, 34)' && L.flook === quiet;
    /* [BGM_R3_1023] 목례 · 위하여 자리는 글자가 아니라 줄 모양(행동 · 차례 줄 뒤 · 나레이션 앞)으로 — 큐 열쇠가 맞는지는 9(코스 · 조합 전부)가 잰다 · 대본이 글만 고쳐도 거짓 빨강이 안 난다 */
    const posOk = (k, L) => AT[k] === 'top' ? ((HEADB[k] && /넘어가며/.test(L.first)) ? (L.fi === 1 && /넘어가며/.test(L.prev)) : (L.fi === 0 && !/넘어가며/.test(L.next))) : AT[k] === 'video' ? /영상이 흘러요/.test(L.next) : AT[k] === 'bridge' ? (L.fi === 1 && /넘어가며/.test(L.prev)) : AT[k] === 'bow' ? (/\bq\b/.test(L.prevCls) && /\bn\b/.test(L.nextCls)) : AT[k] === 'cheers' ? (/\bt\b/.test(L.prevCls) && (/\bn\b/.test(L.nextCls) || (!L.next && !L.nextCls)))   /* ★[END_FLOW_1030] 축배가 닫는 인사 앞으로 와 56 을 안 튼다 — 위하여 음악 줄이 축배 쪽 마지막 줄일 수 있다 */ : false;
    for (const k of ['entry', 'prevideo', ...Object.keys(ONE), 'song', 'free', 'letter']) { if (k === 'song') await PAIR(pg, 'song'); if (k === 'free') await PAIR(pg, 'free'); await go(pg, k); const L = await look(pg); seen[k] = L;
      if (['candle', 'welcome', 'vow', 'free', 'letter', '_close', 'toast', 'tribute'].includes(k)) await shot(pg, W, 'bgm-' + k.replace('_', ''));
      let good = !L.hz && !L.old && L.fq <= 1 && !L.gls.includes('음악');
      if (ONE[k]) good = good && !L.row && L.fq === 1 && L.ftxt === G(ONE[k]) && L.fbtn === 0 && /\bq\b/.test(L.fcls) && posOk(k, L) && lookOk(L) && (W > 1000 || L.flines === 1 || !['welcome', 'vow', 'ring', 'bless', 'tribute'].includes(k)) /* ★[MEANING_R1_1102 5] 선언 줄은 명세 글이 길어 폰 두 줄 */ && (L.pillN == null || L.pillN === L.nN);   /* [BGM_R2_1023] 문구 셋은 폰에서 한 줄 */
      else if (k === 'entry') good = good && !L.row && L.mu && L.fq === 0 && L.gls.includes('입장 음악');   /* 입장 음악 줄은 그대로 */
      else if (k === 'song') good = good && !L.row && L.fq === 0;
      else if (k === 'prevideo') good = good && !L.row && L.fq === 0;   /* [BGM_R3_1023] 흐름 음악 줄 없음 — 아래 9 에서 링크 칸 한 줄을 잰다 */
      else good = good && L.row && L.last && L.fq === 1 && L.ftxt === TALK.none && L.fslot === (k === 'free' ? 'S5' : 'S6') && /\bt\b/.test(L.nextCls) && /\bn\b/.test(L.prevCls) && L.fbtn === 0 && lookOk(L) && L.flines <= 2 && (L.pillN == null || L.pillN === L.nN) /* [BGM_R5_1023] 말하는 ○ 줄 바로 앞 · 명세 글이 길어 폰은 두 줄까지 */ && L.gl === (k === 'free' ? '축사 음악' : '편지 음악') && L.chips.join() === '음악 없이,음악과 함께' && L.note === NOTE[k === 'free' ? 'S5' : 'S6'].unset && L.noteFs === '12.5px' && L.glX === L.glX0 && L.glFs === '14px';
      if (!good) bad.push([k, L]); }
    ok(`${W} 1 [BGM_R1_1023 · BGM_R2_1023] «고르기»에는 입장 · 축사 · 편지 음악만(이름표 «입장 음악 · 축사 음악 · 편지 음악» · 칩 둘 · 아래 한 줄 12.5px) · 나머지 순간은 «흐름»의 채운 점 줄 하나(명세 글 · 자리 — 화촉 · 감사 인사는 첫 이음말 바로 뒤 · 입장 행동 줄과 같은 점 · 크기에 글만 400 · --sub · 폰 한 줄 · 단추 없음) · «이 순간 전체 듣기 · n줄» = 나레이션 줄 수 · 축가 없음 · 가로 넘침 없음`, bad.length === 0, bad.map(([k, L]) => [k, { row: L.row, gls: L.gls, fq: L.fq, ftxt: L.ftxt, fi: L.fi, prev: L.prev, next: L.next, prevCls: L.prevCls, nextCls: L.nextCls, flook: L.flook, quiet, flines: L.flines, pillN: L.pillN, nN: L.nN, gl: L.gl, chips: L.chips, note: L.note, hz: L.hz }]));
    /* ★[BGM_AUDIT_CANDLE_1023] 화촉 — 이음말(B14)이 서는 판과 안 서는 판을 둘 다 잰다. 여는 말 예시를 차례로 넣어 첫 줄이 이음말인 판 · 아닌 판을 하나씩 찾는다 */
    const cdl = await pg.evaluate(() => { const R = RitualOpen, n0 = (S.narEx || {}).candle, out = { br: null, nb: null }, L = (R.narExList && R.narExList(S, 'candle')) || [];
      for (let i = 0; i < Math.max(L.length, 1); i++) { S.narEx = Object.assign({}, S.narEx || {}); S.narEx.candle = i; try { buildSteps(); } catch (e) {} let st = []; try { st = _lSteps(ENG, ['candle']); } catch (e) {}
        const b = /^bridge-/.test(String((st[0] || {}).slug || '')); if (b && out.br == null) out.br = i; if (!b && out.nb == null) out.nb = i; }
      S.narEx.candle = n0; if (n0 === undefined) delete S.narEx.candle; try { buildSteps(); } catch (e) {} _persist(); return out; });
    const CDL = {};
    for (const [tag, i] of [['br', cdl.br], ['nb', cdl.nb]]) { if (i == null) continue; await pg.evaluate((i) => { S.narEx = Object.assign({}, S.narEx || {}); S.narEx.candle = i; try { buildSteps(); } catch (e) {} _persist(); }, i); await go(pg, 'welcome'); await go(pg, 'candle'); CDL[tag] = await look(pg); }
    await pg.evaluate(() => { if (S.narEx) delete S.narEx.candle; try { buildSteps(); } catch (e) {} _persist(); });
    ok(`${W} 1 [BGM_AUDIT_CANDLE_1023] 화촉 음악 줄 — 첫 줄이 이음말이면 그 바로 뒤(fi 1) · 아니면 맨 앞(fi 0) · 두 판 다 잼(예시 ${cdl.br} · ${cdl.nb})`,
      cdl.br != null && cdl.nb != null && CDL.br && CDL.br.fi === 0 && /넘어가며/.test(CDL.br.next) /* ★[PREVIDEO_SONG_1122] 식전 영상이 있는 날 91 은 곡 위 첫 줄 — 음악 줄이 맨 앞 · 91 은 그 바로 뒤(영상 없는 날 정적 위 91 은 종전 fi 1 · bgm-slots head) */ && CDL.nb && CDL.nb.fi === 0 && !/넘어가며/.test(CDL.nb.first) && CDL.br.ftxt === G(ONE.candle) && CDL.nb.ftxt === G(ONE.candle),
      { cdl, br: CDL.br && [CDL.br.fi, CDL.br.first, CDL.br.prev], nb: CDL.nb && [CDL.nb.fi, CDL.nb.first, CDL.nb.next] });
    /* [BGM_R2_1023] 축가 바로 뒤 부모님께 인사(편지를 빼면) — 첫 줄이 «경건하게» 이음말 → 음악 줄은 그 바로 뒤 */
    await PAIR(pg, 'song'); await pg.evaluate(() => { delete S.on.letter; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); }); await go(pg, 'tribute'); const t12 = await look(pg);
    const t12s = await pg.evaluate(() => { try { return String((_lSteps(ENG, ['tribute'])[0] || {}).slug || ''); } catch (e) { return 'ERR'; } });
    await pg.evaluate(() => { S.on.letter = 1; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); }); await PAIR(pg, 'free');
    /* 9 [BGM_R3_1023 → PV_MYPAGE_1102 2026-11-02 사장님 «저기서 영상을 받을 필요도 없잖아»] 식전 영상 쪽 — 링크 칸 · «영상 소리 그대로» 줄은 받는 곳(마이페이지 «식전 영상»)으로 옮겼다.
         여기 남는 것: 흐름 음악 줄 없음 · 링크 칸 없음 · 이름 · 기한 줄 바로 아래 «마이페이지 «식전 영상»에서 준비해요»(12.5px · --sub) 한 줄 */
    await go(pg, 'prevideo'); const P9 = await pg.evaluate(() => { const box = document.querySelector('.mk-pvmy'), vr = box && box.querySelector('.mk-vr'), n = box && box.querySelector('.mk-pvmyt'), cs = n ? getComputedStyle(n) : null;
      const vrr = vr ? vr.getBoundingClientRect() : null, nr = n ? n.getBoundingClientRect() : null;
      return { has: !!box, link: !!document.querySelector('#stage input[type="url"]'), old: document.querySelectorAll('.mk-pvsnd').length, txt: n ? n.textContent.replace(/[«»]/g, '').replace(/[\s\u00a0]+/g, ' ').trim() : '' /* «»는 그린 뒤 굵은 글씨(GUIL_OFF) */, b: n ? !!n.querySelector('b,strong') || /«/.test(n.textContent) : false, fs: cs ? cs.fontSize : '', col: cs ? cs.color : '', below: !!(vrr && nr && nr.top >= vrr.bottom - 1 && nr.top - vrr.bottom < 24),
        bgm: document.querySelectorAll('.mk-flow > li[data-bgm]').length, hz: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(pg, W, 'bgm-prevideo-mypage', '.mk-pvmy');
    ok(`${W} 9 [BGM_R3_1023 · PV_MYPAGE_1102] 식전 영상 — 흐름 음악 줄 없음 · 링크 칸 없음 · 이름 줄 바로 아래 «마이페이지 «식전 영상»에서 준비해요»(12.5px · --sub) 한 줄`,
      P9.has && !P9.link && P9.old === 0 && P9.txt === '마이페이지 식전 영상에서 준비해요' && P9.b && P9.fs === '12.5px' && P9.col === 'rgb(90, 85, 76)' && P9.below && P9.bgm === 0 && !P9.hz, P9);
    ok(`${W} 1 [BGM_R2_1023] 편지를 빼 축가 바로 뒤가 부모님께 인사면 첫 줄 «경건하게» 이음말(${t12s}) 바로 뒤에 음악 줄`, t12s === 'bridge-b12-tribute-calm' && t12.fi === 1 && /넘어가며/.test(t12.prev) && t12.ftxt === G(ONE.tribute), { t12s, fi: t12.fi, prev: t12.prev, ftxt: t12.ftxt });
    ok(`${W} 1 손대지 않으면 S.bgm 이 없다`, seen.table.bgm === 'null', seen.table.bgm);
    /* 2 칩 */
    await go(pg, 'free'); const f0 = await look(pg), e0 = await eng(pg); await shot(pg, W, 'bgm-free-none');
    await pg.click('[data-fk="bgm:S5:bed"]'); await pg.waitForTimeout(300); const f1 = await look(pg), e1 = await eng(pg); await shot(pg, W, 'bgm-free-bed');
    await pg.click('[data-fk="bgm:S5:none"]'); await pg.waitForTimeout(300); const f2 = await look(pg), e2 = await eng(pg);
    ok(`${W} 2 [BGM_R4_1023] 축사 한 줄 세 상태 — 안 누름 «${NOTE.S5.unset}»(칩 안 눌린 모양) → «음악과 함께» «${NOTE.S5.bed}» · S.bgm.S5 bed · 엔진 −90 → −23 → «음악 없이» «${NOTE.S5.none}» · 지운다 · 엔진 −90 · 칸 높이 그대로`,
      f0.chips.join() === '음악 없이,음악과 함께' && f0.note === NOTE.S5.unset && e0.free === -90 && f1.chips.join() === '음악 없이,음악과 함께*' && f1.note === NOTE.S5.bed && f1.bgm === '{"S5":{"m":"bed"}}' && e1.free === -23 /* ★[DUCK20_READ_1122] */
      && f2.chips.join() === '음악 없이*,음악과 함께' && f2.note === NOTE.S5.none && f2.bgm === 'null' && e2.free === -90 && Math.abs(f0.rowH - f1.rowH) < 0.6 && Math.abs(f1.rowH - f2.rowH) < 0.6, { f0, f1, f2, e0, e1, e2 });
    ok(`${W} 2 [BGM_R5_1023] 축사 흐름 음악 줄 — 말씀(○) 바로 앞 · 안 누름 «${TALK.none}» → «음악과 함께» «${TALK.bed}» → «음악 없이» 다시 «${TALK.none}» · 한 줄 · 자리 그대로`,
      f0.fq === 1 && f0.ftxt === TALK.none && f1.fq === 1 && f1.ftxt === TALK.bed && f2.fq === 1 && f2.ftxt === TALK.none && f0.fi === f1.fi && f1.fi === f2.fi && /\bt\b/.test(f1.nextCls), { f0: [f0.ftxt, f0.fi, f0.next], f1: [f1.ftxt, f1.fi, f1.next], f2: [f2.ftxt, f2.fi] });
    await go(pg, 'letter'); const l0 = await look(pg);
    await pg.click('[data-fk="bgm:S6:bed"]'); await pg.waitForTimeout(300); const l1 = await look(pg), m1 = await eng(pg); await shot(pg, W, 'bgm-letter-bed');
    await pg.click('[data-fk="bgm:S6:none"]'); await pg.waitForTimeout(300); const l2 = await look(pg); await pg.click('[data-fk="bgm:S6:bed"]'); await pg.waitForTimeout(300);
    ok(`${W} 2 [BGM_R4_1023] 편지 한 줄 세 상태 — 안 누름 «${NOTE.S6.unset}» · «음악과 함께» «${NOTE.S6.bed}» · S.bgm.S6 bed · 엔진 사람 구간 · 마무리 −23 · 장면 판 · «음악 없이» «${NOTE.S6.none}» · 칸 높이 그대로`,
      l0.note === NOTE.S6.unset && l2.note === NOTE.S6.none && l2.chips.join() === '음악 없이*,음악과 함께' && l1.chips.join() === '음악 없이,음악과 함께*' && l1.note === NOTE.S6.bed && l1.bgm === '{"S6":{"m":"bed"}}' && m1.l0 === -23 && m1.le === -23 /* ★[DUCK20_READ_1122] */ && m1.lt === '두 분이 직접 편지 낭독 (음악이 아주 작게)' && m1.free === -90
      && Math.abs(l0.rowH - l1.rowH) < 0.6 && !l1.hz, { l0, l1, m1 });
    ok(`${W} 2 [BGM_R5_1023] 편지 흐름 음악 줄 — 낭독(○) 바로 앞 · 안 누름 · 음악 없이 «${TALK.none}» · 음악과 함께 «${TALK.bed}»`,
      l0.fq === 1 && l0.ftxt === TALK.none && l1.ftxt === TALK.bed && l2.ftxt === TALK.none && /\bt\b/.test(l1.nextCls) && /차례/.test(l1.next) && l0.fi === l1.fi, { l0: [l0.ftxt, l0.fi, l0.next], l1: [l1.ftxt, l1.next], l2: l2.ftxt });
    /* 4 요약 */
    await pg.evaluate(() => { delete S.bgm; delete S.mu; _persist(); }); await go(pg, 'free'); await go(pg, '_sum'); const z0 = await sumLook(pg); await shot(pg, W, 'bgm-sum-none', '.mk-sum .mk-bgm');
    await pg.evaluate(() => { S.bgm = { S5: { m: 'bed' }, S6: { m: 'bed' } }; _persist(); }); await go(pg, 'free'); await go(pg, '_sum'); const z1 = await sumLook(pg); await shot(pg, W, 'bgm-sum-bed', '.mk-sum .mk-bgm');
    await pg.evaluate(() => { S.bgm = { S6: { m: 'bed' } }; S.mu = { src: 'rec', k: 'r1', t: '시험 곡', hook: 30 }; _persist(); }); await go(pg, 'free'); await go(pg, '_sum'); const z2 = await sumLook(pg);
    await pg.evaluate(() => { S.bgm = { S5: { m: 'bed' } }; delete S.mu; _persist(); }); await go(pg, 'free'); await go(pg, '_sum'); const z3 = await sumLook(pg);
    await pg.evaluate(() => { delete S.bgm; delete S.on.free; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); }); await go(pg, 'letter'); await go(pg, '_sum'); const z4 = await sumLook(pg);
    await pg.evaluate(() => { delete S.on.letter; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); }); await go(pg, 'vow'); await go(pg, '_sum'); const z5 = await sumLook(pg); await shot(pg, W, 'bgm-sum-noneboth', '.mk-sum .mk-bgm');
    await pg.evaluate(() => { S.on.free = 1; S.on.letter = 1; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); });
    await pg.evaluate(() => { delete S.bgm; delete S.mu; _persist(); }); await go(pg, 'free'); await go(pg, '_sum'); await pg.click('[data-fk="bgmgo:entry"]', { timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500);
    const zGo = await pg.evaluate(() => /입장/.test((document.querySelector('#mkHead') || {}).textContent || '') && !!document.querySelector('.ls-mu'));
    const J = (z) => z.rows.join(' / ');
    ok(`${W} 4 [BGM_R1_1023 · BGM_R4_1023] 요약 — 입장 줄(안 골랐으면 «채우기» · 골랐으면 곡 이름) · 담긴 축사 · 편지마다 «축사 · 음악 없이 / 음악과 함께» 한 줄(버튼 없음) · 끝 줄 «${REST}» · 둘 다 기본 · 축사만 · 편지만 · 둘 다 함께 · 축사 없는 날 · 둘 다 없는 날 · 낱말 중간에서 안 갈림 · 남은 할 일 수 그대로(${z0.todoN} · ${z2.todoN}) · «보낼 것» 다음 · 보낼 것에 음악 줄 없음`,
      J(z0) === EN0 + ' / 축사 · 음악 없이 / 편지 · 음악 없이 / ' + REST && J(z1) === EN0 + ' / 축사 · 음악과 함께 / 편지 · 음악과 함께 / ' + REST
      && J(z3) === EN0 + ' / 축사 · 음악과 함께 / 편지 · 음악 없이 / ' + REST && J(z2) === '입장 곡 · ‹시험 곡› / 축사 · 음악 없이 / 편지 · 음악과 함께 / ' + REST
      && J(z4) === EN0 + ' / 편지 · 음악 없이 / ' + REST && J(z5) === EN0 + ' / ' + REST && [z0, z1, z4].every((z) => z.keep) && z0.vlist && z2.vlist && z0.todoN != null && z0.todoN === z2.todoN && !z1.sends.some((x) => /음악/.test(x)) && z1.order.indexOf('음악') === z1.order.indexOf('보낼 것') + 1 && !z1.hz && zGo, { z0, z1, z2, zGo });
    /* [BGM_R5_1023] 축사 · 감사 인사가 빠진 날에도 편지 흐름 음악 줄은 낭독 바로 앞 */
    await pg.evaluate(() => { delete S.on.free; delete S.on.welcome; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); }); await go(pg, 'letter'); const lx = await look(pg);
    await pg.evaluate(() => { S.on.free = 1; S.on.welcome = 1; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); });
    ok(`${W} 3 [BGM_R5_1023] 축사 · 감사 인사가 빠진 날 — 편지 흐름 음악 줄 «${TALK.none}» 그대로 낭독 바로 앞`, lx.fq === 1 && lx.ftxt === TALK.none && /\bt\b/.test(lx.nextCls), [lx.fq, lx.ftxt, lx.next]);
    /* 3 감사 인사 빼기 */
    await pg.evaluate(() => { delete S.on.welcome; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); }); await go(pg, 'vow'); const v3 = await look(pg); await go(pg, 'ring'); const r3 = await look(pg);
    await pg.evaluate(() => { S.on.welcome = 1; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); });
    ok(`${W} 3 감사 인사를 빼면 혼인 서약이 첫 줄(«이 순간부터 피아노가 아주 작게 흘러요»)을 받고 반지는 «혼인 서약부터 피아노가 조용히 이어져요»`, v3.ftxt === ONE.welcome && r3.ftxt === '혼인 서약부터 피아노가 조용히 이어져요', { v3, r3 });
    /* 6 ★[SPEECH_SONG_1115] 식중 영상(midvid) — 옛 «영상» 축사 줄을 그대로 받는다(옛 기대: 축사 칸 영상 갈래 · 그 갈래는 빌더가 읽을 때 midvid 로 옮긴다) */
    await pg.evaluate(() => { delete S.on.free; S.on.midvid = 1; S.midLen = '3'; S.bgm = { S5: { m: 'bed' } }; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); }); await go(pg, '_sum'); await go(pg, 'midvid'); const v6 = await look(pg), e6 = await eng(pg); await go(pg, '_sum'); const s6 = await sumLook(pg);
    await pg.evaluate(() => { delete S.on.midvid; S.on.free = 1; S.freeWhat = 'speech'; delete S.bgm; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); });
    ok(`${W} 6 [SPEECH_SONG_1115] 식중 영상 — 흐름 줄 «영상에 입힌 소리로 흘러요»(영상 줄 앞) · 고르기 음악 줄 · 칩 없음 · 요약에 안 센다 · 엔진 영상 동안 무음`,
      v6.ftxt === '영상에 입힌 소리로 흘러요' && !v6.row && v6.chips.length === 0 && s6.rows.join(' / ') === EN0 + ' / 편지 · 음악 없이 / ' + REST && e6.mid === -90, { v6, s6, e6 });
    /* [BGM_R5_1023] 입장 칩만 누르고 곡이 없을 때 — 요약 첫 줄이 그 칩을 따라간다(이 탭에서만 · 저장 꼴 그대로) · 칩 상태가 탭에 남아 위 4 · 6 을 흔들지 않게 맨 끝 */
    await pg.evaluate(() => { S.freeWhat = 'speech'; _persist(); });
    await pg.evaluate(() => { delete S.bgm; delete S.mu; delete S.muUp; _persist(); }); await go(pg, 'entry');
    await pg.evaluate(() => { const b = document.querySelector('[data-fk="musrc:up"]'); if (b) b.click(); }); await pg.waitForTimeout(400);
    await pg.evaluate(() => { const x = document.querySelector('.mu-guide [data-fk], .mu-gd-ok, [data-fk="muguide:ok"]'); if (x) x.click(); try { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); } catch (e) {} }); await pg.waitForTimeout(300);
    const cUp = await pg.evaluate(() => window.EntryMusic && EntryMusic.src ? EntryMusic.src() : 'none'); await go(pg, '_sum'); const zu = await sumLook(pg); await shot(pg, W, 'bgm-sum-chipup', '.mk-sum .mk-bgm');
    const sv1 = await pg.evaluate(() => JSON.stringify({ mu: S.mu || null, muUp: S.muUp || null }));
    await go(pg, 'entry'); await pg.evaluate(() => { const b = document.querySelector('[data-fk="musrc:rec"]'); if (b) b.click(); }); await pg.waitForTimeout(400);
    const cRec = await pg.evaluate(() => window.EntryMusic && EntryMusic.src ? EntryMusic.src() : 'none'); await go(pg, '_sum'); const zr = await sumLook(pg); await shot(pg, W, 'bgm-sum-chiprec', '.mk-sum .mk-bgm');
    await pg.click('[data-fk="bgmgo:entry"]', { timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500);
    const zGo2 = await pg.evaluate(() => /입장/.test((document.querySelector('#mkHead') || {}).textContent || '') && !!document.querySelector('.ls-mu'));
    await pg.evaluate(() => { S.mu = { src: 'rec', k: 'r1', t: '시험 곡', hook: 30 }; _persist(); }); await go(pg, '_sum'); const zs = await sumLook(pg);
    await pg.evaluate(() => { delete S.mu; _persist(); });
    ok(`${W} 4 [BGM_R5_1023] 요약 입장 줄 — «두 분이 고른 곡»만 누름 «${ENUP}» · «스튜디오가 고른 곡»만 누름 «${ENREC}» · 곡이 있으면 곡 이름 · 채우기는 입장 쪽 · 칩만 누른 것은 저장하지 않는다 · 남은 할 일 수 그대로`,
      cUp === 'up' && cRec === 'rec' && zu.rows[0] === ENUP && zr.rows[0] === ENREC && zs.rows[0] === '입장 곡 · ‹시험 곡›' && zGo2 && sv1 === '{"mu":null,"muUp":null}' && zu.todoN === z0.todoN && zr.todoN === z0.todoN && !zu.hz, { cUp, cRec, zu: zu.rows, zr: zr.rows, zs: zs.rows, sv1, zGo2, todo: [zu.todoN, zr.todoN, z0.todoN] });
    if (errs.length) ok(`${W} 쪽 오류 없음`, false, errs); else ok(`${W} 쪽 오류 없음`, true);
    await ctx.close();
  }
  /* 5 옛 초안 — 저장된 옛 값 · 이 기기 보관함 */
  { const { ctx, pg, errs } = await openPage(390); await walk(pg);
    await pg.evaluate(() => new Promise((ok) => { const q = indexedDB.open('me-bgm-song', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onsuccess = () => { q.result.close(); ok(); }; q.onerror = () => ok(); }));
    await pg.evaluate(() => { const d = JSON.parse(localStorage.getItem((typeof _ordKey === 'function' ? _ordKey() : 'me_order'))); d.S.bgm = { S1: { m: 'own', own: { n: '옛곡이름', a: '옛가수', d: 200 } }, S5: { m: 'bed' }, S6: { m: 'studio' }, S7: { m: 'warm' }, S10: { m: 'own' } }; localStorage.setItem((typeof _ordKey === 'function' ? _ordKey() : 'me_order'), JSON.stringify(d)); });
    const pg2 = (await openPage(390, '', ctx)).pg; await pg2.waitForTimeout(1200);
    const dbs = await pg2.evaluate(() => (indexedDB.databases ? indexedDB.databases().then((l) => l.map((x) => x.name)) : Promise.resolve(['?'])));
    await go(pg2, 'free'); const o1 = await look(pg2); await go(pg2, 'guest'); const o2 = await look(pg2); await go(pg2, '_sum'); const o3 = await sumLook(pg2);
    const body = await pg2.evaluate(() => document.body.innerText + JSON.stringify(S.bgm || null) + localStorage.getItem((typeof _ordKey === 'function' ? _ordKey() : 'me_order')));
    ok('5 옛 초안 — 불러올 때 «음악과 함께»만 남는다(S.bgm = {S5:bed}) · 축사 칩 눌린 모양 · 옛 곡 이름 · 가수가 화면 · 저장 어디에도 없다 · 요약 «축사 · 음악과 함께» · 이 기기 보관함(me-bgm-song) 지움',
      o1.bgm === '{"S5":{"m":"bed"}}' && o1.chips.join() === '음악 없이,음악과 함께*' && o2.ftxt === ONE.guest && !/옛곡이름|옛가수/.test(body) && o3.rows[1] === '축사 · 음악과 함께' && dbs.indexOf('me-bgm-song') < 0,
      { o1, o2, o3, dbs, hit: /옛곡이름/.test(body) });
    await ctx.close(); }
  /* 8 바로 열기 */
  { const { ctx, pg, errs } = await openPage(390, '?mk=letter'); await pg.waitForTimeout(1200); const L = await look(pg);
    ok('8 ?mk=letter — 로그인 없이 편지 쪽이 바로 열린다 · 음악 줄(S6) 칩 둘', /편지/.test(L.head) && L.slot === 'S6' && L.chips.length === 2 && errs.length === 0, { L, errs });
    await ctx.close(); }
  { const { ctx, pg } = await openPage(390, '?mk=table'); await pg.waitForTimeout(1200); const L = await look(pg);
    ok('8 ?mk=table — 빠져 있던 테이블 인사를 담고 그 쪽 · 흐름 음악 줄(S10)', /테이블/.test(L.head) && L.fslot === 'S10' && L.ftxt === ONE.table, L); await ctx.close(); }
  /* [BGM_JUMP_SAME 2026-10-23 실사이트 확인] 초안의 마지막 순간(S.mk.at)이 주소와 같아도 «고르기»에 머물지 않고 그 순간 쪽이 열린다 */
  { const { ctx, pg, errs } = await openPage(390, '?mk=letter'); await pg.waitForTimeout(1200);
    const at0 = await pg.evaluate(() => { try { _persist(); return JSON.parse(localStorage.getItem((typeof _ordKey === 'function' ? _ordKey() : 'me_order'))).S.mk.at; } catch (e) { return null; } });
    await pg.goto(pg.url(), { waitUntil: 'load' }); await pg.waitForTimeout(2000); const L = await look(pg);
    ok('8 at 이 같은 초안(at=letter)으로 ?mk=letter 를 다시 열어도 편지 쪽(하나씩 만들기) · 음악 줄(S6)', at0 === 'letter' && /편지/.test(L.head) && L.slot === 'S6' && errs.length === 0, { at0, L, errs });
    await ctx.close(); }
  /* 9 [BGM_R3_1023] 코스 · 조합 전부 — 음악 줄이 큐 열쇠로 자리를 찾았나(못 찾아 맨 앞으로 물러난 곳 0) · 첫 줄이 이음말이면 그 뒤 · 이음말 열쇠가 어긋나지 않았나 */
  { const { ctx, pg, errs } = await openPage(390); await walk(pg);
    const C9 = await pg.evaluate(() => { const R = RitualOpen, S0 = JSON.parse(JSON.stringify(S)), out = { n: 0, by: {}, miss: [], head: [], key: [], courses: 0 };
      /* ★[SPEECH_SONG_1115] «전부»를 축사 쪽 · 축가 쪽 둘로(축사 · 축가는 함께 담지 못한다 · 둘 다 식중 영상 담음) · 옛 «영상» 갈래 대신 식중 영상 빼기 판 */
      const base = [{ nm: '전부 · 축사', on: R.PICKABLE.filter((k) => k !== 'song'), set: {} }, { nm: '전부 · 축가', on: R.PICKABLE.filter((k) => k !== 'free'), set: {} }].concat((R.EXAMPLES || []).map((x) => ({ nm: x.nm, on: x.on, set: x.set || {} })));
      const vars = [{}, { welcomeKind: 'thanks' } /* [THANKS_SWAP_1122] 감사문 = 감사 인사 자리의 판(옛 vowKind) */, { candleWho: 'fathers' }, { candleWho: 'others' }, { _off: ['welcome'] }, { _off: ['letter'] }, { _off: ['welcome', 'letter'] }, { _off: ['candle'] }, { _off: ['toast'] }, { _off: ['table'] }, { _off: ['tribute'] },
        { guestVoice: 'couple' }, { entryVoice: 'couple' }, { _chip: ['tribute', 'none'] }, { _chip: ['letter', 'parent'] }, { _chip: ['toast', 'toast'] }, { _chip: ['toast', 'cake'] }, { _off: ['midvid'] }, { _on: ['song'], _off: ['letter'] }];
      Object.keys(R.NAR_EX || {}).forEach((k) => { const n = ((R.NAR_EX[k] || {}).lines || []).length; for (let i = 1; i <= n; i++) vars.push({ _ex: [k, i] }); });
      const ks = ['guest', 'candle', 'matjeol', 'welcome', 'vow', 'ring', 'declare', 'bless', 'free', 'midvid', 'letter', 'tribute', '_close', 'toast', 'table', 'prevideo'];   /* [SPEECH_SONG_1115] + 식중 영상 */
      try { base.forEach((b) => { out.courses++; vars.forEach((v) => {
        const T = JSON.parse(JSON.stringify(S0)); T.course = 'open'; T.on = {}; b.on.forEach((k) => { T.on[k] = 1; }); Object.keys(b.set).forEach((k) => { T[k] = JSON.parse(JSON.stringify(b.set[k])); });
        Object.keys(v).forEach((k) => { if (k[0] !== '_') T[k] = v[k]; }); (v._off || []).forEach((k) => { delete T.on[k]; }); (v._on || []).forEach((k) => { T.on[k] = 1; if (k === 'song') delete T.on.free; if (k === 'free') delete T.on.song; });   /* [SPEECH_SONG_1115] 둘 중 하나 */
        if (v._chip) { try { R.setChip(T, v._chip[0], v._chip[1]); } catch (e) {} } if (v._ex) { T.narEx = Object.assign({}, T.narEx || {}); T.narEx[v._ex[0]] = v._ex[1]; }
        S = T; const tag = b.nm + ' ' + JSON.stringify(v);
        ks.forEach((k) => { if (k !== '_close' && k !== 'guest' && k !== 'matjeol' && !R.onOf(S, k)) return; let st = []; try { st = _lSteps(ENG, [k]); } catch (e) { return; }
          const f = BgmForm.flowRow(k, st); if (!f) return; out.n++; out.by[f.by] = (out.by[f.by] || 0) + 1;
          if (!f.hit) out.miss.push(tag + ' · ' + k + ' (' + f.by + ')');
          const s0 = st[0] || {}, isBr = /^bridge-/.test(String(s0.slug || '')), looksBr = s0.lab === '다음 순서로 넘어가며' || /^이음말/.test(String(s0.slab || ''));
          if (isBr !== looksBr) out.key.push(tag + ' · ' + k + ' · ' + (s0.slug || '') + ' / ' + (s0.lab || ''));
          const brMus = isBr && /^bridge-b14-candle-name$/.test(String(s0.slug || '')) && s0.dk != null && +s0.dk > -60;   /* ★[PREVIDEO_SONG_1122] 영상 뒤 91(곡 위 −15)은 화촉 장면 첫 줄 — 음악 줄이 맨 앞 */
          if (f.by === 'top' && f.at !== (isBr && !brMus ? 1 : 0)) out.head.push(tag + ' · ' + k + ' at ' + f.at); }); }); }); }
      finally { S = S0; }
      out.miss = out.miss.slice(0, 12); out.head = out.head.slice(0, 12); out.key = out.key.slice(0, 12); return out; });
    ok(`9 [BGM_R3_1023] 코스 ${C9.courses} × 조합 전부(흐름 음악 줄 ${C9.n}곳 · ${JSON.stringify(C9.by)}) — 큐 열쇠로 자리를 못 찾아 맨 앞으로 물러난 곳 0 · 닫는 인사(목례) · 축배(위하여)를 한 번 이상 잼`,
      C9.n > 100 && C9.miss.length === 0 && (C9.by.bow || 0) > 0 && (C9.by.cheers || 0) > 0 && (C9.by.speech || 0) > 0 && (C9.by.letter || 0) > 0 /* [BGM_R5_1023] 축사 · 편지 말하는 ○ 줄 */, C9.miss);
    ok(`9 [BGM_R3_1023] 코스 · 조합 전부 — 첫 줄이 이음말이면 음악 줄은 그 바로 뒤 · 이음말 열쇠(bridge-)와 화면 · 대본 이름(«다음 순서로 넘어가며» · «이음말 · …»)이 어긋난 곳 0`,
      C9.head.length === 0 && C9.key.length === 0, { head: C9.head, key: C9.key });
    ok('9 쪽 오류 없음', errs.length === 0, errs);
    await ctx.close(); }
  /* 10 [BGM_R3_1023] 편지 «음악과 함께» 장면 = 기본 편지 장면에서 한 대목만 바꾼 글(대본이 기본 글을 고쳐 대목이 사라지면 빨강 · build-course-story 도 같은 것을 잰다) */
  { const sw = ST.LETTER_BED_SWAP, b0 = ST.LIVE['두 분이 직접 편지 낭독'], b1 = ST.LIVE['두 분이 직접 편지 낭독 (음악이 아주 작게)'];
    ok('10 [BGM_R3_1023] 편지 «음악과 함께» 장면 — 기본 장면 글에 바꿀 대목이 있다 · 음악 판 = 그 대목만 바꾼 글',
      !!(sw && b0 && b1) && String(b0.scene || '').indexOf(sw.from) > -1 && b1.scene === b0.scene.replace(sw.from, sw.to) && b1.scene.endsWith(sw.to), { sw, b0: b0 && b0.scene, b1: b1 && b1.scene }); }
} finally { await br.close(); srv.close(); }
console.log(fail ? `bgm-form: FAIL ${fail}` : 'bgm-form: ok');
process.exit(fail ? 1 : 0);
