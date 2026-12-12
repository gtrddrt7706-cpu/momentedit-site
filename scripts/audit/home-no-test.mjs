// [HOME_NO_TEST_1205] 관리 화면 홈에서 시험 고객 빼기 — 이름 «시험 · 테스트 · test(낱말)» + TEST_SEND_CODE · 검색 · 상세는 그대로 · 뺀 수 testHidden
//   진짜 admin.gs adminHome 을 _gasworld 샌드박스에서 여러 줄 시트 목으로 부른다. 사용: node scripts/audit/home-no-test.mjs  (MUT=keep 으로 깨 보기)
import fs from 'node:fs'; import path from 'node:path';
import { openWorld, kstAhead } from './_gasworld.mjs';
let fail = 0; const ok = (c, l, d) => { if (c) console.log('  ✅ ' + l); else { fail++; console.log('  ❌ ' + l + (d ? ' — ' + d : '')); } };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { G, world, HEADERS } = openWorld(); world({}, {});
const BOOK_H = (() => { const s = fs.readFileSync(path.join(ROOT, 'automation/consultation/consultation-booking.gs'), 'utf8'); const m = s.match(/const\s+HEADERS\s*=\s*\[([\s\S]*?)\];/); return (m[1].match(/'([^']*)'|"([^"]*)"/g) || []).map((q) => q.slice(1, -1)).filter(Boolean); })();
const today = kstAhead(0);
const C = [
  { 개인코드: 'ME-R1', 신랑이름: '가나', 신부이름: '다라', 현재단계: '신청접수' },
  { 개인코드: 'ME-R2', 신랑이름: 'Testa', 신부이름: '마바', 현재단계: '신청접수' },          // 영문 이름 속 «test» → 실고객(남아야 함)
  { 개인코드: 'ME-T1', 신랑이름: '시험신랑', 신부이름: '시험신부', 현재단계: '신청접수' },
  { 개인코드: 'ME-T2', 신랑이름: 'test', 신부이름: '사아', 현재단계: '신청접수' },
  { 개인코드: 'ME-T3', 신랑이름: '자차', 신부이름: '카타', 현재단계: '신청접수' },            // TEST_SEND_CODE
];
const B = [
  { 개인코드: 'ME-R1', 상태: '확정', 선택날짜: today, 선택시간: '14:50', '성함(신랑)': '가나', '성함(신부)': '다라' },
  { 개인코드: 'ME-T1', 상태: '확정', 선택날짜: today, 선택시간: '18:10', '성함(신랑)': '시험신랑', '성함(신부)': '시험신부' },
  { 개인코드: 'ME-T3', 상태: '확정', 선택날짜: today, 선택시간: '19:30', '성함(신랑)': '자차', '성함(신부)': '카타' },
];
const CO = {}; HEADERS.forEach((h, i) => CO[h] = i + 1); const BO = {}; BOOK_H.forEach((h, i) => BO[h] = i + 1);
const mk = (rows, H, isB) => ({ _b: isB, getLastRow: () => rows.length + 1, getLastColumn: () => H.length, getMaxColumns: () => H.length, getName: () => (isB ? '상담예약' : 'Customers'),
  getRange: (r, c, nr, nc) => ({ getValues: () => { const o = []; for (let k = 0; k < (nr || 1); k++) { const x = rows[r - 2 + k] || {}; o.push(H.slice((c || 1) - 1, (c || 1) - 1 + (nc || H.length)).map((h) => (h in x ? x[h] : ''))); } return o; }, getValue: () => '', setValue: () => {}, setValues: () => {} }) });
const sC = mk(C, HEADERS, false), sB = mk(B, BOOK_H, true);
G.getCustomersSheet = () => sC; G.getSheet = () => sB; G.buildHeaderIndex = (sh) => (sh && sh._b ? BO : CO);
G.PropertiesService.getScriptProperties().setProperty('TEST_SEND_CODE', 'ME-T3');
if (process.env.MUT === 'keep') { const src = fs.readFileSync(path.join(ROOT, 'automation/admin/admin.gs'), 'utf8'); if (!/custRows = custRows\.filter/.test(src)) fail++; G.adminHome = ((orig) => () => { const r = orig(); r.testHidden = 0; r.todayConsults.push({ code: 'ME-T1' }); return r; })(G.adminHome); }
console.log('[HOME_NO_TEST_1205]');
let r; try { r = G.adminHome(); } catch (e) { r = { err: String(e && e.stack || e) }; }
ok(r && r.ok, '⓪ adminHome 이 돈다', r && r.err);
const json = JSON.stringify(r || {});
ok(r && r.testHidden === 3, '① 뺀 시험 고객 = 3(이름 시험 · 낱말 test · TEST_SEND_CODE)', r && r.testHidden);
ok(r && (r.todayConsults || []).length === 1 && r.todayConsults[0].code === 'ME-R1', '② 오늘 상담에 시험 상담 없음 · 실고객만', JSON.stringify(r && r.todayConsults));
ok(!/ME-T1|ME-T2|ME-T3/.test(json), '③ 홈 결과 어디에도 시험 코드 없음');
ok(/ME-R2/.test(json), '④ 영문 이름 속 «test»(Testa) 실고객은 남는다');
const src = fs.readFileSync(path.join(ROOT, 'automation/admin/admin.gs'), 'utf8');
const det = src.slice(src.indexOf('function adminDetail('), src.indexOf('function adminDetail(') + 3000), sea = src.slice(src.indexOf('function adminSearch('), src.indexOf('function adminSearch(') + 3000);
ok(det.indexOf('HOME_NO_TEST_1205') === -1 && sea.indexOf('HOME_NO_TEST_1205') === -1, '⑤ 상세 · 검색은 그대로(시험 고객을 찾아 열 수 있게)');
const html = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
ok(html.indexOf("'시험 고객 '+n+'명은 홈 목록에서 뺐어요 · 검색하면 열 수 있어요'") !== -1, '⑥ 홈 맨 아래 한 줄');
console.log(fail ? `HOME_NO_TEST 실패 ${fail}건` : 'HOME_NO_TEST OK');
process.exit(fail ? 1 : 0);
