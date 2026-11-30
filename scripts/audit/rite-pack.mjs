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
let bad = 0; const ok = (m, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || !x ? '' : '\n     ' + x)); if (!c) bad++; };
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
  const miss = L.filter((it) => !fs.existsSync(path.join(NDIR, it.file + '.mp3')));
  const mb = L.reduce((a, it) => a + (fs.existsSync(path.join(NDIR, it.file + '.mp3')) ? fs.statSync(path.join(NDIR, it.file + '.mp3')).size : 0), 0) / 1e6;
  per[k] = L;
  ok(`① ${k}: 나레이션 ${L.length}개 · ${mb.toFixed(1)}MB · 저장소에 없는 파일 0 · 주소는 엔진 clipDir`, L.length > 15 && miss.length === 0 && L.every((it) => it.url === Q.PARAM.clipDir + it.file + '.mp3'), miss.map((x) => x.file).join(','));
}
ok('① 같은 파일은 한 번만(받기 · 저장 겹침 없음)', EX.every((k) => new Set(per[k].map((x) => x.file)).size === per[k].length));
/* 넘침 대신(alt)도 담는다 — 가족 코스 덕담 3분 넘김(narr-bless-end-long) · 이 줄이 빠지면 끊긴 날 넘침 자리가 소리 없음 */
ok('① 넘침 대신(alt.file)도 담는다 — 가족: narr-bless-end-long', per.family.some((x) => x.why === 'alt' && x.slug === 'narr-bless-end-long'), per.family.filter((x) => x.why !== 'cue').map((x) => x.slug).join(','));
ok('① 살림 줄(rescue.file)이 있으면 담는다(빈 slug 는 뺀다)', P.narrNeed([{ slug: 'a', file: '01_a', rescue: { slug: 'r', file: '09_r' } }, { slug: 'b', file: '', rescue: { slug: '', file: '' } }]).map((x) => x.file).join() === '01_a,09_r');
/* 깨 보기: 큐만 세면(alt · rescue 빼면) 위 줄이 빨강이 되는가 — 같은 목록을 큐만으로 다시 세어 본다 */
ok('① 깨 보기 — 큐만 세면 가족 목록이 줄어든다(alt 검사가 살아 있다)', cuesOf(sOf('family')).filter((c) => c.file).length < per.family.length);

/* ② 세기만 하는 것 · 빠진 목록 */
const L2 = P.need({ cues: [{ slug: 'a', file: '01_a' }], own: [{ kind: 'mu', key: 'c|X|mu|1', label: '입장 곡' }], voice: [{ key: 'g0', label: '하객 입장 때' }], bgm: [{ id: 'M1', label: '하객 맞이' }], video: [{ key: 'vd|pre', label: '식전 영상' }] });
ok('② 두 분 목소리 · BGM 칸 · 영상은 세기만(count) · 영상은 받지 않는다', L2.filter((x) => x.count).map((x) => x.kind).join() === 'v,b,vd' && P.need({ video: [{ key: 'vd|pre' }] }).every((x) => x.kind === 'vd' && x.count));
ok('② 빠진 목록 = 있다고 답하지 않은 것', P.missing(L2, (k) => k !== 'b|M1' && k !== 'n|01_a').map((x) => x.key).join() === 'n|01_a,b|M1');

/* ②-1 [RITE_PACK_OWN] 두 분 목록 파일 — 입장 곡 · 입장 반주 · 축가 반주(key mr · ③-2a SMR 과 같은 파일) · 모르는 종류 · 빈 id 는 뺀다 */
const OW = P.ownNeed('X12', [{ kind: 'mu', id: 'rec:k1' }, { kind: 'mumr', id: 'rec:k1-ai' }, { kind: 'mr', id: 'F9' }, { kind: 'zz', id: '1' }, { kind: 'mr', id: '' }]);
ok('②-1 두 분 목록 파일 — 입장 곡 · 입장 곡 반주 · 축가 반주 셋 · 열쇠 c|rf|종류|id', OW.map((x) => x.label).join() === '입장 곡,입장 곡 반주,축가 반주' && OW[2].key === 'c|X12|mr|F9' && OW[2].key === P.ownKey('X12', 'mr', 'F9'), JSON.stringify(OW));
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

/* ⑤ 지킬 것 — 1단계는 서비스 워커 없음(6-0 결정 3) · 관리 GAS 는 부르지 않는다(7부 함수 · 읽기는 콘솔 길 그대로) */
const src = fs.readFileSync(path.join(ROOT, 'assets/rite-pack.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok('⑤ 서비스 워커 · Cache Storage 를 쓰지 않는다(1단계)', !/serviceWorker|caches\./.test(src));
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
      const n = await RitePack.attach(window.__L, CLIPS, RF_OWN, RF_ORIG);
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
console.log(bad ? `\n${bad}건 실패` : '\n모두 통과');
process.exit(bad ? 1 : 0);
