#!/usr/bin/env node
/* ★★[MC_LINE_1205 2026-12-05 6-0 J-1205-03 · 1-0 와 정한 꼴] 당일 콘솔 — 지인 사회자 판 표시 한 줄
   ① 표시 줄: S.mc «지인 사회자» · «지인» · «개인 섭외» → 설정 화면 맨 위(#mcSet) · 진행 화면 머리(#mcRun) «진행: 지인 사회자 · {mcName}»
      (이름이 비면 «진행: 지인 사회자») · 폰 390 · PC 1280 · 진행 줄은 한 줄 · 이름의 줄바꿈 · 제어 글자는 빈칸 하나 · 20자까지
      안내 목소리 판(값 없음 · '없음' · 모르는 값)과 고객 미리 듣기(embed=1)는 두 줄 다 숨고 비어 있다 · 화면 오류 0
   ② 마무리 멘트(287 narr-closing)는 사회자 읽음 · 소리 없음 · 그 뒤 처음 소리 나는 큐 = 324 · 식사 없음 = 317
   ③ 소리 나는 큐 ⊆ 390 · 10분 전 판(guest-w-10m-*) · 264 · 324 · 317
      (6-0 17:19 · 1-0 16:47 최신 꼴 «방송 = 390 · 10분 전(+264 사슬) · 촬영 뒤 324/317» — 15:48 «287 → 바로 324»는 그 뒤에 바뀌었다 · 엔진 #2002 꼴을 따른다)
   ② ③ 은 엔진(1-8 사회자 판)이 들어온 뒤에 잰다 — 엔진이 S.mc 를 아직 모르면(소리 나는 큐가 안내 목소리 판과 같으면) «대기» 한 줄을 찍고 넘어간다.
      엔진이 들어오면 저절로 잰다(따로 켤 것 없음). MC_ENGINE=1 이면 대기 대신 실패로 친다.
   MC_CON=<console.html>(깨 보기) · MC_SHOT=<폴더>(390 · 1280 캡처) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.MC_CON ? path.resolve(process.env.MC_CON) : '';
const SHOT = process.env.MC_SHOT ? path.resolve(process.env.MC_SHOT) : '';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }

const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(404); r.end(); return; }
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const mkS = (x) => { const S = { course: 'open', digital: false }; O.applyExample(S, 'standard'); return Object.assign(S, { meal: true, mealFull: true }, x || {}); };
const enc = (S) => Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64');

const b = await pw.chromium.launch();
async function open(w, h, S, qs = 'mode=console') {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/script\.google(usercontent)?\.com/, (r) => r.abort());
  await p.goto(`${BASE}/console.html?${qs}&S=${encodeURIComponent(enc(S))}`, { waitUntil: 'load' }); await p.waitForTimeout(500);
  return { p, errs };
}
const lines = (p) => p.evaluate(() => { const g = (s) => document.querySelector(s); const one = (e) => ({ t: e ? e.textContent : null, hid: e ? e.hidden : null, h: e ? Math.round(e.getBoundingClientRect().height) : -1, vis: !!(e && e.offsetParent) });
  const r = g('#mcRun'); return { set: one(g('#mcSet')), run: one(r), runOne: r ? (r.scrollHeight <= r.clientHeight + 1) : false, runFit: r && r.offsetParent ? r.scrollWidth <= r.clientWidth + 1 || getComputedStyle(r).textOverflow === 'ellipsis' : true }; });
const start = async (p) => { await p.click('#go'); await p.waitForTimeout(400); };
const NAME = '김하늘';

try {
  /* ── ① 표시 줄 ── */
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const { p, errs } = await open(w, h, mkS({ mc: '지인 사회자', mcName: NAME }));
    const want = '진행: 지인 사회자 · ' + NAME;
    let L = await lines(p);
    ok(`① ${w} 설정 화면 맨 위 «${want}»`, L.set.t === want && !L.set.hid && L.set.vis, L.set);
    ok(`① ${w} 설정 줄이 제목 바로 아래(제목 → 줄 → 안내 글 순서)`, await p.evaluate(() => { const h = document.querySelector('#setup h1'), m = document.querySelector('#mcSet'), l = document.querySelector('#setup .lede');
      return h.nextElementSibling === m && m.nextElementSibling === l && m.getBoundingClientRect().top >= h.getBoundingClientRect().bottom - 1; }));
    if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, `mc_set_${w}.png`) }); }
    await start(p); L = await lines(p);
    ok(`① ${w} 진행 화면 머리 «${want}» · 한 줄`, L.run.t === want && !L.run.hid && L.run.vis && L.run.h > 0 && L.run.h <= 40 && L.runOne, L.run);
    ok(`① ${w} 진행 줄은 머리 줄(.bar) 바로 아래`, await p.evaluate(() => { const r = document.querySelector('#mcRun'), bar = document.querySelector('#run .bar'); return bar.nextElementSibling === r && Math.abs(r.getBoundingClientRect().top - bar.getBoundingClientRect().bottom) <= 1; }));
    if (SHOT) await p.screenshot({ path: path.join(SHOT, `mc_run_${w}.png`) });
    ok(`① ${w} 화면 오류 0`, !errs.length, errs);
    await p.close();
  }
  for (const v of ['지인', '개인 섭외', ' 지인 사회자 ']) {
    const { p, errs } = await open(1280, 800, mkS({ mc: v }));
    const L = await lines(p);
    ok(`① mc «${v}» · 이름 없음 → «진행: 지인 사회자»`, L.set.t === '진행: 지인 사회자' && !L.set.hid && !errs.length, { L: L.set, errs });
    await p.close();
  }
  { const { p } = await open(390, 844, mkS({ mc: '지인 사회자', mcName: '  가나\n다\t라\u0000마바사아자차카타파하가나다라마바사아자  ' }));
    const L = await lines(p); const n = '가나 다 라 마바사아자차카타파하가나다라마바';
    ok('① 이름의 줄바꿈 · 제어 글자는 빈칸 하나 · 앞뒤 빈칸 없음 · 20자까지', L.set.t === '진행: 지인 사회자 · ' + n.slice(0, 20), { got: L.set.t, want: '진행: 지인 사회자 · ' + n.slice(0, 20) });
    await start(p); const R = await lines(p);
    ok('① 390 긴 이름도 진행 줄은 한 줄(말줄임)', R.runOne && R.run.h <= 40, R.run);
    await p.close(); }
  { const { p } = await open(1280, 800, mkS({ mc: '지인 사회자', mcName: '<b>x</b>&amp;' }));
    ok('① 이름은 글자로만(태그로 안 그린다)', await p.evaluate(() => document.querySelector('#mcSet').textContent === '진행: 지인 사회자 · <b>x</b>&amp;' && !document.querySelector('#mcSet b')));
    await p.close(); }
  /* 안내 목소리 판 — 아무것도 바꾸지 않는다 */
  for (const x of [{}, { mc: '없음' }, { mc: '없이 진행' }, { mc: '섭외 요청' }, { mc: 'zzz', mcName: NAME }, { mcName: NAME }]) {
    const { p, errs } = await open(1280, 800, mkS(x));
    let L = await lines(p); const a = !L.set.t && L.set.hid && L.set.h === 0;
    await start(p); L = await lines(p);
    ok(`① 안내 목소리 판 ${JSON.stringify(x)} → 두 줄 다 숨고 비어 있음`, a && !L.run.t && L.run.hid && L.run.h === 0 && !errs.length, { L, errs });
    await p.close();
  }
  /* 고객 미리 듣기 — 진행자 줄이 없다 */
  { const { p, errs } = await open(390, 844, mkS({ mc: '지인 사회자', mcName: NAME }), 'mode=preview&embed=1');
    const L = await lines(p);
    ok('① 고객 미리 듣기(embed=1) → 두 줄 다 숨고 비어 있음', !L.set.t && L.set.hid && !L.run.t && L.run.hid, { L, errs });
    await p.close(); }

  /* ── ② ③ 엔진(1-8) 사회자 판 ── */
  const cuesOf = async (S) => { const { p } = await open(1280, 800, S); const c = await p.evaluate(() => window.__mc.cues()); await p.close(); return c; };
  const sndKey = (cs) => cs.map((c) => (c.snd ? 'S' : '-') + c.no).join(',');
  const SND_OK = new Set(['390', '264', '324', '317']), sndOk = (c) => SND_OK.has(c.no) || /^guest-w-10m-/.test(c.slug);
  let wait = 0;
  for (const [meal, nx] of [[true, '324'], [false, '317']]) {
    const base = { meal, mealFull: meal };
    const mc = await cuesOf(mkS({ ...base, mc: '지인 사회자', mcName: NAME })), nar = await cuesOf(mkS(base));
    if (sndKey(mc) === sndKey(nar)) { wait++; continue; }
    const i = mc.findIndex((c) => c.mr === 'narr-closing' || c.no === '287' || c.slug === 'narr-closing'), nxt = i >= 0 ? mc.slice(i + 1).find((c) => c.snd) : null;
    ok(`② 식사 ${meal ? '있음' : '없음'} · 마무리 멘트(287)는 사회자 읽음 · 소리 없음`, i >= 0 && !mc[i].snd && mc[i].mr === 'narr-closing', mc[i]);
    ok(`② 식사 ${meal ? '있음' : '없음'} · 그 뒤 처음 소리 나는 큐 = ${nx}`, !!nxt && nxt.no === nx, { nxt, near: mc.slice(Math.max(0, i), i + 5) });
    const snd = mc.filter((c) => c.snd), bad = snd.filter((c) => !sndOk(c));
    ok(`③ 식사 ${meal ? '있음' : '없음'} · 소리 나는 큐 ⊆ 390 · 10분 전 판 · 264 · 324 · 317 (${snd.map((c) => c.no).join(' · ')})`, snd.length > 0 && !bad.length, { snd: snd.map((c) => c.no + ' ' + c.slug), bad });
  }
  if (wait) { const m = `② ③ 대기 — 엔진이 아직 사회자 판을 모른다(소리 나는 큐가 안내 목소리 판과 같음 · ${wait}판) · 1-8 엔진이 들어오면 저절로 잰다`; if (process.env.MC_ENGINE === '1') ok(m, false); else console.log('wait ' + m); }
} catch (e) { console.log('못 쟀다 — ' + (e && e.stack || e)); await b.close(); srv.close(); process.exit(2); }
await b.close(); srv.close();
console.log(fail ? `\n${fail}칸 실패` : '\n모두 통과');
process.exit(fail ? 1 : 0);
