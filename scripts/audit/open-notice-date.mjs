#!/usr/bin/env node
/* ★[OPEN_NOTICE_DATE_1214 · J-1129-190 대표님 «12/14 켬»] 홈 «오픈 소식 받기» 화면 스위치가 날짜로 켜지는지 «실제 스크립트»를 돌려 잰다.
   전날(한국 2026-12-13 23:59:59) 꺼짐 = 상자 hidden 그대로 · 당일(한국 2026-12-14 00:00:00) 켜짐 = hidden 풀림 · 기기 시간대(한국 · UTC · 미국 서부) 무관.
   종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const m = /<script>(\/\* \[OPEN_NOTICE_1129\] 스위치[\s\S]*?)<\/script>/.exec(html);
if (!m) { console.log('open-notice-date — 스위치 스크립트를 못 찾았다(재지 못함)'); process.exit(2); }
let fail = 0; const ok = (t, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${t}${c || d === undefined ? '' : ' → ' + JSON.stringify(d)}`); if (!c) fail = 1; };
ok('상자는 HTML 에서 hidden 으로 시작', /<div id="openNotice" class="open-notice" hidden/.test(html));
function run(iso, tz) {
  const el = () => ({ hidden: true, value: '', checked: false, style: {}, disabled: false, addEventListener() {}, setAttribute() {}, querySelector() { return null; }, focus() {}, reset() {} });
  const E = { openNotice: el(), openNoticeForm: el(), onEmail: el(), onConsent: el(), onBtn: el(), onMsg: el() };
  const fixed = Date.parse(iso);
  class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [fixed])); } static now() { return fixed; } getTimezoneOffset() { return tz; } }
  vm.runInNewContext(m[1], { Date: FakeDate, document: { getElementById: (id) => E[id] || null }, window: {}, fetch() { return Promise.reject(); } });
  return E.openNotice.hidden;
}
for (const tz of [-540, 0, 480]) {
  ok(`전날 한국 2026-12-13 23:59:59 · 기기 ${-tz / 60}h → 꺼짐(hidden)`, run('2026-12-13T14:59:59Z', tz) === true);
  ok(`당일 한국 2026-12-14 00:00:00 · 기기 ${-tz / 60}h → 켜짐`, run('2026-12-13T15:00:00Z', tz) === false);
  ok(`오늘(2026-11-30) · 기기 ${-tz / 60}h → 꺼짐`, run('2026-11-30T03:00:00Z', tz) === true);
}
console.log(fail ? '━━ open-notice-date — ❌ [OPEN_NOTICE_DATE_1214]' : '━━ open-notice-date — ✅ 전날 꺼짐 · 당일 켜짐 [OPEN_NOTICE_DATE_1214]'); process.exit(fail);
