#!/usr/bin/env node
/* ★[HERO_KO_STATIC_1130 · J-1129-148 정본 ⑤ · 옛 HERO_KO_OPEN(2026-11-22 HERO_KO_GO_1122) 은퇴]
   첫 화면 한글 한 줄은 오픈일이 정해질 때까지 «작은 결혼식 · 2027년 하반기 고양에서» 그대로다(J48_OPEN_TBD_1129 · 오픈 미정).
   옛 판은 2027-04-29(옛 오픈일)이 지나면 «하반기»를 지우는 스크립트를 재었다 — 그 날짜가 이제 기준이 아니라 스크립트를 뺐고,
   이 검사도 같은 PR 에서 새 기대로 바꿨다([RULES_SLIM_1107 ⑧] 검사 은퇴 길).
   잰다: ① HTML 글 = 위 문구 ② 로고 그림 이름(aria-label)도 같은 문구 ③ 날짜로 이 줄을 바꾸는 스크립트가 없다(옛 오픈일 2027-04-29 · heroKo 글 바꾸기).
   종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const TEXT = '작은 결혼식 · 2027년 하반기 고양에서';   /* [J48_OPEN_TBD_1129] 오픈 미정 · 2027 하반기 예상 */
let fail = 0;
const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d)}`); if (!c) fail = 1; };

const p = /<p class="hero-logo-ko" id="heroKo">([^<]*)<\/p>/.exec(html);
const a = /<div class="hero-logo" id="heroLogo" role="img" aria-label="([^"]*)">/.exec(html);
if (!p || !a) { console.log('hero-ko-open — 줄 · 로고 이름을 못 찾았다(재지 못함)'); process.exit(2); }
ok('HTML 글 = «' + TEXT + '»', p[1] === TEXT, p[1]);
ok('로고 그림 이름(aria-label)에 같은 문구', a[1].endsWith(' · ' + TEXT), a[1]);
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((x) => x[1]);
ok('heroKo 글을 바꾸는 스크립트 없음', !scripts.some((t) => /getElementById\(['"]heroKo['"]\)/.test(t)));
ok('옛 오픈일(2027-04-29)로 화면을 바꾸는 스크립트 없음', !scripts.some((t) => /2027-04-29/.test(t) && /heroKo|heroLogo/.test(t)));
console.log(fail ? '━━ hero-ko-open — ❌ [HERO_KO_STATIC_1130]' : '━━ hero-ko-open — ✅ 첫 화면 한 줄 고정(날짜 전환 없음) [HERO_KO_STATIC_1130]');
process.exit(fail);
