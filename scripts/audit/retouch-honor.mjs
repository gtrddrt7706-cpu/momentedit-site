#!/usr/bin/env node
// [RETOUCH_HONOR_1205] 보정 셀렉트 한도 = 기본 10 + 예우 10(시그니처 계약서 제13조 ④) — 실행 검사
//   80_production.gs 의 RESULT · HONOR · _retouchIncl 을 그대로 떼어 돌린다(고객 기록은 가짜 값만).
//   ① 시그니처 · 서명함 → 20 ② 웨딩스냅 → 10 ③ 서명 안 함 → 10 ④ until 이 있으면 그 전날 서명 20 · 그날 서명 10
//   ⑤ 결과물 카드 포함컷 · 갤러리 included 가 이 함수 값을 쓴다
//   종료 코드 0 = 통과 · 1 = 실패
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SRC = fs.readFileSync(path.join(ROOT, 'automation/platform/80_production.gs'), 'utf8');
let fail = 0;
const ok = (name, cond) => { console.log((cond ? 'ok   ' : 'FAIL ') + name); if (!cond) fail = 1; };

const grab = (re, what) => { const m = SRC.match(re); if (!m) { ok(what + ' 를 찾음', false); return ''; } return m[0]; };
const RES = grab(/var RESULT = \{[^\n]*\};/, 'RESULT');
const HON = grab(/var HONOR = \{[^\n]*\};/, 'HONOR');
const FN = grab(/function _retouchIncl\(r\) \{[\s\S]*?\n\}\n/, '_retouchIncl');

function run(until, row) {
  const ctx = { _gsr_() {}, _parseJsonSafe(s) { try { return JSON.parse(s || '{}'); } catch (e) { return {}; } } };
  vm.createContext(ctx);
  vm.runInContext(RES + '\n' + HON + '\n' + FN + '\nthis.HONOR = HONOR; this.f = _retouchIncl;', ctx);
  if (until !== undefined) ctx.HONOR.until = until;
  return ctx.f(row);
}
const row = (o) => ({ get: (k) => o[k] });
const signed = (at, prod) => row({ '상품타입': prod || '시그니처', '동의기록': JSON.stringify({ 계약: { signedAt: at } }) });

if (RES && HON && FN) {
  ok('HONOR.until 은 비어 있다(오픈일 미정 · 오픈 전 = 서명한 시그니처 전부)', /until: ''/.test(HON));
  ok('① 시그니처 · 서명함 → 20', run(undefined, signed('2026-12-05 18:40')) === 20);
  ok('② 웨딩스냅 · 서명함 → 10(계약서에 13조④ 없음)', run(undefined, signed('2026-12-05 18:40', '웨딩스냅')) === 10);
  ok('③ 서명 안 함 → 10', run(undefined, row({ '상품타입': '시그니처', '동의기록': '{}' })) === 10);
  ok('③-2 동의기록이 깨짐 → 10', run(undefined, row({ '상품타입': '시그니처', '동의기록': '{x' })) === 10);
  ok('④ until 전날 서명 → 20', run('2028-01-01', signed('2027-12-31 23:59')) === 20);
  ok('④ until 그날 서명 → 10', run('2028-01-01', signed('2028-01-01 00:00')) === 10);
  ok('⑤ 행 없음 → 10', run(undefined, null) === 10);
}
ok('⑤ 결과물 카드 포함컷 = _retouchIncl(r)', /\n    포함컷: _retouchIncl\(r\),/.test(SRC));
ok('⑤ 갤러리 included = _retouchIncl(r)', /included: _retouchIncl\(r\) \}/.test(SRC));
ok('⑤ RESULT.포함보정컷 을 고객 값으로 바로 내보내는 자리가 없다', !/(포함컷|included): RESULT\.포함보정컷/.test(SRC));
process.exit(fail);
