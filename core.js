/* PROJECT US: pure local schema and planning helpers. No storage or network. */
(function(root){
 'use strict';
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const text=x=>typeof x==='string'&&x.length<=100000;
 const money=x=>(typeof x==='number'||typeof x==='string')&&Number.isFinite(Number(x))&&Number(x)>=0&&Number(x)<=100000000;
 function iso(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s;}
 function check(ok){if(!ok)throw new Error('Ungültige Daten. Vorhandene Daten bleiben unverändert.');}
 function defaults(){return {version:2,tasks:[],dates:[],gifts:[],reflection:{},notes:'',intimacy:{},budgetMin:150,budgetMax:250,taskDate:'',prefs:{city:'Hamburg',cadence:1,intimacyOffset:0},trust:{observation:'',responsibility:'',request:''},memories:[],goals:[],annual:[],chat:[],actionLog:[],accountability:{promise:'',checkin:'',blocker:'',next:''}};}
 function normalize(input){
  if(input===undefined)return defaults();
  check(record(input));
  const allowed=Object.keys(defaults());check(Object.keys(input).every(k=>allowed.includes(k)));
  for(const key of ['tasks','dates','gifts'])check(Array.isArray(input[key])&&input[key].length<=5000);
  check(record(input.reflection)&&record(input.intimacy)&&text(input.notes));
  check(['today','noticed'].every(k=>input.reflection[k]===undefined||text(input.reflection[k]))&&Object.keys(input.reflection).every(k=>['today','noticed'].includes(k)));
  check(['a','b'].every(k=>input.intimacy[k]===undefined||text(input.intimacy[k]))&&Object.keys(input.intimacy).every(k=>['a','b'].includes(k)));
  check(typeof input.budgetMin==='number'&&typeof input.budgetMax==='number'&&money(input.budgetMin)&&money(input.budgetMax)&&input.budgetMin<=input.budgetMax);
  check(input.taskDate===undefined||text(input.taskDate));
  const d=defaults();
  d.tasks=input.tasks.map(t=>{check(record(t)&&(typeof t.id==='string'||Number.isFinite(t.id))&&text(t.t)&&typeof t.done==='boolean');return {id:t.id,t:t.t,done:t.done};});
  d.dates=input.dates.map(x=>{check(record(x)&&text(x.title)&&text(x.note)&&(x.when===''||iso(x.when))&&money(x.cost));return {title:x.title,when:x.when,cost:x.cost,note:x.note};});
  d.gifts=input.gifts.map(x=>{check(record(x)&&text(x.title)&&text(x.occasion)&&text(x.note)&&money(x.cost));return {title:x.title,occasion:x.occasion,cost:x.cost,note:x.note};});
  for(const k of ['notes','budgetMin','budgetMax'])d[k]=input[k];
  d.reflection={...input.reflection};d.intimacy={...input.intimacy};d.taskDate=input.taskDate||'';
  if(input.version!==undefined)check(input.version===2);
  if(input.prefs!==undefined){const p=input.prefs;check(record(p)&&text(p.city)&&p.city.trim().length>0&&p.city.length<=200&&[1,2].includes(p.cadence)&&Number.isSafeInteger(p.intimacyOffset)&&p.intimacyOffset>=0);d.prefs={city:p.city.trim(),cadence:p.cadence,intimacyOffset:p.intimacyOffset};}
  if(input.trust!==undefined){check(record(input.trust)&&['observation','responsibility','request'].every(k=>text(input.trust[k])));d.trust={observation:input.trust.observation,responsibility:input.trust.responsibility,request:input.trust.request};}
  for(const k of ['memories','goals'])if(input[k]!==undefined){check(Array.isArray(input[k])&&input[k].length<=5000);d[k]=input[k].map(x=>{check(record(x)&&text(x.title)&&text(x.note)&&(x.when===''||iso(x.when)));return {title:x.title,note:x.note,when:x.when};});}
  if(input.annual!==undefined){check(Array.isArray(input.annual)&&input.annual.length<=1000);d.annual=input.annual.map(x=>{check(record(x)&&text(x.title)&&/^\d{2}-\d{2}$/.test(x.day)&&iso('2000-'+x.day));return {title:x.title,day:x.day};});}
  if(input.chat!==undefined){check(Array.isArray(input.chat)&&input.chat.length<=1000);d.chat=input.chat.map(x=>{check(record(x)&&text(x.query)&&text(x.city)&&text(x.when)&&money(x.budget));return {query:x.query,city:x.city,when:x.when,budget:x.budget};});}
  if(input.actionLog!==undefined){check(Array.isArray(input.actionLog)&&input.actionLog.length<=5000);d.actionLog=input.actionLog.map(x=>{check(record(x)&&text(x.id)&&iso(x.date)&&['repair','date','attention','talk','self'].includes(x.kind)&&text(x.title)&&text(x.note)&&typeof x.done==='boolean');return {id:x.id,date:x.date,kind:x.kind,title:x.title,note:x.note,done:x.done};});}
  if(input.accountability!==undefined){check(record(input.accountability)&&['promise','checkin','blocker','next'].every(k=>text(input.accountability[k]||'')));d.accountability={promise:input.accountability.promise||'',checkin:input.accountability.checkin||'',blocker:input.accountability.blocker||'',next:input.accountability.next||''};}
  return d;
 }
 function dayNumber(now=new Date()){return Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);}
 function rotation(length,now=new Date(),cadence=1,offset=0){return length?((Math.floor(dayNumber(now)/cadence)+offset)%length+length)%length:0;}
 function weeklyIndex(length,now=new Date()){return length?((Math.floor((dayNumber(now)+3)/7)%length)+length)%length:0;}
 function escape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function safeURL(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
 function mapsSearch(query,city){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((query+' '+city).trim());}
 function mapsEmbed(query,city){return 'https://maps.google.com/maps?q='+encodeURIComponent((query+' '+city).trim())+'&output=embed';}
 function plan({query,city,budget,when}){
  check(text(query)&&query.trim().length>0&&text(city)&&money(budget)&&text(when));
  const calm=/ruhig|spazier|natur|park|tee/i.test(query), home=/hause|kochen|zuhause/i.test(query);
  return {maps:mapsSearch(query,city),web:'https://www.google.com/search?q='+encodeURIComponent(query+' '+city+' Öffnungszeiten Reservierung'),steps:[
   `${when||'Wunschtermin festlegen'}: gemeinsam fragen, ob Zeit und Idee passen.`,
   home?'Zu Hause: Zutaten prüfen und eine einfache gemeinsame Mahlzeit planen.':calm?'30 Minuten Spaziergang einplanen; eine wetterfeste Alternative überlegen.':'60–90 Minuten für die gemeinsame Aktivität einplanen; Anfahrt und Rückweg prüfen.',
   `Budgetrahmen: ${budget||0} €. Kosten, Öffnungszeiten und Bedingungen selbst prüfen.`,
   'Bei Bedarf Betreuung organisieren. Erst direkt beim Anbieter anfragen; Bestätigung abwarten.'
  ],draft:`Guten Tag, wir interessieren uns für ${query} in ${city}. Wäre für zwei Personen am ${when||'[Datum und Uhrzeit]'} etwas möglich? Unser Budgetrahmen ist ${budget||0} €. Bitte teilen Sie uns Verfügbarkeit, Preis und Stornobedingungen mit. Vielen Dank!`,disclaimer:'Lokal erstellter Entwurf: keine geprüften Orte, keine Live-Verfügbarkeit und keine Buchung. Nichts wurde versendet.'};
 }
 function nextAnnual(day,now=new Date()){
  check(/^\d{2}-\d{2}$/.test(day)&&iso('2000-'+day));
  const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  for(let y=now.getFullYear();y<now.getFullYear()+9;y++){const date=y+'-'+day;if(iso(date)&&date>=today)return date;}
 }
 function todayISO(now=new Date()){return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;}
 function actionStats(d,now=new Date()){const today=todayISO(now),done=(d.actionLog||[]).filter(x=>x.done).length,open=(d.actionLog||[]).filter(x=>!x.done).length,todayDone=(d.actionLog||[]).filter(x=>x.done&&x.date===today).length;let streak=0;for(let i=0;i<365;i++){const day=new Date(now);day.setDate(day.getDate()-i);const key=todayISO(day);if((d.actionLog||[]).some(x=>x.done&&x.date===key))streak++;else if(i>0)break;}return {done,open,todayDone,streak};}
 function calendar(dates,annual=[],now=new Date()){
  const clean=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n|\r/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
  const fold=s=>{let line='',bytes=0,result='';for(const c of s){const n=new TextEncoder().encode(c).length;if(bytes+n>73){result+=line+'\r\n ';line='';bytes=1;}line+=c;bytes+=n;}return result+line;};
  const entries=[...dates.filter(x=>x.when),...annual.map(x=>({title:x.title,when:nextAnnual(x.day,now),note:''}))];
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PROJECT US//Private calendar//DE','CALSCALE:GREGORIAN'];
  entries.forEach((x,i)=>{check(iso(x.when));const end=new Date(x.when+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+1);lines.push('BEGIN:VEVENT',`UID:project-us-${now.getTime()}-${i}@local`,'DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART;VALUE=DATE:'+x.when.replace(/-/g,''),'DTEND;VALUE=DATE:'+end.toISOString().slice(0,10).replace(/-/g,''),'SUMMARY:'+clean(x.title),'DESCRIPTION:'+clean(x.note),'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Date vorbereiten','END:VALARM','END:VEVENT');});
  lines.push('END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';
 }
 const api={normalize,iso,rotation,weeklyIndex,escape,safeURL,mapsSearch,mapsEmbed,plan,nextAnnual,calendar,todayISO,actionStats};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;root.USCore=api;
})(globalThis);
