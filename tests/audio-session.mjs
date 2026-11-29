import fs from 'node:fs';
import vm from 'node:vm';
const calls = [];
const listeners = {};
class El { constructor(){ this.dataset={}; this.paused=false; this.ended=false; this.currentTime=5; this.parentElement=null; }
  getAttribute(n){ return this.label||null; } querySelector(){ return null; }
  pause(){ this.paused=true; } play(){ this.paused=false; return Promise.resolve(); } }
const ctx = { window:{}, document:{ addEventListener:(t,f)=>{ listeners[t]=f; } }, HTMLMediaElement: El };
ctx.window.AnyasAndroid = { mediaState:(t,p)=>calls.push(['state',t,p]), mediaStop:()=>calls.push(['stop']) };
vm.createContext(ctx); vm.runInContext(fs.readFileSync('js/audio-session.js','utf8'), ctx);
const a = new El(); a.label='سورة الكهف';
let ok = 0, fail = 0; const check=(c,m)=>{ if(c){ok++;}else{fail++;console.log('FAIL',m);} };
listeners.playing({target:a}); check(JSON.stringify(calls.at(-1))===JSON.stringify(['state','سورة الكهف',true]),'playing reports title');
listeners.pause({target:a}); check(calls.at(-1)[2]===false,'pause reports paused');
ctx.window.__anyasMediaCommand('play'); check(a.paused===false,'play command resumes');
ctx.window.__anyasMediaCommand('pause'); check(a.paused===true,'pause command pauses');
ctx.window.__anyasMediaCommand('stop'); check(a.currentTime===0 && calls.at(-1)[0]==='stop','stop resets and clears');
listeners.playing({target:a}); a.ended=true; listeners.ended({target:a}); check(calls.at(-1)[0]==='stop','ended clears');
const other = new El(); listeners.pause({target:other}); const n=calls.length; listeners.pause({target:other}); check(calls.length===n,'other element ignored');
console.log(`audio-session checks ${ok} ok, ${fail} failed`); process.exit(fail?1:0);
