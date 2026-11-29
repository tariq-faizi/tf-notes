/* TF Notes — PIN lock for private notes and the optional whole-app lock.
   This is a screen lock: it keeps other people out of the notes inside the app. The notes are not encrypted. */
(function(){
var TN = window.TN, t = TN.t, h = TN.h, ui = TN.ui;
var fails = 0, waitUntil = 0, gateOpen = false;

/* a PIN pad; opt: {title, sub, cancel, forgot, check(pin) → true | false | 'again'} ; resolves true/false */
function pad(opt){
  return new Promise(function(res){
    var pin = '', ok = false, ent, msg = h('p', {text:opt.sub || ''}), dots = h('div', {cls:'pdots'}), ttl = h('h3', {text:opt.title});
    function paint(){ dots.innerHTML = ''; for(var i = 0; i < Math.max(4, pin.length); i++) dots.appendChild(h('i', {cls:i < pin.length ? 'f' : ''})); }
    function say(m, err){ msg.textContent = m; msg.className = err ? 'err' : ''; }
    function submit(){
      if(pin.length < 4){ say(t('لږ تر لږه ۴ عدده','At least 4 digits'), true); return; }
      var left = Math.ceil((waitUntil - Date.now()) / 1000);
      if(left > 0){ say(t('ډېرې غلطې هڅې. ' + left + ' ثانیې صبر وکړئ.', 'Too many wrong tries. Wait ' + left + ' s.'), true); pin = ''; paint(); return; }
      var r = opt.check(pin, function(title, sub){ ttl.textContent = title; say(sub || ''); });
      if(r === true){ ok = true; ent.close(); return; }
      pin = ''; paint();
      if(r === false){ fails++; if(fails >= 5){ waitUntil = Date.now() + 30000; fails = 0; } say(t('PIN سم نه دی','Wrong PIN'), true); }
    }
    var grid = h('div', {cls:'pad'});
    ['1','2','3','4','5','6','7','8','9','x','0','ok'].forEach(function(k){
      var b = h('button', {type:'button', 'data-k':k, cls:k === 'x' || k === 'ok' ? 'x' : '', html:k === 'x' ? TN.icon('back') : k === 'ok' ? TN.icon('check') : k, 'aria-label':k === 'x' ? t('پاکول','Delete') : k === 'ok' ? t('سمه ده','OK') : k});
      b.addEventListener('click', function(){ if(k === 'x') pin = pin.slice(0, -1); else if(k === 'ok'){ submit(); return; } else if(pin.length < 8){ pin += k; if(msg.className === 'err') say(''); } paint(); });
      grid.appendChild(b);
    });
    var box = h('div', {cls:'pinbox'}, [h('div', {cls:'lk', html:TN.icon('lock')}), ttl, msg, dots, grid]);
    var foot = h('div', {css:'display:flex;gap:10px;margin-top:18px;flex-wrap:wrap;justify-content:center'});
    if(opt.forgot) foot.appendChild(h('button', {cls:'btn', type:'button', 'data-act':'forgot', text:t('PIN مې هېر دی','I forgot the PIN'), onclick:function(){ forgot().then(function(done){ if(done){ ok = true; ent.close(); } }); }}));
    if(opt.cancel) foot.appendChild(h('button', {cls:'btn', type:'button', 'data-act':'cancel', text:t('لغوه','Cancel'), onclick:function(){ ent.close(); }}));
    box.appendChild(foot);
    paint();
    ent = ui.open(box, {cls:'full', noTap:true, locked:!opt.cancel, onClose:function(){ res(ok); }});
    ent.pin = {type:function(s){ pin = s; paint(); submit(); }};
    TN.lock.current = ent.pin;
  });
}

/* forgotten PIN: the recovery answer lets the owner choose a new PIN */
function forgot(){
  var p = TN.settings.pin;
  if(!p || !p.a){ return ui.alert(t('د بیا رغولو پوښتنه نشته','No recovery question'), t('د PIN جوړولو پر وخت د بیا رغولو پوښتنه نه وه ټاکل شوې، نو PIN بېرته نه شي راتلای.','No recovery question was set when the PIN was made, so the PIN cannot be recovered.')).then(function(){ return false; }); }
  return ui.prompt(t('د بیا رغولو پوښتنه','Recovery question'), '', t('ځواب','Answer'), p.q).then(function(a){
    if(a === null) return false;
    if(!TN.pin.checkAnswer(a)){ ui.toast(t('ځواب سم نه دی','Wrong answer')); return false; }
    return newPin(true);
  });
}

/* choose a PIN (twice), then an optional recovery question */
function newPin(keepLock){
  var first = '';
  return pad({title:t('نوی PIN وټاکئ','Choose a new PIN'), sub:t('۴ تر ۸ عدده','4 to 8 digits'), cancel:true, check:function(pin, relabel){
    if(!first){ first = pin; relabel(t('PIN بیا ولیکئ','Enter the PIN again'), t('د ډاډ لپاره','To confirm')); return 'again'; }
    if(pin !== first){ first = ''; relabel(t('نوی PIN وټاکئ','Choose a new PIN'), t('دواړه یو شان نه وو — بیا یې وټاکئ','They did not match — choose again')); return 'again'; }
    return true;
  }}).then(function(ok){
    if(!ok) return false;
    return ui.dialog(function(box, close){
      var q = h('input', {cls:'inp', type:'text', maxlength:'80', dir:'auto', placeholder:t('پوښتنه، لکه: د لومړي ښوونکي نوم؟','Question, e.g. name of my first teacher?')});
      var a = h('input', {cls:'inp', type:'text', maxlength:'60', dir:'auto', placeholder:t('ځواب','Answer')});
      box.appendChild(h('h3', {text:t('که PIN هېر شو؟','If the PIN is forgotten?')}));
      box.appendChild(h('p', {text:t('یوه پوښتنه او ځواب یې ولیکئ. که PIN مو هېر شو، په همدې ځواب نوی PIN ټاکلای شئ. بې له دې هېر شوی PIN بېرته نه راځي.','Write a question and its answer. If you forget the PIN, this answer lets you choose a new one. Without it a forgotten PIN cannot be recovered.')}));
      box.appendChild(q); box.appendChild(a);
      box.appendChild(h('div', {cls:'acts'}, [h('button', {cls:'btn', type:'button', text:t('بې پوښتنې','Skip'), onclick:function(){ close({q:'', a:''}); }}),
        h('button', {cls:'btn pri', type:'button', text:t('ثبت','Save'), onclick:function(){ if(!q.value.trim() || !a.value.trim()){ ui.toast(t('پوښتنه او ځواب دواړه ولیکئ','Write both the question and the answer')); return; } close({q:q.value.trim(), a:a.value.trim()}); }})]));
    }).then(function(r){
      r = r || {q:'', a:''};
      var app = keepLock ? TN.settings.appLock : false;
      if(!TN.pin.set(first, r.q, r.a)){ ui.toast(t('ثبت نه شو','Could not save')); return false; }
      TN.settings.appLock = app; TN.saveSettings(); TN.pin.unlocked = true; fails = 0; waitUntil = 0;
      ui.toast(t('PIN وټاکل شو','PIN is set'));
      return true;
    });
  });
}

TN.lock = {
  setup: function(){ return newPin(false); },
  change: function(){ return TN.lock.ask(t('اوسنی PIN ولیکئ','Enter the current PIN')).then(function(ok){ return ok ? newPin(true) : false; }); },
  /* ask for the PIN; resolves true when the private notes are open */
  ask: function(title){
    if(!TN.pin.has()) return Promise.resolve(true);
    return pad({title:title || t('PIN ولیکئ','Enter the PIN'), sub:t('دا یادښت پټ دی','This note is private'), cancel:true, forgot:true, check:function(pin){ return TN.pin.check(pin); }})
      .then(function(ok){ if(ok){ TN.pin.unlocked = true; fails = 0; } return ok; });
  },
  remove: function(){
    return TN.lock.ask(t('اوسنی PIN ولیکئ','Enter the current PIN')).then(function(ok){
      if(!ok) return false;
      return ui.confirm(t('PIN لرې شي؟','Remove the PIN?'), t('ټول پټ یادښتونه به بېرته عادي شي.','All private notes become ordinary notes again.'), t('لرې یې کړه','Remove'), true).then(function(y){
        if(!y) return false;
        TN.index.filter(function(e){ return e.locked; }).forEach(function(e){ TN.patchNote(e.id, {locked:false}); });
        TN.pin.clear(); ui.toast(t('PIN لرې شو','PIN removed')); TN.home.render(); return true;
      });
    });
  },
  /* whole-app lock: shown at start and whenever the app comes back */
  gate: function(){
    if(!TN.settings.appLock || !TN.pin.has() || gateOpen) return Promise.resolve(true);
    gateOpen = true;
    return pad({title:'TF Notes', sub:t('د پرانیستو لپاره PIN ولیکئ','Enter the PIN to open'), cancel:false, forgot:true, check:function(pin){ return TN.pin.check(pin); }})
      .then(function(ok){ gateOpen = false; if(ok){ TN.pin.unlocked = true; fails = 0; } return ok; });
  },
  isGateOpen: function(){ return gateOpen; }
};
})();
