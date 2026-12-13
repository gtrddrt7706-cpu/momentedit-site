// 타입캐스트 '문장별 분리' 다운로드 → 클립 조립기
//
//   node scripts/assemble-narration.mjs --in ~/Downloads/타입캐스트 [--part 3] [--clip entry-] [--out <폴더>] [--dry]
//
// 하는 일
//   ① manifest.json의 문장 순서대로 파일을 집어
//   ② 문장 사이·클립 앞뒤에 대본 규격대로 무음을 넣고
//   ③ 한 클립으로 붙인 뒤
//   ④ -16 LUFS / True Peak -1.5 dBTP로 정규화하고 페이드를 걸어
//   ⑤ 클립마다 제 폴더에 NN_slug.mp3 로 떨군다.
//      나레이션 → assets/audio/narration/ · 배역 → assets/audio/cast/ (manifest의 clip.dir)
//      parents-letter는 parents.html이 부르는 경로에 사본도 만든다.
//
// ★순서 검증이 이 스크립트의 핵심이다
//   "신랑 신부, 입장!"이 6번, "신랑 신부, 이제 두 사람은 부부입니다."가 4번 나온다.
//   타입캐스트가 내용 기반으로 파일명을 지으면 사전순 정렬이 재생 순서와 어긋난다.
//   그래서 파일 길이를 실측해 대본 음절수로 계산한 예상 길이와 대조한다.
//   한 칸이라도 밀리면 상관이 급격히 무너지므로, 조립 전에 잡힌다.
//
// ★★파트를 폴더로 받는다 (2026-08-01 수정 · 이 스크립트의 원래 버그)
//   예전엔 --in 아래를 재귀로 평탄화한 뒤 파일명 숫자로 **전역 정렬**했다.
//   그런데 타입캐스트는 파트마다 1번부터 다시 번호를 매긴다. 파트별 폴더에 풀면
//   part1의 1, part2의 1, part1의 2 … 로 교차 정렬돼 전부 어긋난다.
//   4파트 때도 이미 틀렸고 배역(5파트)이 붙으며 확실해졌다.
//   지금은 --in 바로 아래 하위 폴더의 **앞 숫자**를 파트 번호로 읽고, 폴더 안에서만 정렬한다.
//   폴더가 없으면 --in 자체를 한 파트로 본다(그땐 --part 로 어느 파트인지 알려줘야 한다).
//
// ★★그 폴더 이름을 사람이 맞추는 일도 없앴다 (2026-08-02 · PART_AUTOMATCH)
//   위 수정 이후에도 "폴더 이름을 파트 번호로 시작하게 하라"는 조건이 남아 있었다.
//   타입캐스트가 주는 zip 이름에는 우리 파트 번호가 없으므로, 그건 매번 사람이 손으로 고쳐야 했다.
//   손이 가는 자리는 결국 틀리고, 틀리면 클립이 통째로 다른 자리에 붙는다.
//   지금은 문장 개수로 파트를 짚고 길이 상관으로 확인한다. 폴더 이름은 힌트일 뿐이고,
//   이름이 틀려도 내용이 이긴다. zip은 알아서 풀어서 본다.

import { keepWhen } from './lib/when-keep.mjs';   // [WHEN_KEEP_MARKS]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { selectClips, selectSents } from './clip-select.mjs';
import { quietRuns as _qRuns, pcm as _pcm } from './lib/cps.mjs';   // [LAYER_PLAN_1108] 4층 자리별 쉼 — 들리는 무음(−30 dB)

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const MAN = path.join(root, 'docs/plans/식순연구/타입캐스트/manifest.json');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const DRY = process.argv.includes('--dry');
const IN = arg('--in', '');
const ONLY = arg('--part', '');                   // '3' 또는 '3,5' — 이 파트만 조립
const CLIPS = arg('--clip', '');                  // 'entry-' 또는 'entry-D,narr-song' — 이 클립만 (부분 재더빙)
const SENTS = arg('--sent', '');                  // '신랑 신부, 입장!' — 이 문장 자리만 (문장 재더빙 · 구분자는 |)
const PATCH = arg('--patch', '');                 // 새로 받은 그 문장 wav가 있는 폴더
const OUT_OVERRIDE = arg('--out', '');            // 주면 clip.dir을 무시하고 전부 여기로
/* ★★[LAYER_PLAN_1108] 층 번호 — 층설정표(assets/audio/_src/_layers/층설정표_1108.json)의 그 층까지 누적 적용 · scripts/build-layers.mjs 가 넘긴다
   0층 = 이 조립기 그대로(main 소리 · 11/08 238클립 길이 · 크기 · 파형 같음) · 1층 = 내용(창고 · 162 A3 는 build-layers 가 깔 때) · 2층부터 여기서 처리 */
const LAYER = arg('--layer', '') === '' ? null : Number(arg('--layer'));
/* [LAYER_PLAN_1108 · 대본 21:55] 클립 크기 맞춤 — 짧은 클립은 loudnorm 이 말소리를 낮게 잡는다 · 'key=dB,…' 만큼 loudnorm 뒤에 올리고 −1.5 dBFS 리미터로 최고를 지킨다(3초 미만은 loudnorm 이 목표 I 를 못 쓴다 — 실측 그대로였다) */
/* [LAYER_PLAN_1108 · 대본 22:55] 문장 사이 쉼 맞춤 — 'key#i=초,…' 를 i 번째 문장 뒤 쉼에 더한다(층이 바뀌어도 들리는 쉼은 그대로 · loudnorm 이 말끝 크기를 바꿔 −30 dB 쉼이 흔들린 자리) */
const GAP_ADJ = Object.fromEntries(String(arg('--gap-adj', '') || '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, Number(v) || 0]; }));
/* [LAYER_PLAN_1108 · 4층 · 대본 11/09 00:35] 자리별 쉼 — 'key#자리=초,…' · 자리 n = n 번째 문장 뒤 · 목표는 «들리는 무음»(앞 문장 꼬리 + 쉼 + 뒤 문장 머리 · −30 dB) · 조립 기록(SEAT_LOG)으로 mp3 에서 다시 잰다 */
const SEAT_T = Object.fromEntries(String(arg('--seat-targets', '') || '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, Number(v)]; }));
const SEAT_LOG = process.env.SEAT_LOG || '';
/* [LAYER_PLAN_1108 · 5층] 구절 쉼 0.43초 넘는 자리 — 'key#i@초,…'(깔린 문장 시각) · 그 무음은 안쪽 상한(SENT_CAP)으로 깎지 않는다 */
const KEEP_Q = String(arg('--keep-quiet', '') || '').split(',').filter(Boolean).map((x) => { const [k, t] = x.split('@'); return { k, t: Number(t) }; });
const _edge = (f) => { const { runs, dur } = _qRuns(_pcm(f), -30, 0.01); const h = runs.find((r) => r.head), t = runs.find((r) => r.tail); return { head: h ? h.b - h.a : 0, tail: t ? t.b - t.a : 0, dur }; };
const LOUD_ADJ = Object.fromEntries(String(arg('--loud-adj', '') || '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, Number(v) || 0]; }));
/* ★[TRIM_TUNE_1116 · 대표님 11/16 07:18 «문장 크기를 클립 가운데 ±0.5 LU»] 문장 크기 뒤 맞춤 — 'key#i=dB,…' 를 loudnorm 뒤 그 문장 구간에만 준다(loudnorm 은 한 클립을 통째로 움직여 앞 이득(6층)이 첫 문장에서 거의 지워진다) · 준 클립만 −1.5 dBFS 리미터 · 표에 없는 클립은 바이트 그대로 */
const SENT_POST = Object.fromEntries(String(arg('--sent-post', '') || '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, Number(v) || 0]; }));

if (!fs.existsSync(MAN)) { console.error('✗ manifest.json이 없습니다. node scripts/build-typecast-import.mjs 먼저 돌리세요.'); process.exit(1); }
const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));

// ── ★[VOW_CHORUS 2026-08-04] 합성 클립(mix)은 여기서 만들지 않는다.
//   26_vow-both 는 타입캐스트에서 받는 소리가 아니라 24·25 mp3를 겹쳐 만든 결과물이다
//   (`node scripts/build-chorus.mjs`). 붙여넣기 대본에도 없으니 --in 폴더에 wav가 있을 리 없고,
//   그대로 두면 개수 판별이 한 자리 어긋나 「어느 파트인지 못 정한 묶음」으로 멈춘다.
//   ★조용히 빼지 않는다 — 뺐다는 사실을 화면에 적는다. 빠진 걸 모르면 26이 낡은 채로 남는 날
//     "다 다시 만들었는데 그 자리만 옛 소리"가 되고, 그때 원인을 찾을 단서가 없다.
//   ★manifest 에서 지우지는 않는다. 대장에는 남아야 재생 표·대조 검사가 26을 찾을 수 있다.
const MIXED = man.clips.filter((c) => c.mix);
man.clips = man.clips.filter((c) => !c.mix);
if (MIXED.length) {
  console.log(`※ 합성 클립 ${MIXED.length}개는 이 조립에서 뺍니다 — ${MIXED.map((c) => `${c.no}_${c.file}`).join(' · ')}`);
  console.log(`   재료(${MIXED.flatMap((c) => c.mix).join(' · ')})를 먼저 조립한 뒤 → node scripts/build-chorus.mjs\n`);
}

const syl = (s) => (s.match(/[가-힣]/g) || []).length;
const estSec = (s) => syl(s) / 300 * 60;          // 대본 기준 300음절/분
const AUD = /\.(mp3|wav|m4a|flac|ogg)$/i;
const numOf = (n) => { const m = String(n).match(/\d+/); return m ? parseInt(m[0], 10) : NaN; };

// ── 파트 선택
//    manifest의 파트 파일명 앞 숫자가 곧 파트 번호다 (1_안내.txt → 1)
// ── ★★[CLIP_SUBSET 2026-08-04] 한 대목만 다시 더빙해 갈아 끼운다
//   왜 — 사용자 요청: *"신랑신부 입장 부분만 더빙을 수정하고싶으면 그부분만 더빙파일 너한테주면 수정가능해?"*
//   그런데 PART_AUTOMATCH는 **파트 전체의 문장 개수**로 파트를 짚는다. 입장 6클립(23문장)만 주면
//   50문장짜리 2_진행_전반과 개수가 안 맞아 "어느 파트인지 못 정한 묶음"으로 멈춘다.
//   ★멈추는 건 옳다 — 개수가 다른데 조용히 붙이면 클립이 통째로 다른 자리에 간다.
//   그래서 「지금 다루는 대장이 부분집합이다」를 --clip 으로 **선언**하게 한다.
//   선언하면 개수 판별·길이 상관·순서 검증이 전부 그 부분집합을 기준으로 다시 계산된다.
//   ★새 파일에 부분집합을 적어 두지 않는다 — manifest가 이미 클립·문장·파트·화자를 전부 안다.
//
// ── ★★★[SENT_PATCH 2026-08-04] 문장 **한 자리**만 갈아 끼운다
//   왜 — 사용자 질문: *"문장중 신랑신부 입장 이 문장만 할수는 없는거야?"*
//   CLIP_SUBSET은 「클립 단위」다. 입장 6클립을 고치려면 23문장을 다시 뽑아야 한다.
//   그런데 고치고 싶은 건 마지막 한 마디뿐이고, 그 마디는 6클립에서 **글자까지 똑같다**.
//   그래서 --sent 로 자리를 짚고, --patch 폴더의 새 wav로 그 자리만 바꿔 클립을 다시 붙인다.
//   나머지 문장은 --in 의 **처음 받은 원본**을 그대로 쓴다.
//
//   ★그래서 --patch 를 줄 때 --in 은 「그 파트 전체 원본」이다(부분집합이 아니다).
//     개수 판별·순서 검증은 파트 전체 기준으로 그대로 돈다 — 자리를 세는 자와 붙이는 자가 어긋나면
//     한 자리 밀린 채로 조용히 완성되기 때문이다. 판별(clipsOf)과 생성(buildOf)을 이름부터 갈라 둔다.
const SP0 = SENTS ? selectSents(man.clips, SENTS) : null;
if (SP0 && !SP0.length) {
  console.error(`✗ --sent "${SENTS}" 에 맞는 문장이 없습니다. 대본과 글자가 같은지 보세요(따옴표·느낌표 포함).`);
  process.exit(1);
}
if (PATCH && !SP0) { console.error('✗ --patch 는 --sent 와 짝입니다. 어느 자리를 바꿀지 --sent 로 알려 주세요.'); process.exit(1); }
if (SP0 && !PATCH && !DRY) { console.error('✗ --sent 만으로는 바꿀 소리가 없습니다. 새로 받은 wav 폴더를 --patch 로 주세요(자리 확인만 하려면 --dry).'); process.exit(1); }

const SEL = CLIPS ? (() => {
  const sel = selectClips(man.clips, CLIPS);
  if (!sel.length) {
    console.error(`✗ --clip ${CLIPS} 에 맞는 클립이 없습니다.`);
    console.error(`  있는 클립 — ${man.clips.map((c) => c.file).join(' · ')}`);
    process.exit(1);
  }
  return sel;
})() : (SP0 ? [...new Set(SP0.map((x) => x.clip))] : null);   // --sent 만 주면 그 문장이 든 클립이 곧 대상
const SP = SP0 ? SP0.filter((x) => SEL.includes(x.clip)) : null;
if (SP && !SP.length) { console.error(`✗ --sent "${SENTS}" 는 --clip ${CLIPS} 안에 없습니다.`); process.exit(1); }

// 판별용 — --in 이 담고 있어야 하는 클립. 문장 패치는 파트 전체 원본을 받으므로 부분집합이 아니다.
const clipsOf = (P) => (SP ? man.clips : (SEL || man.clips)).filter((c) => c.part === P.file);
// 생성용 — 실제로 다시 만들어 덮어쓸 클립.
const buildOf = (P) => (SEL || man.clips).filter((c) => c.part === P.file);
const parts = man.parts.map((p) => ({ ...p, n: numOf(p.file) }))
  .filter((p) => !SEL || SEL.some((c) => c.part === p.file))
  .map((p) => (SEL ? { ...p, clips: clipsOf(p).length, sents: clipsOf(p).reduce((a, c) => a + c.sents.length, 0) } : p));
if (SP) {
  console.log(`★문장 재더빙 · --sent "${SENTS}" → ${SP.length}자리 · 다시 붙일 클립 ${SEL.length}개`);
  for (const x of SP) console.log(`  ${x.clip.no}_${x.clip.file}  ${x.i + 1}/${x.clip.sents.length}번째 문장 — "${x.text}"`);
  console.log(`  ★--in 에는 그 파트 **전체 원본**을 주세요. 나머지 문장은 원본을 그대로 씁니다.`);
} else if (SEL) {
  console.log(`★부분 재더빙 · --clip ${CLIPS} → ${SEL.length}클립 · ${parts.reduce((a, p) => a + p.sents, 0)}문장`);
  for (const p of parts) console.log(`  ${p.file.padEnd(18)} 문장 ${String(p.sents).padStart(3)}개 — ${clipsOf(p).map((c) => c.file).join(' · ')}`);
  console.log(`  ★이 파트의 나머지 클립은 건드리지 않습니다. 지금 만드는 mp3만 덮어씁니다.`);
}
const pick = ONLY ? new Set(ONLY.split(',').map((s) => parseInt(s.trim(), 10))) : null;
const todo = pick ? parts.filter((p) => pick.has(p.n)) : parts;
if (!todo.length) {
  console.error(`✗ --part ${ONLY} 에 해당하는 파트가 없습니다. 있는 파트: ${parts.map((p) => p.n).join(', ')}`);
  process.exit(1);
}
const dirOf = (c) => path.resolve(root, OUT_OVERRIDE || c.dir || 'assets/audio/narration');

// ── 드라이런: 음원 없이 매니페스트만 점검한다
if (DRY || !IN) {
  console.log(`매니페스트 점검 · ${(SEL || man.clips).length}클립\n`);
  let tot = 0, sents = 0, clips = 0;
  for (const p of parts) {
    const cs = clipsOf(p);
    const sec = cs.reduce((a, c) => a + c.head + c.tail
      + c.sents.reduce((b, s) => b + s.before + s.after + estSec(s.text), 0), 0);
    tot += sec; sents += p.sents; clips += p.clips;
    const spk = (p.speakers || [p.role]).join('·');
    console.log(`  ${p.file.padEnd(18)} 클립 ${String(p.clips).padStart(2)} · 문장 ${String(p.sents).padStart(3)} · 약 ${(sec / 60).toFixed(1)}분  → ${p.dir || 'assets/audio/narration'}/  (화자 ${spk})`);
  }
  console.log(`\n  합계 ${clips}클립 · ${sents}문장 · 무음 포함 약 ${(tot / 60).toFixed(1)}분`);
  const dup = {};
  for (const c of (SEL || man.clips)) for (const s of c.sents) (dup[s.text] ||= []).push(`${c.part.replace(/\.txt$/, '')} ${c.no}`);
  const rep = Object.entries(dup).filter(([, v]) => v.length > 1);
  if (rep.length) {
    console.log(`\n  ★같은 문장이 ${rep.length}종 나옵니다 — 파일명이 겹칠 수 있으니 반드시 순서로 매칭하세요:`);
    for (const [t, v] of rep) console.log(`    "${t}" × ${v.length}  (${v.join(' · ')})`);
  }
  console.log('\n  ★받은 zip이나 폴더를 아무 이름으로든 한 곳에 모아 두기만 하면 됩니다 — 파트는 개수와 길이로 알아서 찾습니다(PART_AUTOMATCH):');
  for (const p of parts) console.log(`    ${p.file.padEnd(18)} 파일 ${String(p.sents).padStart(3)}개`);
  if (!IN) console.log('\n  실제 조립: --in <모아 둔 폴더> 를 주세요. 한 파트만 하려면 --part 3 · 한 대목만 다시 받았으면 --clip entry- · 한 문장만이면 --sent "…" --patch <폴더>');
  process.exit(0);
}

// ── 입력 수집
if (!fs.existsSync(IN)) { console.error(`✗ 입력 폴더가 없습니다: ${IN}`); process.exit(1); }
/* ★[NAN_NOT_ZERO 2026-08-10] 못 읽은 길이를 값으로 삼키지 않는다.
   ffprobe 는 못 재면 'N/A' 를 내놓기도 하고, parseFloat('N/A') 는 NaN 이다.
   NaN 은 던지지 않고 **비교를 조용히 무력화한다** — keepOf 의
   `seg[마지막][1] >= d - EOF_TOL` 이 false 로 떨어져 꼬리 무음이 0 으로 잡히고,
   그 잘못된 값이 그대로 파일이 되어 남는다. 검사가 틀리면 초록 한 번으로 끝나지만,
   **만드는 도구**가 틀리면 거짓 값이 파일로 남아 다음 사람이 그걸 사실로 읽는다.
   ★build-chorus 의 `|| 0` 과 같은 병이고 꼴만 다르다(0 대신 NaN). */
/* ★★[DUR_SAY_WHY 2026-08-10] ffprobe 가 **0 이 아닌 코드로 끝나는 길**을 함께 받는다.
   실측: 깨진 wav 를 물리면 execFileSync 가 먼저 던져, 아래 안내문까지 오지 못하고
   Node 스택 덤프(pid·stdout·stderr 객체)가 그대로 화면에 뿌려졌다. 막기는 막았지만
   **왜 막혔는지를 사람이 못 읽었다.** 실패를 0/NaN 으로 바꾸지 않는 것과, 실패를
   읽을 수 있게 말하는 것은 다른 일이다 — 둘 다 해야 도구가 정직해진다.
   spawnSync 로 바꿔 두 실패(비정상 종료 · 'N/A' 응답)를 한 자리에서 같은 문장으로 낸다. */
const dur = (f) => {
  const r = spawnSync('ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' });
  if (r.error) throw new Error(`ffprobe 를 실행하지 못했습니다 (${r.error.message}) — 소리를 재는 도구가 없으면 조립하지 않습니다.`);
  const raw = String(r.stdout || '').trim();
  const n = parseFloat(raw);
  if (!Number.isFinite(n) || n <= 0) {
    const why = String(r.stderr || '').trim().split('\n')[0] || '(ffprobe 가 아무 말도 하지 않음)';
    throw new Error(`길이를 못 읽었습니다: ${path.basename(f)} — ${why} · 못 읽은 것을 0 이나 NaN 으로 바꾸지 않습니다.`);
  }
  return n;
};

const collect = (dir) => {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(collect(p));
    else if (AUD.test(e.name)) out.push(p);
  }
  return out;
};
// ★정렬은 반드시 '한 파트 안에서'만 한다. 파트를 가로질러 정렬하면 번호가 교차해 전부 밀린다.
const sortIn = (files) => {
  const allNum = files.every((f) => !isNaN(numOf(path.basename(f))));
  return files.slice().sort((a, b) => allNum
    ? numOf(path.basename(a)) - numOf(path.basename(b))
    : path.basename(a).localeCompare(path.basename(b), 'ko'));
};

// ── 길이 상관 — 실측 길이가 대본 예상 길이와 같은 방향으로 움직이는지
//    파트 판별과 순서 검증이 같은 자를 쓴다. 자가 둘이면 둘이 다른 말을 하는 날이 온다.
const corr = (a, b) => {
  const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) { const u = a[i] - ma, v = b[i] - mb; num += u * v; da += u * u; db += v * v; }
  return num / Math.sqrt(da * db);
};

// ── ★★PART_AUTOMATCH (2026-08-02) — 받은 그대로 던져도 어느 파트인지 스스로 찾는다
//   예전엔 사람이 `1_안내/` `2_진행_전반/` 처럼 폴더 이름을 파트 번호에 맞춰 줘야 했다.
//   그건 우리 사정이지 받는 사람 사정이 아니다. 타입캐스트는 프로젝트 이름으로 zip을 주고
//   그 이름에는 우리 파트 번호가 없다. 이름을 손으로 맞추는 단계가 하나 더 있으면 그 단계가 틀린다.
//   지금은 **문장 개수**로 파트를 짚고 **길이 상관**으로 확인한다. 둘 다 받은 데이터 자체에서 나온다.
//   폴더 이름은 힌트로만 쓴다(점수가 같을 때의 tie-break) — 틀린 이름이 판정을 뒤집지 못한다.
//   zip이면 풀어서 본다. zip째 줘도, 푼 폴더째 줘도, 한 파트만 낱개로 줘도 같은 답이 나온다.
const needOf = (P) => clipsOf(P).reduce((a, c) => a + c.sents.length, 0);
const estOf = (P) => {
  const out = [];
  for (const c of clipsOf(P)) for (const s of c.sents) out.push(estSec(s.text));
  return out;
};

const TMPZ = fs.mkdtempSync('/tmp/narr-zip-');
const groups = [];
const addZip = (zip, label) => {
  const d = fs.mkdtempSync(path.join(TMPZ, 'z-'));
  try { execFileSync('unzip', ['-q', '-o', zip, '-d', d]); }
  catch { console.error(`✗ zip을 못 풀었습니다: ${label}`); process.exit(1); }
  const f = sortIn(collect(d));
  if (f.length) groups.push({ name: label, files: f, hint: numOf(label) });
};

if (fs.statSync(IN).isFile()) {
  if (!/\.zip$/i.test(IN)) { console.error(`✗ --in 은 폴더나 zip이어야 합니다: ${IN}`); process.exit(1); }
  addZip(IN, path.basename(IN));
} else {
  for (const e of fs.readdirSync(IN, { withFileTypes: true }).sort((x, y) => x.name.localeCompare(y.name, 'ko'))) {
    const p = path.join(IN, e.name);
    if (e.isDirectory()) {
      const f = sortIn(collect(p));
      if (f.length) groups.push({ name: e.name + '/', files: f, hint: numOf(e.name) });
    } else if (/\.zip$/i.test(e.name)) addZip(p, e.name);
  }
  const loose = sortIn(fs.readdirSync(IN).filter((n) => AUD.test(n)).map((n) => path.join(IN, n)));
  if (loose.length) groups.push({ name: `${path.basename(IN)}/ (낱개)`, files: loose, hint: NaN });
}
if (!groups.length) {
  console.error(`✗ ${IN} 안에서 음원을 못 찾았습니다.`);
  console.error(`  타입캐스트에서 받은 zip을 그대로 이 폴더에 넣거나, 압축을 푼 폴더째 넣어 주세요.`);
  process.exit(1);
}

const durCache = new Map();
const durOf = (f) => { if (!durCache.has(f)) durCache.set(f, dur(f)); return durCache.get(f); };

/* ★★[FLAT_AUTOSPLIT 2026-08-16] 받은 zip 을 **폴더로 나누는 일을 사람에게 시키지 않는다**
   ─ 사용자 지시: *"2폴더 나누는 법은 뭐야 너가 최대한 알아서해봐 어려운거 시키지말고"*
   ─ 지금까지: 붙여넣기 대본 한 장이 여러 파트에 걸치면, 받은 wav 를 사람이 파트별 폴더로
     갈라 줘야 했다. 조립기가 「폴더 하나 = 파트 하나」로 보기 때문이다(PART_AUTOMATCH).
     ★그런데 그 가르는 일에는 **순서를 틀릴 자리가 있다.** 실제로 틀렸다(2026-08-16 · PASTE_MAN_ORDER):
       손으로 가르다 6_예식뒤 안에서 두 클립이 뒤바뀌었고, 길이 상관 r=0.578 이 겨우 막았다.
     ★사람이 틀릴 수 있는 단계는, 기계가 할 수 있으면 기계가 한다.
   ─ 어떻게: 묶음이 **하나뿐**이고 그 개수가 어느 한 파트와도 안 맞는데 **고른 파트들의 합**과 같으면,
     대장 배열 차례로 파트별 문장 수만큼 앞에서부터 잘라 나눈다.
     붙여넣기 대본이 그 차례로 뽑히기 때문이다([PASTE_MAN_ORDER] · check-text-audio --redub).
   ★가른 뒤에도 길이 상관 검증은 그대로 돈다 — 자동으로 갈랐다고 검사를 건너뛰지 않는다. */
if (groups.length === 1 && parts.length > 1) {
  const g = groups[0], tot = parts.reduce((a, P) => a + needOf(P), 0);
  const oneMatches = parts.some((P) => needOf(P) === g.files.length);
  if (!oneMatches && tot === g.files.length) {
    const cut = [];
    let at = 0;
    for (const P of parts) { const n = needOf(P);
      cut.push({ name: P.file.replace(/\.txt$/, '') + '/ (자동)', files: g.files.slice(at, at + n), hint: P.n });
      at += n; }
    groups.length = 0; groups.push(...cut);
    console.log(`★받은 것이 한 묶음(${tot}개)인데 고른 파트가 ${parts.length}개입니다 — 대장 차례로 자동으로 갈랐습니다 [FLAT_AUTOSPLIT]`);
    for (const c of cut) console.log(`    ${c.name.padEnd(22)} ${String(c.files.length).padStart(3)}개`);
    console.log('  ★이 뒤에도 길이 상관 검증은 그대로 돕니다 — 어긋나면 멎습니다.');
    // ★[CORR_NAN_SAY] 다만 **1개짜리 조각**은 그 검증이 아무것도 못 본다(n=1 → 상관 미정의). 여기서 미리 말한다.
    const oneCut = cut.filter((c) => c.files.length === 1);
    if (oneCut.length) console.log(`  ★단, ${oneCut.map((c) => c.name.replace('/ (자동)', '')).join(' · ')} 는 문장이 1개라 순서를 못 봅니다 — 그 자리는 귀로 확인해 주세요.`);
  }
}

// 개수가 맞는 파트만 후보로 두고, 길이 상관으로 점수를 매겨 높은 것부터 짝을 짓는다.
const pairs = [];
for (const g of groups) {
  const cands = parts.filter((P) => needOf(P) === g.files.length);
  if (!cands.length) continue;
  g.real = g.files.map(durOf);
  for (const P of cands) pairs.push({ g, P, r: corr(g.real, estOf(P)) });
}
pairs.sort((x, y) => (y.r - x.r) || ((y.g.hint === y.P.n ? 1 : 0) - (x.g.hint === x.P.n ? 1 : 0)));
const usedP = new Set();
/* ★[ONE_CANDIDATE 2026-08-09] 후보 파트가 **하나뿐**이면 상관계수로 거르지 않는다.
   길이 상관은 '여러 후보 중 어느 파트인가'를 가리는 도구다. 후보가 하나면 가릴 것이 없다.
   ★실제로 막혔다: 셔터 신호 2문장(`찍겠습니다.` · `하나, 둘, 셋.`)을 조립하려는데
     "2개짜리 파트가 없습니다"로 멎었다. 파일도 파트도 맞는데.
   ★★막은 것이 무엇인지 — 처음 적었던 설명("예상 길이가 같아 분산이 0 · 상관계수 미정의")은
     **틀렸다.** 실측으로 확정한다(코드 세션 검증):
       estSec: `찍겠습니다.` 5음절 → 1.000s · `하나, 둘, 셋.` 4음절 → 0.800s. 분산은 0 이 아니다.
       그리고 설령 0 이어도 안 막혔다 — r 이 NaN 이면 `NaN < 0.85` 는 **false** 라 그냥 통과한다.
     진짜 이유는 **n=2 라는 것**이다. 점이 둘이면 피어슨 상관은 늘 정확히 ±1 이다.
     즉 이 잣대는 "예상이 더 긴 쪽이 실측에서도 더 긴가"라는 **예/아니오 한 문항**으로 줄어든다.
       기댓값 [1.000, 0.800] 인데 카운트를 벌려 실측이 [약1.0, 2.8] 이 되자 순서가 뒤집혀 r = -1.
       (그 벌림은 의도한 것이었다 — 타입캐스트가 카운트를 붙여 읽어 손으로 갈랐다)
     ★그러니 이 완화의 근거는 '분산 0'이 아니라 **'n 이 작으면 상관은 정보를 거의 안 담는다'** 이다.
     ★[CORR_PERMISSIVE 2026-08-09 · 코워크 실측] 한 가지 더 — 그 한 문항은 **너무 관대하다.**
       기댓값 [1.0, 0.8] 에 실측 [3.0, 0.1](세 배 길고 여덟 배 짧다)도 순서만 맞으면 r=+1 로 통과한다.
       그러니 여기서 완화한다고 **없던 보호가 사라지는 게 아니다** — 잡을 수 있었던 것은 순서 뒤집힘 하나뿐이다.
       뒤집어 말하면, 문장이 두셋뿐인 묶음은 이 검사가 사실상 아무것도 안 봐 준다는 뜻이다:
       조립 뒤 **길이를 사람이 따로 잰다**(ffprobe 가 있는 세션에서). check-corr-claim.mjs 가 이 성질을 붙들어 둔다.
       n=2 는 순서 한 문항, n=3 도 두 문항뿐이다. 후보가 하나면 가릴 것도 없으니 통과시킨다.
   ★순서 검증은 그대로 남는다(아래 '순서 검증 · r' 블록) — 그게 진짜 안전망이고,
     거기서 걸리면 --force 로만 넘어간다. 여기서 느슨해진다고 순서가 안 지켜지는 게 아니다.
   ★후보가 둘 이상이면 종전대로 0.85 를 요구한다 — 그때는 상관계수가 실제로 일을 한다. */
/* ★★[STAGE_ORDER_BY_NAME 2026-09-26 코워크 회신8] sent-lib --stage 로 깐 폴더는 파일 이름에 자리가 적혀 있다(0004_05_entry-A_3.flac).
   이름 차례가 대장 차례와 **한 자리도 안 다르면** 순서는 증명된 것이다 — 그때 길이 상관은 참고로만 찍고 멈추지 않는다.
   ★왜: «신랑 신부, 입장!»을 사장님이 고른 1.4초 판으로 넣자 한 마디가 예상(1.2초)보다 길어(실측 3.4초 · 입장 여섯 자리)
     2_진행_전반 r=0.715 로 멎었다. 순서가 틀린 게 아니라 길이가 예상과 달랐을 뿐이다.
   ★이름이 없거나(타입캐스트 원본) 한 자리라도 다르면 종전대로 r < 0.85 에서 멈춘다. --force 로 넘기지 않는다(파트 전체 안전망이 꺼진다). */
const nameIds = (files) => {
  const out = [];
  for (const f of files) {
    const b = path.basename(f).replace(/_JOINED_/, '').replace(/\.[^.]+$/, '');
    const m = b.match(/^\d{4}_(\d{2,3}_.+)_(\d+)$/); if (!m) return null;
    out.push(m[1] + '#' + m[2]);
  }
  return out;
};
const partIds = (P) => { const o = []; for (const c of clipsOf(P)) for (const s of c.sents) o.push(String(c.no).padStart(2, '0') + '_' + c.file + '#' + s.i); return o; };
const provedByName = (files, P) => { const a = nameIds(files); if (!a) return false; const b = partIds(P); return a.length === b.length && a.every((x, i) => x === b[i]); };
const oneCand = new Map();
for (const x of pairs) oneCand.set(x.g, (oneCand.get(x.g) || 0) + 1);
/* ★★[PAIR_NAME_FIRST_1023 2026-10-23 음성 섹션 «28 · 47 소리가 서로 바뀐 채 라이브에 나가고 있어요»]
   12클립을 한 번에 붙일 때 문장 수가 같은 두 묶음(1_안내 의 47 · 3_진행_후반 의 28 · 각 2문장)이 서로 상대 파트로 짝지어졌다.
   문장이 2개면 길이 상관은 늘 ±1 이라(ONE_CANDIDATE 주석) 근거가 못 되는데, 짝짓기가 이름보다 r 을 먼저 믿었다.
   조립기는 «폴더 이름은 1번인데 내용은 3번입니다(내용을 따릅니다)»라고 알렸지만 멈추지 않았고, 나는 그 줄을 읽고도 넘겼다.
   ① 이름(sent-lib --stage 가 적은 자리)으로 증명된 짝을 먼저 정한다
   ② 이름이 있는데 증명이 안 되는 짝은 맺지 않는다 — 이름이 반대를 말하면 r 이 이기지 못한다
   ③ 이름이 없는 묶음(타입캐스트 원본)은 문장이 PAIR_SMALL_N 개 이하이고 후보가 둘 이상이면 폴더 번호가 맞을 때만 맺는다
   못 맺은 묶음은 아래 «못 정한 묶음»으로 멈춘다 · 검사 scripts/audit/pair-name-first.mjs(merge-guard · 28 · 47 을 함께 깔아 --dry 로 잰다) */
const PAIR_SMALL_N = 3;
for (const g of groups) {
  const hit = pairs.find((x) => x.g === g && !usedP.has(x.P.file) && provedByName(g.files, x.P));
  if (hit) { g.P = hit.P; g.r = hit.r; g.byName = true; usedP.add(hit.P.file); }
}
for (const x of pairs) {
  if (x.g.P || usedP.has(x.P.file)) continue;
  if (nameIds(x.g.files)) continue;   // ② [PAIR_NAME_FIRST_1023] 이름이 있는데 이 파트와 안 맞는다
  const many = oneCand.get(x.g) !== 1;
  if (many && x.g.files.length <= PAIR_SMALL_N && x.g.hint !== x.P.n) continue;   // ③ 짧은 묶음은 상관이 근거가 못 된다
  if (x.r < 0.85 && many) continue;   // [STAGE_ORDER_BY_NAME] 이름으로 증명된 짝은 위 ① 에서 이미 맺었다
  x.g.P = x.P; x.g.r = x.r; usedP.add(x.P.file);
}
/* ★[PART_FORCE_1213 2026-12-13 1-0 판단(12/12) «검사는 그대로 · 조립기가 --part 를 따른다»] --part 로 파트 하나를 주고 받은 묶음이 하나면,
   개수가 그 파트와 맞을 때 그 파트로 정한다 — 길이 · 이름으로 다시 찾지 않는다. 종전엔 --part 가 있어도 위 짝짓기가 먼저 돌아
   이름이 대장과 다른 폴더가 «못 찾음»으로 멈췄고, 아래 «순서 검증»(이름 차례가 다르면 r < 0.85 에서 멈춤)에 닿지 못했다.
   순서는 그대로 아래에서 잰다 — 이름 차례 = 대장 차례면 통과 · 다르면 r < 0.85 에서 «순서가 어긋난» 으로 멈춘다. 검사 scripts/audit/stage-order-name.mjs ② */
if (pick && todo.length === 1 && groups.length === 1 && !groups[0].P && groups[0].files.length === needOf(todo[0])) {
  const g = groups[0]; g.P = todo[0]; g.real = g.real || g.files.map(durOf); g.r = corr(g.real, estOf(todo[0])); g.forced = true; usedP.add(todo[0].file);
}

console.log(`받은 것 ${groups.length}묶음 — 폴더 이름이 아니라 개수와 길이로 파트를 찾습니다`);
const orphan = [];
for (const g of groups) {
  if (!g.P) { orphan.push(g); console.log(`  ${g.name.padEnd(26)} ${String(g.files.length).padStart(3)}개 → ✗ 못 찾음`); continue; }
  // ★파트 번호로 보이는 값일 때만 어긋남을 말한다. `typecast_export_2026-08-02` 의 2026을 두고
  //   "이름은 2026인데" 라고 하면 아무 잘못 없는 폴더에 경고를 붙이는 셈이다.
  const claims = !isNaN(g.hint) && g.hint >= 1 && g.hint <= parts.length;
  const mis = (claims && g.hint !== g.P.n) ? ` · 폴더 이름은 ${g.hint}번인데 내용은 ${g.P.n}번입니다(내용을 따릅니다)` : '';
  console.log(`  ${g.name.padEnd(26)} ${String(g.files.length).padStart(3)}개 → ${g.P.file}  r=${Number.isFinite(g.r) ? g.r.toFixed(3) : '못 잼(문장 ' + g.files.length + '개)'}${g.byName ? ' · 이름으로 증명' : ''}${mis}`);
}
if (orphan.length) {
  console.error(`\n✗ 어느 파트인지 못 정한 묶음이 ${orphan.length}개 있습니다.`);
  for (const g of orphan) {
    const taken = parts.filter((P) => needOf(P) === g.files.length && usedP.has(P.file));
    if (taken.length) console.error(`  ${g.name} — ${taken[0].file} 과 개수가 같은데 그 파트는 다른 묶음이 이미 가져갔습니다. zip과 압축 푼 폴더가 같이 들어 있지 않은지 보세요.`);
    else console.error(`  ${g.name} — ${g.files.length}개짜리 파트가 없습니다.`);
  }
  console.error(`  파트별 필요 개수 — ${parts.map((P) => `${P.file} ${needOf(P)}개`).join(' · ')}`);
  console.error(`  개수가 다르면 '문장별 분리'가 아니라 '전체 통합'으로 받았거나, 두 파트가 한 폴더에 섞인 것입니다.`);
  /* [SPLIT_JOIN 2026-08-09] 세 번째 원인이 있다 — 타입캐스트가 한 문장을 쉼표에서 끊어 두 파일로 준다.
     `신랑 신부, 입장!` 이 그렇다(입장 6클립을 받으면 23개가 아니라 29개가 온다). 실제로 두 번 당했다. */
  console.error(`  ★개수가 **조금 더 많다면** 타입캐스트가 한 문장을 쉼표에서 쪼갠 것입니다(예: '신랑 신부, 입장!' → 2개).`);
  console.error(`    node scripts/join-split-sentences.mjs --in <그 폴더>   ← 이걸 먼저 돌리고 그 결과 폴더를 주세요.`);
  if (!SEL) console.error(`  ★한 대목만 다시 더빙한 것이라면 --clip 을 주세요 (예: --clip entry-). 그러면 그 대목의 문장 개수로 맞춥니다.`);
  process.exit(1);
}

// ── 조립할 파트만 추린다
const work = [];      // { P, clips, files, real }
let missing = 0;
for (const P of todo) {
  const g = groups.find((x) => x.P && x.P.file === P.file);
  if (!g) { console.log(`  ${P.file.padEnd(18)} 아직 안 받았습니다 — 건너뜁니다`); missing++; continue; }
  work.push({ P, clips: clipsOf(P), build: buildOf(P), files: g.files, real: g.real });
}
if (!work.length) { console.error('\n✗ 조립할 파트가 하나도 없습니다.'); process.exit(1); }
if (missing) console.log(`  (${missing}개 파트는 나중에 다시 돌리면 그때 붙습니다)`);

// ── 순서 검증: 실측 길이 vs 대본 예상 길이 · ★파트별로 따로 본다
//    전체를 한 번에 보면 한 파트가 통째로 밀려도 나머지가 상관을 떠받쳐 통과할 수 있다.
//    ★판별에서 이미 r을 봤는데 여기서 또 본다 — 판별은 '어느 파트인가'를, 이건 '순서가 맞나'를 묻는다.
//      후보가 하나뿐이라 사실상 무사통과한 묶음도 여기서 다시 걸린다.
/* ★★[CORR_NAN_SAY 2026-08-16 · 코드 적대검증] 못 본 것을 「봤다」고 적지 않는다.
   코워크 요청("[FLAT_AUTOSPLIT] 이것도 깨 봐 달라")으로 실제 조립기를 149번 돌려 재 봤다.
   ─ 가른 자리(경계)는 잘 지킨다: 파트 경계가 한 칸만 밀려도 r 이 0.40 · -0.20 으로 무너져 멎었다.
     같은 파트 안에서 4문장 클립 둘을 뒤바꿔도 0.579 로 멎었다. **자동으로 가르는 것 자체는 안전하다.**
   ─ 구멍은 가르는 데 있지 않고 **문장이 1개뿐인 파트**에 있다. n=1 이면 corr 이 0/0 → NaN 이고
     `NaN < 0.85` 는 **false** 라 조용히 통과한다. 잡음을 아무리 키워도 그대로 통과한다(모형 무관·산수).
     실측: 6_예식뒤 의 1문장 클립 8개(54·68~74)는 서로 **아무거나 바꿔치기해도** 안 멎는다.
     ★그런데 화면에는 `순서 검증 · 6_예식뒤.txt r = NaN` 이라고 **검증한 것처럼** 한 줄이 찍혔다.
     ★이건 이 파일이 이미 이름 붙여 둔 병이다 — [NAN_NOT_ZERO] "NaN 은 던지지 않고 비교를 조용히
       무력화한다". 길이를 읽는 자리에서는 막았는데, **재고 판정하는 자리**에는 남아 있었다.
   ─ 그래서 여기서 하는 일은 «막는 것»이 아니라 «말하는 것»이다. 1문장 파트를 세우는 것은
     정당한 작업이고(74_fx-clap 한 자리만 다시 받는 일은 실제로 있었다), 멎게 하면 그 길이 막힌다.
     대신 **검사하지 않았다고 적는다.** 그래야 사람이 그 자리만 귀로 확인한다.
   ─ n=2·3 도 이 파일이 스스로 적어 둔 대로([CORR_PERMISSIVE]) 「예/아니오 한두 문항」뿐이다.
     실측에서도 2문장 자리에 다른 클립 5개가, 3문장 자리에 2개가 그대로 통과했다. 약하다고 적는다.
   ★문턱(0.85)은 건드리지 않는다 — 초록으로 만들려는 손질이 아니다. */
let bad = false; const blind = [];
for (const w of work) {
  const flat = [];
  for (const c of w.clips) for (const s of c.sents) flat.push({ c, s });
  const real = w.real || (w.real = w.files.map(dur));
  const est = flat.map((x) => estSec(x.s.text));
  const r = corr(real, est);
  if (!Number.isFinite(r)) {
    blind.push(`${w.P.file} (문장 ${flat.length}개)`);
    console.log(`순서 검증 · ${w.P.file.padEnd(18)} ★못 봤습니다 — 문장이 ${flat.length}개뿐이라 순서를 잴 수 없습니다`);
    console.log(`    이 파트는 «개수만» 맞은 것입니다. 다른 클립이 들어와도 여기서는 안 걸립니다 — 귀로 한 번 들어 주세요.`);
    continue;
  }
  const weak = flat.length <= 3 ? `   (문장 ${flat.length}개 · 이 잣대는 순서 한두 문항만 봅니다)` : '';
  if (r < 0.85 && provedByName(w.files, w.P)) {   // [STAGE_ORDER_BY_NAME] 이름 차례 = 대장 차례 → 순서는 증명됐다 · 길이 상관은 참고
    console.log(`순서 검증 · ${w.P.file.padEnd(18)} ✓ 이름 차례 = 대장 차례(${flat.length}자리 전부) · 길이 상관 r = ${r.toFixed(3)} 은 참고`);
    continue;
  }
  console.log(`순서 검증 · ${w.P.file.padEnd(18)} r = ${r.toFixed(3)}${r < 0.85 ? '   ✗' : weak}`);
  if (r < 0.85) {
    bad = true;
    const worst = flat.map((x, i) => ({ i, d: Math.abs(real[i] - est[i]), t: x.s.text, no: x.c.no }))
      .sort((a, b) => b.d - a.d).slice(0, 5);
    for (const b of worst) console.error(`    ${String(b.i + 1).padStart(3)}번째: 실측 ${real[b.i].toFixed(1)}초 / 예상 ${est[b.i].toFixed(1)}초 — [${b.no}] "${b.t.slice(0, 28)}…"`);
  }
}
if (bad) {
  console.error(`\n✗ 순서가 어긋난 것으로 보입니다 (r < 0.85). 파일 정렬을 확인하고 다시 돌리세요. 무시하려면 --force`);
  if (!process.argv.includes('--force')) process.exit(1);
}

// ── ★★★[SENT_PATCH] 새로 받은 문장 wav를 자리에 배정한다
//   개수 규칙은 셋뿐이다. 애매한 네 번째 경우를 허용하지 않는다 —
//     1개  → 매칭된 자리 **전부**에 같은 파일 (같은 문장이 여러 클립에 나올 때. 입장 6곳이 이 경우다)
//     자리 수와 같음 → 위에 찍어 준 순서대로 하나씩
//     그 외 → 멈춘다. 조용히 앞에서부터 붙이면 어느 자리가 안 바뀌었는지 아무도 모른다.
const patchMap = new Map();
if (PATCH) {
  if (!fs.existsSync(PATCH)) { console.error(`✗ --patch 폴더가 없습니다: ${PATCH}`); process.exit(1); }
  const pf = fs.statSync(PATCH).isDirectory() ? sortIn(collect(PATCH)) : [PATCH];
  if (!pf.length) { console.error(`✗ ${PATCH} 안에서 음원을 못 찾았습니다.`); process.exit(1); }
  if (pf.length === 1) for (const x of SP) patchMap.set(`${x.clip.file}#${x.i}`, pf[0]);
  else if (pf.length === SP.length) SP.forEach((x, i) => patchMap.set(`${x.clip.file}#${x.i}`, pf[i]));
  else {
    console.error(`✗ --patch 안 음원이 ${pf.length}개인데 바꿀 자리는 ${SP.length}곳입니다.`);
    console.error(`  1개(모든 자리에 같은 소리)이거나 ${SP.length}개(자리 순서대로)여야 합니다.`);
    process.exit(1);
  }
  console.log(`\n★갈아 끼울 소리 ${pf.length}개 → ${SP.length}자리`);
  for (const x of SP) console.log(`  ${x.clip.no}_${x.clip.file} ${x.i + 1}번째 ← ${path.basename(patchMap.get(`${x.clip.file}#${x.i}`))}`);
}

// ── 조립
const TMP = fs.mkdtempSync('/tmp/narr-');
const sil = (sec) => {
  const f = path.join(TMP, `sil_${sec.toFixed(2)}.wav`);
  if (!fs.existsSync(f)) execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi',
    '-i', `anullsrc=r=48000:cl=mono`, '-t', String(sec), '-c:a', 'pcm_s24le', f]);
  return f;
};
// ── ★★[TRIM_VENDOR_EDGE 2026-08-03] 원본 가장자리 무음을 깎는다
//   타입캐스트는 클립마다 앞 0.19~0.40초 · 뒤 0.20~0.36초 무음을 얹어서 준다.
//   그 위에 우리 여백을 그대로 더하면 설계 2.6초 자리가 3.2~3.4초로 들린다(혼주 편지 실측 ·
//   무음이 전체의 30%였다). 사용자 실청 지적 "문장이 바뀌는 곳에서 턴이 너무 길어"의 절반이 이것이다.
//   여기서 가장자리를 없애야 **manifest에 적은 초가 곧 귀에 들리는 초**가 된다.
//   말끝·숨소리를 자르지 않도록 -50dB로 재고 양쪽에 0.05초는 남긴다. 재는 자와 자르는 자가 같다.
const EDGE_KEEP = 0.05;   // 남겨 두는 여유 — 자음 끝이 뭉개지지 않게
const EDGE_MAX = 1.20;    // 이보다 길면 사고(빈 파일·통무음)로 보고 손대지 않는다

// ★★[EOF_TOL 2026-08-03] 끝을 재는 임계. 0.03으로 두면 mp3에서 뒤 무음을 통째로 놓친다 —
//   mp3는 컨테이너에 적힌 duration과 실제 디코드 길이가 ~0.04초 어긋나기 때문에
//   `마지막 silence_end >= dur - 0.03`이 영영 거짓이 되고, 있는 무음이 0으로 읽힌다.
//   **끝을 재는 임계가 파일 형식보다 빡빡하면, 있는 무음도 0으로 읽힌다.**
const EOF_TOL = 0.10;

// ★★[SENT_CAP 2026-08-03] 클립 **안쪽** 쉼의 상한.
//   가장자리(TRIM_VENDOR_EDGE)만 깎아서는 혼주 편지가 한 초도 줄지 않는다. 편지는 문단 10개로
//   받아서 문장 사이 여백을 우리가 넣지 않기 때문이다 — 거기서 들리는 쉼은 전부 타입캐스트가
//   문장 사이에 넣어 둔 자연 쉼이고, 그건 manifest에 없는 무음이라 GAP을 아무리 줄여도 남는다.
//   그래서 안쪽 무음이 상한을 넘으면 **넘은 만큼만** 도려낸다.
//   상한은 manifest의 `gap.sent`를 그대로 읽는다 — 문장 사이 여백을 바꾸는 날 이 상한도 따라오도록.
//   (지우지 않고 상한까지만 줄인다. 쉼을 없애면 문장이 서로 달라붙는다.)
/* ★★[PACE_D 2026-10-10] 안쪽 쉼 상한을 «문장 사이»에서 떼어 냈다 — gap.inner(0.45)를 읽는다.
   문장 사이를 1.25초로 넓히자(사장님 견본 D) 이 상한도 1.25 로 따라 올라가 «신랑 신부, 입장!» 안의 쉼표 쉼이
   0.45 → 1.4초로 늘었다(사장님이 «너무 느리다»고 한 그 자리). 쉼표 쉼은 그대로 두고 문장 사이만 넓힌다. */
const SENT_CAP = Math.max(0.20, Number(man.gap?.inner) || 0.45);

// ★★★[GAP_NET 2026-08-04 · 같은 날 기본 꺼짐으로 되돌림] 문장 사이 여백에서 **남이 넣어 둔 여백**을 뺀다.
//   왜 — 2026-08-04 사용자 판정: *"편지 여백이 자연스러우니깐 참조해서 진행"*. 편지가 기준자가 됐다.
//   그래서 편지와 나레이션을 같은 자로 실측했더니(scripts/audit/gap-profile.mjs) 딱 한 자리가 어긋났다.
//
//     편지 문장 사이 0.43~0.45  ←  문단 wav **안쪽**이라 SENT_CAP 0.45가 상한으로 걸린다
//     나레이션 문장 사이 0.52~0.55  ←  문장 wav **사이**라 상한이 안 걸리고, 내가 넣은 0.45에
//                                    TRIM_VENDOR_EDGE가 남긴 EDGE_KEEP 0.05가 양쪽에서 더해진다
//
//   같은 「문장 사이」인데 한쪽만 0.10초 길었다. 사용자가 자연스럽다고 한 쪽은 0.45다.
//   ★내가 넣은 여백에 남이 넣어 둔 여백이 더해진다 — 그러니 남은 몫을 빼고 넣어야
//     manifest에 적은 초가 곧 귀에 들리는 초가 된다(TRIM_VENDOR_EDGE 주석의 약속을 여기서 지킨다).
//
//   ★차감 대상은 「문장 사이」뿐이다. SENT_CAP을 넘는 경계(0.70 문단 · 1.00 큰 전환)는 손대지 않는다 —
//     그 자리는 편지에서 이미 0.79/0.80 · 1.09/1.10으로 들렸고 사용자가 자연스럽다고 한 값이다.
//     판별 기준을 SENT_CAP으로 두는 이유도 같다. 문장 사이의 상한과 문장 사이의 판별이 같은 자여야
//     gap.sent를 바꾸는 날 둘이 같이 움직인다.
//   ★클립 앞(head)·뒤(tail)도 대상이 아니다. 편지의 앞 0.23 · 뒤 0.49가 이미 이 값들에서 나왔다.
//
// ★★★그런데 사용자 실청 판정이 뒤집었다 (2026-08-04 · 같은 날):
//     "너무 여백이없는데"
//   측정은 맞았는데 결론이 틀렸다. **편지가 자연스러웠다는 판정은 「문장 사이가 0.45」라는 뜻이 아니었다.**
//   편지는 한 사람이 이어서 읽는 낭독이라 문장이 붙어도 흐름이 끊기지 않는다. 나레이션은 사회자가
//   하객에게 주는 **독립된 지시**라 문장마다 받아들일 틈이 필요하다. 소리의 성격이 다르면 같은 초가
//   다른 길이로 들린다.
//   ★기준자를 옮겨 적을 때는 **어느 자리를 기준으로 삼았는지**까지 물어야 한다.
//     편지에서 귀에 띄는 여백은 문장 사이(0.45)가 아니라 문단 경계(0.79~1.10)였다.
//   그래서 GAP_NET은 **기본 꺼짐**으로 둔다. 발견 자체(같은 이름의 여백이 소스 형태에 따라
//   두 값으로 들린다)는 사실이므로 지우지 않고 남기되, 켜는 것은 --gap-net 을 준 사람의 결정이다.
//
// --gap-add <초> : 문장 사이에 더한다(문단·큰 전환은 제외). 사용자 실청으로 값을 고르기 위한 손잡이.
const GAP_NET_ON = process.argv.includes('--gap-net');
const GAP_ADD = Number(arg('--gap-add', '0')) || 0;
const GAP_NET = (sec) => {
  const v = +Number(sec).toFixed(3);
  if (v > SENT_CAP + 0.02) return v;                       // 문단 0.70 · 큰 전환 1.00은 손대지 않는다
  const net = GAP_NET_ON ? Math.max(0, v - EDGE_KEEP * 2) : v;
  return +(net + GAP_ADD).toFixed(3);
};
const trimStat = { n: 0, sec: 0, inner: 0, net: 0 };

const silSegs = (f, d) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'silencedetect=n=-50dB:d=0.05', '-f', 'null', '-'],
    { encoding: 'utf8' });
  // ★silencedetect는 info 레벨로 나온다 — `-v error`를 붙이면 한 줄도 안 나오고 '무음 0곳'이 된다
  const seg = []; let cur = null;
  for (const m of (r.stderr || '').matchAll(/silence_(start|end): ([-\d.]+)/g)) {
    if (m[1] === 'start') cur = parseFloat(m[2]);
    else if (cur !== null) { seg.push([cur, parseFloat(m[2])]); cur = null; }
  }
  if (cur !== null) seg.push([cur, d]);
  return seg;
};

// 남길 구간 목록을 돌려준다 — 가장자리는 깎고, 안쪽 긴 쉼은 SENT_CAP까지 줄인다.
const keepOf = (f) => {
  const d = durOf(f);
  const seg = silSegs(f, d);
  const head = (seg.length && seg[0][0] <= 0.03) ? seg[0][1] : 0;
  const tail = (seg.length && seg[seg.length - 1][1] >= d - EOF_TOL) ? d - seg[seg.length - 1][0] : 0;
  let c0 = Math.min(Math.max(head - EDGE_KEEP, 0), EDGE_MAX);
  let c1 = Math.min(Math.max(tail - EDGE_KEEP, 0), EDGE_MAX);
  if (d - c0 - c1 < 0.30) { c0 = 0; c1 = 0; }   // 거의 통째로 무음인 파일은 건드리지 않는다
  const a = c0, b = d - c1;

  /* ★[JOINED_MARK 2026-08-09] 이어 붙인 파일(join-split-sentences)은 안쪽을 안 깎는다.
     SENT_CAP 은 벤더가 멋대로 넣은 긴 쉼을 잡으려고 둔 상한인데, 이어 붙인 자리의 쉼은
     사람이 **일부러 설계한 박자**다. 0.7초로 이어 붙인 것이 0.466초로 깎여 나갔고
     사용자가 "아직도 너무 빠르다"고 했다. 상한을 전역으로 올리면 다른 클립의 벤더 쉼까지
     같이 풀려 '턴이 길다'로 되돌아가므로, **이 파일만** 예외로 둔다. */
  const _joined = /JOINED_/.test(path.basename(f));
  // 안쪽 무음은 가운데를 도려낸다 — 양끝 절반씩은 남겨 말끝과 들숨을 살린다
  const cut = [];
  const _kb = path.basename(f).replace(/_JOINED_/, '').replace(/\.[^.]+$/, '').match(/^\d{4}_(\d{2,3}_.+)_(\d+)$/), _kq = _kb ? KEEP_Q.filter((q) => q.k === _kb[1] + '#' + _kb[2]).map((q) => q.t) : [];   // [LAYER_PLAN_1108 · 5층] KEEP_Q
  for (const [s0, e0] of (_joined ? [] : seg)) {
    if (_kq.some((t) => t >= s0 - 0.01 && t <= e0 + 0.01)) continue;
    const s1 = Math.max(s0, a), e1 = Math.min(e0, b);
    if (e1 - s1 <= SENT_CAP + 0.02) continue;
    cut.push([s1 + SENT_CAP / 2, e1 - SENT_CAP / 2]);
    trimStat.inner += (e1 - s1) - SENT_CAP;
  }
  const keep = []; let p = a;
  for (const [cs, ce] of cut) { if (cs > p) keep.push([p, cs]); p = Math.max(p, ce); }
  if (b > p) keep.push([p, b]);
  return keep.length ? keep : [[a, b]];
};

// 남길 구간이 여럿이면 asplit→atrim→concat으로 이어 붙인다.
//   ★같은 입력 패드([0:a])를 두 번 쓸 수는 없다 — 반드시 asplit으로 갈라야 한다.
const trimArgs = (keep, d) => {
  const kept = keep.reduce((x, [s0, e0]) => x + (e0 - s0), 0);
  if (keep.length === 1 && Math.abs(kept - d) < 0.005) return [];
  if (keep.length === 1)
    return ['-af', `atrim=start=${keep[0][0].toFixed(3)}:end=${keep[0][1].toFixed(3)},asetpts=N/SR/TB`];
  const n = keep.length;
  const fc = `[0:a]asplit=${n}${keep.map((_, i) => `[s${i}]`).join('')};`
    + keep.map(([s0, e0], i) => `[s${i}]atrim=start=${s0.toFixed(3)}:end=${e0.toFixed(3)},asetpts=N/SR/TB[k${i}]`).join(';')
    + `;${keep.map((_, i) => `[k${i}]`).join('')}concat=n=${n}:v=0:a=1[o]`;
  return ['-filter_complex', fc, '-map', '[o]'];
};

const norm = (f) => {                       // 48k/24bit mono로 통일해 concat 안전하게 + 무음 정리
  const o = path.join(TMP, 'n' + path.basename(f).replace(/\W/g, '_') + '.wav');
  const d = durOf(f);
  const keep = keepOf(f);
  const kept = keep.reduce((x, [s0, e0]) => x + (e0 - s0), 0);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', f, ...trimArgs(keep, d),
    '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s24le', o]);
  trimStat.n++; trimStat.sec += d - kept;
  return o;
};

let made = 0;
function _postAf(key, spans) { const v = spans.map(([a, b], i) => [a, b, SENT_POST[key + '#' + i]]).filter((x) => x[2]); return v.length ? v.map(([a, b, g]) => `volume=${g}dB:enable='between(t,${a.toFixed(4)},${b.toFixed(4)})',`).join('') + 'alimiter=limit=0.8414:level=disabled:attack=3:release=40,' : ''; }   // [TRIM_TUNE_1116]
const _recWritten = [];   // [RECORDED_TRUTH] 이번 실행이 실제로 만든 클립 — 아래에서 _recorded.json 에 반영
const outDirs = new Set();
for (const w of work) {
  let k = 0;
  console.log(`\n${w.P.file} → ${w.P.dir || 'assets/audio/narration'}/`);
  for (const c of w.clips) {
    // ★자리 인덱스를 먼저 확정하고 통째로 넘긴다 — 예전엔 `w.files[k++]`로 세면서 읽었다.
    //   그러면 「이 클립은 안 만든다」로 건너뛰는 날 k가 안 늘어 그 뒤 전부가 밀린다.
    //   세는 일과 읽는 일을 갈라 두면 건너뛰어도 자리가 흔들리지 않는다. (SENT_PATCH)
    const at = k; k += c.sents.length;
    if (!w.build.includes(c)) continue;
    // 문장 wav를 먼저 다 만든다 — 사이 여백은 「앞 문장 after + 뒤 문장 before」가 한 자리이므로
    //   따로따로 넣으면 GAP_NET이 한 자리를 두 번 깎는다. 합쳐 놓고 한 번만 판단한다.
    const norms = c.sents.map((s, si) => norm(patchMap.get(`${c.file}#${si}`) || w.files[at + si]));
    const headSec = +(c.head + (c.sents[0]?.before || 0)).toFixed(3);          // 클립 가장자리 — 차감 없음
    const tailSec = +(c.tail + (c.sents[c.sents.length - 1]?.after || 0)).toFixed(3);
    const seq = [sil(headSec)];
    const _spans = [];   // [TRIM_TUNE_1116] 문장 구간(뒤 맞춤)
    let _t = headSec;   // [LAYER_PLAN_1108] 조립 시간선 — 문장 · 자리의 위치를 SEAT_LOG 에 남긴다(loudnorm 은 시간을 옮기지 않는다)
    for (let i = 0; i < norms.length; i++) {
      seq.push(norms[i]);
      const _d = (SEAT_LOG || Object.keys(SENT_POST).length) ? dur(norms[i]) : 0; _spans.push([_t, _t + _d]); if (SEAT_LOG) fs.appendFileSync(SEAT_LOG, JSON.stringify({ key: `${c.no}_${c.file}`, s: i, a: +_t.toFixed(4), b: +(_t + _d).toFixed(4) }) + '\n'); _t += _d;
      if (i + 1 >= norms.length) continue;
      const raw = c.sents[i].after + c.sents[i + 1].before;
      let g = Math.max(0, GAP_NET(raw) + (GAP_ADJ[`${c.no}_${c.file}#${i}`] || 0));   // [LAYER_PLAN_1108] GAP_ADJ
      const _st = SEAT_T[`${c.no}_${c.file}#${i + 1}`];
      if (_st != null && !Number.isNaN(_st)) { const ea = _edge(norms[i]), eb = _edge(norms[i + 1]); g = Math.max(0, +(_st - ea.tail - eb.head).toFixed(4)); }   // [LAYER_PLAN_1108] SEAT_T — 들리는 무음 = 목표
      trimStat.net += raw - g;
      if (SEAT_LOG) fs.appendFileSync(SEAT_LOG, JSON.stringify({ key: `${c.no}_${c.file}`, seat: i + 1, t0: +_t.toFixed(4), t1: +(_t + g).toFixed(4), target: _st ?? null }) + '\n');
      if (g > 0) { seq.push(sil(g)); _t += g; }
    }
    seq.push(sil(tailSec));

    const tag = `${w.P.n}_${c.no}`;
    const lst = path.join(TMP, `l${tag}.txt`);
    fs.writeFileSync(lst, seq.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
    const joined = path.join(TMP, `j${tag}.wav`);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', joined]);

    const total = dur(joined);
    const outDir = dirOf(c);
    fs.mkdirSync(outDir, { recursive: true });
    outDirs.add(outDir);
    const dst = path.join(outDir, `${c.no}_${c.file}.mp3`);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', joined,
      '-af', `loudnorm=I=-16:TP=-1.5:LRA=11,${LOUD_ADJ[`${c.no}_${c.file}`] ? `volume=${LOUD_ADJ[`${c.no}_${c.file}`]}dB,alimiter=limit=0.8414:level=disabled:attack=3:release=40,` : ''}${_postAf(`${c.no}_${c.file}`, _spans)}afade=t=in:st=0:d=0.015,afade=t=out:st=${Math.max(0, total - 0.04).toFixed(3)}:d=0.04`,   // [LAYER_PLAN_1108] LOUD_ADJ
      '-ar', '48000', '-b:a', '192k', dst]);
    made++;
    _recWritten.push({ dir: outDir, key: `${c.no}_${c.file}`, text: c.sents.map((s) => s.text).join(' ') });
    const pn = c.sents.filter((s, si) => patchMap.has(`${c.file}#${si}`)).length;
    console.log(`  ${c.no}_${c.file}.mp3  ${total.toFixed(1)}초  (문장 ${c.sents.length}${pn ? ` · 갈아 낀 자리 ${pn}` : ''})`);

    // parents.html은 번호 없는 경로를 부른다 — 사본을 둔다 (★PARENTS_DUAL_PATH)
    if (c.file === 'parents-letter') {
      const alt = path.join(path.dirname(outDir), 'parents-letter.mp3');
      fs.copyFileSync(dst, alt);
      console.log(`  ↳ 사본 ${path.relative(root, alt)}  (parents.html 전용 경로)`);
    }
  }
}

/* ★★[RECORDED_TRUTH 2026-08-09 배선] mp3 를 만든 그 자리에서 _recorded.json 을 갱신한다.
   이 파일의 원칙은 「mp3 를 만드는 순간에만 갱신」이다 — 처음엔 커밋본 manifest 에서 한 번
   떠 놓기만 했고 갱신 배선이 없었다. 그대로면 다음 재더빙 때 mp3 는 새말인데 _recorded 는
   옛말이라, 검사가 이번엔 반대 방향으로 거짓말을 한다(멀쩡한 클립을 재더빙 대기로).
   ★디렉터리마다 제 _recorded.json 을 가진다 — 나레이션과 배역(cast)이 폴더가 다르다.
   ★이번에 만든 클립만 덮는다. 다른 클립의 기록은 그대로다(부분 재더빙이 흔한 흐름이다). */
if (_recWritten.length) {
  const byDir = new Map();
  for (const w of _recWritten) { if (!byDir.has(w.dir)) byDir.set(w.dir, []); byDir.get(w.dir).push(w); }
  for (const [dir, ws] of byDir) {
    const f = path.join(dir, '_recorded.json');
    let j = { _왜: '실제로 녹음된 글. manifest.json 은 「녹음하기로 한 글」이라 문안을 고치면 같이 바뀐다 — 그래서 둘을 대조하면 늘 같고, 소리만 옛말인 상태를 아무도 못 본다. 이 파일은 assemble-narration.mjs 가 mp3 를 만들 때만 갱신한다.', clips: {} };
    try { if (fs.existsSync(f)) j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* 깨진 파일이면 새로 시작 — 아래에서 통째로 다시 쓴다 */ }
    if (!j.clips) j.clips = {};
    /* ★★[VOICE_CHANGED 2026-09-13] «누가 읽었는지»를 여기서 박는다.
       종전엔 대사만 적어, 성우만 바꾸고 글은 그대로인 클립이 다시받기 목록에 안 나왔다
       (실측 49클립이 그 구멍 안에 있었다 — 파일 어디에도 안 뜨고 옛 목소리로 예식에 나간다).
       ★읽는 쪽은 문자열도 객체도 받는다(typeof v === 'string' ? v : v.text) — 옛 기록은 그대로 산다. */
    for (const w of ws) {
      const cl = man.clips.find((c) => String(c.no).padStart(2, '0') + '_' + c.file === w.key);
      const v = cl && ((man.voice || {})[String(cl.role).split('|')[0]]);
      j.clips[w.key] = v ? { text: w.text, voice: v, ...(LAYER != null ? { layer: LAYER } : {}) } : w.text;   // [LAYER_PLAN_1108] 몇 층으로 만든 소리인지
    }
    /* ★[WHEN_KEEP_MARKS 2026-10-09] 옛 «_언제» 의 [표식]은 이어 붙인다 — merge-guard 가 이 줄의 표식(NAR_1007 등)을 chk 한다.
       덮어쓰면 녹음 하나 받을 때마다 가드가 «역전 의심»으로 붉는다(2026-10-09 #1160 에서 실제로 붉었다). */
    j._언제 = keepWhen(j._언제, `${new Date().toISOString().slice(0, 10)} · assemble-narration 이 ${ws.length}클립 갱신`);
    const sorted = {};
    for (const k of Object.keys(j.clips).sort()) sorted[k] = j.clips[k];
    j.clips = sorted;
    fs.writeFileSync(f, JSON.stringify(j, null, 1) + '\n');
    console.log(`  ↳ ${path.relative(root, f)} 갱신 (${ws.length}클립) — 검사가 이제 이 소리를 안다`);
  }
}

/* ★[SAMPLE_CUT 2026-09-26 코워크 최종판 4장] 대표 한 줄 멈춤 자리 — mp3 를 새로 만들었으면 부모 클립의 «둘째 문장 끝»을 무음에서 찾아
   _recorded.json 에 적는다(cut2Ms · 손으로 고치지 않는다). 검사에 걸린 클립은 멈춤 자리를 지운다 — 빌더가 그 줄을 글로 흘린다. */
if (_recWritten.some((w) => /narration$/.test(w.dir))) {
  const sc = spawnSync('node', [path.join(root, 'scripts/sample-cut.mjs'), '--write'], { encoding: 'utf8' });
  if (sc.error || sc.status !== 0) console.log('  ★대표 한 줄 멈춤 자리를 못 적었다 — node scripts/sample-cut.mjs --write 를 따로 돌릴 것');
  else console.log(String(sc.stdout || '').trim().split('\n').map((l) => '  ' + l).join('\n'));
}

fs.rmSync(TMP, { recursive: true, force: true });
fs.rmSync(TMPZ, { recursive: true, force: true });
console.log(`\n✓ ${made}클립 → ${[...outDirs].map((d) => path.relative(root, d) + '/').join(' · ')}`);
if (trimStat.n) console.log(`  원본 무음 정리 ${trimStat.sec.toFixed(1)}초 (${trimStat.n}개 · 평균 ${(trimStat.sec / trimStat.n).toFixed(2)}초)`
  + ` — 가장자리 ${(trimStat.sec - trimStat.inner).toFixed(1)}초 TRIM_VENDOR_EDGE · 안쪽 ${trimStat.inner.toFixed(1)}초 SENT_CAP(${SENT_CAP}초 상한)`);
if (Math.abs(trimStat.net) > 0.05) console.log(`  문장 사이 여백 조정 ${(-trimStat.net).toFixed(1)}초`
  + `${GAP_NET_ON ? ' · GAP_NET 켜짐(양옆 wav가 가진 ' + EDGE_KEEP + '초씩 차감)' : ''}`
  + `${GAP_ADD ? ' · --gap-add ' + GAP_ADD + '초' : ''}`
  + ` — 귀에 들리는 문장 사이 ≈ ${(SENT_CAP + EDGE_KEEP * 2 + GAP_ADD - (GAP_NET_ON ? EDGE_KEEP * 2 : 0)).toFixed(2)}초`);
if ([...outDirs].some((d) => /cast$/.test(d)))
  console.log(`  ★assets/audio/cast/ 는 미리듣기 전용입니다. 당일 콘솔은 이 클립을 재생하지 않습니다.`);
/* ★[CORR_NAN_SAY] 「못 본 자리」는 맨 끝에 한 번 더 적는다 — 조립은 몇 분이 걸리고,
   그 사이 위쪽 줄은 스크롤 밖으로 밀린다. 사람이 실제로 읽는 자리는 마지막 화면이다. */
if (blind.length) {
  console.log(`  ★순서를 못 본 파트 ${blind.length}개 — ${blind.join(' · ')}`);
  console.log(`    문장이 하나뿐이면 순서라는 것이 없어 이 검사가 아무것도 못 봅니다(개수만 맞은 것).`);
  console.log(`    다른 클립이 잘못 들어와도 안 걸립니다 — 이 자리들은 **귀로** 확인해 주세요.`);
}
console.log(`  마지막으로 식장 스피커로 실청하세요. 헤드폰에서 괜찮아도 홀 울림에서 BGM에 묻힐 수 있습니다.`);
