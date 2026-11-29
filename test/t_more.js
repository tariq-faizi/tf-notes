const {start,ok,done}=require('./lib.js');
const E='evidence/v1.0/';
(async()=>{const c=await start();await c.nav(true);
 const ev=c.ev, idx=()=>ev('JSON.stringify(TN.index)').then(JSON.parse);
 const body='document.querySelector("#ed .nbody")';
 // ---- settings: themes, dark, english
 await c.label('نور'); await c.sleep(250); await c.shot(E+'22-main-menu.png'); await c.text('تنظیمات'); await c.sleep(300); await c.shot(E+'23-settings.png');
 ok('16 colour themes',await ev('document.querySelectorAll(".tile[data-theme]").length')===16);
 await c.click('.tile[data-theme="rose"]'); await c.sleep(250);
 ok('theme saved + applied',await ev('TN.settings.theme')==='rose'&&/225, 29, 116/.test(await ev('getComputedStyle(document.querySelector("#app .top")).backgroundImage')));
 await c.click('(Array.prototype.filter.call(document.querySelectorAll(".seg button"),function(b){return b.textContent==="تیاره"})[0])'); await c.sleep(250);
 ok('dark mode applied',await ev('getComputedStyle(document.body).backgroundColor')!=='rgb(245, 246, 248)'&&await ev('TN.isDark()')===true,await ev('getComputedStyle(document.body).backgroundColor'));
 await ev('TN.ui.back()'); await c.sleep(200); await c.shot(E+'24-home-rose-dark.png');
 await c.click('.card'); await c.sleep(300); await c.shot(E+'25-note-dark.png');
 ok('note page follows dark app when no page colour',await ev('TN.color.dark(TN.pageStyle(TN.editor.note().style,getComputedStyle(document.documentElement).getPropertyValue("--surface").trim(),"#fff").base)'));
 await ev('TN.back()');
 await ev('TN.settingsUi.open()'); await c.sleep(250); await c.text('English'); await c.sleep(400);
 ok('english: ltr + labels',await ev('document.documentElement.dir')==='ltr'&&await ev('!!document.querySelector(\'.fab[aria-label="New note"]\')')&&/Settings/.test(await ev('document.querySelector(".full .sh b").textContent')));
 await c.shot(E+'26-settings-english.png'); await ev('TN.ui.back()'); await c.sleep(200); await c.shot(E+'27-home-english.png');
 await c.nav(false);
 ok('settings persist after reload',await ev('TN.settings.theme')==='rose'&&await ev('TN.settings.lang')==='en'&&await ev('TN.settings.mode')==='dark');
 await ev('TN.settings.lang="ps";TN.settings.mode="light";TN.settings.theme="teal";TN.saveSettings();TN.applyTheme();TN.rebuild()');
 // custom accent via picker
 await ev('TN.settingsUi.open()'); await c.sleep(250); await c.text('خپل رنګ'); await c.sleep(300); await c.shot(E+'28-colour-picker.png');
 await ev('(function(){var i=document.querySelectorAll(".sheet input[type=text]");i=i[i.length-1];i.value="#8b1e3f";i.dispatchEvent(new Event("input"))})()'); await c.text('همدا رنګ'); await c.sleep(300);
 ok('custom accent stored',await ev('TN.settings.accent')==='#8b1e3f'); await ev('TN.settings.accent="";TN.saveSettings();TN.applyTheme()'); await ev('TN.ui.back()');
 // card styles + layouts render without error
 for(const cs of ['soft','line','flat','strip','fill','paper']) for(const l of ['grid','list','compact']){ await ev(`TN.settings.card="${cs}";TN.settings.layout="${l}";TN.home.render()`); }
 ok('all card styles/layouts render',(await ev('(window.TN_ERR||[]).length'))===0); await ev('TN.settings.card="soft";TN.settings.layout="grid";TN.home.render()');
 // ---- image insert (through the same code path as the file picker result)
 await ev('TN.editor.create({title:"انځور"})'); await c.sleep(250); await c.click('#ed .nbody'); await c.type('مخکې ');
 const png=await ev('(function(){var c=document.createElement("canvas");c.width=900;c.height=500;var x=c.getContext("2d");x.fillStyle="#0d9488";x.fillRect(0,0,900,500);x.fillStyle="#fff";x.font="80px sans-serif";x.fillText("TF",380,280);return c.toDataURL("image/png")})()');
 await ev(`new Promise(function(r){TN.scaleImage(${JSON.stringify(png)},1400,.84,function(d){window.__d=d;r()})})`);
 // simulate onFile → insertImage via a real File on the hidden input
 await ev(`(function(){var b=atob(window.__d.split(",")[1]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);var f=new File([u],"p.jpg",{type:"image/jpeg"});var dt=new DataTransfer();dt.items.add(f);var inp=document.querySelector('#ed input[type=file]');inp.files=dt.files;inp.dispatchEvent(new Event("change"))})()`);
 await c.sleep(900);
 let ix=await idx(); const pid=ix[0].id;
 ok('picture inserted and note saved',ix[0].img!==''&&await ev(`TN.getNote("${pid}").imgs.length`)===1,ix[0]);
 ok('stored HTML has no embedded picture data',!/base64/.test(await ev(`TN.getNote("${pid}").html`)));
 ok('picture stored as its own file + thumbnail',(await ev(`TN.kv.get("img_"+TN.getNote("${pid}").imgs[0]).length`))>1000&&(await ev(`TN.kv.get("th_"+TN.getNote("${pid}").imgs[0]).length`))>300);
 await c.shot(E+'29-picture-in-note.png'); await ev('TN.back()'); await c.sleep(250);
 ok('card shows thumbnail',await ev(`!!document.querySelector('.card[data-id="${pid}"] img.th')`)); await c.shot(E+'30-home-thumbnail.png');
 await c.nav(false); await c.click(`.card[data-id="${pid}"]`); await c.sleep(300);
 ok('picture comes back after reload',await ev(`${body}.querySelector("img").naturalWidth`)===900);
 // remove picture → file cleaned
 const imgId=await ev(`TN.getNote("${pid}").imgs[0]`);
 await ev(`(function(){var i=${body}.querySelector("img");i.parentNode.removeChild(i);TN.editor.touch()})()`); await c.sleep(500);
 ok('removed picture is deleted from storage',await ev(`TN.kv.get("img_${imgId}")`)===null);
 // ---- sketch
 await c.label('انځورګري'); await c.sleep(400);
 ok('sketch pad open',await ev('!!document.querySelector(".skw canvas")'));
 const r=await ev('(function(){var r=document.querySelector(".skw canvas").getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()');
 for(let s=0;s<3;s++){ const pts=[];for(let i=0;i<=20;i++)pts.push([r[0]+30+i*(r[2]-60)/20,r[1]+80+s*90+Math.sin(i/3)*30]);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pts[0][0],y:pts[0][1]}]});
   for(const p of pts.slice(1)){await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p[0],y:p[1]}]});await c.sleep(20);} await c.sleep(350);
   await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await c.sleep(300); if(s===0){await c.click('.skw .pc[aria-label="#e53935"]');} if(s===1){await c.click('.skw .pc[aria-label="#1e88e5"]');} }
 await c.sleep(200); await c.shot(E+'31-sketch-pad.png');
 const inked=await ev('(function(){var cv=document.querySelector(".skw canvas"),d=cv.getContext("2d").getImageData(0,0,cv.width,cv.height).data,n=0;for(var i=0;i<d.length;i+=4)if(d[i]<200||d[i+1]<200||d[i+2]<200)n++;return n})()');
 ok('strokes drawn on canvas',inked>2000,inked);
 await c.label('ثبت'); await c.sleep(900);
 ok('drawing inserted as picture',await ev(`${body}.querySelectorAll('img[data-sk]').length`)===1);
 await ev('TN.flush()'); ok('drawing saved with note',await ev(`TN.getNote("${pid}").imgs.length`)===1);
 await c.shot(E+'32-drawing-in-note.png'); await ev('TN.back()');
 // ---- PIN: private note
 await c.click(`.card[data-id="${pid}"]`); await c.sleep(250); await c.label('نور'); await c.sleep(250); await c.text('پټ کول'); await c.sleep(300);
 ok('PIN setup pad shown',await ev('!!document.querySelector(".pinbox")')); await c.shot(E+'33-pin-setup.png');
 for(const k of '2580')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(200);
 for(const k of '2581')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(200);
 ok('mismatch asks again',await ev('!!document.querySelector(".pinbox")')&&!await ev('TN.pin.has()'));
 for(let i=0;i<2;i++){for(const k of '2580')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(200);}
 ok('recovery question dialog',await ev('!!document.querySelector(".dlg")')); 
 await c.click('.dlg .inp'); await c.type('د لومړي ښوونکي نوم؟'); await c.click('(document.querySelectorAll(".dlg .inp")[1])'); await c.type('ګل آغا'); await c.shot(E+'34-pin-recovery.png'); await c.text('ثبت'); await c.sleep(400);
 ok('PIN set, note locked',await ev('TN.pin.has()')&&await ev(`TN.getNote("${pid}").locked`)===true);
 ok('PIN stored only as salted hash',!/2580/.test(await ev('JSON.stringify(TN.settings.pin)'))&&(await ev('TN.settings.pin.hash.length'))===64&&!/ګل/.test(await ev('JSON.stringify(TN.settings.pin.a)')));
 await ev('TN.back()'); await c.sleep(200);
 ix=await idx(); let e=ix.find(x=>x.id===pid); ok('locked note hides preview + thumbnail in list',e.pv===''&&e.img===''&&await ev(`!!document.querySelector('.card[data-id="${pid}"] .lockpv')`));
 await c.shot(E+'35-home-locked-card.png');
 // app goes to background → relock
 await ev('TN.background()'); ok('background relocks',await ev('TN.pin.unlocked')===false);
 await c.click(`.card[data-id="${pid}"]`); await c.sleep(300);
 ok('opening locked note asks PIN',await ev('!!document.querySelector(".pinbox")')&&await ev('document.getElementById("ed").classList.contains("hide")')); await c.shot(E+'36-pin-ask.png');
 for(const k of '1111')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(200);
 ok('wrong PIN refused',await ev('!!document.querySelector(".pinbox p.err")')&&await ev('document.getElementById("ed").classList.contains("hide")'));
 for(const k of '2580')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(300);
 ok('right PIN opens the note',!await ev('document.getElementById("ed").classList.contains("hide")')&&await ev('TN.editor.note().id')===pid);
 // background while a private note is open → it closes after saving
 await ev(`(function(){var b=${body};b.focus();var r=document.createRange();r.selectNodeContents(b);r.collapse(false);var s=getSelection();s.removeAllRanges();s.addRange(r)})()`); await c.type(' SECRETTAIL'); await ev('TN.background()'); await c.sleep(100);
 ok('private note saved and closed on background',/SECRETTAIL/.test(await ev(`TN.getNote("${pid}").html`))&&await ev('document.getElementById("ed").classList.contains("hide")'));
 ok('search does not look inside private notes',await ev('(TN.home.state.q="SECRETTAIL",TN.home.visible().length)')===0); await ev('TN.home.state.q=""');
 // forgot PIN → recovery answer → new PIN
 await c.click(`.card[data-id="${pid}"]`); await c.sleep(300); await c.click('.pinbox [data-act="forgot"]'); await c.sleep(250);
 await c.click('.dlg .inp'); await c.type('غلط'); await c.text('سمه ده'); await c.sleep(300); ok('wrong recovery answer refused',await ev('TN.pin.check("2580")'));
 await c.click('.pinbox [data-act="forgot"]'); await c.sleep(250); await c.click('.dlg .inp'); await c.type('ګل آغا'); await c.text('سمه ده'); await c.sleep(300);
 for(let i=0;i<2;i++){for(const k of '9090')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(200);}
 await c.text('بې پوښتنې'); await c.sleep(400);
 ok('recovery set a new PIN',await ev('TN.pin.check("9090")')&&!await ev('TN.pin.check("2580")'));
 while(await ev('TN.ui.stack.length'))await ev('TN.ui.back()'); if(await ev('TN.editor.isOpen()'))await ev('TN.back()');
 // ---- whole-app lock
 await ev('TN.settings.appLock=true;TN.saveSettings()'); await c.nav(false);
 ok('app lock gate on start',await ev('!!document.querySelector(".pinbox")')); await c.shot(E+'37-app-lock.png');
 ok('Back cannot dismiss the gate',await ev('TN.back()')===true&&await ev('!!document.querySelector(".pinbox")'));
 ok('gate has no cancel button',await ev('!document.querySelector(".pinbox [data-act=cancel]")'));
 for(const k of '9090')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(300);
 ok('gate opens with PIN',!await ev('!!document.querySelector(".pinbox")'));
 await ev('TN.background();TN.foreground()'); await c.sleep(200); ok('gate again after background',await ev('!!document.querySelector(".pinbox")'));
 for(const k of '9090')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(300);
 // remove PIN
 await ev('TN.settingsUi.open()'); await c.sleep(250); await c.text('PIN لرې کول'); await c.sleep(300);
 if(await ev('!!document.querySelector(".pinbox")')){for(const k of '9090')await c.click(`.pad button[data-k="${k}"]`); await c.click('.pad button[data-k="ok"]'); await c.sleep(300);}
 await c.text('لرې یې کړه'); await c.sleep(400);
 ok('PIN removed, notes unlocked',!await ev('TN.pin.has()')&&await ev(`TN.getNote("${pid}").locked`)===false&&await ev('TN.settings.appLock')===false);
 await ev('TN.ui.back()');
 // ---- shared text from another app
 await ev('TN.native.takeShared=function(){var s=window.__sh;window.__sh="";return s||""};window.__sh="له بل اپ څخه راغلی متن\\nدوهمه کرښه";TN.foreground()'); await c.sleep(400);
 ix=await idx(); ok('shared text became a saved note',/له بل اپ/.test(ix[0].pv)&&await ev('TN.editor.isOpen()')); await ev('TN.back()');
 // ---- about the developer
 await c.label('نور'); await c.sleep(250); await c.text('د جوړوونکي په اړه'); await c.sleep(300);
 ok('about screen open',await ev('TFAbout.isOpen()')); await c.shot(E+'38-about.png');
 const links=await ev('Array.prototype.map.call(document.querySelectorAll(".tfab-link"),function(b){return b.getAttribute("data-link")}).join(",")');
 ok('7 contact icons shown',links==='whatsapp,telegram,email,facebook,instagram,x,threads',links);
 await ev('window.__opened=[];window.Android={openLink:function(u){window.__opened.push(u)}}');
 for(const l of links.split(','))await c.click(`.tfab-link[data-link="${l}"]`);
 const opened=await ev('window.__opened.join(" | ")'); await ev('delete window.Android');
 ok('each icon sends its exact URL to the native handler',opened==='https://wa.me/93764686137 | https://t.me/tariqfaizi | mailto:tariqfaizizazai@gmail.com | https://www.facebook.com/profile.php?id=100041529563067 | https://www.instagram.com/tariqnaik256/ | https://x.com/Tariqqshadab | https://www.threads.net/@tariqshadab2026',opened);
 const at=await ev('document.querySelector(".tfab").textContent');
 ok('about text: intro + other apps, nothing else personal',/طارق فیضي/.test(at)&&/پکتیا پوهنتون/.test(at)&&/TF Calculation/.test(at)&&/Tariq Billing System/.test(at)&&!/کتاب سټیډیو/.test(at)&&!/\d/.test(await ev('document.querySelector(".tfab-apps").textContent')));
 ok('this app is not listed among "other apps"',await ev('Array.prototype.map.call(document.querySelectorAll(".tfab-apps span"),function(s){return s.textContent}).join(",")')==='TF Calculation,TF Book Studio,TF CV Builder,TF Fview,Tariq Billing System');
 ok('empty URL hides its icon',await ev('(function(){var k=TF_ABOUT.links[1].url;TF_ABOUT.links[1].url="";TFAbout.open({lang:"en"});var n=document.querySelectorAll(".tfab-link").length,h=!document.querySelector(\'.tfab-link[data-link="telegram"]\');TF_ABOUT.links[1].url=k;return n===6&&h})()'));
 await c.shot(E+'39-about-english.png');
 ok('Back closes about',await ev('TN.back()')===true&&!await ev('TFAbout.isOpen()'));
 ok('no runtime errors collected',(await ev('(window.TN_ERR||[]).join("|")'))==='',await ev('(window.TN_ERR||[]).join("|")'));
 done(c);})().catch(e=>{console.error(e);process.exit(2)});
