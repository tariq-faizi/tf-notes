/* TF Notes — ready templates and the user's own templates. */
(function(){
var TN = window.TN, t = TN.t, h = TN.h, ui = TN.ui;
/* line marks: "# " heading, "[] " checklist item, "- " bullet, "1. " numbered, "" empty line */
function build(lines){
  var out = '', open = '';
  function close(){ if(open){ out += open === 'chk' || open === 'ul' ? '</ul>' : '</ol>'; open = ''; } }
  lines.forEach(function(l){
    var kind = /^\[\] /.test(l) ? 'chk' : /^- /.test(l) ? 'ul' : /^\d+\. /.test(l) ? 'ol' : '';
    if(kind !== open){ close(); if(kind){ out += kind === 'chk' ? '<ul class="chk">' : kind === 'ul' ? '<ul>' : '<ol>'; open = kind; } }
    if(kind){ var x = l.replace(/^(\[\] |- |\d+\. )/, ''); out += '<li>' + (x ? TN.esc(x) : '<br>') + '</li>'; }
    else if(/^# /.test(l)) out += '<h2>' + TN.esc(l.slice(2)) + '</h2>';
    else out += '<div>' + (l ? TN.esc(l) : '<br>') + '</div>';
  });
  close(); return out;
}
var LIST = [
  {ic:'cal', n:['ورځنی پلان','Daily plan'], ps:['# د نن درې مهم کارونه','[] ','[] ','[] ','','# مهالوېش','سهار: ','غرمه: ','مازدیګر: ','ماښام: ','','# یادونې','- '], en:['# Top three for today','[] ','[] ','[] ','','# Schedule','Morning: ','Noon: ','Afternoon: ','Evening: ','','# Notes','- ']},
  {ic:'checklist', n:['د کارونو لېست','To-do list'], ps:['# بیړني','[] ','[] ','','# نور','[] ','[] ','[] '], en:['# Urgent','[] ','[] ','','# Later','[] ','[] ','[] ']},
  {ic:'checklist', n:['د سودا لېست','Shopping list'], ps:['# خوراکي توکي','[] اوړه','[] وریجې','[] غوړي','[] چای او بوره','','# سابه او مېوې','[] ','[] ','','# نور','[] '], en:['# Food','[] Flour','[] Rice','[] Oil','[] Tea and sugar','','# Vegetables and fruit','[] ','[] ','','# Other','[] ']},
  {ic:'person', n:['د غونډې یادښت','Meeting notes'], ps:['نېټه: ','ځای: ','ګډونوال: ','','# اجنډا','1. ','2. ','','# پرېکړې','- ','','# راتلونکي کارونه','[] ','[] '], en:['Date: ','Place: ','Attendees: ','','# Agenda','1. ','2. ','','# Decisions','- ','','# Action items','[] ','[] ']},
  {ic:'star', n:['مفکوره','Idea'], ps:['# مفکوره','','# ولې مهمه ده؟','','# څنګه به یې پلې کوم؟','1. ','2. ','3. ','','# لومړی ګام','[] '], en:['# The idea','','# Why it matters','','# How to do it','1. ','2. ','3. ','','# First step','[] ']},
  {ic:'grid', n:['اونیز پلان','Weekly plan'], ps:['# شنبه','[] ','# یکشنبه','[] ','# دوشنبه','[] ','# سه‌شنبه','[] ','# چهارشنبه','[] ','# پنجشنبه','[] ','# جمعه','[] '], en:['# Saturday','[] ','# Sunday','[] ','# Monday','[] ','# Tuesday','[] ','# Wednesday','[] ','# Thursday','[] ','# Friday','[] ']},
  {ic:'doc', n:['د درس یادښت','Study notes'], ps:['مضمون: ','موضوع: ','','# اصلي ټکي','- ','- ','- ','','# تعریفونه','','# پوښتنې','- ','','# لنډیز',''], en:['Subject: ','Topic: ','','# Key points','- ','- ','- ','','# Definitions','','# Questions','- ','','# Summary','']},
  {ic:'pen', n:['ورځنۍ خاطره','Journal'], ps:['# نن څه وشول؟','','# د څه لپاره شکر کوم؟','1. ','2. ','3. ','','# سبا به څه ښه کوم؟',''], en:['# What happened today?','','# I am grateful for','1. ','2. ','3. ','','# What will I do better tomorrow?','']},
  {ic:'numbers', n:['لګښتونه','Expenses'], ps:['میاشت: ','','# عاید','- ','','# لګښتونه','- کرایه: ','- خوراک: ','- برېښنا: ','- انټرنېټ: ','- نور: ','','# ټول: ','# پاتې: '], en:['Month: ','','# Income','- ','','# Expenses','- Rent: ','- Food: ','- Electricity: ','- Internet: ','- Other: ','','# Total: ','# Left: ']},
  {ic:'folder', n:['د سفر لېست','Travel checklist'], ps:['ځای: ','نېټه: ','','# اسناد','[] تذکره','[] ټکټ','[] پیسې','','# سامان','[] جامې','[] چارجر','[] درمل','','# مخکې له وتلو','[] دروازې او ګاز وګورئ'], en:['Destination: ','Date: ','','# Documents','[] ID card','[] Ticket','[] Money','','# Things','[] Clothes','[] Charger','[] Medicine','','# Before leaving','[] Check doors and gas']},
  {ic:'check', n:['موخې','Goals'], ps:['# موخه','','# ولې؟','','# ګامونه','[] ','[] ','[] ','','# وروستۍ نېټه: ','# خنډونه او حل لارې','- '], en:['# Goal','','# Why?','','# Steps','[] ','[] ','[] ','','# Deadline: ','# Obstacles and solutions','- ']},
  {ic:'tag', n:['د اړیکو معلومات','Contact details'], ps:['نوم: ','تلیفون: ','ایمیل: ','پته: ','','# یادونې',''], en:['Name: ','Phone: ','Email: ','Address: ','','# Notes','']},
  {ic:'doc', n:['د کتاب لنډیز','Book summary'], ps:['کتاب: ','لیکوال: ','','# اصلي پیغام','','# ښه ټکي','- ','- ','','# غوره جملې','','# زما نظر',''], en:['Book: ','Author: ','','# Main message','','# Good points','- ','- ','','# Best quotes','','# My opinion','']},
  {ic:'pen', n:['شعر / لیکنه','Poem / writing'], ps:['',''], en:['',''], style:{bg:'paper', paper:'plain', font:'amiri', size:20, color:'#4a3421', lh:2.1}, align:true}
];
TN.tpl = {
  list: LIST, build: build,
  html: function(tp){ var x = build(TN.settings.lang === 'en' ? tp.en : tp.ps); return tp.align ? '<div style="text-align:center"><br></div>' : x; },
  choose: function(){
    ui.sheet(t('قالبونه','Templates'), function(body, close){
      function draw(){
        body.innerHTML = '';
        if(TN.userTpls.length){
          body.appendChild(h('div', {cls:'lbl', text:t('زما قالبونه','My templates')}));
          TN.userTpls.forEach(function(u){
            body.appendChild(h('div', {cls:'row'}, [h('button', {cls:'row', css:'flex:1;padding:0', type:'button', onclick:function(){ close(); TN.editor.create({title:'', html:u.html, style:TN.clone(u.style || TN.settings.def), dir:u.dir || ''}); }}, [h('span', {html:TN.icon('tpl')}), h('span', {cls:'g', text:u.name})]),
              TN.ib('trash', t('ړنګول','Delete'), function(){ ui.confirm(t('دا قالب ړنګ شي؟','Delete this template?'), u.name, t('ړنګ یې کړه','Delete'), true).then(function(ok){ if(ok){ TN.userTpls = TN.userTpls.filter(function(x){ return x.id !== u.id; }); TN.saveTpls(); draw(); } }); })]));
          });
          body.appendChild(h('div', {cls:'lbl', text:t('چمتو قالبونه','Ready templates')}));
        }
        var g = h('div', {cls:'tiles'});
        LIST.forEach(function(tp, i){ g.appendChild(h('button', {cls:'tile', type:'button', 'data-tpl':i, onclick:function(){ close(); var o = {title:t(tp.n[0], tp.n[1]), html:TN.tpl.html(tp)}; if(tp.style) o.style = TN.clone(tp.style); TN.editor.create(o); }}, [h('span', {css:'color:var(--acc)', html:TN.icon(tp.ic)}), t(tp.n[0], tp.n[1])])); });
        body.appendChild(g);
      }
      draw();
    });
  },
  saveFrom: function(n){
    ui.prompt(t('د قالب نوم','Template name'), n.title || '', '', t('متن، بڼه او ډیزاین ساتل کېږي؛ انځورونه نه.','Text, formatting and page design are kept; pictures are not.')).then(function(name){
      if(!name) return;
      var d = document.createElement('div'); d.innerHTML = n.html; Array.prototype.forEach.call(d.querySelectorAll('img'), function(i){ i.parentNode.removeChild(i); });
      Array.prototype.forEach.call(d.querySelectorAll('li.on'), function(li){ li.classList.remove('on'); });
      TN.userTpls.unshift({id:TN.uid(), name:name, html:d.innerHTML, style:TN.clone(n.style), dir:n.dir || ''});
      ui.toast(TN.saveTpls() ? t('قالب وساتل شو','Template saved') : t('ثبت نه شو','Could not save'));
    });
  }
};
})();
