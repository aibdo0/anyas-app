import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:360,height:900,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,120)));
await p.evaluateOnNewDocument(()=>{ localStorage.clear(); localStorage.setItem('anyas_onboarding_completed','true'); });
await p.goto('http://127.0.0.1:8123/index.html',{waitUntil:'networkidle2'});
await new Promise(r=>setTimeout(r,1500));
await p.evaluate(()=>{ const btn=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تم'); if(btn) btn.click(); });
await p.evaluate(()=>window.goToPage('names'));
await new Promise(r=>setTimeout(r,1800));
const info = await p.evaluate(()=>{
  const host=document.getElementById('namesList');
  const heads=[...host.querySelectorAll('.nm-section-head')].map(h=>h.textContent);
  const cards=[...host.querySelectorAll('.nm-card')];
  const chips=[...host.querySelectorAll('.nm-chip')].map(c=>c.textContent);
  const sunnahCard=cards[cards.length-1];
  return {heads, cards:cards.length, chips:chips.length, unique:new Set(chips).size,
    sunnahChips:sunnahCard.querySelectorAll('.nm-chip').length,
    sunnahRef:sunnahCard.querySelector('.nm-ref').textContent,
    sunnahVerse:sunnahCard.querySelector('.nm-verse').textContent.slice(0,70)};
});
console.log(JSON.stringify({info, errs},null,1));
await p.evaluate(()=>{ const h=[...document.querySelectorAll('.nm-section-head')][0]; h.scrollIntoView({block:'start'}); });
await new Promise(r=>setTimeout(r,400));
await p.screenshot({path:'/downloads/names-sections.png'});
await p.evaluate(()=>{ const cards=[...document.querySelectorAll('.nm-card')]; cards[cards.length-1].scrollIntoView({block:'center'}); });
await new Promise(r=>setTimeout(r,400));
await p.screenshot({path:'/downloads/names-sunnah.png'});
await b.close();
