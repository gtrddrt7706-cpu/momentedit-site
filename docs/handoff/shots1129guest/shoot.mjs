// 고치기 전 · 뒤를 같은 방법으로 — node shoot.mjs <캡처 폴더> <before|after>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const ROOT=process.env.ROOT||'/home/user/momentedit-site', OUT=process.argv[2], TAG=process.argv[3]||'x'; fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isFile()){s.setHeader('content-type',MIME[path.extname(f)]||'application/octet-stream');s.end(fs.readFileSync(f));}else{s.statusCode=404;s.end();}});
await new Promise(r=>srv.listen(0,r)); const B=`http://localhost:${srv.address().port}`; const br=await chromium.launch(); const R={};
const J=b=>({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(b)});
const NAMES=['김민수','김민수진','남궁민수','제갈크리스티나','남궁 알렉산드라','Bartholomew Fitzgerald'];
const DEMO={groom:'이서준',bride:'정하윤',date:'2027-12-17',tables:[{name:'',side:'L',seats:['김하나','이둘','박셋','최넷','정다섯','한여섯']},{name:'',side:'R',seats:['오일','유이','윤삼','장사','임오','신육']},{name:'',side:'L',seats:['강가','조나','','','','']},{name:'',side:'R',seats:['','','','','','']}]};
const NORMAL={groom:'이서준',bride:'정하윤',date:'2027-12-17',tables:[{name:'',side:'L',seats:['김민수','김민수진','이서준','박지민','최유나','한여섯']},{name:'',side:'R',seats:['오일','유이','윤삼','장사','남궁민수','신육']},{name:'',side:'L',seats:['강가','조나','제갈하윤','정다섯','','']},{name:'',side:'R',seats:['','','','','','']}]};
const WORST={groom:'이서준',bride:'정하윤',date:'2027-12-17',tables:[{name:'',side:'L',seats:NAMES},{name:'',side:'R',seats:['오일','유이','','','','']},{name:'',side:'L',seats:['이','Jo','佐藤 花子','🎉박지민','','']},{name:'',side:'R',seats:['','','','','','']}]};
async function pg(w,{real=false,route}={}){ const ctx=await br.newContext({viewport:{width:w,height:860},deviceScaleFactor:2}); const p=await ctx.newPage();
  await p.addInitScript(real?()=>{window.__ME_PREVIEW_GUARD_TEST_OFF=true;Object.defineProperty(navigator,'webdriver',{get:()=>false});}:()=>{window.__ME_PREVIEW_GUARD_TEST_OFF=true;});
  if(route) await p.route('**://script.google.com/**',route); return {p,ctx}; }
const clean=p=>p.addStyleTag({content:'*{transition:none!important;animation:none!important}.reveal,body,section{opacity:1!important;transform:none!important}'});
const covered=(p,txt)=>p.evaluate(t=>{const s=[...document.querySelectorAll('[data-seat],.seat,.gr-nm,.gr-me,.rs-nm,[data-seat-edit]')].find(e=>e.textContent.trim()===t);if(!s)return 'none';const a=s.getBoundingClientRect();const top=document.elementFromPoint((a.left+a.right)/2,(a.top+a.bottom)/2);return s.contains(top)||top===s?'보임':'가림:'+(top&&top.textContent.trim().slice(0,8));},txt);
const brk=(p,sel)=>p.evaluate(s=>{const out={n:0,mid:[],small:[],cut:[],two:[]};document.querySelectorAll(s).forEach(e=>{if(!e.offsetParent)return;out.n++;const fs=parseFloat(getComputedStyle(e).fontSize);if(fs<11)out.small.push(e.textContent+'·'+fs);if(e.scrollWidth>e.clientWidth+1)out.cut.push(e.textContent);
  const tw=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n,mid=false,lines=new Set();while((n=tw.nextNode())){const t=Array.from(n.textContent);let off=0,prev=null,pc='';for(const ch of t){const r=document.createRange();r.setStart(n,off);r.setEnd(n,off+ch.length);off+=ch.length;const rc=r.getClientRects()[0];if(!rc||/\s/.test(ch)){pc=ch;continue;}lines.add(Math.round(rc.top));if(prev!==null&&rc.top-prev>2&&!/\s/.test(pc))mid=true;prev=rc.top;pc=ch;}}
  if(mid)out.mid.push(e.textContent);if(lines.size>1)out.two.push(e.textContent+'('+lines.size+'줄)');});return out;},sel);
const trunc=(p,sel)=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent).map(e=>{const c=getComputedStyle(e);return {t:e.textContent.trim(),cut:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1,fs:c.fontSize,lines:Math.round((e.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom))/(parseFloat(c.lineHeight)||parseFloat(c.fontSize)*1.3))};}),sel);
// ① 좌석표 · 실제 순서(첫 화면 → 1번 테이블 눌러 확대)
for(const w of [360,390,1280]){ const {p,ctx}=await pg(w,{real:true,route:r=>r.fulfill(J({ok:true,seat:DEMO}))});
  await p.goto(`${B}/seat.html?t=x`,{waitUntil:'load'}); await p.waitForTimeout(900); await clean(p);
  const t=await p.locator('[data-tbl="0"]').first().boundingBox(); if(t&&w<1000){ await p.mouse.click(t.x+t.width/2,t.y+t.height/2); await p.waitForTimeout(700); }
  R[`1 seat 확대 ${w} 정다섯`]=await covered(p,'정다섯'); R[`1 seat 확대 ${w} 김하나`]=await covered(p,'김하나');
  await p.locator('[data-gmap]').first().screenshot({path:`${OUT}/${TAG}-1-seat-zoom-${w}.png`}); await ctx.close(); }
// ① 마이페이지 편집기 · 실제 순서
for(const w of [360,390]){ const {p,ctx}=await pg(w,{real:true,route:r=>r.fulfill(J({ok:false}))});
  await p.goto(`${B}/mypage.html`,{waitUntil:'load'}); await p.waitForTimeout(900);
  await p.evaluate(t=>{window._mpStateD={production:{base:{weddingDate:'2027-12-17'},tracks:{}}};show('mypageView');document.getElementById('mp_production').style.display='block';startSeatFlow({tables:t},{headcount:''},'TESTTOKEN',{seatMode:'all'});},DEMO.tables);
  await p.waitForTimeout(900); await clean(p);
  const sc=p.locator('.smap-scroll').first(); const bb=await sc.boundingBox().catch(()=>null);
  if(bb){ await sc.scrollIntoViewIfNeeded(); const b2=await sc.boundingBox(); await p.mouse.click(b2.x+b2.width*0.25,b2.y+b2.height*0.15); await p.waitForTimeout(700); }
  R[`1 mypage 확대 ${w} 위 자리`]=await p.evaluate(()=>{const sc=document.querySelector('.smap-scroll');if(!sc)return 'no map';const back=[...document.querySelectorAll('.smap-cue')].filter(b=>!b.hidden);const r=sc.getBoundingClientRect();const seats=[...sc.querySelectorAll('.smap-s')].map(s=>s.getBoundingClientRect()).filter(a=>a.width>0);let hit=0;seats.forEach(a=>back.forEach(b=>{const c=b.getBoundingClientRect();if(a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top)hit++;}));return {알약:back.map(b=>b.textContent.trim()),겹친자리:hit};});
  await sc.screenshot({path:`${OUT}/${TAG}-1-mypage-zoom-${w}.png`}).catch(()=>{}); await ctx.close(); }
// ② 이름표 · 좌석표(확대 상태) + 하객 안내 전체 공개
for(const w of [360,390,1280]){ { const {p,ctx}=await pg(w,{route:r=>r.fulfill(J({ok:true,seat:WORST}))});
  await p.goto(`${B}/seat.html?t=x`,{waitUntil:'load'}); await p.waitForTimeout(900); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(600); await clean(p);
  R[`2 seat 이름표 ${w}`]=(await trunc(p,'[data-seat]')).map(x=>`${x.t}${x.cut?'(잘림)':''}·${x.fs}·${x.lines}줄`).join(' | ');
  R[`2 seat 잣대 ${w}`]=await brk(p,'[data-seat]');
  R[`2 seat 겹침 ${w}`]=await p.evaluate(()=>{const L=[...document.querySelectorAll('[data-seat],.smap-t')].map(e=>({e,r:e.getBoundingClientRect()}));let n=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i].r,b=L[j].r;const ov=Math.min(a.right,b.right)-Math.max(a.left,b.left),oh=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ov>2&&oh>2&&(L[i].e.hasAttribute('data-seat')&&L[j].e.hasAttribute('data-seat')))n.push(L[i].e.textContent+'×'+L[j].e.textContent);}return n;});
  await p.locator('[data-gmap]').first().screenshot({path:`${OUT}/${TAG}-2-seat-names-${w}.png`}); await ctx.close(); }
 { const {p,ctx}=await pg(w,{route:r=>{const b=r.request().postData()||'';r.fulfill(J(b.includes('guideView')?{ok:true,guide:{groom:'이서준',bride:'정하윤',date:'2027-12-17',seatToken:'st',seatFull:true,photoShare:''}}:{ok:true,seat:WORST}));}});
  await p.goto(`${B}/guide.html?g=t_x`,{waitUntil:'load'}); await p.waitForTimeout(1500); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500); await clean(p);
  R[`2 guide 잣대 ${w}`]=await brk(p,'.gr-nm');
  R[`2 guide 이름표 ${w}`]=(await trunc(p,'.gr-nm')).map(x=>`${x.t}${x.cut?'(잘림)':''}·${x.fs}·${x.lines}줄`).join(' | ');
  const g=p.locator('#seatMap [data-gmap], #seatMap').first(); await g.screenshot({path:`${OUT}/${TAG}-2-guide-names-${w}.png`}).catch(()=>{}); await ctx.close(); } }
// ② 보통 표본 — 세 글자 사이 네 글자 하나 · 두 줄이 되면 안 된다(이웃과 안 겹치므로)
for(const w of [360,390,1280]){ const {p,ctx}=await pg(w,{route:r=>r.fulfill(J({ok:true,seat:NORMAL}))});
  await p.goto(`${B}/seat.html?t=x`,{waitUntil:'load'}); await p.waitForTimeout(900); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(600); await clean(p);
  R[`2 보통 잣대 ${w}`]=await brk(p,'[data-seat]'); await p.locator('[data-gmap]').first().screenshot({path:`${OUT}/${TAG}-2-seat-normal-${w}.png`}); await ctx.close(); }
// ③ · ④ 편지
const COUPLE={ok:true,couple:{groomName:'이서준',brideName:'정하윤',weddingDate:'2027-12-17',weddingTime:'13:20',hasGroomEmail:true,hasBrideEmail:true}};
for(const w of [360,390,1280]) for(const mode of ['empty','space','fail','ok']){
  const {p,ctx}=await pg(w,{route:r=>{ if(r.request().method()==='GET') return r.fulfill(J(COUPLE)); r.fulfill(J(mode==='fail'?{ok:false,error:'지금은 보낼 수 없어요. 잠시 뒤 다시 눌러 주세요 (코드 G1)',ecode:'G1'}:{ok:true,delivered:true})); }});
  await p.goto(`${B}/live.html?e=x`,{waitUntil:'load'}); await p.waitForTimeout(2300); await clean(p);
  await p.evaluate(()=>document.getElementById('lfMessage').scrollIntoView({block:'center'}));
  if(mode==='space'){ await p.fill('#lfMessage','   '); await p.fill('#lfGuestName','  '); }
  if(mode==='fail'||mode==='ok'){ await p.fill('#lfMessage','두 분 결혼 축하해요.'); await p.fill('#lfGuestName','김민수진'); }
  await p.click('#lfSubmit'); await p.waitForTimeout(900);
  const st=await p.evaluate(()=>({err:[...document.querySelectorAll('.lf-err')].map(e=>e.textContent+'@'+(e.previousElementSibling&&e.previousElementSibling.id)+'/'+(e.getAttribute('role')||e.getAttribute('aria-live'))+'/'+getComputedStyle(e).fontSize),
    act:document.activeElement&&(document.activeElement.id||document.activeElement.className||document.activeElement.tagName),
    live:[...document.querySelectorAll('[aria-live],[role=status],[role=alert]')].filter(e=>e.closest('#letter, .letter-section, section')).map(e=>(e.id||e.className)+':'+e.textContent.trim().slice(0,40)).filter(x=>!/:$/.test(x)).slice(0,3)}));
  R[`3/4 live ${mode} ${w}`]=st;
  if(mode==='fail'||mode==='ok'){ const id=mode==='fail'?'letterError':'letterSent'; await p.evaluate(i=>document.getElementById(i).scrollIntoView({block:'center'}),id); }
  await p.screenshot({path:`${OUT}/${TAG}-34-live-${mode}-${w}.png`}); await ctx.close(); }
await br.close(); srv.close(); fs.writeFileSync(`${OUT}/${TAG}.json`,JSON.stringify(R,null,1));
for(const [k,v] of Object.entries(R)) console.log(k, typeof v==='string'?v.slice(0,300):JSON.stringify(v).slice(0,300));
