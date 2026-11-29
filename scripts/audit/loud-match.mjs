#!/usr/bin/env node
/* ★[LOUD16_1129 · J-1129-74 · 부장 11/29] 출연 녹음(cast) · 나레이션 mp3 크기 — 모두 −16 LUFS ±0.3 · 최고 −1.5 dBTP 아래(−1 dBFS 보다 0.5 아래)
   재는 표 assets/audio/loud16.json(파일마다 sha1 · I · TP) — 바이트가 표와 같은 파일은 표 값을 쓰고, 바뀐(또는 새) 파일만 ffmpeg ebur128 로 다시 잰다
   --full = 전부 다시 재서 표 값도 맞는지 본다 · --write = 표를 지금 파일로 다시 쓴다(scripts/loud-match.mjs 뒤) · --selftest = 깨 보기
   ①크기 ②최고 ③parents-letter.mp3 = 43_parents-letter(PARENTS_DUAL_PATH) ④조립기 · 합창 만들기가 만든 뒤 맞춤을 부르는가 ⑤표에 없는 파일 · 표에만 있는 파일 */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
import { measure, TARGET, TP_MAX, TOL } from '../lib/loud-match.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIRS = ['assets/audio/cast', 'assets/audio/narration'], TABLE = 'assets/audio/loud16.json';
const sha = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
export function check(root, { full = false } = {}) {
  const bad = [], files = DIRS.flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.mp3')).map((f) => `${d}/${f}`)).sort();
  const tab = fs.existsSync(path.join(root, TABLE)) ? JSON.parse(fs.readFileSync(path.join(root, TABLE), 'utf8')).files || {} : {};
  let measured = 0; const vals = {};
  for (const rel of files) {
    const f = path.join(root, rel), h = sha(f), t = tab[rel];
    let q = t && t.sha1 === h && !full ? { I: t.I, TP: t.TP } : null;
    if (!q) { const m = measure(f); q = { I: m.I, TP: m.TP }; measured++;
      if (full && t && t.sha1 === h && (Math.abs(t.I - q.I) > 0.05 || Math.abs(t.TP - q.TP) > 0.05)) bad.push(`표 값이 실제와 다르다 ${rel} 표 ${t.I}/${t.TP} · 실제 ${q.I}/${q.TP}`); }
    vals[rel] = { sha1: h, I: q.I, TP: q.TP };
    if (!(Math.abs(q.I - TARGET) <= TOL)) bad.push(`① 크기 ${rel} ${q.I} LUFS(목표 ${TARGET} ±${TOL})`);
    if (!(q.TP <= TP_MAX + 0.05)) bad.push(`② 최고 ${rel} ${q.TP} dBTP(${TP_MAX} 넘음)`);
  }
  const pl = path.join(root, 'assets/audio/parents-letter.mp3'), pn = path.join(root, 'assets/audio/narration/43_parents-letter.mp3');
  if (fs.existsSync(pn) && (!fs.existsSync(pl) || sha(pl) !== sha(pn))) bad.push('③ assets/audio/parents-letter.mp3 가 43_parents-letter.mp3 와 다르다(PARENTS_DUAL_PATH · scripts/loud-match.mjs 가 복사)');
  for (const [s, re] of [['scripts/assemble-narration.mjs', /_loudMatch\(dst\)/], ['scripts/build-chorus.mjs', /loudMatch\(dst\)/]])
    if (!re.test(fs.readFileSync(path.join(root, s), 'utf8'))) bad.push(`④ ${s} 가 만든 뒤 맞춤(LOUD16_1129)을 부르지 않는다`);
  for (const rel of Object.keys(tab)) if (!files.includes(rel)) bad.push(`⑤ 표에만 있는 파일 ${rel} — node scripts/audit/loud-match.mjs --write`);
  const I = Object.values(vals).map((v) => v.I);
  return { bad, files: files.length, measured, vals, min: Math.min(...I), max: Math.max(...I), tpMax: Math.max(...Object.values(vals).map((v) => v.TP)) };
}
function selftest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loud16st-')), fails = [];
  const mk = () => { for (const d of [...DIRS, 'scripts', 'assets/audio']) fs.mkdirSync(path.join(tmp, d), { recursive: true });
    for (const s of ['scripts/assemble-narration.mjs', 'scripts/build-chorus.mjs']) fs.copyFileSync(path.join(ROOT, s), path.join(tmp, s));
    for (const k of ['cast/03_guest-3.mp3', 'cast/25_vow-both-2.mp3', 'narration/43_parents-letter.mp3']) fs.copyFileSync(path.join(ROOT, 'assets/audio', k), path.join(tmp, 'assets/audio', k));
    fs.copyFileSync(path.join(ROOT, 'assets/audio/parents-letter.mp3'), path.join(tmp, 'assets/audio/parents-letter.mp3')); fs.rmSync(path.join(tmp, TABLE), { force: true }); };
  const red = (name, fn) => { mk(); fn(); const r = check(tmp); if (!r.bad.length) fails.push(name); };
  mk(); if (check(tmp).bad.length) fails.push('깨기 전부터 빨강: ' + check(tmp).bad.join(' / '));
  const vol = (rel, af) => { const f = path.join(tmp, rel), o = f + '.x.mp3'; execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', f, '-af', af, '-ar', '48000', '-ac', '1', '-b:a', '192k', o]); fs.renameSync(o, f); };
  red('3 dB 낮춘 클립', () => vol('assets/audio/cast/03_guest-3.mp3', 'volume=-3dB'));
  red('최고를 넘긴 클립', () => vol('assets/audio/cast/25_vow-both-2.mp3', 'volume=2dB'));
  red('parents-letter 사본이 다름', () => vol('assets/audio/parents-letter.mp3', 'volume=-0.5dB'));
  red('조립기에서 맞춤을 뺌', () => { const f = path.join(tmp, 'scripts/assemble-narration.mjs'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/_loudMatch\(dst\)/g, '')); });
  red('합창 만들기에서 맞춤을 뺌', () => { const f = path.join(tmp, 'scripts/build-chorus.mjs'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/loudMatch\(dst\)/g, '')); });
  red('표에만 있는 파일', () => fs.writeFileSync(path.join(tmp, TABLE), JSON.stringify({ files: { 'assets/audio/cast/99_none.mp3': { sha1: 'x', I: -16, TP: -2 } } })));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${fails.length ? 'FAIL' : 'ok  '} loud-match --selftest — 깨 보기 6가지${fails.length ? ' · 빨강이 안 난 것: ' + fails.join(' · ') : ' 모두 빨강'}`);
  process.exit(fails.length ? 1 : 0);
}
if (process.argv.includes('--selftest')) selftest();
else {
  const t0 = Date.now(), r = check(ROOT, { full: process.argv.includes('--full') });
  if (process.argv.includes('--write')) {
    fs.writeFileSync(path.join(ROOT, TABLE), JSON.stringify({ _왜: '[LOUD16_1129] 출연 녹음 · 나레이션 mp3 크기 표(sha1 · 통합 LUFS · 최고 dBTP) — scripts/audit/loud-match.mjs 가 바이트가 같은 파일은 이 값을 쓰고 바뀐 파일만 다시 잰다 · 고친 법 scripts/loud-match.mjs', files: r.vals }, null, 0).replace(/,"files":\{/, ',\n"files":{\n').replace(/\},"assets/g, '},\n"assets') + '\n');
    r.bad = r.bad.filter((b) => !b.startsWith('⑤'));
  }
  for (const b of r.bad) console.log('  ', b);
  console.log(`${r.bad.length ? 'FAIL' : 'ok  '} loud-match [LOUD16_1129] — 파일 ${r.files} · ${r.min} ~ ${r.max} LUFS · 최고 ${r.tpMax} dBTP · 다시 잼 ${r.measured} · ${((Date.now() - t0) / 1000).toFixed(0)}초`);
  process.exit(r.bad.length ? 1 : 0);
}
