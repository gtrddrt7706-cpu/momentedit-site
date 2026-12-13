// [STAGE_ORDER_BY_NAME 2026-09-26 코워크 회신8-2] sent-lib --stage 로 깐 폴더는 이름 차례로 순서가 증명된다 — 길이 상관이 낮아도 멈추지 않는다.
//
//   node scripts/audit/stage-order-name.mjs
//   ASSEMBLE_SRC=<옛 assemble-narration.mjs> node scripts/audit/stage-order-name.mjs   # 고치기 전 판이 멎는지(재현 증거)
//
// 가짜 소리로 2_진행_전반 을 깐다 — 문장마다 예상 길이(음절 ÷ 5초) · 단, «신랑 신부, 입장!»(입장 여섯 자리)만 3.4초(사장님이 고른 1.4초 판 실측).
//   ① 이름 차례 = 대장 차례 → 순서 검증을 통과(길이 상관은 참고로만 찍힘)
//   ② 이름 두 개를 서로 바꾼 폴더(입장 ↔ 같은 클립의 가장 긴 문장) → 종전대로 r < 0.85 에서 멈춤(안전망은 그대로)
// ★저장소 밖 임시 폴더에서 돈다 — 조립 결과(--out)와 _recorded.json 도 그 안에만 생긴다.
// 종료 코드 0 통과 · 1 실패 · 2 재지 못함
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { console.log('못 쟀다 — ffmpeg 없음'); process.exit(2); }
let fail = 0;
const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d == null ? '' : ' → ' + d}`); if (!c) fail++; };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'stageorder-'));
const cp = (rel, src) => { const d = path.join(T, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.cpSync(src || path.join(ROOT, rel), d, { recursive: true }); };
cp('scripts/assemble-narration.mjs', process.env.ASSEMBLE_SRC || undefined);
cp('scripts/clip-select.mjs'); cp('scripts/lib/when-keep.mjs'); cp('scripts/lib/cps.mjs');   /* [LAYER_PLAN_1108] 조립기가 4층 자리 쉼을 재려고 cps 를 읽는다 */ cp('docs/plans/식순연구/타입캐스트/manifest.json');  // [WHEN_KEEP_MARKS] 조립기가 when-keep 을 함께 읽는다
const man = JSON.parse(fs.readFileSync(path.join(T, 'docs/plans/식순연구/타입캐스트/manifest.json'), 'utf8'));
const part = man.parts.find((p) => /진행_전반/.test(p.file));
const flat = []; for (const c of man.clips.filter((c) => c.part === part.file)) for (const s of c.sents) flat.push({ id: String(c.no).padStart(2, '0') + '_' + c.file + '_' + s.i, text: s.text });
const src = path.join(T, 'src'); fs.mkdirSync(src);
/* ★★[STAGE_ORDER_GOOD_LOW 2026-10-11] ① 의 바른 차례는 길이 상관이 0.85 «아래»여야 이름 증명 길을 잰다.
   종전 가짜 소리(음절 ÷ 5초 · 입장만 3.4초)는 2_진행_전반 이 67문장일 때 r = 0.848 로 겨우 아래였고, 133(감사문 여는 말)이 들어 68문장이 되자
   0.858 로 올라 조립기가 상관만으로 통과했다 — ① 이 이름 증명을 한 번도 안 거치고 빨강이 됐다([STAGE_ORDER_SWAP_FAR] 와 같은 병 · 문장이 늘면 이빨이 빠진다).
   그래서 세 문장에 하나는 1.7배로 깐다(성우마다 쉼이 다른 것을 흉내) — 문장 수와 상관없이 상관이 낮다. 아래 ①-0 이 재기 전에 0.85 아래인지 먼저 본다.
   문턱 0.85 는 손대지 않는다. */
const sylOf0 = (t) => (t.match(/[가-힣]/g) || []).length;
flat.forEach((x, k) => {
  x.sec = x.text === '신랑 신부, 입장!' ? 3.4 : Math.max(0.6, sylOf0(x.text) / 5) * (k % 3 === 0 ? 2.0 : 1);   // [SOURCE_FIRST_1016] 자료 글로 문장이 길어져 1.7배로는 r = 0.866 — 2.0배로(r ≈ 0.79) · 문턱은 그대로
  x.f = path.join(src, k + '.flac');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=${300 + k}:duration=${x.sec.toFixed(2)}`, '-ar', '44100', '-ac', '1', x.f]);
});
const pearson = (a, b) => { const n = a.length, ma = a.reduce((p, q) => p + q, 0) / n, mb = b.reduce((p, q) => p + q, 0) / n;
  let u = 0, da = 0, db = 0; for (let k = 0; k < n; k++) { const p = a[k] - ma, q = b[k] - mb; u += p * q; da += p * p; db += q * q; } return u / Math.sqrt(da * db); };
{ const r0 = pearson(flat.map((x) => x.sec), flat.map((x) => sylOf0(x.text) / 5));
  ok(`①-0 바른 차례도 길이 상관이 0.85 아래다(예상 r = ${r0.toFixed(3)}) — 그래야 ① 이 이름 증명 길을 잰다 [STAGE_ORDER_GOOD_LOW]`, r0 < 0.85, '가짜 소리를 다시 깔 것 — 문턱을 옮기지 말 것'); }
function lay(dir, order) { fs.mkdirSync(dir, { recursive: true }); order.forEach((x, n) => fs.copyFileSync(x.f, path.join(dir, String(n + 1).padStart(4, '0') + '_' + x.id + '.flac'))); }
const run = (inDir, out) => spawnSync('node', [path.join(T, 'scripts/assemble-narration.mjs'), '--in', inDir, '--part', part.file.split('_')[0], '--out', out], { encoding: 'utf8', cwd: T, timeout: 600000 });

const good = path.join(T, 'good'); lay(good, flat);
const r1 = run(good, path.join(T, 'out1')), o1 = r1.stdout + r1.stderr;
const line1 = (o1.match(/순서 검증 · [^\n]*/) || [''])[0];
ok(`① 이름 차례 = 대장 차례 → 멈추지 않는다(${flat.length}자리 · 입장 여섯 자리 3.4초) [STAGE_ORDER_BY_NAME]`, !/순서가 어긋난 것으로 보입니다/.test(o1) && /이름 차례 = 대장 차례/.test(o1), line1 || o1.slice(-300));
/* 이름을 둘 바꿔 깐다 — 두 파일의 소리는 제자리인데 이름만 틀린 폴더(또는 소리가 바뀐 폴더)는 증명이 안 된다 */
/* ★[STAGE_ORDER_SWAP_FAR 2026-10-03] 바꾸는 짝은 «길이가 크게 다른 두 자리»여야 틀린 차례가 정말 틀려 보인다.
   종전엔 입장(3.4초) 과 바로 뒤 «드디어, 시작입니다.»(8음절 · 예상 1.6초) 를 바꿨는데, 2_진행_전반 이 63문장이 된 뒤로
   그 짝은 오히려 상관을 올렸다(바른 차례 r = 0.845 → 바꾼 차례 0.854). 3.4초 입장이 예상 1.6초 자리로 가면 «더 그럴듯해» 보였다.
   그래서 같은 클립(entry-A) 안에서 입장과 «가장 긴 문장»을 바꾼다 — 같은 클립 안의 두 이름 맞바꿈이라는 뜻은 그대로다.
   문턱 0.85 는 손대지 않는다. 아래 사전 계산이 0.85 를 못 넘기면(짝이 이빨을 잃으면) 재기 전에 그 사실을 먼저 말한다. */
const sw = flat.slice(); const i = sw.findIndex((x) => /^05_entry-A_/.test(x.id) && x.text === '신랑 신부, 입장!');   // ★[STAGE_ORDER_CALL_TEXT_1014] 구호 자리를 번호(_3)가 아니라 글로 찾는다 — 입장 A 가 넷 → 세 문장이 되자(원고 3단계) 번호가 비어 검사가 멈췄다
const sylOf = (t) => (t.match(/[가-힣]/g) || []).length;
const j = sw.reduce((b, x, k) => (/^05_entry-A_/.test(x.id) && sylOf(x.text) > sylOf(sw[b].text) ? k : b), i);
[sw[i], sw[j]] = [sw[j], sw[i]];
{ /* 사전 계산 — 조립기와 같은 자(음절 ÷ 5초 · 피어슨)로 이 가짜 소리의 틀린 차례가 0.85 아래인지 */
  const rr = pearson(sw.map((x) => x.sec), flat.map((x) => sylOf(x.text) / 5));   // [STAGE_ORDER_GOOD_LOW] 깐 소리 길이 그대로(x.sec)
  ok(`②-0 시험용 틀린 차례가 정말 틀렸다(${sw[j].id} ↔ ${sw[i].id} · 예상 r = ${rr.toFixed(3)} < 0.85) [STAGE_ORDER_SWAP_FAR]`, rr < 0.85, '짝을 다시 고를 것 — 문턱을 옮기지 말 것');
}
const bad = path.join(T, 'bad'); lay(bad, sw);
const r2 = run(bad, path.join(T, 'out2')), o2 = r2.stdout + r2.stderr;
/* ★[STAGE_ORDER_STOP_1213] [PAIR_NAME_FIRST_1023] 뒤로 이름이 있는데 대장과 안 맞는 폴더는 «순서 검증»까지 가기 전에 짝짓기에서
   «어느 파트인지 못 정한 묶음»으로 먼저 멈춘다(이름이 반대를 말하면 r 이 이기지 못한다). 멈추는 것(종료 1)이 안전망이고 그 자리는 둘 중 하나다 —
   옛 기대(«순서가 어긋난» 글 하나)만 보던 탓에 12/09 부터 야간 화면 검사 표에 빨강으로 찍혔다. 멈추지 않거나(종료 0) 다른 까닭으로 멈추면 여전히 빨강. */
ok('② 이름 차례가 대장과 다르면 멈춘다(짝짓기 «못 정한 묶음» 또는 순서 검증 r < 0.85 · 안전망 그대로)', r2.status === 1 && (/순서가 어긋난 것으로 보입니다/.test(o2) || /어느 파트인지 못 정한 묶음이/.test(o2)), (o2.match(/순서 검증 · [^\n]*/) || [''])[0] + ' · exit ' + r2.status);
fs.rmSync(T, { recursive: true, force: true });
console.log(fail ? `\n결과 — 실패 ${fail}건` : '\n결과 — 전부 통과'); process.exit(fail ? 1 : 0);
