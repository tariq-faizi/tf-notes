const {start,ok,done}=require('./lib.js');const fs=require('fs');const {execSync}=require('child_process');
const E='evidence/v1.0/';
(async()=>{const c=await start();await c.nav(true);const ev=c.ev;
 const lines=[];for(let i=1;i<=70;i++)lines.push('<div>'+i+'. دا د پښتو متن یوه ازمایښتي کرښه ده چې د PDF مخونه ډک کړي — ښه ژوند، ږیره، ځوان، څوک، ګران، ڼ، ړ، ۍ، ې.</div>');
 const html='<h1>د ازمایښت سرلیک</h1><ul class="chk"><li class="on">بشپړ شوی کار</li><li>پاتې کار</li></ul><ol><li>لومړی</li><li>دوهم</li></ol><div><span style="background-color: rgb(255, 241, 118);">روښانه شوی متن</span> او <b>غټ</b> او <i>کوږ</i></div>'+lines.join('');
 for(const [name,style] of [['pdf-light',{bg:'cream',paper:'lined',font:'naskh',size:17,color:'',lh:1.9}],['pdf-dark',{bg:'g-dusk',paper:'stars',font:'vazir',size:17,color:'',lh:1.9}]]){
   await ev(`(function(){var n=TN.newNote({title:"د PDF ازمایښت — TF Notes",html:${JSON.stringify(html)},style:${JSON.stringify(style)}});TN.saveNote(n);window.__n=n;TN.exp.fillPrint(n)})()`);
   await c.sleep(500); await c.pdf(E+name+'.pdf',210,297); await ev('TN.exp.clearPrint()');
   const info=execSync(`pdfinfo ${E+name}.pdf`).toString(); const pages=+/Pages:\s+(\d+)/.exec(info)[1];
   ok(name+': several A4 pages',pages>=3&&/594\.96 x 841\.92/.test(info),info.replace(/\n/g,' ').slice(0,200));
   execSync(`pdftoppm -r 50 -png ${E+name}.pdf ${E+name}`);
   const txt=execSync(`pdftotext ${E+name}.pdf -`).toString(); ok(name+': last line present (nothing cut off)',/70/.test(txt)&&/69/.test(txt));
 }
 ok('print root emptied afterwards',await ev('document.getElementById("printroot").innerHTML')==='');
 ok('plain text export',/^د PDF ازمایښت — TF Notes\n\nد ازمایښت سرلیک\n☑ بشپړ شوی کار\n☐ پاتې کار\n1\. لومړی\n2\. دوهم/.test(await ev('TN.exp.plain(window.__n)')),await ev('TN.exp.plain(window.__n).slice(0,120)'));
 ok('file name safe',await ev('TN.exp.fileName({title:"a/b:c*?\\"<>|",html:""})')==='a b c');
 done(c);})().catch(e=>{console.error(e);process.exit(2)});
