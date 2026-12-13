#!/usr/bin/env node
/* ★★[MR_CHIPS_1129 2026-11-29 대표님 «추천대로»(DECISIONS_1128 · 11/29 10:52)] 입장 곡 «멘트 아래» 칩 셋 — 진짜 식순 화면(390 · 1280 · 스위치 ?mr=1)에서 손가락처럼 누른다.
   A 곡을 올리면 입장 음악 칸 안 «멘트 아래» 칩 «원곡 그대로 · 가사 빼고 · 잔잔하게» · 처음엔 안 눌린 모양 · 칩 아래 «반주만은 처음 한 번 67MB 정도 받아요 · 고르지 않으시면 그대로예요»
     «잔잔하게» → 눌린 모양 · 알림 «잔잔하게 흘러요» · 칩 아래 덧말 없음 · 이 순간 전체 듣기 → 반주를 끼웠고 교차 시작 = 하이라이트 − 0.3초 · 반주(①)는 모노(두 채널이 같다)
   B «가사 빼고»(시험 일꾼 · 빠른 가짜 ③) → 칩 안 차오름(wfill wfp · --wp 가 오른다) · 칩 아래 «만드는 동안은 모노로 들려 드려요 · 그만두기» → 다 되면 알림 «반주를 만들었어요 · 들어 보세요» · «목소리가 조금 남을 수 있어요»
     구간 = 음악 시작 5초 앞 ~ 하이라이트 0.5초 뒤 · 이 순간 전체 듣기가 그 반주를 쓴다
   C 모델을 못 받으면(404 · 진짜 일꾼) → «이 기기에서는 만들지 못했어요 · 스튜디오가 대신 만들어 드려요 (코드 M6)» · 초안 mrf.st = 'studio'
   D 그만두기 → 칩이 안 눌린 모양으로 · 알림 «반주 만들기를 그만뒀어요»
   E 스위치를 끄면(?mr 없음) 칩 줄이 없다 [MR_SWITCH_1129]
   시험 곡은 여기서 만든다(합성 스테레오 · 가운데 440Hz + 옆 소리). 종료 코드 0 통과 · 1 실패 · 2 못 잼 */
import os from 'node:os';
import { createRequire } from 'node:module'; const require=createRequire(import.meta.url); let pw=null; for(const p of ['playwright','/opt/node22/lib/node_modules/playwright','/opt/npm-tools/node_modules/playwright']){ try{ pw=require(p); break; }catch(e){} } if(!pw){ console.log('못 쟀다 — playwright 없음'); process.exit(2); }
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
let fail=0; const ok=(m,c,d)=>{ console.log((c?'ok  ':'FAIL')+' '+m+(c?'':' → '+JSON.stringify(d).slice(0,500))); if(!c) fail++; };
const SONG=path.join(os.tmpdir(),'mr-chips-test.wav'); { const sr=44100,n=sr*150,b=Buffer.alloc(44+n*4); b.write('RIFF',0); b.writeUInt32LE(36+n*4,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(2,22); b.writeUInt32LE(sr,24); b.writeUInt32LE(sr*4,28); b.writeUInt16LE(4,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(n*4,40);
  for(let i=0;i<n;i++){ const t=i/sr, lo=t<60?0.12:0.55, v=Math.sin(2*Math.PI*440*t)*lo*0.6, sd=Math.sin(2*Math.PI*233*t)*lo*0.35, L=v+sd, R=v-sd; b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,L))*32000),44+i*4); b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,R))*32000),46+i*4); } fs.writeFileSync(SONG,b); }
const FAKE=`self.onmessage=async(ev)=>{const q=ev.data||{}; if(q.type!=='run') return; const n=3; for(let i=1;i<=n;i++){ await new Promise(r=>setTimeout(r,${'${D}'})); self.postMessage({id:q.id,type:'prog',phase:'run',done:i,total:n}); } const L=q.L.map(x=>x*0.5), R=q.R.map(x=>x*0.5); self.postMessage({id:q.id,type:'done',L,R},[L.buffer,R.buffer]); };`;
const ROOT=path.join(path.dirname(new URL(import.meta.url).pathname),'..','..'); const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.mp3':'audio/mpeg','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm'};
let MODE='real', DELAY=700;
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
  if(MODE==='fake'&&u==='/assets/entry-mr-worker.js'){ r.writeHead(200,{'Content-Type':'text/javascript'}); r.end(FAKE.replace('${D}',String(DELAY))); return; }
  if(MODE==='m404'&&u.startsWith('/assets/vendor/mdx/')){ r.writeHead(404); r.end(); return; }
  fs.readFile(path.join(ROOT,u),(e,b)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':T[path.extname(u)]||'application/octet-stream'}); r.end(b);});});
await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const port=srv.address().port; const br=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
async function open(W,q){ const ctx=await br.newContext({viewport:{width:W,height:W<1000?844:900},deviceScaleFactor:2,hasTouch:W<1000}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.errs=errs; pg.ctx=ctx;
  await pg.goto(`http://127.0.0.1:${port}/order-preview.html${q}`,{waitUntil:'load'}); await pg.waitForTimeout(800);
  const cn=async()=>{ if(await pg.isVisible('#next')) await pg.click('#next'); else await pg.click('.pk-go'); };
  await cn(); await pg.waitForTimeout(400); await cn(); await pg.waitForTimeout(500); await cn(); await pg.waitForTimeout(1500);
  await pg.evaluate(()=>mkGo('entry')); await pg.waitForTimeout(800); await pg.click('[data-fk="musrc:up"]'); await pg.waitForTimeout(700); await pg.click('#mkRecDlg .mk-dlg-go'); await pg.waitForTimeout(300);
  const fc=pg.waitForEvent('filechooser'); await pg.click('[data-fk="muupopen"]'); (await fc).setFiles(SONG);
  await pg.waitForFunction(()=>{ const u=EntryMusic._t.ups(); return u&&u.Sg&&!u.busy; },null,{timeout:90000}); await pg.waitForTimeout(600); return pg; }
const row=(pg)=>pg.evaluate(()=>{ const r=document.querySelector('.ls-mu .ls-mr'), u=document.getElementById('lsToast'); return r?{gl:(r.querySelector('.gl')||{}).textContent, chips:[...r.querySelectorAll('.op-chip')].map(b=>b.textContent+':'+b.getAttribute('aria-checked')), note:(r.querySelector('.mr-note')||{}).textContent||'', fill:(r.querySelector('[data-fk="mumr:ai"]')||{}).className||'', wp:((r.querySelector('[data-fk="mumr:ai"]')||{}).style||{getPropertyValue:()=>''}).getPropertyValue('--wp'), toast:u&&!u.hidden?u.textContent:'', mr:(S.mu||{}).mr, mrf:(S.mu||{}).mrf||null}:null; });
const scene=async(pg)=>{ await pg.click('.em-scene [data-fk="emscene"]'); await pg.waitForFunction(()=>!!EntryMusic._mr.run(),null,{timeout:60000}).catch(()=>{}); const r=await pg.evaluate(()=>({run:EntryMusic._mr.run(), need:EntryMusic._mr.need()})); await pg.click('.em-scene [data-fk="emscene"]').catch(()=>{}); return r; };
const SHOTS={};
try{
for(const W of [390,1280]){
  MODE='real'; let pg=await open(W,'?mr=1');
  const a0=await row(pg);
  ok(`${W} A 칩 줄 «멘트 아래» · 셋 · 안 눌린 모양 · 누르기 전 한 줄(67MB)`, a0&&a0.gl==='멘트 나올 때 음악'&&a0.chips.join('|')==='그대로:false|반주만:false|모노:false'&&a0.note==='반주만을 고르시면 처음 한 번 67MB 정도 받아요 · 고르지 않으시면 모노로 흘러요' /* ★[MR_DEF_AI_1214] 안 고르면 올린 곡은 모노(옛 «… 고르지 않으시면 그대로예요») */, a0);
  await pg.evaluate(()=>{ const r=document.querySelector('.ls-mu .ls-mr'); if(r) r.scrollIntoView({block:'center'}); }); await pg.waitForTimeout(300); SHOTS[W]=[await pg.screenshot()];
  await pg.click('.ls-mr [data-fk="mumr:soft"]'); await pg.waitForTimeout(300); const a1=await row(pg);
  ok(`${W} A «잔잔하게» → 눌린 모양 · 알림 «잔잔하게 흘러요» · 칩 아래 덧말 없음`, a1.chips[2]==='모노:true'&&a1.toast==='모노로 흘러요'&&a1.note===''&&a1.mr==='soft', a1);
  const sc=await scene(pg); const mono=await pg.evaluate(async()=>{ const m=await EntryMusic._mr.soft(); const L=m.buf.getChannelData(0), R=m.buf.getChannelData(1); let d=0; for(let i=0;i<L.length;i+=97) d=Math.max(d,Math.abs(L[i]-R[i])); return {d,sr:m.buf.sampleRate,o:m.o}; });
  ok(`${W} A 이 순간 전체 듣기 → 반주를 끼움 · 교차 시작 = 하이라이트 − 0.3초 · ① 은 모노(44.1kHz)`, sc.run&&sc.need&&Math.abs(sc.run.xs-(sc.need.H-0.3))<0.01&&mono.d<1e-6&&mono.sr===44100, {sc,mono});
  ok(`${W} A 화면 오류 없음`, pg.errs.length===0, pg.errs); await pg.ctx.close();

  MODE='fake'; DELAY=700; pg=await open(W,'?mr=1');
  await pg.click('.ls-mr [data-fk="mumr:ai"]'); await pg.waitForTimeout(150); const b0=await row(pg); await pg.waitForTimeout(800); const b1=await row(pg);
  ok(`${W} B «가사 빼고» → 칩 안 차오름 · 진행이 오른다 · 칩 아래 «만드는 동안은 모노로 들려 드려요 · 그만두기» · 알림 «다른 순서를 보셔도 돼요»`, /wfill wfp/.test(b0.fill)&&/^몇 분 걸려요 · 다른 순간 먼저 하셔도 돼요 · (받기 \d+% · )?만들기 \d+%만드는 동안은 모노로 들려 드려요 · 그만두기/.test(b0.note)   /* [MR_ROW_NAME_1130] 걸리는 시간 · 받기 % · 만들기 % */&&b0.toast==='다른 순서를 보셔도 돼요'&&parseInt(b1.wp)>parseInt(b0.wp||'0'), {b0,b1});
  await pg.evaluate(()=>{ const r=document.querySelector('.ls-mu .ls-mr'); if(r) r.scrollIntoView({block:'center'}); }); SHOTS[W].push(await pg.screenshot());
  await pg.waitForFunction(()=>EntryMusic._mr.mj().st==='done',null,{timeout:30000}).catch(()=>{}); await pg.waitForTimeout(200); const b2=await row(pg); const mj=await pg.evaluate(()=>{ const j=EntryMusic._mr.mj(), n=EntryMusic._mr.need(); return {st:j.st,a:j.a,b:j.b,dur:j.buf&&j.buf.duration,off:n.off,H:n.H}; });
  ok(`${W} B 다 됨 → 알림 «반주를 만들었어요 · 들어 보세요» · «목소리가 조금 남을 수 있어요» + 시험 주소에서만 «받기 n초 · 만들기 n초»(MR_TEST_TIMER_1129) · 구간 = 음악 시작 5초 앞 ~ 하이라이트 0.5초 뒤`, b2.toast==='반주를 만들었어요 · 들어 보세요'&&/^목소리가 조금 남을 수 있어요 · 받기 \d+초 · 만들기 \d+초$/.test(b2.note)&&!/wfill/.test(b2.fill)&&Math.abs(mj.a-Math.max(0,mj.off-5))<0.01&&Math.abs(mj.b-(mj.H+0.5))<0.01, {b2,mj});
  await pg.evaluate(()=>{ const r=document.querySelector('.ls-mu .ls-mr'); if(r) r.scrollIntoView({block:'center'}); }); SHOTS[W].push(await pg.screenshot());
  const sc2=await scene(pg); ok(`${W} B 이 순간 전체 듣기가 만든 반주를 쓴다(반주 원점 = 구간 처음)`, sc2.run&&Math.abs(sc2.run.o-mj.a)<0.01, sc2);
  // D 그만두기
  await pg.click('.ls-mr [data-fk="mumr:orig"]'); await pg.waitForTimeout(200); await pg.evaluate(()=>{ EntryMusic._mr.mj().buf=null; delete S.mu.mrf; }); DELAY=4000;
  await pg.click('.ls-mr [data-fk="mumr:ai"]'); await pg.waitForTimeout(400); await pg.click('.ls-mr [data-fk="mrstop"]'); await pg.waitForTimeout(300); const d1=await row(pg);
  ok(`${W} D 그만두기 → 안 눌린 모양 · 알림 «반주 만들기를 그만뒀어요»`, d1.chips.join('|')==='그대로:false|반주만:false|모노:false'&&d1.toast==='반주 만들기를 그만뒀어요'&&!d1.mr, d1);
  ok(`${W} B · D 화면 오류 없음`, pg.errs.length===0, pg.errs); await pg.ctx.close();

  MODE='m404'; pg=await open(W,'?mr=1');
  await pg.click('.ls-mr [data-fk="mumr:ai"]'); await pg.waitForFunction(()=>EntryMusic._mr.mj().st==='fail',null,{timeout:60000}).catch(()=>{}); await pg.waitForTimeout(200); const c1=await row(pg);
  ok(`${W} C 모델을 못 받으면 «이 기기에서는 만들지 못했어요 · 스튜디오가 대신 만들어 드려요 (코드 M6)» · mrf.st studio`, c1.note.startsWith('이 기기에서는 만들지 못했어요 · 스튜디오가 대신 만들어 드려요 (코드 M6)')&&c1.mrf&&c1.mrf.st==='studio'&&c1.chips[1]==='반주만:true', c1);
  await pg.evaluate(()=>{ const r=document.querySelector('.ls-mu .ls-mr'); if(r) r.scrollIntoView({block:'center'}); }); SHOTS[W].push(await pg.screenshot()); await pg.ctx.close();

  MODE='real'; pg=await open(W,'?mr=0'); const e0=await row(pg); ok(`${W} E 스위치 끔(?mr=0 · [MR_ALL_ON_1130] 기본은 켬) → 칩 줄 없음`, e0===null, e0); await pg.ctx.close();
}
if(process.env.MR_SHOTS){ for(const W of Object.keys(SHOTS)) SHOTS[W].forEach((b,i)=>fs.writeFileSync(path.join(process.env.MR_SHOTS,`mr_${W}_${i}.png`),b)); }
}catch(e){ console.log('못 쟀다 — '+String(e&&e.message||e).slice(0,300)); await br.close(); srv.close(); process.exit(2); }
await br.close(); srv.close(); console.log(fail?`mr-chips: FAIL ${fail}`:'mr-chips: ok'); process.exit(fail?1:0);
