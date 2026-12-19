// ★★[EMG_MUTE_FIX_1219 0-D 12/19 점검 S1 · S2 · S3 · CEO 18:47 «버그라 바로 고쳐요»] 비상 곡 · «음악만 멈춤» · «서서히 줄이기»가 서로 소리를 죽이지 않는다
//   실제 console.html 을 ?emgTest=1 로 띄우고 단추를 실제로 눌러 Web Audio 마디 크기(gain 값)를 잰다 — 소리 장치 흉내 없음 · 하객 스피커로 듣는 판정은 아니다(0-D 실제 콘솔 재확인 몫)
//   S1 «음악만 멈춤»을 켠 채 비상 곡 → 비상 곡 마디가 살아 있고(디렉터 음량) 멈춤이 풀린다(종전 −108 dB)
//   S2 비상 곡 → 앞 곡(음악 마스터)이 1.5초 안에 내려간다 · 다음 GO 에 제자리(종전 두 곡 겹침)
//   S3 «서서히 줄이기» 뒤 멈춤 → 다음 GO 에 풀린다(종전 남아서 뒤 곡 전부 무음) · 직접 누른 «음악만 멈춤»은 GO 뒤에도 그대로
//   ★[EMG_LEVEL_HEARD_1219 COO 21:30 · 0-D 바로잡음] 비상 곡 크기 = 대표님이 들으신 크기 — duck × 곡 보정(+7 한 번) × 디렉터 음량 · gSong(바닥 곡 보정)은 곱하지 않는다 · gSong 1 과 켜짐 두 자리에서 같은 값(옛 EMG_LEVEL_KEEP_1219 «main 곱» 기대는 은퇴)
//   종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함   BP_CON = 깨 보기용 다른 판
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CONF = process.env.BP_CON ? path.resolve(process.env.BP_CON) : path.join(ROOT, 'console.html');
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
const SRC = fs.readFileSync(CONF, 'utf8');
const SRC_NOWAIT = SRC.replace(/EMG_WAIT = '[^']*'/, "EMG_WAIT = ''");
const O = require(path.join(ROOT, 'assets/ritual-open.js')); const S0 = O.applyExample({ course: 'open' }, 'standard'); S0.course = 'open';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/console.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(SRC_NOWAIT); return; }   /* [EMG_WAIT_PICK3_1219] 마디 크기 칸은 대기 멘트(6.8초) 없이 곡 길만 · 멘트 순서는 아래 /console-wait.html 칸 */
  if (u === '/console-wait.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(SRC); return; }
  const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
const open = async (pagePath) => { const pg = await br.newPage({ viewport: { width: 1280, height: 900 } }), er = []; pg.on('pageerror', (e) => er.push(e.message));
  await pg.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true;
    /* ★[EMG_REAL_DB_1219 3-1 권함 ①] 이득 값만이 아니라 실제로 나가는 소리 — 스피커(AudioDestination) 앞에 AnalyserNode · RMS dB(0-D emg-repro 와 같은 꼴) */
    const oc = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...r) { const x = oc.call(this, d, ...r); try { if (d instanceof AudioDestinationNode) { const c = this.context; if (!c.__an) { c.__an = c.createAnalyser(); c.__an.fftSize = 2048; window.__ctx = c; } oc.call(this, c.__an); } } catch (e) {} return x; };
    window.__rms = () => { const c = window.__ctx; if (!c || !c.__an) return -200; const a = new Float32Array(2048); c.__an.getFloatTimeDomainData(a); let s = 0; for (const v of a) s += v * v; return 10 * Math.log10(s / a.length + 1e-20); }; });
  await pg.route('**/*', (rt) => (rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: '{"ok":true}' })));
  await pg.goto(`http://127.0.0.1:${port}${pagePath || '/console.html'}?emgTest=1&S=${encodeURIComponent(Buffer.from(JSON.stringify(S0)).toString('base64'))}`); await pg.waitForTimeout(900);
  pg.er = er; return pg; };
const st = (pg) => pg.evaluate(() => (window.__emgSt ? window.__emgSt() : null));
const click = (pg, id) => pg.evaluate((id) => { const b = document.getElementById(id); b.hidden = false; b.disabled = false; b.click(); }, id);
const go = (pg) => pg.evaluate(() => window.__bgmGo.fire(0));
const near = (v, w) => v != null && Math.abs(v - w) < 0.05;
try {
  /* S1 — 멈춤 켠 채 비상 곡 */
  let pg = await open();
  await click(pg, 'bMute'); await pg.waitForTimeout(200);
  const a0 = await st(pg);
  await click(pg, 'emgBtn'); await pg.waitForTimeout(2000);
  const a1 = await st(pg);
  ok('S1 준비 — «음악만 멈춤» 켜짐', a0 && a0.muted === true, a0);
  ok('S1 비상 곡을 누르면 «음악만 멈춤»이 풀린다(단추 aria-pressed false)', a1 && a1.muted === false && a1.pressed === 'false', a1);
  ok('S1 비상 곡 마디가 마스터 밖에서 디렉터 음량(0.7)으로 산다(종전 −108 dB)', a1 && a1.st === 'song' && near(a1.em, 0.7) && /emg-/.test((a1.el || {}).src || ''), a1);
  ok('S2 비상 곡 중 앞 곡(음악 마스터)은 내려가 있다', a1 && a1.gm != null && a1.gm < 0.01, a1);
  /* 비상 곡 중 «음악만 멈춤» = 비상 곡도 멈춤 · 다시 누르면 비상 곡만 오르고 앞 곡은 그대로 낮다 */
  await click(pg, 'bMute'); await pg.waitForTimeout(2200); const a2 = await st(pg);
  ok('비상 곡 중 «음악만 멈춤» → 비상 곡도 멈춘다', a2 && a2.muted && a2.em < 0.01 && a2.gm < 0.01, a2);
  await click(pg, 'bMute'); await pg.waitForTimeout(2200); const a3 = await st(pg);
  ok('다시 누르면 비상 곡만 오른다 · 앞 곡은 낮은 그대로', a3 && !a3.muted && near(a3.em, 0.7) && a3.gm < 0.01, a3);
  ok('S1 쪽 오류 0', !pg.er.length, pg.er); await pg.close();
  /* EMG_REAL_DB_1219 — «음악만 멈춤» 켠 채 비상 곡 · 실제 출력 RMS(10번 · 중앙값)가 들리는 크기(−60 dB 위) · 종전 −108 dB */
  { const p4 = await open(); await click(p4, 'bMute'); await p4.waitForTimeout(200); await click(p4, 'emgBtn'); await p4.waitForTimeout(2500);
    const v = []; for (let i = 0; i < 10; i++) { v.push(await p4.evaluate(() => window.__rms())); await p4.waitForTimeout(100); } v.sort((x, y) => x - y); const med = v[5];
    ok('S1 실제 출력 — 멈춤 켠 채 비상 곡이 스피커 앞에서 들린다(중앙값 > −60 dB) [EMG_REAL_DB_1219]', med > -60, { med: Math.round(med * 10) / 10 }); await p4.close(); }
  /* EMG_LEVEL_HEARD_1219 — 크기 = duck × 곡 보정 × 디렉터 음량(gSong 1 과 곡 보정 켜짐 두 자리 모두 · gSong 안 곱함) */
  for (const sgOn of [false, true]) { const p3 = await open(); await click(p3, 'emgBtn'); await p3.waitForTimeout(300); await go(p3); await p3.waitForTimeout(300);   /* 소리 장치를 먼저 깨운다(gSong 이 생긴다) */
    await p3.evaluate((on) => window.__emgSg(on), sgOn); await p3.waitForTimeout(600);
    await click(p3, 'emgBtn'); await p3.waitForTimeout(2200); const z = await st(p3);
    const heardG = z && z.want * 0.7, prG = z && z.eg * z.em, dB = z && 20 * Math.log10(prG / heardG);
    ok(`비상 곡 크기 = 들으신 크기(±0.5 dB · gSong ${sgOn ? '곡 보정 켜짐이어도 안 곱함' : '1'}) [EMG_LEVEL_HEARD_1219]`, z && isFinite(dB) && Math.abs(dB) <= 0.5 && (!sgOn || z.gs > 1.5), { gs: z && z.gs, dB }); await p3.close(); }
  /* [EMG_WAIT_PICK3_1219] 실제 판(대기 멘트 판 3 있음) — 멈춤 켠 채 눌러도 멘트가 먼저 · 앞 곡은 누르는 순간부터 내림 · 멘트가 끝나면 곡이 디렉터 음량으로 */
  { const pw2 = await open('/console-wait.html'); await click(pw2, 'bMute'); await pw2.waitForTimeout(200); await click(pw2, 'emgBtn'); await pw2.waitForTimeout(1800); const w0 = await st(pw2);
    await pw2.waitForTimeout(7000); const w1 = await st(pw2);
    ok('대기 멘트 판 3 — 누르면 멘트가 먼저(st wait) · 멈춤 풀림 · 앞 곡 마스터 거의 0 [EMG_WAIT_PICK3_1219]', w0 && w0.st === 'wait' && !w0.muted && w0.gm < 0.01, w0);
    ok('대기 멘트 판 3 — 멘트(6.8초)가 끝나면 비상 곡 · 마스터 밖 0.7 [EMG_WAIT_PICK3_1219]', w1 && w1.st === 'song' && near(w1.em, 0.7) && /emg-satie/.test((w1.el || {}).src || ''), w1);
    ok('대기 멘트 판 3 쪽 오류 0', !pw2.er.length, pw2.er); await pw2.close(); }
  /* S2 — 비상 곡이 앞 곡을 1.5초 안에 내리고 다음 GO 에 돌려놓는다 */
  pg = await open();
  await click(pg, 'emgBtn'); await pg.waitForTimeout(400); const b0 = await st(pg);
  await pg.waitForTimeout(1400); const b1 = await st(pg);
  ok('S2 누른 직후 — 앞 곡이 내려가는 중(아직 0 아님 · 1.5초 곡선)', b0 && b0.gm > 0.01 && b0.gm < 0.69, b0);
  ok('S2 1.8초 뒤 — 앞 곡 마스터 거의 0 · 비상 곡은 산다', b1 && b1.gm < 0.01 && near(b1.em, 0.7), b1);
  await go(pg); await pg.waitForTimeout(2500); const b2 = await st(pg);
  ok('S2 다음 GO — 비상 곡 끝 · 앞 곡 마스터가 디렉터 음량(0.7)으로 돌아온다', b2 && b2.st === '' && near(b2.gm, 0.7), b2);
  ok('S2 쪽 오류 0', !pg.er.length, pg.er);
  /* S3 — 줄이기가 켠 멈춤은 다음 GO 에 풀린다 · 손으로 켠 멈춤은 그대로 (위 판에서 소리 장치가 이미 깨어 있다) */
  await click(pg, 'bFade'); await pg.waitForTimeout(3600); const c0 = await st(pg);
  ok('S3 준비 — 줄이기 끝 = 멈춤 켜짐(fade) · 마스터 0', c0 && c0.muted && c0.by === 'fade' && c0.gm < 0.01, c0);
  await go(pg); await pg.waitForTimeout(2200); const c1 = await st(pg);
  ok('S3 다음 GO — 줄이기 멈춤이 풀리고 마스터가 0.7 로', c1 && !c1.muted && c1.pressed === 'false' && near(c1.gm, 0.7), c1);
  await click(pg, 'bMute'); await pg.waitForTimeout(300); await go(pg); await pg.waitForTimeout(1500); const c2 = await st(pg);
  ok('S3 손으로 켠 «음악만 멈춤»은 GO 뒤에도 그대로', c2 && c2.muted && c2.by === 'hand' && c2.gm < 0.01, c2);
  ok('S3 쪽 오류 0', !pg.er.length, pg.er); await pg.close();
} finally { await br.close(); srv.close(); }
console.log(fail ? `EMG MUTE FIX FAIL ${fail}` : 'emg-mute-fix: ok');
process.exit(fail ? 1 : 0);
