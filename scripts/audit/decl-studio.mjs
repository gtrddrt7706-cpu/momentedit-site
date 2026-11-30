// ★★[DECLARE_STUDIO_1129 2026-11-29 대표님 «선택으로 하자 · 나레이션으로 할 수도 있게»] 성혼 선언 «읽어 주실 분»에 «모먼트 에디트(나레이션)» 선택지
//   스위치 = assets/ritual-open.js DECL_STUDIO(사본 admin.html DECL_STUDIO_MIRROR) — 성우 최종 뒤 «지금 vs 바뀐 뒤»를 대표님이 승인하시면 켠다.
//   A(브라우저 없이 · 늘 돈다)
//     A1 끈 상태 — 스위치가 꺼져 있다 · 저장값에 studio(declTitle · declLine · declScene)가 있어도 엔진 큐 · 준비 목록 · 읽는 분 · 호칭 칩 · 관리 화면이 그 값 없을 때와 한 글자도 같다
//     A2 켠 상태(사본에서 스위치만 켬) — 칩 줄 끝 «모먼트 에디트(나레이션)» · 흐름 = 여는 말 → 선언문(소리 자리 비움) → 57 박수 · «자리로» 줄 없음 · 준비 목록 «부탁드리기» 대신 두 분 한 줄(7일 전)
//         글 = A안(한 문장) · 장면이 차면 B안 · 스튜디오 이름은 맨 끝 서명 한 번(문장 주어로 선언하지 않는다) · 코스가 studio 를 고르지 않는다 · «첫 덕담도 이어서»를 묻지 않는다
//     A3 사본 — admin.html 스위치 · 할 일 표가 원천과 같다
//     A4 녹음 입력 글([DECL_REC_SUNGHON_1129] 부서 결정 11/29) — 녹음용 글(cue.rec · 관리 화면 «4일 전 녹음»)만 «성혼» → «성:혼» · 화면 글(cue.text) · 미리 보기 · 대본 · 원천 화면 글 자리에는 «성:혼»이 없다 · 관리 화면 녹음 글 사본이 원천과 같다
//   B(브라우저가 있을 때 · 390 · 1280 · 스위치를 켠 사본을 띄운다) — 칩 · 칸 · «예식 7일 전까지» · 미리 보기 A → B · 흐름 «시작할 때 → … → 끝나면»
//   --base <git 커밋> — 끈 상태를 그 커밋(예: origin/main)의 원천과 대조한다(엔진 큐 · 준비 목록 · 읽는 분 · 대본 생성기 · ② 화면 글) · 한 번 증명용
//   --selftest — 판정을 일부러 깨 보고 빨강이 되는지 본다([DECISION_GUARD] 깨 보고 믿는다)
//   DECL_SHOT=<폴더> — 끈 · 켠 화면 캡처(폰 390 · PC 1280)
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import os from 'node:os'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || !d ? '' : ' → ' + d}`); if (!c) fail++; };
const arg = (k) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : ''; };
const ON_FLAG = '  var DECL_STUDIO = false;', ON_FLAG_ON = '  var DECL_STUDIO = true;';

/* 원천 묶음 — assets/*.js 를 임시 폴더에 깔아(필요하면 스위치를 켜) 따로 불러온다(같은 경로를 두 번 불러 캐시가 섞이지 않게) */
function loadSet(src, on) { const T = fs.mkdtempSync(path.join(os.tmpdir(), 'decl-studio-'));
  for (const f of Object.keys(src)) fs.writeFileSync(path.join(T, f), on && f === 'ritual-open.js' ? src[f].replace(ON_FLAG, ON_FLAG_ON) : src[f]);
  const r = { D: require(path.join(T, 'ritual-data.js')), O: require(path.join(T, 'ritual-open.js')), C: require(path.join(T, 'ritual-cue.js')) }; r.dir = T; return r; }
const ASSETS = () => Object.fromEntries(fs.readdirSync(path.join(ROOT, 'assets')).filter((f) => f.endsWith('.js')).map((f) => [f, read('assets/' + f)]));
const adminOf = (html) => { const sw = (html.match(/var DECL_STUDIO=(true|false);/) || [])[1], todo = (html.match(/var DECL_STUDIO_TODO=(\[[^\n]*?\]\]);/) || [])[1];
  const fn = (html.match(/function _declWhoLabel\(k\)\{[\s\S]*?\n\}\n/) || [''])[0] + (html.match(/function _declWhoOf\(s3\)\{[\s\S]*?return w; \}/) || [''])[0];
  const rec = (html.match(/var DECL_STUDIO_REC=[^\n]*;/) || [''])[0] + (html.match(/function _declStudioRecOf\(s3,date\)\{[\s\S]*?return \[rec\(R\.inText\), rec\(t\)\]; \}/) || [''])[0];
  return { sw, todo: todo ? JSON.parse(todo.replace(/'/g, '"')) : null, whoOf: (on) => new Function('DECL_STUDIO', fn + '\nreturn _declWhoOf;')(on), recOf: rec ? new Function(rec + '\nreturn _declStudioRecOf;')() : null }; };

/* 저장값 줄(코스 · 읽는 분 · 덕담 · 장면) */
const LINE = '대학 도서관에서 처음 만난 날부터 칠 년 동안, 서로의 가장 든든한 편이 되어 주었습니다', SCENE = '긴 출장 끝에는 늘 먼저 마중을 나와 있던 사람이었습니다';
function grid(D) { const out = [];
  for (const c of Object.keys(D.COURSES)) for (const t of ['', 'gdad', 'bdad', 'gmom', 'bmom', 'other', 'studio']) for (const bless of [0, 1]) {
    const S = { course: c, declTitle: t || undefined, declareWho: t === 'other' ? '신부 언니' : '' };
    if (D.COURSES[c].open) S.on = { declare: 1, vow: 1, ring: 1, bless, letter: 1 };
    if (t === 'studio') { S.declLine = LINE; if (bless) S.declScene = SCENE; }
    out.push(S); }
  return out; }
const strip = (S) => { const s = JSON.parse(JSON.stringify(S)); if (s.declTitle === 'studio') delete s.declTitle; delete s.declLine; delete s.declScene; return s; };
const snap = (X, S) => { const r = {}; for (const m of ['console', 'preview', 'practice']) { try { r[m] = X.C.build(JSON.parse(JSON.stringify(S)), { mode: m }).cues.map((c) => [c.k, c.slug, c.file, c.text, c.pick, c.note, c.live && c.live.who]); } catch (e) { r[m] = 'ERR ' + e.message; } }
  r.prep = (X.O.prepList ? X.O.prepList(S) : []); r.by = X.O.declBy(S); r.t = X.O.declTitleOf(S); r.titles = (X.O.declTitles ? X.O.declTitles() : X.O.DECL_TITLES); r.ask = X.O.declBlessAsk(S); return JSON.stringify(r); };

function judgeOff(X, A) { const bad = [];
  if (X.O.DECL_STUDIO !== false) bad.push('A1 스위치(DECL_STUDIO)가 켜져 있다 — 대표님 승인 전에는 끈다');
  if (A && A.sw !== 'false') bad.push('A1 관리 화면 스위치 사본(DECL_STUDIO)이 켜져 있다');
  for (const S of grid(X.D)) { const a = snap(X, S), b = snap(X, strip(S)); if (a !== b) { bad.push(`A1 끈 상태인데 studio 값이 결과를 바꿨다 · ${S.course}/${S.declTitle || '-'}/덕담${S.on ? S.on.bless : ''}`); break; } }
  if (A) { const w = A.whoOf(false); if (w({ declTitle: 'studio', declareWho: '' }) !== w({ declareWho: '' })) bad.push('A1 끈 상태인데 관리 화면 «읽는 분»이 studio 를 알아봤다'); }
  if ((X.O.declTitles ? X.O.declTitles() : X.O.DECL_TITLES).length !== 5) bad.push('A1 끈 상태인데 호칭 칩이 다섯이 아니다');
  return bad; }
function judgeOn(Y, A) { const bad = [], O = Y.O, C = Y.C, D = Y.D;
  const ts = O.declTitles(); if (ts.length !== 6 || ts[5][0] !== 'studio' || ts[5][1] !== '모먼트 에디트(나레이션)') bad.push('A2 칩 줄 끝이 «모먼트 에디트(나레이션)»가 아니다');
  for (const c of Object.keys(D.COURSES)) { const s = C.build({ course: c, ...(D.COURSES[c].open ? { on: { declare: 1, vow: 1, ring: 1 } } : {}) }, { mode: 'console' }); if (s.cues.some((x) => /studio/.test(x.slug))) bad.push(`A2 코스 ${c} 가 모먼트 에디트를 골랐다(코스 추천에 넣지 않는다)`); }
  if (/declTitle\s*:\s*['"]studio/.test(Object.values(SRC).join('\n') + read('order-preview.html'))) bad.push('A2 기본값 · 코스가 declTitle studio 를 쥐고 있다');
  for (const bless of [0, 1]) for (const scene of [0, 1]) {
    const S = { course: 'open', on: { declare: 1, vow: 1, ring: 1, bless, letter: 1 }, declTitle: 'studio', declLine: LINE, ...(scene ? { declScene: SCENE } : {}) };
    const cs = C.build(S, { mode: 'console' }).cues, i = cs.findIndex((x) => x.k === 'declare'), d = cs.filter((x) => x.k === 'declare' && !/^bridge-/.test(x.slug));
    if (d.map((x) => x.slug).join() !== 'narr-declare-in-studio,narr-declare-studio,narr-declare-family-out') bad.push(`A2 흐름이 여는 말 → 선언문 → 박수가 아니다: ${d.map((x) => x.slug)}`);
    if (d[0] && d[0].text !== O.DECL_STUDIO_IN) bad.push('A2 여는 말 글이 원천(DECL_STUDIO_IN)과 다르다');
    if (d[0] && d[0].text !== '오늘의 성혼 선언은, 이 자리의 모든 분을 대신하여 모먼트 에디트가 전해 드리겠습니다.') bad.push('A2 여는 말이 기획서 문안이 아니다');
    if (d[1] && (d[1].file || d[1].no)) bad.push('A2 선언문 줄에 소리 파일이 붙었다(녹음 · 적용은 성우 최종 + 대표님 승인 뒤)');
    if (d[0] && (d[0].file || d[0].no)) bad.push('A2 여는 말 줄에 소리 파일이 붙었다(녹음 전)');
    if (cs.some((x) => /^bridge-b9-declare-seat/.test(x.slug))) bad.push('A2 «선언해 주신 분께서는 자리로» 줄이 남았다');
    const tx = d[1] ? d[1].text : '', n = (tx.match(/모먼트 에디트/g) || []).length;
    if (n !== 1 || !/, 모먼트 에디트가 하객 여러분과 함께\.$/.test(tx)) bad.push('A2 스튜디오 이름이 맨 끝 서명 한 번이 아니다');
    if (/모먼트 에디트(는|가)[^.]*선언합니다/.test(tx)) bad.push('A2 회사가 문장 주어로 선언한다');
    if (scene ? !/이제 두 사람은 그 마음 그대로/.test(tx) : !/오늘 두 사람은 이 자리에 모인 가족과 벗들 앞에서/.test(tx)) bad.push(`A2 장면 칸 ${scene ? '있음 → B안' : '없음 → A안'} 틀이 아니다`);
    if (!tx.includes(LINE)) bad.push('A2 선언문에 두 분 한 문장이 없다');
    if (O.declBlessAsk(S)) bad.push('A2 모먼트 에디트 날에 «첫 덕담도 이어서»를 묻는다');
    const pp = (O.prepList(S) || []).map((x) => JSON.stringify(x)).join(' ');
    if (/성혼 선언문 낭독|읽어 주실 분 정하기/.test(pp) || !/성혼 선언문 · 두 분을 한 문장으로/.test(pp)) bad.push('A2 준비 목록이 «부탁드리기» 대신 두 분 한 줄이 아니다');
  }
  const a = O.declStudioText({ declLine: LINE }, { groom: '이서준', bride: '정하윤', date: '2027-05-15' });
  if (a !== '신랑 이서준, 신부 정하윤 두 사람은, 대학 도서관에서 처음 만난 날부터 칠 년 동안, 서로의 가장 든든한 편이 되어 주었습니다. 오늘 두 사람은 이 자리에 모인 가족과 벗들 앞에서, 기쁜 날도 힘든 날도 함께 걷기로 굳게 약속하였습니다. 이에 두 사람이 부부가 되었음을, 여기 계신 모든 분과 함께 엄숙히 선언합니다. 2027년 5월 15일, 모먼트 에디트가 하객 여러분과 함께.') bad.push('A2 A안 글이 기획서 예시와 다르다: ' + a);
  const b = O.declStudioText({ declLine: '서로의 서투른 요리를 가장 맛있게 먹어 주던 사람이었고,', declScene: SCENE + '.' }, { groom: '이서준', bride: '정하윤', date: '2027-05-15' });
  if (b !== '신랑 이서준, 신부 정하윤 두 사람은, 서로의 서투른 요리를 가장 맛있게 먹어 주던 사람이었고, 긴 출장 끝에는 늘 먼저 마중을 나와 있던 사람이었습니다. 이제 두 사람은 그 마음 그대로, 일생을 함께하기로 굳게 맹세하였습니다. 이 자리에 계신 모든 분을 증인으로 모시고, 두 사람의 성혼을 엄숙히 선언합니다. 2027년 5월 15일, 모먼트 에디트가 하객 여러분과 함께.') bad.push('A2 B안 글이 기획서 예시와 다르다: ' + b);
  /* [DECL_NAME_1130] 위 두 기대 = 첫머리 «신랑 ○○○, 신부 ○○○ 두 사람은,» (J-1129-192 · 11/30 대표님) */
  /* A4 녹음 입력 글 — «성:혼»은 녹음용 글에만 */
  for (const scene of [0, 1]) { const S = { course: 'open', on: { declare: 1, vow: 1, ring: 1, bless: 1, letter: 1 }, declTitle: 'studio', declLine: LINE, ...(scene ? { declScene: SCENE } : {}) };
    for (const m of ['console', 'preview', 'practice']) { const cs = C.build(S, { mode: m }).cues;
      if (cs.some((x) => /성:혼/.test(x.text || '') || /성:혼/.test(x.name || '') || /성:혼/.test(x.pick || ''))) bad.push(`A4 화면 글(${m})에 «성:혼»이 보인다`);
      for (const x of cs.filter((y) => /^narr-declare-(in-)?studio$/.test(y.slug))) if (!x.rec || x.rec !== O.declRecText(x.text) || (/성혼/.test(x.text) && !/성:혼/.test(x.rec)) || /성혼/.test(x.rec)) bad.push(`A4 녹음 입력 글(${x.slug})이 «성혼 → 성:혼» 규칙이 아니다`); } }
  if (/성:혼/.test(O.declStudioText({ declLine: LINE, declScene: SCENE }, {}) + O.DECL_STUDIO_IN)) bad.push('A4 원천 화면 글(선언문 · 여는 말)에 «성:혼»이 있다');
  if (JSON.stringify(O.DECL_REC_RULES) !== JSON.stringify([['성혼', '성:혼']])) bad.push('A4 녹음 규칙이 «성혼 → 성:혼» 하나가 아니다(바꿨으면 이 검사도 같은 커밋에서)');
  if (A) { if (!A.recOf) bad.push('A4 관리 화면 녹음 글 사본(_declStudioRecOf)이 없다');
    else for (const st of [{ declLine: LINE }, { declLine: LINE, declScene: SCENE }, {}]) { const got = A.recOf(st, '2027-05-15'), want = [O.declRecText(O.DECL_STUDIO_IN), O.declRecText(O.declStudioText(st, { plain: D.DECLBY.nar, date: '2027-05-15' }))];
      if (JSON.stringify(got) !== JSON.stringify(want)) { bad.push('A4 관리 화면 «4일 전 녹음» 글이 원천과 다르다: ' + JSON.stringify(got).slice(0, 120)); break; } } }
  if (A) { const w = A.whoOf(true); if (w({ declTitle: 'studio' }) !== '모먼트 에디트(나레이션)') bad.push('A2 관리 화면 «읽는 분»이 모먼트 에디트(나레이션)가 아니다');
    if (JSON.stringify(A.todo) !== JSON.stringify(O.DECL_STUDIO_TODO)) bad.push('A3 관리 화면 할 일 사본(DECL_STUDIO_TODO)이 원천과 다르다');
    if (!A.todo || A.todo.map((x) => x[0]).join() !== '6,5,4,3') bad.push('A3 할 일 날짜가 6 · 5 · 4 · 3일 전이 아니다'); }
  return bad; }

const SRC = ASSETS(), A = adminOf(read('admin.html'));
/* A4 정적 — «성:혼»이 나오는 줄은 녹음 규칙 · 관리 화면 녹음 글 사본 · 주석뿐(화면 · 인쇄 · 대본 원천에 없다) */
const LEAK = (() => { const out = []; const files = ['order-preview.html', 'console.html', 'admin.html', 'api/_ritual-kb.js', ...Object.keys(SRC).map((f) => 'assets/' + f)];
  for (const f of files) { let t = ''; try { t = read(f); } catch { continue; }
    const code = t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).split('\n').map((l) => l.replace(/(^|[^:'"])\/\/.*$/, '$1'));   // 여러 줄 주석은 줄 수를 지키며 비운다
    t.split('\n').forEach((l, i) => { if (/성:혼/.test(code[i] || '') && !/DECL_REC_RULES = \[\['성혼', '성:혼'\]\]|var DECL_STUDIO_REC=/.test(l)) out.push(`${f}:${i + 1}`); }); }
  for (const f of ['docs/plans/식순연구/더빙_녹음_대본_최종.txt', 'docs/plans/식순연구/더빙_녹음_대본_최종.md', 'docs/handoff/narr-now.md', 'script-review.html']) { try { if (/성:혼/.test(read(f))) out.push(f + '(대본)'); } catch {} }
  return out; })();
ok('A4 정적 — «성:혼»은 녹음 규칙 · 관리 화면 녹음 글 사본에만(화면 · 인쇄 · 대본 원천 · 생성된 대본에 없다) [DECL_REC_SUNGHON_1129]', !LEAK.length, LEAK.slice(0, 4).join(' · '));
if (process.argv.includes('--selftest')) {
  const X0 = loadSet(SRC, false), Y0 = loadSet(SRC, true);
  const brk = [
    ['끈 상태 판정 · 스위치를 켠 채 둠', () => judgeOff(Y0, A)],
    ['끈 상태 판정 · 관리 화면 스위치 사본만 켬', () => judgeOff(X0, { ...A, sw: 'true' })],
    ['끈 상태 판정 · 엔진이 스위치와 상관없이 studio 를 따름', () => judgeOff({ ...X0, O: { ...X0.O, declStudio: (S) => S && S.declTitle === 'studio' }, C: Y0.C }, A)],
    ['켠 상태 판정 · «자리로» 줄을 되살림', () => judgeOn({ ...Y0, C: { build: (S, o) => { const r = Y0.C.build(S, o); return { ...r, cues: r.cues.concat([{ k: 'declare', slug: 'bridge-b9-declare-seat-end' }]) }; } } }, A)],
    ['켠 상태 판정 · 회사가 주어로 선언', () => judgeOn({ ...Y0, O: { ...Y0.O, declStudioText: () => '모먼트 에디트는 두 사람의 성혼을 엄숙히 선언합니다. 모먼트 에디트가 하객 여러분과 함께.' } }, A)],
    ['켠 상태 판정 · 관리 화면 할 일 날짜가 어긋남', () => judgeOn(Y0, { ...A, todo: [[6, 'x'], [5, 'x'], [4, 'x'], [2, 'x']] })],
    ['켠 상태 판정 · 화면 글에 «성:혼»이 샘', () => judgeOn({ ...Y0, O: { ...Y0.O, DECL_STUDIO_IN: Y0.O.declRecText(Y0.O.DECL_STUDIO_IN) } }, A)],
    ['켠 상태 판정 · 녹음 입력 글에 바꾸기를 안 함', () => judgeOn({ ...Y0, O: { ...Y0.O, declRecText: (t) => String(t) } }, A)],
  ];
  let miss = 0; for (const [nm, f] of brk) { const n = f().length; console.log(`${n ? 'ok  ' : 'FAIL'} 깨 보기 · ${nm} → 빨강 ${n}건`); if (!n) miss++; }
  const base = judgeOff(X0, A).length + judgeOn(Y0, A).length; console.log(`${base ? 'FAIL' : 'ok  '} 지금 원천은 초록(${base}건)`);
  process.exit(miss || base ? 1 : 0);
}

const X = loadSet(SRC, false), Y = loadSet(SRC, true);
const bOff = judgeOff(X, A); ok('A1 끈 상태 — 스위치 꺼짐 · studio 값이 있어도 엔진 · 준비 목록 · 읽는 분 · 호칭 칩 · 관리 화면이 그 값 없을 때와 같다 [DECLARE_STUDIO_1129]', !bOff.length, bOff.slice(0, 3).join(' | '));
const bOn = judgeOn(Y, A); ok('A2 · A3 켠 상태 — 칩 · 흐름(자리로 줄 없음) · 준비 목록 · A · B안 · 서명 한 번 · 코스가 안 고름 · 관리 화면 사본', !bOn.length, bOn.slice(0, 3).join(' | '));

/* ── --base 대조(끈 상태 = 그 커밋과 한 글자도 같은가) ── */
const BASE = arg('--base');
if (BASE) {
  const gs = (f) => execFileSync('git', ['show', `${BASE}:${f}`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
  const bsrc = Object.fromEntries(Object.keys(SRC).map((f) => { try { return [f, gs('assets/' + f)]; } catch { return [f, SRC[f]]; } }));
  const Bx = loadSet(bsrc, false), bA = adminOf(gs('admin.html')); let diff = 0, n = 0;
  for (const S of grid(X.D)) { n++; const a = snap(X, S), b = snap(Bx, S); if (a !== b) { diff++; if (diff <= 3) console.log('   다름', S.course, S.declTitle, a.length, b.length); } }
  ok(`--base ${BASE} — 끈 상태 엔진 큐(콘솔 · 미리 듣기 · 연습) · 준비 목록 · 읽는 분 · 호칭 칩이 ${n}판 모두 같다`, !diff, `${diff}판 다름`);
  const wa = A.whoOf(false), wb = bA.whoOf(false), cases = [{}, { declTitle: 'gdad' }, { declTitle: 'other', declareWho: '신부 언니' }, { declTitle: 'studio' }, { declareWho: 'bdad' }];
  ok(`--base ${BASE} — 관리 화면 «읽는 분»이 같다(${cases.length}판)`, cases.every((c) => wa(c) === wb(c)), cases.map((c) => wa(c) + '/' + wb(c)).join(' · '));
}

/* ── B. 화면(브라우저가 있을 때만 · 스위치를 켠 사본을 띄운다) ── */
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('B 못 쟀다 — playwright 없음(A 만 봤다)'); console.log(fail ? `\nDECL STUDIO FAIL ${fail}` : '\nDECL STUDIO OK (A)'); process.exit(fail ? 1 : 0); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const serve = (root) => http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
const srv = serve(ROOT); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const br = await pw.chromium.launch(); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOT = process.env.DECL_SHOT || '';
const openDecl = async (w, on, base) => { const pg = await br.newPage({ viewport: { width: w, height: 900 }, hasTouch: w < 1000, deviceScaleFactor: SHOT ? 2 : 1 }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/*', async (rt) => { const u = rt.request().url(); if (!u.startsWith('http://127.0.0.1:' + port)) return rt.fulfill({ status: 200, body: '' });
    const f = decodeURIComponent(new URL(u).pathname).slice(1);
    if (base && (f === 'order-preview.html' || f.startsWith('assets/'))) { try { return rt.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'text/plain', body: execFileSync('git', ['show', `${base}:${f}`], { cwd: ROOT, maxBuffer: 1 << 28 }) }); } catch { return rt.continue(); } }
    if (on && f === 'assets/ritual-open.js') return rt.fulfill({ status: 200, contentType: 'text/javascript', body: read(f).replace(ON_FLAG, ON_FLAG_ON) });
    return rt.continue(); });
  await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await wait(700);
  await pg.evaluate(() => { courseStarted = true; S.on = S.on || {}; S.on.declare = 1; S.on.vow = 1; S.declareWho = ''; delete S.declTitle; CUST = { groom: '이서준', bride: '정하윤', weddingDate: '2027-05-15' }; for (let i = 0; i < STEPS.length; i++) if (STEPS[i].k === 'listen') { idx = i; render(); } });
  await wait(400); await pg.evaluate(() => mkGo('declare')); await wait(700); return { pg, errs }; };
const look = (pg) => pg.evaluate(() => { const g = [...document.querySelectorAll('[role=radiogroup]')].filter((x) => x.getAttribute('aria-label') === '읽어 주실 분')[0];
  const chips = g ? [...g.querySelectorAll('[role=radio]')].map((b) => [b.textContent.trim(), b.getAttribute('aria-checked') || b.getAttribute('aria-pressed')]) : [];
  const st = _lSteps(ENG, ['declare']);
  return { chips, line: !!document.querySelector('[data-fk="declline"]'), scene: !!document.querySelector('[data-fk="declscene"]'), pv: (document.querySelector('.ls-dpv') || {}).textContent || '',
    notes: [...document.querySelectorAll('.ls-gnote')].map((x) => x.textContent.replace(/\u00a0/g, ' ')),   /* 화면은 «예식 7일» 사이를 붙는 빈칸(nbsp)으로 쓴다 */ labs: st.filter((x) => !x.quiet).map((x) => x.talk ? 'T' : x.lab), txt: st.map((x) => x.txt || '').join(' | '),
    card: ((document.querySelector('.mk-page') || document.body).innerText || '') }; });
try {
  for (const w of [390, 1280]) {
    /* 끈 화면 — 지금과 같은가(--base 일 때 그 커밋 화면 글과 대조) */
    { const { pg, errs } = await openDecl(w, false); const a = await look(pg);
      ok(`${w} B 끈 화면 — 호칭 칩 다섯 · 모먼트 에디트 칩 없음 · 칸 없음`, a.chips.length === 5 && !a.chips.some((c) => /모먼트 에디트/.test(c[0])) && !a.line && !a.scene, JSON.stringify(a.chips));
      if (SHOT) await pg.screenshot({ path: `${SHOT}/decl-studio-off-${w}.png`, fullPage: false });
      if (BASE) { const { pg: pb } = await openDecl(w, false, BASE); const b = await look(pb); ok(`${w} --base ${BASE} — 끈 화면(② 성혼 선언 카드 글 · 흐름 글)이 한 글자도 같다`, a.card === b.card && a.txt === b.txt, `${a.card.length}/${b.card.length}`); await pb.close(); }
      ok(`${w} B 끈 화면 pageerror 0`, !errs.length, errs.slice(0, 2).join(' | ')); await pg.close(); }
    /* 켠 화면 */
    { const { pg, errs } = await openDecl(w, true); const a = await look(pg);
      ok(`${w} B 켠 화면 — 칩 줄 맨 끝 «모먼트 에디트(나레이션)» · 처음엔 아무것도 안 고름`, a.chips.length === 6 && a.chips[5][0] === '모먼트 에디트(나레이션)' && a.chips.every((c) => c[1] !== 'true'), JSON.stringify(a.chips));
      await pg.evaluate(() => lsChip('declTitle', 'studio')); await pg.waitForSelector('[data-fk="declline"]', { timeout: 5000 }).catch(() => {}); await wait(300);
      const b = await look(pg);
      ok(`${w} B 켠 화면 — 고르면 «두 분을 한 문장으로» · «장면 하나 더(선택)» 칸 · «예식 7일 전까지»`, b.line && b.scene && b.notes.some((n) => /60자 안팎 · 예식 7일 전까지/.test(n)), JSON.stringify(b.notes));
      ok(`${w} B 켠 화면 — 모먼트 에디트를 고르면 «선언 멘트» 말투 칩이 없다(여는 말이 한 줄)`, !b.card.includes('선언 멘트') && a.card.includes('선언 멘트'), '');
      await pg.fill('[data-fk="declline"]', LINE); await pg.press('[data-fk="declline"]', 'Tab'); await wait(600);
      const c = await look(pg);
      ok(`${w} B 켠 화면 — 미리 보기 A안(이름 · 한 문장 · 날짜 · 서명 한 번)`, /^신랑 이서준, 신부 정하윤 두 사람은, 대학 도서관에서/.test(c.pv) && /오늘 두 사람은 이 자리에 모인 가족과 벗들 앞에서/.test(c.pv) && /2027년 5월 15일, 모먼트 에디트가 하객 여러분과 함께\.$/.test(c.pv), c.pv.slice(0, 80));
      ok(`${w} B 켠 화면 — 흐름 «시작할 때 → … → 끝나면» · 여는 말 «모먼트 에디트가 전해 드리겠습니다» · «자리로» 줄 없음`, c.labs[0] === '시작할 때' && c.labs.includes('끝나면') && /모먼트 에디트가 전해 드리겠습니다/.test(c.txt) && !/자리로 돌아가/.test(c.txt), JSON.stringify(c.labs) + ' ' + c.txt.slice(0, 120));
      if (SHOT) await pg.screenshot({ path: `${SHOT}/decl-studio-on-A-${w}.png`, fullPage: false });
      await pg.fill('[data-fk="declscene"]', SCENE); await pg.press('[data-fk="declscene"]', 'Tab'); await wait(600);
      const d = await look(pg);
      ok(`${w} B 켠 화면 — 장면 칸이 차면 미리 보기 B안`, /이제 두 사람은 그 마음 그대로/.test(d.pv) && d.pv.includes(SCENE), d.pv.slice(0, 80));
      ok(`${w} B 켠 화면 — 화면 글 · 미리 보기 · 흐름에 «성:혼»이 없다(녹음 입력 글에만)`, !/성:혼/.test(d.card + d.pv + d.txt) && /성혼/.test(d.pv + d.txt), '');
      if (SHOT) { await pg.evaluate(() => { const el = document.querySelector('.ls-dpv'); if (el) el.scrollIntoView({ block: 'center' }); }); await wait(200); await pg.screenshot({ path: `${SHOT}/decl-studio-on-B-${w}.png`, fullPage: false }); }
      ok(`${w} B 켠 화면 pageerror 0`, !errs.length, errs.slice(0, 2).join(' | ')); await pg.close(); }
  }
} catch (e) { console.log('FAIL 예외', e && e.message); fail++; }
finally { await br.close(); srv.close(); }
console.log(fail ? `\nDECL STUDIO FAIL ${fail}` : '\nDECL STUDIO OK'); process.exit(fail ? 1 : 0);
