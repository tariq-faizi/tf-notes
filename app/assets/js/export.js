/* TF Notes — sharing and exporting one note: text, .txt file, PDF, picture. */
(function(){
var TN = window.TN, t = TN.t, h = TN.h, ui = TN.ui;
function fileName(n){ var s = (n.title || TN.toText(n.html).split('\n')[0] || t('یادښت','Note')).replace(/[\\\/:*?"<>|\n\r\t]/g, ' ').trim().slice(0, 50).trim(); return s || 'TF Notes'; }
function plain(n){ var body = TN.toText(n.html); return (n.title ? n.title + '\n\n' : '') + body; }
var busy = false;

/* lay the note out for printing: same font, colours and sizes as on the writing page */
function fillPrint(n){
  var root = document.getElementById('printroot'); root.innerHTML = '';
  var p = TN.applyPage(root, n.style), d = n.dir || (TN.settings.lang === 'en' ? 'ltr' : 'rtl');
  document.documentElement.style.setProperty('--pbg', p.base); root.style.setProperty('--ptext', p.text);
  var body = h('div', {cls:'nbody', dir:d}); body.innerHTML = n.html; TN.clean(body); TN.fillImages(body);
  var cell = h('td', {}, [n.title ? h('div', {cls:'ptitle', dir:d, css:'font-family:' + p.font, text:n.title}) : null,
    h('div', {cls:'pmeta', dir:d, text:TN.fmtDate(n.updated, true)}), body]);
  /* the empty header and footer rows repeat on every page and give each page its top and bottom margin */
  root.appendChild(h('table', {cls:'ptable'}, [h('thead', {}, h('tr', {}, h('td', {cls:'pgap'}))), h('tbody', {}, h('tr', {}, cell)), h('tfoot', {}, h('tr', {}, h('td', {cls:'pgap'})))]));
  return root;
}
function clearPrint(){ var r = document.getElementById('printroot'); if(r) r.innerHTML = ''; document.documentElement.style.removeProperty('--pbg'); }
function waitImages(root){
  var ims = Array.prototype.slice.call(root.querySelectorAll('img'));
  return Promise.all(ims.map(function(i){ return i.complete ? 1 : new Promise(function(r){ i.onload = i.onerror = r; setTimeout(r, 3000); }); }))
    .then(function(){ return (document.fonts && document.fonts.ready) ? document.fonts.ready : 1; })
    .then(function(){ return new Promise(function(r){ setTimeout(r, 120); }); });
}
function makePdf(n){
  if(busy) return Promise.resolve({ok:false, data:'busy'});
  busy = true; ui.toast(t('PDF جوړېږي…','Making the PDF…'));
  var root = fillPrint(n);
  return waitImages(root).then(function(){ return TN.native.makePdf(fileName(n), 8268, 11693); })
    .then(function(r){ busy = false; clearPrint(); return r; }, function(){ busy = false; clearPrint(); return {ok:false}; });
}

TN.exp = {
  fileName: fileName, plain: plain, fillPrint: fillPrint, clearPrint: clearPrint,
  share: function(n){ var s = plain(n); if(!s.trim()){ ui.toast(t('یادښت تش دی','The note is empty')); return; } TN.native.shareText(n.title || 'TF Notes', s); if(!TN.native.on) ui.toast(t('شریکول یوازې په تلیفون کې','Sharing works on the phone')); },
  copy: function(n){ var s = plain(n); if(!s.trim()){ ui.toast(t('یادښت تش دی','The note is empty')); return; } ui.toast(TN.native.copy(s) ? t('متن کاپي شو','Text copied') : t('کاپي نه شو','Could not copy')); },
  txt: function(n){ TN.native.saveText(fileName(n) + '.txt', 'text/plain', plain(n)).then(function(r){ if(r.ok && TN.native.on) ui.toast(t('فایل ثبت شو','File saved')); }); },
  pdf: function(n){
    if(!TN.native.on){ fillPrint(n); waitImages(document.getElementById('printroot')).then(function(){ window.print(); setTimeout(clearPrint, 500); }); return; }
    makePdf(n).then(function(r){
      if(!r.ok){
        if(r.data === 'busy') return;
        /* some phones refuse the direct way: open the phone's own print window instead, where "Save as PDF" is offered */
        fillPrint(n); waitImages(document.getElementById('printroot')).then(function(){ TN.native.printDialog(fileName(n), 8268, 11693); setTimeout(clearPrint, 60000); });
        return;
      }
      ui.menu(t('PDF چمتو دی','The PDF is ready'), [
        {ic:'imp', text:t('په تلیفون کې ثبتول','Save to the phone'), sub:t('ځای یې تاسو غوره کوئ','You choose where it goes'), fn:function(){ TN.native.savePdf().then(function(x){ if(x.ok) ui.toast(t('PDF ثبت شو','PDF saved')); }); }},
        {ic:'share', text:t('شریکول','Share'), sub:t('واټس‌اپ، ایمیل او نور','WhatsApp, email and others'), fn:function(){ TN.native.sharePdf(); }}
      ], {half:true});
    });
  },
  image: function(n){
    if(!TN.native.on){ ui.toast(t('دا یوازې په تلیفون کې کار کوي','This works on the phone only')); return; }
    makePdf(n).then(function(r){
      if(!r.ok){ if(r.data !== 'busy') ui.toast(t('انځور جوړ نه شو','Could not make the picture')); return; }
      TN.native.makeImages(1440).then(function(m){
        if(!m.ok){ ui.toast(t('انځور جوړ نه شو','Could not make the picture')); return; }
        var count = parseInt(m.data, 10) || 1;
        ui.menu(count > 1 ? t(count + ' انځورونه چمتو دي', count + ' pictures are ready') : t('انځور چمتو دی','The picture is ready'), [
          {ic:'share', text:t('شریکول','Share'), fn:function(){ TN.native.shareImages(); }},
          {ic:'imp', text:t('په تلیفون کې ثبتول','Save to the phone'), sub:count > 1 ? t('لومړی مخ','First page') : '', fn:function(){ TN.native.saveImage(0).then(function(x){ if(x.ok) ui.toast(t('انځور ثبت شو','Picture saved')); }); }}
        ], {half:true});
      });
    });
  }
};
})();
