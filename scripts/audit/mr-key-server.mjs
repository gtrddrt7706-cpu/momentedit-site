#!/usr/bin/env node
/* ★[MR_KEY_1129 2026-11-29 대표님 «원곡 그대로 · 가사 빼고 · 잔잔하게»] 입장 반주 파일 열쇠 mumr — 80_production.gs 를 그대로 불러 드라이브 · 로그인만 흉내 낸다(실제 함수를 부른다)
   1 두 분 쪽 올리기(handleRitualFile key mumr · audio/wav) = 그 예식 폴더에 «입장 반주 · …» 이름으로 저장 · 이름으로 다시 자리를 안다(_rfKeyOfName → mumr)
   2 스튜디오 올리기(adminRitualFileUp mumr) = «입장 반주 · 스튜디오 · …» · 대신 올린 기록(RFSTUDIO_)에 mumr
   3 크기 한도 — 반주 구간 WAV(60초 · 16비트 스테레오 · 48 kHz 약 11MB)는 받는다 · 20MB(GP_MAX_FILE_MB) 넘으면 거절
   4 AI 목소리 만들기(handleVoiceClone make)는 곡 · 반주 열쇠(mu · mumr)를 받지 않는다 · 목소리 열쇠(entry)는 그 관문을 지난다
   5 목소리 열쇠(_vcVoiceKeys_ · D-3 확인 · 모델 지우기)에는 mu · mumr 가 없다
   6 «입장 음악 · » 와 «입장 반주 · » 이름표가 서로 앞머리가 되지 않는다(이름으로 자리를 가릴 때 섞이지 않게)
   종료 코드 0 통과 · 1 실패 */
import { loadGas } from './gas-lint.mjs';

let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
const { sandbox: G, errors } = loadGas();
if (errors.length) { console.log('FAIL GAS 로드 — ' + errors[0].file + ': ' + errors[0].message); process.exit(1); }

let NID = 0; const FILES = [];
const folder = { getId: () => 'FD_ME0001', getUrl: () => 'https://drive/FD_ME0001', getFiles: () => { let i = 0; const a = FILES.slice(); return { hasNext: () => i < a.length, next: () => a[i++] }; },
  createFile(b) { const f = { id: 'N_' + (++NID), name: b.name, mime: b.mime, size: b.size, at: new Date(), trashed: false, getId() { return this.id; }, getName() { return this.name; }, isTrashed() { return this.trashed; }, getDateCreated() { return this.at; }, getSize() { return this.size; } }; FILES.push(f); return f; } };
let PROPS = {}; G.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in PROPS ? PROPS[k] : null), setProperty: (k, v) => { PROPS[k] = String(v); }, deleteProperty: (k) => { delete PROPS[k]; }, getProperties: () => ({ ...PROPS }) }) };
G.CacheService = { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) };
G.Utilities = Object.assign({}, G.Utilities, { base64Decode: (s) => ({ length: Math.floor(String(s).length * 3 / 4) }), newBlob: (bytes, mime, name) => ({ size: bytes.length, mime, name }) });
G._rfFolderFor = () => folder;
G._rfMailQueue = () => false;
G._voiceUpLive = () => true;
G.resolveSession = (t) => (t === 'T0K' ? { ok: true, row: { get: (h) => (h === '개인코드' ? 'ME0001' : '') } } : { ok: false, reason: 'expired' });
G._sessionMsg = () => '로그인이 풀렸어요';
G._requireAdmin = () => {};
const b64of = (bytes) => 'A'.repeat(Math.ceil(bytes / 3) * 4);

try {
  // 1
  { const r = G.handleRitualFile({ token: 'T0K', key: 'mumr', name: '입장곡_반주.wav', mime: 'audio/wav', data: b64of(3000) });
    const f = FILES[FILES.length - 1];
    ok('1 두 분 쪽 올리기 mumr = «입장 반주 · …» 저장 · 이름으로 자리 mumr', r && r.ok && r.key === 'mumr' && f && /^입장 반주 · /.test(f.name) && G._rfKeyOfName(f.name) === 'mumr', { r, name: f && f.name, key: f && G._rfKeyOfName(f.name) }); }
  // 2
  { const r = G.adminRitualFileUp('ME0001', 'mumr', 'pc_mr.wav', 'audio/wav', b64of(3000)); const f = FILES[FILES.length - 1], sup = JSON.parse(PROPS.RFSTUDIO_ME0001 || '{}');
    ok('2 스튜디오 올리기 mumr = «입장 반주 · 스튜디오 · …» · RFSTUDIO_ 에 mumr', r && r.ok && f && /^입장 반주 · 스튜디오 · /.test(f.name) && G._rfKeyOfName(f.name) === 'mumr' && sup.mumr && sup.mumr.id === f.id, { r, name: f && f.name, sup }); }
  // 3
  { const wav60 = 44 + 60 * 48000 * 2 * 2, big = (G.GP_MAX_FILE_MB + 0.5) * 1048576;
    const a = G.handleRitualFile({ token: 'T0K', key: 'mumr', name: 'mr.wav', mime: 'audio/wav', data: b64of(wav60) }), b = G.handleRitualFile({ token: 'T0K', key: 'mumr', name: 'mr.wav', mime: 'audio/wav', data: b64of(big) });
    ok('3 60초 반주 WAV(' + (wav60 / 1048576).toFixed(1) + 'MB) 는 받는다 · ' + G.GP_MAX_FILE_MB + 'MB 넘으면 거절', G.GP_MAX_FILE_MB >= 12 && a && a.ok && b && b.ok === false, { a: a && a.ok, b }); }
  // 4
  { G._vcCfg_ = () => ({ clone: true, tts: true, key: 'k' }); G._vcSt = () => ({}); G._vcWedOver_ = () => false;
    const m1 = G.handleVoiceClone({ token: 'T0K', op: 'make', key: 'mumr', text: '안녕하세요' }), m2 = G.handleVoiceClone({ token: 'T0K', op: 'make', key: 'mu', text: '안녕하세요' });
    let m3 = null; try { m3 = G.handleVoiceClone({ token: 'T0K', op: 'make', key: 'entry', text: '' }); } catch (e) { m3 = { threw: String(e && e.message || e) }; }
    ok('4 AI 목소리 만들기는 mu · mumr 를 받지 않는다 · entry 는 그 관문을 지난다', m1 && m1.ok === false && /어느 자리/.test(m1.error) && m2 && m2.ok === false && /어느 자리/.test(m2.error) && !(m3 && /어느 자리/.test(String(m3.error || ''))), { m1, m2, m3 }); }
  // 5
  { const all = G._vcVoiceKeys_({ guestVoice: 'couple', entryVoice: 'couple', pvVoice: 'couple', pvText: 'x' });
    ok('5 목소리 열쇠에 mu · mumr 가 없다', all.length > 0 && all.indexOf('mu') < 0 && all.indexOf('mumr') < 0 && G.RF_SONG_KEYS.mu === 1 && G.RF_SONG_KEYS.mumr === 1, all); }
  // 6
  { const L = Object.keys(G.RF_KEYS).map((k) => G.RF_KEYS[k] + ' · ').concat(Object.keys(G.RF_PREP).map((k) => G.RF_PREP[k] + ' · '));
    const bad = []; L.forEach((a, i) => L.forEach((b, j) => { if (i !== j && b.indexOf(a) === 0) bad.push([a, b]); }));
    ok('6 이름표끼리 앞머리가 겹치지 않는다(입장 음악 · 입장 반주 포함)', bad.length === 0 && G.RF_KEYS.mumr === '입장 반주', bad); }
} catch (e) { ok('잴 수 없었다 — ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | '), false); }
console.log(fail ? `mr-key-server: FAIL ${fail}` : 'mr-key-server: ok');
process.exit(fail ? 1 : 0);
