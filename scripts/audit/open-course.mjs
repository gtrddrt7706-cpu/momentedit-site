// [OPEN_COURSE 2026-09-25] 「우리 예식 짓기」(순간 먼저) — 설계 명세 1 의 받아들일 기준을 기계로 잰다.
//
//   node scripts/audit/open-course.mjs          # 정적(게이트가 매번 · 브라우저 없음)
//   node scripts/audit/open-course.mjs --live   # 실브라우저(390 · 1280) — 고르기 화면을 실제로 누른다
//
// ★숫자는 명세 원문(docs/handoff/설계명세1_식순고르기_0925.md 5장 · 9장)을 **그대로** 적는다 —
//   원천(ritual-open.js)에서 다시 계산해 비교하면 «원천이 틀려도 초록»이 된다. 명세가 기준이다.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const P = (f) => path.join(ROOT, f);
const O = require(P('assets/ritual-open.js'));
const D = require(P('assets/ritual-data.js'));
const C = require(P('assets/ritual-cue.js'));
let bad = 0;
const ok = (name, cond, note = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (note ? '  ' + note : '')); if (!cond) bad++; };
process.on('exit', (code) => { if (bad && code === 0) process.exitCode = 1; });

/* ── 1. 순서 · 코스 ── */
ok('COURSES.open.seq = ritual-open.js ORDER (v4 · guest 포함)', JSON.stringify(D.COURSES.open.seq) === JSON.stringify(O.ORDER), D.COURSES.open.seq.join(','));
ok('v4 순서(명세 0장) + 닫는 인사 뒤 테이블 인사 [TABLE_GREET_1008] · 덕담은 선언 바로 뒤 [BLESS_AFTER_DECLARE] · 마음의 순간 = 덕담 → 축사 → 축가 → 식중 영상 → 편지 → 인사 [HEART_ORDER_1012 · SPEECH_SONG_1115]', O.ORDER.filter((k) => k !== 'guest').join(',') === 'prevideo,candle,entry,matjeol,welcome,vow,ring,declare,bless,free,song,midvid,letter,tribute,cake,toast,table'   /* ★[SPEECH_SONG_1115] 식중 영상 = 따로 넣고 빼는 순간(축가 뒤 · 편지 앞) · 옛 기대 free,song,letter */ && O.AFTER_CLOSE.table === 1 && O.bodySeq({ on: { vow: 1, table: 1 } }).join(',') === 'entry,matjeol,vow,table,_close');   /* [END_FLOW_1030] 테이블 인사는 닫는 인사 앞 */   // [CAKE_TOAST_SPLIT] · [MATJEOL_SPLIT_1013] 맞절은 입장 바로 뒤 늘
ok('옛 코스 여섯은 지우지 않고 숨긴다(Q1 ①)', ['damback', 'gamdong', 'family', 'minimal', 'festive', 'record'].every((k) => D.COURSES[k] && D.COURSES[k].hidden));
ok('새 코스도 옛 카드 목록엔 없다(hidden)', D.COURSES.open.hidden === true && D.COURSES.open.open === true);

/* ── 2. 시간 — [DAY_60 · RANGE_40 · EX_BRIEF 2026-09-26] 스냅 60 · 합 40 · 넷째 예시 «간결» · «약속» 인사 말 없이(코워크 회신 9/26 2-3 · 2-6 표) ── */
/* ★[CLOSE_BOW 2026-09-26 코워크 회신5 4-2] 닫는 인사(108 · 목례 · 박수)가 들어가 본식이 +16~19초 · 사진과 인사가 그만큼 준다(합 50 그대로) */
// [WINE_POUR_OFF 2026-09-27 사장님] 와인 붓기(두 와인을 한 잔에 · 기본)를 걷어 축배가 약 30초 짧아졌다 — 옛 12~17 · 14~20 · 17~24 / 23~28 · 20~26 · 16~23
/* ★[TABLE_GREET_1008 2026-10-08 사장님] «기록» 예시에 테이블 인사(6테이블 × 1분 30초 = 9분)가 들어가 11~16 → 20~25 · 단체 사진 24~29 → 15~20 */
/* ★[TABLE_APART 2026-10-08 사장님 «테이블 인사는 본식 이후니까 사진과도 따로 본식과도 따로»] 본식에서 테이블 인사(9분)를 뗐다 — 기록 20~25 → 본식 11~16 · 테이블 인사 9 · 단체 사진 15~20(셋 합 40) */
/* ★[MATJEOL_1011 2026-10-11 사장님 «입장 끝에 늘 넣기»] 입장 끝 맞절 15초가 모든 예식에 들어가 본식이 15초 길다 — 옛 기록 11~16 / 15~20 · 약속 13~19 / 21~27(구현 뒤 게이트 값 · 예시 숫자는 2단계에서 다시 짠다) */
/* ★[DECLARE_BY_PERSON 2026-10-12 사장님] 선언 시간이 «누가 읽든 하나»(여는 말 · 맺는 말 12 · 낭독 15 · 건네기 8 · 여유 20)가 돼 예시가 몇 초씩 움직였다(구현 뒤 게이트 값) — 옛 가족 16~23 / 17~24 */
/* ★★[EX_STD_1012 2026-10-12 사장님 «정석 · 기록 · 가족 · 간결 (추천)»] 예시 넷을 같은 뼈대(화촉 · 서약 · 선언 · 부모님께 인사 · 축배 · 식전 영상) + 성격 한두 개로 다시 짰다 —
   반지 · 케이크 · 편지가 빠지고 정석 · 가족에 축가 · 간결에 화촉 · 인사(말 없이). 옛 기록 12~16 / 15~19 · 약속 14~20 / 20~26 · 가족 17~23 / 17~23 · 간결 8~12 / 28~32 */
const WANT = { standard: ['약 14~18분', '약 22~26분'] /* ★[SPEECH_SONG_1115 2026-11-15 대표님] 정석 = 축가만 — 축사 3분 몫(14 + 160 + 26 + 10초)이 빠졌다 · 축사를 다시 넣으면 옛 값과 한 초도 같다 · 옛 17~22 / 18~23 */ /* ★[WALK_HALF_1106] 입장 걸음 25 → 12.5초 · 옛 18~22 / 18~22 */ /* [EST_TRUE_1031] 옛 17~22 / 18~23 */ /* [COURSE_ONE_PROMISE_1030 검토 169] 선언 뺌 · 옛 18~23 / 17~22 */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 17~22 / 18~23 · [TOAST_LAST_1013] 축배를 뺌 · 옛 18~23 / 17~22 · [SPEECH_TILE_1012] + 축사 3분 · 옛 15~19 / 21~25 */, record: ['약 10~14분', '약 17~21분'] /* ★[TOAST_EST60_1106] 축배 말 없는 시간 20 → 60 · 옛 9~13 / 18~22 */ /* [WALK_HALF_1106] 옛 10~13 / 18~21 */ /* [EST_TRUE_1031] 옛 9~13 / 18~22 */ /* [COURSE_ONE_PROMISE_1030 검토 169] 선언 뺌 · 옛 10~14 / 17~21 */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 9~13 / 18~22 · ★[MATJEOL_4_1014] 맞절 4판 ② 여는 말 3 → 15초 · 옛 9~12 / 19~22 */, family: ['약 16~20분', '약 20~24분'] /* [COURSE_ONE_PROMISE_1030 검토 169] 서약 뺌 · 옛 18~23 / 17~22 */ /* ★[BASE_SWAP_1023 검토 156] 화촉 · 맞절 기본이 짧아져(−30초) · 153 판 18~24 / 16~22 */ /* ★[REVIEW29_1023 검토 153] 맞절 · 감사 인사 · 서약 여는 말이 자료 글로 길어져(+9초) · 옛 18~23 / 17~22 */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 17~22 / 18~23 · [TOAST_LAST_1013] 옛 17~23 / 17~23 */, brief: ['약 7~10분', '약 30~33분'] /* [WALK_HALF_1106] 옛 8~10 / 30~32 */ /* [EST_TRUE_1031] 옛 7~10 / 30~33 */ /* [COURSE_ONE_PROMISE_1030 검토 169] 선언 뺌 · 옛 ['약 8~11분', '약 29~32분'] */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 7~10 / 30~33 · [TOAST_LAST_1013] 옛 8~12 / 28~32 */ };   // [EX_ENTRY_FEEL_1012] 입장 멘트 짝(정석 담백 · 기록 힘차 · 간결 격식) — 옛 정석 14~19 / 21~26 · 기록 9~13 / 18~22
{ const T = O.applyExample({}, 'record'), s = O.span(T); ok('[TABLE_APART] ‹기록› 테이블 인사 약 9분 · 본식 + 테이블 인사 + 단체 사진 = 40(위 · 아래 끝 둘 다) · 한 줄 글', s.table === '약 9분' && s.tm === 9 && s.a + s.tm + s.pb === O.DAYMIN && s.b + s.tm + s.pa === O.DAYMIN && O.spanText(T) === '본식 약 10~14분 · 테이블 인사 약 9분 · 단체 사진 약 17~21분' /* ★[TOAST_EST60_1106] 축배 +40초 · 옛 9~13 · 18~22 */ /* [WALK_HALF_1106] 입장 걸음 −12.5초 · 옛 10~13 · 18~21 */ /* [EST_TRUE_1031] 부모님께 인사 동작 +15초 · 옛 9~13 · 18~22 */ /* [COURSE_ONE_PROMISE_1030 검토 169] 선언 뺌 · 옛 10~14 · 17~21 */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 9~13 · 18~22 · ★[MATJEOL_4_1014] 옛 9~12 · 19~22 · [MATJEOL_1011] 옛 11~16 · 15~20 · [EX_STD_1012] 옛 12~16 · 15~19 · [EX_ENTRY_FEEL_1012] 옛 9~13 · 18~22(입장 담백 23초 → 힘차 12초) */, O.spanText(T)); }
{ const T = O.applyExample({}, 'standard'), s = O.span(T); ok('[TABLE_APART] 테이블 인사를 안 담으면 가운데가 없다(종전 두 칸 그대로)', !s.tm && s.table === '' && O.spanText(T) === '본식 ' + s.body + ' · 단체 사진 ' + s.photo, O.spanText(T)); }
{ const sg = O.flowSegs(O.applyExample({}, 'record')), t = sg.filter((x) => x.after); const big = O.flowSVG(sg, 600, {}), mini = O.flowSVG(sg, 200, { mini: true }); ok('[TABLE_APART · FLOW_MOOD] 곡선 — 테이블 인사만 «본식 뒤»(after) · 잔잔(3) · 꼬리는 옅은 금 점선 · 큰 곡선에만 이름(명조) · 입장 · 닫는 인사 빈 진주 · 축 없음', t.length === 1 && t[0].k === 'table' && t[0].lv === 3 && /flow-after-line[^>]*stroke="#B89A75"[^>]*stroke-dasharray/.test(big) && /class="flow-name"[^>]*>테이블 인사</.test(big) && (big.match(/class="flow-mark"/g) || []).length === 2 && !/<line/.test(big) && /flow-after-line/.test(mini) && !/flow-name|flow-mark/.test(mini)); }
{ const S = O.applyExample({}, 'family'), V = Object.assign(O.applyExample({}, 'family'), { peak: 'vow' });   /* [COURSE_ONE_PROMISE_1030 검토 169] 선언이 있는 코스(가족)로 잰다 · 서약만인 코스는 서약이 정점(아래) */
  ok('[PEAK_PICK_OFF] 가장 벅찬 순간 고르기는 걷었다(사장님 «그래프만 바뀌는 거면 의미가 없지») — 저장된 초안에 고른 값이 남아 있어도 꼭대기는 저절로(선언) · 고르는 함수 없음', O.peakOf(S) === 'declare' && O.peakOf(V) === 'declare' && O.level('vow', V) === 4 && O.level('declare', V) === 5 && O.peakPick === undefined && O.peakCands === undefined, JSON.stringify({ v: O.peakOf(V), lv: O.level('vow', V) })); }
for (const k in WANT) { const s = O.span(O.applyExample({}, k)); ok(`예시 ‹${O.exampleOf(k).nm}› 본식 ${WANT[k][0]} · 사진과 인사 ${WANT[k][1]}`, s.body === WANT[k][0] && s.photo === WANT[k][1], `${s.body} / ${s.photo}`); }
// 4-9 초 단위 — 기록 11:49~16:49 · 약속 14:25~20:39 · 전부 17:47~24:59 (CLOSE_BOW 뒤 · 옛 11:33~16:31 · 14:09~20:21 · 17:31~24:41)
const mmss = (x) => { const r = Math.round(x); return Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'); };   // [REVIEW31_1023] 59.6초가 «:60»으로 찍히던 것 — 반올림을 먼저
const SEC = { standard: '14:06~17:51' /* ★[SPEECH_SONG_1115] 축사 3분 빠짐 · 옛 17:26~22:01 */ /* [WALK_HALF_1106] 입장 걸음 −12.5초 · 옛 17:38~22:13 */ /* [EST_TRUE_1031] 인사 +15 · 축사 +14 · 옛 17:09~21:44 */ /* [COURSE_ONE_PROMISE_1030 검토 169] 옛 17:44~22:43 */ /* [BASE_SWAP_1023] −30초 · 153 판 18:14~23:13 */ /* ★[REVIEW29_1023 검토 153] +9초 · 옛 18:05~23:04 */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 16:59~21:54 · ★[B2_TIME_1014] 화촉 +12.5 · 입장 받는 말 +4.5 · 부모님께 인사 −18(지금 소리로 다시 잼) · 옛 17:00~21:55 · ★[MATJEOL_4_1014] 맞절 +12 · 입장 A −9(ENTRY_TIME_1014) · 옛 16:57~21:52 ·  [TOAST_LAST_1013] 축배(42 ~ 82초)를 뺌 · 옛 17:39~23:14 · [SPEECH_TILE_1012] + 축사 3분 · 옛 14:33~19:18 */, record: '19:07~22:37' /* [TOAST_EST60_1106] 옛 18:27~21:57 */ /* [WALK_HALF_1106] 옛 18:39~22:09 */ /* [EST_TRUE_1031] 옛 18:24~21:54 */ /* [COURSE_ONE_PROMISE_1030 검토 169] 옛 18:59~22:53 */ /* [BASE_SWAP_1023] 153 판 19:29~23:23 */ /* [REVIEW29_1023] 옛 19:20~23:14 */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 17:44~21:34 · ★[MATJEOL_4_1014] 옛 17:37~21:27 ·  [EX_ENTRY_FEEL_1012] 옛 14:26~19:11 · 17:48~21:38 · 8:02~11:46(입장 격식 16 → 담백 23 · 담백 23 → 힘차 12 · 담백 23 → 격식 16) · [TABLE_GREET_1008] 테이블 인사 9분 + 여는 말 7초 · 옛 11:18~16:08 · [MATJEOL_1011] 맞절 +15초 · 옛 20:25~25:15 · [DECLARE_BY_PERSON] 박수 판 → 사람 낭독 · 옛 20:40~25:30 · [EX_STD_1012] 반지 · 케이크가 빠져 옛 20:30~25:28 */, family: '15:43~20:15' /* [WALK_HALF_1106] 옛 15:56~20:28 */ /* [EST_TRUE_1031] 옛 15:41~20:13 */ /* [COURSE_ONE_PROMISE_1030 검토 169] 옛 17:53~23:00 */ /* [REVIEW31_1023 검토 157] 입장 E −3.9초 · 156 판 17:57~23:04 · 153 판 18:27~23:34 */ /* [REVIEW29_1023] 옛 18:18~23:25 */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 16:57~22:01 · ★[MATJEOL_4_1014] 옛 16:46~21:50 ·  [TOAST_LAST_1013] 옛 17:28~23:12 */, brief: '7:23~10:03' /* [WALK_HALF_1106] 옛 7:35~10:15 */ /* [EST_TRUE_1031] 옛 7:20~10:00 */ /* [COURSE_ONE_PROMISE_1030 검토 169] 옛 7:55~10:59 */ /* [BASE_SWAP_1023] 153 판 8:25~11:29 */ /* [REVIEW29_1023] 옛 8:17~11:21 */ /* [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤 · 옛 7:16~10:19 · ★[MATJEOL_4_1014] 맞절 +12 · 입장 C −4 · 옛 7:13~10:17 ·  [TOAST_LAST_1013] 옛 7:55~11:39 · [EX_STD_1012] 옛 8:19~11:58(반지 · 케이크) */ };   // [DECLARE_BY_PERSON] 옛 13:39~19:34 · 8:08~11:59   // [MATJEOL_1011] 옛 13:24~19:19 · 7:53~11:44   // [WINE_POUR_OFF] 옛 11:49~16:49 · 13:55~20:00 · 8:24~12:25
for (const k in SEC) { const b = O.bodySec(O.applyExample({}, k)); ok(`예시 ‹${O.exampleOf(k).nm}› ${SEC[k]}`, mmss(b[0]) + '~' + mmss(b[1]) === SEC[k], mmss(b[0]) + '~' + mmss(b[1])); }
ok('예시 넷 알림 없음 · 축사(free 칸)는 어느 예시에도 없다([SPEECH_SONG_1115] 정석 = 축가만 · 옛 기대 «축사는 정석에만») · 갈래 기본은 축사([SPEECH_TILE_1012])', O.EXAMPLES.every((e) => e.on.indexOf('free') < 0 && e.on.indexOf('midvid') < 0 && !O.noticeOf(O.applyExample({}, e.k)) && O.noticeList(O.applyExample({}, e.k)).length === 0) && O.applyExample({}, 'standard').freeWhat === 'speech');
{ /* ★[SPEECH_SONG_1115] 정석의 새 값 = 옛 정석(축사 3분 담긴 판)에서 축사 몫만 뺀 값 — 시간 셈 자체는 바뀌지 않았다 */
  const st = O.applyExample({}, 'standard'), old = JSON.parse(JSON.stringify(st)); old.on.free = 1; old.freeWhat = 'speech'; old.freeLen = '3';
  ok('[SPEECH_SONG_1115] 정석 시간 = 옛 정석(축사 3분) − 축사 몫 · 옛 판을 되살리면 옛 값 17:26~22:01 그대로', mmss(O.bodySec(old)[0]) + '~' + mmss(O.bodySec(old)[1]) === '17:26~22:01' && O.span(old).body === '약 17~22분', mmss(O.bodySec(old)[0]) + '~' + mmss(O.bodySec(old)[1])); }
/* [TRIB_ONE_SAY 2026-10-06] 말의 길이 하나(말로 인사 = long) · 옛 one 도 long 으로 */
ok('[TRIB_ONE_SAY] 말로 인사 + 편지 부모님께 → 인사 판 이름 «서로의 부모님께 말로 인사» · 칩은 말로 인사 · 말 없이 둘', (() => { const S = O.applyExample({}, 'family'); S.on.letter = 1; O.setChip(S, 'tribute', 'long'); O.setChip(S, 'letter', 'parent'); return O.chipLabel('tribute', S) === '서로의 부모님께 말로 인사' && O.CHIPS.tribute.map((c) => c[1]).join('|') === '말로 인사|말없이' && O.chipOf('tribute', { tributeSay: 'one' }) === 'long'; })());
ok('[EX_BRIEF] 넷째 예시는 «간결» · «전부»(all)는 거뒀다', O.EXAMPLES[3].k === 'brief' && O.EXAMPLES[3].nm === '간결' && !O.exampleOf('all') && O.originOf({ on: { vow: 1 }, pickFrom: 'all' }) === '직접 고르셨어요.');
/* ★★[EX_STD_1012 2026-10-12 사장님 «정석 · 기록 · 가족 · 간결 (추천)»] 같은 뼈대 + 성격 한두 개 · 반지 · 케이크 · 편지는 예시에 없다(+ 로 담기) · 약속은 걷었다 · 테이블 인사는 기록에만 */
{ const SPINE = ['prevideo', 'candle', 'tribute'] /* [COURSE_ONE_PROMISE_1030 검토 169] 서약 · 선언은 하나만(아래) */ /* [TOAST_LAST_1013] 축배는 뼈대에서 내려 기록에만 */, X = (k) => O.exampleOf(k).on.join(',');
  ok('[EX_STD_1012] 예시 넷 = 정석 · 기록 · 가족 · 간결(이 차례) · 약속(promise)은 걷었다 — 옛 초안은 «직접 고르셨어요.»', O.EXAMPLES.map((e) => e.k + ':' + e.nm).join(',') === 'standard:정석,record:기록,family:가족,brief:간결' && !O.exampleOf('promise') && O.originOf({ on: { vow: 1, letter: 1 }, pickFrom: 'promise' }) === '직접 고르셨어요.');
  ok('[EX_STD_1012] 넷 모두 뼈대(식전 영상 · 화촉 · 서약 또는 선언 하나 · 부모님께 인사)를 담고 · 반지 · 케이크 · 편지는 어디에도 없다 · 축사는 어디에도 없다([SPEECH_SONG_1115] 옛 기대 «정석에만») · 축사 · 축가를 함께 담은 예시 0 · 축배는 기록에만([TOAST_LAST_1013])', O.EXAMPLES.every((e) => SPINE.every((k) => e.on.indexOf(k) > -1) && ((e.on.indexOf('vow') > -1) !== (e.on.indexOf('declare') > -1)) && ['ring', 'cake', 'letter', 'midvid'].every((k) => e.on.indexOf(k) < 0) && !(e.on.indexOf('free') > -1 && e.on.indexOf('song') > -1)) && O.EXAMPLES.filter((e) => e.on.indexOf('free') > -1).length === 0 && O.EXAMPLES.filter((e) => e.on.indexOf('toast') > -1).map((e) => e.k).join(',') === 'record');
  ok('[EX_STD_1012 · SPEECH_SONG_1115] 성격 — 정석 + 첫인사 · 축가(옛 축사 · 축가) / 기록 + 첫인사 · 테이블 인사 / 가족 + 첫인사 · 덕담 · 축가 / 간결 뼈대만(ORDER 차례)', X('standard') === 'prevideo,candle,welcome,vow,song,tribute' && X('record') === 'prevideo,candle,welcome,vow,tribute,toast,table' && X('family') === 'prevideo,candle,welcome,declare,bless,song,tribute' && X('brief') === 'prevideo,candle,vow,tribute' && ['standard', 'record', 'brief'].every((k) => O.peakOf(O.applyExample({}, k)) === 'vow') && O.peakOf(O.applyExample({}, 'family')) === 'declare', O.EXAMPLES.map((e) => e.k + '=' + e.on.join('/')).join(' '));
  ok('[EX_STD_1012] 테이블 인사는 기록에만 · 축가는 정석 · 가족 · 인사 말 — 정석 · 가족 말로 / 기록 · 간결 말 없이', O.EXAMPLES.filter((e) => e.on.indexOf('table') > -1).map((e) => e.k).join(',') === 'record' && O.EXAMPLES.filter((e) => e.on.indexOf('song') > -1).map((e) => e.k).join(',') === 'standard,family' && O.EXAMPLES.map((e) => O.chipOf('tribute', O.applyExample({}, e.k))).join(',') === 'long,none,long,none');
  /* 테이블 인사 9분 + 축가면 늦어진 날 단체 사진이 기준(SHORT_MIN 16) 아래 — 그래서 기록에 축가를 넣지 않았다(5테이블까지는 괜찮다) */
  const R5 = O.applyExample({ tableN: 5 }, 'record'), R4 = O.applyExample({ tableN: 4 }, 'record');   /* ★[TOAST_EST60_1106] 축배 +40초로 다시 5테이블부터 · 옛(WALK_HALF 뒤) «6테이블 알림 · 5테이블 없음» */   /* ★[WALK_HALF_1106] 입장 걸음 −12.5초로 6테이블부터 · 옛 «5테이블 알림 · 4테이블 없음» */   /* [EST_TRUE_1031] 인사 +15초로 5테이블부터 · 옛 «6테이블 알림 · 5테이블 없음» */ R5.on.song = 1; R4.on.song = 1;   /* [COURSE_ONE_PROMISE_1030 검토 169] 선언을 빼 1분쯤 줄어 6테이블부터 · 옛 «5테이블 알림 · 4테이블 없음» */   /* [SOURCE_FIRST_1016] 본식 +1분쯤 — 옛 «6테이블 알림 · 5테이블 없음» */
  ok('[EX_STD_1012] 기록 + 축가 — 5테이블이면 알림 ④(단체 사진 기준 아래) · 4테이블이면 없음([TOAST_EST60_1106] · [WALK_HALF_1106] 옛 6 · 5)', O.span(R5).pa < O.SHORT_MIN && O.span(R4).pa >= O.SHORT_MIN, JSON.stringify([O.span(R5).photo, O.span(R4).photo])); }
  /* [EX_ENTRY_FEEL_1012 2026-10-12 사장님 «느낌에 맞춰 넷 다 (추천)»] 예시가 누르는 입장 멘트 칩 = 예시 느낌 — 정석은 빌더 기본값(order-preview S.entry)과 같다 */
  ok('[EX_ENTRY_FEEL_1012] 입장 멘트 짝 — 정석 담백하게(빌더 기본값) · 기록 힘차게 · 가족 다정하게 · 간결 격식 있게(간결엔 첫인사가 없어 입장에서 하객께 감사)', O.EXAMPLES.map((e) => e.k + ':' + e.set.entry).join(',') === 'standard:A,record:B,family:E,brief:C' && O.applyExample({}, 'brief').entry === 'C' && /var S=\{course:'open',[^\n]*?entry:'A'/.test(fs.readFileSync(P('order-preview.html'), 'utf8')) && (() => { const cs = C.build(O.applyExample({ course: 'open' }, 'brief'), { mode: 'console' }).cues, ei = cs.findIndex((c) => c.k === 'entry'); return ei > 0 && cs.slice(0, ei).some((c) => /감사/.test(c.text || '')); })() && !/귀한 걸음/.test(D.ENTRY.C.nar) && O.EXAMPLES.find((e) => e.k === 'brief').on.indexOf('welcome') < 0, O.EXAMPLES.map((e) => e.k + ':' + e.set.entry).join(','));   /* ★[ENTRY_C_THANKS_MOVED_1014] «간결»(첫인사 없음)의 하객 감사는 입장 멘트가 아니라 입장 앞 줄이 한다 — 원고 2판 «귀한 걸음»은 상투어(GUEST_EX_RS) · 감사는 하객 맞이(01)와 개식 선언(라운드 1 결정)이 맡는다 · 입장 앞 어딘가에 «감사»가 있어야 초록 */
const E = O.span({ on: {} });
ok('빈 채 시작: 본식 약 2~3분 · 단체 사진 약 37~38분([WALK_HALF_1106] 입장 걸음 −12.5초 · 옛 3 / 37 · [BASE_SWAP_1023] 맞절 기본 «격식 있게» 22초 · 옛 3~4 / 36~37)', E.body === '약 2~3분' && E.photo === '약 37~38분', `${E.body} / ${E.photo}`);   // [SOURCE_FIRST_1016] 자료 글 그대로라 줄이 길어져 본식 +1분쯤(맞절 여는 말 자료 EE) · 옛 2~3 / 37~38
ok('빈 채 시작: 알림 없음', O.noticeOf({ on: {} }) === '');
// 전 조합 — 넉넉 합(준비한 순서 3분 판까지)
/* ★[SPEECH_SONG_1115] 축사 · 축가는 함께 켜지지 않는다(그 조합은 빼고 센다) · 식중 영상(midvid 3분)은 PICKABLE 로 들어온다 · 축사 칸 갈래에서 영상(video)은 걷었다(옛 기대: free 영상 · 축사 둘 다 · 축사 + 축가 함께) */
let mx = 0, mxS = null; const V = { declare: ['solemn', 'warm', 'clap', 'family'], tribute: ['one', 'long', 'none'], letter: ['each', 'parent'], toast: ['both', 'toast', 'cake'], wine: ['mix', 'family', 'none'], free: ['speech'] };
const iF = O.PICKABLE.indexOf('free'), iS = O.PICKABLE.indexOf('song');
for (let m = 0; m < (1 << O.PICKABLE.length); m++) {
  if ((m >> iF & 1) && (m >> iS & 1)) continue;
  const on = {}; O.PICKABLE.forEach((k, i) => { if (m >> i & 1) on[k] = 1; });
  for (const d of V.declare) for (const t of V.tribute) for (const l of V.letter) for (const w of V.toast) for (const wi of V.wine) for (const f of V.free) {
    const S = { on, entry: 'A' }; O.setChip(S, 'declare', d); O.setChip(S, 'tribute', t); O.setChip(S, 'letter', l); O.setChip(S, 'toast', w); O.setChip(S, 'wine', wi); O.setChip(S, 'free', f);
    const b = O.bodySec(S)[1]; if (b > mx) { mx = b; mxS = S; }   // [PHOTO_FLOOR0] 가장 무거운 판을 쥐고 아래에서 단체 사진 표시를 잰다
  }
}
ok('전 조합 넉넉 합 ≤ 45분(가장 무거운 판 + 축가 + 식중 영상 3분 + 테이블 인사 9분 [TABLE_GREET_1008 · SPEECH_SONG_1115])', mx / 60 <= 45, (mx / 60).toFixed(1) + '분');
/* ★[PHOTO_FLOOR0 · TABLE_MAX6 2026-10-08] 본식이 40분을 넘는 판 — 단체 사진 분이 0 아래로 안 보인다 · 위 값까지 0이면 «시간이 모자라요» · 부족 알림도 같은 말 · 테이블 수 상한은 좌석과 같은 6 */
{
  const heavy = Object.assign({}, mxS, { freeLen: '10', tableN: 99 }); O.setChip(heavy, 'free', 'speech');
  const sp = O.span(heavy), none = { a: 60, b: 70 };
  ok('[PHOTO_FLOOR0] 가장 무거운 판 + 축사 10분 + 테이블 인사 — 단체 사진 분이 0 아래로 안 보인다', sp.pa >= 0 && sp.pb >= 0 && !/-/.test(sp.photo), sp.body + ' / ' + sp.photo);
  ok('[PHOTO_FLOOR0] 부족 알림 — 0분이면 «약 0분으로 줄어요»가 아니라 «시간이 모자라요»', /시간이 모자라요/.test(O.NOTICE.short(0)) && !/약 0분/.test(O.NOTICE.short(0)) && /약 8분으로 줄어요/.test(O.NOTICE.short(8)));
  ok('[TABLE_MAX6] 테이블 수 상한 6(좌석 배치도와 같다) · 모르면 6', O.tableN({ tableN: 99 }) === 6 && O.tableN({}) === 6 && O.tableN({ tableN: 3 }) === 3, String(O.tableN({ tableN: 99 })));
  void none;
}
ok('고객 범위(RANGE) 합 = 40 · 예시 넷이 그 안', O.RANGE.body[0] + O.RANGE.photo[1] === O.DAYMIN && O.RANGE.body[1] + O.RANGE.photo[0] === O.DAYMIN
  && Object.keys(WANT).every((k) => { const s = O.bodySec(O.applyExample({}, k)); return s[0] / 60 >= O.RANGE.body[0] - 4 && Math.round(s[1] / 60) <= O.RANGE.body[1]; }));   /* [TABLE_GREET_1008] 고객이 보는 값(span · 분으로 둥글림)으로 잰다 — 기록 넉넉 합 25.2분 = 화면 «약 20~25분» */
ok('40 = DAY(140 − 준비 − 스냅 − 배웅) · 스냅 60 [DAY_60]', O.DAYMIN === 40 && O.DAYMIN === D.DAY.total - D.DAY.ready - D.DAY.snap - D.DAY.farewell && D.DAY.snap === 60);

ok('모든 순간에 칸 글이 있다(tileOf 빈 값 0) [TILE_SWALLOW]', Object.keys(O.CARDS).every((k) => O.tileOf(k, {}).length > 0), Object.keys(O.CARDS).filter((k) => !O.tileOf(k, {})).join(','));
/* ── 3. 알림 넷 — 조건 그대로(명세 3-6 · 둘째 판 4-1 · 4-7) ── */
ok('① 앞쪽 사슬(서약 · 덕담 · 인사 · 덕담은 선언 뒤라 서약 다음) → 알림 ①', O.noticeOf({ on: { bless: 1, vow: 1, toast: 1 }, tributeSay: 'one' }) === '' && O.noticeOf({ on: { bless: 1, vow: 1, tribute: 1, toast: 1 } }) === O.NOTICE.heavy);
{ const _bs = { on: { declare: 1, bless: 1, tribute: 1, letter: 1, toast: 1 } }, _n = O.noticeFull(_bs);   /* [BLESS_AFTER_DECLARE 2026-10-12] 반지 · 선언은 덕담 앞이라 이 사슬을 못 푼다 */
  ok('① 덕담으로 시작해 인사로 끝나는 사슬(덕담 · 편지 · 인사)은 뒤쪽 문구 · 단추 «인사를 말 없이로» — «반지나 선언»이 아니다 [BLESS_AFTER_DECLARE · HEART_ORDER_1012]', O.noticeOf(_bs) === O.NOTICE.heavyBack && !!_n && _n.acts.map((a) => a[0]).join('|') === '인사를 «말없이»로', _n && _n.msg); }
{ /* ★[HEART_ORDER_1012 2026-10-12] 인사가 마음의 순간 끝 — 사슬에 인사가 있으면 «말 없이», 없으면(덕담 → 축사 → 편지) 그 사이 빈 자리는 축가 하나 */
  const mid = { on: { declare: 1, bless: 1, free: 1, letter: 1, toast: 1 }, freeWhat: 'speech', freeLen: '1' }, nm = O.noticeFull(mid);
  ok('① 인사 없는 사슬(덕담 · 축사 · 편지) → «축가를 담으면» · 단추 «축가 담기» [HEART_ORDER_1012]', O.noticeOf(mid) === O.NOTICE.heavyMid && !!nm && nm.acts.map((a) => a[0]).join('|') === '축가 담기' && /^부모님 덕담 → 축사 → 편지 낭독 · /.test(nm.msg) /* [SPEECH_TILE_1012] 옛 이름 «준비한 순서» */, nm && nm.msg);
  ok('① 축가를 담으면 그 사슬은 풀린다(축가가 축사와 편지 사이) [HEART_ORDER_1012]', O.noticeOf(Object.assign({}, mid, { on: Object.assign({}, mid.on, { song: 1 }) })) !== O.NOTICE.heavyMid);
  const four = { on: { declare: 1, bless: 1, free: 1, letter: 1, tribute: 1, toast: 1 }, freeWhat: 'speech', freeLen: '1' }, n4 = O.noticeFull(four);
  ok('① 넷 이어진 사슬(덕담 · 축사 · 편지 · 인사) — 이름 셋은 인사까지(«인사를 말 없이로»를 말하니까) [HEART_ORDER_1012]', O.noticeOf(four) === O.NOTICE.heavyBack && !!n4 && /^축사 → 편지 낭독 → 부모님께 인사 · /.test(n4.msg) /* [SPEECH_TILE_1012] */, n4 && n4.msg);
  ok('[HEART_ORDER_1012] 까닭 — 인사 · 준비한 순서는 이웃을 담았을 때만 그 말을(WHY_NEIGHBOR)', O.whyOf('tribute', { on: { tribute: 1 } }) !== O.CARDS.tribute.why && O.whyOf('tribute', { on: { tribute: 1, letter: 1 } }) === O.CARDS.tribute.why
    && O.whyOf('free', { on: { free: 1 } }) !== O.CARDS.free.why && O.whyOf('free', { on: { free: 1, song: 1 } }) === O.CARDS.free.why && !/편지 앞|선언 다음/.test(O.CARDS.free.why + O.CARDS.tribute.why));
  ok('[HEART_ORDER_1012 · ACTS_SHIFT_1013] 막 — 여는 순간 = 영상 · 화촉 · 입장 · 맞절 / 약속의 순간 = 감사 인사 · 서약 · 반지 · 선언 / 마음의 순간 = 덕담 · 축사(free · [SPEECH_TILE_1012]) · 축가 · 식중 영상 · 편지(엔진 칸 다섯 · 빌더 ① 은 축사 · 축가를 한 카드로 넷 [SPEECH_SONG_1115] · 옛 기대 bless,free,song,letter) / 닫는 막 첫 칸 = 부모님께 인사(막을 이으면 ORDER 와 같다)', (O.SECTIONS.find((x) => x.n === '여는 순간') || {}).ks.join(',') === 'prevideo,candle,entry,matjeol' && (O.SECTIONS.find((x) => x.n === '약속의 순간') || {}).ks.join(',') === 'welcome,vow,ring,declare' && (O.SECTIONS.find((x) => x.n === '마음의 순간') || {}).ks.join(',') === 'bless,free,song,midvid,letter' && O.SECTIONS[3].ks[0] === 'tribute'
    && O.SECTIONS.map((x) => x.ks.join(',')).join(',') === O.ORDER.filter((k) => !O.PRE[k] || k === 'prevideo').filter((k) => !O.AFTER_CLOSE[k]).join(',') + ',' + O.LATE_ORDER.join(',') + ',_close');   // ★[CARD_ORDER_1031] 마지막 막 칸 차례 = 실제 차례(END_FLOW_1030 · 테이블 인사 → 축배 → 닫는 인사 = bodySeq) · 옛 TOAST_LAST_1013(닫는 인사 → 축배 → 테이블 인사)
}
ok('[SONG_3MIN] 축가 MR 보낼 것에 «3분 안팎 한 곡»(자료 B · C · L · 시간 표 210초)', O.prepOf('song', { on: { song: 1 } }).some((q) => /축가 반주\(MR\) 파일 · 곡 이름과 함께 · 3분 안팎 한 곡/.test(q[1])) && O.TIME.song[2] === 210);
ok('[TRIBUTE_BRIDE_FIRST] 콘솔 메모 — 신부 부모님께 먼저(자료 G · P · Q) · 새 코스만', (() => { const r = C.build({ course: 'open', on: { tribute: 1 } }, { mode: 'console' }); const c = r.cues.find((x) => x.slug === 'tribute-in'); return !!c && /신부 부모님께 먼저/.test(c.note || ''); })());
ok('[BLESS_ORDER_1012] 콘솔 메모 — 양가 모두 말씀하시면 신랑 측 먼저(자료 O) · 새 코스만 · 옛 코스는 그대로', (() => { const r = C.build({ course: 'open', on: { declare: 1, bless: 1 } }, { mode: 'console' }); const c = r.cues.find((x) => x.slug === 'narr-bless-mid'); const o = C.build({ course: 'family' }, { mode: 'console' }).cues.find((x) => x.slug === 'narr-bless-open'); return !!c && /신랑 측 먼저/.test(c.note || '') && !!o && !o.note; })());
ok('① 뒤쪽 사슬(축사 · 편지 · 인사) → 뒤쪽 문구', O.noticeOf({ on: { declare: 1, tribute: 1, free: 1, letter: 1, toast: 1 }, freeWhat: 'speech', freeLen: '1' }) === O.NOTICE.heavyBack);
ok('① 인사 «말 없이»면 앉아 듣는 순간이 아니다', O.noticeOf({ on: { declare: 1, tribute: 1, free: 1, letter: 1, toast: 1 }, tributeSay: 'none', freeWhat: 'speech', freeLen: '1' }) !== O.NOTICE.heavyBack);
{ const _mk = (t) => { const S = O.applyExample({}, 'standard'); delete S.on.cake; delete S.on.toast; if (t) S.on.table = 1; return S; };   /* [EX_STD_1012] 옛 약속(promise) 예시 → 정석 */   /* [QUIET_END_CLOSE 2026-10-09 A~Z 1라운드 A-6] 테이블 인사는 닫는 인사 뒤에 선다(bodySeq) — «닫는 인사 바로 앞»을 seq[len-2] 로 집으면 _close 를 집어 알림이 사라졌다 */
  ok('② [TOAST_LAST_1013] «끝이 조용한 편» 알림은 걷었다 — 축배를 안 담아도(테이블 인사가 있어도 없어도) 그 알림 없음 · NOTICE.toast 없음(옛 QUIET_END_CLOSE)', O.NOTICE.toast === undefined && [false, true].every((t) => O.noticeList(_mk(t)).every((m) => !/끝이 조용/.test(m))), JSON.stringify([O.noticeList(_mk(false)), O.noticeList(_mk(true))])); }
ok('① [SPEECH_SONG_1115] 축사와 편지 사이에 식중 영상이 들면 사슬이 끊긴다(옛 기대: «준비한 순서가 영상이면» — 영상 갈래는 걷었다)', O.noticeOf({ on: { declare: 1, tribute: 1, free: 1, midvid: 1, letter: 1, toast: 1 }, freeWhat: 'speech', freeLen: '1', midLen: '1' }) === '' && O.noticeOf({ on: { declare: 1, tribute: 1, free: 1, letter: 1, toast: 1 }, freeWhat: 'speech', freeLen: '1' }) === O.NOTICE.heavyBack);
ok('[TRIB_ONE_SAY] 말로 인사 + 편지 부모님께 → «말이 두 번» 알림 없음(서로의 부모님께라 겹치지 않는다)', O.noticeOf({ on: { tribute: 1, declare: 1, letter: 1, ring: 1, toast: 1 }, tributeSay: 'long', letter: 'parent' }) !== O.NOTICE.twice);
/* [DETAIL_0925 A2] 알림 ③ 은 고른 순간이 넷 이상일 때만 — 셋 이하면 «끝이 조용하다»를 말하지 않는다 */
ok('③ [TOAST_LAST_1013] 축배 없음 + 끝이 선언 → 알림 없음(옛 알림 ③ 걷음)', O.noticeOf({ on: { declare: 1 } }) === ''
  && O.noticeOf({ on: { bless: 1, ring: 1, vow: 1, declare: 1 } }) === ''
  && O.noticeOf({ on: { bless: 1, ring: 1, vow: 1, cake: 1 } }) === ''   // [CAKE_TOAST_SPLIT] 케이크만 = 축배 없음
  && O.noticeOf({ on: { bless: 1, ring: 1, record: 1, declare: 1 } }) === ''
  && O.noticeOf({ on: { bless: 1, ring: 1, declare: 1, cake: 1 } }) === ''
  && O.noticeOf({ on: { bless: 1, ring: 1, declare: 1, toast: 1 } }) === '');
/* ★★[TOAST_LAST_1013 2026-10-13 사장님 «축배는 마지막에» · «축배 코스 한 곳에»] 축배 = 닫는 인사 뒤 · 테이블 인사 앞 · 예시는 «기록» 한 곳 · 시간 · «본식 n / N» 은 본식 안(APART = 테이블 인사 하나) */
{ const R = O.applyExample({}, 'record'), st = O.applyExample({}, 'standard'); st.on.toast = 1;
  const cs = (S) => C.build(Object.assign({ course: 'open' }, S), { mode: 'console' }).cues.map((c) => c.slug);
  const rs = cs(R), i = (x) => rs.indexOf(x);
  ok('[END_FLOW_1030 검토 167 · CLOSING_LINE_1031 검토 178] 차례 — 테이블 인사 → 축배 → 잔 내려놓기 → 닫는 인사 → 마무리 멘트(bodySeq · 큐 둘 다) · 56 없음 · 닫는 인사는 잔이 내려간 뒤 디렉터 GO', O.bodySeq(R).slice(-3).join(',') === 'table,toast,_close' && i('narr-table-in') > -1 && i('narr-table-in') < i('toast-toast') && i('toast-toast') < i('narr-close-bow') && i('narr-toast-out') < 0 && i('narr-close') < 0 && i('narr-close-bow') < rs.findIndex((x) => /^narr-closing/.test(x || ''))
    && (C.build(Object.assign({ course: 'open' }, R), { mode: 'console' }).cues.find((c) => c.slug === 'narr-close-bow') || {}).fire === 'manual', rs.slice(-12).join(' > '));
  ok('[TOAST_LAST_1013] 축배는 본식 안 — APART 는 테이블 인사 하나 · 곡선 «본식 뒤»도 테이블 인사만 · 자리 글 «닫는 인사 다음» · 테이블 인사 «축배 다음»', JSON.stringify(O.APART) === '{"table":1}' && O.AFTER_CLOSE.toast === 1 && O.flowSegs(R).filter((x) => x.after).map((x) => x.k).join(',') === 'table'
    && /번째 · 테이블 인사 다음$/.test(O.slotText('toast', R)) && /번째 · 부모님께 인사 다음$/.test(O.slotText('table', R)) && O.slotText('toast', O.applyExample({}, 'brief')) === '담으면 부모님께 인사 다음, 닫는 인사 앞에 들어가요' /* [END_FLOW_1030] */, [O.slotText('toast', R), O.slotText('table', R)].join(' / '));
  ok('[END_FLOW_1030] 정석에 축배를 더해도 닫는 인사 앞 · 옛 코스는 차례 그대로(축배가 닫는 인사 앞)', (() => { const s = cs(st); return s.indexOf('toast-toast') > -1 && s.indexOf('toast-toast') < s.indexOf('narr-close-bow'); })()
    && ['festive', 'record', 'damback'].every((c) => { const s = C.build({ course: c }, { mode: 'console' }).cues.map((x) => x.slug), t = s.findIndex((x) => /^toast-/.test(x || '')); return t > -1 && t < s.indexOf('narr-close-bow'); }));
  /* ★[SOURCE_FIRST_1016] 자료 글로 간결이 8:17 이 됐다 — 범위 아래 끝 7 은 그대로 두고(1분 남짓 여유 · 위 끝 25 도 가족 23:25 에 여유) «예시 넷이 범위 안»을 잰다.
     범위 숫자를 바꾸면 계약서(v1.15 «예시 기준 약 7~25분»)까지 판을 올려야 한다 — 예시 넷(8~23분)이 이미 안에 든다 · 아래 끝 여유가 1분 30초를 넘으면 빨강 */
  ok('[TOAST_LAST_1013 · SOURCE_FIRST_1016] 본식 범위 7~25 · 단체 사진 15~33(합 40) · 예시 넷이 범위 안 · 간결이 아래 끝 근처(1분 30초 안)', O.RANGE.body.join('~') === '7~25' && O.RANGE.photo.join('~') === '15~33' && O.RANGE.body[0] + O.RANGE.photo[1] === O.DAYMIN
    && (() => { const lo = O.bodySec(O.applyExample({}, 'brief'))[0] / 60; return lo >= O.RANGE.body[0] && lo - O.RANGE.body[0] < 1.5; })()
    && O.EXAMPLES.every((e) => { const b = O.bodySec(O.applyExample({}, e.k)); return b[0] / 60 >= O.RANGE.body[0] && b[1] / 60 <= O.RANGE.body[1]; })); }
/* [DETAIL_0925 A2] ④ 의 N 은 띠의 «사진과 인사» 아래 값(span.pa)과 같은 수 — 알림과 띠가 다른 숫자를 말하지 않는다 */
ok('④ 가족 + 서약 + 준비한 순서 3분 → 알림 ④(단체 사진 < 16분 · 띠와 같은 값) [RANGE_40]', (() => { const S = O.applyExample({}, 'family'); S.on.free = 1; S.on.vow = 1;   /* [COURSE_ONE_PROMISE_1030 검토 169] 가족이 서약을 빼 축사만으로는 16분 */ const pa = O.span(S).pa; return O.noticeOf(S) === O.NOTICE.short(pa) && pa < 16 && O.SHORT_MIN === 16 && /단체 사진이 약/.test(O.NOTICE.short(pa)) && !/테이블/.test(O.NOTICE.short(pa)); })());
ok('준비한 순서 칩이 시간 · 준비 목록에 곧장', (() => { const S = { on: { free: 1 } }; const a = O.bodySec(S)[0]; O.setChip(S, 'freeLen', '1'); const b = O.bodySec(S)[0]; O.setChip(S, 'free', 'speech'); O.setChip(S, 'freeLen', '2'); const c = O.bodySec(S);
  return a - b === 120 && Math.round(O.partsOf('free', S).reduce((x, y) => x + y) - 10) === 140 - 0 /* [EST_TRUE_1031] 축사 걸음 12 → 26 · 옛 126 */ && /^축사 원고 · /.test(O.prepOf('free', S)[0][1]); })());   // [LINE_R1_1014] 준비 줄은 덕담과 같은 «축사 원고 · …» 꼴
ok('축사 2분 = 대본 140초 · 넉넉 175초([EST_TRUE_1031] 걸음 +14 · 옛 126 · 161)', (() => { const S = { on: { free: 1 }, freeWhat: 'speech', freeLen: '2' }; const p = O.partsOf('free', S); return p[0] + p[1] + p[2] === 140 && Math.round(p[0] + 1.25 * p[1] + p[2] + p[3]) === 175; })());
ok('준비한 순서 자리 = 덕담 뒤 · 축가 앞 · 편지 → 인사 [HEART_ORDER_1012]', (() => { const q = O.bodySeq({ on: { declare: 1, bless: 1, tribute: 1, free: 1, song: 1, letter: 1 } }); return q.indexOf('bless') + 1 === q.indexOf('free') && q.indexOf('free') + 1 === q.indexOf('song') && q.indexOf('song') + 1 === q.indexOf('letter') && q.indexOf('letter') + 1 === q.indexOf('tribute'); })());
/* ★[PREVIDEO_PICK 2026-09-27 사장님 «식전 영상은 필수로 하지 말자 · 선택할 수 있게»] 종전 «늘 있다(PREVIDEO_ALWAYS)»를 뒤집었다 */
ok('식전 영상은 담는 순간(빈 채엔 없음 · 담으면 식전 · 예시 넷은 담아 둔다) [PREVIDEO_PICK]', !O.ALWAYS.prevideo && O.PICKABLE.indexOf('prevideo') > -1 && O.seqOf({ on: {} }).indexOf('prevideo') < 0 && O.seqOf({ on: { prevideo: 1 } }).indexOf('prevideo') > -1 && !!O.PRE.prevideo && O.EXAMPLES.every((e) => e.on.indexOf('prevideo') > -1));
/* ★[PV_MYPAGE_1102 2026-11-02 사장님 «저기서 영상을 받을 필요도 없잖아»] 식전 영상은 마이페이지 «식전 영상» 카드가 받는다 — 식순 준비 목록(prepOf · prepList)에 할 일이 없다 */
ok('[PV_MYPAGE_1102] 식전 영상을 담아도 식순 준비 목록에 «식전 영상 링크» 할 일이 없다(마이페이지 «식전 영상»이 받는다)', O.prepOf('prevideo', { on: { prevideo: 1 } }).length === 0 && !JSON.stringify(O.prepList({ course: 'open', on: { prevideo: 1 } })).includes('식전 영상 링크'));
/* ★[CAKE_OFF_1013 2026-10-13 사장님 «케익은 빼자»] 케이크 커팅은 새로 담지 않는다 — 새로 담는 목록(OFFER)에 없고, 옛 초안이 담아 둔 케이크는 그대로 돈다(PICKABLE · 순서 · 큐) */
{ const L = { course: 'open', on: { cake: 1, toast: 1 } }; L.toast = O.toastMode(L);
  ok('[CAKE_OFF_1013 · CAKE_OLD_OFF_1017] 케이크는 새로 담지 않는다(OFFER 에 없음 · RETIRED) · ★10/17 옛 초안에 담아 둔 케이크도 순서 · 큐에 없다(PICKABLE 에는 옛 값 읽기용으로 남는다)',
    O.RETIRED && O.RETIRED.cake === 1 && O.OFFER.indexOf('cake') < 0 && O.OFFER.length === O.PICKABLE.length - 1 && O.PICKABLE.indexOf('cake') > -1
    && O.seqOf(L).indexOf('cake') < 0 && O.picked(L).indexOf('cake') < 0 && !O.onOf(L, 'cake') && O.EXAMPLES.every((e) => e.on.indexOf('cake') < 0)); }
/* ★[FLOWER_OFF_1013 2026-10-13 사장님 «부모님 인사에서 꽃 주는 건 빼자»] 새 코스의 부모님께 인사는 꽃 없이 — 큐 이름 · 현장 지문 · 예식 이야기 장면 · 준비물 · 장면 글 어디에도 «꽃»이 없다 · 옛 코스는 그대로 */
{ const ST = require(P('assets/ritual-story.js'));
  const flw = (x) => /꽃/.test(JSON.stringify(x || ''));
  const miss = [];
  for (const say of ['long', 'none']) for (const ex of O.EXAMPLES.map((e) => e.k).concat([''])) {
    const S = ex ? O.applyExample({ course: 'open' }, ex) : { course: 'open', on: {} };
    S.course = 'open'; S.on.tribute = 1; O.setChip(S, 'tribute', say);
    const cs = C.build(C.norm(JSON.parse(JSON.stringify(S))), { mode: 'console' }).cues.filter((c) => c.k === 'tribute');
    if (!cs.length) miss.push((ex || '빈') + ':' + say + ' 큐 없음');
    cs.forEach((c) => {
      if (flw([c.name, c.pick, c.live, c.note, c.hint])) miss.push((ex || '빈') + ':' + say + ' ' + c.slug);
      const sc = c.live && c.live.t ? ST.liveOf(c) : null;
      if (c.live && c.live.t && (!sc || flw(sc))) miss.push((ex || '빈') + ':' + say + ' 이야기 ' + (sc ? '꽃' : '없음'));
    });
    if (flw(O.goodsOf(S))) miss.push((ex || '빈') + ':' + say + ' 준비물');
  }
  ok('[FLOWER_OFF_1013] 새 코스 부모님께 인사 — 큐 · 현장 지문 · 예식 이야기 · 준비물에 «꽃» 없음(예시 넷 + 빈 초안 · 말로 인사 / 말 없이) · 장면 글 · 인사 판 글도',
    !miss.length && !flw(O.SCENE.tribute) && !flw(O.TRIB_ACT) && O.TRIB_ACT.d === '인사와 포옹' && !O.goodsOf({ course: 'open', on: { tribute: 1 } }).length, miss.join(' · '));
  const old = C.build(C.norm({ course: 'gamdong' }), { mode: 'console' }).cues.filter((c) => c.k === 'tribute');
  ok('[FLOWER_OFF_1013] 옛 코스 부모님 헌정은 그대로(꽃 헌정 판 · 지문) — 옛 예식의 소리 · 지문이 바뀌지 않는다', old.length > 0 && old.some((c) => flw([c.pick, c.live]))); }
ok('«축하의 말» 칸은 거뒀다 — 축사는 free 칸(옛 준비한 순서 · [SPEECH_TILE_1012])이 맡는다 · 새 키를 만들지 않았다', O.ORDER.indexOf('speech') < 0 && !O.CARDS.speech && O.CHIPS.free.some((c) => c[0] === 'speech'));
ok('[SPEECH_TILE_1012] 새 칸 = 축사 — 이름 · 기본 갈래(빈 값 · 모르는 값도) · 장면 영상 = 축사 영상(speech.mp4 · [VIDEO_SET_1023] 10/23 영상이 생겼다) · 정석 큐는 103 여는 말 · «축사 없음 안내» 빠짐', O.CARDS.free.n === '축사' && O.CARDS.free.sn === '축사' && O.DEF.freeWhat === 'speech' && O.chipOf('free', {}) === 'speech' && O.chipOf('free', { freeWhat: 'zzz' }) === 'speech' && /^\/assets\/video\/moments\/speech\.mp4(\?|$)/.test((O.firstVideo('free', { on: { free: 1 } }) || {}).mp4 || '') && /^\/assets\/video\/moments\/speech\.mp4(\?|$)/.test((O.firstVideo('free', { on: { free: 1 }, freeWhat: 'stage' }) || {}).mp4 || '')   /* ★[NO_SHOW_1116 · RULES_SLIM ⑧] 옛 무대 값도 축사(축사 영상) · 옛 기대(SHOW_PAIR_1116) «무대 = 장면 영상 없음» */ && (() => { const S0 = O.pairSet(O.applyExample({ course: 'open' }, 'standard'), 'free'), cs = C.build(C.norm(S0), { mode: 'console' }).cues; const f = cs.find((c) => c.k === 'free'); return !!f && f.slug === 'narr-free-in-speech' && f.blockN === '축사' && cs.every((c) => c.slug !== 'narr-toast-none') && !cs.some((c) => c.k === 'song'); })());   /* ★[SPEECH_SONG_1115] 정석은 축가만이라 축사 칸 큐는 정석을 축사로 바꾼 판(pairSet)으로 잰다 */
/* ★[MID17_NAME 2026-11-07 의도한 변화 · 사장님 «식중 영상» 칸] 영상 갈래 이름 «준비한 순서» → «식중 영상»(옛 기대: 셋 다 «준비한 순서») · 큐 블록 이름은 엔진 MID17_ENGINE 이 «식중 영상»으로 */
/* ★[SPEECH_SONG_1115] 옛 초안 영상 갈래(free + video)는 엔진 norm(midMigrate)이 식중 영상(midvid)으로 옮긴다 — 큐 열쇠 midvid · free 큐 없음(옛 기대: free 큐 블록 «식중 영상» · chipOf video) */
/* ★★[SHOW_PAIR_1116 2026-11-16 대본 ALL_GO_1116 · RULES_SLIM ⑧] 옛 기대 «옛 초안 선물 · 기타는 그대로 돈다(블록 «준비한 순서»)» → 새 기대: 선물 · 기타 = 상담 메모(빌더 칸 없음) · 옛 초안은 norm(midMigrate)이 꺼 둔다(free 큐 0 · freeWhat speech) ·
     옛 무대 갈래(stage · dance · show — 옛 FREE_ETC 는 기타로 읽었다) = 축하 공연(블록 «축하 공연» · 여는 말 58 · pairOf stage) */
ok('[SPEECH_TILE_1012 · MID17_NAME · SPEECH_SONG_1115 · SHOW_PAIR_1116 · NO_SHOW_1116] 옛 초안 선물 · 기타는 꺼진다(free 큐 0 · 축사 갈래로) · 옛 무대 갈래(stage · dance · show)는 축사로 돈다(축가와 함께면 축가만) · 영상 갈래는 식중 영상(midvid) 큐로 옮겨 돈다(블록 «식중 영상»)', ['gift', 'etc'].every((w) => { const L = { course: 'open', on: { free: 1 }, freeWhat: w }, N = C.norm(JSON.parse(JSON.stringify(L))); const cs = C.build(N, { mode: 'console' }).cues.filter((c) => c.k === 'free'); return !cs.length && !(N.on || {}).free && N.freeWhat === 'speech' && O.CHIPS.free.every((c) => c[0] !== w); })
  && ['stage', 'dance', 'show'].every((w) => { const L = { course: 'open', on: { free: 1 }, freeWhat: w }, N = C.norm(JSON.parse(JSON.stringify(L))); const cs = C.build(N, { mode: 'console' }).cues.filter((c) => c.k === 'free'); return O.nameOf('free', L) === '축사' && O.pairOf(L) === 'free' && N.freeWhat === 'speech' && !!N.on.free && cs.length && cs[0].slug === 'narr-free-in-speech' && cs.every((c) => c.blockN === '축사'); })   /* ★[NO_SHOW_1116 · RULES_SLIM ⑧] 옛 무대 초안 = 축사(켜짐 그대로 · 블록 «축사» · 여는 말 103) · 옛 기대 «축하 공연으로 돈다» */
  && ['stage', 'show'].every((w) => { const N = C.norm({ course: 'open', on: { free: 1, song: 1 }, freeWhat: w }), cs = C.build(N, { mode: 'console' }).cues; return !N.on.free && !!N.on.song && !cs.some((c) => c.k === 'free') && cs.some((c) => c.k === 'song'); })   /* [NO_SHOW_1116] 축가와 함께 담긴 옛 무대 초안 = 축가만 */
  && (() => { const L = { course: 'open', on: { free: 1 }, freeWhat: 'video' }, cs = C.build(C.norm(JSON.parse(JSON.stringify(L))), { mode: 'console' }).cues; return !cs.some((c) => c.k === 'free') && cs.filter((c) => c.k === 'midvid').length > 0 && cs.filter((c) => c.k === 'midvid').every((c) => c.blockN === '식중 영상'); })()   /* ★[MID17_ENGINE 2026-11-07] 영상 갈래 큐 블록 = «식중 영상»(옛 값 «준비한 순서») · 선물 · 기타는 그대로 */ && !!O.firstVideo('free', { on: { free: 1 }, freeWhat: 'video' }) && O.nameOf('free', { on: { free: 1 } }) === '축사');

/* ── 4. 고객 문구 — 금지어 · 전각 줄표 ── */
const TXT = JSON.stringify([O.CARDS, O.CHIPS, O.SECTIONS, O.EXAMPLES, O.NOTICE, O.NAR, O.CANDLE_WHO, O.NOTICE.short(20), O.helpersOf({ on: { free: 1, ring: 1 }, freeWhat: 'gift' }, { mealGuide: 1 })]);
/* ★[SONG_BACK_1011 2026-10-11 사장님 «축가 만들자»] «축가»는 금지어에서 뺐다 — 9/25 설계 명세 1 의 받아들일 기준(«추천 · 인기 · 베스트 · 축가 · 추가 비용» 없음)을 사장님이 뒤집었다 */
['추천', '인기', '베스트', '추가 비용', '—'].forEach((w) => ok(`고객 문구에 «${w}» 없음`, TXT.indexOf(w) < 0));
ok('축가 자리 = 성혼 선언 뒤 · 부모님께 인사 앞 [SONG_BACK_1011]', (() => { const q = O.bodySeq({ on: { declare: 1, song: 1, tribute: 1 } }); return q.indexOf('declare') + 1 === q.indexOf('song') && q.indexOf('song') + 1 === q.indexOf('tribute'); })());
ok('축가 카드가 «악기 연주는 받지 않아요»를 말한다 · 축사 카드는 축하의 말([SPEECH_TILE_1012] · 옛 준비한 순서 카드의 «노래는 축가로» 줄은 걷음) · «라이브 노래 · 연주는 받지 않아요»는 없다 [SONG_BACK_1011]', /악기 연주는 받지 않아요/.test(O.CARDS.song.one) && /축하의 말/.test(O.CARDS.free.one) && !/라이브 노래/.test(TXT));

/* ★[VOW_DECL_DIFF 2026-10-11 사장님 «서약과 성혼선언 차이를 헷갈릴 수 있으니 · 조사한 자료를 참고해서 · 이벤트 클릭하면 나오는 설명에»]
   자료 R «누가 읽느냐로 구분한다» — 서약 = 두 분이 서로에게 직접 / 선언 = 하객 앞에서 · 두 분 대신 아버님이나 친구 · 지인 한 분([DECLARE_BY_PERSON 2026-10-12] 나레이션 · 가족은 걷었다).
   ① 미리 보기 창(PV_DESC) · ② 순간 쪽 설명과 AI 상담 지식(CARDS.one) 두 곳이 같은 기준을 말한다 */
{
  const OP = fs.readFileSync(P('order-preview.html'), 'utf8');
  const pv = (k) => ((OP.match(new RegExp("\\n  " + k + ":'([^']+)'")) || [])[1] || '');
  const vowOk = (t) => /서로에게/.test(t) && /직접/.test(t), declOk = (t) => /하객 앞에서|하객께 알려요/.test(t) && /두 분이 정하신 한 분이 (성혼 선언문을 )?읽/.test(t) && !/아버님이나|친구 · 지인|신랑 아버님|신부 아버님/.test(t) && !/나레이션|가족이/.test(t) && /성혼 선언문을 읽(으면|어, 부부가 되었음을 하객께)/.test(t);   // [B2_GEUL_26] «두 분이 정하신 한 분이 성혼 선언문을 읽어, 부부가 되었음을 하객께 알려요»   // [DECLARE_BY_PERSON] · [DECLARE_ANYONE] 특정한 분을 박지 않는다
  ok('[VOW_DECL_DIFF] ② · AI 지식 — 서약 «서로에게 · 직접» / 선언 «하객 앞에서 · 두 분이 정하신 한 분»(DECLARE_ANYONE)', vowOk(O.CARDS.vow.one) && declOk(O.CARDS.declare.one), O.CARDS.vow.one + ' | ' + O.CARDS.declare.one);
  ok('[VOW_DECL_DIFF] ① 미리 보기 창 — 같은 기준 · 옛 «부부가 되었음을 알리고»(두 분이 알리는 것처럼 읽힘) 없음', vowOk(pv('vow')) && declOk(pv('declare')) && !/되었음을 알리고/.test(pv('declare')), pv('vow') + ' | ' + pv('declare'));
}

/* ★[PARENTS_ENTRY_OFF 2026-10-12 사장님 «양가부모님 입장은 생략»] 화촉 «서는 분» = 10/11 전 차례 — 양가 어머님(기본) · 양가 아버님 · 양가 부모님 네 분 · 다른 두 분 · 입장 +20초 · 하객 인사 걷음 */
ok('[PARENTS_ENTRY_OFF · CANDLE_FOUR_OFF_1019] 칩 = 어머님 · 아버님 · 다른 두 분(네 분은 10/19 사장님 결정으로 뺐다) · 기본은 어머님 · 저장된 네 분은 어머님으로 읽는다 · 부탁 글에 «함께 들어와» 없음', O.CANDLE_WHO.map((c) => c[1]).join() === '양가 어머님,양가 아버님,다른 두 분' && O.DEF.candleWho === 'mothers'
  && O.candleWhoOf({ candleWho: 'parents' }) === 'mothers' && O.prepOf('candle', { candleWho: 'parents' }).join() === O.prepOf('candle', { candleWho: 'mothers' }).join()
  && !/함께 들어와|들어와 하객께|입장/.test(JSON.stringify(O.prepOf('candle', { candleWho: 'mothers' }))));
ok('[OPEN_WORDS_1013 · LINE_R1_1014] 화촉 부탁 글 = 두 분이면 불을 밝히고 서로 한 번, 하객께 한 번 · 다른 두 분 판은 부탁 줄 그대로', ['mothers', 'fathers'].every((w) => /불을 밝히고 서로 한 번, 하객께 한 번 인사해 주세요$/.test(O.prepOf('candle', { candleWho: w })[0][1])) && O.prepOf('candle', { candleWho: 'others' })[0][1] === '화촉을 밝혀 주실 두 분께 부탁드리기');
ok('[CANDLE_FOUR_OFF_1019] 콘솔 — 저장된 네 분(parents)은 어머님 판으로 · 네 분 소리(narr-candle-in-parents · narr-candle-bow-four)는 큐에 없다', (() => { const r = C.build({ course: 'open', on: { candle: 1 }, candleWho: 'parents' }, { mode: 'console' }); const sl = r.cues.map((x) => x.slug || ''); return sl.indexOf('narr-candle-in-mothers') > -1 && sl.indexOf('narr-candle-in-parents') < 0 && sl.indexOf('narr-candle-bow-four') < 0; })());
ok('[CANDLE_BOW_1012] 두 분이 서는 판 — 불을 밝힌 뒤 서로 · 하객께 인사 · 이야기 장면이 그 글을 받는다', ['mothers', 'fathers', 'others'].every((w) => { const r = C.build({ course: 'open', on: { candle: 1 }, candleWho: w }, { mode: 'console' }); const c = r.cues.find((x) => x.slug === 'narr-candle-in-' + w); const t = ((c && c.live) || {}).t || ''; const b = r.cues.find((x) => x.slug === { mothers: 'narr-candle-bow', fathers: 'narr-candle-bow-fathers', others: 'narr-candle-bow-others' }[w]); const bt = ((b && b.live) || {}).t || '';   /* [CANDLE_CALL_SRC_1016] 구호에 서는 분 이름 · 판마다 클립 */
  return /초에 불을 밝힘$/.test(t) && /^두 분이 서로 맞절 · 하객께 인사한 뒤 자리로$/.test(bt) && b.fire === 'chain' && !/입장/.test(t + bt); }) && /서로 한 번, 하객께 한 번/.test(fs.readFileSync(P('assets/ritual-story.js'), 'utf8')));   // ★[CANDLE_CALL_1014] 인사는 인사 안내 줄(138) 뒤
/* ★[SONG_SELF_1011 2026-10-11 사장님 «추천대로»] 축가는 두 분이 직접 불러도 된다(자료 C 신랑 축가 · G 신랑이 신부에게 · Q 두 분 듀엣) */
ok('[SONG_SELF_1011 · NARROW_170_1030 N1] 축가 카드 · 미리 보기 창이 «두 분 중 한 분 또는 함께 부를 수 있어요»', /두 분 중 한 분 또는 함께 부를 수 있어요/.test(O.CARDS.song.one) && /song:'[^']*두 분 중 한 분 또는 함께 부를 수 있어요/.test(fs.readFileSync(P('order-preview.html'), 'utf8')));

/* ★[MATJEOL_1011 2026-10-11 사장님 «입장 끝에 늘 넣기»(추천대로 · 10/02 ENTRY_OUT_OFF «맞절도 빼고»를 뒤집음)] 새 코스는 입장 끝에 맞절이 늘 있다 — 고를 것 없음 */
ok('[MATJEOL_1011 · MATJEOL_SPLIT_1013] 빈 채에도 입장 바로 뒤 맞절 순간 한 줄(132 · k matjeol · 블록 «신랑·신부 맞절» · 디렉터 GO · 사람 순간 3·3·3) · 옛 바라보기 도착 큐는 없다', (() => { const r = C.build({ course: 'open', on: {} }, { mode: 'console' }); const s = r.cues.map((c) => c.slug); const i = s.indexOf('narr-entry-bow'), b = r.cues[i] || {};
  const a = r.cues[s.indexOf('narr-entry-arrive')] || {};   // ★[ENTRY_ARRIVE_1014] 입장 → 받는 말(144 · 두 분이 앞에 서고 박수가 잦아들면 GO) → 맞절(2초 사슬 · [LAYER7_DUCK_1108] 전 1.25초)
  return s.indexOf('narr-entry-arrive') === s.indexOf('entry-A') + 1 && i === s.indexOf('narr-entry-arrive') + 1 && a.fire === 'manual' && /두 분이 앞에 서고 박수가 잦아들면/.test(a.hint || '') && !a.live
    && b.k === 'matjeol' && b.blockN === '신랑·신부 맞절' && b.fire === 'chain' && b.gapMs === 2000 /* ★[LAYER7_DUCK_1108] 받는 말 → 맞절 1.25 → 2초(옛 1250 기대 은퇴) */ && /무도회 맞절 \(신랑은 가슴에 손 얹고 숙이고 · 신부는 치맛자락 잡고 무릎 굽혀 · 서로 눈맞춤\)/.test((b.live || {}).t || '') && s.indexOf('narr-entry-out') < 0 && r.cues.filter((c) => c.k === 'entry').length === 2; })());
/* ★[MATJEOL_SPLIT_1013 2026-10-13 사장님 «입장 이후 맞절»] 맞절 몫 15초는 이제 맞절 순간이 진다 — 입장 몫은 입장 판 그대로 · 둘을 더하면 종전 입장 몫(본식 합 그대로) */
ok('[MATJEOL_SPLIT_1013] 맞절 몫 34초(22 · 0 · 12 · 0 · [BASE_SWAP_1023] 기본 «격식 있게» · 옛 49 · 43 · 15)는 맞절 순간 · 입장 몫 = 입장 판 · 카드는 따로(입장 글에 맞절 없음 · 맞절 카드)', O.partsOf('matjeol', {}).join(',') === '22,0,12,0' && O.partsOf('entry', { entry: 'A' }).join(',') === O.TIME.entry.A.join(',') && !/맞절/.test(O.CARDS.entry.one) && /맞절/.test(O.CARDS.matjeol.one) && O.CARDS.matjeol.n === '맞절' && !!O.TILE.matjeol && O.videoKeys('matjeol').join(',') === 'entry-look' && O.videoKeys('entry').join(',') === 'entry');

/* ── 5. 엔진 — 고른 값이 콘솔 큐로 그대로 간다 ── */
const slugs = (S) => C.build(S, { mode: 'console' }).cues.map((c) => c.slug);
ok('빈 채: 하객 맞이 넷 + 입장 + 닫는 인사(식전 영상 없음 · 1분 전은 315) [PREVIDEO_PICK · GUEST_WELCOME_191]', (() => { const r = C.build({ course: 'open', on: {} }, { mode: 'console' }); const s = slugs({ course: 'open', on: {} }); return r.seq.join(',') === 'guest,entry,matjeol' && s.indexOf('guest-w-1m') > -1 && s.indexOf('guest-4-1min') < 0 && s.indexOf('narr-prevideo-in') < 0; })());
/* [ONEMIN_FIRST 2026-10-05 사장님] 1분 전 공지(89 판) → 식전 영상 → 입장 · [CEREMONY_AT_VIDEO] 영상은 예식 시작 시각(0) · 02~04 는 늘 -10 · -5 · -1 */
ok('[ONEMIN_FIRST · CEREMONY_AT_VIDEO · GUEST_WELCOME_191] 식전 영상을 담으면 1분 전(315) 뒤 · 입장 앞 · 영상 0(예식 시작) · 10 · 5 · 1분 전 = -10 · -5 · -1(5분 전 03 되살림 · 검토 191)', (() => { const r = C.build({ course: 'open', on: { prevideo: 1 } }, { mode: 'console' }); const s = r.cues.map((c) => c.slug); const pv = r.cues[s.indexOf('narr-prevideo-in')];
  const g = r.cues.filter((c) => /^guest-(w-10m|3-5min|w-5m|w-1m)/.test(c.slug || '')).map((c) => c.atMin).join(',');   /* [INFO_SPLIT_200] 5분 전은 guest-w-5m-* 판 */
  const op = r.cues[s.indexOf('narr-open')] || {};   // ★[OPEN_DECL_1014] 예식 시작 시각(0)에 개식 선언 → 식전 영상은 사슬로 이어서
  return s.indexOf('guest-4-1min') < 0 && s.indexOf('guest-4-1min-pre') < 0 && s.indexOf('guest-w-1m') > -1 && s.indexOf('guest-w-1m') < s.indexOf('narr-open') && s.indexOf('narr-open') + 1 === s.indexOf('narr-prevideo-in') && r.cues.slice(s.indexOf('narr-prevideo-in') + 1).every((c) => c.k !== 'guest')
    && op.fire === 'clock' && op.atMin === 0 && pv.fire === (op.live ? 'manual' : 'chain') && g === '-10,-5,-1'; })());   /* [OPEN_CLAP_GO_1019] 기본 개식(힘차게)은 박수를 청해 영상 소개가 디렉터 GO */
/* ★[OPEN_BLOCK_1014 · OPEN_GAP_1014 · PV_RESCUE_1014 라운드 3] 개식 선언은 블록 «예식 시작»(설명 한 줄 · 하객 맞이 설명을 빌리지 않는다) · 뒤 줄은 3초 쉬고 사슬 · 식전 영상은 [재생 안 됨](105) */
ok('[OPEN_BLOCK_1014 · OPEN_GAP_1014 · PV_RESCUE_1014] 개식 = 블록 «예식 시작» · 디지털 참석 날에도 하객 맞이 블록이 두 번 서지 않는다 · 뒤 줄(영상 · 화촉) 4.5초 사슬 · 식전 영상 [재생 안 됨] = 소리 없이 디렉터가 말로(FREE_FAIL_VOICE_OFF_1023) + 이야기 안심', (() => {
  const ST = require(P('assets/ritual-story.js'));
  const r = C.build({ course: 'open', on: { prevideo: 1 }, digital: 1 }, { mode: 'console' }), s = r.cues.map((c) => c.slug), i = s.indexOf('narr-open'), op = r.cues[i] || {}, nx = r.cues[i + 1] || {};
  const runs = []; r.cues.forEach((c) => { if (!runs.length || runs[runs.length - 1] !== c.blockN) runs.push(c.blockN); });
  const r2 = C.build({ course: 'open', on: { candle: 1 }, narEx: { candle: 1 } /* [BASE_SWAP_1023] 기본 «이제 …»는 B14 를 안 끼운다 · 뭉클 칩 */ }, { mode: 'console' }), s2 = r2.cues.map((c) => c.slug), nx2 = r2.cues[s2.indexOf('narr-open') + 1] || {}, nx3 = r2.cues[s2.indexOf('narr-open') + 2] || {};   /* [CANDLE_NAME_1019] 개식 → B14 → 화촉 여는 말 */
  const pv = r.cues.find((c) => c.k === 'prevideo') || {}, sc = ST.LIVE ? ST.LIVE[(pv.live || {}).t] : (ST.liveOf ? ST.liveOf((pv.live || {}).t) : null);
  return op.blockN === '예식 시작' && runs.filter((b) => b === '하객 맞이').length === 1 && !!(ST.blockOf && ST.blockOf('예식 시작') && ST.blockOf('예식 시작').how)
    && nx.slug === 'narr-prevideo-in' && nx.fire === 'manual' && !!(op.live && op.live.applause) && nx2.slug === 'bridge-b14-candle-name' && nx2.fire === 'manual' /* ★[MEANING_R1_1102 20] 박수 청하는 개식 뒤는 영상이 없어도 디렉터 GO */ && nx2.gapMs === 4500 && /^narr-candle-in-/.test(nx3.slug || '') && nx3.fire === 'chain' && nx3.gapMs >= 1000 /* ★[MEANING_R1_1102 1] 화촉 첫 줄 앞 1초 이상 */   /* [SOURCE_FIRST_1016] 개식이 자료 BB 3 «…박수와 함성으로 시작하겠습니다!»로 박수를 청한다 — 잦아들 4.5초 · 옛 3초 */
    && pv.rescue && pv.rescue.slug === '' && /디렉터가/.test((pv.live || {}).fallback || '') && !!(pv.live && pv.live.fallback)   /* ★[FREE_FAIL_VOICE_OFF_1023 검토 151-1 4)] [재생 안 됨]은 남고 녹음 한 줄(105)은 쉰다 — 디렉터가 말로 */ && (!sc || (sc.safe && sc.fbSrc === pv.live.fallback)); })());
ok('[ONEMIN_FIRST · GUEST_WELCOME_191] 식전 영상 + 하객 안내 + 온라인 참석 — 공지 클립(입장 때 사진 줄 298 · 5분 전 온라인 314 · 1분 전 온라인 316 · 온라인 환영 48)이 모두 영상 앞', (() => { const s = slugs({ course: 'open', on: { prevideo: 1 }, guide: 1, photoShare: 1, digital: 1 }); const v = s.indexOf('narr-prevideo-in');
  const o385 = C.build({ course: 'open', on: { prevideo: 1 }, guide: 1, photoShare: 1, digital: 1 }, { mode: 'console' }).cues.some((c) => c.ex === 'narr-open-online');   /* ★[NARR_GO_1122 ①] 기본 개식 온라인 날은 385 가 온라인 하객에게 인사 · 48 은 빠진다 */
  return ['guest-w-arrival-guide', 'guest-w-5m-online', 'guest-w-1m-online'].every((x) => s.indexOf(x) > -1 && s.indexOf(x) < v) && (o385 ? s.indexOf('online-3-welcome') < 0 : (s.indexOf('online-3-welcome') > -1 && s.indexOf('online-3-welcome') < v)) && s.indexOf('narr-photo-ask') < 0; })());   /* [INFO_SPLIT_200] 하객 안내 날 5분 전 = 사진 줄 + 온라인(338) */
/* ★[CANDLE_NAME_1019 · OPEN_GAP_CHIP_1019 · PHOTO_UP_1019 검토 138-2 · 139] */
/* ★[OPEN_CLAP_GO_1019 검토 142-4] 박수를 청하는 개식 칩(힘차게 · 담백하게 · 다정하게) + 식전 영상 — 개식 줄에 하객 박수 사람 순간 · 영상 소개는 디렉터 GO(힌트 · 음악 내림) · 미리 듣기는 사슬 4.5초 그대로 · 나머지 칩 · 영상 없는 날은 사슬 그대로 */
ok('[OPEN_CLAP_GO_1019 · MEANING_R1_1102 20] 박수 청하는 개식 뒤 식전 영상 소개 = 디렉터 GO(콘솔) · 미리 듣기 4.5초 사슬 · 나머지 칩 3초 사슬 · 영상 없는 날도 디렉터 GO', (() => {
  const at = (n, mode, on) => { const r = C.build({ course: 'open', on: on || { prevideo: 1 }, narEx: { open: n } }, { mode }); const i = r.cues.findIndex((c) => c.slug === 'narr-open'); return [r.cues[i], r.cues[i + 1]]; };
  const con = [0, 1, 2, 3, 4, 5].map((n) => { const [a, b] = at(n, 'console'); return (a.live && a.live.applause ? 'L' : '-') + b.fire[0] + (b.gapMs || 0); }).join();
  const pre = [0, 1, 2, 3, 4, 5].map((n) => { const [a, b] = at(n, 'preview'); return (a.live ? 'L' : '-') + b.fire[0] + (b.gapMs || 0); }).join();
  const [a0, b0] = at(0, 'console'), [c0, d0] = at(0, 'console', { candle: 1 });
  return con === 'Lm4500,-c3000,-c3000,-c3000,-c3000,-c3000' && pre === '-c4500,-c3000,-c3000,-c3000,-c3000,-c3000'   /* ★[OPEN_148_NOCLAP_1206 CEO 07:52 ⑦] 148 은 글에 박수가 있어도 박수 자리 없이 3초 사슬(CLAP_FEW 가 더 나중 · 더 구체적) — 박수 칩은 다시 힘차게 하나 */   /* ★[NARR_PR1_TEXT_1205] 격식 있게(148) 글을 소리(J-177 녹음 대본 «따뜻한 눈빛과 박수로 … 축복해 주시기 바랍니다»)에 맞춤 → 박수를 청하는 칩이 둘(힘차게 · 격식 있게) */   /* ★[SRC_ALL_1023 검토 144-5] 담백하게(149 · T2) · 다정하게(150 · NN)가 실제 개식사로 바뀌어 박수를 청하지 않는다 — 박수 칩은 힘차게(137) 하나 */
    && b0.slug === 'narr-prevideo-in' && !!b0.hint && b0.fadeMs > 0 && !!(c0.live && c0.live.applause) && d0.fire === 'manual' && d0.gapMs === 4500 && !!d0.hint; })());
ok('[OPEN_GAP_CHIP_1019] 개식 뒤 쉼 — 박수를 청하는 칩(힘차게) 4.5초 · 나머지(격식 있게 · 담백하게 · 다정하게 · 뭉클하게 · 차분하게) 3초', (() => { const g = (n) => { const r = C.build({ course: 'open', on: { prevideo: 1 }, narEx: { open: n } }, { mode: 'console' }); const s = r.cues.map((c) => c.slug); return r.cues[s.indexOf('narr-open') + 1].gapMs; }; return [0, 1, 2, 3, 4, 5].map(g).join() === '4500,3000,3000,3000,3000,3000'; })());   // [OPEN_148_NOCLAP_1206] 148 은 박수 자리 없이 3초(CEO 07:52 ⑦) · [NARR_PR1_TEXT_1205] 148 녹음 대본이 박수를 청한다   // [SRC_ALL_1023 검토 144-5] 박수를 청하는 칩은 힘차게 하나
ok('[CANDLE_NAME_1019 · PV_OUT_OFF_1122] 식전 영상 끝(GO) → 곡 6초 뜸 → 263 «먼저 오늘의 …» → 여는 말 사슬 1.2초 · 261(영상 받는 말) 없음 · 영상 없는 날은 화촉 멘트가 «이제 · 먼저 · 그럼»으로 열면 안 끼운다 · 옛 코스엔 없다', (() => {
  const r = C.build({ course: 'open', on: { prevideo: 1, candle: 1 }, narEx: { candle: 1 } /* [BASE_SWAP_1023] 뭉클 칩 */ }, { mode: 'console' }), s = r.cues.map((c) => c.slug), i = s.indexOf('bridge-b14-candle-name'), b = r.cues[i] || {}, n = r.cues[i + 1] || {};
  const skip = [0].every((n2) =>   /* [NARR_PR1_TEXT_1205] 152 글이 녹음 대본 «엄마도 엄마가 처음이었습니다 …»로 — «먼저»로 열지 않아 263 을 끼운다 */ C.build({ course: 'open', on: { candle: 1 }, narEx: { candle: n2 } }, { mode: 'console' }).cues.every((c) => c.slug !== 'bridge-b14-candle-name'));
  const old = Object.keys(D.COURSES).filter((k) => !D.COURSES[k].open).every((k) => C.build({ course: k }, { mode: 'console' }).cues.every((c) => c.slug !== 'bridge-b14-candle-name'));
  /* ★[PV_OUT_OFF_1122 대표님 11/22 17:33] 옛 기대(NARR_GO ⑤ «영상 뒤 263 없음 · 여는 말 3초») 은퇴 — 영상 뒤는 늘 263(GO · 곡 6초 뜸 · 말 아래) → 여는 말 사슬 1.2초 · 261 은 RETIRED */
  const r3 = C.build({ course: 'open', on: { candle: 1 }, narEx: { candle: 1 } }, { mode: 'console' }), b3 = r3.cues.find((c) => c.slug === 'bridge-b14-candle-name') || {};
  return i > 0 && s.indexOf('narr-prevideo-out') < 0 && r.cues[i - 1].k === 'prevideo' && b.fire === 'manual' && b.goLeadMs === 6000 && b.leadDb != null && /^narr-candle-in-/.test(n.slug || '') && n.gapMs === 1200 && n.fire === 'chain' && b3.k === 'candle' && b3.text === '먼저, 화촉점화 순서가 있겠습니다.' /* [NARR_PICK_1215] 263 대표님 고른 판 */ /* [SRC_ALL_1023 검토 144-2] 자료 RR 그대로 */ && skip && old; })());
/* ★★[GUEST_WELCOME_191 검토 191] 새 코스 나레이션 판 하객 맞이 — ① 입장 때(손으로 · 2분마다 · 하객 안내 날 사진 줄 298) ② 10분 전(본식 길이 · 식사 경로) ③ 5분 전 03 ± 온라인 ④ 1분 전 315 ± 온라인 · 5분 전 사진 올리기(264 · 84)는 걷었다 · 옛 코스는 종전대로 */
ok('[GUEST_WELCOME_191 · PHOTO_ALWAYS_NI02] 하객 맞이 판 — 입장 때는 늘 298(사진 올리기 줄 · 하객 안내를 끈 예외 예식도) · 264 · 84 는 하객 맞이에서 안 튼다 · 입장 때는 2분마다(repeatMs) · 옛 코스는 종전대로(1분 전 뒤 84)', (() => {
  const s = (o) => slugs(Object.assign({ course: 'open', on: {} }, o));
  const a = s({ guide: 1 }), b = s({ guide: 1, photoShare: 1 }), c = s({ photoShare: 1, guide: 0 }), d = s({ guide: 0 }), e = s({});   /* ★[GUIDE_ALWAYS_202] 하객 안내는 기본 켜짐 — 끈 예외 예식(guide 0)만 297 */
  const g0 = C.build({ course: 'open', on: {} }, { mode: 'console' }).cues[0] || {};
  const oldK = Object.keys(D.COURSES).filter((k) => !D.COURSES[k].open)[0], o = slugs({ course: oldK, photoShare: 1 });
  return a[0] === 'guest-w-arrival-guide' && b[0] === 'guest-w-arrival-guide' && c[0] === 'guest-w-arrival-guide' && d[0] === 'guest-w-arrival-guide' && e[0] === 'guest-w-arrival-guide' && [a, b, c, d].every((x) => x.indexOf('narr-photo-upload') < 0 && x.indexOf('narr-photo-ask') < 0 && x.indexOf('narr-photo-send') < 0)
    && a.indexOf('narr-closing') > -1 && a.indexOf('narr-closing-guide') < 0 && C.RETIRED['narr-closing-guide'] && g0.fire === 'manual'   /* [INFO_SPLIT_200] 마무리 멘트 하객 안내 판은 쉰다 */ && g0.repeatMs === 120000
    && o.indexOf('narr-photo-ask') === o.findIndex((x) => /^guest-4-1min/.test(x || '')) + 1 && o.indexOf('narr-photo-upload') < 0; })());
ok('[GUEST_WELCOME_191] 10분 전 — 본식 길이 판(십 · 십오 · 이십) · 식사 자리(meal + mealFull)면 식사 줄 + 경로 하나(하객 안내 · 현장 디렉터 × 예약 시각) · 카페 · 다과만이면 식사 줄 없음', (() => {
  const ten = (o) => { const x = slugs(Object.assign({ course: 'open', on: {} }, o)).find((y) => /^guest-w-10m-/.test(y || '')) || ''; return x.replace(/^guest-w-10m-(n10-short|n\d+)/, ''); };   /* [K3_SHORT_1106] 10분 미만 본식은 short 판(299s · 345s) — 식사 꼬리는 같은 자 */
  const n = ['brief', 'standard', 'family'].map((k) => { const S = O.applyExample({ course: 'open' }, k); S.course = 'open'; return C.guestMinOf(S); });   /* ★[SPEECH_SONG_1115] 정석이 축사 3분을 덜어 15분 판(옛 기대 정석 = 20) · 20분 판은 가족이 잰다 */
  /* ★[INFO_SPLIT_200 검토 200 수정 2] 10분 전 = 식사 줄만(-meal) · 확인 경로는 5분 전으로 — 옛 경로 판(-mgr · -mg · -mr · -m)은 쉰다 */
  return ten({}) === '' && ['-mgr', '-mg', '-mr', '-m'].every((x) => [10, 15, 20].every((m) => C.RETIRED['guest-w-10m-n' + m + x]))
    && [{ meal: 1, mealFull: 1, guide: 1, resv: 1 }, { meal: 1, mealFull: 1, guide: 1 }, { meal: 1, mealFull: 1, resv: 1, guide: 0 }, { meal: 1, mealFull: 1, guide: 0 }, { meal: 1, mealFull: 1 }].every((o) => ten(o) === '-meal') && ten({ meal: 1, guide: 1, resv: 1 }) === ''
    && [15, 20].every((m) => C.EXTRA['guest-w-10m-n' + m + '-meal'] === '하객 여러분, 십 분 뒤 예식이 시작됩니다. 예식은 ' + (m === 15 ? '십오' : '이십') + ' 분쯤 이어지고, 마친 뒤에는 다 함께 단체 사진 한 장을 찍습니다. 예식 뒤 식사 장소는 모바일 청첩장의 하객 안내에서 확인하실 수 있습니다. 자리에 앉아 잠시만 기다려 주세요.')   /* ★[GW10M_MEAL_1205 대표님 12/05 «346~348 전부 좋아»] 346 · 347 최종 확인 판 — 식사 장소 경로(하객 안내)가 10분 전에 든다(INFO_SPLIT_200 의 «10분 전 = 식사 줄만»보다 나중 결정) */
    && [10].every((m) => /식사는 단체 사진 뒤에 안내해 드립니다\.( 천천히 자리를 잡아 주세요\.)?$/   /* ★[MJ_FINAL_1118 문구 확정 m3 309 «아직 자리에 앉지 않으셨다면,» 뺀 판] ★[NARR_DEPLOY_1116 검사 기대 갱신] NARR_FIX_1115_1 R6 새 글(옛 «식사는 촬영을 마친 뒤, 신랑 신부와 함께합니다.») */.test(C.EXTRA['guest-w-10m-n' + m + '-meal'] || '')   /* ★[FINAL_APPLY_1115 묶음 3 · 대본 11/15] 안내 = 문정 · 대표님 FINAL2 11/14 확정 글 — 옛 «식사는 촬영 뒤에 함께합니다.» · 이십 분 판 끝 «아직 자리에 …» */ && !/하객 안내|디렉터/.test(C.EXTRA['guest-w-10m-n' + m + '-meal']))
    && n[0] === 10 && n[1] === 20 && n[2] === 20 && [10, 15, 20].every((m) => C.EXTRA['guest-w-10m-n' + m]); })());   /* ★[NARR_GO_1122 ②] 녹음 길이로 잰다 — 정석 18.8분 = 이십(옛 글 셈 16분 = 십오) · 15분 판은 그 사이 날 몫 */
ok('[ONEMIN_FIRST · GUEST_WELCOME_191 · INFO_SPLIT_200] 식전 영상이 없어도 시각 같음(-10 · -5 · -1) · 5분 전 = 경로 · 사진 판(329 ~ 338 · 디지털 날 -online) · 식사 없는 날은 하객 안내와 상관없이 333(디지털 날 334 · PHOTO_ALWAYS_NI02) · 현장 디렉터 판도 사진 문장 · 온라인은 맨 끝 · 1분 전 315(디지털 날 316)', (() => {
  const f5 = (o) => slugs(Object.assign({ course: 'open', on: {} }, o)).find((y) => /^guest-(w-5m|w5-|3-5min)/.test(y || '')) || '';
  const M = { meal: 1, mealFull: 1 };
  return C.build({ course: 'open', on: {} }, { mode: 'console' }).cues.filter((c) => /^guest-(w-10m|3-5min|w-5m|w-1m)/.test(c.slug || '')).map((c) => c.atMin).join(',') === '-10,-5,-1'
    /* ★[W5M_FIX_1107 대본 22:25] 5분 전 = 본식 전 — 식사 없는 날은 시작 예고만(03 · 디지털 날 314) · 식사 날은 356 · 357(«식사 장소 확인과 사진 올리기는 …») · 하객 안내 · 예약 시각과 상관없이 · «장소와 …» · «찍으신 · 담으신 사진» 없음 */
    && f5({}) === 'guest-3-5min' && f5({ digital: 1 }) === 'guest-w-5m-online' && f5({ guide: 0 }) === 'guest-3-5min' && f5({ guide: 0, digital: 1 }) === 'guest-w-5m-online'
    && [Object.assign({ resv: 1 }, M), M, Object.assign({ resv: 1, guide: 0 }, M), Object.assign({ guide: 0 }, M)].every((o) => f5(o) === 'guest-w5-meal') && f5(Object.assign({ resv: 1, digital: 1 }, M)) === 'guest-w5-meal-online' && f5({ meal: 1, resv: 1 }) === 'guest-3-5min'
    && C.EXTRA['guest-w5-meal'] === '시작 오 분 전입니다. 식사 장소 확인과 사진 올리기는 모바일 청첩장의 하객 안내에서 하실 수 있습니다.' /* ★[MJ_FINAL_1118 문구 확정 m5 356] ★[FINAL_APPLY_1115 묶음 3 · 대본 11/15] 안내 = 문정 · 대표님 FINAL2 11/14 확정 글 */ && /온라인으로 함께하시는 분들은 화면과 소리를 확인해 주세요\.$/.test(C.EXTRA['guest-w5-meal-online'] || '')
    && ['guest-w-5m-mgr', 'guest-w-5m-mg', 'guest-w-5m-g', 'guest-w-5m-mgr-online', 'guest-w-5m-mg-online', 'guest-w-5m-g-online'].every((x) => C.RETIRED[x])
    && slugs({ course: 'open', on: {}, digital: 1 }).indexOf('guest-w-1m-online') > -1 && slugs({ course: 'open', on: {} }).indexOf('guest-w-1m') > -1; })());
/* ★[FIVE_LABEL_N20_19 2026-11-18 야간 점검 #19] 빌더 5분 전 짧은 설명이 그 칸 소리와 같은 말을 한다 — 식사 × 온라인 넷 · 설명에 «사진»이 있으면 소리에도 · «온라인»도 같게 ·
     깨 보기: 옛 식 «mF?'식사 장소 확인 · 사진 올리기':'사진 올리기'»면 식사 없는 날(03 · 314)이 «사진»을 말해 빨강 */
ok('[FIVE_LABEL_N20_19] 빌더 5분 전 짧은 설명 = 그 칸 소리(사진 · 온라인 있고 없음) — 식사 × 디지털 넷', (() => {
  const OP = fs.readFileSync(P('order-preview.html'), 'utf8'), m = OP.match(/_g2=_g\(2,(.*?)\), _g3=/); if (!m || !/on:\/-online\$\/\.test\(c\.slug\|\|''\)/.test(OP)) return false;
  const lab = Function('mF', 'gq', 'return (' + m[1] + ');');
  let good = true;
  for (const meal of [0, 1]) for (const digital of [0, 1]) {
    const o = Object.assign({ course: 'open', on: {}, digital }, meal ? { meal: 1, mealFull: 1 } : {});
    const five = C.build(o, { mode: 'console' }).cues.find((c) => c.atMin === -5); if (!five) { good = false; continue; }
    const d = lab(!!meal, [null, null, { on: /-online$/.test(five.slug || '') }]);
    if (/사진/.test(d) !== /사진/.test(five.text || '') || /온라인/.test(d) !== /온라인/.test(five.text || '')) good = false;
  }
  return good; })());
ok('[GA_W5_1115] 빌더 하객 안내 네 칸(입장 · 10 · 5 · 1분 전) 틀이 엔진 시계 큐 이름을 전부 제 칸으로 — 식사 · 예약 · 온라인 · 하객 안내 16 조합 · 깨 보기: 옛 5분 전 틀 /^guest-(w-5m|3-5min)/ 이면 식사 날이 빠진다', (() => {
  const OP = fs.readFileSync(P('order-preview.html'), 'utf8'), m = OP.match(/_GA=\[([^\n]*?)\];/); if (!m) return false;
  const GA = Function('return [' + m[1] + ']')(), OLD5 = /^guest-(w-5m|3-5min)/, want = [/^guest-w-arrival|^guest-1-arrival/, /^guest-w-10m-|^guest-2-10min/, /^guest-(w-5m|w5-|3-5min)/, /^guest-(w-1m|4-1min)/];
  let all = true, oldMiss = 0;
  for (const meal of [0, 1]) for (const resv of [0, 1]) for (const digital of [0, 1]) for (const guide of [0, 1]) {
    const o = Object.assign({ course: 'open', on: {}, resv, digital, guide }, meal ? { meal: 1, mealFull: 1 } : {});
    const cs = C.build(o, { mode: 'console' }).cues.filter((c) => c.k === 'guest' && c.text && /^guest-(w-|w5-|[1-4]-)/.test(c.slug || ''));
    const five = cs.find((c) => c.atMin === -5); if (!five) { all = false; continue; }
    const hit = GA.map((re, j) => re.test(five.slug) ? j : -1).filter((j) => j > -1); if (hit.join() !== '2') all = false;
    if (!OLD5.test(five.slug)) oldMiss++;
    cs.forEach((c) => { const j = GA.findIndex((re) => re.test(c.slug)); const k = want.findIndex((re) => re.test(c.slug)); if (k > -1 && j > -1 && j !== k) all = false; });
  }
  return all && oldMiss > 0; })());
ok('[GUEST_WELCOME_191] 화촉이 뒤에 와도 1분 전은 315(89 는 쉰다)', (() => { const s = slugs({ course: 'open', on: { candle: 1 } }); return s.indexOf('guest-w-1m') > -1 && s.indexOf('guest-4-1min-pre') < 0 && s.indexOf('guest-4-1min') < 0 && C.RETIRED['guest-4-1min-pre']; })());
ok('[AFTER_PHOTO_191 · POST_FLOW_200 · INFO_SPLIT_200 · AFTER_BEFORE_FAMILY_200] 촬영 후 안내 — 전체 하객 뒤 · 가족 구도 앞 · 작가님이 누름(manual · 힌트) · 판(식사 · 카페 · 없음 · 하객 안내 갈래 없음) · 미리 듣기 빌드엔 없다', (() => {
  const ap = (o) => { const r = C.build(Object.assign({ course: 'open', on: {} }, o), { mode: 'console' }), cs = r.cues, c = cs.find((x) => /^after-photo/.test(x.slug || '')) || {}, i = cs.indexOf(c); c._next = (cs[i + 1] || {}).actId; c._prev = (cs[i - 1] || {}).actId; return c; };
  const a = ap({ guide: 0 }), b = ap({ meal: 1, mealFull: 1, resv: 1, guide: 1 }), c = ap({ meal: 1, guide: 1 }), d = ap({ meal: 1, mealFull: 1, guide: 0 }), a2 = ap({});   /* [INFO_SPLIT_200] 하객 안내와 상관없이 같은 판 */
  const pre = C.build({ course: 'open', on: {} }, { mode: 'preview' }).cues.some((x) => /^after-photo/.test(x.slug || ''));
  return a.slug === 'after-photo' && a.name === '촬영 후 안내' && a.fire === 'manual' && a.hint === '전체 단체 사진을 마치면' && a._prev === 'photo-all' && a._next === 'photo-family' && b.slug === 'after-photo-meal' && c.slug === 'after-photo-cafe' && d.slug === 'after-photo-meal' && !pre && a2.slug === 'after-photo'
    && ['after-photo-guide', 'after-photo-cafe-guide', 'after-photo-resv-guide', 'after-photo-resv', 'after-photo-meal-guide'].every((x) => C.RETIRED[x])
    /* ★[FINAL_APPLY_1115 묶음 3 · 대본 11/15] 안내 = 문정 · 대표님 FINAL2 11/14 확정 글 — 317 = 남기 → 이동 허락 → 물건 → 작별(T3 여섯) · 319 = 넷 · 324 = 넷 + «그 밖의 분들은 먼저 식사 자리로 …» + «식사 자리는 모바일 청첩장의 하객 안내에서 …»(대표님 확정 글이 INFO_SPLIT_200 «경로는 5분 전»을 324 에서만 넘는다 · 대본 11/15 확인) */
    && /다른 분들은 편히 돌아가셔도 좋습니다\. 두고 가시는 물건이 없는지 한 번 살펴 주세요\. 남은 하루 행복하게 보내세요\.$/.test(a.text) /* ★[MJ_FINAL_1118 317 문장별 판 · MJ_319_324_HEAD_1118] */ && /^단체 사진을 마쳤습니다\. 이어서 가족 사진을 찍겠습니다\./.test(a.text) && /다른 분들은 먼저 가셔서 식사하셔도 좋습니다\. 식사 장소는 모바일 청첩장의 하객 안내에서 확인하실 수 있습니다\. 신랑 신부는 촬영과 정리를 마친 뒤 찾아뵙습니다\. 오늘 하루 행복한 추억 가득하시길 바랍니다\.$/.test(b.text) /* [NARR_TEXT_SOUND_1212] 324 = 녹음 글(원장 P0105) */ /* ★[MJ_FINAL_1118 324] */   /* ★[NARR_DEPLOY_1116 검사 기대 갱신] 324 = NARR_FIX_1115_1 · NARR_DEPLOY_1116 대표님 고른 R1n B · R2n A · R3(옛 «그 밖의 분들은 먼저 식사 자리로 …» 두 줄) */ && !/남은 하루|그 밖의|다른 분들은/.test(c.text)
    && [a, b, c, d].every((x) => /신랑 신부와 사진을 더 남기실 분들은 잠시 남아 주세요\./.test(x.text) /* ★[MJ_319_324_HEAD_1118] 317 셋째 = 후보 2 */ && !/디렉터|예약 시각/.test(x.text)) && /잠시 남아 주세요\. 다른 분들은 편히 돌아가셔도 좋습니다\. 두고 가시는 물건이 없는지 한 번 살펴 주세요\./.test(a.text) && ![b, c, d].some((x) => /두고 가시는|물건/.test(x.text))   /* ★[NARR_DEPLOY_1116 검사 기대 갱신] MEAL_SHORT_OWNER_1115 식사 · 카페 날은 물건 줄 없음(옛 기대: 네 판 모두 «가실 때 …») */
    && !/하객 안내/.test(a.text) && /차 한잔 함께하실 분은 모바일 청첩장의 하객 안내에서 장소를 확인해 주세요\. 신랑 신부도 촬영과 정리를 마친 뒤 그곳에서 인사드립니다\.$/.test(c.text) /* ★[MJ_FINAL_1118 ④ 319 새 글] */; })());   /* ★[NARR_DEPLOY_1116 검사 기대 갱신] CAFE_OPEN_OWNER_1115 카페 날 319 = «차 한잔 …하객 안내에서 …» + R5(옛 기대: 카페 판에 «하객 안내» 없음) */   /* [END_FLOW_200 2] · [INFO_SPLIT_200] 경로 · 사진은 5분 전 · 식사 시각은 마무리 */
ok('두 분 목소리면 04 는 그대로(첫 줄이 이미 맞다)', slugs({ course: 'open', on: { candle: 1 }, guestVoice: 'couple' }).indexOf('guest-4-1min') > -1);
ok('화촉 서는 분 → 여는 말 판', ['mothers', 'fathers', 'others'].every((w) => slugs({ course: 'open', on: { candle: 1 }, candleWho: w }).indexOf('narr-candle-in-' + w) > -1));
/* ★[DECLARE_BY_PERSON 2026-10-12 사장님] 선언 박수 판(96 · 97)은 걷었다 — 옛 초안의 clap 값이 와도 여는 말 136 → 사람 낭독 → 맺는 말 57 */
ok('[DECLARE_BY_PERSON · DECLARE_ANYONE] 옛 박수 판(clap) 값 → 96 · 97 없음 · 여는 말 136 · 맺는 말 57 · 누가 읽든 여는 말 하나(134 · 135 없음)', (() => { const s = slugs({ course: 'open', on: { declare: 1 }, declare: 'clap' }); return s.indexOf('declare-clap-a') < 0 && s.indexOf('declare-clap-b') < 0 && s.indexOf('narr-declare-in-friend') > -1 && s.indexOf('narr-declare-family-out') === s.indexOf('narr-declare-in-friend') + 1; })()
  && ['gdad', 'bdad', '신부 아버님', ''].every((w) => { const s = slugs({ course: 'open', on: { declare: 1 }, declareWho: w }); return s.indexOf('narr-declare-in-friend') > -1 && s.indexOf('narr-declare-in-gdad') < 0 && s.indexOf('narr-declare-in-bdad') < 0; }));
ok('[WINE_POUR_OFF] 옛 초안의 «두 와인» 값이 와도 붓기 없음 · 선창은 40 [TOAST_40_OPEN_1013]', (() => { const s = slugs({ course: 'open', on: { toast: 1 }, toast: 'both', wine: 'mix' }); return s.every((x) => x.indexOf('toast-pour') < 0) && s.indexOf('toast-toast') > -1 && s.indexOf('toast-both-b') < 0 && s.indexOf('toast-both-pour-b') < 0; })());
/* ★[TOAST_40_OPEN_1013 2026-10-13] 옛 초안(케이크 + 축배)이어도 새 코스 축배는 40 — 76 «잔이 가는 동안»은 닫는 인사 뒤에 나가지 않는다.
   ★[CAKE_OLD_OFF_1017 2026-10-17 사장님 «옛식순케이크빼»] 케이크 몫(42)도 이제 안 나간다 · 옛 코스 «둘 다»도 축배(40)만(종전 76 그대로) */
ok('[TOAST_40_OPEN_1013 · CAKE_OLD_OFF_1017] 옛 초안(케이크 + 축배) → 축배는 40 · 56 · 76 · 42 없음 · 닫는 인사 뒤 · 옛 코스 «둘 다»도 40 · 케이크 줄 없음', (() => { const s = slugs({ course: 'open', on: { toast: 1 }, toast: 'both', wine: 'none' });
  const o = C.build({ course: 'festive', toast: 'both', extra: { toast: 1 } }, { mode: 'console' }).cues.map((x) => x.slug);
  const st = slugs({ course: 'open', on: { toast: 1, table: 1 }, toast: 'both', wine: 'none' });   /* ★[REVIEW26_1023 검토 150-1 4)] 56 은 테이블 인사가 있는 날만 */
  return s.indexOf('toast-toast') > -1 && s.indexOf('narr-toast-out') < 0 && st.indexOf('narr-toast-out') < 0 /* [END_FLOW_1030] 축배 뒤는 늘 닫는 인사 — 56 없음 */ && s.indexOf('toast-both-b') < 0 && s.indexOf('toast-both-pour-b') < 0
    && s.indexOf('toast-both') < 0 && s.indexOf('toast-toast') < s.indexOf('narr-close-bow') && o.indexOf('toast-toast') > -1 && o.indexOf('toast-both-b') < 0 && o.indexOf('toast-both') < 0 && !o.some((x) => /cake/.test(x)); })());
/* ★★[REVIEW26_1023 검토 150] 하객 귀로 다시 듣기 — 간결 화촉 · 감사문 칩 · 닫는 멘트 220 · 56 · 마지막 순간 뒤 B8 · B9 255 · B12 · 예시 칩 · 알림 · 5분 전 */
ok('[REVIEW26_1023 검토 150] 간결 화촉 151 · 정석 축사 174 · 가족 덕담 232 · 기록 닫는 187 · 감사문 칩 2 는 감사문 판에만([THANKS_SWAP_1122] 옛 «감사 인사 담은 날 없음») · 220 없음 · 5분 전 칸 없음(GUEST_5MIN_OFF_1023 · 159 에서 걷음)', (() => {
  const ex = (k, base) => { const S = O.applyExample({ course: 'open' }, k); S.course = 'open'; return O.narExCue(S, base); };   // 큐는 기본 이름 · 고른 예시는 narExCue 가 바꿔 끼운다
  const b = ex('brief', 'narr-candle-in-mothers'), st = ex('standard', 'narr-free-in-speech'), fa = ex('family', 'narr-bless-end'), re = ex('record', 'narr-close-bow');
  const thx = (wk) => O.narExOk({ course: 'open', on: { welcome: 1 }, welcomeKind: wk }, 'thanks', 1);   /* ★[THANKS_SWAP_1122] 감사 인사 ↔ 감사문 둘 중 하나 — 감사문 판에만 감사문 멘트 */
  const g = { slug: C.build({ course: 'open', on: {}, guide: 0 }, { mode: 'console' }).cues.some((c) => c.slug === 'guest-3-5min') ? 'guest-3-5min' : '' };   /* [PHOTO_ALWAYS_NI02] 03 은 새 코스 5분 전에 안 쓴다(하객 안내를 끈 날도 사진 판 333) */
  return b === '' /* [BASE_SWAP_1023] 간결 화촉 151 «담백하게»는 이제 기본 */ && ex('family', 'narr-candle-in-mothers') === 'narr-candle-in-mothers-ex2' /* 가족 = 뭉클 칩(91) */ && st === 'narr-free-in-speech-ex2' && fa === 'narr-bless-end-ex2' && re === 'narr-close-bow-ex4'
    && thx('thanks') && !thx(undefined) && !O.NAR_EX.close.lines['narr-close'] /* [CLOSING_LINE_1031] 단체 사진 안내 예시 줄은 걷었다 */ && C.RETIRED['narr-close-ex2'] && C.RETIRED['narr-close-ex3'] && g.slug === 'guest-3-5min' /* ★[W5M_FIX_1107 대본 22:25] 식사 없는 날 5분 전 = 03 «시작 오 분 전입니다.»만(사진 줄은 본식 전이라 뺐다 · PHOTO_ALWAYS_NI02 의 333 걷음) */ && !C.RETIRED['guest-3-5min'] /* ★[GUEST_WELCOME_191 검토 191 보충 3] 03 소리는 남는다(창고 «시작 오 분 전입니다.»가 빌려 쓴다) · [PHOTO_ALWAYS_NI02] 새 코스 5분 전 판은 늘 사진 판 */; })());
ok('[REVIEW26_1023 검토 150] 마지막 순간이 서약 · 반지 · 편지(서로에게)면 B8 → 108 디렉터 GO · 감사문(감사 인사 자리 · THANKS_SWAP_1122)이면 B8 없음 · B9 는 늘 255 · 인사 «밝게»면 B12 없음', (() => {
  const end = (S) => { const cs = C.build(Object.assign({ course: 'open' }, S), { mode: 'console' }).cues, i = cs.findIndex((c) => c.slug === 'narr-close-bow'); return [cs[i - 1] && cs[i - 1].slug, cs[i] && cs[i].fire]; };
  const v = end({ on: { vow: 1 } }), r = end({ on: { ring: 1 } }), l = end({ on: { letter: 1 }, letter: 'each' }), t = end({ on: { welcome: 1 }, welcomeKind: 'thanks' });
  const d = C.build({ course: 'open', on: { declare: 1, tribute: 1 } }, { mode: 'console' }).cues.map((c) => c.slug);
  const sg = (n) => C.build({ course: 'open', on: { song: 1, tribute: 1, declare: 1 }, narEx: { tribute: n } }, { mode: 'console' }).cues.map((c) => c.slug).indexOf('bridge-b12-tribute-calm');
  return v[0] === 'bridge-b8-face-guests' && v[1] === 'manual' && r[0] === 'bridge-b8-face-guests' && l[0] === 'bridge-b8-face-guests' && t[0] !== 'bridge-b8-face-guests'
    && d.indexOf('bridge-b9-declare-seat') < 0 && d.indexOf('bridge-b9-declare-seat-end') > -1 && sg(0) > -1 && sg(5) < 0; })());
/* ★[REVIEW26_1023 검토 150-1 7)] «감사문 + 감사 인사» 겹침 알림 검사 은퇴 → 새 기대 [THANKS_SWAP_1122] 둘 중 하나라 알림이 없다(thanksTwice 걷음) */
ok('[THANKS_SWAP_1122] 감사문 판 · 서약을 함께 담아도 «감사 인사는 빼도 돼요» 알림 없음 · NOTICE.thanksTwice 걷음', !O.noticeList({ course: 'open', on: { vow: 1, welcome: 1 }, welcomeKind: 'thanks' }).some((m) => /감사 인사는 빼도/.test(m))
  && !O.noticeList({ course: 'open', on: { vow: 1, welcome: 1 }, vowKind: 'thanks' }).some((m) => /감사 인사는 빼도/.test(m)) && !('thanksTwice' in O.NOTICE));
ok('[THANKS_SHOT_1013 · THANKS_SWAP_1122] 감사문 판(감사 인사 자리)의 남는 장면은 감사문 장면 · 서약은 늘 서약 장면', O.shotOf('welcome', { welcomeKind: 'thanks' }) === O.PSCENE['vow:thanks'].rep && O.shotOf('vow', { vowKind: 'thanks' }) === O.PSCENE.vow.rep && O.shotOf('vow', {}) === O.PSCENE.vow.rep && O.shotOf('welcome', {}) === O.PSCENE.welcome.rep);   // ★[PHOTO_SCENE_1031] 남는 장면 = 대표 장면(원천 PSCENE)
ok('[TOAST_40_OPEN_1013] ① 대표 줄도 40 · 화면 글은 엔진 글과 같다(따옴표만 다르다)', (() => { const sm = O.sampleOf('toast', {}); const t = (C.build(O.sampleS({}), { mode: 'console' }).cues.find((c) => c.slug === 'toast-toast') || {}).text || '';
  return sm.slug === 'toast-toast' && t.length > 0 && sm.screen.replace(/[«»'"]/g, '').replace(/\s+/g, '').replace(/,/g, '') === t.replace(/[«»'"]/g, '').replace(/\s+/g, '').replace(/,/g, '')   /* [SOURCE_FIRST_1016] 엔진 글은 자료 AA 따옴표 «'위하여'» · 화면은 «위하여» */; })());
ok('[WINE_POUR_OFF] 옛 초안의 «양가 한 병씩» 값이 와도 붓기 없음', slugs({ course: 'open', on: { toast: 1 }, toast: 'toast', wine: 'family' }).every((x) => x.indexOf('toast-pour') < 0));
ok('케이크만이면 붓기 없음', slugs({ course: 'open', on: { toast: 1 }, toast: 'cake', wine: 'mix' }).every((x) => x.indexOf('toast-pour') < 0));
/* ★[CLAP_FEW 2026-09-26 사장님] 104(맺는 말 «따뜻한 박수 부탁드립니다»)는 흐름에서 뺐다 · 클립은 FILES 에 둔다 */
/* ★[FREE_IN_RR_1023 검토 151-1 3)] 영상 · 선물 여는 말(100 · 102)은 쉰다 — 축사 말고는 여는 말 58(RR 109) 하나 */
/* ★[SPEECH_SONG_1115 · NARR_ROLE_1115] 옛 초안 영상 갈래(free + video)는 식중 영상(midvid)으로 옮겨 353 여는 말 — 옛 기대 «영상도 58» */
ok('준비한 순서 판별 → 축사는 여는 말 103 · 옛 무대 값도 축사 103[NO_SHOW_1116] · 옛 선물 초안은 꺼짐[SHOW_PAIR_1116] · 옛 영상 갈래는 식중 영상 353(midvid) · 맺는 말 104 는 안 나온다(CLAP_FEW · FREE_IN_RR_1023)', slugs({ course: 'open', on: { free: 1 }, freeWhat: 'gift' }).every((x) => !/^narr-free-in/.test(x))   /* ★[SHOW_PAIR_1116] 옛 선물 초안 = 꺼짐(여는 말 0) · 옛 기대 «선물은 58» → 58 은 축하 공연 */ && ['video', 'stage', 'speech'].every((w) => { const s = slugs({ course: 'open', on: { free: 1 }, freeWhat: w }); const want = (w === 'speech' || w === 'stage') ? 'narr-free-in-speech' : w === 'video' ? ((O.MID_TONE || {}).plain || [])[0] : 'narr-free-in'; return s.indexOf(want) > -1 && s.indexOf('narr-free-out-clap') < 0 && s.indexOf('narr-free-in-video') < 0 && s.indexOf('narr-free-in-gift') < 0 && ((w === 'speech' || w === 'stage') ? s.indexOf('narr-free-in') < 0 : s.indexOf('narr-free-in-speech') < 0); }));
/* [FREE_ETC 2026-10-06] 춤 · 공연 걷음 · 기타 = 지목하지 않는 여는 말(58) · 옛 dance · stage 도 기타 · 길이는 직접(1~10분 · 계약서 v1.12 [FREE_LEN10]) */
/* ★[SHOW_PAIR_1116 · RULES_SLIM ⑧] 옛 기대 «기타(옛 dance · stage 포함) → 58 · 이름은 적은 글 · 칩 깜짝 선물 · 전달|축사|기타» → 새 기대: 무대 갈래(stage · dance · show) = 축하 공연 → 58 · 기타는 상담 메모(꺼짐 · 58 없음) · 칩 축사|축하 공연 · 길이 규칙(6분 → 60×6+8 · 12분 → 3분)은 그대로 */
ok('[FREE_ETC → SHOW_PAIR_1116 → NO_SHOW_1116] 옛 무대 값(dance · stage · show)은 축사 여는 말 103 · 블록 «축사» · 재생 안 됨 없음 · 길이 6분이면 사람 구간 60×6+20 · 12분을 적으면 기본 3분 · 기타는 꺼짐 · 칩 = 축사 하나', ['stage', 'dance', 'show'].every((w) => slugs({ course: 'open', on: { free: 1 }, freeWhat: w }).indexOf('narr-free-in-speech') > -1) && slugs({ course: 'open', on: { free: 1 }, freeWhat: 'etc' }).indexOf('narr-free-in') < 0 && (() => { const c = C.build({ course: 'open', on: { free: 1 }, freeWhat: 'stage', freeLen: '6' }, { mode: 'console' }).cues.filter((x) => x.k === 'free' && x.live)[0]; return !!c && c.blockN === '축사' && c.live.est === 380 && !c.rescue; })()   /* ★[NO_SHOW_1116 · RULES_SLIM ⑧] 옛 기대(SHOW_PAIR_1116) «축하 공연 58 · 블록 «축하 공연» · 재생 안 됨 있음» */ && O.chipOf('freeLen', { freeLen: '12' }) === '3' && O.chipOf('freeLen', { freeLen: '10' }) === '10' && O.CHIPS.free.map((x) => x[1]).join('|') === '축사');   /* ★[NO_SHOW_1116] 칩은 축사 하나(옛 SHOW_PAIR_1116 '축사|축하 공연' · 옛 '깜짝 선물 · 전달|축사|기타') */   /* ★[SPEECH_SONG_1115] 영상 칩은 걷었다(식중 영상 = 따로 넣고 빼는 순간 midvid) · 옛 기대 '식중 영상|…' */   /* ★[MID17_NAME 2026-11-07 의도한 변화] 영상 칩 이름 «영상» → «식중 영상»(옛 기대 '영상|…') */   // [R2_SPEECH_LABEL_1014] 축사 칩 이름 = 칸 이름
ok('영상 판만 «재생 안 됨»을 든다(소리 없이 · 105 쉼 · FREE_FAIL_VOICE_OFF_1023) · [FREE_ETC] 기타는 없다 · ★[SPEECH_SONG_1115] 영상 판 = 식중 영상(midvid) 큐(옛 초안 free + video 도 옮겨서)', (() => { const f = (w) => (C.build({ course: 'open', on: w === 'video' ? { midvid: 1 } : { free: 1 }, freeWhat: w }, { mode: 'console' }).cues.filter((c) => (c.k === 'free' || c.k === 'midvid') && c.live)[0] || {}).rescue;   /* ★[MID17_ENGINE 2026-11-07] 영상 날은 영상(live)이 129 큐에 있어 [재생 안 됨]도 그 큐 — 옛 검사는 첫 free 큐([0])를 봤다 */ return !!f('video') && f('video').slug === '' && !f('etc') && !f('gift') && !f('speech'); })());
/* ★[TRIB_CALL_SAY_1014 · PHOTO_SEND_FIRST_1014 라운드 3] 말로 인사 날 구호는 «그 마음을 담아,»(145) · 말 없이 날은 구호만(143) · 사진 보내기 안내(85)는 전체 사진 뒤 · 감사 인사 앞 */
ok('[TRIB_CALL_SAY_1014 · PHOTO_SEND_FIRST_1014 · CLOSING_LINE_1031 · INFO_SPLIT_200] 말로 인사 = 145 «그 마음을 담아, …» + 울컥할 때 안심(fallback) · 말 없이 = 143 · 새 코스 사진 구간은 소리 없음(전체 하객 → 촬영 후 안내 → 가족 구도) · 85 · 45 · 44 · 65 없음 · 마무리 멘트(식사 · 예약 시각 342)', (() => {
  const tr = (say) => C.build({ course: 'open', on: { tribute: 1 }, tributeSay: say }, { mode: 'console' }).cues.filter((c) => c.k === 'tribute');
  const a = tr('long'), b = tr('none'), ca = a.find((c) => /^tribute-call/.test(c.slug || '')) || {}, cb = b.find((c) => /^tribute-call/.test(c.slug || '')) || {};
  const ph = (on) => { const r = C.build({ course: 'open', on: {}, guide: on, meal: 1, mealFull: 1, resv: 1 }, { mode: 'console' }).cues,   /* [PHOTO_UP_1019] 새 코스는 하객 안내가 열린 날 */ s = r.map((c) => c.slug); return { s, r }; };
  const p1 = ph(1), p0 = ph(0), i85 = p1.s.indexOf('narr-photo-send'), ith = p1.r.findIndex((c) => c.act);   /* [END_FLOW_1030] 감사 인사(45) 대신 소리 없는 가족 구도 큐 */
  return ca.slug === 'tribute-call-say' && /^이 인사 한 번으로 다 전할 순 없겠지만, 행복하게 살겠다는 약속을 담아, 신랑 신부, 인사!$/.test(ca.text || '') /* [NARR_PR1_TEXT_1205] 녹음 대본 글 */ && cb.slug === 'tribute-call' && cb.text === '신랑 신부, 인사!'   /* [SOURCE_FIRST_1016] 자료 GG 1 구호 그대로 */
    && !!(a[1] && a[1].live && a[1].live.fallback) && !(b[1] && b[1].live && b[1].live.fallback)
    && i85 < 0 && p1.s.indexOf('end-1a-farewell') < 0 && p1.s.indexOf('end-0-photo') < 0 && p1.s.indexOf('narr-photo-out') < 0 /* [SRC_ALL_1023 검토 144-4] 새 코스는 44 · 65 없음 */
    && p1.r[ith].actId === 'photo-all' && p1.r[ith].fire === 'chain' && (p1.r.find((c) => c.actId === 'photo-family') || {}).fire === 'chain'   /* [AFTER_BEFORE_FAMILY_200] 가족 구도는 촬영 후 안내(소리) 뒤 사슬 */
    && p0.s.indexOf('narr-photo-send') < 0 && p0.s.indexOf('narr-closing') > -1 && p1.s.indexOf('narr-closing') > -1 && !p0.s.concat(p1.s).some((x) => /^narr-closing-meal/.test(x || '')); })());   /* ★[NARR_DEPLOY_1116 검사 기대 갱신] NARR_FIX_1115_1 식사 · 예약 시각 날도 287(옛 기대 342) */   /* [INFO_SPLIT_200] 식사 · 예약 시각 날은 하객 안내와 상관없이 342 */
/* ★[SPLIT_OFF_OPEN_1023 검토 148-1] 새 코스는 60(«자리를 지켜 주시기 바랍니다.»)을 틀지 않는다 — 감사 인사(45 · 110) 다음이 바로 262 · 가족 구도 목표는 감사 인사 사람 구간이 맡아 자유 사진 몫이 그대로 · 옛 코스는 60 그대로 */
ok('[SPLIT_OFF_OPEN_1023 · CLOSING_LINE_1031 · POST_FLOW_200 · AFTER_BEFORE_FAMILY_200] 새 코스 = 촬영 후 안내 → 가족 구도(소리 없음) → 추가 촬영(소리 없음 · 262 걷음) · 60 없음 · 가족 구도 시간은 가족 구도 큐 · 옛 코스는 60 그대로', [0, 1].every((meal) => {
  const r = C.build({ course: 'open', on: {}, meal }, { mode: 'console' }).cues, s = r.map((c) => c.slug), ia = r.findIndex((c) => c.actId === 'photo-family'), t = r[ia] || {};   /* [END_FLOW_1030] 45 · 110 은 새 코스에서 안 튼다 — 가족 구도는 소리 없는 동작 큐 */
  return s.indexOf('narr-photo-split') < 0 && s.indexOf('end-1a-farewell') < 0 && s.indexOf('end-1c-thanks-nomeal') < 0 && s.indexOf('narr-photo-free') < 0 && /^after-photo/.test((r[ia - 1] || {}).slug || '') && (r[ia + 1] || {}).actId === 'photo-free' && !!t.live && /가족 구도/.test(t.live.t) && t.live.est > 300 && t.live.famGoal === 360;
}) && slugs({ course: 'damback', meal: 1 }).indexOf('narr-photo-split') > -1);
ok('[GROOM_BOW_TIP] 옛 초안의 신랑 큰절(bowGroom)도 꽃과 포옹 — 큰절 줄(106) 없음 · 사람 구간은 여는 말에', (() => { const r = C.build({ course: 'open', on: { tribute: 1 }, tribute: 'bowGroom' }, { mode: 'console' }).cues.filter((c) => c.k === 'tribute'); return r.map((c) => c.slug).join(',') === 'narr-tribute-name,tribute-in,tribute-call-say,tribute-hug,tribute-out' && !!r[1].live && !!r[2].live && !!r[3].live; })());   // [TRIB_CALL_SAY_1014] 말 칸을 안 고른 옛 초안도 말로 인사 판(sayT) → 145   // ★[TRIB_NAME_1014 · TRIB_CALL_1014] 이름 줄 → 여는 말(걸음) → 구호(인사 · 포옹) → 맺는 말
/* ★[TRIB_BACK_1014] 맺는 말(39 «두 분, 다시 앞으로 와 주세요») 뒤 돌아오는 사람 순간 — 다음 큐(닫는 인사 · 옛 코스의 다음 순간)는 두 분이 나란히 선 뒤 디렉터 GO(사슬이면 걷는 중에 «하객 여러분께 인사!») */
ok('[TRIB_BACK_1014] 부모님께 인사 맺는 말 뒤는 사람 순간(돌아와 나란히 섬 · 미리 듣기에서는 걷음) → 닫는 인사는 디렉터 GO «두 분이 앞에 나란히 서면»', [{ course: 'open', on: { tribute: 1 } }, { course: 'open', on: { tribute: 1 }, tributeSay: 'none' }].every((S0) => { const cs = C.build(S0, { mode: 'console' }).cues; const i = cs.findIndex((c) => c.slug === 'tribute-out'), t = cs[i] || {}, nx = cs[i + 1] || {};
  return !!t.live && t.live.consoleOnly === true && /돌아와 나란히/.test(t.live.t) && nx.slug === 'narr-close-bow' && nx.fire === 'manual' && nx.hint === '두 분이 앞에 나란히 서면'; }));
ok('옛 코스에선 신랑 큰절이 꽃으로 돌아간다', slugs({ course: 'family', tribute: 'bowGroom' }).indexOf('tribute-bow-groom') < 0);
ok('[ENTRY_SCENE] 첫 모습은 소리가 같다(맞절이어도 큐 목록이 바라보기와 같다)', JSON.stringify(slugs({ course: 'open', on: {}, entryScene: 'bow' })) === JSON.stringify(slugs({ course: 'open', on: {}, entryScene: 'look' })));
ok('새 코스에 옛 경고 셋이 안 뜬다', C.build({ course: 'open', on: {} }, {}).meta.warn.length === 0);
ok('예시 넷 · 콘솔 큐가 선다', O.EXAMPLES.every((e) => C.build(O.applyExample({ course: 'open' }, e.k), { mode: 'console' }).cues.length > 8));

/* ── 6. 옛 코스는 소리가 한 줄도 안 바뀐다(Q1 ② · 초안을 옮기지 않는다) ── */
const NEW = ['guest-4-1min-pre', 'narr-prevideo-in', 'narr-candle-in-mothers-ex2' /* [BASE_SWAP_1023 검토 156] 91 = 뭉클 칩 */, 'narr-candle-in-parents', 'narr-candle-in-fathers', 'narr-candle-in-others', 'narr-candle-out', 'declare-clap-a', 'declare-clap-b', 'toast-pour-mix', 'toast-pour-family',
  'narr-free-in-video', 'narr-free-in-stage', 'narr-free-in-gift', 'narr-free-in-speech', 'narr-free-out-clap', 'narr-free-fail', 'tribute-bow-groom', 'toast-both-pour-b',
  'narr-close-bow',   // ★[CLOSE_BOW 2026-09-26] 108 · 본식 끝 두 분 인사
  'fx-free',   // ★[GROUP_PHOTO 2026-09-26] 109 · 골라 트는 판 «자유 사진»
  'end-1c-thanks-nomeal',   // ★[PHOTO_THANKS 2026-09-26] 110 · 식사 없는 날 감사 인사(콘솔 전용)
  'bridge-b3-clap-thanks', 'bridge-b4-breath', 'bridge-b5-video-out', 'bridge-b6-lighter',   /* ★[BRIDGE_LINK 2026-10-03] 111~114 · 이음말 넷 */
  ...[2, 3, 4].flatMap((e) => ['1-arrival', '2-10min', '3-5min', '4-1min'].map((t) => 'guest-ex' + e + '-' + t)),   /* ★[GUEST_EX_NAR 2026-10-06] 115~126 · 하객 맞이 나레이션 예시 2~4 */
  'narr-vow-in-b',   /* ★[VOW_FIRST 2026-10-06] 127 · 서약 여는 말 · 신부부터 */
  'narr-prevideo-in-ex2', 'narr-prevideo-in-ex3', 'narr-prevideo-in-ex4',
  'narr-table-in',   /* ★[TABLE_GREET_1008 2026-10-08] 131 · 테이블 인사 여는 말 */
  'narr-entry-bow-ex2' /* [BASE_SWAP_1023] 132 = 잔잔 칩 */,   /* ★[MATJEOL_1011 2026-10-11] 132 · 입장 끝 맞절 */   /* ★[PV_EX_NAR 2026-10-07] 128~130 · 식전 영상 소개 나레이션 예시 2~4 */
  'narr-thanks-in',   /* ★[THANKS_IN_VOW 2026-10-11 · THANKS_SWAP_1122] 133 · 감사문 여는 말(감사 인사 자리의 감사문 판) */
  'narr-declare-in-gdad', 'narr-declare-in-bdad', 'narr-declare-in-friend',   /* ★[DECLARE_BY_PERSON 2026-10-12] 134~136 · 성혼 선언 여는 말 · [DECLARE_ANYONE] 134 · 135 는 RETIRED(번호 보존) */
  'narr-open', 'narr-candle-bow', 'narr-candle-bow-four', 'narr-candle-out-formal', 'narr-tribute-name', 'narr-tribute-pair', 'tribute-call', 'narr-entry-arrive', 'tribute-call-say',
  'narr-candle-bow-fathers', 'narr-candle-bow-others',
  'narr-open-ex2', 'narr-open-ex3', 'narr-open-ex4', 'narr-candle-in-mothers' /* [BASE_SWAP_1023] 151 = 기본 */, 'narr-candle-in-mothers-ex3',
  'narr-candle-in-mothers-ex4', 'narr-candle-in-fathers-ex2', 'narr-candle-in-fathers-ex3', 'narr-candle-in-parents-ex2', 'narr-candle-in-parents-ex3',
  'narr-candle-in-parents-ex4', 'narr-candle-in-others-ex3', 'narr-entry-bow' /* [BASE_SWAP_1023] 160 = 기본 */, 'narr-entry-bow-ex3', 'narr-entry-bow-ex4',
  'narr-vow-in-ex2', 'narr-vow-in-ex3', 'narr-vow-in-ex4', 'narr-vow-in-b-ex2', 'narr-vow-in-b-ex3',
  'narr-vow-in-b-ex4', 'narr-ring-in-ex2', 'narr-ring-in-ex3', 'narr-declare-family-out-ex2', 'narr-bless-mid-ex2',
  'narr-bless-mid-ex3', 'narr-free-in-speech-ex2', 'narr-free-in-speech-ex3', 'letter-each-ex2', 'letter-each-ex3',
  'narr-letter-end-ex2', 'narr-tribute-name-ex2', 'narr-tribute-name-ex3', 'narr-tribute-name-ex4', 'tribute-in-ex3',
  'tribute-call-ex3', 'tribute-out-ex4', 'narr-close-bow-ex2', 'narr-close-bow-ex3', 'narr-close-bow-ex4',
  'toast-toast-ex2', 'toast-toast-ex3', 'narr-table-in-ex2',
  'narr-candle-in-fathers-ex4', 'narr-candle-in-others-ex2', 'narr-ring-in-ex4', 'narr-bless-mid-ex4', 'narr-bless-end-ex4', 'narr-free-in-speech-ex4',
  'narr-declare-family-out-ex3', 'narr-declare-family-out-ex4', 'letter-each-ex4', 'narr-letter-end-ex4',
  'narr-ring-out-ex4', 'narr-song-ex2', 'narr-table-in-ex3', 'narr-song-ex3', 'narr-song-ex4', 'narr-bless-end-ex3', 'toast-toast-ex4', 'narr-welcome-in-ex2', 'narr-song-ex5', 'narr-song-end', 'narr-candle-out-ex2', 'narr-candle-out-ex3', 'narr-candle-out-ex4', 'narr-welcome-in-ex3', 'narr-welcome-in-ex4', 'narr-ring-out-ex2', 'narr-ring-out-ex3', 'narr-declare-in-friend-ex2', 'narr-close-ex2', 'narr-close-ex3', 'narr-close-ex4', 'narr-table-in-ex4', 'narr-table-in-ex5', 'narr-candle-in-others-ex4', 'narr-vow-out-ex2', 'narr-vow-out-ex3', 'narr-vow-out-ex4', 'narr-thanks-in-ex2', 'narr-thanks-in-ex3', 'narr-declare-in-friend-ex3', 'narr-declare-in-friend-ex4', 'narr-bless-end-ex2', 'letter-parent-ex2', 'letter-parent-ex3', 'letter-parent-ex4', 'tribute-in-ex2', 'tribute-in-ex4', 'tribute-call-ex2', 'tribute-call-ex4', 'tribute-call-say-ex2', 'tribute-call-say-ex3', 'tribute-call-say-ex4', 'bridge-b7-entry-ready', 'bridge-b8-face-guests', 'bridge-b9-declare-seat', 'bridge-b10-speech-clap', 'bridge-b11-song-light', 'bridge-b12-tribute-calm', 'bridge-b13-toast-stay', 'narr-song-end-friend', 'narr-open-ex5', 'narr-entry-bow-ex5', 'narr-ring-out-ex9', 'narr-tribute-name-ex5', 'bridge-b9-declare-seat-end', 'tribute-hug', 'narr-open-ex6', 'narr-entry-bow-ex6', 'narr-tribute-name-ex6', 'narr-thanks-in-ex4', 'narr-prevideo-out', 'narr-photo-free', 'bridge-b14-candle-name', 'narr-photo-upload', 'narr-photo-pre', 'narr-photo-pre-meal', 'narr-declare-in-friend-gdad', 'narr-declare-in-friend-bdad', 'narr-declare-in-friend-gmom', 'narr-declare-in-friend-bmom', 'narr-declare-in-friend-ex2-gdad', 'narr-declare-in-friend-ex2-bdad', 'narr-declare-in-friend-ex2-gmom', 'narr-declare-in-friend-ex2-bmom', 'narr-declare-in-friend-ex3-gdad', 'narr-declare-in-friend-ex3-bdad', 'narr-declare-in-friend-ex3-gmom', 'narr-declare-in-friend-ex3-bmom', 'narr-declare-in-friend-ex4-gdad', 'narr-declare-in-friend-ex4-bdad', 'narr-declare-in-friend-ex4-gmom', 'narr-declare-in-friend-ex4-bmom', 'bridge-b9-declare-seat-end-gdad', 'bridge-b9-declare-seat-end-bdad', 'bridge-b9-declare-seat-end-gmom', 'bridge-b9-declare-seat-end-bmom' /* [DECL_TITLE_1031] 267 ~ 286 */, 'narr-closing', 'narr-closing-guide', 'narr-closing-soft', 'narr-closing-soft-guide', 'narr-closing-meal' /* [CLOSING_LINE_1031] 287 ~ 291 */, 'narr-closing-nt', 'narr-closing-guide-nt', 'narr-closing-soft-nt', 'narr-closing-soft-guide-nt', 'narr-closing-meal-nt', 'guest-w-arrival', 'guest-w-arrival-guide', 'guest-w-10m-n10', 'guest-w-10m-n10-mgr', 'guest-w-10m-n10-mg', 'guest-w-10m-n10-mr', 'guest-w-10m-n10-m', 'guest-w-10m-n15', 'guest-w-10m-n15-mgr', 'guest-w-10m-n15-mg', 'guest-w-10m-n15-mr', 'guest-w-10m-n15-m', 'guest-w-10m-n20', 'guest-w-10m-n20-mgr', 'guest-w-10m-n20-mg', 'guest-w-10m-n20-mr', 'guest-w-10m-n20-m', 'guest-w-5m-online', 'guest-w-1m', 'guest-w-1m-online', 'after-photo', 'after-photo-guide', 'after-photo-cafe', 'after-photo-cafe-guide', 'after-photo-resv-guide', 'after-photo-resv', 'after-photo-meal-guide', 'after-photo-meal' /* [CLOSING_SRC_1031] 292 ~ 296 */ /* [END_FLOW_1030] 265 · 266 */, 'narr-closing-nt-nc', 'narr-closing-guide-nt-nc', 'narr-closing-soft-guide-nt-nc', 'narr-closing-meal-nt-nc' /* ★[CLOSING_CHEER_195] 325 ~ 328 */,
  'guest-w-5m-mgr', 'guest-w-5m-mg', 'guest-w-5m-mr', 'guest-w-5m-m', 'guest-w-5m-g', 'guest-w-5m-mgr-online', 'guest-w-5m-mg-online', 'guest-w-5m-mr-online', 'guest-w-5m-m-online', 'guest-w-5m-g-online',
  'narr-closing-mealnr', 'narr-closing-mealnr-nt', 'narr-closing-mealnr-nt-nc', 'narr-closing-mealr', 'narr-closing-mealr-nt', 'narr-closing-mealr-nt-nc', 'guest-w-10m-n10-meal', 'guest-w-10m-n15-meal', 'guest-w-10m-n20-meal' /* ★[INFO_SPLIT_200] 329 ~ 347 */, 'guest-w-10m-n10-short', 'guest-w-10m-n10-short-meal', 'narr-welcome-in-face' /* ★[K3_SHORT_1106] 348 · 349 */, 'midvideo-in-thanks', 'midvideo-in-story', 'midvideo-in-plain', 'midvideo-out-thanks', 'midvideo-out-story' /* ★[MID17_CLIPS_1107] 351 ~ 355 */, 'guest-w5-meal', 'guest-w5-meal-online' /* ★[W5M_FIX_1107] 356 · 357 */, 'bless-one-gf', 'bless-one-bf', 'bless-one-gm', 'bless-one-bm', 'bless-first-gf', 'bless-first-bf', 'bless-first-gm', 'bless-first-bm', 'speech-gfr', 'speech-bfr', 'speech-gfa', 'speech-bfa', 'speech-cfr', 'song-who-gfr', 'song-who-bfr', 'song-who-gfa', 'song-who-bfa', 'song-who-cfr', 'song-self-g', 'song-self-b', 'song-self-c' /* ★[NARR_ROLE_1115] 358 ~ 378 «누가» 줄(덕담 한 분 · 첫 분 · 축사 · 축가 · 두 분 직접) */, 'speech-none', 'song-none', 'clap-speech', 'clap-song', 'clap-self', 'narr-vow-in-face', 'narr-open-online' /* ★[NARR_GO_1122] 384 · 385 */, 'narr-close-bow-online', 'narr-close-bow-ex2-online', 'narr-close-bow-ex3-online', 'narr-close-bow-ex4-online' /* ★[CLOSE_C_GO_1122] 386 ~ 389 */, 'guest-w-arrival-host' /* ★[HOST_ARRIVAL_1205] 390 */ /* ★[ROLE_SHIP_1117] 379 ~ 383 안 고른 날 둘 · 뒤 붙임 박수 셋 */];   /* ★[REVIEW24_1019 검토 132 덧 2] 257 ~ 261 */   /* ★[REVIEW5_1018 인스타 섹션 검토 5판] 224 ~ 244 */   /* ★[REVIEW4_1018 인스타 섹션 검토 4판] 211 ~ 223 */   /* ★[REVIEW23_1018 인스타 섹션 검토 2 · 3판] 209 · 210 */   /* ★[REVIEW1_1018 인스타 섹션 검토] 207 · 208 */   /* ★[R10_SRC_1018 라운드 10] 204 ~ 206 */   /* ★[NARR_R9_1018 라운드 9] 201 ~ 203 */   /* ★[NARR_LOOP_1018 첫 판] 197 ~ 200 */   /* ★[T3_OK_1017] 191 ~ 196 자료 T3 예시 여섯 */   /* ★[EX_MANY_1017] 148 ~ 190 나레이션 멘트 예시 2 ~ 4(43) */   /* ★[CANDLE_CALL_SRC_1016] 146 · 147 */   /* ★[TRIB_CALL_SAY_1014] 145 */   /* ★[OPEN_DECL_1014 · CANDLE_CALL_1014 · CANDLE_TONE_1014 · TRIB_NAME_1014 · ENTRY_ARRIVE_1014] 137~144 */
ok('FILES 맨 끝 89~390 이 새 줄 302개(390 = 지인 사회자 날 하객 입장 때 · HOST_ARRIVAL_1205 · 386 ~ 389 = 온라인 날 폐식 인사 · CLOSE_C_GO_1122 · 384 · 385 = 잘라 붙인 판 · NARR_GO_1122 · 379 ~ 383 = «누가» 안 고른 날 · 뒤 붙임 박수 · ROLE_SHIP_1117 · 358 ~ 378 = «누가» 줄 · NARR_ROLE_1115 · 356 · 357 = 5분 전 식사 판 · W5M_FIX_1107 · 351 ~ 355 = 식중 영상 · MID17_CLIPS_1107 · 350 = 맞절 → 감사 인사 기본 첫머리 · SEAM_WORD_1107 · 348 · 349 = 10분 미만 본식의 10분 전 판 · K3_SHORT_1106 · 329 ~ 347 = 5분 전 경로 · 사진 판 · 마무리 식사 판 · 10분 전 식사 판 · INFO_SPLIT_200 · 325 ~ 328 = 마무리 멘트 «다정하게» 날 · CLOSING_CHEER_195 · 297 ~ 324 = 하객 맞이 · 촬영 후 안내 · GUEST_WELCOME_191 · AFTER_PHOTO_191 · 292 ~ 296 = 마무리 멘트 감사 없이 · CLOSING_SRC_1031 · 287 ~ 291 = 마무리 멘트 · CLOSING_LINE_1031 · 267 ~ 286 = 성혼 선언 호칭 판 · DECL_TITLE_1031 · 265 · 266 = 사진 전 안내 · END_FLOW_1030 · 148 ~ 190 = 나레이션 멘트 예시 · EX_MANY_1017 · 191 ~ 196 = 자료 T3 예시 · T3_OK_1017 · 197 ~ 200 = 자료 루프 첫 판 · NARR_LOOP_1018 · 201 ~ 203 = 라운드 9 · NARR_R9_1018 · 204 ~ 206 = 라운드 10 · R10_SRC_1018 · 207 · 208 = 인스타 섹션 검토 · REVIEW1_1018 · 209 · 210 = 인스타 섹션 검토 2 · 3판 · REVIEW23_1018 · 211 ~ 223 = 인스타 섹션 검토 4판 · REVIEW4_1018 · 224 ~ 244 = 인스타 섹션 검토 5판 · REVIEW5_1018 · 251 ~ 254 = 검토 7판 · REVIEW7_1018 · 255 · 256 = 검토 112 · 124 · REC_NEXT_APPLIED_1018)', JSON.stringify(C.FILES.slice(88)) === JSON.stringify(NEW));

/* ★★[THANKS_SWAP_1122 2026-11-22 사장님 «추천대로»] 감사 인사 ↔ 감사문 둘 중 하나 — 옛 [THANKS_IN_VOW 10-11] «서약 카드 안 감사문» 검사 은퇴(새 기대로 바꿈).
   서약 카드는 늘 서약(vowKind 는 읽지 않는다 · 옛 초안의 «서약 + 감사문»만 감사문 판으로 옮긴다) · 감사문 = welcome 자리 · 여는 말 133 → 신랑 먼저, 신부 다음으로 → 마지막 한 문장(THANKSBOTH) 함께 · 맺는 말 없음 · 다음 순간 디렉터 GO */
{
  const on = {}; O.PICKABLE.forEach((k) => { on[k] = 1; });
  const D = require(P('assets/ritual-data.js'));
  const ST = require(P('assets/ritual-story.js'));
  const by = (k) => (S, mode) => { const r = C.build({ course: 'open', on, ...S }, { mode: mode || 'console' }); const i = r.cues.findIndex((x) => x.k === k); let j = i; while (j > -1 && j + 1 < r.cues.length && r.cues[j + 1].k === k) j++; return { v: r.cues.filter((x) => x.k === k && !/^bridge-/.test(x.slug || '')), next: i < 0 ? null : r.cues[j + 1], all: r.cues }; };   // 이음말(B8 · 앞 순간 k 를 진다)은 뺀 순간 큐
  const vc = by('vow'), wc = by('welcome');
  const LIVE_EACH = '하객 쪽을 보고 신랑 먼저, 신부 다음으로 감사문 낭독 · 마지막 한 문장은 함께';
  ok('[THANKS_SWAP_1122] 감사문 판 = 감사 인사 자리(welcome) 큐 하나 · 133 · 블록 «감사문» · 신랑 먼저(first g · 장면 열쇠 = ritual-story LIVE) · 함께 읽는 한 문장 = THANKSBOTH · 맺는 말 없음 · 다음 순간 디렉터 GO «마지막 한 문장을 함께 읽고 나면»', (() => {
    const a = wc({ welcomeKind: 'thanks' }), c = a.v[0];
    return a.v.length === 1 && c.k === 'welcome' && c.file === '133_narr-thanks-in' && c.text === D.NARR.thanksIn && c.blockN === '감사문' && c.live && c.live.peak === true
      && c.live.t === LIVE_EACH && c.live.tv === LIVE_EACH && c.live.first === 'g' && !!(ST.LIVE || {})[LIVE_EACH]
      && JSON.stringify(c.live.both) === JSON.stringify(D.THANKSBOTH) && D.THANKSBOTH.length === 1 && /감사문/.test(c.live.fallback)
      && a.next && a.next.fire === 'manual' && a.next.hint === '마지막 한 문장을 함께 읽고 나면' && !a.all.some((x) => x.slug === 'narr-welcome-in'); })(), '(ritual-story LIVE 키 확인 포함)');
  ok('[THANKS_SWAP_1122] 감사문 판과 서약은 함께 — 서약은 그대로 13 · 14 · VOWBOTH · 감사문(133)은 서약보다 앞(맞절 바로 뒤) · 맞절 → B8 하객 쪽으로(디렉터 GO «맞절을 마치면») → 133', (() => {
    const a = wc({ welcomeKind: 'thanks' }), v = vc({ welcomeKind: 'thanks' }), sl = a.all.map((x) => x.slug), im = a.all.findIndex((x) => x.k === 'matjeol');
    return v.v.length === 2 && v.v[0].file === '13_narr-vow-in' && v.v[1].file === '14_narr-vow-out' && JSON.stringify(v.v[0].live.both) === JSON.stringify(D.VOWBOTH)
      && sl.indexOf('narr-thanks-in') > -1 && sl.indexOf('narr-thanks-in') < sl.indexOf('narr-vow-in') && a.all[im + 1] && a.all[im + 1].slug === 'bridge-b8-face-guests' && a.all[im + 1].hint === '맞절을 마치면' && a.all[im + 2] && a.all[im + 2].slug === 'narr-thanks-in'; })());
  ok('[THANKS_SWAP_1122] 서약 카드 vowKind 는 읽지 않는다 — 서약을 담지 않은 초안 · 모르는 값 · «vow»는 서약 그대로(13 · 14) · 감사 인사(11 계열)도 그대로', ['vow', undefined, 'x'].every((k) => {
    const a = vc(k === undefined ? {} : { vowKind: k }), w = wc(k === undefined ? {} : { vowKind: k }); return a.v.length === 2 && a.v[0].file === '13_narr-vow-in' && a.v[1].file === '14_narr-vow-out' && w.v.length === 1 && w.v[0].blockN === '감사 인사'; }));
  ok('[THANKS_SWAP_1122] 옛 초안(서약 카드에서 감사문 · vowKind thanks + 서약 담음) → 감사문 판으로 옮긴다(서약 빠짐 · 133 · 서약 글 = 감사문 글 · 있던 감사 인사 글은 보관 칸) · 엔진 norm 은 넘긴 S 를 바꾸지 않는다', (() => {
    const S0 = { course: 'open', on: { vow: 1, welcome: 1, ring: 1 }, vowKind: 'thanks', tx: { 'vow.g': '감사합니다 신랑', 'vow.b': '감사합니다 신부', 'welcome.g': '인사 신랑' }, vowText: '옛 감사문' };
    const keep = JSON.stringify(S0), cs = C.build(S0, { mode: 'console' }).cues, n = C.norm(JSON.parse(keep));
    const m = O.thanksMigrate(JSON.parse(keep));
    return JSON.stringify(S0) === keep && cs.some((x) => x.slug === 'narr-thanks-in' && x.k === 'welcome') && !cs.some((x) => x.k === 'vow') && n.welcomeKind === 'thanks' && !('vowKind' in n)
      && !m.on.vow && m.on.welcome === 1 && m.on.ring === 1 && m.welcomeKind === 'thanks' && !('vowKind' in m) && m.tx['welcome.g'] === '감사합니다 신랑' && m.tx['welcome.b'] === '감사합니다 신부' && m.tx['welcomeAlt.g'] === '인사 신랑' && !m.tx['vow.g'] && m.welcomeText === '옛 감사문' && !m.vowText; })());
  ok('[THANKS_SWAP_1122 · VOW_GROOM_FIRST_1122] 옛 저장분 신부부터(b)도 신랑부터 — 감사문(감사 인사 자리) · 서약 여는 말 13(127 아님)', (() => {
    const e = wc({ welcomeKind: 'thanks', vowHow: 'each', vowFirst: 'b' }).v[0].live, al = wc({ welcomeKind: 'thanks', vowHow: 'alt', vowFirst: 'b' }).v[0].live, v = vc({ vowFirst: 'b' }).v[0];
    return e.t === LIVE_EACH && e.first === 'g' && al.t === LIVE_EACH && al.first === 'g' && v.file === '13_narr-vow-in' && v.live.first === 'g'; })());
  ok('[THANKS_SWAP_1122] 시간 · 할 일 · 이름 · 설명 · 말하는 자리 글 — 감사문 판 = 감사문 몫(THANKS_TIME) · 서약은 늘 서약', (() => {
    const T = { course: 'open', on: { welcome: 1, vow: 1 }, welcomeKind: 'thanks' }, G = { course: 'open', on: { welcome: 1, vow: 1 } };
    return JSON.stringify(O.partsOf('welcome', T)) === JSON.stringify(O.THANKS_TIME) && JSON.stringify(O.partsOf('welcome', G)) === JSON.stringify(O.TIME.welcome)
      && JSON.stringify(O.partsOf('vow', T)) === JSON.stringify(O.partsOf('vow', G))
      && /^감사문 · 한 분 300자쯤/.test(O.prepOf('welcome', T)[0][1]) && /^감사 인사 /.test(O.prepOf('welcome', G)[0][1]) && /^서약문 · /.test(O.prepOf('vow', { vowKind: 'thanks' })[0][1])
      && O.nameOf('welcome', T) === '감사문' && O.nameOf('welcome', G) === '감사 인사' && O.nameOf('vow', { vowKind: 'thanks' }) === '혼인 서약'
      && /감사문/.test(O.oneOf('welcome', T)) && O.oneOf('welcome', G) === O.CARDS.welcome.one && O.oneOf('vow', { vowKind: 'thanks' }) === O.CARDS.vow.one
      && /하객께 감사문/.test(O.talkOf('welcome', T)) && /감사 인사를 해요/.test(O.talkOf('welcome', G)) && /서약을 읽어요/.test(O.talkOf('vow', { vowKind: 'thanks' }))
      && /감사문/.test(O.tileOf('welcome', T)) && O.sampleOf('welcome', T).slug === 'narr-thanks-in' && O.sampleOf('welcome', G).slug === 'narr-welcome-in' && !O.CARDS.vow.oneT; })());
  ok('[THANKS_SWAP_1122] 멘트 예시 — 감사문 멘트는 감사 인사 자리(at welcome) · 감사문 판에만 · 감사 인사 멘트는 감사문 판에 없다 · 서약 멘트는 늘', (() => {
    const T = { course: 'open', on: { welcome: 1, vow: 1 }, welcomeKind: 'thanks' }, G = { course: 'open', on: { welcome: 1, vow: 1 }, vowKind: 'thanks' };
    return O.NAR_EX.thanks.at === 'welcome' && [1, 2, 3].every((n) => O.narExOk(T, 'thanks', n) && !O.narExOk(G, 'thanks', n) && !O.narExOk(T, 'welcome', n) && O.narExOk(G, 'welcome', n) && O.narExOk(T, 'vow', n) && O.narExOk(G, 'vow', n)); })());
  ok('[THANKS_SWAP_1122] 판 바꾸기(thanksSet) — 다른 판 글은 welcomeAlt 칸에 보관했다 되돌린다(글 · 현장 체크 · 끝 신호) · 같은 판이면 그대로', (() => {
    const S = { tx: { 'welcome.g': '인사 신랑', 'welcome.b': '인사 신부' }, mkc: { 'welcome.b': 1 }, cueSig: { 'welcome.b': '끝' } };
    O.thanksSet(S, true); const a = JSON.stringify([S.welcomeKind, S.tx['welcome.g'], S.tx['welcomeAlt.g'], S.tx['welcomeAlt.b'], S.mkc['welcome.b'], S.mkc['welcomeAlt.b'], S.cueSig['welcomeAlt.b']]);
    S.tx['welcome.g'] = '감사문 신랑'; O.thanksSet(S, true); O.thanksSet(S, false);
    return a === JSON.stringify(['thanks', '', '인사 신랑', '인사 신부', 0, 1, '끝']) && !S.welcomeKind && S.tx['welcome.g'] === '인사 신랑' && S.tx['welcome.b'] === '인사 신부' && S.tx['welcomeAlt.g'] === '감사문 신랑' && S.mkc['welcome.b'] === 1 && S.cueSig['welcome.b'] === '끝'; })());
  ok('[THANKS_SWAP_1122] 미리듣기 주소가 판 이름을 옮긴다(welcomeKind thanks · 모르는 값은 greet)', (() => { const w = {}; new Function('window', fs.readFileSync(P('assets/ritual-preview-link.js'), 'utf8'))(w); const pk = w.RitualPreviewLink.pick;
    return w.RitualPreviewLink.KEYS.indexOf('welcomeKind') > -1 && pk({ welcomeKind: 'thanks' }).welcomeKind === 'thanks' && pk({ welcomeKind: 'zz' }).welcomeKind === 'greet'; })());
}
/* [PV_EX_NAR 2026-10-07] 식전 영상 소개 — 나레이션 판만 예시를 따른다 · 두 분 목소리 판은 90 슬러그 그대로(두 분 소리를 물린다) · 모르는 값은 0 */
ok('[PV_EX_NAR] 식전 영상 소개 나레이션 예시 2~4 → 128~130 · 두 분 목소리 판은 90 · 모르는 값은 90', (() => {
  const g = (S) => C.build(S, { mode: 'console' }).cues.filter((c) => c.k === 'prevideo').map((c) => c.slug + ':' + c.file).join(',');
  const f = (n) => C.FILES.indexOf(n) + 1;
  return g({ course: 'open', on: { prevideo: 1 }, pvEx: 2 }).indexOf('narr-prevideo-in-ex3') === 0 && f('narr-prevideo-in-ex3') === 129
    && g({ course: 'open', on: { prevideo: 1 }, pvEx: 2, pvVoice: 'couple' }).indexOf('narr-prevideo-in:') === 0
    && g({ course: 'open', on: { prevideo: 1 }, pvEx: 9 }).indexOf('narr-prevideo-in:') === 0;
})());
/* [GUEST_EX_NAR 2026-10-06] 나레이션 판만 예시를 따른다 · 두 분 목소리 판은 그대로 · 예시 2~4 는 89 판 없이(1분 전 첫 줄이 «곧 문이 열리고»가 아니다) · 모르는 값은 0 */
ok('[GUEST_EX_NAR · GUEST_WELCOME_191] 새 코스 나레이션 판은 예시 칩과 상관없이 297 ~ 316 판 · 두 분 목소리 판은 01 · 02 · 04 그대로', (() => {
  const g = (S) => C.build(S, { mode: 'console' }).cues.filter((c) => c.k === 'guest' && c.slug !== 'narr-open' && !/^bridge-/.test(c.slug)).map((c) => c.slug).join(',');   // [BRIDGE_MORE_1018] 입장 앞 이음말(B7)은 앞 순간(여기선 하객 맞이 · 개식) 끝에 붙는다   // [OPEN_DECL_1014] 개식 선언(137)은 하객 맞이 끝에 늘 · 예시 · 목소리와 상관없다(아래 한 줄)
  const op = (S) => C.build(S, { mode: 'console' }).cues.filter((c) => c.k === 'guest' && !/^bridge-/.test(c.slug)).map((c) => c.slug).pop() === 'narr-open';
  return g({ course: 'open', on: { prevideo: 1 }, guestEx: 2 }) === g({ course: 'open', on: { prevideo: 1 }, guestEx: 0 })   /* ★[GUEST_WELCOME_191 검토 191] 새 코스 나레이션 판은 예시 칩을 읽지 않는다(한 문안 · 마이페이지 값으로 판) */
    && /^guest-w-arrival-guide,guest-w-10m-(n10-short|n\d+),guest-3-5min,guest-w-1m$/.test(g({ course: 'open', on: { prevideo: 1 }, guestEx: 0 }))   /* [INFO_SPLIT_200] 하객 안내 날 5분 전 = 333(사진 줄) */
    && g({ course: 'open', on: {}, guestEx: 2, guestVoice: 'couple' }) === 'guest-1-arrival,guest-2-10min,guest-3-5min,guest-4-1min'   /* [GUIDE_ALWAYS_202] 두 분 목소리 판도 사진 올리기 안내(5분 전 자리)가 늘 · ★[B2_FIX_NA_28 2026-11-06] 나레이션 판과 같은 판 고르기(333) */
    && g({ course: 'open', on: {}, guestEx: 2, guestVoice: 'couple', guide: 0 }) === 'guest-1-arrival,guest-2-10min,guest-3-5min,guest-4-1min'   /* ★[B2_FIX_NA_28] 하객 안내를 끈 날에도 사진 안내(확정 규칙) · 종전엔 5분 전이 없었다 */
    && g({ course: 'open', on: {}, guestVoice: 'couple', meal: 1, mealFull: 1, resv: '13:30' }) === 'guest-1-arrival,guest-2-10min,guest-w5-meal,guest-4-1min'   /* [B2_FIX_NA_28] 식사 날 = 장소 · 예약 경로 + 사진 */
    && g({ course: 'open', on: {}, guestVoice: 'couple', meal: 1, mealFull: 1, guide: 0 }) === 'guest-1-arrival,guest-2-10min,guest-w5-meal,guest-4-1min' /* [MEAL_NODIR_1107] 옛 기대 -m */
    && op({ course: 'open', on: {}, guestEx: 2, guestVoice: 'couple' }) && op({ course: 'open', on: { prevideo: 1 }, guestEx: 2 }) && !C.build({ course: 'family' }, { mode: 'console' }).cues.some((c) => c.slug === 'narr-open')
    && g({ course: 'open', on: {}, guestEx: 9 }).startsWith('guest-w-arrival');   /* [GUEST_WELCOME_191] 모르는 값도 새 판 */
})());
/* [BRIDGE_LINK 2026-10-03] 이음말은 새 코스에서만 · 이웃 두 순간이 다 있을 때만 */
{
  const sl = (S, m) => C.build(S, { mode: m || 'console' }).cues.map((c) => c.slug);
  /* ★[CAKE_OLD_OFF_1017] 케이크(옛 초안 포함)가 돌지 않아 부모님께 인사 · 편지 뒤 본식 순간이 없다 — B4(숨 고르기) · B6(가벼운 순서로)는 이제 안 나간다(소리는 FILES 에 둔다) */
  const full = { course: 'open', on: { welcome: 1, vow: 1, ring: 1, declare: 1, tribute: 1, free: 1, letter: 1, cake: 1, toast: 1 }, freeWhat: 'video' };
  const a = sl(full), at = (s) => a.indexOf(s);
  ok('[BRIDGE_LINK · CAKE_OLD_OFF_1017] 다 담은 판(옛 초안 케이크 포함) — 선언 뒤 B3 · 영상 뒤 B5 없음(B5_OFF_1023 · 디렉터 GO) · 인사 뒤는 닫는 인사라 B4 없음 · B6 없음 [HEART_ORDER_1012]',
    (at('bridge-b9-declare-seat-end') === at('narr-declare-family-out') + 1 ? at('bridge-b3-clap-thanks') === at('bridge-b9-declare-seat-end') + 1 : at('bridge-b3-clap-thanks') === at('narr-declare-family-out') + 1) /* ★[NARR_GO_1122 ④] 자리로(255) → 정말 고맙습니다(111) */ && at('bridge-b4-breath') < 0   /* [DECLARE_BY_PERSON] 선언 박수는 맺는 말 57 뒤 */
    && at('bridge-b5-video-out') < 0 && at(((O.MID_TONE || {}).plain || [])[0]) > -1 /* ★[SPEECH_SONG_1115 · NARR_ROLE_1115] 옛 영상 갈래 → 식중 영상 353(옛 기대 58) */ && at('bridge-b6-lighter') < 0, a.join(' '));   /* ★B5 «영상은 여기까지입니다» 금지 — 2026-10-23 검토 151-1 4) [B5_OFF_1023] */
  { const nt = sl(Object.assign({}, full, { on: Object.assign({}, full.on, { tribute: 0 }) }));   /* [HEART_ORDER_1012] 인사를 안 담으면 편지 바로 뒤가 (옛) 케이크 — 케이크가 안 돌아 B6 도 없다 */
    ok('[BRIDGE_LINK · CAKE_OLD_OFF_1017] 인사를 안 담고 케이크를 담아 둔 옛 초안도 편지 뒤 B6 없음 [HEART_ORDER_1012]', nt.indexOf('bridge-b6-lighter') < 0 && !nt.some((x) => /cake/.test(x)), nt.join(' ')); }
  ok('[BRIDGE_LINK] 옛 코스에는 없다', !sl({ course: 'damback' }).some((s) => /^bridge-b/.test(s)));
  ok('[BRIDGE_LINK] 준비한 것이 영상이 아니면 B5 없음', !sl(Object.assign({}, full, { freeWhat: 'speech' })).includes('bridge-b5-video-out'));
  const noCake = sl(Object.assign({}, full, { on: Object.assign({}, full.on, { cake: 0 }) }));
  ok('[BRIDGE_LINK] 편지 바로 뒤가 케이크가 아니면 B6 없음', !noCake.includes('bridge-b6-lighter'), noCake.join(' '));
  const last = sl({ course: 'open', on: { declare: 1 } });
  ok('[BRIDGE_LINK] 뒤에 순간이 없으면(닫는 인사만) B3 없음', !last.includes('bridge-b3-clap-thanks'), last.join(' '));
  const pv = C.build(full, { mode: 'console' }).cues, b3 = pv.find((c) => c.slug === 'bridge-b3-clap-thanks');
  { const i9 = pv.findIndex((c) => c.slug === 'bridge-b3-clap-thanks'), f1 = pv[i9 - 1] && /^bridge-b9-declare-seat/.test(pv[i9 - 1].slug) ? pv[i9 - 1] : b3;   /* ★[NARR_GO_1122 ④] 박수 뒤 첫 줄 = 255(있으면) */
    ok('[BRIDGE_LINK] 박수 뒤 첫 줄은 디렉터 GO(CLAP_GO)', !!b3 && !!f1 && f1.fire === 'manual'); }
}
/* ★[CLOSE_BOW 2026-09-26] 108 은 옛 코스에도 나온다 — 26(narr-close) 글이 «본식을 마칩니다»를 108 로 넘겨서, 108 을 빼면 옛 코스가 끝맺음 없이 사진으로 간다.
   (사장님 결정 3-1 CLAP_FEW 도 옛 코스 줄(16 · 20 · 24)을 바꿨다 — Q1 ② «옛 코스 소리 그대로»는 사장님 결정 둘에 한해 물러난다) */
/* [PHOTO_THANKS 2026-09-26 사장님 결정] 110(식사 없는 날 감사 인사)도 옛 코스에 나온다 — 사진 뒤 흐름은 코스와 상관없이 같다(옛 45 배웅도 모든 코스에 나왔다). */
/* ★[DECLARE_BY_PERSON 2026-10-12 사장님 «성혼 선언은 나레이션이 하지 않을 거야»] 옛 코스도 선언 여는 말(134~136)이 나온다 — 나레이션은 어떤 코스에서도 선언하지 않는다(Q1 ② «옛 코스 소리 그대로»가 사장님 결정에 한해 물러나는 셋째 자리) */
ok('옛 코스 여섯 · 전 판 — 새 줄이 안 나온다(108 닫는 인사 · 110 감사 인사 · 134~136 선언 여는 말만 예외)', ['damback', 'gamdong', 'family', 'minimal', 'festive', 'record'].every((c) =>
  ['toast', 'cake', 'both'].every((t) => { const s = slugs({ course: c, toast: t, extra: { toast: 1, free: 1 }, wine: 'mix', declare: 'clap', tribute: 'bowGroom', freeWhat: 'speech' }); return s.every((x) => x === 'narr-close-bow' || x === 'end-1c-thanks-nomeal' || /^narr-declare-in-/.test(x) || NEW.indexOf(x) < 0) && s.indexOf('narr-close-bow') === s.indexOf('narr-close') - 1; })));

/* ── 7. 빌더 배선 ── */
const B = fs.readFileSync(P('order-preview.html'), 'utf8');
ok('빌더가 ritual-open.js 를 본문 스크립트보다 먼저 읽는다', B.search(/<script src="\/assets\/ritual-open\.js(\?v=[\w]+)?">/) > -1 && B.search(/<script src="\/assets\/ritual-open\.js(\?v=[\w]+)?">/) < B.indexOf('var S={course:')   /* [ASSET_V] ?v= 붙어도 */);
ok('빌더 엔진 로더도 ritual-open.js 를 엔진 앞에', /'\/assets\/ritual-open\.js','\/assets\/ritual-cue\.js'/.test(B));
ok('새 방문자 기본 코스 = open', /var S=\{course:'open'/.test(B));
ok('새 코스에선 ↑↓ 가 막힌다', /if\(isOpen\(\)\) return;   \/\/ \[OPEN_COURSE\]/.test(B));
const K = fs.readFileSync(P('assets/ritual-preview-link.js'), 'utf8');
ok('미리듣기 주소가 on · wine · tributeSay · candleWho · freeWhat · freeLen 을 싣는다', ['on', 'wine', 'tributeSay', 'candleWho', 'freeWhat', 'freeLen'].every((k) => K.indexOf(`'${k}'`) > -1));

/* ★[REVIEW28_1023 검토 152] 엔진 고침 — 화촉 맺는 말은 늘 95(입장 C 갈래 걷음) · 화촉 여는 말 첫 문장이 «촛불 · 화촉»을 말하면 B14 없음 · 기록형 코스(문 열림 없음)의 입장 E 는 F */
ok('[CANDLE_OUT_ONE_1023 · REVIEW28_1023 검토 152] 입장 C 날도 화촉 맺는 말 = narr-candle-out(140 RETIRED)', (() => { const s = C.build({ course: 'open', on: { candle: 1 }, entry: 'C' }, { mode: 'console' }).cues.map((c) => c.slug); return s.indexOf('narr-candle-out') > -1 && s.indexOf('narr-candle-out-formal') < 0 && !!C.RETIRED['narr-candle-out-formal']; })());
ok('[B14_SKIP_CANDLE_1023 · REVIEW28_1023 검토 152] 아버님 화촉(93 «… 앞날을 환하게 밝히는 촛불을 …»)엔 B14 없음 · 어머님(91)엔 있음', (() => { const b = (w) => C.build({ course: 'open', on: { candle: 1, prevideo: 1 }, candleWho: w, narEx: w === 'mothers' ? { candle: 1 } : {} /* [BASE_SWAP_1023] 어머님 뭉클 칩(91) */ }, { mode: 'console' }).cues.some((c) => c.slug === 'bridge-b14-candle-name'); const n = (w) => C.build({ course: 'open', on: { candle: 1 }, candleWho: w, narEx: w === 'mothers' ? { candle: 1 } : {} }, { mode: 'console' }).cues.some((c) => c.slug === 'bridge-b14-candle-name');
  return b('fathers') && b('mothers') && !b('others') /* ★[NARR_PR1_TEXT_1205] 93 녹음 대본 글은 «촛불»을 말하지 않아 B14 를 끼운다 · 94 «화촉점화»는 그대로 건너뜀 */ /* ★[PV_OUT_OFF_1122] 영상 바로 뒤 91 은 263 먼저(NARR_GO ⑤ 은퇴) · 첫 문장 «촛불»(93)은 그대로 없음 */ && n('fathers') && n('mothers') && !n('others') /* 영상 없는 날(개식 → 화촉)은 종전대로 */; })());
ok('[ENTRY_E_NODOOR_1023 · REVIEW28_1023 검토 152] 기록형 코스 입장 E → F(«문 뒤에서 함께 입장» 없음) · 새 코스 E 는 그대로', (() => { const e = (S) => C.build(S, { mode: 'console' }).cues.filter((c) => c.k === 'entry').map((c) => c.slug)[0]; return e({ course: 'record', entry: 'E' }) === 'entry-F' && e({ course: 'open', on: {}, entry: 'E' }) === 'entry-E'; })());

/* ★[SEAM_BLESS_1023 검토 153] 선언 박수 → 덕담 여는 말 박수(173 · 예시 3) — 식순 화면의 이음새 판정(SEAM_KEYS)에 bless 를 넣어 다음 예시로 넘긴다 */
ok('[SEAM_BLESS_1023 검토 153] 선언 박수 뒤 덕담 여는 말 173 은 박수 겹침 → seamFit 이 다음 예시로 · 식순 화면 SEAM_KEYS 에 bless', (() => {
  const T = O.applyExample({ course: 'open' }, 'family'); T.narEx.bless = 2; const c = C.moodClash(T, 'bless'); C.seamFit(T, 'bless');
  return !!c && c.k === 'bless' && O.narExOf(T, 'bless') !== 2 && !C.moodClash(T, 'bless') && /var SEAM_KEYS=\[[^\]]*'bless'/.test(fs.readFileSync(P('order-preview.html'), 'utf8')); })());
/* ★[REVIEW29_1023 검토 153] 맞절 · 감사 인사 · 서약 · 반지 · 서약 맺는 말 글 = 자료 그대로 · 선언 예시 3 이름 «엄숙하게» */
ok('[REVIEW29_1023 검토 153] 132 EE A-2 · 11 polarisians · 13 · 127 고은천 · 226 innpirit · 169 이용진 · 230 «엄숙하게»', /^이어서 신랑 신부의 맞절이 있겠습니다\..*신랑 신부, 맞절\.$/.test(O.NAR_EX.matjeol.lines['narr-entry-bow'][0]) /* [NARR_PR1_TEXT_1205] 녹음 대본 글 */ /* [BASE_SWAP_1023] EE A-2 = 예시 2 */
  && D.NARR.welcome.nar === '자리해 주신 하객들을 향한 신랑 신부의 감사 인사가 있겠습니다.' && D.NARV.welcome[0].nar === D.NARR.welcome.nar
  && /^다음은 혼인 서약의 순서가 있겠습니다\. .*신랑님, 혼인 서약을 읽어 주세요\.$/.test(D.NARR.vow.nar) && D.NARR.vow.narB === D.NARR.vow.nar.replace('신랑님, 혼인 서약', '신부님, 혼인 서약') /* [MODERN_WORDS_1024 검토 164] */ && D.NARV.vow[0].nar === D.NARR.vow.nar
  && /^아름다운 사랑의 서약이었습니다\./.test(O.NAR_EX.vow.lines['narr-vow-out'][1]) && /^먼저 신랑님께서 신부님의 손에/.test(O.NAR_EX.ring.lines['narr-ring-in'][0]) && O.NAR_EX.declare.names[2] === '엄숙하게');
/* ★[BASE_SWAP_1023 검토 156] 화촉 어머님 · 맞절 기본 ↔ 예시 2 — 기본 소리 151 · 160 · 칩 91 · 132 · 옛 초안(entryScene · exv 없음)의 «1»은 기본으로 · 새 S 의 «1»은 칩 */
ok('[BASE_SWAP_1023 검토 156] 기본 = 151 «담백하게» · 160 «격식 있게» · 칩 1 = 91 · 132 · 옛 초안의 1 은 기본 · 예시가 넣는 값은 새 차례(exv 2)', (() => {
  const b = (S) => C.build(S, { mode: 'console' }).cues.filter((c) => c.k === 'candle' && /^narr-candle-in-/.test(c.slug) || c.k === 'matjeol').map((c) => +c.no).join(',');
  return b({ course: 'open', on: { candle: 1 } }) === '151,160' && b({ course: 'open', on: { candle: 1 }, narEx: { candle: 1, matjeol: 1 } }) === '91,132'
    && b({ course: 'open', on: { candle: 1 }, entryScene: 'look', narEx: { candle: 1, matjeol: 1 } }) === '151,160' && b({ course: 'open', on: { candle: 1 }, entryScene: 'look', exv: 2, narEx: { candle: 1, matjeol: 1 } }) === '91,132'
    && b({ course: 'open', on: { candle: 1 }, entryScene: 'look', candleWho: 'fathers', narEx: { candle: 1 } }).split(',')[0] === '154'
    && O.applyExample({}, 'family').exv === 2 && O.narExOf(O.applyExample({}, 'family'), 'candle') === 1 && O.NAR_EX.candle.names({}).join() === '담백하게,뭉클하게,잔잔하게,애틋하게' && O.NAR_EX.matjeol.names[0] === '격식 있게'; })());
/* ★[REVIEW31_1023 검토 157] 라운드 2 — 01 · 02 · 09 · 131 · 213 · 257 글 · 선언 칩 «힘차게» · 분위기 · 반지 두 동작 쉼(RING_TWO_HOLD_1023) · 덕담 박수 → 축가 202 넘김(SEAM_KEEP_1018 이 이미 한다) */
ok('[REVIEW31_1023 검토 157] 01 · 02 · 09 · 131 · 213 · 257 글 · 선언 칩 «힘차게» · MOOD 밝게 3 · 뭉클 2 · 반지 둘째 동작 앞 8초 · 덕담 박수 뒤 축가 202 는 seamFit 이 넘긴다', (() => {
  const man = JSON.parse(fs.readFileSync(P('docs/plans/식순연구/타입캐스트/manifest.json'), 'utf8')), hold = (no) => { const c = man.clips.find((x) => x.no === no); return c ? c.sents.map((x) => x.after).join(',') : ''; };
  const S = { course: 'open', on: { declare: 1, bless: 1, song: 1 }, narEx: { song: 1 } }, clash = C.moodClash(S, 'song'); C.seamFit(S, 'song');
  return /신랑 신부가 정성껏 고른 목소리로 진행됩니다\. 예식이 시작될 때까지 편안히 기다려 주세요\.$/.test(D.GUEST[0][1]) && /저희가 정성껏 고른 목소리/.test(D.GUEST[0][2])   /* [FINAL_APPLY_1115 묶음 3] 01 셋째 문장 */   // [REVIEW33_1023 검토 159] 01 · 02 첫 문장은 159 에서 다시 바뀜(아래 검사)
    && / 오늘의 모습은 사진과 영상으로 마음껏 남겨, 두 사람에게 선물해 주세요\.$/.test(D.GUEST[1][1]) /* [NARR_PR1_TEXT_1205] 녹음 대본 글 */ /* [MODERN_WORDS_1024 검토 164] */ && D.ENTRY.E.nar.indexOf('신랑 신부의 입장이 있겠습니다.') < 0
    && D.NARR.tableIn.indexOf('테이블에 도착했을 때') < 0 && O.NAR_EX.candle.lines['narr-candle-out'][2] === '촛불이 밝혀졌습니다.' && /^오래 기다리셨습니다\. 바쁘신 와중에도 .*시작하겠습니다\.$/.test(O.NAR_EX.open.lines['narr-open'][4]) /* [NARR_B2_1206] 257 고른 글 */
    && O.NAR_EX.declare.names.join() === '담백하게,격식 있게,엄숙하게,힘차게' && O.MOOD.bright.narEx.declare === 3 && O.MOOD.moving.narEx.declare === 2
    && hold('169') === '8,0' && hold('170') === '8,0' /* [RETAKE_168_1030 검토 168] 170 은 두 문장(신랑 → «이번에는 신부도») · 둘째 동작 앞 8초는 그대로 */ && /,8,0$/.test(hold('193')) /* [NARR_B2_1206] 193 첫 자리 흐름 쉼 줄은 옛 글 열쇠라 hold_1206 에 보관(조립 기본 1.25) · 둘째 동작 앞 8초는 그대로 · 나가는 소리 = 고른 판 + 8초 */ && !!clash && O.narExOf(S, 'song') !== 1 && !C.moodClash(S, 'song') && /var SEAM_KEYS=\[[^\]]*'song'/.test(fs.readFileSync(P('order-preview.html'), 'utf8')); })());
/* ★[SPEECH_EX_GUIDE_1023 · SONG_OPEN_PLAIN_1023 코워크 10/23 · 외부 검토] 고객은 안내보다 예시를 따라 쓴다 — 축사 예시에 안내가 빼라는 이야기(술자리 · 전 연인 · 몰래 쓴 돈)가 없다 · 축가 여는 말이 필수처럼 들리지 않는다 */
ok('[SPEECH_EX_GUIDE_1023] 축사 참고 예시 전부 술집 · 술자리 · 기억을 잃 · 몰래 · 저금통 · 세뱃돈 · 전 연인 0건 · 안내는 «술자리 이야기는 빼 주세요» 그대로', (() => {
  const w = {}; new Function('window', fs.readFileSync(P('assets/ritual-ref.js'), 'utf8'))(w);
  const rows = w.RITUAL_REF.rows.filter((r) => /^free:speech/.test(r.key)), bad = rows.filter((r) => /술집|술자리|술을|기억을 잃|몰래|저금통|세뱃돈|전 연인|전여친|전남친/.test(r.text));
  return rows.length >= 15 && !bad.length && /술자리 이야기는 빼 주세요/.test(fs.readFileSync(P('assets/ritual-open.js'), 'utf8')); })());
ok('[SONG_OPEN_PLAIN_1023] 축가 여는 말 기본 = «두 사람의 앞날을 축복하는 축가가 있겠습니다.»(«빠질 수 없는 순서» 없음) · 식순 화면 사본 같은 글 · 칩 «담백하게»', D.NARR.song === '두 사람의 앞날을 축복하는 축가가 있겠습니다.' && !/빠질 수 없는/.test(fs.readFileSync(P('order-preview.html'), 'utf8')) && O.NAR_EX.song.names[0] === '담백하게');
/* ★[PV_PHOTO_OFF_1023 검토 158 · PV_LINK_ONE 2026-10-04 사장님 «무조건 영상»] 식전 영상은 영상만 받는다 — «사진으로 저희가 영상을 만들어요» 길을 말하는 글이 없다 */
ok('[PV_PHOTO_OFF_1023 검토 158] 식전 영상 글(카드 · 흐름 설명 · 식순 화면 · AI 상담 지식 · 콘솔 메모)에 «사진으로 저희가 · 사진을 올린 링크 · 영상으로 만들어» 0건', (() => {
  const bad = /사진으로 저희가|사진으로 영상|사진을 올린|영상으로 만들어/;
  const ST = require(P('assets/ritual-story.js')), how = ((ST.blockOf && ST.blockOf('식전 영상')) || {}).how || '';
  const files = ['assets/ritual-open.js', 'assets/ritual-story.js', 'assets/ritual-cue.js', 'api/_ritual-kb.js', 'order-preview.html'].map((f) => fs.readFileSync(P(f), 'utf8').split('\n').filter((l) => bad.test(l) && !/PV_PHOTO_OFF_1023|^\s*(\/\/|\/\*|\*)/.test(l)).length);
  return !bad.test(O.CARDS.prevideo.one) && !bad.test(how) && files.every((n) => n === 0); })());
/* ★★[REVIEW33_1023 검토 159 · ADAPT_OK_1023 사장님 2026-10-23 «자료 없는 자리는 실제 멘트를 단어 몇 개만 고쳐 써도 된다»] 하객 맞이 · 사진 올리기 · 식전 영상 격식 · 두 분 예시 · 축배 예시를 실제 자료 글로 */
ok('[REVIEW33_1023 검토 159-2] 01 · 02 · 116 · 119 · 122 · 124 · 264 = 실제 자료 글 · 130 = 대표님 새 글[FINAL_APPLY_1115] · 두 분 판은 «저희»', (() => {
  const N = O.NAR, X = C.EXTRA || {};
  return D.GUEST[0][1] === '귀한 발걸음 해 주신 여러분, 고맙습니다. 오늘 모든 안내는 신랑 신부가 정성껏 고른 목소리로 진행됩니다. 예식이 시작될 때까지 편안히 기다려 주세요.' /* [NARR_B2_1206] 묶음 2 대표님 고른 녹음 글(5SsbjD) · 두 분 판(cast)은 그대로 */   /* ★[FINAL_APPLY_1115 묶음 3 · 대본 11/15] 안내 = 문정 · 대표님 FINAL2 11/14 확정 글 01 셋째 문장 · 02 «시작됩니다» · 116 «됩니다» · 119 «고맙습니다!» · 122 «바꿔 주세요» */
    && D.GUEST[0][2] === '바쁘신 가운데 시간을 내어, 오늘 결혼식에 참석해 주셔서 감사드립니다. 오늘 모든 안내는 저희가 정성껏 고른 목소리로 진행됩니다.' && N.guestEx[0][0] !== D.GUEST[0][1]   /* [FINAL_APPLY_1115] 두 분 판은 cast 녹음 글 그대로(셋째 문장 없음) */
    && D.GUEST[1][1].indexOf('잠시 후 신랑 신부의 결혼식이 시작됩니다. ') === 0 && D.GUEST[1][2].indexOf('잠시 후 저희의 결혼식이 진행될 예정입니다. ') === 0 /* 두 분 판 cast 글 그대로 */
    && N.guestEx[0][1].indexOf('잠시 후 아름다운 두 사람의 시작을 함께하게 됩니다. ') === 0 && N.guestEx[1][0].indexOf('귀한 걸음 해 주신 여러분, 고맙습니다! ') === 0 /* [WEEKDAY_SAFE_1030] */
    && N.guestEx[1][3] === '잠시 후 예식이 시작돼요. 자리에 앉아 주시고, 휴대폰은 무음으로 바꿔 주세요.'   /* [TEXT_DOEYO_1206 CEO 07:52 ④] 122 글 = 녹음 «시작돼요» */   /* [YUKWAE_MODERN_1024] 122 다시 */
    && N.guestEx[2][1].indexOf('잠시 후 신랑 신부의 예식이 시작될 예정입니다. ') === 0 && N.pvEx[2] === '예식에 앞서 두 사람이 준비한 영상을 함께 보겠습니다.' /* ★[FINAL_APPLY_1115] 130 대표님 FINAL2 새 글 · 옛 기대(«스크린에 주목해 주시기 바랍니다» 자료 G2 121) 은퇴 */
    && /'narr-photo-upload': '여러분이 받으신 모바일 청첩장의 하객 안내를 통해 오늘 찍으신 사진을 바로 올리실 수 있습니다\.'/.test(fs.readFileSync(P('assets/ritual-cue.js'), 'utf8')); })());
ok('[REVIEW33_1023 검토 159-3 · 159-4] 두 분 예시(다정 g0 · 격식 g0 · 유쾌 g3 · 입장 E) · 축배 예시 다섯 = 새 글 · 옛 글은 _OLD 에', (() => {
  const w = {}; new Function('window', fs.readFileSync(P('assets/ritual-ref.js'), 'utf8'))(w);
  const t = (id) => (w.RITUAL_REF.rows.filter((r) => r.id === id)[0] || {}).text;
  return /\['다정하게',\["저희 커플을 위해 시간 내 함께해 주셔서 정말 감사합니다\./.test(B) && /\['격식 있게',\["이렇게 좋은 날, 저희를 축복해 주시기 위해 어려운 걸음 소중한 걸음 해 주셨습니다\./.test(B)
    && B.indexOf('"잠시 후 저희의 결혼식이 시작됩니다. 자리에 앉아 주시고, 휴대폰은 무음으로 바꿔 주시기 바랍니다."]],') > -1 /* [YUKWAE_MODERN_1024] */ && D.ENTRY.E.self.indexOf('오늘은 저희에게 평생 아름답게 기억될 것 같습니다. ') === 0
    && t('509_toast-bride') === '모든 분들과 저희의 미래를 위하여!' && t('618_toast-bride') === '저희의 행복한 결혼생활을 위하여!' && t('818_toast-bride') === '저희의 영원한 사랑을 위하여!'
    && t('617_toast-groom').indexOf('오신 걸음걸음') === 0 && t('817_toast-groom') === '앞으로 행복하게 잘 살며 여러분과 함께하겠습니다.'
    && /"509_toast-bride": \[[^\]]*"모두의 행복을 위하여!"/.test(B) && B.indexOf('이제, 저희가 함께 걸음을 내딛습니다.') > B.indexOf('var ENTRY_OLD='); })());
ok('[ADAPT_OK_1023] 결정 주석이 엔진에 있고 · 고쳐 쓴(ADAPT) 자료 줄마다 출처에 ADAPT_OK_1023', (() => {
  const src = JSON.parse(fs.readFileSync(P('docs/plans/식순연구/자료그대로_1016.json'), 'utf8')).sents.filter((x) => /REVIEW33_1023/.test(x.src) && /ADAPT/.test(x.src));
  return /\[ADAPT_OK_1023 사장님 2026-10-23/.test(fs.readFileSync(P('assets/ritual-data.js'), 'utf8')) && src.length >= 1 && src.every((x) => /ADAPT_OK_1023/.test(x.src)); })());
/* ★★[GUEST_5MIN_OFF_1023 검토 159-1] 하객 맞이 5분 전 «목소리» 칸을 걷었다 — 실제 대본 18개는 10분 전 → 1분 전 2단 · 5분 시점엔 사진 올리기 안내만(하객 안내가 열린 날) */
ok('[GUEST_5MIN_OFF_1023 검토 159-1 → GUEST_WELCOME_191] 5분 전 — 새 코스 나레이션 판은 03 되살림 · 두 분 목소리 · 옛 코스는 없음 · RETIRED 117 · 121 · 125 · 화면 두 분 줄 셋 · 콘솔 · 관리 화면', (() => {
  const any5 = (S) => C.build(S, { mode: 'console' }).cues.some((c) => /3-5min|^guest-w-5m-/.test(c.slug || ''));   /* [INFO_SPLIT_200] 새 코스 5분 전 = 03 또는 329 ~ 338 */
  const oldK = Object.keys(D.COURSES).filter((k) => !D.COURSES[k].open)[0];
  const B5 = fs.readFileSync(P('order-preview.html'), 'utf8'), CO = fs.readFileSync(P('console.html'), 'utf8'), AD = fs.readFileSync(P('admin.html'), 'utf8');
  return ![{ course: oldK }].some(any5) && [{ course: 'open', on: {} }, { course: 'open', on: {}, guestEx: 2 }, { course: 'open', on: {}, guestVoice: 'couple' }, { course: 'open', on: {}, guestVoice: 'couple', guide: 0 }].every(any5)   /* ★[GUEST_WELCOME_191 검토 191 보충 3] 새 코스 나레이션 판은 5분 전 03 을 되살렸다 · 옛 코스는 종전대로 없음 · ★[B2_FIX_NA_28 2026-11-06] 두 분 목소리 판도 5분 전(경로 + 사진 · 하객 안내를 끈 날도) */
    && ['guest-ex2-3-5min', 'guest-ex3-3-5min', 'guest-ex4-3-5min'].every((k) => C.RETIRED[k]) && !C.RETIRED['guest-3-5min']
    && /var GUEST_KEYS=\['g0','g1','g3'\];/.test(B5) && !/\['g2','시작 5분 전','guest'\]/.test(B5) && !/'g0','g1','g2','g3'/.test(B5) && !/'g0','g1','g2','g3'/.test(CO) && !/'g0','g1','g2','g3'/.test(AD)
    && !C.build({ course: 'open', on: {}, guide: 1 }, { mode: 'console' }).cues.some((c) => c.k === 'guest' && /^narr-photo/.test(c.slug || '')); })());   /* [GUEST_WELCOME_191] 5분 전 사진 올리기는 입장 때 줄(298)로 옮겼다 */
/* ★★[YUKWAE_MODERN_1024 · QUALITY_REVIEW_1024 검토 160 고침판 · 사장님 10/24 «자료에 있다고 무조건 붙이지 말고 좋은 글인지 검토 · 유쾌는 너무 올드해»] */
ok('[YUKWAE_MODERN_1024 · QUALITY_REVIEW_1024] 유쾌 120 · 122 · 85 = 요즘 입말 · 두 분 유쾌 g0 · g1 · g3 짝 · 옛 사회자 말투 0 · 48 · 입장 A · 717 그대로', (() => {
  const X = fs.readFileSync(P('assets/ritual-cue.js'), 'utf8'), N = O.NAR.guestEx[1];
  const w = {}; new Function('window', fs.readFileSync(P('assets/ritual-ref.js'), 'utf8'))(w);
  const t = (id) => (w.RITUAL_REF.rows.filter((r) => r.id === id)[0] || {}).text || '';
  const old = /주시길 바랍니다|간혹 .*하는데|너무나도 좋을 것 같습니다|사랑의 이름으로|확인해 봐 주십시오/;
  return N[1] === '십 분 뒤 예식이 시작됩니다. 오늘은 자연스러운 모습을 사진으로 남기니, 여러분도 곁에서 마음껏 담아 주세요.' && N[3] === '잠시 후 예식이 시작돼요. 자리에 앉아 주시고, 휴대폰은 무음으로 바꿔 주세요.'   /* ★[FINAL_APPLY_1115 묶음 3 · 대본 11/15] 안내 = 문정 · 대표님 FINAL2 11/14 확정 글 120 «사진으로» 뺌 · 85 · 48 새 글 */
    && /'narr-photo-send': '찍어 주신 사진은 모바일 청첩장의 하객 안내에서 사진 올리기로 보내 주시면, 신랑 신부에게 바로 전해져요\.'/.test(X) && /'online-3-welcome': '화면으로, 마음으로 함께해 주신 여러분, 고맙습니다\.'/.test(X)
    && /\['유쾌하게',\["귀한 걸음 해 주신 여러분, 고맙습니다\. 오늘 모든 안내는 저희가 미리 준비한 목소리로 진행됩니다\.",\s*"십 분 뒤 저희의 결혼식이 시작됩니다\./.test(B)
    && ![N[0], N[1], N[3]].some((x) => old.test(x)) && /^각자의 길을 걸어온 저희가/.test(D.ENTRY.A.self) && t('717_toast-groom') === '멋지게 잘 살겠습니다!' /* [NO_FORCED_JOKE_1024] 163 의 717 바꾸기는 걷었다 */; })());
/* ★★[REF_GUIDED_1024 검토 163] 실제 자료가 없는 자리 = 베스트 실제 대사의 낱말을 빌려 다듬은 글 · 출처 줄은 «빌린 대사» */
ok('[REF_GUIDED_1024 검토 163] 231 · 198 · 196 · 259 · 207 · 축배 예시 918 = 새 글 · 출처 «빌린 대사» · 717 · 718 은 지금 글 그대로(NO_FORCED_JOKE_1024) · 옛 918 은 REF_OLD 에', (() => {
  const E = O.NAR_EX, w = {}; new Function('window', fs.readFileSync(P('assets/ritual-ref.js'), 'utf8'))(w);
  const r = (id) => w.RITUAL_REF.rows.filter((x) => x.id === id)[0] || {};
  const J = JSON.parse(fs.readFileSync(P('docs/plans/식순연구/자료그대로_1016.json'), 'utf8')).sents.filter((x) => /REF_GUIDED_1024/.test(x.src));
  const T = fs.readFileSync(P('docs/plans/식순연구/참고예시_글예시_말하는자리_늘린판_0927.tsv'), 'utf8').split('\n').filter((l) => /\t(918_toast-bride)\t/.test(l));
  return E.declare.lines['narr-declare-in-friend'][2] === '다음은 성혼 선언입니다. 오늘의 성혼 선언은 신랑 신부가 부탁드린 분께서 직접 해 주시겠습니다.'   /* ★[DECL_TITLE_1031 검토 174] 231 = 앞 문장(빌린 대사 그대로) + 공통형 · 박수 청 문장은 걷음 */
    && E.declare.lines['narr-declare-family-out'][2] === '두 사람의 약속이 확인되었습니다. 부부로서 첫 발걸음을 내딛는 두 사람에게 힘찬 박수 부탁드립니다!'
    && E.speech.lines['narr-free-in-speech'][2] === '다음은 축사입니다. 큰 박수로 맞아 주세요!'
    && E.tribute.lines['narr-tribute-name'][4] === '어느덧 부모님께 인사드리는 순간이 왔습니다. 오늘은 눈물보다 기쁨으로, 이 시간을 채워 보겠습니다.' /* [NARR_PR1_TEXT_1205] 녹음 대본 글 */
    && E.toast.lines['toast-toast'][2] === "이제 모두 잔을 들어 주세요! 신랑 신부가 선창하면 다 함께 '위하여!'라고 힘차게 외쳐 주세요!"
    && r('717_toast-groom').text === '멋지게 잘 살겠습니다!' && r('718_toast-bride').text === '여기 계신 모든 분을 위하여!' /* [NO_FORCED_JOKE_1024] */ && r('918_toast-bride').text === '함께 잔을 든 오늘을 위하여!' && r('1018_toast-bride').text === '우리의 행복을 위하여!'
    && T.length === 1 && T.every((l) => /REF_GUIDED_1024 · 빌린 대사/.test(l)) && J.length >= 11 && J.every((x) => /^빌린 대사/.test(x.src))
    && !/"718_toast-bride":/.test(B) && !/빨래는 제가 개겠습니다|웃음 가득한 우리 집을/.test(fs.readFileSync(P('assets/ritual-ref.js'), 'utf8')) && /"918_toast-bride": \["사랑 넘치는 오늘을 위하여!"\]/.test(B); })());
/* ★★[MODERN_WORDS_1024 검토 164 · 사장님 «식순의 모든 글은 베스트로»] 낡은 낱말만 고침 · 뜻 · 칩 결 그대로 — 녹음 목록 살아 있는 줄에 «내빈 여러분들 · 거행 · ~하도록 하겠습니다 · ~오니 · 소지하고 계신 · 정숙한 · 할애하시어 · 진행표 말투 · «네,»» 0 (감정을 싣는 칩 91 은 그대로) */
ok('[MODERN_WORDS_1024 검토 164] 녹음 목록에 낡은 낱말 0(91 빼고) · 01 · 04 · 13 · 57 · 76 · 148 · 218 · 두 분 판 · 박수 청 «주세요»', (() => {
  const man = JSON.parse(fs.readFileSync(P('docs/plans/식순연구/타입캐스트/manifest.json'), 'utf8'));
  const R = /내빈 여러분들|거행|할애하시어|소지하고 계신|정숙한 진행|혼인서약 낭독\.|모셔볼 텐데요|점화하도록|낭독하시겠습니다|예정이오니|기록되오니|하도록 하겠습니다|^네, /;
  const bad = man.clips.filter((c) => c.file !== 'narr-candle-in-mothers-ex2').filter((c) => c.sents.some((x) => R.test(x.text)));
  const B2 = fs.readFileSync(P('order-preview.html'), 'utf8'), N = O.NAR_EX;
  return !bad.length && D.GUEST[0][1].indexOf('귀한 발걸음 해 주신 여러분, ') === 0 && D.GUEST[0][2] === '바쁘신 가운데 시간을 내어, 오늘 결혼식에 참석해 주셔서 감사드립니다. 오늘 모든 안내는 저희가 정성껏 고른 목소리로 진행됩니다.' /* [NARR_B2_1206] 묶음 2 대표님 고른 녹음 글(5SsbjD) · 두 분 판(cast)은 그대로 */
    && D.GUEST[3][1] === '다시 한번 말씀드립니다. 잠시 후 예식이 시작됩니다. 마련된 자리에 앉아 주시고, 휴대폰은 소중한 시간을 위해, 무음으로 부탁드립니다.' && D.GUEST[3][2] === '다시 한번 말씀드립니다. 잠시 후 예식이 시작됩니다. 자리에 앉아 주시고, 휴대폰은 무음으로 바꿔 주시기 바랍니다.' /* [NARR_B2_1206] 묶음 2 대표님 고른 녹음 글(5SsbjD) · 두 분 판(cast)은 그대로 */   /* [FINAL_APPLY_1115] 두 분 판은 cast 녹음 글 그대로 */
    && /신랑님, 혼인 서약을 읽어 주세요\.$/.test(D.NARR.vow.nar) && D.NARR.declareFamilyOut === '이로써 두 사람은, 부부가 되었습니다. 축하의 큰 박수 부탁드립니다.' /* [NARR_B2_1206] 57 고른 녹음 글 · 박수 청 «부탁드립니다» = CLAP_ASK */
    && N.open.lines['narr-open'][0].endsWith('신랑 신부의 결혼식을 시작하겠습니다.') && N.declare.lines['narr-declare-in-friend'][0].indexOf('다음은 두 사람이 부부가 되었음을 선언하는 성혼 선언입니다.') === 0
    && /'위하여!'로 답해 주세요\.$/.test(D.TOAST.both.nar2) && /주세요\|맞아\)/.test(fs.readFileSync(P('assets/ritual-cue.js'), 'utf8').match(/var CLAP_ASK = [^;]+;/)[0])
    && /저희의 결혼식이 시작될 예정입니다\. 오늘은 자연스러운 모습을 사진으로 남기니/.test(B2) && !/저희의 결혼식이 거행되겠습니다/.test(B2.split('var EX_OLD_1006=')[0]); })());
/* ★[IG_CLOSE_1024 사장님 릴스 · 검토 164] 닫는 인사 «다정하게»(186) = 정현철 사회자 «마지막 인사» 릴스 · 구호는 다른 칩과 같다 */
ok('[IG_CLOSE_1024] 186 = 릴스 글 · 구호 «신랑 신부, 하객 여러분께 인사!» · 출처 장부에 릴스', (() => {
  const L = O.NAR_EX.close.lines['narr-close-bow'], J = JSON.parse(fs.readFileSync(P('docs/plans/식순연구/자료그대로_1016.json'), 'utf8')).sents.filter((x) => /IG_CLOSE_1024/.test(x.src));
  return L[1].indexOf('살면서 이렇게 뜨거운 응원과 축하를 받는 일이 또 얼마나 있을까요? ') === 0 && L.every((x) => /신랑 신부, 하객 여러분께 인사!$/.test(x)) && J.length === 3 && !/이전에도 그랬듯이/.test(L.join()); })());
/* ★★[MUST_FIX_165_1024 검토 165 · 사장님 «추천대로 개선»] GPT 694줄 전수 검토 → 꼭 고칠 것 27줄 */
ok('[MUST_FIX_165_1024 검토 165] 17 · 151 · 154 · 120 · 107 · 189 · 165 · 168 · 153 · 두 분 유쾌 g1 · 참고 예시 15칸 · 안내 «숨 돌릴 틈» · «미리 준비한»', (() => {
  const N = O.NAR, E = O.NAR_EX, w = {}; new Function('window', fs.readFileSync(P('assets/ritual-ref.js'), 'utf8'))(w);
  const t = (id) => (w.RITUAL_REF.rows.filter((r) => r.id === id)[0] || {}).text || '', B3 = fs.readFileSync(P('order-preview.html'), 'utf8'), OP = fs.readFileSync(P('assets/ritual-open.js'), 'utf8');
  return /각자의 와인을 한 잔에 부어 주시면 됩니다\.$/.test(D.NARR.valleyWine) && /양가 어머님께서 환하게 밝혀 주시겠습니다\./.test(N.candleIn.mothers) /* [J177_151_NEW_1201] 151 새 글(CEO 23:56 · 대표님 00:15) */ && /양가 아버님께서 환하게 밝혀 주시겠습니다\./.test(E.candle.lines['narr-candle-in-fathers'][0]) /* [NARR_PR1_TEXT_1205] 녹음 대본 글 */
    && N.guestEx[1][1].indexOf('오늘은 자연스러운 모습을 사진으로 남기니, ') > 0 && N.toastBothPour.indexOf('신랑 신부의 영원한 사랑과 행복을') === 0 && /모두 잔을 높이 들어 주세요\./.test(E.toast.lines['toast-toast'][1]) /* [NARR_B2_1206] 189 고른 녹음 글 */
    && E.vow.lines['narr-vow-in'][2].indexOf('사랑하는 가족, 소중한 친구,') === 0 && E.vow.lines['narr-vow-in-b'][2].indexOf('사랑하는 가족, 소중한 친구,') === 0 /* [NARR_B2_1206] 165 = 고른 녹음 글 · 168(b)은 제 녹음 그대로라 두 줄이 이제 다르다 */ && /오늘, 그 멈춰 있던 시계가 다시 움직여, 두 분을 위해 흐르길/ /* [NARR_TEXT_SOUND_1212] 153 = 녹음 글(원장 P0100) */.test(E.candle.lines['narr-candle-in-mothers'][2]) /* ★[FINAL_APPLY_1115 묶음 2] 153 대표님 FINAL1 새 글(165 «다시 흐르길»은 그대로 살아 있음) */
    && /"십 분 뒤 저희의 결혼식이 시작됩니다\. 오늘은 자연스러운 모습을 사진으로 남기니/.test(B3)
    && /앞으로도 오래 웃으며 만나자\./.test(t('622_speech-close-friend')) && !/며늘아/.test(t('609_bless-father')) && /^언제나 아내의 편이 되는 남편이 되겠습니다\./.test(t('903_vow-groom')) && /^서로의 시간을 존중하는 아내가 되겠습니다\./.test(t('904_vow-bride'))
    && !/아무 일은 서울로/.test(t('707_letter-each-groom')) && /사랑하는 사람을 어떻게 대해야 하는지/.test(t('502_letter-each-bride')) && /"609_bless-father": \[[^\]]*며늘아/.test(B3)
    && !/사이가 풀려요/.test(OP) && (OP.match(/중간에 숨 돌릴 틈이 생겨요/g) || []).length >= 6 && /미리 준비한 두 분 목소리가 흘러요/.test(OP); })());
/* ★★[REVIEW_166_1030 검토 166] 프리뷰 실화면 전수 점검 — A 띄어쓰기(녹음 기록 글도 같게) · C 표기 · D 참고 예시 */
ok('[REVIEW_166_1030 검토 166 A · C · D] 149 · 224 · 144 · 136 · 205 · 178 띄어쓰기(엔진 = 녹음 기록) · «말없이» · «인사말» · «영상이 끝나면» · 선언 · 반지 글 · 참고 예시 9칸', (() => {
  const RCJ = JSON.parse(fs.readFileSync(P('assets/audio/narration/_recorded.json'), 'utf8')).clips, w = {}; new Function('window', fs.readFileSync(P('assets/ritual-ref.js'), 'utf8'))(w);
  const t = (id) => (w.RITUAL_REF.rows.filter((r) => r.id === id)[0] || {}).text || '', B4 = fs.readFileSync(P('order-preview.html'), 'utf8'), rec = (k) => (RCJ[k] || {}).text || '';
  const A = [['149_narr-open-ex3', '여기 계신 여러분이,'] /* [NARR_PR1_TEXT_1205] 녹음 대본 글 */, ['224_narr-candle-in-others-ex4', '두 분의 화촉점화 순서가' /* [NARR_TEXT_SOUND_1212] 224 = 녹음 글(원장 P0103) */], ['144_narr-entry-arrive', '두 사람이 한자리에 섰습니다.'], ['136_narr-declare-in-friend', '오늘의 성혼 선언은'], ['205_narr-song-ex4', '축복하는 축하 공연이'], ['178_narr-letter-end-ex2', '변치 않길 바라며,'] /* [NARR_B2_1206] 178 고른 녹음 글 */];
  return A.every(([k, x]) => rec(k).indexOf(x) > -1) && D.NARR.entryArrive.indexOf('한자리에') > -1 && O.CHIPS.tribute[1][1] === '말없이'
    && /'두 분이 부모님 쪽으로 돌아서 앞으로 가요'/.test(B4) && /(읽으면 두 분이|성혼 선언문을 읽어,) 부부가 되었음을 (하객께 )?알려요/.test(O.CARDS.declare.one) && /반지를 끼우는 두 손을/.test(B4)
    && !/안지가|발표날|주위사람들에게|똑부러지게|유럽배낭여행/.test(['620_speech-story1-friend', '820_speech-story1-bride-friend', '821_speech-story2-bride-friend', '719_speech-open-brother'].map(t).join())
    && !/너가/.test(t('820_speech-story1-bride-friend') + t('821_speech-story2-bride-friend')) && /^당신과 함께한 등산은 근사한 경험이었습니다\./.test(t('09_vow-bride')) && /장인어른, 장모님, 사랑합니다\.$/.test(t('713_tribute-cross-groom'))
    && /"09_vow-bride": \[[^\]]*당신과 함께라면 등산이/.test(B4) && /function _mkSecW\(n\)/.test(B4); })());
/* ── 8. 실브라우저(--live) ── */
if (process.argv.includes('--live')) {
  let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
  if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
  const srv = http.createServer((q, r) => { const f = decodeURIComponent(q.url.split('?')[0]); const p = P(f); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript' }); r.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const br = await pw.chromium.launch();
  for (const w of [390, 1280]) {
    const pg = await br.newPage({ viewport: { width: w, height: 900 } });
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.route('**/*', (rt) => rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
    await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await pg.waitForTimeout(600);
    await pg.click('#next'); await pg.waitForTimeout(600); await pg.click('#next'); await pg.waitForTimeout(600);
    /* [PICK_V2 2026-09-26] 띠(op-band)는 거뒀다 — 시간 둘은 아래 막대(#opCta) · 늘 있는 칸은 «늘 있어요»(.pk-fix) */
    const g = () => pg.evaluate(() => ({ band: ((document.getElementById('opCta') || {}).textContent || '').replace(/\u00a0/g, ' '), empty: (document.querySelector('.pk-fp-empty') || {}).textContent || '', note: (document.querySelector('.op-note .op-note-t') || {}).textContent || '', ow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      moves: document.querySelectorAll('.mvb').length, locks: document.querySelectorAll('.pk-fixmk').length   /* [FIX_MARK_O] */, text: (document.getElementById('stage') || document.body).textContent }));   // ★body 는 인라인 스크립트 글까지 센다
    let s = await g();
    ok(`${w} 빈 채 — [EMPTY_ONE_LINE_1023] 아래 막대 없음 · 흐름 판 한 줄 «입장 · 맞절 · 닫는 인사로 시작해요. 예시를 고르거나 원하는 순간을 더해 주세요.»`, (!s.band && s.empty === '입장 · 맞절 · 닫는 인사로 시작해요. 예시를 고르거나 원하는 순간을 더해 주세요.' && !/만으로도 다음으로/.test(s.text)), s.band + ' | ' + s.empty);
    ok(`${w} 빈 채 알림 없음 · 늘 있어요 셋(입장 · 맞절 · 닫는 인사 · 식전 영상은 담는 칸 [PREVIDEO_PICK] · [MATJEOL_SPLIT_1013]) · ↑↓ 없음 · 가로 넘침 0`, !s.note && s.locks === 3 && s.moves === 0 && s.ow <= 0, JSON.stringify({ note: s.note, locks: s.locks, moves: s.moves, ow: s.ow }));
    ok(`${w} 새 화면에 금지어 없음`, !['추천', '인기', '베스트', '추가 비용'].some((x) => s.text.indexOf(x) > -1));   // [SONG_BACK_1011] «축가»는 이제 순간 이름
    await pg.click('[data-fk="opx:family"]'); await pg.waitForTimeout(400); s = await g();
    ok(`${w} ‹가족› 예시 → 본식 ${WANT.family[0]} · 단체 사진 ${WANT.family[1]}(정적 WANT 와 같은 값 — ★숫자를 손으로 옮겨 적지 않는다 · 옛 줄 «약 17~22분»이 WANT 를 못 따라가 있었다)`, s.band.indexOf(WANT.family[0]) > -1 && s.band.indexOf(WANT.family[1]) > -1, s.band);   // [WINE_POUR_OFF] · [DECLARE_BY_PERSON 10/12] 정적 WANT 는 17~23 으로 고쳤는데 이 실브라우저 줄만 16~23 에 남아 있었다
    // [ACTS_FOUR] «마음의 순간» 첫 칸 — ★[SPEECH_TILE_1012] 옛 «있을 때만» 준비한 순서 칸이 «축사»(다른 순간과 같은 칸)가 됐다
    const addBtn = await pg.$('[data-fk="opt:free"]');
    /* ★[SPEECH_SONG_1115] 축사 · 축가는 한 카드(둘 중 하나) — ‹가족›은 축가가 담겨 카드가 ✓ · 칩 «축사»를 누르면 축사로 바뀐다(옛 기대: 축사 칸 ＋ 로 축사 담기) */
    ok(`${w} 축사 · 축가 카드에 담기 원 · 고르기 칩 둘(축사 · 축가) · «있을 때만» 글은 없다 [SPEECH_TILE_1012 · SPEECH_SONG_1115]`, !!addBtn && await pg.evaluate(() => { const t = document.querySelector('[data-fk="pto:free"]').closest('.pk-tile').textContent; return /축사/.test(t) && /축가/.test(t) && !!document.querySelector('[data-fk="pair:free"]') && !/있을 때만/.test(t); }));
    await pg.click('[data-fk="pair:free"]').catch(() => {}); await pg.waitForTimeout(500);
    const fOn = await pg.evaluate(() => !!(S.on && S.on.free) && !(S.on && S.on.song) && S.freeWhat === 'speech' && document.querySelector('[data-fk="opt:free"]').getAttribute('aria-pressed') === 'true' && document.querySelector('[data-fk="pair:free"]').getAttribute('aria-checked') === 'true');
    ok(`${w} 칩 «축사»를 누르면 축사로 바뀌고(늘 축사 판 · 축가는 빠짐) 카드는 ✓ 그대로 [SPEECH_SONG_1115]`, fOn);
    /* [LISTEN_PAGE] 판 칩은 ② 로 옮겼다 — ① 에서는 값을 바로 넣어 띠가 따라오는지만 본다(칩 자체는 listen-page.mjs 가 ② 에서 누른다) */
    const b3 = (await g()).band; await pg.evaluate(() => { S.freeLen = '1'; render(); }); await pg.waitForTimeout(400); const b1 = (await g()).band;
    ok(`${w} 길이(3분 → 1분)가 띠에 곧장`, b3 !== b1, b3 + ' → ' + b1);
    await pg.click('[data-fk="opt:free"]'); await pg.waitForTimeout(400);
    await pg.click('[data-fk="opt:letter"]'); await pg.waitForTimeout(300); await pg.evaluate(() => { S.letter = 'parent'; render(); }); await pg.waitForTimeout(300); s = await g();
    ok(`${w} [TRIB_ONE_SAY] 말로 인사 + 편지 부모님께 → «말이 두 번» 알림 없음`, s.note !== O.NOTICE.twice, s.note);
    const steps = await pg.evaluate(() => (window.STEPS || []).map((x) => x.k).join(','));
    ok(`${w} 네 걸음 = 고르기 · 보고 듣기 · 연습하기 · 완성 [LISTEN_PAGE · PRACTICE_STEP]`, steps === 'intro,intro2,pick,listen,practice,done', steps);   // [PRACTICE_STEP] ③ «글 적기»(write)가 «연습하기»(practice)로 바뀐 뒤 이 줄만 남아 있었다
    ok(`${w} pageerror 0`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await pg.close();
  }
  await br.close(); srv.close();
}
