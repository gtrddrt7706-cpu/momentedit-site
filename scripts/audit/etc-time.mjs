// [ETC_TIME_1130] [ACCEPT_CONSENT_1130] (CEO 19:12 · J-1129-124 Q1 · Q2)
//   Q2 관리자 변경 제안 «기타 시간» — 관리자 제안에만 · 09:00 ~ 21:00 5분 단위 · 충돌은 상담 시간(40분)이 겹치는지 · 정해진 칸끼리는 예전과 같다 · 고객 시간표는 4칸 그대로.
//   Q1 «변경 수락» 단추 = «고객 동의 받고 확정» + 한 줄 «고객과 통화 · 문자로 동의 받은 뒤 누르세요» · 확인 창도 같은 말.
//   진짜 GAS 함수를 _gasworld 샌드박스에서 부른다. 사용: node scripts/audit/etc-time.mjs  (MUT=exact 로 깨 보기 · 겹침 대신 글자 비교)
import fs from 'node:fs'; import path from 'node:path';
import { openWorld, kstAheadWeekday } from './_gasworld.mjs';
let fail = 0; const ok = (c, l, d) => { if (c) console.log('  ✅ ' + l); else { fail++; console.log('  ❌ ' + l + (d ? ' — ' + d : '')); } };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { G, world } = openWorld(); world({}, {});
if (process.env.MUT === 'exact') G._slotOverlap_ = (a, b) => String(a).trim() === String(b).trim();
console.log('[ETC_TIME_1130 · ACCEPT_CONSENT_1130]');
// ① 겹침 자
ok(G._slotOverlap_('14:50', '14:50') && G._slotOverlap_('15:10', '14:50') && G._slotOverlap_('14:20', '14:50'), '① 같은 시각 · 40분 안은 겹침', '');
ok(!G._slotOverlap_('15:30', '14:50') && !G._slotOverlap_('18:10', '19:30') && !G._slotOverlap_('11:30', '14:50'), '② 40분 이상 떨어지면 안 겹침 · 정해진 칸끼리는 예전처럼 안 겹침');
// ③ _slotTaken 이 겹침으로 잰다(확정 14:50 이 있으면 기타 15:10 은 찼다)
const dk = kstAheadWeekday(9);
const rows = [{ 선택날짜: dk, 선택시간: '14:50', 상태: '확정' }, { 선택날짜: dk, 선택시간: '18:10', 상태: '시간선택완료' }];
const H = ['선택날짜', '선택시간', '상태']; const CO = { 선택날짜: 1, 선택시간: 2, 상태: 3 };
G.getSheet = () => ({ getLastRow: () => rows.length + 1, getLastColumn: () => 3, getRange: (r, c, nr) => ({ getValues: () => rows.slice(0, nr).map((x) => H.map((h) => x[h])) }) });
G.buildHeaderIndex = () => CO; G.SYS = Object.assign({}, G.SYS || {}, { DATA_START_ROW: 2 });
ok(G._slotTaken(dk, '15:10', 99) === true, '③ 확정 14:50 옆 기타 15:10 → 찼다');
ok(G._slotTaken(dk, '15:40', 99) === false && G._slotTaken(dk, '11:30', 99) === false, '④ 15:40 · 11:30 → 비었다');
ok(G._slotTaken(dk, '18:10', 99) === false, '⑤ 아직 승인 전(시간선택완료)은 예전처럼 막지 않는다');
// ⑥ adminProposeTime: 기타 시간은 etc 일 때만 · 범위 · 5분 · 충돌
const sent = []; G.findRowByPersonalCode = () => ({ num: 3 }); G.row = () => ({ num: 3, get: (h) => ({ 상태: '확정', 토큰: 'TK' })[h] || '' });
G.submitProposal = (t, s, d, tm) => sent.push(tm); G._recordHandler = () => {}; G.notifyKakao = () => {};
G.slotsForDate = () => ['11:30', '14:50', '18:10', '19:30'];
const P = (t, e) => G.adminProposeTime('ME-ETC', dk, t, '', e);
ok(P('16:05').ok === false, '⑥ 칸 밖 시각을 etc 없이 보내면 예전처럼 거절');
ok(P('16:05', true).ok === true && sent.indexOf('16:05') !== -1, '⑦ etc 이면 칸 밖 16:05 를 받는다', JSON.stringify(sent));
ok(P('16:07', true).ok === false && P('08:55', true).ok === false && P('21:05', true).ok === false && P('9:00', true).ok === false, '⑧ 5분 단위 · 09:00 ~ 21:00 · HH:MM 만');
ok(P('15:10', true).ok === false, '⑨ 기타 시간도 충돌 검사(확정 14:50 과 겹침) → 거절');
// ⑩ 관리 화면
const html = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
ok(/<option value="__etc">기타 시간<\/option>/.test(html) && /id="pEtc" min="09:00" max="21:00" step="300"/.test(html), '⑩ 제안 창에 «기타 시간» 칸(날짜 고른 뒤 · 09:00 ~ 21:00 · 5분)');
ok(html.indexOf("].concat(etc?[true]:[]),code,'제안 보내기')") !== -1, '⑪ 기타 시간일 때만 서버에 etc 를 보낸다');
ok(html.indexOf("ab('accept','고객 동의 받고 확정')") !== -1 && html.indexOf('고객과 통화 · 문자로 동의 받은 뒤 누르세요') !== -1 && html.indexOf('✓ 변경 수락') === -1, '⑫ Q1 단추 이름 · 옆 한 줄 · 옛 이름 0');
ok(/title:'고객 동의 받고 확정할까요\?'/.test(html), '⑬ 확인 창도 같은 말');
// ⑮ Q3 · 제안 창 야간 보류 한 줄 = 95_notify 의 실제 시각(21 ~ 8시)과 같은 말
const nf = fs.readFileSync(path.join(ROOT, 'automation/platform/95_notify.gs'), 'utf8');
ok(html.indexOf("li('밤 9시 ~ 아침 8시는 카톡이 아침 8시에 가요')") !== -1 && /return h >= 21 \|\| h < 8;/.test(nf), '⑮ 제안 창 한 줄 «밤 9시 ~ 아침 8시는 카톡이 아침 8시에 가요» · 야간 보류 시각과 같다');
// ⑭ 고객 시간표는 그대로
const bk = fs.readFileSync(path.join(ROOT, 'automation/consultation/consultation-booking.gs'), 'utf8');
ok(/SLOTS_WEEKDAY: \['11:30', '14:50', '18:10', '19:30'\]/.test(bk) && /SLOTS_WEEKEND: \['18:20'\]/.test(bk), '⑭ 고객 시간표 4칸 · 주말 1칸 그대로');
console.log(fail ? `ETC_TIME 실패 ${fail}건` : 'ETC_TIME OK');
process.exit(fail ? 1 : 0);
