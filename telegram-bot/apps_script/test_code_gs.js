
const fs = require('fs');
const src = fs.readFileSync('/workspace/iloyou-bot/apps_script/Code.gs', 'utf8');
eval(src);
const cases = ['ivan@example.com','Мой email: Ivan.Petrov+tag@Mail.RU.','пишите на a@b или test@site.co.uk!','<x@y.org>','user@@mail.com','@username','no email here','почта: иван@почта.рф','a..b@c.com','.a@c.com','https://site.com/page','Имя <first.last@sub.domain.com>, second@x.io; second@X.IO','mailto:abc@def.com','a@b.c','user@domain.123','привет,a@b.com','a@b.com.','(a@b.com)'];
const py = JSON.parse(fs.readFileSync('/tmp/py_emails.json','utf8'));
let bad = 0;
for (const c of cases) { const js = extractEmails_(c); const ok = JSON.stringify(js)===JSON.stringify(py[c]); if(!ok) bad++; console.log(ok?'OK ':'DIFF', JSON.stringify(c), JSON.stringify(js), ok?'':'py='+JSON.stringify(py[c])); }
// Simulate handleText_ with fake sheet
const rows = [HEADER.slice()];
const fakeSheet = { getLastRow: () => rows.length, getRange: (r,c,nr,nc) => ({ getValues: () => rows.slice(r-1, r-1+nr).map(x => x.slice(c-1, c-1+nc)), getValue: () => (rows[r-1]||[])[c-1] || '', setValues: (v) => { v.forEach((row,i)=>{ rows[r-1+i]=row; }); return { setFontWeight(){} }; } }) };
global.SpreadsheetApp = { getActiveSpreadsheet: () => ({ getSheetByName: () => fakeSheet, getSpreadsheetTimeZone: () => 'Asia/Makassar' }) };
global.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => ({TIMEZONE:'Asia/Makassar'}[k] || null) }) };
global.LockService = { getScriptLock: () => ({ waitLock(){}, releaseLock(){} }) };
global.Utilities = { formatDate: (d, tz, f) => { const s = new Date(d.getTime()+8*3600e3).toISOString(); if (f==='Z') return '+0800'; return s.slice(0,19); } };
const msgs = [['/start',{}],['ivan@example.com',{id:1,username:'a'}],['hello',{}],['IVAN@example.com',{id:2}],['x@y.org and z@q.io',{id:3}],['/list',{}]];
for (const [t,f] of msgs) console.log(JSON.stringify(t), '=>', JSON.stringify(handleText_(t,f)));
console.log(rows);
console.log('mismatches', bad);
