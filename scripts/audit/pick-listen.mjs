#!/usr/bin/env node
/* ★★[PICK_LISTEN_1129 2026-11-29 대표님 10:15 «좋아 추천대로»(DECISIONS_1128)] 입장 음악 «직접 고르기 = 들으면서 누르기» — 진짜 식순 화면(390 · 1280)에서 손가락처럼 누른다.
   1 카드에는 숫자 칸이 없다(처음부터 시키지 않음) · 링크 «직접 고르기 · 다른 곡 올리기 · 빼기»
   2 «직접 고르기» → «들으면서 고르기» 창 · «곡 틀기»로 시각이 흐른다 · «여기» = 지금 자리(초) · +1초 · «여기부터 듣기» 누르면 멈추기로 바뀐다
   3 걷는 중에 끝나는 자리(2:10 · 곡 150초)면 창 안에 «걷는 중에 곡이 끝나요 · 커진 뒤 20초만 남아요»
   4 «이 자리로» → 창이 닫히고 후보 목록 맨 아래 «직접 고른 자리 · …» 가 골라진다 · S.mu typed 130
   시험 곡은 여기서 만든다(합성 · 영문 임시 이름). 종료 코드 0 통과 · 1 실패 · 2 못 잼 */
import os from 'node:os';
import { createRequire } from 'node:module'; const require=createRequire(import.meta.url); let pw=null; for(const p of ['playwright','/opt/node22/lib/node_modules/playwright','/opt/npm-tools/node_modules/playwright']){ try{ pw=require(p); break; }catch(e){} } if(!pw){ console.log('못 쟀다 — playwright 없음'); process.exit(2); }
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
let fail=0; const ok=(m,c,d)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c?'':' → '+JSON.stringify(d).slice(0,400))); if(!c) fail++; };
const SONG=path.join(os.tmpdir(),'pick-listen-test.wav'); { const sr=22050,n=sr*150,b=Buffer.alloc(44+n*2); b.write('RIFF',0); b.writeUInt32LE(36+n*2,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(sr,24); b.writeUInt32LE(sr*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(n*2,40); for(let i=0;i<n;i++){ const t=i/sr, a=t>=40?0.45*((t%0.5)<0.06?1:0.35):0.05; b.writeInt16LE(Math.round(a*Math.sin(2*Math.PI*220*t)*32767),44+i*2); } fs.writeFileSync(SONG,b); }
const ROOT=path.join(path.dirname(new URL(import.meta.url).pathname),'..','..'); const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.mp3':'audio/mpeg','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT,u),(e,b)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':T[path.extname(u)]||'application/octet-stream'}); r.end(b);});});
await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const port=srv.address().port; const br=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
for(const W of [390,1280]){ const ctx=await br.newContext({viewport:{width:W,height:W<1000?844:900},deviceScaleFactor:2,hasTouch:W<1000}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto(`http://127.0.0.1:${port}/order-preview.html`,{waitUntil:'load'}); await pg.waitForTimeout(800);
 const cn=async()=>{ if(await pg.isVisible('#next')) await pg.click('#next'); else await pg.click('.pk-go'); };
 await cn(); await pg.waitForTimeout(400); await cn(); await pg.waitForTimeout(500); await cn(); await pg.waitForTimeout(1500);
 await pg.evaluate(()=>mkGo('entry')); await pg.waitForTimeout(800); await pg.click('[data-fk="musrc:up"]'); await pg.waitForTimeout(700); await pg.click('#mkRecDlg .mk-dlg-go'); await pg.waitForTimeout(300);
 const fc=pg.waitForEvent('filechooser'); await pg.click('[data-fk="muupopen"]'); (await fc).setFiles(SONG);
 await pg.waitForFunction(()=>{ const u=EntryMusic._t.ups(); return u&&u.Sg&&!u.busy; },null,{timeout:90000}); await pg.waitForTimeout(500);
 const card=await pg.evaluate(()=>({own:!!document.querySelector('.ls-mu .mu-own'), links:[...document.querySelectorAll('.ls-mu .mu-upft .pk-link')].map(b=>b.textContent)}));
 
 await pg.click('[data-fk="mupick"]'); await pg.waitForTimeout(500); 
 await pg.click('[data-fk="mupkplay"]'); await pg.waitForTimeout(2500); const t1=await pg.textContent('#muPkNow');
 await pg.click('[data-fk="mupkhere"]'); await pg.waitForTimeout(400); const m1=await pg.evaluate(()=>EntryMusic._t.pk().mark);
 await pg.click('[data-fk="mupkp"]'); await pg.waitForTimeout(300); const m2=await pg.evaluate(()=>EntryMusic._t.pk().mark);
 await pg.click('[data-fk="mupkl"]'); await pg.waitForTimeout(500); const lis=await pg.getAttribute('[data-fk="mupkl"]','aria-pressed');
 
 // 걷는 중 끝나는 자리 — 숫자로 2:10
 await pg.click('[data-fk="mupknum"]'); await pg.waitForTimeout(300); await pg.fill('#muOwn','2:10'); 
 // 대신 여기로 2:10 맞춰 경고 보기: pkseek 로 옮겨 여기
 await pg.evaluate(()=>{ const P=EntryMusic._t.pk(); P.mark=130; }); await pg.click('[data-fk="mupkm"]'); await pg.click('[data-fk="mupkp"]'); await pg.waitForTimeout(300);
 const warn=await pg.evaluate(()=>{ const w=document.querySelector('[data-fk="mupkwarn"]'); return w&&w.textContent; }); 
 await pg.click('[data-fk="mupkok"]'); await pg.waitForTimeout(600);
 const after=await pg.evaluate(()=>({dlg:!!document.getElementById('mkRecDlg'), rows:[...document.querySelectorAll('.ls-mu .mu-hks .mu-row')].map(r=>r.textContent), on:(document.querySelector('.ls-mu .mu-hks .mu-row.on .mu-t')||{}).textContent, typed:(EntryMusic._t.ups().own||{}).typed}));
 
 ok(`${W} 1 카드엔 숫자 칸 없음 · 링크 «직접 고르기 · 다른 곡 올리기 · 빼기»`, !card.own && card.links.join('|')==='직접 고르기|다른 곡 올리기|빼기', card);
 ok(`${W} 2 곡 틀기 → 시각이 흐름 · 여기 = 지금 자리 · +1초 · 여기부터 듣기 → 멈추기`, /^멈추기 · 0:2\d \/ 2:30$/.test(t1) && m1>=20 && m1<=40 && m2===m1+1 && lis==='true', {t1,m1,m2,lis});
 ok(`${W} 3 걷는 중에 끝나는 자리 → 창 안 이유 한 줄`, warn==='걷는 중에 곡이 끝나요 · 커진 뒤 20초만 남아요. 끝나면 피아노가 이어받아요', warn);
 ok(`${W} 4 이 자리로 → 창 닫힘 · 맨 아래 «직접 고른 자리» 골라짐 · typed 130`, !after.dlg && after.on==='2:10' && /직접 고른 자리 · 걷는 중에 곡이 끝나요/.test(after.rows[after.rows.length-1]) && after.typed===130, after);
 ok(`${W} 쪽 오류 없음`, errs.length===0, errs);
 await ctx.close(); }
await br.close(); srv.close(); console.log(fail?`pick-listen: FAIL ${fail}`:'pick-listen: ok'); process.exit(fail?1:0);
