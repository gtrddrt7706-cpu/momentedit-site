#!/usr/bin/env node
/* ★★[PREP_MISS_SYNC 2026-11-30 · PREP_MISS_1130 · 7부 J-1129-146 ③] 관리자 홈 «자료 빠짐 n» 칩을 서버가 센다(automation/admin/admin.gs _prepMissOf_).
   그 규칙은 assets/send-list.js SendList.build 의 «① 스튜디오에 보낼 것» 넷(mr · fx · bl · sp)을 옮긴 것이다 — 두 곳이 갈라지면 여기서 빨강.
   잰다(식순 초안 여러 판 × 받은 것 × 날짜):
     ① 안 온 수 n = SendList 의 그 넷 중 got 아닌 줄 수
     ② 마감 지남 late = SendList 의 그 넷 중 status 'late' 가 있나
     ③ 안 온 줄의 열쇠 · 마감 날(due) = SendList 의 id · dueYmd
     ④ 진짜 GAS 샌드박스(gas-lint loadGas)에도 _prepMissOf_ 가 있고 같은 답을 낸다
     ⑤ 이름(NAME)이 서버 RF_PREP 와 같다
   --selftest : 일부러 어긋난 판(축가 마감 3 → 7)을 넣어 이 검사가 빨강이 되는지 본다. 종료 코드 0 통과 · 1 실패 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { createRequire } from 'node:module';
import { loadGas } from './gas-lint.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SL = require(path.join(ROOT, 'assets/send-list.js'));
const GS = fs.readFileSync(path.join(ROOT, 'automation/admin/admin.gs'), 'utf8');

/* admin.gs 에서 function _prepMissOf_ 본문만 떼어 낸다(괄호 세기) */
function cut(src) {
  const i = src.indexOf('function _prepMissOf_(');
  if (i < 0) return '';
  let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  return '';
}
function load(fnSrc) { const box = { _gsr_() {} }; vm.runInNewContext(fnSrc + '\nthis.f = _prepMissOf_;', box); return box.f; }

/* 서버가 두 분 화면에 주는 꼴(_rfPrepPub) — id 있는 것만 */
const pub = (m) => { const o = {}; Object.keys(m).forEach((k) => { if (m[k] && m[k].id) o[k] = m[k]; }); return o; };

function variants() {
  const out = [], frees = [undefined, 'speech', 'etc', 'video', 'stage', 'gift', 'hand', 'dance'];
  const preps = [{}, { mr: { id: 'F1', name: '반주.mp3' } }, { bl: { id: 'F2' }, sp: { id: 'F3' } }, { mr: { name: '이름만' } }, { fx: { id: 'F4' }, mr: { id: 'F5', st: 'ready' } }];
  const txs = [undefined, { 'bless.p': '덕담 글' }, { 'free.p': '  ' }, { 'bless.p': '', 'free.p': '축사 글' }];
  const dates = [['2027-05-01', '2027-04-01'], ['2027-05-01', '2027-04-25'], ['2027-05-01', '2027-04-27'], ['2027-05-01', '2027-04-28'], ['2027-05-01', '2027-04-29'], ['2027-05-01', '2027-04-30'], ['2027-01-03', '2026-12-30'], ['', '2027-04-01']];
  let n = 0;
  for (let mask = 0; mask < 32; mask++) for (const fw of frees) {
    const on = {}; ['song', 'bless', 'free', 'ring', 'cake'].forEach((k, i) => { if (mask & (1 << i)) on[k] = 1; });
    const S = { on, freeWhat: fw };
    if (n % 7 === 3) S.mkc = { 'p:bless:0': 'site' }; if (n % 7 === 5) S.mkc = { 'p:free:0': 'site', 'p:ring:0': 1 };
    const tx = txs[n % txs.length]; if (tx) S.tx = tx;
    out.push({ S, prep: preps[n % preps.length], wed: dates[n % dates.length][0], today: dates[(n >> 2) % dates.length][1] });
    n++;
  }
  return out;
}

function run(f, quiet) {
  let fail = 0; const ok = (m, c, d) => { if (!quiet || !c) console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500)}`); if (!c) fail++; };
  const V = variants(); let bad = [];
  for (const v of V) {
    const L = SL.build({ S: v.S, files: pub(v.prep), wed: v.wed, today: v.today, voice: { sup: {} } });
    const four = L.send.filter((r) => ['mr', 'fx', 'bl', 'sp'].includes(r.id) && !r.got);
    const want = { n: four.length, late: four.some((r) => r.status === 'late'), rows: four.map((r) => r.id + '@' + (r.dueYmd || '')).sort() };
    const g = f(v.S, v.prep, v.wed, v.today);
    const have = { n: g.n, late: g.late, rows: g.rows.map((r) => r.k + '@' + (r.due || '')).sort() };
    if (JSON.stringify(want) !== JSON.stringify(have)) bad.push({ v, want, have });
  }
  ok(`①②③ n · 마감 지남 · 안 온 줄 · 마감 날이 SendList 와 같다(${V.length}판)`, !bad.length, bad[0]);
  const late = V.filter((v) => f(v.S, v.prep, v.wed, v.today).late).length, some = V.filter((v) => f(v.S, v.prep, v.wed, v.today).n).length;
  ok(`판이 고르게 섞였다(빠짐 있음 ${some} · 마감 지남 ${late} · 전체 ${V.length})`, some > 20 && late > 5 && some < V.length, { some, late });
  return fail;
}

const FN = cut(GS);
if (!FN) { console.log('FAIL admin.gs 에서 function _prepMissOf_ 를 못 찾았다'); process.exit(1); }
if (process.argv.includes('--selftest')) {
  const badSrc = FN.replace('song: 3,', 'song: 7,');
  if (badSrc === FN) { console.log('FAIL selftest — 바꿀 자리를 못 찾았다'); process.exit(1); }
  const f = run(load(badSrc), true);
  console.log(f ? `ok   selftest — 어긋난 판(축가 마감 7)은 빨강(${f}건)` : 'FAIL selftest — 어긋난 판인데 통과했다(죽은 검사)');
  process.exit(f ? 0 : 1);
}
let fail = run(load(FN), false);
/* ④ 진짜 GAS 샌드박스 */
const { sandbox: G, errors } = loadGas();
const okG = !errors.length && typeof G._prepMissOf_ === 'function';
console.log(`${okG ? 'ok  ' : 'FAIL'} ④ GAS 샌드박스에 _prepMissOf_ 가 있다${errors.length ? ' → ' + errors[0].file + ': ' + errors[0].message : ''}`); if (!okG) fail++;
if (okG) {
  const S = { on: { song: 1, bless: 1, free: 1 }, tx: { 'bless.p': '글' } };
  const a = JSON.stringify(G._prepMissOf_(S, {}, '2027-05-01', '2027-04-29')), b = JSON.stringify(load(FN)(S, {}, '2027-05-01', '2027-04-29'));
  console.log(`${a === b ? 'ok  ' : 'FAIL'} ④ 샌드박스 답 = 떼어 낸 함수 답`); if (a !== b) fail++;
  /* ⑤ 이름 = RF_PREP */
  const names = {}; ['mr', 'fx', 'bl', 'sp'].forEach((k) => { const S2 = { on: { song: 1, bless: 1, free: 1 }, freeWhat: 'speech' }; const r = G._prepMissOf_(S2, {}, '', '').rows.concat(G._prepMissOf_({ on: {} }, {}, '', '').rows); r.forEach((x) => { names[x.k] = x.name; }); });
  const src80 = fs.readFileSync(path.join(ROOT, 'automation/platform/80_production.gs'), 'utf8'), rm = src80.match(/var RF_PREP = (\{[^}]*\})/);
  const RF = rm ? Function('return ' + rm[1])() : {};
  const nameBad = Object.keys(names).filter((k) => names[k] !== RF[k]);
  const inSrc = /var NAME = \{ mr: '축가 반주', fx: '준비한 순서 파일', bl: '덕담 원고', sp: '축사 원고' \}/.test(FN) && JSON.stringify(RF) === JSON.stringify({ mr: '축가 반주', fx: '준비한 순서 파일', bl: '덕담 원고', sp: '축사 원고' });
  console.log(`${!nameBad.length && inSrc ? 'ok  ' : 'FAIL'} ⑤ 이름(NAME)이 서버 RF_PREP 와 같다`); if (nameBad.length || !inSrc) fail++;
  /* ⑥ «id 있는 기록만 받음»의 근거 — 두 분 화면(SendList 의 files)은 서버 _rfPrepPub 를 거친다 · 그것이 id 없는 기록을 버리므로 fileOf 의 «name 만»은 닿지 않는다(7-0 검토 1130).
     _rfPrepPub 가 name 만 있는 기록도 내보내게 바뀌면 여기서 빨강 → _prepMissOf_ 의 got 도 함께 고친다 */
  const pubSrc = (src80.match(/function _rfPrepPub\(code\)[\s\S]*?\n}/) || [''])[0];
  const pubOk = /if \(v && v\.id\) out\[k\]/.test(pubSrc) && /f && typeof f === 'object' && f\.id\)/.test(FN);
  console.log(`${pubOk ? 'ok  ' : 'FAIL'} ⑥ 받음 = id 있는 기록(서버 _rfPrepPub 와 같은 거름)`); if (!pubOk) fail++;
}
console.log(fail ? `\nPREP_MISS_SYNC FAIL ${fail}` : '\nPREP_MISS_SYNC OK'); process.exit(fail ? 1 : 0);
