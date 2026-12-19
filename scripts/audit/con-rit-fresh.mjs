#!/usr/bin/env node
/* ★[CON_RIT_FRESH_1215 CEO 12/15 18:57 «콘솔 자동 연동» ②] 당일 콘솔 «시작» 때 식순 최신 확인 + «새 식순이 있어요 · 다시 불러오기» — 실제 콘솔 · 관리 서버(GAS) 답은 흉내.
   길: 관리 화면 «당일 콘솔» 주소(/console.html?day=0&S=…&rf=고객코드 · 이 기기 관리자 로그인) → «시작» → adminDetail 의 최신 저장본(ritualDraft.S)을 엔진에 넣어 큐가 다르면 멈춘다.
   ① 같은 식순 → 묻지 않고 바로 시작 ② 순서를 바꿔 저장 → 시작 안 함 · «새 식순이 있어요» 줄 · 다시 불러오기 → 새 식순 주소로 다시 열림(큐 수가 바뀜 · 다른 주소 값 rf 등 그대로 · 관리 화면이 덧붙인 값은 옮김)
      → 다시 열린 창은 묻지 않고 시작 ③ 시작 한 번 더 → 이 식순 그대로 시작 ④ 저장 시각 같은 잔 값만 다름 → 묻지 않음 ⑤ 디렉터가 칩으로 바꾼 것은 «새 식순» 아님
   ⑥ 고객 화면(embed=1)은 묻지도 보이지도 않음 · 고객 화면 글 변화 0 ⑦ 390 · 1280 에서 줄이 화면 안(가로 넘침 0)
   깨 보기: --break 면 conRitNew 를 늘 null 로 바꿔 ②가 빨강이 되는지 본다.
   쓰기: node scripts/audit/con-rit-fresh.mjs [--break] [--shot 폴더]   종료 0 = 통과 · 1 = 실패 · 2 = 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const BREAK = process.argv.includes('--break'), SHOT = (() => { const i = process.argv.indexOf('--shot'); return i > -1 ? process.argv[i + 1] : ''; })();
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500)}`); if (!c) fail++; };
let HTML = fs.readFileSync(path.join(ROOT, 'console.html'), 'utf8');
ok('console.html — conRitNew · 시작 때 x.rit 먼저 · #conRit 줄', /function conRitNew\(rs\)/.test(HTML) && /if \(x && x\.rit\) \{/.test(HTML) && /id="conRit"/.test(HTML));
if (BREAK) HTML = HTML.replace('function conRitNew(rs){ if (', 'function conRitNew(rs){ return null; if (');
function wav(sec, sr = 16000) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; }
const SHORT = wav(0.3), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u);
  if (u === '/console.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(HTML); return; }
  if (u === '/console-sw.js') { r.writeHead(404); r.end(); return; }   // 서비스 워커는 이 검사 밖(rite-pack --sw)
  if (/^\/assets\/audio\/narration\/.+\.mp3$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(SHORT); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');
const S1 = O.applyExample({ course: 'open' }, 'standard'); S1.course = 'open';
if (!S1.guestVoice) S1.guestVoice = 'nar';   // 마이페이지 저장본은 콘솔 기본값과 같은 목소리 칸을 갖는다 — 목소리 선택 비교([CON_SEL_FRESH] · 이 검사 밖)가 끼지 않게
const URL_S = Object.assign(JSON.parse(JSON.stringify(S1)), { meal: true, photoShare: true, photoNames: ['양가 전체'] });   // 관리 화면이 덧붙인 값(옮겨져야 한다)
const S2 = JSON.parse(JSON.stringify(S1)); S2.on = Object.assign({}, S2.on, { song: 0 });   // 고객이 축가를 빼고 다시 저장
const S1meta = Object.assign(JSON.parse(JSON.stringify(S1)), { savedAt: '2026-12-15T10:00:00Z', _ui: { tab: 3 } });
async function open({ saved, extraQ = '', W = 1280, H = 800, guest = false, gas = null }) {
  const ctx = await br.newContext({ viewport: { width: W, height: H } }), errs = [], calls = [];
  await ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { localStorage.setItem('me_admin_token', 'test'); } catch (e) {} });
  await ctx.route('**/*', (rt) => { const u = rt.request().url(); if (u.startsWith(base)) return rt.continue();
    if (/script\.google\.com/.test(u)) { let q = {}; try { q = JSON.parse(rt.request().postData() || '{}'); } catch (e) {} calls.push(q.fn || q.action);
      if (gas && q.fn === 'adminDetail') return gas(rt);
      const res = q.fn === 'adminDetail' ? { ok: true, mirror: { production: { ritualDraft: { _v: 3, S: saved } } } } : q.fn === 'adminRitualFiles' ? { ok: true, files: [], okMap: {}, sup: {} } : { ok: false, error: '시험' };
      return rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result: res }) }); }
    return rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: '{}' }); });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); pg.on('dialog', (d) => d.accept().catch(() => {}));
  await pg.goto(`${base}/console.html?day=0&S=${encodeURIComponent(b64(URL_S))}&rf=T1215${extraQ}${guest ? '&embed=1' : ''}`); await pg.waitForTimeout(1500);
  return { ctx, pg, errs, calls };
}
/* «시작됨» = 큐 목록이 만들어짐(R 은 시작 때 만든다 · 첫 큐는 GO 로 나간다) */
const st = (pg) => pg.evaluate(() => { const e = document.getElementById('conRit'); return { rit: window.__conRit ? window.__conRit() : null, line: e && !e.hidden ? e.textContent : '', phase: window.__bgmSt ? window.__bgmSt().phase : '', n: window.__bgmR ? window.__bgmR().length : 0, ow: document.documentElement.scrollWidth - innerWidth, body: document.body.innerText }; });
let N1 = 0;
const goClick = async (pg, ms = 2500) => { await pg.click('#go'); await pg.waitForTimeout(ms); };
try {
  { const { ctx, pg, errs, calls } = await open({ saved: S1 }); await goClick(pg); const s = await st(pg);
    N1 = s.n; ok(`① 같은 식순 → 묻지 않고 바로 시작(큐 ${s.n} · 최신 확인은 함 · adminDetail)`, !s.line && s.n > 0 && calls.includes('adminDetail') && errs.length === 0, { s: { line: s.line, n: s.n }, calls, errs }); await ctx.close(); }
  { const { ctx, pg, errs } = await open({ saved: S2, extraQ: '&emgTest=1' }); await goClick(pg); const s = await st(pg);
    ok('② 축가를 뺀 저장본 → 시작 안 함 · «새 식순이 있어요 · 다시 불러오기» 줄', s.n === 0 && /^새 식순이 있어요/.test(s.line) && /다시 불러오기/.test(s.line), { n: s.n, line: s.line });
    for (const W of [390, 1280]) { await pg.setViewportSize({ width: W, height: W === 390 ? 844 : 800 }); await pg.waitForTimeout(300); const s2 = await st(pg);
      const box = await pg.evaluate(() => { const e = document.getElementById('conRit'), r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth }; });
      ok(`⑦ ${W} — 줄이 화면 안 · 가로 넘침 0`, s2.ow <= 0 && box.l >= 0 && box.r <= box.w, { ow: s2.ow, box });
      if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await pg.locator('#conRit').scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(SHOT, `con-rit-${W}.png`) }); } }
    await pg.setViewportSize({ width: 1280, height: 800 });
    const url = s.rit && s.rit.url || '', q = new URLSearchParams(url.split('?')[1] || ''); let nS = {}; try { nS = JSON.parse(Buffer.from(q.get('S') || '', 'base64').toString()); } catch (e) {}
    ok('② 새 주소 — 저장본 식순(축가 뺌) · 관리 화면이 덧붙인 값(식사 · 사진) 옮김 · rf · emgTest 그대로', nS.on && nS.on.song === 0 && nS.meal === true && nS.photoShare === true && JSON.stringify(nS.photoNames) === '["양가 전체"]' && q.get('rf') === 'T1215' && q.get('emgTest') === '1', { on: nS.on, meal: nS.meal, rf: q.get('rf'), emg: q.get('emgTest') });
    await Promise.all([pg.waitForNavigation({ timeout: 8000 }).catch(() => {}), pg.click('#conRitGo', { timeout: 3000 }).catch(() => {})]); await pg.waitForTimeout(1500);
    const s3 = await st(pg); await goClick(pg); const s4 = await st(pg);
    ok(`② 다시 불러오기 → 새 식순으로 다시 열림 → 묻지 않고 시작(큐 ${N1} → ${s4.n} · 축가 뺌)`, !s4.line && s4.n > 0 && s4.n < N1 && new URL(pg.url()).searchParams.get('rf') === 'T1215', { N1, n: s4.n, line: s4.line });
    ok('② 쪽 오류 0', errs.length === 0, errs.slice(0, 3)); await ctx.close(); }
  { const { ctx, pg } = await open({ saved: S2 }); await goClick(pg); await goClick(pg, 1500); const s = await st(pg);
    ok(`③ 시작을 한 번 더 → 이 식순 그대로 시작(큐 ${s.n} = ${N1})`, s.n === N1, { n: s.n, line: s.line }); await ctx.close(); }
  { const { ctx, pg } = await open({ saved: S1meta }); await goClick(pg); const s = await st(pg);
    ok('④ 저장 시각 같은 잔 값만 다름 → «새 식순» 아님 · 바로 시작', !s.line && s.n === N1, { line: s.line, n: s.n }); await ctx.close(); }
  { const { ctx, pg } = await open({ saved: S1 });   // 디렉터가 콘솔에서 구간 곡을 바꿔 고름(콘솔 안 칩) — 비교는 «주소로 받은 식순 ↔ 저장본»이라 콘솔 안 고름은 끼지 않는다
    const chips = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-seg-pick]')].find((x) => x.getAttribute('aria-pressed') !== 'true'); if (!b) return ''; b.click(); return '구간 곡 ' + b.textContent.trim(); });
    await goClick(pg); const s = await st(pg); ok(`⑤ 디렉터가 칩으로 바꾼 것(${chips || '칩 없음'})은 «새 식순» 아님`, !!chips && !s.line && s.n > 0, { line: s.line, chips }); await ctx.close(); }
  { const { ctx, pg, errs, calls } = await open({ saved: S2, guest: true }); const s0 = await st(pg); await pg.click('#go').catch(() => {}); await pg.waitForTimeout(2500); const s = await st(pg);
    ok('⑥ 고객 화면(embed=1) — 최신 확인을 묻지 않고 · «새 식순» 줄 없음 · 화면 글에 «새 식순» 없음', !calls.includes('adminDetail') && !s.line && !/새 식순/.test(s.body) && !/새 식순/.test(s0.body), { calls, line: s.line }); ok('⑥ 고객 화면 쪽 오류 0', errs.length === 0, errs.slice(0, 3)); await ctx.close(); }
  /* ⑧ [CON_FRESH_NOSTICK_1215 3-1 참고] 관리 서버가 실패(500)하거나 6초 넘게 늦으면 묻지 않고 그대로 시작 · 단추 글은 «시작»으로 돌아온다 */
  for (const [nm, gas, ms] of [['실패(500)', (rt) => rt.fulfill({ status: 500, body: 'x' }), 2500], ['깨진 답', (rt) => rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"result":' }), 2500], ['처리 중 터짐(정상 JSON · 목소리 칸이 글로 못 바뀌는 값)', (rt) => rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result: { ok: true, mirror: { production: { ritualDraft: { S: Object.assign({}, S1, { guestVoice: { toString: 1, valueOf: 1 } }) } } } } }) }), 2500], ['7초 늦음', (rt) => new Promise((r) => setTimeout(r, 7000)).then(() => rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' }).catch(() => {})), 8000]]) {
    const { ctx, pg, errs } = await open({ saved: S2, gas }); await goClick(pg, ms); const s = await st(pg), go = await pg.evaluate(() => document.getElementById('go').textContent);
    ok(`⑧ 관리 서버 ${nm} → 묻지 않고 그대로 시작(큐 ${s.n}) · 단추 «확인 중» 아님`, !s.line && s.n === N1 && !/확인 중/.test(go) && errs.length === 0, { line: s.line, n: s.n, go, errs: errs.slice(0, 2) }); await ctx.close(); }
} finally { await br.close(); srv.close(); }
console.log(fail ? `CON RIT FRESH FAIL ${fail}` : 'con-rit-fresh: ok');
process.exit(fail ? 1 : 0);
