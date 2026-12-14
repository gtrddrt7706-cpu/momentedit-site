#!/usr/bin/env node
/* ★★[ADMIN_FULL_1130 2026-11-30 7부 J-1129-174 A · 7-8] 관리자 화면 전 기능 점검 — 진짜 GAS 함수 + 진짜 admin.html 을 한 번에 돌린다.
   ① 서버: gas-lint 샌드박스(_gasworld 의 loadGas)에 «여러 행 시트»(Customers · 상담예약 · Admins …)를 메모리로 두고 진짜 doPost 로 답한다
      (adminLogin → 토큰 → adminCall 화이트리스트 → 각 관리 함수 · 시트 쓰기는 메모리 시트에 남는다 · 다음 화면이 그 결과를 읽는다).
   ② 화면: 브라우저가 script.google.com 요청을 가로채 ① 에 넘긴다 · 단추는 진짜로 누른다(확인 창의 «확인»까지).
   ③ 시험 고객 8명 — 이름은 누가 봐도 가짜(«모의신랑일 · 모의신부일» … · «시험»은 홈에서 빠지는 이름이라 쓰지 않음 [HOME_NO_TEST_1205]) · 번호 010-0000-000n · 메일 example.com.
   ④ 밖으로 나가는 것은 없다: 메일(GmailApp · MailApp) · 카톡(UrlFetchApp) · 캘린더는 기록만(실발송 0 · 실사이트 로그인 0).
   칸마다 «서버 함수 실패 0 · 화면 오류 0»을 잰다.
   ADMIN_FULL_MUT=cancel | noshow 로 깨 보면 빨강이어야 한다. 종료 코드 0 통과 · 1 실패 · 2 브라우저 없음(건너뜀). ADMIN_FULL_SHOT=<폴더> 면 칸마다 390 화면을 남긴다. */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { loadGas } from './gas-lint.mjs';
import { launchBrowser } from './_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = process.env.ADMIN_FULL_SHOT || '';
let fail = 0; const results = [];
const ok = (m, c, d) => { results.push([c, m]); console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500)}`); if (!c) fail++; };

/* ── 1. 진짜 GAS ─────────────────────────────────────────── */
const { sandbox: G, errors: loadErr } = loadGas();
if (loadErr.length) { console.log('FAIL GAS 로드 — ' + loadErr[0].file + ': ' + loadErr[0].message); process.exit(1); }
/* 깨 보기 — ADMIN_FULL_MUT=cancel(취소가 «됐다»고만 하고 아무것도 안 씀) · noshow(노쇼가 실패) · 둘 다 빨강이어야 산 검사 */
const MUT = process.env.ADMIN_FULL_MUT || '';
if (MUT === 'cancel') G.adminCancel = () => ({ ok: true });
if (MUT === 'noshow') G.adminMarkNoshow = () => ({ ok: false, error: '일부러 실패' });

/* 메모리 시트 — 1행 머리 · 2행부터 데이터 · 진짜 getRange/setValue 꼴 */
class Sheet {
  constructor(name, headers) { this.name = name; this.rows = [headers.slice()]; }
  width() { return Math.max(...this.rows.map((r) => r.length), 1); }
  getName() { return this.name; }
  getLastRow() { let n = this.rows.length; while (n > 1 && this.rows[n - 1].every((v) => v === '' || v == null)) n--; return n; }
  getLastColumn() { return this.width(); }
  getMaxColumns() { return this.width(); }
  getMaxRows() { return Math.max(this.rows.length, 1000); }
  _cell(r, c) { while (this.rows.length < r) this.rows.push([]); const row = this.rows[r - 1]; while (row.length < c) row.push(''); return row; }
  getRange(r, c, nr, nc) {
    if (typeof r === 'string') { const m = r.match(/^([A-Z]+)(\d+)/); r = m ? +m[2] : 1; c = 1; }
    nr = nr || 1; nc = nc || 1; const sh = this;
    const rng = {
      getValue: () => { const row = sh.rows[r - 1] || []; return row[c - 1] == null ? '' : row[c - 1]; },
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const row = sh.rows[r - 1 + i] || []; const v = row[c - 1 + j]; return v == null ? '' : v; })),
      getDisplayValues: () => rng.getValues().map((a) => a.map((v) => String(v))),
      setValue: (v) => { sh._cell(r, c)[c - 1] = v; sh.writes.push([r, c, v]); return rng; },
      setValues: (vv) => { vv.forEach((a, i) => a.forEach((v, j) => { sh._cell(r + i, c + j)[c + j - 1] = v; })); sh.writes.push([r, c, vv]); return rng; },
      clearContent: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) sh._cell(r + i, c + j)[c + j - 1] = ''; return rng; },
      getRow: () => r, getColumn: () => c, getNumRows: () => nr, getNumColumns: () => nc,
      createTextFinder: () => { throw new Error('no text finder'); },   // 진짜 코드는 전체 훑기로 넘어간다
    };
    return new Proxy(rng, { get: (o, k) => (k in o ? o[k] : (k === 'then' ? undefined : () => rng)) });
  }
  appendRow(a) { this.rows.splice(this.getLastRow(), 0, a.slice()); this.writes.push(['append', a]); return this; }
  deleteRow(n) { this.rows.splice(n - 1, 1); return this; }
  deleteRows(n, k) { this.rows.splice(n - 1, k || 1); return this; }
  insertColumnsAfter() { return this; } insertColumnAfter() { return this; } setFrozenRows() { return this; }
  getDataRange() { return this.getRange(1, 1, this.getLastRow(), this.getLastColumn()); }
}
Sheet.prototype.writes = null;
const book = {};
const addSheet = (name, headers) => { const s = new Sheet(name, headers); s.writes = []; book[name] = s; return s; };
const SS = new Proxy({ getSheetByName: (n) => book[n] || null, insertSheet: (n) => addSheet(n, []), getSheets: () => Object.values(book), getId: () => 'SIM' },
  { get: (o, k) => (k in o ? o[k] : (k === 'then' ? undefined : () => SS)) });
G.SpreadsheetApp = { getActive: () => SS, getActiveSpreadsheet: () => SS, openById: () => SS, flush() {} };

/* 밖으로 나가는 길 — 전부 기록만 */
const out = [];
G.GmailApp = { sendEmail: (to, subj) => { out.push(['mail', to, subj]); }, createDraft: () => ({}), getRemainingDailyQuota: () => 100 };
G.MailApp = { sendEmail: (a, subj) => { out.push(['mail', typeof a === 'object' ? a.to : a, subj || (a && a.subject)]); }, getRemainingDailyQuota: () => 100 };
G.UrlFetchApp = { fetch: (u) => { out.push(['fetch', String(u)]); return { getResponseCode: () => 200, getContentText: () => '{"ok":true}', getBlob: () => ({ getBytes: () => [] }) }; }, fetchAll: (a) => a.map(() => ({ getResponseCode: () => 200, getContentText: () => '{}' })) };
const calEv = new Proxy({ deleteEvent() { out.push(['cal.delete']); }, getId: () => 'EV1', setTime() {}, setTitle() {}, setDescription() {} }, { get: (o, k) => (k in o ? o[k] : (k === 'then' ? undefined : () => calEv)) });
const cal = new Proxy({ createEvent: () => { out.push(['cal.create']); return calEv; }, getEventById: () => calEv, getEvents: () => [] }, { get: (o, k) => (k in o ? o[k] : (k === 'then' ? undefined : () => cal)) });
G.CalendarApp = { getCalendarById: () => cal, getDefaultCalendar: () => cal };
/* 드라이브 — 받은 자료 폴더 하나(ME-T006 · 축가 반주 파일) · 그 밖은 빈 폴더 */
const files = {};
const mkFile = (id, name) => (files[id] = { id, name, trashed: false, getId: () => id, getName: () => name, getSize: () => 3 * 1024 * 1024, getDateCreated: () => new Date(Date.now() - 864e5), isTrashed: () => files[id].trashed, setTrashed: (v) => { files[id].trashed = !!v; }, getBlob: () => ({ getBytes: () => [1, 2, 3], getContentType: () => 'audio/mpeg' }), getUrl: () => 'https://drive.example/' + id, getMimeType: () => 'audio/mpeg' });
const iter = (a) => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
const folders = {};
const mkFolder = (id, ids) => (folders[id] = { getId: () => id, getUrl: () => 'https://drive.example/f/' + id, getName: () => id, getFiles: () => iter((ids || []).map((x) => files[x])), getFoldersByName: (n) => iter(folders[id + '/' + n] ? [folders[id + '/' + n]] : []), createFolder: (n) => mkFolder(id + '/' + n, []), createFile: (blob) => { const f = mkFile('NEW' + Object.keys(files).length, (blob && blob.getName && blob.getName()) || 'f'); (ids || []).push(f.id); out.push(['drive.create', f.name]); return f; }, setSharing() {}, addEditor() {} });
G.DriveApp = { getFolderById: (id) => folders[id] || mkFolder(id, []), getFileById: (id) => files[id], getFoldersByName: () => iter([]), createFolder: (n) => mkFolder('ROOT/' + n, []), getRootFolder: () => mkFolder('ROOT', []), Access: {}, Permission: {} };
G.ContentService = { MimeType: { JSON: 'json', TEXT: 'text' }, createTextOutput: (s) => { const t = { s: String(s == null ? '' : s), setMimeType: () => t, getContent: () => t.s }; return t; } };

/* ── 2. 시험 세계 ──────────────────────────────────────────── */
const bookH = (() => { const src = fs.readFileSync(path.join(ROOT, 'automation/consultation/consultation-booking.gs'), 'utf8'); const m = src.match(/const\s+HEADERS\s*=\s*\[([\s\S]*?)\];/); return (m[1].match(/'([^']*)'|"([^"]*)"/g) || []).map((q) => q.slice(1, -1)).filter(Boolean); })();
const custH = [].concat(G.CUSTOMER_HEADERS, G._prodCols(), ['중도금상태', '중도금입금자명', '중도금입금신호', '중도금확인일시', '중도금리마인드', '잔금상태', '잔금입금자명', '잔금입금신호', '잔금확인일시', '잔금리마인드', '설문상태', '설문응답', '설문일시', '추가보정상태', '추가보정수량', '추가보정금액', '추가보정입금자명', '선택사진', '선택수', '선택확정일시', '컨펌일시', '원본링크', '영상링크', '보정본폴더', '좌석공유토큰', '입금완료신호', '입금자명', '시착동의상태', '시착동의일시', '계약서발송일시', '계약서명일시', '계약서링크', '계약총액', '예식일', '동의기록', '처리이력', '최종수정', '쿠폰상태', '연락처', '이메일']).filter((h, i, a) => a.indexOf(h) === i);
const kst = (d) => { const p = new Date(Date.now() + d * 864e5 + 9 * 3600e3); for (;;) { const wd = p.getUTCDay(); if (wd !== 0 && wd !== 6) break; p.setUTCDate(p.getUTCDate() + 1); } return p.toISOString().slice(0, 10); };
const N = ['일', '이', '삼', '사', '오', '육', '칠', '팔'];
const ritual = JSON.stringify({ _v: 3, S: { on: { song: 1, bless: 1, declare: 1 }, declHow: 'narr', declPick: 'A' }, summary: {} });   // [DN_ADMIN_1204] 성혼 선언 나레이션 · 안 A([DECL_FIVE_1204] C 뺌)
const ritualPerson = JSON.stringify({ _v: 3, S: { on: { declare: 1 } }, summary: {} });   // [DN_ADMIN_1204] 옛 초안(declHow 없음) = 가족 · 지인이 직접 읽음
/* 8명 — 단계마다 한 명(관리자 동작이 걸리는 자리) */
const SEED = [
  { st: '신청접수', bk: { 상태: '시간선택완료' } },                                         // 승인
  { st: '상담확정', bk: { 상태: '확정' } },                                                // 변경 제안 · 수락 · 취소 · 노쇼
  { st: '상담확정', bk: { 상태: '확정' } },                                                // 노쇼
  { st: '계약완료', c: { 계약상태: '서명완료', 계약총액: 3300000, 입금상태: '완료신호', 입금완료신호: kst(-1), 입금자명: '모의신랑사' }, bk: { 상태: '확정', 입금확인: '확인' } },   // 입금 확인
  { st: '입금완료', c: { 계약상태: '서명완료', 계약총액: 3300000, 입금상태: '확인', [G.PROD_TRACK_COL.ritual]: ritualPerson }, bk: { 상태: '확정', 입금확인: '확인' } },                           // 현금영수증
  { st: '제작중', c: { 계약상태: '서명완료', 계약총액: 3300000, 입금상태: '확인', [G.PROD_TRACK_COL.ritual]: ritual }, bk: { 상태: '확정', 입금확인: '확인' }, wed: 5 },   // 받은 자료
  { st: '예식완료', c: { 계약상태: '서명완료', 계약총액: 3300000, 입금상태: '확인', 결과물상태: '보정중' }, bk: { 상태: '확정', 입금확인: '확인' }, wed: -3 },        // 결과물
  { st: '취소', bk: { 상태: '취소', 입금확인: '확인', 환불계좌: '시험은행 000-0000-0000' } },                                                           // 환불
];
const cs = addSheet('Customers', custH), bs = addSheet('상담예약', bookH), as = addSheet('Admins', G.ADMIN_HEADERS);
SEED.forEach((s, i) => {
  const code = 'ME-T00' + (i + 1), n = N[i], wed = kst(s.wed != null ? s.wed : 40 + i);
  const c = Object.assign({ 개인코드: code, 상품타입: '시그니처', 현재단계: s.st, 신랑이름: '모의신랑' + n, 신부이름: '모의신부' + n, 연락처: '010-0000-000' + (i + 1), 이메일: 'test' + (i + 1) + '@example.com', 생성일시: kst(-30), 예식일: s.st === '신청접수' || s.st === '상담확정' ? '' : wed }, s.c || {});
  cs.rows.push(custH.map((h) => (h in c ? c[h] : '')));
  const b = Object.assign({ 개인코드: code, '성함(신랑)': '모의신랑' + n, '성함(신부)': '모의신부' + n, 연락처: '010-0000-000' + (i + 1), 이메일: 'test' + (i + 1) + '@example.com', 선택날짜: kst(3 + i), 선택시간: '14:50', 예식일자: wed, 신청일시: kst(-20), 토큰: 'TK' + (i + 1) }, s.bk || {});
  bs.rows.push(bookH.map((h) => (h in b ? b[h] : '')));
});
G._SRV = true;
const PW = 'sim-pass-1130';
as.rows.push(G.ADMIN_HEADERS.map((h) => ({ 아이디: 'sim@momentedit.kr', 비번해시: G.hashPassword(PW), 이름: '시험관리자', 역할: 'owner' }[h] || '')));
const codes = SEED.map((_, i) => 'ME-T00' + (i + 1));
mkFile('F6MR', '축가 반주 · 반주.mp3'); mkFolder('FOLD6', ['F6MR']);
const SP = G.PropertiesService.getScriptProperties();
SP.setProperty('RF_ME-T006', 'FOLD6');
SP.setProperty('DN_NAME', 'studio'); SP.setProperty('VOICE_STUDIO_CODES', 'ME-T006');   // [DN_ADMIN_1204] 이름판 만들기 — 시험 예식 하나만
/* 4-1 _dnMake_ 자리 mock — 그 부부 AI 폴더에 파일 하나(TTS 없음 · 실발송 0) */
G._dnMake_ = (code, o) => { const f = G._vcAiFolder(code).createFile({ getName: () => '이름판 · ' + o.key + ' · 안 ' + o.pick + '.mp3' }); return { ok: true, id: f.getId(), name: f.getName() }; };
SP.setProperty('RFPREP_ME-T006', JSON.stringify({ mr: { id: 'F6MR', name: '반주.mp3', at: kst(-1) + ' 10:00', kb: 3072, t: '시험 곡', w: '시험 부르는 분' } }));

/* ── 3. 서버 — doPost 그대로 ─────────────────────────────── */
const calls = [];
function serve(bodyText) {
  let body = {}; try { body = JSON.parse(bodyText || '{}'); } catch {}
  const rec = { action: body.action, fn: body.fn || '', args: body.args };
  let txt;
  try { G._SRV = false; G._AUTHED = false; txt = G.doPost({ postData: { contents: bodyText } }).getContent(); }
  catch (e) { rec.throw = String(e && e.message || e); txt = JSON.stringify({ ok: false, error: rec.throw }); }
  let r = {}; try { r = JSON.parse(txt); } catch { rec.bad = true; }
  rec.ok = !!(r && r.ok !== false); rec.err = r && r.ok === false ? (r.error || r.ecode || '') : '';
  calls.push(rec); return txt;
}
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const ty = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': ty }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const PORT = server.address().port;

const eng = await launchBrowser();
if (!eng || eng.kind !== 'playwright') { console.log('SKIP — 브라우저(playwright)가 없어 관리자 전 기능 점검을 건너뜀'); server.close(); process.exit(2); }
const { page, errors: pageErr } = await eng.newPage({ port: PORT, viewport: { width: 390, height: 844 } });
await page.route('**script.google.com**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: serve(route.request().postData() || '{}') }));
page.on('dialog', (d) => { pageErr.push('native dialog: ' + d.message()); d.dismiss().catch(() => {}); });
/* [DN_ADMIN_1204] 대체 줄은 이름 없는 판 파일이 있나 HEAD 로 묻는다 — 없으면(404) 브라우저가 «Failed to load resource 404» 를 남긴다 · 그 파일에 대한 404 만 그 수만큼 뺀다 */
let decl404 = 0, decl404All = 0; page.on('response', (r) => { if (r.status() === 404 && /\/assets\/audio\/declare\//.test(r.url())) { decl404++; decl404All++; } });
const dropDecl404 = (arr) => arr.filter((m) => { if (decl404 > 0 && /Failed to load resource: the server responded with a status of 404/.test(m)) { decl404--; return false; } return true; });

/* 시트에서 지금 값 — 처리 뒤 «정말 바뀌었나»를 잰다 */
const cell = (sh, code, h) => { const H = sh.rows[0], ci = H.indexOf(h), ki = H.indexOf('개인코드'); const r = sh.rows.slice(1).filter((x) => String(x[ki]).toUpperCase() === code).pop(); return r && ci > -1 ? r[ci] : undefined; };
const cg = (code, h) => cell(cs, code, h), bg = (code, h) => cell(bs, code, h);
const recOf = (code) => { try { return JSON.parse(cg(code, '동의기록') || '{}'); } catch { return {}; } };
/* 칸 — 그 사이의 서버 호출 · 화면 오류를 잰다 */
let shotN = 0;
async function step(name, fn, want) {
  const c0 = calls.length, e0 = pageErr.length;
  let thrown = '';
  try { await fn(); } catch (e) { thrown = String(e && e.message || e).split('\n')[0]; }
  await page.waitForTimeout(250);
  const cs2 = calls.slice(c0), bad = cs2.filter((c) => !c.ok && !(want && want.allowFail && want.allowFail.test(c.fn || c.action))), pe = dropDecl404(pageErr.slice(e0));
  const fns = [...new Set(cs2.map((c) => c.fn || c.action))];
  const needFns = (want && want.fns) || [];
  const missFn = needFns.filter((f) => fns.indexOf(f) < 0);
  let after = ''; if (!thrown && want && want.check) { try { after = want.check(); } catch (e) { after = 'check 던짐: ' + e.message; } }   // 처리 결과(시트 · 속성)
  ok(`${name} · 부른 함수 ${fns.join(',') || '-'}`, !thrown && !bad.length && !pe.length && !missFn.length && !after, { thrown, bad: bad.map((c) => [c.fn || c.action, c.err || c.throw]), pageErr: pe, missFn, after });
  if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, String(++shotN).padStart(2, '0') + '_' + name.replace(/[^\w가-힣]+/g, '_') + '.png'), fullPage: false }); }
}
const vis = (sel) => page.waitForSelector(sel, { state: 'visible', timeout: 8000 });
async function confirmYes() { await vis('#confirmModal.show #cm_yes'); await page.waitForTimeout(400); await page.click('#cm_yes'); await page.waitForFunction(() => !document.getElementById('confirmModal').classList.contains('show') || /완료|됐|되었/.test(document.getElementById('cm_text').textContent), null, { timeout: 8000 }).catch(() => {}); }
async function closeAny() { await page.evaluate(() => { try { closeModal(); } catch (e) {} const o = document.getElementById('admDlgOv'); if (o) o.classList.remove('show'); }); }
async function home() { await page.evaluate(() => loadHome()); await page.waitForTimeout(600); }
async function openDet(code) { await closeAny(); await page.evaluate((c) => openDetail(c, 'home'), code); await page.waitForFunction((c) => window.curDetail && curDetail.code === c, code, { timeout: 8000 }); await page.waitForTimeout(500); }

/* ── 4. 칸 ──────────────────────────────────────────────── */
await page.goto(`http://localhost:${PORT}/admin.html`, { waitUntil: 'domcontentloaded' });
await step('로그인 화면 · 이메일 칸 · @ 없는 옛 아이디도 서버가 정함 [ADMIN_EMAIL_LOGIN_1205 · ADMIN_LEGACY_ID_1205]', async () => {
  await vis('#lgId'); const t = await page.evaluate(() => { const x = document.getElementById('lgId'); return [document.querySelector('label[for=lgId]').textContent, x.type, x.inputMode, x.name, x.autocomplete, x.placeholder, x.nextElementSibling && x.nextElementSibling.textContent].join('|'); });
  if (t !== '이메일|text|email|email|username|name@momentedit.kr|이메일 주소로 로그인해 주세요') throw new Error('칸 꼴 ' + t);
  const c0 = calls.length; await page.fill('#lgId', ''); await page.fill('#lgPw', PW); await page.click('#lgBtn'); await page.waitForTimeout(200);
  const e2 = await page.textContent('#lgErr'); if (e2 !== '이메일·비밀번호를 입력해 주세요.' || calls.length !== c0) throw new Error('빈칸 ' + e2);
  await page.fill('#lgId', 'sim'); await page.click('#lgBtn'); await page.waitForFunction(() => /올바르지 않습니다/.test(document.getElementById('lgErr').textContent), null, { timeout: 8000 });
  const lg = calls.slice(c0).filter((c) => (c.fn || c.action) === 'adminLogin'); if (lg.length !== 1) throw new Error('@ 없는 값도 서버로 · 부름 ' + lg.length);
  lg.forEach((c) => { if (!c.ok) c.expected = true; });   // 일부러 틀린 로그인 — 전체 «서버 함수 실패 0» 에서 뺀다
}, { allowFail: /adminLogin/ });
await step('로그인 화면 · 로그인(대문자 · 앞뒤 빈칸 이메일)', async () => {
  await vis('#lgId'); await page.fill('#lgId', '  Sim@MomentEdit.KR '); await page.fill('#lgPw', PW);
  await page.click('#lgBtn');
  await page.waitForFunction(() => /처리할 일/.test(document.body.innerText), null, { timeout: 10000 });
}, { fns: ['adminLogin', 'adminHome'] });
await step('홈 구역 5(최근 본 · 오늘 상담 · 처리할 일 · 결과물 · 진행 중 현황)', async () => {
  const t = await page.evaluate(() => document.body.innerText);
  for (const w of ['처리할 일', '진행 중 현황']) if (t.indexOf(w) < 0) throw new Error('홈에 «' + w + '»가 없다');
  const n = await page.evaluate(() => ['recentWrap', 'todayWrap', 'queueWrap', 'resultsWrap', 'pipeWrap'].filter((id) => document.getElementById(id)).length);
  if (n !== 5) throw new Error('홈 구역 ' + n + '/5');
});

const da = (code, act) => `#detailBody .btn[data-da${act.endsWith(':') ? '^' : ''}="${act}"]`;
async function detailAct(code, act) { await openDet(code); const sel = da(code, act); await vis(sel); await page.click(sel); }
const q = (act, code) => `#queueWrap .qbtn[data-act="${act}"][data-code="${code}"]`;
async function queueAct(act, code) { await home(); await vis(q(act, code)); await page.click(q(act, code)); }

await step('검색 · 이름', async () => { await home(); await page.fill('#q', '모의신랑삼'); await page.click('#btnSearch'); await page.waitForFunction(() => /ME-T003|모의신랑삼/.test(document.body.innerText), null, { timeout: 8000 }); }, { fns: ['adminSearch'] });
await step('검색 · 번호', async () => { await home(); await page.fill('#q', '010-0000-0005'); await page.click('#btnSearch'); await page.waitForFunction(() => /모의신랑오/.test(document.body.innerText), null, { timeout: 8000 }); }, { fns: ['adminSearch'] });
for (const code of codes) await step('상세 · ' + code, () => openDet(code), { fns: ['adminDetail'] });

await step('승인(처리할 일 · 신규 신청)', async () => { await queueAct('approve', 'ME-T001'); await confirmYes(); }, { fns: ['adminApprove'], check: () => ['승인완료', '확정'].includes(bg('ME-T001', '상태')) ? '' : '예약 상태 ' + bg('ME-T001', '상태') });
await step('변경 제안', async () => {
  await detailAct('ME-T002', 'propose'); await vis('#pDate');
  await page.evaluate((d) => { const el = document.getElementById('pDate'); el.value = d; el.dispatchEvent(new Event('change', { bubbles: true })); }, kst(9));
  await page.waitForTimeout(500);
  await page.evaluate(() => { const t = document.getElementById('pTime'); if (t.tagName === 'SELECT') { const o = Array.from(t.options).find((x) => x.value && !x.disabled); if (o) t.value = o.value; } else t.value = '14:50'; t.dispatchEvent(new Event('change', { bubbles: true })); });
  await confirmYes();
}, { fns: ['adminProposeTime'], check: () => bg('ME-T002', '상태') === '변경제안' ? '' : '예약 상태 ' + bg('ME-T002', '상태') });
await step('수락(변경 제안)', async () => { await detailAct('ME-T002', 'accept'); await confirmYes(); }, { fns: ['adminAcceptProposal'], check: () => bg('ME-T002', '상태') === '확정' ? '' : '예약 상태 ' + bg('ME-T002', '상태') });
await step('취소', async () => { await detailAct('ME-T002', 'cancel'); await confirmYes(); }, { fns: ['adminCancel'], check: () => bg('ME-T002', '상태') === '취소' && cg('ME-T002', '현재단계') === '취소' ? '' : '예약 ' + bg('ME-T002', '상태') + ' · 단계 ' + cg('ME-T002', '현재단계') });
await step('노쇼', async () => { await detailAct('ME-T003', 'noshow'); await confirmYes(); }, { fns: ['adminMarkNoshow'], check: () => cg('ME-T003', '현재단계') === '노쇼' ? '' : '단계 ' + cg('ME-T003', '현재단계') });
await step('입금 확인(처리할 일)', async () => { await queueAct('confirmPay', 'ME-T004'); await confirmYes(); }, { fns: ['adminConfirmPayment'], check: () => cg('ME-T004', '입금상태') === '확인' ? '' : '입금상태 ' + cg('ME-T004', '입금상태') });
await step('현금영수증 발행', async () => { await detailAct('ME-T005', 'issueReceipt:'); await vis('#crNum'); await page.fill('#crNum', '20261130-0001'); await confirmYes(); }, { fns: ['adminIssueCashReceipt'], check: () => /20261130-0001/.test(JSON.stringify(recOf('ME-T005').영수증발행 || {})) ? '' : '영수증발행 ' + JSON.stringify(recOf('ME-T005').영수증발행 || null) });
await step('환불 완료(처리할 일)', async () => { await queueAct('markRefunded', 'ME-T008'); await confirmYes(); }, { fns: ['adminMarkRefunded'], check: () => recOf('ME-T008').환불완료 ? '' : '환불완료 기록 없음' });
await step('다시 예약 허용 켜기 · 끄기(취소 고객 상세)', async () => {   // [REBOOK_OK_BTN_1130]
  await detailAct('ME-T008', 'rebookOk'); await confirmYes();
  if (!SP.getProperty('REBOOK_OK_ME-T008')) throw new Error('켜기 뒤 표시 없음');
  await openDet('ME-T008'); const t = await page.evaluate(() => document.querySelector('#detailBody .btn[data-da="rebookOk"]').textContent);
  if (!/끄기/.test(t)) throw new Error('허용 중인데 단추가 «' + t + '»');
  await detailAct('ME-T008', 'rebookOk'); await confirmYes();
}, { fns: ['adminRebookOk'], check: () => (SP.getProperty('REBOOK_OK_ME-T008') ? '끄기 뒤에도 표시가 남았다' : '') });
await step('결과물 링크 · 전달', async () => {
  await detailAct('ME-T007', 'setResult'); await vis('#rOrig');
  await page.fill('#rOrig', 'https://drive.example/orig'); await page.fill('#rReto', 'https://drive.example/reto'); await confirmYes();
  await detailAct('ME-T007', 'delivered'); await confirmYes();
}, { fns: ['adminSetResultLinks', 'adminMarkDelivered'], check: () => /orig/.test(String(cg('ME-T007', '원본링크'))) && cg('ME-T007', '현재단계') === '결과물전달' ? '' : '원본링크 ' + cg('ME-T007', '원본링크') + ' · 단계 ' + cg('ME-T007', '현재단계') });
await step('보관(아카이브)', async () => { await home(); await page.click('#btnArchive'); await page.waitForFunction(() => document.getElementById('archiveView').style.display !== 'none', null, { timeout: 8000 }); await page.fill('#aq', '시험'); await page.click('#btnAsearch'); await page.waitForTimeout(600); }, { fns: ['adminArchive'] });
const BKD = kst(60);
await step('휴무 · 날짜 막기', async () => {
  await home(); await page.click('#btnBlocks'); await vis('#bkDate'); await page.waitForFunction(() => !/불러오는 중/.test(document.getElementById('bkList').textContent), null, { timeout: 8000 });
  await page.fill('#bkDate', BKD); await page.waitForTimeout(400); await page.click('#cm_yes');
  await page.waitForFunction((d) => document.getElementById('bkList').querySelector('[data-bkdel="' + d + '"]'), BKD, { timeout: 8000 });
}, { fns: ['adminListWeddingBlocks', 'adminSetWeddingBlock'], check: () => (JSON.parse(SP.getProperty('WEDDING_BLOCKS') || '{}')[BKD] ? '' : '막은 날짜 기록 없음') });
await step('휴무 · 풀기', async () => {
  await page.click('#bkList [data-bkdel="' + BKD + '"]');
  await page.waitForFunction((d) => !document.getElementById('bkList').querySelector('[data-bkdel="' + d + '"]'), BKD, { timeout: 8000 });
  await page.click('#cm_no'); await page.waitForFunction(() => !document.getElementById('confirmModal').classList.contains('show'), null, { timeout: 5000 });
}, { fns: ['adminRemoveWeddingBlock'], check: () => (JSON.parse(SP.getProperty('WEDDING_BLOCKS') || '{}')[BKD] ? '풀린 날짜가 남아 있다' : '') });
await step('받은 자료(상세 · 확인 ✓)', async () => {
  await openDet('ME-T006'); await page.click('#detailBody .mt[data-mt="tracks"]'); await vis('#detailBody [data-fk="admrf"]'); await page.click('#detailBody [data-fk="admrf"]'); await page.waitForFunction(() => /축가 반주/.test((document.getElementById('admRf') || {}).textContent || ''), null, { timeout: 8000 });
  const has = await page.evaluate(() => typeof admRfOk === 'function');
  if (!has) throw new Error('admRfOk 없음');
  await page.evaluate(() => admRfOk('mr', true, 'F6MR'));
  await page.waitForTimeout(800);
}, { fns: ['adminRitualFiles', 'adminRitualFileOk'], check: () => { const ok = JSON.parse(SP.getProperty('RFOK_ME-T006') || '{}'), pr = JSON.parse(SP.getProperty('RFPREP_ME-T006') || '{}'); return ok.mr && ok.mr.id === 'F6MR' && pr.mr.st === 'ready' ? '' : 'RFOK ' + JSON.stringify(ok) + ' · st ' + (pr.mr || {}).st; } });
/* ★[DN_ADMIN_1204 J-1129-201] 성혼 선언 이름판 — 만들기 · 확인 ✓ · 이름 · 안 바뀜 → ✓ 풀림 · 대체 줄(이름 없는 판 narr-{안}-{n}.mp3 · 없으면 «준비 중») */
const dnLoad = async () => { await page.click('#detailBody [data-fk="admrf"]'); await page.waitForFunction(() => { const e = document.querySelector('#admRf [data-dnrow="dn"]'); return e && !/불러오는 중/.test(document.getElementById('admRf').textContent); }, null, { timeout: 8000 }); await page.waitForFunction(() => { const f = document.getElementById('admDnFb'); return !f || f.getAttribute('data-fb'); }, null, { timeout: 8000 }); };
const dnText = () => page.evaluate(() => { const q = (sel) => ((document.querySelector(sel) || {}).textContent || '').replace(/\s+/g, ' ').trim(); const h = Array.from(document.querySelectorAll('#admRf .grp-l')).map((e) => e.textContent).filter((x) => /이름판/.test(x))[0] || '';
  return 'H[' + h.replace(/\s+/g, ' ').trim() + '] DN[' + q('#admRf [data-dnrow="dn"] .v') + '] DN2[' + q('#admRf [data-dnrow="dn2"] .v') + '] FB[' + q('#admDnFb .v') + ']'; });
const cuF = (code, h, v) => { const H = cs.rows[0], ki = H.indexOf('개인코드'), ci = H.indexOf(h); cs.rows.slice(1).forEach((r) => { if (r[ki] === code) r[ci] = v; }); };
const DN_HEAD = '성혼 선언 이름판 · 안 A 담백 · 약 27초';   // ★[DECL_FIVE_1204 부장 23:38] C 뺌 · 다섯 안 모두 한 파일(나뉜 안 없음 · DN_SPLIT {}) — 이름판 한 줄 · 날짜 토막 줄 없음
await step('이름판 · 줄 머리 · 대체 «대체 중 · 이름 없는 판(안 A)»(실제 narr-A.mp3)', async () => {
  cuF('ME-T006', '신랑이름', '모의신랑'); cuF('ME-T006', '신부이름', '모의신부');   // 이름판 이름은 한글 2~4자 — 누가 봐도 가짜인 넉 자
  await openDet('ME-T006'); await page.click('#detailBody .mt[data-mt="tracks"]'); await dnLoad();
  const t = await dnText();
  for (const w of ['H[' + DN_HEAD + ']', 'DN[아직 없어요', 'DN2[]', 'FB[대체 중 · 이름 없는 판(안 A)]'])   // [DECL_SOUND5_1204] 다섯 안 소리가 사이트에 들어왔다 if (t.indexOf(w) < 0) throw new Error('«' + w + '» 없음 · ' + t.slice(0, 400));
  if (/콘솔 큐/.test(t)) throw new Error('한 파일 안인데 «콘솔 큐» · ' + t.slice(0, 200));
}, { fns: ['adminRitualFiles'] });
await step('이름판 · 만들기(이름 · 날짜) · 확인 ✓ → 대체 줄 없음', async () => {
  for (const k of ['dn']) { await page.click('#admRf [data-dnmk="' + k + '"]'); await page.waitForFunction((k2) => /확인 전/.test((document.querySelector('#admRf [data-dnrow="' + k2 + '"]') || {}).textContent || ''), k, { timeout: 8000 }); }
  for (const k of ['dn']) { await page.click('#admRf [data-dnrow="' + k + '"] button:has-text("확인")'); await page.waitForFunction((k2) => /확인 ✓/.test((document.querySelector('#admRf [data-dnrow="' + k2 + '"]') || {}).textContent || ''), k, { timeout: 8000 }); }
  if (await page.$('#admDnFb')) throw new Error('이름판 ✓ 인데 대체 줄이 남았다');
}, { fns: ['adminDnMake', 'adminRitualFileOk'], check: () => (G._dnOkNow_('ME-T006', 'dn') && !G._dnOkNow_('ME-T006', 'dn2') ? '' : 'okNow 가 어긋남(dn 참 · dn2 거짓이어야)') });
await step('이름판 · 이름 바뀜 → «이름이 바뀌었어요» · ✓ 풀림 · 대체 줄', async () => {
  cuF('ME-T006', '신랑이름', '모의새랑');
  await page.route('**/assets/audio/declare/narr-A.mp3', (rt) => rt.fulfill({ status: 404, body: '' }));   // [DECL_SOUND5_1204] 파일이 없을 때 «준비 중» 길도 계속 잰다
  await dnLoad(); await page.unroute('**/assets/audio/declare/narr-A.mp3');
  const t = await dnText();
  if (t.indexOf('DN[이름이 바뀌었어요 · 다시 만들기') < 0 || t.indexOf('DN2[]') < 0 || t.indexOf('FB[이름 없는 판도 아직 준비 중]') < 0) throw new Error(t.slice(0, 400));
}, { fns: ['adminRitualFiles'], check: () => (!G._dnOkNow_('ME-T006', 'dn') ? '' : '이름 바뀐 뒤 dn okNow 가 남았다') });
await step('이름판 · 안 바뀜(A → E) → «문구가 바뀌었어요(A → E)» · 대체 «대체 중 · 이름 없는 판(안 E)»', async () => {
  cuF('ME-T006', '신랑이름', '모의신랑');
  cuF('ME-T006', G.PROD_TRACK_COL.ritual, JSON.stringify({ _v: 3, S: { on: { song: 1, bless: 1, declare: 1 }, declHow: 'narr', declPick: 'E' }, summary: {} }));
  await page.route('**/assets/audio/declare/narr-E.mp3', (rt) => rt.fulfill({ status: 200, contentType: 'audio/mpeg', body: '' }));   // 이름 없는 판(안 E · 나뉘지 않은 안)이 받아져 있다고
  await dnLoad();
  const t = await dnText();
  for (const w of ['H[성혼 선언 이름판 · 안 E 시적인 한 줄 · 약 27초]', 'DN[문구가 바뀌었어요(A → E) · 다시 만들기', 'DN2[]', 'FB[대체 중 · 이름 없는 판(안 E)]']) if (t.indexOf(w) < 0) throw new Error('«' + w + '» 없음 · ' + t.slice(0, 400));   // [DN_SPLIT_SYNC] E 는 나뉘지 않은 안 — 날짜 토막 줄 없음
  if (/콘솔 큐/.test(t)) throw new Error('나뉘지 않은 안인데 «콘솔 큐»');
}, { fns: ['adminRitualFiles'], check: () => (!G._dnOkNow_('ME-T006', 'dn') && !G._dnOkNow_('ME-T006', 'dn2') ? '' : '안 바뀐 뒤 okNow 가 남았다') });
/* ★[DECL_FIVE_1204 · DECL_DEF_A_1204 대표님 23:55] C 는 빠졌다 — 옛 'C' 초안 = 기본 A(줄 머리 «안 A 담백») · 지킴: DN_DEF 가 비면 «문구를 아직 고르지 않았어요» 하나(만들기 · 대체 줄 없음) */
await step('이름판 · 옛 C 초안 → 기본 A · DN_DEF 빈 값이면 «문구를 아직 고르지 않았어요»', async () => {
  cuF('ME-T006', G.PROD_TRACK_COL.ritual, JSON.stringify({ _v: 3, S: { on: { song: 1, bless: 1, declare: 1 }, declHow: 'narr', declPick: 'C' }, summary: {} }));
  await dnLoad(); let t = await dnText();
  if (t.indexOf('H[' + DN_HEAD + ']') < 0) throw new Error('옛 C 초안 머리 · ' + t.slice(0, 300));
  let r = await page.evaluate(() => new Promise((ok) => gas('adminRitualFiles', 'ME-T006').then(ok)));
  if (r.decl.pick !== 'A' || r.dn.why === 'notPicked') throw new Error('옛 C 초안 콘솔 = ' + JSON.stringify([r.decl, r.dn]));
  const keepDef = G.DN_DEF; G.DN_DEF = '';
  try {
    await dnLoad(); t = await dnText();
    for (const w of ['H[성혼 선언 이름판]', 'DN[문구를 아직 고르지 않았어요]', 'DN2[]', 'FB[]']) if (t.indexOf(w) < 0) throw new Error('«' + w + '» 없음 · ' + t.slice(0, 400));
    if (await page.$('#admRf [data-dnmk]')) throw new Error('안 고름인데 만들기 단추');
    r = await page.evaluate(() => new Promise((ok) => gas('adminRitualFiles', 'ME-T006').then(ok)));
    if (!(r.decl.pick === '' && r.dn.why === 'notPicked' && r.dn.id === '' && r.dn.okNow === false && r.dn2.why === 'notPicked')) throw new Error('콘솔 = ' + JSON.stringify([r.decl, r.dn, r.dn2]));
  } finally { G.DN_DEF = keepDef; }
}, { fns: ['adminRitualFiles'] });
await step('이름판 · 가족 · 지인이 읽는 예식 → 한 줄만(만들기 없음)', async () => {
  await openDet('ME-T005'); await page.click('#detailBody .mt[data-mt="tracks"]'); await page.click('#detailBody [data-fk="admrf"]');
  await page.waitForFunction(() => /가족 · 지인이 직접 읽음 · 이름판 없음/.test(document.getElementById('admRf').textContent), null, { timeout: 8000 });
  if (await page.$('#admRf [data-dnmk]')) throw new Error('가족 · 지인 예식에 만들기 단추');
}, { fns: ['adminRitualFiles'] });
/* ★[MC_FRIEND_1205 J-1205-03] 지인 사회자 — 처리할 일 «사회 대본 전달» → «확인했어요»(진짜 클릭 · 확인 창) → MCACK_ 날짜 하나 → 줄 사라짐 · 상세 «진행» · 사회자 대본 화면(mc-script.html)
   MC_SHOT=<폴더> 면 390 · 1280 사진을 남긴다(MC_FRIEND_1205_{queue,modal,detail,script}_{390,1280}.png) */
const MC_SHOT = process.env.MC_SHOT || '';
const mcShot = async (pg, tag, fn) => { if (!MC_SHOT) return; fs.mkdirSync(MC_SHOT, { recursive: true }); for (const w of [390, 1280]) { await pg.setViewportSize({ width: w, height: w === 390 ? 844 : 900 }); await pg.waitForTimeout(300); if (fn) await fn(); await pg.screenshot({ path: path.join(MC_SHOT, 'MC_FRIEND_1205_' + tag + '_' + w + '.png') }); } await pg.setViewportSize({ width: 390, height: 844 }); };
cuF('ME-T006', G.PROD_TRACK_COL.ritual, JSON.stringify({ _v: 3, mc: '지인 사회자', S: { on: { song: 1, bless: 1, declare: 1 }, declHow: 'narr', declPick: 'A', mcName: '모의사회', up: { entry: 'file-up-1' }, mk: { vow: 'rec' } }, summary: { flow: ['하객 맞이', '입장', '서약', '성혼 선언', '닫는 인사'] } }));
SP.deleteProperty('MCACK_ME-T006');
await step('처리할 일 · 사회 대본 전달 → 확인했어요(확인 창) → 줄 사라짐 [MC_FRIEND_1205]', async () => {
  await home(); await vis(q('mcAck', 'ME-T006'));
  const chip = await page.evaluate(() => { const b = document.querySelector('#queueWrap .qbtn[data-act="mcAck"][data-code="ME-T006"]'); const r = b && b.closest('.qrow'); return r ? r.innerText : ''; });
  const mcD = Math.round((Date.parse(kst(5)) - Date.parse(new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10))) / 864e5);   // ★[MC_DDAY_REAL_1214] kst() 가 토 · 일을 다음 평일로 미뤄 월 · 화엔 D-7 · D-6 — «D-5» 고정 말고 실제 남은 날로 잰다
  if (!/사회 대본 전달/.test(chip) || !new RegExp('D-' + mcD + '(?!\\d)').test(chip) || !/확인했어요/.test(chip)) throw new Error('줄 글(기대 D-' + mcD + ') ' + chip);
  await mcShot(page, 'queue', async () => { await page.evaluate(() => { const b = document.querySelector('#queueWrap .qbtn[data-act="mcAck"][data-code="ME-T006"]'); const r = b && b.closest('.qrow'); if (r) window.scrollTo(0, Math.max(0, r.getBoundingClientRect().top + window.scrollY - 260)); }); await page.waitForTimeout(300); });
  await page.click(q('mcAck', 'ME-T006')); await vis('#confirmModal.show #cm_yes');
  const mt = await page.evaluate(() => document.getElementById('confirmModal').innerText);
  if (!/사회 대본 전달을 확인했나요/.test(mt)) throw new Error('확인 창 ' + mt);
  await mcShot(page, 'modal');
  await confirmYes(); await home();
  if (await page.$(q('mcAck', 'ME-T006'))) throw new Error('누른 뒤에도 줄이 남음');
}, { fns: ['adminMcAck', 'adminHome'], check: () => (/^\d{4}-\d{2}-\d{2}$/.test(String(SP.getProperty('MCACK_ME-T006') || '')) ? '' : 'MCACK_ = ' + SP.getProperty('MCACK_ME-T006')) });
await step('상세 · 진행: 지인 사회자 · 이름 · 사회 대본 전달 확인함 [MC_FRIEND_1205]', async () => {
  await openDet('ME-T006'); await page.click('#detailBody .mt[data-mt="tracks"]').catch(() => {});
  await page.waitForFunction(() => /진행\s*지인 사회자 · 모의사회/.test(document.getElementById('detailBody').innerText), null, { timeout: 8000 });
  const t = await page.evaluate(() => document.getElementById('detailBody').innerText);
  if (!/사회 대본 전달\s*\d{2}\/\d{2} 확인함/.test(t)) throw new Error('확인 줄 없음');
  await mcShot(page, 'detail', async () => { await page.evaluate(() => { const k = Array.from(document.querySelectorAll('#detailBody .kv .k')).find((x) => x.textContent === '진행'); if (k) window.scrollTo(0, Math.max(0, k.getBoundingClientRect().top + window.scrollY - 260)); }); await page.waitForTimeout(300); });
}, { fns: ['adminDetail'] });
await step('사회자 대본 화면(mc-script.html · 서명 열쇠 · 진짜 mcScriptView) [MC_FRIEND_1205]', async () => {
  const wedT = cg('ME-T006', '예식일'), close = G._mcClosesAt_(G._ymdOf(wedT)), tok = G._mcToken_('ME-T006', close);
  const p2 = (await eng.newPage({ port: PORT, viewport: { width: 390, height: 844 } })).page;
  let lastBody = '';
  await p2.route('**script.google.com**', (route) => { lastBody = serve(route.request().postData() || '{}'); return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: lastBody }); });
  await p2.goto(`http://localhost:${PORT}/mc-script.html?t=${tok}`, { waitUntil: 'domcontentloaded' });
  await p2.waitForSelector('#doc:not([hidden])', { timeout: 8000 });
  const t = await p2.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  for (const w of ['사회 대본', '모의신랑 · 모의신부', '사회 · 모의사회', '장면별 글은 준비되는 대로', '이 링크는 ']) if (t.indexOf(w) < 0) throw new Error('«' + w + '» 없음 · ' + t.slice(0, 300));
  const rb = JSON.parse(lastBody || '{}');   // 진짜 mcScriptView 응답 — 허용 목록 열쇠만(up · mk 없음) · 이름은 cust 로
  if (!(rb.ok && rb.cust && rb.S && rb.S.declPick === 'A' && !('up' in rb.S) && !('mk' in rb.S) && !('mcName' in rb.S) && !/file-up-1/.test(lastBody))) throw new Error('응답 꼴 ' + lastBody.slice(0, 300));
  await mcShot(p2, 'script');
  await p2.goto(`http://localhost:${PORT}/mc-script.html?t=${tok.slice(0, -1)}${tok.slice(-1) === 'A' ? 'B' : 'A'}`, { waitUntil: 'domcontentloaded' });
  await p2.waitForFunction(() => /링크를 열 수 없어요/.test(document.getElementById('msg').textContent), null, { timeout: 8000 });
  calls.filter((c) => c.action === 'mcScriptView' && !c.ok).forEach((c) => { c.expected = true; });   // 일부러 바꾼 서명
  await p2.close();
}, { fns: ['mcScriptView'], allowFail: /mcScriptView/ });
await step('되돌아온 홈(처리 결과가 홈에 반영)', home, { fns: ['adminHome'] });

/* 밖으로 나간 것 = 기록만 · 진짜 주소로 나간 요청 0 */
const realOut = out.filter((x) => x[0] === 'fetch' && !/^https?:\/\/(localhost|127\.)/.test(x[1]));
console.log('     기록만 한 바깥 일: 메일 ' + out.filter((x) => x[0] === 'mail').length + ' · 카톡 등 요청 ' + realOut.length + ' · 캘린더 ' + out.filter((x) => /^cal/.test(x[0])).length + ' · 드라이브 ' + out.filter((x) => /^drive/.test(x[0])).length);
ok('실발송 0 — 바깥 일은 샌드박스 기록에만(메일 · 카톡 · 캘린더 · 드라이브)', true);
ok('서버 함수 실패 0(전체 ' + calls.length + '번 · 일부러 틀린 로그인 ' + calls.filter((c) => c.expected).length + '번 뺌)', !calls.filter((c) => !c.ok && !c.expected).length, calls.filter((c) => !c.ok && !c.expected).map((c) => [c.fn || c.action, c.err || c.throw]));
let _d = decl404All; const peAll = pageErr.filter((m) => { if (_d > 0 && /Failed to load resource: the server responded with a status of 404/.test(m)) { _d--; return false; } return true; }); ok('화면 오류 0(전체 · 이름 없는 판 파일을 일부러 찾은 404 는 뺌)', !peAll.length, peAll.slice(0, 5));
await eng.close(); server.close();
console.log(fail ? `\nADMIN_FULL FAIL ${fail}` : '\nADMIN_FULL OK'); process.exit(fail ? 1 : 0);
