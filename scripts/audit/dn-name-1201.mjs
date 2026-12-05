#!/usr/bin/env node
/* ★[DN_NAME_1201 · DN_JOIN_WAV_1201 J-1129-201 · 4-1 API 뼈대 초안 시험 · 7-8 · 2026-12-05] 성혼 선언 이름판 만들기 _dnMake_(80_production.gs)
   진짜 GAS 를 불러 타입캐스트(UrlFetchApp) · 드라이브만 흉내 낸다 — 열쇠 없음 · 실제 발송 0.
   ① 날짜 읽는 법(유월 · 시월 · 일 일 · 삼십 일 · 이천삼십일 년) · 못 읽는 날짜는 ''
   ② 설정 없음 — 열쇠 · 성우 · 본문 순서 · 안과 안 맞는 순서(이름 · 날짜 자리)
   ③ 만들기(안 A · 날짜 든 dn): 토막 글 · 보낸 꼴(wav · 0.90 · -19 · 성우) · 이은 길이 = 이름 + 무음 0.16초 + 본문 + 날짜 + 맺음 · 순서 · 머리 · «AI» 폴더 «이름판 · …» · 비용 «이름판»
   ④ 같은 글이면 다시 안 만든다(글자 0) · 이름이 바뀌면 새로 만든다
   ⑤ 나뉜 안(C): dn = 이름만 · dn2 = 날짜만
   ⑥ split 모드(두 토막 + 무음 0.3) · mark 모드(쉼 표시 글 · 이름 속 표시 글자는 뺌) · 읽는 법 고침(readG)
   ⑦ 실패: 402 거절 · 시간 초과 · mp3 응답 · 표본율 다름 · 본문 파일 못 엶 → 파일 0 · ok:false
   ⑧ 감정 칸은 DN_EMOTION=preset 일 때만 · 실제 발송 0(타입캐스트 TTS 주소 말고 0 · 메일 0)
   ⑩ 토막 꼭대기 [DN_PEAK_1205] — 0.89(−1 dBFS) 넘으면 실패 · 파일 0 · 셈은 함 · 16 · 24 · 32비트 실수 재기
   ⑪ 설정 넣기 [DN_CFG_SET_1205] — 탭 만들기 · 허용 키만 · 값 칸 바로 비움 · 로그 · 결과 · 돌려주는 값에 값 없음 · 첫 줄 _requireAdmin
   ⑨ 하루 상한 [DN_DAY_MAX_1205] — 부부당 · 전체 · 넘으면 V1 · 다시 안 만드는 판은 안 셈 · 실패도 셈 · 날이 바뀌면 새로
   깨 보기: MUT=cfgtc(TYPECAST_API_KEY 를 허용 목록에 다시 넣음) · cfgnofmt(탭을 일반 텍스트로 안 둠) · cfgraw(getValues) · cfgkey(허용 밖 키 이름을 반환에) · cfgany(허용 밖 키도 넣음) · cfglog(값을 로그에) · cfgkeep(값 칸 안 비움) → ⑪ 빨강 · MUT=nopeak(꼭대기 안 잼) → ⑩ 빨강 · MUT=nocap(상한 없음) → ⑨ 빨강 · MUT=nogap(이름 뒤 무음 0) → ③ 빨강 · MUT=nofmt(꼴 검사 없음) → ⑦ 빨강 · MUT=nocache → ④ 빨강
   종료 코드 0 통과 · 1 실패 */
import crypto from 'node:crypto';
import fs from 'node:fs'; import vm from 'node:vm';
import { loadGas } from './gas-lint.mjs';

let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
const { sandbox: G, errors } = loadGas();
if (errors.length) { console.log('FAIL GAS 로드 — ' + errors[0].file + ': ' + errors[0].message); process.exit(1); }

/* wav 바이트(GAS 꼴 · -128 ~ 127) — 표본마다 같은 값 v(16비트 작은 끝) */
const sb = (x) => (x > 127 ? x - 256 : x);
function wav(sec, v, sr = 48000, bits = 16, ch = 1) {
  const ba = ch * bits / 8, n = Math.round(sec * sr) * ba, b = new Array(44 + n);
  const w = (o, val, k) => { for (let i = 0; i < k; i++) { b[o + i] = sb(val % 256); val = Math.floor(val / 256); } }, ws = (o, s) => { for (let i = 0; i < 4; i++) b[o + i] = s.charCodeAt(i); };
  ws(0, 'RIFF'); w(4, 36 + n, 4); ws(8, 'WAVE'); ws(12, 'fmt '); w(16, 16, 4); w(20, 1, 2); w(22, ch, 2); w(24, sr, 4); w(28, sr * ba, 4); w(32, ba, 2); w(34, bits, 2); ws(36, 'data'); w(40, n, 4);
  for (let i = 0; i < n; i++) b[44 + i] = (i % 2 === 0) ? v : 0;
  return b;
}
function wavAmp(sec, amp, bits = 16, af = 1) {   // [DN_PEAK_1205] 표본 하나를 amp(0 ~ 1)로 · 나머지 0
  const by = bits / 8, n = Math.round(sec * 48000) * by, b = wav(0, 0, 48000, bits); b.length = 44 + n; for (let i = 44; i < 44 + n; i++) b[i] = 0;
  const put = (o, x, k) => { for (let i = 0; i < k; i++) { b[o + i] = sb(x % 256); x = Math.floor(x / 256); } };
  put(4, 36 + n, 4); put(40, n, 4); put(20, af, 2); put(32, by, 2); put(34, bits, 2); put(28, 48000 * by, 4);
  if (af === 3) { const dv = new DataView(new ArrayBuffer(4)); dv.setFloat32(0, -amp, true); for (let k = 0; k < 4; k++) b[44 + by * 10 + k] = sb(dv.getUint8(k)); }
  else { const full = 2 ** (bits - 1); let v = Math.round(-amp * full); if (v < 0) v += full * 2; put(44 + by * 10, v, by); }
  return b;
}
const u32 = (b, o) => ((b[o] & 255) | ((b[o + 1] & 255) << 8) | ((b[o + 2] & 255) << 16)) + (b[o + 3] & 255) * 16777216;
const s4 = (b, o) => String.fromCharCode(b[o] & 255, b[o + 1] & 255, b[o + 2] & 255, b[o + 3] & 255);

/* 흉내 — 속성 · 드라이브 · 타입캐스트 */
let PROPS = {}, CALLS = [], MODE = 'ok', CHAR = [], MAILS = 0, NID = 0;
const AI = [], BODY = {};
G.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in PROPS ? PROPS[k] : null), setProperty: (k, v) => { PROPS[k] = String(v); }, deleteProperty: (k) => { delete PROPS[k]; }, getProperties: () => ({ ...PROPS }) }) };
G.Utilities = Object.assign({}, G.Utilities, {
  sleep: () => {}, Charset: { UTF_8: 'utf8' }, DigestAlgorithm: { SHA_256: 'sha256' },
  computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map(sb),
  base64EncodeWebSafe: (arr) => Buffer.from(arr.map((x) => x & 255)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
  newBlob: (bytes, mime, name) => ({ bytes, mime, name }),
});
const aiDir = { getFilesByName: (nm) => { const a = process.env.MUT === 'nocache' ? [] : AI.filter((f) => f.name === nm); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
  createFile: (blob) => { const f = { id: 'AI_' + (++NID), name: blob.name, bytes: blob.bytes, mime: blob.mime, getId() { return this.id; } }; AI.push(f); return f; } };
G._vcAiFolder = () => aiDir;
G.DriveApp = { getFileById: (id) => { if (!BODY[id]) throw new Error('no file ' + id); return { getBlob: () => ({ getBytes: () => BODY[id] }) }; } };
G._vcCharLog = (n, surface) => { CHAR.push([n, surface]); };
G.MailApp = { sendEmail: () => { MAILS++; } }; G.GmailApp = { sendEmail: () => { MAILS++; } };
const TTS = { name: 1.2, date: 1.5 };   // 토막 길이(초)
G.UrlFetchApp = { fetch: (url, o) => {
  const j = JSON.parse(o.payload || '{}'); CALLS.push({ url, j, key: o.headers && o.headers['X-API-KEY'] });
  if (MODE === 'timeout') throw new Error('Timeout: ' + url);
  if (MODE === 'loud' || MODE === 'edge') { const amp = MODE === 'loud' ? 0.95 : 0.88; const by = wavAmp(1.2, amp); return { getResponseCode: () => 200, getContentText: () => '', getBlob: () => ({ getBytes: () => by }) }; }
  const isDate = /년 .*일,$/.test(j.text), bytes = MODE === 'mp3' ? [73, 68, 51, 4, 0, 0, 0, 0, 0, 0] : wav(isDate ? TTS.date : TTS.name, isDate ? 3 : 1, MODE === 'sr44' ? 44100 : 48000);
  const code = MODE === '402' ? 402 : 200;
  return { getResponseCode: () => code, getContentText: () => (code === 200 ? '' : '{"detail":"credit"}'), getBlob: () => ({ getBytes: () => bytes }) };
} };
/* [DN_CFG_SET_1205] 깨 보기 — 진짜 소스의 dnConfigSetMe 를 바꿔 같은 세계에서 다시 정의한다 */
{ const M = { cfgany: ['if (DN_CFG_KEYS.indexOf(k) < 0) {', 'if (false) {'], cfglog: ["' — ' + msg);", "' — ' + msg + ' ' + v);"], cfgkeep: ['sh.getRange(row, 2).clearContent(); ', ''], cfgnofmt: ["sh = ss.insertSheet(DN_CFG_TAB); sh.getRange('A:B').setNumberFormat('@');", 'sh = ss.insertSheet(DN_CFG_TAB);'], cfgraw: ['.getDisplayValues();', '.getValues();'], cfgkey: ["skip.push({ row: row, why: 'notAllowed' });", "skip.push({ row: row, key: k, why: 'notAllowed' });"] }[process.env.MUT];
  if (M) { const src = fs.readFileSync(new URL('../../automation/platform/80_production.gs', import.meta.url), 'utf8'); const a0 = src.indexOf('function dnConfigSetMe()'), a1 = src.indexOf('function _dnCfgJsonOk_'); const fn = src.slice(a0, a1);
    if (!fn.includes(M[0])) { console.log('FAIL 깨 보기 자리를 못 찾음 ' + process.env.MUT); process.exit(1); } vm.runInContext(fn.replace(M[0], M[1]), G); } }
if (process.env.MUT === 'cfgtc') vm.runInContext("DN_CFG_KEYS.unshift('TYPECAST_API_KEY');", G);   // [DN_CFG_SET_1205 4-1] 열쇠를 목록에 다시 넣으면 ⑪ 빨강
if (process.env.MUT === 'nopeak') G._dnPeak_ = () => 0;
if (process.env.MUT === 'nocap') G._dnDayTake_ = () => '';
if (process.env.MUT === 'nogap') { const j0 = G._dnJoin_; G._dnJoin_ = (parts) => j0(parts.filter((p) => p.wav)); }
if (process.env.MUT === 'nofmt') { const w0 = G._dnWav_; G._dnWav_ = (b) => { const r = w0(b); if (r) r.fmt = { af: 1, ch: 1, sr: 48000, ba: 2, bits: 16 }; return r; }; }

BODY.B_A1 = wav(20, 2); BODY.B_A2 = wav(2.5, 4); BODY.B_C1 = wav(10, 5); BODY.B_C2a = wav(8, 6); BODY.B_C2b = wav(2.5, 7);
const base = () => ({ TYPECAST_API_KEY: 'k_test', DN_VOICE_ID: 'tc_voice_test', DN_BODY: JSON.stringify({ A: { dn: ['@name', 'B_A1', '@date', 'B_A2'] }, C: { dn: ['@name', 'B_C1'], dn2: ['B_C2a', '@date', 'B_C2b'] }, D: { dn: ['@name', 'B_A1'] }, E: { dn: ['@name', 'B_A1'] } }) });
const reset = (over = {}) => { PROPS = Object.assign(base(), over); CALLS = []; MODE = 'ok'; CHAR = []; };
const O = (x) => Object.assign({ key: 'dn', pick: 'A', groom: '김민준', bride: '이서연', date: '2027-05-15', n: 1, split: false, hasDate: true }, x);

try {
  // ①
  { const D = G._dnDateKo_;
    const got = [D('2027-05-15'), D('2026-06-01'), D('2026-10-30'), D('2031-12-11'), D('2030-01-20'), D(''), D('2027-13-01'), D('어제')];
    ok('① 날짜 읽는 법 — 오월 십오 일 · 유월 일 일 · 시월 삼십 일 · 이천삼십일 년 십이월 십일 일 · 이천삼십 년 일월 이십 일 · 못 읽으면 빈칸',
      JSON.stringify(got) === JSON.stringify(['이천이십칠 년 오월 십오 일,', '이천이십육 년 유월 일 일,', '이천이십육 년 시월 삼십 일,', '이천삼십일 년 십이월 십일 일,', '이천삼십 년 일월 이십 일,', '', '', '']), got); }
  // ②
  { reset({ TYPECAST_API_KEY: '' }); const a = G._dnMake_('ME0001', O());
    reset({ DN_VOICE_ID: '' }); const b = G._dnMake_('ME0001', O());
    reset({ DN_BODY: '' }); const c = G._dnMake_('ME0001', O());
    reset({ DN_BODY: JSON.stringify({ A: { dn: ['@name', 'B_A1'] } }) }); const d = G._dnMake_('ME0001', O());   // 날짜 든 안인데 @date 없음
    reset(); const e = G._dnMake_('ME0001', O({ pick: 'C', split: true, key: 'dn2' }));   // ok 인 판(대조)
    reset({ DN_BODY: JSON.stringify({ C: { dn2: ['@name', 'B_C2a', '@date'] } }) }); const f = G._dnMake_('ME0001', O({ pick: 'C', split: true, key: 'dn2' }));   // dn2 에 이름 자리
    ok('② 설정 없음 — 열쇠 · 성우 · 본문 순서 · 이름/날짜 자리 안 맞음 → ok:false · 타입캐스트 0번',
      !a.ok && /열쇠/.test(a.error) && !b.ok && /성우/.test(b.error) && !c.ok && /본문 소리가 아직/.test(c.error) && !d.ok && /순서가 맞지/.test(d.error) && e.ok && !f.ok && /순서가 맞지/.test(f.error),
      { a, b, c, d, e, f }); }
  // ③
  { reset(); AI.length = 0; const r = G._dnMake_('ME0001', O());
    const f = AI.find((x) => x.id === r.id), b = f && f.bytes, sr = 48000;
    const exp = Math.round(TTS.name * sr) * 2 + Math.round(0.16 * sr) * 2 + (BODY.B_A1.length - 44) + Math.round(TTS.date * sr) * 2 + (BODY.B_A2.length - 44);
    const texts = CALLS.map((c) => c.j.text), j0 = CALLS[0] && CALLS[0].j;
    ok('③-1 토막 글 둘 — «신랑 김민준 군, 신부 이서연 양은,» · «이천이십칠 년 오월 십오 일,»', JSON.stringify(texts) === JSON.stringify(['신랑 김민준 군, 신부 이서연 양은,', '이천이십칠 년 오월 십오 일,']), texts);
    ok('③-2 보낸 꼴 — wav · 빠르기 0.9 · -19 LUFS · 성우 DN_VOICE_ID · 모델 VC_MODEL · 열쇠는 머리에만 · 감정 칸 없음',
      j0 && j0.output.audio_format === 'wav' && j0.output.audio_tempo === 0.9 && j0.output.target_lufs === -19 && j0.voice_id === 'tc_voice_test' && j0.model === G.VC_MODEL && CALLS[0].key === 'k_test' && !('prompt' in j0) && !JSON.stringify(j0).includes('k_test'), j0);
    ok('③-3 이은 파일 — RIFF 머리 · data 길이 = 이름 + 무음 0.16초 + 본문 + 날짜 + 맺음 (' + exp + ' 바이트)',
      r.ok && b && s4(b, 0) === 'RIFF' && s4(b, 8) === 'WAVE' && u32(b, 24) === sr && s4(b, 36) === 'data' && u32(b, 40) === exp && b.length === 44 + exp && u32(b, 4) === 36 + exp, { r, len: b && b.length, data: b && u32(b, 40), exp });
    const seq = []; if (b) { let last = null; for (let i = 44; i < b.length; i += 2) { const v = b[i]; if (v !== last) { seq.push(v); last = v; } } }
    ok('③-4 순서 — 이름(1) · 무음(0) · 본문(2) · 날짜(3) · 맺음(4)', JSON.stringify(seq) === JSON.stringify([1, 0, 2, 3, 4]), seq);
    ok('③-5 «AI» 폴더 «이름판 · dn · A · …wav» · 파일 이름에 이름 원문 없음 · 비용 «이름판» 글자 수', f && /^이름판 · dn · A · [\w-]+\.wav$/.test(f.name) && f.mime === 'audio/wav' && !/김민준|이서연/.test(f.name) && r.name === f.name
      && JSON.stringify(CHAR) === JSON.stringify([['신랑 김민준 군, 신부 이서연 양은,'.length, '이름판'], ['이천이십칠 년 오월 십오 일,'.length, '이름판']]), { name: f && f.name, CHAR }); }
  // ④
  { reset(); const n0 = AI.length, r1 = G._dnMake_('ME0001', O()); const calls1 = CALLS.length;
    const r2 = G._dnMake_('ME0001', O({ groom: '박지훈' }));
    ok('④ 같은 글이면 다시 안 만든다(타입캐스트 0 · 같은 파일) · 이름이 바뀌면 새 파일', r1.ok && r1.cached === true && calls1 === 0 && AI.length === n0 + 1 && r2.ok && r2.id !== r1.id && !r2.cached, { r1, calls1, r2 }); }
  // ⑤
  { reset(); const a = G._dnMake_('ME0001', O({ pick: 'C', split: true })); const ta = CALLS.map((c) => c.j.text); CALLS = [];
    const b = G._dnMake_('ME0001', O({ pick: 'C', split: true, key: 'dn2' })); const tb = CALLS.map((c) => c.j.text);
    const fa = AI.find((x) => x.id === a.id), fb = AI.find((x) => x.id === b.id);
    ok('⑤ 나뉜 안 C — dn = 이름 토막만(+ 본문) · dn2 = 날짜 토막만(본문 · 날짜 · 맺음) · 파일 이름 dn · dn2',
      a.ok && b.ok && JSON.stringify(ta) === JSON.stringify(['신랑 김민준 군, 신부 이서연 양은,']) && JSON.stringify(tb) === JSON.stringify(['이천이십칠 년 오월 십오 일,'])
      && /^이름판 · dn · C/.test(fa.name) && /^이름판 · dn2 · C/.test(fb.name) && u32(fb.bytes, 40) === (BODY.B_C2a.length - 44) + Math.round(TTS.date * 48000) * 2 + (BODY.B_C2b.length - 44), { a, b, ta, tb });
    reset(); const d = G._dnMake_('ME0001', O({ pick: 'D', hasDate: false })); const td = CALLS.map((c) => c.j.text);
    ok('⑤-2 날짜 없는 안 D — 이름 토막 하나 · 예식일 없어도 만든다', d.ok && td.length === 1 && G._dnMake_('ME0001', O({ pick: 'E', hasDate: false, date: '' })).ok, { d, td }); }
  // ⑥
  { reset({ DN_PAUSE_MODE: 'split' }); const r = G._dnMake_('ME0001', O({ groom: '남궁민' })); const t = CALLS.map((c) => c.j.text), f = AI.find((x) => x.id === r.id);
    const exp = Math.round(TTS.name * 48000) * 2 * 2 + Math.round(0.3 * 48000) * 2 + Math.round(0.16 * 48000) * 2 + (BODY.B_A1.length - 44) + Math.round(TTS.date * 48000) * 2 + (BODY.B_A2.length - 44);
    ok('⑥-1 split — «신랑 남궁민 군,» · «신부 이서연 양은,» 두 토막 + 무음 0.3초', r.ok && JSON.stringify(t.slice(0, 2)) === JSON.stringify(['신랑 남궁민 군,', '신부 이서연 양은,']) && u32(f.bytes, 40) === exp, { t, got: f && u32(f.bytes, 40), exp });
    reset({ DN_PAUSE_MARK: '<|0.3s|>' }); G._dnMake_('ME0001', O({ groom: '김<|9s|>민준' })); const tm = CALLS[0] && CALLS[0].j.text;
    ok('⑥-2 mark — «군,» 뒤에 쉼 표시 글 · 이름 속 표시 글자(< | >)는 뺀다', tm === '신랑 김 9s 민준 군,<|0.3s|> 신부 이서연 양은,', tm);
    reset(); G._dnMake_('ME0001', O({ groom: '남궁민', readG: '남궁 민' })); const tr = CALLS[0] && CALLS[0].j.text;
    ok('⑥-3 읽는 법 고침(readG) — 녹음 글에만 «남궁 민»', tr === '신랑 남궁 민 군, 신부 이서연 양은,', tr); }
  // ⑦
  { const n0 = AI.length, res = {};
    for (const m of ['402', 'timeout', 'mp3', 'sr44']) { reset(); MODE = m; res[m] = G._dnMake_('ME0001', O({ groom: '실패' + m })); }
    reset({ DN_BODY: JSON.stringify({ A: { dn: ['@name', 'B_NONE', '@date', 'B_A2'] } }) }); res.nobody = G._dnMake_('ME0001', O({ groom: '본문없음' }));
    ok('⑦ 실패 — 402 거절 · 시간 초과 · mp3 응답 · 표본율 다름 · 본문 파일 못 엶 → ok:false · 파일 0',
      AI.length === n0 && !res['402'].ok && /HTTP 402/.test(res['402'].error) && !res.timeout.ok && /시간이 넘었어요/.test(res.timeout.error)
      && !res.mp3.ok && /wav 가 아니에요/.test(res.mp3.error) && !res.sr44.ok && /꼴이 서로 달라요/.test(res.sr44.error) && !res.nobody.ok && /본문 파일을 못 열었어요/.test(res.nobody.error), { res, made: AI.length - n0 }); }
  // ⑧
  { reset({ DN_EMOTION: 'preset' }); G._dnMake_('ME0001', O({ groom: '감정' })); const j = CALLS[0] && CALLS[0].j;
    ok('⑧-1 DN_EMOTION=preset 일 때만 감정 칸(normal)', j && j.prompt && j.prompt.emotion_preset === 'normal', j);
    reset(); MODE = 'ok'; const all = []; const f0 = G.UrlFetchApp.fetch; G.UrlFetchApp.fetch = (u, o) => { all.push(u); return f0(u, o); };
    G._dnMake_('ME0001', O({ groom: '발송' })); G.UrlFetchApp.fetch = f0;
    ok('⑧-2 실제 발송 0 — 타입캐스트 TTS 주소 말고 0 · 메일 0', all.length > 0 && all.every((u) => u === 'https://api.typecast.ai/v1/text-to-speech') && MAILS === 0, { all, MAILS }); }
  // ⑩ [DN_PEAK_1205] 토막 꼭대기
  { const P_ = (b) => G._dnPeak_(G._dnWav_(b));
    const got = [P_(wavAmp(0.1, 0.95)), P_(wavAmp(0.1, 0.5, 24)), P_(wavAmp(0.1, 0.7, 32, 3)), P_(wavAmp(0.1, 1))].map((x) => +x.toFixed(3));
    ok('⑩-1 꼭대기 재기 — 16비트 0.95 · 24비트 0.5 · 32비트 실수 0.7 · 가장 낮은 값(−1.0)', JSON.stringify(got) === JSON.stringify([0.95, 0.5, 0.7, 1]), got);
    const n0 = AI.length; reset(); MODE = 'loud'; const r1 = G._dnMake_('ME0001', O({ groom: '큰소리' })); const day1 = JSON.parse(PROPS.DNDAY || '{}');
    reset(); MODE = 'edge'; const r2 = G._dnMake_('ME0001', O({ groom: '딱맞음', date: '' , hasDate: false, pick: 'D' }));
    reset({ DN_PEAK_MAX: '0.97' }); MODE = 'loud'; const r3 = G._dnMake_('ME0001', O({ groom: '한도올림', hasDate: false, pick: 'D' }));
    ok('⑩-2 토막 꼭대기 0.95 > 0.89 → ok:false · 파일 0 · 셈은 함(상한과 같은 규칙) · 0.88 은 됨 · DN_PEAK_MAX 0.97 이면 됨',
      !r1.ok && /너무 커요\(꼭대기 0\.95/.test(r1.error) && AI.length === n0 + 2 && day1.all === 1 && r2.ok && r3.ok, { r1, r2, r3, made: AI.length - n0, day1 }); }
  // ⑪ [DN_CFG_SET_1205] 설정 넣기 — 비공개 시트 «설정 넣기» 탭 · 허용 키만 · 값 칸 바로 비움 · 로그 · 결과에 값 없음
  { const SECRET = 'tc_SECRET_abcdef0123456789', LOGS = []; let TAB = null;
    /* 시트 흉내 — 칸이 일반 텍스트(A:B '@')가 아니면 적는 순간 숫자 · 날짜로 바뀐다(진짜 시트처럼) · 값 칸 표시는 적은 그대로라고 본다 */
    const conv = (v) => (typeof v !== 'string' ? v : /^-?\d+(\.\d+)?$/.test(v) ? +v : /^\d{4}-\d{2}-\d{2}$|^\d{1,2}-\d{1,2}$/.test(v) ? { date: v, toString: () => new Date(2027, 4, 15).toString() } : v);
    const shown = (v) => (v == null ? '' : typeof v === 'object' && v.date ? v.date : String(v));
    const mkTab = (rows, text) => { const T = { text: !!text, cells: [] }; T.type = (rs) => { rs.forEach((x) => T.cells.push(x.map((v, j) => (j < 2 && !T.text ? conv(v) : v)))); }; T.type(rows);
      T.getLastRow = () => T.cells.length;
      T.getRange = (r, c, nr = 1, nc = 1) => (typeof r === 'string' ? { setNumberFormat: (f) => { if (r === 'A:B' && f === '@') T.text = true; } } : {
        getValues: () => T.cells.slice(r - 1, r - 1 + nr).map((x) => x.slice(c - 1, c - 1 + nc).map((v) => (v == null ? '' : v))),
        getDisplayValues: () => T.cells.slice(r - 1, r - 1 + nr).map((x) => x.slice(c - 1, c - 1 + nc).map(shown)),
        setValues: (vs) => { vs.forEach((x, i) => x.forEach((v, j) => { (T.cells[r - 1 + i] = T.cells[r - 1 + i] || [])[c - 1 + j] = v; })); },
        setValue: (v) => { (T.cells[r - 1] = T.cells[r - 1] || [])[c - 1] = v; }, clearContent: () => { (T.cells[r - 1] = T.cells[r - 1] || [])[c - 1] = ''; } });
      return T; };
    G.SpreadsheetApp = { getActive: () => ({ getSheetByName: (n) => (n === '설정 넣기' ? TAB : null), insertSheet: (n) => (TAB = mkTab([], false)) }) };
    const log0 = G.console; G.console = Object.assign({}, log0, { log: (...a) => LOGS.push(a.join(' ')), warn: (...a) => LOGS.push(a.join(' ')) });
    PROPS = { DN_GAP: '0.2' }; TAB = null;
    const own0 = G._isOwnerRun_; G._isOwnerRun_ = () => false; let denied = ''; try { G.dnConfigSetMe(); } catch (e) { denied = String(e.message); }
    ok('⑪-0 편집기 소유자 · 관리자가 아니면 거절(시트 · 속성 안 건드림)', /관리자 전용/.test(denied) && TAB === null && Object.keys(PROPS).length === 1, denied);
    G._isOwnerRun_ = () => true;   // 편집기에서 소유자가 돌린 것처럼
    const r0 = G.dnConfigSetMe();
    ok('⑪-1 탭이 없으면 만들고 멈춘다(머리 키 | 값 | 결과)', r0.ok && r0.made && TAB && JSON.stringify(TAB.cells[0]) === JSON.stringify(['키', '값', '결과']), { r0, cells: TAB && TAB.cells });
    TAB = mkTab([['키', '값', '결과'], ['TYPECAST_API_KEY', SECRET, ''], ['DN_VOICE_ID', ' tc_voice_1 ', ''], ['DN_BODY', '{"A":{"dn":["@name","B1"]}}', ''], ['DN_BODY', 'not json', ''],
      ['SOLAPI_API_SECRET', 'other_secret_value', ''], ['DN_GAP', '지움', ''], ['DN_TEMPO', '', '예전 결과']], true);
    PROPS.TYPECAST_API_KEY = 'k_existing';   // [4-1 12/5] 목소리 만들기가 쓰는 열쇠 — 탭으로 못 덮는다
    const r1 = G.dnConfigSetMe(), dump = JSON.stringify(r1) + LOGS.join('\n') + JSON.stringify(TAB.cells.map((x) => x[2]));
    ok('⑪-2 허용 키만 넣음(성우 · 본문) · 성우 앞뒤 빈칸 뗌 · 허용 밖 키(SOLAPI_API_SECRET) 안 넣음 · TYPECAST_API_KEY 줄은 notAllowed · 있는 열쇠 그대로(4-1) · «지움»은 지움 · 깨진 JSON 안 넣음(앞 줄 값 유지)',
      PROPS.TYPECAST_API_KEY === 'k_existing' && PROPS.DN_VOICE_ID === 'tc_voice_1' && PROPS.DN_BODY === '{"A":{"dn":["@name","B1"]}}' && !('SOLAPI_API_SECRET' in PROPS) && !('DN_GAP' in PROPS)
      && r1.skip.length === 3 && r1.skip.some((x) => x.why === 'badJson') && r1.skip.some((x) => x.why === 'notAllowed' && x.row === 2) && r1.skip.some((x) => x.why === 'notAllowed' && x.row === 6), { props: Object.keys(PROPS), skip: r1.skip });
    ok('⑪-3 값 칸은 모두 바로 비움(허용 밖 · 깨진 JSON 포함) · 값이 빈 줄의 결과 칸은 그대로', TAB.cells.slice(1, 7).every((x) => x[1] === '') && TAB.cells[7][2] === '예전 결과', TAB.cells.map((x) => x[1]));
    ok('⑪-4 로그 · 결과 칸 · 돌려주는 값에 값이 없다(열쇠 · 다른 비밀 · 성우 id 모두) · 허용 밖 키 이름도 로그 · 반환에 없다(줄 번호만 · 7-0 ①) · 길이만',
      !dump.includes(SECRET) && !dump.includes(SECRET.slice(0, 4)) && !dump.includes('other_secret_value') && !dump.includes('tc_voice_1') && !LOGS.join('').includes('SOLAPI_API_SECRET') && !dump.includes('SOLAPI_API_SECRET') && r1.skip.some((x) => x.why === 'notAllowed' && x.row === 6 && !('key' in x))
      && !('TYPECAST_API_KEY' in r1.state) && r1.state.DN_VOICE_ID.has === true && r1.state.DN_VOICE_ID.len === 'tc_voice_1'.length && r1.state.DN_GAP.has === false, { LOGS, state: r1.state });
    const src80 = fs.readFileSync(new URL('../../automation/platform/80_production.gs', import.meta.url), 'utf8');
    ok('⑪-5 함수 첫 줄 _requireAdmin · 인자 없음 · 관리 화면 입구(adminCall FNS)에 없음', /function dnConfigSetMe\(\) \{ _requireAdmin\(\);/.test(src80) && !/dnConfigSetMe:/.test(fs.readFileSync(new URL('../../automation/admin/admin.gs', import.meta.url), 'utf8')));
    // ⑪-6 [7-0 ②] 시트가 값을 바꾸지 않게 — 코드가 만든 탭은 A:B 일반 텍스트 · 읽기는 표시 값
    TAB = null; PROPS = {}; G.dnConfigSetMe(); const madeText = TAB.text; TAB.type([['DN_TEMPO', '0.90', ''], ['DN_MODEL', '12-05', ''], ['DN_PAUSE_MARK', '=0.3', '']]); G.dnConfigSetMe();
    ok('⑪-6 코드가 만든 탭은 A:B 일반 텍스트 — «0.90» · «12-05» · «=0.3»이 적은 그대로 들어간다', madeText && PROPS.DN_TEMPO === '0.90' && PROPS.DN_MODEL === '12-05' && PROPS.DN_PAUSE_MARK === '=0.3', { madeText, PROPS });
    TAB = mkTab([['키', '값', '결과'], ['DN_MODEL', '2027-05-15', '']], false); PROPS = {}; G.dnConfigSetMe();
    ok('⑪-7 손으로 만든 탭(일반 텍스트 아님)에서 날짜처럼 생긴 값도 표시 그대로(«2027-05-15» · Date 글 아님) · 다음 줄부터는 일반 텍스트', PROPS.DN_MODEL === '2027-05-15' && TAB.text === true, { PROPS, text: TAB.text });
    G.console = log0; G._isOwnerRun_ = own0; }
  // ⑨ [DN_DAY_MAX_1205]
  { reset({ DN_CODE_DAY_MAX: '2', DN_DAY_MAX: '3' }); const r = [];
    r.push(G._dnMake_('ME0001', O({ groom: '하나' }))); r.push(G._dnMake_('ME0001', O({ groom: '하나' })));   // 둘째는 다시 안 만드는 판 · 안 셈
    r.push(G._dnMake_('ME0001', O({ groom: '둘' }))); const c0 = CALLS.length; r.push(G._dnMake_('ME0001', O({ groom: '셋' }))); const c1 = CALLS.length;
    r.push(G._dnMake_('ME0002', O({ groom: '넷' }))); r.push(G._dnMake_('ME0003', O({ groom: '다섯' })));
    ok('⑨-1 부부당 하루 상한(2) — 다시 안 만드는 판은 안 셈 · 셋째 새 판은 V1 · 타입캐스트 0번 · 다른 예식은 됨 · 전체 상한(3)을 넘으면 V1',
      r[0].ok && r[1].ok && r[1].cached && r[2].ok && !r[3].ok && r[3].ecode === 'V1' && /상한\(2번\)/.test(r[3].error) && c1 === c0 && r[4].ok && !r[5].ok && r[5].ecode === 'V1' && /오늘 이름판 만들기 상한\(3번\)/.test(r[5].error), r.map((x) => [x.ok, x.ecode, x.error, x.cached]));
    const d0 = JSON.parse(PROPS.DNDAY); PROPS.DNDAY = JSON.stringify({ d: '2000-01-01', all: 99, c: { ME0001: 99 } }); const n = G._dnMake_('ME0001', O({ groom: '여섯' }));
    ok('⑨-2 날이 바뀌면 새로 센다 · 오늘 셈 = 전체 3 · ME0001 2', n.ok && d0.all === 3 && d0.c.ME0001 === 2 && JSON.parse(PROPS.DNDAY).all === 1, { d0, n });
    reset({ DN_CODE_DAY_MAX: '1' }); MODE = '402'; G._dnMake_('ME0001', O({ groom: '실패셈' })); MODE = 'ok'; const f = G._dnMake_('ME0001', O({ groom: '실패셈2' }));
    ok('⑨-3 실패도 셈한다(업체가 글자를 셌을 수 있다)', !f.ok && f.ecode === 'V1', f); }
} catch (e) { ok('예외 없이 돈다', false, String(e && e.stack || e)); }

console.log(fail ? `\n✗ dn-name-1201 ${fail}칸 실패` : '\n✓ dn-name-1201 전부 통과');
process.exit(fail ? 1 : 0);
