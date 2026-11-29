const {start,ok,done}=require('./lib.js');
const E='evidence/v1.0/';
(async()=>{const c=await start();await c.nav(true);
 const ev=c.ev, idx=()=>ev('JSON.stringify(TN.index)').then(JSON.parse);
 const body='document.querySelector("#ed .nbody")';
 // ---- 1. new note, auto-save by debounce
 await c.label('نوی یادښت'); await c.sleep(250);
 ok('editor opened',await ev('!document.getElementById("ed").classList.contains("hide")'));
 ok('empty new note not stored',(await idx()).length===1);
 await c.click('#ed .ttl'); await c.type('د کار یادښت');
 await c.click('#ed .nbody'); await c.type('سلام نړۍ، دا لومړۍ کرښه ده');
 await c.sleep(600);
 let ix=await idx(); ok('auto-saved after typing (no Save button)',ix.length===2&&ix[0].title==='د کار یادښت'&&/لومړۍ کرښه/.test(ix[0].pv),ix[0]);
 const id=ix[0].id;
 // ---- 2. flush immediately (what Android onPause calls), then reload
 await c.type(' — وروستۍ کلمه'); 
 ok('pending change not yet on disk',!/وروستۍ کلمه/.test(await ev(`localStorage.getItem("tfn_n_${id}")`)));
 ok('TN.flush() returns true',await ev('TN.flush()')===true);
 ok('flush wrote it',/وروستۍ کلمه/.test(await ev(`localStorage.getItem("tfn_n_${id}")`)));
 await c.nav(false);
 ok('survives reload',/وروستۍ کلمه/.test(await ev(`TN.getNote("${id}").html`)));
 // back button saves too
 await c.click('.card[data-id="'+id+'"]'); await c.sleep(250);
 await c.click('#ed .nbody'); await ev(`(function(){var b=${body};var r=document.createRange();r.selectNodeContents(b);r.collapse(false);var s=getSelection();s.removeAllRanges();s.addRange(r)})()`);
 await c.type(' ZZBACK'); ok('TN.back() closes editor',await ev('TN.back()')===true);
 ok('back saved the text',/ZZBACK/.test(await ev(`TN.getNote("${id}").html`)));
 ok('home visible, editor hidden',await ev('document.getElementById("ed").classList.contains("hide")'));
 // visibilitychange path
 await c.click('.card[data-id="'+id+'"]'); await c.sleep(250); await c.click('#ed .nbody');
 await ev(`(function(){var b=${body};var r=document.createRange();r.selectNodeContents(b);r.collapse(false);var s=getSelection();s.removeAllRanges();s.addRange(r)})()`);
 await c.type(' ZZHIDE'); await ev('window.dispatchEvent(new Event("pagehide"))');
 ok('pagehide saved the text',/ZZHIDE/.test(await ev(`TN.getNote("${id}").html`)));
 // ---- 3. formatting
 await c.key('Enter','Enter',13); await c.type('غټ متن');
 await ev(`(function(){var b=${body};var last=b.lastChild;var r=document.createRange();r.selectNodeContents(last);var s=getSelection();s.removeAllRanges();s.addRange(r)})()`);
 await c.label('غټ'); await c.label('کوږ'); await c.label('لاندې کرښه'); await c.sleep(400);
 let html=await ev(`TN.getNote("${id}").html`);
 ok('bold+italic+underline stored',/<b>|font-weight/.test(html)&&/<i>|font-style/.test(html)&&/<u>|underline/.test(html),html.slice(-200));
 ok('selection kept after toolbar tap',await ev('getSelection().toString()')==='غټ متن');
 ok('toolbar shows bold active',await ev('document.querySelector(\'.tb [data-s="bold"]\').classList.contains("on")'));
 await c.label('سرلیک'); await c.sleep(200); await c.text('لوی سرلیک'); await c.sleep(450);
 html=await ev(`TN.getNote("${id}").html`); ok('heading h1',/<h1/.test(html),html.slice(-200));
 await c.label('روښانول'); await c.sleep(200); await c.click('.sheet .swt[aria-label="#fff176"]'); await c.sleep(450);
 html=await ev(`TN.getNote("${id}").html`); ok('highlight colour',/background-color/.test(html),html.slice(-250));
 await c.label('منځ'); await c.sleep(450); html=await ev(`TN.getNote("${id}").html`); ok('align centre',/text-align:\s*center/.test(html));
 // ---- 4. undo / redo
 const before=await ev(`${body}.innerHTML.length`);
 await ev(`(function(){var b=${body};var r=document.createRange();r.selectNodeContents(b);r.collapse(false);var s=getSelection();s.removeAllRanges();s.addRange(r)})()`);
 await c.type(' UNDOME'); await c.sleep(500);
 ok('typed text present',/UNDOME/.test(await ev(`${body}.textContent`)));
 await c.label('بېرته'); await c.sleep(450);
 ok('undo removed it',!/UNDOME/.test(await ev(`${body}.textContent`)));
 ok('undo is saved',!/UNDOME/.test(await ev(`TN.getNote("${id}").html`)));
 await c.label('بیا'); await c.sleep(450);
 ok('redo brought it back',/UNDOME/.test(await ev(`${body}.textContent`)));
 await c.shot(E+'03-editor-formatting.png');
 await ev('TN.back()');
 // ---- 5. checklist
 await c.label('نور ډولونه'); await c.sleep(200); await c.shot(E+'04-new-menu.png'); await c.text('چک‌لېست'); await c.sleep(300);
 await c.click('#ed .nbody'); await c.type('اوړه'); await c.key('Enter','Enter',13); await c.type('وریجې'); await c.key('Enter','Enter',13); await c.type('غوړي'); await c.sleep(500);
 ix=await idx(); const cid=ix[0].id; ok('checklist 3 items',ix[0].ck[1]===3&&ix[0].ck[0]===0,ix[0].ck);
 // tap the box of the 2nd item (RTL: box on the right)
 let r=await ev(`(function(){var li=${body}.querySelectorAll("ul.chk>li")[1].getBoundingClientRect();return [li.right-10,li.top+li.height/2,li.left+30]})()`);
 await c.tapXY(r[0],r[1]); await c.sleep(450);
 ix=await idx(); ok('tap on box ticks the item and saves',ix[0].ck[0]===1,ix[0].ck);
 await c.tapXY(r[2],r[1]); await c.sleep(300); ix=await idx(); ok('tap on text does not toggle',ix[0].ck[0]===1);
 // Enter after a ticked item gives an unticked one
 await ev(`(function(){var li=${body}.querySelectorAll("ul.chk>li")[1];var r=document.createRange();r.selectNodeContents(li);r.collapse(false);var s=getSelection();s.removeAllRanges();s.addRange(r)})()`);
 await c.key('Enter','Enter',13); await c.type('بوره'); await c.sleep(500);
 ix=await idx(); ok('new item after ticked one is unticked',ix[0].ck[0]===1&&ix[0].ck[1]===4,ix[0].ck);
 ok('plain text marks',/☑ وریجې/.test(await ev(`TN.toText(TN.getNote("${cid}").html)`))&&/☐ اوړه/.test(await ev(`TN.toText(TN.getNote("${cid}").html)`)));
 await c.shot(E+'05-checklist.png'); await ev('TN.back()'); await c.sleep(200);
 ix=await idx(); ok('card shows progress 1/4',await ev(`!!document.querySelector('.card[data-id="${cid}"] .bar')`));
 // ---- 6. search with Pashto folding
 await c.label('لټون'); await c.sleep(200); await c.click('.searchbar input'); await c.type('وريجي'); await c.sleep(400);  // Arabic ya instead of Pashto ye
 ok('search finds وریجې typed with Arabic letters',await ev('TN.home.visible().length')===1&&await ev('TN.home.visible()[0].id')===cid);
 await c.shot(E+'06-search.png'); await ev('TN.back()'); await c.sleep(200);
 ok('back clears search',await ev('TN.home.visible().length')===3);
 // ---- 7. pin, favourite, folder, tags, archive, sort
 await c.click('.card[data-id="'+cid+'"]'); await c.sleep(250);
 await c.label('غوره'); await c.sleep(200); await c.label('نور'); await c.sleep(250); await c.shot(E+'07-note-menu.png'); await c.text('په سر کې ټومبل'); await c.sleep(300);
 ix=await idx(); let e=ix.find(x=>x.id===cid); ok('favourite + pinned',e.fav&&e.pinned,e);
 await c.label('نور'); await c.sleep(250); await c.click('(Array.prototype.filter.call(document.querySelectorAll(".sheet .row"),function(b){return b.textContent.indexOf("ټګونه")>=0})[0])'); await c.sleep(250);
 await c.click('.sheet .inp'); await c.type('سودا'); await c.text('زیات کړه'); await c.sleep(250); await ev('TN.ui.back()');
 ix=await idx(); e=ix.find(x=>x.id===cid); ok('tag added',e.tags[0]==='سودا',e.tags);
 await c.label('نور'); await c.sleep(250); await c.click('(Array.prototype.filter.call(document.querySelectorAll(".sheet .row"),function(b){return b.textContent.indexOf("پوښۍ")>=0})[0])'); await c.sleep(250);
 await c.text('نوې پوښۍ'); await c.sleep(250); await c.click('.dlg .inp'); await c.type('کور'); await c.text('سمه ده'); await c.sleep(300);
 ix=await idx(); e=ix.find(x=>x.id===cid); ok('folder created and assigned',!!e.folder&&await ev('TN.settings.folders[0].name')==='کور');
 await ev('TN.back()'); await c.sleep(200);
 ok('folder chip shown',await ev('!!document.querySelector(\'.chip[data-v^="f:"]\')'));
 await c.click('.chip[data-v^="f:"]'); await c.sleep(200); ok('folder filter',await ev('TN.home.visible().length')===1);
 await c.click('.chip[data-v="fav"]'); await c.sleep(200); ok('favourite filter',await ev('TN.home.visible().length')===1);
 await c.click('.chip[data-v="all"]'); await c.sleep(200);
 await ev('TN.settings.sort="title";TN.home.render()'); ok('sort by title works',await ev('TN.home.visible().length')===3);
 await ev('TN.settings.sort="updated";TN.home.render()');
 await c.shot(E+'08-home-with-notes.png');
 // archive from editor
 await c.click('.card[data-id="'+id+'"]'); await c.sleep(250); await c.label('نور'); await c.sleep(250); await c.text('آرشیف ته'); await c.sleep(300);
 ok('archived note leaves the list',await ev('TN.home.visible().length')===2&&await ev('document.getElementById("ed").classList.contains("hide")'));
 await c.click('.chip[data-v="arch"]'); await c.sleep(200); ok('archive view has it',await ev('TN.home.visible()[0].id')===id);
 await ev(`TN.patchNote("${id}",{archived:false});TN.home.state.view="all";TN.home.render()`);
 // ---- 8. long-press selection + delete with ONE confirmation
 await ev('TN.editor.create({title:"ړنګېدونکی",html:"<div>x</div>"});TN.back()'); await c.sleep(200);
 ix=await idx(); const did=ix[0].id; ok('note to delete exists',ix[0].title==='ړنګېدونکی');
 await ev(`(function(){var c=document.querySelector('.card[data-id="${did}"]');c.dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true}))})()`); await c.sleep(200);
 ok('selection mode',await ev('!!TN.home.state.sel')&&await ev('!document.querySelector(".selbar").classList.contains("hide")'));
 await c.shot(E+'09-selection.png');
 await c.click('(Array.prototype.filter.call(document.querySelectorAll(".selbar button"),function(b){return b.textContent.indexOf("ړنګول")>=0})[0])'); await c.sleep(250);
 ok('one confirmation dialog shown',await ev('document.querySelectorAll(".dlg").length')===1); await c.shot(E+'10-delete-confirm.png');
 ok('not deleted before confirming',(await idx()).some(x=>x.id===did));
 await c.text('ړنګ یې کړه'); await c.sleep(300);
 ok('deleted for good (no trash)',!(await idx()).some(x=>x.id===did)&&await ev(`localStorage.getItem("tfn_n_${did}")`)===null);
 ok('no trash / backup anywhere in UI text',!(await ev('document.documentElement.innerHTML')).match(/trash bin|backup|بیک‌اپ|کثافت‌داني/i));
 // ---- 9. page design
 await c.click('.card[data-id="'+id+'"]'); await c.sleep(250); await c.label('د پاڼې ډیزاین'); await c.sleep(300); await c.shot(E+'11-design-sheet.png');
 await c.click('.sheet .swt[data-bg="g-dusk"]'); await c.sleep(200); await c.click('.sheet .tile[data-paper="lined"]'); await c.sleep(200); await c.click('.sheet .tile[data-font="amiri"]'); await c.sleep(500);
 let st=await ev(`JSON.stringify(TN.getNote("${id}").style)`); ok('design saved per note',/g-dusk/.test(st)&&/lined/.test(st)&&/amiri/.test(st),st);
 ok('writing page really changed',/gradient/.test(await ev('getComputedStyle(document.getElementById("ed")).backgroundImage'))&&/Amiri/.test(await ev(`getComputedStyle(${body}).fontFamily`))&&/gradient/.test(await ev(`getComputedStyle(${body}).backgroundImage`)));
 ok('auto text colour is light on dark page',await ev(`getComputedStyle(${body}).color`)==='rgb(236, 239, 244)',await ev(`getComputedStyle(${body}).color`));
 await ev('TN.ui.back()'); await c.shot(E+'12-page-dusk-lined-amiri.png');
 // lined paper: line pitch equals line height
 ok('ruled lines match the line height',await ev(`(function(){var cs=getComputedStyle(${body});return cs.backgroundSize.split(" ").pop()===cs.lineHeight})()`),await ev(`getComputedStyle(${body}).backgroundSize+" / "+getComputedStyle(${body}).lineHeight`));
 for(const [bg,paper,font,name] of [['cream','legal','vazir','13-page-notebook'],['g-ocean','waves','estedad','14-page-ocean-waves'],['forest','grid','kufi','15-page-blackboard'],['paper','plain','scheh','16-page-oldpaper'],['g-blush','dots','lateef','17-page-blush-dots'],['g-gold','diamond','naskh','18-page-gold']]){
   await ev(`(function(){var n=TN.editor.note();n.style.bg="${bg}";n.style.paper="${paper}";n.style.font="${font}";n.style.color="";TN.editor.applyLook();})()`); await c.sleep(350); await c.shot(E+name+'.png'); }
 await ev('TN.back()'); await c.sleep(200);
 // ---- 10. templates
 await c.label('نور ډولونه'); await c.sleep(200); await c.text('له قالب څخه'); await c.sleep(300); await c.shot(E+'19-templates.png');
 ok('14 ready templates',await ev('document.querySelectorAll(".sheet .tile[data-tpl]").length')===14);
 await c.click('.sheet .tile[data-tpl="0"]'); await c.sleep(300);
 ok('template opens in editor with content',/مهالوېش/.test(await ev(`${body}.textContent`))&&await ev('document.querySelector("#ed .ttl").value')==='ورځنی پلان');
 await ev('TN.flush()'); ix=await idx(); ok('template note saved',ix[0].title==='ورځنی پلان'&&ix[0].ck[1]===3); await c.shot(E+'20-template-daily-plan.png');
 // save as own template
 await c.label('نور'); await c.sleep(250); await c.text('د قالب په توګه ساتل'); await c.sleep(250); await c.text('سمه ده'); await c.sleep(250);
 ok('user template stored',await ev('TN.userTpls.length')===1);
 await ev('TN.back()'); await c.sleep(150);
 // ---- 11. read mode
 await c.click('.card[data-id="'+cid+'"]'); await c.sleep(250); await c.label('د لوستلو حالت'); await c.sleep(200);
 ok('read mode: not editable, toolbar hidden',await ev(`${body}.getAttribute("contenteditable")`)==='false'&&await ev('getComputedStyle(document.querySelector("#ed .tb")).display')==='none');
 await c.shot(E+'21-read-mode.png'); ok('back leaves read mode first',await ev('TN.back()')===true&&await ev(`${body}.getAttribute("contenteditable")`)==='true'); await ev('TN.back()');
 // ---- 12. duplicate, info, export text
 await c.click('.card[data-id="'+cid+'"]'); await c.sleep(250); const n0=(await idx()).length;
 await c.label('نور'); await c.sleep(250); await c.text('کاپي جوړول'); await c.sleep(300); ok('duplicate adds a note',(await idx()).length===n0+1);
 await c.label('نور'); await c.sleep(250); await c.text('ټول متن کاپي کول'); await c.sleep(200);
 let lg=await ev('JSON.stringify(TN.native.log.slice(-1)[0])'); ok('copy text content',/☑ وریجې/.test(lg)&&/copy/.test(lg),lg);
 await c.label('نور'); await c.sleep(250); await c.text('متن شریکول'); await c.sleep(200);
 lg=await ev('JSON.stringify(TN.native.log.slice(-1)[0])'); ok('share text content',/shareText/.test(lg)&&/اوړه/.test(lg));
 await ev('TN.back()'); await c.sleep(150);
 // ---- 13. no horizontal overflow, touch targets
 ok('no horizontal scroll on home',await ev('document.documentElement.scrollWidth<=360'));
 const small=await ev('Array.prototype.filter.call(document.querySelectorAll("#app button"),function(b){var r=b.getBoundingClientRect();return b.offsetParent&&(r.width<36||r.height<34)}).map(function(b){return (b.getAttribute("aria-label")||b.textContent)+" "+Math.round(b.getBoundingClientRect().width)+"x"+Math.round(b.getBoundingClientRect().height)})');
 ok('home touch targets big enough',small.length===0,small);
 await c.click('.card[data-id="'+cid+'"]'); await c.sleep(250);
 const small2=await ev('Array.prototype.filter.call(document.querySelectorAll("#ed button"),function(b){var r=b.getBoundingClientRect();return b.offsetParent&&(r.width<40||r.height<40)}).length');
 ok('editor touch targets ≥ 40px',small2===0,small2); await ev('TN.back()');
 ok('no runtime errors collected',(await ev('(window.TN_ERR||[]).join("|")'))==='',await ev('(window.TN_ERR||[]).join("|")'));
 done(c);})().catch(e=>{console.error(e);process.exit(2)});
