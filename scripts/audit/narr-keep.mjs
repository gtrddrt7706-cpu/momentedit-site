#!/usr/bin/env node
/* ★★[NARR_KEEP_1205 · 나레이션 수습 방법 1205 «지우기 0 · 추가만» · 1-0 21:26 · 대표님 «누락 1도 없이»]
   나레이션 소리는 지우지도 · 덮어 없애지도 않는다 — PR 이 바꾼 것을 base 와 대어 본다(브라우저 없음 · 몇 초).
   빨강:
   ① 지움     assets/audio/(narration|declare|_src) 아래 소리 파일(mp3 · flac · wav · m4a)을 지웠다
   ② 이름 바꿈 같은 자리의 소리 파일 이름을 바꿨다(옛 이름이 사라진다 · 엔진 이름은 번호_슬러그라 그대로 둔다)
   ③ 덮어씀   소리 파일 내용을 바꿨는데 옛 판이 assets/audio/_src/picks/<번호_슬러그>/past/ 에 없다(같은 sha256 파일)
              <번호_슬러그> = narration · declare 는 파일 이름(확장자 뺌) · _src/<번호_슬러그>/… 는 그 폴더 이름
   옛 판 남기는 꼴: _src/picks/<번호_슬러그>/past/<날짜_지문12>.mp3(이름은 자유 · 내용 지문으로 찾는다)
   쓰는 법: node scripts/audit/narr-keep.mjs [--base <git 참조>]   (CI 는 PR base sha) · --selftest(깨 보기) · 종료 코드 1 = 빨강 */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const AUD = /^assets\/audio\/(narration|declare|_src)\/.*\.(mp3|flac|wav|m4a)$/i;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const git = (cwd, a, enc = 'utf8') => execFileSync('git', ['-c', 'core.quotepath=false', ...a],   /* [NARR_138_1206] 한글 이름(«…_1206전_…») 이 따옴표 · \354 꼴로 나와 git show 가 못 찾던 것 */ { cwd, encoding: enc, maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
export const stemOf = (p) => { const m = p.match(/^assets\/audio\/_src\/([^/]+)\//); return m ? m[1] : path.basename(p).replace(/\.[^.]+$/, ''); };

export function check(cwd, base, head = 'HEAD') {
  const red = [], ok = [];
  const lines = git(cwd, ['diff', '--name-status', '-M', '--no-color', `${base}...${head}`, '--', 'assets/audio/narration', 'assets/audio/declare', 'assets/audio/_src']).split('\n').filter(Boolean);
  const pastCache = {};
  const pastShas = (stem) => {
    if (pastCache[stem]) return pastCache[stem];
    const dir = `assets/audio/_src/picks/${stem}/past/`; const s = new Set();
    let names = []; try { names = git(cwd, ['ls-tree', '-r', '--name-only', head, '--', dir]).split('\n').filter(Boolean); } catch {}
    for (const n of names) s.add(sha(git(cwd, ['show', `${head}:${n}`], 'buffer')));
    return (pastCache[stem] = s);
  };
  for (const l of lines) {
    const [st, a, b] = l.split('\t');
    if (st[0] === 'D' && AUD.test(a)) red.push(`① 지움 ${a} — 나레이션 소리는 지우지 않는다(되돌릴 것)`);
    else if (st[0] === 'R' && (AUD.test(a) || AUD.test(b))) red.push(`② 이름 바꿈 ${a} → ${b} — 옛 이름을 두고 새 파일은 따로 더할 것`);
    else if (st[0] === 'M' && AUD.test(a)) {
      const old = sha(git(cwd, ['show', `${base}:${a}`], 'buffer')); const stem = stemOf(a);
      if (pastShas(stem).has(old)) ok.push(`덮어씀 ${a} · 옛 판 past 에 있음(${old.slice(0, 12)})`);
      else red.push(`③ 덮어씀 ${a} — 옛 판(${old.slice(0, 12)})이 assets/audio/_src/picks/${stem}/past/ 에 없다 · 같은 PR 에서 옛 파일을 그 폴더로 복사해 남길 것`);
    }
  }
  return { red, ok, n: lines.length };
}

if (process.argv.includes('--selftest')) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'narr-keep-')); const g = (...a) => git(d, a);
  const w = (p, s) => { fs.mkdirSync(path.dirname(path.join(d, p)), { recursive: true }); fs.writeFileSync(path.join(d, p), s); };
  g('init', '-q', '-b', 'main'); g('config', 'user.email', 't@t'); g('config', 'user.name', 't');
  w('assets/audio/narration/01_a.mp3', 'A1'); w('assets/audio/narration/02_b.mp3', 'B1'); w('assets/audio/declare/narr-A.mp3', 'D1'); w('assets/audio/_src/03_c/t1.flac', 'C1'); w('assets/audio/narration/_recorded.json', '{}');
  g('add', '-A'); g('commit', '-qm', 'base');
  let n = 0, good = 0; const t = (name, want, fn) => { g('checkout', '-q', '-B', 'x', 'main'); fn(); g('add', '-A'); g('commit', '-qm', name, '--allow-empty'); const r = check(d, 'main', 'HEAD'); n++; const got = r.red.length ? r.red[0][0] : '초록'; if (got === want) good++; else console.log('✗ 깨 보기', name, '— 기대', want, '받음', got, r.red); };
  t('그대로 = 초록', '초록', () => {});
  t('글 목록만 바꿈 = 초록', '초록', () => w('assets/audio/narration/_recorded.json', '{"x":1}'));
  t('새 파일 더함 = 초록', '초록', () => w('assets/audio/narration/04_d.mp3', 'N1'));
  t('지움 = 빨강', '①', () => fs.rmSync(path.join(d, 'assets/audio/narration/01_a.mp3')));
  t('_src 지움 = 빨강', '①', () => fs.rmSync(path.join(d, 'assets/audio/_src/03_c/t1.flac')));
  t('이름 바꿈 = 빨강', '②', () => fs.renameSync(path.join(d, 'assets/audio/narration/02_b.mp3'), path.join(d, 'assets/audio/narration/02_bb.mp3')));
  t('덮어씀 · past 없음 = 빨강', '③', () => w('assets/audio/narration/01_a.mp3', 'A2'));
  t('덮어씀 · past 에 다른 판 = 빨강', '③', () => { w('assets/audio/narration/01_a.mp3', 'A2'); w('assets/audio/_src/picks/01_a/past/x.mp3', 'ZZ'); });
  t('덮어씀 · 다른 줄 past = 빨강', '③', () => { w('assets/audio/narration/01_a.mp3', 'A2'); w('assets/audio/_src/picks/02_b/past/x.mp3', 'A1'); });
  t('덮어씀 · past 에 옛 판 = 초록', '초록', () => { w('assets/audio/narration/01_a.mp3', 'A2'); w('assets/audio/_src/picks/01_a/past/20261205_aaaa.mp3', 'A1'); });
  t('선언 덮어씀 · past 에 옛 판 = 초록', '초록', () => { w('assets/audio/declare/narr-A.mp3', 'D2'); w('assets/audio/_src/picks/narr-A/past/x.mp3', 'D1'); });
  t('_src 덮어씀 · past 없음 = 빨강', '③', () => w('assets/audio/_src/03_c/t1.flac', 'C2'));
  t('덮어씀 · past 에 한글 이름 옛 판 = 초록', '초록', () => { w('assets/audio/narration/01_a.mp3', 'A2'); w('assets/audio/_src/picks/01_a/past/20261115_1206전_aaaa.mp3', 'A1'); });
  fs.rmSync(d, { recursive: true, force: true });
  console.log(good === n ? `ok narr-keep 깨 보기 ${n}개 맞음` : `narr-keep 깨 보기 빨강 ${n - good}/${n}`); process.exit(good === n ? 0 : 1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const i = process.argv.indexOf('--base');
  const base = i >= 0 ? process.argv[i + 1] : (process.env.GITHUB_BASE_REF ? 'origin/' + process.env.GITHUB_BASE_REF : 'origin/main');
  let r; try { r = check(ROOT, base); } catch (e) { console.log(`✗ [NARR_KEEP_1205] base ${base} 와 대지 못했다 — ${String(e.stderr || e.message).trim().split('\n')[0]}`); process.exit(1); }
  r.red.forEach((x) => console.log('✗', x)); r.ok.forEach((x) => console.log('·', x));
  console.log(r.red.length ? `NARR_KEEP_1205 빨강 ${r.red.length} — 나레이션 소리는 지우기 0 · 덮을 땐 옛 판을 past 에` : `NARR_KEEP_1205 OK — 소리 바뀜 ${r.n}개 · 지움 0 · 이름 바꿈 0 · 덮은 ${r.ok.length}개 옛 판 past 에 있음`);
  process.exit(r.red.length ? 1 : 0);
}
