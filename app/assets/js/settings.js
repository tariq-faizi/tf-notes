/* TF Notes — settings: look, writing defaults, privacy, language. */
(function(){
var TN = window.TN, t = TN.t, h = TN.h, ui = TN.ui, C = TN.color;
function changed(){ TN.saveSettings(); TN.applyTheme(); TN.home.render(); }
TN.settingsUi = {
  open: function(){
    ui.sheet(t('تنظیمات','Settings'), function(body, close, ent){
      function lbl(x){ body.appendChild(h('div', {cls:'lbl', text:x})); }
      function draw(){
        var s = TN.settings, keep = body.scrollTop; body.innerHTML = '';
        ent.head.querySelector('b').textContent = t('تنظیمات','Settings');
        /* language */
        lbl(t('ژبه','Language'));
        body.appendChild(ui.seg([['ps', 'پښتو'], ['en', 'English']], s.lang, function(v){ s.lang = v; TN.saveSettings(); TN.applyTheme(); TN.rebuild(); draw(); }));
        /* colours */
        lbl(t('د اپ رنګ','App colour theme'));
        var th = h('div', {cls:'tiles'});
        TN.THEMES.forEach(function(x){ th.appendChild(h('button', {cls:'tile' + (s.theme === x.id && !s.accent ? ' on' : ''), type:'button', 'data-theme':x.id, onclick:function(){ s.theme = x.id; s.accent = ''; changed(); draw(); }}, [h('span', {cls:'thm', css:'background:linear-gradient(120deg,' + x.a + ',' + x.b + ')'}), t(x.n[0], x.n[1])])); });
        body.appendChild(th);
        body.appendChild(ui.row('palette', t('خپل رنګ','My own colour'), s.accent ? s.accent : t('هر رنګ چې مو خوښ وي','Any colour you like'), s.accent ? h('span', {cls:'swt', css:'width:30px;height:30px;background:' + s.accent}) : null, function(){ ui.pickColor(s.accent || '#0d9488', t('د اپ رنګ','App colour')).then(function(c){ if(c){ s.accent = c; changed(); draw(); } }); }));
        lbl(t('رڼا / تیاره','Light / dark'));
        body.appendChild(ui.seg([['auto', t('د تلیفون په شان','Like the phone')], ['light', t('رڼا','Light')], ['dark', t('تیاره','Dark')]], s.mode, function(v){ s.mode = v; changed(); }));
        body.appendChild(ui.toggle('moon', t('بشپړه توره (AMOLED)','Pure black (AMOLED)'), t('په تیاره حالت کې تک توره شالید','A true black background in dark mode'), function(){ return s.amoled; }, function(v){ s.amoled = v; changed(); }));
        lbl(t('د سر پټۍ','Header bar'));
        body.appendChild(ui.seg([['grad', t('دوه رنګه','Gradient')], ['solid', t('یو رنګ','Solid')], ['plain', t('ساده','Plain')]], s.header, function(v){ s.header = v; changed(); }));
        /* home */
        lbl(t('د لومړي مخ بڼه','Home layout'));
        body.appendChild(ui.seg([['grid', t('جال','Grid')], ['list', t('لېست','List')], ['compact', t('لنډ','Compact')]], s.layout, function(v){ s.layout = v; changed(); }));
        lbl(t('د کارت ډول','Card style'));
        body.appendChild(ui.seg([['soft', t('سیوری','Shadow')], ['line', t('کرښه','Outline')], ['flat', t('هوار','Flat')]], s.card, function(v){ s.card = v; changed(); draw(); }));
        body.appendChild(h('div', {css:'height:6px'}));
        body.appendChild(ui.seg([['strip', t('رنګه څنډه','Colour edge')], ['fill', t('رنګه کارت','Colour fill')], ['paper', t('د پاڼې رنګ','Page colour')]], s.card, function(v){ s.card = v; changed(); draw(); }));
        lbl(t('د کارت ګوټونه','Card corners'));
        body.appendChild(ui.range(0, 28, 2, s.radius, function(v){ return String(v); }, function(v){ s.radius = v; TN.saveSettings(); TN.applyTheme(); }));
        lbl(t('په کارت کې د متن کرښې','Preview lines on a card'));
        body.appendChild(ui.range(1, 10, 1, s.lines, function(v){ return String(v); }, function(v){ s.lines = v; TN.saveSettings(); TN.applyTheme(); }));
        body.appendChild(ui.toggle('cal', t('نېټه پر کارت ښودل','Show the date on cards'), '', function(){ return s.showDate; }, function(v){ s.showDate = v; changed(); }));
        lbl(t('د اپ لیک‌بڼه','App font'));
        var ff = h('div', {cls:'tiles'});
        TN.FONTS.forEach(function(f){ ff.appendChild(h('button', {cls:'tile' + (s.uiFont === f.id ? ' on' : ''), type:'button', 'data-uifont':f.id, onclick:function(){ s.uiFont = f.id; changed(); draw(); }}, [h('span', {cls:'fpv', css:'font-family:' + f.f, text:f.id === 'lora' || f.id === 'dmsans' ? 'Abc' : 'پښتو'}), f.n])); });
        body.appendChild(ff);
        lbl(t('د اپ د لیک اندازه','App text size'));
        body.appendChild(ui.seg([[.9, t('کوچنی','Small')], [1, t('عادي','Normal')], [1.12, t('لوی','Large')], [1.25, t('ډېر لوی','Larger')]], s.uiScale, function(v){ s.uiScale = v; changed(); }));
        /* writing */
        lbl(t('لیکل','Writing'));
        var dp = TN.pageStyle(s.def, '#fff', '#222');
        body.appendChild(ui.row('brush', t('د نویو یادښتونو ډیزاین','Design of new notes'), t('فونټ، اندازه، کاغذ او رنګ — د لیکلو په پاڼه کې د برش تڼۍ → «د ټولو نویو یادښتونو لپاره»','Font, size, paper and colour — on the writing page tap the brush → “Use for all new notes”'), h('span', {cls:'swt', css:'width:30px;height:30px;background:' + dp.bg}), function(){ ui.confirm(t('لومړنی ډیزاین بېرته راشي؟','Reset to the original design?'), t('نوي یادښتونه به بېرته ساده سپینه پاڼه ولري.','New notes go back to the plain page.'), t('هو','Reset')).then(function(ok){ if(ok){ s.def = {bg:'', paper:'plain', font:'vazir', size:17, color:'', lh:1.9}; TN.saveSettings(); draw(); } }); }));
        /* privacy */
        lbl(t('پټوالی','Privacy'));
        if(TN.pin.has()){
          body.appendChild(ui.toggle('lock', t('ټول اپ په PIN بندول','Lock the whole app with the PIN'), t('هر ځل چې اپ پرانیزئ PIN غواړي','Asks for the PIN every time the app opens'), function(){ return s.appLock; }, function(v){ s.appLock = v; TN.saveSettings(); }));
          body.appendChild(ui.row('key', t('PIN بدلول','Change the PIN'), '', null, function(){ TN.lock.change(); }));
          body.appendChild(ui.row('unlock', t('PIN لرې کول','Remove the PIN'), t('پټ یادښتونه بېرته عادي کېږي','Private notes become ordinary again'), null, function(){ TN.lock.remove().then(draw); }));
        }else{
          body.appendChild(ui.row('lock', t('PIN جوړول','Set a PIN'), t('د پټو یادښتونو او د اپ د بندولو لپاره','For private notes and for locking the app'), null, function(){ TN.lock.setup().then(draw); }));
        }
        body.appendChild(h('p', {css:'color:var(--muted);font-size:.82em;margin:4px 6px', text:t('PIN یوازې په همدې اپ کې یادښتونه پټوي. یادښتونه یوازې ستاسو په تلیفون کې دي او هېڅ ځای ته نه لېږل کېږي.','The PIN hides notes inside this app. Your notes stay on your phone only and are never sent anywhere.')}));
        /* about */
        lbl(t('نور','More'));
        body.appendChild(ui.row('person', t('د جوړوونکي په اړه','About the developer'), '', null, function(){ TN.openAbout(); }));
        body.appendChild(ui.row('info', 'TF Notes', t('نسخه ','Version ') + TN.VERSION + ' — ' + TN.index.length + ' ' + t('یادښتونه','notes'), null, function(){
          ui.alert('TF Notes ' + TN.VERSION, t('آفلاین پښتو یادښت‌لیک. هر څه پخپله ثبتېږي. انټرنېټ، اعلان او اجازې نه غواړي.\n\nپام: که اپ له تلیفون څخه ړنګ (Uninstall) کړئ، یادښتونه هم ورسره ځي. نوې نسخه تل پر زړې باندې نصب کړئ.','Offline Pashto notepad. Everything saves by itself. No internet, no ads, no permissions.\n\nNote: uninstalling the app removes the notes too. Always install a new version over the old one.'));
        }));
        body.scrollTop = keep;
      }
      draw();
    }, {full:true});
  }
};
})();
