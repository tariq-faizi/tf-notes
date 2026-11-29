/* TF Notes — the writing page: rich text, auto-save, undo/redo, checklists, pictures, page design. */
(function(){
var TN = window.TN, t = TN.t, h = TN.h, ui = TN.ui, C = TN.color;
var selHooked = false, ed, note = null, isNew = false, dirty = false, saveT = null, histT = null, hist = [], pos = 0, read = false, savedSel = null;
var topEl, ttl, meta, body, tb, scroll, fileInp, btnUndo, btnRedo, btnRead, btnFav, page = null;
TN.editor = {};
TN.editor.isOpen = function(){ return !!note; };
TN.editor.note = function(){ return note; };

/* ---------- content in and out ---------- */
function storedHtml(){
  var c = body.cloneNode(true); TN.clean(c); TN.stripImages(c);
  if(!c.textContent.replace(/[\s\u200b]/g, '') && !c.querySelector('img,hr,li')) return '';
  return c.innerHTML;
}
function setBody(html){ body.innerHTML = html || ''; TN.clean(body); TN.fillImages(body); }
function isEmpty(){ return !ttl.value.trim() && !storedHtml(); }

/* ---------- auto-save: nobody presses Save ---------- */
function touch(){ dirty = true; clearTimeout(saveT); saveT = setTimeout(save, 300); clearTimeout(histT); histT = setTimeout(snap, 350); updMeta(); }
function save(){
  clearTimeout(saveT); saveT = null;
  if(!note || !dirty) return true;
  if(isNew && isEmpty()) return true;                 /* an untouched new note is not kept */
  note.title = ttl.value.replace(/\n/g, ' ').trim(); note.html = storedHtml();
  var ok = TN.saveNote(note);
  if(ok){ dirty = false; isNew = false; }
  else ui.toast(t('ثبت نه شو — د تلیفون حافظه وګورئ','Could not save — check phone storage'));
  return ok;
}
TN.editor.flush = function(){ if(note){ snap(); return save(); } return true; };
TN.editor.touch = touch;

/* ---------- undo / redo by snapshots ---------- */
function snap(){
  clearTimeout(histT); histT = null; if(!note) return;
  var s = storedHtml(); if(s === hist[pos]) return;
  hist = hist.slice(0, pos + 1); hist.push(s); if(hist.length > 100) hist.shift(); pos = hist.length - 1; updUndo();
}
function restore(){ setBody(hist[pos]); dirty = true; clearTimeout(saveT); saveT = setTimeout(save, 300); updMeta(); updUndo(); caretEnd(); }
function undo(){ snap(); if(pos > 0){ pos--; restore(); } }
function redo(){ snap(); if(pos < hist.length - 1){ pos++; restore(); } }
function updUndo(){ if(btnUndo){ btnUndo.style.opacity = pos > 0 ? '1' : '.3'; btnRedo.style.opacity = pos < hist.length - 1 ? '1' : '.3'; } }

/* ---------- selection helpers ---------- */
function inBody(n){ while(n){ if(n === body) return true; n = n.parentNode; } return false; }
function saveSel(){ var s = window.getSelection(); savedSel = (s.rangeCount && inBody(s.anchorNode)) ? s.getRangeAt(0).cloneRange() : null; }
function restoreSel(){ body.focus(); if(savedSel){ var s = window.getSelection(); s.removeAllRanges(); s.addRange(savedSel); } else caretEnd(); }
function caretEnd(){ try{ var r = document.createRange(); r.selectNodeContents(body); r.collapse(false); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }catch(e){} }
function ensureFocus(){ var s = window.getSelection(); if(!s.rangeCount || !inBody(s.anchorNode)){ body.focus(); caretEnd(); } }
function closest(tag, cls){ var s = window.getSelection(); if(!s.rangeCount) return null; var n = s.anchorNode; while(n && n !== body){ if(n.nodeType === 1 && n.tagName === tag && (!cls || n.classList.contains(cls))) return n; n = n.parentNode; } return null; }
function cmd(name, val){ if(read) return; ensureFocus(); try{ document.execCommand('styleWithCSS', false, name === 'hiliteColor' || name === 'foreColor'); document.execCommand(name, false, val == null ? null : val); }catch(e){} touch(); updState(); }
TN.editor.cmd = cmd;

function toggleChecklist(){
  if(read) return; ensureFocus();
  var ul = closest('UL');
  if(ul && ul.classList.contains('chk')){ ul.classList.remove('chk'); Array.prototype.forEach.call(ul.children, function(li){ li.classList.remove('on'); }); document.execCommand('insertUnorderedList'); }
  else if(ul){ ul.classList.add('chk'); }
  else{ if(closest('OL')) document.execCommand('insertOrderedList'); document.execCommand('insertUnorderedList'); ul = closest('UL'); if(ul) ul.classList.add('chk'); }
  touch(); updState();
}
function toggleList(kind){
  if(read) return; ensureFocus();
  var ul = closest('UL');
  if(kind === 'ul' && ul && ul.classList.contains('chk')){ ul.classList.remove('chk'); Array.prototype.forEach.call(ul.children, function(li){ li.classList.remove('on'); }); touch(); updState(); return; }
  if(kind === 'ol' && ul && ul.classList.contains('chk')){ ul.classList.remove('chk'); Array.prototype.forEach.call(ul.children, function(li){ li.classList.remove('on'); }); }
  cmd(kind === 'ul' ? 'insertUnorderedList' : 'insertOrderedList');
}
function updState(){
  if(!tb) return;
  var q = function(c){ try{ return document.queryCommandState(c); }catch(e){ return false; } };
  var ul = closest('UL'), chk = !!(ul && ul.classList.contains('chk')), m = {bold:q('bold'), italic:q('italic'), underline:q('underline'), chk:chk, ul:!!ul && !chk, ol:!!closest('OL')};
  Array.prototype.forEach.call(tb.querySelectorAll('[data-s]'), function(b){ b.classList.toggle('on', !!m[b.getAttribute('data-s')]); });
}

/* ---------- pickers ---------- */
var HILITE = ['#fff176', '#b9f6ca', '#a7ebff', '#ffc1e3', '#ffd59e', '#d9c2ff'];
var TEXTC = ['#e53935', '#f57c00', '#f9a825', '#2e7d32', '#00897b', '#1e88e5', '#3949ab', '#8e24aa', '#6d4c41', '#607d8b'];
function colorSheet(title, list, apply, clearLabel, clearFn){
  saveSel();
  ui.sheet(title, function(bd, close){
    var w = h('div', {cls:'sws'});
    w.appendChild(h('button', {cls:'swt', type:'button', 'aria-label':clearLabel, html:TN.icon('close'), onclick:function(){ close(); restoreSel(); clearFn(); }}));
    list.forEach(function(c){ w.appendChild(h('button', {cls:'swt', type:'button', css:'background:' + c, 'aria-label':c, onclick:function(){ close(); restoreSel(); apply(c); }})); });
    w.appendChild(h('button', {cls:'swt', type:'button', 'aria-label':t('بل رنګ','Custom'), html:TN.icon('palette'), onclick:function(){ close(); ui.pickColor(list[0]).then(function(c){ restoreSel(); if(c) apply(c); }); }}));
    bd.appendChild(w);
  }, {half:true});
}
function headingMenu(){
  saveSel();
  var mk = function(tag, name){ return {ic:'text', text:name, fn:function(){ restoreSel(); cmd('formatBlock', '<' + tag + '>'); }}; };
  ui.menu(t('سرلیک','Heading'), [mk('h1', t('لوی سرلیک','Large heading')), mk('h2', t('منځنی سرلیک','Medium heading')), mk('h3', t('کوچنی سرلیک','Small heading')), mk('div', t('عادي متن','Normal text'))], {half:true});
}

/* ---------- pictures ---------- */
function scaleImage(src, max, q, cb){
  var im = new Image();
  im.onload = function(){
    var w = im.naturalWidth, hh = im.naturalHeight, k = Math.min(1, max / Math.max(w, hh)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hh * k));
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    try{ cb(c.toDataURL('image/jpeg', q)); }catch(e){ cb(''); }
  };
  im.onerror = function(){ cb(''); };
  im.src = src;
}
TN.scaleImage = scaleImage;
function insertImage(dataUrl, sketch){
  scaleImage(dataUrl, 240, .7, function(thumb){
    var id = TN.img.put(dataUrl, thumb);
    if(!id){ ui.toast(t('انځور ثبت نه شو','Could not store the picture')); return; }
    restoreSel();
    document.execCommand('insertHTML', false, '<img data-img="' + id + '"' + (sketch ? ' data-sk="1"' : '') + ' class="w100" src="' + dataUrl + '"><div><br></div>');
    touch();
  });
}
function pickImage(){ if(read) return; saveSel(); fileInp.value = ''; fileInp.click(); }
function onFile(){
  var f = fileInp.files && fileInp.files[0]; if(!f) return;
  if(!/^image\//.test(f.type || 'image/')){ ui.toast(t('دا انځور نه دی','This is not a picture')); return; }
  var r = new FileReader();
  r.onload = function(){ scaleImage(r.result, 1400, .84, function(d){ if(d) insertImage(d, false); else ui.toast(t('انځور ونه لوستل شو','Could not read the picture')); }); };
  r.onerror = function(){ ui.toast(t('انځور ونه لوستل شو','Could not read the picture')); };
  r.readAsDataURL(f);
}
function sketch(img){
  if(read) return; if(!img) saveSel();
  TN.sketch.open(img ? img.src : null).then(function(d){
    if(!d) return;
    if(img){
      scaleImage(d, 240, .7, function(th){ if(TN.img.set(img.getAttribute('data-img'), d, th)){ img.src = d; touch(); save(); } });
    }else insertImage(d, true);
  });
}
function imageMenu(img){
  var size = function(c, name){ return {ic:'image', text:name, val:img.classList.contains(c) ? '✓' : '', fn:function(){ img.className = c; touch(); }}; };
  ui.menu(t('انځور','Picture'), [size('w40', t('کوچنی','Small')), size('w70', t('منځنی','Medium')), size('w100', t('ډک','Full width')),
    img.getAttribute('data-sk') ? {ic:'brush', text:t('انځورګري سمول','Edit drawing'), fn:function(){ sketch(img); }} : null,
    {ic:'trash', text:t('انځور لرې کول','Remove picture'), danger:true, fn:function(){ if(img.parentNode) img.parentNode.removeChild(img); touch(); }}], {half:true});
}

/* ---------- meta line ---------- */
function updMeta(){
  if(!meta || !note) return;
  var text = TN.toText(body.innerHTML);
  meta.textContent = TN.fmtDate(note.updated) + '   ·   ' + TN.words(text) + ' ' + t('کلمې','words') + '   ·   ' + text.length + ' ' + t('توري','characters');
}
function autoGrow(){ ttl.style.height = 'auto'; ttl.style.height = ttl.scrollHeight + 'px'; }

/* ---------- page look ---------- */
function applyLook(){
  page = TN.applyPage(ed, note.style);
  var d = note.dir || (TN.settings.lang === 'en' ? 'ltr' : 'rtl');
  body.setAttribute('dir', d); ttl.setAttribute('dir', d);
  body.style.setProperty('--edge', d === 'rtl' ? 'left' : 'right');
  TN.barColor(page.base); autoGrow();
}
TN.editor.applyLook = applyLook;
function setStyle(patch){ for(var k in patch) note.style[k] = patch[k]; applyLook(); dirty = true; clearTimeout(saveT); saveT = setTimeout(save, 300); }

/* the design sheet: the page stays visible above it and changes live */
function designSheet(){
  ui.sheet(t('د پاڼې ډیزاین','Page design'), function(bd){
    function draw(){
      bd.innerHTML = ''; var s = note.style;
      bd.appendChild(h('div', {cls:'lbl', text:t('چمتو ډیزاینونه','Ready designs')}));
      var pr = h('div', {cls:'chips', css:'padding:2px 0 6px'});
      TN.PRESETS.forEach(function(p){
        var ps = TN.pageStyle(p.s, '#fff', '#222');
        pr.appendChild(h('button', {cls:'chip', type:'button', css:'background:' + ps.bg + ';color:' + ps.text + ';font-family:' + ps.font + ';border-color:rgba(127,127,127,.35)', text:t(p.n[0], p.n[1]), onclick:function(){ setStyle(TN.clone(p.s)); draw(); }}));
      });
      bd.appendChild(pr);
      bd.appendChild(h('div', {cls:'lbl', text:t('د پاڼې رنګ','Page colour')}));
      var bg = h('div', {cls:'sws'});
      bg.appendChild(h('button', {cls:'swt' + (!s.bg ? ' on' : ''), type:'button', 'aria-label':t('د اپ رنګ','App default'), html:TN.icon('close'), onclick:function(){ setStyle({bg:''}); draw(); }}));
      TN.BGS.forEach(function(b){ bg.appendChild(h('button', {cls:'swt' + (s.bg === b.id ? ' on' : ''), type:'button', 'data-bg':b.id, 'aria-label':b.id, css:'background:' + (b.g || b.c), onclick:function(){ setStyle({bg:b.id}); draw(); }})); });
      bg.appendChild(h('button', {cls:'swt' + (C.valid(s.bg) ? ' on' : ''), type:'button', 'aria-label':t('بل رنګ','Custom'), css:C.valid(s.bg) ? 'background:' + s.bg : '', html:TN.icon('palette'), onclick:function(){ ui.pickColor(C.valid(s.bg) ? s.bg : '#fff8e7', t('د پاڼې رنګ','Page colour')).then(function(c){ if(c){ setStyle({bg:c}); draw(); } }); }}));
      bd.appendChild(bg);
      bd.appendChild(h('div', {cls:'lbl', text:t('د کاغذ ډول','Paper style')}));
      var pp = h('div', {cls:'tiles'});
      TN.PAPERS.forEach(function(p){
        var pv = TN.pageStyle({bg:s.bg, color:s.color, paper:p.id, size:11, lh:1.5, font:s.font}, '#ffffff', '#222222');
        pp.appendChild(h('button', {cls:'tile' + (s.paper === p.id ? ' on' : ''), type:'button', 'data-paper':p.id, onclick:function(){ setStyle({paper:p.id}); draw(); }},
          [h('span', {cls:'pvw', css:'background-color:' + page.base + ';background-image:' + pv.paper + ';background-size:' + pv.psize}), t(p.n[0], p.n[1])]));
      });
      bd.appendChild(pp);
      bd.appendChild(h('div', {cls:'lbl', text:t('لیک‌بڼه (فونټ)','Font')}));
      var ff = h('div', {cls:'tiles'});
      TN.FONTS.forEach(function(f){ ff.appendChild(h('button', {cls:'tile' + (s.font === f.id ? ' on' : ''), type:'button', 'data-font':f.id, onclick:function(){ setStyle({font:f.id}); draw(); }}, [h('span', {cls:'fpv', css:'font-family:' + f.f, text:f.id === 'lora' || f.id === 'dmsans' ? 'Abc' : 'پښتو'}), f.n])); });
      bd.appendChild(ff);
      bd.appendChild(h('div', {cls:'lbl', text:t('د لیک اندازه','Text size')}));
      bd.appendChild(ui.range(12, 34, 1, s.size, function(v){ return String(v); }, function(v){ setStyle({size:v}); }));
      bd.appendChild(h('div', {cls:'lbl', text:t('د کرښو واټن','Line spacing')}));
      bd.appendChild(ui.range(1.3, 2.8, .1, s.lh, function(v){ return v.toFixed(1); }, function(v){ setStyle({lh:Math.round(v * 10) / 10}); }));
      bd.appendChild(h('div', {cls:'lbl', text:t('د لیک رنګ','Text colour')}));
      var tc = h('div', {cls:'sws'});
      tc.appendChild(h('button', {cls:'swt' + (!s.color ? ' on' : ''), type:'button', 'aria-label':t('اتومات','Automatic'), text:t('اتومات','Auto'), onclick:function(){ setStyle({color:''}); draw(); }}));
      ['#1d2530', '#4a3421', '#0f2b46', '#123524', '#5b1a36', '#3b1d6e', '#ffffff', '#e6edf3', '#ffe9d6', '#b9f6ca'].forEach(function(c){ tc.appendChild(h('button', {cls:'swt' + (s.color === c ? ' on' : ''), type:'button', css:'background:' + c, 'aria-label':c, onclick:function(){ setStyle({color:c}); draw(); }})); });
      tc.appendChild(h('button', {cls:'swt', type:'button', 'aria-label':t('بل رنګ','Custom'), html:TN.icon('palette'), onclick:function(){ ui.pickColor(page.text, t('د لیک رنګ','Text colour')).then(function(c){ if(c){ setStyle({color:c}); draw(); } }); }}));
      bd.appendChild(tc);
      bd.appendChild(h('div', {cls:'lbl', text:t('د لیکلو لوری','Writing direction')}));
      bd.appendChild(ui.seg([['', t('اتومات','Auto')], ['rtl', t('ښي ← کیڼ','Right to left')], ['ltr', t('کیڼ → ښي','Left to right')]], note.dir || '', function(v){ note.dir = v; applyLook(); dirty = true; save(); }));
      bd.appendChild(h('button', {cls:'btn blk', type:'button', 'data-act':'defall', text:t('دا ډیزاین د ټولو نویو یادښتونو لپاره','Use this design for all new notes'), onclick:function(){ TN.settings.def = TN.clone(note.style); TN.saveSettings(); ui.toast(t('نوي یادښتونه به همدا ډیزاین ولري','New notes will use this design')); }}));
    }
    draw();
  }, {half:true, clear:true});
}
TN.editor.design = designSheet;

/* ---------- note menu ---------- */
function setFlag(k, v, msg){ note[k] = v; dirty = true; isNew = isNew && isEmpty(); save(); if(msg) ui.toast(msg); drawTop(); }
function tagSheet(){
  ui.sheet(t('ټګونه','Tags'), function(bd){
    function draw(){
      bd.innerHTML = '';
      var inp = h('input', {cls:'inp', type:'text', placeholder:t('نوی ټګ ولیکئ…','Type a new tag…'), maxlength:'30', dir:'auto'});
      var add = function(){ var v = inp.value.replace(/[#,،\s]+/g, ' ').trim().replace(/ /g, '_'); if(v && note.tags.indexOf(v) < 0){ note.tags.push(v); dirty = true; save(); } draw(); };
      inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); add(); } });
      bd.appendChild(h('div', {css:'display:flex;gap:8px;align-items:center'}, [inp, h('button', {cls:'btn pri', type:'button', text:t('زیات کړه','Add'), onclick:add})]));
      var all = TN.allTags(); note.tags.forEach(function(g){ if(all.indexOf(g) < 0) all.unshift(g); });
      var w = h('div', {cls:'chips', css:'flex-wrap:wrap;overflow:visible;padding:10px 0'});
      all.forEach(function(g){ var on = note.tags.indexOf(g) >= 0; w.appendChild(h('button', {cls:'chip' + (on ? ' on' : ''), type:'button', text:'#' + g, onclick:function(){ if(on) note.tags = note.tags.filter(function(x){ return x !== g; }); else note.tags.push(g); dirty = true; save(); draw(); }})); });
      bd.appendChild(w);
    }
    draw();
  });
}
function colorLabel(){
  ui.sheet(t('د یادښت رنګ','Note colour'), function(bd, close){
    var w = h('div', {cls:'sws'});
    TN.NOTE_COLORS.forEach(function(c){ w.appendChild(h('button', {cls:'swt' + (note.color === c ? ' on' : ''), type:'button', 'aria-label':c || 'none', css:c ? 'background:' + c : '', html:c ? '' : TN.icon('close'), onclick:function(){ note.color = c; dirty = true; save(); close(); }})); });
    w.appendChild(h('button', {cls:'swt', type:'button', 'aria-label':t('بل رنګ','Custom'), html:TN.icon('palette'), onclick:function(){ close(); ui.pickColor(note.color || '#0d9488').then(function(c){ if(c){ note.color = c; dirty = true; save(); } }); }}));
    bd.appendChild(w);
    bd.appendChild(h('p', {css:'color:var(--muted);font-size:.85em', text:t('دا رنګ په لومړي مخ کې د یادښت پر کارت ښکاري.','This colour marks the note card on the home screen.')}));
  }, {half:true});
}
function lockToggle(){
  if(note.locked){ setFlag('locked', false, t('یادښت نور پټ نه دی','The note is no longer private')); return; }
  var go = function(){ TN.pin.unlocked = true; setFlag('locked', true, t('یادښت پټ شو — د پرانیستو لپاره PIN غواړي','Note is private — it now asks for the PIN')); };
  if(TN.pin.has()) go(); else TN.lock.setup().then(function(ok){ if(ok) go(); });
}
function info(){
  var text = TN.toText(body.innerHTML), lines = text ? text.split('\n').length : 0;
  ui.alert(t('د یادښت معلومات','Note details'), [
    t('جوړ شوی: ','Created: ') + TN.fmtDate(note.created, true), t('وروستی بدلون: ','Last edited: ') + TN.fmtDate(note.updated, true),
    t('کلمې: ','Words: ') + TN.words(text), t('توري: ','Characters: ') + text.length, t('کرښې: ','Lines: ') + lines,
    t('انځورونه: ','Pictures: ') + body.querySelectorAll('img').length,
    t('د لوستلو وخت: ','Reading time: ') + Math.max(1, Math.round(TN.words(text) / 180)) + t(' دقیقې',' min'),
    note.folder ? t('پوښۍ: ','Folder: ') + TN.folderName(note.folder) : ''].filter(Boolean).join('\n'));
}
function del(){
  ui.confirm(t('دا یادښت ړنګ شي؟','Delete this note?'), t('دا کار بېرته نه راګرځي. ړنګ شوی یادښت د تل لپاره ځي.','This cannot be undone. A deleted note is gone for good.'), t('ړنګ یې کړه','Delete'), true).then(function(ok){
    if(!ok) return;
    var id = note.id, had = !isNew; clearTimeout(saveT); clearTimeout(histT); dirty = false;
    if(had) TN.removeNote(id); else (note.imgs || []).forEach(TN.img.del);
    Array.prototype.forEach.call(body.querySelectorAll('img[data-img]'), function(i){ TN.img.del(i.getAttribute('data-img')); });
    closeEd(); ui.toast(t('ړنګ شو','Deleted'));
  });
}
function moreMenu(){
  TN.editor.flush();
  ui.menu(t('یادښت','Note'), [
    {ic:'pin', text:note.pinned ? t('له سره لرې کول','Unpin') : t('په سر کې ټومبل','Pin to top'), fn:function(){ setFlag('pinned', !note.pinned, note.pinned ? t('لرې شو','Unpinned') : t('ټومبل شو','Pinned')); }},
    {ic:'palette', text:t('د یادښت رنګ','Note colour'), fn:colorLabel},
    {ic:'folder', text:t('پوښۍ','Folder'), val:TN.folderName(note.folder), fn:function(){ TN.folders.pick(note.folder).then(function(f){ if(f !== null){ note.folder = f; dirty = true; save(); } }); }},
    {ic:'tag', text:t('ټګونه','Tags'), val:note.tags.length ? String(note.tags.length) : '', fn:tagSheet},
    {ic:note.locked ? 'unlock' : 'lock', text:note.locked ? t('پټوالی لرې کول','Remove privacy lock') : t('پټ کول (PIN)','Make private (PIN)'), fn:lockToggle},
    {ic:'archive', text:note.archived ? t('له آرشیف راایستل','Unarchive') : t('آرشیف ته','Archive'), fn:function(){ note.archived = !note.archived; if(note.archived) note.pinned = false; dirty = true; save(); ui.toast(note.archived ? t('آرشیف ته ولاړ','Archived') : t('بېرته راغی','Restored')); if(note.archived) closeEd(); }},
    {label:t('شریکول او ایستل','Share and export')},
    {ic:'share', text:t('متن شریکول','Share text'), fn:function(){ TN.exp.share(note); }},
    {ic:'copy', text:t('ټول متن کاپي کول','Copy all text'), fn:function(){ TN.exp.copy(note); }},
    {ic:'doc', text:t('PDF جوړول','Export as PDF'), fn:function(){ TN.exp.pdf(note); }},
    {ic:'image', text:t('د انځور په بڼه شریکول','Share as picture'), fn:function(){ TN.exp.image(note); }},
    {ic:'text', text:t('ساده متن فایل (.txt)','Plain text file (.txt)'), fn:function(){ TN.exp.txt(note); }},
    {label:t('نور','More')},
    {ic:'dup', text:t('کاپي جوړول','Duplicate'), fn:function(){ var c = TN.duplicateNote(note.id); if(c){ ui.toast(t('کاپي جوړه شوه','Duplicate created')); } }},
    {ic:'tpl', text:t('د قالب په توګه ساتل','Save as a template'), fn:function(){ TN.tpl.saveFrom(note); }},
    {ic:'info', text:t('معلومات','Details'), fn:info},
    {ic:'trash', text:t('ړنګول','Delete'), danger:true, fn:del}
  ]);
}

/* ---------- read mode ---------- */
function setRead(v){
  read = v; ed.classList.toggle('read', v); body.setAttribute('contenteditable', v ? 'false' : 'true'); ttl.readOnly = v;
  btnRead.classList.toggle('on', v); TN.native.keepOn(v);
  if(v){ try{ body.blur(); ttl.blur(); }catch(e){} ui.toast(t('د لوستلو حالت — سکرین روښانه پاتې کېږي','Read mode — the screen stays on')); }
}

/* ---------- build ---------- */
function drawTop(){
  topEl.innerHTML = '';
  topEl.appendChild(TN.ib('back', t('شاته','Back'), function(){ TN.editor.back(); }));
  topEl.appendChild(h('span', {cls:'grow'}));
  btnUndo = TN.ib('undo', t('بېرته','Undo'), undo); btnRedo = TN.ib('redo', t('بیا','Redo'), redo);
  btnRead = TN.ib('eye', t('د لوستلو حالت','Read mode'), function(){ setRead(!read); }, read ? 'on' : '');
  btnFav = TN.ib('star', t('غوره','Favourite'), function(){ setFlag('fav', !note.fav, note.fav ? t('له غوره لرې شو','Removed from favourites') : t('غوره شو','Added to favourites')); }, note.fav ? 'on' : '');
  if(note.fav) btnFav.querySelector('svg').style.fill = 'currentColor';
  [btnUndo, btnRedo, btnFav, btnRead, TN.ib('brush', t('د پاڼې ډیزاین','Page design'), designSheet), TN.ib('more', t('نور','More'), moreMenu)].forEach(function(b){ topEl.appendChild(b); });
  updUndo();
}
function build(){
  ed = document.getElementById('ed'); ed.innerHTML = ''; ed.className = 'scr';
  topEl = h('div', {cls:'top'});
  ttl = h('textarea', {cls:'ttl', rows:'1', placeholder:t('سرلیک','Title'), maxlength:'200'});
  meta = h('div', {cls:'meta'});
  body = h('div', {cls:'nbody', contenteditable:'true', spellcheck:'false', 'data-ph':t('دلته ولیکئ…','Write here…')});
  scroll = h('div', {cls:'scroll'}, [ttl, meta, body]);
  fileInp = h('input', {type:'file', accept:'image/*', css:'display:none'}); fileInp.addEventListener('change', onFile);
  tb = h('div', {cls:'tb'});
  var B = function(ic, title, fn, state, label){ var b = h('button', {cls:'ib', type:'button', 'aria-label':title, 'data-s':state || null, html:label || TN.icon(ic)}); b.addEventListener('click', fn); return b; };
  var sep = function(){ return h('span', {cls:'sepr'}); };
  [B('', t('غټ','Bold'), function(){ cmd('bold'); }, 'bold', '<b>B</b>'), B('', t('کوږ','Italic'), function(){ cmd('italic'); }, 'italic', '<i style="font-family:serif">I</i>'), B('', t('لاندې کرښه','Underline'), function(){ cmd('underline'); }, 'underline', '<u>U</u>'),
   B('text', t('سرلیک','Heading'), headingMenu), B('marker', t('روښانول','Highlight'), function(){ colorSheet(t('د روښانولو رنګ','Highlight colour'), HILITE, function(c){ cmd('hiliteColor', c); }, t('بې رنګه','None'), function(){ cmd('hiliteColor', 'transparent'); Array.prototype.forEach.call(body.querySelectorAll('[style*="background-color"]'), function(x){ if(/transparent|rgba\(0, 0, 0, 0\)/.test(x.style.backgroundColor)){ x.style.backgroundColor = ''; if(!x.getAttribute('style')) x.removeAttribute('style'); } }); touch(); }); }),
   B('tcolor', t('د لیک رنګ','Text colour'), function(){ colorSheet(t('د لیک رنګ','Text colour'), TEXTC, function(c){ cmd('foreColor', c); }, t('عادي','Default'), function(){ cmd('foreColor', page.text); }); }), sep(),
   B('checklist', t('چک‌لېست','Checklist'), toggleChecklist, 'chk'), B('bullets', t('ټکي لېست','Bullets'), function(){ toggleList('ul'); }, 'ul'), B('numbers', t('شمېرلی لېست','Numbers'), function(){ toggleList('ol'); }, 'ol'), sep(),
   B('alignR', t('ښي','Right'), function(){ cmd('justifyRight'); }), B('alignC', t('منځ','Centre'), function(){ cmd('justifyCenter'); }), B('alignL', t('کیڼ','Left'), function(){ cmd('justifyLeft'); }), sep(),
   B('image', t('انځور','Picture'), pickImage), B('brush', t('انځورګري','Drawing'), function(){ sketch(null); }), B('cal', t('نېټه او وخت','Date and time'), function(){ cmd('insertText', TN.fmtDate(Date.now(), true) + ' '); }),
   B('hr', t('بېلوونکې کرښه','Divider'), function(){ cmd('insertHTML', '<hr><div><br></div>'); }), B('eraser', t('بڼه پاکول','Clear formatting'), function(){ cmd('removeFormat'); })
  ].forEach(function(b){ tb.appendChild(b); });
  /* the keyboard and the selection must stay while a tool is tapped */
  ['mousedown', 'pointerdown', 'touchstart'].forEach(function(ev){ tb.addEventListener(ev, function(e){ if(ev !== 'touchstart') e.preventDefault(); }, {passive:ev === 'touchstart'}); });
  [topEl, scroll, tb, fileInp].forEach(function(x){ ed.appendChild(x); });

  ttl.addEventListener('input', function(){ if(/\n/.test(ttl.value)){ ttl.value = ttl.value.replace(/\n/g, ' '); body.focus(); } autoGrow(); touch(); });
  ttl.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); body.focus(); } });
  body.addEventListener('input', function(e){
    if(body.innerHTML === '<br>') body.innerHTML = '';
    if(e && e.inputType === 'insertParagraph'){ var li = closest('LI'); if(li && li.classList.contains('on') && !li.textContent.replace(/\u200b/g, '').trim()) li.classList.remove('on'); }
    touch();
  });
  body.addEventListener('paste', function(e){        /* pasted text comes in clean, without foreign styles */
    var cd = e.clipboardData; if(!cd) return; e.preventDefault();
    var txt = cd.getData('text/plain'); if(txt) document.execCommand('insertText', false, txt);
  });
  body.addEventListener('drop', function(e){ e.preventDefault(); });
  body.addEventListener('click', function(e){
    var el = e.target;
    if(el.tagName === 'IMG'){ if(!read) imageMenu(el); return; }
    var li = el.closest ? el.closest('ul.chk > li') : null;
    if(li){
      var r = li.getBoundingClientRect(), box = parseFloat(getComputedStyle(li).fontSize) * 1.75, rtl = getComputedStyle(li).direction === 'rtl';
      if(rtl ? e.clientX > r.right - box : e.clientX < r.left + box){ e.preventDefault(); li.classList.toggle('on'); dirty = true; snap(); save(); updMeta(); }
    }
  });
  if(!selHooked){ selHooked = true; document.addEventListener('selectionchange', function(){ if(note && body && inBody(window.getSelection().anchorNode)) updState(); }); }
  body.addEventListener('blur', function(){ if(note) save(); });
  ttl.addEventListener('blur', function(){ if(note) save(); });
}

function show(n, fresh, focus){
  if(!ed || !body) build();
  note = n; isNew = !!fresh; dirty = false; read = false;
  ed.classList.remove('hide', 'read'); body.setAttribute('contenteditable', 'true'); ttl.readOnly = false;
  ttl.value = n.title; setBody(n.html); hist = [storedHtml()]; pos = 0;
  drawTop(); applyLook(); updMeta(); updState(); scroll.scrollTop = 0;
  if(focus) setTimeout(function(){ try{ body.focus(); caretEnd(); }catch(e){} }, 60);
}
function closeEd(){
  clearTimeout(saveT); clearTimeout(histT); TN.native.keepOn(false);
  try{ document.activeElement && document.activeElement.blur(); }catch(e){}
  note = null; ed.classList.add('hide'); body.innerHTML = ''; ttl.value = '';
  TN.barColor(); TN.home.render();
}
TN.editor._drop = function(){ ed = null; body = null; };
TN.editor.close = function(){ if(note){ TN.editor.flush(); closeEd(); } };
TN.editor.back = function(){ if(!note) return false; if(read){ setRead(false); return true; } TN.editor.flush(); closeEd(); return true; };
TN.editor.open = function(id){
  var e = TN.home.entry(id), go = function(){ var n = TN.getNote(id); if(!n){ ui.toast(t('یادښت ونه موندل شو','Note not found')); TN.home.render(); return; } show(n, false, false); };
  if(e && e.locked && !TN.pin.unlocked) TN.lock.ask().then(function(ok){ if(ok) go(); }); else go();
};
TN.editor.create = function(o, kind){
  var n = TN.newNote(o || {}), v = TN.home.state.view;
  if(v.slice(0, 2) === 'f:') n.folder = v.slice(2);
  if(v === 'fav') n.fav = true;
  show(n, true, kind !== 'sketch');
  if(o && (o.html || o.title)){ dirty = true; }
  if(kind === 'sketch') sketch(null);
};
/* text shared from another app becomes a note */
TN.editor.fromText = function(text){ if(note) TN.editor.close(); var n = TN.newNote({html:TN.textToHtml(text)}); show(n, true, false); dirty = true; save(); };
})();
(function(){ var TN = window.TN; TN.editor.reset = function(){ if(!TN.editor.isOpen()) TN.editor._drop(); }; })();
