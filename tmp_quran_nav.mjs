import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:360,height:800,deviceScaleFactor:1,isMobile:true,hasTouch:true});
const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,140)));
await p.evaluateOnNewDocument(()=>{ localStorage.clear(); localStorage.setItem('anyas_onboarding_completed','true'); });
await p.goto('http://127.0.0.1:8123/index.html',{waitUntil:'networkidle2'});
await new Promise(r=>setTimeout(r,1500));
await p.evaluate(()=>{ const btn=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تم'); if(btn) btn.click(); });
const click = await p.evaluate(()=>{
  const nav=[...document.querySelectorAll('[data-page], .bottom-nav button, nav button, .tab-bar button')];
  const labels=nav.map(n=>({t:(n.textContent||'').trim().slice(0,20), dp:n.dataset.page||n.dataset.go||''}));
  const q=nav.find(n=>/القرآن|قرآن|quran/i.test(n.textContent||'') || /quran/.test(n.dataset.page||'') || /quran/.test(n.dataset.go||''));
  if(q){ q.click(); return {clicked:true, labels}; }
  return {clicked:false, labels};
});
await new Promise(r=>setTimeout(r,1800));
const state = await p.evaluate(()=>{
  const el=document.getElementById('page-quran');
  const reader=document.querySelector('#quranReader .quran-page');
  return {active:el?.classList.contains('active'), chars:(el?.innerText||'').trim().length,
    readerPage:reader?reader.dataset.pg:null,
    hasSheet: !!document.querySelector('.quran-sheet:not([hidden])'),
    pageno: document.querySelector('#quranReader .quran-pageno span')?.textContent || null};
});
console.log(JSON.stringify({click, state, errs:[...new Set(errs)]},null,1));
await b.close();
