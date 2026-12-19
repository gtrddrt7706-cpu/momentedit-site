// ★★[TRIB_SAY_145_1214 2026-12-14 대표님 결정 ⓐ «멘트 밑 음악은 깔되 −14.5로 조금 더 낮추기»] 부모님께 인사 구호 · 포옹 청하기
//   멘트 아래 음악 = −14.5(곡은 «부모님께 인사» 그대로 · 무음 아님) · 멘트 뒤 인사 · 포옹 동작(live) = −12 그대로 · 걸어가는 동작 = −12 그대로
//   콘솔 · 미리 듣기 둘 다 · 예시 넷 · 말로 인사 날도. 종료 코드 0 = 통과 · 1 = 실패
import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const O = require(path.join(ROOT, 'assets/ritual-open.js')), C = require(path.join(ROOT, 'assets/ritual-cue.js'));
let fail = 0, n = 0; const ok = (m, c, d) => { n++; if (!c) { fail++; console.log(`FAIL ${m}${d ? ' → ' + d : ''}`); } };
const mk = (ex, say) => { const S = O.applyExample({ course: 'open' }, ex); S.course = 'open'; if (say) S.tributeSay = say; return S; };
for (const ex of ['standard', 'record', 'family', 'brief']) for (const say of [null, 'none', 'short']) for (const mode of ['console', 'preview']) {
  const cs = C.build(C.norm(mk(ex, say)), { mode }).cues.filter((c) => c.k === 'tribute'), tag = `${ex}·${say || '기본'}·${mode}`;
  const call = cs.find((c) => /^tribute-call/.test(c.slug)), hug = cs.find((c) => c.slug === 'tribute-hug');
  ok(`${tag} 인사 구호가 있다`, !!call);
  if (call) { ok(`${tag} 인사 구호 멘트 밑 −14.5`, call.duck === -14.5, call.duck); ok(`${tag} 구호 뒤 인사 동작 −12`, call.live && call.live.duck === -12, call.live && call.live.duck); }
  if (hug) { ok(`${tag} 포옹 청하기 멘트 밑 −14.5`, hug.duck === -14.5, hug.duck); ok(`${tag} 포옹 동작 −12`, hug.live && hug.live.duck === -12, hug.live && hug.live.duck); }
  cs.filter((c) => /^tribute-in/.test(c.slug) && c.live && c.live.doing === 'move').forEach((c) => ok(`${tag} 걸어가는 동작 −12 그대로`, c.live.duck === -12, c.live.duck));
}
console.log(fail ? `FAIL ${fail}/${n}` : `ok ${n} — 인사 구호 · 포옹 청하기 멘트 밑 −14.5 · 동작 −12`);
process.exit(fail ? 1 : 0);
