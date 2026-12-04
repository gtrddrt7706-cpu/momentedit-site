// [CAL_FLOOR_SRV_1130] 고객이 «새로» 고르는 예식일의 바닥(2027-07-01)을 서버도 지킨다 — J-1129-181 · 7부(서버) · 화면은 3-9.
//   ① 판정 함수 ② 값이 화면과 같다(assets/cal-floor.js 가 있으면 그것 · 없으면 inquiry.html OPEN) ③ 네 길(계약 요청 · 임시고정 변경 · 예식일 변경 견적/요청 · 상담 신청 임시고정)
//   ④ 이미 저장된 날짜는 그대로 ⑤ 관리자 계약서 발송은 손대지 않음. 진짜 GAS 함수를 _gasworld 샌드박스에서 부른다.
//   사용: node scripts/audit/cal-floor-srv.mjs  (MUT=nofloor 로 깨 보기 · 판정이 늘 통과)
import fs from 'node:fs'; import path from 'node:path';
import { openWorld } from './_gasworld.mjs';
let fail = 0; const ok = (c, l, d) => { if (c) console.log('  ✅ ' + l); else { fail++; console.log('  ❌ ' + l + (d ? ' — ' + d : '')); } };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { G, world } = openWorld(); world({}, {});
if (process.env.MUT === 'nofloor') G._calFloorBad_ = () => '';
console.log('[CAL_FLOOR_SRV_1130]');
const MSG = '2027년 7월 1일부터 고를 수 있어요.';
// ① 판정
ok(G._calFloorBad_('2027-06-30') === MSG, '① 바닥 앞 새 날짜 → 거절 글(화면 알림과 같은 말)', G._calFloorBad_('2027-06-30'));
ok(G._calFloorBad_('2027-07-01') === '' && G._calFloorBad_('2027-11-20') === '' && G._calFloorBad_('') === '', '② 바닥 날 · 그 뒤 · 빈 값 → 통과');
ok(G._calFloorBad_('2027-05-01', ['2027-05-01']) === '' && G._calFloorBad_('2027-05-01', '2027-05-01') === '' && G._calFloorBad_('2027-05-02', ['2027-05-01']) === MSG, '③ 저장된 날짜와 같으면 그대로(keep) · 다른 바닥 앞 날짜는 거절');
// ② 값이 화면과 같다
const gs = rd('automation/platform/70_journey.gs'); const srv = (gs.match(/var CAL_FLOOR_YMD = '(\d{4}-\d{2}-\d{2})';/) || [])[1];
let scr = '', where = '';
if (fs.existsSync(path.join(ROOT, 'assets/cal-floor.js'))) { scr = (rd('assets/cal-floor.js').match(/var FLOOR = '(\d{4}-\d{2}-\d{2})'/) || [])[1] || '';   /* 머리 주석의 날짜를 집지 않게 값 줄만 읽는다(3-1 #1932 + #1929 같이 돌린 판에서 찾음) */ where = 'assets/cal-floor.js'; }
else { const m = rd('inquiry.html').match(/var OPEN = new Date\((\d{4}), (\d{1,2}), (\d{1,2})\);/); if (m) scr = m[1] + '-' + String(+m[2] + 1).padStart(2, '0') + '-' + String(m[3]).padStart(2, '0'); where = 'inquiry.html OPEN'; }
ok(srv && scr && srv === scr, '④ 서버 값 = 화면 값(' + where + ')', srv + ' / ' + scr);
// ③ 네 길 — 실제 함수로
const S = { '예식일': '', '동의기록': '{}', '개인코드': 'ME-FL1', '현재단계': '계약완료', '계약상태': '서명완료' };
const cust = { num: 2, get: (h) => (h in S ? S[h] : '') };
G.resolveSession = () => ({ ok: true, row: cust }); G.findCustomerByCode = () => cust; G.getCustomersSheet = () => ({}); G.buildHeaderIndex = () => ({});
G._weddingSlotTaken = () => false; G._changeGuard = () => ({ ok: true }); G._changeFeeQuote = () => ({ fee: 0, basis: '', used: 0, dd: 0 });
G.touchCustomer = () => {}; G._recordHandler = () => {}; G.notifyKakao = () => {}; G._holdCalDelete = () => {};
const SL = G.WEDDING_SLOT.SLOTS[0];
// 예식일 변경(견적 · 요청)
S.예식일 = '2027-05-08'; S.동의기록 = JSON.stringify({ 계약정보: { weddingTime: SL } });
let r = G.handleQuoteWeddingChange({ token: 't', toDate: '2027-06-12', toSlot: SL });
ok(r.ok === false && r.error === MSG, '⑤ 예식일 변경 견적 · 바닥 앞 새 날짜 → 거절', JSON.stringify(r));
r = G.handleRequestWeddingChange({ token: 't', toDate: '2027-06-12', toSlot: SL });
ok(r.ok === false && r.error === MSG, '⑥ 예식일 변경 요청 · 바닥 앞 새 날짜 → 거절', JSON.stringify(r));
const SL2 = G.WEDDING_SLOT.SLOTS[1] || SL;
r = G.handleQuoteWeddingChange({ token: 't', toDate: '2027-05-08', toSlot: SL2 });
ok(r.ok === true || SL2 === SL, '⑦ 저장된 바닥 앞 예식일에서 시간만 바꾸기 → 그대로 받음', JSON.stringify(r));
r = G.handleQuoteWeddingChange({ token: 't', toDate: '2027-08-14', toSlot: SL });
ok(r.ok === true, '⑧ 바닥 뒤 새 날짜 → 받음', JSON.stringify(r));
// 임시고정 변경
S.예식일 = ''; S.동의기록 = JSON.stringify({ 가예약: { date: '2027-05-15', slot: SL, status: '승인' } });
r = G.handleChangeWeddingHold({ token: 't', date: '2027-06-05', slot: SL });
ok(r.ok === false && r.error === MSG, '⑨ 임시고정 변경 · 바닥 앞 새 날짜 → 거절', JSON.stringify(r));
r = G.handleChangeWeddingHold({ token: 't', date: '2027-05-15', slot: SL2 });
ok(r.ok === true || SL2 === SL, '⑩ 지금 임시고정 날짜(바닥 앞)에서 시간만 → 그대로', JSON.stringify(r));
// 계약 요청(서버 판정 자리만 글로 · 앞 검사가 많아 실행 대신 순서를 본다)
const rc = gs.slice(gs.indexOf('function handleRequestContract('), gs.indexOf('function buildContractInfoState('));
ok(/_calFloorBad_\(wed, \[_ymdOf\(cust\.get\('예식일'\)\), rec\.가예약 && rec\.가예약\.date, rec\.계약정보 && rec\.계약정보\.weddingDate\]\)/.test(rc) && rc.indexOf('_calFloorBad_(') < rc.indexOf('_weddingSlotTaken('), '⑪ 계약 요청 · 바닥 판정(저장된 예식일 · 임시고정 · 앞 요청 날짜는 keep) · 마감 검사 앞');
// 상담 신청 임시고정
const cb = rd('automation/consultation/consultation-booking.gs');
ok(/_calFloorBad_\(_hd, \[_ex && _ex\.date, _ymdOf\(_cust\.get\('예식일'\)\)\]\)\) throw new Error\('hold-floor'\)/.test(cb), '⑫ 상담 신청 임시고정 · 바닥 앞 새 날짜는 저장하지 않음(본 예약은 그대로)');
// ⑤ 관리자 계약서 발송은 그대로
const ad = rd('automation/admin/admin.gs'); const sc = ad.slice(ad.indexOf('function adminSendContract('), ad.indexOf('function adminSendContract(') + 6000);
ok(sc.indexOf('_calFloorBad_') === -1, '⑬ 관리자 계약서 발송 창은 바닥을 걸지 않음');
console.log(fail ? `CAL_FLOOR_SRV 실패 ${fail}건` : 'CAL_FLOOR_SRV OK');
process.exit(fail ? 1 : 0);
