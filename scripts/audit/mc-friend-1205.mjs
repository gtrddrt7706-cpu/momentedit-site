#!/usr/bin/env node
/* ★[MC_FRIEND_1205 2026-12-05 J-1205-03 · 7-0 · 값은 3-9 확정] 지인 사회자 — 진짜 80_production · admin · 70_journey 를 _gasworld 샌드박스에서 부른다
   (고객 시트 · 제작 데이터 · 세션만 흉내 · 실제 고객 · 시트 없음)
   ① 값 한 곳 — rd.mc 만 읽는다(S.mc 안 읽음) · MC_FRIEND_VALUES 는 _mcFriendOf_ 한 곳 · 화면은 d.mc 만
   ② 관리 할 일(진짜 adminHome) — 지인 사회자 · D-7 ~ 전날 · 확인 없음일 때만 · 예식이 지나면 없음 · 예식일이 미뤄져 옛 확인이면 다시 뜸
   ③ «확인했어요»(adminMcAck) — 확인한 날짜 하나만 · 창 밖 · 지인 사회자 아님은 거절 · 누른 뒤 줄 사라짐
   ④ 관리 상세 d.mc(진짜 adminDetail 의 그 줄)
   ⑤ 대본 링크(handleMcScriptLink) — 그 부부 것만 · 같은 주소 · 코드가 주소에 없음 · closesAt = 예식 + 30일 · 거절 코드 L0 · 상한 L1 · 로그인 풀림
   ⑥ 보기 입구(handleMcScriptView) — 서명 · 날짜 바꿔치기 거절 · 닫힘은 시트를 읽기 전 · 지인 사회자를 뺀 식순 · 취소 · 상한 · 골격(summary.mc 먼저 · 없으면 flow · 케이크 뺌)
   ⑦ 30일 정리(_pgMc_) — MCACK_ 지움(예식 + 30일 지남 · 고객 없음) · 시험 모드는 세기만 · S.mcName 은 MC_NAME_PURGE_ON='Y' 일 때만 · 하루 정리에 한 칸
   ⑧ 입구 · 오류 자리 · 화면 글(mc-script.html · admin.html)
   깨 보기(MUT=): svalue · noack · nowin · nosig · noclose · nocap · nopurge · nameon — 모두 빨강이어야 한다
   종료 코드 0 통과 · 1 실패 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { openWorld, kstAhead } from './_gasworld.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
const PROD = fs.readFileSync(path.join(ROOT, 'automation/platform/80_production.gs'), 'utf8');
const ADM = fs.readFileSync(path.join(ROOT, 'automation/admin/admin.gs'), 'utf8');
const JRN = fs.readFileSync(path.join(ROOT, 'automation/platform/70_journey.gs'), 'utf8');
const ROUTER = fs.readFileSync(path.join(ROOT, 'automation/consultation/consultation-booking.gs'), 'utf8');
const AHTML = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
const PAGE = fs.readFileSync(path.join(ROOT, 'mc-script.html'), 'utf8');
const { G, HEADERS, world } = openWorld(); world({}, {});
const fnSrc = (src, name) => { const a = src.indexOf('function ' + name + '('); const b = src.indexOf('\n}\n', a); if (a < 0 || b < 0) throw new Error('함수 없음 ' + name); return src.slice(a, b + 3); };
const mut = (src, name, from, to) => { const f = fnSrc(src, name); if (!f.includes(from)) { console.log('FAIL 깨 보기 자리를 못 찾음 ' + name); process.exit(1); } vm.runInContext(f.replace(from, to), G); };
const MUT = process.env.MUT || '';
if (MUT === 'svalue') mut(PROD, '_mcFriendOf_', "String(rd.mc == null ? '' : rd.mc)", "String(rd.mc || (rd.S && rd.S.mc) || '')");
if (MUT === 'noack') mut(ADM, 'adminHome', "&& !_mcAckOk_(_pmProps()['MCACK_' + code], _mcW))", ')');
if (MUT === 'nowin') mut(PROD, '_mcAckOk_', 'return dd != null && dd >= 0 && dd <= 7;', 'return !!a;');
if (MUT === 'nosig') mut(PROD, 'handleMcScriptView', 'if (_mcSig_(code, closesAt) !== sig) continue;', '');
if (MUT === 'noclose') mut(PROD, 'handleMcScriptView', "if (_kstYmd(new Date()) > closesAt) return { ok: false, closed: true, ecode: 'G0', error: '링크가 닫혔어요' };", '');
if (MUT === 'nocap') mut(PROD, 'handleMcScriptLink', "if (_mcCapHit_('mcL_' + code", "if (false && _mcCapHit_('mcL_' + code");
if (MUT === 'nopurge') mut(JRN, '_pgMc_', 'if (live) { try { props.deleteProperty(k); }', 'if (false) { try { props.deleteProperty(k); }');
if (MUT === 'nameon') mut(JRN, '_pgMc_', "var nameOn = String(all.MC_NAME_PURGE_ON || '') === 'Y';", 'var nameOn = true;');

const today = kstAhead(0), D = (n) => kstAhead(n);
const add30 = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d) + 30 * 864e5); return t.toISOString().slice(0, 10); };
const FR = '지인 사회자';
const rd = (mc, extra) => Object.assign({ _v: 3, S: { on: {} }, summary: { flow: ['하객 맞이', '입장', '케이크 커팅', '서약', '닫는 인사'] } }, mc === undefined ? {} : { mc }, extra || {});
/* 고객 표 — 코드 · 이름 · 단계 · 예식일 · 식순 초안 */
const CUST = [
  ['ME-F5', '가람', '나래', '제작중', D(5), rd(FR, { S: { mcName: '김사회' } })],
  ['ME-F1', '다온', '라온', '제작중', D(1), rd(FR)],
  ['ME-F7', '마루', '바다', '입금완료', D(7), rd(FR)],
  ['ME-FA', '사랑', '아라', '제작중', D(5), rd(FR)],             // 이번 창에 확인함
  ['ME-FO', '자람', '차오', '제작중', D(4), rd(FR)],             // 예식이 미뤄져 옛 확인(창 밖)
  ['ME-F9', '카라', '타라', '제작중', D(9), rd(FR)],
  ['ME-F0', '파랑', '하람', '제작중', D(0), rd(FR)],
  ['ME-FP', '고운', '노을', '예식완료', D(-2), rd(FR)],
  ['ME-N5', '도담', '로아', '제작중', D(5), rd('없음')],
  ['ME-K5', '모아', '보람', '제작중', D(5), rd(undefined)],
  ['ME-S5', '소담', '오름', '제작중', D(5), rd(undefined, { S: { mc: FR } })],   // S.mc 만(빌더 복원용) — 읽지 않는다
  ['ME-X5', '조아', '초롱', '취소', D(5), rd(FR)],
  ['ME-OLD', '코코', '토토', '결과물전달', D(-31), rd(FR, { S: { mcName: '박사회' } })],   // 예식 + 30일 지남(닫힘)
  ['ME-ND', '포포', '호호', '제작중', '', rd(FR)],                // 예식일 없음
  ['ME-MC', '구름', '누리', '제작중', D(20), rd(FR, { summary: { flow: ['입장'], mc: [{ n: '입장', lines: [{ t: '신랑 신부 입장하겠습니다', air: 'N' }, { t: '입장 안내 나레이션', air: 'Y' }, { t: '', air: 'Y' }] }, { n: '', lines: [] }, 'x'] } })],
];
const DB = {}; CUST.forEach(([c, g, b, st, w, r]) => { DB[c] = { row: { 개인코드: c, 상품타입: '시그니처', 신랑이름: g, 신부이름: b, 현재단계: st, 예식일: w, '제작_ritual': JSON.stringify(r) }, d: { ritualDraft: r, base: {} } }; });
const ROWS = () => CUST.map(([c]) => DB[c].row);
const CO = {}; HEADERS.forEach((h, i) => { CO[h] = i + 1; });
let SHEET_READS = 0;
const sheetC = { getLastRow: () => ROWS().length + 1, getLastColumn: () => HEADERS.length, getMaxColumns: () => HEADERS.length, getName: () => 'Customers',
  getRange: (r, c, nr, nc) => ({ getValues: () => { SHEET_READS++; const o = []; for (let k = 0; k < (nr || 1); k++) { const x = ROWS()[r - 2 + k] || {}; o.push(HEADERS.slice((c || 1) - 1, (c || 1) - 1 + (nc || HEADERS.length)).map((h) => (h in x ? x[h] : ''))); } return o; },
    getValue: () => '', setValue: () => {}, setValues: () => {} }) };
const sheetB = { _b: true, getLastRow: () => 1, getLastColumn: () => 1, getMaxColumns: () => 1, getName: () => '상담예약', getRange: () => ({ getValues: () => [[]], getValue: () => '', setValue() {}, setValues() {} }) };
const codeOfRow = (r) => String(r.get('개인코드') || '');
const custRow = (code, num) => ({ num: num || (CUST.findIndex((x) => x[0] === code) + 2), get: (h) => (h in DB[code].row ? DB[code].row[h] : '') });
G.getCustomersSheet = () => sheetC; G.getSheet = () => sheetB; G.buildHeaderIndex = (sh) => (sh && sh._b ? {} : CO);
G.findCustomerByCode = (c) => (DB[String(c || '').toUpperCase()] ? custRow(String(c).toUpperCase()) : null);
G.findRowByPersonalCode = () => null;
G._prodLoad = (r) => JSON.parse(JSON.stringify(DB[codeOfRow(r)].d));
G._prodLoadRaw = (cget, rv) => JSON.parse(JSON.stringify((DB[String(cget(rv, '개인코드') || '')] || { d: {} }).d));
G._prodDraftLoadSafe = (cust) => ({ ok: true, d: JSON.parse(JSON.stringify(DB[codeOfRow(cust)].d)) });
G._prodPack = () => ({}); G._prodStoreCols = (d) => ({ __d: JSON.parse(JSON.stringify(d)) });
G.touchCustomer = (sh, col, num, upd) => { const c = CUST[num - 2][0]; if (upd.__d) { DB[c].d = upd.__d; DB[c].row['제작_ritual'] = JSON.stringify(upd.__d.ritualDraft); } };
G._recordHandler = () => {};
const CACHE = new Map(); G.CacheService = { getScriptCache: () => ({ get: (k) => (CACHE.has(k) ? CACHE.get(k) : null), put: (k, v) => CACHE.set(k, String(v)), remove: (k) => CACHE.delete(k), removeAll() {} }) };
const PR = G.PropertiesService.getScriptProperties();
const TOK = {}; CUST.forEach(([c]) => { TOK['t' + c] = c; });
G.resolveSession = (t) => (TOK[t] ? { ok: true, row: custRow(TOK[t]) } : { ok: false, reason: 'expired' });

// ① 값 한 곳
const F = (x) => G._mcFriendOf_(x);
ok('①-1 rd.mc «지인 사회자»(앞뒤 빈칸 허용)만 · «없음» · 열쇠 없음 · S.mc 만 · 빈 초안은 아님',
  F({ mc: FR }) && F({ mc: ' 지인 사회자 ' }) && !F({ mc: '없음' }) && !F({}) && !F(null) && !F({ S: { mc: FR } }) && !F({ mc: '지인' }));
const gsAll = ['80_production.gs', '85_invitation.gs', '70_journey.gs'].map((f) => fs.readFileSync(path.join(ROOT, 'automation/platform', f), 'utf8')).join('\n') + ADM;
ok('①-2 MC_FRIEND_VALUES 는 정의 한 줄 + _mcFriendOf_ 한 곳에서만 읽는다 · 관리 서버에 «지인 사회자» 글자 비교 없음',
  (gsAll.match(/MC_FRIEND_VALUES(\.| =)/g) || []).length === 2 && /function _mcFriendOf_[\s\S]{0,200}MC_FRIEND_VALUES\.indexOf/.test(PROD) && !/'지인 사회자'/.test(ADM));
ok('①-3 관리 화면은 서버가 준 d.mc 만 읽는다(새 «지인 사회자» 비교 없음 · 옛 admMcLabel 한 줄만)',
  /row\('진행', \(d&&d\.mc&&d\.mc\.friend\)/.test(AHTML) && (AHTML.match(/==='지인 사회자'/g) || []).length === 1);

// ② 관리 할 일
PR.setProperty('MCACK_ME-FA', D(-1));
PR.setProperty('MCACK_ME-FO', D(-30));
const home = () => { const h = G.adminHome(); const q = [].concat(h.queue.urgent, h.queue.normal).filter((x) => x.kind === '사회대본확인'); const o = {}; q.forEach((x) => { o[x.code] = x; }); return o; };
let Q; try { Q = home(); } catch (e) { Q = { err: String(e && e.stack || e).slice(0, 400) }; }
ok('②-1 지인 사회자 · D-5 · D-1 · D-7 · 확인 없음 → 할 일 셋(D-n 배지 · 문구)', !!(Q['ME-F5'] && Q['ME-F1'] && Q['ME-F7']) && Q['ME-F5'].badge.text === 'D-5' && /D-5/.test(Q['ME-F5'].sub) && /대본 링크/.test(Q['ME-F5'].sub), Q);
ok('②-2 확인한 쌍(이번 창) · D-9 · 예식 당일 · 예식 지남 · 없음 · 열쇠 없음 · S.mc 만 · 취소 → 없음',
  !Q['ME-FA'] && !Q['ME-F9'] && !Q['ME-F0'] && !Q['ME-FP'] && !Q['ME-N5'] && !Q['ME-K5'] && !Q['ME-S5'] && !Q['ME-X5'], Object.keys(Q));
ok('②-3 예식이 미뤄져 확인이 창(D-7 ~) 밖이면 다시 뜬다', !!Q['ME-FO'], Object.keys(Q));
ok('②-4 할 일에 이름 · 연락처 말고 사회자 이름(S.mcName)은 싣지 않는다', !JSON.stringify(Q).includes('김사회'));

// ③ «확인했어요»
const a1 = G.adminMcAck('me-f5');
ok('③-1 지인 사회자 · D-5 → ok · MCACK_ = 오늘 날짜 하나', a1.ok === true && PR.getProperty('MCACK_ME-F5') === today && /^\d{4}-\d{2}-\d{2}$/.test(PR.getProperty('MCACK_ME-F5')), a1);
let Q2; try { Q2 = home(); } catch (e) { Q2 = {}; }
ok('③-2 누른 뒤 그 줄만 사라짐', !Q2['ME-F5'] && !!Q2['ME-F1'], Object.keys(Q2));
const a2 = G.adminMcAck('ME-F9'), a3 = G.adminMcAck('ME-N5'), a4 = G.adminMcAck('ME-NONE'), a5 = G.adminMcAck('ME-F0');
ok('③-3 창 밖(D-9 · 당일) · 지인 사회자 아님 · 없는 고객 → 거절 · 기록 없음',
  !a2.ok && !a3.ok && !a4.ok && !a5.ok && PR.getProperty('MCACK_ME-F9') == null && PR.getProperty('MCACK_ME-N5') == null && PR.getProperty('MCACK_ME-F0') == null, [a2, a3, a4, a5]);
ok('③-4 첫 줄 _requireAdmin · adminCall 화이트리스트', /function adminMcAck\(code\) \{ _requireAdmin\(\);/.test(PROD) && /adminMcAck: adminMcAck,/.test(ADM));

// ④ 관리 상세 d.mc — adminDetail 의 그 줄을 진짜 함수들로 돌린다
const detSrc = fnSrc(ADM, 'adminDetail'); const mcBlk = detSrc.slice(detSrc.indexOf('  try {\n    var _mcDr'), detSrc.indexOf('  } catch (e) {}   // 깨진 초안이 상세를 막지 않게') + '  } catch (e) {}'.length);
const detMc = (code) => { const ctx = { cust: G.findCustomerByCode(code), code, d: {} }; vm.runInContext('(function(cust, code, d){' + mcBlk + '})', G)(ctx.cust, ctx.code, ctx.d); return ctx.d.mc; };
const m5 = detMc('ME-F5'), m1 = detMc('ME-F1'), mn = detMc('ME-N5');
ok('④-1 지인 사회자 → {friend, name(S.mcName), ack(이번 창 확인 날짜), closesAt(+30)} · 아니면 없음',
  m5 && m5.friend === true && m5.name === '김사회' && m5.ack === today && m5.closesAt === add30(D(5)) && m1 && m1.ack === '' && m1.name === '' && mn === undefined, [m5, m1, mn]);
ok('④-2 adminDetail 안에 그 줄이 있다(시험한 글 = 쓰는 글)', mcBlk.includes('d.mc = { friend: true, name: _mcNameOf_(_mcRd)'));

// ⑤ 대본 링크
const L = (t) => G.handleMcScriptLink({ token: t });
const l1 = L('tME-F5'), l1b = L('tME-F5'), lmc = L('tME-MC');
ok('⑤-1 지인 사회자 → ok · www 주소 ?t=YYYYMMDD.서명 · closesAt = 예식 + 30일 · 같은 부부는 같은 주소 · 코드가 주소에 없음',
  l1.ok && /^https:\/\/www\.momentedit\.kr\/mc-script\.html\?t=\d{8}\.[A-Za-z0-9_-]{24}$/.test(l1.url) && l1.closesAt === add30(D(5)) && l1b.url === l1.url && !/ME-F5|F5/i.test(l1.url.split('?t=')[1]) && lmc.url !== l1.url, [l1, l1b]);
const ln = L('tME-N5'), lk = L('tME-K5'), ls = L('tME-S5'), lnd = L('tME-ND'), lold = L('tME-OLD'), lx = L('tME-X5'), lbad = L('nope');
ok('⑤-2 없음 · 열쇠 없음 · S.mc 만 · 예식일 없음 · 닫힘 · 취소 → L0 거절(코드 0 = 글이 까닭) · 로그인 풀림 → reason',
  [ln, lk, ls, lnd, lold, lx].every((r) => r.ok === false && r.ecode === 'L0' && r.error) && /예식 날짜/.test(lnd.error) && /닫혔/.test(lold.error) && lbad.ok === false && lbad.reason === 'expired', [ln, lnd, lold, lx, lbad]);
let capRes = null; for (let i = 0; i < 25; i++) { const r = L('tME-F1'); if (!r.ok) { capRes = r; break; } }
ok('⑤-3 상한 — MC_LINK_CAP 번 뒤 L1(몰림) · 남의 횟수는 안 씀', capRes && capRes.ecode === 'L1' && L('tME-F7').ok === true, capRes);

// ⑥ 보기 입구
const V = (t) => G.handleMcScriptView({ t });
const tok5 = l1.url.split('?t=')[1], tokMC = lmc.url.split('?t=')[1];
const v1 = V(tok5);
ok('⑥-1 서명 맞음 → 이름 · 예식일 · 사회자 이름 · 골격(flow · 케이크 뺌) · 닫는 날', v1.ok && v1.names === '가람 · 나래' && v1.wed === D(5) && v1.mcName === '김사회' && v1.src === 'flow'
  && JSON.stringify(v1.scenes.map((s) => s.n)) === JSON.stringify(['하객 맞이', '입장', '서약', '닫는 인사']) && v1.scenes.every((s) => Array.isArray(s.lines) && !s.lines.length) && v1.closesAt === add30(D(5)), v1);
const vmc = V(tokMC);
ok('⑥-2 빌더가 실은 summary.mc 먼저 — 장면 · 줄 · 방송(air Y/N) · 빈 줄 · 빈 장면 · 깨진 칸은 뺀다', vmc.ok && vmc.src === 'mc' && vmc.scenes.length === 1 && vmc.scenes[0].lines.length === 2 && vmc.scenes[0].lines[1].air === 'Y' && vmc.scenes[0].lines[0].air === 'N', vmc);
const flip = (s) => s.slice(0, -1) + (s.slice(-1) === 'A' ? 'B' : 'A');
const vbad = V(flip(tok5)), vdate = V(add30(D(6)).replace(/-/g, '') + tok5.slice(8)), vjunk = V('../x'), vnone = V('');
ok('⑥-3 서명 한 글자 · 날짜 바꿔치기 · 꼴 아님 · 빈 값 → G0 «링크를 열 수 없어요» · 이름 없음', [vbad, vdate, vjunk, vnone].every((r) => r.ok === false && r.ecode === 'G0' && /열 수 없어요/.test(r.error) && !r.names), [vbad, vdate]);
const oldClose = add30(D(-31)), tokOld = oldClose.replace(/-/g, '') + '.' + G._mcSig_('ME-OLD', oldClose);
SHEET_READS = 0; const vold = V(tokOld);
ok('⑥-4 예식 + 30일 지남 → «링크가 닫혔어요»(closed) · 시트를 읽지 않는다', vold.ok === false && vold.closed === true && vold.error === '링크가 닫혔어요' && SHEET_READS === 0, [vold, SHEET_READS]);
const cX = add30(D(5)), tokX = cX.replace(/-/g, '') + '.' + G._mcSig_('ME-X5', cX), tokN = cX.replace(/-/g, '') + '.' + G._mcSig_('ME-N5', cX);
const vX = V(tokX), vN = V(tokN);
ok('⑥-5 취소된 쌍 · 지인 사회자를 뺀 식순 → 닫힘(이름 · 글 없음)', vX.ok === false && vX.closed && vN.ok === false && vN.closed && !vX.names && !vN.scenes, [vX, vN]);
let vcap = null; for (let i = 0; i < 70; i++) { const r = V(tok5); if (!r.ok) { vcap = r; break; } }
ok('⑥-6 링크 하나 보기 상한 → G1', vcap && vcap.ecode === 'G1', vcap);
ok('⑥-7 보기 입구는 읽기만(제작 데이터 · 속성 쓰기 없음) · 코드를 돌려주지 않는다', !/ME-F5/.test(JSON.stringify(v1)) && !/setProperty|touchCustomer/.test(fnSrc(PROD, 'handleMcScriptView')));

// ⑦ 30일 정리
PR.setProperty('MCACK_ME-OLD', D(-35)); PR.setProperty('MCACK_ME-GONE', D(-3)); PR.setProperty('MCACK_ME-F1', today);
const keysAck = () => Object.keys(PR.getProperties()).filter((k) => k.startsWith('MCACK_')).sort();
const before = keysAck();
const dry = G._pgMc_(false, today);
ok('⑦-1 시험 모드 — 셈만(지난 예식 · 없는 고객 = 2) · 지우지 않음', dry.target === 2 && JSON.stringify(keysAck()) === JSON.stringify(before) && dry.fail === 0, [dry, keysAck()]);
const live1 = G._pgMc_(true, today), after = keysAck();
ok('⑦-2 실제 — 예식 + 30일 지난 MCACK_ · 고객 줄이 없는 MCACK_ 지움 · 다가오는 예식의 확인은 그대로', live1.done === 2 && !after.includes('MCACK_ME-OLD') && !after.includes('MCACK_ME-GONE') && after.includes('MCACK_ME-F5') && after.includes('MCACK_ME-F1'), [live1, after]);
ok('⑦-3 스위치 꺼짐(기본) — 사회자 이름은 세지도 지우지도 않는다', DB['ME-OLD'].d.ritualDraft.S.mcName === '박사회' && live1.target === 2);
PR.setProperty('MC_NAME_PURGE_ON', 'Y');
const live2 = G._pgMc_(true, today);
ok('⑦-4 MC_NAME_PURGE_ON=Y — 예식 + 30일 지난 쌍의 S.mcName 만 지움 · 다가오는 예식의 이름은 그대로', live2.done === 1 && DB['ME-OLD'].d.ritualDraft.S.mcName === '' && DB['ME-F5'].d.ritualDraft.S.mcName === '김사회', [live2, DB['ME-OLD'].d.ritualDraft.S]);
PR.deleteProperty('MC_NAME_PURGE_ON');
ok('⑦-5 하루 정리(_purgeDaily_)에 «사회 대본» 한 칸 · 첫 줄 규칙', /\['원고', _pgScripts_\], \['사회 대본', _pgMc_\]/.test(JRN));

// ⑧ 입구 · 오류 자리 · 화면
ok('⑧-1 입구 mcScriptLink · mcScriptView', /case 'mcScriptLink':\s+return jsonOut\(handleMcScriptLink\(body\)\);/.test(ROUTER) && /case 'mcScriptView':\s+return jsonOut\(handleMcScriptView\(body\)\);/.test(ROUTER));
ok('⑧-2 오류 자리 — 링크 받기 L · 보기 G(새 글자 없음)', G._errArea('mcScriptLink') === 'L' && G._errArea('mcScriptView') === 'G');
ok('⑧-3 mc-script.html — noindex · 주소 안 샘(no-referrer) · 미리보기 막음이 맨 앞 · mcScriptView · 글은 textContent(innerHTML 없음) · 브라우저 코드 G5 · G6 · G7',
  /<meta name="robots" content="noindex, nofollow">/.test(PAGE) && /<meta name="referrer" content="no-referrer">/.test(PAGE) && PAGE.indexOf('preview-guard.js') < PAGE.indexOf('<meta name="viewport"')
  && /action:'mcScriptView'/.test(PAGE) && !/innerHTML/.test(PAGE) && /코드 G5/.test(PAGE) && /코드 G6/.test(PAGE) && /코드 G7/.test(PAGE));
ok('⑧-4 관리 화면 — 큐 단추(사회대본확인 → mcAck → adminMcAck) · 칩 이름 · 상세 «진행» · «사회 대본 전달»',
  /'사회대본확인':'mcAck'/.test(AHTML) && /'사회대본확인':'확인했어요'/.test(AHTML) && /'사회대본확인':'사회 대본 전달'/.test(AHTML) && /runAct\(\['adminMcAck',code\]/.test(AHTML) && /row\('사회 대본 전달'/.test(AHTML));

console.log(fail ? `✗ mc-friend-1205 실패 ${fail}` : '✓ mc-friend-1205 전부 통과');
process.exit(fail ? 1 : 0);
