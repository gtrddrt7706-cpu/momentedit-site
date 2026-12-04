#!/usr/bin/env node
/* ★[REBOOK_1130 2026-11-30 J-1129-174] 관리자 취소 뒤 «다시 예약하기»(고객 길) — 진짜 .gs 함수를 가짜 세계(_gasworld)에서 돌린다.
 *   ① 스위치(REBOOK_ON)가 꺼져 있으면 허용 표시가 있어도 거절 · 마이페이지 rebook=false
 *   ② 켜져 있어도 허용 표시(REBOOK_OK_<코드>)가 없으면 거절
 *   ③ 예약금 판정: 미수령 none · 환불 완료 refunded · 송금 전인데 안 고름 = 거절(«마이페이지에서 먼저 골라») · 고름 use / refund
 *   ④ 반영: use = 환불계좌 비움 · 입금확인 그대로 / refund · refunded = 입금확인 비움 / refunded = 환불완료 지움 / 허용 표시 지움 / 단계 rebook
 *   ⑤ 고객 단계: 취소 → 신청접수(rebook) · 노쇼 · 미계약에서는 rebook 거절 · 다른 전이는 지금처럼 예외에서 막힘
 *   ⑥ 고르기(handleRebookPick): 스위치 · 허용 없으면 거절 · 모르는 값 거절 · 저장
 *   ⑦ 정적: 스위치 둘(서버 REBOOK_ON · 화면 REBOOK_UI_ON)이 false · submitSchedule 입구 · 끈 판 카드 문구 그대로
 *   깨 보기: 허용 표시를 안 보는 꼴 · 안 고른 채 통과하는 꼴이면 빨강.  종료: 0 통과 · 1 빨강 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { openWorld, kstAhead } from './_gasworld.mjs';   // [DATE_ROT_GUARD] 고정 날짜 대신 앞날
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let fail = 0; const ok = (m, c, d) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 240))); if (!c) fail++; };
let W; try { W = openWorld(); } catch (e) { console.log('━━ rebook — GAS 로드 실패 · 재지 못함 · ' + e.message); process.exit(2); }
const { G, world } = W;
if (typeof G._rebookOk_ !== 'function' || typeof G._rebookPlan_ !== 'function' || typeof G._rebookApply_ !== 'function' || typeof G.handleRebookPick !== 'function') { console.log('━━ rebook — 함수를 못 찾음 · 재지 못함'); process.exit(2); }
const realStage = G.setCustomerStage;
const props = G.PropertiesService.getScriptProperties();
const fresh = (cust, book) => { const w = world(Object.assign({ 개인코드: 'ME-TEST', 현재단계: '취소', 상품타입: '시그니처', 동의기록: '{}' }, cust || {}), Object.assign({ 상태: '취소', 입금확인: '', 환불계좌: '' }, book || {})); return w; };
const B = (w) => G.findRowByPersonalCode('ME-TEST');
const rec = (w) => JSON.parse(w.C['동의기록'] || '{}');

// ① ②
props.setProperty('REBOOK_OK_ME-TEST', '2026-11-30 12:00');
G.REBOOK_ON = false; let w = fresh();
ok('① 스위치 꺼짐 → 허용 표시가 있어도 _rebookOk_ false', G._rebookOk_('ME-TEST') === false);
G.REBOOK_ON = true; props.deleteProperty('REBOOK_OK_ME-TEST');
ok('② 켜져도 허용 표시 없으면 false', G._rebookOk_('ME-TEST') === false);
props.setProperty('REBOOK_OK_ME-TEST', '2026-11-30 12:00');
ok('② 켜짐 + 허용 표시 → true(코드 대소문자 무관)', G._rebookOk_('me-test') === true);

// ③ 판정
w = fresh(); ok('③ 예약금 미수령 → none', G._rebookPlan_(B(w)).kind === 'none');
w = fresh({ 동의기록: JSON.stringify({ 환불완료: '2026-11-20' }) }, { 입금확인: '확인' }); ok('③ 환불 완료 → refunded', G._rebookPlan_(B(w)).kind === 'refunded');
w = fresh({}, { 입금확인: '확인' }); const p0 = G._rebookPlan_(B(w));
ok('③ 송금 전 · 안 고름 → 거절(마이페이지에서 먼저 골라)', !!p0.error && /마이페이지에서 먼저 골라/.test(p0.error), p0);
w = fresh({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'use' } }) }, { 입금확인: '확인' }); ok('③ use 고름 → use', G._rebookPlan_(B(w)).kind === 'use');
w = fresh({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'refund' } }) }, { 입금확인: '확인' }); ok('③ refund 고름 → refund', G._rebookPlan_(B(w)).kind === 'refund');

// ④ 반영
const stageCalls = []; const stageSpy = (c, t) => { stageCalls.push(t); return true; };
const apply = (cust, book, kind) => { const ww = fresh(cust, book); G.setCustomerStage = stageSpy; props.setProperty('REBOOK_OK_ME-TEST', 'x'); stageCalls.length = 0; G._rebookApply_(G.getSheet(), G.buildHeaderIndex(G.getSheet()), B(ww), { kind }); return ww; };
w = apply({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'use' } }) }, { 입금확인: '확인', 환불계좌: '국민 123 홍' }, 'use');
ok('④ use → 환불계좌 비움 · 입금확인 그대로 · rebookDeposit 지움 · 단계 rebook · 허용 표시 지움', w.B['환불계좌'] === '' && w.B['입금확인'] === '확인' && !rec(w).rebookDeposit && stageCalls[0] === 'rebook' && !props.getProperty('REBOOK_OK_ME-TEST'), { B: w.B, rec: rec(w), stageCalls });
w = apply({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'refund' } }) }, { 입금확인: '확인', 환불계좌: '국민 123 홍' }, 'refund');
ok('④ refund → 입금확인 비움 · 환불계좌 그대로 · rebookDeposit 남김(7부 환불 줄이 봄)', w.B['입금확인'] === '' && w.B['환불계좌'] === '국민 123 홍' && (rec(w).rebookDeposit || {}).pick === 'refund', { B: w.B, rec: rec(w) });
w = apply({ 동의기록: JSON.stringify({ 환불완료: '2026-11-20' }) }, { 입금확인: '확인' }, 'refunded');
ok('④ refunded → 입금확인 비움 · 환불완료 지움 · 기록 rebookLog 에 지난 환불', w.B['입금확인'] === '' && !rec(w).환불완료 && (rec(w).rebookLog || [])[0].refundDone === '2026-11-20', rec(w));
G.setCustomerStage = realStage;

// ⑤ 단계
const st = (cur, t) => { const ww = fresh({ 현재단계: cur }); realStage('ME-TEST', t); return ww.C['현재단계']; };
ok('⑤ 취소 → rebook → 신청접수', st('취소', 'rebook') === '신청접수');
ok('⑤ 노쇼 · 미계약 → rebook 거절', st('노쇼', 'rebook') === '노쇼' && st('미계약', 'rebook') === '미계약');
ok('⑤ 취소에서 다른 전이(confirm)는 지금처럼 막힘', st('취소', 'confirm') === '취소');
ok('⑤ 정상 단계에서 rebook 거절(상담확정 그대로)', st('상담확정', 'rebook') === '상담확정');

// ⑥ 고르기
G.resolveSession = () => ({ ok: true, row: { get: (k) => (k === '개인코드' ? 'ME-TEST' : '') } });
G._recordHandler = () => {};
w = fresh({}, { 입금확인: '확인' }); props.setProperty('REBOOK_OK_ME-TEST', 'x');
ok('⑥ 모르는 값 거절', G.handleRebookPick({ token: 't', pick: 'cash' }).ok === false);
const r1 = G.handleRebookPick({ token: 't', pick: 'use' });
ok('⑥ use 저장', r1.ok && (rec(w).rebookDeposit || {}).pick === 'use', { r1, rec: rec(w) });
G.REBOOK_ON = false; ok('⑥ 스위치 꺼지면 거절', G.handleRebookPick({ token: 't', pick: 'refund' }).ok === false); G.REBOOK_ON = true;
props.deleteProperty('REBOOK_OK_ME-TEST'); ok('⑥ 허용 표시 없으면 거절', G.handleRebookPick({ token: 't', pick: 'refund' }).ok === false);
props.setProperty('REBOOK_OK_ME-TEST', 'x'); w = fresh({}, { 입금확인: '' });
ok('⑥ 고를 예약금이 없으면 거절', G.handleRebookPick({ token: 't', pick: 'use' }).ok === false);

// ⑥-2 세션 길(/schedule?me=1 · handleGetAvailability · handleSubmitSchedule) [REBOOK_SESSION_1130] — 마이페이지 «다시 예약하기»가 실제로 가는 길
{ const sess = () => { const r = G.findCustomerByCode('ME-TEST'); G.resolveSession = () => ({ ok: true, row: r }); };
  G._cachedAvailability = () => ({ avail: {}, full: {} });
  props.setProperty('REBOOK_OK_ME-TEST', 'x');
  w = fresh({}, { 입금확인: '확인' }); sess();
  const a0 = G.handleGetAvailability({ token: 't' });
  ok('⑥-2 허용된 취소 · 예약금 안 고름 → 취소로 돌려보내지 않고 «마이페이지에서 먼저 골라» 거절', a0.ok === false && !a0.cancelled && /마이페이지에서 먼저 골라/.test(a0.error || ''), a0);
  w = fresh({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'use' } }) }, { 입금확인: '확인', 선택날짜: '2026-12-10', 선택시간: '14:50' }); sess();
  const a1 = G.handleGetAvailability({ token: 't' });
  ok('⑥-2 «새 예약에 씀» → 시간 고르기 열림 · 낸 예약금으로 · 옛 시간은 «지금 잡힌 시간» 아님', a1.ok === true && !a1.cancelled && a1.depositPaid === true && a1.currentDate === '' && a1.currentTime === '' && a1.currentStatus === '', a1);
  w = fresh({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'refund' } }) }, { 입금확인: '확인' }); sess();
  const a2 = G.handleGetAvailability({ token: 't' });
  ok('⑥-2 «환불 그대로» → 시간 고르기 열림 · 예약금 다시 받는 화면(depositPaid false)', a2.ok === true && a2.depositPaid === false, a2);
  w = fresh({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'use' } }) }, { 입금확인: '확인' }); sess(); props.deleteProperty('REBOOK_OK_ME-TEST');
  const a3 = G.handleGetAvailability({ token: 't' });
  ok('⑥-2 허용 표시 없는 취소 → 종전대로 cancelled', a3.ok === false && a3.cancelled === true, a3);
  props.setProperty('REBOOK_OK_ME-TEST', 'x'); G.REBOOK_ON = false;
  const a4 = G.handleGetAvailability({ token: 't' });
  ok('⑥-2 스위치 꺼지면 종전대로 cancelled', a4.ok === false && a4.cancelled === true, a4); G.REBOOK_ON = true;
  let seen = null; const realSub = G.submitSchedule; G.submitSchedule = (tok) => { seen = tok; return { ok: true }; };
  w = fresh({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'use' } }) }, { 입금확인: '확인', 토큰: 'BKTOK' }); sess();
  const s1 = G.handleSubmitSchedule({ token: 't', dateKey: kstAhead(20), time: '14:50' });
  ok('⑥-2 handleSubmitSchedule — 허용된 취소는 submitSchedule 로 넘김(예약금 판정 · 반영은 그쪽)', s1.ok === true && seen === 'BKTOK', { s1, seen });
  props.deleteProperty('REBOOK_OK_ME-TEST'); seen = null;
  const s2 = G.handleSubmitSchedule({ token: 't', dateKey: kstAhead(20), time: '14:50' });
  ok('⑥-2 handleSubmitSchedule — 허용 없으면 종전대로 cancelled · submitSchedule 안 부름', s2.ok === false && s2.cancelled === true && seen === null, s2);
  G.submitSchedule = realSub; props.setProperty('REBOOK_OK_ME-TEST', 'x');
  /* ★[REBOOK_E2E_1204 2026-12-04 J-1129-174 · 7-0 질문 · 부장] 끝까지 — 진짜 세션 길(handleSubmitSchedule → 진짜 submitSchedule)로 시간 잡기 → 예약 «시간선택완료» · 고객 «신청접수» · 허용 표시 지워짐 ·
       다시 취소되면(허용 표시 없음) 두 번째는 cancelled 거절 · getAvailability 가 rebook:true 를 싣는다(완료 창 «다시 예약» 말 · REBOOK_DONE_WORDS) */
  { const ymd = (() => { const d = new Date(Date.now() + 21 * 864e5); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })();
    const days = []; for (let i = 7; i <= 45; i++) { const d = new Date(Date.now() + i * 864e5); days.push(d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()); }
    G._cachedAvailability = () => ({ avail: days, full: {} });
    w = fresh({ 동의기록: JSON.stringify({ rebookDeposit: { pick: 'use' } }) }, { 개인코드: 'ME-TEST', 입금확인: '확인', 토큰: 'BKTOK', 신청일시: '2026-11-10 10:00', 선택날짜: '2026-12-10', 선택시간: '14:50' });
    sess(); G.setCustomerStage = realStage; props.setProperty('REBOOK_OK_ME-TEST', 'x');
    const av = G.handleGetAvailability({ token: 't' });
    ok('⑥-3 getAvailability 가 다시 예약 표시(rebook:true)를 싣는다 · 낸 예약금', av.ok === true && av.rebook === true && av.depositPaid === true, av);
    let e1; try { e1 = G.handleSubmitSchedule({ token: 't', dateKey: ymd, time: '14:50' }); } catch (e) { e1 = { err: String(e && e.message || e) }; }
    const bk = G.findRowByPersonalCode('ME-TEST');
    ok('⑥-3 진짜 세션 길로 시간 잡기 → 예약 «시간선택완료» · 고객 «신청접수» · 허용 표시 지워짐 · 예약금 «확인» 그대로(새 예약에 씀)', e1 && e1.ok === true && String(bk.get('상태')) === '시간선택완료' && w.C['현재단계'] === '신청접수' && !props.getProperty('REBOOK_OK_ME-TEST') && String(bk.get('입금확인')) === '확인', { e1, 상태: String(bk.get('상태')), 단계: w.C['현재단계'], mark: props.getProperty('REBOOK_OK_ME-TEST') });
    w.B['상태'] = '취소'; w.C['현재단계'] = '취소';   // 다시 취소됐다(이번엔 허용 표시 없음 — 허용은 한 번)
    const e2 = G.handleSubmitSchedule({ token: 't', dateKey: ymd, time: '14:50' });
    ok('⑥-3 두 번째(허용 표시 없음)는 cancelled 거절', e2 && e2.ok === false && e2.cancelled === true, e2);
    G.setCustomerStage = realStage; props.setProperty('REBOOK_OK_ME-TEST', 'x'); }
}

// ⑦ 정적
const cb = fs.readFileSync(path.join(SITE, 'automation/consultation/consultation-booking.gs'), 'utf8'), mp = fs.readFileSync(path.join(SITE, 'mypage.html'), 'utf8');
ok('⑦ 서버 스위치 REBOOK_ON = true (켬 · REBOOK_ON_1130)', /\nvar REBOOK_ON = true;/.test(cb));
ok('⑦ 화면 스위치 REBOOK_UI_ON = true (켬 · REBOOK_ON_1130)', /\nvar REBOOK_UI_ON = true;/.test(mp));
ok('⑦ submitSchedule 입구: 허용된 취소만 판정 · 아니면 지금 거절 글 그대로', /_rebookOk_\(row\.get\('개인코드'\)\)\) \{ _rbPlan = _rebookPlan_\(row\);/.test(cb) && /if \(!_rbPlan && String\(row\.get\('상태'\) \|\| ''\)\.trim\(\) === ST\.CANCELLED\) throw new Error\('취소된 예약입니다\. 다시 진행을 원하시면 카카오톡으로 문의해/.test(cb));
ok('⑦ 끈 판 카드 문구 그대로(«다시 진행을 원하시면 카카오톡으로 문의해 주세요.»)', mp.indexOf("<div class=\"cc-sub\">다시 진행을 원하시면 카카오톡으로 문의해 주세요.</div>") > -1 && /if \(REBOOK_UI_ON && c\.rebook && url\)/.test(mp));
ok('⑦ 종료 화면(고객 단계 취소)에서도 허용된 취소면 상담 카드를 그린다(스위치 뒤)', /if \(REBOOK_UI_ON && d\.stage==='취소' && d\.consult && d\.consult\.rebook\) renderConsult\(d\.consult, d\.product, d\);/.test(mp));
ok('⑦ 고르기 창 칩 둘 · 미리 고른 칩 없음(aria-pressed false 둘)', (mp.match(/data-rbpick="(use|refund)" aria-pressed="false"/g) || []).length === 2);

// 깨 보기
{ const real = G._rebookOk_; G._rebookOk_ = () => true; G.REBOOK_ON = false; ok('깨 보기: 허용 표시를 안 보는 꼴이면 ① 이 빨강이 된다', G._rebookOk_('ME-TEST') === true); G._rebookOk_ = real; G.REBOOK_ON = true; }
{ const src = cb.match(/function _rebookPlan_\(row\) \{[\s\S]*?\n\}/)[0].replace("if (pick !== 'use' && pick !== 'refund') return { error:", "if (false) return { error:");
  const f = new Function('findCustomerByCode', '_parseJsonSafe', src + '; return _rebookPlan_;')(G.findCustomerByCode, G._parseJsonSafe);
  w = fresh({}, { 입금확인: '확인' }); ok('깨 보기: 안 고른 채 통과하는 꼴이면 ③ 이 빨강이 된다', !f(B(w)).error); }

console.log(fail ? `━━ rebook — 빨강 ${fail}건 [REBOOK_1130]` : '━━ rebook — 통과 · 스위치 · 허용 표시 · 예약금 갈래 · 반영 · 단계 · 고르기 · 끈 판 그대로 · 깨 보기 둘 [REBOOK_1130]');
process.exit(fail ? 1 : 0);
