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
  const info = await p.evaluate(()=>{
    const host=document.getElementById('namesList');
    const card=[...host.querySelectorAll('.nm-card')].pop();
    card.scrollIntoView({block:'center'});
    const r=card.getBoundingClientRect();
    // find scrollable ancestor
    let sc=null, n=card.parentElement;
    while(n && n!==document.body){ const cs=getComputedStyle(n); if(/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight>n.clientHeight){ sc={el:n.id||n.className, top:Math.round(n.scrollTop)}; break; } n=n.parentElement; }
    return {rectTop:Math.round(r.top), rectBottom:Math.round(r.bottom), vh:window.innerHeight, scrollY:Math.round(window.scrollY), scroller:sc, chips:card.querySelectorAll('.nm-chip').length, head:[...host.querySelectorAll('.nm-section-head')].pop().textContent};
  });
  await new Promise(r=>setTimeout(r,600));
  const after = await p.evaluate(()=>{ const host=document.getElementById('namesList'); const card=[...host.querySelectorAll('.nm-card')].pop(); const r=card.getBoundingClientRect(); return {rectTop:Math.round(r.top), rectBottom:Math.round(r.bottom), scrollY:Math.round(window.scrollY)}; });
  console.log(theme, JSON.stringify({info, after}));
  await p.screenshot({path:`/downloads/names-sunnah-card-${theme}.png`});
  await p.close();
}
await b.close();
