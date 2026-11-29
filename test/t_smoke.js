const {start,ok,done}=require('./lib.js');
(async()=>{const c=await start();await c.nav(true);
 ok('no load errors',(await c.ev('(window.TN_ERR||[]).join("|")'))==='',await c.ev('(window.TN_ERR||[]).join("|")'));
 ok('welcome note',await c.ev('TN.index.length')===1);
 ok('sha256',await c.ev('TN.sha256("abc")')==='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 await c.shot('evidence/v1.0/01-home.png');
 await c.click('.card');await c.sleep(300);await c.shot('evidence/v1.0/02-welcome-note.png');
 done(c);})().catch(e=>{console.error(e);process.exit(2)});
