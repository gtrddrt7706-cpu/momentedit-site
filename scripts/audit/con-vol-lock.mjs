#!/usr/bin/env node
/* ★[VOL_LOCK_1219 C2 콘솔 묶음 ③ · 6-3 #3 / 2-0 #5 / 0-D S8] 실행 검사(실제 크롬) — 음악 밀대
   ① 진행 화면에선 닫혀 있다(밀대 안 보임 · «음악 크기» 한 줄 단추 44px 이상)
   ② 누르면 펼침(큰 단추 y 0px 이동 · 덮지 않음 [VOL_NO_SHIFT_1219]) · dB 눈금(−12 · −6 · 0 dB) · «기본» 금빛 눈금 · 단추 글은 dB(«기본 · −3 dB»)
   ③ 밀대를 옮기면 dB 로 읽힘(50 → −6 dB) · 새로 고침 → 다시 시작해도 그 값 그대로(이 기기 12시간)
   ④ 8초 손대지 않으면 닫힌다
   ⑤ «기본으로» → 프로필 자리로 · 저장 지움
   ⑥ 고객 미리 듣기에는 없다
   ⑦ [VOL_NOT_DEF_1219 · VOL_DAY_1219] 당일 첫 화면 «음악 크기가 기본이 아니에요» 있으면 좋음 줄 · «기본으로» · 다른 날 값은 버림
   시험 식순만 · VL_CON=<console.html>(깨 보기) · VL_SHOT=<폴더> · 종료 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.VL_CON ? path.resolve(process.env.VL_CON) : '';
const SHOT = process.env.VL_SHOT ? path.resolve(process.env.VL_SHOT) : '';
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 700)}`); if (!c) fail++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(404); r.end(); return; }   /* 소리 파일 없음 — 글 카드로 흐른다(순서 · 상태만 잰다) */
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

const V = (p) => p.evaluate(() => { const t = document.querySelector('#volTg'), b = document.querySelector('#volBox'), v = document.querySelector('#vol'), B = (e) => e && e.offsetParent ? e.getBoundingClientRect() : null;
  const mb = document.querySelector('#mBtn').getBoundingClientRect(), bx = b && !b.hidden ? b.getBoundingClientRect() : null;
  return { mainY: Math.round(mb.top), mainH: Math.round(mb.height), cover: !!bx && bx.top < mb.bottom && bx.bottom > mb.top && bx.left < mb.right && bx.right > mb.left, tg: B(t) ? Math.round(B(t).height) : 0, open: !!b && !b.hidden, volVis: !!B(v), v: v ? +v.value : -1, lab: (document.querySelector('#volV') || {}).textContent || '', ticks: [...document.querySelectorAll('.vtk span')].filter((x) => !x.hidden).map((x) => x.textContent), exp: t ? t.getAttribute('aria-expanded') : '',
    ls: Object.keys(localStorage).filter((k) => /^me_con_vol_/.test(k)).map((k) => k + '=' + localStorage.getItem(k)).join(','), docW: document.documentElement.scrollWidth, vw: innerWidth }; });
const setV = (p, n) => p.evaluate((n) => { const v = document.querySelector('#vol'); v.value = String(n); v.dispatchEvent(new Event('input', { bubbles: true })); }, n);
try {
  const c = await open(390, 'mode=console&rf=TV1&rpk=0&day=0'); ok('시작 → 진행 화면', await start(c.p));
  let s = await V(c.p);
  ok('① 닫힘 — 밀대 안 보임 · «음악 크기» 단추 44px 이상 · 글 «기본 · −n dB»', !s.open && !s.volVis && s.tg >= 44 && /^기본 · (−\d+|0) dB$/.test(s.lab) && s.exp === 'false', s);
  const y0 = s.mainY; await c.p.click('#volTg'); await c.p.waitForTimeout(150); s = await V(c.p);
  ok('② 펼쳐도 큰 단추 자리 그대로(y 0px 이동 · 높이 그대로) · 펼친 판이 큰 단추를 덮지 않음 [VOL_NO_SHIFT_1219]', s.mainY === y0 && !s.cover, { y0, s });
  ok('② 펼침 — 밀대 보임 · dB 눈금 −12 · −6 · 0 dB · aria-expanded', s.open && s.volVis && ['−12', '−6', '0 dB'].every((x) => s.ticks.includes(x)) && s.exp === 'true' && s.docW <= s.vw, s);
  if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await c.p.screenshot({ path: path.join(SHOT, 'vol_390.png') }); }
  await setV(c.p, 50); s = await V(c.p);
  ok('③ 50 으로 → «−6 dB» · 이 기기에 저장', s.v === 50 && s.lab === '−6 dB' && /me_con_vol_TV1=.*"v":50/.test(s.ls), s);
  await c.p.waitForTimeout(8400); s = await V(c.p); ok('④ 8초 손대지 않으면 닫힌다', !s.open && !s.volVis && s.v === 50, s);
  await c.p.reload({ waitUntil: 'load' }); await c.p.waitForTimeout(1200); ok('③ 새로 고침 → 다시 시작', await start(c.p)); s = await V(c.p);
  ok('③ 새로 고침 · 다시 시작해도 50 그대로(종전 70 으로 돌아감)', s.v === 50 && s.lab === '−6 dB', s);
  await c.p.click('#volTg'); await c.p.waitForTimeout(150); await c.p.click('#volDef'); await c.p.waitForTimeout(150); s = await V(c.p);
  ok('⑤ «기본으로» → 프로필 자리 · 저장 지움 · 글 «기본 · …»', s.v !== 50 && /^기본 · /.test(s.lab) && !s.ls, s);
  ok('화면 오류 0', !c.errs.length, c.errs.slice(0, 3)); await c.ctx.close();
  { const d = await open(1280, 'mode=console&rf=TV2&rpk=0&day=0'); await start(d.p); const a0 = await V(d.p); await d.p.click('#volTg'); await d.p.waitForTimeout(150); const a1 = await V(d.p);
    ok('② 1280 펼쳐도 큰 단추 y 0px 이동 · 덮지 않음 · 가로 넘침 없음', a1.open && a1.mainY === a0.mainY && !a1.cover && a1.docW <= a1.vw, { a0: a0.mainY, a1 });
    if (SHOT) await d.p.screenshot({ path: path.join(SHOT, 'vol_1280.png') }); await d.ctx.close(); }
  /* ⑦ [VOL_NOT_DEF_1219 · VOL_DAY_1219] 당일 첫 화면 «있으면 좋음» — 기본이 아니면 한 줄 + «기본으로» · 다른 날 저장 값은 버린다 */
  { const DL = (p) => p.evaluate(() => { const d = document.querySelector('#day'); const L = d ? [...d.querySelectorAll('.dln')].filter((x) => x.offsetParent).map((x) => ({ t: x.textContent.replace(/\s+/g, ' ').trim(), st: x.getAttribute('data-st'), kh: Math.round(x.querySelector('.k').getBoundingClientRect().height) })) : []; const gb = document.querySelector('#dayGo');
      return { on: !!d && !d.hidden && getComputedStyle(d).display !== 'none' && d.getBoundingClientRect().height > 0, L, go: !!gb && !gb.disabled, ls: Object.keys(localStorage).filter((k) => /^me_con_vol_/.test(k)).length }; });
    const seed = async (ctx, dd) => { await ctx.addInitScript((dd) => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; if (sessionStorage.getItem('__vlseed')) return; sessionStorage.setItem('__vlseed', '1'); const n = new Date(), y = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2); localStorage.setItem('me_con_vol_TV3', JSON.stringify({ v: 50, at: Date.now(), d: dd || y })); }, dd); };
    const x1 = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 }); await seed(x1, '');
    const d1 = await open(390, 'mode=console&rf=TV3&rpk=0', { ctx: x1, wait: 2000 }); let q = await DL(d1.p); const row = q.L.find((r) => /음악 크기가 기본이 아니에요/.test(r.t));
    ok('⑦ 첫 화면 — «음악 크기가 기본이 아니에요 · −6 dB» 있으면 좋음(!) · 390 글 두 줄 안 · «기본으로» 단추 · «시작» 안 막음', q.on && !!row && /아니에요−6 dB기본으로$/.test(row.t) && row.kh <= 46 && row.st === 'soso' && /기본으로/.test(row.t) && q.go, q);
    await shot(d1.p, 'day_vol_390');
    for (const b of await d1.p.$$('#day .dln button')) { if (/기본으로/.test(await b.textContent())) { await b.click(); break; } } await d1.p.waitForTimeout(900); q = await DL(d1.p);
    ok('⑦ «기본으로» → 줄 사라짐 · 저장 지움', !q.L.some((r) => /음악 크기가 기본이 아니에요/.test(r.t)) && q.ls === 0 && q.on, q);
    ok('⑦ 화면 오류 0', !d1.errs.length, d1.errs.slice(0, 3)); await x1.close();
    const x2 = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); await seed(x2, '2000-01-01');
    const d2 = await open(390, 'mode=console&rf=TV3&rpk=0', { ctx: x2, wait: 2000 }); q = await DL(d2.p);
    ok('⑦ 다른 날 저장 값은 버림 — 첫 화면 줄 없음 [VOL_DAY_1219]', q.on && !q.L.some((r) => /음악 크기가 기본이 아니에요/.test(r.t)), q);
    await d2.p.click('#dayGo').catch(() => {}); await until(d2.p, () => document.querySelector('#run').classList.contains('on')); s = await V(d2.p);
    ok('⑦ 다른 날 값 → 시작해도 밀대는 기본 자리', /^기본 · /.test(s.lab), s); await x2.close(); }
  const g = await open(390, 'mode=preview&embed=1'); s = await V(g.p); ok('⑥ 고객 미리 듣기 — 음악 크기 단추 없음', !s.tg && !s.volVis, s); await g.ctx.close();
} catch (e) { ok('실행 ' + e.message, false); }
await br.close(); srv.close();
console.log(fail ? `빨강 ${fail}` : '모두 초록'); process.exit(fail ? 1 : 0);
