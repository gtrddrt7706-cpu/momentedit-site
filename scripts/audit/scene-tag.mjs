// ★[SCENE_TAG_1130 J-1129-226 ③ · 대표님 11/30 20:05 «영상 우측 하단에 각각 나오게» · 20:06 «클릭하면 나오는 영상에»]
//   ① 순간 고르기 칸 목록 아래 «이해를 돕는 연출 장면이에요» 한 줄이 없다(되살리기 금지)
//   ② 칸 썸네일에는 «연출 장면»이 없다
//   ③ 도는 장면 영상(① 창 · ② 장면 칸 · 크게 보기 · 목소리 창)의 오른쪽 아래에 «연출 장면» — 영상이 도는 동안만 · 끝나 깔린 사진에는 없음
//   ④ 글자 11px 안팎 · 영상 틀 안 · 닫기 단추 · 크게 보기 상태 줄과 안 겹침
// 사용: node scripts/audit/scene-tag.mjs [--shot <폴더>]   · 종료 0 초록 · 1 빨강 · 2 브라우저 없음
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch (e) { console.log('skip scene-tag (playwright 없음)'); process.exit(2); }
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const si = process.argv.indexOf('--shot'), SHOT = si > 0 ? process.argv[si + 1] : '';
if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.stat(p, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); r.end(); return; } const ty = T[path.extname(p)] || 'application/octet-stream', rg = q.headers.range;
  if (rg) { const [a, b] = rg.replace('bytes=', '').split('-'); const s = +a, en = b ? Math.min(+b, st.size - 1) : st.size - 1; r.writeHead(206, { 'Content-Type': ty, 'Content-Range': `bytes ${s}-${en}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': en - s + 1 }); fs.createReadStream(p, { start: s, end: en }).pipe(r); }
  else { r.writeHead(200, { 'Content-Type': ty, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' }); fs.createReadStream(p).pipe(r); } }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch(); } catch (e) { console.log('skip scene-tag (브라우저 없음)'); srv.close(); process.exit(2); }
let bad = 0; const ok = (m, c) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const TAGQ = (sel) => (s) => { const box = document.querySelector(s); if (!box) return null; const t = box.querySelector('.scn-tag'), v = box.querySelector('video'); if (!t) return { none: true };
  const r = t.getBoundingClientRect(), b = box.getBoundingClientRect(), cs = getComputedStyle(t);
  return { txt: t.textContent, op: +cs.opacity, fs: parseFloat(cs.fontSize), on: !!(v && v.classList.contains('on')), dR: Math.round(b.right - r.right), dB: Math.round(b.bottom - r.bottom), inside: r.left >= b.left && r.top >= b.top && r.right <= b.right + 0.5 && r.bottom <= b.bottom + 0.5, rect: [r.left, r.top, r.right, r.bottom] }; };
const hit = (a, b) => a && b && !(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]);
for (const W of [390, 1280]) {
  const ctx = await br.newContext({ viewport: { width: W, height: W < 1000 ? 844 : 900 }, deviceScaleFactor: SHOT ? 2 : 1, hasTouch: W < 1000 }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/*', (rt) => rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
  await pg.goto(`http://127.0.0.1:${port}/order-preview.html`); await pg.waitForTimeout(700);
  const nx = async () => { if (await pg.isVisible('#next')) await pg.click('#next'); else await pg.click('.pk-go'); await pg.waitForTimeout(450); };
  const shot = async (n) => { if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${n}-${W}.png`) }); };
  const waitOn = (s) => pg.waitForFunction((s) => { const v = document.querySelector(s + ' video'); return v && v.classList.contains('on'); }, s, { timeout: 8000 }).then(() => true, () => false);
  await nx(); await nx(); await pg.click('[data-fk="opx:family"]'); await pg.waitForTimeout(500);
  const pk = await pg.evaluate(() => ({ note: document.querySelectorAll('.pk-scnote').length, txt: /이해를 돕는 연출 장면/.test(document.body.innerText), tileTag: document.querySelectorAll('.pk-tile .scn-tag, .pk-media .scn-tag').length }));
  ok(`${W} ① 칸 목록 아래 «이해를 돕는 연출 장면이에요» 없음 · ② 칸 썸네일에 «연출 장면» 없음`, pk.note === 0 && !pk.txt && pk.tileTag === 0);
  // ③ ① 창(카드를 눌러 보는 영상)
  await pg.click('[data-fk="pto:candle"]'); const pvOn = await waitOn('#pvM'); await pg.waitForTimeout(450);
  const a = await pg.evaluate(TAGQ(), '#pvM'), x = await pg.evaluate(() => { const b = document.querySelector('#pvSheet .pv-x'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  ok(`${W} ① 창 영상이 돌면 오른쪽 아래 «연출 장면» (${JSON.stringify(a && { op: a.op, fs: a.fs, dR: a.dR, dB: a.dB })})`, pvOn && a && a.txt === '연출 장면' && a.op > 0.9 && a.fs <= 12 && a.inside && a.dR <= 12 && a.dB <= 12);
  ok(`${W} ① 창 «연출 장면»이 닫기 단추와 안 겹침`, a && !hit(a.rect, x));
  await shot('pv-playing');
  const end = await pg.waitForFunction(() => { const v = document.querySelector('#pvM video'); return v && v.duration && (v.currentTime > v.duration - 0.45 || v.ended || v.paused) && { dur: v.duration, t: v.currentTime, paused: v.paused, ended: v.ended, cls: v.className }; }, null, { timeout: 15000, polling: 30 }).then((h) => h.jsonValue(), () => null);
  const a2 = await pg.evaluate(TAGQ(), '#pvM'); await shot('pv-endframe');
  ok(`${W} ① 창 영상 끝 장면까지 «연출 장면» 보임 (${JSON.stringify(a2 && a2.op)})`, end && end.dur && a2 && a2.op > 0.5);
  await pg.waitForFunction(() => { const v = document.querySelector('#pvM video'); return v && (v.ended || v.classList.contains('rest')); }, null, { timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(500);
  const a3 = await pg.evaluate(TAGQ(), '#pvM');
  ok(`${W} ① 창 영상이 끝나 사진이 깔리면 «연출 장면» 없음`, a3 && a3.op < 0.05);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  // ② 하나씩 만들기 장면 칸 · 크게 보기
  await pg.evaluate(() => { S.vsAsked = 1; }); await nx(); await pg.waitForTimeout(800);
  await pg.evaluate(() => { try { lsStop(); } catch (e) {} mkGo('candle'); }); const lvOn = await waitOn('.mk-pg .lv'); await pg.waitForTimeout(450);
  const b = await pg.evaluate(TAGQ(), '.mk-pg .lv');
  ok(`${W} ② 장면 칸 영상이 돌면 오른쪽 아래 «연출 장면» (${JSON.stringify(b && { op: b.op, dR: b.dR, dB: b.dB })})`, lvOn && b && b.txt === '연출 장면' && b.op > 0.9 && b.inside && b.dR <= 12 && b.dB <= 12);
  await shot('mk-playing');
  await pg.evaluate(() => { try { lsStop(); } catch (e) {} lsBig('candle'); }); const bigOn = await waitOn('.lf-vwrap .lv'); await pg.waitForTimeout(450);
  const c = await pg.evaluate(TAGQ(), '.lf-vwrap .lv'), stx = await pg.evaluate(() => [...document.querySelectorAll('.lf-vwrap .lf-stx p')].map((p) => { const r = p.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
  ok(`${W} 크게 보기 영상이 돌면 오른쪽 아래 «연출 장면» · 상태 줄과 안 겹침 (${JSON.stringify(c && { op: c.op, dR: c.dR, dB: c.dB })})`, bigOn && c && c.txt === '연출 장면' && c.op > 0.9 && c.inside && c.dR <= 12 && c.dB <= 12 && !stx.some((s) => hit(c.rect, s)));
  await shot('big-playing');
  await pg.evaluate(() => { try { lsStop(); } catch (e) {} });
  // 목소리 창(_vcUseBody) — 같은 한 곳(_scnTag)을 쓰는지
  const vu = await pg.evaluate(() => { try { const k = Object.keys(VC_USE_WHEN)[0]; const h = _vcUseBody([[k, '', 'candle']], 0); return /<video[^>]*><\/video><span class="scn-tag"[^>]*>연출 장면<\/span>/.test(h) || !/<video/.test(h) ? 'ok' : h.slice(0, 200); } catch (e) { return 'err ' + e.message; } });
  ok(`${W} 목소리 창 장면 영상 뒤에도 «연출 장면»(${vu})`, vu === 'ok');
  ok(`${W} 화면 오류 0 (${errs.slice(0, 2).join(' | ')})`, errs.length === 0);
  await ctx.close();
}
// 정적 — 「AI」 낱말 없음 · 칸 아래 한 줄 되살림 없음
const H = fs.readFileSync(path.join(ROOT, 'order-preview.html'), 'utf8');
ok('정적 — _scnTag 글에 «AI» 낱말 없음 · 칸 아래 한 줄(pk-scnote) 없음', /function _scnTag\(\)\{ return '<span class="scn-tag" aria-hidden="true">연출 장면<\/span>'; \}/.test(H) && !/class="pk-scnote"/.test(H));
await br.close(); srv.close();
console.log(bad ? `SCENE TAG 빨강 ${bad}` : 'SCENE TAG OK');
process.exit(bad ? 1 : 0);
