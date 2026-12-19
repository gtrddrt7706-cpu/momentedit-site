#!/usr/bin/env node
/* ★★[SONG_MR_1130 2026-11-30 6-0 명세 J-1129-126 ③-2a · 1-0 값] 당일 콘솔 축가 반주(MR) — 스위치 ?smr=1
   ① 받기 · 고르기 — 목록 key 'mr' · 스튜디오 확인 ✓(okMap.mr.id)가 목록에 있으면 그 파일 · 없으면 가장 새 파일 · 옛 GAS(okMap 에 mr 없음)도 가장 새 파일
   ② 크기 — 1 kHz 사인(진폭 0.1 · −23.0 LUFS) → 목표 T(console.html DAY_LUFS · 처음 −16 → +7.0 dB)까지 이득 · 봉우리가 큰 파일은 정점 −1 dBFS 에서 멈춘다 · 자르기 없음(재생 길이 = 파일 길이)
   ③ 축가 사람 구간 — 저절로 틀지 않는다 · 큰 단추 «MR 시작» → 재생(처음부터) → 나오는 동안 GO · PageDown 은 쉼([SMR_GO_REST_1130]) → «MR 멈춤» 단추로 멈춤 → «MR 처음부터»로 앞부분부터 다시 → 끝 → 큰 단추 = 다음(축가 마무리) → 다음 순서로 · MR 거둠
   ④ 거두기 — 전체 정지 · 뒤로 = MR 멈추고 처음으로 · 음악만 멈춤 = MR 도 소리 0(음악 마스터 아래)
   ⑤ 파일 없음 — 시작 전 점검 «축가 반주 없음 · 스튜디오 확인» · 큰 단추 «MR 없음 · 넘기기» → 누르면 다음으로(빨간 줄 없음)
   ⑥ 스위치 꺼짐(?smr 없음) = 지금 화면 · 소리 — 반주를 받지 않고 · 점검 칸 · 단추 그대로 · ⑦ 고객 화면(embed=1)에는 켜지지 않는다
   CS_CON=<console.html>(깨 보기) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.CS_CON ? path.resolve(process.env.CS_CON) : '';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }

/* 소리 — sr 44.1 kHz · 스테레오(두 채널 같음) · 16 bit */
function wav(sec, fill, ch = 2, sr = 44100) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2 * ch); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2 * ch, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2 * ch, 28); b.writeUInt16LE(2 * ch, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2 * ch, 40);
  for (let i = 0; i < n; i++) { const v = Math.max(-32767, Math.min(32767, Math.round(32767 * fill(i, sr)))); for (let c = 0; c < ch; c++) b.writeInt16LE(v, 44 + (i * ch + c) * 2); } return b; }
const NARR = wav(0.4, (i, sr) => 0.1 * Math.sin(2 * Math.PI * 330 * i / sr), 1, 16000);
const MR_SEC = 6;
const MR_A = wav(MR_SEC, (i, sr) => 0.5 * Math.sin(2 * Math.PI * 1000 * i / sr)).toString('base64');   /* 1 kHz · 진폭 0.5 = −9.03 LUFS(BS.1770 · 1 kHz 사인 0 dBFS = −3.01) — 목표 T 보다 커서 내려간다 */
const MR_Q = wav(MR_SEC, (i, sr) => 0.1 * Math.sin(2 * Math.PI * 1000 * i / sr)).toString('base64');   /* [GAIN_DOWN_ONLY_1201] 진폭 0.1 = −23.01 LUFS — 목표보다 조용해 원곡 그대로(키우지 않음) */
const MR_PK = wav(MR_SEC, (i, sr) => (i === 1000 ? 0.9 : 0.01 * Math.sin(2 * Math.PI * 1000 * i / sr))).toString('base64');   /* 작은 소리 + 봉우리 하나(0.9) — 정점에서 멈춰야 */
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(NARR); return; }
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
/* [DAY_LUFS_T_1201] 목표 소리 크기 T — console.html 의 한 줄에서 읽는다(4-1 값이 오면 그 줄만 바꾸면 검사도 따라간다) */
const DAY_LUFS = +(fs.readFileSync(CON || path.join(ROOT, 'console.html'), 'utf8').match(/var DAY_LUFS = (-?[0-9.]+);/) || [0, -16])[1];
const WANT_DB = Math.min(0, DAY_LUFS - (-9.03));   /* [GAIN_DOWN_ONLY_1201] 1 kHz 사인 0.5 = −9.03 LUFS → 목표까지 내리는 이득(dB · 0 넘지 않음 · 내리기만) */
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = O.applyExample({ course: 'open', digital: false }, 'standard');   /* 정석 = 축가 있음 */
const SQ = encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S0))), 'binary').toString('base64'));
const b = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

/* o.files = 목록 · o.okMap · o.get = id → base64 · o.qs = 주소 꼬리 */
async function open(o) {
  const cx = await b.newContext({ viewport: { width: 1280, height: 860 } }); await cx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
  const p = await cx.newPage(), er = [], asked = []; p.on('pageerror', (e) => er.push(e.message));
  await p.route('**/*', (rt) => { const u = rt.request().url(), H = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }; if (u.startsWith(BASE)) return rt.continue();
    if (/script\.google\.com/.test(u)) { let x = {}; try { x = JSON.parse(rt.request().postData() || '{}'); } catch {}
      if (x.fn === 'adminRitualFiles') return rt.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, sup: {}, okMap: o.okMap || {}, files: o.files || [] }) });
      if (x.fn === 'adminRitualFileGet') { const id = (x.args || [])[1]; asked.push(id); const d = (o.get || {})[id];
        return rt.fulfill({ status: 200, headers: H, body: JSON.stringify(d ? { ok: true, id, mime: 'audio/wav', data: d } : { ok: false, ecode: 'L3', error: '파일을 찾을 수 없어요.' }) }); } }
    return rt.fulfill({ status: 200, headers: H, body: '{"ok":true}' }); });
  await p.goto(`${BASE}/console.html`); await p.evaluate(() => { localStorage.setItem('me_admin_token', 'T0K'); });
  await p.goto(`${BASE}/console.html?day=0&S=${SQ}&rf=ME0001${o.qs == null ? '&smr=1' : o.qs}`); await p.waitForTimeout(700);
  const st = () => p.evaluate(() => (window.__smr ? window.__smr() : null));
  await p.waitForFunction(() => !window.__smr || (window.__smr().st && window.__smr().st !== 'busy') || !window.__smr().on, null, { timeout: 20000 }).catch(() => {});
  const chk = await p.evaluate(() => { const s = document.querySelector('#smrSec'); return { shown: !!(s && !s.hidden), txt: s ? s.textContent : '' }; });
  return { cx, p, er, asked, st, chk };
}
const mainTxt = (p) => p.evaluate(() => document.querySelector('#mBtn').textContent);
const pos = (p) => p.evaluate(() => document.querySelector('#bPos').textContent);
/* 축가 사람 구간(live.doing 'sing')으로 — 엔진을 따로 지어 자리를 찾고 그 큐를 낸 뒤 사람 구간까지 기다린다 */
async function toSing(p) {
  await p.click('#go'); await p.waitForTimeout(400);
  const i = await p.evaluate((S) => RitualCue.build(JSON.parse(JSON.stringify(S)), { mode: 'console' }).cues.findIndex((c) => c.k === 'song' && c.live && c.live.doing === 'sing'), S0);
  await p.evaluate((i) => window.__bgmGo.fire(i), i - 1); await p.waitForTimeout(300);
  const u1 = await p.evaluate(() => document.querySelector('#u1 .nm').textContent);   /* 축가 큐가 «다음»일 때 그 칸 */
  await p.evaluate((i) => window.__bgmGo.fire(i), i);
  const live = await p.waitForFunction((i) => { const b = window.__bgmSt(); return b.cur === i && b.phase === 'live'; }, i, { timeout: 20000 }).then(() => true, () => false);
  await p.waitForTimeout(150);
  return { i, live, u1 };
}
const tap = (p) => p.evaluate(() => window.__bgmGo.tap());

try {
  /* ── ① 고르기 · ② 크기 · ③ 흐름 ── */
  { const c = await open({ files: [{ key: 'mr', id: 'MR2', name: '축가 반주 · 새 반주.wav' }, { key: 'mr', id: 'MR1', name: '축가 반주 · 확인한 반주.wav' }], okMap: { mr: { id: 'MR1', at: '2026-11-29', by: 'studio' } }, get: { MR1: MR_A, MR2: MR_A } });
    const s0 = await c.st();
    ok('① 스튜디오 확인 ✓(okMap.mr.id)가 목록에 있으면 그 파일(더 새 파일이 있어도)', s0 && s0.st === 'ok' && s0.id === 'MR1' && c.asked.join() === 'MR1', { s0, asked: c.asked });
    ok('① 시작 전 점검 «축가 반주 · ✓ 이름 · 길이 · 받아 둠»', c.chk.shown && /✓ 확인한 반주\.wav · 0:06 · 받아 둠/.test(c.chk.txt), c.chk);
    ok(`② 크기 — 1 kHz 사인 0.5 → −9.0 LUFS(±0.3) · 이득 ${WANT_DB.toFixed(1)} dB(목표 T ${DAY_LUFS} LUFS · DAY_LUFS_T_1201 · ±0.3 dB) · 이득 ≤ 1 · 길이 그대로 6초`, s0 && Math.abs(s0.lu + 9.03) < 0.3 && s0.g <= 1 && Math.abs(20 * Math.log10(s0.g) - WANT_DB) < 0.3 && Math.abs(s0.dur - MR_SEC) < 0.05, s0);
    const g = await toSing(c.p);
    const m0 = await mainTxt(c.p);
    ok('③ 축가 사람 구간 — 저절로 틀지 않고 큰 단추 «MR 시작 · 이름 · 길이»', g.live && /^MR 시작/.test(m0) && /확인한 반주\.wav · 0:06/.test(m0) && (await c.st()).ph === '', { m0, live: g.live });
    await tap(c.p); await c.p.waitForTimeout(1200); const s1 = await c.st(), m1 = await mainTxt(c.p);
    ok('③ 첫 GO = MR 시작(처음부터) · 이득 마디가 맞춘 값 · 음악 마스터 아래 · 큰 단추 «MR 나오는 중» · «MR 멈춤» 단추만 보임', s1.ph === 'play' && !s1.paused && s1.t > 0.5 && s1.gn === s0.g && /^MR 나오는 중/.test(m1) && (await c.p.isVisible('#bMrStop')) && !(await c.p.isVisible('#bMr')) && (await pos(c.p)).startsWith((g.i + 1) + ' /'), { s1, m1 });
    await tap(c.p); await c.p.waitForTimeout(300); await c.p.waitForTimeout(1700); await c.p.keyboard.press('PageDown'); await c.p.waitForTimeout(300); const s1b = await c.st();
    ok('③ [SMR_GO_REST_1130] MR 이 나오는 동안 GO · PageDown 은 아무 일도 하지 않는다(계속 흐름 · 순서 그대로)', s1b.ph === 'play' && !s1b.paused && s1b.t > s1.t && (await pos(c.p)).startsWith((g.i + 1) + ' /'), { s1b, pos: await pos(c.p) });
    await c.p.click('#bMrStop'); await c.p.waitForTimeout(300); const s2 = await c.st(), m2 = await mainTxt(c.p), mr = await c.p.isVisible('#bMr');
    ok('③ «MR 멈춤» 단추 = 멈춤(순서는 그대로) · 큰 단추 «다음 · 축가 마무리 · MR 멈춤 중» · «MR 처음부터» 보임', s2.ph === 'pause' && s2.paused && /^다음/.test(m2) && /MR 멈춤 중/.test(m2) && mr && !(await c.p.isVisible('#bMrStop')) && (await pos(c.p)).startsWith((g.i + 1) + ' /'), { s2, m2, mr });
    await c.p.click('#bMr'); await c.p.waitForTimeout(250); const s3 = await c.st();
    ok('③ «MR 처음부터» = 앞부분부터 다시(0.6초 안에서 흐름)', s3.ph === 'play' && !s3.paused && s3.t < 0.6, s3);
    await c.p.waitForFunction(() => window.__smr().ph === 'end', null, { timeout: 15000 }).catch(() => {}); const s4 = await c.st(), m4 = await mainTxt(c.p);
    ok('③ 파일 끝까지 흐르고 끝 — 큰 단추 «다음 · 축가 마무리 · MR 끝»', s4.ph === 'end' && /^다음/.test(m4) && /축가 마무리/.test(m4) && /MR 끝/.test(m4), { s4, m4 });
    await tap(c.p); await c.p.waitForTimeout(500); const s5 = await c.st();
    ok('③ 그다음 GO = 다음 순서(축가 마무리) · MR 거둠', (await pos(c.p)).startsWith((g.i + 2) + ' /') && s5.ph === '' && s5.i === -1, { pos: await pos(c.p), s5 });
    ok('③ «다음» 칸에 «MR · 이름 · 길이» 한 줄(축가 큐가 다음일 때)', /MR · 확인한 반주\.wav · 0:06/.test(g.u1), g.u1);
    ok('①~③ 페이지 오류 없음', c.er.length === 0, c.er.slice(0, 3));
    await c.cx.close(); }

  /* ── ① 옛 GAS(okMap 에 mr 없음) = 가장 새 파일 · ② 정점 ── */
  { const c = await open({ files: [{ key: 'mr', id: 'MR2', name: '축가 반주 · 새 반주.wav' }, { key: 'mr', id: 'MR1', name: '축가 반주 · 옛 반주.wav' }], get: { MR1: MR_A, MR2: MR_PK } });
    const s = await c.st();
    ok('① 옛 GAS(okMap 에 mr 없음) — key mr 가장 새 파일(목록 맨 위)', s && s.st === 'ok' && s.id === 'MR2' && c.asked.join() === 'MR2', { s, asked: c.asked });
    ok('② 봉우리가 큰 파일 — 정점 −1 dBFS 에서 이득을 멈춘다(봉우리 × 이득 ≤ 0.892)', s && s.pk > 0.85 && s.pk * s.g <= 0.8913 && s.pk * s.g > 0.88, s);
    await c.cx.close(); }

  /* ── ② [GAIN_DOWN_ONLY_1201] 조용한 반주(−23 LUFS) = 키우지 않고 원곡 그대로 ── */
  { const c = await open({ files: [{ key: 'mr', id: 'MRQ', name: '축가 반주 · 조용한 반주.wav' }], get: { MRQ: MR_Q } });
    const s = await c.st();
    ok('② [GAIN_DOWN_ONLY_1201] 목표보다 조용한 반주는 이득 1(키우지 않음) · 점검 칸 «크기는 원곡 그대로»', s && s.st === 'ok' && Math.abs(s.lu + 23.01) < 0.3 && s.g === 1 && /크기는 원곡 그대로/.test(c.chk.txt), { s, chk: c.chk.txt });
    await c.cx.close(); }

  /* ── ④ 거두기 ── */
  { const c = await open({ files: [{ key: 'mr', id: 'MR1', name: '축가 반주 · a.wav' }], get: { MR1: MR_A } });
    const g = await toSing(c.p); await tap(c.p); await c.p.waitForTimeout(600);
    await c.p.click('#bMute'); await c.p.waitForTimeout(2600); const m = await c.st();
    ok('④ 음악만 멈춤 — MR 도 소리 0(음악 마스터 아래 · 재생 자리는 그대로)', m.ph === 'play' && m.master < 0.01, m);
    await c.p.click('#bMute'); await c.p.waitForTimeout(300);
    await c.p.evaluate(() => window.__esd.panic()); await c.p.waitForTimeout(300); const pz = await c.st();
    ok('④ 전체 정지 — MR 멈추고 처음으로', pz.ph === '' && pz.paused && pz.t === 0, pz);
    await c.p.evaluate((i) => window.__bgmGo.fire(i), g.i); await c.p.waitForFunction(() => /^MR 시작/.test(document.querySelector('#mBtn').textContent), null, { timeout: 15000 }).catch(() => {});
    await tap(c.p); await c.p.waitForTimeout(600); await c.p.evaluate(() => window.__conBack());   /* [BACK_HOLD_1219] */ await c.p.waitForTimeout(300); const bk = await c.st();
    ok('④ 뒤로 — MR 멈추고 처음으로', bk.ph === '' && bk.paused && bk.t === 0 && bk.i === -1, bk);
    ok('④ 페이지 오류 없음', c.er.length === 0, c.er.slice(0, 3));
    await c.cx.close(); }

  /* ── ⑤ 파일 없음 ── */
  { const c = await open({ files: [{ key: 'mu', id: 'X', name: '입장 음악 · x.wav' }] });
    const s = await c.st();
    ok('⑤ 축가 반주 없음 — 시작 전 점검 «축가 반주 없음 · 스튜디오 확인»(막지 않음)', s.st === 'none' && c.chk.shown && /축가 반주 없음 · 스튜디오 확인/.test(c.chk.txt) && c.asked.length === 0, { s, chk: c.chk });
    const g = await toSing(c.p); const m = await mainTxt(c.p);
    ok('⑤ 큰 단추 «MR 없음 · 넘기기»', /^MR 없음 · 넘기기/.test(m), m);
    await tap(c.p); await c.p.waitForTimeout(500);
    ok('⑤ 누르면 다음 순서로(빨간 줄 없이)', (await pos(c.p)).startsWith((g.i + 2) + ' /') && !(await c.p.isVisible('#bedErr')), await pos(c.p));
    await c.cx.close(); }
  { const c = await open({ files: [{ key: 'mr', id: 'MR1', name: '축가 반주 · a.wav' }], get: {} });
    const s = await c.st(); await toSing(c.p); const m = await mainTxt(c.p);
    ok('⑤ 받지 못함 — 점검 «받지 못했어요 · 스튜디오 확인» · 큰 단추 «MR 없음 · 넘기기»', s.st === 'fail' && /받지 못했어요 · 스튜디오 확인/.test(c.chk.txt) && /^MR 없음 · 넘기기/.test(m), { s, chk: c.chk.txt, m });
    await c.cx.close(); }

  /* ── ⑥ 스위치 꺼짐 · ⑦ 고객 화면 ── */
  { const c = await open({ qs: '', files: [{ key: 'mr', id: 'MR1', name: '축가 반주 · a.wav' }], get: { MR1: MR_A } });
    const s = await c.st(); const g = await toSing(c.p); const m = await mainTxt(c.p), u1 = await c.p.evaluate(() => document.querySelector('#u2 .nm').textContent + document.querySelector('#u1 .nm').textContent);
    ok('⑥ 스위치 꺼짐 — 반주를 받지 않고 점검 칸 · «MR 처음부터» 없음', s.on === false && s.st === '' && !c.asked.includes('MR1') && !c.chk.shown && !(await c.p.isVisible('#bMr')), { s, asked: c.asked, chk: c.chk });
    ok('⑥ 스위치 꺼짐 — 축가 사람 구간 큰 단추는 지금 그대로(«다음 · 축가 마무리» · MR 글 없음)', g.live && /^다음/.test(m) && !/MR/.test(m) && !/MR/.test(u1) && !/MR/.test(g.u1), { m, u1, next: g.u1 });
    await tap(c.p); await c.p.waitForTimeout(500);
    ok('⑥ 스위치 꺼짐 — 첫 GO 는 지금처럼 다음 순서로', (await pos(c.p)).startsWith((g.i + 2) + ' /'), await pos(c.p));
    await c.cx.close(); }
  { const cx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await cx.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message));
    await p.goto(`${BASE}/console.html?day=0&mode=preview&embed=1&smr=1&S=${SQ}`); await p.waitForTimeout(600);
    const g = await p.evaluate(() => ({ on: window.__smr().on, sec: !document.querySelector('#smrSec').hidden }));
    ok('⑦ 고객 화면(embed=1)에는 켜지지 않는다', g.on === false && !g.sec && er.length === 0, { g, er });
    await cx.close(); }
} catch (e) { ok('재다가 멈췄다', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); }
await b.close(); srv.close();
console.log(fail ? `FAIL ${fail}` : 'ok 전부 통과');
process.exit(fail ? 1 : 0);
