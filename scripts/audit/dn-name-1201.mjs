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
   ⑨ 하루 상한 [DN_DAY_MAX_1205] — 부부당 · 전체 · 넘으면 V1 · 다시 안 만드는 판은 안 셈 · 실패도 셈 · 날이 바뀌면 새로
   깨 보기: MUT=nocap(상한 없음) → ⑨ 빨강 · MUT=nogap(이름 뒤 무음 0) → ③ 빨강 · MUT=nofmt(꼴 검사 없음) → ⑦ 빨강 · MUT=nocache → ④ 빨강
   종료 코드 0 통과 · 1 실패 */
import crypto from 'node:crypto';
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
  const isDate = /년 .*일,$/.test(j.text), bytes = MODE === 'mp3' ? [73, 68, 51, 4, 0, 0, 0, 0, 0, 0] : wav(isDate ? TTS.date : TTS.name, isDate ? 3 : 1, MODE === 'sr44' ? 44100 : 48000);
  const code = MODE === '402' ? 402 : 200;
  return { getResponseCode: () => code, getContentText: () => (code === 200 ? '' : '{"detail":"credit"}'), getBlob: () => ({ getBytes: () => bytes }) };
} };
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
