#!/usr/bin/env node
/* ★★[MC_HOST_ENGINE_1205 J-1205-03 · 1-0 16:26] 지인 사회자 날 엔진(assets/ritual-cue.js mcHostCues) 검사
   지키는 것:
   ① 꺼짐(S.mc 없음 · «없음» · «없이 진행» · 모르는 말) = 지금과 같은 큐(한 글자도 다르지 않다) · 미리 듣기는 켜짐이어도 같다
   ② 켜짐(«지인» · «개인 섭외» · «지인 사회자») = 소리 줄은 방송 목록만 — 390 · 264 · 10분 전(atMin −10) · 촬영 뒤 안내(after-photo 판)
   ③ 첫 큐 390 혼자(2분 반복) · 264 는 10분 전 안내 바로 뒤 사슬 한 번(1-0 16:47 ②) · 사회자 읽음(act · actId mc-read)은 글이 있고 사회자 시간(live.est > 0)이 있다 · 사회자 이름(mcName)이 live.t 에
   ④ 사회자 읽음 바로 뒤 큐는 사슬이 아니다(디렉터 GO) · 287(narr-closing 판) 읽음 뒤 다음 소리 = 324(식사 있음) · 317(식사 없음) · 319(카페)
   ⑥ 입장(S.entry A ~ F) = 사회자 읽음 → GO 뒤 장면 큐 하나(k entry · slug entry-{S.entry} · songOnly · 소리 주소 없음 · MC_ENTRY_SONG_1205)
   ⑤ 성혼 선언 «나레이션으로»(decl-nar 켜짐) 날도 선언 소리는 사회자 읽음(사회자가 직접 선언하는 길)
   쓰는 법: node scripts/audit/mc-host.mjs  (merge-guard 가 돌린다 · 종료 코드 1 = 빨강) */
import { createRequire } from 'module';
import path from 'path';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const RC = require(ROOT + '/assets/ritual-cue.js');
const N = require(ROOT + '/assets/decl-nar.js');
const O = require(ROOT + '/assets/ritual-open.js');
const ON0 = N.ON;
let bad = 0, n = 0;
const ok = (name, c, why) => { n++; if (!c) { bad++; if (bad < 40) console.log('FAIL', name, why || ''); } };
const sig = (cs) => JSON.stringify(cs);
const keep = (c) => c.slug === 'guest-w-arrival-host' || c.slug === 'narr-photo-upload' || (c.k === 'guest' && c.atMin === -10) || /^after-photo/.test(c.slug || '');

const S0 = RC.norm({ course: 'open' });
const ALL = {}; require(ROOT + '/assets/ritual-data.js').COURSES.open.seq.forEach((k) => { if (k !== 'cake') ALL[k] = 1; });   /* 케이크는 걷은 순간(CAKE_OFF_1013) */
const states = [];
for (const meal of [[0, 0], [1, 1], [1, 0]]) for (const on of [S0.on, ALL]) for (const x of [{}, { digital: true }, { guestVoice: 'couple' }, { candleWho: 'fathers' }, { entry: 'B' }, { entry: 'C' }, { entry: 'D' }, { entry: 'E' }, { entry: 'F' }, { declHow: 'narr', declPick: 'A' }])
  states.push(Object.assign({ course: 'open', meal: meal[0], mealFull: meal[1] }, x, { on: Object.assign({}, on) }));
const build = (S, mode) => RC.build(RC.norm(S), { mode }).cues;

for (const dn of [false, true]) { N.ON = dn;
  for (const S of states) { const tag = JSON.stringify({ dn, meal: S.meal, mealFull: S.mealFull, all: S.on === ALL, x: Object.keys(S).filter((k) => !/^(course|meal|mealFull|on)$/.test(k)) });
    const base = build(S, 'console');
    for (const off of ['', '없음', '없이 진행', '섭외 요청', '사회자']) ok('① 꺼짐 같다 ' + JSON.stringify(off) + tag, sig(build(Object.assign({}, S, { mc: off, mcName: '김민수' }), 'console')) === sig(base));
    ok('① 미리 듣기 같다 ' + tag, sig(build(Object.assign({}, S, { mc: '지인' }), 'preview')) === sig(build(S, 'preview')));
    for (const mc of ['지인', '개인 섭외', '지인 사회자', ' 지인 ']) {
      const cs = build(Object.assign({}, S, { mc, mcName: '김민수' }), 'console');
      const snd = cs.filter((c) => c.file || c.src);
      ok('② 소리 줄 = 방송 목록 ' + mc + tag, snd.every(keep), snd.filter((c) => !keep(c)).map((c) => c.file || c.src).join(','));
      ok('③ 첫 큐 390 혼자 · 2분 반복 ' + tag, cs[0].slug === 'guest-w-arrival-host' && cs[0].file === '390_guest-w-arrival-host' && cs[0].repeatMs > 0 && cs[1].fire !== 'chain', cs.slice(0, 2).map((c) => c.slug + ':' + c.fire).join(','));
      const t10 = cs.findIndex((c) => c.k === 'guest' && c.atMin === -10);
      ok('③ 264 = 10분 전 바로 뒤 사슬 한 번 ' + tag, t10 > 0 && cs[t10 + 1].slug === 'narr-photo-upload' && cs[t10 + 1].fire === 'chain' && cs.filter((c) => c.slug === 'narr-photo-upload').length === 1);
      ok('② 10분 전 남음 ' + tag, cs.some((c) => c.k === 'guest' && c.atMin === -10 && (c.file || c.src)));
      const rd = cs.filter((c) => c.actId === 'mc-read');
      ok('③ 사회자 읽음 있다 ' + tag, rd.length > 3, rd.length);
      ok('③ 읽음 = 글 · 시간 · 소리 없음 ' + tag, rd.every((c) => c.act && c.text && !c.file && !c.src && c.live && c.live.est > 0 && c.live.doing === 'say'), rd.filter((c) => !c.text || !(c.live && c.live.est > 0)).map((c) => c.mcRead).join(','));
      ok('③ 읽는 동안도 글 보임(live.note = 글) ' + tag, rd.every((c) => c.live.note === c.text));   /* [MC_LIVE_TEXT_1205] */
      ok('③ 이름 ' + tag, rd.every((c) => /김민수 님이 읽음/.test(c.live.t)));
      cs.forEach((c, i) => { if (c.actId === 'mc-read' && cs[i + 1]) ok('④ 읽음 뒤 GO ' + tag + ' ' + c.mcRead, cs[i + 1].fire !== 'chain', cs[i + 1].slug || cs[i + 1].actId); });
      const ci = cs.findIndex((c) => c.actId === 'mc-read' && /^narr-closing/.test(c.mcRead));
      const want = S.meal && S.mealFull ? 'after-photo-meal' : S.meal ? 'after-photo-cafe' : 'after-photo';
      const nx = cs.slice(ci + 1).find((c) => c.file || c.src);
      ok('④ 287 읽음 → ' + want + ' ' + tag, ci > -1 && nx && nx.slug === want, nx && nx.slug);
      ok('④ 287 뒤 단체 사진 그대로 ' + tag, cs.slice(ci + 1).some((c) => c.actId === 'photo-all'));
      cs.forEach((c, i) => ok('idx ' + tag, c.idx === i));
      /* [MC_NOTE_PLAIN_1205 · MC_AFTER_NAME_1205 6-0 17:13 · 1-0 17:14] 진행자 화면 글에 슬러그 · 표식 없음 · 사회자 말 뒤 음향 큐 = 그 소리 이름 + «사회자 말 끝나면 GO» */
      ok('⑦ 사회자 날 큐 note 에 슬러그 · 표식 없음 ' + tag, cs.every((c) => !(c.actId === 'mc-read' || c.slug === 'guest-w-arrival-host' || (c.slug === 'narr-photo-upload' && c.mcKeep)) || !/\[[A-Z_0-9]+|[a-z]+-[a-z0-9-]+/.test(c.note || '')), cs.filter((c) => (c.actId === 'mc-read' || c.slug === 'guest-w-arrival-host') && /\[[A-Z_0-9]+/.test(c.note || '')).map((c) => c.note).join(' / ').slice(0, 120));
      const af = cs.filter((c) => c.actId === 'mc-after');
      ok('⑦ 음향 큐 hint ' + tag, af.every((c) => c.mcAfter && c.hint === '사회자 말 끝나면 GO'));
      ok('⑦ 사람 구간 없는 음향 큐 = 소리 이름 ' + tag, af.filter((c) => !c.live).every((c) => /^(정적|음악 바뀜|음악 올림)$/.test(c.name) && c.post && c.post.length), af.filter((c) => !c.live).map((c) => c.name).join(','));
      ok('⑦ 박수 큐 이름 ' + tag, af.filter((c) => c.live && c.live.applause).every((c) => c.name === '박수'));
      /* [MC_ENTRY_SONG_1205] 입장 = 사회자 읽음 → GO 뒤 장면 큐(k entry · slug entry-{S.entry} · songOnly · 소리 없음) */
      const ent = 'entry-' + (RC.norm(S).entry || 'A'), ei = cs.findIndex((c) => c.songOnly);
      if (S.on.entry !== 0 && cs.some((c) => c.mcRead === ent)) ok('⑥ 입장 곡 장면 큐 ' + tag, ei > 0 && cs.filter((c) => c.songOnly).length === 1 && cs[ei].k === 'entry' && cs[ei].slug === ent && !cs[ei].file && !cs[ei].src && cs[ei].fire === 'manual' && cs[ei - 1].mcRead === ent && cs[ei].live, ei > -1 && JSON.stringify({ k: cs[ei].k, slug: cs[ei].slug, f: cs[ei].file }));
      if (dn && S.declHow === 'narr' && S.on.declare) ok('⑤ 선언 나레이션 → 사회자 읽음 ' + tag, cs.some((c) => c.actId === 'mc-read' && c.mcRead === 'narr-declare-pick') && !cs.some((c) => /declare\//.test(c.src || '')));
    } } }
N.ON = ON0;
console.log(bad ? `MC_HOST_ENGINE_1205 빨강 ${bad}/${n}` : `MC_HOST_ENGINE_1205 OK (${n})`);
process.exit(bad ? 1 : 0);
