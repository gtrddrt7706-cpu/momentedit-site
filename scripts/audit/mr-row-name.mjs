#!/usr/bin/env node
/* ★★[MR_ROW_NAME_1130 · MR_NOVOC_1130 · HEAD_OPAQUE_1130 J-1129-206 대표님 11/30 18:33 «버튼 한 줄로 · 이름 애매 · 가사 없는 노래면 안 나와도»] 진짜 식순 화면(390 · 1280)
   1 줄 이름 · 칩 이름 = MR_N 한 곳(지금 이름 그대로 · MR_NAME_ONE_1130) · 세 칩이 한 줄(같은 높이) · 칩 높이 = 위 말투 칩(입장 멘트) 높이
   2 스튜디오 곡 중 연주곡(r3 결혼 행진곡) — ai(가사 빼기) 없이 칩 둘 · 옛 저장 ai 면 orig 가 눌린 모양
   3 노래가 있는 스튜디오 곡(r1) · 올린 곡 — 칩 셋
   4 머리 띠(body.mkd .prog) 바탕이 비어 있지 않다(아래 칩 글자가 비치지 않게)
   SHOT=<폴더> 캡처 · 종료 코드 0 통과 · 1 실패 · 2 못 잼 */
import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; const require=createRequire(import.meta.url); let pw=null; for(const p of ['playwright','/opt/node22/lib/node_modules/playwright','/opt/npm-tools/node_modules/playwright']){ try{ pw=require(p); break; }catch(e){} } if(!pw){ console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail=0; const ok=(m,c,d)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c?'':' → '+JSON.stringify(d).slice(0,500))); if(!c) fail++; };
const SHOT=process.env.SHOT||'', ROOT=process.env.MR_ROOT||path.join(path.dirname(new URL(import.meta.url).pathname),'..','..');
const SONG=path.join(os.tmpdir(),'mr-row-name-test.wav'); { const sr=22050,n=sr*150,b=Buffer.alloc(44+n*2); b.write('RIFF',0); b.writeUInt32LE(36+n*2,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(sr,24); b.writeUInt32LE(sr*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(n*2,40); for(let i=0;i<n;i++){ const t=i/sr; b.writeInt16LE(Math.round(6000*Math.sin(2*Math.PI*(220+40*(Math.floor(t/2)%5))*t)),44+i*2);} fs.writeFileSync(SONG,b); }
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json','.mp3':'audio/mpeg','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT,u),(e,b)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':T[path.extname(u)]||'application/octet-stream'}); r.end(b);});});
await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const port=srv.address().port; const br=await pw.chromium.launch();
const row=(pg)=>pg.evaluate(()=>{ const r=document.querySelector('.ls-mu .ls-mr'); if(!r) return null; const N=EntryMusic._mr.names(); const bs=[...r.querySelectorAll('[data-fk^="mumr:"]')]; const tone=document.querySelector('.ls-cg [data-fk^="lsc:"]')||document.querySelector('.ls-cg .op-chip');
  return { N:N, def:(r.querySelector('[data-fk="mrdef"]')||{}).textContent||null, defLines:(function(){ const d=r.querySelector('[data-fk="mrdef"]'); if(!d) return 0; const cs=getComputedStyle(d); return Math.round(d.getBoundingClientRect().height/parseFloat(cs.lineHeight)); })(), defClip:(function(){ const d=r.querySelector('[data-fk="mrdef"]'); return d?d.scrollWidth>d.clientWidth+1:null; })(), gl:(r.querySelector('.gl')||{}).textContent, aria:r.getAttribute('aria-label'), chips:bs.map(b=>b.textContent+':'+b.getAttribute('aria-checked')), tops:bs.map(b=>Math.round(b.getBoundingClientRect().top)), h:bs.map(b=>Math.round(b.getBoundingClientRect().height)), toneH:tone?Math.round(tone.getBoundingClientRect().height):null }; });
const errs=[];
for(const W of [390,1280]){ const ctx=await br.newContext({viewport:{width:W,height:W<1000?844:900},deviceScaleFactor:SHOT?2:1,hasTouch:W<1000}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://127.0.0.1:${port}/order-preview.html?embed=1`,{waitUntil:'load'}); await pg.waitForFunction(()=>typeof mkGo==='function',null,{timeout:20000}); await pg.waitForTimeout(600);
  await pg.evaluate(()=>mkGo('entry')); await pg.waitForTimeout(800);
  await pg.click('[data-fk="musrc:up"]'); await pg.waitForTimeout(700); if(await pg.$('#mkRecDlg')){ await pg.click('#mkRecDlg .mk-dlg-go'); await pg.waitForTimeout(300); }
  const fc=pg.waitForEvent('filechooser'); await pg.click('[data-fk="muupopen"]'); (await fc).setFiles(SONG);
  await pg.waitForFunction(()=>{ const u=EntryMusic._t.ups(); return u&&u.Sg&&!u.busy; },null,{timeout:90000}); await pg.waitForTimeout(700);
  const a=await row(pg);
  ok(`${W} 1 «멘트 나올 때 음악» · 그대로 · 반주만 · 모노(MR_N 한 곳) · 셋이 한 줄 · 칩 높이 = 말투 칩 · 풀이 «모노 · 목소리를 줄여 한 줄로» 한 줄 · 말줄임 없음`, a&&a.gl===a.N.title&&a.aria===a.N.aria&&a.chips.map(x=>x.split(':')[0]).join('|')===[a.N.orig,a.N.ai,a.N.soft].join('|')&&new Set(a.tops).size===1&&a.h.every(h=>h===a.toneH)&&a.N.title==='멘트 나올 때 음악'&&[a.N.orig,a.N.ai,a.N.soft].join('|')==='그대로|반주만|모노'&&a.def==='모노 · 목소리를 줄여 한 줄로'&&a.defLines===1&&!a.defClip, a);
  if(SHOT){ await pg.evaluate(()=>{ const r=document.querySelector('.ls-mr'); r.scrollIntoView({block:'center'}); }); await pg.waitForTimeout(400); await pg.screenshot({path:`${SHOT}/after-row-${W}.png`}); }
  /* 4 머리 띠 */
  const hd=await pg.evaluate(()=>{ const p=document.querySelector('body.mkd .prog'); return p?getComputedStyle(p).backgroundColor:null; });
  ok(`${W} 4 머리 띠 바탕 = 쪽 바탕(비치지 않음)`, hd&&hd!=='rgba(0, 0, 0, 0)'&&hd!=='transparent', hd);
  if(SHOT){ await pg.evaluate(()=>{ const r=document.querySelector('.ls-mu'); const y=r.getBoundingClientRect().top+window.scrollY; window.scrollTo(0,y-20); }); await pg.waitForTimeout(400); await pg.screenshot({path:`${SHOT}/after-head-${W}.png`,clip:{x:0,y:0,width:W,height:200}}); }
  /* 2 · 3 스튜디오 곡 — 곡을 올린 쪽은 올린 곡으로 되살아나니(restore) 새 쪽에서 */
  const set=async(k,mr)=>{ const p2=await ctx.newPage(); p2.on('pageerror',e=>errs.push(e.message)); await p2.goto(`http://127.0.0.1:${port}/order-preview.html?embed=1`,{waitUntil:'load'}); await p2.waitForFunction(()=>typeof mkGo==='function',null,{timeout:20000}); await p2.waitForTimeout(500);
    await p2.evaluate(([k,mr])=>{ S.mu={src:'rec',k:k,t:'시험',a:'시험',dur:200,hook:40}; if(mr) S.mu.mr=mr; _persist(); mkGo('entry'); },[k,mr]); await p2.waitForTimeout(700); const r=await row(p2); if(SHOT&&k==='r3'&&!mr){ await p2.evaluate(()=>{ document.querySelector('.ls-mr').scrollIntoView({block:'center'}); }); await p2.waitForTimeout(300); await p2.screenshot({path:`${SHOT}/after-r3-${W}.png`}); } await p2.close(); return r; };
  const r3=await set('r3'); ok(`${W} 2 연주곡(r3) — 가사 빼기 칩 없이 둘 · 한 줄`, r3&&r3.chips.map(x=>x.split(':')[0]).join('|')===[r3.N.orig,r3.N.soft].join('|')&&new Set(r3.tops).size===1, r3);
  const r3o=await set('r3','ai'); ok(`${W} 2b 연주곡에 옛 «가사 빼기» 저장 — 원곡 칩이 눌린 모양`, r3o&&r3o.chips.join('|')===r3o.N.orig+':true|'+r3o.N.soft+':false', r3o);
  const r1=await set('r1'); ok(`${W} 3 노래 곡(r1) — 칩 셋`, r1&&r1.chips.map(x=>x.split(':')[0]).join('|')===[r1.N.orig,r1.N.ai,r1.N.soft].join('|')&&new Set(r1.tops).size===1, r1);
  await ctx.close(); }
ok('쪽 오류 없음', errs.length===0, errs.slice(0,3));
await br.close(); srv.close(); console.log(fail?`mr-row-name: FAIL ${fail}`:'mr-row-name: ok'); process.exit(fail?1:0);
