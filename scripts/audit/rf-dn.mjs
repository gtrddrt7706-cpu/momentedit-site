#!/usr/bin/env node
/* ★★[RF_DN_1204 2026-12-04 6-0 명세 J-1129-201 · docs/handoff/dn-console-1130/DESIGN.md §3-1 문구 표 12줄 · 7-8 #1960 반환 꼴] 당일 콘솔 성혼 선언 이름판(dn) · 날짜판(dn2)
   관리 목록(adminRitualFiles)의 dn · dn2 {id, okNow, why} 를 흉내 내어 설정 화면 «소리 파일 확인» 칸 줄과 그 큐에 물리는 소리를 잰다.
   ① okNow 참 + 받아 둠 → «받아 둠» · 'dn:<id>' · 'dn2:<id>' 로 받고 그 큐 소리 = 받은 파일(blob) · 글 카드는 엔진 글(이름 글자 없음)
   ② 받는 중 → «받는 중» ③ 받기 실패 → «받지 못했어요 · 이름 없는 판으로 (코드 L0 · L6)» · 큐 소리 = 기본 녹음
   ④ why 일곱(notMade · making · failed · notChecked · nameChanged · dateChanged · optChanged) + 모르는 값 → «까닭 · 이름 없는 판으로»(코드 없음) · 받지 않음
   ⑤ why 'person' · declHow 'person' → 줄 없음 ⑥ dn 칸 자체가 없음 → 줄 없음(지금 그대로) ⑦ 엔진에 그 큐가 없음 → 줄 없음 · 받지 않음
   ⑧ 받아 둔 뒤 okNow 가 거짓이 되면(다시 받기 · 이름 바뀜) 받아 둔 이름판을 걷고 기본 녹음으로
   CS_CON=<console.html>(깨 보기) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.CS_CON ? path.resolve(process.env.CS_CON) : '';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 700)}`); if (!c) fail++; };
let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }

function wav(sec, sr = 16000) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(3000 * Math.sin(2 * Math.PI * 330 * i / sr)), 44 + i * 2); return b; }
const NARR = wav(0.4), DNW = wav(0.6).toString('base64');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(NARR); return; }
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const SRC = fs.readFileSync(CON || path.join(ROOT, 'console.html'), 'utf8');
/* 이름판 큐 슬러그 — console.html RF_SLUG 한 줄에서 읽는다(1-0 엔진 C안 슬러그가 오면 그 줄만 바뀐다) */
const SL = { dn: (SRC.match(/\bdn: '([^']+)'/) || [])[1] || 'narr-declare-c1', dn2: (SRC.match(/\bdn2: '([^']+)'/) || [])[1] || 'narr-declare-c2' };
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = O.applyExample({ course: 'open', digital: false }, 'standard');
const enc = (S) => encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64'));
const b = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

/* o.L = 목록 덧붙임(dn · dn2) · o.get = 'dn:<id>' → 'ok' | 'gone' | 'abort' | 'slow' · o.how = declHow · o.cue = 엔진에 이름판 큐를 끼운다(기본 참) */
async function open(o) {
  const cx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await cx.addInitScript(({ SL, cue }) => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; if (!cue) return;
    /* 엔진 C안 ①② 큐 흉내 — 성혼 선언 큐 바로 뒤에 두 큐(슬러그만 이름판 자리) · 1-0 엔진이 들어오면 이 흉내 없이도 같은 길 */
    let RC; Object.defineProperty(window, 'RitualCue', { configurable: true, get: () => RC, set: (v) => { const b0 = v.build; v.build = function () { const r = b0.apply(this, arguments), cs = r.cues || [];
      let i = cs.findIndex((c) => c.k === 'declare'); if (i < 0) i = Math.max(0, cs.length - 2);
      const mk = (sl, nm) => Object.assign({}, cs[i], { slug: sl, name: nm, text: '신랑 신부 두 사람은, …', live: null, chain: false });
      cs.splice(i + 1, 0, mk(SL.dn, '성혼 선언 · 증인 청하기'), mk(SL.dn2, '성혼 선언 · 하객 한마디')); return r; }; RC = v; } }); }, { SL, cue: o.cue !== false });
  const p = await cx.newPage(), er = [], asked = [], W = { L: o.L || {} }; p.on('pageerror', (e) => er.push(e.message));
  await p.route('**/*', async (rt) => { const u = rt.request().url(), H = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }; if (u.startsWith(BASE)) return rt.continue();
    if (/script\.google\.com/.test(u)) { let x = {}; try { x = JSON.parse(rt.request().postData() || '{}'); } catch {}
      if (x.fn === 'adminRitualFiles') return rt.fulfill({ status: 200, headers: H, body: JSON.stringify(Object.assign({ ok: true, sup: {}, okMap: {}, files: [] }, W.L)) });
      if (x.fn === 'adminRitualFileGet') { const id = String((x.args || [])[1]); asked.push(id); const g = (o.get || {})[id];
        if (g === 'abort') return rt.abort('failed');
        if (g === 'slow') await new Promise((r) => setTimeout(r, 4000));
        return rt.fulfill({ status: 200, headers: H, body: JSON.stringify(g === 'ok' || g === 'slow' ? { ok: true, id, mime: 'audio/wav', data: DNW } : { ok: false, ecode: 'L0', error: '파일을 찾을 수 없어요.' }) }); } }
    return rt.fulfill({ status: 200, headers: H, body: '{"ok":true}' }); });
  await p.goto(`${BASE}/console.html`); await p.evaluate(() => { localStorage.setItem('me_admin_token', 'T0K'); });
  const S = Object.assign({}, S0, { declHow: o.how == null ? 'narr' : o.how, declPick: 'C' });
  await p.goto(`${BASE}/console.html?S=${enc(S)}&rf=ME0001`); await p.waitForTimeout(o.wait || 1500);
  return { cx, p, er, asked, W };
}
/* 설정 화면 «소리 파일 확인» 칸의 줄 — { 이름: 뒤 글 } · 칸이 숨었는가 */
const rows = (p) => p.evaluate(() => { const o = {}; document.querySelectorAll('#rfChk .kv').forEach((r) => { const k = r.querySelector('.k'), v = r.querySelector('.v'); if (k && k.textContent) o[k.textContent] = v ? v.textContent : ''; }); const s = document.querySelector('#rfSec'); return { o, hid: !s || !!s.hidden }; });
const clip = (p, sl) => p.evaluate((sl) => window.__rfDn.s(sl), sl);
const LN = '성혼 선언 이름판', LD = '성혼 선언 날짜판', OFF = ' · 이름 없는 판으로';

try {
  /* ① 받아 둠 */
  { const c = await open({ L: { dn: { id: 'D1', okNow: true, why: '', st: 'ok', at: '2026-12-04 20:17', n: 1, opt: 'C', err: '' }, dn2: { id: 'D2', okNow: true, why: '' } }, get: { 'dn:D1': 'ok', 'dn2:D2': 'ok' } });
    const r = await rows(c.p), a = await clip(c.p, SL.dn), a2 = await clip(c.p, SL.dn2);
    ok('① okNow 참 + 받아 둠 → «성혼 선언 이름판 · 받아 둠» · «성혼 선언 날짜판 · 받아 둠»(두 줄 따로)', !r.hid && r.o[LN] === '받아 둠' && r.o[LD] === '받아 둠', r);
    ok("① 받기 = adminRitualFileGet(code, 'dn:' + id) · 'dn2:' + id", c.asked.includes('dn:D1') && c.asked.includes('dn2:D2'), c.asked);
    ok('① 그 큐 소리 = 받은 파일(blob · RF_OWN) · 글 카드는 엔진 글(이름 글자를 따로 쓰지 않음)', a.own && a.blob && a2.own && a2.blob && a.txt === '' && a2.txt === '', { a, a2 });
    ok('① 화면에 이름 글자 · 파일 id 없음 · «두 분 소리 · 모두 받아 둠» 줄 안 붙음(이름판은 제 줄)', !/D1|D2/.test(JSON.stringify(r.o)) && !('두 분 소리' in r.o), r.o);
    /* ⑧ 다시 받기 · 이름 바뀜 → 받아 둔 이름판을 걷는다 */
    c.W.L = { dn: { id: 'D1', okNow: false, why: 'nameChanged' }, dn2: { id: 'D2', okNow: true, why: '' } };
    await c.p.evaluate(() => window.__rfDn.again()); await c.p.waitForTimeout(1200);
    const r8 = await rows(c.p), b8 = await clip(c.p, SL.dn), b82 = await clip(c.p, SL.dn2);
    ok('⑧ 받아 둔 뒤 okNow 거짓(이름 바뀜) → «이름이 바뀌었어요 · 이름 없는 판으로» · 받아 둔 이름판을 걷음(기본 녹음) · 날짜판은 그대로', r8.o[LN] === '이름이 바뀌었어요' + OFF && !b8.own && !b8.blob && b82.own && r8.o[LD] === '받아 둠', { r8, b8, b82 });
    ok('①⑧ 화면 오류 0', c.er.length === 0, c.er); await c.cx.close(); }

  /* ② 받는 중 */
  { const c = await open({ L: { dn: { id: 'D1', okNow: true, why: '' } }, get: { 'dn:D1': 'slow' }, wait: 1200 });
    const r = await rows(c.p); ok('② okNow 참 + 받는 중 → «받는 중»', r.o[LN] === '받는 중', r);
    await c.p.waitForTimeout(3600); const r2 = await rows(c.p), a = await clip(c.p, SL.dn);
    ok('② 받으면 «받아 둠» · 이름판', r2.o[LN] === '받아 둠' && a.own, { r2, a }); await c.cx.close(); }

  /* ③ 받기 실패 — 서버 거절(L0) · 연결 끊김(L6 · 기기 보관본도 없음) */
  { const c = await open({ L: { dn: { id: 'D1', okNow: true, why: '' }, dn2: { id: 'D2', okNow: true, why: '' } }, get: { 'dn:D1': 'gone', 'dn2:D2': 'abort' }, wait: 6500 });
    const r = await rows(c.p), a = await clip(c.p, SL.dn), a2 = await clip(c.p, SL.dn2);
    ok('③ 받기 실패 → «받지 못했어요 · 이름 없는 판으로 (코드 L0)» · 연결 끊김 «… (코드 L6)»', r.o[LN] === '받지 못했어요' + OFF + ' (코드 L0)' && r.o[LD] === '받지 못했어요' + OFF + ' (코드 L6)', r);
    ok('③ 큐 소리 = 기본 녹음(이름 없는 판) · 다시 받기 단추', !a.own && !a2.own && await c.p.evaluate(() => !!document.getElementById('rfAgain')), { a, a2 });
    ok('③ 화면 오류 0', c.er.length === 0, c.er); await c.cx.close(); }

  /* ④ 서버 까닭(why) — 코드 없음 · 받지 않음 */
  { const W7 = { notMade: '아직 없어요', making: '만드는 중', failed: '만들지 못했어요', notChecked: '확인 전', nameChanged: '이름이 바뀌었어요', dateChanged: '예식일이 바뀌었어요', optChanged: '문구가 바뀌었어요', zzzNew: '확인 전' };
    const ws = Object.keys(W7);
    for (let i = 0; i < ws.length; i += 2) {
      const c = await open({ L: { dn: { id: 'D' + i, okNow: false, why: ws[i] }, dn2: { id: 'E' + i, okNow: false, why: ws[i + 1] } } });
      const r = await rows(c.p), a = await clip(c.p, SL.dn);
      ok(`④ why ${ws[i]} → «${W7[ws[i]]} · 이름 없는 판으로» · ${ws[i + 1]} → «${W7[ws[i + 1]]} · 이름 없는 판으로»${ws[i + 1] === 'zzzNew' ? '(모르는 값 = 확인 전)' : ''}`, r.o[LN] === W7[ws[i]] + OFF && r.o[LD] === W7[ws[i + 1]] + OFF, r.o);
      ok(`④ ${ws[i]} · ${ws[i + 1]} — 받지 않음 · 코드 없음 · 기본 녹음`, c.asked.length === 0 && !/코드/.test(r.o[LN] + r.o[LD]) && !a.own, { asked: c.asked, a });
      await c.cx.close(); } }

  /* ⑤ 가족 · 지인이 읽음 */
  { const c = await open({ L: { dn: { id: 'D1', okNow: false, why: 'person' }, dn2: { id: 'D2', okNow: false, why: 'person' } } });
    const r = await rows(c.p); ok("⑤ why 'person' → 줄 없음 · 받지 않음", !(LN in r.o) && !(LD in r.o) && c.asked.length === 0, { r, asked: c.asked }); await c.cx.close(); }
  { const c = await open({ how: 'person', L: { dn: { id: 'D1', okNow: true, why: '' }, dn2: { id: 'D2', okNow: true, why: '' } }, get: { 'dn:D1': 'ok', 'dn2:D2': 'ok' } });
    const r = await rows(c.p); ok("⑤ declHow 'person'(okNow 참이 와도) → 줄 없음 · 받지 않음", !(LN in r.o) && !(LD in r.o) && c.asked.length === 0, { r, asked: c.asked }); await c.cx.close(); }

  /* ⑥ dn 칸 자체가 없음(7부 스위치 꺼짐 · 옛 GAS) = 지금 그대로 */
  { const c = await open({ L: {} }); const r = await rows(c.p), a = await clip(c.p, SL.dn);
    ok('⑥ dn · dn2 칸 없음 → 줄 없음 · 칸 숨김(받을 두 분 소리 없는 예식) · 받지 않음 · 기본 녹음', !(LN in r.o) && !(LD in r.o) && r.hid && c.asked.length === 0 && !a.own, { r, asked: c.asked, a });
    ok('⑥ 화면 오류 0', c.er.length === 0, c.er); await c.cx.close(); }

  /* ⑦ 엔진에 이름판 큐가 아직 없음(1-0 C안 슬러그가 main 에 들어오기 전) */
  { const c = await open({ cue: false, L: { dn: { id: 'D1', okNow: true, why: '' }, dn2: { id: 'D2', okNow: true, why: '' } }, get: { 'dn:D1': 'ok', 'dn2:D2': 'ok' } });
    const r = await rows(c.p); ok('⑦ 엔진에 그 큐가 없음 → 줄 없음 · 받지 않음(rfKeys 거름 그대로)', !(LN in r.o) && !(LD in r.o) && c.asked.length === 0, { r, asked: c.asked });
    ok('⑦ 화면 오류 0', c.er.length === 0, c.er); await c.cx.close(); }
} catch (e) { console.log('FAIL 실행 오류 ' + (e && e.stack || e)); fail++; }
await b.close(); srv.close();
console.log(fail ? `rf-dn: ${fail}건 실패` : 'rf-dn: 모두 통과');
process.exit(fail ? 1 : 0);
