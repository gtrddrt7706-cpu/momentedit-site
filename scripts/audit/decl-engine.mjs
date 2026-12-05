#!/usr/bin/env node
/* ★★[DECL_ENGINE_1205 J-1129-201 · 1-0 12/05 10:07 · 10:09 · 10:10] 성혼 선언 «나레이션으로» 엔진 연결 검사
   지키는 것(엔진 assets/ritual-cue.js · 스위치 · 글 · 소리 자리 assets/decl-nar.js):
   ① 스위치(ME_DECL_NAR.ON) 꺼짐 = «나레이션으로»를 골라도 사람 판 그대로(지금과 같다)
   ② 켜짐 + declHow 'narr' = 선언 큐 하나 slug 'narr-declare-pick' · c.src '/assets/audio/declare/narr-{안}.mp3'(파일이 실제로 있다) · c.file 없음 · live 없음
      안 = declPick 이 A · B · D · E · F 면 그것 · 아니면(빈 값 · 옛 'C') 'A' · 글 = 이름 없는 판(textOf)
   ③ 켜짐 + narr = 사람 판 여는 말(narr-declare-in-friend · 호칭 판 267 ~ 270 꼴) · 낭독 · 자리로(255 · 283 ~ 286) 없음 · 마무리 57 은 pick 바로 뒤
   ④ 켜짐 + 'person' = 사람 판 그대로(꺼짐과 같은 큐)
   ⑤ 깨 보기 — 엔진이 스위치를 안 보면(늘 켬) ①이 빨강 · 자리로를 안 빼면 ③이 빨강
   쓰는 법: node scripts/audit/decl-engine.mjs  (merge-guard 가 돌린다 · 종료 코드 1 = 빨강) */
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const RC = require(ROOT + '/assets/ritual-cue.js');
const N = require(ROOT + '/assets/decl-nar.js');
const ON0 = N.ON;
let bad = 0, n = 0;
const ok = (name, c, why) => { n++; if (!c) { bad++; console.log('FAIL', name, why || ''); } };

const NEXT = [{}, { bless: 1 }, { letter: 1 }, { tribute: 1 }, { table: 1 }];
const PICKS = ['A', 'B', 'D', 'E', 'F', 'C', '', undefined, 'Z'];
const TITLES = [{}, { declareWho: 'gdad', declTitle: 'gdad' }, { declareWho: 'bmom', declTitle: 'bmom' }, { declareWho: '이모', declBless: 'no' }, { declareWho: 'gdad', declTitle: 'gdad', declBless: 'yes' }];
const SEAT = /^bridge-b9-declare-seat-end/;
const IN = /^narr-declare-in-/;

function build(on, nx, pk, t, how) {
  N.ON = on;
  const S0 = RC.norm({ course: 'open' });
  const S = Object.assign({}, S0, t, { declHow: how, declPick: pk });
  S.on = Object.assign({}, S0.on, { declare: 1 }, nx);
  return RC.build(RC.norm(S), { mode: 'console' }).cues;
}
const sig = (cs) => cs.map((c) => c.slug + '|' + (c.file || '') + '|' + (c.src || '')).join(',');

for (const nx of NEXT) for (const t of TITLES) for (const pk of PICKS) {
  const tag = JSON.stringify({ nx, t, pk });
  const offN = build(false, nx, pk, t, 'narr'), offP = build(false, nx, pk, t, 'person');
  ok('① 꺼짐 = 사람 판 ' + tag, sig(offN) === sig(offP) && !offN.some((c) => c.slug === 'narr-declare-pick'));
  const onP = build(true, nx, pk, t, 'person');
  ok('④ 켜짐 person = 꺼짐과 같다 ' + tag, sig(onP) === sig(offP));
  const cs = build(true, nx, pk, t, 'narr');
  const d = cs.filter((c) => c.k === 'declare' || SEAT.test(c.slug) || IN.test(c.slug));
  const picks = cs.filter((c) => c.slug === 'narr-declare-pick');
  const want = ['A', 'B', 'D', 'E', 'F'].indexOf(pk) > -1 ? pk : 'A';
  ok('② 선언 큐 하나 ' + tag, picks.length === 1, picks.length);
  const p = picks[0] || {};
  ok('② src ' + tag, p.src === '/assets/audio/declare/narr-' + want + '.mp3', p.src);
  ok('② file 없음 · live 없음 ' + tag, !p.file && !p.live);
  ok('② 글 = 이름 없는 판 ' + tag, p.text === N.textOf(want, {}), p.text);
  ok('③ 여는 말 · 자리로 없음 ' + tag, !cs.some((c) => IN.test(c.slug) || IN.test(c.ex || '') || SEAT.test(c.slug) || SEAT.test(c.ex || '') || /seat-end/.test(c.file || '')), d.map((c) => c.slug).join(','));
  const i = cs.indexOf(p);
  ok('③ 57 이 pick 바로 뒤 ' + tag, cs[i + 1] && cs[i + 1].slug === 'narr-declare-family-out' && cs[i + 1].live && cs[i + 1].live.applause);
  ok('③ 사람 낭독 없음 ' + tag, !cs.some((c) => c.k === 'declare' && c.live && c.live.doing === 'say'));
}
/* ⑥ [DECL_ENGINE_1205 · CEO 10:28 «미리 받기 확인»] 예식 팩(assets/rite-pack.js)이 c.src 소리를 미리 받는 목록에 넣는다 — 콘솔은 받은 것을 큐 슬러그(narr-declare-pick)로 문다 */
{ const RP = require(ROOT + '/assets/rite-pack.js');
  for (const pk of ['A', 'D', 'C']) { const want = ['A', 'B', 'D', 'E', 'F'].indexOf(pk) > -1 ? pk : 'A';
    const L = RP.need({ cues: build(true, {}, pk, {}, 'narr'), clipDir: '/assets/audio/narration/' }).filter((x) => x.kind === 'n');
    const it = L.find((x) => x.url === '/assets/audio/declare/narr-' + want + '.mp3');
    ok('⑥ 예식 팩 미리 받기 narr-' + want, !!it && it.slugs.indexOf('narr-declare-pick') > -1 && it.url === '/assets/audio/declare/narr-' + want + '.mp3'   /* [DECL_SRC_PACK_1205 · 4-1 묶음 N] 6-0 판이 이미 c.src 를 담는다 — 열쇠는 파일 이름, 주소로 확인 */, JSON.stringify(it));
    ok('⑥ 예식 팩에 자리로(255 · 283 ~ 286) 없음 ' + pk, !L.some((x) => /seat-end/.test(x.file))); }
  const Loff = RP.need({ cues: build(false, {}, 'A', {}, 'narr'), clipDir: '/assets/audio/narration/' });
  ok('⑥ 꺼짐 = 예식 팩에 declare 소리 없음', !Loff.some((x) => /declare\//.test(x.url || ''))); }
for (const v of N.ORDER) ok('소리 파일 있음 narr-' + v + '.mp3', fs.existsSync(ROOT + '/' + N.AUDIO_DIR + 'narr-' + v + '.mp3'));
ok('스위치는 decl-nar.js 한 곳(엔진이 직접 켜지 않는다)', !/ME_DECL_NAR\.ON\s*=|N\.ON\s*=/.test(fs.readFileSync(ROOT + '/assets/ritual-cue.js', 'utf8')));
N.ON = ON0;
console.log(bad ? `DECL_ENGINE_1205 빨강 ${bad}/${n}` : `DECL_ENGINE_1205 OK (${n})`);
process.exit(bad ? 1 : 0);
