#!/usr/bin/env node
/* ★[MC_FRIEND_1205 2026-12-05 J-1205-03 · 7-0 · 값은 3-9 확정] 지인 사회자 — 진짜 80_production · admin · 70_journey 를 _gasworld 샌드박스에서 부른다
   (고객 시트 · 제작 데이터 · 세션만 흉내 · 실제 고객 · 시트 없음)
   ① 값 한 곳 — rd.mc 만 읽는다(S.mc 안 읽음) · MC_FRIEND_VALUES 는 _mcFriendOf_ 한 곳 · 화면은 d.mc 만
   ② 관리 할 일(진짜 adminHome) — 지인 사회자 · D-7 ~ 전날 · 확인 없음일 때만 · 예식이 지나면 없음 · 예식일이 미뤄져 옛 확인이면 다시 뜸
   ③ «확인했어요»(adminMcAck) — 확인한 날짜 하나만 · 창 밖 · 지인 사회자 아님은 거절 · 누른 뒤 줄 사라짐
   ④ 관리 상세 d.mc(진짜 adminDetail 의 그 줄)
   ⑤ 대본 링크(handleMcScriptLink) — 그 부부 것만 · 같은 주소 · 코드가 주소에 없음 · closesAt = 예식 + 30일 · 거절 코드 L0 · 상한 L1 · 로그인 풀림
   ⑥ 보기 입구(handleMcScriptView) — 서명 · 날짜 바꿔치기 거절 · 닫힘은 시트를 읽기 전 · 닫히는 날(예식 + 30) 당일부터 닫힘 · 지인 사회자를 뺀 식순 · 취소 · 상한 ·
      돌려주는 꼴 {ok, cust:{groom, bride, weddingDate}, mcName, closesAt, S} · S 는 허용 목록(MC_SCRIPT_S_KEYS 59)만 — up · mk · 임의 열쇠는 없다(7-0 · 3-9)
   ⑦ 30일 정리(_pgMc_) — 닫히는 날 당일 MCACK_ 지움 · S.mcName 비움(대표님 확정 12/5 · 스위치 없음) · 하루 전은 그대로 · 시험 모드는 세기만 · 하루 정리에 한 칸
   ⑧ 입구 · 오류 자리 · 화면 글(mc-script.html · admin.html · privacy.html 2-0 문구)
   깨 보기(MUT=): svalue · noack · nowin · nosig · noclose · closeday · leak · nocap · nopurge · purgeday · nameoff — 모두 빨강이어야 한다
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
if (MUT === 'noclose') mut(PROD, 'handleMcScriptView', 'if (_kstYmd(new Date()) >= closesAt) return { ok: false, closed: true,', 'if (false) return { ok: false, closed: true,');
if (MUT === 'closeday') mut(PROD, 'handleMcScriptView', 'if (_kstYmd(new Date()) >= closesAt) return { ok: false, closed: true,', 'if (_kstYmd(new Date()) > closesAt) return { ok: false, closed: true,');
if (MUT === 'leak') mut(PROD, '_mcPickS_', '  return out;', '  return S;');
if (MUT === 'nocap') mut(PROD, 'handleMcScriptLink', "if (_mcCapHit_('mcL_' + code", "if (false && _mcCapHit_('mcL_' + code");
if (MUT === 'nopurge') mut(JRN, '_pgMc_', 'if (live) { try { props.deleteProperty(k); }', 'if (false) { try { props.deleteProperty(k); }');
if (MUT === 'purgeday') mut(JRN, '_pgMc_', 'if (!due || today < due) return;', 'if (!due || today <= due) return;');
if (MUT === 'nameoff') mut(JRN, '_pgMc_', '  if (!colOf[PROD_TRACK_COL.ritual]) return o;', '  return o;');

const today = kstAhead(0), D = (n) => kstAhead(n);
const add30 = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d) + 30 * 864e5); return t.toISOString().slice(0, 10); };
const FR = '지인 사회자';
const rd = (mc, extra) => Object.assign({ _v: 3, S: { on: {} }, summary: { flow: ['하객 맞이', '입장', '케이크 커팅', '서약', '닫는 인사'] } }, mc === undefined ? {} : { mc }, extra || {});
/* 고객 표 — 코드 · 이름 · 단계 · 예식일 · 식순 초안 */
const CUST = [
  ['ME-F5', '가람', '나래', '제작중', D(5), rd(FR, { S: { mcName: '김사회', vow: 'Y', letter: { who: 'b' }, ord: ['entry', 'vow'], up: { entry: 'file-id-1' }, mk: { vow: 'rec' }, zzz: 1 } })],   // 허용 셋 + 막을 셋(up · mk · 임의)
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
  ['ME-B30', '나무', '다솜', '결과물전달', D(-30), rd(FR, { S: { mcName: '최사회' } })],   // 오늘이 닫히는 날(예식 + 30) — 오늘부터 닫힘 · 오늘 지움
  ['ME-B29', '라라', '마음', '결과물전달', D(-29), rd(FR, { S: { mcName: '정사회' } })],   // 내일 닫힘 — 오늘은 열림 · 그대로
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
ok('①-3 관리 상세는 서버가 준 d.mc 만 읽는다 · 화면의 «지인 사회자» 비교는 옛 admMcLabel 한 줄 + 하객 안내문(MC_OPTION_1205) 한 줄 + 당일 콘솔 S.mc 한 줄뿐',
  /row\('진행', \(d&&d\.mc&&d\.mc\.friend\)/.test(AHTML) && (AHTML.match(/==='지인 사회자'/g) || []).length === 3 && AHTML.includes("admMcLabel(rd.mc)==='지인 사회자')   /* [MC_OPTION_1205") && AHTML.includes("if(String(rd.mc==null?'':rd.mc).trim()==='지인 사회자') _cS.mc='지인 사회자'; else delete _cS.mc;"));   // 옛 admMcLabel 한 줄 + 하객 안내문 한 줄(#1990) + 당일 콘솔 한 줄(MC_CONSOLE_1205)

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
  l1.ok && /^https:\/\/www\.momentedit\.kr\/mc-script\.html\?t=\d{8}\.[A-Za-z0-9_-]{24}$/.test(l1.url) && l1.closesAt === add30(D(5)) && l1b.url === l1.url && !/ME-?F5/.test(l1.url.split('?t=')[1]) && lmc.url !== l1.url, [l1, l1b]);
const ln = L('tME-N5'), lk = L('tME-K5'), ls = L('tME-S5'), lnd = L('tME-ND'), lold = L('tME-OLD'), lx = L('tME-X5'), lbad = L('nope');
ok('⑤-2 없음 · 열쇠 없음 · S.mc 만 · 예식일 없음 · 닫힘 · 취소 → L0 거절(코드 0 = 글이 까닭) · 로그인 풀림 → reason',
  [ln, lk, ls, lnd, lold, lx].every((r) => r.ok === false && r.ecode === 'L0' && r.error) && /예식 날짜/.test(lnd.error) && /닫혔/.test(lold.error) && lbad.ok === false && lbad.reason === 'expired', [ln, lnd, lold, lx, lbad]);
let capRes = null; for (let i = 0; i < 25; i++) { const r = L('tME-F1'); if (!r.ok) { capRes = r; break; } }
const lb30 = L('tME-B30'), lb29 = L('tME-B29');
ok('⑤-4 닫히는 날(예식 + 30) 당일 → 닫힘 · 하루 전 → 열림', lb30.ok === false && lb30.ecode === 'L0' && /닫혔/.test(lb30.error) && lb29.ok === true && lb29.closesAt === add30(D(-29)), [lb30, lb29]);
ok('⑤-3 상한 — MC_LINK_CAP 번 뒤 L1(몰림) · 남의 횟수는 안 씀', capRes && capRes.ecode === 'L1' && L('tME-F7').ok === true, capRes);

// ⑥ 보기 입구
const V = (t) => G.handleMcScriptView({ t });
const tok5 = l1.url.split('?t=')[1], tokMC = lmc.url.split('?t=')[1];
const v1 = V(tok5);
ok('⑥-1 서명 맞음 → {ok, cust:{groom, bride, weddingDate}, mcName, closesAt, S} 꼴 그대로 · 옛 칸(names · scenes · src · wed) 없음',
  v1.ok === true && v1.cust && v1.cust.groom === '가람' && v1.cust.bride === '나래' && v1.cust.weddingDate === D(5) && v1.mcName === '김사회' && v1.closesAt === add30(D(5))
  && JSON.stringify(Object.keys(v1).sort()) === JSON.stringify(['S', 'closesAt', 'cust', 'mcName', 'ok']) && JSON.stringify(Object.keys(v1.cust).sort()) === JSON.stringify(['bride', 'groom', 'weddingDate']), v1);
ok('⑥-2 S 는 허용 목록만 — vow · letter · ord 는 그대로 · up(올린 파일) · mk(녹음 상태) · 임의 열쇠 · mcName 은 없다',
  v1.S && JSON.stringify(Object.keys(v1.S).sort()) === JSON.stringify(['letter', 'ord', 'vow']) && v1.S.letter.who === 'b' && !('up' in v1.S) && !('mk' in v1.S) && !('zzz' in v1.S) && !JSON.stringify(v1).includes('file-id-1'), v1.S);
const KEYS = G.MC_SCRIPT_S_KEYS;
ok('⑥-2b MC_SCRIPT_S_KEYS — 59개(3-9 실측 61 − up · mk) · 겹침 없음 · up · mk · mcName 없음 · 첫 줄 _gsr_',
  Array.isArray(KEYS) && KEYS.length === 59 && new Set(KEYS).size === 59 && !KEYS.includes('up') && !KEYS.includes('mk') && !KEYS.includes('mcName') && /function _mcPickS_\(rd\) \{ _gsr_\(\);/.test(PROD), KEYS && KEYS.length);
/* [MC_FRIEND_FLAKE_1214] ⑤-1 «코드가 주소에 없음»은 코드 꼴(ME-F5)만 잰다 — 옛 «ME-F5 또는 F5 · 대소문자 무시» 셈은 무작위 서명 24자에 «f5»가 섞이면(약 1 ~ 3%) 빨강이 됐다(12/14 #2065 · #2075 흔들림 · 4-1 40번 중 1번 재현) */
const flip = (s) => s.slice(0, -1) + (s.slice(-1) === 'A' ? 'B' : 'A');
const vbad = V(flip(tok5)), vdate = V(add30(D(6)).replace(/-/g, '') + tok5.slice(8)), vjunk = V('../x'), vnone = V('');
ok('⑥-3 서명 한 글자 · 날짜 바꿔치기 · 꼴 아님 · 빈 값 → G0 «링크를 열 수 없어요» · 이름 없음', [vbad, vdate, vjunk, vnone].every((r) => r.ok === false && r.ecode === 'G0' && /열 수 없어요/.test(r.error) && !r.cust && !r.S), [vbad, vdate]);
const oldClose = add30(D(-31)), tokOld = oldClose.replace(/-/g, '') + '.' + G._mcSig_('ME-OLD', oldClose);
SHEET_READS = 0; const vold = V(tokOld);
ok('⑥-4 예식 + 30일 지남 → «링크가 닫혔어요»(closed) · 시트를 읽지 않는다', vold.ok === false && vold.closed === true && vold.error === '링크가 닫혔어요' && SHEET_READS === 0, [vold, SHEET_READS]);
const cX = add30(D(5)), tokX = cX.replace(/-/g, '') + '.' + G._mcSig_('ME-X5', cX), tokN = cX.replace(/-/g, '') + '.' + G._mcSig_('ME-N5', cX);
const vX = V(tokX), vN = V(tokN);
ok('⑥-5 취소된 쌍 · 지인 사회자를 뺀 식순 → 닫힘(이름 · 글 없음)', vX.ok === false && vX.closed && vN.ok === false && vN.closed && !vX.cust && !vN.S, [vX, vN]);
const c30 = add30(D(-30)), c29 = add30(D(-29));
SHEET_READS = 0; const v30 = V(c30.replace(/-/g, '') + '.' + G._mcSig_('ME-B30', c30)); const r30 = SHEET_READS;
const v29 = V(c29.replace(/-/g, '') + '.' + G._mcSig_('ME-B29', c29));
ok('⑥-4b 닫히는 날(예식 + 30) 당일 → 닫힘(시트 안 읽음) · 하루 전 → 열림', c30 === today && v30.ok === false && v30.closed === true && r30 === 0 && v29.ok === true && v29.mcName === '정사회', [c30, v30, v29.ok]);
let vcap = null; for (let i = 0; i < 70; i++) { const r = V(tok5); if (!r.ok) { vcap = r; break; } }
ok('⑥-6 링크 하나 보기 상한 → G1', vcap && vcap.ecode === 'G1', vcap);
ok('⑥-7 보기 입구는 읽기만(제작 데이터 · 속성 쓰기 없음) · 코드를 돌려주지 않는다', !/ME-F5/.test(JSON.stringify(v1)) && !/setProperty|touchCustomer/.test(fnSrc(PROD, 'handleMcScriptView')));

// ⑦ 30일 정리 — 닫히는 날 당일 · 확인 기록과 사회자 이름을 함께
PR.setProperty('MCACK_ME-OLD', D(-35)); PR.setProperty('MCACK_ME-GONE', D(-3)); PR.setProperty('MCACK_ME-F1', today);
PR.setProperty('MCACK_ME-B30', D(-31)); PR.setProperty('MCACK_ME-B29', D(-30));
const keysAck = () => Object.keys(PR.getProperties()).filter((k) => k.startsWith('MCACK_')).sort();
const nameOf = (c) => DB[c].d.ritualDraft.S.mcName;
const before = keysAck();
const dry = G._pgMc_(false, today);
ok('⑦-1 시험 모드 — 셈만(확인 기록 셋 OLD · GONE · B30 + 이름 둘 OLD · B30 = 5) · 아무것도 지우지 않음',
  dry.target === 5 && dry.fail === 0 && JSON.stringify(keysAck()) === JSON.stringify(before) && nameOf('ME-OLD') === '박사회' && nameOf('ME-B30') === '최사회', [dry, keysAck()]);
const live1 = G._pgMc_(true, today), after = keysAck();
ok('⑦-2 실제 — 지난 예식 · 고객 없음 · 닫히는 날 당일(B30)의 MCACK_ 지움 · 하루 전(B29) · 다가오는 예식의 확인은 그대로',
  !after.includes('MCACK_ME-OLD') && !after.includes('MCACK_ME-GONE') && !after.includes('MCACK_ME-B30') && after.includes('MCACK_ME-B29') && after.includes('MCACK_ME-F5') && after.includes('MCACK_ME-F1'), [live1, after]);
ok('⑦-3 사회자 이름 — 스위치 없이 켜진 채 · 닫히는 날 당일(B30) · 지난 예식(OLD)만 비움 · 하루 전(B29) · 다가오는 예식(F5)은 그대로 · 모두 5건',
  live1.done === 5 && live1.fail === 0 && nameOf('ME-OLD') === '' && nameOf('ME-B30') === '' && nameOf('ME-B29') === '정사회' && nameOf('ME-F5') === '김사회', [live1, nameOf('ME-B29')]);
ok('⑦-4 스위치 은퇴 — MC_NAME_PURGE_ON 을 읽지 않는다 · 정리 기록에 이름이 남지 않는다(지운 수만)',
  !/MC_NAME_PURGE_ON/.test(JRN) && !/박사회|최사회/.test(JSON.stringify(live1)), live1);
const live2 = G._pgMc_(true, today);
ok('⑦-4b 다음 날 다시 돌아도 할 것 없음(이미 비운 이름 · 지운 기록)', live2.target === 0, live2);
ok('⑦-5 하루 정리(_purgeDaily_)에 «사회 대본» 한 칸 · 첫 줄 규칙', /\['원고', _pgScripts_\], \['사회 대본', _pgMc_\]/.test(JRN));

// ⑧ 입구 · 오류 자리 · 화면
ok('⑧-1 입구 mcScriptLink · mcScriptView', /case 'mcScriptLink':\s+return jsonOut\(handleMcScriptLink\(body\)\);/.test(ROUTER) && /case 'mcScriptView':\s+return jsonOut\(handleMcScriptView\(body\)\);/.test(ROUTER));
ok('⑧-2 오류 자리 — 링크 받기 L · 보기 G(새 글자 없음)', G._errArea('mcScriptLink') === 'L' && G._errArea('mcScriptView') === 'G');
ok('⑧-3 mc-script.html — noindex · 주소 안 샘(no-referrer) · 미리보기 막음이 맨 앞 · mcScriptView · 글은 textContent(innerHTML 없음) · 브라우저 코드 G5 · G6 · G7',
  /<meta name="robots" content="noindex, nofollow">/.test(PAGE) && /<meta name="referrer" content="no-referrer">/.test(PAGE) && PAGE.indexOf('preview-guard.js') < PAGE.indexOf('<meta name="viewport"')
  && /action:'mcScriptView'/.test(PAGE) && !/innerHTML/.test(PAGE) && /코드 G5/.test(PAGE) && /코드 G6/.test(PAGE) && /코드 G7/.test(PAGE));
ok('⑧-4 관리 화면 — 큐 단추(사회대본확인 → mcAck → adminMcAck) · 칩 이름 · 상세 «진행» · «사회 대본 전달»',
  /'사회대본확인':'mcAck'/.test(AHTML) && /'사회대본확인':'확인했어요'/.test(AHTML) && /'사회대본확인':'사회 대본 전달'/.test(AHTML) && /runAct\(\['adminMcAck',code\]/.test(AHTML) && /row\('사회 대본 전달'/.test(AHTML));

const CLINE = "if(String(rd.mc==null?'':rd.mc).trim()==='지인 사회자') _cS.mc='지인 사회자'; else delete _cS.mc;";
const cons = (rd) => { const s3d = rd.S || {}; return vm.runInNewContext('(function(rd, s3d){ var _cS=JSON.parse(JSON.stringify(s3d)); ' + CLINE + ' return _cS; })', {})(rd, s3d); };
const cF = cons({ mc: ' 지인 사회자 ', S: { mcName: '김사회', vow: 'Y' } }), cN = cons({ mc: '없음', S: { mc: '지인 사회자', mcName: '박사회' } }), cK = cons({ S: { mc: '지인 사회자' } });
ok('⑧-7 당일 콘솔 링크 S — 지인 사회자면 mc 실림(이름은 S 복사로) · «없음» · 열쇠 없음이면 mc 안 실림(옛 S.mc 도 걷음) [MC_CONSOLE_1205]',
  AHTML.includes('var _cS=JSON.parse(JSON.stringify(s3d)); ' + CLINE) && cF.mc === '지인 사회자' && cF.mcName === '김사회' && cF.vow === 'Y' && !('mc' in cN) && cN.mcName === '박사회' && !('mc' in cK), [cF, cN, cK]);   // ③ «없음»이어도 S 에 남은 이름은 그대로 넘어감(콘솔이 mc 없으면 안 씀 · 30일 정리 길)
const PRIV = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8');
ok('⑧-5 mc-script.html — 새 꼴(r.cust · r.mcName · r.closesAt)을 읽고 옛 칸(r.names · r.scenes · r.wed)은 읽지 않는다 · 닫히는 날 전날까지 «열려요»',
  /r\.cust/.test(PAGE) && !/r\.names|r\.scenes|r\.wed\b|r\.src/.test(PAGE) && /md\(prev\(r\.closesAt\)\)/.test(PAGE));
ok('⑧-6 privacy.html — 2-0 문구 그대로(수집 · 보유 · 개정 이력) · 입장 곡 줄 바로 아래 · 전각 줄표 없음',
  PRIV.includes('<span class="spec-key">지인 사회자</span>\n          <span class="spec-val">예식 진행을 지인 사회자로 고른 경우, 두 분이 적은 사회자 이름 (선택 · 적은 경우에만 · 사회자 연락처는 받지 않음)</span>')
  && PRIV.includes('<span class="spec-val">사회자 이름은 예식 뒤 <strong>30일</strong>에 삭제 · 같은 날 사회 대본 링크도 닫음 · 그 전에도 식순 화면에서 바로 지울 수 있음</span>')
  && PRIV.includes('(사회자 이름 항목 추가 · 선택 · 예식 뒤 30일 삭제 · 정보주체에게 불리하지 않은 변경이라 공고와 동시에 시행)')
  && PRIV.indexOf('id="entrysong"') < PRIV.indexOf('id="mcname"') && PRIV.indexOf('id="mcname"') < PRIV.indexOf('id="prepfile"')
  && !(PRIV.match(/<span class="spec-val">[^<]*사회자[^<]*<\/span>/g) || []).some((x) => x.includes('—')));   // 화면 글만(주석 제외)
console.log(fail ? `✗ mc-friend-1205 실패 ${fail}` : '✓ mc-friend-1205 전부 통과');
process.exit(fail ? 1 : 0);
