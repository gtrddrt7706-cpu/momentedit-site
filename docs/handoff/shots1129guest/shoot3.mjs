// 돌려보내기 2회(3차) — 좌석표 이름표가 처음 화면 · 확대 화면에서 잘리거나 흐림에 걸리지 않는가 · node shoot3.mjs <캡처 폴더> <태그>  (ROOT=<판 폴더>)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const ROOT=process.env.ROOT||'/home/user/momentedit-site', OUT=process.argv[2], TAG=process.argv[3]||'x'; fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isFile()){s.setHeader('content-type',MIME[path.extname(f)]||'application/octet-stream');s.end(fs.readFileSync(f));}else{s.statusCode=404;s.end();}});
await new Promise(r=>srv.listen(0,r)); const B=`http://localhost:${srv.address().port}`; const br=await chromium.launch();
const J=b=>({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(b)});
// 이름은 가명 · 최악 = 1129 점검 판 그대로
const WORST={groom:'이서준',bride:'정하윤',date:'2027-12-17',tables:[{name:'',side:'L',seats:['김민수','김민수진','남궁민수','제갈크리스티나','남궁 알렉산드라','Bartholomew Fitzgerald']},{name:'',side:'R',seats:['오일','유이','','','','']},{name:'',side:'L',seats:['이','Jo','佐藤 花子','🎉박지민','','']},{name:'',side:'R',seats:['','','','','','']}]};
// 화면 그대로 찍는다 — 그림 칸([data-gmap])은 카드보다 양옆으로 넓어(음수 여백) 카드만 찍으면 실제로 보이는 가장자리가 잘려 나온다
const shot=async(p,n)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);
  const c=await p.evaluate(()=>{const sc=document.querySelector('[data-gmap]');sc.parentNode.scrollIntoView({block:'start'});window.scrollBy(0,-8);const a=sc.parentNode.getBoundingClientRect(),b=sc.getBoundingClientRect(),W=document.documentElement.clientWidth;
    const x=W<700?0:Math.max(0,b.left-24),r=W<700?W:Math.min(W,b.right+24);return {x,y:Math.max(0,Math.min(a.top,b.top)-4),width:r-x,height:Math.min(innerHeight,b.bottom+6)-Math.max(0,Math.min(a.top,b.top)-4)};});
  await p.screenshot({path:`${OUT}/${TAG}-${n}.png`,clip:c});};
for(const w of [360,390,1280]){
  for(const real of [false,true]){
    const ctx=await br.newContext({viewport:{width:w,height:900},deviceScaleFactor:2}); const p=await ctx.newPage();
    await p.addInitScript(real?'window.__ME_PREVIEW_GUARD_TEST_OFF=true;Object.defineProperty(Navigator.prototype,"webdriver",{get:()=>false});':'window.__ME_PREVIEW_GUARD_TEST_OFF=true;');
    await p.route('**://script.google.com/**',r=>r.fulfill(J({ok:true,seat:WORST})));
    await p.goto(`${B}/seat.html?t=x`,{waitUntil:'load'}); await p.waitForTimeout(900);
    await p.addStyleTag({content:'.reveal,body,section{opacity:1!important;transform:none!important}'});
    if(!real){ await shot(p,`zoom-${w}`); await ctx.close(); continue; }
    await shot(p,`first-${w}`);
    const ov=await p.evaluate(()=>document.querySelector('[data-gmap]').classList.contains('smap-ov'));
    if(ov){ const m=await p.evaluate(()=>{const e=document.querySelector('[data-gmap] .smap');e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height};});
      await p.mouse.click(m.x+m.w*.25,m.y+m.h*.3); await p.waitForTimeout(800); await shot(p,`left-${w}`);
      const pill=await p.$('.smap-cue.r:not([hidden])'); if(pill){ await pill.click(); await p.waitForTimeout(1000); await shot(p,`right-${w}`); } }
    await ctx.close(); } }
await br.close(); srv.close();
