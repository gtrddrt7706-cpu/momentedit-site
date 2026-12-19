// ★[OPEN_NOTICE_1129 2026-11-29 부장 지시 J-1129-49] 오픈 소식 받기(관심 등록) — 스위치 꺼짐 · 공유키 · 동의 · 같은 이메일 한 줄 · 요청 상한 · 꼬리표 거름을 «진짜 코드»로 잰다.
//   GAS handleOpenNotice(consultation-booking.gs)를 떼어 돌리고, Vercel api/open-notice.js 를 가짜 req · res · fetch 로 돌린다.
//   깨 보기: 스위치가 꺼졌는데 받거나 · 동의 없이 받거나 · 같은 이메일이 두 줄이면 빨강.
//   종료 코드: 0 통과 · 1 틀렸다 · 2 재지 못했다
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const require = createRequire(import.meta.url);
let rc = 0; const ok = (m, c, d) => { console.log(`  ${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 200)}`); if (!c) rc = 1; };

const gs = fs.readFileSync(path.join(ROOT, 'automation/consultation/consultation-booking.gs'), 'utf8');
const m = /function handleOpenNotice\(body\) \{ _gsr_\(\);([\s\S]*?\n)\}\n/.exec(gs);
if (!m) { console.log('━━ open-notice — handleOpenNotice 를 못 찾았습니다 · 재지 못했습니다'); process.exit(2); }
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const indexText = index.replace(/<span style="white-space:nowrap">|<\/span>/g, '').replace(/<\/span> <span[^>]*>/g, ' ');   // [ON_TERMS_NOWRAP_1129] 묶음 태그를 걷은 글 — 글자는 docs #174 그대로인지

console.log('━━ open-notice — ① 화면 스위치');
ok('화면 스위치는 날짜로(한국 2026-12-14 부터 · [OPEN_NOTICE_DATE_1214] · 전날 꺼짐 · 당일 켜짐은 open-notice-date.mjs) · 상자는 hidden 으로 시작', /var OPEN_NOTICE_FROM = '2026-12-14';/.test(index) && /<div id="openNotice" class="open-notice" hidden/.test(index));
ok('동의 칸 · 꼬리표(meUtm)를 함께 보낸다', /id="onConsent"/.test(index) && /window\.meUtm/.test(index.slice(index.indexOf('var OPEN_NOTICE_FROM'))));
ok('[J-1129-54 ①] 동의 칸은 미리 체크 없음 · «받기»는 처음 꺼짐 · 체크해야 켜짐', /<input id="onConsent" type="checkbox"(?![^>]*checked)[^>]*>/.test(index) && /<button type="submit" id="onBtn" disabled/.test(index) && /cs\.addEventListener\('change',sync\)/.test(index) && /if\(!cs\.checked\)\{ sync\(\); return; \}/.test(index));
ok('[ON_CHECK_SEAL_1129] 동의 체크 칸은 브랜드 색(accent-color --seal)', /<input id="onConsent"[^>]*accent-color:var\(--seal/.test(index));
ok('[J-1129-54 ①] 동의 문장(광고성 정보) · 작은 글씨 네 줄 · 처리방침 링크', ['모먼트에디트 오픈 소식(광고성 정보)을 이메일로 받는 데 동의해요.', '받는 것: 이메일 주소 · 어디서 보고 오셨는지(링크 꼬리표) · 신청 일시', '쓰는 곳: 오픈 소식 이메일 한 번', '보관: 보내고 바로 지워요 · 늦어도 신청일부터 1년 · 거두시면 바로 지워요', '동의하지 않으셔도 돼요. 그러면 오픈 소식 이메일만 받지 못해요.', 'href="./privacy.html#open-notice"'].every((t) => index.includes(t) || indexText.includes(t)));
ok('[ON_TERMS_NOWRAP_1129] 작은 글 «·» 덩어리는 한 줄로 묶음(괄호 · «1년 ·» 안 갈라짐)', /<span style="white-space:nowrap">· 어디서 보고 오셨는지\(링크 꼬리표\)<\/span>/.test(index) && /<span style="white-space:nowrap">· 늦어도 신청일부터 1년<\/span>/.test(index) && /<span style="white-space:nowrap">· 거두시면 바로 지워요<\/span>/.test(index));
const utmKeep = fs.readFileSync(path.join(ROOT, 'assets/utm-keep.js'), 'utf8');
ok('[J-1129-54 ③] 꼬리표 보관 90일 · 지난 값은 지운다', /KEEP = 90 \* 864e5/.test(utmKeep) && /if \(o\) localStorage\.removeItem\(K\)/.test(utmKeep));
{ // 90일 지난 값을 실제로 지우는가 — 가짜 localStorage 로 돌린다
  const store = new Map([['me_utm_v1', JSON.stringify({ s: 'instagram', m: '', c: '', at: Date.now() - 91 * 864e5 })]]);
  const g = { localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }, location: { search: '' }, URLSearchParams };
  g.window = g; new Function('window', 'localStorage', 'location', 'URLSearchParams', utmKeep)(g, g.localStorage, g.location, URLSearchParams);
  const goneOnOpen = !store.has('me_utm_v1');   // [3-1 교차 ②] 꼬리표 없는 주소로 열기만 해도 지워진다(meUtm 을 부르기 전)
  const v = g.meUtm();
  ok('[J-1129-54 ③] 91일 된 꼬리표는 페이지를 열기만 해도 지워지고 읽히지 않는다', goneOnOpen && v.source === '', [goneOnOpen, v]);
  const keep = new Map([['me_utm_v1', JSON.stringify({ s: 'naver', m: '', c: '', at: Date.now() - 89 * 864e5 })]]);
  const g2 = { localStorage: { getItem: (k) => (keep.has(k) ? keep.get(k) : null), setItem: (k, v2) => keep.set(k, v2), removeItem: (k) => keep.delete(k) }, location: { search: '' }, URLSearchParams };
  g2.window = g2; new Function('window', 'localStorage', 'location', 'URLSearchParams', utmKeep)(g2, g2.localStorage, g2.location, URLSearchParams);
  ok('[J-1129-54 ③] 89일 된 꼬리표는 그대로 남는다', keep.has('me_utm_v1') && g2.meUtm().source === 'naver');
}
const priv = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8');
ok('[J-1129-54 ②] 처리방침 01 · 02 · 03 · 쿠키 · 위탁에 오픈 소식 문장', ['<strong>오픈 소식 받기 (선택 · 별도 동의)</strong> 이메일 주소, 유입 경로 꼬리표(utm_source · utm_medium · utm_campaign), 신청 일시, 수신 동의 일시', '<strong>오픈 소식 안내</strong> · 오픈 일정이 정해졌을 때 이메일 1회 발송(광고성 정보 · 수신 동의한 분께만), 어떤 경로로 알게 되셨는지 집계(개인 식별 불가 형태)', '«오픈 소식 받기»에 동의한 분께만 오픈 소식 이메일을 한 번 보내며, 이 동의는 언제든 메일의 수신 거부 링크나 contact@momentedit.kr로 거둘 수 있습니다.', '오픈 소식 발송 뒤 지체 없이 파기(발송 전이라도 신청일부터 1년이 지나면 파기) · 동의를 거두면 즉시 파기', '이용자 기기의 브라우저 저장소에 <strong>최대 90일</strong> 저장하며', 'Drive · Gmail(메일 발송)', 'id="open-notice"'].every((t) => priv.includes(t)));

console.log('━━ open-notice — ② GAS handleOpenNotice · 확인 메일 · 수신 거부 · 오픈 메일 · 1년 파기');
// handleOpenNotice 부터 «관리자 — 리드 목록» 앞까지(오픈 소식 도우미 묶음 [OPEN_NOTICE_MAIL_1129])를 통째로 떼어 돌린다
const gsA = gs.indexOf('function handleOpenNotice(body)'), gsB = gs.indexOf('// 관리자 — 리드 목록', gsA);
if (gsA < 0 || gsB < 0) { console.log('━━ open-notice — 오픈 소식 묶음 경계를 못 찾았습니다 · 재지 못했습니다'); process.exit(2); }
const chunk = gs.slice(gsA, gsB);
function makeSheet() {
  const rows = [];
  const cell = (r, c) => ((rows[r - 1] || [])[c - 1] ?? '');
  return { rows, appendRow: (r) => rows.push(r.slice()), getLastRow: () => rows.length,
    getRange: (r0, c0, nr = 1, nc = 1) => ({
      getValue: () => cell(r0, c0),
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(r0 + i, c0 + j))),
      setValues: (v) => v.forEach((row, i) => row.forEach((x, j) => { rows[r0 - 1 + i][c0 - 1 + j] = x; })) }) };
}
function makeWorld(props) {
  let sheet = null; const cache = new Map(), mails = []; let tok = 0;
  const W = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null) }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (cache.has(k) ? cache.get(k) : null), put: (k, v) => cache.set(k, String(v)) }) },
    Utilities: { formatDate: () => '2026112917' },
    SpreadsheetApp: { getActive: () => ({ getSheetByName: () => sheet, insertSheet: () => { sheet = makeSheet(); return sheet; } }) },
    GmailApp: { sendEmail: (to, subject, txt, o) => mails.push({ to, subject, html: (o && o.htmlBody) || '' }) },
    PG: { LIVE: 'PURGE_LIVE' }, Logger: { log: () => {} }, CONFIG: { EXEC_URL: 'https://gas.example/exec' }, SYS: { FROM_NAME: 'Moment Edit' },
    _gsr_: () => {}, _requireAdmin: () => {}, _shortHash: (s) => String(s), fmtKST: () => '2026-11-29 17:00', _deFormula: (v) => v, _lockedAppend: (sh, r) => sh.appendRow(r),
    makeToken: () => 'tok' + (++tok) + 'abcdefghijklmnop', sign_: (id, a) => 'S' + a + id, verifySig_: (id, a, sig) => sig === 'S' + a + id, _btnStr_: (v) => (typeof v === 'string' ? v : ''),
    infoPage: (t) => ({ page: 'info', t }), _mailConfirmPage_: (t, d, b, payload) => ({ page: 'confirm', t, payload }),
    esc: (s) => String(s), safeAttr: (s) => String(s), smallP: (h) => '<p>' + h + '</p>', emailShell: (h, inner) => '<h1>' + h + '</h1>' + inner,
  };
  const api = new Function(...Object.keys(W), chunk + '\nreturn { handleOpenNotice, _openNoticeOffPage_, _openNoticeOffRun_, openNoticeSendAll, purgeOpenNotice };')(...Object.values(W));
  return { ...api, call: (b) => api.handleOpenNotice(b), get rows() { return sheet ? sheet.rows : []; }, mails, props };
}
{
  const off = makeWorld({ AI_HANDOFF_SECRET: 'k' });
  const r = off.call({ secret: 'k', email: 'a@b.co', consent: true });
  ok('스위치 꺼짐이면 받지 않는다(줄 0 · 메일 0)', r.ok === false && off.rows.length === 0 && off.mails.length === 0, r);
  const on = makeWorld({ AI_HANDOFF_SECRET: 'k', OPEN_NOTICE_ON: 'true' });
  ok('공유키가 틀리면 거절', on.call({ secret: 'x', email: 'a@b.co', consent: true }).error === 'unauthorized');
  ok('동의가 없으면 거절', on.call({ secret: 'k', email: 'a@b.co' }).ok === false && on.rows.length === 0);
  const a = on.call({ secret: 'k', email: 'A@B.co', consent: true, utm: 'Instagram / Social / Profile<script>' });
  ok('켜면 한 줄 · 머리 줄 + 이메일 소문자 · 꼬리표 거름 · 동의 · 대기 · 번호', a.ok === true && !a.already && on.rows.length === 2 && on.rows[1][1] === 'a@b.co' && on.rows[1][2] === 'instagram / social / profilescript' && on.rows[1][3] === '동의' && on.rows[1][4] === '대기' && on.rows[1][5].length === 16, on.rows);
  const cm = on.mails[0] || {};
  ok('[J-1129-54 ④] 신청 확인 메일 한 통 · 제목에 «(광고)» 없음 · 보낸 곳 · 동의 일시 · 거두기 링크(서명)', on.mails.length === 1 && cm.to === 'a@b.co' && !/광고/.test(cm.subject) && /contact@momentedit\.kr/.test(cm.html) && /수신 동의\) 일시 · 2026-11-29 17:00/.test(cm.html) && cm.html.includes('action=onoff&id=' + on.rows[1][5] + '&sig=Sonoff' + on.rows[1][5]), cm);
  const again = on.call({ secret: 'k', email: 'a@b.co', consent: true });
  ok('같은 이메일은 한 줄만 · 답에 already · 확인 메일 다시 안 감', again.ok === true && again.already === true && on.rows.length === 2 && on.mails.length === 1, again);
  on.call({ secret: 'k', email: 'a@b.co', consent: true });
  const cap = on.call({ secret: 'k', email: 'a@b.co', consent: true });
  ok('같은 이메일 한 시간 3번 넘으면 «몰림»(B1)', cap.ok === false && cap.ecode === 'B1', cap);

  // 수신 거부 — 링크(GET)는 확인 화면만 · 단추 뒤에 지움 · 처리 결과 메일
  const id = on.rows[1][5];
  ok('수신 거부: 서명이 틀리면 «링크가 올바르지 않습니다»', on._openNoticeOffPage_({ id, sig: 'x' }).page === 'info' && on.rows[1][1] === 'a@b.co');
  const pg = on._openNoticeOffPage_({ id, sig: 'Sonoff' + id });
  ok('수신 거부: 링크를 열면 확인 화면만 · 아직 안 지움', pg.page === 'confirm' && pg.payload.action === 'onoff' && on.rows[1][1] === 'a@b.co', pg);
  const run = on._openNoticeOffRun_({ id, sig: 'Sonoff' + id });
  const rm = on.mails[on.mails.length - 1];
  ok('수신 거부: «그만 받기» 뒤 이메일 · 꼬리표 지움 · 처리 결과 메일 한 통', run.ok === true && on.rows[1][1] === '' && on.rows[1][2] === '' && on.rows[1][4] === '거부 · 파기' && on.mails.length === 2 && rm.to === 'a@b.co' && /수신 거부/.test(rm.subject), { run, row: on.rows[1] });

  // 오픈 소식 메일 — 시험 모드는 안 보냄 · 켜면 «(광고)» 제목 · 수신 거부 링크 · 보낸 뒤 지움
  on.call({ secret: 'k', email: 'c@d.co', consent: true }); const n0 = on.mails.length;
  const dry = on.openNoticeSendAll();
  ok('오픈 메일: OPEN_NOTICE_SEND_LIVE 꺼짐이면 안 보내고 안 지움(대상 수만)', dry.live === false && dry.targets === 1 && on.mails.length === n0 && on.rows[2][1] === 'c@d.co', dry);
  on.props.OPEN_NOTICE_SEND_LIVE = 'true';
  const sent = on.openNoticeSendAll(); const om = on.mails[on.mails.length - 1];
  ok('[J-1129-54 ④] 오픈 메일: 제목 맨 앞 «(광고)» · 보낸 곳 · 수신 거부 링크 · 거둔 사람에겐 안 감', sent.sent === 1 && om.to === 'c@d.co' && /^\(광고\) /.test(om.subject) && /contact@momentedit\.kr/.test(om.html) && /action=onoff/.test(om.html) && /수신 거부/.test(om.html), { sent, om });
  ok('오픈 메일: 보낸 뒤 이메일 · 꼬리표 지움(상태 «보냄 · 파기»)', on.rows[2][1] === '' && on.rows[2][2] === '' && on.rows[2][4] === '보냄 · 파기', on.rows[2]);

  // 1년 파기 — PURGE_LIVE='Y' 전에는 건수만
  const old = makeWorld({ AI_HANDOFF_SECRET: 'k', OPEN_NOTICE_ON: 'true' });
  old.call({ secret: 'k', email: 'e@f.co', consent: true }); old.rows[1][0] = '2025-01-02 10:00';
  old.call({ secret: 'k', email: 'g@h.co', consent: true });   // 오늘 신청(fmtKST 가짜 = 2026-11-29) → 남는다
  ok('1년 파기: PURGE_LIVE 전에는 세기만(대상 1 · 안 지움)', old.purgeOpenNotice() === 1 && old.rows[1][1] === 'e@f.co');
  old.props.PURGE_LIVE = 'Y';
  ok('1년 파기: 켜면 1년 지난 줄만 지움', old.purgeOpenNotice() === 1 && old.rows[1][1] === '' && old.rows[1][4] === '1년 지남 · 파기' && old.rows[2][1] === 'g@h.co', old.rows);
}

console.log('━━ open-notice — ③ Vercel api/open-notice.js');
async function callApi(body, env, gasReply) {
  const keep = { ...process.env }; Object.assign(process.env, env);
  for (const k of Object.keys(require.cache)) if (/\/api\//.test(k)) delete require.cache[k];
  const sentBodies = []; const oldFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => { sentBodies.push(JSON.parse(o.body)); return { ok: true, json: async () => gasReply }; };
  const h = require(path.join(ROOT, 'api/open-notice.js'));
  const raw = JSON.stringify(body); const ev = {};
  const req = { method: 'POST', headers: { 'x-forwarded-for': '1.2.3.' + Math.floor(Math.random() * 250) }, socket: {}, on: (n, f) => { (ev[n] = ev[n] || []).push(f); }, destroy() {} };
  let out = { code: 0, j: null };
  const res = { statusCode: 200, setHeader() {}, end: (s) => { out = { code: res.statusCode, j: JSON.parse(s) }; } };
  const p = h(req, res); setImmediate(() => { (ev.data || []).forEach((f) => f(raw)); (ev.end || []).forEach((f) => f()); }); await p;
  globalThis.fetch = oldFetch; for (const k of Object.keys(process.env)) if (!(k in keep)) delete process.env[k]; Object.assign(process.env, keep);
  return { ...out, sent: sentBodies };
}
{
  const env = { HANDOFF_WEBHOOK_URL: 'https://gas.example/exec', HANDOFF_SECRET: 'k', VERCEL_ENV: 'production' };
  const a = await callApi({ email: 'a@b.co', consent: true, utm: 'instagram / social / profile' }, env, { ok: true });
  ok('동의 · 이메일이 맞으면 GAS 로 openNotice · 공유키 · 꼬리표를 넘긴다', a.code === 200 && a.j.ok === true && a.sent[0] && a.sent[0].action === 'openNotice' && a.sent[0].secret === 'k' && a.sent[0].utm === 'instagram / social / profile', a);
  const b = await callApi({ email: 'a@b.co' }, env, { ok: true });
  ok('동의가 없으면 400 · GAS 로 안 보낸다', b.code === 400 && b.sent.length === 0, b);
  const d = await callApi({ email: 'a@b.co', consent: true }, env, { ok: true, already: true });
  ok('[J-1129-54] 이미 신청한 이메일이면 already 를 화면까지 넘긴다', d.code === 200 && d.j.ok === true && d.j.already === true, d.j);
  const c = await callApi({ email: 'a@b.co', consent: true }, env, { ok: false, error: '지금은 오픈 소식 신청을 받지 않아요.', ecode: 'B3' });
  ok('GAS 스위치 꺼짐 답은 그대로(코드 B3)', c.j.ok === false && c.j.ecode === 'B3', c.j);
}
console.log(rc ? '━━ open-notice — 빨강 [OPEN_NOTICE_1129]' : '━━ open-notice — 통과 [OPEN_NOTICE_1129]'); process.exit(rc);
