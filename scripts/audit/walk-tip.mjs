#!/usr/bin/env node
/* ★[WALK_TIP_1214 CEO 13:40 · 2-0 13:48 · 3-0 13:50] ③ 연습하기 · 입장 걸음 팁 — 실화면(390 · 1280)
   ① 입장 순간 첫 카드에만 한 번 · 다른 순간 · 같은 순간 둘째 카드엔 없음 ② 글자 그대로(함께 2 · 신랑 4 · 신부 2 · 이유 1) ③ 꼴(머리 12.5(RIT_TYPE5 · 13 → 12.5) --sub 아래 8 · 줄 14 본문색 1.7 · 묶음 사이 24 · 이유 12 --light · 넘침 0 · 말줄임 0 · 기호 0)
   SHOT=<폴더> 캡처 · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const OP = process.env.PW_OP || '', BED = process.env.PW_BED || '', EMF = process.env.BP_EM || '', SHOT = process.env.SHOT || '', PICKSF = process.env.BP_PICKS || '';
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
function wav(sec, f, sr = 16000) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(f ? 8000 * Math.sin(2 * Math.PI * f * i / sr) : 0), 44 + i * 2); return b; }
const SHORT = wav(2, 330);   /* 나레이션 대신 — 12초(긴 멘트)   /* 나레이션 대신 — 0.6초 */
const RL = [{ k: 'r5', name: '경쾌하게', t: '시험 입장 곡', a: '시험 가수', hook: 40, hook0: 40, len: 140, file: 'r5.mp3', img: '/assets/home/snap.webp', pos: '50% 50%' },
  { k: 'r1', name: '잔잔하게', t: '짧은 판 곡', a: '시험 가수', hook: 40, hook0: 40, len: 70, file: 'r1.mp3', pf: 'r1p.mp3', p0: 10, p1: 70, hooks: [40], img: '/assets/home/snap.webp', pos: '50% 50%' },
  { k: 'r7', name: '짧게', t: '아주 짧은 판 곡', a: '시험 가수', hook: 40, hook0: 40, len: 70, file: 'r7.mp3', pf: 'r7p.mp3', p0: 30, p1: 55, hooks: [40], img: '/assets/home/snap.webp', pos: '50% 50%' }];
const HAVE = ['B01', 'B07', 'B09', 'B10', 'B15', 'B16', 'B17', 'B24', 'B28'];   /* 화촉 B05 · B31 은 없다(①) */
const SONG = {}; HAVE.forEach((k, i) => { SONG[k] = wav(12, 180 + i * 20).toString('base64'); });
const RS = { r5: wav(140, 250).toString('base64'), 'r1-p': wav(60, 300).toString('base64'), r1: wav(70, 300).toString('base64'), 'r7-p': wav(25, 320).toString('base64'), r7: wav(70, 320).toString('base64') };
const HARNESS = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe id="fr" style="width:100vw;height:100vh;border:0;display:block"></iframe>
<script>
window.H={dly:{},rl:${JSON.stringify(RL)},rs:${JSON.stringify(RS)},log:[],draft:null,saved:null,delay:40,have:${JSON.stringify(HAVE)},songs:${JSON.stringify(SONG)}};
var fr=document.getElementById('fr');
function back(m){ fr.contentWindow.postMessage(m, location.origin); }
window.go=function(){ fr.src='/order-preview.html?embed=1'; };
window.addEventListener('message',function(ev){ var d=ev.data||{}; if(ev.origin!==location.origin||ev.source!==fr.contentWindow) return;
  if(/^momentedit:ritualFile/.test(d.type||'')) H.log.push(d.type+':'+(d.data&&d.data.key)+':'+(d.data&&d.data.id||''));
  if(d.type==='momentedit:orderReady'){ back({type:'momentedit:orderFill',draft:H.draft,done:false,cust:{name:'시험',code:'TEST01'}}); return; }
  if(d.type==='momentedit:orderDraft'){ H.saved=JSON.parse(JSON.stringify(d.data&&d.data.S||null)); back({type:'momentedit:orderDraftSaved'}); return; }
  if(d.type==='momentedit:ritualFileGet'){ var g=d.data;
    if(g.key==='rec'){ setTimeout(function(){ if(g.id==='list'){ back({type:'momentedit:ritualFileData',key:'rec',id:'list',ok:true,songs:H.rl}); return; }
        if(!H.rs[g.id]){ back({type:'momentedit:ritualFileData',key:'rec',id:g.id,ok:false,error:'곡을 불러오지 못했어요 (코드 L3)',ecode:'L3'}); return; }
        back({type:'momentedit:ritualFileData',key:'rec',id:g.id,ok:true,mime:'audio/wav',data:H.rs[g.id]}); }, H.delay); return; }
    if(g.key==='bed'){ setTimeout(function(){ if(g.id==='list'){ back({type:'momentedit:ritualFileData',key:'bed',id:'list',ok:true,songs:H.have.map(function(f){ return {f:f}; })}); return; }
        if(!H.songs[g.id]){ back({type:'momentedit:ritualFileData',key:'bed',id:g.id,ok:false,error:'곡 파일을 찾을 수 없어요. (코드 L3)',ecode:'L3'}); return; }
        back({type:'momentedit:ritualFileData',key:'bed',id:g.id,ok:true,mime:'audio/wav',data:H.songs[g.id]}); }, H.dly[g.id]!=null?H.dly[g.id]:H.delay); return; }
    back({type:'momentedit:ritualFileData',key:g.key,id:g.id,ok:false,error:'파일을 불러오지 못했어요 (코드 L6)',ecode:'L6'}); return; }
});
</script>`;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__harness.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(HARNESS); return; }
  if (/^\/assets\/audio\/narration\/.+\.mp3$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': SHORT.length }); r.end(SHORT); return; }   /* 길이를 실어 보낸다(실제 사이트와 같게 · 없으면 브라우저가 길이를 모른다) */
  const p = (OP && u === '/order-preview.html') ? OP : (BED && u === '/assets/bgm-bed.js') ? BED : (EMF && u === '/assets/entry-music.js') ? EMF : (PICKSF && u === '/assets/bgm-picks.js') ? PICKSF : path.join(ROOT, u);
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
const wait = (f, ms) => f.waitForTimeout(ms);
const ALL = ['prevideo', 'candle', 'welcome', 'vow', 'ring', 'declare', 'free', 'letter', 'tribute', 'toast', 'table'];
async function open(W, embed, init) {
  const ctx = await br.newContext({ viewport: { width: W, height: 900 }, hasTouch: W < 1000 }); if (init) await ctx.addInitScript(init); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/*', (rt) => rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
  let f;
  if (embed) { await pg.goto(`http://127.0.0.1:${port}/__harness.html`, { waitUntil: 'load' }); await pg.evaluate(() => go());
    await pg.waitForFunction(() => { const x = document.getElementById('fr'); return x.contentWindow && x.contentWindow.document.readyState === 'complete' && x.contentWindow.render; }, null, { timeout: 30000 }); await pg.waitForTimeout(900);
    f = pg.frames().find((x) => /order-preview\.html/.test(x.url())); }
  else { await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await pg.waitForTimeout(700); f = pg.mainFrame(); }
  const nx = async () => { if (await f.isVisible('#next')) await f.click('#next'); else if (await f.isVisible('.pk-go')) await f.click('.pk-go'); await wait(f, 450); };
  await nx(); await nx();
  await f.evaluate((ks) => { ks.forEach((k) => { S.on[k] = 1; }); S.guestVoice = 'nar'; S.vsAsked = 1; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {} _persist(); render(); }, ALL);
  await nx(); await wait(f, 800);
  return { ctx, pg, f, errs };
}

const W = (f, ms) => f.waitForTimeout(ms);
const toPr = (f) => f.evaluate(async () => { idx = STEPS.findIndex((x) => x.k === 'practice'); render(); await new Promise((x) => setTimeout(x, 700)); });
const WANT = [['함께', ['문이 다 열리면 한 걸음 내딛고, 천천히 고개 숙여 인사해요.', '문이 없으면 출발점에서 잠깐 멈췄다가 걸어요.']],
  ['신랑', ['걸으며 하는 인사는 한두 번이면 충분해요.', '앞에 서면 한 번 인사하고, 앞을 보며 기다려요.', '서 있는 동안 발뒤꿈치를 붙여 두세요. 손은 편한 곳에 두셔도 돼요.', '여유 있어 보이려 애쓰지 않아도 돼요.']],
  ['신부', ['문이 멈춘 뒤에 인사해요.', '손은 상대가 내밀면 얹고, 손을 얹은 다음 고개를 숙여요.']]], WHY = '사진에 두 분 얼굴이 또렷하게 남아요.';
const RGB = { sub: 'rgb(90, 85, 76)', accent: 'rgb(58, 45, 34)', light: 'rgb(110, 105, 89)' };
try {
  for (const Wd of [390, 1280]) { const { ctx, pg, f, errs } = await open(Wd, true); await toPr(f);
    const r = await f.evaluate(async () => { const w = (ms) => new Promise((x) => setTimeout(x, ms)); prStart('flow'); await w(1200);
      const at = (i) => { LP.i = i; LP.paused = true; clearTimeout(LP.t); _lFull(); const b = document.querySelector('.lf-wtip'); return b; };
      const ei = LP.q.findIndex((x) => x.k === 'entry'), e2 = LP.q.findIndex((x, i) => i > ei && x.k === 'entry'), oi = LP.q.findIndex((x) => x.k !== 'entry' && x.k !== 'guest');
      const o = { ei, e2, n: LP.q.length };
      const b = at(ei); o.has = !!b; o.count = document.querySelectorAll('.lf-wtip').length;
      if (b) { const cs = (e) => getComputedStyle(e), G = [...b.querySelectorAll('.lf-wtip-g')];
        o.groups = G.map((g) => [g.querySelector('.lf-wtip-h').textContent, [...g.querySelectorAll('.lf-wtip-l')].map((x) => x.textContent)]);
        o.why = (b.querySelector('.lf-wtip-y') || {}).textContent;
        const h = b.querySelector('.lf-wtip-h'), l = b.querySelector('.lf-wtip-l'), y = b.querySelector('.lf-wtip-y');
        o.h = [cs(h).fontSize, cs(h).color, cs(h).marginBottom, cs(h).fontFamily.indexOf('Noto Sans KR') > -1];
        o.l = [cs(l).fontSize, cs(l).color, cs(l).lineHeight, cs(l).fontFamily.indexOf('Noto Sans KR') > -1, cs(l).textOverflow, cs(l).whiteSpace];
        o.y = [cs(y).fontSize, cs(y).color];
        o.gap = G.slice(1).map((g, i) => Math.round(g.getBoundingClientRect().top - G[i].getBoundingClientRect().bottom));
        o.left = [...b.querySelectorAll('p')].map((p) => cs(p).textAlign);
        o.over = [...b.querySelectorAll('p')].some((p) => p.scrollWidth > p.clientWidth + 1) || b.getBoundingClientRect().right > document.documentElement.clientWidth;
        o.mark = [...b.querySelectorAll('p')].some((p) => /^[\s·•\-–—*]/.test(p.textContent));
        { const t = document.querySelector('.lf-txt.wt'), rg = document.createRange(); if (t && t.firstChild) { rg.selectNodeContents(t); o.txtGap = Math.round(h.getBoundingClientRect().top - t.getBoundingClientRect().bottom); o.inkGap = Math.round(h.getBoundingClientRect().top - rg.getBoundingClientRect().bottom); } o.wtMin = t ? cs(t).minHeight : '';   /* [TIP_GAP_1214] 글 끝 ~ «함께» 머리 */ }
        o.bg = cs(b).backgroundColor; o.bd = cs(b).borderTopWidth + ' ' + cs(b).borderLeftWidth;
        b.scrollIntoView({ block: 'start' }); }
      o.second = e2 > -1 ? !!at(e2) : null;
      o.steady = e2 > -1 ? (at(e2), (document.querySelector('.lf-txt') || {}).style.minHeight || '') : 'x';   /* [TIP_GAP_1214] 팁 없는 카드는 LF_STEADY 그대로 */
      o.other = oi > -1 ? !!at(oi) : null;
      at(ei); const bb = document.querySelector('.lf-wtip'); if (bb) bb.scrollIntoView({ block: 'center' });
      return o; });
    if (SHOT) { await W(f, 300); await pg.screenshot({ path: path.join(SHOT, `walk-tip-${Wd}.png`) }); }
    await f.evaluate(() => { try { lsStop(true); } catch (e) {} }).catch(() => {});
    ok(`${Wd} ① 입장 순간 첫 카드에 팁 한 번(입장 줄 ${r.ei})`, r.ei > -1 && r.has && r.count === 1, r);
    if (r.second !== null) ok(`${Wd} ① 같은 입장 순간 둘째 카드엔 없음`, r.second === false, r.second);
    ok(`${Wd} ① 다른 순간 카드엔 없음`, r.other === false, r.other);
    ok(`${Wd} ② 글자 그대로 — 함께 2 · 신랑 4 · 신부 2 · 이유 한 줄`, JSON.stringify(r.groups) === JSON.stringify(WANT) && r.why === WHY, { groups: r.groups, why: r.why });
    ok(`${Wd} ③ 묶음 머리 12.5 · --sub · 아래 8 · 산세리프`, r.h && r.h[0] === '12.5px' && r.h[1] === RGB.sub && r.h[2] === '8px' && r.h[3], r.h);
    ok(`${Wd} ③ 줄 14 · 본문색(--accent) · 행간 1.7 · 산세리프 · 말줄임 없음 · 줄바꿈`, r.l && r.l[0] === '14px' && r.l[1] === RGB.accent && Math.abs(parseFloat(r.l[2]) - 23.8) < 0.2 && r.l[3] && r.l[4] !== 'ellipsis' && r.l[5] === 'normal', r.l);
    ok(`${Wd} ③ 이유 한 줄 12.5 · --light`, r.y && r.y[0] === '12.5px' && r.y[1] === RGB.light, r.y);
    ok(`${Wd} ③ 묶음 사이 24 · 왼쪽 정렬 · 넘침 0 · 줄 앞 기호 0 · 새 상자 0`, r.gap && r.gap.length === 2 && r.gap.every((g) => g === 24) && r.left.every((a) => /^(left|start)$/.test(a)) && !r.over && !r.mark && /rgba\(0, 0, 0, 0\)|transparent/.test(r.bg) && r.bd === '0px 0px', { gap: r.gap, left: r.left, over: r.over, mark: r.mark, bg: r.bg, bd: r.bd });
    ok(`${Wd} [TIP_GAP_1214] 글 칸 끝 ~ 팁 머리 칸 20~28px(2-0 14 + 10 · 글자 모양끼리는 줄 여백 더해 약 31) · 그 카드만 min-height 0 · 잰 값 ${r.txtGap}px`, r.txtGap >= 20 && r.txtGap <= 28 && r.wtMin === '0px', { txtGap: r.txtGap, inkGap: r.inkGap, wtMin: r.wtMin });
    ok(`${Wd} [TIP_GAP_1214] 팁 없는 카드는 LF_STEADY 높이 그대로`, r.steady === 'x' || (parseFloat(r.steady) > 0), r.steady);
    ok(`${Wd} 쪽 오류 0`, !errs.length, errs);
    await ctx.close(); }
} catch (e) { console.log('못 쟀다 — ' + (e && e.message)); await br.close(); srv.close(); process.exit(2); }
await br.close(); srv.close();
console.log(fail ? `WALK TIP FAIL ${fail}` : 'WALK TIP OK'); process.exit(fail ? 1 : 0);
