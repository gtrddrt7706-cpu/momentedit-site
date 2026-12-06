/* ★★[NARR_LEDGER_1205 J-1205-05 · 대표님 12/05 «매번 할 때마다 누락이 된다면 문제가 커 · 대책 세워» · «파일을 저장을 하고 기록을 하던가»]
   나레이션 원장(data/narration-ledger.json)을 계산하는 «하나뿐인 자» — narr-build 가 쓰고 narr-check 가 대조한다.
   설계: docs operations/narration/나레이션_원장_설계_1205.md
   줄 = 실청 기준 나레이션(clip-status liveNarration · 사장님 실청 파일 수와 같은 자) + 성혼 선언 나레이션(assets/audio/declare/narr-*.mp3)
   칸 — 계산하는 것: no · slug · scene · cond · cond_src · order · text · file · sha256 · src · voice · tempo · layer · status
        사람이 적는 것(계산이 덮지 않는다): picked(대표님 확정 · 1-0 이 적음) · past(지난 판) · check(소리 ≠ 글 후보 등 알려진 숙제)
   scene · cond = 엔진을 상태 격자로 돌려 그 파일이 처음 나는 상태 · 격자 밖이면 대장(manifest) 이름표
   text = 녹음 대본(_recorded · manifest 문장) — 엔진이 그 줄을 내면 엔진 글과 같아야 한다(narr-check ③)
   ★own 큐(두 분 목소리로 녹음하는 날)는 그 파일이 아니라 두 분 녹음이 나가므로 «처음 나는 상태» · 엔진 글 대조에서 뺀다 */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const LEDGER = 'data/narration-ledger.json';
export const HUMAN = ['picked', 'past', 'check'];   // 계산이 덮지 않는 칸
export const ROOT0 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const sha256 = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
export const keyOf = (r) => String(r.no) + '_' + r.slug;

export async function computeRows(ROOT = ROOT0) {
  const require = createRequire(path.join(ROOT, 'x.js'));
  const fresh = (p) => { const f = path.join(ROOT, p); delete require.cache[require.resolve(f)]; return require(f); };
  const RC = fresh('assets/ritual-cue.js'), D = fresh('assets/ritual-data.js'), O = fresh('assets/ritual-open.js'), N = fresh('assets/decl-nar.js');
  const CSL = await import(pathToFileURL(path.join(ROOT, 'scripts/lib/clip-status.mjs')).href);
  const { recClips } = await import(pathToFileURL(path.join(ROOT, 'scripts/recorded-read.mjs')).href);
  const RECRAW = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/audio/narration/_recorded.json'), 'utf8')).clips || {};
  const REC = recClips(path.join(ROOT, 'assets/audio/narration'));
  const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/plans/식순연구/타입캐스트/manifest.json'), 'utf8')).clips;
  const LABEL = {}; MAN.forEach((c) => { LABEL[c.no + '_' + c.file] = c.label || ''; });
  const LIVE = CSL.liveNarration();
  const ALL = {}; D.COURSES.open.seq.forEach((k) => { if (k !== 'cake') ALL[k] = 1; });   /* 케이크는 걷은 순간(CAKE_OFF_1013) */
  const DEF = RC.norm({ course: 'open' }).on;
  const build = (x) => RC.build(RC.norm(Object.assign({ course: 'open', on: Object.assign({}, ALL) }, x)), { mode: 'console' }).cues;
  const states = [[{}, '기본 · 새 코스 전체 켬']];
  for (const [m, mf, t] of [[1, 1, '식사 있음(전체)'], [1, 0, '식사 있음(일부 · 카페)']]) states.push([{ meal: m, mealFull: mf }, t]);
  states.push([{ digital: true }, '온라인 참석'], [{ guestVoice: 'couple' }, '하객 맞이 두 분 목소리']);
  for (const cw of ['fathers', 'parents', 'others']) states.push([{ candleWho: cw }, '화촉 ' + ({ fathers: '아버님', parents: '양가 부모님', others: '다른 두 분' })[cw]]);
  for (const dw of ['gdad', 'bdad', 'gmom', 'bmom']) states.push([{ declareWho: dw }, '성혼 선언 ' + ({ gdad: '신랑 아버님', bdad: '신부 아버님', gmom: '신랑 어머님', bmom: '신부 어머님' })[dw]]);
  for (const k of Object.keys(O.NAR_EX || {})) { const nm = O.NAR_EX[k].names; const mx = Array.isArray(nm) ? Math.max(3, nm.length - 1) : 3;
    for (let v = 1; v <= mx; v++) for (const cw of k === 'candle' ? ['mothers', 'fathers', 'parents', 'others'] : ['mothers']) for (const dw of k === 'declare' ? [null, 'gdad', 'bdad', 'gmom', 'bmom'] : [null])
      states.push([Object.assign({ narEx: { [k]: v }, candleWho: cw }, dw ? { declareWho: dw } : {}), `${k} 예시 ${v + 1}` + (cw !== 'mothers' ? ' · 화촉 ' + cw : '') + (dw ? ' · ' + dw : '')]); }
  const OPT = Object.keys(ALL).filter((k) => !DEF[k]);
  for (let i = 1; i <= OPT.length; i++) for (const meal of [[0, 0], [1, 1], [1, 0]]) { const on = Object.assign({}, ALL); OPT.slice(0, i).forEach((k) => { delete on[k]; });
    states.push([{ on, meal: meal[0], mealFull: meal[1] }, `선택 순간 ${i}개 끔` + (meal[0] ? (meal[1] ? ' · 식사 있음' : ' · 카페') : '')]); }
  states.push([{ on: Object.assign({}, DEF) }, '기본 순간만']);
  states.push([{ mc: '지인', mcName: '김하늘' }, '지인 사회자 날'], [{ mc: '지인', mcName: '김하늘', meal: 1, mealFull: 1 }, '지인 사회자 날 · 식사 있음'], [{ mc: '지인', mcName: '김하늘', meal: 1, mealFull: 0 }, '지인 사회자 날 · 카페']);
  for (const e of ['B', 'C', 'D', 'E', 'F']) states.push([{ entry: e }, '입장 ' + e]);
  for (const fw of ['song', 'speech', 'video']) states.push([{ freeWhat: fw }, '자유 순서 ' + fw]);
  for (const k of Object.keys(O.NAR_EX || {})) for (let v = 1; v <= 3; v++) states.push([{ digital: true, narEx: { [k]: v } }, '온라인 참석 · ' + k + ' 예시 ' + (v + 1)]);
  const hit = {};
  for (const [x, t] of states) { let cs; try { cs = build(x); } catch (e) { continue; }
    cs.forEach((c, i) => { const f = c.file && !c.own ? c.file.replace(/\.mp3$/, '') : '';   /* own = 두 분 녹음이 그 자리를 대신 */ if (f && !hit[f]) hit[f] = { scene: c.name || '', cond: t, order: i + 1, text: c.text || '' }; }); }
  const onDn = N.ON; N.ON = true; const dhit = {};
  try { for (const p of N.ORDER) { const cs = build({ declHow: 'narr', declPick: p }); cs.forEach((c, i) => { if (c.src && /declare\//.test(c.src)) dhit[p] = { scene: c.name, cond: `성혼 선언 «나레이션으로» · ${p}(${(N.PICKS[p] || {}).nm || ''})`, order: i + 1, text: c.text || '' }; }); } } finally { N.ON = onDn; }
  const srcOf = (id) => { const d = path.join(ROOT, 'assets/audio/_src', id); return fs.existsSync(d) ? fs.readdirSync(d).filter((x) => /\.(flac|wav)$/.test(x)).sort().map((x) => 'assets/audio/_src/' + id + '/' + x) : []; };
  const rows = [];
  for (const id of LIVE.slice().sort((a, b) => parseInt(a) - parseInt(b) || (a < b ? -1 : 1))) {
    const raw = RECRAW[id]; const meta = typeof raw === 'object' && raw ? raw : {}; const h = hit[id];
    rows.push({ no: parseInt(id, 10), slug: id.replace(/^\d+_/, ''), scene: h ? h.scene : '', cond: h ? h.cond : (LABEL[id] ? '대장 이름표: ' + LABEL[id] : ''), cond_src: h ? 'engine' : (LABEL[id] ? 'manifest-label' : ''),
      order: h ? h.order : null, text: REC[id] || '', engine_text: h ? h.text : null, file: 'assets/audio/narration/' + id + '.mp3', sha256: sha256(path.join(ROOT, 'assets/audio/narration', id + '.mp3')), src: srcOf(id),
      voice: meta.voice || '', tempo: meta.tempo != null ? meta.tempo : null, layer: meta.layer != null ? meta.layer : null, status: CSL.statusOf('narration', id) }); }
  for (const p of N.ORDER) { const f = 'assets/audio/declare/narr-' + p + '.mp3'; if (!fs.existsSync(path.join(ROOT, f))) continue; const h = dhit[p] || {};
    const t = (N.textOf ? N.textOf(p) : '') || h.text || '';
    rows.push({ no: 'decl-' + p, slug: 'narr-declare-pick-' + p, scene: h.scene || '성혼 선언', cond: h.cond || '', cond_src: 'engine', order: h.order || null, text: t, engine_text: h.text != null ? h.text : null, file: f, sha256: sha256(path.join(ROOT, f)), src: [], voice: '', tempo: null, layer: null, status: 'live' }); }
  return rows;
}

/* 원장 쓰기 꼴 — 계산 칸 + 사람 칸(옛 원장에서 이어받음) · engine_text 는 대조용이라 원장에 안 적는다 */
export function merge(rows, old, today) {
  const prev = {}; ((old && old.rows) || []).forEach((r) => { prev[keyOf(r)] = r; });
  return rows.map((r) => { const o = prev[keyOf(r)] || {}; const { engine_text, ...w } = r;
    const past = Array.isArray(o.past) ? o.past.slice() : [];
    if (o.sha256 && o.sha256 !== r.sha256 && !past.some((p) => p.sha256 === o.sha256)) past.push({ sha256: o.sha256, text: o.text || '', picked: o.picked || '', until: today });
    const out = Object.assign(w, { picked: o.picked || '', past });
    if (o.check) out.check = o.check;
    return out; });
}
export const render = (rows) => JSON.stringify({ name: 'narration-ledger', v: 1, why: 'J-1205-05 나레이션 원장 — 실청 기준 줄마다 글 · 소리 지문 · 확정 기록. 계산 칸은 node scripts/narr-build.mjs 가 쓰고 picked · past · check 는 사람이 적는다. 대조: node scripts/audit/narr-check.mjs', count: rows.length, rows }, null, 1) + '\n';
