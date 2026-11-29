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

console.log('━━ open-notice — ① 화면 스위치');
ok('화면 스위치 OPEN_NOTICE_ON = false · 상자는 hidden', /var OPEN_NOTICE_ON = false;/.test(index) && /<div id="openNotice" class="open-notice" hidden/.test(index));
ok('동의 칸 · 꼬리표(meUtm)를 함께 보낸다', /id="onConsent"/.test(index) && /window\.meUtm/.test(index.slice(index.indexOf('OPEN_NOTICE_ON = false'))));

console.log('━━ open-notice — ② GAS handleOpenNotice');
function makeWorld(props) {
  const rows = []; let sheet = null; const cache = new Map();
  const W = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null) }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (cache.has(k) ? cache.get(k) : null), put: (k, v) => cache.set(k, String(v)) }) },
    Utilities: { formatDate: () => '2026112917' },
    SpreadsheetApp: { getActive: () => ({ getSheetByName: () => sheet, insertSheet: () => { sheet = { appendRow: (r) => rows.push(r), getLastRow: () => rows.length, getRange: (r0, c, n) => ({ getValues: () => rows.slice(r0 - 1, r0 - 1 + n).map((x) => [x[c - 1]]) }) }; return sheet; } }) },
    _gsr_: () => {}, _shortHash: (s) => String(s).length, fmtKST: () => '2026-11-29 17:00', _deFormula: (v) => v, _lockedAppend: (sh, r) => sh.appendRow(r),
  };
  const fn = new Function(...Object.keys(W), 'body', m[1]);
  return { call: (b) => fn(...Object.values(W), b), rows };
}
{
  const off = makeWorld({ AI_HANDOFF_SECRET: 'k' });
  const r = off.call({ secret: 'k', email: 'a@b.co', consent: true });
  ok('스위치 꺼짐이면 받지 않는다(줄 0)', r.ok === false && off.rows.length === 0, r);
  const on = makeWorld({ AI_HANDOFF_SECRET: 'k', OPEN_NOTICE_ON: 'true' });
  ok('공유키가 틀리면 거절', on.call({ secret: 'x', email: 'a@b.co', consent: true }).error === 'unauthorized');
  ok('동의가 없으면 거절', on.call({ secret: 'k', email: 'a@b.co' }).ok === false && on.rows.length === 0);
  const a = on.call({ secret: 'k', email: 'A@B.co', consent: true, utm: 'Instagram / Social / Profile<script>' });
  ok('켜면 한 줄 · 머리 줄 + 이메일 소문자 · 꼬리표 거름', a.ok === true && on.rows.length === 2 && on.rows[1][1] === 'a@b.co' && on.rows[1][2] === 'instagram / social / profilescript', on.rows);
  const again = on.call({ secret: 'k', email: 'a@b.co', consent: true });
  ok('같은 이메일은 한 줄만(답은 같게)', again.ok === true && on.rows.length === 2, on.rows.length);
  on.call({ secret: 'k', email: 'a@b.co', consent: true });
  const cap = on.call({ secret: 'k', email: 'a@b.co', consent: true });
  ok('같은 이메일 한 시간 3번 넘으면 «몰림»(B1)', cap.ok === false && cap.ecode === 'B1', cap);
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
  const c = await callApi({ email: 'a@b.co', consent: true }, env, { ok: false, error: '지금은 오픈 소식 신청을 받지 않아요.', ecode: 'B3' });
  ok('GAS 스위치 꺼짐 답은 그대로(코드 B3)', c.j.ok === false && c.j.ecode === 'B3', c.j);
}
console.log(rc ? '━━ open-notice — 빨강 [OPEN_NOTICE_1129]' : '━━ open-notice — 통과 [OPEN_NOTICE_1129]'); process.exit(rc);
