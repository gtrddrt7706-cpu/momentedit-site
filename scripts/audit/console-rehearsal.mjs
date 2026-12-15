#!/usr/bin/env node
/* ★[CON_REHEARSAL_1215 CEO 12/14 22:30 «대표님 전에 우리가 먼저 시뮬레이션»] 당일 콘솔 처음 ~ 끝 — 가짜 부부(예시 넷) · GO 를 순서대로 눌러 끝까지 간다.
   잰다: 쪽 오류 · 나레이션 파일 404 · 큐마다 멘트 밑 음악 목표(duckWant) · 마지막까지 갔나 · 비상 곡 시험 모드(?emgTest=1)로 띄움(단추 자체는 emg-btn 이 잰다)
   나레이션 소리는 길이만 줄인 가짜(0.4초 · 파일이 실제로 있는지는 본다) · 장면 곡은 파일을 넣지 않은 판(현장은 이벤트 팩 · 6-4)
   쓰기: node scripts/audit/console-rehearsal.mjs [--out 결과.json]   종료 0 = 통과 · 1 = 실패 · 2 = 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const OUT = (() => { const i = process.argv.indexOf('--out'); return i > -1 ? process.argv[i + 1] : ''; })();
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500)}`); if (!c) fail++; };
function wav(sec, sr = 16000) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * 300 * i / sr)), 44 + i * 2); return b; }
const SHORT = wav(0.4), miss = new Set();
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u);
  if (/^\/assets\/audio\/narration\/.+\.mp3$/.test(u)) { if (!fs.existsSync(p)) { miss.add(u); r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(SHORT); return; }
  fs.readFile(p, (e, b) => { if (e) { if (/^\/assets\//.test(u)) miss.add(u); r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), report = {};
try {
  for (const ex of ['standard', 'record', 'family', 'brief']) {
    const S0 = O.applyExample({ course: 'open' }, ex); S0.course = 'open';
    const pg = await br.newPage({ viewport: { width: 1280, height: 900 } }), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('dialog', (d) => d.accept().catch(() => {}));
    await pg.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
    await pg.route('**/*', (rt) => (rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: '{"ok":true}' })));
    await pg.goto(`http://127.0.0.1:${port}/console.html?emgTest=1&S=${encodeURIComponent(Buffer.from(JSON.stringify(S0)).toString('base64'))}`); await wait(1200);
    const steps = [], seen = new Set(); let last = -2, stuck = 0;
    await pg.evaluate(() => { const g = document.getElementById('go'); if (g) g.click(); }); await wait(500);
    for (let n = 0; n < 400; n++) {
      const st = await pg.evaluate(() => window.__bgmSt());
      if (st.cur !== last) { steps.push({ i: st.cur, slug: st.slug, phase: st.phase, want: st.want, main: (st.main || '').trim().slice(0, 30) }); seen.add(st.cur); last = st.cur; stuck = 0; } else stuck++;
      if (st.phase === 'end' || stuck > 25) break;
      await pg.evaluate(() => { window.__bgmGo.tap(); }); await wait(st.phase === 'clip' ? 500 : 160);
    }
    const end = await pg.evaluate(() => window.__bgmSt()), cues = await pg.evaluate(() => window.__bgmR ? window.__bgmR() : []);
    const trib = steps.filter((s) => /^tribute-(call|hug)/.test(s.slug || ''));
    report[ex] = { cues: cues.length, cueList: cues, reached: seen.size, end: end.phase, errs: errs.slice(0, 5), steps };
    ok(`${ex} — 처음 ~ 끝까지 GO 로 감(큐 ${cues.length} · 지나간 큐 ${seen.size} · 마지막 상태 ${end.phase})`, end.phase === 'end' && seen.size >= cues.length, { end: end.phase, seen: seen.size, cues: cues.length, lastSlug: end.slug });
    ok(`${ex} — 쪽 오류 0`, errs.length === 0, errs.slice(0, 3));
    ok(`${ex} — 부모님 인사 구호 · 포옹 청하기 큐 값 −14.5(TRIB_SAY_145_1214)`, cues.some((c) => /^tribute-call/.test(c.slug || '')) && cues.filter((c) => /^tribute-(call|hug)/.test(c.slug || '')).every((c) => c.duck === -14.5), cues.filter((c) => /^tribute-/.test(c.slug || '')).map((c) => [c.slug, c.duck]));
    await pg.close();
  }
} finally { await br.close(); srv.close(); }
ok('나레이션 · 자산 404 0', miss.size === 0, [...miss].slice(0, 10));
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ miss: [...miss], report }, null, 1));
console.log(fail ? `CON REHEARSAL FAIL ${fail}` : 'console-rehearsal: ok');
process.exit(fail ? 1 : 0);
