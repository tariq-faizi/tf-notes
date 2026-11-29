/* TF Notes — finger drawing pad. Resolves with a JPEG data URL, or null when cancelled. */
(function(){
var TN = window.TN, t = TN.t, h = TN.h, ui = TN.ui;
var COLORS = ['#111111', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#6d4c41', '#ffffff'], WIDTHS = [2, 4, 8, 14];
TN.sketch = {
  open: function(src){
    return new Promise(function(res){
      var result = null, color = COLORS[0], width = WIDTHS[1], erase = false, strokes = [], cur = null, base = null, cv, cx, ratio = 1, dirty = false, ent;
      var top = h('div', {cls:'top'}), wrap = h('div', {cls:'cvw'}), tools = h('div', {cls:'tools'});
      cv = h('canvas'); wrap.appendChild(cv);
      function size(){
        var r = cv.getBoundingClientRect(); ratio = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.max(50, Math.round(r.width * ratio)); cv.height = Math.max(50, Math.round(r.height * ratio)); cx = cv.getContext('2d'); redraw();
      }
      function drawStroke(s){
        if(!s.p.length) return;
        cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = s.e ? '#ffffff' : s.c; cx.fillStyle = cx.strokeStyle; cx.lineWidth = s.w * ratio * (s.e ? 3 : 1);
        if(s.p.length === 1){ cx.beginPath(); cx.arc(s.p[0][0] * cv.width, s.p[0][1] * cv.height, cx.lineWidth / 2, 0, 6.3); cx.fill(); return; }
        cx.beginPath(); cx.moveTo(s.p[0][0] * cv.width, s.p[0][1] * cv.height);
        for(var i = 1; i < s.p.length - 1; i++){ var a = s.p[i], b = s.p[i + 1]; cx.quadraticCurveTo(a[0] * cv.width, a[1] * cv.height, (a[0] + b[0]) / 2 * cv.width, (a[1] + b[1]) / 2 * cv.height); }
        var l = s.p[s.p.length - 1]; cx.lineTo(l[0] * cv.width, l[1] * cv.height); cx.stroke();
      }
      function redraw(){
        cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, cv.width, cv.height);
        if(base){ var k = Math.min(cv.width / base.naturalWidth, cv.height / base.naturalHeight), w = base.naturalWidth * k, hh = base.naturalHeight * k; cx.drawImage(base, (cv.width - w) / 2, (cv.height - hh) / 2, w, hh); }
        strokes.forEach(drawStroke);
      }
      function pt(e){ var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
      cv.addEventListener('pointerdown', function(e){ e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(x){} cur = {c:color, w:width, e:erase, p:[pt(e)]}; strokes.push(cur); dirty = true; drawStroke(cur); });
      cv.addEventListener('pointermove', function(e){ if(!cur) return; e.preventDefault(); cur.p.push(pt(e)); var n = cur.p.length; if(n > 1) drawStroke({c:cur.c, w:cur.w, e:cur.e, p:cur.p.slice(Math.max(0, n - 3))}); });
      var end = function(){ if(cur){ cur = null; redraw(); } };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      function drawTools(){
        tools.innerHTML = '';
        COLORS.forEach(function(c){ tools.appendChild(h('button', {cls:'pc' + (!erase && c === color ? ' on' : ''), type:'button', css:'background:' + c, 'aria-label':c, onclick:function(){ color = c; erase = false; drawTools(); }})); });
        tools.appendChild(h('span', {css:'flex:none;width:1px;height:26px;background:#ccc;margin:0 4px'}));
        WIDTHS.forEach(function(w){ tools.appendChild(h('button', {cls:'pw' + (w === width ? ' on' : ''), type:'button', 'aria-label':t('پنډوالی ','Width ') + w, onclick:function(){ width = w; drawTools(); }}, h('i', {css:'width:' + (w + 2) + 'px;height:' + (w + 2) + 'px'}))); });
        tools.appendChild(h('button', {cls:'pw' + (erase ? ' on' : ''), type:'button', 'aria-label':t('پاکوونکی','Eraser'), html:TN.icon('eraser'), onclick:function(){ erase = !erase; drawTools(); }}));
      }
      function done(){
        if(!dirty && !base){ ent.close(); return; }
        try{ result = cv.toDataURL('image/jpeg', .9); }catch(e){ result = null; }
        ent.close();
      }
      top.appendChild(TN.ib('close', t('لغوه','Cancel'), function(){
        if(!dirty){ ent.close(); return; }
        ui.confirm(t('انځور پرېښودل شي؟','Discard the drawing?'), '', t('پرې یې ږده','Discard'), true).then(function(ok){ if(ok) ent.close(); });
      }));
      top.appendChild(h('h1', {text:t('انځورګري','Drawing')}));
      top.appendChild(TN.ib('undo', t('بېرته','Undo'), function(){ if(strokes.length){ strokes.pop(); redraw(); } }));
      top.appendChild(TN.ib('trash', t('ټول پاکول','Clear all'), function(){ if(!strokes.length && !base) return; ui.confirm(t('ټول انځور پاک شي؟','Clear the whole drawing?'), '', t('پاک یې کړه','Clear'), true).then(function(ok){ if(ok){ strokes = []; base = null; dirty = true; redraw(); } }); }));
      top.appendChild(TN.ib('check', t('ثبت','Done'), done));
      drawTools();
      ent = ui.open(h('div', {cls:'skw'}, [top, wrap, tools]), {cls:'full', noTap:true, onClose:function(){ window.removeEventListener('resize', size); res(result); }});
      ent.sketch = {canvas:cv, done:done};
      TN.sketch.current = ent.sketch;
      window.addEventListener('resize', size);
      setTimeout(function(){
        size();
        if(src){ var im = new Image(); im.onload = function(){ base = im; redraw(); }; im.src = src; }
      }, 30);
    });
  }
};
})();
