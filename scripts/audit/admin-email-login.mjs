#!/usr/bin/env node
/* ★[ADMIN_EMAIL_LOGIN_1205 J-1205-05 · CEO 12/5 13:31 · 7-0 · 7-8] 관리자 로그인 이메일 꼴 — 진짜 admin.gs 를 불러 Admins 시트만 흉내 낸다.
   ① 이메일 로그인 됨 · 대문자 · 앞뒤 빈칸도 됨(서버 찾기 대소문자 무시) · 틀리면 «이메일 또는 비밀번호가 올바르지 않습니다»
   ①-2 [ADMIN_LEGACY_ID_1205] 전환 기간 — @ 없는 옛 아이디는 기본 받음 · ADMIN_LEGACY_ID_OK=N 이면 시트를 읽지 않고 «이메일 주소 전체를 넣어 주세요»
   ② adminAccountsShape — 줄 수 · 이메일 꼴 · 아닌 것 · 회사 도메인 · 그 밖 숫자만(주소 · 이름 · 토큰은 로그 · 반환에 없음) · 첫 줄 _requireAdmin
   ③ removeAdminAccount — 그 줄 지움(토큰도 함께 끝남) · 없는 계정 · 마지막 계정은 거절 · 반환 · 로그에 주소 없음
   ④ 화면(admin.html) — 칸 이름 «이메일» · type=text · inputmode=email · name=email · placeholder · 안내 한 줄 · @ 없어도 서버로 보낸다(실제 누름은 admin-full)
   ⑤ 두 함수는 adminCall(FNS)에 없다
   깨 보기: MUT=legacyoff(N 이어도 옛 아이디를 찾음) → ①-2 빨강 · MUT=nolast(마지막 계정 거절 없음) → ③ 빨강 · MUT=leak(shape 로그에 주소) → ② 빨강
   종료 코드 0 통과 · 1 실패 */
import fs from 'node:fs'; import vm from 'node:vm';
import { loadGas } from './gas-lint.mjs';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
const { sandbox: G, errors } = loadGas();
if (errors.length) { console.log('FAIL GAS 로드 — ' + errors[0].file + ': ' + errors[0].message); process.exit(1); }
const SRC = fs.readFileSync(new URL('../../automation/admin/admin.gs', import.meta.url), 'utf8');
let PROPS = {}; G.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in PROPS ? PROPS[k] : null), setProperty: (k, v) => { PROPS[k] = String(v); }, deleteProperty: (k) => { delete PROPS[k]; }, getProperties: () => ({ ...PROPS }) }) };
if (process.env.MUT === 'legacyoff') { const a0 = SRC.indexOf('function adminLogin('), a1 = SRC.indexOf('function adminLogout('), fn = SRC.slice(a0, a1), k = "if (id.indexOf('@') < 0 && !_adminLegacyOn_()) return";
  if (!fn.includes(k)) { console.log('FAIL 깨 보기 자리를 못 찾음'); process.exit(1); } vm.runInContext(fn.replace(k, 'if (false) return'), G); }
{ const M = { nolast: ["if (n <= 1) {", "if (false) {"], leak: ["Logger.log('[ADMIN_EMAIL_LOGIN_1205] 관리자 계정 ' + out.rows", "Logger.log(JSON.stringify(sh.getRange(2, c, last - 1, 1).getValues()) + ' ' + out.rows"] }[process.env.MUT];
  if (M) { const a0 = SRC.indexOf('function adminAccountsShape()'), a1 = SRC.indexOf('function adminLogout('); const fn = SRC.slice(a0, a1);
    if (!fn.includes(M[0])) { console.log('FAIL 깨 보기 자리를 못 찾음'); process.exit(1); } vm.runInContext(fn.replace(M[0], M[1]), G); } }

/* Admins 시트 흉내 */
const H = G.ADMIN_HEADERS; let ROWS = [], LOGS = [];
let READS = 0;
const sh = { getLastRow: () => 1 + ROWS.length, getLastColumn: () => H.length, getMaxRows: () => 1000, getName: () => 'Admins',
  getRange: (r, c, nr = 1, nc = 1) => { READS++; const all = () => [H].concat(ROWS); return {
    getValues: () => all().slice(r - 1, r - 1 + nr).map((x) => x.slice(c - 1, c - 1 + nc).map((v) => (v == null ? '' : v))),
    getDisplayValues() { return this.getValues().map((x) => x.map(String)); },
    setValue: (v) => { if (r === 1) H[c - 1] = v; else ROWS[r - 2][c - 1] = v; }, setValues: () => {}, setNumberFormat: () => {} }; },
  deleteRow: (r) => { ROWS.splice(r - 2, 1); } };
G.SpreadsheetApp = Object.assign({}, G.SpreadsheetApp, { getActive: () => ({ getSheetByName: (n) => (n === 'Admins' ? sh : null) }), getActiveSpreadsheet: () => ({ getSheetByName: (n) => (n === 'Admins' ? sh : null) }) });
G.Logger = { log: (...a) => LOGS.push(a.join(' ')) }; G.console = Object.assign({}, G.console, { log: (...a) => LOGS.push(a.join(' ')) });
G._isOwnerRun_ = () => true;
const row = (id, pw, name) => H.map((h) => (h === '아이디' ? id : h === '비번해시' ? (pw ? G.hashPassword(pw) : '') : h === '이름' ? name : h === '로그인토큰' ? 'TOK_' + name : ''));

try {
  // ①
  ROWS = [row('huijun@momentedit.kr', 'pw-Test-1234', '대표'), row('nm012', 'pw-Old-5678', '옛아이디'), row('friend@gmail.com', 'pw-Fr-9999', '도움')];
  const a = G.adminLogin('huijun@momentedit.kr', 'pw-Test-1234'), b = G.adminLogin('  HuiJun@MomentEdit.KR ', 'pw-Test-1234'), c = G.adminLogin('huijun@momentedit.kr', 'wrong-pw-0000'), d = G.adminLogin('nobody@momentedit.kr', 'pw-Test-1234');
  ok('① 이메일 로그인 됨 · 대문자 · 앞뒤 빈칸도 됨 · 틀린 비밀번호 · 없는 이메일은 «이메일 또는 비밀번호가 올바르지 않습니다»',
    a.ok && b.ok && !c.ok && c.error === '이메일 또는 비밀번호가 올바르지 않습니다.' && !d.ok && d.error === c.error, { a: a.ok, b: b.ok, c, d });
  // ①-2 [ADMIN_LEGACY_ID_1205]
  PROPS = {}; const L1 = G.adminLogin('NM012 ', 'pw-Old-5678'); PROPS = { ADMIN_LEGACY_ID_OK: 'y' }; const L2 = G.adminLogin('nm012', 'pw-Old-5678');
  PROPS = { ADMIN_LEGACY_ID_OK: ' n ' }; READS = 0; const L3 = G.adminLogin('nm012', 'pw-Old-5678'), reads3 = READS; const L4 = G.adminLogin('huijun@momentedit.kr', 'pw-Test-1234'); PROPS = {};
  ok('①-2 옛 아이디(@ 없음) — 기본 · Y 는 로그인됨 · N 이면 시트 안 읽고 «이메일 주소 전체를 넣어 주세요» · N 이어도 이메일은 됨',
    L1.ok && L2.ok && !L3.ok && L3.error === '이메일 주소 전체를 넣어 주세요.' && reads3 === 0 && L4.ok, { L1: L1.ok, L2: L2.ok, L3, reads3, L4: L4.ok });
  // ②
  LOGS = []; ROWS.push(row('', '', '')); const s = G.adminAccountsShape(), dump = JSON.stringify(s) + LOGS.join('\n');
  PROPS = { ADMIN_LEGACY_ID_OK: 'N' }; const sOff = G.adminAccountsShape(), logOff = LOGS[LOGS.length - 1]; PROPS = {};
  ok('② adminAccountsShape — 3줄(빈 줄 뺌) · 이메일 꼴 2 · 아닌 것 1 · 회사 1 · 그 밖 1 · 옛 아이디 로그인 켜짐/꺼짐', s.ok && s.rows === 3 && s.email === 2 && s.notEmail === 1 && s.company === 1 && s.other === 1 && s.legacyOn === true && /옛 아이디 로그인: 켜짐/.test(dump) && sOff.legacyOn === false && /옛 아이디 로그인: 꺼짐/.test(logOff), { s, sOff, logOff });
  ok('②-2 로그 · 반환에 주소 · 이름 · 토큰 없음(숫자만)', !/huijun|nm012|friend|gmail|대표|도움|TOK_/.test(dump), dump);
  // ③
  LOGS = []; const n0 = ROWS.length, tok0 = ROWS[2][H.indexOf('로그인토큰')]; const r1 = G.removeAdminAccount('Friend@Gmail.com');
  ok('③-1 removeAdminAccount — 그 줄 지움(토큰도 함께 사라짐) · «지움 · 남은 2개» · 반환 · 로그에 주소 없음',
    r1 === '지움 · 남은 2개' && ROWS.length === n0 - 1 && !ROWS.some((x) => x[0] === 'friend@gmail.com') && !ROWS.some((x) => x.includes(tok0)) && !/friend|gmail/.test(r1 + LOGS.join('')) && !G.adminLogin('friend@gmail.com', 'pw-Fr-9999').ok, { r1, ROWS: ROWS.map((x) => x[0]) });
  const r2 = G.removeAdminAccount('none@momentedit.kr'), r3 = G.removeAdminAccount('');
  ok('③-2 없는 계정 · 빈 값은 «그 계정이 없습니다» · 아무것도 안 지움', r2 === '그 계정이 없습니다' && r3 === '그 계정이 없습니다' && ROWS.length === n0 - 1, { r2, r3 });
  G.removeAdminAccount('nm012'); const r4 = G.removeAdminAccount('huijun@momentedit.kr');
  ok('③-3 마지막 계정은 거절 · 줄 그대로', /마지막 계정이라 지우지 않았습니다/.test(r4) && ROWS.filter((x) => String(x[0]).trim()).length === 1 && ROWS.some((x) => x[0] === 'huijun@momentedit.kr'), { r4, ROWS: ROWS.map((x) => x[0]) });
  // ④ 화면 글
  const html = fs.readFileSync(new URL('../../admin.html', import.meta.url), 'utf8');
  ok('④ 화면 — 칸 이름 «이메일» · type=text(옛 아이디를 브라우저가 막지 않게) · inputmode=email · name=email · autocomplete=username · placeholder · 안내 한 줄 · 소문자 · @ 없어도 보냄 · 빈칸 안내',
    html.includes('<label for="lgId">이메일</label><input type="text" id="lgId" name="email" inputmode="email" autocomplete="username" placeholder="name@momentedit.kr"') && html.includes('>이메일 주소로 로그인해 주세요</div>')
    && html.includes("$('lgId').value.trim().toLowerCase()") && !html.includes("textContent='이메일 주소 전체를 넣어 주세요.'")
    && html.includes("'이메일·비밀번호를 입력해 주세요.'") && !html.includes("'아이디·비밀번호를 입력해 주세요.'"));
  // ⑤
  ok('⑤ 두 함수 첫 줄 _requireAdmin · adminCall(FNS)에 없음', /function adminAccountsShape\(\) \{ _requireAdmin\(\);/.test(SRC) && /function removeAdminAccount\(id\) \{ _requireAdmin\(\);/.test(SRC) && !/adminAccountsShape:|removeAdminAccount:/.test(SRC));
} catch (e) { ok('예외 없이 돈다', false, String(e && e.stack || e)); }
console.log(fail ? `\n✗ admin-email-login ${fail}칸 실패` : '\n✓ admin-email-login 전부 통과');
process.exit(fail ? 1 : 0);
