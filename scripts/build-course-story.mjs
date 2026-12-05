#!/usr/bin/env node
// 모먼트에디트 · 코스별 장면 대본 생성 + 장면 레이어 커버리지 검사   [STORY_COVER]
// 기획서 §1 트랙 1 · §5 순서표 「지금」 행.
//
// 두 가지를 한다.
//   ①검사 — 전 코스·전 축을 돌려 나오는 모든 블록(blockN)과 모든 사람 구간(live.t)이
//     장면 레이어(assets/ritual-story.js)에서 해석되는지 본다. 하나라도 빠지면 EXIT=1.
//     반대로 아무 조합에서도 안 나오는 죽은 문안도 EXIT=1로 잡는다(자산이 아니라 함정이다).
//   ②생성 — 코스 5종의 장면 대본 md를 docs/plans/식순연구/에 쓴다.
//     이 md가 곧 미리듣기(쓰임 B) 화면에 나갈 텍스트이자, 미작성 런북 B·C의 초안이다.
//
// ★검사가 성립하는 근거 — BUILD[k](S)는 서로를 참조하지 않는다(ritual-cue.js 블록 독립).
//   그래서 축을 하나씩 흔든 합집합이 전조합의 합집합과 같다. 41만 조합을 다 돌 필요가 없다.
//   ※블록이 서로를 참조하기 시작하면 이 전제가 깨진다 — 그때는 여기 SWEEP을 곱집합으로 바꿀 것.
//
// ★왜 개수가 아니라 원문을 대조하는가 — v0.6.6 교훈("개수를 세는 검사는 엉뚱한 내용이
//   들어온 것을 못 잡는다"). 장면 레이어의 키는 live.t 원문 그 자체라, 진행 지문을
//   ritual-cue.js에서 한 글자만 고쳐도 여기서 미커버로 떨어진다. 한쪽만 고치고 화면이
//   조용히 낡아 가는 사고를 구조로 막는다.
//
// 실행: node scripts/build-course-story.mjs            (검사 + md 생성)
//       node scripts/build-course-story.mjs --check    (검사만 · merge-guard가 쓰는 모드)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(ROOT, 'package.json'));
const D  = require(path.join(ROOT, 'assets/ritual-data.js'));
const RC = require(path.join(ROOT, 'assets/ritual-cue.js'));
const ST = require(path.join(ROOT, 'assets/ritual-story.js'));

const CHECK_ONLY = process.argv.includes('--check');
const OUT_DIR = path.join(ROOT, 'docs/plans/식순연구');
// 코스 문자는 docs/plans/식순연구/코스설계_v1.md가 원천 (A·B·C만 부여됨)
const LETTER = { damback: 'A', gamdong: 'B', family: 'C', minimal: '', festive: '' };

let fail = 0, warn = 0;
const bad  = (m) => { console.log('  FAIL ' + m); fail = 1; };
const soft = (m) => { console.log('  warn ' + m); warn++; };

// ── 1. 전 축 스윕 — 나오는 blockN·live.t를 전부 모은다
const SWEEP = {
  declareWho: ['narr', 'chorus', 'ask', 'family'], declare: ['1', '2'],
  valley: ['none', 'wine', 'cake'], letter: ['parent', 'each', 'both'],
  // [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
  bless: ['on', 'off'],
  ringwarm: ['family', 'all'], tribute: ['flower', 'bow', 'hug'],
  toast: ['toast', 'cake', 'both'], song: ['family', 'live'],
  blessProxy: [false, true], ring: ['on', 'off'], digital: [false, true], meal: [false, true],   // [PHOTO_THANKS 2026-09-26] 식사 있는 날(45) · 없는 날(110) 감사 인사가 갈린다
  entry: Object.keys(D.ENTRY), guestVoice: ['nar', 'couple'], entryVoice: ['nar', 'couple'],
  welcome: ['self'], vow: ['ok']
};
// [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
const GADD_KEYS = ['welcome', 'bless', 'ringwarm', 'valley', 'letter', 'tribute', 'toast', 'song'];
const ALL_ON = Object.fromEntries(GADD_KEYS.map(g => [g, true]));

const seenBlock = new Map();          // blockN -> Set(k)
const seenLive  = new Map();          // live.t -> {blockN,k,doing,self,fb:Set,slugs:Set,modes:Set}
// ★CAST_COVER — 배역 예시가 붙는 자리를 같은 스윕으로 함께 훑는다
const hitKey  = new Set();            // 실제로 이긴 CAST_AT 키 (배열 참조로 판정 — 규칙을 다시 쓰지 않는다)
const hitId   = new Set();            // 실제로 재생 대상이 된 클립 id
const seenBadge = new Map();          // 배지 문구 -> {roles:Set, where:'…'}
const ownDead = new Map();            // own:true 인데 배역이 안 붙는 큐
let builds = 0;

function absorb(S, mode) {
  builds++;
  for (const c of RC.build(S, { mode }).cues) {
    if (!seenBlock.has(c.blockN)) seenBlock.set(c.blockN, new Set());
    seenBlock.get(c.blockN).add(c.k);
    absorbCast(c);                     // ★live 가 없는 큐(하객 맞이 4개)도 own: 으로 배역이 붙는다
    if (!c.live) continue;
    const t = c.live.t;
    if (!seenLive.has(t)) seenLive.set(t, { blockN: c.blockN, k: c.k, doing: c.live.doing || '', self: !!c.live.self, fb: new Set(), slugs: new Set(), modes: new Set() });
    const e = seenLive.get(t);
    e.modes.add(mode); e.slugs.add(c.slug || '(무클립)');
    if (c.live.fallback) e.fb.add(c.live.fallback);
  }
}

/* 큐 하나에서 배역이 어떻게 풀리는지 기록한다.
   ★어떤 CAST_AT 키가 이겼는지는 '배열 참조'로 판정한다 — castIds 의 우선순위 규칙(slug → live,
   own 은 slug → k)을 여기에 다시 적으면, 규칙이 바뀌는 날 검사만 낡은 규칙을 지키게 된다. */
function absorbCast(c) {
  const ids = ST.castIds(c);
  for (const [kind, arr] of [['main', ids.main], ['live', ids.live]]) {
    if (!arr) continue;
    for (const [k, v] of Object.entries(ST.CAST_AT)) if (v === arr) hitKey.add(k);
    arr.forEach(id => hitId.add(id));
    const list = kind === 'main' ? ST.castMainOf(c) : ST.castLiveOf(c);
    const badge = ST.castBadgeOf(list);
    if (!seenBadge.has(badge)) seenBadge.set(badge, { roles: new Set(), where: `${c.blockN} · ${kind}` });
    list.forEach(o => seenBadge.get(badge).roles.add(o.role));
  }
  if (ids.main && ids.live) bad(`큐 '${c.name}' — main·live 양쪽에 배역이 걸린다. 한쪽이 다른 쪽을 조용히 먹는다(CAST_TWO_SLOTS)`);
  if (c.own && !ids.main) ownDead.set(c.slug || c.k, c.name);
}
for (const course of Object.keys(D.COURSES)) {
  // ①확장 옵션 전조합(2^9) — seq에 들어올 수 있는 블록 전수
  for (let m = 0; m < (1 << GADD_KEYS.length); m++) {
    const extra = {}; GADD_KEYS.forEach((g, i) => { if (m & (1 << i)) extra[g] = true; });
    absorb({ course, extra }, 'console');
  }
  // ②축 스윕 × (확장 전부 on / 전부 off) × (콘솔 / 미리듣기)
  for (const [ax, vals] of Object.entries(SWEEP)) for (const v of vals) for (const ex of [ALL_ON, {}]) for (const mode of ['console', 'preview']) {
    absorb({ course, extra: { ...ex }, [ax]: v }, mode);
  }
  // ③★[PAIR_SWEEP 2026-08-04] 축을 **둘씩** 흔든다.
  //   한 축씩만 흔들면 두 값이 만나야 생기는 자리가 통째로 빠진다. 실제로 그랬다 —
  //   입장 느낌 C는 어느 코스의 기본값도 아니라, entry:'C' 와 entryVoice:'couple' 이 한 번도
  //   같은 상태에 서지 않았다. 그래서 「입장 C를 두 분 목소리로」 자리가 검사에서 조용히 빠져 있었다.
  //   ★빠진 자리는 FAIL 로도 안 뜬다 — 그냥 없는 것처럼 지나간다. 그게 이 스윕이 있는 이유다.
  const AX = Object.entries(SWEEP);
  for (let i = 0; i < AX.length; i++) for (let j = i + 1; j < AX.length; j++)
    for (const a of AX[i][1]) for (const b of AX[j][1]) for (const ex of [ALL_ON, {}])
      absorb({ course, extra: { ...ex }, [AX[i][0]]: a, [AX[j][0]]: b }, 'preview');
}

/* ④★[OPEN_SWEEP 2026-09-25] 새 코스(순간 먼저)는 extra 가 아니라 S.on 으로 담는다 — 위 ①~③ 은 이 코스에서
     «아무것도 안 담은 판» 하나만 돌았다(식전 영상이 늘 들어오게 되자 그제야 빈자리가 보였다).
     담은 순간 전 조합(2^12) + 판 칩 전부를 모두 담은 판 위에서 흔든다. */
{
  const O = require(path.join(ROOT, 'assets/ritual-open.js'));
  for (let m = 0; m < (1 << O.PICKABLE.length); m++) {
    const on = {}; O.PICKABLE.forEach((k, i) => { if (m & (1 << i)) on[k] = 1; });
    absorb({ course: 'open', on }, 'console');
  }
  const ALL = {}; O.PICKABLE.forEach((k) => { ALL[k] = 1; });
  const OPEN_SWEEP = { /* [DECLARE_ANYONE 2026-10-12] declare 칩은 없다 — 읽는 분 글은 아래 따로 돈다 */ tribute: O.CHIPS.tribute.map((c) => c[0]), letter: O.CHIPS.letter.map((c) => c[0]),
    toast: O.CHIPS.toast.map((c) => c[0]), wine: O.CHIPS.wine.map((c) => c[0]), free: O.CHIPS.free.map((c) => c[0]), freeLen: O.CHIPS.freeLen.map((c) => c[0]),
    entryScene: O.CHIPS.entryScene.map((c) => c[0]) };   // [LOOK_HOLD 2026-09-26] 첫 모습(바라보기 · 맞절)이 콘솔 사람 순간을 가른다
  for (const how of ['flower', 'bowGroom']) for (const cw of O.CANDLE_WHO.map((c) => c[0])) for (const [ax, vals] of Object.entries(OPEN_SWEEP)) for (const v of vals) for (const mode of ['console', 'preview']) {
    const S = { course: 'open', on: { ...ALL }, tribute: how, candleWho: cw }; O.setChip(S, ax, v);
    /* [NO_SHOW_1116] 옛 SHOW_PAIR_1116 «free 축은 축가를 빼고 흔든다» 줄 걷음 — free 칩이 축사 하나라 흔들 갈래가 없다(축사 쪽은 아래 bgm 줄이 축가를 빼고 잰다) */
    absorb(S, mode);
  }
  for (const dw of ['', '신부 아버님']) for (const mode of ['console', 'preview']) absorb({ course: 'open', on: { ...ALL }, declareWho: dw }, mode);   // [DECLARE_ANYONE] 읽는 분 칸(빈칸 · 적은 이름)
  for (const vh of ['alt', 'each']) for (const mode of ['console', 'preview']) absorb({ course: 'open', on: { ...ALL }, vowHow: vh }, mode);   // [VOW_HOW] 서약 읽는 방식
  for (const mode of ['console', 'preview']) absorb({ course: 'open', on: { ...ALL }, welcomeKind: 'thanks' }, mode);   // ★[THANKS_SWAP_1122 · 옛 THANKS_IN_VOW vowKind 축] 감사 인사 자리의 감사문 판(신랑 먼저 · 한 판)
  for (const mode of ['console', 'preview']) absorb({ course: 'open', on: { ...ALL }, songBy: 'self' }, mode);   // ★[COMBO_171_1030 N2 덧붙임] 두 분이 직접 부르는 날의 축가 지문   // [VOW_HOW 2026-10-02] 서약 읽는 방식(번갈아 · 각자 차례로)이 live.t 를 가른다 · [THANKS_IN_VOW 2026-10-11] 무엇을 읽나요(서약 · 감사문)도 블록 · live.t 를 가른다
  for (const bgm of [null, { S5: { m: 'bed' }, S6: { m: 'bed' } }]) for (const mode of ['console', 'preview']) { const S = { course: 'open', on: { ...ALL } }; O.setChip(S, 'free', 'speech'); delete S.on.song; if (bgm) S.bgm = bgm; absorb(S, mode); }   /* [SPEECH_SONG_1115] 축사 · 축가는 둘 중 하나 — 둘 다 켜면 엔진이 축사를 걷는다 */   // [BGM_INFO_1023] 축사 · 편지 «음악과 함께»(편지 장면 글이 live.t 로 갈린다)
}

// ── 2. 커버리지 판정
console.log(`[STORY_COVER] 빌드 ${builds}회 · 블록 ${seenBlock.size}종 · 사람 구간 ${seenLive.size}종`);

// 2-a. detail[]이 이미 설명하는 블록 목록 (원천) — ALIAS로 표기 흔들림을 명시적으로 잇는다
const detailN = new Map();            // 큐의 blockN -> [코스…]
for (const [ck, cv] of Object.entries(D.COURSES)) for (const d of (cv.detail || [])) {
  const b = ST.aliasOf(d.n);
  if (!detailN.has(b)) detailN.set(b, []);
  detailN.get(b).push(ck);
}
for (const [n, b] of Object.entries(ST.ALIAS)) {
  const anyN = Object.values(D.COURSES).some(c => (c.detail || []).some(d => d.n === n));
  if (!anyN) bad(`ALIAS 키 '${n}' — detail[].n에 그런 이름이 없다(별칭이 낡았다)`);
  if (!seenBlock.has(b)) bad(`ALIAS 값 '${b}' — 큐가 내는 blockN이 아니다`);
}

// 2-b. 모든 blockN이 detail 또는 STORY.BLOCK 중 정확히 한 곳에서만 설명되는가
for (const [b, ks] of [...seenBlock].sort()) {
  const inDetail = detailN.has(b), inStory = !!ST.BLOCK[b];
  if (inDetail && inStory) bad(`블록 '${b}' — detail[]과 STORY.BLOCK 양쪽에 설명이 있다(두 군데가 되면 한쪽만 고치는 날이 온다)`);
  else if (!inDetail && !inStory) bad(`블록 '${b}' [k:${[...ks].join(',')}] — 설명이 없다. assets/ritual-story.js의 BLOCK에 추가할 것`);
}
for (const b of Object.keys(ST.BLOCK)) if (!seenBlock.has(b)) bad(`STORY.BLOCK '${b}' — 어떤 조합에서도 안 나오는 죽은 블록`);

// 2-b'. ★[BGM_R3_1023] 편지 «음악과 함께» 장면 = 기본 편지 장면에서 한 대목만 바꾼 글 — 대본이 기본 글을 고쳐 그 대목이 사라지면 여기서 멈춘다
{ const sw = ST.LETTER_BED_SWAP, b0 = ST.LIVE['두 분이 직접 편지 낭독'], b1 = ST.LIVE['두 분이 직접 편지 낭독 (음악이 아주 작게)'];
  if (!sw || !b0 || !b1) bad('편지 «음악과 함께» 장면 — LETTER_BED_SWAP · 기본 판 · 음악 판 중 없는 것이 있다(assets/ritual-story.js)');
  else if (String(b0.scene || '').indexOf(sw.from) < 0) bad(`편지 «음악과 함께» 장면을 만들 대목을 기본 편지 장면 글에서 못 찾았다 — 기본 글이 바뀌었으면 LETTER_BED_SWAP.from 을 새 글의 «음악도 안내 음성도 없다»는 대목으로 맞출 것\n         대목: '${sw.from}'\n         기본 글: '${b0.scene}'`);
  else if (b1.scene !== b0.scene.replace(sw.from, sw.to) || !b1.scene.endsWith(sw.to)) bad(`편지 «음악과 함께» 장면이 기본 글에서 한 대목만 바꾼 글이 아니다 — '${b1.scene}'`);
}

// 2-c. 모든 사람 구간이 장면 지문을 갖는가 + 원문 대조
for (const [t, e] of seenLive) {
  const s = ST.LIVE[t];
  if (!s) { bad(`사람 구간 미커버 [${e.blockN} · k=${e.k} · ${e.doing}] — assets/ritual-story.js의 LIVE에 이 키를 추가할 것\n         키: '${t}'`); continue; }
  if (!s.scene) bad(`장면 지문 없음 — '${t.slice(0, 30)}…'`);
  if (!s.who)   bad(`who 없음 — '${t.slice(0, 30)}…'`);
  if (e.self && !e.doing) bad(`self인데 doing이 없다(LIVE_DOING) — '${t.slice(0, 30)}…'`);
  // 디렉터 용어가 고객판에 새어 들어왔는가
  for (const w of ['디렉터', '나레이션이 흐르는 동안 →', 'BGM', '클립']) {
    if ((s.scene || '').includes(w)) bad(`고객 지문에 내부 용어 '${w}' — '${t.slice(0, 24)}…'`);
  }
  // 안전망(fallback)이 있는 자리는 고객에게 반드시 알려 준다 + 원문 대조
  const fbs = [...e.fb];
  if (fbs.length && !s.safe) bad(`안전망 안내 없음 — 이 자리는 실패 시 동작이 정의돼 있는데 고객에게 안 알려 준다\n         키: '${t.slice(0, 40)}…' / fallback: '${fbs[0]}'`);
  if (fbs.length && s.safe && !fbs.includes(s.fbSrc)) bad(`fbSrc 원문 불일치 — ritual-cue.js의 fallback이 바뀌었다\n         STORY.fbSrc : '${s.fbSrc}'\n         실제 fallback: ${fbs.map(x => `'${x}'`).join(' / ')}`);
  if (!fbs.length && s.safe) bad(`safe가 남아 있는데 fallback이 사라졌다 — '${t.slice(0, 30)}…'`);
  // 콘솔 전용 표시가 실제 도달 범위와 맞는가
  const inPreview = e.modes.has('preview');
  if (inPreview && s.only === 'console') bad(`only:'console'인데 미리듣기에도 나온다 — '${t.slice(0, 30)}…'`);
  if (!inPreview && s.only !== 'console') bad(`미리듣기에 안 나오는 자리인데 only:'console' 표시가 없다 — '${t.slice(0, 30)}…'`);
}
for (const t of Object.keys(ST.LIVE)) if (!seenLive.has(t)) bad(`STORY.LIVE 죽은 문안 — 어떤 조합에서도 안 나오는 키\n         '${t}'`);

// ── 2-d. 배역 예시 커버리지 [CAST_COVER]
//   배역 클립은 '고객 화면에서만' 쓰인다. 디렉터 화면은 이 표를 한 번도 읽지 않으므로,
//   여기서 안 잡으면 틀린 채로 고객에게만 보인다 — 우리 눈에는 끝까지 안 띈다.
{
  const MF = path.join(ROOT, 'docs/plans/식순연구/타입캐스트/manifest.json');
  const man = JSON.parse(fs.readFileSync(MF, 'utf8'));
  const mCast = new Map(man.clips.filter(c => c.dir === 'assets/audio/cast').map(c => [`${c.no}_${c.file}`, c.role]));

  // ①표와 대본이 같은 자를 쓰는가 — CAST 는 재생이, manifest 는 녹음이 읽는다. 갈리면 엉뚱한 목소리가 나간다
  for (const [id, c] of Object.entries(ST.CAST)) {
    if (!mCast.has(id)) bad(`CAST '${id}' — manifest 의 배역 클립에 없다(대본에 없는 음원을 재생하려 한다)`);
    else if (mCast.get(id) !== c.role) bad(`CAST '${id}' 역할 불일치 — 표 '${c.role}' vs 대본 '${mCast.get(id)}'`);
  }
  for (const id of mCast.keys()) if (!ST.CAST[id]) bad(`manifest 배역 '${id}' — CAST 표에 없다(녹음해 놓고 어디서도 안 쓴다)`);

  // ②죽은 키·죽은 클립 — 자산이 아니라 함정이다(2-b·2-c와 같은 기준)
  for (const k of Object.keys(ST.CAST_AT)) if (!hitKey.has(k)) bad(`CAST_AT '${k}' — 어떤 조합에서도 안 걸리는 죽은 키`);
  for (const arr of Object.values(ST.CAST_AT)) for (const id of arr) if (!ST.CAST[id]) bad(`CAST_AT 가 없는 클립 '${id}' 을 가리킨다`);
  // ★[VOW_CHORUS] 재료 클립(mixFor)은 그 자체로 재생되지 않는 게 정상이다 — 대신 목적지를 검사한다.
  //   그냥 예외로 빼 두면 목적지가 사라지는 날 재료만 조용히 남는다. "재료다"라고 적은 값을 그대로 쫓는다.
  for (const id of Object.keys(ST.CAST)) {
    const mf = ST.CAST[id].mixFor;
    if (mf) {
      if (!ST.CAST[mf]) bad(`CAST '${id}' 의 재료 목적지 '${mf}' 가 표에 없다`);
      else if (!(ST.CAST[mf].mix || []).includes(id)) bad(`CAST '${id}' 는 '${mf}' 의 재료라는데, '${mf}'.mix 에 '${id}' 가 없다(짝이 한쪽만 안다)`);
      else if (!hitId.has(mf)) bad(`CAST '${id}' 의 재료 목적지 '${mf}' 가 어떤 조합에서도 재생되지 않는다`);
      continue;
    }
    if (!hitId.has(id)) bad(`CAST '${id}' — 어떤 조합에서도 재생되지 않는다`);
  }
  for (const [id, c] of Object.entries(ST.CAST)) for (const src of (c.mix || [])) {
    if (!ST.CAST[src]) bad(`CAST '${id}'.mix 가 없는 클립 '${src}' 을 재료로 쓴다`);
    else if (ST.CAST[src].mixFor !== id) bad(`CAST '${id}'.mix 의 '${src}' 가 자기 목적지를 '${ST.CAST[src].mixFor || '(없음)'}' 로 안다`);
  }

  // ③두 분 목소리를 골랐는데 그 자리에 예시가 없다 — 고객이 기대한 것과 화면이 어긋난다
  for (const [k, name] of ownDead) bad(`own 자리 '${name}'(${k}) — 두 분 목소리를 골랐는데 배역 예시가 안 붙는다. CAST_AT 에 'own:${k}' 를 추가할 것`);

  // ④배지 문구 — 두 사람 이상이 말하는 자리에서 한 사람 문구가 남으면 화면이 나머지를 지운다
  const solo = new Set(Object.values(ST.CAST_SAY));
  for (const [badge, e] of seenBadge) {
    if (!badge) { bad(`배역이 붙는데 배지 문구가 빈다 [${e.where}] — 고객이 '왜 남의 목소리가 나오지' 하게 된다`); continue; }
    if (e.roles.size > 1 && solo.has(badge)) {
      bad(`배지가 한 사람만 말한다 [${e.where}] — 자리에는 ${[...e.roles].join('·')} 가 있는데 문구는 '${badge}'`);
    }
  }
  console.log(`[CAST_COVER] 클립 ${Object.keys(ST.CAST).length}종 · 자리 ${hitKey.size}/${Object.keys(ST.CAST_AT).length} · 배지 ${seenBadge.size}종`);
  for (const [b2, e] of [...seenBadge].sort()) console.log(`             · ${b2}  [${[...e.roles].join('·')}]`);
}

// ── 2-e. 미리듣기 주소가 옮기는 것 [PREVIEW_KEYS]
//   고객 화면의 미리듣기는 식순 초안 S 를 주소(?S=)로 받아 흐른다. 그 주소를 조립하는 곳이
//   assets/ritual-preview-link.js 의 KEYS 다 — '담을 것'만 세는 화이트리스트.
//   ★번역은 원문이 바뀔 때 조용히 낡는다: 엔진이 새 키를 읽기 시작해도 KEYS 가 그대로면
//     미리듣기는 그 자리를 기본값으로 흘린다. 화면은 안 깨지고 고객만 다른 예식을 듣는다.
//     그래서 엔진 원문을 매번 훑어 목록과 맞대 본다.
{
  const linkSrc = fs.readFileSync(path.join(ROOT, 'assets/ritual-preview-link.js'), 'utf8');
  const _w = {};
  new Function('window', linkSrc)(_w);                       // 진짜 값을 읽는다 — 정규식으로 목록을 흉내 내면 목록이 둘이 된다
  const PK = _w.RitualPreviewLink.KEYS;

  // 엔진이 실제로 읽는 S 키. 주석 줄은 먼저 걷어낸다(설명 속 'S.xxx' 가 읽기로 세지 않게)
  const readK = new Set();
  for (const f of ['assets/ritual-cue.js', 'assets/ritual-story.js']) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
    let m;
    const re1 = /\bS\s*\.\s*([A-Za-z_][A-Za-z0-9_]*)/g;
    while ((m = re1.exec(src))) readK.add(m[1]);
    const re2 = /\bS\s*\[\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\s*\]/g;
    while ((m = re2.exec(src))) readK.add(m[1]);
    /* ★[NARR_ROLE_1115] 엔진이 RitualOpen 접근자(O.blessWhoOf(S) 등)로 읽는 키 — 접근자 안에서 S.xxx 를 읽는다(ritual-open.js) · 이 표에 없는 접근자는 세지 않는다 */
    const ACC = { blessWhoOf: ['blessWho'], speechWhoOf: ['speechWho'], songWhoOf: ['songWho', 'songBy'], songSelfOf: ['songSelf', 'songBy'] };
    for (const [fn, ks] of Object.entries(ACC)) if (new RegExp('\\bO\\.' + fn + '\\s*\\(\\s*S\\b').test(src)) ks.forEach((k) => readK.add(k));
    if (/chipOf\(\s*'midLen'\s*,\s*S\s*\)/.test(src)) readK.add('midLen');   // [SPEECH_SONG_1115] 식중 영상 길이 = O.chipOf('midLen', S)
  }

  /* ★[DECLARE_ANYONE 2026-10-12] 엔진이 읽어도 주소에 싣지 않는 «고객이 쓴 글»은 첫 검사에서 뺀다(아래 NEVER 와 같은 목록) —
     declareWho 는 이제 두 분이 칸에 적은 «읽는 분» 글이다(사람 이름일 수 있다). 엔진은 빈칸이어도 같은 소리를 낸다(여는 말 하나 · 이름은 콘솔 글에만). */
  const NEVER_URL = ['vowText', 'letterText', 'welcomeText', 'up', 'mPeak', 'mClose', 'growthLink', 'declareWho'];
  /* ★[MC_HOST_ENGINE_1205 · MC_URL_OFF_1205] 지인 사회자 날 키는 당일 콘솔 전용 — 엔진이 console 모드에서만 읽고 미리 듣기 소리는 같다(mc-host ①).
     mcName 은 두 분이 적은 사람 이름이라 주소에 싣지 않는다(NEVER 와 같은 까닭). KEYS 에 더하지 말 것 */
  const CONSOLE_ONLY = ['mc', 'mcName'];
  for (const k of readK) if (PK.indexOf(k) < 0 && NEVER_URL.indexOf(k) < 0 && CONSOLE_ONLY.indexOf(k) < 0) {
    bad(`미리듣기가 못 받는 키 'S.${k}' — 엔진은 읽는데 ritual-preview-link.js KEYS 에 없다.\n         고객이 고른 것과 다른 예식이 조용히 흐른다(화면은 안 깨진다). KEYS 에 더할 것`);
  }
  for (const k of PK) if (!readK.has(k)) {
    bad(`KEYS 의 죽은 키 '${k}' — 주소에 실어 보내는데 엔진이 안 읽는다. 지울 것(죽은 키는 자산이 아니라 함정이다)`);
  }

  /* ★고객이 쓴 글은 주소에 싣지 않는다 — 위 두 검사와 별개의 그물이다.
     언젠가 엔진이 S.vowText 를 읽기 시작하면 첫 검사는 "KEYS 에 더하라"고 한다.
     그때 시키는 대로 더하면 서약문이 주소창·방문기록·접속로그에 남는다.
     그래서 여기서 한 번 더 막는다 — 두 검사가 맞붙으면 그건 사람이 결정할 일이라는 신호다. */
  const NEVER = NEVER_URL;   // [DECLARE_ANYONE] declareWho(두 분이 적은 읽는 분) 더함
  for (const k of NEVER) if (PK.indexOf(k) > -1) {
    bad(`KEYS 에 고객이 쓴 글 '${k}' 이 들어 있다 — 주소로 나가면 안 되는 값이다(당일까지 비밀 · 민감 텍스트).\n         엔진이 이 값을 필요로 한다면 주소가 아니라 다른 길(postMessage 등)로 옮길 것`);
  }
  /* ★"엔진이 읽는다"와 "누가 값을 만든다"는 다른 질문이다 [PREVIEW_DIGITAL]
     위 두 검사는 목록만 맞대 본다 — 키가 KEYS 에 있고 엔진이 읽으면 초록이다.
     그런데 2026-08-02 에 실제로 난 사고는 그 사이 틈에 있었다: 'digital' 은 KEYS 에도 있고 엔진도 읽는데,
     식순 빌더 어디에도 그 값을 만드는 곳이 없어 디지털 참석 예식도 미리듣기는 늘 오프라인 배웅으로 흘렀다.
     화면은 멀쩡하고 검사도 초록이었다. 검사는 '목록에 있나'만 보고 '값이 오나'는 안 봤다.
     그래서 한 질문을 더 한다 — 이 키에 값이 오기는 하나.
     통과 조건: 식순 빌더(order-preview.html)가 S.<키> 를 알거나, INJECT 에 '밖에서 얹는다'고 적혀 있거나.
     둘 다 아니면 아무도 값을 안 만드는 키다(조용히 기본값). 둘 다면 어느 쪽이 이기는지 아무도 모른다. */
  const INJ = _w.RitualPreviewLink.INJECT || [];
  const obSrc = fs.readFileSync(path.join(ROOT, 'order-preview.html'), 'utf8');
  const builderKnows = (k) => new RegExp('\\bS\\s*\\.\\s*' + k + '\\b').test(obSrc);
  for (const k of PK) {
    const inS = builderKnows(k), inInj = INJ.indexOf(k) > -1;
    if (!inS && !inInj) {
      bad(`값을 만드는 곳이 없는 키 '${k}' — 엔진은 읽고 KEYS 에도 있는데, 식순 빌더는 S.${k} 를 모르고 INJECT 에도 없다.\n         미리듣기는 이 자리를 조용히 기본값으로 흘린다(화면은 안 깨진다). 빌더가 물어보게 하거나, INJECT 에 적고 조립 시점에 얹을 것`);
    }
    if (inS && inInj) {
      bad(`'${k}' 이 빌더의 S 에도 있고 INJECT 에도 있다 — 값이 둘이라 어느 쪽이 이기는지 아무도 모른다. 한쪽으로 정할 것`);
    }
  }
  for (const k of INJ) if (PK.indexOf(k) < 0) {
    bad(`INJECT 의 '${k}' 이 KEYS 에 없다 — 조립 시점에 얹어도 주소에 실리지 않는다(url 이 INJECT∩KEYS 만 담는다)`);
  }

  console.log(`[PREVIEW_KEYS] 엔진이 읽는 S 키 ${readK.size}종 = 미리듣기가 옮기는 ${PK.length}종 (빌더 밖에서 얹는 것 ${INJ.length}종: ${INJ.join('·') || '없음'})`);
}

console.log(fail ? '[STORY_COVER] FAIL' : `[STORY_COVER] ok — 블록 ${seenBlock.size}/${seenBlock.size} · 사람 구간 ${seenLive.size}/${seenLive.size} 커버${warn ? ` (경고 ${warn})` : ''}`);
if (fail) process.exit(1);
/* ★★[STORY_STALE 2026-09-13] --check 가 커버리지만 보고 여기서 나가던 자리다.
   그래서 «원천(ritual-data·cue·story)은 바뀌었는데 md 는 옛 판»인 상태가 게이트를 그냥 통과했다.
   실측: 낡은 md 로도 --check 종료 0 이었고, 실제로 여섯 편이 전부 뒤처져 있었다
   (안내 음성 문안·길이 표기가 달랐다). 저널 「대본 ↔ 음원」과 같은 종류의 구멍이다.
   이제 --check 는 나가지 않고 아래까지 내려가, 파일을 쓰는 대신 «지금 내용과 대조»한다.
   ★되돌리지 말 것 — 되돌리면 문서 드리프트가 다시 조용해진다. */
const STALE = [];

// ── 3. 코스별 장면 대본 md 생성
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const DOING = { say: '직접 말하는 시간', move: '움직이는 시간', sing: '노래가 흐르는 시간' };

function blockIntro(blockN, course) {
  if (ST.BLOCK[blockN]) return ST.BLOCK[blockN];
  const d = (D.COURSES[course].detail || []).find(x => ST.aliasOf(x.n) === blockN);
  return d ? { how: d.how, fx: d.fx, pick: d.pick } : null;
}

const written = [];
for (const [course, cv] of Object.entries(D.COURSES)) {
  const built = RC.build({ course }, { mode: 'preview' });
  const { cues, S, meta } = built;
  // ★FIRE_FROM_CONSOLE — 큐가 어떻게 넘어가는지는 '당일 진행' 기준이 진실이다.
  //   preview 빌드는 모든 fire를 chain으로 눕히고(첫 큐만 manual) clock 시각까지 지운다.
  //   그 상태의 meta.manual(=1)을 머리글에 쓰면서 칸 배지는 manualInConsole로 찍으면
  //   같은 문서가 "손으로 1번"이라 써 놓고 손 표시를 열 번 하는 거짓말을 한다.
  const conCues = RC.build({ course }, { mode: 'console' }).cues;
  const fireBy = new Map();
  for (const c of conCues) {
    const fk = c.slug || ('@' + (c.actId || c.name));   // ★[CLOSING_LINE_1031] 소리 없는 동작 큐(slug '')는 actId 로 구분한다 — 사진 구간에 넷
    if (fireBy.has(fk)) { bad(`slug 중복 '${fk}' (${course}) — 진행 방식 대조가 어긋난다`); continue; }
    fireBy.set(fk, { fire: c.fire, atMin: c.atMin });
  }
  const fireOf = (c) => fireBy.get(c.slug || ('@' + (c.actId || c.name))) || { fire: c.manualInConsole ? 'manual' : 'chain' };
  const nFire = (k) => cues.filter(c => fireOf(c).fire === k).length;
  const L = LETTER[course];
  const title = L ? `코스 ${L} "${cv.nm}"` : `코스 "${cv.nm}"`;
  const o = [];
  o.push(`# 장면 대본 · ${title}`, '');
  o.push('> ★자동 생성 — 손으로 고치지 말 것. `node scripts/build-course-story.mjs`가 다시 쓴다.');
  o.push('> 원천: `assets/ritual-data.js`(문안·순서) + `assets/ritual-cue.js`(큐·사람 구간) + `assets/ritual-story.js`(장면 지문)');
  o.push(`> 고칠 곳 — 나레이션 문안은 \`ritual-data.js\`, 진행 지문은 \`ritual-cue.js\`, 고객이 읽는 장면은 \`ritual-story.js\`.`);
  o.push('>');
  o.push(`> 이 문서는 **고객 미리듣기(쓰임 B) 화면에 나갈 텍스트 그대로**이고, ${L ? `**런북 코스 ${L}**의 초안` : '내부 리허설 대본'}을 겸한다.`, '');
  o.push(`**${cv.badge} · ${cv.min}** — ${cv.one}`, '');
  o.push(cv.feel, '');
  o.push(`기본 설정 — 입장 \`${S.entry}\` · 성혼 선언 \`${S.declareWho}\` · 편지 \`${S.letter}\` · 반지 \`${S.ring}\` · 덕담 \`${S.bless}\``);
  o.push('');
  o.push(`큐 ${meta.total}개 — 당일 진행 기준 · 손으로 넘기는 자리 ${nFire('manual')}번 · 시각에 맞춰 나가는 자리 ${nFire('clock')}번 · 저절로 넘어가는 자리 ${nFire('chain')}번`);
  o.push('');
  o.push('> 미리듣기에서는 사람을 기다리지 않고 전부 저절로 흘러가요. `손으로` 표시는 예식 당일에 저희가 옆에서 넘겨 드리는 자리예요.');
  o.push('');
  o.push(`들리는 말 ${mmss(meta.clipSec)} · 사람의 시간(실제) ${mmss(cues.reduce((a, c) => a + (c.live ? (c.live.fullEst || c.live.est) : 0), 0))} · 기준 ${cv.min}`);
  if (meta.noClip) o.push(`> ⚠️ 녹음 클립이 없는 큐 ${meta.noClip}개 — 화면에 글로만 지나간다.`);
  o.push('');

  let curBlock = null, n = 0;
  for (const c of cues) {
    if (c.blockN !== curBlock) {
      curBlock = c.blockN; n++;
      const bi = blockIntro(curBlock, course);
      o.push('', `## ${n}. ${curBlock}`, '');
      if (bi) {
        o.push(bi.how);
        if (bi.fx) o.push('', `*${bi.fx}*`);
        if (bi.pick) o.push('', `**고를 수 있어요** — ${bi.pick}`);
      }
      o.push('');
    }
    const f = fireOf(c);
    const fireK = f.fire === 'clock'
      ? (f.atMin < 0 ? `시작 ${-f.atMin}분 전` : `시작 후 ${f.atMin}분`)
      : (f.fire === 'manual' ? '손으로' : '자동');
    o.push(`### ${c.no ? c.no + ' · ' : ''}${c.name}  \`${fireK}\``);
    if (c.pick) o.push(`선택: **${c.pick}**`);
    o.push('');
    if (c.text) o.push(`🔊 ${c.own ? '두 분 목소리' : '안내 음성'} (${mmss(c.est)})`, '', `> ${c.text}`, '');
    else o.push('*(소리 없음 · 글로만 지나가는 자리)*', '');
    if (c.alt) o.push(`↩︎ 앞 사람 구간이 ${Math.round(c.alt.overSec / 60)}분을 넘기면 이 문안 대신 **${c.alt.name}**이 나간다 — ${c.alt.why}`, '', `> ${c.alt.text}`, '');
    if (c.live) {
      const s = ST.LIVE[c.live.t];
      const full = c.live.fullEst || c.live.est;
      o.push(`### 🎬 ${c.live.self ? (DOING[c.live.doing] || '사람의 시간') : '기다리는 시간'} — ${s.who} · 약 ${mmss(full)}`, '');
      o.push(s.scene);
      if (s.tip)  o.push('', `💡 ${s.tip}`);
      if (s.safe) o.push('', `🛟 ${s.safe}`);
      o.push('');
    }
  }
  o.push('', '---', '', `*생성: \`node scripts/build-course-story.mjs\` · 장면 지문 ${Object.keys(ST.LIVE).length}종 중 이 코스가 쓰는 것 ${cues.filter(c => c.live).length}종*`, '');

  const fn = path.join(OUT_DIR, `장면대본_${L ? '코스' + L + '_' : ''}${cv.nm}.md`);
  const body = o.join('\n');
  if (CHECK_ONLY) {
    // [STORY_STALE] 쓰지 않고 대조만 한다 — 낡았으면 어느 파일이 어디서부터 다른지 말한다
    let cur = null;
    try { cur = fs.readFileSync(fn, 'utf8'); } catch { cur = null; }
    if (cur === null) STALE.push(`${path.basename(fn)} — 파일이 없다`);
    else if (cur !== body) {
      const a = cur.split('\n'), b = body.split('\n');
      let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
      STALE.push(`${path.basename(fn)} — ${i + 1}번째 줄부터 다르다\n      문서: ${String(a[i] ?? '(끝)').slice(0, 78)}\n      원천: ${String(b[i] ?? '(끝)').slice(0, 78)}`);
    }
    continue;
  }
  fs.writeFileSync(fn, body, 'utf8');
  written.push(`${path.basename(fn)}  (${body.length.toLocaleString()}자 · 큐 ${meta.total})`);
}
if (CHECK_ONLY) {
  if (STALE.length) {
    console.error('[STORY_STALE] FAIL — 장면 대본이 원천보다 낡았다. `node scripts/build-course-story.mjs` 로 다시 쓸 것:');
    for (const x of STALE) console.error('  · ' + x);
    process.exit(1);
  }
  console.log('[STORY_STALE] ok — 장면 대본 6편이 원천과 같다');
  process.exit(0);
}
console.log('[STORY_COVER] 생성:\n  ' + written.join('\n  '));
