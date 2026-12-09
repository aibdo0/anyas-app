import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage']});
for (const theme of ['light','dark']) {
  const p = await b.newPage();
  await p.setViewport({width:360,height:900,deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument((seed)=>{ localStorage.clear(); localStorage.setItem('anyas_onboarding_completed','true'); if(seed) Object.entries(seed).forEach(([k,v])=>localStorage.setItem(k,v)); }, {anyas_themeMode:theme});
  await p.goto('http://127.0.0.1:8123/index.html',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,1500));
  await p.evaluate(()=>{ const btn=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تم'); if(btn) btn.click(); });
  await p.evaluate(()=>window.goToPage('names'));
  await new Promise(r=>setTimeout(r,2000));
  await p.evaluate(()=>{ document.documentElement.style.scrollBehavior='auto'; document.body.style.scrollBehavior='auto'; });
  let rect=null;
  for (let i=0;i<8;i++){
    rect = await p.evaluate(()=>{
      const host=document.getElementById('namesList');
      const head=[...host.querySelectorAll('.nm-section-head')].pop();
      const y = head.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo(0, Math.max(0,y));
      const r=head.getBoundingClientRect();
      return {top:Math.round(r.top), scrollY:Math.round(window.scrollY)};
    });
    if (rect.top>=0 && rect.top<300) break;
    await new Promise(r=>setTimeout(r,400));
  }
  await new Promise(r=>setTimeout(r,400));
  const fin = await p.evaluate(()=>{ const host=document.getElementById('namesList'); const head=[...host.querySelectorAll('.nm-section-head')].pop(); const card=[...host.querySelectorAll('.nm-card')].pop(); const r=head.getBoundingClientRect(), rc=card.getBoundingClientRect(); return {headTop:Math.round(r.top), cardTop:Math.round(rc.top), cardBottom:Math.round(rc.bottom), chips:card.querySelectorAll('.nm-chip').length}; });
  console.log(theme, JSON.stringify(fin));
  await p.screenshot({path:`/downloads/names-sunnah-card-${theme}.png`});
  await p.close();
}
await b.close();
