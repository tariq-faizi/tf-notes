/* TF Notes — start-up and the hooks the Android shell calls: TN.back, TN.flush, TN.background, TN.foreground. */
(function(){
var TN = window.TN, t = TN.t, ui = TN.ui, needGate = false;

TN.openAbout = function(){
  var cs = getComputedStyle(document.documentElement), g = function(k){ return cs.getPropertyValue(k).trim(); };
  var root = window.TFAbout.open({lang:TN.settings.lang, version:TN.VERSION});
  [['--tfab-bg', '--bg'], ['--tfab-surface', '--surface'], ['--tfab-text', '--text'], ['--tfab-muted', '--muted'], ['--tfab-head', '--head'], ['--tfab-onhead', '--onhead'], ['--tfab-line', '--line2'], ['--tfab-font', '--uifont']]
    .forEach(function(p){ root.style.setProperty(p[0], g(p[1])); });
};
TN.rebuild = function(){ TN.editor.reset(); TN.home.build(); };
/* the phone's Back button: close the top thing; false = leave the app */
TN.back = function(){
  if(window.TFAbout && window.TFAbout.close()) return true;
  if(ui.back()) return true;
  if(TN.editor.back()) return true;
  if(TN.home.back()) return true;
  TN.flush(); return false;
};
TN.flush = function(){ try{ return TN.editor.flush(); }catch(e){ return false; } };
/* the app left the screen: save, and close what is private */
TN.background = function(){
  TN.flush();
  if(TN.pin.has()){
    TN.pin.unlocked = false;
    var n = TN.editor.note();
    if(n && n.locked){ while(ui.stack.length && !ui.stack[ui.stack.length - 1].locked) ui.stack[ui.stack.length - 1].close(); TN.editor.close(); }
    if(TN.settings.appLock) needGate = true;
  }
};
TN.foreground = function(){
  var go = function(){ takeShared(); };
  if(needGate){ needGate = false; TN.lock.gate().then(go); } else go();
};
TN.systemTheme = function(){ TN.applyTheme(); if(TN.editor.isOpen()) TN.editor.applyLook(); TN.home.render(); };
function takeShared(){
  var s = TN.native.takeShared();
  if(s && s.trim()){ while(ui.stack.length && !ui.stack[ui.stack.length - 1].locked) ui.stack[ui.stack.length - 1].close(); TN.editor.fromText(s.slice(0, 400000)); ui.toast(t('متن په نوي یادښت کې ثبت شو','The text was saved as a new note')); }
}
function welcome(){
  if(TN.settings.seen) return;
  TN.settings.seen = true; TN.saveSettings();
  if(TN.index.length) return;
  var ps = ['# ښه راغلاست!', 'دا ستاسو لومړی یادښت دی. لاندې څو لنډې لارښوونې دي — هر یو چې وازمویئ، نښه یې کړئ:', '[] د + تڼۍ کېکاږئ او نوی یادښت ولیکئ', '[] هېڅ «ثبت» تڼۍ نشته — هر څه پخپله ثبتېږي', '[] د برش تڼۍ: د پاڼې رنګ، کاغذ، فونټ او اندازه بدل کړئ', '[] پر کارت اوږد کېکاږئ: ټومبل، پوښۍ، آرشیف، ړنګول', '[] د درې ټکو مینو: PDF، شریکول، پټول په PIN', '[] تنظیمات: د اپ رنګونه، تیاره حالت او ژبه', '', 'دا یادښت هر وخت ړنګولای شئ.'];
  var en = ['# Welcome to TF Notes', 'This is your first note. A few short tips — tick each one as you try it:', '[] Tap + and write a new note', '[] There is no Save button — everything saves by itself', '[] The brush button: change page colour, paper, font and size', '[] Long-press a card: pin, folder, archive, delete', '[] The three-dot menu: PDF, share, lock with a PIN', '[] Settings: app colours, dark mode and language', '', 'You can delete this note at any time.'];
  var n = TN.newNote({title:t('ښه راغلاست','Welcome'), html:TN.tpl.build(TN.settings.lang === 'en' ? en : ps), color:'#10b981', pinned:true});
  TN.saveNote(n);
}
TN.start = function(){
  TN.applyTheme(); welcome(); TN.home.build();
  document.addEventListener('visibilitychange', function(){ if(document.hidden) TN.flush(); });
  window.addEventListener('pagehide', function(){ TN.flush(); });
  window.addEventListener('beforeunload', function(){ TN.flush(); });
  if(window.matchMedia) try{ matchMedia('(prefers-color-scheme: dark)').addEventListener('change', TN.systemTheme); }catch(e){}
  TN.lock.gate().then(takeShared);
};
TN.start();
})();
