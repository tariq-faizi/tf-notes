const {open}=require('./cdp.js');const path=require('path');
async function start(opts){
  opts=opts||{};
  const c=await open(path.join(__dirname,'blank.html'),360,780);
  await c.send('Emulation.setDeviceMetricsOverride',{width:360,height:780,deviceScaleFactor:2,mobile:true});
  await c.send('Emulation.setTouchEmulationEnabled',{enabled:true});
  if(opts.dark)await c.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
  c.nav=async(clear)=>{ if(clear){await c.send('Page.navigate',{url:'file://'+path.resolve(__dirname,'../app/assets/index.html')});await new Promise(r=>setTimeout(r,500));await c.ev('localStorage.clear()');}
    await c.send('Page.navigate',{url:'file://'+path.resolve(__dirname,'../app/assets/index.html')});await new Promise(r=>setTimeout(r,1300)); };
  c.sleep=ms=>new Promise(r=>setTimeout(r,ms));
  c.click=async(sel)=>{const r=await c.ev(`(function(){var e=${sel.startsWith('(')?sel:'document.querySelector('+JSON.stringify(sel)+')'};if(!e)return null;e.scrollIntoView({block:"nearest",inline:"nearest"});var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];})()`);
    if(!r)throw new Error('no element '+sel);
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r[0],y:r[1]}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.sleep(180);};
  c.tapXY=async(x,y)=>{await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.sleep(150);};
  c.type=async(text)=>{await c.send('Input.insertText',{text});await c.sleep(60);};
  c.key=async(key,code,vk)=>{for(const type of ['keyDown','keyUp'])await c.send('Input.dispatchKeyEvent',{type,key,code:code||key,windowsVirtualKeyCode:vk||0,text:type==='keyDown'&&key==='Enter'?'\r':undefined});await c.sleep(60);};
  c.label=async(l)=>c.click(`(Array.prototype.filter.call(document.querySelectorAll('[aria-label]'),function(e){return e.getAttribute('aria-label')===${JSON.stringify(l)}&&e.offsetParent!==null}).pop())`);
  c.text=async(tx)=>c.click(`(Array.prototype.filter.call(document.querySelectorAll('button'),function(e){return e.textContent.indexOf(${JSON.stringify(tx)})>=0&&e.offsetParent!==null}).pop())`);
  c.ev2=c.ev;
  return c;
}
let pass=0,fail=0;const fails=[];
function ok(name,cond,extra){ if(cond){pass++;console.log('  ok  '+name);}else{fail++;fails.push(name);console.log('  FAIL '+name+(extra!==undefined?'  → '+JSON.stringify(extra):''));} }
function done(c){ const errs=c.logs; console.log(`\n${pass} passed, ${fail} failed; console errors: ${errs.length}`); errs.forEach(e=>console.log('   '+e)); fails.forEach(f=>console.log('   FAILED: '+f)); c.close(); process.exit(fail||errs.length?1:0); }
module.exports={start,ok,done};
