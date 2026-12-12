#!/usr/bin/env node
/* ★[CON_SERIF_NUM_1212 2026-12-12 2-0 덧말 · 6-0] 당일 콘솔 제목 «하객 맞이 · 시작 10분 전»에서 숫자 «10»만 다른 명조로 보이던 것
   콘솔은 글꼴 파일을 받지 않는다(현장 오프라인) → --serif-ko 앞 둘(Noto Serif KR · 나눔명조)이 없는 기기에서 한글은 다른 글꼴 · 숫자는 기본 명조로 갈라졌다.
   잰다: 콘솔 제목 글꼴(--serif-ko · 굵기 600)로 «시작 10분 전»을 그렸을 때 실제로 쓰인 글꼴이 하나인가(브라우저 CDP getPlatformFontsForNode)
   · 이 기기에 한글 명조가 하나도 없으면 «못 쟀다» 한 줄 + 종료 0(야간 칸이 빨강이 되지 않게 · 갈라질 명조가 없는 기기) · CP_CON=<console.html>(깨 보기) · 0 통과 · 1 실패 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.CP_CON ? path.resolve(process.env.CP_CON) : '';
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': /\.html$/.test(p) ? 'text/html' : /\.js$/.test(p) ? 'text/javascript' : 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
let br; try { br = await pw.chromium.launch(); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
let code = 0;
try {
  const p = await br.newPage();
  await p.route(/script\.google\.com/, (rt) => rt.fulfill({ status: 200, body: '{}' }));
  await p.goto(`http://127.0.0.1:${srv.address().port}/console.html?mode=console&nx=0`, { waitUntil: 'load' });
  const fam = await p.evaluate(() => { const d = document.createElement('div'); d.id = 'serifProbe'; d.style.cssText = 'font-family:var(--serif-ko);font-size:38px;font-weight:600;position:fixed;left:0;top:0;z-index:999';
    d.textContent = '시작 10분 전'; document.body.appendChild(d);
    const h = document.createElement('div'); h.id = 'hasProbe'; h.style.cssText = "font-family:'Noto Serif CJK KR','AppleMyungjo','Batang','Nanum Myeongjo','Noto Serif KR',monospace;font-size:38px;position:fixed;left:0;top:60px"; h.textContent = '시작'; document.body.appendChild(h);   /* 이 기기에 한글 명조가 있나(페이지 목록과 따로) */
    return getComputedStyle(d).fontFamily; });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#serifProbe' });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  const hq = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#hasProbe' });
  const has = (await cdp.send('CSS.getPlatformFontsForNode', { nodeId: hq.nodeId })).fonts;
  const used = fonts.map((f) => f.familyName + ':' + f.glyphCount);
  const t = await p.evaluate(() => getComputedStyle(document.querySelector('#nName')).fontFamily);
  const krSerif = has.some((f) => /Myeong|Myungjo|Serif (CJK )?KR|Batang|바탕|명조/i.test(f.familyName));
  if (!krSerif) { console.log('못 쟀다 — 이 기기에 한글 명조가 없다(' + has.map((f) => f.familyName).join(' · ') + ')'); code = 3; }
  else {
    const one = fonts.length === 1;
    console.log(`${one ? 'ok  ' : 'FAIL'} 콘솔 제목 글꼴 — «시작 10분 전» 한글과 숫자가 한 글꼴(${used.join(' · ')}) · 목록 ${fam}`); if (!one) code = 1;
    const same = /var\(--serif-ko\)|Noto Serif KR/.test(t);
    console.log(`${same ? 'ok  ' : 'FAIL'} 진행 제목(#nName)이 같은 글꼴 목록을 쓴다 → ${t.slice(0, 120)}`); if (!same) code = 1;
  }
} catch (e) { console.log('FAIL 검사 중 예외 ' + e.message); code = 1; }
await br.close(); srv.close();
console.log(code === 0 ? '\n모두 통과' : code === 3 ? '\n재지 못함(넘어감)' : '\n실패 있음'); process.exit(code === 3 ? 0 : code);
