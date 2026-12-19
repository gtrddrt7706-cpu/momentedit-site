#!/usr/bin/env node
/* ★★[MR_CONSOLE_1129 2026-11-29 대표님 결정 «원곡 그대로 · 가사 빼고 · 잔잔하게»] 당일 콘솔 입장 곡 «멘트 아래» 칩대로 소리를 내나
   ⓪ 식 — assets/mr-center.js 가 시험실(assets/mrlab-c41f-worker.js center()) 과 같은 출력인가(44.1 kHz) · 48 kHz 계수가 다른 길(극점 · 쌍선형)로 낸 4차 버터워스 120 Hz 와 같은가
   ① 원곡 그대로(mr 없음) — 반주 없음 · 점검 줄 «멘트 나올 때 · 그대로»
   ② 가사 빼고 · 두 분이 올린 곡 + 반주 파일(mumr · a 초부터) — 반주 파일(스테레오)로 · 곡 시각 맞춤(mo = off − a) · H − 0.3 에서 0.3초에 원곡으로 넘어간다(실측) · «멘트 나올 때 · 반주만»
   ③ 잔잔하게 · 두 분이 올린 곡 — 실시간 ①(모노) · 버퍼가 식 그대로(HPF(L − R) + LPF((L + R) / 2)) · «멘트 나올 때 · 모노»
   ④ 가사 빼고 · 반주 파일 없음 · mrf.st 'studio' — 실시간 잔잔하게로 · H − 0.3 크로스페이드(실측) · «반주만 · 스튜디오가 만들 것 · 지금은 모노로»
   ⑤ 가사 빼고 · 반주 파일이 구간을 못 덮음(a > off) — 실시간 잔잔하게로 · «반주 파일 없음 · 모노로»
   ⑥ 추천 곡 · 가사 빼고 · 받기 실패 — 받기 id 'rec:<k>-ai' · 실시간 잔잔하게로 · «반주 파일 없음 · 모노로»
   ⑦ 추천 곡 · 잔잔하게 · 반주 파일(통째 · 모노) — 받기 id 'rec:<k>-soft' · 파일로(mo = off) · «멘트 나올 때 · 모노»
   BP_CON=<console.html>(깨 보기) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import vm from 'node:vm'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.BP_CON ? path.resolve(process.env.BP_CON) : '';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
const r4 = (x) => Math.round(x * 1e4) / 1e4;

/* ── ⓪ 식 ── */
const MC = (() => { const sb = { window: {}, Math, Float32Array, Float64Array, Array, Object, isFinite, Number }; vm.createContext(sb); vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/mr-center.js'), 'utf8'), sb); return sb.window.MrCenter; })();
const labOf = (file) => { const t = fs.readFileSync(path.join(ROOT, file), 'utf8'), pick = (re) => { const m = t.match(re); if (!m) throw new Error('시험실 식을 못 찾음 ' + re); return m[0]; };
  const src = [pick(/const LPF = .*;/), pick(/const HPF = .*;/), pick(/function sos\(x, S\) \{.*\}/), pick(/function center\(L, R\) \{[\s\S]*?return \[m, m\.slice\(\)\]; \}/), 'this.labCenter = center;'].join('\n');
  const sb = { Float64Array, Float32Array, Math }; vm.createContext(sb); vm.runInContext(src, sb); return sb.labCenter; };
const LAB = labOf('assets/mrlab-c41f-worker.js'), BLD = fs.existsSync(path.join(ROOT, 'assets/entry-mr-worker.js')) ? labOf('assets/entry-mr-worker.js') : null;   /* 시험실 판 · 빌더 일꾼 판(MR_CHIPS_1129) */
/* 다른 길 — 아날로그 버터워스 극점 → 미리 휜 쌍선형 → 켤레 쌍 두 단(전치 직접형 II · 시험실 sos 꼴) */
function butterSos(kind, sr, fc = 120) { const wc = 2 * sr * Math.tan(Math.PI * fc / sr), K = 2 * sr, out = [];
  for (const k of [1, 2]) { const th = Math.PI * (2 * k + 4 - 1) / 8, pr = wc * Math.cos(th), pi = wc * Math.sin(th);   /* 왼쪽 반평면 극점 */
    const dr = K - pr, di = -pi, nr = K + pr, ni = pi, den = dr * dr + di * di, zr = (nr * dr + ni * di) / den, zi = (ni * dr - nr * di) / den;   /* z = (K + p) / (K − p) */
    const a1 = -2 * zr, a2 = zr * zr + zi * zi, zz = kind === 'lp' ? -1 : 1, b = [1, -2 * zz, 1], at = kind === 'lp' ? 1 : -1;
    const gA = 1 + a1 * at + a2, gB = b[0] + b[1] * at + b[2], g = gA / gB; out.push([b[0] * g, b[1] * g, b[2] * g, 1, a1, a2]); } return out; }
function sosRef(x, S) { const y = Float64Array.from(x); for (const [b0, b1, b2, , a1, a2] of S) { let z1 = 0, z2 = 0; for (let i = 0; i < y.length; i++) { const v = y[i], o = b0 * v + z1; z1 = b1 * v - a1 * o + z2; z2 = b2 * v - a2 * o; y[i] = o; } } return y; }
function centerRef(L, R, sr) { const n = L.length, d = new Float64Array(n), s = new Float64Array(n); for (let i = 0; i < n; i++) { d[i] = L[i] - R[i]; s[i] = (L[i] + R[i]) / 2; } const h = sosRef(d, butterSos('hp', sr)), l = sosRef(s, butterSos('lp', sr)); return Array.from(h, (v, i) => v + l[i]); }
const maxd = (a, b) => { let d = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d; };
{ const n = 44100 * 2, L = new Float32Array(n), R = new Float32Array(n); let s = 7; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648) - 0.5;
  for (let i = 0; i < n; i++) { const c = 0.4 * Math.sin(2 * Math.PI * 440 * i / 44100), lo = 0.3 * Math.sin(2 * Math.PI * 60 * i / 44100); L[i] = c + lo + 0.2 * rnd(); R[i] = c + lo * 0.5 + 0.2 * rnd(); }
  const [lab] = LAB(L, R), me = MC.center(L, R, 44100), ref = centerRef(L, R, 44100), d1 = maxd(lab, me), d2 = maxd(lab, ref);
  console.log('  재 본 값 ⓪', JSON.stringify({ 시험실_대_콘솔: d1.toExponential(2), 시험실_대_다른길: d2.toExponential(2) }));
  ok('⓪ 44.1 kHz — 콘솔 식(mr-center.js)이 시험실 center() 와 같은 출력(차이 1e-6 아래) [MR_CONSOLE_1129 · MR_CENTER_ONE]', d1 < 1e-6, d1);
  if (BLD) { const d0 = maxd(BLD(L, R)[0], me); ok('⓪ 44.1 kHz — 빌더 일꾼(assets/entry-mr-worker.js center())과도 같은 출력(빌더 · 콘솔이 같은 ① 식)', d0 < 1e-6, d0); }
  ok('⓪ 44.1 kHz — 다른 길(극점 · 쌍선형)로 낸 4차 버터워스 120 Hz 도 시험실과 같다(검사 자 자체 확인)', d2 < 1e-5, d2);
  const L4 = L.slice(0, 48000), R4 = R.slice(0, 48000), d3 = maxd(MC.center(L4, R4, 48000), centerRef(L4, R4, 48000));
  ok('⓪ 48 kHz — 콘솔이 다시 낸 계수(Q 0.5412 · 1.3066 두 단)가 다른 길의 4차 버터워스 120 Hz 와 같은 출력', d3 < 1e-6, d3); }

/* ── ① ~ ⑦ 당일 콘솔 ── */
let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(fail ? 1 : 2); }
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
function wavHead(n, ch, sr) { const b = Buffer.alloc(44 + n * 2 * ch); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2 * ch, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2 * ch, 28); b.writeUInt16LE(2 * ch, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2 * ch, 40); return b; }
function wav(sec, f, sr = 16000) { const n = Math.round(sr * sec), b = wavHead(n, 1, sr); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(f ? 8000 * Math.sin(2 * Math.PI * f * i / sr) : 0), 44 + i * 2); return b; }
/* 스테레오 곡 — 가운데(L = R) 440 Hz + 왼쪽에만 330 Hz + 낮은 60 Hz · 잔잔하게가 원곡과 다른 소리가 되게 */
function wavSt(sec, sr = 22050, fL = 330) { const n = Math.round(sr * sec), b = wavHead(n, 2, sr); for (let i = 0; i < n; i++) { const t = i / sr, c = 5000 * Math.sin(2 * Math.PI * 440 * t), lo = 3000 * Math.sin(2 * Math.PI * 60 * t), sd = 4000 * Math.sin(2 * Math.PI * fL * t);
  b.writeInt16LE(Math.round(c + lo + sd), 44 + i * 4); b.writeInt16LE(Math.round(c + lo), 46 + i * 4); } return b; }
function burst(parts, sr = 16000) { const tot = parts.reduce((a, [d]) => a + Math.round(sr * d), 0), b = wavHead(tot, 1, sr); let k = 0; for (const [d, f] of parts) { const n = Math.round(sr * d); for (let i = 0; i < n; i++, k++) b.writeInt16LE(Math.round(f ? 8000 * Math.sin(2 * Math.PI * f * i / sr) : 0), 44 + k * 2); } return b; }
const SHORT = burst([[3, 330], [0.8, 0], [1.5, 300]]);
const SEC = 70, HOOK = 40, SONG = wavSt(SEC).toString('base64');
const MRSEG = (a, b) => wavSt(b - a, 22050, 523).toString('base64');   /* 두 분이 만든 반주 구간(스테레오 · 다른 소리) */
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/^\/assets\/audio\/narration\/.+\.mp3$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(SHORT); return; }
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'emr-'));
const FID = 'SONGID0123456789abcd', MRID = 'MRID0123456789abcdef';
/* mu = S.mu 덧칠 · files = 목록에 더할 파일 · get = id → 답(없으면 실패) */
const open = async (mu, files, get) => { const asked = [];
  const S = Object.assign(O.applyExample({ course: 'open' }, 'standard'), { course: 'open', entry: 'A', bgm: {}, entryVoice: 'nar', mu: Object.assign({ name: 'song-day', t: '시험 곡', a: '', dur: SEC, hook: HOOK, typed: null, sid: 'x1' }, mu) }); S.on = Object.assign({}, S.on, { prevideo: 0 });
  const cx = await br.newContext({ viewport: { width: 1280, height: 900 } }); await cx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
  const pg = await cx.newPage(), er = []; pg.on('pageerror', (e) => er.push(e.message));
  await pg.route('**/*', (rt) => { const u = rt.request().url(), H = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }; if (u.startsWith('http://127.0.0.1:' + port)) return rt.continue();
    if (/script\.google\.com/.test(u)) { let b = {}; try { b = JSON.parse(rt.request().postData() || '{}'); } catch {}
      if (b.fn === 'adminRitualFiles') return rt.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, sup: {}, files: [{ key: 'mu', id: FID, name: '입장 음악 · song-day.wav' }].concat(files || []) }) });
      if (b.fn === 'adminRitualFileGet') { const id = (b.args || [])[1]; asked.push(id); const d = id === FID || id === 'rec:' + (mu.k || '') ? SONG : (get || {})[id];
        return rt.fulfill({ status: 200, headers: H, body: JSON.stringify(d ? { ok: true, id, mime: 'audio/wav', data: d } : { ok: false, ecode: 'L3', error: '곡 파일을 찾을 수 없어요.' }) }); } }
    return rt.fulfill({ status: 200, headers: H, body: '{"ok":true}' }); });
  await pg.goto(`http://127.0.0.1:${port}/console.html`); await pg.evaluate(() => { localStorage.setItem('me_admin_token', 'T0K'); });
  await pg.goto(`http://127.0.0.1:${port}/console.html?day=0&S=${encodeURIComponent(Buffer.from(JSON.stringify(S)).toString('base64'))}&rf=ME0001`); await pg.waitForTimeout(900);
  for (const [sg, hz] of [['M1', 220], ['M2', 262], ['M4', 330]]) { const f = path.join(fs.mkdtempSync(path.join(TMP, 'f')), sg + '.wav'); fs.writeFileSync(f, wav(60, hz)); try { await pg.setInputFiles(`.sg[data-seg="${sg}"] .sg-song:nth-of-type(1) [data-seg-file]`, f, { timeout: 4000 }); } catch {} }
  await pg.waitForTimeout(800);
  const ready = await pg.waitForFunction(() => { const s = window.__esd && window.__esd.s(); return s && s.st === 'ok' && s.v0 && s.mr.st !== 'busy'; }, null, { timeout: 60000 }).then(() => true, () => false);
  await pg.waitForTimeout(300); const before = await pg.evaluate(() => window.__esd.s().mr);
  await pg.click('#go'); await pg.waitForTimeout(500); const ix = await pg.evaluate(() => window.__esd.idx());
  await pg.evaluate((i) => window.__bgmGo.fire(i), ix.e); const go = await pg.waitForFunction(() => window.__esd.s().run, null, { timeout: 8000 }).then(() => true, () => false);
  await pg.waitForTimeout(300); const s = await pg.evaluate(() => window.__esd.s());
  return { cx, pg, er, ready, go, before, s, asked }; };
/* 크로스페이드 실측 — 장면 시각이 tx − 0.15 · tx + 0.35 를 지날 때 원곡(xo) · 반주(xm) 크기 */
const cross = async (c) => { const tx = c.s.mr.run.tx, at = async (x) => { await c.pg.waitForFunction((x) => { const r = window.__esd.s().mr.run; return r && r.sc >= x; }, x, { timeout: 40000, polling: 15 }); return c.pg.evaluate(() => window.__esd.s().mr.run); };
  const a = await at(tx - 0.15), b = await at(tx + 0.15), z = await at(tx + 0.35); return { 앞: { sc: r4(a.sc), xo: r4(a.xo), xm: r4(a.xm) }, 가운데: { sc: r4(b.sc), 힘: r4(b.xo * b.xo + b.xm * b.xm) }, 뒤: { sc: r4(z.sc), xo: r4(z.xo), xm: r4(z.xm) } }; };
const txOk = (s) => { const r = s.mr.run, p = s.pl; return !!(r && p && Math.abs(r.tx - (p.th - 0.3)) < 0.01 && Math.abs(p.off + (r.tx - p.tm) - (p.H - 0.3)) < 0.01); };
const lab = (c) => String(c.before.lab || '');
try {
  /* ★[MR_DEF_AI_1214 CEO 12/13 22:39 D1] 안 고르면(mr 없음) 올린 곡 = 모노(그 자리) · 추천 곡 = 반주만 — ① 은 «그대로»를 고른 판(mr orig)으로 · ①b · ①c 가 안 고른 판 */
  { const c = await open({ src: 'up', fid: FID }); const m = c.s.mr.run, r = { 준비: [c.ready, c.go], 줄: c.before.line, 칸: lab(c), run: m };
    console.log('  재 본 값 ①b', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ①b 입장 장면이 서지 않았다'); fail++; }
    else ok('①b [MR_DEF_AI_1214] 안 고름 · 올린 곡 — 그 자리 모노(반주 파일 받기 없음) · 점검 줄 «멘트 나올 때 · 모노»', !!m && m.kind === 'soft' && !m.file && c.before.line === '멘트 나올 때 · 모노' && !c.er.length, r);
    await c.cx.close(); }
  { const c = await open({ src: 'rec', k: 'r4' }); const r = { 준비: [c.ready, c.go], 줄: c.before.line, 받기: c.asked };
    console.log('  재 본 값 ①c', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ①c 입장 장면이 서지 않았다'); fail++; }
    else ok("①c [MR_DEF_AI_1214] 안 고름 · 추천 곡 — 반주 파일 받기 'rec:r4-ai'(반주만)", c.asked.includes('rec:r4-ai') && !c.er.length, r);
    await c.cx.close(); }
  /* ★[MR_DEF_AI_1214 · 3-1 12/14 덧] ①d 안 고름 · 연주곡(r3 · ESD_NOVOC) — 반주 파일을 찾지 않고 원곡 그대로 · 점검 줄 «멘트 나올 때 · 그대로» */
  { const c = await open({ src: 'rec', k: 'r3' }); const r = { 준비: [c.ready, c.go], 줄: c.before.line, 받기: c.asked, run: c.s.mr.run };
    console.log('  재 본 값 ①d', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ①d 입장 장면이 서지 않았다'); fail++; }
    else ok("①d [MR_DEF_AI_1214] 안 고름 · 연주곡 r3 — 'rec:r3-ai' 안 찾음 · 그대로", c.asked.includes('rec:r3') && !c.asked.includes('rec:r3-ai') && c.s.mr.run === null && c.before.line === '멘트 나올 때 · 그대로' && !c.er.length, r);
    await c.cx.close(); }
  { const c = await open({ src: 'up', fid: FID, mr: 'orig' }); const r = { 준비: [c.ready, c.go], 줄: c.before.line, 칸: lab(c), run: c.s.mr.run };
    console.log('  재 본 값 ①', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ① 입장 장면이 서지 않았다'); fail++; }
    else ok('① 원곡 그대로(mr orig) — 반주 없이 원곡만 · 점검 줄 «멘트 나올 때 · 그대로» [MR_CONSOLE_1129]', c.s.mr.run === null && c.before.line === '멘트 나올 때 · 그대로' && /0:40 하이라이트 · 받아 둠 · 멘트 나올 때 · 그대로/.test(lab(c)) && !c.er.length, r);
    await c.cx.close(); }
  { const c = await open({ src: 'up', fid: FID, mr: 'ai', mrf: { fid: MRID, a: 20, b: 40.5, st: 'ok' } }, [{ key: 'mumr', id: MRID, name: '입장 반주 · song-day.wav' }], { [MRID]: MRSEG(20, 40.5) });
    const m = c.s.mr.run, r = { 준비: [c.ready, c.go], 줄: c.before.line, 받기: c.asked, run: m, pl: c.s.pl };
    if (c.ready && c.go && m) r.넘김 = await cross(c);
    console.log('  재 본 값 ②', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ② 입장 장면 · 반주가 서지 않았다'); fail++; }
    else if (!m) ok('② 가사 빼고 · 반주 파일이 장면에 걸리지 않았다', false, r);
    else { ok('② 가사 빼고 · 반주 파일 — 파일(스테레오 · 20.5초)로 · 곡 시각 맞춤(mo = off − a) · «멘트 나올 때 · 반주만» [MR_CONSOLE_1129]', !!m && m.kind === 'ai' && m.file && m.ch === 2 && Math.abs(m.dur - 20.5) < 0.05 && Math.abs(m.mo - (c.s.pl.off - 20)) < 0.01 && c.asked.includes(MRID) && c.before.line === '멘트 나올 때 · 반주만' && !c.er.length, r);
      ok('② 크로스페이드 자리 = 곡 시각 H − 0.3(장면 시각 th − 0.3) [MR_CONSOLE_1129]', txOk(c.s), { tx: m.tx, pl: c.s.pl });
      ok('② H − 0.3 전에는 반주만(원곡 0.01 아래) · 0.3초 뒤 원곡만(반주 0.01 아래) · 가운데 같은 힘(합 제곱 0.9 ~ 1.1)', r.넘김.앞.xo < 0.01 && r.넘김.앞.xm > 0.99 && r.넘김.뒤.xo > 0.99 && r.넘김.뒤.xm < 0.01 && r.넘김.가운데.힘 > 0.9 && r.넘김.가운데.힘 < 1.1, r.넘김); }
    await c.cx.close(); }
  { const c = await open({ src: 'up', fid: FID, mr: 'soft' }); const m = c.s.mr.run, r = { 준비: [c.ready, c.go], 줄: c.before.line, run: m, 받기: c.asked };
    let d = null; if (m) { const b = await c.pg.evaluate(() => window.__esd.mrBuf(30000)); if (b) { d = { sr: b.sr, 차이: maxd(b.m, centerRef(b.L, b.R, b.sr)), 원곡과: maxd(b.m, b.L) }; } } r.식 = d;
    console.log('  재 본 값 ③', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ③ 입장 장면 · 잔잔하게가 서지 않았다'); fail++; }
    else { ok('③ 잔잔하게 · 두 분이 올린 곡 — 실시간 ①(모노 · 파일 받기 없음) · «멘트 나올 때 · 모노» · 크로스페이드 H − 0.3 [MR_CONSOLE_1129]', !!m && m.kind === 'soft' && !m.file && m.ch === 1 && Math.abs(m.mo - c.s.pl.off) < 0.01 && txOk(c.s) && c.before.line === '멘트 나올 때 · 모노' && c.asked.length === 1 && !c.er.length, r);
      ok('③ 실시간 잔잔하게 버퍼 = HPF(L − R) + LPF((L + R) / 2) · 4차 버터워스 120 Hz(차이 1e-5 아래 · 원곡과는 다른 소리) [MR_CENTER_ONE]', d && d.차이 < 1e-5 && d.원곡과 > 0.05, d); }
    await c.cx.close(); }
  { const c = await open({ src: 'up', fid: FID, mr: 'ai', mrf: { st: 'studio' } }); const m = c.s.mr.run, r = { 준비: [c.ready, c.go], 줄: c.before.line, 칸: lab(c), run: m };
    if (c.ready && c.go && m) r.넘김 = await cross(c);
    console.log('  재 본 값 ④', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ④ 입장 장면이 서지 않았다'); fail++; }
    else ok('④ 가사 빼고 · 반주 파일 없음(스튜디오가 만들 것) — 실시간 잔잔하게로 · H − 0.3 에서 원곡으로(실측) · «반주만 · 스튜디오가 만들 것 · 지금은 모노로» [MR_CONSOLE_1129]', !!m && m.kind === 'soft' && !m.file && txOk(c.s) && r.넘김.앞.xm > 0.99 && r.넘김.뒤.xo > 0.99 && r.넘김.뒤.xm < 0.01 && c.before.line === '반주만 · 스튜디오가 만들 것 · 지금은 모노로' && lab(c).includes(c.before.line) && !c.er.length, r);
    await c.cx.close(); }
  { const c = await open({ src: 'up', fid: FID, mr: 'ai', mrf: { fid: MRID, a: 30, b: 40.5, st: 'ok' } }, [{ key: 'mumr', id: MRID, name: '입장 반주 · song-day.wav' }], { [MRID]: MRSEG(30, 40.5) });
    const m = c.s.mr.run, r = { 준비: [c.ready, c.go], 줄: c.before.line, mr: c.s.mr.st, run: m, off: c.s.pl && c.s.pl.off };
    console.log('  재 본 값 ⑤', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ⑤ 입장 장면이 서지 않았다'); fail++; }
    else ok('⑤ 가사 빼고 · 반주 파일이 음악 시작 ~ H 를 못 덮음(a 30 > off) — 실시간 잔잔하게로 · «반주 파일 없음 · 모노로» [MR_CONSOLE_1129]', c.s.mr.st === 'ok' && !!m && m.kind === 'soft' && !m.file && txOk(c.s) && c.before.line === '반주 파일 없음 · 모노로' && !c.er.length, r);
    await c.cx.close(); }
  { const c = await open({ src: 'rec', k: 'r4', mr: 'ai' }); const m = c.s.mr.run, r = { 준비: [c.ready, c.go], 줄: c.before.line, 받기: c.asked, mr: c.s.mr.st, run: m };
    console.log('  재 본 값 ⑥', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ⑥ 추천 곡 입장 장면이 서지 않았다'); fail++; }
    else ok("⑥ 추천 곡 · 가사 빼고 · 받기 실패 — 받기 id 'rec:r4-ai' · 실시간 잔잔하게로 · «반주 파일 없음 · 모노로» [MR_CONSOLE_1129]", c.asked.includes('rec:r4') && c.asked.includes('rec:r4-ai') && c.s.mr.st === 'fail' && !!m && m.kind === 'soft' && !m.file && txOk(c.s) && c.before.line === '반주 파일 없음 · 모노로' && !c.er.length, r);
    await c.cx.close(); }
  { const MONO = wav(SEC, 196, 22050).toString('base64'); const c = await open({ src: 'rec', k: 'r4', mr: 'soft' }, [], { 'rec:r4-soft': MONO }); const m = c.s.mr.run, r = { 준비: [c.ready, c.go], 줄: c.before.line, 받기: c.asked, run: m };
    console.log('  재 본 값 ⑦', JSON.stringify(r));
    if (!c.ready || !c.go) { console.log('못 쟀다 — ⑦ 추천 곡 입장 장면이 서지 않았다'); fail++; }
    else ok("⑦ 추천 곡 · 잔잔하게 · 반주 파일(통째) — 받기 id 'rec:r4-soft' · 파일로(곡 시각 그대로 mo = off) · «멘트 나올 때 · 모노» [MR_CONSOLE_1129]", c.asked.includes('rec:r4-soft') && !!m && m.kind === 'soft' && m.file && Math.abs(m.mo - c.s.pl.off) < 0.01 && Math.abs(m.dur - SEC) < 0.1 && txOk(c.s) && c.before.line === '멘트 나올 때 · 모노' && !c.er.length, r);
    await c.cx.close(); }
} catch (e) { console.log('못 쟀다 —', String(e && e.stack || e).slice(0, 500)); fail++; }
await br.close(); srv.close();
console.log(fail ? `entry-mr-console: FAIL ${fail}` : 'entry-mr-console: ok'); process.exit(fail ? 1 : 0);
