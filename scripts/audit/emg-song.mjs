#!/usr/bin/env node
/* ★★[EMG_SONG_1214 CEO 12/13 22:39 D2 «하객용 비상 곡» · 01:14 «곡 오기 전엔 빈 곡 자리 · 스위치 끔»] 당일 콘솔 비상 곡 — 함수 원문을 떼어 vm 으로 잰다
   ① 스위치 끔(EMG_ON = false · 곡 주소 빈 자리)이 원문 그대로 — 꺼져 있으면 틀지 않는다(emgReady false · emgPlay 아무것도 안 함)
   ② 켜고 곡을 넣으면 — 대기 멘트가 먼저 · 끝나면 비상 곡(되풀이 · 큐 사이 크기 duckMusic) · 대기 멘트가 없으면 곧바로 곡
   ③ 다음 GO(fire 첫 줄 emgStop(EMG_FADE_MS)) = 4초에 걸쳐 빠짐 · 전체 정지(panic) = 바로 멈춤 · 흐르지 않으면 아무것도 안 함
   ④ 단추는 멈춘 줄(STALL)에서만 · 스위치 끔이면 숨김 · 고객 미리 듣기 · 식순 화면 미리 보기에서는 안 틂 · 점검 줄 «비상 곡»도 켰을 때만
   깨 보기: BP_CON=<console.html> · 종료 코드 0 통과 · 1 실패 */
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import path from 'node:path'; import vm from 'node:vm';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SRC = fs.readFileSync(process.env.BP_CON ? path.resolve(process.env.BP_CON) : path.join(ROOT, 'console.html'), 'utf8');
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d)}`); if (!c) fail++; };
const grab = (name) => { const i = SRC.indexOf('function ' + name + '('); if (i < 0) return ''; let d = 0; for (let k = SRC.indexOf('{', i); k < SRC.length; k++) { if (SRC[k] === '{') d++; else if (SRC[k] === '}') { d--; if (!d) return SRC.slice(i, k + 1); } } return ''; };
const varLine = (SRC.match(/^var EMG_ON = [^\n]*$/m) || [''])[0], stLine = (SRC.match(/^var EMG = \{[^\n]*$/m) || [''])[0];
const listLine = (SRC.match(/^var EMG_SONGS = [^\n]*$/m) || [''])[0];   // ★[EMG_CHOPIN_1214]
const EMG_FILE = 'assets/audio/console/emg-satie-gymnopedie1.mp3';   // ★[EMG_SATIE_1214] 곡이 들어옴(사티 짐노페디 1번 · 퍼블릭 도메인 · 대표님 12/14 09:02) · 스위치는 아직 끔
const WAIT_FILE = 'assets/audio/console/emg-wait.mp3';   // ★[EMG_WAIT_PICK3_1219 대표님 12/19 20:49 «판 3»] 대기 멘트가 들어옴(종전 기대 «빈 자리»는 은퇴) · 스위치는 그대로 끔
ok('① 스위치 끔 · 곡 자리 = 사티 짐노페디 1번 · 대기 멘트 = 판 3(원문 «var EMG_ON = false, EMG_SONG = \'' + EMG_FILE + '\', EMG_WAIT = \'' + WAIT_FILE + '\', EMG_FADE_MS = 4000;»)', varLine.startsWith("var EMG_ON = false, EMG_SONG = '" + EMG_FILE + "', EMG_WAIT = '" + WAIT_FILE + "', EMG_FADE_MS = 4000;"), varLine);
{ const wp = path.join(ROOT, WAIT_FILE), b = fs.existsSync(wp) ? fs.readFileSync(wp) : Buffer.alloc(0);
  ok('① 대기 멘트 파일 = 대표님이 고르신 판 3 그대로(md5 f5b53de7b27f436205a4cc2195899f47 · 다시 인코딩 없음) [EMG_WAIT_PICK3_1219]', createHash('md5').update(b).digest('hex') === 'f5b53de7b27f436205a4cc2195899f47', b.length); }
{ const fp = path.join(ROOT, EMG_FILE), md = path.join(ROOT, 'assets/audio/console/EMG_SONG.md'); const sz = fs.existsSync(fp) ? fs.statSync(fp).size : 0;
  ok('① 곡 파일이 있다(3 ~ 6MB mp3) · 출처 기록(EMG_SONG.md · 퍼블릭 도메인 · sha256)이 곁에 있다', sz > 3e6 && sz < 6e6 && fs.readFileSync(fp).slice(0, 3).toString('hex').match(/^(fffb|fff3|fffa|494433)/) && fs.existsSync(md) && /퍼블릭 도메인/.test(fs.readFileSync(md, 'utf8')) && /30f9659e5a4778c9/.test(fs.readFileSync(md, 'utf8')), sz); }
function run(o) {
  const made = [], timers = [], toasts = []; let renders = 0;
  class FakeAudio { constructor(u) { this.src = u; this.loop = false; this.volume = 1; this.paused = true; this.onended = null; this.onerror = null; made.push(this); } play() { this.paused = false; return o.playFail ? Promise.reject(new Error('x')) : Promise.resolve(); } pause() { this.paused = true; } }
  const sb = { Audio: FakeAudio, GUEST: !!o.guest, MODE: o.mode || 'live', PARAM: { duckMusic: -8, songGain: 7 }, wired: false, AC: null, gSong: null, gMaster: null, gLim: null, muted: false, muteSet() {}, bedVolFb() {}, emgWant: () => 1,   /* [EMG_MUTE_FIX_1219] 비상 곡 마디 · 멈춤 풀기 이름 */ RitualCue: {}, audioOn() {}, render() { renders++; }, toast(t) { toasts.push(t); },
    dbGain: (db) => (db <= -89 ? 0.0001 : Math.pow(10, db / 20)), setTimeout: (f, ms) => { timers.push({ f, ms }); }, Math, Promise };
  vm.createContext(sb);
  vm.runInContext([varLine.replace(/^var /, 'var ').replace('EMG_ON = false', 'EMG_ON = ' + (o.on ? 'true' : 'false')).replace(/EMG_SONG = '[^']*'/, 'EMG_SONG = ' + JSON.stringify(o.song || '')).replace(/EMG_WAIT = '[^']*'/, 'EMG_WAIT = ' + JSON.stringify(o.wait || '')), (o.list ? 'var EMG_SONGS = ' + JSON.stringify(o.list) + ';' : ''), stLine, grab('emgReady'), grab('emgPlay'), grab('emgStop')].join('\n'), sb);
  return { sb, made, timers, toasts, get renders() { return renders; } };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
{ const r = run({ on: false, song: '/s.mp3' }); r.sb.emgPlay(); ok('① 꺼져 있으면 곡 주소가 있어도 틀지 않는다', r.sb.emgReady() === false && r.made.length === 0 && r.sb.EMG.st === '', { st: r.sb.EMG.st, made: r.made.length }); }
{ const r = run({ on: true, song: '' }); r.sb.emgPlay(); ok('① 켜도 곡이 빈 자리면 틀지 않는다(단추 «비상 곡 없음»)', r.sb.emgReady() === false && r.made.length === 0, { made: r.made.length }); }
{ const r = run({ on: true, song: '/s.mp3', guest: true }); r.sb.emgPlay(); ok('④ 고객 미리 듣기(GUEST)에서는 안 틂', r.made.length === 0); }
{ const r = run({ on: true, song: '/s.mp3', mode: 'preview' }); r.sb.emgPlay(); ok('④ 식순 화면 미리 보기(preview)에서는 안 틂', r.made.length === 0); }
{ const r = run({ on: true, song: '/s.mp3', wait: '/w.mp3' }); r.sb.emgPlay(); const w = r.made[0], s0 = { st: r.sb.EMG.st, n: r.made.length, w: w && w.src };
  w.onended(); const s = r.made[1], want = Math.pow(10, -8 / 20);
  ok('② 대기 멘트가 먼저(st wait · 곡은 아직) → 끝나면 비상 곡 · 되풀이 · 큐 사이 크기(duckMusic −8)', s0.st === 'wait' && s0.n === 1 && s0.w === '/w.mp3' && r.sb.EMG.st === 'song' && s && s.src === '/s.mp3' && s.loop === true && Math.abs(s.volume - want) < 1e-9, { s0, st: r.sb.EMG.st, loop: s && s.loop, vol: s && s.volume });
  r.sb.emgPlay(); ok('② 흐르는 동안 다시 눌러도 겹치지 않는다', r.made.length === 2);
  r.sb.emgStop(r.sb.EMG_FADE_MS); const t = r.timers[r.timers.length - 1];
  ok('③ 다음 GO = 4초에 걸쳐 빠짐(4.1초 뒤 멈춤) · 상태 비움', r.sb.EMG.st === '' && t && t.ms === 4100 && s.paused === false, { st: r.sb.EMG.st, ms: t && t.ms });
  t.f(); ok('③ 4초 뒤 실제로 멈춤', s.paused === true); }
{ const r = run({ on: true, song: '/s.mp3' }); r.sb.emgPlay(); ok('② 대기 멘트가 없으면 곧바로 곡', r.sb.EMG.st === 'song' && r.made.length === 1 && r.made[0].src === '/s.mp3');
  r.sb.emgStop(0); const t = r.timers[r.timers.length - 1]; ok('③ 전체 정지 = 바로(0.1초 뒤 멈춤)', t && t.ms === 100, { ms: t && t.ms }); }
{ const r = run({ on: true, song: '/s.mp3' }); r.sb.emgStop(4000); ok('③ 흐르지 않으면 GO 가 아무것도 안 함', r.timers.length === 0 && r.made.length === 0); }
{ const r = run({ on: true, song: '/s.mp3', playFail: true }); r.sb.emgPlay(); await tick(); await tick();
  ok('② 재생이 막히면 상태를 비우고 알림 «비상 곡을 틀지 못했어요 (코드 M7)»', r.sb.EMG.st === '' && r.toasts.includes('비상 곡을 틀지 못했어요 (코드 M7)'), { st: r.sb.EMG.st, toasts: r.toasts }); }
/* ★[EMG_CHOPIN_1214] 두 곡 차례 */
{ const CH = 'assets/audio/console/emg-chopin-nocturne-op9no2.mp3', fp = path.join(ROOT, CH), sz = fs.existsSync(fp) ? fs.statSync(fp).size : 0, md = fs.readFileSync(path.join(ROOT, 'assets/audio/console/EMG_SONG.md'), 'utf8');
  ok('⑤ 원문 곡 목록 = [EMG_SONG, 쇼팽 녹턴] · 쇼팽 파일(5 ~ 8MB mp3) · 출처 기록에 쇼팽 sha256', listLine.startsWith("var EMG_SONGS = [EMG_SONG, '" + CH + "'];") && sz > 5e6 && sz < 8e6 && /^(fffb|fff3|fffa)/.test(fs.readFileSync(fp).slice(0, 2).toString('hex')) && /28df3c476adbdc81/.test(md) && /fec1bfae26be64b9/.test(md), { listLine, sz }); }
{ const r = run({ on: true, song: '/s.mp3', list: ['/s.mp3', '/c.mp3'] }); r.sb.emgPlay(); const a = r.made[0];
  ok('⑤ 두 곡이면 한 곡 되풀이 안 함 · 첫 곡 = 사티', a && a.src === '/s.mp3' && a.loop === false && r.made.length === 1);
  a.onended(); const s1 = a.src; a.onended(); const s2 = a.src;
  ok('⑤ 끝나면 다음 곡 → 다시 첫 곡(같은 재생기 · 새 재생기 안 만듦)', s1 === '/c.mp3' && s2 === '/s.mp3' && r.made.length === 1 && a.paused === false, { s1, s2, n: r.made.length });
  r.sb.emgStop(0); a.onended(); ok('⑤ 멈춘 뒤 끝 알림이 와도 다음 곡으로 넘기지 않는다', a.src === '/s.mp3', a.src); }
/* ③ · ④ 자리 */
const fireB = grab('fire'), panicB = grab('panic');
ok('③ fire 첫머리에 emgStop(EMG_FADE_MS)(다음 GO = 빠짐)', /^function fire\(i, opt\)\{\s*opt = opt \|\| \{\};\s*emgStop\(EMG_FADE_MS\);/.test(fireB), fireB.slice(0, 120));
ok('③ panic 에 emgStop(0)(전체 정지)', /emgStop\(0\);/.test(panicB));
ok('④ 단추 마크업은 처음부터 숨김(hidden) · 인라인 onclick 없음 · 누름은 스크립트 안에서 emgPlay 로 묶음 [EMG_BTN_BIND_1214 · 종전 이 칸은 깨진 인라인 onclick 을 지켰다]', /<button type="button" class="emg" id="emgBtn" hidden>/.test(SRC) && /\$\('#emgBtn'\); if \(eb\) eb\.addEventListener\('click', function\(\)\{ emgPlay\(\); \}\)/.test(SRC));
ok('④ 단추는 스위치 · 멈춘 줄(STALL === cur · done)일 때만 보인다', SRC.includes("var es = (typeof EMG_ON !== 'undefined' && EMG_ON) && !GUEST && MODE !== 'preview' && ((STALL === cur && phase === 'done') || !!EMG.st); eb.hidden = !es;"));
ok('④ 점검 줄 «비상 곡»은 켰을 때만', SRC.includes("+ ((typeof EMG_ON !== 'undefined' && EMG_ON) ? '<div class=\"kv\"><span class=\"k\">비상 곡</span>"));
console.log(fail ? `emg-song: FAIL ${fail}` : 'emg-song: ok'); process.exit(fail ? 1 : 0);
