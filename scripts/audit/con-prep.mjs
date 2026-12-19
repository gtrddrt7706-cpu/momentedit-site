#!/usr/bin/env node
/* ★★[CON_REMAIN_1205 · CON_FADE_BTN_1205 · CON_PRECHECK_1205 2026-12-05 6-0 · 2-0 18:27 화면 정함] 당일 콘솔 현장 준비 셋
   ③ 남은 시간 — 진행 막대 아래 시간 줄 양끝: 왼쪽 «지난 0:42» · 오른쪽 «남은 1:18»(같은 크기 · 굵기 600 · 숫자 폭 고정) · 30초 이하면 남은 시간만 인장색(--seal)
      · 사람 순서(GO 를 기다리는 사람 구간)는 «사람 순서 · 약 N분»(어림 없으면 비움) · 고객 미리 듣기는 종전 전체 길이 그대로
   ④ 서서히 줄이기 — .sub3 순서 «서서히 줄이기 · 음악만 멈춤 · 재생 안 됨»([BACK_HOLD_1219] 뒤로는 아래 줄) · 폰 · PC 한 줄 셋(칸 높이 56 · 사이 8)
      · 3초 동안 음악 마스터만 최저로 · 단추 안 채움 막대 · 끝나면 «음악만 멈춤» 켜짐(aria-pressed) · 한 번 더 누르면 음악이 돌아온다
      · 줄이는 중 «음악만 멈춤» = 바로 멈춤 · 말(나레이션)은 줄이지 않는다(나레이션 재생기는 마스터 밖 · 흐름이 끊기지 않는다)
   ⑨ 예식 전 점검 — 스위치 ?pck=1 · 현장 판에서만(미리 듣기 · 손님 판 · 스위치 꺼짐 = 종전대로 바로 진행 화면)
      · 줄 셋(높이 64 이상 · ✔ … ! ) · «점검 끝 · 진행 화면으로»는 보이는 줄이 다 ✔ 일 때만 켜짐(56px) · «점검 건너뛰기(기록 남음)» · 단추 48px 이상 · 글 15px 이상
      · 소리 받기 못 받음 → «n개 못 받음» + [다시 받기] · 스피커 안 들려요 → «볼륨 · 선 연결 확인» · 예식 팩 스위치 꺼짐 → 줄 숨김
   시험 식순만(실제 고객 이름 없음) · CP_CON=<console.html>(깨 보기) · CP_SHOT=<폴더>(390 · 1280 실렌더) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.CP_CON ? path.resolve(process.env.CP_CON) : '';
const SLOW = +process.env.CP_SLOW || 0;
const SHOT = process.env.CP_SHOT ? path.resolve(process.env.CP_SHOT) : '';
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
/* 나레이션 대신 40초 소리(남은 시간이 30초 위에서 시작해 아래로 내려온다) */
function wav(sec, sr = 8000) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(3000 * Math.sin(2 * Math.PI * 330 * i / sr)), 44 + i * 2); return b; }
const LONG = wav(40), SHORT = wav(0.6); let AUD = LONG;   // 사람 순서 검사는 짧은 소리로(사람 구간까지 빨리 간다)
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { const A = AUD; setTimeout(() => { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(A); }, SLOW); return; }   /* CP_SLOW=<ms> 느린 실행기 흉내(소리 늦게 옴 · [CON_PREP_CI_WAIT_1213] 깨 보기) */
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = { course: 'open', digital: false }; O.applyExample(S0, 'standard');   /* 시험 식순(정석 코스 예시 · 실제 고객 이름 없음) */
const SQ = (S) => encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64'));
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
async function open(w, qs, S = S0) {
  const mob = w <= 430; const ctx = await br.newContext(mob ? { viewport: { width: w, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1 } : { viewport: { width: w, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/script\.google\.com/, (rt) => rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: '{"result":{"ok":true}}' }));
  if (!/(^|&)(rpk|embed)=/.test(qs)) qs += '&rpk=0';   // 6-4 예식 팩 기본 켜짐(?rpk=0 끔)과 무관하게 · 팩 줄 시험은 rpk=1 로 따로
  await p.goto(`${BASE}/console.html?${qs}&S=${SQ(S)}`, { waitUntil: 'load' }); await p.waitForTimeout(500);
  return { ctx, p, errs };
}
const shot = async (p, n) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, n + '.png') }).catch(() => {}); };
/* 지금 큐까지 GO — 소리 나는 큐(나레이션)를 만날 때까지 */
/* ★[CON_PREP_CI_WAIT_1213 야간 bgm-sound (i) 12/13 06:58 빨강 · 같은 a5ed98e 가 12/12 23:07 초록] 느린 실행기에서 소리 길이(40초)를 늦게 알면 그사이 시간 줄은 큐 어림(«남은 0:04»)을 보이고,
   1.2초 만에 «다음»을 눌러 엉뚱한 큐로 넘어갔다 → 한 번 누를 때마다 최대 8초 «40초 소리가 흐르는 중»을 기다린 뒤에만 다음으로 */
async function toNarr(p, max = 12) { for (let i = 0; i < max; i++) {
    for (let k = 0; k < 32; k++) { const s = await p.evaluate(() => { const a = document.querySelector('#aNarr'); return { t: document.querySelector('#nTo').textContent, pl: !a.paused, d: a.duration || 0, ct: a.currentTime || 0 }; });
      if (s.pl && s.d > 30 && s.ct < 12 && /^남은 0:[3-4]\d$/.test(s.t)) return true; if (/^사람 순서/.test(s.t) || (s.pl && s.d > 0 && s.d < 30) || (s.pl && s.d > 30 && s.ct >= 12)) break; await p.waitForTimeout(250); }
    await p.click('#mBtn').catch(() => {}); await p.waitForTimeout(600); } return false; }
const tmSt = (p) => p.evaluate(() => { const a = document.querySelector('#nEl'), b = document.querySelector('#nTo'), L = document.querySelector('.tmL'), ca = getComputedStyle(a), cb = getComputedStyle(b);
  return { el: a.textContent, to: b.textContent, low: b.classList.contains('low'), fsA: ca.fontSize, fsB: cb.fontSize, fw: cb.fontWeight, num: cb.fontVariantNumeric, col: cb.color, dot: getComputedStyle(b, '::before').backgroundColor, dotW: getComputedStyle(b, '::before').width, bar: getComputedStyle(document.querySelector('#nProg i')).backgroundColor, lab: L ? L.textContent.trim() : '', labOn: L ? getComputedStyle(L).display !== 'none' : false,
    seal: getComputedStyle(document.documentElement).getPropertyValue('--seal').trim(), ph: (window.__esd && window.__esd.s) ? '' : '' }; });
const rgb = (hex) => { const h = hex.replace('#', ''); return `rgb(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)})`; };

try {
  /* ── ③ 남은 시간 [CON_REMAIN_1205] ── */
  {
    const c = await open(1280, 'mode=console&nx=0');
    await c.p.click('#go'); await c.p.waitForTimeout(500);
    const got = await toNarr(c.p);
    const s1 = await tmSt(c.p);
    ok('③ 소리 나는 큐 — 오른쪽 «남은 m:ss» · 왼쪽 «지난» + 시간 · 같은 크기 · 굵기 600 · 숫자 폭 고정 · 30초 넘게 남으면 인장색 아님', got && /^남은 0:[34]\d$/.test(s1.to) && s1.lab === '지난' && s1.labOn && /^\d+:\d\d$/.test(s1.el) && s1.fsA === s1.fsB && +s1.fw >= 600 && /tabular-nums/.test(s1.num) && !s1.low && s1.col !== rgb(s1.seal), s1);
    await shot(c.p, 'remain_1280');
    let s2 = s1; for (let i = 0; i < 30 && !s2.low; i++) { await c.p.waitForTimeout(500); s2 = await tmSt(c.p); }
    const n2 = +(s2.to.match(/0:(\d\d)/) || [])[1];
    ok('③ 30초 이하 — 글은 밝은색 그대로(인장색 아님 · 대비 4.5:1) · 숫자 앞 점 6px 과 막대 채움만 인장색(2-0 12/12)', s2.low && n2 <= 30 && s2.col !== rgb(s2.seal) && s2.col === s1.col && s2.dot === rgb(s2.seal) && s2.dotW === '6px' && s2.bar === rgb(s2.seal) && s1.bar !== rgb(s1.seal) && +s2.fw >= 600, s2);
    await shot(c.p, 'remain_low_1280');
    /* PC 알림 자리 — «방금 눌렀어요»가 음악 줄 «음악» 글자를 덮던 것(2-0 12/12) → «다음» 단추 위 가운데 */
    await c.p.evaluate(() => { const g = document.querySelector('#mBtn'); g.click(); g.click(); }); await c.p.waitForTimeout(350);
    const ts = await c.p.evaluate(() => { const t = document.querySelector('#toast').getBoundingClientRect(), g = document.querySelector('#mBtn').getBoundingClientRect(); return { on: document.querySelector('#toast').classList.contains('on'), txt: document.querySelector('#toast').textContent, t: [t.left, t.top, t.right, t.bottom].map(Math.round), g: [g.left, g.top, g.right, g.bottom].map(Math.round) }; });
    ok('③ 1280 알림 — «다음» 단추 바로 위 · 단추 폭 안 가운데(오른쪽 음악 줄과 안 겹침)', ts.on && /방금 눌렀어요/.test(ts.txt) && ts.t[3] <= ts.g[1] && ts.t[3] >= ts.g[1] - 30 && ts.t[0] >= ts.g[0] && ts.t[2] <= ts.g[2] && Math.abs((ts.t[0] + ts.t[2]) / 2 - (ts.g[0] + ts.g[2]) / 2) <= 2, ts);
    await shot(c.p, 'toast_1280');
    ok('③ 화면 오류 0', !c.errs.length, c.errs.slice(0, 3));
    await c.ctx.close();
    /* 사람 순서 — GO 를 기다리는 사람 구간(짧은 소리 · 시험 식순 첫 사람 구간 = 개식 뒤 8초 · 식전 영상 180초) */
    AUD = SHORT; const h = await open(1280, 'mode=console&nx=0'); await h.p.click('#go'); await h.p.waitForTimeout(400);
    const seen = []; for (let i = 0; i < 40 && !(seen.some((x) => /초$/.test(x.to)) && seen.some((x) => /분$/.test(x.to))); i++) { await h.p.click('#mBtn').catch(() => {}); await h.p.waitForTimeout(1500 + SLOW);
      const x = await h.p.evaluate(() => ({ to: document.querySelector('#nTo').textContent, low: document.querySelector('#nTo').classList.contains('low'), nm: document.querySelector('#nName').textContent }));
      if (/^사람 순서/.test(x.to) && !seen.some((y) => y.to === x.to)) seen.push(x); }
    ok('③ 사람 순서 — «사람 순서 · 약 N초 / 약 N분»(1분 아래는 10초 단위) · 인장색 아님 · 막대가 저절로 넘기지 않는 구간만', seen.length >= 2 && seen.every((x) => /^사람 순서 · 약 (\d+초|\d+분)$/.test(x.to) && !x.low) && seen.some((x) => /초$/.test(x.to)) && seen.some((x) => /분$/.test(x.to)), seen);
    await shot(h.p, 'remain_live_1280');
    ok('③ 사람 순서 화면 오류 0', !h.errs.length, h.errs.slice(0, 3)); await h.ctx.close(); AUD = LONG;
    const g = await open(390, 'embed=1&mode=preview');
    const gs = await g.p.evaluate(() => ({ lab: getComputedStyle(document.querySelector('.tmL')).display, to: document.querySelector('#nTo').textContent }));
    ok('③ 고객 미리 듣기 — «지난» 이름표 숨김 · 오른쪽은 종전 전체 길이(«남은» 없음)', gs.lab === 'none' && !/남은|사람 순서/.test(gs.to), gs);
    await g.ctx.close();
  }
  /* ── ④ 서서히 줄이기 [CON_FADE_BTN_1205] ── */
  for (const W of [390, 1280]) {
    const c = await open(W, 'mode=console&nx=0');
    await c.p.click('#go'); await c.p.waitForTimeout(500);
    const gotN = await toNarr(c.p); ok(`④ ${W} 준비 — 40초 소리가 흐르는 큐까지 왔다(느린 실행기 기다림 [CON_PREP_CI_WAIT_1213])`, gotN);
    const lay = await c.p.evaluate(() => [...document.querySelectorAll('.sub3 button')].map((b) => { const r = b.getBoundingClientRect(); return { id: b.id, t: b.firstChild.textContent.trim(), s: (b.querySelector('small') || {}).textContent || '', x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; }));
    const ord = lay.map((b) => b.t).join(' · ');
    ok(`④ ${W} 순서 «서서히 줄이기 · 음악만 멈춤 · 재생 안 됨»([BACK_HOLD_1219] 뒤로는 아래 작은 길게 누르기 줄) · 첫 단추 아랫줄 «3초 · 음악만»`, ord === '서서히 줄이기 · 음악만 멈춤 · 재생 안 됨' && lay[0].s === '3초 · 음악만', lay);
    if (W === 390) ok('④ 390 한 줄 셋([BACK_HOLD_1219]) — 같은 줄 · 칸 높이 56 이상 · 같은 높이 · 사이 8', lay.length === 3 && lay.every((b) => b.y === lay[0].y && b.h >= 56 && b.h === lay[0].h) && lay[1].x - (lay[0].x + lay[0].w) === 8 && lay[2].x - (lay[1].x + lay[1].w) === 8, lay);
    else ok('④ 1280 한 줄 셋([BACK_HOLD_1219]) — 같은 줄 · 같은 높이 · 48 이상', lay.length === 3 && lay.every((b) => b.y === lay[0].y && b.h === lay[0].h && b.h >= 48), lay);
    const g0 = await c.p.evaluate(() => ({ m: window.__smr().master, nt: document.querySelector('#aNarr').currentTime, np: document.querySelector('#aNarr').paused, v: document.querySelector('#aNarr').volume }));
    if (W === 390) await c.p.tap('#bFade'); else await c.p.click('#bFade');
    await c.p.waitForTimeout(1500);
    const g1 = await c.p.evaluate(() => { const b = document.querySelector('#bFade'), a = document.querySelector('#aNarr'); return { m: window.__smr().master, fade: getComputedStyle(b).getPropertyValue('--fade').trim(), aft: getComputedStyle(b, '::after').width, mute: document.querySelector('#bMute').getAttribute('aria-pressed'), nt: a.currentTime, np: a.paused, v: a.volume }; });
    await shot(c.p, `fade_${W}`);
    ok(`④ ${W} 줄이는 중 — 음악 마스터가 내려가는 중 · 단추 안 채움 막대(20 ~ 80%) · 아직 «음악만 멈춤» 꺼짐`, g1.m < g0.m * 0.8 && g1.m > 0.001 && /^(\d+)%$/.test(g1.fade) && +g1.fade.replace('%', '') >= 20 && +g1.fade.replace('%', '') <= 80 && parseFloat(g1.aft) > 0 && g1.mute === 'false', { g0, g1 });
    ok(`④ ${W} 말은 줄이지 않는다 — 나레이션 재생기 크기 그대로 · 멈추지 않고 흐른다`, g1.v === g0.v && !g1.np && g1.nt > g0.nt, { g0, g1 });
    await c.p.waitForTimeout(2200);
    const g2 = await c.p.evaluate(() => { const b = document.querySelector('#bMute'); return { m: window.__smr().master, ap: b.getAttribute('aria-pressed'), on: b.classList.contains('on'), sm: b.querySelector('small').textContent, fd: document.querySelector('#bFade').disabled, fade: getComputedStyle(document.querySelector('#bFade')).getPropertyValue('--fade').trim() }; });
    ok(`④ ${W} 3초 뒤 — 음악 최저 · «음악만 멈춤» 켜짐(aria-pressed true · 아랫줄 «지금 멈춰 있음») · 채움 막대 걷힘 · 멈춘 동안 «서서히 줄이기» 쉼`, g2.m <= 0.001 && g2.ap === 'true' && g2.on && g2.sm === '지금 멈춰 있음' && g2.fd && g2.fade === '0%', g2);
    if (W === 390) await c.p.tap('#bMute'); else await c.p.click('#bMute'); await c.p.waitForTimeout(1600);
    const g3 = await c.p.evaluate(() => ({ m: window.__smr().master, ap: document.querySelector('#bMute').getAttribute('aria-pressed'), fd: document.querySelector('#bFade').disabled, vol: +document.querySelector('#vol').value / 100 }));
    ok(`④ ${W} «음악만 멈춤» 한 번 더 — 음악이 돌아온다(볼륨 값 · aria-pressed false) · «서서히 줄이기» 다시 켜짐`, Math.abs(g3.m - g3.vol) < 0.03 && g3.ap === 'false' && !g3.fd, g3);
    /* 줄이는 중 «음악만 멈춤» = 바로 멈춤 */
    await c.p.click('#bFade'); await c.p.waitForTimeout(700); await c.p.click('#bMute'); await c.p.waitForTimeout(900);
    const g4 = await c.p.evaluate(() => ({ m: window.__smr().master, ap: document.querySelector('#bMute').getAttribute('aria-pressed'), fade: getComputedStyle(document.querySelector('#bFade')).getPropertyValue('--fade').trim() }));
    await c.p.waitForTimeout(2600);
    const g5 = await c.p.evaluate(() => ({ m: window.__smr().master, ap: document.querySelector('#bMute').getAttribute('aria-pressed') }));
    ok(`④ ${W} 줄이는 중 «음악만 멈춤» — 바로 멈춤(켜짐 · 종전 멈춤 속도) · 줄이기 걷힘 · 3초가 지나도 켜짐 그대로(두 번 뒤집히지 않음)`, g4.ap === 'true' && g4.m <= 0.1 && g4.fade === '0%' && g5.ap === 'true' && g5.m <= 0.001, { g4, g5 });
    ok(`④ ${W} 화면 오류 0`, !c.errs.length, c.errs.slice(0, 3));
    await c.ctx.close();
  }
  /* ── ⑨ 예식 전 점검 [CON_PRECHECK_1205] ── */
  const pk = (p) => p.evaluate(() => { const v = (s) => document.querySelector(s); const row = (id) => { const r = v(id); return { hid: !r.offsetParent || getComputedStyle(r).display === 'none', st:   /* 실제로 안 보임(속성만 보지 않는다) */ r.getAttribute('data-st'), mk: r.querySelector('.pst').textContent, t: r.querySelector('.pv').textContent, h: Math.round(r.getBoundingClientRect().height) }; };
    const btn = [...document.querySelectorAll('#pck button')].filter((b) => !b.hidden && b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent, h: Math.round(r.height), fs: parseFloat(getComputedStyle(b).fontSize), bot: Math.round(r.bottom) }; });
    return { open: !v('#pck').hidden, run: v('#run').classList.contains('on'), snd: row('#pckSnd'), spk: row('#pckSpk'), pack: row('#pckPack'), go: v('#pckGo').disabled, cnt: v('#pckCnt').textContent, cntUp: v('#pckCnt').getBoundingClientRect().bottom <= v('#pckH').getBoundingClientRect().top + 1, btn, vh: innerHeight, txt: parseFloat(getComputedStyle(v('#pckSnd .ptx')).fontSize), log: window.__pck().log }; });
  for (const W of [390, 1280]) {
    const c = await open(W, 'mode=console&nx=0&pck=1');
    await c.p.evaluate(() => { try { localStorage.removeItem('me_con_pck'); } catch {} });
    await c.p.click('#go'); await c.p.waitForTimeout(600);
    const a = await pk(c.p);
    ok(`⑨ ${W} 시작 → 점검 한 장(진행 화면 아직 아님) · 줄 둘(예식 팩 스위치 꺼짐 → 팩 줄 숨김) · 줄 높이 64 이상 · 글 15px 이상`, a.open && !a.run && !a.snd.hid && !a.spk.hid && a.pack.hid && a.snd.h >= 64 && a.spk.h >= 64 && a.txt >= 15 && a.cnt === '2개 중 1개 끝' && a.cntUp, a);
    ok(`⑨ ${W} 소리 받기 — 받아 둘 소리가 없는 시험 식순 → ✔ «받아 둘 소리 없음» · 스피커 … · 큰 단추 꺼짐`, a.snd.st === 'ok' && a.snd.mk === '✔' && a.snd.t === '받아 둘 소리 없음' && a.spk.st === 'wait' && a.spk.mk === '…' && a.go, a);
    ok(`⑨ ${W} 단추 — 모두 48px 이상 · 글 15px 이상 · 큰 단추 56 이상 · 화면 아래쪽(아래 절반)`, a.btn.length >= 3 && a.btn.every((b) => b.h >= 48 && b.fs >= 15 && b.bot > a.vh / 2) && a.btn.some((b) => b.t === '점검 끝 · 진행 화면으로' && b.h >= 56), a.btn);
    await shot(c.p, `precheck_${W}`);
    await c.p.click('#pckTone'); await c.p.waitForTimeout(300);
    const b1 = await pk(c.p); const tones = await c.p.evaluate(() => window.__pck().tones);
    ok(`⑨ ${W} 시험 소리 내기 → 소리를 낸다 · «들렸어요» / «안 들려요»`, tones === 1 && b1.spk.t === '시험 소리가 들렸나요?' && b1.btn.some((b) => b.t === '들렸어요') && b1.btn.some((b) => b.t === '안 들려요'), { tones, b1 });
    await c.p.click('#pckNot'); await c.p.waitForTimeout(300);
    const b2 = await pk(c.p);
    ok(`⑨ ${W} 안 들려요 → ! «볼륨 · 선 연결 확인» · 큰 단추 꺼짐 · [다시 시험]`, b2.spk.st === 'bad' && b2.spk.mk === '!' && b2.spk.t === '볼륨 · 선 연결 확인' && b2.go && b2.btn.some((b) => b.t === '다시 시험'), b2);
    await shot(c.p, `precheck_bad_${W}`);
    await c.p.click('#pckTone'); await c.p.waitForTimeout(300); await c.p.click('#pckHeard'); await c.p.waitForTimeout(300);
    const b3 = await pk(c.p);
    ok(`⑨ ${W} 들렸어요 → ✔ · 보이는 줄 다 ✔ → 큰 단추 켜짐`, b3.spk.st === 'ok' && b3.spk.mk === '✔' && !b3.go && b3.cnt === '2개 중 2개 끝', b3);
    await c.p.click('#pckGo'); await c.p.waitForTimeout(700);
    const b4 = await pk(c.p);
    ok(`⑨ ${W} 점검 끝 → 진행 화면 · 기록 한 줄(건너뛰기 아님 · 스피커 들림)`, !b4.open && b4.run && b4.log.length === 1 && b4.log[0].skip === false && b4.log[0].spk === 'yes', b4);
    ok(`⑨ ${W} 화면 오류 0`, !c.errs.length, c.errs.slice(0, 3));
    await c.ctx.close();
  }
  {
    const c = await open(390, 'mode=console&nx=0&pck=1');
    await c.p.evaluate(() => { try { localStorage.removeItem('me_con_pck'); } catch {} });
    await c.p.click('#go'); await c.p.waitForTimeout(500); await c.p.click('#pckSkip'); await c.p.waitForTimeout(700);
    const s = await pk(c.p);
    ok('⑨ 점검 건너뛰기 → 진행 화면 · 기록 남음(skip true)', !s.open && s.run && s.log.length === 1 && s.log[0].skip === true, s);
    await c.ctx.close();
  }
  {
    const c = await open(390, 'mode=console&nx=0&pck=1&rpk=1');
    await c.p.click('#go'); await c.p.waitForTimeout(400); let x = await pk(c.p);
    if (!x.open) { await c.p.click('#go'); await c.p.waitForTimeout(400); x = await pk(c.p); }   // 예식 팩 «빠진 소리» 안내가 첫 «시작»을 한 번 막는다(RITE_PACK_1130 · 다시 누르면 시작)
    {
      await c.p.waitForTimeout(900); const s = await pk(c.p);
      ok('⑨ 예식 팩 스위치 켜짐 · 팩 없음 → 팩 줄 보임 · ! · «신랑 · 신부 · 날짜 · 팩 없음» · [예식 팩 받기] · 큰 단추 꺼짐 · 소리 받기는 팩 나레이션을 못 받은 수로 !', !s.pack.hid && s.pack.st === 'bad' && /^신랑 .+ · 신부 .+ · .+ · 팩 없음$/.test(s.pack.t) && s.btn.some((b) => b.t === '예식 팩 받기') && s.go && s.snd.st === 'bad' && /개 못 받음/.test(s.snd.t) && s.btn.some((b) => b.t === '다시 받기'), s);
      await shot(c.p, 'precheck_pack_390');
    }
    await c.ctx.close();
  }
  for (const [nm, qs] of [['스위치 꺼짐', 'mode=console&nx=0'], ['미리 듣기', 'mode=preview&pck=1'], ['손님 판', 'embed=1&mode=preview&pck=1']]) {
    const c = await open(390, qs);
    const gi = await c.p.evaluate(() => !!document.querySelector('#gIntro.on'));
    await c.p.click(gi ? '#giGo' : '#go').catch(() => {}); await c.p.waitForTimeout(600);
    const s = await c.p.evaluate(() => ({ open: !document.querySelector('#pck').hidden, run: document.querySelector('#run').classList.contains('on') }));
    ok(`⑨ ${nm} — 점검 화면 없이 종전대로 진행 화면`, !s.open && s.run, s);
    await c.ctx.close();
  }
} catch (e) { console.log('FAIL 검사 중 예외 ' + (e && e.stack || e)); fail++; }
await br.close(); srv.close();
console.log(fail ? `\n${fail}개 실패` : '\n모두 통과');
process.exit(fail ? 1 : 0);
