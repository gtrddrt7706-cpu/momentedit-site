#!/usr/bin/env node
/* ★[BIG_NAME_1219 C1 콘솔 묶음 ③ · 2-0 #3 / 6-3 #7 / 6-0 2-1] 실행 검사(실제 크롬) — 진행자 큰 단추
   ① 첫 줄 = 나갈 장면 이름(20px · 할 일 글보다 위 · 더 큼) · 할 일(«시작» · «다음» · «내보내기»)은 그 아래 · 남은 시간은 흐르는 막대(progT)가 있을 때만 센다(멈춘 막대의 남은 값 0:00 을 쓰지 않는다)
   ② 파랑(저절로 나가는 자리) = «기다리는 중 · m:ss 뒤 저절로» + «급하면 눌러 지금 내보내기» · 1초마다 줄어든다
   ③ 단추 자리 · 크기 그대로(높이 93px 안팎 · 넓이 = 조작부 폭) · 390 가로 넘침 없음
   ④ 고객 미리 듣기 화면은 옛 꼴 그대로(«다음 순서로»)
   ⑤ [U1MORE_44_1219 6-4 · 6-0] 390 «다음 멘트 · 전체 보기» 누름 칸 44px 이상
   시험 식순만(실제 고객 이름 없음) · BN_CON=<console.html>(깨 보기) · BN_SHOT=<폴더> · 종료 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.BN_CON ? path.resolve(process.env.BN_CON) : '';
const SHOT = process.env.BN_SHOT ? path.resolve(process.env.BN_SHOT) : '';
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 700)}`); if (!c) fail++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const WAV = (() => { const sr = 8000, n = sr * 6, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(WAV); return; }   /* 6초 조용한 소리 — 나레이션이 실제로 흘러 남은 시간 막대가 선다(소리 크기는 재지 않는다) */   /* 소리 파일 없음 — 글 카드로 흐른다(순서 · 상태만 잰다) */
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = { course: 'open', digital: false }; O.applyExample(S0, 'standard'); S0.names = { groom: '시험신랑', bride: '시험신부' };   /* 시험 식순(실제 고객 이름 없음) */
const SQ = (S) => encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64'));
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
async function open(w, qs, o = {}) {
  const mob = w <= 430; const ctx = o.ctx || await br.newContext(mob ? { viewport: { width: w, height: 844 }, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 } : { viewport: { width: w, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.__dlg = 0; p.on('dialog', (d) => { if (d.type() === 'beforeunload') { d.accept().catch(() => {}); return; } p.__dlg++; d.dismiss().catch(() => {}); });   /* 다시 열기(기기 꺼짐 흉내)는 떠나기 물음을 받아 준다 */
  await p.route(/script\.google\.com/, (rt) => rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: JSON.stringify({ result: { ok: true, wedding: '', okMap: {} } }) }).catch(() => {}));
  if (!o.ctx) await ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
  await p.goto(`${BASE}/console.html?${qs}&S=${SQ(o.S || S0)}`, { waitUntil: 'load' }); await p.waitForTimeout(o.wait || 1200);
  return { ctx, p, errs };
}
const shot = async (p, n) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, n + '.png') }).catch(() => {}); };
const E = (p) => p.evaluate(() => { const x = window.__emg2 ? window.__emg2() : null, m = document.querySelector('#mBtn'), h = document.querySelector('#nHint'), xo = document.querySelector('#xo'), r = document.querySelector('#run');
  return Object.assign({}, x, { run: !!r && r.classList.contains('on'), main: m ? m.textContent.replace(/\s+/g, ' ').trim() : '', hint: h && !h.hidden ? h.textContent : '', xoOpen: !!xo && !xo.hidden, sheet: document.querySelector('#sheet').classList.contains('on'), toast: (document.querySelector('#toast') || {}).textContent || '' }); });
const until = async (p, f, n = 40) => { for (let i = 0; i < n; i++) { if (await p.evaluate(f)) return true; await p.waitForTimeout(250); } return false; };
const start = async (p) => { await p.click('#go'); return until(p, () => document.querySelector('#run').classList.contains('on')); };
const go = async (p) => { await p.click('#mBtn'); await p.waitForTimeout(1650); };   /* [DOUBLE_GO] 1.5초 */
const hold = async (p, sel, ms) => { const b = await p.$(sel); const r = await b.boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(200); };

const M = (p) => p.evaluate(() => { const m = document.querySelector('#mBtn'), n = m && m.querySelector('.mn'), v = m && m.querySelector('.mv'), s = m && m.querySelector('small'), B = (e) => e ? e.getBoundingClientRect() : null;
  return { txt: m ? m.textContent.replace(/\s+/g, ' ').trim() : '', cls: m ? m.className : '', nm: n ? n.textContent : '', mv: v ? v.textContent : '', sm: s ? s.textContent : '', nmFs: n ? parseFloat(getComputedStyle(n).fontSize) : 0, mvFs: v ? parseFloat(getComputedStyle(v).fontSize) : 0,
    nmTop: B(n) ? B(n).top : 0, mvTop: B(v) ? B(v).top : 0, h: B(m) ? Math.round(B(m).height) : 0, ovf: !!m && m.scrollHeight > m.clientHeight + 1, mo: (() => { const e = document.querySelector('#u1More'); if (!e || e.hidden || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })(), w: B(m) ? Math.round(B(m).width) : 0, docW: document.documentElement.scrollWidth, vw: innerWidth }; });
try {
  for (const w of [390, 1280]) {
    const c = await open(w, 'mode=console&rf=TE1&rpk=0&day=0');
    let m;
    ok(`① ${w} 진행 화면 열림`, await start(c.p));
    m = await M(c.p);
    ok(`① ${w} 진행 화면 — 이름 20px · 할 일보다 위 · 할 일 글은 더 작다`, m.nm && m.nmFs === 20 && m.mvFs < m.nmFs && m.nmTop < m.mvTop && /^(다음|시작|내보내기|기다리는 중)/.test(m.txt), m);
    if (w === 390) { let mo = null; for (let i = 0; i < 6 && !mo; i++) { const q = await M(c.p); mo = q.mo; if (!mo) { await c.p.click('#mBtn'); await c.p.waitForTimeout(1650); } }
      ok('⑤ 390 «다음 멘트 · 전체 보기» 누름 칸 44px 이상(종전 71×23 · [U1MORE_44_1219])', !!mo && mo.h >= 44 && mo.w >= 44, mo);
      if (mo) { await c.p.click('#u1More'); await c.p.waitForTimeout(200); const q = await M(c.p); ok('⑤ 390 «전체 보기» 누르면 «접기» · 그 칸도 44px', !!q.mo && q.mo.h >= 44, q.mo);
        if (SHOT) await c.p.screenshot({ path: path.join(SHOT, 'u1more_open_390.png') }); await c.p.click('#u1More'); await c.p.waitForTimeout(200); } }
    ok(`③ ${w} 큰 단추 높이 = 종전 그대로(폰 96 · PC 104) · 가로 넘침 없음`, m.h === (w >= 900 ? 104 : 96) && m.docW <= m.vw, m);
    if (w === 390 && SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await c.p.screenshot({ path: path.join(SHOT, 'big_390.png') }); }
    /* ② 파랑 자리 찾기 — GO 를 눌러 가며 «기다리는 중» 이 뜰 때까지(소리 파일 없음 → 글 카드 · 남은 시간 막대로 흐른다) */
    let wt = null;
    let any = null;
    for (let i = 0; i < 40 && !wt; i++) { for (let k = 0; k < 7 && !wt; k++) { m = await M(c.p); if (/wait/.test(m.cls) && /기다리는 중/.test(m.mv)) { any = any || m; if (/\d+:\d\d 뒤/.test(m.mv)) wt = m; } if (!wt) await c.p.waitForTimeout(250); } if (!wt) await c.p.click('#mBtn'); }
    wt = wt || any;
    ok(`③ ${w} 파랑(세 줄)도 같은 높이 · 글이 단추 밖으로 안 넘침`, !!wt && wt.h === (w >= 900 ? 104 : 96) && wt.ovf === false, wt);
    ok(`② ${w} 파랑 자리 — «기다리는 중 · m:ss 뒤 저절로»(또는 «이 순서가 끝나면 저절로») + «급하면 눌러 지금 내보내기» · 이름 첫 줄`, !!wt && /^기다리는 중 · (\d+:\d\d 뒤 저절로|이 순서가 끝나면 저절로|\d\d:\d\d에 저절로)$/.test(wt.mv) && wt.sm === '급하면 눌러 지금 내보내기' && wt.nm && wt.nmTop < wt.mvTop && !/지금 바로/.test(wt.txt), wt);
    ok(`② ${w} 흐르는 순서 뒤 파랑 — 남은 시간 «m:ss 뒤 저절로»가 보인다`, !!wt && /\d+:\d\d 뒤/.test(wt.mv), wt);
    if (wt && /\d+:\d\d 뒤/.test(wt.mv)) { await c.p.waitForTimeout(2200); const m2 = await M(c.p); const sec = (x) => { const r = /(\d+):(\d\d) 뒤/.exec(x); return r ? +r[1] * 60 + +r[2] : -1; };
      ok(`② ${w} 남은 시간이 1초마다 줄어든다`, !/wait/.test(m2.cls) || (sec(m2.mv) >= 0 && sec(m2.mv) < sec(wt.mv)), { a: wt.mv, b: m2.mv }); }
    if (w === 390 && SHOT && wt) await c.p.screenshot({ path: path.join(SHOT, 'big_wait_390.png') });
    ok(`${w} 화면 오류 0`, !c.errs.length, c.errs.slice(0, 3));
    await c.ctx.close();
  }
  /* ④ 고객 미리 듣기 */
  const g = await open(390, 'mode=preview&embed=1'); const gm = await M(g.p);
  ok('④ 고객 화면 — 이름 첫 줄 꼴을 쓰지 않는다', !/\bnm\b/.test(gm.cls) && !gm.nm, gm); await g.ctx.close();
} catch (e) { ok('실행 ' + e.message, false); }
await br.close(); srv.close();
console.log(fail ? `빨강 ${fail}` : '모두 초록'); process.exit(fail ? 1 : 0);
