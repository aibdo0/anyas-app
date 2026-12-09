import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:360,height:800,deviceScaleFactor:1,isMobile:true,hasTouch:true});
const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,140)));
p.on('console', m => { if (m.type()==='error') errs.push('console: '+m.text().slice(0,140)); });
await p.evaluateOnNewDocument(()=>{ localStorage.clear(); localStorage.setItem('anyas_onboarding_completed','true'); });
await p.goto('http://127.0.0.1:8123/index.html',{waitUntil:'networkidle2'});
await new Promise(r=>setTimeout(r,1500));
await p.evaluate(()=>{ const btn=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تم'); if(btn) btn.click(); });
const ids = ['home','quran','prayer-schedule','qibla','azkar','azkar-detail','tasbeeh','radio','names','tasks','worship','saved','mosques','more','settings','notif-log','about','privacy','city-picker'];
const out=[];
for (const id of ids) {
  errs.length = 0;
  const r = await p.evaluate((id)=>{
    try { window.goToPage(id); } catch(e) { return {id, threw:String(e).slice(0,80)}; }
    const el = document.getElementById('page-'+id);
    if (!el) return {id, missing:true};
    const txt = (el.innerText||'').trim();
    return {id, active: el.classList.contains('active'), chars: txt.length, h: Math.round(el.getBoundingClientRect().height), first: txt.slice(0,40).replace(/\s+/g,' ')};
  }, id);
  await new Promise(r=>setTimeout(r,350));
  out.push({...r, errs:[...new Set(errs)]});
}
console.log(JSON.stringify(out,null,1));
await b.close();
