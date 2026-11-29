import fs from 'node:fs';
import vm from 'node:vm';
const calls = [];
const listeners = {};
class El { constructor(){ this.dataset={}; this.paused=false; this.ended=false; this.currentTime=5; this.parentElement=null; }
  getAttribute(n){ return this.label||null; } querySelector(){ return null; }
  pause(){ this.paused=true; } play(){ this.paused=false; return Promise.resolve(); } }
class Proto { play(){ return Promise.resolve(); } }
const ctx = { setInterval:()=>1, clearInterval:()=>{}, window:{ HTMLMediaElement: Proto }, document:{ addEventListener:(t,f)=>{ listeners[t]=f; } }, HTMLMediaElement: Proto };
ctx.window.AnyasAndroid = { mediaState:(t,sub,p,pos,dur)=>calls.push(['state',t,p,pos,dur,sub]), mediaStop:()=>calls.push(['stop']) };
vm.createContext(ctx); vm.runInContext(fs.readFileSync('js/audio-session.js','utf8'), ctx);
const a = new El(); a.id='morningWardAudio'; a.dataset.audioSource='audio/adhkar-morning-mishary-alafasy.mp3';
let ok = 0, fail = 0; const check=(c,m)=>{ if(c){ok++;}else{fail++;console.log('FAIL',m);} };
listeners.playing({target:a}); check(JSON.stringify(calls.at(-1))===JSON.stringify(['state','أذكار الصباح',true,5000,0,'بصوت الشيخ مشاري العفاسي']),'playing reports title');
listeners.pause({target:a}); check(calls.at(-1)[2]===false,'pause reports paused');
ctx.window.__anyasMediaCommand('play'); check(a.paused===false,'play command resumes');
ctx.window.__anyasMediaCommand('pause'); check(a.paused===true,'pause command pauses');
ctx.window.__anyasMediaCommand('stop'); check(a.currentTime===0 && calls.at(-1)[0]==='stop','stop resets and clears');
listeners.playing({target:a}); a.ended=true; listeners.ended({target:a}); check(calls.at(-1)[0]==='stop','ended clears');
const other = new El(); listeners.pause({target:other}); const n=calls.length; listeners.pause({target:other}); check(calls.length===n,'other element ignored');
ctx.window.__anyasMediaCommand('back'); check(a.currentTime===0,'back clamps at zero');
const w=new El(); w.id='x'; w.parentElement={querySelector:()=>({textContent:'أهلًا بك في أنياس'})}; listeners.playing({target:w}); check(calls.at(-1)[1]==='أنياس','page headings are ignored');
const k=new El(); k.dataset.audioSource='audio/ayat-al-kursi-mishary-alafasy.mp3'; listeners.playing({target:k}); check(calls.at(-1)[1]==='آية الكرسي','source filename title');
const det={isConnected:false,dataset:{},addEventListener(n,f){(this.ev=this.ev||{})[n]=f;},currentTime:3,duration:100,paused:false,ended:false,src:'audio/adhan.mp3?v=1',id:''}; ctx.window.anyasMuezzinPreview=det; ctx.window.HTMLMediaElement.prototype.play.call(det); check(det.__anyasMediaHooked===true && det.ev.playing,'detached Audio gets hooked'); det.ev.playing({target:det}); check(calls.at(-1)[1]==='الأذان' && calls.at(-1)[3]===3000 && calls.at(-1)[4]===100000,'detached adhan preview reports title, position, duration');
console.log(`audio-session checks ${ok} ok, ${fail} failed`); process.exit(fail?1:0);
