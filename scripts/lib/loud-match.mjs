/* ★[LOUD16_1129 · J-1129-74 · 부장 11/29] 클립 크기 맞춤 — 출연 녹음(cast) · 나레이션 mp3 를 한 클립씩 −16 LUFS(통합) · 최고 −1.5 dBTP 아래로
   loudnorm 은 짧은 클립 · 말 사이가 긴 클립에서 목표 I 를 못 써(실측 11/29 cast −19.8 ~ −14.8 · 나레이션 −19.9 ~ −14.5) 그 뒤에 «재서 고르게 올리고 내리기»만 한다
   ★소리를 바꾸는 것은 크기 하나 — 고른 이득(volume) + 최고가 넘칠 때만 리미터(alimiter · 조립기 LOUD_ADJ 와 같은 3 ms · 40 ms) · 피치 · 빠르기 · 길이 · 쉼 자리는 그대로
   ★이미 ±TOL 안이고 최고가 넘지 않으면 바이트 그대로 둔다(한 번 더 굽는 손실을 만들지 않는다)
   쓰는 곳: scripts/loud-match.mjs(파일 고치기) · scripts/assemble-narration.mjs · scripts/build-chorus.mjs(만든 클립을 바로 맞춤) · scripts/audit/loud-match.mjs(재기) */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync, execFileSync } from 'node:child_process';
export const TARGET = -16, TP_MAX = -1.5, TOL = 0.3;
/* 통합 크기 I(LUFS) · 최고 TP(dBTP) · 길이(초) — ffmpeg ebur128(peak=true) · 요약은 stderr 에 나온다 */
export function measure(f) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 27 });
  const o = String(r.stderr || ''), sum = o.slice(o.lastIndexOf('Summary:'));
  const num = (re) => { const x = sum.match(re); return x ? (x[1] === '-inf' ? -Infinity : Number(x[1])) : NaN; };
  const D = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
  return { I: num(/I:\s+(-?[\d.]+|-inf) LUFS/), TP: num(/Peak:\s+(-?[\d.]+|-inf) dBFS/), D };
}
export const okLoud = (q) => Math.abs(q.I - TARGET) <= TOL && q.TP <= TP_MAX + 0.05;
/* 한 파일 맞추기 — src 를 읽어 dst(같아도 됨)에 쓴다 · 돌려줌 { before, after, gain, lim, kept }
   이득만으로 최고가 넘치면 리미터를 넣고, 리미터가 깎은 만큼 크기를 다시 재서 이득을 고친다(원본에서 다시 구움 · 겹쳐 굽지 않음 · 최대 6번) */
export function matchFile(src, dst = src) {
  const before = measure(src);
  if (!Number.isFinite(before.I) || okLoud(before)) { if (dst !== src) fs.copyFileSync(src, dst); return { before, after: before, gain: 0, lim: null, kept: true }; }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loud16-')), out = path.join(tmp, 'o.mp3');
  let gain = TARGET - before.I, lim = before.TP + gain > TP_MAX - 0.3 ? TP_MAX - 0.6 : null, after = null;
  for (let k = 0; k < 6; k++) {
    const af = [`volume=${gain.toFixed(2)}dB`]; if (lim != null) af.push(`alimiter=limit=${Math.pow(10, lim / 20).toFixed(5)}:level=disabled:attack=3:release=40`);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-af', af.join(','), '-ar', '48000', '-ac', '1', '-b:a', '192k', out]);
    after = measure(out);
    if (okLoud(after) && Math.abs(after.I - TARGET) <= 0.15) break;
    if (after.TP > TP_MAX) lim = (lim == null ? TP_MAX - 0.6 : lim) - (after.TP - TP_MAX + 0.15);
    gain += TARGET - after.I;
    if (lim == null && before.TP + gain > TP_MAX - 0.3) lim = TP_MAX - 0.6;
  }
  fs.copyFileSync(out, dst); fs.rmSync(tmp, { recursive: true, force: true });
  return { before, after, gain: +gain.toFixed(2), lim: lim == null ? null : +lim.toFixed(2), kept: false };
}
