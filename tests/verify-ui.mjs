import puppeteer from 'puppeteer-core';
const results = [];
const check = (name, ok, detail) => { results.push({name, ok, detail}); console.log(`${ok?'PASS':'FAIL'} ${name}${detail?' — '+detail:''}`); };
const browser = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});

async function open(w=360,h=800,seed){
  const page = await browser.newPage();
  await page.setViewport({width:w,height:h,deviceScaleFactor:2,isMobile:true,hasTouch:true});
  page.on('pageerror', e => console.log('PAGEERROR:', String(e).slice(0,200)));
  await page.evaluateOnNewDocument((seed)=>{
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded','1');
      localStorage.clear();
      localStorage.setItem('anyas_onboarding_completed','true');
      if (seed) Object.entries(seed).forEach(([k,v])=>localStorage.setItem(k,v));
    }
  }, seed||null);
  await page.goto('http://127.0.0.1:8123/index.html', {waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,1600));
  await page.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تم'); if(b) b.click(); });
  return page;
}
async function settingsReady(page){
  await page.evaluate(()=>{
    window.goToPage('settings');
    const tg=[...document.querySelectorAll('#page-settings .settings-section-toggle')].find(t=>t.textContent.includes('الصلاة والمواقيت')); if(tg) tg.click();
  });
  await new Promise(r=>setTimeout(r,600));
}

// ---------- defect 2: location row ----------
for (const theme of ['light','dark']) {
  const page = await open(360,800, theme==='dark' ? {anyas_themeMode:'dark'} : {anyas_themeMode:'light'});
  await settingsReady(page);
  const m = await page.evaluate(()=>{
    const row=document.querySelector('.location-setting');
    const r=row.getBoundingClientRect();
    const info=row.querySelector('.setting-info').getBoundingClientRect();
    const title=row.querySelector('.setting-title').getBoundingClientRect();
    const desc=row.querySelector('.setting-description').getBoundingClientRect();
    const acts=row.querySelector('.location-setting-actions').getBoundingClientRect();
    const btns=[...row.querySelectorAll('.setting-action-button')].map(b=>({t:b.textContent.trim(), w:Math.round(b.getBoundingClientRect().width)}));
    return {rowW:Math.round(r.width), infoW:Math.round(info.width), infoBottom:Math.round(info.bottom), titleH:Math.round(title.height), descW:Math.round(desc.width), descH:Math.round(desc.height), actsTop:Math.round(acts.top), actsW:Math.round(acts.width), btns};
  });
  check(`location row label is full width (${theme})`, m.infoW >= m.rowW - 30, `info ${m.infoW}px of row ${m.rowW}px`);
  check(`location buttons sit below the label (${theme})`, m.actsTop >= m.infoBottom - 2, `actions top ${m.actsTop} vs label bottom ${m.infoBottom}`);
  check(`location description is not squeezed (${theme})`, m.descW >= 250 && m.descH <= 40, `desc ${m.descW}x${m.descH}`);
  check(`location keeps both actions with same wording (${theme})`, m.btns.length===2 && m.btns[0].t==='استخدام موقعي الحالي' && m.btns[1].t==='اختيار المدينة يدويًا', JSON.stringify(m.btns));
  await page.evaluate(()=>document.querySelector('.location-setting').scrollIntoView({block:'center'}));
  await new Promise(r=>setTimeout(r,300));
  await page.screenshot({path:`/downloads/verify-location-${theme}.png`});
  await page.close();
}

// ---------- defect 3: counters ----------
{
  const page = await open();
  await settingsReady(page);
  await page.evaluate(()=>{
    const g=[...document.querySelectorAll('#page-settings .settings-section-toggle')].find(t=>t.textContent.includes('إشعارات الصلاة')); if(g) g.click();
  });
  await new Promise(r=>setTimeout(r,500));
  const c = await page.evaluate(()=>{
    const out=[];
    for (const el of document.querySelectorAll('[data-notification-group-status]')) {
      const txt=el.textContent, range=document.createRange(), pos=[];
      for (let i=0;i<txt.length;i++){ range.setStart(el.firstChild,i); range.setEnd(el.firstChild,i+1); pos.push({ch:txt[i], x:range.getBoundingClientRect().left}); }
      const digits=pos.filter(p=>/[٠-٩]/.test(p.ch));
      out.push({txt, dir:getComputedStyle(el).direction, bidi:getComputedStyle(el).unicodeBidi, firstDigitX:Math.round(digits[0].x), lastDigitX:Math.round(digits[digits.length-1].x)});
    }
    return out;
  });
  const ok = c.every(x => x.firstDigitX < x.lastDigitX);
  check('counter reads enabled before total (left to right)', ok, JSON.stringify(c.map(x=>`${x.txt} dir=${x.dir}`)));
  // set two toggles on in the prayer group and confirm ٢ / ٣
  const live = await page.evaluate(()=>{
    const group=document.querySelector('[data-notification-settings-group="prayer"]');
    const boxes=[...group.querySelectorAll('.notification-settings-group-content input[type=checkbox]')];
    boxes.slice(0,2).forEach(b=>{ b.checked=true; b.dispatchEvent(new Event('change',{bubbles:true})); });
    const el=group.querySelector('[data-notification-group-status]');
    const range=document.createRange(), pos=[];
    const txt=el.textContent;
    for (let i=0;i<txt.length;i++){ range.setStart(el.firstChild,i); range.setEnd(el.firstChild,i+1); pos.push({ch:txt[i], x:Math.round(range.getBoundingClientRect().left)}); }
    return {txt, pos};
  });
  const digits = live.pos.filter(p=>/[٠-٩]/.test(p.ch));
  check('two of three renders as ٢ before ٣', live.txt.replace(/\u200e/g,'').trim()==='٢ / ٣' && digits[0].x < digits[1].x, `${live.txt.replace(/\u200e/g,'<LRM>')} at x ${digits.map(d=>d.x).join(',')}`);
  // كل عدّاد في التطبيق: الرقم الأول على اليسار مهما كان اتجاه الصفحة
  const allCounters = await page.evaluate(()=>{
    const sels=['#dailyOverviewPrayerCount','#dailyOverviewDhikrCount','#dailyOverviewSunnahCount','#sunnahProgressText','#homeFridayCount','[data-wird-count="morning"]','[data-wird-count="evening"]'];
    const out=[];
    for (const sel of sels){
      const el=document.querySelector(sel);
      if(!el){out.push({sel,err:'missing'});continue;}
      const touched=[]; let n=el;
      while(n&&n!==document.body){ if(getComputedStyle(n).display==='none'){touched.push(n); n.style.setProperty('display','block','important');} n=n.parentElement; }
      const box=el.getBoundingClientRect(); const t=el.firstChild;
      let rec={sel,w:Math.round(box.width)};
      if(t&&t.nodeType===3){
        const str=t.textContent;
        const idx=[...str].map((c,i)=>/[\u0660-\u0669]/.test(c)?i:-1).filter(i=>i>=0).slice(0,2);
        if(idx.length===2){ const x=i=>{const rg=document.createRange();rg.setStart(t,i);rg.setEnd(t,i+1);return Math.round(rg.getBoundingClientRect().left);};
          rec.txt=str.replace(/\u200e/g,''); rec.xa=x(idx[0]); rec.xb=x(idx[1]); rec.ok=box.width>0 && x(idx[0])<x(idx[1]); }
      }
      touched.forEach(e=>e.style.removeProperty('display'));
      out.push(rec);
    }
    return out;
  });
  check('every counter shows the first number on the left', allCounters.every(c=>c.ok), JSON.stringify(allCounters));
  await page.evaluate(()=>document.querySelector('[data-notification-settings-group="prayer"]').scrollIntoView({block:'center'}));
  await new Promise(r=>setTimeout(r,300));
  await page.screenshot({path:'/downloads/verify-counters.png'});
  await page.close();
}

// ---------- defect 4: quiet hours ----------
{
  const page = await open();
  await settingsReady(page);
  const q = await page.evaluate(()=>{
    const s=document.getElementById('quietHoursStart'), e=document.getElementById('quietHoursEnd');
    return {start:s.value, end:e.value, startLabel:s.parentNode.querySelector('.tp-value')?.textContent, endLabel:e.parentNode.querySelector('.tp-value')?.textContent};
  });
  check('quiet hours default to midnight to 6am', q.start==='00:00' && q.end==='06:00', JSON.stringify(q));
  check('midnight renders as ١٢:٠٠ ص', (q.startLabel||'').includes('ص') && (q.startLabel||'').includes('١٢'), q.startLabel);
  check('6am renders as ٠٦:٠٠ ص', (q.endLabel||'').includes('ص'), q.endLabel);
  await page.evaluate(()=>document.querySelector('.quiet-hours-panel').scrollIntoView({block:'center'}));
  await new Promise(r=>setTimeout(r,300));
  await page.screenshot({path:'/downloads/verify-quiet.png'});
  await page.close();
  // migration from a stored noon start
  const p2 = await open(360,800,{anyas_quietHoursStart:'12:00', anyas_quietHoursEnd:'06:00'});
  await settingsReady(p2);
  const q2 = await p2.evaluate(()=>{
    const s=document.getElementById('quietHoursStart');
    return {value:s.value, label:s.parentNode.querySelector('.tp-value')?.textContent, stored:localStorage.getItem('anyas_quietHoursStart')};
  });
  check('stored noon start with 6am end is restored to midnight', q2.value==='00:00' && q2.stored==='00:00', JSON.stringify(q2));
  await p2.close();
}

// ---------- defect 1: mushaf paging ----------
for (const [w,h] of [[360,800],[360,900]]) {
  const page = await open(w,h);
  await page.evaluate(()=>window.goToPage('quran'));
  await new Promise(r=>setTimeout(r,400));
  await page.evaluate(()=>window.anyasQuranOpenPage(4));
  await new Promise(r=>setTimeout(r,1200));
  const m = await page.evaluate(()=>{
    const art=document.querySelector('#quranReader .quran-page');
    const paras=[...art.querySelectorAll('.quran-text')];
    const last=paras[paras.length-1];
    const r=document.createRange(); r.selectNodeContents(last);
    const rects=[...r.getClientRects()];
    const maxBottom=Math.max(...rects.map(x=>x.bottom));
    const onLast=rects.filter(x=>x.bottom>=maxBottom-2);
    const left=Math.min(...onLast.map(x=>x.left)), right=Math.max(...onLast.map(x=>x.right));
    const pn=art.querySelector('.quran-pageno').getBoundingClientRect();
    return {fill:Math.round((right-left)/last.clientWidth*100), lastBottom:Math.round(maxBottom), pagenoTop:Math.round(pn.top), overflow:art.classList.contains('quran-overflow'), fs:getComputedStyle(last).fontSize};
  });
  check(`page 4 last line is not an orphan at ${w}x${h}`, m.fill >= 60 && !m.overflow, JSON.stringify(m));
  await page.screenshot({path:`/downloads/verify-mushaf-p4-${h}.png`});
  await page.close();
}
{
  const page = await open(360,900);
  const cdp = await page.createCDPSession();
  await page.evaluate(()=>window.goToPage('quran'));
  await new Promise(r=>setTimeout(r,400));
  await page.evaluate(()=>window.anyasQuranOpenPage(4));
  await new Promise(r=>setTimeout(r,1000));
  const touch = async (type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,radiusX:5,radiusY:5,force:1,id:1}]});
  const state = ()=>page.evaluate(()=>({
    pages:[...document.querySelectorAll('#quranReader .quran-page')].map(p=>({pg:p.dataset.pg,tf:p.style.transform})),
    scrollY:Math.round(window.scrollY),
    pageno:[...document.querySelectorAll('#quranReader .quran-pageno span')].map(s=>s.textContent)
  }));
  const before = await state();
  // short horizontal swipe that must not turn and must leave the page still
  await touch('touchStart',300,430);
  for (const [x,y] of [[285,431],[268,432],[250,433]]) { await touch('touchMove',x,y); await new Promise(r=>setTimeout(r,16)); }
  await touch('touchEnd');
  await new Promise(r=>setTimeout(r,500));
  const afterShort = await state();
  check('a swipe that does not complete leaves the page still', afterShort.pages.length===1 && afterShort.pages[0].pg==='4' && !afterShort.pages[0].tf, JSON.stringify(afterShort.pages));
  // diagonal swipe must not drag the page sideways
  await touch('touchStart',300,430);
  for (const [x,y] of [[292,445],[284,460],[276,475],[268,490],[260,505]]) { await touch('touchMove',x,y); await new Promise(r=>setTimeout(r,16)); }
  const mid = await state();
  await touch('touchEnd');
  await new Promise(r=>setTimeout(r,400));
  check('a diagonal swipe does not move the page sideways', mid.pages.length===1 && !mid.pages[0].tf, JSON.stringify(mid.pages));
  // full horizontal swipe turns exactly one page and lands at the same top offset
  const topBefore = await page.evaluate(()=>Math.round(document.querySelector('#quranReader .quran-page').getBoundingClientRect().top));
  await touch('touchStart',320,430);
  for (let i=1;i<=8;i++){ await touch('touchMove',320-i*28,430+i*2); await new Promise(r=>setTimeout(r,16)); }
  await touch('touchEnd');
  await new Promise(r=>setTimeout(r,700));
  const afterTurn = await page.evaluate(()=>({
    pages:[...document.querySelectorAll('#quranReader .quran-page')].map(p=>({pg:p.dataset.pg,tf:p.style.transform})),
    top:Math.round(document.querySelector('#quranReader .quran-page').getBoundingClientRect().top),
    scrollY:Math.round(window.scrollY),
    pageno:document.querySelector('#quranReader .quran-pageno span')?.textContent,
    sub:document.getElementById('quranSub')?.textContent
  }));
  check('a completed swipe turns exactly one page and clears its transform', afterTurn.pages.length===1 && Math.abs(Number(afterTurn.pages[0].pg)-4)===1 && !afterTurn.pages[0].tf, JSON.stringify(afterTurn.pages)+' from page 4');
  check('the new page lands at the same top offset', Math.abs(afterTurn.top - topBefore) <= 1 && afterTurn.scrollY===0, `top ${topBefore} → ${afterTurn.top}, scrollY ${afterTurn.scrollY}`);
  await page.screenshot({path:'/downloads/verify-mushaf-after-turn.png'});
  await page.close();
}
await browser.close();
const failed = results.filter(r=>!r.ok);
console.log(`\n${results.length-failed.length}/${results.length} checks passed`);
if (failed.length) process.exitCode = 1;
