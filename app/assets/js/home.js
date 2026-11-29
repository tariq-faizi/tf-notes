/* TF Notes — home screen: list, search, filters, selection, new-note menu. */
(function(){
var TN = window.TN, t = TN.t, h = TN.h, ui = TN.ui, C = TN.color;
var st = {view:'all', tag:'', q:'', searching:false, sel:null};
var app, listEl, chipsEl, headEl, searchEl, fabs, selbar;
TN.home = {state:st};

function visible(){
  var q = TN.fold(st.q.trim()), out = TN.index.filter(function(e){
    if(st.view === 'arch') { if(!e.archived) return false; }
    else if(e.archived) return false;
    if(st.view === 'fav' && !e.fav) return false;
    if(st.view === 'lock' && !e.locked) return false;
    if(st.view.slice(0, 2) === 'f:' && e.folder !== st.view.slice(2)) return false;
    if(st.tag && (e.tags || []).indexOf(st.tag) < 0) return false;
    if(q){ var txt = TN.searchText(e), parts = q.split(/\s+/); for(var i = 0; i < parts.length; i++) if(txt.indexOf(parts[i]) < 0) return false; }
    return true;
  });
  var s = TN.settings.sort, d = TN.settings.desc ? -1 : 1;
  out.sort(function(a, b){
    var r;
    if(s === 'title') r = (a.title || a.pv || '').localeCompare(b.title || b.pv || '');
    else if(s === 'created') r = a.created - b.created;
    else if(s === 'color') r = (a.color || 'zzz').localeCompare(b.color || 'zzz') || (a.updated - b.updated);
    else r = a.updated - b.updated;
    return r * d;
  });
  return out;
}
TN.home.visible = visible;

function card(e){
  var s = TN.settings, c = h('button', {cls:'card', type:'button', 'data-id':e.id}), cc = e.color || '';
  if(cc) c.style.setProperty('--cc', cc);
  if(s.card === 'fill' && cc){ c.className += ' tint'; c.style.setProperty('--cbg', C.mix(cc, TN.isDark() ? '#15191e' : '#ffffff', TN.isDark() ? .72 : .78)); }
  if(s.card === 'paper' && !e.locked){
    var p = TN.pageStyle({bg:e.bg, color:e.tc, paper:'plain', size:17, lh:1.9, font:'vazir'}, '', '');
    if(e.bg){ c.className += ' tint'; c.style.setProperty('--cbg', p.bg); c.style.color = p.text; }
  }
  if(cc) c.appendChild(h('i', {cls:'dot'}));
  if(e.img && !e.locked){ var th = TN.img.thumb(e.img); if(th) c.appendChild(h('img', {cls:'th', src:th, alt:''})); }
  if(e.title) c.appendChild(h('div', {cls:'tt', text:e.title}));
  if(e.locked) c.appendChild(h('div', {cls:'lockpv', html:TN.icon('lock') + '<span>' + TN.esc(t('پټ یادښت','Private note')) + '</span>'}));
  else if(e.pv) c.appendChild(h('div', {cls:'pv', text:e.pv}));
  else if(!e.title) c.appendChild(h('div', {cls:'pv', text:t('(تش یادښت)','(empty note)')}));
  if(e.ck && e.ck[1] && !e.locked) c.appendChild(h('div', {cls:'bar'}, h('i', {css:'width:' + Math.round(100 * e.ck[0] / e.ck[1]) + '%'})));
  var ft = h('div', {cls:'ft'});
  if(e.pinned) ft.appendChild(h('span', {html:TN.icon('pin')}));
  if(e.fav) ft.appendChild(h('span', {html:TN.icon('star')}));
  if(s.showDate) ft.appendChild(h('span', {text:TN.fmtDate(s.sort === 'created' ? e.created : e.updated)}));
  if(e.ck && e.ck[1] && !e.locked) ft.appendChild(h('span', {text:e.ck[0] + '/' + e.ck[1], dir:'ltr'}));
  if(e.folder && st.view.slice(0, 2) !== 'f:'){ var fn = TN.folderName(e.folder); if(fn) ft.appendChild(h('span', {cls:'tg', text:fn})); }
  (e.tags || []).slice(0, 3).forEach(function(g){ ft.appendChild(h('span', {cls:'tg', text:'#' + g})); });
  if(ft.childNodes.length) c.appendChild(ft);
  c.appendChild(h('span', {cls:'selm', html:TN.icon('check')}));
  if(st.sel && st.sel[e.id]) c.className += ' sel';
  return c;
}

function renderChips(){
  chipsEl.innerHTML = '';
  var counts = {all:0, fav:0, arch:0, lock:0}, fc = {};
  TN.index.forEach(function(e){ if(e.archived){ counts.arch++; return; } counts.all++; if(e.fav) counts.fav++; if(e.locked) counts.lock++; if(e.folder) fc[e.folder] = (fc[e.folder] || 0) + 1; });
  function chip(view, label, ic, n){
    chipsEl.appendChild(h('button', {cls:'chip' + (st.view === view ? ' on' : ''), type:'button', 'data-v':view, onclick:function(){ st.view = view; st.tag = ''; render(); }},
      [ic ? h('span', {html:TN.icon(ic)}) : null, label, n ? h('span', {cls:'n', text:String(n)}) : null]));
  }
  chip('all', t('ټول','All'), 'note', counts.all);
  chip('fav', t('غوره','Favourites'), 'star', counts.fav);
  TN.settings.folders.forEach(function(f){ chip('f:' + f.id, f.name, 'folder', fc[f.id] || 0); });
  if(counts.lock) chip('lock', t('پټ','Private'), 'lock', counts.lock);
  if(counts.arch || st.view === 'arch') chip('arch', t('آرشیف','Archive'), 'archive', counts.arch);
  chipsEl.appendChild(h('button', {cls:'chip', type:'button', 'aria-label':t('پوښۍ','Folders'), onclick:function(){ TN.folders.manage(); }}, [h('span', {html:TN.icon('plus')}), t('پوښۍ','Folder')]));
  if(st.tag) chipsEl.insertBefore(h('button', {cls:'chip on', type:'button', onclick:function(){ st.tag = ''; render(); }}, [h('span', {html:TN.icon('close')}), '#' + st.tag]), chipsEl.firstChild);
}

function render(){
  if(!app) return;
  var s = TN.settings;
  if(st.view.slice(0, 2) === 'f:' && !TN.folderName(st.view.slice(2))) st.view = 'all';
  renderChips();
  var list = visible(), pinned = list.filter(function(e){ return e.pinned; }), rest = list.filter(function(e){ return !e.pinned; });
  listEl.innerHTML = ''; listEl.className = 'main c-' + s.card;
  function group(arr){ var g = h('div', {cls:'notes ' + s.layout}); arr.forEach(function(e){ g.appendChild(card(e)); }); return g; }
  if(!list.length){
    var none = TN.index.length === 0;
    listEl.appendChild(h('div', {cls:'empty'}, [h('div', {html:TN.icon(st.q ? 'search' : 'note')}),
      h('b', {text:st.q || st.tag ? t('هېڅ ونه موندل شو','Nothing found') : none ? t('ښه راغلاست!','Welcome!') : t('دلته یادښت نشته','No notes here')}),
      h('div', {text:st.q || st.tag ? t('بله کلمه وازمویئ.','Try another word.') : t('د لاندې + تڼۍ کېکاږئ او خپل لومړی یادښت ولیکئ. هر څه پخپله ثبتېږي.','Tap + below and write your first note. Everything saves by itself.')})]));
  }else{
    if(pinned.length){ listEl.appendChild(h('div', {cls:'sec', text:t('ټومبل شوي','Pinned')})); listEl.appendChild(group(pinned)); if(rest.length) listEl.appendChild(h('div', {cls:'sec', text:t('نور','Others')})); }
    if(rest.length) listEl.appendChild(group(rest));
  }
  /* header */
  var selN = st.sel ? Object.keys(st.sel).length : 0;
  headEl.innerHTML = '';
  if(st.sel){
    headEl.appendChild(TN.ib('close', t('لغوه','Cancel'), function(){ st.sel = null; render(); }));
    headEl.appendChild(h('h1', {text:selN + ' ' + t('غوره شوي','selected')}));
    headEl.appendChild(TN.ib('select', t('ټول غوره کړئ','Select all'), function(){ visible().forEach(function(e){ st.sel[e.id] = 1; }); render(); }));
  }else{
    headEl.appendChild(h('h1', {text:'TF Notes'}));
    headEl.appendChild(TN.ib('search', t('لټون','Search'), function(){ st.searching = !st.searching; if(!st.searching) st.q = ''; render(); if(st.searching) setTimeout(function(){ var i = searchEl.querySelector('input'); if(i) i.focus(); }, 50); }, st.searching ? 'on' : ''));
    headEl.appendChild(TN.ib(s.layout === 'grid' ? 'list' : s.layout === 'list' ? 'compact' : 'grid', t('بڼه','Layout'), function(){ s.layout = s.layout === 'grid' ? 'list' : s.layout === 'list' ? 'compact' : 'grid'; TN.saveSettings(); render(); }));
    headEl.appendChild(TN.ib('sort', t('ترتیب','Sort'), sortMenu));
    headEl.appendChild(TN.ib('more', t('نور','More'), mainMenu));
  }
  searchEl.className = 'searchbar' + (st.searching && !st.sel ? '' : ' hide');
  fabs.forEach(function(f){ f.className = f.className.replace(/ hide/g, '') + (st.sel ? ' hide' : ''); });
  selbar.className = 'selbar' + (st.sel ? '' : ' hide');
}
TN.home.render = render;

function sortMenu(){
  var s = TN.settings, mk = function(id, name){ return {ic:s.sort === id ? 'check' : 'sort', text:name, fn:function(){ s.sort = id; TN.saveSettings(); render(); }}; };
  ui.menu(t('ترتیب','Sort by'), [mk('updated', t('وروستی بدلون','Last edited')), mk('created', t('د جوړېدو نېټه','Date created')), mk('title', t('سرلیک (الف–ی)','Title (A–Z)')), mk('color', t('رنګ','Colour')),
    {ic:'sort', text:s.desc ? t('اوس: نوي لومړی — بدل یې کړئ','Now: newest first — reverse') : t('اوس: زاړه لومړی — بدل یې کړئ','Now: oldest first — reverse'), fn:function(){ s.desc = !s.desc; TN.saveSettings(); render(); }}]);
}
function mainMenu(){
  var tags = TN.allTags();
  ui.menu('TF Notes', [
    {ic:'select', text:t('څو یادښتونه غوره کول','Select notes'), fn:function(){ st.sel = {}; render(); }},
    {ic:'folder', text:t('پوښۍ','Folders'), sub:t('نوې پوښۍ، نوم بدلول، ړنګول','Add, rename, delete'), fn:function(){ TN.folders.manage(); }},
    tags.length ? {ic:'tag', text:t('ټګونه','Tags'), sub:tags.slice(0, 6).map(function(x){ return '#' + x; }).join('  '), fn:tagMenu} : null,
    {ic:'imp', text:t('متن فایل راوړل','Import a text file'), sub:t('.txt فایل په نوي یادښت بدلېږي','A .txt file becomes a new note'), fn:importText},
    {ic:'palette', text:t('بڼه او رنګونه','Look and colours'), fn:function(){ TN.settingsUi.open('look'); }},
    {ic:'gear', text:t('تنظیمات','Settings'), fn:function(){ TN.settingsUi.open(); }},
    {ic:'person', text:t('د جوړوونکي په اړه','About the developer'), fn:function(){ TN.openAbout(); }}
  ]);
}
function tagMenu(){
  ui.sheet(t('ټګونه','Tags'), function(body, close){
    var w = h('div', {cls:'chips', css:'flex-wrap:wrap;overflow:visible;padding:6px 0'});
    TN.allTags().forEach(function(g){ w.appendChild(h('button', {cls:'chip' + (st.tag === g ? ' on' : ''), type:'button', text:'#' + g, onclick:function(){ st.tag = st.tag === g ? '' : g; close(); render(); }})); });
    body.appendChild(w);
  });
}
function importText(){
  if(!TN.native.on){ ui.toast(t('دا یوازې په تلیفون کې کار کوي','This works on the phone only')); return; }
  TN.native.pickText().then(function(r){
    if(!r.ok || typeof r.text !== 'string'){ return; }
    var text = r.text.replace(/\r\n?/g, '\n').replace(/\u0000/g, '');
    if(text.length > 400000){ ui.toast(t('فایل ډېر لوی دی','The file is too large')); return; }
    var name = String(r.name || '').replace(/\.[A-Za-z0-9]{1,5}$/, '');
    var n = TN.newNote({title:name, html:TN.textToHtml(text)});
    if(TN.saveNote(n)){ render(); TN.editor.open(n.id); } else ui.toast(t('ثبت نه شو','Could not save'));
  });
}
TN.textToHtml = function(text){ return String(text).split('\n').map(function(l){ return '<div>' + (l ? TN.esc(l) : '<br>') + '</div>'; }).join(''); };

/* ---------- folders ---------- */
TN.folders = {
  manage: function(){
    var ent = ui.sheet(t('پوښۍ','Folders'), function(body){
      function draw(){
        body.innerHTML = '';
        TN.settings.folders.forEach(function(f){
          var n = TN.index.filter(function(e){ return e.folder === f.id; }).length;
          body.appendChild(h('div', {cls:'row'}, [h('span', {html:TN.icon('folder')}), h('span', {cls:'g'}, [f.name, h('small', {text:n + ' ' + t('یادښت','notes')})]),
            TN.ib('pen', t('نوم بدلول','Rename'), function(){ ui.prompt(t('د پوښۍ نوم','Folder name'), f.name).then(function(v){ if(v){ f.name = v; TN.saveSettings(); draw(); render(); } }); }),
            TN.ib('trash', t('ړنګول','Delete'), function(){
              ui.confirm(t('پوښۍ ړنګه شي؟','Delete this folder?'), t('یادښتونه نه ړنګېږي، یوازې له پوښۍ وځي.','The notes are kept; they only leave the folder.'), t('ړنګه کړه','Delete'), true).then(function(ok){
                if(!ok) return;
                TN.index.filter(function(e){ return e.folder === f.id; }).forEach(function(e){ TN.patchNote(e.id, {folder:''}); });
                TN.settings.folders = TN.settings.folders.filter(function(x){ return x.id !== f.id; }); TN.saveSettings(); draw(); render();
              });
            })]));
        });
        if(!TN.settings.folders.length) body.appendChild(h('p', {css:'color:var(--muted);padding:6px', text:t('لا پوښۍ نشته. یادښتونه په پوښیو کې تنظیم کړئ، لکه: کار، زده‌کړه، کور.','No folders yet. Group notes in folders such as Work, Study, Home.')}));
        body.appendChild(h('button', {cls:'btn pri blk', type:'button', html:TN.icon('plus') + '<span>' + TN.esc(t('نوې پوښۍ','New folder')) + '</span>', onclick:function(){
          ui.prompt(t('د پوښۍ نوم','Folder name'), '').then(function(v){ if(v){ TN.settings.folders.push({id:TN.uid(), name:v}); TN.saveSettings(); draw(); render(); } });
        }}));
      }
      draw();
    });
    return ent;
  },
  /* choose a folder for notes; resolves with id, '' (none) or null (cancelled) */
  pick: function(cur){
    return new Promise(function(res){
      var val = null;
      ui.sheet(t('پوښۍ غوره کړئ','Choose a folder'), function(body, close){
        var add = function(id, name, ic){ body.appendChild(h('button', {cls:'row', type:'button', onclick:function(){ val = id; close(); }}, [h('span', {html:TN.icon(cur === id ? 'check' : ic)}), h('span', {cls:'g', text:name})])); };
        add('', t('بې پوښۍ','No folder'), 'close');
        TN.settings.folders.forEach(function(f){ add(f.id, f.name, 'folder'); });
        body.appendChild(h('button', {cls:'row', type:'button', onclick:function(){ ui.prompt(t('د پوښۍ نوم','Folder name'), '').then(function(v){ if(v){ var f = {id:TN.uid(), name:v}; TN.settings.folders.push(f); TN.saveSettings(); val = f.id; close(); } }); }}, [h('span', {html:TN.icon('plus')}), h('span', {cls:'g', text:t('نوې پوښۍ','New folder')})]));
      }, {onClose:function(){ res(val); }});
    });
  }
};

/* ---------- selection actions ---------- */
function selIds(){ return st.sel ? Object.keys(st.sel) : []; }
function selAct(fn){ var ids = selIds(); if(!ids.length){ ui.toast(t('لومړی یادښت غوره کړئ','Select a note first')); return; } fn(ids); }
function buildSelbar(){
  var b = function(ic, label, fn){ return h('button', {type:'button', html:TN.icon(ic) + '<span>' + TN.esc(label) + '</span>', onclick:function(){ selAct(fn); }}); };
  selbar = h('div', {cls:'selbar hide'}, [
    b('pin', t('ټومبل','Pin'), function(ids){ var all = ids.every(function(i){ var e = entry(i); return e && e.pinned; }); ids.forEach(function(i){ TN.patchNote(i, {pinned:!all}); }); st.sel = null; render(); }),
    b('folder', t('پوښۍ','Folder'), function(ids){ TN.folders.pick(null).then(function(f){ if(f === null) return; ids.forEach(function(i){ TN.patchNote(i, {folder:f}); }); st.sel = null; render(); }); }),
    b('archive', st.view === 'arch' ? t('راایستل','Unarchive') : t('آرشیف','Archive'), function(ids){ var to = st.view !== 'arch'; ids.forEach(function(i){ TN.patchNote(i, {archived:to, pinned:false}); }); st.sel = null; render(); ui.toast(to ? t('آرشیف ته ولاړل','Archived') : t('بېرته راغلل','Restored')); }),
    b('trash', t('ړنګول','Delete'), function(ids){
      var locked = ids.some(function(i){ var e = entry(i); return e && e.locked; });
      var go = function(){ ui.confirm(ids.length + ' ' + t('یادښت ړنګ شي؟','note(s) — delete?'), t('دا کار بېرته نه راګرځي. ړنګ شوی یادښت د تل لپاره ځي.','This cannot be undone. Deleted notes are gone for good.'), t('ړنګ یې کړه','Delete'), true).then(function(ok){ if(!ok) return; ids.forEach(TN.removeNote); st.sel = null; render(); ui.toast(t('ړنګ شول','Deleted')); }); };
      if(locked && !TN.pin.unlocked) TN.lock.ask().then(function(ok){ if(ok) go(); }); else go();
    })
  ]);
  return selbar;
}
function entry(id){ return TN.index.filter(function(e){ return e.id === id; })[0]; }
TN.home.entry = entry;

/* ---------- new note ---------- */
function newMenu(){
  ui.menu(t('نوی','New'), [
    {ic:'note', text:t('ساده یادښت','Plain note'), fn:function(){ TN.editor.create(); }},
    {ic:'checklist', text:t('چک‌لېست','Checklist'), sub:t('د کارونو یا سودا لېست','To-do or shopping list'), fn:function(){ TN.editor.create({html:'<ul class="chk"><li><br></li></ul>'}); }},
    {ic:'brush', text:t('انځورګري','Drawing'), sub:t('په ګوته رسم وکړئ','Draw with your finger'), fn:function(){ TN.editor.create({}, 'sketch'); }},
    {ic:'tpl', text:t('له قالب څخه','From a template'), sub:t('ورځنی پلان، غونډه، مفکوره او نور','Daily plan, meeting, idea and more'), fn:function(){ TN.tpl.choose(); }}
  ]);
}

/* ---------- build ---------- */
TN.home.build = function(){
  app = document.getElementById('app'); app.innerHTML = ''; app.className = 'scr';
  headEl = h('div', {cls:'top'});
  var inp = h('input', {type:'search', placeholder:t('په ټولو یادښتونو کې لټون…','Search all notes…'), dir:'auto', value:st.q});
  var tmr; inp.addEventListener('input', function(){ st.q = inp.value; clearTimeout(tmr); tmr = setTimeout(function(){ var a = document.activeElement === inp, p = inp.selectionStart; renderListOnly(); if(a){ inp.focus(); try{ inp.setSelectionRange(p, p); }catch(e){} } }, 140); });
  searchEl = h('div', {cls:'searchbar hide'}, [inp, TN.ib('close', t('پاکول','Clear'), function(){ st.q = ''; inp.value = ''; st.searching = false; render(); })]);
  chipsEl = h('div', {cls:'chips'});
  listEl = h('div', {cls:'main'});
  var fab = h('button', {cls:'fab', type:'button', 'aria-label':t('نوی یادښت','New note'), html:TN.icon('plus'), onclick:function(){ TN.editor.create(); }});
  var mini = h('button', {cls:'fab mini', type:'button', 'aria-label':t('نور ډولونه','More kinds'), html:TN.icon('tpl'), onclick:newMenu});
  fabs = [fab, mini];
  [headEl, searchEl, chipsEl, listEl, mini, fab, buildSelbar()].forEach(function(x){ app.appendChild(x); });
  /* tap = open, long press = select */
  var lp = null, lpFired = false, sx = 0, sy = 0;
  function cardOf(e){ var c = e.target.closest ? e.target.closest('.card') : null; return c; }
  listEl.addEventListener('touchstart', function(e){ var c = cardOf(e); lpFired = false; if(!c) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    clearTimeout(lp); lp = setTimeout(function(){ lpFired = true; if(!st.sel) st.sel = {}; st.sel[c.getAttribute('data-id')] = 1; render(); }, 480); }, {passive:true});
  listEl.addEventListener('touchmove', function(e){ if(Math.abs(e.touches[0].clientX - sx) > 10 || Math.abs(e.touches[0].clientY - sy) > 10) clearTimeout(lp); }, {passive:true});
  listEl.addEventListener('touchend', function(){ clearTimeout(lp); }, {passive:true});
  listEl.addEventListener('touchcancel', function(){ clearTimeout(lp); }, {passive:true});
  listEl.addEventListener('contextmenu', function(e){ var c = cardOf(e); if(c){ e.preventDefault(); if(!lpFired){ if(!st.sel) st.sel = {}; st.sel[c.getAttribute('data-id')] = 1; render(); } } });
  listEl.addEventListener('click', function(e){
    var c = cardOf(e); if(!c) return;
    if(lpFired){ lpFired = false; return; }
    var id = c.getAttribute('data-id');
    if(st.sel){ if(st.sel[id]) delete st.sel[id]; else st.sel[id] = 1; render(); return; }
    TN.editor.open(id);
  });
  render();
};
function renderListOnly(){ var keep = searchEl.querySelector('input'); render(); if(keep && st.searching) keep.focus(); }
TN.home.back = function(){
  if(st.sel){ st.sel = null; render(); return true; }
  if(st.searching || st.q){ st.searching = false; st.q = ''; var i = searchEl.querySelector('input'); if(i) i.value = ''; render(); return true; }
  if(st.tag){ st.tag = ''; render(); return true; }
  if(st.view !== 'all'){ st.view = 'all'; render(); return true; }
  return false;
};
})();
