// tiny CDP driver: node cdp.js <file.html> <js-expression-returning-promise> [--pdf out.pdf W H] [--shot out.png W H] [--emulate-print]
const {spawn}=require('child_process');const fs=require('fs');const path=require('path');
const CH=path.join(__dirname,'../tools/chrome-headless-shell-linux64/chrome-headless-shell');
async function open(file,w,h){
  const port=9300+Math.floor(Math.random()*500);
  const ch=spawn(CH,['--no-sandbox','--disable-gpu','--allow-file-access-from-files','--remote-debugging-port='+port,'--window-size='+(w||1200)+','+(h||900),'--hide-scrollbars','about:blank'],{stdio:'ignore'});
  let list;for(let i=0;i<50;i++){await new Promise(r=>setTimeout(r,200));try{list=await (await fetch('http://127.0.0.1:'+port+'/json')).json();break;}catch(e){}}
  const ws=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
  let id=0;const pend={};const logs=[];
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id];}
    if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+JSON.stringify(d.params.exceptionDetails.exception&&d.params.exceptionDetails.exception.description||d.params.exceptionDetails.text));
    if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')logs.push('ERR '+d.params.args.map(a=>a.value||a.description).join(' '));};
  const send=(method,params)=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params:params||{}}));});
  await send('Runtime.enable');await send('Page.enable');
  await send('Page.navigate',{url:'file://'+path.resolve(file)});await new Promise(r=>setTimeout(r,1200));
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||r.result.exceptionDetails));return r.result.result.value;};
  return {send,ev,logs,close:()=>{try{ws.close()}catch(e){};ch.kill('SIGKILL');},
    shot:async(out,full)=>{const p={format:'png'};if(full){const m=await send('Page.getLayoutMetrics');const s=m.result.cssContentSize;p.clip={x:0,y:0,width:s.width,height:s.height,scale:1};p.captureBeyondViewport=true;}const r=await send('Page.captureScreenshot',p);fs.writeFileSync(out,Buffer.from(r.result.data,'base64'));},
    pdf:async(out,wmm,hmm)=>{const r=await send('Page.printToPDF',{paperWidth:wmm/25.4,paperHeight:hmm/25.4,marginTop:0,marginBottom:0,marginLeft:0,marginRight:0,printBackground:true,preferCSSPageSize:true});fs.writeFileSync(out,Buffer.from(r.result.data,'base64'));}};
}
module.exports={open};
