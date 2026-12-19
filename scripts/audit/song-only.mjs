#!/usr/bin/env node
/* ★★[SONG_ONLY_1205 2026-12-05 6-0 J-1205-04 · 1-0 16:49 «추천대로»] 당일 콘솔 «곡만 장면» — 지인 사회자 날 입장 큐(songOnly:true · 소리 주소 · 파일 없음)
   ① S.entry A ~ F × 사회자 날 → 입장 GO 에 장면이 열린다(ESD 재생 · 곡이 흐른다) · 목소리 0(마디 0 · 목소리 크기 0 · 목소리 길이 0) · 배경음 −90
      · 나레이션 · 두 분 목소리 요청 0(입장 나레이션 파일 · «undefined.mp3» · 두 분 입장 인사 adminRitualFileGet 없음) · 큐가 넘어간다 · 화면 오류 0
   칩: 곡만 장면 큐의 갈래 칩은 «입장 곡만» 하나(고른 입장 멘트 · 두 분 목소리 · 나레이션 · 당일 직접 칩 없음 · 6-0 17:38)
   ② 안내 목소리 판(songOnly 없음 · 종전 입장)은 그대로 — 입장 나레이션을 받아 마디 · 목소리 크기 · 길이가 있다 · 장면이 열린다 · 화면 오류 0
   ④ 두 분 입장 인사(entryVoice couple) — 사회자 날엔 받지 않고 설정 칸 줄 없음 · 안내 목소리 날은 그대로 받고 줄이 선다
   ③ 사회자 날인데 입장 곡이 없는 날 — 장면 없음 · 나레이션 폴더 요청 0(«undefined.mp3» 없음) · 종전 «녹음 없음» 카드 · 화면 오류 0
   엔진(1-8 사회자 판)이 아직 songOnly 를 안 내면 엔진 흉내로 잰다(사회자 날 입장 큐에 songOnly:true 를 달고 소리 주소 · 파일을 걷는다) ·
   엔진이 이미 songOnly 를 내면 흉내는 비켜서고 실제 엔진으로 잰다(줄 끝에 «실제 엔진» · «흉내» 표시).
   SO_CON=<console.html>(깨 보기) · 시험 곡은 여기서 만든다(합성음) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.SO_CON ? path.resolve(process.env.SO_CON) : '';
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
const J = (o) => JSON.stringify(o);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const hits = [];
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); hits.push(u); const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, BASE = `http://127.0.0.1:${port}`;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
/* 시험 곡 — 150초 · 0~40초 작게 · 40초부터 크게(entry-scene-day 와 같은 꼴) */
function wav(sec, hook) { const sr = 22050, n = sr * sec, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const t = i / sr, a = t >= hook ? 0.45 : 0.05; b.writeInt16LE(Math.round(a * Math.sin(2 * Math.PI * 220 * t) * 32767), 44 + i * 2); }
  return b.toString('base64'); }
const SONG = wav(150, 40), FID = 'SONGID0123456789abcd', EID = 'ENTVOICE0123456789ab';   // EID = 두 분 입장 인사 파일(④)
const MC = '지인 사회자';
const S_OF = (entry, mc) => Object.assign({ course: 'open', entry, entryVoice: 'nar', mu: { src: 'up', name: 'song-day', t: '시험 곡', a: '', dur: 150, hook: 40, typed: null, sid: 'x1', fid: FID } }, mc ? { mc, mcName: '김하늘' } : {});

async function open(S0) {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(({ MC }) => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; window.__soMock = 0;
    /* 엔진 흉내(1-8 #2002 꼴) — 사회자 날 입장 큐 = k:'entry' · slug:'entry-'+S.entry · songOnly:true · act:true · actId 'mc-after' · file '' · src 없음 · 엔진이 이미 songOnly 를 내면 손대지 않는다 */
    let RC; Object.defineProperty(window, 'RitualCue', { configurable: true, get: () => RC, set: (v) => { const b0 = v.build; v.build = function (S) { const r = b0.apply(this, arguments), cs = r.cues || [];
      if (!S || S.mc !== MC || cs.some((c) => c.songOnly === true)) return r;
      cs.forEach((c) => { if (c.k === 'entry' && c.slug === 'entry-' + (S.entry || 'A')) { c.songOnly = true; c.act = true; c.actId = 'mc-after'; c.file = ''; delete c.src; window.__soMock++; } }); return r; }; RC = v; } }); }, { MC });
  const pg = await ctx.newPage(); const errs = [], gets = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/*', (rt) => { const u = rt.request().url(); if (u.startsWith(BASE)) return rt.continue();
    if (/script\.google\.com/.test(u)) { let b = {}; try { b = JSON.parse(rt.request().postData() || '{}'); } catch {}
      const H = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
      if (b.fn === 'adminRitualFiles') return rt.fulfill({ status: 200, headers: H, body: J({ ok: true, sup: {}, files: [{ key: 'mu', id: FID, name: '입장 음악 · song-day.wav' }, { key: 'entry', id: EID, name: '입장 인사 · 스튜디오 · voice.wav' }] }) });
      if (b.fn === 'adminRitualFileGet') { const id = (b.args || [])[1]; gets.push(id); return rt.fulfill({ status: 200, headers: H, body: J({ ok: true, id, mime: 'audio/wav', data: SONG }) }); }
      return rt.fulfill({ status: 200, headers: H, body: J({ ok: true }) }); }
    return rt.fulfill({ status: 200, body: '' }); });
  await pg.goto(`${BASE}/console.html`); await pg.evaluate(() => { localStorage.setItem('me_admin_token', 'T0K'); });
  hits.length = 0;
  await pg.goto(`${BASE}/console.html?day=0&S=${encodeURIComponent(Buffer.from(J(S0)).toString('base64'))}&rf=ME0001`); await pg.waitForTimeout(600);
  return { ctx, pg, errs, gets };
}
const st = (pg) => pg.evaluate(() => window.__esd.s());
const pillsOf = (pg) => pg.evaluate(() => [...document.querySelectorAll('#nTag .pill')].map((x) => ({ c: x.className, t: x.textContent })));
const narHits = (entry) => hits.filter((u) => /\/assets\/audio\/narration\//.test(u) && (/_entry-[A-F]/.test(u) || /undefined/.test(u)));

try {
  for (const entry of ['A', 'B', 'C', 'D', 'E', 'F']) {
    const { ctx, pg, errs, gets } = await open(S_OF(entry, MC));
    await pg.waitForFunction(() => window.__esd.s().st === 'ok', null, { timeout: 30000 }).catch(() => {});
    await pg.click('#go'); await pg.waitForFunction(() => window.__esd.s().v0 && window.__esd.idx().n > 0, null, { timeout: 30000 }).catch(() => {});
    const I = await pg.evaluate(() => window.__esd.idx());
    const mock = await pg.evaluate(() => window.__soMock), tag = mock ? '흉내' : '실제 엔진';
    const A = await st(pg);
    await pg.evaluate((i) => window.__esd.fire(i), I.e); await pg.waitForTimeout(600);
    const B = await st(pg); await pg.waitForTimeout(1500); const B2 = await st(pg);
    const pl = B.pl || {};
    ok(`① ${entry} 사회자 날 · 입장 GO → 장면이 열린다(곡이 흐른다 · 배경음 −90) [${tag}]`, I.e >= 0 && A.v0 && A.vp === 0 && B.run && B.ri === I.e && B.duck === -90 && B2.spos > B.spos && B.ac === 'running', { I, A: { v0: A.v0, vp: A.vp, st: A.st }, run: B.run, ri: B.ri, duck: B.duck, spos: [B.spos, B2.spos] });
    ok(`① ${entry} 목소리 0 — 마디 0 · 목소리 크기 0 · 목소리 길이 0 · 문 열림 = 숨 한 번 뒤`, B.vsn === 0 && B.vg === 0 && pl.V === 0 && Math.abs(pl.th - pl.tv - 0.3) < 0.001, { vsn: B.vsn, vg: B.vg, pl });
    const P = await pillsOf(pg), vk = P.filter((x) => /\bvk\b/.test(x.c) && !/\bmu\b/.test(x.c)).map((x) => x.t);
    ok(`① ${entry} 칩 — 갈래 칩은 «입장 곡만» 하나 · «입장 멘트 · 두 분 목소리 · 나레이션 · 당일 직접» 없음 · 입장 음악 칩은 그대로`, J(vk) === J(['입장 곡만']) && !P.some((x) => /입장 멘트|두 분 목소리|나레이션|당일 직접/.test(x.t)) && P.some((x) => x.t === '입장 음악 · 시험 곡'), P);
    const nh = narHits(entry), own = gets.filter((g) => g !== FID);
    ok(`① ${entry} 나레이션 · 두 분 목소리 요청 0(입장 나레이션 파일 · undefined.mp3 · 두 분 입장 인사)`, nh.length === 0 && own.length === 0, { nh, own });
    await pg.waitForTimeout(Math.ceil((pl.tv + pl.V) * 1000) + 800);
    const C = await st(pg);
    ok(`① ${entry} 큐가 넘어가도 곡은 흐른다 · 화면 오류 0`, C.run && (C.phase === 'live' || C.phase === 'post' || C.cur !== I.e) && errs.length === 0, { phase: C.phase, cur: C.cur, run: C.run, errs });
    await ctx.close();
  }
  /* ② 안내 목소리 판 — 종전 입장 그대로 */
  for (const entry of ['A', 'D']) {
    const { ctx, pg, errs } = await open(S_OF(entry, ''));
    await pg.waitForFunction(() => window.__esd.s().st === 'ok', null, { timeout: 30000 }).catch(() => {});
    await pg.click('#go'); await pg.waitForFunction(() => window.__esd.s().v0 && window.__esd.idx().n > 0, null, { timeout: 30000 }).catch(() => {});
    const I = await pg.evaluate(() => window.__esd.idx()), mock = await pg.evaluate(() => window.__soMock);
    const A = await st(pg);
    await pg.evaluate((i) => window.__esd.fire(i), I.e); await pg.waitForTimeout(600);
    const B = await st(pg), pl = B.pl || {}, nh = narHits(entry), P = await pillsOf(pg);
    ok(`② ${entry} 안내 목소리 판 칩 그대로 — «입장 곡만» 없음 · 고른 입장 멘트 칩 있음 · 입장 음악 칩`, !P.some((x) => x.t === '입장 곡만') && P.some((x) => /^입장 멘트 /.test(x.t)) && P.some((x) => x.t === '입장 음악 · 시험 곡'), P);
    ok(`② ${entry} 안내 목소리 판 — 흉내 0 · 입장 나레이션을 받아(${nh.length}번) 마디 ${B.vsn} · 목소리 크기 · 길이가 있다 · 장면이 열린다 · 오류 0`,
      mock === 0 && A.vp >= 2 && nh.some((u) => new RegExp('_entry-' + entry + '\\.mp3$').test(u)) && B.run && B.ri === I.e && B.vsn >= 1 && B.vg > 0 && pl.V > 1 && pl.tv > 0 && errs.length === 0, { mock, vp: A.vp, nh, vsn: B.vsn, vg: B.vg, pl, errs });
    await ctx.close();
  }
  /* ④ [6-0 17:15 ②] 두 분 입장 인사(entryVoice couple) — 사회자 날엔 받지 않고 설정 칸 줄도 없다 · 안내 목소리 날은 그대로 받고 줄이 선다 */
  for (const mc of [MC, '']) {
    const S0 = Object.assign(S_OF('A', mc), { entryVoice: 'couple', up: { entry: { id: EID } } });
    const { ctx, pg, errs, gets } = await open(S0);
    await pg.waitForFunction(() => window.__esd.s().st === 'ok', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1200);
    const rf = await pg.evaluate(() => { const b = document.querySelector('#rfChk'); return b ? b.textContent : ''; });
    if (mc) { await pg.click('#go'); await pg.waitForFunction(() => window.__esd.s().v0 && window.__esd.idx().n > 0, null, { timeout: 30000 }).catch(() => {});
      const I = await pg.evaluate(() => window.__esd.idx()); await pg.evaluate((i) => window.__esd.fire(i), I.e); await pg.waitForTimeout(500);
      const pills = await pg.evaluate(() => [...document.querySelectorAll('#nTag .pill')].map((x) => x.textContent));
      ok('④ 사회자 날 · 두 분 입장 인사 → 받지 않음(요청 0) · 설정 칸에 «입장 인사» 줄 없음 · 입장 큐에 «두 분 목소리 없음 · 나레이션으로» 칩 없음 · 오류 0', !gets.includes(EID) && !/입장 인사/.test(rf) && I.e >= 0 && !pills.some((t) => /두 분 목소리 없음/.test(t)) && errs.length === 0, { gets, rf: rf.slice(0, 200), pills, errs }); }
    else ok('④ 안내 목소리 날 · 두 분 입장 인사 → 종전대로 받고(요청 1) · 설정 칸에 «입장 인사» 줄', gets.includes(EID) && /입장 인사/.test(rf) && errs.length === 0, { gets, rf: rf.slice(0, 200), errs });
    await ctx.close();
  }
  /* ③ 사회자 날인데 장면이 못 서는 날(입장 곡 없음) — 목소리 없는 큐라 나레이션 폴더를 찾지 않는다(«undefined.mp3» 0) · 종전 «녹음 없음» 카드 · 오류 0 */
  { const S0 = S_OF('A', MC); delete S0.mu;
    const { ctx, pg, errs } = await open(S0);
    await pg.click('#go'); await pg.waitForFunction(() => window.__esd.idx().n > 0, null, { timeout: 30000 }).catch(() => {});
    const I = await pg.evaluate(() => window.__esd.idx());
    await pg.evaluate((i) => window.__esd.fire(i), I.e); await pg.waitForTimeout(1200);
    const B = await st(pg), nh = narHits('A');
    ok('③ 사회자 날 · 입장 곡 없음 → 장면 없음 · 나레이션 요청 0(undefined.mp3 없음) · 그 큐에 머문다 · 오류 0', I.e >= 0 && !B.run && nh.length === 0 && B.cur === I.e && errs.length === 0, { I, run: B.run, cur: B.cur, nh, errs });
    await ctx.close(); }
} catch (e) { console.log('못 쟀다 — ' + (e && e.stack || e)); await br.close(); srv.close(); process.exit(2); }
await br.close(); srv.close();
console.log(fail ? `\n${fail}칸 실패` : '\n모두 통과');
process.exit(fail ? 1 : 0);
