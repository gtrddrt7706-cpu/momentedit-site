#!/usr/bin/env node
/* ★★[SCENE_ONE_LAYER_1130 2026-11-30 J-1129-204 · 대표님 «모바일에서 끌어내리면 문자가 겹치는데 개선해 봐»] 장면 칸 — 밑 그림과 영상이 한 번에 한 벌만 보이는가(크롬 엔진 · 390 · 1280)
   ① ② 하나씩 만들기 순간 카드(.lv) — 영상이 보이는 동안(돌기 전 · 도는 중) 밑 그림(.lv-still) visibility hidden(0.3초 뒤) · 멈춤 · 끝(.rest) = 곧바로 보임 · 다시 돌면 숨김
   ② 영상이 없는 칸(본식 뒤 · 그림만) — 밑 그림이 늘 보인다
   ③ ① 창(.pv-media) — 영상이 .on 일 때만 밑 그림(.pv-still) 숨김 · 빠지면 보임
   ④ 목소리 창 꼴(.mk-vu-img) — ① 과 같은 규칙(같은 틀을 문서에 만들어 잰다)
   ⑤ 칸 = 한 덩어리(isolation isolate) · R1_POLISH_1130 #1 그라데이션(::after)은 그대로
   ★한계: 이 환경에는 WebKit(사파리)이 없다(설치하지 않는다) — 아이폰 튕김 자체는 재지 못한다. 영상 재생도 크롬 빌드가 mp4 를 못 풀 수 있어 재생 이벤트(playing · pause · ended)를 문서에 보내 잰다.
   R1_ROOT=<다른 뿌리>(깨 보기 · main 판이면 ① ③ ④ ⑤ 빨강) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = process.env.R1_ROOT ? path.resolve(process.env.R1_ROOT) : path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await pw.chromium.launch();
for (const W of [390, 1280]) for (const Q of ['', '?embed=1']) {
  const ctx = await b.newContext({ viewport: { width: W, height: W === 390 ? 844 : 900 } }); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/*', (rt) => rt.request().url().startsWith(BASE) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
  await pg.goto(`${BASE}/order-preview.html${Q}`, { waitUntil: 'load' }); await wait(1200);
  await pg.evaluate(async () => { opGoStep('pick'); await new Promise((r) => setTimeout(r, 300)); opEx('standard'); await new Promise((r) => setTimeout(r, 300)); opGoStep('listen'); await new Promise((r) => setTimeout(r, 600)); });
  const vis = (k) => pg.evaluate(async (k) => { _mkGoNow(k); await new Promise((r) => setTimeout(r, 600)); const l = [...document.querySelectorAll('.lv')].find((e) => e.offsetParent); if (!l) return null;
    const st = l.querySelector('.lv-still'), v = l.querySelector('video'), V = () => st ? getComputedStyle(st).visibility : '';
    const fire = async (t, ms) => { if (v) v.dispatchEvent(new Event(t)); await new Promise((r) => setTimeout(r, ms)); return V(); };
    const out = { vid: !!v, iso: getComputedStyle(l).isolation, shade: /linear-gradient/.test(getComputedStyle(l, '::after').backgroundImage), rest0: !!(v && v.classList.contains('rest')), before: V() };   /* ★[SCENE_BEFORE_STATE_1201] 들어온 직후는 영상 상태를 따른다 — 영상이 실제로 도는 브라우저(CI)는 그새 멈춤 · 끝(.rest)일 수 있다 · 그때는 그림 한 벌(visible)이 맞다 */
    if (v) { out.playing = await fire('playing', 450); out.pause = await fire('pause', 30); out.again = await fire('playing', 450); out.ended = await fire('ended', 30); }
    return out; }, k);
  const tag = `${W}${Q || ' 공개'}`;
  for (const k of ['guest', 'entry', 'tribute']) { const r = await vis(k);
    ok(`${tag} ① ${k} 순간 카드 — 영상 보임(돌기 전 · 도는 중) = 밑 그림 숨김 · 멈춤 · 끝 = 곧바로 보임 · 들어온 직후도 그 상태대로 한 벌 · 한 덩어리`, r && r.vid && r.before === (r.rest0 ? 'visible' : 'hidden') && r.playing === 'hidden' && r.pause === 'visible' && r.again === 'hidden' && r.ended === 'visible' && r.iso === 'isolate' && r.shade, r); }
  { const r = await vis('_after'); ok(`${tag} ② 영상 없는 칸(본식 뒤) — 밑 그림 늘 보임`, r && !r.vid && r.before === 'visible', r); }
  if (!Q) { const r = await pg.evaluate(async () => { opGoStep('pick'); await new Promise((r) => setTimeout(r, 400)); opPv('entry'); await new Promise((r) => setTimeout(r, 900));
      const m = document.getElementById('pvM'), st = m && m.querySelector('.pv-still'), v = m && m.querySelector('video.pv-v'); if (!st || !v) return { st: !!st, v: !!v };
      const V = () => getComputedStyle(st).visibility; v.classList.remove('on'); await new Promise((r) => setTimeout(r, 50)); const off = V(); v.classList.add('on'); await new Promise((r) => setTimeout(r, 450)); const on = V(); v.classList.remove('on'); await new Promise((r) => setTimeout(r, 30)); return { off, on, back: V(), iso: getComputedStyle(m).isolation }; });
    ok(`${tag} ③ ① 창 — 영상 .on 일 때만 밑 그림 숨김 · 빠지면 곧바로 보임`, r && r.off === 'visible' && r.on === 'hidden' && r.back === 'visible' && r.iso === 'isolate', r); }
  { const r = await pg.evaluate(async () => { const d = document.createElement('div'); d.className = 'mk-vu-img'; d.innerHTML = '<img class="lv-still" alt=""><video muted playsinline></video>'; document.body.appendChild(d);
      const st = d.querySelector('.lv-still'), v = d.querySelector('video'), V = () => getComputedStyle(st).visibility; await new Promise((r) => setTimeout(r, 450)); const a = V(); v.classList.add('rest'); await new Promise((r) => setTimeout(r, 30)); const b = V();
      const d2 = document.createElement('div'); d2.className = 'mk-vu-img'; d2.innerHTML = '<img src="" alt="">'; document.body.appendChild(d2); const c = getComputedStyle(d2.querySelector('img')).visibility; d.remove(); d2.remove(); return { a, b, c }; });
    ok(`${tag} ④ 목소리 창 꼴 — 영상 보임 = 밑 그림 숨김 · .rest = 보임 · 영상 없는 칸(움직임 줄이기) = 그림 보임`, r.a === 'hidden' && r.b === 'visible' && r.c === 'visible', r); }
  ok(`${tag} pageerror 0`, errs.length === 0, errs);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fail ? `FAIL ${fail}` : 'ok scene-one-layer-1130 전부 통과');
process.exit(fail ? 1 : 0);
