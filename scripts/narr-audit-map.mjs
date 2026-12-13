// 나레이션 받아쓰기 대조용 «파일 → 엔진 화면 글 · _recorded 글» 표 [NARR_AUDIT_1205]
//   node scripts/narr-audit-map.mjs > _asr/map.json
//   상태를 훑는 표(AX · 새 코스 OPEN0)는 scripts/check-text-audio.mjs 와 같은 것을 그대로 옮겨 왔다(그 검사가 넓히면 여기도 넓힌다).
//   한 큐가 소리 여럿을 이어 쓰면(ids 둘 이상) 화면 글은 그 큐 전체 글이다 → multi 표시.

import fs from 'node:fs';
import { recClips } from './recorded-read.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require_ = createRequire(import.meta.url);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const Cue = require_(path.join(root, 'assets/ritual-cue.js'));
const Story = require_(path.join(root, 'assets/ritual-story.js'));
const D = require_(path.join(root, 'assets/ritual-data.js'));
const man = JSON.parse(fs.readFileSync(path.join(root, 'docs/plans/식순연구/타입캐스트/manifest.json'), 'utf8'));

const ALL = process.argv.includes('--all');

const NAR = 'assets/audio/narration', CST = 'assets/audio/cast';
const pad2 = (n) => String(n).padStart(2, '0');   // [PAD3] 100 넘는 번호를 자르지 않는다
const SAY = new Map();
for (const c of man.clips) SAY.set((c.dir || NAR) + '|' + pad2(c.no) + '_' + c.file, { text: c.sents.map((s) => s.text).join(' '), role: c.role, dir: c.dir });

/* ★★[RECORDED_TRUTH 2026-08-09] 이 검사에 큰 구멍이 있었다 — 실측으로 드러났다.
   오른쪽(소리)을 manifest.json 에서 읽는데, manifest 는 **「녹음하기로 한 글」**이지
   「실제로 녹음된 글」이 아니다. 문안을 고치면 build-typecast-import.mjs 가 manifest 를
   다시 쓰고, merge-guard 는 그 생성기를 매번 돌린다. 그래서 양쪽이 **함께** 새 문안이 되고
   검사는 늘 '맞음'이라고 말한다. 그 사이 mp3 는 옛말을 그대로 하고 있다.
     실제로 그랬다: 축배 4클립(40·41·42·56)을 다시 썼는데 어긋남 0으로 통과했다.
     당일 화면엔 새 문안이, 스피커에선 옛 문안이 나갔을 자리다.
   ★그래서 실제로 녹음된 글을 따로 못박아 둔다 — assets/audio/narration/_recorded.json.
     mp3 를 만드는 순간(assemble-narration.mjs)에만 갱신되는 것이 원칙이다.
     여기 있으면 그쪽을 먼저 믿는다. 없는 클립은 종전대로 manifest 로 떨어진다(새 클립). */
try {
  /* ★[RECORDED_TRUTH cast 확장 2026-08-09] 배역(cast)도 같은 구멍이었다 — 폴더마다 제
     _recorded.json 을 읽는다. 씨앗은 cast mp3 23개 시점의 manifest 에서 떴고(나레이션과 같은
     방식), 갱신은 assemble-narration 이 mp3 를 만드는 순간에만 한다.
     ★폴더에 _recorded.json 자체가 없으면 멈춘다 — '파일이 없어서 대장으로 폴백'을 허용하면
       파일을 지우는 것만으로 검사가 도로 눈을 감는다. 없음은 폴백 사유가 아니라 고장이다. */
  const dirs = [...new Set([...SAY.keys()].map((k) => k.split('|')[0]))];
  for (const d of dirs) {
    const RECF = path.join(root, d, '_recorded.json');
    if (!fs.existsSync(RECF)) { console.error(`✗ ${d}/_recorded.json 이 없다 — 실녹음 기록 없이 대조할 수 없다(RECORDED_TRUTH)`); process.exit(1); }
    /* [REC_READ] 값이 문자열일 수도 {text,voice} 객체일 수도 있다 — 읽는 자를 하나로 둔다 */
    const rec = recClips(path.join(root, d));
    for (const [key, e] of SAY) {
      if (!key.startsWith(d + '|')) continue;
      const k = key.slice(d.length + 1);
      /* ★없으면 '없음'이다. 대장에 있다고 녹음된 것이 아니다 —
         새 클립은 대장에 먼저 생기고 소리는 나중에 온다. 그 창을 '맞음'으로 세면
         소리가 영영 안 와도 아무도 모른다. 여기 없으면 재더빙 대기로 잡힌다. */
      e.text = Object.prototype.hasOwnProperty.call(rec, k) ? rec[k] : '';
    }
  }
} catch (e) { console.error('✗ _recorded.json 을 읽지 못했습니다 — ' + e.message); process.exit(1); }

const norm = (s) => String(s || '').replace(/[^0-9A-Za-z가-힣]+/g, '');

const AX = {
  course: Object.keys(D.COURSES),
  entry: ['A', 'B', 'C', 'D', 'E', 'F'],
  entryVoice: ['nar', 'couple'],
  guestVoice: ['nar', 'couple'],
  declareWho: ['', '신부 아버님'],   // [DECLARE_ANYONE 2026-10-12] 읽는 분은 두 분이 적은 글 — 빈칸 · 적은 이름 둘로 돈다(목록이 없다)
  declare: ['1', '2'],
  letter: Object.keys(D.LETTER),
  valley: ['none', 'wine', 'cake', 'both'],
  ringwarm: ['family', 'all'],
  tribute: Object.keys(D.TRIBUTE.modes),
  toast: Object.keys(D.TOAST),
  bless: ['on', 'off'],
  blessProxy: [false, true],
  ring: ['on', 'off'],
  song: ['family', 'live', 'off'],
  digital: [false, true],
  vowFirst: ['g', 'b']   // ★[VOW_FIRST 2026-10-06] 신부부터면 여는 말이 127 — 안 훑으면 그 클립은 영영 대조되지 않는다
};

const states = [];
const base = { course: 'damback' };
const keys = Object.keys(AX);
states.push({ ...base });
for (const k of keys) for (const v of AX[k]) states.push({ ...base, [k]: v });
for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++)
  for (const a of AX[keys[i]]) for (const b of AX[keys[j]]) states.push({ ...base, [keys[i]]: a, [keys[j]]: b });
/* ★★[EXTRA_ENABLE_ALL 2026-08-16] 한 자리에 값이 여럿이면 **전부** 켠다 — 하나만 켜면 나머지가 사각지대다.
   실측: 옛 표는 valley 를 켤 때 'wine' 만 켰다. 그래서 `18_narr-valley-cake` 는
   **닿을 수 있는 자리인데도** 이 검사가 한 번도 안 봤다(2026-08-16 · check-listen-cover 가 짚었다).
   와인·케이크는 고객이 실제로 고르는 두 갈래다. 한쪽만 보는 검사는 다른 쪽에 대해 아무 말도 안 하면서
   「어긋남 0」이라고 말한다 — 이 저장소가 EXTRA_ENABLE 로 한 번 겪은 병의 같은 뿌리다. */
const EXTRA_ON = { bless: [{ bless: 'on' }] };   // [WINE_RETIRED 2026-08-16] valley 제거 — 팔레트에서 빠져 켤 길이 없다
for (const k of ['bless', 'ringwarm', 'welcome', 'tribute', 'toast', 'song', 'letter', 'free']) {
  const e = {}; e[k] = true;
  for (const on of (EXTRA_ON[k] || [{}])) {
    states.push({ ...base, ...on, extra: e });
    states.push({ ...base, ...on, extra: e, entryVoice: 'couple', guestVoice: 'couple' });
  }
}

/* ★★[OPEN_SWEEP_TA 2026-10-11] 새 코스(순간을 고르는 판 · course 'open')도 훑는다 — 위 축들은 옛 코스 판이라
   course 축에 'open' 이 있어도 S.on 이 비어 입장 · 하객 맞이 둘만 나왔다. 화촉 · 식전 영상 · 케이크 · 테이블 인사가
   이 검사에 한 번도 안 들어왔다(대조 62곳 → 이 줄로 81곳).
   ★드러난 날: [SONG_BACK_1011] 로 축가를 되살렸는데 «전부 같습니다»가 나왔다 — 19 narr-song 의 녹음은 옛 글
     («이제, … 준비된 노래 … 마음을 맡겨»)인데 이 검사가 그 큐를 부를 상태를 안 만들었다(RECORDED_TRUTH 와 같은 집안의 넷째).
   ★판(칩)이 갈리는 자리는 값마다 한 번씩 켠다 — 한 값만 켜면 나머지 판의 여는 말이 사각지대다(EXTRA_ENABLE_ALL 과 같은 교훈). */
{
  const O = require_(path.join(root, 'assets/ritual-open.js'));
  const on = {}; O.PICKABLE.forEach((k) => { on[k] = 1; });
  const OPEN0 = { course: 'open', on, entry: 'A', declare: '1', declareWho: 'narr', tributeSay: 'long', letter: 'each', toast: 'both', wine: 'none', freeWhat: 'video', freeLen: '3', candleWho: 'mothers' };
  for (const ch of [{}, { declare: '2' }, { declareWho: 'family' }, { declare: 'clap' }, { letter: 'parent' }, { tributeSay: 'none' },
    { freeWhat: 'gift' }, { freeWhat: 'speech' }, { freeWhat: 'etc' }, { candleWho: 'parents' }, { candleWho: 'fathers' }, { candleWho: 'others' }, { vowFirst: 'b' }, { welcomeKind: 'thanks' }])   // [THANKS_SWAP_1122] 감사문 여는 말 133(감사 인사 자리의 감사문 판 · 옛 vowKind 축)
    states.push({ ...OPEN0, ...ch });
}

const seen = new Map();   // 자리키 → {ok, screen, heard, why}
/* ★★[CONSOLE_TEXT 2026-08-09] 두 모드를 **다** 훑는다. 종전엔 'preview' 하나뿐이었다.
   그래서 **콘솔에서만 나오는 클립은 글이 바뀌어도 아무도 안 물었다.**
   실측으로 겪었다: 하객과 함께(61)·나눠 담기(60)·단체촬영 개시(44) 세 문안을 다시 썼는데
   재더빙 대기가 **0클립**으로 나왔다. mp3 는 옛말을 그대로 하고 있었다.
   그 셋은 예식 뒤 구간이라 미리듣기(preview)에 안 뜬다 — 대조 대상에서 통째로 빠져 있었던 것이다.
   ★하필 그 구간이 **사람의 시간이 가장 긴 자리**들이다(18분·4분·5분).
     화면엔 새 안내가, 스피커에선 옛 안내가 나갔을 자리다.
   ★RECORDED_TRUTH · NOAUDIO_REAL 에 이어 같은 집안의 세 번째다 —
     '안 보이는 것은 안 센다'가 늘 조용한 통과를 만든다. 여기서는 모드를 늘려 눈에 들인다. */
const MAP = {};   // 경로(assets/audio/...) → { screen:[...], ks:[...], multi }
const add = (p, screen, k, multi) => { const e = MAP[p] || (MAP[p] = { screen: [], ks: [], multi: false }); if (screen && e.screen.indexOf(screen) < 0) e.screen.push(screen); if (k && e.ks.indexOf(k) < 0) e.ks.push(k); if (multi) e.multi = true; };
for (const S of states) for (const MODE of ['preview', 'console']) {
  let r; try { r = Cue.build(S, { mode: MODE }); } catch (e) { continue; }
  for (const c of r.cues) {
    const main = Story.castMainOf(c);
    const dir = main.length ? CST : NAR;
    const ids = main.length ? main.map((x) => x.id) : (c.file ? [c.file] : []);
    const screen = String(c.text || '').trim();
    if (ids.length) ids.forEach((id) => add(dir + '/' + id + '.mp3', screen, c.k + '|' + (c.slug || ''), ids.length > 1));
    else if (c.src && /assets\/audio\//.test(c.src)) add(String(c.src).replace(/^\//, ''), screen, c.k + '|' + (c.slug || ''), false);
  }
}
const recN = recClips(path.join(root, NAR)), recC = recClips(path.join(root, CST));
const out = { _왜: '받아쓰기 대조용 · 엔진 화면 글(상태를 훑어 모은 것 · 한 파일에 둘 이상일 수 있다) · _recorded 글', files: {} };
for (const [p, e] of Object.entries(MAP)) out.files[p] = { screen: e.screen, ks: e.ks, multi: e.multi };
for (const [d, rec] of [[NAR, recN], [CST, recC]]) for (const [k, t] of Object.entries(rec)) { const p = d + '/' + k + '.mp3'; (out.files[p] || (out.files[p] = { screen: [], ks: [], multi: false })).rec = String(t || ''); }
process.stdout.write(JSON.stringify(out, null, 1));
