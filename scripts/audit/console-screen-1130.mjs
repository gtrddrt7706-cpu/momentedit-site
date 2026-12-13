#!/usr/bin/env node
/* ★★[SCREEN_VIDEO_1130 2026-11-30 6-0 명세 J-1129-126 ③-2b · 1-0 값] 당일 콘솔 영상 창(프로젝터) — 스위치 ?pjv=1
   ⓪ 영상 창(console-screen.html) 단독 — 검은 바탕 · 영상 없음 = 화면 페이드 꺼짐 · 글은 «한 번 누르면 전체 화면» 한 줄뿐 · 16:9 담기(object-fit contain)
   ① 설정 칸 — 코스에 있는 영상 큐만(식전 · 식중) · 파일 고르기 → 길이 · 소리 크기(1 kHz 0.1 사인 = −23 LUFS → 이득 +7 dB ±1.5 · 압축 소리) · 서버로 보내지 않음(GAS 요청 0)
   ② 영상 창 열기 — 창 관리 권한이 없으면 두 번째 창 · 창이 «hello» 로 붙는다
   ③ 식전 영상 사람 구간 — 큰 단추 «영상 시작» → 창에서 재생(blob · 이득) · 나오는 동안 GO · PageDown 쉼 · 끝 → 창 검은 화면(페이드) · 큰 단추 «다음 · … 영상 끝» → 다음 순서
   ④ 식중 영상 — «영상 멈춤» 단추 = 창 멈춤 · «영상 처음부터» = 0.6초 안 · 전체 정지 = 창 stop(검은 화면 · 처음으로)
   ⑤ 파일 없음 = «영상 없음 · 넘기기» → 다음 · 창이 안 열렸으면 큰 단추 «영상 창 열기» → GO 가 창을 연다
   ⑥ 스위치 꺼짐 = 지금 화면(설정 칸 없음 · 큰 단추 그대로 · 첫 GO = 다음) · ⑦ 고객 화면에는 켜지지 않는다
   CV_CON=<console.html>(깨 보기) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.CV_CON ? path.resolve(process.env.CV_CON) : '';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }

function wav(sec, fill, ch = 1, sr = 16000) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2 * ch); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2 * ch, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2 * ch, 28); b.writeUInt16LE(2 * ch, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2 * ch, 40);
  for (let i = 0; i < n; i++) { const v = Math.round(32767 * fill(i, sr)); for (let c = 0; c < ch; c++) b.writeInt16LE(v, 44 + (i * ch + c) * 2); } return b; }
const NARR = wav(0.4, (i, sr) => 0.1 * Math.sin(2 * Math.PI * 330 * i / sr));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
let gas = 0;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(NARR); return; }
  if (u === '/__blank.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<!doctype html><title>x</title>'); return; }
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
/* [DAY_LUFS_T_1201] 목표 소리 크기 T — console.html 의 한 줄에서 읽는다(4-1 값이 오면 그 줄만 바꾸면 검사도 따라간다) */
const DAY_LUFS = +(fs.readFileSync(CON || path.join(ROOT, 'console.html'), 'utf8').match(/var DAY_LUFS = (-?[0-9.]+);/) || [0, -16])[1];
const WANT_DB = Math.min(0, DAY_LUFS - (-9.03));   /* [GAIN_DOWN_ONLY_1201] 1 kHz 사인 0.5 = −9.03 LUFS → 목표까지 내리는 이득(dB · 0 넘지 않음 · 내리기만) */
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = O.applyExample({ course: 'open', digital: false }, 'standard'); S0.on = Object.assign({}, S0.on, { midvid: 1 }); S0.midLen = 1;
const SQ = encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S0))), 'binary').toString('base64'));
const b = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

/* 시험 영상 — 브라우저에서 3초 webm(캔버스 + 1 kHz 사인 0.5 · −9 LUFS · 목표 T 로 내려간다)을 만들어 파일로 */
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-'));
async function makeVideo() { const cx = await b.newContext(); const p = await cx.newPage(); await p.goto(`${BASE}/__blank.html`);
  const b64 = await p.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const g = cv.getContext('2d');
    const ac = new AudioContext(); const os = ac.createOscillator(); os.frequency.value = 1000; const gn = ac.createGain(); gn.gain.value = 0.5; const dst = ac.createMediaStreamDestination(); os.connect(gn); gn.connect(dst); os.start();
    const st = new MediaStream([cv.captureStream(15).getVideoTracks()[0], dst.stream.getAudioTracks()[0]]); const rec = new MediaRecorder(st, { mimeType: 'video/webm' }); const ch = [];
    rec.ondataavailable = (e) => ch.push(e.data); let f = 0; const iv = setInterval(() => { g.fillStyle = `hsl(${(f++ * 20) % 360},50%,40%)`; g.fillRect(0, 0, 320, 180); }, 66);
    rec.start(); await new Promise((r) => setTimeout(r, 3000)); rec.stop(); await new Promise((r) => { rec.onstop = r; }); clearInterval(iv); os.stop();
    const bl = new Blob(ch, { type: 'video/webm' }), ab = await bl.arrayBuffer(); let s = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); });
  await cx.close(); const f = path.join(TMP, 'wedding-film.webm');   /* 영문 이름 — 검사 도구(Playwright setInputFiles)가 한글 · 띄어쓰기 경로를 조용히 못 넣었다(콘솔 문제 아님) */ fs.writeFileSync(f, Buffer.from(b64, 'base64')); return f; }

async function open(qs, w = 1280, h = 860) {
  const cx = await b.newContext({ viewport: { width: w, height: h } }); const p = await cx.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message));
  await p.route('**/*', (rt) => { const u = rt.request().url(); if (u.startsWith(BASE)) return rt.continue(); if (/script\.google\.com/.test(u)) gas++; return rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: '{"ok":true}' }); });
  await p.goto(`${BASE}/console.html?S=${SQ}${qs}`); await p.waitForTimeout(700);
  return { cx, p, er };
}
const pj = (p) => p.evaluate(() => (window.__pjv ? window.__pjv() : null));
const mainTxt = (p) => p.evaluate(() => document.querySelector('#mBtn').textContent);
const pos = (p) => p.evaluate(() => document.querySelector('#bPos').textContent);
const tap = (p) => p.evaluate(() => window.__bgmGo.tap());
const idx = (p, kind) => p.evaluate(([S, kind]) => RitualCue.build(JSON.parse(JSON.stringify(S)), { mode: 'console' }).cues.findIndex((c) => c.live && (kind === 'pre' ? c.k === 'prevideo' : (c.k === 'midvid' && c.live.doing === 'watch'))), [S0, kind]);
async function toLive(p, i) { await p.evaluate((i) => window.__bgmGo.fire(i), i);
  return p.waitForFunction((i) => { const s = window.__bgmSt(); return s.cur === i && s.phase === 'live'; }, i, { timeout: 20000 }).then(() => true, () => false); }
async function pick(p, f) { for (const k of ['pre', 'mid']) await p.setInputFiles('#pjvF-' + k, f);
  await p.waitForFunction(() => { const s = window.__pjv(); return s.f.pre && s.f.mid && s.f.pre.st === 'ok' && s.f.mid.st === 'ok'; }, null, { timeout: 30000 }).catch(() => {}); }
async function openScreen(c) { const [scr] = await Promise.all([c.cx.waitForEvent('page', { timeout: 8000 }), c.p.click('#pjvOpen')]);
  await scr.waitForLoadState('load'); await c.p.waitForFunction(() => window.__pjv().alive, null, { timeout: 8000 }).catch(() => {}); return scr; }
const sc = (scr) => scr.evaluate(() => window.__screen());

try {
  const VID = await makeVideo();
  ok('시험 영상을 만들었다(webm · 3초 · 1 kHz 사인)', fs.statSync(VID).size > 2000, fs.statSync(VID).size);

  /* ── ⓪ 영상 창 단독 ── */
  { const cx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p = await cx.newPage(); await p.goto(`${BASE}/console-screen.html`); await p.waitForTimeout(300);
    const v = await p.evaluate(() => ({ guard: !!document.querySelector('script[src="/shared/preview-guard.js"]'), bg: getComputedStyle(document.body).backgroundColor, txt: [...document.body.children].filter((e) => e.id !== 'mePreviewBar' && e.tagName !== 'SCRIPT').map((e) => e.innerText).join('').trim(),   /* 미리보기 띠(운영 주소가 아닐 때만 · preview-guard)는 빼고 */ fit: getComputedStyle(document.querySelector('video')).objectFit, on: window.__screen().on }));
    ok('⓪ 영상 창 — preview-guard 줄 · 검은 바탕 · 영상 없음 = 꺼짐 · 글은 «한 번 누르면 전체 화면» 한 줄 · 화면에 맞춰 담기', v.guard && v.bg === 'rgb(0, 0, 0)' && v.on === false && v.txt === '한 번 누르면 전체 화면' && v.fit === 'contain', v);
    await cx.close(); }

  /* ── ① ② ③ 식전 영상 ── */
  { const c = await open('&pjv=1'); const g0 = gas;
    const sec = await c.p.evaluate(() => ({ shown: !document.querySelector('#pjvSec').hidden, rows: [...document.querySelectorAll('#pjvChk .kv .k')].map((e) => e.textContent) }));
    ok('① 설정 칸 — 코스에 있는 영상 큐만(식전 영상 · 식중 영상)', sec.shown && sec.rows.join() === '식전 영상,식중 영상', sec);
    await pick(c.p, VID); const s1 = await pj(c.p);
    const gdb = s1.f.pre && s1.f.pre.g ? 20 * Math.log10(s1.f.pre.g) : null;
    ok(`① 파일 고르기 — 길이 · 소리 크기(−9 LUFS ±1.5 → 이득 ≤ 1 · 내리기만 · ${WANT_DB.toFixed(1)} dB ±1.5 · 목표 T ${DAY_LUFS} · DAY_LUFS_T_1201) · 서버로 보내지 않음`, s1.f.pre && s1.f.pre.st === 'ok' && s1.f.pre.dur > 2 && s1.f.pre.lu != null && Math.abs(s1.f.pre.lu + 9.03) < 1.5 && Math.abs(gdb - WANT_DB) < 1.5 && s1.f.pre.g <= 1 && gas === g0, { s1, gdb, gas: gas - g0 });
    const scr = await openScreen(c); const a0 = await pj(c.p);
    ok('② 영상 창 열기 — 두 번째 창(창 관리 권한 없음) · 창이 붙는다', a0.alive && /console-screen\.html/.test(scr.url()), { a0, url: scr.url() });
    await c.p.click('#go'); await c.p.waitForTimeout(400);
    const i = await idx(c.p, 'pre'), live = await toLive(c.p, i), m0 = await mainTxt(c.p);
    ok('③ 식전 영상 사람 구간 — 큰 단추 «영상 시작 · 파일 이름 · 길이»(저절로 안 틂)', live && /^영상 시작/.test(m0) && /wedding-film\.webm/.test(m0) && (await sc(scr)).on === false, { live, m0 });
    await tap(c.p); await c.p.waitForTimeout(1000); const v1 = await sc(scr), p1 = await pj(c.p), m1 = await mainTxt(c.p);
    ok('③ 첫 GO = 창에서 재생(blob · 이득 · 페이드 켜짐) · 큰 단추 «영상 나오는 중»', p1.ph === 'play' && !v1.paused && v1.t > 0.3 && v1.on && /^blob:/.test(v1.src) && Math.abs(v1.gain - s1.f.pre.g) < 1e-3 && v1.vol <= 1 && Math.abs(v1.vol - Math.min(1, s1.f.pre.g)) < 1e-3 && /^영상 나오는 중/.test(m1), { v1, p1, m1 });
    await c.p.waitForTimeout(800); await c.p.keyboard.press('PageDown'); await c.p.waitForTimeout(200); const v2 = await sc(scr);   /* 첫 GO 뒤 1.8초 — 1.5초 안 두 번 누름 막기(GO_GUARD_MS)에 먼저 걸리지 않게 */
    ok('③ 나오는 동안 PageDown(GO) 은 쉰다 · 순서 그대로', !v2.paused && (await pos(c.p)).startsWith((i + 1) + ' /') && (await pj(c.p)).ph === 'play', { v2, pos: await pos(c.p) });
    await c.p.waitForFunction(() => window.__pjv().ph === 'end', null, { timeout: 15000 }).catch(() => {}); await c.p.waitForTimeout(900);
    const v3 = await sc(scr), m3 = await mainTxt(c.p);
    ok('③ 끝 — 창은 검은 화면(페이드 꺼짐 · 안내 글 다시 안 뜸) · 큰 단추 «다음 · … · 영상 끝»', (await pj(c.p)).ph === 'end' && v3.on === false && v3.hint === false && /^다음/.test(m3) && /영상 끝/.test(m3), { v3, m3 });
    await tap(c.p); await c.p.waitForTimeout(400);
    ok('③ 그다음 GO = 다음 순서', (await pos(c.p)).startsWith((i + 2) + ' /'), await pos(c.p));

    /* ── ④ 식중 영상 · 멈춤 · 처음부터 · 전체 정지 ── */
    const j = await idx(c.p, 'mid'); await toLive(c.p, j); await tap(c.p); await c.p.waitForTimeout(900);
    await c.p.click('#bPjStop'); await c.p.waitForTimeout(300); const w1 = await sc(scr), q1 = await pj(c.p), mq = await mainTxt(c.p);
    ok('④ «영상 멈춤» 단추 = 창 멈춤 · 큰 단추 «다음 · 영상 멈춤 중» · «영상 처음부터» 보임', w1.paused && q1.ph === 'pause' && /영상 멈춤 중/.test(mq) && (await c.p.isVisible('#bPjRe')), { w1, q1, mq });
    await c.p.click('#bPjRe'); await c.p.waitForTimeout(300); const w2 = await sc(scr);
    ok('④ «영상 처음부터» = 앞부분부터 다시(0.6초 안)', !w2.paused && w2.t < 0.6 && (await pj(c.p)).ph === 'play', w2);
    await c.p.evaluate(() => window.__esd.panic()); await c.p.waitForTimeout(1200); const w3 = await sc(scr);
    ok('④ 전체 정지 = 창 stop(검은 화면 · 처음으로)', w3.on === false && w3.paused && w3.t === 0 && (await pj(c.p)).ph === '', w3);
    ok('①~④ 페이지 오류 없음 · GAS 요청 없음', c.er.length === 0 && gas === g0, { er: c.er.slice(0, 3), gas: gas - g0 });
    await c.cx.close(); }

  /* ── ⑤ 파일 없음 · 창 없음 ── */
  { const c = await open('&pjv=1'); await c.p.click('#go'); await c.p.waitForTimeout(400);
    const i = await idx(c.p, 'pre'); await toLive(c.p, i); const m = await mainTxt(c.p);
    ok('⑤ 파일 없음 — 큰 단추 «영상 없음 · 넘기기»', /^영상 없음 · 넘기기/.test(m), m);
    await tap(c.p); await c.p.waitForTimeout(400);
    ok('⑤ 누르면 다음 순서로', (await pos(c.p)).startsWith((i + 2) + ' /'), await pos(c.p));
    await c.cx.close(); }
  { const c = await open('&pjv=1'); await pick(c.p, VID); await c.p.click('#go'); await c.p.waitForTimeout(400);
    const i = await idx(c.p, 'pre'); await toLive(c.p, i); const m = await mainTxt(c.p);
    ok('⑤ [PJV_NO_PROMPT_LIVE] 창이 안 열렸으면 큰 단추 «영상 창 없음 · 넘기기»', /^영상 창 없음 · 넘기기/.test(m), m);
    const [scr] = await Promise.all([c.cx.waitForEvent('page', { timeout: 3000 }).catch(() => null), tap(c.p)]); await c.p.waitForTimeout(400);
    ok('⑤ [PJV_NO_PROMPT_LIVE] 그 GO 는 창 · 권한 창을 띄우지 않고 다음 순서로(손님 앞에서 창이 튀어나오지 않게)', !scr && (await pos(c.p)).startsWith((i + 2) + ' /'), { scr: !!scr, pos: await pos(c.p) });
    await c.cx.close(); }
  /* ── ⑤ [PJV_BIG_FILE] 300MB 넘는 영상 — 통째로 읽어 재지 않는다 · 이득 1 · «크기는 원본 그대로» ── */
  { const big = path.join(TMP, 'big-film.mp4'); const fd = fs.openSync(big, 'w'); fs.ftruncateSync(fd, 301 * 1048576); fs.closeSync(fd);
    const c = await open('&pjv=1'); const t0 = Date.now(); await c.p.setInputFiles('#pjvF-pre', big);
    await c.p.waitForFunction(() => { const s = window.__pjv(); return s.f.pre && s.f.pre.st === 'ok'; }, null, { timeout: 20000 }).catch(() => {});
    const s = await pj(c.p), v = await c.p.textContent('#pjvV-pre');
    ok('⑤ [PJV_BIG_FILE] 300MB 넘는 파일 — 통째로 읽지 않고(건너뜀 표시) · 이득 1 · «크기는 원본 그대로» · 오류 없음', s.f.pre && s.f.pre.st === 'ok' && s.f.pre.m === 'skip' && s.f.pre.lu === null && s.f.pre.g === 1 && /크기는 원본 그대로/.test(v) && c.er.length === 0, { f: s.f.pre, v, ms: Date.now() - t0, er: c.er });
    fs.unlinkSync(big);
    await c.cx.close(); }

  /* ── ⑥ 스위치 꺼짐 · ⑦ 고객 화면 ── */
  { const c = await open(''); const s = await pj(c.p);
    const an = await c.p.evaluate(() => { const e = document.querySelector('#ampNote'); return e ? { vis: !!(e.offsetWidth || e.offsetHeight), lines: e.innerText.split('\n').map((x) => x.trim()), before: !!(e.nextElementSibling && e.nextElementSibling.id === 'rfSec') } : null; });
    ok('⑥ [SOUND_AMP_NOTE_1201] 설정 화면 «소리 파일 확인» 칸 위 안내 — 앰프로 맞추기 · 맥북 끝까지 · 줄마다 20자 안', an && an.vis && an.before && an.lines.join(' ') === '예식장 소리 크기는 스피커(앰프) 볼륨으로 맞춰요 맥북 소리는 끝까지 올려 두세요' && an.lines.every((x) => x.length <= 20), an); await c.p.click('#go'); await c.p.waitForTimeout(400);
    const i = await idx(c.p, 'pre'); const live = await toLive(c.p, i); const m = await mainTxt(c.p);
    ok('⑥ 스위치 꺼짐 — 설정 칸 없음 · 큰 단추 지금 그대로(«영상» 글 없음)', s.on === false && !(await c.p.isVisible('#pjvSec')) && live && !/영상 (시작|없음|창)/.test(m), { s, m });
    await tap(c.p); await c.p.waitForTimeout(400);
    ok('⑥ 스위치 꺼짐 — 첫 GO 는 지금처럼 다음 순서로', (await pos(c.p)).startsWith((i + 2) + ' /'), await pos(c.p));
    await c.cx.close(); }
  { const cx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await cx.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message));
    await p.goto(`${BASE}/console.html?mode=preview&embed=1&pjv=1&S=${SQ}`); await p.waitForTimeout(600);
    const g = await p.evaluate(() => ({ on: window.__pjv().on, sec: !document.querySelector('#pjvSec').hidden }));
    ok('⑦ 고객 화면(embed=1)에는 켜지지 않는다', g.on === false && !g.sec && er.length === 0, { g, er });
    await cx.close(); }
} catch (e) { ok('재다가 멈췄다', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); }
await b.close(); srv.close();
console.log(fail ? `FAIL ${fail}` : 'ok 전부 통과');
process.exit(fail ? 1 : 0);
