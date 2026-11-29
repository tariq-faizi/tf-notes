/* TF Notes — UI helpers: elements, icons, colours, themes, sheets, dialogs, colour picker. */
(function(){
var TN = window.TN, t = TN.t;

/* ---------- elements ---------- */
function h(tag, attrs, kids){
  var e = document.createElement(tag), k;
  if(attrs) for(k in attrs){
    var v = attrs[k];
    if(v == null || v === false) continue;
    if(k === 'cls') e.className = v;
    else if(k === 'text') e.textContent = v;
    else if(k === 'html') e.innerHTML = v;
    else if(k === 'css') e.style.cssText = v;
    else if(k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  if(kids != null) (Array.isArray(kids) ? kids : [kids]).forEach(function(c){ if(c == null || c === false) return; e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); });
  return e;
}
TN.h = h;

/* ---------- icons (drawn here, no emoji) ---------- */
var IC = {
  back:'<path d="M15 5l-7 7l7 7"/>', plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<path d="M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0zM15.5 15.5L20 20"/>',
  more:'<circle class="f" cx="12" cy="5" r="1.8"/><circle class="f" cx="12" cy="12" r="1.8"/><circle class="f" cx="12" cy="19" r="1.8"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  pin:'<path d="M9 4h6l-1 6l3 3v2H7v-2l3-3zM12 15v5"/>',
  star:'<path d="M12 3.5l2.6 5.4l5.9.8l-4.3 4.1l1 5.9L12 16.9l-5.2 2.8l1-5.9l-4.3-4.1l5.9-.8z"/>',
  archive:'<path d="M4 5h16v4H4zM5.5 9v10h13V9M10 13h4"/>',
  lock:'<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  unlock:'<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.6-1.6"/>',
  trash:'<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 10.5v6M13.5 10.5v6"/>',
  palette:'<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.8c0-1.3-1-1.6-1-2.7c0-1 .8-1.5 1.8-1.5H17a3.5 3.5 0 0 0 3.5-3.5c0-4.1-3.8-7.5-8.5-7.5z"/><circle class="f" cx="8" cy="11" r="1.2"/><circle class="f" cx="10.5" cy="7.5" r="1.2"/><circle class="f" cx="15" cy="8" r="1.2"/>',
  image:'<path d="M4 5h16v14H4zM4 16l4.5-4.5l3.5 3.5l3-3l5 5"/><circle class="f" cx="9" cy="9.3" r="1.4"/>',
  pen:'<path d="M4 20l1-4.5L16.5 4L20 7.5L8.5 19zM14 6.5l3.5 3.5"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  bullets:'<path d="M9 7h11M9 12h11M9 17h11"/><circle class="f" cx="5" cy="7" r="1.3"/><circle class="f" cx="5" cy="12" r="1.3"/><circle class="f" cx="5" cy="17" r="1.3"/>',
  numbers:'<path d="M10 7h10M10 12h10M10 17h10M4.5 5.6l1.3-.8v4.4M4.2 14.3c.3-.9 2.3-.9 2.3.2c0 .9-2.3 1.8-2.3 2.9h2.5"/>',
  checklist:'<path d="M4 5h5v5H4zM4 14h5v5H4zM12.5 7.5H20M12.5 16.5H20M5.1 16.4l1.1 1.1l1.8-2.2"/>',
  alignL:'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', alignC:'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', alignR:'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  undo:'<path d="M9 7l-4.5 4.5L9 16M4.5 11.5H14a4.5 4.5 0 0 1 0 9h-3"/>', redo:'<path d="M15 7l4.5 4.5L15 16M19.5 11.5H10a4.5 4.5 0 0 0 0 9h3"/>',
  share:'<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
  doc:'<path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M9.5 13h6M9.5 16.5h6"/>',
  folder:'<path d="M3.5 6.5h6l2 2.5h9V19h-17z"/>', tag:'<path d="M4 4h7.5l8.5 8.5l-7.5 7.5L4 11.5z"/><circle class="f" cx="8" cy="8" r="1.3"/>',
  grid:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', list:'<path d="M4 5h16v5H4zM4 14h16v5H4z"/>', compact:'<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
  eye:'<path d="M2.5 12s3.5-6.5 9.5-6.5s9.5 6.5 9.5 6.5s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  copy:'<path d="M8.5 8.5h11v11h-11zM5 15.5h-.5v-11h11V5"/>', close:'<path d="M6 6l12 12M18 6L6 18"/>',
  gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  sort:'<path d="M7 5v14M7 19l-3-3M7 19l3-3M17 19V5M17 5l-3 3M17 5l3 3"/>',
  marker:'<path d="M5 20h14M8 15.5l1-4l7-7l3 3l-7 7z"/>', tcolor:'<path d="M6.5 15.5L12 4l5.5 11.5M8.5 11.5h7"/><path d="M4 20h16" stroke-width="3"/>',
  dir:'<path d="M10 4h8M14 4v11M10 4a4 4 0 0 0 0 8v3M5 19.5h14M5 19.5l3-2.5M5 19.5l3 2.5"/>',
  cal:'<path d="M4.5 6h15v14h-15zM4.5 10h15M8.5 3.5v4M15.5 3.5v4"/>', info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v6"/><circle class="f" cx="12" cy="7.6" r="1.2"/>',
  eraser:'<path d="M4 16l9-10l7 6l-7 8H8zM9.5 10l7 6"/>', hr:'<path d="M4 12h16"/>',
  tpl:'<path d="M4 4h16v6H4zM4 13h7v7H4zM14 14h6M14 18h6"/>', imp:'<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  person:'<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6"/>',
  select:'<path d="M4 4h16v16H4zM8 12l3 3l5-6"/>', moon:'<path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.500 9.5z"/>',
  note:'<path d="M6 3.5h12v17H6zM9 8h6M9 12h6M9 16h3"/>', dup:'<path d="M8 8h12v12H8zM4 16V4h12"/>', brush:'<path d="M14 4l6 6l-8 8l-6-6zM6 12l-2.500 8l8-2.500"/>',
  key:'<circle cx="8" cy="12" r="3.5"/><path d="M11.500 12H20M17 12v3M14.500 12v2"/>', text:'<path d="M5 6V4.5h14V6M12 4.5v15M9 19.500h6"/>'
};
TN.icon = function(name, flip){ return '<svg class="ic' + (flip ? ' flip' : '') + '" viewBox="0 0 24 24">' + (IC[name] || '') + '</svg>'; };
function ib(name, title, fn, cls){ var b = h('button', {cls:'ib' + (cls ? ' ' + cls : ''), 'aria-label':title, html:TN.icon(name, name === 'back'), type:'button'}); if(fn) b.addEventListener('click', fn); return b; }
TN.ib = ib;

/* ---------- colours ---------- */
var C = TN.color = {
  rgb: function(hex){ hex = String(hex || '').replace('#', ''); if(hex.length === 3) hex = hex.replace(/(.)/g, '$1$1'); var n = parseInt(hex, 16); if(hex.length !== 6 || isNaN(n)) return [128,128,128]; return [n >> 16, (n >> 8) & 255, n & 255]; },
  hex: function(r){ return '#' + r.map(function(x){ x = Math.max(0, Math.min(255, Math.round(x))); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); },
  mix: function(a, b, k){ var x = C.rgb(a), y = C.rgb(b); return C.hex([x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k]); },
  lum: function(hex){ var c = C.rgb(hex).map(function(v){ v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; },
  dark: function(hex){ return C.lum(hex) < .4; },
  on: function(hex){ return C.lum(hex) > .5 ? '#16202a' : '#ffffff'; },
  rgba: function(hex, a){ var c = C.rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; },
  hsl: function(hh, s, l){ s /= 100; l /= 100; var a = s * Math.min(l, 1 - l), f = function(n){ var k = (n + hh / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return C.hex([f(0), f(8), f(4)]); },
  toHsl: function(hex){ var c = C.rgb(hex), r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = 0, hh = 0;
    if(d){ s = d / (1 - Math.abs(2 * l - 1)); hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh = (hh * 60 + 360) % 360; }
    return [Math.round(hh), Math.round(s * 100), Math.round(l * 100)]; },
  valid: function(s){ return /^#[0-9a-fA-F]{6}$/.test(String(s || '')); }
};

/* ---------- catalogues ---------- */
TN.THEMES = [
  {id:'teal', n:['شین‌زرغون','Teal'], a:'#0d9488', b:'#2dd4bf'}, {id:'rose', n:['ګلابي','Rose'], a:'#e11d74', b:'#fb7185'},
  {id:'indigo', n:['نیلي','Indigo'], a:'#4f46e5', b:'#818cf8'}, {id:'emerald', n:['زمرد','Emerald'], a:'#059669', b:'#34d399'},
  {id:'amber', n:['کهربا','Amber'], a:'#d97706', b:'#fbbf24'}, {id:'violet', n:['بنفش','Violet'], a:'#7c3aed', b:'#c084fc'},
  {id:'ocean', n:['سمندر','Ocean'], a:'#0369a1', b:'#38bdf8'}, {id:'coral', n:['مرجان','Coral'], a:'#ea580c', b:'#fb923c'},
  {id:'crimson', n:['سور','Crimson'], a:'#be123c', b:'#f43f5e'}, {id:'slate', n:['سلېټ','Slate'], a:'#334155', b:'#64748b'},
  {id:'navy', n:['نیوي او زرین','Navy & gold'], a:'#1e3a5f', b:'#c9a24b'}, {id:'forest', n:['ځنګل','Forest'], a:'#166534', b:'#65a30d'},
  {id:'plum', n:['الوچه','Plum'], a:'#86198f', b:'#e879f9'}, {id:'cocoa', n:['قهوه‌یي','Cocoa'], a:'#7c2d12', b:'#d6a36c'},
  {id:'sunset', n:['لمر لوېده','Sunset'], a:'#2563eb', b:'#ec4899'}, {id:'ink', n:['تور','Ink'], a:'#111827', b:'#4b5563'}
];
TN.NOTE_COLORS = ['', '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#78716c'];
TN.BGS = [
  {id:'white', c:'#ffffff'}, {id:'cream', c:'#fff8e7'}, {id:'paper', c:'#f4ecd8'}, {id:'mint', c:'#e6f7ee'}, {id:'sky', c:'#e6f2fd'},
  {id:'lav', c:'#efe9fb'}, {id:'rose', c:'#fde8ee'}, {id:'peach', c:'#ffe9dc'}, {id:'lemon', c:'#fff9c4'}, {id:'grey', c:'#eceff1'},
  {id:'night', c:'#12161c'}, {id:'navy', c:'#0e1b33'}, {id:'forest', c:'#0f241b'}, {id:'plum', c:'#24122b'}, {id:'coffee', c:'#2a1c14'}, {id:'black', c:'#000000'},
  {id:'g-sunrise', c:'#fff1eb', g:'linear-gradient(160deg,#fff1eb,#fbc8b4)'}, {id:'g-ocean', c:'#e0f7fa', g:'linear-gradient(160deg,#e0f7fa,#b3d4fc)'},
  {id:'g-meadow', c:'#f0fff4', g:'linear-gradient(160deg,#f0fff4,#c6f0d2)'}, {id:'g-lilac', c:'#f5f0ff', g:'linear-gradient(160deg,#f5f0ff,#d9c8ff)'},
  {id:'g-blush', c:'#fff0f5', g:'linear-gradient(160deg,#fff0f5,#ffc8dd)'}, {id:'g-gold', c:'#fffbea', g:'linear-gradient(160deg,#fffbea,#f6dd9b)'},
  {id:'g-dusk', c:'#1f1c2c', g:'linear-gradient(160deg,#1f1c2c,#3d3466)'}, {id:'g-sea', c:'#0f2027', g:'linear-gradient(160deg,#0f2027,#2c5364)'},
  {id:'g-aurora', c:'#0b3d3a', g:'linear-gradient(160deg,#0b3d3a,#1b2a49)'}, {id:'g-ember', c:'#2b1410', g:'linear-gradient(160deg,#2b1410,#6b2a1f)'}
];
TN.PAPERS = [
  {id:'plain', n:['ساده','Plain']}, {id:'lined', n:['کرښې','Lined']}, {id:'legal', n:['کتابچه','Notebook']}, {id:'grid', n:['څلورګوټي','Grid']},
  {id:'dots', n:['ټکي','Dots']}, {id:'cross', n:['جمع نښې','Crosses']}, {id:'waves', n:['څپې','Waves']}, {id:'diamond', n:['الماس','Diamonds']}, {id:'stars', n:['ستوري','Stars']}
];
TN.FONTS = [
  {id:'vazir', n:'وزیر', f:'"TN Vazir","TN DMSans",sans-serif'}, {id:'estedad', n:'استعداد', f:'"TN Estedad","TN DMSans",sans-serif'},
  {id:'naskh', n:'نسخ', f:'"TN Naskh","TN Lora",serif'}, {id:'amiri', n:'امیري', k:1.12, f:'"TN Amiri","TN Lora",serif'},
  {id:'scheh', n:'شهرزاد', k:1.18, f:'"TN Scheh","TN Lora",serif'}, {id:'lateef', n:'لطیف', k:1.4, f:'"TN Lateef","TN Lora",serif'},
  {id:'kufi', n:'کوفي', f:'"TN Kufi","TN DMSans",sans-serif'}, {id:'lora', n:'Lora', f:'"TN Lora","TN Naskh",serif'},
  {id:'dmsans', n:'DM Sans', f:'"TN DMSans","TN Vazir",sans-serif'}
];
TN.fontCss = function(id){ var f = TN.FONTS.filter(function(x){ return x.id === id; })[0] || TN.FONTS[0]; return f.f; };
TN.bgOf = function(id){ return TN.BGS.filter(function(x){ return x.id === id; })[0] || null; };
/* ready-made page designs */
TN.PRESETS = [
  {n:['کلاسیک','Classic'], s:{bg:'white', paper:'lined', font:'naskh', size:18, color:'', lh:1.9}},
  {n:['زوړ کاغذ','Old paper'], s:{bg:'paper', paper:'plain', font:'amiri', size:19, color:'#4a3421', lh:1.9}},
  {n:['کتابچه','Notebook'], s:{bg:'cream', paper:'legal', font:'vazir', size:17, color:'#1f2a44', lh:2}},
  {n:['شپه','Night'], s:{bg:'night', paper:'plain', font:'vazir', size:17, color:'#e6edf3', lh:1.9}},
  {n:['ستوري','Starry'], s:{bg:'g-dusk', paper:'stars', font:'estedad', size:17, color:'#f1ecff', lh:1.9}},
  {n:['سمندر','Ocean'], s:{bg:'g-ocean', paper:'waves', font:'vazir', size:17, color:'#0f2b46', lh:1.9}},
  {n:['ګلابي','Blush'], s:{bg:'g-blush', paper:'dots', font:'estedad', size:17, color:'#5b1a36', lh:1.9}},
  {n:['انجنیر','Engineer'], s:{bg:'sky', paper:'grid', font:'dmsans', size:16, color:'#12324f', lh:1.8}},
  {n:['زرین','Golden'], s:{bg:'g-gold', paper:'diamond', font:'scheh', size:20, color:'#4d3800', lh:1.9}},
  {n:['شنه','Meadow'], s:{bg:'g-meadow', paper:'lined', font:'naskh', size:18, color:'#123524', lh:1.9}},
  {n:['تور تخته','Blackboard'], s:{bg:'forest', paper:'grid', font:'kufi', size:15, color:'#e8f5e9', lh:2}},
  {n:['اور','Ember'], s:{bg:'g-ember', paper:'plain', font:'amiri', size:19, color:'#ffe9d6', lh:1.9}}
];

/* ---------- note page style → CSS variables on an element ---------- */
function svgUrl(svg){ return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; }
TN.pageStyle = function(st, appBg, appText){
  var bgd = TN.bgOf(st.bg), base = bgd ? bgd.c : (C.valid(st.bg) ? st.bg : appBg), bg = bgd && bgd.g ? bgd.g : base;
  var text = C.valid(st.color) ? st.color : (bgd || C.valid(st.bg) ? (C.dark(base) ? '#eceff4' : '#1d2530') : appText);
  var fk = (TN.FONTS.filter(function(x){ return x.id === st.font; })[0] || {}).k || 1;   /* some fonts draw small: level them */
  var size = Math.round(Math.max(11, Math.min(40, +st.size || 17)) * fk), lh = Math.round(size * Math.max(1.2, Math.min(3, +st.lh || 1.9)));
  var lc = C.rgba(text, .2), lc2 = C.rgba(text, .3), paper = 'none', psize = 'auto', ppos = '0 0';
  var enc = function(c){ return c; };
  if(st.paper === 'lined'){ paper = 'linear-gradient(to bottom,transparent ' + (lh - 1) + 'px,' + lc + ' ' + (lh - 1) + 'px)'; psize = '100% ' + lh + 'px'; }
  else if(st.paper === 'legal'){ paper = 'linear-gradient(to bottom,transparent ' + (lh - 1) + 'px,' + lc + ' ' + (lh - 1) + 'px),linear-gradient(to var(--edge,left),transparent 11px,rgba(239,68,68,.55) 11px,rgba(239,68,68,.55) 13px,transparent 13px)'; psize = '100% ' + lh + 'px,100% 100%'; }
  else if(st.paper === 'grid'){ paper = 'linear-gradient(to bottom,transparent ' + (lh - 1) + 'px,' + lc + ' ' + (lh - 1) + 'px),linear-gradient(to right,transparent ' + (lh - 1) + 'px,' + lc + ' ' + (lh - 1) + 'px)'; psize = lh + 'px ' + lh + 'px'; }
  else if(st.paper === 'dots'){ paper = 'radial-gradient(circle at ' + (lh / 2) + 'px ' + (lh - 1.5) + 'px,' + lc2 + ' 1.5px,transparent 2px)'; psize = lh + 'px ' + lh + 'px'; }
  else if(st.paper === 'cross'){ paper = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="' + lh + '" height="' + lh + '"><path d="M' + (lh / 2 - 4) + ' ' + (lh - 5) + 'h8M' + (lh / 2) + ' ' + (lh - 9) + 'v8" stroke="' + enc(lc2) + '" stroke-width="1.2" fill="none"/></svg>'); psize = lh + 'px ' + lh + 'px'; }
  else if(st.paper === 'waves'){ var w = lh * 2; paper = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + lh + '"><path d="M0 ' + (lh - 4) + 'q' + (w / 4) + ' -6 ' + (w / 2) + ' 0t' + (w / 2) + ' 0" stroke="' + enc(lc) + '" stroke-width="1.3" fill="none"/></svg>'); psize = w + 'px ' + lh + 'px'; }
  else if(st.paper === 'diamond'){ var d2 = lh * 2; paper = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="' + d2 + '" height="' + d2 + '"><path d="M' + lh + ' 2L' + (d2 - 2) + ' ' + lh + 'L' + lh + ' ' + (d2 - 2) + 'L2 ' + lh + 'z" stroke="' + enc(C.rgba(text, .1)) + '" stroke-width="1.2" fill="none"/></svg>'); psize = d2 + 'px ' + d2 + 'px'; }
  else if(st.paper === 'stars'){ var s3 = lh * 3, star = function(x, y, r, o){ return '<path d="M' + x + ' ' + (y - r) + 'l' + (r * .3) + ' ' + (r * .7) + 'l' + (r * .7) + ' ' + (r * .3) + 'l-' + (r * .7) + ' ' + (r * .3) + 'l-' + (r * .3) + ' ' + (r * .7) + 'l-' + (r * .3) + ' -' + (r * .7) + 'l-' + (r * .7) + ' -' + (r * .3) + 'l' + (r * .7) + ' -' + (r * .3) + 'z" fill="' + enc(C.rgba(text, o)) + '"/>'; };
    paper = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="' + s3 + '" height="' + s3 + '">' + star(s3 * .2, s3 * .25, 5, .22) + star(s3 * .7, s3 * .15, 3, .16) + star(s3 * .5, s3 * .6, 4, .18) + star(s3 * .12, s3 * .8, 3, .14) + star(s3 * .85, s3 * .82, 5, .2) + '</svg>'); psize = s3 + 'px ' + s3 + 'px'; }
  return {bg:bg, base:base, text:text, size:size, lh:lh, paper:paper, psize:psize, font:TN.fontCss(st.font), dark:C.dark(base)};
};
TN.applyPage = function(el, st){
  var cs = getComputedStyle(document.documentElement), p = TN.pageStyle(st, cs.getPropertyValue('--surface').trim() || '#ffffff', cs.getPropertyValue('--text').trim() || '#1d2530');
  el.style.setProperty('--nbg', p.bg); el.style.setProperty('--ntext', p.text); el.style.setProperty('--nfont', p.font);
  el.style.setProperty('--nsize', p.size + 'px'); el.style.setProperty('--nlh', p.lh + 'px');
  el.style.setProperty('--npaper', p.paper); el.style.setProperty('--npsize', p.psize);
  return p;
};

/* ---------- app theme ---------- */
TN.isDark = function(){ var m = TN.settings.mode; return m === 'dark' || (m === 'auto' && TN.native.isNight()); };
TN.applyTheme = function(){
  var s = TN.settings, th = TN.THEMES.filter(function(x){ return x.id === s.theme; })[0] || TN.THEMES[0];
  var acc = C.valid(s.accent) ? s.accent : th.a, acc2 = C.valid(s.accent) ? C.mix(s.accent, '#ffffff', .35) : th.b, dark = TN.isDark();
  var r = document.documentElement, set = function(k, v){ r.style.setProperty(k, v); };
  var bg, surface, surface2, text, muted, line, line2, accUse = acc;
  if(dark){
    bg = s.amoled ? '#000000' : C.mix('#0f1317', acc, .06); surface = s.amoled ? '#101214' : C.mix('#1a2027', acc, .06); surface2 = s.amoled ? '#1b1e22' : C.mix('#252c35', acc, .06);
    text = '#e8edf2'; muted = '#96a0ab'; line = 'rgba(255,255,255,.09)'; line2 = 'rgba(255,255,255,.18)';
    if(C.lum(acc) < .18) accUse = C.mix(acc, '#ffffff', .45);       /* a very dark accent must stay visible on dark */
  }else{
    bg = C.mix('#f5f6f8', acc, .05); surface = '#ffffff'; surface2 = C.mix('#eef0f3', acc, .06);
    text = '#1b2430'; muted = '#6b7480'; line = 'rgba(0,0,0,.08)'; line2 = 'rgba(0,0,0,.16)';
    if(C.lum(acc) > .6) accUse = C.mix(acc, '#000000', .35);
  }
  var head = s.header === 'grad' ? 'linear-gradient(120deg,' + acc + ',' + acc2 + ')' : s.header === 'solid' ? acc : surface;
  var onhead = s.header === 'plain' ? text : C.on(s.header === 'grad' ? C.mix(acc, acc2, .5) : acc);
  set('--bg', bg); set('--surface', surface); set('--surface2', surface2); set('--text', text); set('--muted', muted); set('--line', line); set('--line2', line2);
  set('--acc', accUse); set('--onacc', C.on(accUse)); set('--head', head); set('--onhead', onhead);
  set('--radius', (+s.radius || 0) + 'px'); set('--uifont', TN.fontCss(s.uiFont)); set('--scale', String(+s.uiScale || 1)); set('--lines', String(+s.lines || 4));
  r.setAttribute('dir', s.lang === 'en' ? 'ltr' : 'rtl'); r.setAttribute('lang', s.lang === 'en' ? 'en' : 'ps');
  r.style.setProperty('--edge', s.lang === 'en' ? 'right' : 'left');
  TN.barColor();
};
/* status bar follows what is on screen */
TN.barColor = function(c){
  var s = TN.settings, th = TN.THEMES.filter(function(x){ return x.id === s.theme; })[0] || TN.THEMES[0];
  var cs = getComputedStyle(document.documentElement);
  var col = c || (s.header === 'plain' ? cs.getPropertyValue('--surface').trim() : (C.valid(s.accent) ? s.accent : th.a));
  TN.native.bars(col, !C.dark(col));
};

/* ---------- layer: sheets, dialogs ---------- */
var layer, stack = [];
function L(){ return layer || (layer = document.getElementById('layer')); }
TN.ui = {
  stack: stack,
  toast: function(m){ var e = document.getElementById('toast'); e.textContent = m; e.className = 'show'; clearTimeout(e._t); e._t = setTimeout(function(){ e.className = ''; }, 2200); },
  /* returns true when something was closed */
  back: function(){ if(!stack.length) return false; var top = stack[stack.length - 1]; if(top.locked) return true; top.close(); return true; },
  open: function(node, opt){
    opt = opt || {};
    var ov = h('div', {cls:'ov' + (opt.cls ? ' ' + opt.cls : '')}, node), ent = {locked:!!opt.locked, el:ov};
    ent.close = function(v){
      var i = stack.indexOf(ent); if(i < 0) return; stack.splice(i, 1);
      if(ov.parentNode) ov.parentNode.removeChild(ov);
      if(opt.onClose) opt.onClose(v);
    };
    if(!opt.locked && !opt.noTap) ov.addEventListener('click', function(e){ if(e.target === ov) ent.close(); });
    L().appendChild(ov); stack.push(ent);
    return ent;
  },
  /* bottom sheet; build(body, close) fills it */
  sheet: function(title, build, opt){
    opt = opt || {};
    var body = h('div', {cls:'sb'}), ent;
    var head = h('div', {cls:'sh'}, [opt.full ? ib('back', t('شاته','Back'), function(){ ent.close(); }) : null, h('b', {text:title}), opt.full ? null : ib('close', t('بندول','Close'), function(){ ent.close(); })]);
    var sh = h('div', {cls:'sheet' + (opt.half ? ' half' : '')}, [head, body]);
    ent = TN.ui.open(sh, {cls:(opt.full ? 'full' : '') + (opt.clear ? ' clear' : ''), onClose:opt.onClose});
    ent.body = body; ent.head = head;
    build(body, function(v){ ent.close(v); }, ent);
    return ent;
  },
  dialog: function(build, opt){
    return new Promise(function(res){
      var box = h('div', {cls:'dlg'}), ent = TN.ui.open(box, {cls:'center', onClose:function(v){ res(v); }, locked:opt && opt.locked});
      build(box, function(v){ ent.close(v); });
    });
  },
  confirm: function(title, msg, okText, danger){
    return TN.ui.dialog(function(box, close){
      box.appendChild(h('h3', {text:title})); if(msg) box.appendChild(h('p', {text:msg}));
      box.appendChild(h('div', {cls:'acts'}, [h('button', {cls:'btn', text:t('نه','Cancel'), onclick:function(){ close(false); }}), h('button', {cls:'btn ' + (danger ? 'dng' : 'pri'), text:okText || t('هو','OK'), onclick:function(){ close(true); }})]));
    }).then(function(v){ return !!v; });
  },
  alert: function(title, msg){
    return TN.ui.dialog(function(box, close){
      box.appendChild(h('h3', {text:title})); if(msg) box.appendChild(h('p', {text:msg}));
      box.appendChild(h('div', {cls:'acts'}, h('button', {cls:'btn pri', text:t('سمه ده','OK'), onclick:function(){ close(true); }})));
    });
  },
  prompt: function(title, value, placeholder, msg){
    return TN.ui.dialog(function(box, close){
      var inp = h('input', {cls:'inp', type:'text', value:value || '', placeholder:placeholder || '', maxlength:'80', dir:'auto'});
      var ok = function(){ close(inp.value.trim()); };
      inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); ok(); } });
      box.appendChild(h('h3', {text:title})); if(msg) box.appendChild(h('p', {text:msg})); box.appendChild(inp);
      box.appendChild(h('div', {cls:'acts'}, [h('button', {cls:'btn', text:t('نه','Cancel'), onclick:function(){ close(null); }}), h('button', {cls:'btn pri', text:t('سمه ده','OK'), onclick:ok})]));
      setTimeout(function(){ try{ inp.focus(); inp.select(); }catch(e){} }, 60);
    }).then(function(v){ return typeof v === 'string' ? v : null; });
  },
  /* list of actions: [{ic, text, sub, fn, danger, val}] */
  menu: function(title, items, opt){
    return TN.ui.sheet(title, function(body, close){
      items.forEach(function(it){
        if(!it) return;
        if(it.label){ body.appendChild(h('div', {cls:'lbl', text:it.label})); return; }
        body.appendChild(h('button', {cls:'row' + (it.danger ? ' dng' : ''), type:'button', onclick:function(){ close(); if(it.fn) setTimeout(it.fn, 30); }},
          [h('span', {html:TN.icon(it.ic || 'note')}), h('span', {cls:'g'}, [it.text, it.sub ? h('small', {text:it.sub}) : null]), it.val ? h('span', {cls:'val', text:it.val}) : null]));
      });
    }, opt);
  },
  row: function(ic, text, sub, right, fn){
    return h('button', {cls:'row', type:'button', onclick:fn}, [h('span', {html:TN.icon(ic)}), h('span', {cls:'g'}, [text, sub ? h('small', {text:sub}) : null]), right || null]);
  },
  toggle: function(ic, text, sub, get, set){
    var sw = h('span', {cls:'sw' + (get() ? ' on' : '')});
    return TN.ui.row(ic, text, sub, sw, function(){ var v = !get(); set(v); sw.className = 'sw' + (get() ? ' on' : ''); });
  },
  seg: function(opts, cur, fn){
    var box = h('div', {cls:'seg'});
    opts.forEach(function(o){ box.appendChild(h('button', {type:'button', cls:o[0] === cur ? 'on' : '', text:o[1], onclick:function(){ Array.prototype.forEach.call(box.children, function(c){ c.className = ''; }); this.className = 'on'; fn(o[0]); }})); });
    return box;
  },
  range: function(min, max, step, val, fmt, fn){
    var out = h('span', {text:fmt(val)}), r = h('input', {type:'range', min:min, max:max, step:step, value:val});
    r.addEventListener('input', function(){ out.textContent = fmt(+r.value); fn(+r.value); });
    return h('div', {cls:'rng'}, [r, out]);
  },
  /* free colour picker: hue, saturation and lightness sliders and a hex box; works in every WebView */
  pickColor: function(initial, title){
    return new Promise(function(res){
      var hsl = C.toHsl(C.valid(initial) ? initial : '#0d9488'), cur = C.hsl(hsl[0], hsl[1], hsl[2]), done = false;
      TN.ui.sheet(title || t('رنګ غوره کړئ','Pick a colour'), function(body, close){
        var pv = h('div', {cls:'cpv'}), hex = h('input', {cls:'inp', type:'text', maxlength:'7', dir:'ltr', css:'font-family:monospace;text-align:center'});
        var rh = h('input', {type:'range', min:0, max:360, value:hsl[0]}), rs = h('input', {type:'range', min:0, max:100, value:hsl[1]}), rl = h('input', {type:'range', min:0, max:100, value:hsl[2]});
        rh.style.setProperty('--trk', 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)'); rh.dir = 'ltr'; rs.dir = 'ltr'; rl.dir = 'ltr';
        function paint(fromHex){
          if(!fromHex){ cur = C.hsl(+rh.value, +rs.value, +rl.value); hex.value = cur; }
          pv.style.background = cur; pv.style.color = C.on(cur); pv.textContent = cur;
          rs.style.setProperty('--trk', 'linear-gradient(to right,' + C.hsl(+rh.value, 0, +rl.value) + ',' + C.hsl(+rh.value, 100, +rl.value) + ')');
          rl.style.setProperty('--trk', 'linear-gradient(to right,#000,' + C.hsl(+rh.value, +rs.value, 50) + ',#fff)');
        }
        [rh, rs, rl].forEach(function(r){ r.addEventListener('input', function(){ paint(false); }); });
        hex.addEventListener('input', function(){ var v = hex.value.trim(); if(v[0] !== '#') v = '#' + v; if(C.valid(v)){ cur = v.toLowerCase(); var x = C.toHsl(cur); rh.value = x[0]; rs.value = x[1]; rl.value = x[2]; paint(true); } });
        body.appendChild(pv);
        body.appendChild(h('div', {cls:'lbl', text:t('رنګ','Hue')})); body.appendChild(rh);
        body.appendChild(h('div', {cls:'lbl', text:t('ژوروالی','Saturation')})); body.appendChild(rs);
        body.appendChild(h('div', {cls:'lbl', text:t('روښانتیا','Lightness')})); body.appendChild(rl);
        body.appendChild(h('div', {cls:'lbl', text:t('کوډ','Hex code')})); body.appendChild(hex);
        if(TN.settings.recent.length){
          body.appendChild(h('div', {cls:'lbl', text:t('وروستي رنګونه','Recent colours')}));
          var rw = h('div', {cls:'sws'});
          TN.settings.recent.forEach(function(c){ rw.appendChild(h('button', {cls:'swt', type:'button', css:'background:' + c, 'aria-label':c, onclick:function(){ hex.value = c; hex.dispatchEvent(new Event('input')); }})); });
          body.appendChild(rw);
        }
        body.appendChild(h('button', {cls:'btn pri blk', type:'button', text:t('همدا رنګ','Use this colour'), onclick:function(){
          done = true;
          var rc = TN.settings.recent.filter(function(c){ return c !== cur; }); rc.unshift(cur); TN.settings.recent = rc.slice(0, 10); TN.saveSettings();
          close();
        }}));
        hex.value = cur; paint(true);
      }, {onClose:function(){ res(done ? cur : null); }});
    });
  }
};
})();
