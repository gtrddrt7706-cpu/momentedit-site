#!/usr/bin/env node
// [GEN_NO_CONFLICT_1205] 실행 검사 — merge-deploy-marks.mjs 가 두 쪽 표식을 다 살리고, 한쪽이 지운 줄은 빼는가(--dry · 임시 파일만)
//   종료 코드 0 = 통과 · 1 = 실패
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'mdm-'));
let fail = 0;
const ok = (n, c) => { console.log((c ? 'ok   ' : 'FAIL ') + n); if (!c) fail = 1; };
const m = (mark) => ({ file: 'x', fn: 'f', mark, why: mark });
const w = (n, o) => { const p = path.join(T, n); fs.writeFileSync(p, JSON.stringify(o)); return p; };
function run(b, o, t) {
  return execFileSync('node', ['scripts/merge-deploy-marks.mjs', '--dry', '--base', w('b', b), '--ours', w('o', o), '--theirs', w('t', t)]).toString();
}
const n = (s) => Number((s.match(/marks (\d+)줄/) || [])[1]);
// ① 두 쪽이 끝에 하나씩 더함 → 셋
ok('① 두 쪽이 더한 표식이 다 남는다', n(run({ marks: [m('A')] }, { marks: [m('A'), m('B')] }, { marks: [m('A'), m('C')] })) === 3);
// ② 저쪽이 A 를 지우고 우리는 B 를 더함 → B · C
ok('② 한쪽이 지운 줄은 빠진다', n(run({ marks: [m('A')] }, { marks: [m('A'), m('B')] }, { marks: [m('C')] })) === 2);
// ③ 같은 줄을 둘 다 더함 → 한 번만
ok('③ 같은 표식은 한 번만', n(run({ marks: [] }, { marks: [m('B')] }, { marks: [m('B')] })) === 1);
// ④ 생성 칸 · 옛 서명 줄은 합치지 않는다(생성기 몫)
ok('④ 생성 칸은 합침 대상이 아니다', !/fns:|_표식서명:/.test(run({ fns: { a: [1] } }, { fns: { a: [1, 2] }, _표식서명: 'x' }, { fns: { a: [1, 3] } })));
fs.rmSync(T, { recursive: true, force: true });
process.exit(fail);
