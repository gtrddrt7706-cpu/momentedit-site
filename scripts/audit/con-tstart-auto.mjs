// ★[CON_TSTART_AUTO_1215] 개식 시각 자동 채우기(CEO 12/15 18:57 «콘솔 자동 연동 ①») — 관리 화면 «당일 콘솔»(rf + 관리자 로그인)으로 열면 예식 시간이 칸에 들어가는가
//   node scripts/audit/con-tstart-auto.mjs          # 실브라우저(390 · 1280) · GAS 는 흉내 낸 답 · 고객 미리 듣기(embed=1)는 그대로인가
//   RP_SHOT=1 이면 docs/handoff/shots-tstart/ 에 캡처
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let bad = 0; const ok = (m, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || !x ? '' : '\n     ' + x)); if (!c) bad++; };
const co = fs.readFileSync(path.join(ROOT, 'console.html'), 'utf8');
ok('정적 — 원천 둘(계약정보 예식 시간 → 임시고정 자리) · 칸이 비었을 때만 · «비우기» 뒤 안 덮음 · 고객 미리 듣기 안 함', /CON_TSTART_AUTO_1215/.test(co) && /d\.contractReq && d\.contractReq\.weddingTime\) \|\| \(d\.hold && d\.hold\.slot\)/.test(co) && /if \(el\.value\) return false;/.test(co) && /TSA\.cleared = true/.test(co) && /if \(GUEST \|\| MODE === 'preview' \|\| !code\) return;/.test(co));
let pw = null; try { pw = require('playwright'); } catch (e) {}
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(bad ? 1 : 2); }
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S = O.applyExample({ course: 'open' }, 'standard'); S.course = 'open';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
const url = (q) => `${base}/console.html?day=0&${q || ''}rpk=0&S=${encodeURIComponent(Buffer.from(JSON.stringify(S)).toString('base64'))}`;
const br = await pw.chromium.launch();
const SHOT = process.env.RP_SHOT ? path.join(ROOT, 'docs/handoff/shots-tstart') : null; if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
const open = async (W, q, gas, tok, init) => { const ctx = await br.newContext({ viewport: { width: W, height: 900 } }), log = [], errs = [];
  await ctx.addInitScript((t) => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { if (t) localStorage.setItem('me_admin_token', t); } catch (e) {} }, tok || '');
  if (init) await ctx.addInitScript(init);
  await ctx.route('https://script.google.com/**', async (rt) => { const b = JSON.parse(rt.request().postData() || '{}'); log.push(b.fn); const a = gas(b); if (a === 'abort') return rt.abort('internetdisconnected'); if (a && a.wait) await new Promise((r) => setTimeout(r, a.wait)); rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result: (a && a.body) || a || { ok: false } }) }); });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(url(q)); return { ctx, pg, log, errs }; };
const det = (o) => (b) => b.fn === 'adminDetail' ? Object.assign({ ok: true }, o) : { ok: false };
try {
  for (const W of [390, 1280]) {
    /* ① 계약정보 예식 시간 → 칸에 */
    let x = await open(W, 'rf=T1&', det({ contractReq: { weddingTime: '14:00' } }), 'test'); await x.pg.waitForTimeout(2500);
    let v = await x.pg.evaluate(() => Object.assign(window.__tsa(), { toast: (document.getElementById('toast') || {}).textContent || '' }));
    if (SHOT) { await x.pg.evaluate(() => document.getElementById('tStart').scrollIntoView({ block: 'center' })); await x.pg.waitForTimeout(300); await x.pg.screenshot({ path: path.join(SHOT, `tstart-filled-${W}.png`) }); }
    ok(`① ${W} 관리 화면 «당일 콘솔»(rf + 로그인) → 개식 시각 14:00 채움 · 알림 «개식 시각 14:00 채움» · 페이지 오류 0`, v.v === '14:00' && v.done && /개식 시각 14:00 채움/.test(v.toast) && !x.errs.length, JSON.stringify({ v, e: x.errs }));
    /* ② 끊긴 채 다시 열기 → 이 기기에 적어 둔 시각 */
    const p2 = await x.ctx.newPage(); await x.ctx.unroute('https://script.google.com/**'); await x.ctx.route('https://script.google.com/**', (rt) => rt.abort('internetdisconnected'));
    await p2.goto(url('rf=T1&')); await p2.waitForTimeout(1500); const v2 = await p2.evaluate(() => window.__tsa());
    ok(`② ${W} GAS 끊긴 채 다시 열기 → 적어 둔 14:00`, v2.v === '14:00', JSON.stringify(v2)); await x.ctx.close();
  }
  /* ③ 임시고정 자리만 있을 때 */
  let x = await open(1280, 'rf=T2&', det({ contractReq: {}, hold: { slot: '11:30' } }), 'test'); await x.pg.waitForTimeout(2500);
  ok('③ 계약정보에 시간이 없으면 임시고정 자리(11:30)', (await x.pg.evaluate(() => window.__tsa().v)) === '11:30'); await x.ctx.close();
  /* ④ 디렉터가 먼저 넣은 값은 덮지 않는다 */
  x = await open(1280, 'rf=T3&', (b) => b.fn === 'adminDetail' ? { wait: 1500, body: { ok: true, contractReq: { weddingTime: '14:00' } } } : { ok: false }, 'test');
  await x.pg.waitForTimeout(300); await x.pg.fill('#tStart', '10:20'); await x.pg.waitForTimeout(2500);
  ok('④ 디렉터가 먼저 넣은 10:20 은 그대로(덮지 않음)', (await x.pg.evaluate(() => window.__tsa().v)) === '10:20'); await x.ctx.close();
  /* ⑤ «비우기»를 누르면 다시 채우지 않는다 */
  x = await open(1280, 'rf=T4&', (b) => b.fn === 'adminDetail' ? { wait: 1500, body: { ok: true, contractReq: { weddingTime: '14:00' } } } : { ok: false }, 'test');
  await x.pg.waitForTimeout(300); await x.pg.click('#tClear'); await x.pg.waitForTimeout(2500);
  ok('⑤ «비우기» 뒤에는 늦게 온 답이 채우지 않는다', (await x.pg.evaluate(() => window.__tsa().v)) === ''); await x.ctx.close();
  /* ⑥ 고객 미리 듣기(embed=1) · 로그인 없음 */
  x = await open(1280, 'rf=T5&embed=1&', det({ contractReq: { weddingTime: '14:00' } }), 'test'); await x.pg.waitForTimeout(2000);
  const vg = await x.pg.evaluate(() => ({ v: (document.getElementById('tStart') || {}).value || '' }));
  ok('⑥ 고객 미리 듣기(embed=1)는 그대로 — 관리 정보를 묻지 않고 칸도 안 바뀜', vg.v === '' && x.log.indexOf('adminDetail') < 0, JSON.stringify({ vg, log: x.log })); await x.ctx.close();
  x = await open(1280, 'rf=T6&', det({ contractReq: { weddingTime: '14:00' } }), ''); await x.pg.waitForTimeout(2000);
  { const vn = await x.pg.evaluate(() => window.__tsa().v); ok('⑥ 관리자 로그인이 없으면 묻지 않는다(칸 그대로)', vn === '' && x.log.indexOf('adminDetail') < 0, JSON.stringify({ vn, log: x.log })); } await x.ctx.close();
  /* 깨 보기: 원천이 이상한 값이면 안 채운다 */
  x = await open(1280, 'rf=T7&', det({ contractReq: { weddingTime: '오후 2시' } }), 'test'); await x.pg.waitForTimeout(2000);
  ok('⑦ 시각 꼴이 아니면(«오후 2시») 채우지 않는다', (await x.pg.evaluate(() => window.__tsa().v)) === ''); await x.ctx.close();
} finally { await br.close(); srv.close(); }
console.log(bad ? `\n${bad}건 실패` : '\n모두 통과');
process.exit(bad ? 1 : 0);
