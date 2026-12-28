import {chromium, devices} from 'playwright';
import fs from 'node:fs/promises';
const groups=[{"en":"/en/december-2026-10","ru":"/december-2026-10","zh-CN":"/zh-cn/library/december-2026-10","vi":"/vi/library/vi-december-2026-10"},{"en":"/en/december-2026-11","ru":"/december-2026-11","zh-CN":"/zh-cn/library/december-2026-11","vi":"/vi/library/vi-december-2026-11"},{"en":"/en/december-2026-12","ru":"/december-2026-12","zh-CN":"/zh-cn/library/december-2026-12","vi":"/vi/library/vi-december-2026-12"},{"en":"/en/december-2026-14","ru":"/december-2026-14","zh-CN":"/zh-cn/library/december-2026-14","vi":"/vi/library/vi-december-2026-14"},{"en":"/en/december-2026-16","ru":"/december-2026-16","zh-CN":"/zh-cn/library/december-2026-16","vi":"/vi/library/vi-december-2026-16"},{"en":"/en/december-2026-18","ru":"/december-2026-18","zh-CN":"/zh-cn/library/december-2026-18","vi":"/vi/library/vi-december-2026-18"},{"en":"/en/december-2026-20","ru":"/december-2026-20","zh-CN":"/zh-cn/library/december-2026-20","vi":"/vi/library/vi-december-2026-20"},{"en":"/en/december-2026-22","ru":"/december-2026-22","zh-CN":"/zh-cn/library/december-2026-22","vi":"/vi/library/vi-december-2026-22"},{"en":"/en/december-2026-24","ru":"/december-2026-24","zh-CN":"/zh-cn/library/december-2026-24","vi":"/vi/library/vi-december-2026-24"},{"en":"/en/eating-out-after-bariatric-surgery","ru":"/eda-v-kafe-posle-bariatrii","zh-CN":"/zh-cn/library/eating-out-after-bariatric-surgery","vi":"/vi/library/vi-eating-out-after-bariatric-surgery"},{"en":"/en/reading-supplement-labels","ru":"/reading-supplement-labels","zh-CN":"/zh-cn/library/reading-supplement-labels","vi":"/vi/library/vi-reading-supplement-labels"},{"en":"/en/sugar-in-drinks-reading-labels","ru":"/sahara-v-napitkah-chitaem-etiketku","zh-CN":"/zh-cn/library/sugar-in-drinks-reading-labels","vi":"/vi/library/vi-sugar-in-drinks-reading-labels"}];
const origin='https://bariatria.pro';
const jobs=[];
for (const [i,g] of groups.entries()) for(const lang of ['zh-CN','vi']) jobs.push({id:'g'+(i+1)+'-'+lang+'-390',path:g[lang],lang,kind:'feed',w:390});
const last=groups.at(-1);
for(const lang of ['en','ru']) jobs.push({id:'sample-'+lang+'-390',path:last[lang],lang,kind:'comparison',w:390});
for(const lang of ['en','zh-CN','vi']) jobs.push({id:'sample-'+lang+'-320',path:last[lang],lang,kind:lang==='en'?'comparison':'feed',w:320});
for(const [lang,path] of Object.entries({'ru':'/','en':'/en/','zh-CN':'/zh-cn/','vi':'/vi/'}))jobs.push({id:'home-'+lang+'-390',path,lang,kind:'home',w:390});
await fs.mkdir('qa-output',{recursive:true});
let browser;
try {browser=await chromium.launch({channel:'chrome',headless:true});}
catch(e){console.error('Chrome unavailable:',String(e)); throw e;}
const results=[];
async function test(j){
 const context=await browser.newContext({...devices['iPhone 13'],browserName:undefined,viewport:{width:j.w,height:844},screen:{width:j.w,height:844}});
 const page=await context.newPage(); const r={...j,url:origin+j.path};
 try{
  const response=await page.goto(r.url,{waitUntil:'domcontentloaded',timeout:30000}); r.status=response?.status(); 
  if(j.kind==='feed')await page.locator('.t-feed__post-popup__title').waitFor({state:'visible',timeout:18000});
  else await page.locator('body').waitFor({state:'visible',timeout:18000});
  await page.waitForLoadState('load',{timeout:8000}).catch(()=>{});
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,4500))])).catch(()=>{});
  if(j.kind==='feed')await page.locator('#intl-article-shared .intl-logo img').first().waitFor({state:'visible',timeout:8000});
  await page.waitForTimeout(900);
  r.actual=await page.evaluate(()=>{
   const b=document.body,d=document.documentElement;
   const el=document.querySelector('.t-feed__post-popup__title') || [...document.querySelectorAll('h1,[role="heading"][aria-level="1"]')].find(e=>e.getClientRects().length);
   const content=document.querySelector('.t-feed__post-popup__text')||document.querySelector('main')||b;
   const logo=[...document.querySelectorAll('.intl-logo img')].find(e=>e.getClientRects().length);
   const rect=e=>{if(!e)return null;const s=e.getBoundingClientRect();return {x:s.x,y:s.y,w:s.width,h:s.height,right:s.right}};
   const links=[...document.querySelectorAll('.intl-languages a')].filter(e=>e.getClientRects().length).map(a=>({lang:a.lang,text:a.textContent.trim(),href:a.getAttribute('href'),rect:rect(a)}));
   let p=[...content.querySelectorAll('p,.t-redactor__text,.t-redactor__tte-view div')].find(e=>e.innerText?.length>120&&e.getClientRects().length);
   return {url:location.href,title:document.title,lang:d.lang,width:innerWidth,clientWidth:d.clientWidth,scrollWidth:Math.max(d.scrollWidth,b.scrollWidth),dpr:devicePixelRatio,touch:navigator.maxTouchPoints,ua:navigator.userAgent,bodyLength:b.innerText.length,titleText:el?.innerText||null,titleRect:rect(el),contentRect:rect(content),fontSize:p?getComputedStyle(p).fontSize:null,logoLoaded:logo?logo.complete&&logo.naturalWidth>0:null,logoRect:rect(logo),menuVisible:[...document.querySelectorAll('.intl-menu summary')].some(e=>e.getClientRects().length),links,robots:document.querySelector('meta[name=robots]')?.content||null};
  });
  await page.screenshot({path:'qa-output/'+j.id+'.jpg',type:'jpeg',quality:75,animations:'disabled',timeout:10000});
  const menu=page.locator('.intl-menu summary').first();
  if(await menu.isVisible().catch(()=>false)){
   await menu.click({timeout:4000});
   r.menuOpened=await menu.evaluate(e=>e.closest('details')?.open===true).catch(()=>false);
   await menu.click({timeout:4000}).catch(()=>{});
  }
  let a=r.actual;
  r.pass=r.status===200&&new URL(a.url).pathname.replace(/\/$/,'')===j.path.replace(/\/$/,'')&&a.width===j.w&&a.scrollWidth<=j.w+2&&a.bodyLength>150&&
   (j.kind!=='feed'||(a.lang===j.lang&&a.titleRect?.w>0&&a.titleRect.x>=-1&&a.titleRect.right<=j.w+1&&a.logoLoaded&&a.links.length===8&&a.menuVisible&&r.menuOpened===true&&a.links.filter(l=>l.rect.y<844&&l.rect.y>=0).every(l=>l.rect.x>=-1&&l.rect.right<=j.w+1)));
 }catch(e){r.error=String(e);r.pass=false;}
 finally{await context.close(); results.push(r);console.log(JSON.stringify({id:j.id,pass:r.pass,status:r.status,width:r.actual?.width,scroll:r.actual?.scrollWidth,logo:r.actual?.logoLoaded,menu:r.menuOpened,error:r.error}));}
}
let next=0;await Promise.all(Array.from({length:4},async()=>{while(next<jobs.length){const j=jobs[next++];await test(j);}}));
await browser.close();await fs.writeFile('qa-output/results.json',JSON.stringify(results,null,2));
const bad=results.filter(r=>!r.pass);console.log('Passed '+(results.length-bad.length)+'/'+results.length+'; failed '+bad.map(r=>r.id).join(', '));if(bad.length)process.exitCode=1;
