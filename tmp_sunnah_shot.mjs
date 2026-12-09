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
  await new Promise(r=>setTimeout(r,1800));
  const pos = await p.evaluate(()=>{
    const host=document.getElementById('namesList');
    const heads=[...host.querySelectorAll('.nm-section-head')];
    const sunnahHead=heads[1];
    const card=[...host.querySelectorAll('.nm-card')].pop();
    const y = sunnahHead.getBoundingClientRect().top + window.scrollY - 70;
    window.scrollTo(0,y);
    return {y, headText:sunnahHead.textContent, chips:card.querySelectorAll('.nm-chip').length, ref:card.querySelector('.nm-ref').textContent};
  });
  await new Promise(r=>setTimeout(r,500));
  console.log(theme, JSON.stringify(pos));
  await p.screenshot({path:`/downloads/names-sunnah-card-${theme}.png`});
  await p.close();
}
await b.close();
