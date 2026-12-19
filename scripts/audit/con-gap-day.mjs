#!/usr/bin/env node
/* ★[GAP_DAY_1219 6-4 #2136 A5 · 6-0 02:06 «다른 안»] 실행 검사(실제 크롬 · GAS 는 흉내) — 당일 첫 화면 «빠진 소리 · 대신 무엇»
   ① 두 분 목소리 하나(g1 · 시작 10분 전)를 못 받은 판 → 꼭 칸 두 분 소리 줄 한 줄: «두 분 목소리 · 1개 못 받음 · 시작 10분 전 · 나레이션으로 [다시 받기]»(✕)
      · 있으면 좋음 칸에 같은 일을 말하는 줄 없음(같은 설명 두 곳 금지)
   ② 다 받은 판 → «이 기기에 있음»(✓) · 대신 글 없음
   ③ 예식 팩 꺼짐(rpk=0) → 종전 «1개 못 받음»만
   ⑤ [GAP_SKIP_NAME_1220 0-E #2138 ②] 아예 받지 않은 판(RF_SKIP · 관리자 로그인 없음) → «3개 못 받음 · 하객 입장 때 · 시작 10분 전 · 시작 1분 전 · 나레이션으로»(대신이 같으면 묶음) · ④ ⑤ 는 390 · 820 둘 다(0-E 나중 줄)
   ④ [3-0 02:45 실패 숨기지 않기] 목소리는 다 받고 입장 곡만 못 받은 판 → 꼭 줄 ✕ «두 분 목소리 · 입장 곡 · 1개 못 받음 · 본식 피아노로»(★[GAP_ENTRY_ONCE_1220] 입장 곡은 이름에만 · 0-D · 6-0 03:12)(pckSndOf 가 입장 곡 fail 을 센다 · ESD.st 는 '' · busy · fail · ok 넷뿐이라 대신 글이 있으면 늘 셈 안)
   ★[DAY_K_MIN_1219] 이름 칸은 한 글자씩 꺾이지 않는다(긴 값 + 단추 줄)
   ⑥ [GAP_GROUP_SLASH_1220] 대신이 둘로 갈린 판(g1 + 입장 곡 못 받음) → «2개 못 받음 · 시작 10분 전 · 나레이션으로 / 본식 피아노로» · 390 · 820
   ★[DAY_DOT_END_1220] 어느 줄도 첫 글자가 «·»가 아니다(«·»는 앞 덩이 끝 · 실제 글자 위치로 잼 · ① ④ ⑤)
   ★[DAY_STRIP_WRAP_1220] 아래 띠(«꼭 필요한 것 n개가 안 됐어요») 글도 «·» 덩이째(⑤에서 잼)
   ★[DAY_DOT_WRAP_1219] 첫 화면 줄 글은 «·» 덩이째 줄을 바꾼다(390 «시작 10분 / 전» 갈림 막기)
   (반주 빠짐 gap-mr · gap-smr 의 있으면 좋음 줄은 6-4 rite-pack --gap 이 rpkGapRows 꼴을 잰다 · 이 흉내에선 반주 실패를 만들지 않는다)
   폰 390 · 태블릿 820 · GD_CON=<console.html 사본>(깨 보기) · GD_SHOT=<폴더> · 종료 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.GD_CON ? path.resolve(process.env.GD_CON) : '';
const SHOT = process.env.GD_SHOT ? path.resolve(process.env.GD_SHOT) : '';
let fail = 0; const ok = (m, c, d) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c ? '' : ' → ' + JSON.stringify(d).slice(0, 600))); if (!c) fail++; };
let pw; try { pw = require('playwright'); } catch (e) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const sOf = (k) => { const S = O.applyExample({ course: 'open' }, k); S.course = 'open'; return S; };
const wav = (sec, f, sr = 16000) => { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * f * i / sr)), 44 + i * 2); return b; };
const CLIP = wav(0.6, 330), VW = wav(1.2, 440), SONG = wav(60, 300), FID = 'GAPSONG0123456789abcd';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.mp3$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav', ETag: '"t1"', 'Content-Length': CLIP.length }); r.end(q.method === 'HEAD' ? undefined : CLIP); return; }
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
const d1 = new Date(Date.now() + 86400000), wed = d1.getFullYear() + '-' + ('0' + (d1.getMonth() + 1)).slice(-2) + '-' + ('0' + d1.getDate()).slice(-2);
const VOICE = [{ id: 'V0', key: 'g0', name: 'g0.wav' }, { id: 'V1', key: 'g1', name: 'g1.wav' }, { id: 'V3', key: 'g3', name: 'g3.wav' }];
const gasAns = (q, fail) => { if (fail && q.fn === 'adminRitualFileGet' && [].concat(fail).indexOf((q.args || [])[1]) >= 0) return { ok: false, error: '시험' };
  if (q.fn === 'adminRitualFiles') return { ok: true, wedding: wed, okMap: {}, sup: {}, files: VOICE.concat([{ key: 'mu', id: FID, name: '입장 음악 · day.wav' }]) };
  if (q.fn === 'adminRitualFileGet') return { ok: true, id: (q.args || [])[1], mime: 'audio/wav', data: ((q.args || [])[1] === FID ? SONG : VW).toString('base64') }; return { ok: false, error: '시험' }; };
const S0 = sOf('standard'); S0.names = { groom: '시험신랑', bride: '시험신부' };
const SV = Object.assign(JSON.parse(JSON.stringify(S0)), { guestVoice: 'couple', up: { g0: { id: 'V0' }, g1: { id: 'V1' }, g3: { id: 'V3' } } });
const SE = Object.assign(JSON.parse(JSON.stringify(SV)), { entry: 'A', entryVoice: 'nar', mu: { src: 'up', name: 'day', t: '시험 곡', a: '', dur: 60, hook: 40, typed: null, sid: 'x9', fid: FID } });   // 입장 곡(두 분이 올린 곡)도 있는 판
const b64 = (S) => encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64'));
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
const RX = /두 분 목소리 · 시작 10분 전/;
const look = async (W, H, fail, rpk, S, noTok) => {
  const ctx = await br.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.addInitScript((nt) => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { if (!nt) localStorage.setItem('me_admin_token', 'test'); } catch (e) {} }, !!noTok);
  await ctx.route(/script\.google\.com/, (rt) => { const b = JSON.parse(rt.request().postData() || '{}'); setTimeout(() => rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result: gasAns(b, fail) }) }).catch(() => {}), b.fn === 'adminRitualFileGet' ? 300 : 0); });
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`${base}/console.html?mode=console&rf=TGAP${rpk ? '' : '&rpk=0'}&S=${b64(S || SV)}`);
  const rd = () => pg.evaluate(() => { const f = (id) => [].map.call(document.querySelectorAll(id + ' .dln'), (d) => ({ st: d.getAttribute('data-st'), k: (d.querySelector('.k') || {}).textContent || '', v: (d.querySelector('.v') || {}).textContent || '', kh: Math.round(((d.querySelector('.k') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect()).height), rh: Math.round(d.getBoundingClientRect().height), vh: Math.round(((d.querySelector('.v') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect()).height) }));
    const W = [].filter.call(document.querySelectorAll('#day .dln .dkw'), (w) => w.offsetParent && w.getClientRects().length > 1).map((w) => w.textContent);
    const DS = []; [].forEach.call(document.querySelectorAll('#day .dln .k, #day .dln .v, #dayStrip'), (el) => { if (!el.offsetParent) return; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), ch = []; let n; while ((n = tw.nextNode())) for (let i = 0; i < n.data.length; i++) { if (/\s/.test(n.data[i])) continue; const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getBoundingClientRect(); if (r.width || r.height) ch.push({ c: n.data[i], t: Math.round(r.top) }); }
      ch.forEach((x, i) => { if ((x.c === '·' || x.c === '/') && i && ch[i - 1].t < x.t - 4) DS.push(el.textContent); }); });   // [DAY_DOT_END_1220] 줄 첫 글자가 «·»인 칸
    const SW = [].filter.call(document.querySelectorAll('#dayStrip .dkw'), (w) => w.offsetParent && w.getClientRects().length > 1).map((w) => w.textContent), st = document.querySelector('#dayStrip');
    return { must: f('#dayMust'), nice: f('#dayNice'), wrap: W, dkw: document.querySelectorAll('#day .dln .dkw').length, strip: st && !st.hidden ? st.textContent : '', swrap: SW, sdkw: document.querySelectorAll('#dayStrip .dkw').length, dotStart: DS, numCut: [].filter.call(document.querySelectorAll('#day .dkw'), (w) => /\d \/$/.test(w.textContent)).map((w) => w.textContent), numRow: [].filter.call(document.querySelectorAll('#day .dln .v, #dayStrip'), (v) => /\d \/ \d/.test(v.textContent)).length, out: [].filter.call(document.querySelectorAll('#day .dln, #day .dln *'), (x) => x.offsetParent && x.getBoundingClientRect().right > document.documentElement.clientWidth + 1).map((x) => x.className + ':' + (x.textContent || '').slice(0, 20)) }; });
  let s = { must: [], nice: [] };
  for (let z = 0; z < 60; z++) { await pg.waitForTimeout(250); s = await rd(); const o = s.must.find((x) => /두 분/.test(x.k)); if (o && (o.st === 'ok' || o.st === 'no')) break; }
  await pg.waitForTimeout(1800); s = await rd();   // 팩 칸 · 첫 화면은 1.5초마다 다시 센다
  if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await pg.evaluate(() => { const n = document.querySelector('#dayMust'); if (n) n.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(SHOT, `gap-${noTok ? 'skip' : Array.isArray(fail) ? 'two' : fail ? 'fail' : 'ok'}${rpk ? '' : '-rpk0'}${S === SE ? '-entry' : ''}-${W}.png`) }); }
  await ctx.close(); return { s, errs };
};
try {
  const OWN = (s) => s.must.find((x) => /^두 분 목소리/.test(x.k));
  for (const [W, H] of [[390, 844], [820, 1180]]) {
    const a = await look(W, H, 'V1', true), o = OWN(a.s);
    ok(`① ${W} g1 못 받음 → 꼭 칸 한 줄 «두 분 목소리 · 1개 못 받음 · 시작 10분 전 · 나레이션으로»(✕) — ${o ? o.k + ' · ' + o.v : '없음'}`, !!o && o.st === 'no' && o.v === '1개 못 받음 · 시작 10분 전 · 나레이션으로', a.s.must);
    ok(`① ${W} 있으면 좋음 칸엔 같은 일 줄 없음(같은 설명 두 곳 금지)`, !a.s.nice.some((x) => /두 분 목소리|나레이션으로/.test(x.k + x.v)), a.s.nice);
    if (W === 390) ok('① 390 «·» 덩이 안에서 줄이 갈리지 않음 [DAY_DOT_WRAP_1219]', a.s.dkw >= 3 && !a.s.wrap.length, { wrap: a.s.wrap, dkw: a.s.dkw });
    ok(`① ${W} 줄 첫 글자가 «·»인 칸 없음 [DAY_DOT_END_1220]`, !a.s.dotStart.length, a.s.dotStart);
    ok(`① ${W} 숫자 사이 « / »(배경 음악 n / m 등)는 덩이를 가르지 않음 [3-0 04:05] — 숫자 줄 ${a.s.numRow}개`, a.s.numRow >= 1 && !a.s.numCut.length, { numRow: a.s.numRow, numCut: a.s.numCut });
    ok(`① ${W} 이름 «두 분 목소리» 한 줄 · 줄 높이 120px 안 [DAY_K_MIN_1219]`, !!o && o.kh <= 24 && o.rh <= 120, o);
    { const pk = a.s.must.find((x) => /^예식 팩/.test(x.k)); ok(`① ${W} 이웃 줄 «예식 팩 · 아직 받지 않았어요» 값 한 줄 그대로`, !!pk && pk.vh <= 24 && pk.kh <= 24, pk); }
    ok(`① ${W} 화면 오류 0`, !a.errs.length, a.errs.slice(0, 3));
    if (W === 390) { const b = await look(W, H, '', true), ob = OWN(b.s); ok('② 390 다 받음 → «이 기기에 있음»(✓) · 대신 글 없음', !!ob && ob.st === 'ok' && ob.v === '이 기기에 있음', b.s.must);
      const c = await look(W, H, 'V1', false), oc = OWN(c.s); ok('③ 390 예식 팩 꺼짐(rpk=0) → 종전 «1개 못 받음»만', !!oc && oc.v === '1개 못 받음', c.s.must); }
    {
      /* ④ 3-0 02:45 «실패 숨기지 않기» — 두 분 목소리는 다 받고 입장 곡만 못 받은 판: 두 분 소리 줄(꼭)이 ✕ 로 세고 «입장 곡 · 본식 피아노로»를 붙인다 */
      const e0 = await look(W, H, '', true, SE), oe0 = OWN(e0.s); ok(`④ ${W} 입장 곡 있는 판 · 다 받음 → «두 분 목소리 · 입장 곡 · 이 기기에 있음»(✓) — ${oe0 ? oe0.k + ' · ' + oe0.v : '없음'}`, !!oe0 && oe0.st === 'ok' && /입장 곡/.test(oe0.k), e0.s.must);
      const e = await look(W, H, FID, true, SE), oe = OWN(e.s); ok(`④ ${W} 목소리 다 받음 · 입장 곡만 못 받음 → 꼭 줄 ✕ «두 분 목소리 · 입장 곡 · 1개 못 받음 · 본식 피아노로»(입장 곡 한 번 [GAP_ENTRY_ONCE_1220]) — ${oe ? oe.k + ' · ' + oe.v : '없음'}`, !!oe && oe.st === 'no' && oe.v === '1개 못 받음 · 본식 피아노로' && (oe.k + ' · ' + oe.v).split('입장 곡').length === 2, e.s.must);
      ok(`④ ${W} 줄 첫 글자가 «·»인 칸 없음 · 아래 띠도 «입장 곡» 한 번 [DAY_DOT_END_1220]`, !e.s.dotStart.length && e.s.strip.split('입장 곡').length === 2, { dotStart: e.s.dotStart, strip: e.s.strip });
      ok(`④ ${W} 입장 곡만 못 받음 → 있으면 좋음에 같은 일 없음 · 오류 0`, !e.s.nice.some((x) => /입장 곡|피아노/.test(x.k + x.v)) && !e.errs.length, { nice: e.s.nice, errs: e.errs }); }
    /* ⑥ [GAP_GROUP_SLASH_1220 3-0 · 0-E #2140 나중 줄] 대신이 둘로 갈린 판(g1 못 받음 + 입장 곡 못 받음) → 묶음 사이 « / » */
    { const g = await look(W, H, ['V1', FID], true, SE), og = OWN(g.s), want = '2개 못 받음 · 시작 10분 전 · 나레이션으로 / 본식 피아노로';
      ok(`⑥ ${W} 대신 둘 → 꼭 줄 ✕ «${want}» — ${og ? og.v : '없음'}`, !!og && og.st === 'no' && og.v === want, g.s.must);
      ok(`⑥ ${W} 줄 첫 글자 «·» · «/» 없음 · 단추 화면 안 · 덩이 안 줄바꿈 없음 · 있으면 좋음에 같은 일 없음 · 오류 0`, !g.s.dotStart.length && !g.s.out.length && !g.s.wrap.length && !g.s.swrap.length && !g.s.nice.some((x) => /나레이션으로|피아노/.test(x.k + x.v)) && !g.errs.length, { dotStart: g.s.dotStart, out: g.s.out, wrap: g.s.wrap, swrap: g.s.swrap, nice: g.s.nice, errs: g.errs }); }
    /* ⑤ [GAP_SKIP_NAME_1220 0-E #2138 ②] 아예 받지 않은 판(관리자 로그인 없음 · RF_SKIP notok) → 이름 없이 «3개 못 받음»만이 아니라 «무엇 · 대신 무엇» (대신이 같은 자리는 묶어 한 번) */
    { const k = await look(W, H, '', true, SV, true), ok5 = OWN(k.s), want = '3개 못 받음 · 하객 입장 때 · 시작 10분 전 · 시작 1분 전 · 나레이션으로';
      ok(`⑤ ${W} 받지 않음(로그인 없음) → 꼭 줄 ✕ «${want}» — ${ok5 ? ok5.v : '없음'}`, !!ok5 && ok5.st === 'no' && ok5.v === want, k.s.must);
      ok(`⑤ ${W} 있으면 좋음에 같은 일 없음 · «·» 덩이 안 줄바꿈 없음 · 오류 0`, !k.s.nice.some((x) => /두 분 목소리|나레이션으로/.test(x.k + x.v)) && !k.s.wrap.length && !k.errs.length, { nice: k.s.nice, wrap: k.s.wrap, errs: k.errs }); 
      ok(`⑤ ${W} 아래 띠 글 그대로 · «·» 덩이 안 줄바꿈 없음 [DAY_STRIP_WRAP_1220]`, k.s.strip.indexOf('두 분 목소리 · ' + want) >= 0 && k.s.sdkw >= 5 && !k.s.swrap.length && !k.s.dotStart.length, { strip: k.s.strip, swrap: k.s.swrap, sdkw: k.s.sdkw, dotStart: k.s.dotStart }); }
  }
} catch (e) { ok('실행 ' + e.message, false); }
await br.close(); srv.close();
console.log(fail ? `빨강 ${fail}` : '모두 초록'); process.exit(fail ? 1 : 0);
