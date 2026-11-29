#!/usr/bin/env node
/* ★[LOUD16_1129 · J-1129-74 · 부장 11/29 «출연 녹음 · 나레이션 모두 −16 LUFS · 최댓값 −1 dBFS · 피치 · 빠르기 · 내용 그대로»]
   assets/audio/cast · assets/audio/narration 의 mp3 를 한 클립씩 −16 LUFS(±0.3) · 최고 −1.5 dBTP 아래로(조립기 규격 TP −1.5 · −1 dBFS 보다 0.5 아래)
   이미 맞는 클립은 바이트 그대로 · parents-letter.mp3(parents.html 전용 사본 · PARENTS_DUAL_PATH)는 43_parents-letter 와 같게 다시 복사
   쓰기: node scripts/loud-match.mjs [--dry] [--table <tsv>] [--only <이름,…>] */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import os from 'node:os';
import { matchFile, measure, okLoud } from './lib/loud-match.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = (k) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : ''; };
const DRY = process.argv.includes('--dry'), ONLY = new Set(String(arg('--only') || '').split(',').filter(Boolean));
export const DIRS = ['assets/audio/cast', 'assets/audio/narration'];
const files = DIRS.flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.mp3')).sort().map((f) => path.join(d, f)))
  .filter((f) => !ONLY.size || ONLY.has(path.basename(f, '.mp3')));
const t0 = Date.now(), rows = [];
for (const rel of files) {
  const f = path.join(ROOT, rel);
  if (DRY) { const q = measure(f); rows.push({ rel, before: q, after: q, gain: 0, lim: null, kept: okLoud(q) }); continue; }
  rows.push({ rel, ...matchFile(f) });
}
const pl = path.join(ROOT, 'assets/audio/narration/43_parents-letter.mp3'), plCopy = path.join(ROOT, 'assets/audio/parents-letter.mp3');
if (!DRY && fs.existsSync(pl)) fs.copyFileSync(pl, plCopy);
const tsv = ['파일\t전 LUFS\t전 dBTP\t후 LUFS\t후 dBTP\t이득 dB\t리미터 dB\t깎인 최고 dB\t길이 전\t길이 후\t그대로'];
for (const r of rows) { const cut = r.kept ? 0 : +(r.before.TP + r.gain - r.after.TP).toFixed(1);
  tsv.push([r.rel, r.before.I, r.before.TP, r.after.I, r.after.TP, r.gain, r.lim ?? '', cut > 0.05 ? cut : 0, r.before.D, r.after.D, r.kept ? 'Y' : ''].join('\t')); }
if (arg('--table')) fs.writeFileSync(arg('--table'), tsv.join('\n') + '\n');
const a = rows.map((r) => r.after.I), bad = rows.filter((r) => !okLoud(r.after)), dur = rows.filter((r) => Math.abs(r.after.D - r.before.D) > 0.001);
console.log(`${bad.length || dur.length ? 'FAIL' : 'ok  '} loud-match${DRY ? '(재기만)' : ''} — 파일 ${rows.length} · 고침 ${rows.filter((r) => !r.kept).length} · 그대로 ${rows.filter((r) => r.kept).length} · 뒤 ${Math.min(...a)} ~ ${Math.max(...a)} LUFS · 최고 ${Math.max(...rows.map((r) => r.after.TP))} dBTP · 길이 바뀜 ${dur.length} · ${((Date.now() - t0) / 1000).toFixed(0)}초`);
for (const r of bad) console.log('   못 맞춤', r.rel, r.after.I, r.after.TP);
for (const r of dur) console.log('   길이 바뀜', r.rel, r.before.D, '→', r.after.D);
process.exit(bad.length || dur.length ? 1 : 0);
