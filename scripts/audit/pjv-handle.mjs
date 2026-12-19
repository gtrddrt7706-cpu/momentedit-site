#!/usr/bin/env node
/* ★[PJV_HANDLE_1219 콘솔 회의 A8 · 6-4 #14] 영상은 전날 한 번 고르면 기억(크롬 파일 핸들) — 브라우저 흉내 검사(로그인 없음 · 관리 서버 답 흉내 · 시험 파일)
   ① 크롬 파일 창으로 고르면 물리고 · 파일 «자리»만 예식 팩 저장소 v|<rf>|<칸> 에(영상 바이트 아님 · GAS 요청 0)
   ② 다시 열면(읽기 허락 살아 있음) 누르지 않아도 다시 물림 ③ 허락이 «물어봄»이면 «전날 고른 ○○» + [이어 쓰기] → 한 번에 물림
   ④ 파일을 옮겼으면 «파일을 못 찾았어요 · 다시 골라 주세요» ⑤ 당일 콘솔 주소(rf)가 없으면 종전 파일 고르기(크롬 창 안 씀 · 기억 안 함)
   ⑥ 폰 390 · PC 1280 가로 넘침 없음 · 화면 오류 0
   시험 파일 = 브라우저 개인 저장소(OPFS)에 만든 파일의 핸들(진짜 FileSystemFileHandle) · showOpenFilePicker 만 흉내 · 허락 «물어봄»은 queryPermission 흉내
   PH_CON=<console.html 사본>(깨 보기) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.PH_CON ? path.resolve(process.env.PH_CON) : '';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
let gas = 0;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(404); r.end(); return; }
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = O.applyExample({ course: 'open', digital: false }, 'standard'); S0.on = Object.assign({}, S0.on, { midvid: 1 }); S0.midLen = 1;
const SQ = encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S0))), 'binary').toString('base64'));
const b = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

/* 흉내 — showOpenFilePicker: OPFS 에 v-<n>.webm 을 만들어 그 핸들을 준다 · localStorage __qp='prompt' 면 queryPermission 이 «물어봄» · requestPermission 은 «허락» */
const INIT = () => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; window.__pick = 0; window.__asked = 0;
  window.showOpenFilePicker = async () => { const n = ++window.__pick; const d = await navigator.storage.getDirectory(); const h = await d.getFileHandle('v-' + n + '.webm', { create: true });
    const w = await h.createWritable(); await w.write(new Uint8Array(2048)); await w.close(); return [h]; };
  if (localStorage.getItem('__qp') === 'prompt' && window.FileSystemFileHandle) { FileSystemFileHandle.prototype.queryPermission = async () => 'prompt'; FileSystemFileHandle.prototype.requestPermission = async () => { window.__asked++; return 'granted'; }; } };
const st = (p) => p.evaluate(() => { const s = window.__pjv ? window.__pjv() : null; const v = (k) => (document.getElementById('pjvV-' + k) || {}).textContent || ''; const rb = document.getElementById('pjvR-pre');
  return { st: s && s.st, f: s && s.f, pre: v('pre'), mid: v('mid'), rb: rb ? { hid: rb.hidden, t: rb.textContent } : null, pick: window.__pick, asked: window.__asked, sw: document.documentElement.scrollWidth, vw: innerWidth }; });
const keysOf = (p) => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('me_rite_pack'); r.onsuccess = () => { try { const q = r.result.transaction('f', 'readonly').objectStore('f').getAllKeys(); q.onsuccess = () => ok(q.result.filter((k) => /^v\|/.test(k))); q.onerror = () => ok([]); } catch (e) { ok([]); } }; r.onerror = () => ok([]); }));
const stOf = (s, k) => ((s.st || []).find((x) => x.k === k) || {}).st;
const settle = (p, want) => p.waitForFunction((want) => { const s = window.__pjv && window.__pjv(); if (!s || !s.st) return false; return s.st.every((x) => want.indexOf(x.st) > -1); }, want, { timeout: 15000 }).catch(() => {});

try {
  for (const [W, H] of [[1280, 860], [390, 844]]) {
    const cx = await b.newContext({ viewport: { width: W, height: H } }); await cx.addInitScript(INIT);
    await cx.route(/script\.google\.com/, (rt) => { gas++; rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: '{"result":{"ok":false}}' }); });
    const p = await cx.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message));
    const URL1 = `${BASE}/console.html?S=${SQ}&pjv=1&rf=TPJ&day=0`;
    await p.goto(URL1); await p.waitForTimeout(900); const g0 = gas;
    for (const k of ['pre', 'mid']) { await p.click(`#pjvRow-${k} label.pjv-pick`); }
    await settle(p, ['ok']); let a = await st(p); const ks = await keysOf(p);
    ok(`① ${W} 크롬 파일 창으로 고름 → 두 칸 물림(${stOf(a, 'pre')} · ${stOf(a, 'mid')}) · 자리만 저장 ${ks.join(' · ')} · 창 ${a.pick}번 · GAS 0`, stOf(a, 'pre') === 'ok' && stOf(a, 'mid') === 'ok' && a.pick === 2 && ks.length === 2 && ks.indexOf('v|TPJ|pre') > -1 && gas === g0, a);
    await p.reload(); await p.waitForTimeout(600); await settle(p, ['ok']); a = await st(p);
    ok(`② ${W} 다시 열면(허락 살아 있음) 누르지 않아도 물림 — ${a.pre}`, stOf(a, 'pre') === 'ok' && stOf(a, 'mid') === 'ok' && a.pick === 0 && (a.st || []).every((x) => x.kept), a);
    await p.evaluate(() => localStorage.setItem('__qp', 'prompt')); await p.reload(); await p.waitForTimeout(600); await settle(p, ['wait']); a = await st(p);
    ok(`③ ${W} 허락 «물어봄» → «${a.pre}» · [${a.rb && a.rb.t}]`, stOf(a, 'pre') === 'wait' && /^전날 고른 v-\d\.webm$/.test(a.pre) && a.rb && !a.rb.hid && a.rb.t === '이어 쓰기', a);
    if (await p.$('#pjvR-pre:not([hidden])')) await p.click('#pjvR-pre'); await p.waitForFunction(() => { const s = window.__pjv(); return !!s.st && s.st.find((x) => x.k === 'pre').st === 'ok'; }, null, { timeout: 15000 }).catch(() => {}); a = await st(p);
    ok(`③ ${W} [이어 쓰기] 한 번 → 허락 묻고 물림(${stOf(a, 'pre')}) · 단추 숨음 · 다른 칸은 그대로 기다림(${stOf(a, 'mid')})`, stOf(a, 'pre') === 'ok' && a.asked === 1 && a.rb && a.rb.hid && stOf(a, 'mid') === 'wait', a);
    ok(`⑥ ${W} 가로 넘침 없음(${a.sw}/${a.vw})`, a.sw <= a.vw, a);
    await p.evaluate(async () => { localStorage.removeItem('__qp'); const d = await navigator.storage.getDirectory(); for await (const [n] of d.entries()) await d.removeEntry(n); });
    await p.reload(); await p.waitForTimeout(600); await settle(p, ['lost']); a = await st(p);
    ok(`④ ${W} 파일을 옮겼으면 → «${a.pre}» · [이어 쓰기] 숨고 [파일 고르기] 하나`, stOf(a, 'pre') === 'lost' && /^v-\d\.webm · 파일을 못 찾았어요 · 다시 골라 주세요$/.test(a.pre) && a.rb && a.rb.hid, a);
    const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 3000 }).catch(() => null), p.goto(`${BASE}/console.html?S=${SQ}&pjv=1&day=0`).then(() => p.waitForTimeout(600)).then(() => p.click('#pjvRow-pre label.pjv-pick'))]);
    a = await st(p);
    ok(`⑤ ${W} 당일 콘솔 주소(rf) 없으면 종전 파일 고르기(크롬 창 ${a.pick}번 · 파일 선택 ${fc ? '뜸' : '안 뜸'}) · 기억 없음(${stOf(a, 'pre')})`, a.pick === 0 && !!fc && stOf(a, 'pre') === 'none', a);
    ok(`⑥ ${W} 화면 오류 0`, !er.length, er.slice(0, 3));
    await cx.close();
  }
} finally { await b.close(); srv.close(); }
console.log(fail ? `\n${fail}건 실패` : '\n모두 통과'); process.exit(fail ? 1 : 0);
