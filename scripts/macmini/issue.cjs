// [MACMINI_SETUP_1205] 맥미니 예약 검사의 알림 이슈 — 6-0 · 2026-12-05
// 문제가 있으면: 같은 제목 이슈가 없을 때만 새로 열고 저장소 주인을 부른다(알림 한 번).
//                이미 열려 있으면 본문만 고쳐 쓴다(새 알림 없음 · 알림 소음 막기).
// 문제가 없으면: 열린 이슈에 «다시 정상» 한 줄 뒤 닫는다.
// 쓰는 곳: .github/workflows/macmini-nightly.yml · macmini-site-watch.yml (actions/github-script)
module.exports = async function report({ github, context, core }, { title, problems, footer }) {
  const { owner, repo } = context.repo;
  const list = (problems || []).map(s => String(s).trim()).filter(Boolean);
  const open = (await github.rest.issues.listForRepo({ owner, repo, state: 'open', per_page: 100 }))
    .data.filter(i => i.title === title && !i.pull_request && i.user && i.user.type === 'Bot');
  const now = new Date(Date.now() + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' ');
  if (list.length) {
    const lines = list.map(s => '- ' + s).join('\n');
    if (open.length) {
      await github.rest.issues.update({ owner, repo, issue_number: open[0].number,
        body: `마지막 확인 ${now} KST\n\n${lines}\n\n${footer || ''}\n[MACMINI_SETUP_1205]` });
      core.info(`이미 열려 있음 #${open[0].number} · 본문만 고침`);
    } else {
      const r = await github.rest.issues.create({ owner, repo, title,
        body: `@${owner} ${now} KST 확인\n\n${lines}\n\n${footer || ''}\n[MACMINI_SETUP_1205]` });
      core.info(`알림 열음 #${r.data.number}`);
    }
    core.warning(`${title} · ${list.length}건`);
    return 'open';
  }
  for (const i of open) {
    await github.rest.issues.createComment({ owner, repo, issue_number: i.number, body: `다시 정상 · ${now} KST` });
    await github.rest.issues.update({ owner, repo, issue_number: i.number, state: 'closed', state_reason: 'completed' });
    core.info(`다시 정상 · #${i.number} 닫음`);
  }
  return 'ok';
};
