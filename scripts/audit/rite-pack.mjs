// ★[RITE_PACK_1130] ③-3 예식 팩(오프라인) 검사 — 뼈대(콘솔에 붙이기 전 · assets/rite-pack.js 만)
//   node scripts/audit/rite-pack.mjs          # 정적(브라우저 없음)
//   node scripts/audit/rite-pack.mjs --live   # 실브라우저: 받기 → 인터넷 끊기 → 팩에서 꺼내 소리가 열리나
//   ★콘솔에 붙인 뒤(③-2a 병합 뒤) 더할 것: 네 코스를 와이파이 끈 채 «다음»으로 끝까지 · conStall 0 · 1280/1440 캡처 · 빠진 목록
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let bad = 0, FIN = false; process.on('exit', (c) => { if (!FIN && c === 0) { console.log('FAIL 검사가 끝까지 돌지 않았다(기다림이 끝나지 않은 약속 · 조용한 초록 막기)'); process.exitCode = 1; } });
const ok = (m, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || !x ? '' : '\n     ' + x)); if (!c) bad++; };
const P = require(path.join(ROOT, 'assets/rite-pack.js'));
const O = require(path.join(ROOT, 'assets/ritual-open.js')), Q = require(path.join(ROOT, 'assets/ritual-cue.js'));
const NDIR = path.join(ROOT, 'assets/audio/narration');
const EX = ['standard', 'family', 'record', 'brief'];   // 정석 · 가족 · 기록 · 간결(새 코스 예시 넷)
const sOf = (k) => { const S = O.applyExample({ course: 'open' }, k); S.course = 'open'; return S; };
const cuesOf = (S) => Q.build(S, { mode: 'console' }).cues;

/* ① [RITE_PACK_NEED] 목록은 엔진이 만든다 · 저장소에 없는 파일 0 */
const per = {};
for (const k of EX) {
  const L = P.need({ cues: cuesOf(sOf(k)), clipDir: Q.PARAM.clipDir });
  const fp = (it) => (it.url === Q.PARAM.clipDir + it.file + '.mp3') ? path.join(NDIR, it.file + '.mp3') : path.join(ROOT, it.url.replace(/^\//, ''));   // [DECL_SRC_PACK_1205] 제 주소(c.src)를 든 큐는 그 파일
  const miss = L.filter((it) => !fs.existsSync(fp(it)));
  const mb = L.reduce((a, it) => a + (fs.existsSync(fp(it)) ? fs.statSync(fp(it)).size : 0), 0) / 1e6;
  per[k] = L;
  ok(`① ${k}: 나레이션 ${L.length}개 · ${mb.toFixed(1)}MB · 저장소에 없는 파일 0 · 주소는 엔진 clipDir`, L.length > 15 && miss.length === 0 && L.every((it) => it.url === Q.PARAM.clipDir + it.file + '.mp3' || it.url === '/assets/audio/declare/' + it.file + '.mp3'), miss.map((x) => x.file).join(','));
}
ok('① 같은 파일은 한 번만(받기 · 저장 겹침 없음)', EX.every((k) => new Set(per[k].map((x) => x.file)).size === per[k].length));
/* 넘침 대신(alt)도 담는다 — 가족 코스 덕담 3분 넘김(narr-bless-end-long) · 이 줄이 빠지면 끊긴 날 넘침 자리가 소리 없음 */
ok('① 넘침 대신(alt.file)도 담는다 — 가족: narr-bless-end-long', per.family.some((x) => x.why === 'alt' && x.slug === 'narr-bless-end-long'), per.family.filter((x) => x.why !== 'cue').map((x) => x.slug).join(','));
ok('① 살림 줄(rescue.file)이 있으면 담는다(빈 slug 는 뺀다)', P.narrNeed([{ slug: 'a', file: '01_a', rescue: { slug: 'r', file: '09_r' } }, { slug: 'b', file: '', rescue: { slug: '', file: '' } }]).map((x) => x.file).join() === '01_a,09_r');
/* [RITE_PACK_SLUG] 예시 문구 파일은 슬러그와 이름이 다르다 — 목록이 큐 슬러그를 들고 있어야 콘솔(CLIPS[c.slug])이 찾는다(6-4 11/30 실측: 이름에서 슬러그를 떼면 정석 13 · 14 · 17 · 22 큐가 서버로 가 멈췄다) */
ok('① 목록은 큐 슬러그를 든다(파일 이름과 다른 예시 문구 파일 포함)', EX.every((k) => { const cs = cuesOf(sOf(k)).filter((c) => c.file); return cs.every((c) => per[k].some((it) => it.file === c.file && it.slugs.indexOf(c.slug) > -1)); }) && per.standard.some((it) => it.file === '252_narr-entry-bow-ex5' && it.slugs.indexOf('narr-entry-bow') > -1));
/* ★[DECL_SRC_PACK_1205 6-0 · 1-0 10:09] 제 소리 주소(c.src)를 든 큐(성혼 선언 narr-declare-pick)는 나레이션 폴더가 아니라 그 주소로 담는다 · 열쇠 'n|narr-B' · c.file 이 함께 와도 c.src 가 이긴다 */
{ const L = P.narrNeed([{ slug: 'narr-declare-pick', file: '136_narr-declare-in-friend', src: '/assets/audio/declare/narr-B.mp3' }, { slug: 'a', file: '01_a' }], Q.PARAM.clipDir), d = L.find((x) => x.slug === 'narr-declare-pick');
  ok('① 제 주소(c.src)를 든 큐 — url = c.src · 열쇠 n|narr-B · 파일 이름 narr-B · c.file 은 담지 않음 · 그 밖 큐는 종전대로', !!d && d.url === '/assets/audio/declare/narr-B.mp3' && d.key === 'n|narr-B' && d.file === 'narr-B' && !L.some((x) => x.file === '136_narr-declare-in-friend') && L.some((x) => x.key === 'n|01_a' && x.url === Q.PARAM.clipDir + '01_a.mp3'), JSON.stringify(L));
  ok('① 그 파일이 저장소에 있다(다섯 안 A · B · D · E · F)', ['A', 'B', 'D', 'E', 'F'].every((v) => fs.existsSync(path.join(ROOT, 'assets/audio/declare/narr-' + v + '.mp3')))); }
/* 깨 보기: 큐만 세면(alt · rescue 빼면) 위 줄이 빨강이 되는가 — 같은 목록을 큐만으로 다시 세어 본다 */
ok('① 깨 보기 — 큐만 세면 가족 목록이 줄어든다(alt 검사가 살아 있다)', cuesOf(sOf('family')).filter((c) => c.file).length < per.family.length);

/* ② 세기만 하는 것 · 빠진 목록 */
const L2 = P.need({ cues: [{ slug: 'a', file: '01_a' }], own: [{ kind: 'mu', key: 'c|X|mu|1', label: '입장 곡' }], voice: [{ key: 'g0', label: '하객 입장 때' }], bgm: [{ id: 'M1', label: '하객 맞이' }], video: [{ key: 'vd|pre', label: '식전 영상' }] });
ok('② 두 분 목소리 · BGM 칸 · 영상은 세기만(count) · 영상은 받지 않는다', L2.filter((x) => x.count).map((x) => x.kind).join() === 'v,b,vd' && P.need({ video: [{ key: 'vd|pre' }] }).every((x) => x.kind === 'vd' && x.count));
ok('② 빠진 목록 = 있다고 답하지 않은 것', P.missing(L2, (k) => k !== 'b|M1' && k !== 'n|01_a').map((x) => x.key).join() === 'n|01_a,b|M1');

/* ②-1 [RITE_PACK_OWN] 두 분 목록 파일 — 입장 곡 · 입장 반주 · 축가 반주(key mr · ③-2a SMR 과 같은 파일) · 모르는 종류 · 빈 id 는 뺀다 */
const OW = P.ownNeed('X12', [{ kind: 'mu', id: 'rec:k1' }, { kind: 'mumr', id: 'rec:k1-ai' }, { kind: 'mr', id: 'F9' }, { kind: 'zz', id: '1' }, { kind: 'mr', id: '' }]);
ok('②-1 두 분 목록 파일 — 입장 곡 · 입장 곡 반주 · 축가 반주 셋 · 열쇠 c|rf|id(종류는 이름표)', OW.map((x) => x.label).join() === '입장 곡,입장 곡 반주,축가 반주' && OW[2].key === 'c|X12|F9' && OW[2].key === P.ownKey('X12', 'mr', 'F9'), JSON.stringify(OW));
ok('②-1 need() 에 그대로 들어가 받을 것으로 센다(count 아님)', P.need({ own: OW }).every((x) => !x.count && x.id));
/* 콘솔(③-2a 뒤)이 축가 반주를 받는 key 가 'mr' 인가 — 이름이 달라지면 팩이 다른 파일을 찾는다 */
{ const co = fs.readFileSync(path.join(ROOT, 'console.html'), 'utf8'); const has = /SMR_ON/.test(co);
  ok('②-1 콘솔 축가 반주 key 와 같은 이름(콘솔에 SMR 이 있을 때만 잰다)', !has || /x\.key === 'mr'/.test(co), has ? '' : '콘솔에 SMR 아직 없음'); }

/* ③ [RITE_PACK_VER] 식순 판 · 한 줄 표시(6-0 덧붙임 ①) */
const S1 = sOf('standard'), S1b = JSON.parse(JSON.stringify(S1)), S2 = sOf('family');
const rev = (o) => Object.keys(o).reverse().reduce((a, k) => (a[k] = o[k], a), {});
ok('③ 식순 판 — 키 순서가 달라도 같고 · 식순이 다르면 다르다 · 4자', P.sHash(S1) === P.sHash(rev(S1b)) && P.sHash(S1) !== P.sHash(S2) && P.sHash(S1).length === 4);
const m = { at: Date.UTC(2026, 10, 29, 12, 40), sHash: P.sHash(S1), nVer: P.narrVer([{ key: 'n|01_a', tag: 'x', bytes: 3 }]) };
const ln = P.line(m, P.sHash(S1), 29, 29), ln2 = P.line(m, P.sHash(S2), 29, 29);
ok('③ 한 줄 — «팩 N/N · 받은 때 · 식순 판 · 나레이션 판»(한국 시각)', ln === '예식 팩 29/29 · 11/29 21:40 받음 · 식순 ' + m.sHash + ' · 나레이션 ' + m.nVer, ln);
ok('③ 지금 식순과 다르면 «식순이 바뀌었어요»를 붙인다 · 안 받았으면 그 말', /식순이 바뀌었어요$/.test(ln2) && !/바뀌었어요/.test(ln) && P.line(null) === '예식 팩을 아직 받지 않았어요');
ok('③ 나레이션 판 — 파일이 바뀌면(etag · 크기) 달라진다', P.narrVer([{ key: 'n|a', tag: '1', bytes: 5 }]) !== P.narrVer([{ key: 'n|a', tag: '2', bytes: 5 }]));
ok('③ 고객 문구에 전각 줄표 없음(팩 한 줄)', !/—/.test(ln + ln2 + P.line(null)));

/* ④ 지울 날 — 두 분 파일은 예식 다음 날부터 · 예식일을 모르면 두지 않는다 · 나레이션 +7일 */
const T0 = Date.UTC(2026, 10, 29, 3);   // 한국 11/29 낮
ok('④ 지울 날 — 그날까지 살고 다음 날 죽는다', !P.dead({ exp: '2026-11-29' }, T0) && P.dead({ exp: '2026-11-28' }, T0) && P.dead({}, T0));
ok('④ 나레이션은 받은 날 + 7일', P.addDays(P.today(T0), P.NARR_DAYS) === '2026-12-06');
const po = await Promise.all([P.putOwn('X', 'mu', '1', 'audio/mpeg', new Uint8Array(3), '', T0), P.putOwn('X', 'mu', '1', 'audio/mpeg', new Uint8Array(3), '2026-11-28', T0)]);
ok('④ 두 분 파일 — 예식일을 모르거나 지났으면 두지 않는다(저장소에 손대기 전에)', po[0] === false && po[1] === false);

/* ④-1 [RPK_CODE_1130] 까닭 코드 한 뜻 — 9(사고번호 몫)를 쓰지 않는다 · 시간 초과 L5 · 연결 L6 · 이 기기 M4 */
{ const rp = fs.readFileSync(path.join(ROOT, 'assets/rite-pack.js'), 'utf8'), co = fs.readFileSync(path.join(ROOT, 'console.html'), 'utf8'), blk = (co.match(/RITE_PACK_1130 2026-11-30 6-0 설계 검토 통과 · J-1129-173\] 예식 팩\(③-3[\s\S]*?window\.__rpk = /) || [''])[0];
  ok('④-1 팩 코드에 9 없음(사고번호 없는 9 금지) · L5 · L6 · M4 갈래가 있다', !!blk && !/['(]L9|코드 L9|[A-Z]9\)/.test(rp + blk) && /late \? 'L5' : 'L6'/.test(rp) && /e3\.code = 'M4'/.test(rp) && /navigator\.onLine === false \? 'L6' : 'M4'/.test(blk)); }
const fr = await P.fetchNarr([{ kind: 'n', key: 'n|x', file: 'x', url: '/x', slug: 'x' }], { fetch: () => new Promise(() => {}), ms: 50 });
ok('④-1 한 파일 시간 한도를 넘기면 L5(기다리다 멈춤)', fr.fail.length === 1 && fr.fail[0].code === 'L5', JSON.stringify(fr));
const fr2 = await P.fetchNarr([{ kind: 'n', key: 'n|x', file: 'x', url: '/x', slug: 'x' }], { fetch: () => Promise.reject(new TypeError('net')), ms: 5000 });
ok('④-1 연결이 끊기면 L6', fr2.fail.length === 1 && fr2.fail[0].code === 'L6', JSON.stringify(fr2));
const okH = { ok: true, headers: { get: () => '' } };
const fr3 = await P.fetchNarr([{ kind: 'n', key: 'n|x', file: 'x', url: '/x', slug: 'x' }], { fetch: () => Promise.resolve(Object.assign({ blob: () => Promise.reject(new TypeError('body')) }, okH)), ms: 5000 });
ok('④-1 본문 받다 끊기면 L6(이 기기 M4 아님 · 6-0 #1937 검토)', fr3.fail.length === 1 && fr3.fail[0].code === 'L6', JSON.stringify(fr3));
const fr4 = await P.fetchNarr([{ kind: 'n', key: 'n|x', file: 'x', url: '/x', slug: 'x' }], { fetch: () => Promise.resolve(Object.assign({ blob: () => new Promise(() => {}) }, okH)), ms: 50 });
ok('④-1 머리만 오고 본문에서 멈추면 한도에서 L5(한도는 본문까지)', fr4.fail.length === 1 && fr4.fail[0].code === 'L5', JSON.stringify(fr4));

/* ④-2 [RPK_ON_1212] 콘솔 스위치 줄 — 기본 켜짐 · ?rpk=0 으로 끔(한 줄 되돌리기) */
{ const co = fs.readFileSync(path.join(ROOT, 'console.html'), 'utf8');
  ok("④-2 콘솔 스위치 — QS.get('rpk') !== '0'(기본 켜짐) · 손님(GUEST) · preview 는 그대로 빠짐", /var RPK_ON = !GUEST && MODE !== 'preview' && QS\.get\('rpk'\) !== '0'/.test(co) && !/QS\.get\('rpk'\) === '1'/.test(co)); }

/* ⑤ 지킬 것 — 1단계는 서비스 워커 없음(6-0 결정 3) · 관리 GAS 는 부르지 않는다(7부 함수 · 읽기는 콘솔 길 그대로) */
const src = fs.readFileSync(path.join(ROOT, 'assets/rite-pack.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/* ★[RPK_SW_1215] 옛 «1단계 = 서비스 워커 없음» 칸은 은퇴(CEO 12/14 22:33 «서비스 워커 먼저») — 서비스 워커는 swSetup 한 곳 · scope /console · 화면 캐시 이름 하나 */
ok('⑤ 서비스 워커는 swSetup 한 곳에서만 · scope /console · 캐시 me-console-shell-v1 · 끄는 길(off)이 있다', (src.match(/serviceWorker/g) || []).length >= 1 && /register\('\/console-sw\.js', \{ scope: '\/console' \}\)/.test(src) && /caches\.delete\('me-console-shell-v1'\)/.test(src));
{ const sw = fs.readFileSync(path.join(ROOT, 'console-sw.js'), 'utf8');
  ok('⑤ console-sw.js — 콘솔 화면(navigate /console · embed=1 빼고)과 담아 둔 스크립트만 받는다 · 소리 · GAS 는 지나간다 · 인터넷 먼저 3초', /searchParams\.get\('embed'\) !== '1'/.test(sw) && /req\.destination !== 'script'\) return;/.test(sw) && /\^\\\/console\(\\\.html\)\?\$\/\.test\(u\.pathname\)/.test(sw) && /NET_MS = 3000/.test(sw) && /sameOrigin\(req\.url\)/.test(sw) && !/audio|narration|script\.google/.test(sw.replace(/\/\*[\s\S]*?\*\//g, ''))); }
ok('⑤ 관리 GAS 를 직접 부르지 않는다(adminCall · script.google)', !/adminCall|script\.google/.test(src));

/* ⑥ --live: 받기 → 인터넷 끊기 → 팩에서 꺼내 소리가 열리나(정석) · 깨 보기: 빈 팩이면 하나도 안 열린다 */
if (process.argv.includes('--live')) {
  const pw = require('playwright');
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/__rp.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<!doctype html><meta charset="utf-8"><title>rp</title><body></body>'); return; }
    const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream', ETag: '"' + b.length + '"' }); r.end(b); });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, base = `http://127.0.0.1:${port}`;
  const br = await pw.chromium.launch();
  try {
    const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } }), pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(base + '/__rp.html');
    for (const f of ['assets/ritual-data.js', 'assets/ritual-open.js', 'assets/ritual-cue.js', 'assets/rite-pack.js']) await pg.addScriptTag({ url: base + '/' + f });
    const got = await pg.evaluate(async () => {
      const S = RitualOpen.applyExample({ course: 'open' }, 'standard'); S.course = 'open';
      const L = RitePack.need({ cues: RitualCue.build(S, { mode: 'console' }).cues, clipDir: RitualCue.PARAM.clipDir });
      const r = await RitePack.fetchNarr(L, { par: 4 });
      const recs = await Promise.all(r.ok.map(async (o) => Object.assign({ key: o.key }, await RitePack.get(o.key))));
      await RitePack.putManifest('t:standard', { at: Date.now(), sHash: RitePack.sHash(S), nVer: RitePack.narrVer(recs), n: L.length });
      window.__L = L; window.__S = S; return { n: L.length, ok: r.ok.length, fail: r.fail.length };
    });
    ok(`⑥ 받기(온라인) — 정석 ${got.n}개 모두 받음 · 실패 0`, got.ok === got.n && got.fail === 0, JSON.stringify(got));
    await ctx.setOffline(true);
    const off = await pg.evaluate(async () => {
      let net = 'ok'; try { await fetch(window.__L[0].url, { cache: 'reload' }); } catch (e) { net = 'down'; }
      const CLIPS = {}, RF_OWN = { [window.__L[0].slug]: 1 }, RF_ORIG = {};
      const n = await RitePack.attach(window.__L, CLIPS, RF_OWN, RF_ORIG); window.__C = CLIPS;
      const play = (u) => new Promise((ok) => { const a = new Audio(); const t = setTimeout(() => ok(0), 8000); a.onloadedmetadata = () => { clearTimeout(t); ok(a.duration || 0); }; a.onerror = () => { clearTimeout(t); ok(0); }; a.src = u; });
      const durs = await Promise.all(Object.values(CLIPS).map(play));
      const m = await RitePack.getManifest('t:standard');
      return { net, n, clips: Object.keys(CLIPS).length, orig: Object.keys(RF_ORIG).length, playable: durs.filter((d) => d > 0.3).length, line: RitePack.line(m, RitePack.sHash(window.__S), n, window.__L.length) };
    });
    ok('⑥ 인터넷 끊김 확인(서버 주소는 못 받는다)', off.net === 'down');
    ok(`⑥ 끊긴 채 팩에서 꺼내 열림 — ${off.playable}/${off.clips} · 두 분 소리 자리는 RF_ORIG 로(${off.orig}) [CON_OWN_FIRST]`, off.n === got.n && off.clips === got.n - 1 && off.orig === 1 && off.playable === off.clips, JSON.stringify(off));
    ok('⑥ 팩 한 줄', /^예식 팩 \d+\/\d+ · \d+\/\d+ \d\d:\d\d 받음 · 식순 \w{4} · 나레이션 \w{4}$/.test(off.line), off.line);
    const empty = await pg.evaluate(async () => { for (const k of await RitePack.keys()) await RitePack.del(k); const CLIPS = {}; return RitePack.attach(window.__L, CLIPS, {}, {}).then((n) => n); });
    ok('⑥ 깨 보기 — 빈 팩이면 하나도 물리지 않는다(위 검사가 팩에 기대고 있다)', empty === 0);
    ok('⑥ 페이지 오류 0', errs.length === 0, errs.join(' | '));
    await ctx.close();
  } finally { await br.close(); srv.close(); }
}
/* ⑩ --ready: ★[RPK_READY_1219 A2] «준비 끝 ✓» 검사 줄 · ★[RPK_REATTACH_1219 A4] 다시 받은 팩이 열린 탭에 바로 물림 — 브라우저 IndexedDB 로 잰다(시험 판 바이트 · 서버 소리 없음) */
if (process.argv.includes('--ready')) {
  let pw = null; try { pw = require('playwright'); } catch (e) {}   /* [SHELL_NICE_1219] 브라우저 없는 칸(CI guard)은 «못 쟀다» 2 — 게이트는 1 만 빨강 */
  if (!pw) { console.log('못 쟀다 — playwright 없음'); FIN = true; process.exit(2); }
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/__rp.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<!doctype html><meta charset="utf-8"><title>rp</title><body></body>'); return; }
    fs.readFile(path.join(ROOT, u), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': 'text/javascript' }); r.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  let br; try { br = await pw.chromium.launch(); } catch (e) { console.log('못 쟀다 — 브라우저 ' + String(e.message || e).slice(0, 120)); srv.close(); FIN = true; process.exit(2); }
  try {
    const pg = await br.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(base + '/__rp.html'); await pg.addScriptTag({ url: base + '/assets/rite-pack.js' });
    const R = await pg.evaluate(async () => {
      const P = RitePack, out = {};
      const D1 = Date.UTC(2026, 11, 19, 12, 40), D2 = Date.UTC(2026, 11, 20, 3, 10);   // 한국 12/19 21:40 · 12/20 12:10
      const rec = (n, at) => ({ blob: new Blob([new Uint8Array(n)], { type: 'audio/wav' }), bytes: n, tag: '"' + n + '"', at, slugs: ['a'], url: '/a', exp: '2099-01-01' });
      const items = [{ kind: 'n', key: 'n|a', slug: 'a', slugs: ['a'] }, { kind: 'n', key: 'n|b', slug: 'b', slugs: ['b'] }];
      const own = [{ kind: 'mr', key: 'c|R1|F9', id: 'F9', label: '축가 반주' }], xs = ['x|/s1.mp3'];
      const SH = { on: true, n: 4, of: 4 }, base = { ck: 'k1', sHash: 'aaaa', items, own, xs, key: 'R1', shell: SH };
      out.empty = await P.ready(Object.assign({}, base, { now: D1 }));
      await P.put('n|a', rec(3, 1)); await P.put('n|b', Object.assign(rec(3, 1), { slugs: ['b'] })); await P.put('c|R1|F9', { blob: new Blob([new Uint8Array(2)]), id: 'F9', exp: '2099-01-01' });
      await P.putManifest('k1', { at: D1, sHash: 'aaaa', nVer: 'v', n: 2 });
      out.full = await P.ready(Object.assign({}, base, { now: D1 }));   // 비상 곡은 없음 — 있으면 좋음이라 ok 는 참
      out.chg = await P.ready(Object.assign({}, base, { sHash: 'bbbb', now: D1 }));
      out.nosw = await P.ready(Object.assign({}, base, { shell: { on: false, n: 0, of: 4 }, now: D1 }));
      out.extra = await P.ready(Object.assign({}, base, { must: [{ id: 'amp', label: '앰프에서 시험 소리', ok: false, why: '아직 안 해 봄' }], nice: [{ id: 'bgm', label: '배경 음악 · 영상', ok: true, v: '8 / 8 · 1' }], now: D1 }));
      await P.saveReady('R1', out.full, '2026-12-20', D1);
      out.rows = P.readyRows(out.extra);
      out.day2 = await P.ready(Object.assign({}, base, { now: D2 }));
      await P.del('n|b');
      out.day2bad = await P.ready(Object.assign({}, base, { now: D2 }));
      /* A4 — 열린 탭: 첫 물림 → 다시 받기(새 판) → 다시 물림 */
      const CLIPS = { h: 'blob:hand' }, RF_OWN = { o: 1 }, RF_ORIG = {}, track = {};
      await P.put('n|h', Object.assign(rec(3, 1), { slugs: ['h'] })); await P.put('n|o', Object.assign(rec(3, 1), { slugs: ['o'] }));
      const L = [{ kind: 'n', key: 'n|a' }, { kind: 'n', key: 'n|h' }, { kind: 'n', key: 'n|o' }];
      const n1 = await P.attach(L, CLIPS, RF_OWN, RF_ORIG, null, track), a1 = CLIPS.a, o1 = RF_ORIG.o;
      const n2 = await P.attach(L, CLIPS, RF_OWN, RF_ORIG, null, track);   // 같은 판 — 바꾸지 않는다
      await P.put('n|a', rec(5, 2)); await P.put('n|o', Object.assign(rec(5, 2), { slugs: ['o'] })); await P.put('n|h', Object.assign(rec(5, 2), { slugs: ['h'] }));
      const n3 = await P.attach(L, CLIPS, RF_OWN, RF_ORIG, null, track);
      const sz = await fetch(CLIPS.a).then((r) => r.blob()).then((b) => b.size);
      out.a4 = { n1, n2, n3, aSame: CLIPS.a === a1, oSame: RF_ORIG.o === o1, hand: CLIPS.h, own: CLIPS.o || '', sz, track: track.a === CLIPS.a };
      return JSON.parse(JSON.stringify(out));
    });
    const e = R.empty, f = R.full;
    ok('⑩ A2 빈 팩 — ok 거짓 · 띠 «꼭 필요한 것 N개가 안 됐어요» · 예식 팩 0 / 2 «아직 받지 않았어요»', !e.ok && /^꼭 필요한 것 \d개가 안 됐어요$/.test(e.strip) && e.must[0].id === 'pack' && e.must[0].v === '0 / 2' && e.must[0].why === '아직 받지 않았어요' && e.must[0].miss.join() === 'a,b', JSON.stringify(e.must));
    ok('⑩ A2 다 받음 — ok 참 · 꼭 = 예식 팩 2 / 2 · 두 분 «이 기기에 있음» · [SHELL_NICE_1219] 인터넷 없이 «확인됨»은 있으면 좋음 · 비상 곡은 있으면 좋음(0 / 1 이어도 ok)', f.ok && f.strip === '' && f.must.map((r) => r.id + ':' + r.v).join() === 'pack:2 / 2,own:이 기기에 있음' && f.nice.some((r) => r.id === 'shell' && r.ok && r.v === '확인됨') && f.nice[0].id === 'emg' && !f.nice[0].ok && f.nice[0].v === '0 / 1', JSON.stringify([f.must, f.nice]));
    ok('⑩ A2 처음 여는 날 두 줄 중 «오늘 HH:MM 다시 확인» 한 줄(저장한 준비 끝 없음)', f.lines.length === 1 && f.lines[0] === '오늘 21:40 다시 확인' && f.prev === null, JSON.stringify(f.lines));
    ok('⑩ A2 식순이 바뀜 — 예식 팩 줄 거짓 «식순이 바뀌었어요 · 다시 받기» · changed', !R.chg.ok && R.chg.changed && R.chg.must[0].why === '식순이 바뀌었어요 · 다시 받기', JSON.stringify(R.chg.must[0]));
    { const sh = (R.nosw.nice || []).find((r) => r.id === 'shell'); ok('⑩ A2 화면 안 담김 — «인터넷 없이 열리는지» 거짓 · «아직 안 담김» · ★[SHELL_NICE_1219] 있으면 좋은 것이라 꼭(ok · 빨간 줄)은 그대로', R.nosw.ok && !R.nosw.must.some((r) => r.id === 'shell') && sh && !sh.ok && sh.v === '아직 안 담김', JSON.stringify([R.nosw.ok, sh])); }
    ok('⑩ A2 콘솔이 더한 꼭 줄(앰프) · 있으면 좋음 줄(배경 음악)이 붙고([SHELL_NICE_1219] 앰프 = 꼭 셋째) 꼭 줄만 ok 를 가른다', !R.extra.ok && R.extra.must[2].id === 'amp' && R.extra.nice[1].v === '8 / 8 · 1' && R.extra.miss.some((t) => t === '앰프에서 시험 소리 · 아직 안 해 봄'), JSON.stringify(R.extra.miss));
    ok('⑩ A2 readyRows — 납작한 꼴 { k, lab, ok, must, hint, n } · 꼭 줄 먼저', R.rows.map((r) => r.k + (r.must ? '!' : '') + (r.ok ? '' : '✗')).join() === 'pack!,own!,amp!✗,emg✗,bgm,shell' && R.rows[2].hint === '아직 안 해 봄' && R.rows[0].n === '2 / 2', JSON.stringify(R.rows));
    const d2 = R.day2, d3 = R.day2bad;
    ok('⑩ A2 ★0-E ② 다음 날 열면 두 줄 — «어제 21:40 준비 끝» · «오늘 12:10 다시 확인» · again', d2.ok && d2.again && d2.lines.join(' / ') === '어제 21:40 준비 끝 / 오늘 12:10 다시 확인', JSON.stringify(d2.lines));
    ok('⑩ A2 다음 날 팩 하나가 지워짐 — 두 번째 줄에 무엇이 안 됐나 · ok 거짓', !d3.ok && d3.lines[1] === '오늘 12:10 다시 확인 · 예식 팩 1곳 팩에 없음' && d3.must[0].v === '1 / 2', JSON.stringify(d3.lines));
    const a = R.a4;
    ok('⑩ A4 같은 판으로 다시 물리면 바꾸지 않는다(n=0 · 주소 그대로)', a.n1 === 2 && a.n2 === 0, JSON.stringify(a));
    ok('⑩ A4 다시 받은 새 판이 열린 탭에 바로 물린다 — 팩 자리 주소가 바뀌고 새 바이트(5)가 난다 · 두 분 소리 자리는 RF_ORIG 만 바뀐다', a.n3 === 2 && !a.aSame && a.sz === 5 && !a.oSame && a.track && a.own === '', JSON.stringify(a));
    ok('⑩ A4 손으로 고른 클립 자리는 그대로(blob:hand)', a.hand === 'blob:hand');
    ok('⑩ 페이지 오류 0', errs.length === 0, errs.join(' | '));
  } finally { await br.close(); srv.close(); }
}
/* ⑪ --day: ★[RPK_DAY_OWN_1219 6-0 23:17] 당일 첫 화면 «꼭» 셋째 줄 «두 분 목소리(· 입장 곡)» — 브라우저로 잰다(흉내 · 관리자 토큰 흉내 · 관리 서버 답 흉내 · 시험 소리)
     ① 두 분 목소리 셋(g0 · g1 · g3) → 셋째 줄 «두 분 목소리» · 받는 동안 «받는 중 n / 3» → 다 받으면 ✓ «이 기기에 있음»(개수 표시는 지금대로 · 6-0 23:17) · 폰 390 · 태블릿 820
     ② 입장 곡(두 분이 올린 곡)도 있으면 이름 «두 분 목소리 · 입장 곡» · ✓ · 폰 390
     깨 보기: RP_CON=<console.html 사본> 으로 콘솔을 바꿔 띄운다(셋째 줄을 뺀 사본이면 빨강)
   ⑫ --gap: ★[RPK_GAP_ROWS_1219 A5] 두 분 목소리 하나(g1 · 시작 10분 전)를 못 받은 판 — rpkGapRows() 가 «두 분 목소리 · 시작 10분 전 · 나레이션으로 나가요» 한 줄을 내고
     팩 칸 «빠짐 ·» 목록에도 같은 말 · 첫 화면 «시작» → 진행 화면 뒤 «빠진 소리» 알림 없음 · 폰 390 · 태블릿 820 (같은 흉내 · RP_CON 깨 보기 같음) */
if (process.argv.includes('--day') || process.argv.includes('--gap')) {
  const GAP = process.argv.includes('--gap');
  const pw = require('playwright');
  const CON = process.env.RP_CON ? path.resolve(process.env.RP_CON) : '';
  const wav = (sec, f, sr = 16000) => { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * f * i / sr)), 44 + i * 2); return b; };
  const CLIP = wav(0.6, 330), VW = wav(1.2, 440), SONG = wav(60, 300), FID = 'DAYSONG0123456789abcd';
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (/\.mp3$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav', ETag: '"t1"', 'Content-Length': CLIP.length }); r.end(q.method === 'HEAD' ? undefined : CLIP); return; }
    const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
    fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const wed = P.addDays(P.today(), 1), VOICE = [{ id: 'V0', key: 'g0', name: 'g0.wav' }, { id: 'V1', key: 'g1', name: 'g1.wav' }, { id: 'V3', key: 'g3', name: 'g3.wav' }];
  const gasAns = (q, song, fail) => { if (fail && q.fn === 'adminRitualFileGet' && (q.args || [])[1] === fail) return { ok: false, error: '시험' };
    if (q.fn === 'adminRitualFiles') return { ok: true, wedding: wed, okMap: {}, sup: {}, files: VOICE.concat(song ? [{ key: 'mu', id: FID, name: '입장 음악 · day.wav' }] : []) };
    if (q.fn === 'adminRitualFileGet') return { ok: true, id: (q.args || [])[1], mime: 'audio/wav', data: ((q.args || [])[1] === FID ? SONG : VW).toString('base64') }; return { ok: false, error: '시험' }; };
  const S0 = sOf('standard'); S0.names = { groom: '시험신랑', bride: '시험신부' };
  const SV = Object.assign(JSON.parse(JSON.stringify(S0)), { guestVoice: 'couple', up: { g0: { id: 'V0' }, g1: { id: 'V1' }, g3: { id: 'V3' } } });
  const SE = Object.assign(JSON.parse(JSON.stringify(SV)), { entry: 'A', entryVoice: 'nar', mu: { src: 'up', name: 'day', t: '시험 곡', a: '', dur: 60, hook: 40, typed: null, sid: 'x9', fid: FID } });
  const b64 = (S) => encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64'));
  const br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const look = async (W, H, S, song, fail) => {
    const ctx = await br.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true });
    await ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { localStorage.setItem('me_admin_token', 'test'); } catch (e) {} });
    await ctx.route(/script\.google\.com/, (rt) => { const b = JSON.parse(rt.request().postData() || '{}'); setTimeout(() => rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result: gasAns(b, song, fail) }) }).catch(() => {}), b.fn === 'adminRitualFileGet' ? 900 : 0); });   // 파일 받기는 0.9초 — «받는 중»을 볼 틈
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(`${base}/console.html?mode=console&rf=TDAY&S=${b64(S)}`);
    let rows = [], seen = [];
    for (let z = 0; z < 120; z++) { await pg.waitForTimeout(250);
      rows = await pg.evaluate(() => [].map.call(document.querySelectorAll('#dayMust .dln'), (d) => d.getAttribute('data-st') + '|' + d.querySelector('.k').textContent + '|' + ((d.querySelector('.v') || {}).textContent || '')));
      const o = rows.find((x) => /두 분/.test(x)); if (o && seen[seen.length - 1] !== o) seen.push(o); if (o && (/^ok\|/.test(o) || (fail && /^no\|/.test(o)))) break; }
    let gap = null;
    if (fail) { await pg.waitForTimeout(1800);   // 팩 칸은 1.5초마다 다시 센다
      gap = await pg.evaluate(() => ({ rows: window.__rpk().gap || null, miss: window.__rpk().miss || [] }));
      const toasts = []; await pg.exposeFunction('__gapT', (t) => toasts.push(t));
      await pg.evaluate(() => { const t = document.getElementById('toast'); if (t) new MutationObserver(() => window.__gapT(t.textContent || '')).observe(t, { childList: true, characterData: true, subtree: true }); });
      await pg.tap('#dayGo'); await pg.waitForTimeout(500);
      if (await pg.evaluate(() => { const s = document.getElementById('daySheet'); return !!s && !s.hidden; })) { await pg.tap('#daySheetY'); }
      await pg.waitForTimeout(2500);
      gap.run = await pg.evaluate(() => { const r = document.getElementById('run'); return !!r && r.classList.contains('on'); }); gap.toasts = toasts; }
    if (process.env.RP_SHOT) { fs.mkdirSync(path.join(ROOT, 'docs/handoff/shots-rite-pack'), { recursive: true }); await pg.screenshot({ path: path.join(ROOT, 'docs/handoff/shots-rite-pack', `day-own-${song ? 'song-' : ''}${W}.png`) }); }
    await ctx.close(); return { rows, seen, errs, gap };
  };
  try {
    if (GAP) for (const [W, H] of [[390, 844], [820, 1180]]) {
      const g = await look(W, H, SV, false, 'V1'), G = (g.gap && g.gap.rows) || [], want = '두 분 목소리 · 시작 10분 전 · 나레이션으로 나가요';
      ok(`⑫ ${W} g1 못 받음 → rpkGapRows() 한 줄 «무엇 · 대신 무엇» — ${G.map((r) => r.lab + ' · ' + r.n).join(' / ')}`, G.length === 1 && G[0].k === 'gap-g1' && G[0].lab === '두 분 목소리 · 시작 10분 전' && G[0].n === '나레이션으로 나가요' && G[0].must === false && G[0].ok === false, G);
      ok(`⑫ ${W} 팩 칸 «빠짐 ·» 목록에도 같은 말`, g.gap.miss.indexOf(want) > -1, g.gap.miss);
      ok(`⑫ ${W} «시작» → 진행 화면 · 시작 뒤 «빠진 소리» 알림 없음 — 알림 ${JSON.stringify(g.gap.toasts)}`, g.gap.run && !g.gap.toasts.some((t) => /빠진 소리/.test(t)), g.gap);
      ok(`⑫ ${W} 화면 오류 0`, !g.errs.length, g.errs.slice(0, 3));
    }
    if (!GAP) for (const [W, H] of [[390, 844], [820, 1180]]) {
      const v = await look(W, H, SV, false), i = v.rows.findIndex((x) => /두 분/.test(x));
      ok(`⑪ ${W} 두 분 목소리 셋 → «꼭» 셋째 줄 «두 분 목소리» — ${v.rows.join(' / ')}`, i === 2 && /^[a-z]+\|두 분 목소리\|/.test(v.rows[2]) && /^ok\|식순 판\|/.test(v.rows[0]) && /\|예식 팩\|/.test(v.rows[1]), v.rows);
      ok(`⑪ ${W} 받는 동안 «받는 중 n / 3» → 다 받으면 ✓ «이 기기에 있음» — ${v.seen.join(' → ')}`, /^ok\|두 분 목소리\|이 기기에 있음$/.test(v.rows[2] || '') && v.seen.some((x) => /^wait\|두 분 목소리\|받는 중 \d \/ 3$/.test(x)), v.seen);
      ok(`⑪ ${W} 화면 오류 0`, !v.errs.length, v.errs.slice(0, 3));
    }
    if (!GAP) { const e = await look(390, 844, SE, true), j = e.rows.findIndex((x) => /두 분/.test(x));
    ok(`⑪ 390 입장 곡도 있으면 셋째 줄 «두 분 목소리 · 입장 곡» ✓ — ${e.rows.join(' / ')}`, j === 2 && /^ok\|두 분 목소리 · 입장 곡\|이 기기에 있음$/.test(e.rows[2]), { rows: e.rows, seen: e.seen });
    ok('⑪ 390 입장 곡 판 화면 오류 0', !e.errs.length, e.errs.slice(0, 3)); }
  } finally { await br.close(); srv.close(); }
}
/* ⑬ --state: ★[RPK_STATE_1219 B9 · RPK_RIT_REGET_1219 A6] 팩 상태 한 곳 rpkState() · «다시 불러오기» 뒤 팩 같이 받기 — 브라우저(흉내 · 로그인 없음 · 시험 소리)
     ① 안 받음 → none · warn · «팩 없음» ② 받기 → ok · «팩 ✓» ③ 인터넷 끊김 → «끊김 · 팩으로» ④ 표(me_rpk_reget) 두고 새 식순으로 열면 저절로 받아 ok · 표는 지움
     ⑤ 표 없이 새 식순 → stale · warn · 안 받음 · 폰 390 · 깨 보기 RP_CON=<사본> */
if (process.argv.includes('--state')) {
  const pw = require('playwright');
  const CON = process.env.RP_CON ? path.resolve(process.env.RP_CON) : '';
  const wav = (sec, f, sr = 16000) => { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * f * i / sr)), 44 + i * 2); return b; };
  const CLIP = wav(0.6, 330), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (/\.mp3$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav', ETag: '"t1"', 'Content-Length': CLIP.length }); r.end(q.method === 'HEAD' ? undefined : CLIP); return; }
    const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
    fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const b64 = (S) => encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64'));
  const S1 = sOf('standard'), S2 = sOf('family'), S3 = Object.assign(JSON.parse(JSON.stringify(S1)), { names: { groom: '셋째신랑', bride: '셋째신부' } });
  const br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
  await ctx.route(/script\.google\.com/, (rt) => rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: '{"result":{"ok":false,"error":"시험"}}' }));
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const st = () => pg.evaluate(() => { const r = window.__rpk(); return { s: r.state || null, reget: r.reget, busy: r.busy, m: !!r.m, mark: (() => { try { return sessionStorage.getItem('me_rpk_reget'); } catch (e) { return 'x'; } })() }; });
  const idle = async (ms = 30000) => { const t0 = Date.now(); let x; while (Date.now() - t0 < ms) { await pg.waitForTimeout(300); x = await st(); if (x.s && !x.busy && x.s.pack !== 'busy') return x; } return x; };
  const url = (S) => `${base}/console.html?mode=console&rf=TST&S=${b64(S)}`;
  try {
    await pg.goto(url(S1)); await pg.waitForTimeout(2500); let a = await idle();
    ok(`⑬ ① 안 받음 → ${JSON.stringify(a.s)}`, !!a.s && a.s.pack === 'none' && a.s.warn === true && a.s.line === '팩 없음', a);
    await pg.evaluate(() => document.getElementById('rpkGet').click()); await pg.waitForTimeout(800); a = await idle(60000);
    ok(`⑬ ② 받기 → ${JSON.stringify(a.s)}`, !!a.s && a.s.pack === 'ok' && !a.s.warn && a.s.line === '팩 ✓' && a.s.have === a.s.n && a.s.n > 0, a);
    await ctx.setOffline(true); await pg.waitForTimeout(300); a = await st();
    ok(`⑬ ③ 인터넷 끊김 → «${a.s && a.s.line}»`, !!a.s && a.s.online === false && a.s.line === '끊김 · 팩으로', a);
    await ctx.setOffline(false);
    await pg.evaluate(() => sessionStorage.setItem('me_rpk_reget', '1')); await pg.goto(url(S2)); await pg.waitForTimeout(2500); a = await idle(60000);
    ok(`⑬ ④ 표 두고 새 식순으로 열기 → 저절로 받음(${a.reget}) · ${JSON.stringify(a.s)} · 표 지움`, a.reget === 'get' && !!a.s && a.s.pack === 'ok' && a.mark === null, a);
    /* ⑥ [RPK_REGET_PART_1220] 같은 식순이어도 팩이 일부만이면 표 두고 열 때 다시 받는다 */
    await pg.evaluate(() => new Promise((ok) => { const r = indexedDB.open('me_rite_pack'); r.onsuccess = () => { const st = r.result.transaction('f', 'readwrite').objectStore('f'); const q = st.getAllKeys(); q.onsuccess = () => { q.result.filter((k) => /^n\|/.test(k)).slice(0, 3).forEach((k) => st.delete(k)); st.transaction.oncomplete = () => ok(1); }; }; }));
    await pg.evaluate(() => sessionStorage.setItem('me_rpk_reget', '1')); await pg.goto(url(S2)); await pg.waitForTimeout(2500); a = await idle(60000);
    ok(`⑬ ⑥ 같은 식순 · 팩 일부(3개 지움) · 표 두고 열기 → 다시 받음(${a.reget}) · ${JSON.stringify(a.s)} [RPK_REGET_PART_1220]`, a.reget === 'part' && !!a.s && a.s.pack === 'ok' && a.s.have === a.s.n, a);
    await pg.evaluate(() => sessionStorage.setItem('me_rpk_reget', '1')); await pg.goto(url(S2)); await pg.waitForTimeout(2500); a = await idle();
    ok(`⑬ ⑥ 다 있으면 표 두고 열어도 안 받음(${a.reget})`, a.reget === 'same', a);
    await pg.goto(url(S3)); await pg.waitForTimeout(2500); a = await idle();
    ok(`⑬ ⑤ 표 없이 새 식순 → 안 받음 · ${JSON.stringify(a.s)}`, a.reget === '' && !!a.s && a.s.pack === 'stale' && a.s.warn === true && a.s.line === '팩이 옛 식순', a);
    /* ⑦ [RPK_SKIP_MISS_1220] 아예 받지 않은 판(관리자 로그인 없음 · RF_SKIP notok) — 팩 칸 «빠짐 ·»에 두 분 목소리 자리마다 «무엇 · 대신 무엇» · 첫 화면 줄(gap)은 그대로 비어 겹침 없음 */
    const SV = Object.assign(JSON.parse(JSON.stringify(S1)), { guestVoice: 'couple', up: { g0: { id: 'V0' }, g1: { id: 'V1' }, g3: { id: 'V3' } } });
    await pg.goto(url(SV)); await pg.waitForTimeout(4000); const sk = await pg.evaluate(() => { const r = window.__rpk(); return { miss: r.miss || [], gap: r.gap || [] }; });
    const want = ['두 분 목소리 · 하객 입장 때 · 나레이션으로 나가요', '두 분 목소리 · 시작 10분 전 · 나레이션으로 나가요', '두 분 목소리 · 시작 1분 전 · 나레이션으로 나가요'];
    ok(`⑬ ⑦ 받지 않은 판 → 팩 칸 «빠짐 ·» 세 자리 · 첫 화면 gap 줄 0(겹침 없음) — ${sk.miss.filter((t) => /두 분/.test(t)).join(' / ')} [RPK_SKIP_MISS_1220]`, want.every((w) => sk.miss.indexOf(w) > -1) && sk.gap.length === 0, sk);
    ok('⑬ 화면 오류 0', !errs.length, errs.slice(0, 3));
  } finally { await br.close(); srv.close(); }
}
/* ⑦ --console: 콘솔(스위치 ?rpk=1)에서 네 코스 — 전날 받기 → 다음 날 열자마자 GAS 끊김 → 인터넷 끊김 → «다음»으로 끝까지
     시험 판 소리만(나레이션 = 0.6초 wav · 두 분 목록 파일 = 같은 wav) · 실제 고객 파일 · 로그인 없음 · GAS 는 흉내 낸 답 */
if (process.argv.includes('--console')) {
  const pw = require('playwright');
  const wav = (sec, f, sr = 16000) => { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(f ? 6000 * Math.sin(2 * Math.PI * f * i / sr) : 0), 44 + i * 2); return b; };
  const CLIP = wav(0.6, 330), MRW = wav(2, 220);
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
  let narrHits = 0, headHits = 0;
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (/^\/assets\/audio\/narration\/.+\.mp3$/.test(u)) { if (q.method !== 'HEAD') narrHits++; else headHits++; r.writeHead(200, { 'Content-Type': 'audio/wav', ETag: '"t1"', 'Content-Length': CLIP.length }); r.end(q.method === 'HEAD' ? undefined : CLIP); return; }   /* HEAD = 판 맞추기([RITE_PACK_FRESH] · 인터넷 될 때만) — 소리 받기가 아니다 */
    const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, base = `http://127.0.0.1:${port}`;
  const wed = P.addDays(P.today(), 1);
  const gas = { down: false };
  const gasAns = (body) => { const q = JSON.parse(body || '{}');
    if (q.fn === 'adminRitualFiles') return { ok: true, wedding: wed, okMap: {}, sup: {}, files: [{ id: 'MR1', key: 'mr', name: '축가 반주 · 시험 판.wav' }] };
    if (q.fn === 'adminRitualFileGet') return { ok: true, mime: 'audio/wav', data: MRW.toString('base64') };
    return { ok: false, error: '시험' }; };
  const br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const SHOT = process.env.RP_SHOT ? path.join(ROOT, 'docs/handoff/shots-rite-pack') : fs.mkdtempSync(path.join(require('os').tmpdir(), 'rp-shot-')); fs.mkdirSync(SHOT, { recursive: true });   // 저장소 캡처는 RP_SHOT=1 일 때만(검사마다 커밋 거리 안 만들기)
  try {
    for (const k of EX.filter((x) => !process.env.RP_EX || process.env.RP_EX.split(',').includes(x))) {
      for (const W of (k === 'standard' ? [1280, 1440] : [1280])) {
      const ctx = await br.newContext({ viewport: { width: W, height: 900 } }); const errs = [];
      await ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { localStorage.setItem('me_admin_token', 'test'); } catch (e) {} });
      await ctx.route('https://script.google.com/**', (rt) => gas.down ? rt.abort('internetdisconnected') : rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result: gasAns(rt.request().postData()) }) }));
      const url = `${base}/console.html?day=0&rf=T${k}&rpk=1&smr=1&S=${encodeURIComponent(Buffer.from(JSON.stringify(sOf(k))).toString('base64'))}`;
      /* 전날: 받기 */
      gas.down = false; let pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message));
      await pg.goto(url); await pg.waitForTimeout(1500);
      await pg.click('#rpkGet'); for (let z = 0; z < 60; z++) { await pg.waitForTimeout(250); const s = await pg.evaluate(() => window.__rpk()); if (s.m && !s.busy) break; }
      const d1 = await pg.evaluate(() => Object.assign(window.__rpk(), { line: document.getElementById('rpkLine').textContent }));
      if (W === 1280 && k === 'standard') await pg.locator('#rpkSec').screenshot({ path: path.join(SHOT, 'pack-got-1280.png') });
      await pg.close();
      /* 다음 날: 열자마자 GAS 끊김(목록 · 파일은 팩에서) → 인터넷 끊김 → 끝까지 */
      gas.down = true; const n0 = narrHits; pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message));
      await pg.goto(url); await pg.waitForTimeout(2500);
      await ctx.setOffline(true);
      await pg.evaluate(() => { window.__stalls = []; window.__srcs = new Set(); });
      const d2 = await pg.evaluate(() => Object.assign(window.__rpk(), { line: document.getElementById('rpkLine').textContent }));
      if (k === 'standard') { await pg.evaluate(() => { const e = document.getElementById('rpkSec'); e.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(1700); await pg.screenshot({ path: path.join(SHOT, `pack-offline-before-start-${W}.png`) }); }
      const shownBefore = await pg.evaluate(() => window.__rpk().miss.length); await pg.click('#go'); await pg.waitForTimeout(900); const g1 = await pg.evaluate(() => ({ started: !document.getElementById('go').offsetParent, shown: window.__rpk().miss.length, toast: (document.getElementById('toast') || {}).textContent || '' })); g1.before = shownBefore;   /* [RPK_ON_1212] «시작» 한 번에 바로 · ★[RPK_GAP_ROWS_1219] 빠진 것은 시작 전 줄이 말하고 시작 뒤 알림은 없다(옛 «빠진 소리 N곳» 기대 은퇴) */
      if (!g1.started) { await pg.click('#go'); }
      let last = '', same = 0, end = null; const t0 = Date.now();
      while (Date.now() - t0 < 240000) { await pg.waitForTimeout(200);
        const st = await pg.evaluate(() => { const r = window.__rpk(); if (r.src) window.__srcs.add(r.src); if (r.stall >= 0 && window.__stalls.indexOf(r.stall + ':' + r.stallWhy) < 0) window.__stalls.push(r.stall + ':' + r.stallWhy); const b = window.__bgmSt(); return { cur: b.cur, phase: b.phase, n: window.__bgmR().length }; });
        if (st.phase === 'end') { end = st; break; }
        const sig = st.cur + st.phase; same = sig === last ? same + 1 : 0; last = sig;
        if (st.phase !== 'clip' && same >= 3) { await pg.evaluate(() => window.__bgmGo.tap()); same = 0; } }
      const d3 = await pg.evaluate(() => ({ stalls: window.__stalls, srcs: [...window.__srcs], st: window.__bgmSt(), n: window.__bgmR().length }));
      if (k === 'standard') await pg.screenshot({ path: path.join(SHOT, `pack-offline-end-${W}.png`) });
      ok(`⑦ ${k} ${W} 전날 받기 — ${d1.line}`, !!d1.m && /^예식 팩 (\d+)\/\1 · /.test(d1.line) && !d1.why, JSON.stringify(d1));
      ok(`⑦ ${k} ${W} 다음 날 다시 열어도 팩 한 줄 그대로(받은 때 · 식순 판 · 바뀜 없음) — ${d2.line}`, d2.line === d1.line.replace(/ · 받는 중.*$/, '') && !/바뀌었어요/.test(d2.line), JSON.stringify({ d1: d1.line, d2: d2.line }));
      if (k === 'standard') { const e2 = await pg.evaluate(async () => { const e = window.__rpk().emg; const d = await new Promise((ok) => { const a = new Audio(e.url0); const t = setTimeout(() => ok(0), 8000); a.onloadedmetadata = () => { clearTimeout(t); ok(a.duration || 0); }; a.onerror = () => { clearTimeout(t); ok(0); }; }); return Object.assign({}, e, { dur: d }); });
        ok(`⑦ standard ${W} 비상 곡(사티 · 쇼팽) — 팩에 담겨 끊긴 채 blob 으로 물림 · 첫 곡 열림(${Math.round(e2.dur)}초) [RPK_EMG_1215]`, e2.xs >= 2 && e2.xok >= 2 && e2.songs.length >= 2 && e2.songs.every((x) => x === 'blob:') && e2.dur > 60, JSON.stringify(e2));
        ok(`⑦ standard ${W} 비상 대기 멘트(판 3)도 팩에 담겨 끊긴 채 blob 으로 물림 [EMG_WAIT_PICK3_1219]`, e2.xs >= 3 && e2.xok >= 3 && e2.wait === 'blob:', JSON.stringify({ xs: e2.xs, xok: e2.xok, wait: e2.wait })); }
      if (k === 'family') ok('⑦ family 축가 반주 — 전날 받아 이 기기에 둠 · 다음 날 GAS 가 끊겨도 받아 둠(ok)', d1.saved.indexOf('MR1') > -1 && d2.smr === 'ok', JSON.stringify({ d1: d1.saved, smr2: d2.smr }));
      ok(`⑦ ${k} ${W} 빠진 목록은 시작 전 팩 칸에 보이고 · «시작» 한 번에 바로 시작(붙잡지 않음) · 시작 뒤 «빠진 소리» 알림 없음 [RPK_GAP_ROWS_1219]`, g1.before > 0 && g1.started && !/빠진 소리/.test(g1.toast) && (end || d3.st.cur >= 0), JSON.stringify(g1));
      ok(`⑦ ${k} ${W} 인터넷 끊긴 채 끝까지 — 소리 멈춤 0 · 나레이션은 모두 blob · 서버 나레이션 받기(GET) 0(판 맞추기 HEAD 는 ⑧⑤ 가 시작 지연 0 으로 잰다)`, !!end && d3.stalls.length === 0 && d3.srcs.every((x) => x === 'blob:') && narrHits === n0, JSON.stringify({ end: !!end, d3, hits: narrHits - n0 }));
      ok(`⑦ ${k} ${W} 페이지 오류 0`, errs.length === 0, errs.slice(0, 3).join(' | '));
      await ctx.setOffline(false); await ctx.close(); }
    }
  } finally { await br.close(); srv.close(); }
}
/* ⑧ --guard: 6-0 검토 셋(11/30) — ① 스위치 꺼짐 = main 과 같은 요청 · 화면 ② 두 분 파일이 팩을 이긴다 ③ 저장소(IDB) 실패면 조용히 지금 길 */
if (process.argv.includes('--guard')) {
  const pw = require('playwright'); const { execSync } = require('node:child_process');
  const wav = (sec, f, sr = 16000) => { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(f ? 6000 * Math.sin(2 * Math.PI * f * i / sr) : 0), 44 + i * 2); return b; };
  const CLIP = wav(0.6, 330), VW = wav(1.2, 440), CLIP2 = wav(0.7, 523), VER = {}, HEADM = { hang: false };
  let MAIN = ''; try { MAIN = execSync('git show origin/main:console.html', { cwd: ROOT, maxBuffer: 1 << 26 }).toString(); } catch (e) {}
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (q.method === 'HEAD' && HEADM.hang && /^\/assets\/audio\/narration\//.test(u)) return;   /* 느린 망 흉내 — 판 맞추기 HEAD 가 답을 못 받는다 */
    if (/^\/assets\/audio\/narration\/.+\.mp3$/.test(u)) { const f = path.basename(u, '.mp3'), v = VER[f] || 'v1', b = v === 'v2' ? CLIP2 : CLIP; r.writeHead(200, { 'Content-Type': 'audio/wav', ETag: '"' + v + '"', 'Content-Length': b.length }); r.end(q.method === 'HEAD' ? undefined : b); return; }
    if (u === '/console-main.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(MAIN); return; }
    const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const wed = P.addDays(P.today(), 1), gas = { down: false };
  const gasAns = (q) => { if (q.fn === 'adminRitualFiles') return { ok: true, wedding: wed, okMap: {}, sup: {}, files: [{ id: 'V0', key: 'g0', name: 'g0.wav' }, { id: 'V1', key: 'g1', name: 'g1.wav' }, { id: 'V3', key: 'g3', name: 'g3.wav' }] };
    if (q.fn === 'adminRitualFileGet') return { ok: true, mime: 'audio/wav', data: VW.toString('base64') }; return { ok: false, error: '시험' }; };
  const br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const S0 = sOf('standard'), SV = Object.assign(JSON.parse(JSON.stringify(S0)), { guestVoice: 'couple', up: { g0: { id: 'V0' }, g1: { id: 'V1' }, g3: { id: 'V3' } } });
  const open = async (file, S, q, init) => { const ctx = await br.newContext({ viewport: { width: 1280, height: 900 } }), log = [], errs = [];
    await ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { localStorage.setItem('me_admin_token', 'test'); } catch (e) {} });
    if (init) await ctx.addInitScript(init);
    await ctx.route('https://script.google.com/**', (rt) => { const b = JSON.parse(rt.request().postData() || '{}'); log.push('GAS:' + b.fn + ':' + ((b.args || [])[1] || '')); return gas.down ? rt.abort('internetdisconnected') : rt.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result: gasAns(b) }) }); });
    const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); pg.on('request', (r) => { const u = r.url(); if (u.startsWith(base)) log.push(u.slice(base.length).split('?')[0]); });
    await pg.goto(`${base}/${file}?rf=TG&${q}S=${encodeURIComponent(Buffer.from(JSON.stringify(S)).toString('base64'))}`); await pg.waitForTimeout(2500); return { ctx, pg, log, errs }; };
  const runEnd = async (pg) => { await pg.evaluate(() => { window.__st = []; }); await pg.click('#go'); let again = false; for (let z = 0; z < 100; z++) { await pg.waitForTimeout(200); const g = await pg.evaluate(() => { const b = document.getElementById('go'); return { cur: window.__bgmSt().cur, vis: !!(b && b.offsetParent), shown: !!(window.__rpk && window.__rpk().on && window.__rpk().miss.length) }; }); if (g.cur >= 0) break; if (!again && g.vis && g.shown) { again = true; await pg.click('#go'); } }   /* 시작이 두 분 소리 받기를 기다리는 동안은 단추가 숨는다 · 팩 빠진 목록이 막았을 때만 한 번 더 */
    let last = '', same = 0; const t0 = Date.now(); let end = false, stalls = new Set();
    while (Date.now() - t0 < 240000) { await pg.waitForTimeout(200); const st = await pg.evaluate(() => { const b = window.__bgmSt(), t = document.getElementById('toast'); return { cur: b.cur, phase: b.phase, t: t ? t.textContent : '' }; });
      if (/재생하지 못했어요|멈췄어요/.test(st.t)) stalls.add(st.cur); if (st.phase === 'end') { end = true; break; } const sig = st.cur + st.phase; same = sig === last ? same + 1 : 0; last = sig; if (st.phase !== 'clip' && same >= 3) { await pg.evaluate(() => window.__bgmGo.tap()); same = 0; } }
    return { end, stalls: [...stalls] }; };
  try {
    /* ① 스위치 꺼짐 — main 판과 요청 · 화면이 같다 */
    if (!MAIN) ok('⑧① main 판을 못 읽음(origin/main)', false);
    else {
      const a = await open('console-main.html', SV, 'rpk=0&'), b = await open('console.html', SV, 'rpk=0&');   /* [RPK_ON_1212] 끄는 길 = ?rpk=0(옛 판도 rpk=0 이면 꺼짐) */
      const norm = (L) => L.map((x) => x.replace('/console-main.html', '/console.html')).filter((x) => x !== '/assets/rite-pack.js').sort().join('\n');
      const vb = await b.pg.evaluate(() => ({ fetchNative: /\[native code\]/.test(String(window.fetch)), sec: document.getElementById('rpkSec').hidden, on: window.__rpk().on, rf: window.__rfState() }));
      const va = await a.pg.evaluate(() => ({ rf: window.__rfState() }));
      const dbs = await b.pg.evaluate(() => indexedDB.databases ? indexedDB.databases().then((L) => L.map((d) => d.name)) : []);
      ok('⑧① 스위치 꺼짐 — 요청 기록(GAS 이름 · 파일 id · 사이트 파일)이 main 판과 같다(rite-pack.js 한 줄만 다름)', norm(a.log) === norm(b.log), JSON.stringify({ main: a.log, now: b.log }).slice(0, 900));
      ok('⑧① 스위치 꺼짐 — fetch 그대로(감싸지 않음) · 팩 칸 숨김 · 팩 저장소를 열지 않는다 · 두 분 소리 상태 main 과 같다', vb.fetchNative && vb.sec && vb.on === false && dbs.indexOf('me_rite_pack') < 0 && JSON.stringify(va.rf) === JSON.stringify(vb.rf), JSON.stringify({ vb, va, dbs }));
      const ra = await runEnd(a.pg), rb = await runEnd(b.pg);
      ok('⑧① 스위치 꺼짐 — 정석 끝까지 · 멈춤 main 과 같다(둘 다 0) · 페이지 오류 0', ra.end && rb.end && !ra.stalls.length && !rb.stalls.length && !a.errs.length && !b.errs.length, JSON.stringify({ ra, rb, e: a.errs.concat(b.errs).slice(0, 3) }));
      await a.ctx.close(); await b.ctx.close();
    }
    /* ①-2 [RPK_ON_1212] 대표님 «추천대로» 12/12 — 아무 표시 없이 열면 켜짐 · 고객 미리 듣기(embed=1)는 안 켜짐 */
    { const d = await open('console.html', S0, ''); const v = await d.pg.evaluate(() => ({ on: window.__rpk().on, sec: !document.getElementById('rpkSec').hidden, wrapped: !/\[native code\]/.test(String(window.fetch)) })); await d.ctx.close();
      const g = await open('console.html', S0, 'embed=1&'); const vg = await g.pg.evaluate(() => ({ on: window.__rpk ? window.__rpk().on : false, sec: document.getElementById('rpkSec') ? !document.getElementById('rpkSec').hidden : false })); await g.ctx.close();
      ok('⑧①-2 기본 켜짐 — ?rpk 없이 열면 팩 켜짐 · 팩 칸 보임 · GAS 받기 길 감쌈 / 고객 미리 듣기(embed=1)는 꺼짐', v.on === true && v.sec && v.wrapped && vg.on === false && !vg.sec, JSON.stringify({ v, vg })); }
    /* ② 두 분 파일이 팩을 이긴다 — 전날 팩(나레이션 g0 자리 포함) → 다음 날 열면 CLIPS = 두 분 소리 · 팩 나레이션은 대신(RF_ORIG) */
    { const d1 = await open('console.html', SV, 'rpk=1&'); await d1.pg.click('#rpkGet'); for (let z = 0; z < 60; z++) { await d1.pg.waitForTimeout(250); const s = await d1.pg.evaluate(() => window.__rpk()); if (s.m && !s.busy) break; } await d1.pg.close();
      const d2p = await d1.ctx.newPage(); await d2p.goto(`${base}/console.html?day=0&rf=TG&rpk=1&S=${encodeURIComponent(Buffer.from(JSON.stringify(SV)).toString('base64'))}`); await d2p.waitForTimeout(3000);
      const v = await d2p.evaluate(() => window.__rpk().own);
      ok('⑧② 두 분 목소리 자리 셋 — 지금 소리는 두 분 파일 · 팩 나레이션은 대신(RF_ORIG)으로만 · 순서 상관없이', Array.isArray(v) && v.length === 3 && v.every((x) => x[1] === true && x[2] === true), JSON.stringify(v));
      await d1.ctx.close(); }
    /* ④ [RITE_PACK_FRESH] 1-0 부탁(J-177) — 전날 받은 뒤 같은 슬러그로 파일이 바뀌면, 인터넷 될 때 열면 그 파일만 새 판으로 · 나머지는 그대로 */
    { const d1 = await open('console.html', S0, 'rpk=1&'); await d1.pg.click('#rpkGet'); for (let z = 0; z < 60; z++) { await d1.pg.waitForTimeout(250); const s = await d1.pg.evaluate(() => window.__rpk()); if (s.m && !s.busy) break; }
      const f0 = cuesOf(S0).find((c) => c.file).file, before = await d1.pg.evaluate(() => window.__rpk().m.nVer); await d1.pg.close(); VER[f0] = 'v2';
      const p2 = await d1.ctx.newPage(); await p2.goto(`${base}/console.html?day=0&rf=TG&rpk=1&S=${encodeURIComponent(Buffer.from(JSON.stringify(S0)).toString('base64'))}`); await p2.waitForTimeout(4000);
      const v = await p2.evaluate(async (f) => { const r = await RitePack.get('n|' + f); return { fresh: window.__rpk().fresh, tag: r && r.tag, bytes: r && r.bytes, nVer: window.__rpk().m.nVer, line: document.getElementById('rpkLine').textContent }; }, f0);
      const p3 = await d1.ctx.newPage(); await p3.goto(`${base}/console.html?day=0&rf=TG&rpk=1&S=${encodeURIComponent(Buffer.from(JSON.stringify(S0)).toString('base64'))}`); await p3.waitForTimeout(3000);
      const v3 = await p3.evaluate(() => window.__rpk().fresh); delete VER[f0];
      ok(`⑧④ 같은 슬러그 파일이 바뀌면 그 파일만 새 판(${f0}) · 나레이션 판 바뀜 · 한 줄에 «새 판으로 받음» · 다시 열면 0`, v.fresh === 1 && v.tag === '"v2"' && v.bytes === CLIP2.length && v.nVer !== before && /나레이션 1개 새 판으로 받음/.test(v.line) && v3 === 0, JSON.stringify({ v, v3, before }));
      await d1.ctx.close(); }
    /* ⑤ 6-0 기준 — 망이 느리거나 없어 판 맞추기(HEAD)가 답을 못 받아도 «시작»이 늦지 않는다 · 조용히(알림 · 빠짐 없음) · 3초 한도 */
    { const d1 = await open('console.html', S0, 'rpk=1&'); await d1.pg.click('#rpkGet'); for (let z = 0; z < 60; z++) { await d1.pg.waitForTimeout(250); const s = await d1.pg.evaluate(() => window.__rpk()); if (s.m && !s.busy) break; } await d1.pg.close();
      const startMs = async (hang) => { HEADM.hang = hang; const p = await d1.ctx.newPage(); await p.goto(`${base}/console.html?day=0&rf=TG&rpk=1&S=${encodeURIComponent(Buffer.from(JSON.stringify(S0)).toString('base64'))}`); await p.waitForTimeout(1200);
        const t0 = Date.now(); await p.click('#go'); let again = false, ms = -1; for (let z = 0; z < 300; z++) { await p.waitForTimeout(50); const g = await p.evaluate(() => ({ cur: window.__bgmSt().cur, phase: window.__bgmSt().phase, shown: window.__rpk().miss.length, vis: !!document.getElementById('go').offsetParent, rs: (document.getElementById('conResume') || {}).textContent || '' })); if (process.env.RP_DBG && z % 20 === 0) console.log('dbg', hang, z, JSON.stringify(g)); if (g.cur >= 0 || !g.vis) { ms = Date.now() - t0; break; }   /* [RPK_ON_1212] 시작 = 준비 화면이 닫힌 순간(«시작» 한 번) */ if (!again && g.shown && g.vis) { again = true; await p.click('#go'); } }   /* 시작 = 준비 화면이 닫히고 진행 화면이 선 순간(첫 큐는 GO 로 나간다) */
        const v = await p.evaluate(() => ({ line: document.getElementById('rpkLine').textContent, fresh: window.__rpk().fresh, miss: window.__rpk().miss, toast: (document.getElementById('toast') || {}).textContent || '' }));
        const t1 = Date.now(), ch = await p.evaluate(() => RitePack.checkNarr().then((L) => L.length)), cms = Date.now() - t1; await p.close(); return { ms, v, cms, ch }; };
      const base0 = await startMs(false), hung = await startMs(true); HEADM.hang = false;
      ok(`⑧⑤ 판 맞추기 HEAD 가 답을 못 받아도 시작 지연 0(보통 ${base0.ms}ms · HEAD 멈춤 ${hung.ms}ms · 차이 1초 안) · 판 맞추기 자체는 3초 한도(${hung.cms}ms)`, base0.ms >= 0 && hung.ms >= 0 && hung.ms - base0.ms < 1000 && hung.cms < 4500 && hung.ch === 0, JSON.stringify({ base0, hung }));
      ok('⑧⑤ HEAD 실패는 조용히 — 새 판 0 · 한 줄 · 알림에 «받지 못했어요» 없음 · 빠진 목록은 보통 때와 같다', hung.v.fresh === 0 && !/못/.test(hung.v.line) && !/못했어요/.test(hung.v.toast) && JSON.stringify(hung.v.miss) === JSON.stringify(base0.v.miss), JSON.stringify({ b: base0.v, h: hung.v }));
      await d1.ctx.close(); }
    /* ⑥ [RPK_LIGHT_1130] 시작 전 가만히 있을 때 엔진(RitualCue.build)을 다시 돌리지 않는다 — 식순이 바뀔 때만 */
    { const c = await open('console.html', S0, 'rpk=1&'); await c.pg.waitForTimeout(2000);
      const n = await c.pg.evaluate(async () => { let k = 0; const o = RitualCue.build; RitualCue.build = function () { k++; return o.apply(this, arguments); }; await new Promise((r) => setTimeout(r, 6000)); RitualCue.build = o; return k; });
      ok(`⑧⑥ 시작 전 6초 가만히 — 팩 칸이 엔진을 다시 돌린 횟수 ${n}(0 이어야 · 종전 1.5초마다)`, n === 0, String(n)); await c.ctx.close(); }
    /* ③ 저장소 실패(사파리 · 용량 · 사생활 창) — 조용히 지금 길로 */
    { const c = await open('console.html', S0, 'rpk=1&', () => { try { const o = IDBFactory.prototype.open; IDBFactory.prototype.open = function () { throw new DOMException('test', 'QuotaExceededError'); }; } catch (e) {} });
      await c.pg.click('#rpkGet'); await c.pg.waitForTimeout(3000);
      const v = await c.pg.evaluate(() => ({ r: window.__rpk(), line: document.getElementById('rpkLine').textContent }));
      const r = await runEnd(c.pg);
      ok('⑧③ 저장소 실패 — 페이지 오류 0 · 받기는 «받지 못했어요(코드 M4 · 이 기기에 못 둠)» 한 줄 · 정석 끝까지 멈춤 0(인터넷 있는 지금 길)', !c.errs.length && /받지 못했어요 \(코드 M4\)/.test(v.line) && r.end && !r.stalls.length, JSON.stringify({ e: c.errs.slice(0, 3), line: v.line, r }));
      await c.ctx.close(); }
  } finally { await br.close(); srv.close(); }
}
/* ⑨ --sw [RPK_SW_1215]: 서버를 아예 끈 채(진짜 오프라인) 새로 고침 · 새 탭 · 크롬 재시작 → 콘솔 화면이 열리고 «다음»으로 끝까지 · ?sw=0 이면 풀림
     깨 보기: 서비스 워커 없이(?sw=0) 같은 걸 하면 화면이 안 열린다 */
if (process.argv.includes('--sw')) {
  const pw = require('playwright'), os = require('node:os');
  const wav = (sec, f, sr = 16000) => { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(f ? 6000 * Math.sin(2 * Math.PI * f * i / sr) : 0), 44 + i * 2); return b; };
  const CLIP = wav(0.6, 330), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
  let srv = null, socks = new Set(), port = 0;
  const up = () => new Promise((r) => { srv = http.createServer((q, res) => { const u = decodeURIComponent(q.url.split('?')[0]);
      if (/^\/assets\/audio\/narration\/.+\.mp3$/.test(u)) { res.writeHead(200, { 'Content-Type': 'audio/wav', ETag: '"t1"', 'Content-Length': CLIP.length }); res.end(q.method === 'HEAD' ? undefined : CLIP); return; }
      const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); });
    srv.on('connection', (c) => { socks.add(c); c.on('close', () => socks.delete(c)); }); srv.listen(port, '127.0.0.1', () => { port = srv.address().port; r(); }); });
  const down = () => new Promise((r) => { for (const c of socks) c.destroy(); srv.close(() => r()); });
  await up(); const base = () => `http://127.0.0.1:${port}`;
  const S = sOf('standard'), url = (q) => `${base()}/console.html?day=0&${q || ''}S=${encodeURIComponent(Buffer.from(JSON.stringify(S)).toString('base64'))}`;
  const launch = (dir) => pw.chromium.launchPersistentContext(dir, { viewport: { width: 1280, height: 900 }, args: ['--autoplay-policy=no-user-gesture-required'] });
  const init = (ctx) => ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
  const opened = async (pg) => { try { return await pg.evaluate(() => !!(window.__rpk && document.getElementById('go'))); } catch (e) { return false; } };
  const swReady = async (pg) => { for (let z = 0; z < 80; z++) { await pg.waitForTimeout(250); const v = await pg.evaluate(() => window.__rpk().sw); if (v && v.on && v.n === v.of && v.n > 3) return v; } return await pg.evaluate(() => window.__rpk().sw); };
  const runEnd = async (pg) => { await pg.click('#go'); let last = '', same = 0, end = false; const t0 = Date.now(), st = new Set();
    while (Date.now() - t0 < 240000) { await pg.waitForTimeout(200); const v = await pg.evaluate(() => { const r = window.__rpk(), b = window.__bgmSt(); return { cur: b.cur, phase: b.phase, stall: r.stall, why: r.stallWhy, src: r.src }; });
      if (v.stall >= 0) st.add(v.stall + ':' + v.why); if (v.phase === 'end') { end = true; break; } const sig = v.cur + v.phase; same = sig === last ? same + 1 : 0; last = sig; if (v.phase !== 'clip' && same >= 3) { await pg.evaluate(() => window.__bgmGo.tap()); same = 0; } }
    return { end, stalls: [...st] }; };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-sw-')), dirOff = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-sw0-'));
  try {
    /* 인터넷 될 때: 열기 → 화면 담김 → 예식 팩 받기 → 다시 담김 */
    let ctx = await launch(dir); await init(ctx); let pg = ctx.pages()[0] || await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(url()); const s1 = await swReady(pg);
    await pg.click('#rpkGet'); for (let z = 0; z < 80; z++) { await pg.waitForTimeout(250); const v = await pg.evaluate(() => window.__rpk()); if (v.m && !v.busy) break; }
    const s2 = await swReady(pg);
    ok(`⑨ 인터넷 될 때 화면 파일 담김(${s2 && s2.n}/${s2 && s2.of}) · 예식 팩 받음`, !!(s1 && s1.on && s2 && s2.on && s2.n === s2.of && s2.n > 3) && !!(await pg.evaluate(() => window.__rpk().m)), JSON.stringify({ s1, s2 }));
    await down();   // ★진짜 오프라인 — 서버가 없다
    /* ① 새로 고침 */
    await pg.reload().catch(() => {}); await pg.waitForTimeout(1500); const o1 = await opened(pg);
    const r1 = o1 ? await runEnd(pg) : { end: false };
    ok('⑨ 서버 꺼진 채 새로 고침 → 콘솔 화면 열림 · «다음»으로 끝까지 · 소리 멈춤 0', o1 && r1.end && !r1.stalls.length, JSON.stringify({ o1, r1 }));
    /* ② 새 탭 */
    const p2 = await ctx.newPage(); await p2.goto(url()).catch(() => {}); await p2.waitForTimeout(1500); const o2 = await opened(p2);
    ok('⑨ 서버 꺼진 채 새 탭으로 같은 주소 → 콘솔 화면 열림 · 팩 한 줄 그대로', o2 && /^예식 팩 \d+\/\d+ · /.test(await p2.evaluate(() => document.getElementById('rpkLine').textContent)), String(o2));
    await ctx.close();
    /* ③ 크롬 재시작 */
    ctx = await launch(dir); await init(ctx); pg = ctx.pages()[0] || await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(url()).catch(() => {}); await pg.waitForTimeout(1500); const o3 = await opened(pg); const r3 = o3 ? await runEnd(pg) : { end: false };
    ok('⑨ 서버 꺼진 채 크롬을 껐다 켜기 → 콘솔 화면 열림 · «다음»으로 끝까지 · 소리 멈춤 0', o3 && r3.end && !r3.stalls.length, JSON.stringify({ o3, r3 }));
    /* 6-3 검토 ③ — 고객 미리 듣기(embed=1)는 담아 둔 화면으로 열리지 않는다(서버 꺼진 채 열면 안 열림) */
    { const pe = await ctx.newPage(); await pe.goto(url('embed=1&')).catch(() => {}); await pe.waitForTimeout(1200); const oe = await opened(pe); await pe.close();
      ok('⑨ 고객 미리 듣기(embed=1)는 워커를 안 탄다 — 서버 꺼진 채 열면 담아 둔 화면이 나가지 않는다', oe === false, String(oe)); }
    ok('⑨ 페이지 오류 0', errs.length === 0, errs.slice(0, 3).join(' | '));
    /* 끄는 길 ?sw=0 — 서버 다시 켜고 열면 등록 · 캐시가 풀린다 */
    await up(); await pg.goto(url('sw=0&')); await pg.waitForTimeout(2500);
    const off = await pg.evaluate(async () => ({ regs: (await navigator.serviceWorker.getRegistrations()).filter((r) => /\/console\/?$/.test(r.scope)).length, cache: await caches.has('me-console-shell-v1'), sw: window.__rpk().sw }));
    { const pm = await ctx.newPage(); await pm.goto(base() + '/mypage.html').catch(() => {}); await pm.waitForTimeout(800); const cm = await pm.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)).catch(() => 'err'); await pm.close();
      ok('⑨ 마이페이지 등 콘솔 밖 쪽은 워커가 걸리지 않는다(scope /console)', cm === false, String(cm)); }
    ok('⑨ ?sw=0 → /console 등록 0 · 화면 캐시 지움', off.regs === 0 && off.cache === false, JSON.stringify(off));
    await ctx.close();
    /* 깨 보기 — 서비스 워커 없이(?sw=0) 받은 뒤 서버를 끄고 새로 고침하면 화면이 안 열린다 */
    ctx = await launch(dirOff); await init(ctx); pg = ctx.pages()[0] || await ctx.newPage();
    await pg.goto(url('sw=0&')); await pg.waitForTimeout(1500); await pg.click('#rpkGet'); await pg.waitForTimeout(4000);
    await down(); await pg.reload().catch(() => {}); await pg.waitForTimeout(1500); const ob = await opened(pg);
    ok('⑨ 깨 보기 — 서비스 워커 없이는 서버 꺼진 채 새로 고침하면 화면이 안 열린다(이 검사가 워커에 기대고 있다)', ob === false, String(ob));
    await ctx.close();
  } finally { try { await down(); } catch (e) {} }
}

FIN = true;
console.log(bad ? `\n${bad}건 실패` : '\n모두 통과');
process.exit(bad ? 1 : 0);
