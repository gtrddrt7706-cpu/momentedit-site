// ★[PREPCHK_T24_1204 2026-12-04 부장 J-1129-151 · 솔라피 T24 «준비 체크» 12/1 승인] 보내는 코드를 진짜로 불러 잰다(_gasworld 가짜 세계 · 가명 · 발송은 가로챔).
//   ① 스위치 — 기본 켬 · off 면 0 건 · 기록 0
//   ② 회차 — D-14 · D-3 한 번씩 · 같은 회차 두 번 안 감 · 다른 날(D-10 · D-1)은 0 · D-14 에 영상 안내(T23)가 나갔으면 D-14 는 0 · D-13 에 한 번
//   ③ 남은 것 0 이면 안 감 · 서명 안 함 · 웨딩스냅 · 입금 전은 0
//   ④ 변수 #{이름} · #{디데이} · #{목록}(세 줄 + «외 n개» · 역할 이름만 · 영상 빼기) · 신청문안 T24 칸 변수와 같다 · 대체 글 전각 줄표 없음
//   ⑥ [T24_DDAY_GUARD_1204] 디데이가 1 이상 정수가 아니면(예식 지남 · 오늘 · 없음) 마지막 문 · 글 빌더 · 시험 입구(T24 · T25) 어디서도 안 보냄 · 14 → D-14
//   ⑤ 11시 예약 실행 줄 · T2E 24 → cust.prepCheck · 시험 입구 testPrepCheckSend · testEveReminderSend(관리자 · 코드 하나)
//   21 ~ 8시 보류는 notifyKakao 가 지킨다(T25 와 같은 길 · 여기서는 notifyKakao 를 가로채 부른 것만 센다)
//   종료 코드 0 통과 · 1 실패
import fs from 'node:fs'; import path from 'node:path';
import { openWorld, kstAhead } from './_gasworld.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300)}`); if (!c) fail++; };
const { G, world } = openWorld();
const sent = []; const props = G.PropertiesService.getScriptProperties();
const keys = () => Object.keys((props.getProperties && props.getProperties()) || {}).filter((k) => /^PCK_/.test(k));
const clear = () => keys().forEach((k) => props.deleteProperty(k));
const PREP = [{ k: 'ring', cat: 'bring', who: 'couple', what: '반지 두 개 · 평소 끼던 반지여도 괜찮아요' }, { k: 'song', cat: 'ask', who: 'couple', what: '신랑 친구께 축가 부탁드리기' },
  { k: 'declare', cat: 'ask', who: 'couple', what: '성혼 선언문 낭독 · 신랑 아버님께 부탁드리기' }, { k: 'candle', cat: 'ask', who: 'parents', what: '화촉 · 양가 어머님께서 불 밝히기' }, { k: 'prevideo', cat: 'ask', who: 'couple', what: '식전 영상 보내기' }];
let S = { on: { ring: 1, song: 1, declare: 1, candle: 1, prevideo: 1 }, mkc: {} }, files = {}, videoToday = false;
const spy = () => { G.notifyKakao = (ev, code, x) => { sent.push({ ev, code, x }); return true; }; G._prodLoad = () => ({ ritualDraft: { S, summary: { prep: PREP } } }); G._rfPrepPub = () => files; G._pckVideoToday_ = () => videoToday; };
const cust = (dd, over) => { const wed = kstAhead(dd); const w = world(Object.assign({ 신랑이름: '하늘', 신부이름: '바다', 상품타입: '시그니처', 개인코드: 'ME-PCK', 이메일: 't@example.com', 연락처: '01000000000', 현재단계: '제작중', 계약상태: '서명완료', 예식일: wed,
  동의기록: JSON.stringify({ 계약정보: { weddingDate: wed, weddingTime: '12:20' } }) }, over || {}), { 상태: '확정', 입금확인: '확인', 선택날짜: kstAhead(-150), 선택시간: '14:50', 토큰: 'BKTOK' }); spy(); return w; };
const run = () => { sent.length = 0; return G.sendPrepChecks(); };
// ①
cust(14); clear();
ok('① 기본 켬 — NOTIFY_EVENTS cust.prepCheck off:false', G.NOTIFY_EVENTS['cust.prepCheck'] && G.NOTIFY_EVENTS['cust.prepCheck'].off === false);
G.NOTIFY_EVENTS['cust.prepCheck'].off = true; let r = run();
ok('① 끄면 D-14 고객이 있어도 0 건 · 기록 0', sent.length === 0 && !keys().length && r.skipped === 'off', { r, sent });
G.NOTIFY_EVENTS['cust.prepCheck'].off = false;
// ② · ④
cust(14); clear(); r = run();
const x = (sent[0] || {}).x || {};
ok('② D-14 — 1 건 · cust.prepCheck · 기록 PCK_<코드>_<예식일>_14', sent.length === 1 && sent[0].ev === 'cust.prepCheck' && keys().join() === `PCK_ME-PCK_${kstAhead(14)}_14`, { sent, keys: keys() });
ok('④ #{디데이} 14 · #{목록} 한 줄 · 두 개 + «외 n개» · 25자 안 · 역할 이름 · 영상 빼기', x.dday === 14 && x.list === '반지 두 개 챙기기 · 축가 부탁 외 3개' && x.list.length <= 25 && !/영상/.test(x.list), x);
r = run(); ok('② 같은 회차 두 번 안 감', sent.length === 0, sent);
for (const dd of [10, 1, 15]) { cust(dd); clear(); run(); ok(`② D-${dd} 는 0 건`, sent.length === 0, sent); }
cust(3); clear(); run(); ok('② D-3 — 1 건 · 기록 _3', sent.length === 1 && keys().join() === `PCK_ME-PCK_${kstAhead(3)}_3`, keys());
cust(14); clear(); videoToday = true; run(); ok('② 하루 한 통 — D-14 에 영상 안내가 나갔으면 0 건', sent.length === 0, sent);
cust(13); videoToday = false; run(); ok('② … 다음 날 D-13 에 한 번(같은 회차 기록 _14)', sent.length === 1 && keys().join() === `PCK_ME-PCK_${kstAhead(13)}_14`, keys());
// ③
S = { on: { ring: 1, song: 1, declare: 1, candle: 1 }, mkc: { 'p:ring:0': 1, 'p:song:0': 1, 'p:declare:0': 1, 'p:candle:0': 1 } }; files = { mr: { id: 'FILE1', name: 'mr.mp3' } };
cust(14); clear(); run(); ok('③ 남은 것 0 이면 안 감', sent.length === 0, sent);
S = { on: { ring: 1 }, mkc: {} };
for (const [nm, over] of [['서명 안 함', { 계약상태: '' }], ['웨딩스냅', { 상품타입: '웨딩스냅' }], ['입금 전', { 현재단계: '계약완료' }]]) { cust(14, over); clear(); run(); ok(`③ ${nm} → 0 건`, sent.length === 0, sent); }
// ④ 빌더 · 신청문안
const msg = G._nfCustomerMsg('cust.prepCheck', '하늘·바다', { dday: 14, list: '반지 두 개 챙기기 · 축가 부탁' });
ok('④ 빌더 변수 #{이름} · #{디데이} · #{목록}', msg.vars['#{이름}'] === '하늘·바다' && msg.vars['#{디데이}'] === '14' && msg.vars['#{목록}'] === '반지 두 개 챙기기 · 축가 부탁', msg.vars);
ok('④ 대체 글 — 전각 줄표 없음 · «준비 체크»에서', msg.text.indexOf('—') < 0 && /«준비 체크»에서 답하실 수 있어요/.test(msg.text) && /마감이 다가온 항목: 반지/.test(msg.text), msg.text);
const MD = fs.readFileSync(path.join(ROOT, 'automation/알림톡_템플릿_신청문안.md'), 'utf8');
ok('④ 신청문안 T24 칸 변수 = 코드 변수(#{이름} · #{디데이} · #{목록})', ['#{이름}', '#{디데이}', '#{목록}'].every((v) => MD.indexOf(v) > -1));
// ⑤
const J = fs.readFileSync(path.join(ROOT, 'automation/platform/70_journey.gs'), 'utf8'), N = fs.readFileSync(path.join(ROOT, 'automation/platform/95_notify.gs'), 'utf8');
ok("⑤ 예약 실행 sendPrepChecks 11시", /\{ fn: 'sendPrepChecks',\s+hour: 11,/.test(J));
ok("⑤ T2E '24' → cust.prepCheck", /'24': \['cust\.prepCheck'\]/.test(N));
ok('⑤ 시험 입구 둘 — 첫 줄 _requireAdmin · 개인코드 하나', /function testPrepCheckSend\(code\) \{ _requireAdmin\(\);/.test(J) && /function testEveReminderSend\(code\) \{ _requireAdmin\(\);/.test(J));
{ const L = (a) => G._pckList_(a); const long = ['부모님께 드릴 말 준비', '성혼 선언 부탁', '반지 두 개 챙기기'];
  ok('④ #{목록} 25자를 넘으면 하나 + «외 n개»', L(long).length <= 25 && L(long) === '부모님께 드릴 말 준비 외 2개' && L(['축가 부탁']) === '축가 부탁' && L(['축가 부탁', '화촉 부탁']) === '축가 부탁 · 화촉 부탁', [L(long), L(['축가 부탁'])]); }
  { const L = (a) => G._pckList_(a); const n26 = '가나다라마바사아자차카타파하가나다라마바사아자차카타', n22 = n26.slice(0, 22);
    const r1 = L([n26, '반지 두 개 챙기기', '축가 부탁']), r2 = L([n22, '축가 부탁']), r3 = L([n26]);
    ok('④-2 첫 항목이 길면 꼬리(« 외 n개»)부터 세어 자른다 · 결과는 늘 25자 안 · 꼬리 붙음 [PCK_LIST_CUT_1204]', r1.length <= 25 && / 외 2개$/.test(r1) && /…/.test(r1) && r3.length <= 25 && r3 === n26.slice(0, 24) + '…' && L(['축가 부탁']) === '축가 부탁', [r1, r1.length, r3, r3.length]);
    ok('④-2 22자 + 하나 → 27자 아니고 25자 안 · « 외 1개» 붙음(옛 판 구멍) [PCK_LIST_CUT_1204]', r2.length <= 25 && / 외 1개$/.test(r2) && r2 === n22.slice(0, 19) + '… 외 1개', [r2, r2.length]); }
// ⑥ [T24_DDAY_GUARD_1204] 예식이 지났거나(0 · 음수) 없으면 어느 길로도 안 보낸다 — 대표님 폰 시험 «(예식 D--8)»
{ const realNK = G.notifyKakao, realSend = G._kakaoSend_, admin = [], ks = [];
  const realAL = G._nfAdminLineEmail; G._nfAdminLineEmail = (t) => { admin.push(String(t)); };
  G.notifyKakao = realNK; G._nfIsNight = () => false; G._nfProps_ = () => ({ key: '', secret: '', sender: '', pfId: '', templates: {} });
  for (const d of [-8, 0, null, '', 'x', 1.5]) { admin.length = 0; const r = G._kakaoSend_('customer', 'cust.prepCheck', 'ME-PCK', { dday: d, list: '축가 부탁' });
    ok(`⑥ 마지막 문 — 디데이 ${JSON.stringify(d)} → 안 보냄(false) · 관리자 한 줄`, r === false && admin.length === 1 && /T24 준비 체크 안내를 보내지 않았어요/.test(admin[0]), { r, admin }); }
  G._nfIsNight = () => true; admin.length = 0; { const r = G._kakaoSend_('customer', 'cust.prepCheck', 'ME-PCK', { dday: -8, list: '축가 부탁' }); ok('⑥ 밤에도 보류 큐에 넣지 않는다(held 아님)', r === false, r); }
  G._nfIsNight = () => false;
  ok('⑥ 글 빌더 — 디데이 -8 · 0 · 빈값이면 글을 안 만든다 · 14 → «D-14»', [-8, 0, ''].every((d) => G._nfCustomerMsg('cust.prepCheck', '하늘·바다', { dday: d, list: 'a' }) === null) && /\(예식 D-14\)/.test(G._nfCustomerMsg('cust.prepCheck', '하늘·바다', { dday: 14, list: 'a' }).text));
  G._nfAdminLineEmail = realAL;
  // 시험 입구 — 관리자 길(편집기 소유자 흉내 대신 _requireAdmin 을 지난 것으로)
  const realReq = G._requireAdmin; G._requireAdmin = () => {}; const sentT = []; G.notifyKakao = (ev, code, x) => { sentT.push({ ev, x }); return true; };
  for (const [dd, want] of [[-8, null], [0, null], [14, 14], [1, 1]]) { cust(dd); spy(); G.notifyKakao = (ev, code, x) => { sentT.push({ ev, x }); return true; }; sentT.length = 0;
    const r = G.testPrepCheckSend('ME-PCK');
    if (want == null) ok(`⑥ 시험 T24 — 예식 ${dd}일(지났거나 오늘) → 안 보냄 · 까닭 글`, r.ok === false && sentT.length === 0 && /예식일이 지났거나 없어 T24 를 보내지 않아요/.test(r.error), { r, sentT });
    else ok(`⑥ 시험 T24 — 예식 ${dd}일 남음 → D-${dd} 그대로`, r.ok === true && sentT.length === 1 && sentT[0].x.dday === want, { r, sentT }); }
  { cust(14, { 예식일: '', 동의기록: '{}' }); spy(); G.notifyKakao = (ev, code, x) => { sentT.push({ ev, x }); return true; }; sentT.length = 0; const r = G.testPrepCheckSend('ME-PCK');
    ok('⑥ 시험 T24 — 예식일 없음 → 안 보냄(옛 판은 14 로 채웠다)', r.ok === false && sentT.length === 0, { r, sentT }); }
  for (const dd of [-8, 0]) { cust(dd); spy(); G.notifyKakao = (ev, code, x) => { sentT.push({ ev, x }); return true; }; sentT.length = 0; const r = G.testEveReminderSend('ME-PCK');
    ok(`⑥ 시험 T25 — 예식 ${dd}일 → 안 보냄(«내일 예식»이 거짓) · 까닭 글`, r.ok === false && sentT.length === 0 && /예식일이 지났거나 없어 T25 를 보내지 않아요/.test(r.error), { r, sentT }); }
  { cust(1); spy(); G.notifyKakao = (ev, code, x) => { sentT.push({ ev, x }); return true; }; sentT.length = 0; const r = G.testEveReminderSend('ME-PCK'); ok('⑥ 시험 T25 — 예식 내일 → 보냄', r.ok === true && sentT.length === 1, { r, sentT }); }
  G._requireAdmin = realReq; G.notifyKakao = realNK; }
console.log(fail ? `\nPREP T24 FAIL ${fail}` : '\nPREP T24 OK'); process.exit(fail ? 1 : 0);
