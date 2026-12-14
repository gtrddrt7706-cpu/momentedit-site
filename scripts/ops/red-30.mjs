// ★[RED30_1214] 30분 넘은 빨강 세기 — 총회 3번(CEO 12/13 22:49 · «나머지 진행» 12/14 13:40) · Claude 사용량 0 · 읽기만.
//   GitHub 쪽 빨강 셋을 센다: ① main 워크플로마다 마지막 실행이 실패 ② main 머리 커밋의 실패 검사 ③ 열린 PR 머리 커밋의 실패 검사.
//   «30분 넘음» = 실패로 끝난 시각이 지금보다 30분 넘게 앞. 쓰기 0(이슈 · 댓글 · 다시 돌리기 없음) · 결과는 요약 + red-30.json 하나.
//   docs 저장소는 비공개라 기본 토큰으로 못 읽는다 — 여기서는 site 만 센다.
const TOKEN = process.env.GITHUB_TOKEN;
const REPO = process.env.GITHUB_REPOSITORY;
const LIMIT_MIN = 30;
const now = Date.now();
const api = async (path) => {
  const r = await fetch('https://api.github.com/repos/' + REPO + '/' + path, {
    headers: { authorization: 'Bearer ' + TOKEN, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
  });
  if (!r.ok) throw new Error(path + ' → ' + r.status);
  return r.json();
};
const ageMin = (t) => Math.round((now - Date.parse(t)) / 60000);
const items = [];
const BAD = new Set(['failure', 'timed_out', 'startup_failure']);

// ① main 워크플로마다 마지막 끝난 실행 — 워크플로 목록 → 워크플로마다 1건(3-1 13:58: 최근 100건만 읽으면 하루 한 번 도는 일이 밀려 빠진다)
const wfs = (await api('actions/workflows?per_page=100')).workflows.filter((w) => w.state === 'active');
for (const w of wfs) {
  const r = (await api('actions/workflows/' + w.id + '/runs?branch=main&status=completed&per_page=1')).workflow_runs[0];
  if (r && BAD.has(r.conclusion) && ageMin(r.updated_at) > LIMIT_MIN) {
    items.push({ kind: 'workflow', name: r.name, event: r.event, run: r.id, url: r.html_url, since: r.updated_at, age_min: ageMin(r.updated_at) });
  }
}

// ② ③ 머리 커밋의 실패 검사
const checkFails = async (sha, where) => {
  const cr = (await api('commits/' + sha + '/check-runs?per_page=100')).check_runs;
  for (const c of cr) {
    if (BAD.has(c.conclusion) && c.completed_at && ageMin(c.completed_at) > LIMIT_MIN) {
      items.push({ kind: where.kind, pr: where.pr, name: c.name, sha: sha.slice(0, 8), url: c.html_url, since: c.completed_at, age_min: ageMin(c.completed_at) });
    }
  }
};
const main = await api('commits/main');
await checkFails(main.sha, { kind: 'main' });
const prs = [];
for (let page = 1; page <= 10; page++) {   // 열린 PR 100개 넘어도 다 본다(쪽 넘김)
  const got = await api('pulls?state=open&per_page=100&page=' + page);
  prs.push(...got);
  if (got.length < 100) break;
}
for (const p of prs) await checkFails(p.head.sha, { kind: 'pr', pr: p.number });

items.sort((a, b) => b.age_min - a.age_min);
const fresh = items.filter((i) => i.age_min <= 24 * 60).length;   // 오래 묵은 PR 빨강에 오늘 것이 묻히지 않게 따로 센다
const out = { at: new Date(now).toISOString(), repo: REPO, limit_min: LIMIT_MIN, count: items.length, count_24h: fresh, by_kind: {
  workflow: items.filter((i) => i.kind === 'workflow').length,
  main: items.filter((i) => i.kind === 'main').length,
  pr: items.filter((i) => i.kind === 'pr').length,
}, items };
const fs = await import('node:fs');
fs.writeFileSync('red-30.json', JSON.stringify(out, null, 1));
const lines = ['## 30분 넘은 빨강 ' + out.count + '건 · 그중 24시간 안 ' + out.count_24h + '건', '', '워크플로 ' + out.by_kind.workflow + ' · main 검사 ' + out.by_kind.main + ' · 열린 PR 검사 ' + out.by_kind.pr, ''];
if (items.length) {
  lines.push('| 종류 | 이름 | PR | 지난 분 |', '|---|---|---|---|');
  for (const i of items) lines.push('| ' + i.kind + ' | ' + String(i.name).replace(/\|/g, '/') + ' | ' + (i.pr ? '#' + i.pr : '') + ' | ' + i.age_min + ' |');
}
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
console.log(lines.join('\n'));
