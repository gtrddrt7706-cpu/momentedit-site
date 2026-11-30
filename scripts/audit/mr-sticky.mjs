#!/usr/bin/env node
/* ★★[MR_STICKY_1129 J-1129-30 · MU_UP_HINT_1129 J-1129-117 2026-11-29 부장 · COO 승인] 진짜 식순 화면(order-preview · 390 · 1280)
   1 ?mr=1 로 한 번 열면 그 기기에 me_mr_on=1 — 같은 기기에서 ?embed=1(마이페이지 안 식순 꼴 · ?mr=1 없이)로 열어 곡을 올리면 «멘트 아래» 칩 셋이 나온다
   2 ?mr=0 이면 이 기기에 «꺼짐»(me_mr_on=0) — 같은 기기에서 다시 열어 올리면 칩 줄 없음
   3 새 기기(?mr=1 없이) — ★[MR_ALL_ON_1130 대표님 11/30] 기본 켬이라 올리면 칩 셋(종전: 칩 없음 · MR_SWITCH_1129)
   4 입장 음악 아래 한 줄 — 안 골랐으면 «두 분이 고른 곡을 누르면 곡을 올릴 수 있어요 · 고르지 않으시면 스튜디오가 준비해요» ·
     «스튜디오가 고른 곡»이면 «두 분이 고른 곡을 누르면 곡을 올릴 수 있어요» · «두 분이 고른 곡»을 누르면 걷힌다 · 칩 줄 그대로
   SHOT=<폴더> 면 캡처(2배). 종료 코드 0 통과 · 1 실패 · 2 못 잼 */
import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; const require=createRequire(import.meta.url); let pw=null; for(const p of ['playwright','/opt/node22/lib/node_modules/playwright','/opt/npm-tools/node_modules/playwright']){ try{ pw=require(p); break; }catch(e){} } if(!pw){ console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail=0; const ok=(m,c,d)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c?'':' → '+JSON.stringify(d).slice(0,400))); if(!c) fail++; };
const SHOT=process.env.SHOT||'';
const SONG=path.join(os.tmpdir(),'mr-sticky-test.wav'); { const sr=22050,n=sr*150,b=Buffer.alloc(44+n*2); b.write('RIFF',0); b.writeUInt32LE(36+n*2,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(sr,24); b.writeUInt32LE(sr*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(n*2,40); for(let i=0;i<n;i++){ const t=i/sr; b.writeInt16LE(Math.round(6000*Math.sin(2*Math.PI*(220+40*(Math.floor(t/2)%5))*t)*(0.6+0.4*Math.sin(t))),44+i*2);} fs.writeFileSync(SONG,b); }
const ROOT=path.join(path.dirname(new URL(import.meta.url).pathname),'..','..'); const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.mp3':'audio/mpeg','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT,u),(e,b)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':T[path.extname(u)]||'application/octet-stream'}); r.end(b);});});
await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const port=srv.address().port; const br=await pw.chromium.launch();
const HINT='두 분이 고른 곡을 누르면 곡을 올릴 수 있어요', HINT0=HINT+' · 고르지 않으시면 스튜디오가 준비해요';
async function toEntry(pg,q){ await pg.goto(`http://127.0.0.1:${port}/order-preview.html${q}`,{waitUntil:'load'}); await pg.waitForTimeout(800);
  const cn=async()=>{ if(await pg.isVisible('#next')) await pg.click('#next'); else if(await pg.isVisible('.pk-go')) await pg.click('.pk-go'); };
  if(!/embed=1/.test(q)){ await cn(); await pg.waitForTimeout(400); await cn(); await pg.waitForTimeout(500); await cn(); await pg.waitForTimeout(1500); } else await pg.waitForFunction(()=>typeof mkGo==='function',null,{timeout:20000});
  await pg.evaluate(()=>mkGo('entry')); await pg.waitForTimeout(800); }
async function upload(pg){ await pg.click('[data-fk="musrc:up"]'); await pg.waitForTimeout(700); if(await pg.$('#mkRecDlg')){ await pg.click('#mkRecDlg .mk-dlg-go'); await pg.waitForTimeout(300); }
  const fc=pg.waitForEvent('filechooser'); await pg.click('[data-fk="muupopen"]'); (await fc).setFiles(SONG);
  await pg.waitForFunction(()=>{ const u=EntryMusic._t.ups(); return u&&u.Sg&&!u.busy; },null,{timeout:90000}); await pg.waitForTimeout(600); }
const chips=(pg)=>pg.evaluate(()=>{ const r=document.querySelector('.ls-mu .ls-mr'); return r?[...r.querySelectorAll('[data-fk^="mumr:"]')].map(b=>b.textContent):null; });
const hint=(pg)=>pg.evaluate(()=>{ const h=document.querySelector('.ls-mu [data-fk="muuphint"]'); if(!h) return null; const r=h.getBoundingClientRect(); return {t:h.textContent, lines:Math.round(r.height/(parseFloat(getComputedStyle(h).lineHeight)||19)), chips:[...document.querySelectorAll('.ls-mu [data-fk^="musrc:"]')].map(b=>b.textContent)}; });
const shot=async(pg,n,sel)=>{ if(!SHOT) return; await pg.evaluate((s)=>{ const el=document.querySelector(s); if(el) el.scrollIntoView({block:'center'}); },sel); await pg.waitForTimeout(350); await pg.screenshot({path:`${SHOT}/${n}.png`}); };
const errs=[];
/* 1 · 2 같은 기기 */
{ const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:SHOT?2:1,hasTouch:true}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://127.0.0.1:${port}/order-preview.html?mr=1`,{waitUntil:'load'}); await pg.waitForTimeout(500); if(SHOT) await pg.screenshot({path:`${SHOT}/1-mr1-390.png`});
  const ls1=await pg.evaluate(()=>localStorage.getItem('me_mr_on'));
  await toEntry(pg,'?embed=1'); await upload(pg); const c1=await chips(pg); await shot(pg,'2-embed-on-390','.ls-mr');
  ok('1 ?mr=1 한 번 → 이 기기 me_mr_on=1 · ?embed=1(마이페이지 안 꼴 · ?mr=1 없이)에서 올림 → 칩 셋', ls1==='1'&&c1&&c1.join('|')==='원곡 그대로|가사 빼고|잔잔하게', {ls1,c1});
  await pg.goto(`http://127.0.0.1:${port}/order-preview.html?mr=0`,{waitUntil:'load'}); await pg.waitForTimeout(500); const ls2=await pg.evaluate(()=>localStorage.getItem('me_mr_on'));
  await pg.evaluate(()=>{ try{ localStorage.removeItem('me_ritual_draft'); }catch(e){} }); await ctx.clearCookies();
  await toEntry(pg,'?embed=1'); const pre=await pg.evaluate(()=>!!(window.S&&S.mu)); if(!pre) await upload(pg); else { await pg.waitForTimeout(800); }
  const c2=await chips(pg); await shot(pg,'3-mr0-embed-off-390','.ls-mu .mu-box');
  ok('2 ?mr=0 → 이 기기에 «꺼짐»(me_mr_on=0) · ?embed=1 다시 열어 올림 → 칩 줄 없음 [MR_ALL_ON_1130]', ls2==='0'&&c2===null, {ls2,c2,pre});
  await ctx.close(); }
/* 3 새 기기 */
{ const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:SHOT?2:1,hasTouch:true}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await toEntry(pg,'?embed=1'); await upload(pg); const c3=await chips(pg); const ls3=await pg.evaluate(()=>localStorage.getItem('me_mr_on')); await shot(pg,'4-new-device-embed-on-390','.ls-mr');
  ok('3 새 기기(기억 없음 · ?embed=1 · ?mr=1 없이) — 올리면 칩 셋(기본 켬 [MR_ALL_ON_1130]) · 기기에 아무것도 안 적음', c3&&c3.join('|')==='원곡 그대로|가사 빼고|잔잔하게'&&ls3===null, {c3,ls3}); await ctx.close(); }
/* 4 안내 한 줄 */
for(const W of [390,1280]){ const ctx=await br.newContext({viewport:{width:W,height:W<1000?844:900},deviceScaleFactor:SHOT?2:1,hasTouch:W<1000}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await toEntry(pg,''); const h0=await hint(pg); await shot(pg,`hint-none-${W}`,'.ls-mu');
  ok(`${W} 4a 안 골랐을 때 — «${HINT0}» 한 덩어리 · 칩 둘 그대로`, h0&&h0.t===HINT0&&h0.chips.join('|')==='두 분이 고른 곡|스튜디오가 고른 곡', h0);
  await pg.click('[data-fk="musrc:rec"]'); await pg.waitForTimeout(700); const h1=await hint(pg); await shot(pg,`hint-rec-${W}`,'.ls-mu');
  ok(`${W} 4b «스튜디오가 고른 곡» — «${HINT}» 한 줄`, h1&&h1.t===HINT&&h1.lines===1, h1);
  await pg.click('[data-fk="musrc:up"]'); await pg.waitForTimeout(700); if(await pg.$('#mkRecDlg')){ await pg.click('#mkRecDlg .mk-dlg-go'); await pg.waitForTimeout(300); } const h2=await hint(pg);
  ok(`${W} 4c «두 분이 고른 곡» — 안내 걷힘`, h2===null, h2); await ctx.close(); }
ok('쪽 오류 없음', errs.length===0, errs);
await br.close(); srv.close(); console.log(fail?`mr-sticky: FAIL ${fail}`:'mr-sticky: ok'); process.exit(fail?1:0);
