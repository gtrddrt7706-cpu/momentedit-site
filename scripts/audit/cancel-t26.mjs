// [CANCEL_T26_1130] 관리자 취소 → 고객 알림톡 T26 — 한 번 취소 = 한 통 · 고객 셀프 취소엔 안 붙음 · 스위치(off) 꺼짐이면 발송 0 · 이미 취소면 0.
//   진짜 .gs 함수(doAdminCancel · actCancel · _maybeRefundAcctReq · notifyKakao)를 _gasworld 샌드박스로 부른다. 깨 보면 빨강(아래 MUT).
//   사용: node scripts/audit/cancel-t26.mjs
import { openWorld } from './_gasworld.mjs';
let fail = 0; const ok = (c, l, d) => { if (c) console.log('  ✅ ' + l); else { fail++; console.log('  ❌ ' + l + (d ? ' — ' + d : '')); } };
const { G, world } = openWorld();
const MUT = process.env.MUT || '';
const sent = (w) => w.ev.filter((e) => e.t === 'notify').map((e) => e.k);
function run(cust, book, how) {
  const w = world(Object.assign({ 현재단계: '상담확정', 상품타입: '시그니처' }, cust), Object.assign({ 상태: '확정', 선택날짜: '2026-12-10', 선택시간: '14:50', 토큰: 'TK' }, book));
  G.deleteCalendarEvent = () => true; G.sendCancelEmail_ = () => {};
  if (MUT === 'always') G._maybeRefundAcctReq = function () { G.notifyKakao('cust.refundAcctReq', 'ME-TEST'); return false; };
  const sheet = G.getSheet(), colOf = G.buildHeaderIndex(sheet), r = G.findRowByPersonalCode('ME-TEST');
  if (how === 'self') G.actCancel(sheet, colOf, r); else G.doAdminCancel(sheet, colOf, r);
  return sent(w);
}
console.log('[CANCEL_T26_1130]');
let s = run({}, {}, 'admin');
ok(s.filter((k) => k === 'cust.consultCanceled').length === 1 && !s.includes('cust.refundAcctReq'), '① 받은 돈 없음 → T26 한 통', s.join(','));
s = run({}, { 입금확인: '확인' }, 'admin');
ok(s.includes('cust.refundAcctReq') && !s.includes('cust.consultCanceled'), '② 예약금 받음 · 계좌 없음 → T22 만(T26 생략)', s.join(','));
G._depositCardOf = () => ({ orderId: 'X' });
s = run({}, { 입금확인: '확인' }, 'admin');
ok(!s.includes('cust.refundAcctReq') && s.filter((k) => k === 'cust.consultCanceled').length === 1, '③ 카드 예약금 → T26 한 통(T22 없음)', s.join(','));
G._depositCardOf = () => null;
s = run({}, { 상태: '취소' }, 'admin');
ok(!s.includes('cust.consultCanceled'), '④ 이미 취소된 예약 → 0통', s.join(','));
s = run({}, {}, 'self');
ok(!s.includes('cust.consultCanceled'), '⑤ 고객 셀프 취소 길(actCancel 만) → T26 없음', s.join(','));
// ⑥ 스위치: 진짜 notifyKakao 로 off 를 본다
{ const { G: G2, world: w2 } = openWorld(); const real = G2.notifyKakao; w2({}, {}); G2.notifyKakao = real;
  let hits = 0; G2.UrlFetchApp = { fetch: () => { hits++; return { getResponseCode: () => 200, getContentText: () => '{}' }; } };
  const off = G2.NOTIFY_EVENTS && G2.NOTIFY_EVENTS['cust.consultCanceled'] && G2.NOTIFY_EVENTS['cust.consultCanceled'].off;
  const r = G2.notifyKakao('cust.consultCanceled', 'ME-TEST', { date: '2026-12-10', time: '14:50' });
  ok(off === true && r === false && hits === 0, '⑥ 스위치 off(승인 전) → 실제 발송 0', 'off=' + off + ' r=' + r + ' hits=' + hits);
  const m = G2._nfCustomerMsg('cust.consultCanceled', '시험', { date: '2026-12-10', time: '14:50', snap: false });
  ok(m && m.vars['#{유형}'] === '상담' && /12/.test(m.vars['#{일시}']) && /카카오톡으로 문의/.test(m.text) && m.text.indexOf('—') < 0, '⑦ 글 · 변수 셋(#{이름} #{유형} #{일시}) · 마이페이지 취소 카드와 같은 말 · 전각 줄표 없음', JSON.stringify(m && m.vars)); }
// ⑧ 시험 발송 testKakaoT26 [TEST_T26_1130] — 스위치가 꺼져 있어도 ADMIN_PHONE 으로만 1건 · 템플릿 T26 로
{ const { G: G3, world: w3 } = openWorld(); w3({}, {}); const sent = [];
  G3._nfProps_ = () => ({ key: 'k', secret: 's', sender: '0200000000', pfId: 'PF', adminPhone: '01000000000', templates: { 'cust.consultCanceled': 'KA01TPT26TEST' } });
  G3._solapiSend = (cfg, msg) => { sent.push(msg); return true; };
  if (MUT === 'past') { const o = G3.notifyTestKakao; G3.testKakaoT26 = () => o(null, 'cust.consultCanceled'); }
  if (MUT === 'cust') G3.testKakaoT26 = () => G3.notifyTestKakao('01099998888', 'cust.consultCanceled');
  const r = G3.testKakaoT26();
  ok(r === true && sent.length === 1 && sent[0].to === '01000000000' && sent[0].kakaoOptions.templateId === 'KA01TPT26TEST', '⑧ testKakaoT26 → 스위치 꺼짐이어도 ADMIN_PHONE 으로 T26 1건', JSON.stringify(sent.map((x) => [x.to, x.kakaoOptions && x.kakaoOptions.templateId])));
  const shown = String((sent[0] && sent[0].kakaoOptions.variables['#{일시}']) || '');
  const mm = shown.match(/(\d{4})년 (\d{1,2})월 (\d{1,2})일/); const iso = mm ? mm[1] + '-' + mm[2].padStart(2, '0') + '-' + mm[3].padStart(2, '0') : '';
  ok(iso && iso > new Date().toISOString().slice(0, 10), '⑨ 시험 취소 일시는 앞날짜(지난 날짜로 가지 않음)', shown); }
console.log(fail ? `CANCEL_T26 실패 ${fail}건` : 'CANCEL_T26 OK');
process.exit(fail ? 1 : 0);
