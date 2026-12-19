#!/usr/bin/env node
/* ★★[CONSOLE_NEXT_TEXT_1130 2026-11-30 6-0 명세 J-1129-126 · 기획서 ③-1] 당일 콘솔 진행 화면(진행자) — 다음 멘트 글 · 누를 때 · 전체 순서 · 끝 예상
   ① 1280 · 정석 코스를 «다음»만으로 처음부터 끝까지 넘기며 매 순서마다
      «다음» 칸 멘트 글(#u1Nx) = 그 큐의 c.text 글자 그대로(엔진을 따로 지어 비교 · 글 없는 큐는 «말 없음 · 음악만») ·
      누를 때(#u1Hn) = «누를 때 · » + c.hint(없으면 빈 줄) · «다음» 칸 높이가 순서마다 같다(흔들리지 않게)
   ② 1280 · 전체 순서 — 블록 이름 단위(이어진 묶음) 개수 · 지금 블록 강조(.cur) · 지난 블록 흐림(.done) · 한 번 누르면 움직이지 않고 두 번째에 그 블록 첫 큐로(fire)
   ③ 끝 예상 — 시작 전(개식 시각 없음) «끝 예상 HH:MM» = 지금 + 모든 큐 est(+ 사람 구간 est) (±1분) · 개식 시각을 넣으면 시각 큐 앞으로 당기지 않는다
   ④ 390 · 전체 순서는 숨고(시트 그대로) · 머리 줄 한 줄(같은 줄 · 꺾인 칸 없음)
   ⑤ 고객 화면(embed=1) — 새 칸(#u1x · #ord · #bEta)이 하나도 안 보이고 · «다음» 칸 글은 종전 그대로(멘트 글 · 누를 때 없음)
   ⑥ [NX_DEFAULT_ON_1130] 기본은 켜짐 · 되돌릴 길 ?nx=0 = 옛 화면과 같음(옛 기대 «?nx 없음 = 꺼짐»은 은퇴) — body.nx 없음 · 새 칸 셋 숨김 · «다음» 칸 작은 글에 누를 때가 종전처럼 붙음 · 시계 HH:MM:SS 글자만 ·
      CN_BASE=<옛 console.html> 을 주면 옛 판과 1280 · 390 실렌더 화소까지 같은지(로컬 깨 보기용 · CI 는 위 넷)
   ①~⑤ 는 스위치를 켠 주소(?nx=1)로 잰다 · CN_CON=<console.html>(깨 보기) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.CN_CON ? path.resolve(process.env.CN_CON) : '';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };

/* [ORD_TIDY_1215] 전체 순서 기대 — 엔진 blockN 이 이어지면 한 블록 · 바로 앞앞 블록과 같은 이름이 다시 오면 그 자리부터 «A · B» 한 줄 · «부모님 헌정»은 카드 이름이 «부모님께 인사…»면 그 말로 */
function ordB(E) { const nm = (c) => (c.blockN === '부모님 헌정' && E.some((q) => q.blockN === '부모님 헌정' && /^부모님께 인사/.test(q.name || ''))) ? '부모님께 인사' : c.blockN, out = [];
  E.forEach((c, i) => { const n = nm(c), L = out[out.length - 1];
    if (L && L.ns.includes(n)) { L.j = i; return; }
    const P = out.length >= 2 && out[out.length - 2].ns.includes(n) ? out[out.length - 2] : null;
    if (P) { const q = out.pop(); q.ns.forEach((x) => { if (!P.ns.includes(x)) P.ns.push(x); }); P.n = P.ns.join(' · '); P.j = i; return; }
    out.push({ n, ns: [n], i, j: i }); });
  return out; }let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }

/* 짧은 소리(0.6초) — 나레이션 mp3 를 대신해 검사가 빨리 돈다 */
function wav(sec, sr = 16000) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(4000 * Math.sin(2 * Math.PI * 330 * i / sr)), 44 + i * 2); return b; }
const SHORT = wav(0.6);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
let BASEFILE = '';
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__base.html' && BASEFILE) { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(fs.readFileSync(BASEFILE)); return; }
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(SHORT); return; }
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = { course: 'open', digital: false }; O.applyExample(S0, 'standard');   /* 정석 코스(기획서 확인 항목 «정석 코스를 처음부터 끝까지») */
const SQ = Buffer.from(unescape(encodeURIComponent(JSON.stringify(S0))), 'binary').toString('base64');

const b = await pw.chromium.launch();
async function open(w, h, qs) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${BASE}/console.html?${qs}&S=${encodeURIComponent(SQ)}`, { waitUntil: 'load' }); await p.waitForTimeout(600);
  return { p, errs };
}
/* 콘솔과 같은 S 로 엔진을 따로 지어 기대값을 낸다(콘솔 화면 글과 독립) */
const ENG = (p) => p.evaluate((S) => { const R = RitualCue.build(JSON.parse(JSON.stringify(S)), { mode: 'console' });
  return R.cues.map((c) => ({ name: c.name, text: c.text || '', hint: c.hint || '', blockN: c.blockN || c.name, est: c.est || 0, live: c.live ? (c.live.est || 0) : 0, fire: c.fire, atMin: c.atMin, slug: c.slug })); }, S0);
const st = (p) => p.evaluate(() => { const g = (s) => document.querySelector(s); const u1 = g('#u1');
  return { pos: g('#bPos').textContent, nx: g('#u1Nx').textContent, hn: g('#u1Hn').textContent, u1h: Math.round(u1.getBoundingClientRect().height), u1x: getComputedStyle(g('#u1x')).display,
    ord: getComputedStyle(g('#ord')).display, eta: g('#bEta').hidden ? '' : g('#bEta').textContent, nm: g('#u1 .nm').textContent, gap: Math.round(g('#u1Nx').getBoundingClientRect().top - g('#u1 .nm').getBoundingClientRect().bottom),
    rows: [...document.querySelectorAll('#ordL .ob')].map((e) => ({ t: e.querySelector('.t').textContent, c: e.className })), barH: Math.round(g('.bar').getBoundingClientRect().height),
    barRow: (() => { const K = [...g('.bar').children].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 4), mid = K.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
      return { spread: Math.round(Math.max(...mid) - Math.min(...mid)), tall: K.filter((e) => e.getClientRects().length && (e.tagName === 'BUTTON' ? (() => { const rg = document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].filter((x) => x.width > 1 && x.height > 6).map((x) => Math.round(x.top))).size > 1; })() : e.getBoundingClientRect().height > 20)).map((e) => e.id || e.className) }; })() }; });
const hhmm = (t) => { const d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };

try {
  /* ── ③ 끝 예상(시작 전) · ① ② ── */
  { const { p, errs } = await open(1280, 800, 'mode=console&nx=1');
    const E = await ENG(p);
    await p.click('#go'); await p.waitForTimeout(500);
    const t0 = Date.now(), want = t0 + E.reduce((a, c) => a + (c.est + c.live) * 1000, 0), s0 = await st(p);
    const okEta = [hhmm(want - 60000), hhmm(want), hhmm(want + 60000)].some((x) => s0.eta === '끝 예상 ' + x);
    ok('③ 시작 전 «끝 예상 HH:MM» = 지금 + 모든 큐 est(+ 사람 구간 est) (±1분)', okEta, { eta: s0.eta, want: hhmm(want) });
    /* 블록 = 이어진 같은 blockN 묶음 */
    const BL = ordB(E);   // ★[ORD_TIDY_1215 0-D 12/14] 옛 기대(이어진 blockN 그대로)를 새 기대로 — 엇갈린 같은 이름은 한 줄 · 새 코스 «부모님께 인사»
    ok('② 전체 순서가 PC(1280)에 늘 보인다', s0.ord === 'flex', s0.ord);
    ok('② 블록 이름 단위 · 이어진 묶음 개수와 이름이 엔진과 같다', JSON.stringify(s0.rows.map((r) => r.t)) === JSON.stringify(BL.map((x) => x.n)), { got: s0.rows.map((r) => r.t), want: BL.map((x) => x.n) });
    /* ① 처음부터 끝까지 «다음»만으로 — 시작 전(첫 큐가 다음) 포함 */
    const seen = [], hs = new Set(); let gapBad = [], noHint = 0; let bad = [], badH = [], badCur = [], steps = 0, lastPos = '';
    for (let k = 0; k < 80; k++) {
      const s = await st(p); const ci = s.pos.startsWith('0 /') ? -1 : (+s.pos.split(' / ')[0] - 1);
      if (s.pos !== lastPos) { lastPos = s.pos; steps++;
        const n1 = E[ci + 1];
        if (n1) { const wantNx = n1.text || '말 없음 · 음악만', wantHn = n1.hint ? '누를 때 · ' + n1.hint : '';
          if (s.nx !== wantNx) bad.push({ i: ci + 1, name: n1.name, got: s.nx.slice(0, 40), want: wantNx.slice(0, 40) });
          if (s.hn !== wantHn) badH.push({ i: ci + 1, got: s.hn, want: wantHn });
          if (!n1.hint) { noHint++; if (s.gap > 16) gapBad.push({ i: ci + 1, name: n1.name, gap: s.gap }); }
          hs.add(s.u1h); seen.push(ci + 1); }
        if (ci >= 0) { const bk = BL.findIndex((x) => ci >= x.i && ci <= x.j), row = s.rows[bk];
          const doneOk = s.rows.every((r, q) => q < bk ? / done/.test(r.c) : !/ done/.test(r.c));
          if (!row || !/ cur/.test(row.c) || !doneOk) badCur.push({ ci, bk, rows: s.rows.map((r) => r.c) }); }
      }
      if (ci >= E.length - 1) break;
      const dis = await p.evaluate(() => document.querySelector('#mBtn').disabled);
      if (!dis) await p.click('#mBtn').catch(() => {});
      await p.waitForTimeout(900);
    }
    ok(`① «다음»만으로 끝까지 넘겼다(본 순서 ${seen.length} / 큐 ${E.length})`, seen.length >= E.length - 2 && seen.includes(E.length - 1), { seen, n: E.length });
    ok('① «다음» 칸 멘트 글 = 그 큐의 c.text 글자 그대로(쉼표까지 · 글 없는 큐는 «말 없음 · 음악만»)', bad.length === 0, bad.slice(0, 4));
    ok('① 누를 때 한 줄 = «누를 때 · » + c.hint(없으면 비움)', badH.length === 0, badH.slice(0, 4));
    ok('① «다음» 칸 높이가 순서마다 같다(글 길이 · 누를 때 유무와 상관없이)', hs.size === 1, [...hs]);
    ok(`① [NX_HN_FOLD_1130] 누를 때가 없는 큐(${noHint}곳)는 빈 두 줄을 접어 멘트 글이 이름 바로 아래(16px 안)`, noHint > 0 && gapBad.length === 0, gapBad.slice(0, 3));
    ok('② 지금 블록 강조(.cur) · 앞 블록만 흐림(.done)', badCur.length === 0, badCur.slice(0, 2));
    ok('①② 페이지 오류 없음', errs.length === 0, errs.slice(0, 3));
    await p.close(); }

  /* ── ② 두 번 눌러야 움직인다 ── */
  { const { p } = await open(1280, 800, 'mode=console&nx=1');
    await p.click('#go'); await p.waitForTimeout(400);
    const rows = await p.$$('#ordL .ob'), k = 3;
    await rows[k].click(); await p.waitForTimeout(500);
    const a = await st(p);
    ok('② 한 번 누름 — 움직이지 않고 «한 번 더 누르면 이동»', a.pos.startsWith('0 /') && /한 번 더/.test(a.rows[k] ? (await p.$eval(`#ordL .ob:nth-child(${k + 1}) .d`, (e) => e.textContent)) : ''), a.pos);
    await rows[k].click(); await p.waitForTimeout(700);
    const E = await ENG(p), BL = ordB(E);   // [ORD_TIDY_1215]
    const c2 = await st(p);
    ok('② 두 번째 누름 — 그 블록 첫 큐로(시트 점프와 같은 fire)', c2.pos.startsWith((BL[k].i + 1) + ' /'), { pos: c2.pos, want: BL[k].i + 1 });
    await p.close(); }

  /* ── ③ 개식 시각 — 시각 큐 앞으로 당기지 않는다 ── */
  { const { p } = await open(1280, 800, 'mode=console&nx=1');
    const E = await ENG(p), d = new Date(Date.now() + 60 * 60000), tv = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    await p.evaluate((v) => { document.querySelector('#tStart').value = v; }, tv); await p.click('#go'); await p.waitForTimeout(500);
    const sa = new Date(); sa.setHours(d.getHours(), d.getMinutes(), 0, 0); let t = Date.now();   /* 콘솔과 같은 규칙 — 개식 시각 HH:MM 은 «오늘»(자정을 넘는 시각에 돌면 지난 시각이 된다 · 23:08 UTC CI 에서 «내일»로 셈해 어긋났다) */
    E.forEach((c) => { if (c.fire === 'clock' && c.atMin != null) t = Math.max(t, sa.getTime() + c.atMin * 60000); t += (c.est + c.live) * 1000; });
    const s = await st(p);
    ok('③ 개식 시각을 넣으면 시각 큐(−10 · −5 · −1 · 0분)를 그 시각보다 앞당기지 않는다(±1분)', [hhmm(t - 60000), hhmm(t), hhmm(t + 60000)].some((x) => s.eta === '끝 예상 ' + x), { eta: s.eta, want: hhmm(t) });
    await p.close(); }

  /* ── ④ 390 ── */
  { const { p } = await open(390, 844, 'mode=console&nx=1');
    await p.click('#go'); await p.waitForTimeout(500); await p.click('#mBtn'); await p.waitForTimeout(800);
    const s = await st(p);
    ok('④ 390 — 전체 순서는 숨는다(≡ 큐 목록 시트 그대로)', s.ord === 'none', s.ord);
    ok('④ 390 — 머리 줄 한 줄(칸들이 같은 줄 · 글이 두 줄로 꺾인 칸 없음 · 끝 예상이 들어와도 · 단추는 높이(누름 자리 44 · 48)가 아니라 글 줄 수로 잰다 [BAR_TALL_44_1219 · 누름 높이는 #2132 EMG_MENU_1219])', s.barRow.spread <= 4 && s.barRow.tall.length === 0, s.barRow);
    ok('④ 390 — 다음 멘트 · 누를 때는 보인다', s.u1x !== 'none' && s.nx.length > 0, s);
    await p.close(); }

  /* ── ⑤ 고객 화면 ── */
  { const { p, errs } = await open(390, 844, 'mode=preview&embed=1&nx=1');
    await p.click('#giGo').catch(() => {}); await p.waitForTimeout(2500);
    const s = await st(p);
    ok('⑤ 고객 화면 — 새 칸(다음 멘트 · 누를 때 · 전체 순서 · 끝 예상)이 하나도 안 보인다', s.u1x === 'none' && s.ord === 'none' && s.eta === '' && !(await p.isVisible('#bEta')), s);
    ok('⑤ 고객 화면 «다음» 칸은 순서 이름 + 길이만(누를 때 · 번호 · 멘트 글 없음)', !/누를 때|번|녹음 없음/.test(s.nm), s.nm);
    ok('⑤ 페이지 오류 없음', errs.length === 0, errs.slice(0, 3));
    await p.close(); }

  /* ── ⑥ 스위치 꺼짐 = 지금 화면 ── */
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const { p, errs } = await open(w, h, 'mode=console&nx=0');
    await p.click('#go'); await p.waitForTimeout(400);
    for (let i = 0; i < 4; i++) { await p.click('#mBtn'); await p.waitForTimeout(700); }
    const E = await ENG(p), s = await st(p), ci = +s.pos.split(' / ')[0] - 1, n1 = E[ci + 1];
    const v = await p.evaluate(() => ({ nx: document.body.classList.contains('nx'), clk: document.querySelector('#bClock').innerHTML, eta: getComputedStyle(document.querySelector('#bEta')).display }));
    ok(`⑥ ${w} 스위치 꺼짐 — body.nx 없음 · 새 칸 셋(다음 멘트 · 전체 순서 · 끝 예상) 숨김`, !v.nx && s.u1x === 'none' && s.ord === 'none' && v.eta === 'none', { v, s: { u1x: s.u1x, ord: s.ord } });
    ok(`⑥ ${w} 스위치 꺼짐 — «다음» 칸 작은 글에 누를 때가 종전처럼 붙는다`, !n1 || !n1.hint || s.nm.includes(' · ' + n1.hint), { nm: s.nm, hint: n1 && n1.hint });
    ok(`⑥ ${w} 스위치 꺼짐 — 시계는 HH:MM:SS 글자만(종전 식)`, /^\d\d:\d\d:\d\d$/.test(v.clk), v.clk);
    ok(`⑥ ${w} 페이지 오류 없음`, errs.length === 0, errs.slice(0, 3));
    await p.close();
  }
  if (process.env.CN_BASE) {   /* 옛 판과 화소 비교 — 같은 서버에 /__base.html 로 옛 판을 싣고 같은 순서를 밟는다(시계 · 진행 막대는 가린다) */
    BASEFILE = path.resolve(process.env.CN_BASE);
    for (const [w, h] of [[1280, 800], [390, 844]]) {
      const shot = async (file) => { const p = await b.newPage({ viewport: { width: w, height: h } });
        await p.goto(`${BASE}/${file}?mode=console${file === 'console.html' ? '&nx=0' : ''}&S=${encodeURIComponent(SQ)}`, { waitUntil: 'load' }); await p.waitForTimeout(500);
        await p.click('#go'); await p.waitForTimeout(400); for (let i = 0; i < 4; i++) { await p.click('#mBtn'); await p.waitForTimeout(700); }
        const img = await p.screenshot({ mask: [p.locator('#bClock'), p.locator('#nProg'), p.locator('.tm'), p.locator('#mePreviewBar')], animations: 'disabled' }); await p.close(); return img; };
      const a = await shot('console.html'), c = await shot('__base.html');
      ok(`⑥ ${w} 스위치 꺼짐 — 옛 판(CN_BASE)과 실렌더 화소가 같다(시계 · 진행 막대 가림)`, a.equals(c), { a: a.length, c: c.length });
    }
  }

  /* ── ⑧ [NX_DEFAULT_ON_1130] 주소에 nx 가 없어도 진행자 화면은 켜짐 · 고객 화면은 그대로 ── */
  { const { p, errs } = await open(1280, 800, 'mode=console'); await p.click('#go'); await p.waitForTimeout(400);
    const v = await p.evaluate(() => ({ nx: document.body.classList.contains('nx'), u1x: getComputedStyle(document.querySelector('#u1x')).display, ord: getComputedStyle(document.querySelector('#ord')).display, eta: !document.querySelector('#bEta').hidden }));
    ok('⑧ [NX_DEFAULT_ON_1130] 주소에 nx 가 없어도 진행자 화면은 새 칸(다음 멘트 · 전체 순서 · 끝 예상) 켜짐', v.nx && v.u1x !== 'none' && v.ord === 'flex' && v.eta, v);
    ok('⑧ 페이지 오류 없음', errs.length === 0, errs.slice(0, 3)); await p.close(); }
  { const { p } = await open(390, 844, 'mode=preview&embed=1'); await p.click('#giGo').catch(() => {}); await p.waitForTimeout(1500);
    const v = await p.evaluate(() => ({ nx: document.body.classList.contains('nx'), u1x: getComputedStyle(document.querySelector('#u1x')).display, ord: getComputedStyle(document.querySelector('#ord')).display, eta: getComputedStyle(document.querySelector('#bEta')).display }));
    ok('⑧ 고객 화면(embed=1 · nx 없음)은 그대로 꺼짐', !v.nx && v.u1x === 'none' && v.ord === 'none' && v.eta === 'none', v); await p.close(); }
} catch (e) { ok('재다가 멈췄다', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); }
await b.close(); srv.close();
console.log(fail ? `FAIL ${fail}` : 'ok 전부 통과');
process.exit(fail ? 1 : 0);
