// 모먼트에디트 · 오픈 소식 받기(관심 등록) 접수 (Vercel 서버리스) [OPEN_NOTICE_1129]
// 홈 «오픈 소식 받기»에서 동의 후 남긴 이메일 · 유입 꼬리표를 GAS 로 전달 → «오픈알림» 시트에 한 줄.
//   ★기본 꺼짐: 화면 스위치(index.html OPEN_NOTICE_ON)와 GAS 스크립트 속성 OPEN_NOTICE_ON 이 둘 다 켜져야 받는다.
//   켜기 전에 처리방침에 수집 항목(이메일 · 유입 꼬리표) · 목적 · 보관 기간을 먼저 적는다.
// 환경변수: HANDOFF_WEBHOOK_URL (GAS /exec URL · 없으면 503) · HANDOFF_SECRET (GAS AI_HANDOFF_SECRET 와 같은 값 · 무단 호출 차단)

module.exports = async (req, res) => {
  const out = (code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); return res.end(JSON.stringify(obj)); };
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return out(405, { error: 'method_not_allowed' }); }
  if (!require('./_ratelimit')(req, 3, 15)) return out(429, { error: 'rate_limited', message: '요청이 몰렸어요 · 잠시 뒤 다시 해 주세요', ecode: 'B1' });
  /* [PREVIEW_GUARD_API] 미리보기에서는 운영 시트에 넣지 않는다 */
  if (require('./_livehook').isPreview()) return out(503, { error: 'preview', message: '미리보기에서는 받지 않아요', ecode: 'B3' });
  const hook = require('./_livehook')();
  if (!hook || !/^https:\/\//.test(hook)) return out(503, { error: 'unconfigured', message: '지금은 받을 수 없어요', ecode: 'B3' });
  try {
    const body = await readJson(req);
    const email = String((body && body.email) || '').trim().toLowerCase().slice(0, 80);
    const consent = !!(body && body.consent === true);
    const utm = String((body && body.utm) || '').toLowerCase().replace(/[^a-z0-9_.\- /]/g, '').replace(/\s+/g, ' ').trim().slice(0, 130);   // [UTM_KEEP_1129] 꼬리표만
    const hp = String((body && body.hp) || '').slice(0, 80);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return out(400, { error: 'invalid', message: '이메일 주소를 다시 확인해 주세요.' });
    if (!consent) return out(400, { error: 'consent_required', message: '오픈 소식을 받으려면 동의가 필요해요.' });

    let j = null, httpOk = false;
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000);
      try {
        const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'openNotice', email, consent: true, utm, hp, secret: process.env.HANDOFF_SECRET || undefined }), signal: ctl.signal });
        httpOk = r.ok; try { j = await r.json(); } catch (e) { j = null; }
      } finally { clearTimeout(t); }
    } catch (e) { console.error('open_notice_forward_fail', e && e.message); return out(502, { error: 'forward_failed', message: '연결이 끊겼어요 · 다시 해 주세요', ecode: 'B6' }); }
    if (httpOk && j && j.ok === true) return out(200, j.already ? { ok: true, already: true } : { ok: true });   // [J-1129-54] 이미 신청한 이메일이면 화면이 «이미 신청하셨어요»
    if (!j) return out(502, { error: 'bad_reply', message: '서버가 잠깐 멈췄어요 · 다시 해 주세요', ecode: 'B7' });
    return out(200, { ok: false, error: String(j.error || '받지 못했어요').slice(0, 120), ecode: /^B\d$/.test(String(j.ecode || '')) ? j.ecode : 'B4' });
  } catch (err) {
    console.error('open_notice_exception', err && err.message);
    return out(500, { error: 'server_error', message: '서버에서 오류가 났어요 · 다시 해 주세요', ecode: 'B9' });
  }
};

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 4000) { req.destroy(); reject(new Error('payload_too_large')); } });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
