// ★★[EMG_BTN_BIND_1214 0-D 12/14 10:14] 비상 곡 단추가 실제 콘솔 쪽에서 emgPlay 를 부른다 — 종전 인라인 onclick 은 큰 (function(){ 안의 emgPlay 를 못 찾아 ReferenceError(#2066 부터)
//   실제 console.html 을 띄우고 · 스위치만 켠 판(EMG_ON true)으로 단추를 눌러 → 쪽 오류 0 · 비상 곡 주소로 재생기가 생기고 재생을 시도한다
//   종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함   BP_CON = 깨 보기용 다른 판
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CONF = process.env.BP_CON ? path.resolve(process.env.BP_CON) : path.join(ROOT, 'console.html');
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
const SRC = fs.readFileSync(CONF, 'utf8');
ok('단추에 인라인 onclick 이 없다', /<button[^>]*id="emgBtn"[^>]*>/.test(SRC) && !/<button[^>]*id="emgBtn"[^>]*onclick/.test(SRC));
const ON = SRC.replace('var EMG_ON = false,', 'var EMG_ON = true,');
ok('스위치를 켠 판을 만들 수 있다(원문은 끔)', ON !== SRC);
const O = require(path.join(ROOT, 'assets/ritual-open.js')); const S0 = O.applyExample({ course: 'open' }, 'standard'); S0.course = 'open';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/console.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(ON); return; }
  if (u === '/console-orig.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(SRC); return; }   // ★[EMG_TEST_1215] 원문 그대로(스위치 끔)
  const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
try {
  const pg = await br.newPage({ viewport: { width: 1280, height: 900 } }), errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; window.__aud = []; const A = window.Audio;
    window.Audio = function (u) { const a = new A(u); window.__aud.push(a); const p = a.play.bind(a); a.play = function () { a.__tried = true; return p().catch(() => {}); }; return a; }; window.Audio.prototype = A.prototype; });
  await pg.route('**/*', (rt) => (rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: '{"ok":true}' })));
  await pg.goto(`http://127.0.0.1:${port}/console.html?S=${encodeURIComponent(Buffer.from(JSON.stringify(S0)).toString('base64'))}`); await pg.waitForTimeout(900);
  const e0 = errs.length;
  await pg.evaluate(() => { const b = document.getElementById('emgBtn'); b.hidden = false; b.click(); }); await pg.waitForTimeout(600);
  const r = await pg.evaluate(() => (window.__aud || []).map((a) => ({ src: a.src, tried: !!a.__tried })));
  const ref = errs.slice(e0).filter((m) => /emgPlay|is not defined/.test(m));
  ok('켜고 누르면 쪽 오류 0(ReferenceError 없음)', ref.length === 0, errs.slice(e0));
  const W = /EMG_WAIT = '([^']+)'/.exec(SRC);   // ★[EMG_WAIT_PICK3_1219] 대기 멘트가 있으면 멘트가 먼저 · 끝나면 곡
  if (W) { ok('누르면 대기 멘트(판 3) 재생기가 먼저 생기고 재생을 시도한다 [EMG_WAIT_PICK3_1219]', r.some((a) => a.src.endsWith(W[1]) && a.tried), r);
    await pg.waitForTimeout(7600); const r2 = await pg.evaluate(() => (window.__aud || []).map((a) => ({ src: a.src, tried: !!a.__tried })));
    ok('멘트가 끝나면 비상 곡 주소로 재생기가 생기고 재생을 시도한다', r2.some((a) => /emg-satie-gymnopedie1\.mp3$/.test(a.src) && a.tried), r2); }
  else ok('누르면 비상 곡 주소로 재생기가 생기고 재생을 시도한다', r.some((a) => /emg-satie-gymnopedie1\.mp3$/.test(a.src) && a.tried), r);
  /* ★[EMG_TEST_1215 CEO 12/14 22:30 책상 리허설] 원문(스위치 끔) — ?emgTest=1 이면 이 탭에서만 켜져 누르면 곡 · 주소 없이는 눌러도 안 틂 */
  const press = async (q) => { const p2 = await br.newPage(), er = []; p2.on('pageerror', (e) => er.push(e.message));
    await p2.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; window.__aud = []; const A = window.Audio;
      window.Audio = function (u) { const a = new A(u); window.__aud.push(a); const p = a.play.bind(a); a.play = function () { a.__tried = true; return p().catch(() => {}); }; return a; }; window.Audio.prototype = A.prototype; });
    await p2.route('**/*', (rt) => (rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: '{"ok":true}' })));
    await p2.goto(`http://127.0.0.1:${port}/console-orig.html?${q}S=${encodeURIComponent(Buffer.from(JSON.stringify(S0)).toString('base64'))}`); await p2.waitForTimeout(900);
    await p2.evaluate(() => { const b = document.getElementById('emgBtn'); b.hidden = false; b.click(); }); await p2.waitForTimeout(500);
    const o = await p2.evaluate(() => ({ aud: (window.__aud || []).filter((a) => /emg-/.test(a.src) && a.__tried).length })); await p2.close(); return { ...o, er }; };
  const t1 = await press('emgTest=1&'), t0 = await press('');
  ok('시험 모드(?emgTest=1) — 원문(끔) 콘솔에서도 누르면 비상 곡을 튼다 · 쪽 오류 0', t1.aud >= 1 && !t1.er.length, t1);
  ok('주소 없이 — 원문 그대로 끔 · 눌러도 비상 곡 안 틂', t0.aud === 0 && !t0.er.length, t0);
} finally { await br.close(); srv.close(); }
console.log(fail ? `EMG BTN FAIL ${fail}` : 'emg-btn: ok');
process.exit(fail ? 1 : 0);
