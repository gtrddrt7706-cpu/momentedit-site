// [COUNT_ONLY_1130] adminCountsOnly — 숫자만 · 이름 · 연락처 · 코드가 결과와 로그에 없다 · 쓰기 0 · 시험 · 취소 · 환불 거름 · 2027-06-30 이전 셈.
//   진짜 admin.gs 함수를 _gasworld 샌드박스에서 여러 줄 시트 목으로 부른다. 사용: node scripts/audit/count-only.mjs  (MUT=leak 으로 깨 보기)
import fs from 'node:fs'; import path from 'node:path';
import { openWorld } from './_gasworld.mjs';
let fail = 0; const ok = (c, l, d) => { if (c) console.log('  ✅ ' + l); else { fail++; console.log('  ❌ ' + l + (d ? ' — ' + d : '')); } };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { G, world, HEADERS } = openWorld(); world({}, {});
const BOOK_H = (() => { const s = fs.readFileSync(path.join(ROOT, 'automation/consultation/consultation-booking.gs'), 'utf8'); const m = s.match(/const\s+HEADERS\s*=\s*\[([\s\S]*?)\];/); return (m[1].match(/'([^']*)'|"([^"]*)"/g) || []).map((q) => q.slice(1, -1)).filter(Boolean); })();
const NAME = (i) => ({ 신랑이름: '가나' + i, 신부이름: '다라' + i, 연락처: '010-9999-00' + String(i).padStart(2, '0') });
const C = [
  Object.assign({ 개인코드: 'ME-A1', 현재단계: '제작중', 입금상태: '확인', 계약상태: '서명완료', 예식일: '2027-05-10' }, NAME(1)),                     // 돈 냄 · 이전 · 서명
  Object.assign({ 개인코드: 'ME-A2', 현재단계: '입금완료', 입금상태: '확인', 계약상태: '서명완료', 예식일: '2027-09-10' }, NAME(2)),                   // 돈 냄 · 이후
  Object.assign({ 개인코드: 'ME-A3', 현재단계: '취소', 입금상태: '확인', 계약상태: '서명완료', 예식일: '2027-05-10' }, NAME(3)),                       // 취소 → 뺌
  Object.assign({ 개인코드: 'ME-A4', 현재단계: '입금완료', 입금상태: '확인', 동의기록: JSON.stringify({ 환불완료: '2026-11-01' }) }, NAME(4)),            // 환불 → 뺌
  Object.assign({ 개인코드: 'ME-A5', 현재단계: '제작중', 입금상태: '확인', 계약상태: '서명완료', 예식일: '2027-03-01', 신랑이름: '시험신랑', 신부이름: '시험신부' }), // 시험 → 뺌
  Object.assign({ 개인코드: 'ME-A6', 현재단계: '상담완료', 동의기록: JSON.stringify({ 가예약: { date: '2027-06-01', status: '승인' } }) }, NAME(6)),     // 임시고정 · 이전
  Object.assign({ 개인코드: 'ME-A7', 현재단계: '상담완료', 동의기록: JSON.stringify({ 가예약: { date: '2027-06-01', status: '요청' } }) }, NAME(7)),     // 요청만 → 안 셈
  Object.assign({ 개인코드: 'ME-A8', 현재단계: '상담확정' }, NAME(8)),                                                                                // 상담 예약금만
];
const B = [{ 개인코드: 'ME-A8', 상태: '확정', 입금확인: '확인', 경로: 'Instagram', 유입꼬리표: 'instagram / social / profile' }, { 개인코드: 'ME-A1', 상태: '확정', 입금확인: '확인', 경로: '기타 · 가나1 님 소개(010-9999-0001)' }, { 개인코드: 'ME-A9', 상태: '취소', 입금확인: '확인', 경로: '웨딩 플랫폼 · 어디어디' },
  { 개인코드: 'ME-A5', 상태: '확정', 경로: 'Instagram' }, { 개인코드: 'ME-A8', 상태: '취소', 경로: '지인 추천' }, { 개인코드: 'ME-A2', 상태: '확정', 경로: '' }];   // [COUNT_ROUTE_1204] A5 = 시험(뺌) · A8 두 번째 줄 = 같은 코드(한 번만)
const CO = {}; HEADERS.forEach((h, i) => CO[h] = i + 1); const BO = {}; BOOK_H.forEach((h, i) => BO[h] = i + 1);
let writes = 0;
const mk = (rows, H) => ({ getLastRow: () => rows.length + 1, getLastColumn: () => H.length, getRange: (r, c, nr, nc) => ({
  getValues: () => { const o = []; for (let k = 0; k < (nr || 1); k++) { const x = rows[r - 2 + k] || {}; o.push(H.slice((c || 1) - 1, (c || 1) - 1 + (nc || H.length)).map((h) => (h in x ? x[h] : ''))); } return o; },
  setValue: () => { writes++; }, setValues: () => { writes++; } }) });
const sC = mk(C, HEADERS), sB = mk(B, BOOK_H); sB._b = 1;
G.getCustomersSheet = () => sC; G.getSheet = () => sB; G.buildHeaderIndex = (sh) => (sh && sh._b ? BO : CO);
const logs = []; G.Logger = { log: (x) => logs.push(String(x)) };
G.SpreadsheetApp = { getActive: () => ({ getSheetByName: (n) => n === '자료정리기록' ? { getLastRow: () => 3, getRange: () => ({ getValues: () => [['2026-11-30', '시험']] }) } : null }) };
G.PropertiesService.getScriptProperties().deleteProperty('PURGE_LIVE');
if (process.env.MUT === 'leak') { const orig = G.adminCountsOnly; G.adminCountsOnly = (c) => { const r = orig(c); r.who = C[0].신랑이름; return r; }; }
console.log('[COUNT_ONLY_1130]');
const r = G.adminCountsOnly();
ok(r.paid.contractDeposit === 2, '① 돈 낸 사전 예약(계약금 확인) = 2(시험 · 취소 · 환불 뺌)', JSON.stringify(r.paid));
ok(r.paid.excludedTest === 1 && r.paid.excludedStopped === 1 && r.paid.excludedRefunded === 1, '② 뺀 수가 갈래마다 보인다', JSON.stringify(r.paid));
ok(r.paid.consultDepositOnly === 1, '③ 상담 예약금만 낸 수 = 1(계약금 낸 분 · 취소 예약 겹쳐 세지 않음)', String(r.paid.consultDepositOnly));
ok(r.before.signed === 1 && r.before.hold === 1 && r.before.either === 2, '④ 2027-06-30 이전 = 서명 1 · 임시고정 승인 1 · 합 2(요청만 · 이후 · 취소 · 시험 안 셈)', JSON.stringify(r.before));
ok(r.purge.live === false && r.purge.lastMode === '시험' && r.purge.lastLog === '2026-11-30', '⑤ 삭제 스위치 · 정리 기록 마지막 줄', JSON.stringify(r.purge));
const rb = r.route && r.route.by;
ok(r.route && r.route.total === 4 && rb.Instagram === 1 && rb['기타'] === 1 && rb['웨딩 플랫폼'] === 1 && rb['적지 않음'] === 1 && rb['지인 추천'] === 0, '⑧ 경로별 상담 신청 = 칸 이름만 · 시험 뺌 · 같은 코드 한 번 [COUNT_ROUTE_1204]', JSON.stringify(r.route));
ok(r.route && r.route.utm['instagram / social / profile'] === 1, '⑨ 유입 꼬리표 센다', JSON.stringify(r.route && r.route.utm));
const txt = JSON.stringify(r) + logs.join('\n');
const leak = C.concat(B).some((x) => [x.신랑이름, x.신부이름, x.연락처, x.개인코드].filter(Boolean).some((v) => txt.indexOf(String(v)) !== -1)) || /가나1|010-9999-0001|어디어디/.test(txt);   // [COUNT_ROUTE_1204] 경로 자유 글도 새면 안 된다
ok(!leak, '⑥ 결과 · 로그에 이름 · 연락처 · 코드 없음', leak ? '새어 나감' : '');
ok(writes === 0, '⑦ 시트 쓰기 0', String(writes));
console.log(fail ? `COUNT_ONLY 실패 ${fail}건` : 'COUNT_ONLY OK');
process.exit(fail ? 1 : 0);
