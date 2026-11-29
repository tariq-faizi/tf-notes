/* About the developer — reusable module for every TF app.
   Needs: about-config.js (window.TF_ABOUT) and about.css. Use: TFAbout.open({lang:'ps'|'en'}); TFAbout.close() → true when it was open.
   Links leave the app through the native bridge (window.Android.openLink → tf.about.AboutLinks). No permission is needed. */
(function(){
  var IC = {
    back: '<path d="M15 5l-7 7l7 7"/>',
    whatsapp: '<path d="M12 3a9 9 0 0 0-7.700 13.600L3 21l4.500-1.200A9 9 0 1 0 12 3z"/><path class="f" d="M9.100 7.800c-.500 1.200.200 3 1.800 4.700s3.600 2.500 4.800 2.100l.900-1.500-2.100-1.100-.900.800c-.900-.400-2-1.500-2.500-2.400l.800-.900-1-2.100z"/>',
    telegram: '<path d="M21 4L3 11.200l5.200 1.900l2 6.100l2.900-3.900l4.600 3.400z"/><path d="M8.200 13.100L17 7"/>',
    email: '<path d="M3.500 6h17v12h-17z"/><path d="M3.500 7l8.500 6.500L20.500 7"/>',
    facebook: '<path class="f" d="M13.600 21v-7.600h2.600l.400-3h-3V8.500c0-.900.300-1.500 1.600-1.500h1.600V4.300c-.300 0-1.200-.100-2.300-.100-2.400 0-3.900 1.400-3.900 4v2.200H8v3h2.600V21z"/>',
    instagram: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><circle cx="12" cy="12" r="3.700"/><circle class="f" cx="16.700" cy="7.300" r="1.100"/>',
    x: '<path class="f" d="M17.500 3h3l-6.600 7.600L21.700 21h-6.100l-4.800-6.200L5.400 21h-3l7.100-8.100L2 3h6.200l4.300 5.700zm-1.100 16.200h1.700L7.300 4.700H5.500z"/>',
    threads: '<path d="M16.700 8.300C16.100 5.900 14.500 4.800 12.100 4.800c-3.500 0-5.400 2.600-5.400 7.200s1.900 7.200 5.400 7.200c2.900 0 5-1.600 5-4c0-2.200-1.800-3.600-4.600-3.600c-2 0-3.300.900-3.300 2.300c0 1.300 1.100 2.100 2.600 2.100c2.100 0 3.300-1.400 3.300-4c0-2.100-1.100-3.300-3.100-3.300c-1.200 0-2.100.500-2.600 1.400"/>'
  };
  var META = {
    whatsapp: {c:'#25d366', ps:'واټس‌اپ', en:'WhatsApp'}, telegram: {c:'#229ed9', ps:'ټلیګرام', en:'Telegram'}, email: {c:'#d93025', ps:'ایمیل', en:'Email'},
    facebook: {c:'#1877f2', ps:'فېسبوک', en:'Facebook'}, instagram: {c:'linear-gradient(45deg,#f9a03f,#e1306c 55%,#833ab4)', ps:'انسټاګرام', en:'Instagram'},
    x: {c:'#111111', ps:'اېکس', en:'X'}, threads: {c:'#111111', ps:'تریډز', en:'Threads'}
  };
  function svg(n){ return '<svg viewBox="0 0 24 24">' + IC[n] + '</svg>'; }
  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
  function openLink(url){
    if(!/^(https:\/\/|mailto:)/i.test(url)) return;
    try{ if(window.Android && window.Android.openLink){ window.Android.openLink(url); return; } }catch(e){}
    try{ window.open(url, '_blank'); }catch(e2){}
  }
  var cur = null;
  window.TFAbout = {
    openLink: openLink,
    isOpen: function(){ return !!cur; },
    close: function(){ if(!cur) return false; var c = cur; cur = null; if(c.root.parentNode) c.root.parentNode.removeChild(c.root); if(c.onClose) c.onClose(); return true; },
    open: function(opt){
      opt = opt || {}; if(cur) window.TFAbout.close();
      var cfg = window.TF_ABOUT || {}, en = opt.lang === 'en', T = function(ps, e){ return en ? e : ps; };
      var root = el('div', 'tfab'); root.setAttribute('dir', en ? 'ltr' : 'rtl'); root.setAttribute('lang', en ? 'en' : 'ps');
      var top = el('div', 'tfab-top'), back = el('button', 'tfab-back'); back.type = 'button'; back.innerHTML = svg('back'); back.setAttribute('aria-label', T('شاته', 'Back'));
      back.addEventListener('click', function(){ window.TFAbout.close(); });
      top.appendChild(back); top.appendChild(el('b', '', T('د جوړوونکي په اړه', 'About the developer')));
      var body = el('div', 'tfab-body'), app = cfg.app || {}, dev = cfg.dev || {};
      /* this app */
      var c1 = el('div', 'tfab-card'), ar = el('div', 'tfab-app'), badge = el('i', '', 'TF'), nm = el('div');
      nm.appendChild(el('b', '', app.name || '')); nm.appendChild(el('small', '', T('نسخه ', 'Version ') + (opt.version || app.version || '')));
      ar.appendChild(badge); ar.appendChild(nm); c1.appendChild(ar); c1.appendChild(el('p', '', T(app.ps, app.en) || '')); body.appendChild(c1);
      /* the developer */
      var c2 = el('div', 'tfab-card'); c2.appendChild(el('h4', '', T('جوړوونکی', 'Developer')));
      c2.appendChild(el('div', 'tfab-dev', dev.name ? T(dev.name.ps, dev.name.en) : '')); c2.appendChild(el('p', '', T(dev.ps, dev.en) || '')); body.appendChild(c2);
      /* contact */
      var links = (cfg.links || []).filter(function(l){ return l && l.url && META[l.id]; });
      if(links.length){
        var c3 = el('div', 'tfab-card'); c3.appendChild(el('h4', '', T('اړیکه', 'Contact'))); var lw = el('div', 'tfab-links');
        links.forEach(function(l){
          var m = META[l.id], b = el('button', 'tfab-link'), ic = el('i'); b.type = 'button'; b.setAttribute('data-link', l.id); b.setAttribute('aria-label', m.en);
          ic.style.background = m.c; ic.innerHTML = svg(l.id); b.appendChild(ic); b.appendChild(el('span', '', T(m.ps, m.en)));
          b.addEventListener('click', function(){ openLink(l.url); }); lw.appendChild(b);
        });
        c3.appendChild(lw); body.appendChild(c3);
      }
      /* other apps */
      var others = (cfg.apps || []).filter(function(a){ return a !== app.name; });
      if(others.length){
        var c4 = el('div', 'tfab-card'); c4.appendChild(el('h4', '', T('د همدې جوړوونکي نور اپونه', 'Other apps by the same developer'))); var aw = el('div', 'tfab-apps');
        others.forEach(function(a){ aw.appendChild(el('span', '', a)); }); c4.appendChild(aw); body.appendChild(c4);
      }
      root.appendChild(top); root.appendChild(body); (opt.parent || document.body).appendChild(root);
      cur = {root:root, onClose:opt.onClose};
      return root;
    }
  };
})();
