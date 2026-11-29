/* TF Notes — storage, settings, note model, PIN, native bridge. */
window.TN = window.TN || {};
(function(){
var TN = window.TN, A = window.Android || null;
TN.VERSION = '1.0';

/* ---------- key/value storage: app-private files on Android, localStorage in a browser ---------- */
var KV = {
  get: function(k){ try{ return A ? A.kvGet(k) : localStorage.getItem('tfn_'+k); }catch(e){ return null; } },
  set: function(k, v){ try{ if(A) return !!A.kvSet(k, v); localStorage.setItem('tfn_'+k, v); return true; }catch(e){ return false; } },
  del: function(k){ try{ if(A) A.kvDel(k); else localStorage.removeItem('tfn_'+k); }catch(e){} }
};
TN.kv = KV;
function jget(k, d){ var s = KV.get(k); if(!s) return d; try{ var v = JSON.parse(s); return v == null ? d : v; }catch(e){ return d; } }
TN.uid = function(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
TN.clone = function(o){ return JSON.parse(JSON.stringify(o)); };

/* ---------- settings ---------- */
var DEF = {
  lang:'ps', theme:'teal', mode:'auto', amoled:false, accent:'', header:'grad',
  layout:'grid', card:'soft', radius:16, uiFont:'vazir', uiScale:1, lines:4, showDate:true,
  sort:'updated', desc:true,
  def:{bg:'', paper:'plain', font:'vazir', size:17, color:'', lh:1.9},
  folders:[], pin:null, appLock:false, recent:[], seen:false
};
TN.settings = (function(){
  var s = jget('settings', {}), k;
  if(typeof s !== 'object' || Array.isArray(s)) s = {};
  for(k in DEF) if(s[k] === undefined) s[k] = TN.clone({v:DEF[k]}).v;
  if(typeof s.def !== 'object' || !s.def) s.def = TN.clone(DEF.def);
  for(k in DEF.def) if(s.def[k] === undefined) s.def[k] = DEF.def[k];
  if(!Array.isArray(s.folders)) s.folders = [];
  if(!Array.isArray(s.recent)) s.recent = [];
  return s;
})();
TN.saveSettings = function(){ return KV.set('settings', JSON.stringify(TN.settings)); };
TN.t = function(ps, en){ return TN.settings.lang === 'en' ? en : ps; };

/* ---------- text helpers ---------- */
TN.esc = function(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
/* plain text of note HTML; checklists and lists keep a readable mark */
TN.toText = function(html){
  var d = document.createElement('div'); d.innerHTML = html || '';
  var out = [], line = '';
  function flush(){ out.push(line.replace(/\u00a0/g,' ').replace(/\s+$/,'')); line = ''; }
  function walk(n, ctx){
    for(var c = n.firstChild; c; c = c.nextSibling){
      if(c.nodeType === 3){ line += c.nodeValue.replace(/\n/g,' '); continue; }
      if(c.nodeType !== 1) continue;
      var tg = c.tagName;
      if(tg === 'BR'){ flush(); continue; }
      if(tg === 'IMG'){ continue; }
      if(tg === 'HR'){ if(line) flush(); line = '————————'; flush(); continue; }
      if(tg === 'UL' || tg === 'OL'){
        if(line) flush();
        var i = 0, chk = c.classList.contains('chk');
        for(var li = c.firstChild; li; li = li.nextSibling){
          if(li.nodeType !== 1) continue;
          i++;
          line += chk ? (li.classList.contains('on') ? '☑ ' : '☐ ') : (tg === 'OL' ? i + '. ' : '• ');
          walk(li, ctx); if(line) flush();
        }
        continue;
      }
      var block = /^(DIV|P|H1|H2|H3|H4|LI|BLOCKQUOTE|TABLE|TR)$/.test(tg);
      if(block && line) flush();
      walk(c, ctx);
      if(block && line) flush();
      else if(block && !c.textContent && !c.querySelector('img')) { /* empty line */ if(c.querySelector('br') === null) flush(); }
    }
  }
  walk(d, {});
  if(line) flush();
  return out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
};
TN.words = function(text){ var m = String(text||'').trim().match(/[^\s\u200c]+/g); return m ? m.length : 0; };
/* search form: lower case, Arabic/Persian letter variants folded, marks removed */
TN.fold = function(s){
  return String(s||'').toLowerCase().replace(/[\u064b-\u065f\u0670\u200c\u200d\u0640]/g,'').replace(/[يىۍېئ]/g,'ی').replace(/ك/g,'ک').replace(/[ةۀ]/g,'ه').replace(/[أإآ]/g,'ا');
};
TN.fmtDate = function(ts, long){
  var d = new Date(ts), n = new Date(), p = function(x){ return (x < 10 ? '0' : '') + x; };
  var day = d.getFullYear() + '-' + p(d.getMonth()+1) + '-' + p(d.getDate()), tm = p(d.getHours()) + ':' + p(d.getMinutes());
  if(long) return day + '  ' + tm;
  if(d.toDateString() === n.toDateString()) return TN.t('نن ','Today ') + tm;
  var y = new Date(n.getTime() - 86400000);
  if(d.toDateString() === y.toDateString()) return TN.t('پرون ','Yesterday ') + tm;
  return day;
};

/* ---------- notes ---------- */
TN.index = (function(){ var a = jget('index', []); return Array.isArray(a) ? a.filter(function(x){ return x && x.id; }) : []; })();
TN.saveIndex = function(){ return KV.set('index', JSON.stringify(TN.index)); };
TN.newNote = function(o){
  var n = {id:TN.uid(), title:'', html:'', dir:'', color:'', folder:'', tags:[], pinned:false, fav:false, archived:false, locked:false,
    created:Date.now(), updated:Date.now(), style:TN.clone(TN.settings.def), imgs:[]}, k;
  if(o) for(k in o) n[k] = o[k];
  return n;
};
TN.normalize = function(n){
  var b = TN.newNote(), k;
  if(!n || typeof n !== 'object') return null;
  for(k in b) if(k !== 'id' && n[k] === undefined) n[k] = b[k];
  if(typeof n.style !== 'object' || !n.style) n.style = b.style;
  for(k in b.style) if(n.style[k] === undefined) n.style[k] = b.style[k];
  if(!Array.isArray(n.tags)) n.tags = [];
  if(!Array.isArray(n.imgs)) n.imgs = [];
  n.title = String(n.title || ''); n.html = String(n.html || '');
  return n;
};
TN.entryOf = function(n){
  var text = TN.toText(n.html), d = document.createElement('div'); d.innerHTML = n.html;
  var all = d.querySelectorAll('ul.chk > li').length, on = d.querySelectorAll('ul.chk > li.on').length;
  var im = d.querySelector('img[data-img]');
  return {id:n.id, title:n.title, pv:n.locked ? '' : text.slice(0, 260), color:n.color, folder:n.folder, tags:n.tags.slice(),
    pinned:!!n.pinned, fav:!!n.fav, archived:!!n.archived, locked:!!n.locked, created:n.created, updated:n.updated,
    w:TN.words(text), ch:text.length, ck:[on, all], img:(im && !n.locked) ? im.getAttribute('data-img') : '',
    bg:n.style.bg || '', tc:n.style.color || ''};
};
var textCache = {};
TN.getNote = function(id){ var n = jget('n_'+id, null); return n ? TN.normalize(n) : null; };
/* returns true when the note is safely on disk */
TN.saveNote = function(n, keepDate){
  if(!keepDate) n.updated = Date.now();
  /* pictures that are no longer in the note are removed from storage */
  var d = document.createElement('div'); d.innerHTML = n.html;
  var used = {}; Array.prototype.forEach.call(d.querySelectorAll('img[data-img]'), function(i){ used[i.getAttribute('data-img')] = 1; });
  (n.imgs || []).forEach(function(id){ if(!used[id]) TN.img.del(id); });
  n.imgs = Object.keys(used);
  var ok = KV.set('n_'+n.id, JSON.stringify(n));
  if(!ok) return false;
  var e = TN.entryOf(n), i, found = false;
  for(i = 0; i < TN.index.length; i++) if(TN.index[i].id === n.id){ TN.index[i] = e; found = true; break; }
  if(!found) TN.index.unshift(e);
  delete textCache[n.id];
  return TN.saveIndex();
};
TN.removeNote = function(id){
  var n = TN.getNote(id);
  if(n) (n.imgs || []).forEach(function(i){ TN.img.del(i); });
  KV.del('n_'+id);
  TN.index = TN.index.filter(function(x){ return x.id !== id; });
  delete textCache[id];
  TN.saveIndex();
};
TN.duplicateNote = function(id){
  var n = TN.getNote(id); if(!n) return null;
  var c = TN.clone(n); c.id = TN.uid(); c.created = Date.now(); c.pinned = false;
  c.title = (n.title || '') + TN.t(' (کاپي)',' (copy)');
  /* pictures get their own copies, so deleting one note never breaks the other */
  var map = {};
  (n.imgs || []).forEach(function(i){ var data = TN.img.get(i); if(data){ var ni = TN.img.put(data, TN.img.thumb(i)); if(ni) map[i] = ni; } });
  c.html = c.html.replace(/data-img="([^"]+)"/g, function(m, i){ return map[i] ? 'data-img="' + map[i] + '"' : m; });
  c.imgs = Object.keys(map).map(function(k){ return map[k]; });
  return TN.saveNote(c) ? c : null;
};
/* change a few fields of a note without opening it */
TN.patchNote = function(id, patch){
  var n = TN.getNote(id); if(!n) return false;
  for(var k in patch) n[k] = patch[k];
  return TN.saveNote(n, true);
};
TN.searchText = function(e){
  if(e.locked) return TN.fold(e.title + ' ' + e.tags.join(' '));
  if(textCache[e.id] === undefined){
    var n = TN.getNote(e.id);
    textCache[e.id] = TN.fold((e.title || '') + '\n' + (n ? TN.toText(n.html) : '') + '\n' + e.tags.join(' '));
  }
  return textCache[e.id];
};
TN.allTags = function(){
  var m = {}; TN.index.forEach(function(e){ (e.tags || []).forEach(function(t){ m[t] = (m[t] || 0) + 1; }); });
  return Object.keys(m).sort(function(a, b){ return m[b] - m[a] || a.localeCompare(b); });
};
TN.folderName = function(id){ var f = TN.settings.folders.filter(function(x){ return x.id === id; })[0]; return f ? f.name : ''; };

/* ---------- pictures: each one is its own small file ---------- */
var imgCache = {};
TN.img = {
  put: function(dataUrl, thumb){ var id = TN.uid(); if(!KV.set('img_'+id, dataUrl)) return ''; if(thumb) KV.set('th_'+id, thumb); imgCache[id] = dataUrl; return id; },
  get: function(id){ if(imgCache[id] === undefined){ imgCache[id] = KV.get('img_'+id) || ''; var keys = Object.keys(imgCache); if(keys.length > 40) delete imgCache[keys[0]]; } return imgCache[id]; },
  set: function(id, dataUrl, thumb){ if(!KV.set('img_'+id, dataUrl)) return false; if(thumb) KV.set('th_'+id, thumb); imgCache[id] = dataUrl; return true; },
  thumb: function(id){ return KV.get('th_'+id) || ''; },
  del: function(id){ KV.del('img_'+id); KV.del('th_'+id); delete imgCache[id]; }
};
/* stored HTML keeps only data-img; the editor and the exports get the real picture back */
TN.fillImages = function(root){
  Array.prototype.forEach.call(root.querySelectorAll('img[data-img]'), function(i){ var s = TN.img.get(i.getAttribute('data-img')); if(s) i.src = s; else i.parentNode.removeChild(i); });
};
TN.stripImages = function(root){
  Array.prototype.forEach.call(root.querySelectorAll('img'), function(i){ if(i.getAttribute('data-img')) i.removeAttribute('src'); else i.parentNode.removeChild(i); });
};
/* nothing but our own simple formatting is ever kept */
TN.clean = function(root){
  Array.prototype.forEach.call(root.querySelectorAll('script,style,iframe,object,embed,link,meta,form,input,button,textarea,select,video,audio,svg'), function(x){ x.parentNode.removeChild(x); });
  Array.prototype.forEach.call(root.querySelectorAll('*'), function(x){
    for(var i = x.attributes.length - 1; i >= 0; i--){
      var a = x.attributes[i].name;
      if(/^on/i.test(a) || a === 'contenteditable' || a === 'id' || (a === 'href' && /^\s*javascript:/i.test(x.attributes[i].value))) x.removeAttribute(a);
    }
  });
};

/* ---------- custom templates ---------- */
TN.userTpls = (function(){ var a = jget('tpls', []); return Array.isArray(a) ? a : []; })();
TN.saveTpls = function(){ return KV.set('tpls', JSON.stringify(TN.userTpls)); };

/* ---------- SHA-256 (for the PIN; nothing is sent anywhere) ---------- */
TN.sha256 = function(str){
  var K = [], H = [], i, j, isP = function(n){ for(var f = 2; f * f <= n; f++) if(n % f === 0) return false; return true; }, n = 2;
  var frac = function(x){ return ((x - Math.floor(x)) * 4294967296) | 0; };
  while(K.length < 64){ if(isP(n)){ if(H.length < 8) H.push(frac(Math.pow(n, 1/2))); K.push(frac(Math.pow(n, 1/3))); } n++; }
  var utf = unescape(encodeURIComponent(str)), bytes = [], l = utf.length;
  for(i = 0; i < l; i++) bytes.push(utf.charCodeAt(i));
  bytes.push(0x80); while(bytes.length % 64 !== 56) bytes.push(0);
  var bits = l * 8; bytes.push(0,0,0,0, (bits >>> 24) & 255, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255);
  var r = function(x, n){ return (x >>> n) | (x << (32 - n)); };
  for(i = 0; i < bytes.length; i += 64){
    var w = [];
    for(j = 0; j < 16; j++) w[j] = (bytes[i+j*4] << 24) | (bytes[i+j*4+1] << 16) | (bytes[i+j*4+2] << 8) | bytes[i+j*4+3];
    for(j = 16; j < 64; j++){ var s0 = r(w[j-15],7) ^ r(w[j-15],18) ^ (w[j-15] >>> 3), s1 = r(w[j-2],17) ^ r(w[j-2],19) ^ (w[j-2] >>> 10); w[j] = (w[j-16] + s0 + w[j-7] + s1) | 0; }
    var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for(j = 0; j < 64; j++){
      var S1 = r(e,6) ^ r(e,11) ^ r(e,25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[j] + w[j]) | 0;
      var S0 = r(a,2) ^ r(a,13) ^ r(a,22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0]+a)|0; H[1] = (H[1]+b)|0; H[2] = (H[2]+c)|0; H[3] = (H[3]+d)|0; H[4] = (H[4]+e)|0; H[5] = (H[5]+f)|0; H[6] = (H[6]+g)|0; H[7] = (H[7]+h)|0;
  }
  return H.map(function(x){ return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
};

/* ---------- PIN ---------- */
TN.pin = {
  unlocked:false,                       /* private notes are open until the app goes to the background */
  has: function(){ return !!(TN.settings.pin && TN.settings.pin.hash); },
  set: function(pin, q, a){
    var salt = TN.uid() + TN.uid();
    TN.settings.pin = {salt:salt, hash:TN.sha256(salt + ':' + pin), q:q || '', a:a ? TN.sha256(salt + ':a:' + TN.fold(a).trim()) : ''};
    return TN.saveSettings();
  },
  check: function(pin){ var p = TN.settings.pin; return !!p && TN.sha256(p.salt + ':' + pin) === p.hash; },
  checkAnswer: function(a){ var p = TN.settings.pin; return !!p && !!p.a && TN.sha256(p.salt + ':a:' + TN.fold(a).trim()) === p.a; },
  clear: function(){ TN.settings.pin = null; TN.settings.appLock = false; return TN.saveSettings(); }
};

/* ---------- native bridge (async results come back through TN.native._cb) ---------- */
var pending = {}, seq = 0;
function wait(){ var id = 'r' + (++seq); var p = new Promise(function(res){ pending[id] = res; }); return {id:id, p:p}; }
function dl(name, text, mime){ try{ var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type:mime || 'text/plain'})); a.download = name; a.click(); }catch(e){} }
TN.native = {
  on: !!A, log: [],
  _cb: function(id, ok, data){ var f = pending[id]; if(f){ delete pending[id]; f({ok:!!ok, data:data}); } },
  toast: function(m){ if(A) A.toast(m); },
  exit: function(){ if(A) A.exit(); },
  isNight: function(){ try{ if(A) return !!A.isNight(); }catch(e){} return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); },
  bars: function(color, light){ try{ if(A) A.setBars(color, !!light); }catch(e){} },
  keepOn: function(on){ try{ if(A) A.keepOn(!!on); }catch(e){} },
  copy: function(text){
    TN.native.log.push(['copy', text]);
    try{ if(A){ A.copyText(text); return true; } }catch(e){}
    try{ var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); return true; }catch(e2){ return false; }
  },
  shareText: function(subject, text){ TN.native.log.push(['shareText', subject, text]); try{ if(A) A.shareText(subject || '', text || ''); }catch(e){} },
  saveText: function(name, mime, text){
    TN.native.log.push(['saveText', name, text]);
    if(!A){ dl(name, text, mime); return Promise.resolve({ok:true}); }
    var w = wait(); A.saveText(w.id, name, mime, text); return w.p;
  },
  pickText: function(){
    if(!A) return Promise.resolve({ok:false});
    var w = wait(); A.pickText(w.id);
    return w.p.then(function(r){ if(r.ok){ r.text = A.takePicked(); r.name = r.data || ''; } return r; });
  },
  makePdf: function(name, wMils, hMils){
    TN.native.log.push(['makePdf', name]);
    if(!A) return Promise.resolve({ok:false, data:'browser'});
    var w = wait(); A.makePdf(w.id, name, wMils, hMils); return w.p;
  },
  savePdf: function(){ if(!A) return Promise.resolve({ok:false}); var w = wait(); A.savePdf(w.id); return w.p; },
  sharePdf: function(){ if(A) A.sharePdf(); },
  makeImages: function(width){ if(!A) return Promise.resolve({ok:false}); var w = wait(); A.makeImages(w.id, width); return w.p; },
  saveImage: function(i){ if(!A) return Promise.resolve({ok:false}); var w = wait(); A.saveImage(w.id, i); return w.p; },
  shareImages: function(){ if(A) A.shareImages(); },
  printDialog: function(name, wMils, hMils){ if(A) A.printDialog(name, wMils, hMils); else window.print(); },
  takeShared: function(){ try{ if(A) return A.takeShared() || ''; }catch(e){} return ''; }
};
})();
