// [PR_FIVE_HOLD_TAG_1219] «PR 다섯 점검»의 멈춤 판정 — 제목의 «[멈춤 …]» · «[보류 …]» · «[hold …]» 대괄호 표시만 멈춤으로 본다(+ hold 라벨은 워크플로가 따로).
// 까닭: 옛 /멈춤/ 은 기능 이름 속 «멈춤»(#2121 «음악만 멈춤»)도 병합 금지로 잡았다(4-2 12/19 19:39 · COO 21:07).
// 워크플로 68줄 근처 `const hold = /…/.test(full.title)` 의 정규식을 그대로 꺼내 잰다.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../.github/workflows/pr-five-check.yml', import.meta.url), 'utf8');
const m = /const hold = \/(.+?)\/([a-z]*)\.test\(full\.title\)/.exec(src);
if (!m) { console.error('PR_FIVE_HOLD FAIL: hold 정규식 줄을 못 찾음'); process.exit(1); }
const re = new RegExp(m[1], m[2]);
const cases = [
  ['[멈춤 · 음원 권리 대기] 홈 «안내 목소리» 단추', true],
  ['[멈춤] 상담 AI', true],
  ['[hold] 어른께 드리는 편지 — 식당 확인 문장 걷음 [PAR_DINE_CUT_1218]', true],
  ['[보류] 홈 단추', true],
  ['fix(console): 비상 곡 · 음악만 멈춤 · 서서히 줄이기 서로 소리 죽임 (S1·S2·S3) [EMG_MUTE_FIX_1219]', false],
  ['녹음 창 닫은 뒤 스크롤 멈춤 고침 [DLG_SCROLL_LOCK]', false],
];
let bad = 0;
for (const [t, want] of cases) {
  const got = re.test(t);
  console.log(`${got === want ? 'ok  ' : 'FAIL'} ${want ? '멈춤' : '통과'} ← ${t}`);
  if (got !== want) bad++;
}
if (bad) { console.error(`PR_FIVE_HOLD FAIL ${bad}`); process.exit(1); }
console.log('PR_FIVE_HOLD OK');
