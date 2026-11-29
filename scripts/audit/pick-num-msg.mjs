#!/usr/bin/env node
/* ★★[PICK_NUM_MSG_1129 J-1129-93 2026-11-29 0-2 시험 · 3-0 검증] 곡 올리기 창(«들으면서 고르기» · #mkRecDlg) «숫자로 맞추기» 알림 — 진짜 식순 화면 390 · 1280.
   창이 떠 있으면 _noteToast 가 알림을 버려(if(m&&!_inDlg())) 99:99 · abc · 빈칸 · 끝 5초 안쪽에도 손님은 아무 말도 못 봤다.
   0 «숫자로 맞추기» 줄 바로 아래 알림 자리 한 줄(12.5px · 진사 · aria-live polite · 비어 있어도 자리를 잡아 창이 안 흔들림)
   1 ~ 6 오류 넷 · 2:3(초 두 자리 안내 · 2:03 으로 몰래 바꾸지 않음) · 성공 0:40(고른 자리 0:40 · «이 자리로» 켜짐 · 아직 안 넣음) — 모두 창 안 한 줄 · 단추 줄에 안 가림 · 오류 때 창 높이 그대로
   7 고쳐 적으면 앞 알림 걷힘 8 «이 자리로» → 창 닫힘 · typed 40 · 아래 알림이 실제로 뜸 9 말 없이 버려진 알림 0건 10 창 밖 _noteToast 그대로
   SHOT=<폴더> 면 창 캡처(2배). 종료 코드 0 통과 · 1 실패 · 2 못 잼 */
import os from 'node:os';
import { createRequire } from 'node:module'; const require=createRequire(import.meta.url); let pw=null; for(const p of ['playwright','/opt/node22/lib/node_modules/playwright','/opt/npm-tools/node_modules/playwright']){ try{ pw=require(p); break; }catch(e){} } if(!pw){ console.log('못 쟀다 — playwright 없음'); process.exit(2); }
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
let fail=0; const ok=(m,c,d)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c?'':' → '+JSON.stringify(d).slice(0,400))); if(!c) fail++; };
const SONG=path.join(os.tmpdir(),'pick-num-msg-test.wav'); { const sr=22050,n=sr*150,b=Buffer.alloc(44+n*2); b.write('RIFF',0); b.writeUInt32LE(36+n*2,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(sr,24); b.writeUInt32LE(sr*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(n*2,40); for(let i=0;i<n;i++){ const t=i/sr, a=t>=40?0.45*((t%0.5)<0.06?1:0.35):0.05; b.writeInt16LE(Math.round(a*Math.sin(2*Math.PI*220*t)*32767),44+i*2); } fs.writeFileSync(SONG,b); }
const ROOT=path.join(path.dirname(new URL(import.meta.url).pathname),'..','..'); const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.mp3':'audio/mpeg','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT,u),(e,b)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':T[path.extname(u)]||'application/octet-stream'}); r.end(b);});});
await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const port=srv.address().port; const br=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});

const SHOT=process.env.SHOT||'';
const CASES=[['99:99','초는 59까지 적어 주세요',0],['abc','분:초로 적어 주세요',0],['','분:초로 적어 주세요',0],['2:28','곡 끝 5초 전까지 적어 주세요',0],['2:3','초는 두 자리로 적어 주세요(예: 2:30)',0],['0:40','0:40에 맞췄어요',1]];
for(const W of [390,1280]){ const ctx=await br.newContext({viewport:{width:W,height:W<1000?844:900},deviceScaleFactor:SHOT?2:1,hasTouch:W<1000}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto(`http://127.0.0.1:${port}/order-preview.html`,{waitUntil:'load'}); await pg.waitForTimeout(800);
 const cn=async()=>{ if(await pg.isVisible('#next')) await pg.click('#next'); else await pg.click('.pk-go'); };
 await cn(); await pg.waitForTimeout(400); await cn(); await pg.waitForTimeout(500); await cn(); await pg.waitForTimeout(1500);
 await pg.evaluate(()=>mkGo('entry')); await pg.waitForTimeout(800); await pg.click('[data-fk="musrc:up"]'); await pg.waitForTimeout(700); await pg.click('#mkRecDlg .mk-dlg-go'); await pg.waitForTimeout(300);
 const fc=pg.waitForEvent('filechooser'); await pg.click('[data-fk="muupopen"]'); (await fc).setFiles(SONG);
 await pg.waitForFunction(()=>{ const u=EntryMusic._t.ups(); return u&&u.Sg&&!u.busy; },null,{timeout:90000}); await pg.waitForTimeout(500);
 /* 알림 장부 — 창이 떠 있을 때 _noteToast 에 들어온 말 = 말 없이 버려진 알림 */
 await pg.evaluate(()=>{ window.__nt=[]; const f=window._noteToast; window._noteToast=function(m){ window.__nt.push({m:m,dlg:!!document.getElementById('mkRecDlg')}); return f.apply(this,arguments); }; const g=window._lsToast; window.__shown=[]; window._lsToast=function(m){ window.__shown.push(m); return g.apply(this,arguments); }; });
 await pg.click('[data-fk="mupick"]'); await pg.waitForTimeout(500); await pg.click('[data-fk="mupknum"]'); await pg.waitForTimeout(300);
 const slot0=await pg.evaluate(()=>{ const m=document.getElementById('muOwnMsg'); if(!m) return null; const cs=getComputedStyle(m); return {live:m.getAttribute('aria-live'),role:m.getAttribute('role'),fs:cs.fontSize,col:cs.color,h:m.getBoundingClientRect().height,txt:m.textContent,under:m.previousElementSibling&&m.previousElementSibling.classList.contains('mu-pkn')}; });
 ok(`${W} 0 창 안 «숫자로 맞추기» 바로 아래 알림 자리 한 줄(12.5px · 진사 · aria-live polite · 비어 있어도 자리)`, slot0&&slot0.live==='polite'&&slot0.role==='status'&&slot0.fs==='12.5px'&&slot0.col==='rgb(107, 42, 36)'&&slot0.h>=18&&slot0.txt===''&&slot0.under, slot0);
 const H0=await pg.evaluate(()=>document.querySelector('#mkRecDlg .mk-dlg-c').getBoundingClientRect().height);
 let i=0; for(const [inp,want,good] of CASES){ i++;
  await pg.fill('#muOwn',inp); await pg.click('[data-fk="muownset"]'); await pg.waitForTimeout(350);
  const r=await pg.evaluate(()=>{ const m=document.getElementById('muOwnMsg'), go=document.querySelector('#mkRecDlg .mk-dlg-go'), d=document.querySelector('#mkRecDlg .mk-dlg-c'); const mr=m&&m.getBoundingClientRect(), gr=go&&go.getBoundingClientRect(); const big=document.querySelector('#mkRecDlg .mk-dlg-big');
    return {dlg:!!document.getElementById('mkRecDlg'),txt:m&&m.textContent,vis:!!mr&&mr.height>0&&mr.bottom<=gr.top+0.5,lines:mr?Math.round(mr.height/19.2):0,big:big&&big.textContent,mark:EntryMusic._t.pk().mark,go:go&&!go.disabled,h:d.getBoundingClientRect().height,typed:(EntryMusic._t.ups().own||{}).typed,val:document.getElementById('muOwn')&&document.getElementById('muOwn').value}; });
  const okc = r.dlg && r.txt===want && r.vis && r.lines===1 && (good ? (r.mark===40 && r.big==='고른 자리 0:40' && r.go && r.typed!==40) : true) && (inp==='2:3' ? r.mark==null && r.val==='2:3' : true);
  ok(`${W} ${i} «${inp||'빈칸'}» → 창 안 한 줄 «${want}»${good?' · 고른 자리 0:40 · «이 자리로» 켜짐 · 아직 안 넣음':''}`, okc, r);
  if(!good) ok(`${W} ${i}b 오류 때 창 높이 그대로(${H0.toFixed(1)})`, Math.abs(r.h-H0)<0.6, {h:r.h,H0});
  if(SHOT){ const box=await pg.$('#mkRecDlg .mk-dlg-c'); await box.screenshot({path:`${SHOT}/pn-${W}-${i}.png`}); }
 }
 await pg.fill('#muOwn','0:4'); await pg.waitForTimeout(100); const cleared=await pg.evaluate(()=>{ EntryMusic && null; return document.getElementById('muOwnMsg').textContent; });
 await pg.evaluate(()=>{ const i=document.getElementById('muOwn'); i.dispatchEvent(new Event('input',{bubbles:true})); }); const cleared2=await pg.evaluate(()=>document.getElementById('muOwnMsg').textContent);
 ok(`${W} 7 고쳐 적으면 앞 알림은 걷힌다`, cleared2==='', {cleared,cleared2});
 await pg.fill('#muOwn','0:40'); await pg.click('[data-fk="muownset"]'); await pg.waitForTimeout(300);
 await pg.click('[data-fk="mupkok"]'); await pg.waitForTimeout(700);
 const after=await pg.evaluate(()=>({dlg:!!document.getElementById('mkRecDlg'),typed:(EntryMusic._t.ups().own||{}).typed,nt:window.__nt,shown:window.__shown}));
 ok(`${W} 8 «이 자리로» → 창 닫힘 · typed 40 · 아래 알림 «0:40에 맞췄어요»가 실제로 뜸`, !after.dlg && after.typed===40 && after.shown.includes('0:40에 맞췄어요'), after);
 const dropped=after.nt.filter(x=>x.m&&x.dlg);
 ok(`${W} 9 말 없이 버려진 알림 0건(창이 떠 있을 때 _noteToast 에 들어간 말)`, dropped.length===0, dropped);
 /* 창 밖 _noteToast 는 그대로 — 창이 없으면 띄운다 · 있으면 버린다(바꾸지 않음) */
 const outside=await pg.evaluate(()=>{ window.__shown=[]; _noteToast('시험 알림'); return window.__shown.slice(); });
 ok(`${W} 10 창 밖 _noteToast 동작 그대로(창 없으면 띄움)`, outside.length===1&&outside[0]==='시험 알림', outside);
 ok(`${W} 쪽 오류 없음`, errs.length===0, errs);
 await ctx.close(); }
await br.close(); srv.close(); console.log(fail?`pick-num-msg: FAIL ${fail}`:'pick-num-msg: ok'); process.exit(fail?1:0);
