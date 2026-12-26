/* PROJECT US · private single-user UI. All app persistence goes through USVault. */
(function(root){
 'use strict';
 const C=typeof module!=='undefined'&&module.exports?require('./core.js'):root.USCore;
 class Session{
  constructor(vault,storage,onStatus=()=>{}){this.vault=vault;this.storage=storage;this.state=null;this.tail=Promise.resolve();this.error=null;this.pending=0;this.onStatus=onStatus;this.busy=false;}
  async setup(password,repeat){
   if(password.length<12)throw new Error('Bitte mindestens 12 Zeichen verwenden.');
   if(password!==repeat)throw new Error('Die Passwörter stimmen nicht überein.');
   const legacy=this.storage.getItem('project-us-v1');let initial;
   try{initial=legacy===null?C.normalize():C.normalize(JSON.parse(legacy));}catch{throw new Error('Vorhandene Altdaten sind ungültig. Sie bleiben erhalten. Bitte zuerst eine Kopie sichern und prüfen; Einrichtung wurde nicht gestartet.');}
   this.state=C.normalize(await this.vault.setup(password,initial));this.onStatus('Verschlüsselt gespeichert');return this.state;
  }
  async unlock(password){try{this.state=C.normalize(await this.vault.unlock(password));this.error=null;this.onStatus('Entsperrt · lokal verschlüsselt');return this.state;}catch(e){this.vault.lock();this.state=null;throw e;}}
  retry(){if(this.state)this.enqueue(this.state);}
  sortedDates(){return this.state.dates.map((item,index)=>({item,index})).sort((a,b)=>(a.item.when||'9999').localeCompare(b.item.when||'9999'));}
  put(kind,index,item){if(!['dates','gifts','memories','goals','annual'].includes(kind))throw new Error('Ungültiger Bereich.');this.change(d=>{if(index===null)d[kind].push(item);else{if(!Number.isInteger(index)||index<0||index>=d[kind].length)throw new Error('Ungültiger Eintrag.');d[kind][index]=item;}});}
  remove(kind,index){if(!['dates','gifts','memories','goals','annual','tasks','chat','actionLog'].includes(kind)||!Number.isInteger(index)||index<0||!this.state||index>=this.state[kind].length)throw new Error('Ungültiger Eintrag.');this.change(d=>d[kind].splice(index,1));}
  async replace(candidate){const next=C.normalize(candidate);if(!this.state||this.busy)throw new Error('Bitte zuerst entsperren.');const previous=this.state;this.busy=true;
   const operation=(async()=>{await this.flush();await this.vault.save(next);if(this.state!==previous)throw new Error('Import abgeschlossen; der Bereich bleibt gesperrt.');this.state=next;this.error=null;this.onStatus('Import verschlüsselt gespeichert');})();this.replacing=operation;
   try{await operation;}finally{this.replacing=null;if(!this.locking)this.busy=false;}
  }
  change(mutate){if(!this.state||this.busy)throw new Error('Bitte zuerst entsperren.');const next=C.normalize(this.state);mutate(next);this.state=C.normalize(next);this.enqueue(this.state);}
  enqueue(state){const snapshot=C.normalize(state);this.pending++;this.onStatus('Wird verschlüsselt gespeichert …');
   this.tail=this.tail.then(async()=>{try{await this.vault.save(snapshot);this.error=null;}catch(e){this.error=e;}finally{this.pending--;this.onStatus(this.error?'Speichern fehlgeschlagen: '+this.error.message:this.pending?'Wird verschlüsselt gespeichert …':'Verschlüsselt gespeichert');}});return this.tail;
  }
  async flush(){await this.tail;if(this.error)throw this.error;}
  async lock(){if(this.locking)return this.locking;this.busy=true;this.state=null;const replacing=this.replacing;
   this.locking=(async()=>{try{if(replacing)await replacing.catch(()=>{});await this.flush();}finally{this.vault.lock();this.busy=false;}})();try{await this.locking;}finally{this.locking=null;}
  }
 }
 const E=C?.escape|| (value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
 const button=(label,action,extra='',secondary=true)=>`<button type="button" class="btn ${secondary?'secondary':''}" data-action="${action}" ${extra}>${E(label)}</button>`;
 const go=(label,route,description='')=>`<button type="button" class="tile" data-go="${route}"><b>${E(label)}</b><span>${E(description)}</span></button>`;
 const heading=(eye,title,description)=>`<div class="sectionhead"><div class="eyebrow">${E(eye)}</div><h1 tabindex="-1">${E(title)}</h1><p>${E(description)}</p></div>`;
 const note=(id,label,bind,value)=>`<label for="${id}">${E(label)}</label><textarea id="${id}" data-bind="${bind}" maxlength="100000">${E(value)}</textarea>`;
 const link=(title,url)=>C.safeURL(url)?`<a class="textlink" target="_blank" rel="noopener noreferrer" href="${E(C.safeURL(url))}">${E(title)} ↗</a>`:'';
 function weekly(content,now=new Date()){
  const w=(content.weekly||[])[C.weeklyIndex((content.weekly||[]).length,now)];
  return `<div class="eyebrow">Wöchentlicher Impuls · Quellen statt Versprechen</div><h2>${E(w?.title||'Gemeinsam neugierig bleiben.')}</h2><p class="small muted">kuratierte Bibliothek, keine automatische neue Recherche. Automatischer Wechsel beim Öffnen einer neuen Woche; Inhalte können sich wiederholen.</p>${w?`<p>${E(w.summary)}</p><h3>Diese Woche ausprobieren</h3><p>${E(w.practice)}</p><p class="small"><b>Evidenz:</b> ${E(w.evidence)}</p><p class="small muted"><b>Einordnung / Grenzen:</b> ${E(w.limitation)}</p><div class="sources">${(w.sources||[]).map(s=>link(`${s.title}${s.year?' · '+s.year:''}`,s.url)).join('')}</div>`:'<p>Die lokale Inhaltsbibliothek ist gerade nicht verfügbar.</p>'}`;
 }
 function intimacyCard(d,content,now=new Date()){
  const library=content.intimacy||[],x=library[C.rotation(library.length,now,d.prefs.cadence,d.prefs.intimacyOffset)];
  return `<div class="eyebrow">Euer Tempo · ${d.prefs.cadence===1?'jeden Tag':'alle 2 Tage'} ein neuer Impuls</div><h3>${E(x?.title||'Präsenz')}</h3><p>${E(x?.text||'Ein Gespräch ohne Handy, bei dem du wirklich zuhörst.')}</p><p class="small muted">${E(x?.action||'Fragen statt voraussetzen. Ein Nein wird respektiert.')}</p>${button('Anderer Impuls','next-intimacy')}`;
 }
 function list(kind,d){
  const rows=kind==='dates'?d.dates.map((item,index)=>({item,index})).sort((a,b)=>(a.item.when||'9999').localeCompare(b.item.when||'9999')):d[kind].map((item,index)=>({item,index}));
  return rows.map(({item:x,index:i})=>`<article class="item"><div class="row between"><b>${E(x.title)}</b><span class="pill">${E(x.when||x.day||x.occasion||'Ohne Datum')}</span></div>${x.day?`<p class="small muted">Nächster Termin: ${E(C.nextAnnual(x.day))}</p>`:''}<p class="preserve">${x.cost!==undefined?E(x.cost||0)+' € · ':''}${E(x.note||'')}</p><div class="row wrap">${button('Bearbeiten','edit',`data-kind="${kind}" data-index="${i}"`)}${button('Entfernen','remove',`data-kind="${kind}" data-index="${i}"`)}</div></article>`).join('')||'<p class="empty">Noch keine Einträge. Kleine Ideen sind willkommen.</p>';
 }
 function collectionForm(kind,title){
  const prefix={dates:'date',gifts:'gift',memories:'memory',goals:'goal',annual:'annual'}[kind],money=['dates','gifts'].includes(kind);
  return `<form id="${kind}Form" data-form="collection" data-kind="${kind}" class="card"><h3 id="${kind}FormTitle">${E(title)}</h3><label for="${prefix}Title">${kind==='annual'?'Bezeichnung':'Idee / Titel'}</label><input id="${prefix}Title" name="title" required maxlength="500" autocomplete="off">${kind==='annual'?`<label for="annualDay">Jährlicher Tag (Monat und Tag; Jahr wird ignoriert)</label><input id="annualDay" name="day" type="date" required>`:kind==='gifts'?'<label for="giftOccasion">Anlass</label><input id="giftOccasion" name="occasion" value="Einfach so" maxlength="500">':`<label for="${prefix}When">${kind==='goals'?'Wunschdatum (optional)':'Datum (optional)'}</label><input id="${prefix}When" name="when" type="date">`}${money?`<label for="${prefix}Cost">Budget (€)</label><input id="${prefix}Cost" name="cost" type="number" min="0" max="100000000" step="0.01" inputmode="decimal" placeholder="0">`:''}${kind!=='annual'?`<label for="${prefix}Note">Persönliche Notiz</label><textarea id="${prefix}Note" name="note" maxlength="100000"></textarea>`:''}<p class="small muted">Formular-Entwürfe bleiben beim Seitenwechsel erhalten. Erst „Speichern“ übernimmt sie; Sperren verwirft nicht gespeicherte Formulare.</p><div class="row wrap"><button class="btn" type="submit">Speichern</button>${button('Abbrechen / leeren','cancel-edit',`data-kind="${kind}"`)}</div></form><div class="card"><h3>Gespeicherte Einträge</h3><div id="${kind}List"></div></div>`;
 }
 function tasks(d){return d.tasks.map((t,i)=>`<div class="task"><label class="tasklabel"><input type="checkbox" data-task="${i}" ${t.done?'checked':''}><span>${E(t.t)}</span></label>${button('Entfernen','remove',`data-kind="tasks" data-index="${i}"`)}</div>`).join('')||'<p class="muted small">Noch keine freiwilligen Aufgaben. Pausen sind erlaubt.</p>';}
 function chat(d){return d.chat.map((x,i)=>{const p=C.plan(x);return `<article class="item"><h3>${E(x.query)}</h3><p class="small muted">${E(x.city)} · ${E(x.when||'Zeit offen')} · ${E(x.budget)} €</p><ol>${p.steps.map(s=>`<li>${E(s)}</li>`).join('')}</ol><p class="small muted">${E(p.disclaimer)}</p><div class="row wrap">${link('Passende Maps-Suche öffnen',p.maps)}${link('Web-Suche öffnen',p.web)}</div><h3>Reservierungsanfrage · nur Entwurf</h3><p class="preserve">${E(p.draft)}</p>${button('Entwurf kopieren','copy-draft',`data-index="${i}"`)} ${button('Entfernen','remove',`data-kind="chat" data-index="${i}"`)}</article>`;}).reverse().join('')||'<p class="small muted">Noch kein Plan. Zum Beispiel: „ruhiges Café mit Spaziergang“.</p>';}
 function actionLog(d){return (d.actionLog||[]).slice().reverse().map(x=>{const i=d.actionLog.indexOf(x);return `<article class="action-card ${x.done?'done':''}"><div class="row between"><span class="pill">${E({repair:'Reparatur',date:'Date',attention:'Aufmerksamkeit',talk:'Gespräch',self:'Ich arbeite an mir'}[x.kind]||'Action')}</span><span class="small muted">${E(x.date)}</span></div><h3>${E(x.title)}</h3><p>${E(x.note||'')}</p><div class="row wrap">${!x.done?button('Erledigt + Beweis gesetzt','done-action',`data-index="${i}"`,false):'<span class="pill success">Erledigt</span>'}${button('Entfernen','remove',`data-kind="actionLog" data-index="${i}"`)}</div></article>`;}).join('')||'<p class="small muted">Noch keine echte Handlung geloggt. Heute zählt ein kleiner Beweis.</p>';}
 function actionBoard(d,content={},now=new Date()){const stats=C.actionStats(d,now),daily=(content.daily||[])[C.rotation((content.daily||[]).length,now)]||{};return `<div class="command"><div><div class="eyebrow">Real Life Mode</div><h1>Weniger Kalender. Mehr Bewegung.</h1><p>${E(daily.action||daily.text||'Heute eine konkrete Handlung, die man im echten Leben merkt.')}</p></div><div class="score"><b>${E(stats.streak)}</b><span>Tage Streak</span></div></div><div class="metrics"><div><b>${E(stats.todayDone)}</b><span>heute erledigt</span></div><div><b>${E(stats.open)}</b><span>offen</span></div><div><b>${E(stats.done)}</b><span>gesamt bewiesen</span></div></div>${d.accountability.promise?`<div class="card hot"><div class="eyebrow">Verbindlichkeit</div><h3>${E(d.accountability.promise)}</h3><p class="small muted">Check-in: ${E(d.accountability.checkin||'selbst festlegen')} · Nächster Schritt: ${E(d.accountability.next||'noch offen')}</p></div>`:''}<div class="grid mission">${go('Heute liefern','today','Eine reale Aktion festlegen und abhaken')}${go('Date real machen','dates','Ort suchen, Plan bauen, Anfrage kopieren')}${go('Reparatur starten','trust','Konkrete Verantwortung statt Theorie')}${go('Aufmerksamkeit setzen','gestures','Nicht nur speichern – umsetzen')}</div>`;}
 function page(route,d,content={},now=new Date()){
  switch(route){
   case 'home':{return actionBoard(d,content,now)+`<div class="hero subdued"><div class="eyebrow">Dein täglicher Fokus · flexibel, nicht verpflichtend</div><h2>Liebe zeigt sich im Alltag.</h2><p>Kleine, echte Handlungen. Verlässlich statt perfekt. Heute geht es nicht darum, alles zu lösen – sondern sichtbar etwas zu tun.</p></div><div class="sectionhead"><div class="eyebrow">Dein privater Raum</div><h2>Bereiche</h2><p>Mehr Action, aber ohne Druck auf deine Frau.</p></div><div class="grid">${go('Intimität','intimacy','Zärtlichkeit und Nähe ohne Erwartungsdruck')}${go('Gespräche','connection','Zuhören, Rituale und ein Wochenimpuls')}${go('Aufmerksamkeiten','gestures','Wünsche und kleine Gesten')}${go('Date Planner','dates','Gemeinsame Zeit und freie Ortssuche')}${go('Vertrauen & Reparatur','trust','Eigene Verantwortung und konkrete Bitten')}${go('Erinnerungen & Zukunft','memories','Schöne Momente und gemeinsame Wünsche')}</div><div class="card space"><h3>Auch an morgen denken.</h3><div class="row wrap">${button('Persönliche Tage','go-special')}${button('Einstellungen & Backup','go-settings')}</div></div>`;}
   case 'intimacy':return heading('Nähe ohne Druck','Intimität.','Kein Ziel, das erreicht werden muss. Ein gemeinsamer Bereich, in dem Vertrauen, Zärtlichkeit und Wünsche wieder Platz bekommen können.')+`<div class="card"><div class="quote">„Nähe darf klein anfangen. Ein ehrliches Gespräch, eine liebevolle Geste, eine Berührung, die sich für beide gut anfühlt.“</div></div><div class="card" id="intimacyCard">${intimacyCard(d,content,now)}</div><div class="card"><h3>Mögliche erste Schritte</h3>${[['Präsenz','Ein Gespräch ohne Handy, bei dem du wirklich zuhörst und nicht sofort Lösungen anbietest.'],['Entlastung','Eine Aufgabe vollständig übernehmen – inklusive daran denken, planen und abschließen.'],['Zärtlichkeit fragen statt voraussetzen','Zum Beispiel: „Hättest du Lust auf eine Umarmung?“ Ein Nein wird ohne Diskussion respektiert.'],['Über Wünsche sprechen','Wenn es für euch beide passt: Was fühlt sich schön an? Was fehlt? Was ist gerade zu viel?']].map(([t,s])=>`<div class="item"><b>${E(t)}</b><p>${E(s)}</p></div>`).join('')}</div><div class="card"><h3>Was möchte ich besser verstehen?</h3>${note('intimacy1','Welche Situationen könnten gerade Energie nehmen?','intimacy.a',d.intimacy.a)}${note('intimacy2','Was könnte helfen, sich sicher, entspannt und begehrt zu fühlen?','intimacy.b',d.intimacy.b)}<p class="small muted">Notizen werden beim Tippen verschlüsselt gespeichert.</p></div><p class="footer-note">Körperliche und sexuelle Nähe braucht beiderseitiges Einverständnis. Die App misst keine Häufigkeit und setzt keine sexuellen Ziele. Keine Paartherapie; bei Angst, Gewalt oder Zwang steht persönliche Sicherheit vor gemeinsamen Übungen.</p>`;
   case 'connection':return heading('Emotional connection','Wieder näher.','Verbindung entsteht durch echtes Interesse, Zuhören und Verlässlichkeit – nicht durch ein perfektes Gespräch.')+`<div class="card"><div class="eyebrow">Wöchentliches Gespräch · 20 Minuten</div><h2>Einchecken, nicht abrechnen.</h2><p class="small muted">Beide dürfen sprechen und beide dürfen passen.</p>${['Was hat sich diese Woche liebevoll angefühlt?','Was war schwierig oder hat gefehlt? Beschreibe deine Wahrnehmung, ohne Schuldzuweisung.','Was beschäftigt dich gerade? Was brauchst du?','Was wäre nächste Woche eine kleine, realistische Verbesserung?'].map((x,i)=>`<div class="item"><b>${i+1}. ${E(x)}</b></div>`).join('')}</div><div class="card" id="weeklyCard">${weekly(content,now)}</div><div class="card"><h3>Gesprächsnotizen</h3>${note('talkNotes','Was möchte ich beim nächsten Gespräch ansprechen?','notes',d.notes)}<p class="small muted">Automatisch verschlüsselt gespeichert. Nichts wird verschickt.</p></div>`;
   case 'gestures':return heading('Mit Aufmerksamkeit','Kleine Zeichen.','Merke dir Wünsche. Gute Überraschungen entstehen daraus, dass du zuhörst.')+collectionForm('gifts','Geschenk oder Aufmerksamkeit notieren');
   case 'trust':return heading('Vertrauen & Reparatur','Verantwortung beginnt bei mir.','Private Reflexion, kein Urteil über den anderen Menschen. Beobachtung statt Etiketten, eine Bitte statt einer Forderung.')+`<div class="card"><h3>Ein ruhiger nächster Schritt</h3>${note('trustObservation','Was habe ich konkret beobachtet – ohne Motive zu unterstellen?','trust.observation',d.trust.observation)}${note('trustResponsibility','Welchen eigenen Anteil oder welche Verantwortung übernehme ich?','trust.responsibility',d.trust.responsibility)}${note('trustRequest','Welche kleine, konkrete Bitte möchte ich stellen? Ein Nein bleibt möglich.','trust.request',d.trust.request)}<p class="small muted">Automatisch privat gespeichert. Bei eskalierenden Gesprächen erst eine Pause vereinbaren. Keine Schuldlisten, Diagnosen oder Beziehungspunkte.</p></div>`;
   case 'memories':return heading('Erinnerungen & Zukunft','Was bleibt. Was wachsen darf.','Schöne Momente festhalten. Wünsche besprechen, ohne daraus Verpflichtungen zu machen.')+collectionForm('memories','Eine Erinnerung festhalten')+collectionForm('goals','Ein Zukunftswunsch');
   case 'today':return heading('Action Cockpit','Heute sichtbar machen.','Nicht sammeln, sondern handeln. Eine kleine reale Aktion, ein Beweis, ein kurzer Check-in. Alles bleibt optional – aber sichtbar.')+`<div class="card hot"><h3>Heute liefern</h3><form data-form="action"><label for="actionTitle">Konkrete Handlung</label><input id="actionTitle" name="title" maxlength="500" required placeholder="z. B. Babysitter klären, Tisch anfragen, 20 Minuten zuhören"><div class="formrow"><div><label for="actionKind">Art</label><select id="actionKind" name="kind"><option value="date">Date</option><option value="attention">Aufmerksamkeit</option><option value="repair">Reparatur</option><option value="talk">Gespräch</option><option value="self">Ich arbeite an mir</option></select></div><div><label for="actionNote">Beweis / nächster Schritt</label><input id="actionNote" name="note" maxlength="1000" placeholder="woran merke ich, dass es passiert ist?"></div></div><button class="btn" type="submit">Zur heutigen Action machen</button></form></div><div class="card"><h3>Accountability</h3><form data-form="accountability"><label for="promise">Mein Versprechen bis heute Abend</label><input id="promise" name="promise" maxlength="1000" value="${E(d.accountability.promise)}"><div class="formrow"><div><label for="checkin">Check-in Zeit</label><input id="checkin" name="checkin" maxlength="200" value="${E(d.accountability.checkin)}"></div><div><label for="blocker">Was blockiert mich?</label><input id="blocker" name="blocker" maxlength="1000" value="${E(d.accountability.blocker)}"></div></div><label for="next">Nächster konkreter Schritt</label><input id="next" name="next" maxlength="1000" value="${E(d.accountability.next)}"><button class="btn space" type="submit">Verbindlich speichern</button></form></div><div class="card"><h3>Action Log</h3><div id="actionLog">${actionLog(d)}</div></div><div class="card"><h3>Abendlicher Check-in</h3>${note('reflection','Was habe ich heute konkret getan oder bewusst gelassen?','reflection.today',d.reflection.today)}${note('noticed','Was habe ich neu wahrgenommen?','reflection.noticed',d.reflection.noticed)}</div>`;
   case 'special':return heading('Nicht vergessen','Besondere Tage.','Konfiguriere eure eigenen jährlichen Daten. Es sind keine persönlichen Namen oder Geburtstage vorgegeben.')+collectionForm('annual','Jährlichen Tag hinzufügen')+`<div class="card"><h3>Erinnerungen im eigenen Kalender</h3><p class="small muted">ICS enthält datierte Dates und den nächsten jährlichen Termin mit Erinnerung einen Tag vorher. Datei selbst in die Kalender-App importieren; deren Einstellungen entscheiden über Hinweise. Kein Push aus dieser App. Der Kalenderexport ist bewusst unverschlüsselt und kann persönliche Notizen enthalten.</p>${button('Kalenderdatei exportieren (.ics)','calendar')}</div>`;
   case 'dates':return heading('Gemeinsame Zeit','Date Planner.','Neue Erlebnisse, bewusst geplante Zeit und ein Budget, das zu eurem Alltag passt.')+collectionForm('dates','Neues Date planen')+`<div class="card"><h3>Orte selbst entdecken</h3><form data-form="maps"><label for="mapsQuery">Wonach möchtest du suchen?</label><input id="mapsQuery" name="query" required maxlength="500" placeholder="Ruhiges Café oder Kochkurs"><label for="mapsCity">Stadt</label><input id="mapsCity" name="city" value="${E(d.prefs.city)}" required maxlength="200"><button class="btn space" type="submit">Suchlinks vorbereiten</button></form><p class="small muted">Keine externen Karten vor deiner Entscheidung. Beim Öffnen einer Suche oder Laden der Karte erhält Google Suchtext und IP-Adresse. Karten können Cookies verwenden. Keine Abrechnungs-API, keine automatische Standortfreigabe.</p><div id="mapsResult"></div><div id="mapEmbed"></div></div><div class="card"><div class="eyebrow">Planungshelfer – lokal, keine KI</div><h2>Eine Idee. Ein konkreter Plan.</h2><p class="small muted">Regelbasiert auf diesem Gerät. Keine echten Ortsergebnisse, keine geprüfte Live-Verfügbarkeit, keine Buchung und kein Versand. Private Gesprächs- und Intimitätsnotizen fließen nicht in Suchen ein. Nur dein hier eingegebener Suchtext wird beim ausdrücklichen Öffnen eines Links an Google übertragen.</p><form data-form="helper"><label for="helperQuery">Dein Wunsch / deine Frage</label><input id="helperQuery" name="query" required maxlength="500" placeholder="Ein ruhiges Abendessen mit Spaziergang"><div class="formrow"><div><label for="helperCity">Stadt</label><input id="helperCity" name="city" required maxlength="200" value="${E(d.prefs.city)}"></div><div><label for="helperBudget">Budget (€)</label><input id="helperBudget" name="budget" type="number" min="0" max="100000000" step="0.01" value="50"></div></div><label for="helperWhen">Wann?</label><input id="helperWhen" name="when" maxlength="300" placeholder="Samstag, 18 Uhr"><button class="btn space" type="submit">Lokal planen</button></form><div id="chatList">${chat(d)}</div></div><div class="card"><h3>Kalender statt Fake-Push</h3><p class="small muted">Optionaler unverschlüsselter Export deiner Dates und persönlichen Tage. Selbst im Kalender importieren.</p>${button('ICS exportieren','calendar')}</div>`;
   case 'settings':return heading('Dein privater Bereich','Einstellungen.','Kostenlos, lokal und für eine Person. Kein Konto, keine Synchronisierung, keine KI-Verbindung.')+`<div class="card"><h3>Dein Rhythmus</h3><label for="cityPreference">Standardstadt</label><input id="cityPreference" data-bind="prefs.city" maxlength="200" value="${E(d.prefs.city)}"><label for="cadence">Intimitätsimpuls wechseln</label><select id="cadence" data-bind="prefs.cadence"><option value="1" ${d.prefs.cadence===1?'selected':''}>Jeden Tag</option><option value="2" ${d.prefs.cadence===2?'selected':''}>Alle zwei Tage</option></select><p class="small muted">Tägliche und wöchentliche Impulse wechseln beim Öffnen anhand des lokalen Datums, nicht durch Hintergrundabrufe.</p></div><form class="card" data-form="budget"><h3>Monatsrahmen</h3><div class="formrow"><div><label for="budgetMin">Minimum (€)</label><input id="budgetMin" name="min" type="number" min="0" max="100000000" step="0.01" required value="${E(d.budgetMin)}"></div><div><label for="budgetMax">Maximum (€)</label><input id="budgetMax" name="max" type="number" min="0" max="100000000" step="0.01" required value="${E(d.budgetMax)}"></div></div><button class="btn space" type="submit">Budget speichern</button></form><div class="card"><h3>Verschlüsselte Datensicherung</h3><p class="small muted">Nur verschlüsselte Backups werden exportiert. Bewahre das zugehörige Passwort getrennt auf. Ohne Passwort gibt es keine Wiederherstellung. Browserdaten können gelöscht werden; sichere regelmäßig.</p>${button('Verschlüsseltes Backup exportieren','export')}<form data-form="import" class="space"><label for="importFile">Backup-Datei</label><input type="file" id="importFile" accept="application/json,.json" required><label for="sourcePassword">Passwort des verschlüsselten Backups</label><input type="password" id="sourcePassword" autocomplete="off"><label class="checkline"><input id="legacyConsent" type="checkbox"> Ich möchte ausdrücklich ein altes unverschlüsseltes JSON-Backup importieren. Achtung: Diese Quelldatei enthält Klartext.</label><button class="btn space" type="submit">Prüfen & importieren</button></form></div><div class="card"><h3>Privat heißt auch: bewusst sperren.</h3><p class="small muted">Sperre nach fünf Minuten ohne Aktivität sowie beim Wechsel in den Hintergrund. Offene Formular-Entwürfe werden beim Sperren verworfen; gespeicherte Notizen werden vorher bestmöglich geschrieben. Das Betriebssystem kann Hintergrundarbeit abbrechen. Verschlüsselung schützt gespeicherte Daten, nicht ein entsperrtes Gerät, manipulierten Website-Code oder Browser-Erweiterungen.</p>${button('Jetzt sperren','lock')} ${button('Speicherung erneut versuchen','retry')}</div>`;
   default:return '';
  }
 }
 const routes=['home','today','dates','gestures','connection','intimacy','trust','memories','special','settings'];
 function mount(env={}){
  const doc=env.document||root.document,win=env.window||root,storage=env.storage||root.localStorage,vault=env.vault||new root.USVault(storage),content=env.content||root.USContent||{},later=env.setTimeout||root.setTimeout,cancel=env.clearTimeout||root.clearTimeout;
  const el=id=>doc.getElementById(id);let timer,toastTimer,epoch=0,authBusy=false,current='home';
  const session=new Session(vault,storage,status=>{const target=el('saveStatus');if(session.state&&target)target.textContent=status;});
  const ui={session,locked:Promise.resolve()};
  function toast(message){el('toast').textContent=message;el('toast').style&&(el('toast').style.display='block');cancel(toastTimer);toastTimer=later(()=>{if(el('toast').style)el('toast').style.display='none';},4500);}
  function gate(message=''){
   const exists=vault.exists();el('gate').hidden=false;el('lockButton').hidden=true;el('navigation').hidden=true;
   el('gate').innerHTML=`<div class="hero"><div class="eyebrow">Lokal · verschlüsselt · nur für dich</div><h1>Ein sicherer Raum<br>für Verbindung.</h1><p>${exists?'Deine privaten Inhalte bleiben verborgen, bis du entsperrst.':'Lege ein Passwort für deinen privaten Raum fest. Vorhandene gültige Altdaten werden erst nach erfolgreicher Verschlüsselung übernommen.'}</p><form data-form="gate"><label for="password">${exists?'Passwort':'Neues Passwort · mindestens 12 Zeichen'}</label><input id="password" name="password" type="password" required ${exists?'':'minlength="12"'} autocomplete="${exists?'current-password':'new-password'}">${exists?'':'<label for="repeatPassword">Passwort wiederholen</label><input id="repeatPassword" name="repeat" type="password" minlength="12" required autocomplete="new-password"><p class="small"><b>Keine Wiederherstellung:</b> Ohne Passwort sind deine Daten und Backups nicht wiederherstellbar. Bitte Passwort sicher aufbewahren.</p>'}<button id="gateSubmit" class="btn" type="submit">${exists?'Entsperren':'Privaten Raum einrichten'}</button><p id="gateStatus" class="gate-status" role="status">${E(message)}</p></form></div><p class="gate-footer">Einzelperson-App ohne Cloud und ohne Konto. Automatische Sperre nach 5 Minuten ohne Aktivität und beim Hintergrundwechsel. Kein Schutz vor jemandem, der dein entsperrtes Gerät nutzt.</p>`;
  }
  function activity(){if(session.state&&!doc.hidden){cancel(timer);timer=later(()=>lock(),300000);}}
  function renderAll(route='home'){
   el('privateArea').innerHTML=`<div class="save-line"><span id="saveStatus" role="status" aria-live="polite">Verschlüsselt gespeichert</span>${button('Erneut versuchen','retry')}</div>`+routes.map(r=>`<section class="section" data-page="${r}" id="page-${r}" hidden aria-label="${E({home:'Start',today:'Tagesplan',dates:'Date Planner',gestures:'Aufmerksamkeiten',connection:'Gespräche',intimacy:'Intimität',trust:'Vertrauen und Reparatur',memories:'Erinnerungen und Zukunft',special:'Persönliche Tage',settings:'Einstellungen'}[r])}">${page(r,session.state,content)}</section>`).join('');
   el('privateArea').hidden=false;el('gate').innerHTML='';el('gate').hidden=true;el('lockButton').hidden=false;el('navigation').hidden=false;
   for(const k of ['dates','gifts','memories','goals','annual'])el(k+'List').innerHTML=list(k,session.state);
   show(route);activity();
  }
  function show(route){if(!session.state||!routes.includes(route))return;current=route;
   doc.querySelectorAll('[data-page]').forEach(x=>{x.hidden=x.dataset.page!==route;x.classList.toggle('active',x.dataset.page===route);});
   doc.querySelectorAll('#navigation [data-go]').forEach(x=>{const active=x.dataset.go===route;x.classList.toggle('active',active);if(active)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});
   if(route==='connection')el('weeklyCard').innerHTML=weekly(content);
   if(route==='intimacy')el('intimacyCard').innerHTML=intimacyCard(session.state,content);
   if(route==='home')el('page-home').innerHTML=page('home',session.state,content);
   const h=el('page-'+route).querySelector('h1');if(h)h.focus({preventScroll:true});win.scrollTo?.(0,0);activity();
  }
  async function authenticate(password,repeat=''){
   if(authBusy||session.busy)return;authBusy=true;const token=++epoch;el('gateSubmit').disabled=true;el('gateStatus').textContent='Wird geöffnet …';
   el('password').value='';if(el('repeatPassword'))el('repeatPassword').value='';
   try{await ui.locked;if(vault.exists())await session.unlock(password);else await session.setup(password,repeat);password=repeat='';
    if(token!==epoch||doc.hidden){await session.lock();return;}renderAll();
   }catch(error){gate(error.message||'Öffnen fehlgeschlagen.');}finally{authBusy=false;if(el('gateSubmit'))el('gateSubmit').disabled=false;}
  }
  function lock(){epoch++;mapRequest=null;cancel(timer);el('privateArea').hidden=true;el('privateArea').innerHTML='';el('toast').textContent='';
   ui.locked=session.lock().then(()=>gate()).catch(()=>gate('Gesperrt. Letzte Änderungen konnten nicht gespeichert werden; der letzte erfolgreiche Speicherstand bleibt erhalten.'));gate('Wird sicher gesperrt …');return ui.locked;
  }
  function input(target){if(!session.state||session.busy)return;const bind=target.dataset?.bind;
   const allowed=['notes','reflection.today','reflection.noticed','intimacy.a','intimacy.b','trust.observation','trust.responsibility','trust.request','prefs.city','prefs.cadence'];
   if(!allowed.includes(bind))return;
   try{session.change(d=>{const parts=bind.split('.'),value=bind==='prefs.cadence'?Number(target.value):target.value;if(parts.length===1)d[bind]=value;else d[parts[0]][parts[1]]=value;});
    if(bind==='prefs.city'){el('mapsCity').value=session.state.prefs.city;el('helperCity').value=session.state.prefs.city;}
   }catch{toast('Bitte einen gültigen Wert eingeben. Die letzte gültige Fassung bleibt gespeichert.');}
  }
  const confirm=env.confirm||root.confirm?.bind(root)||(()=>false);
  const value=(form,name)=>form.elements.namedItem(name)?.value??'';
  function refresh(kind){if(!session.state)return;if(kind==='tasks')el('taskList').innerHTML=tasks(session.state);else if(kind==='chat')el('chatList').innerHTML=chat(session.state);else if(kind==='actionLog')el('actionLog').innerHTML=actionLog(session.state);else el(kind+'List').innerHTML=list(kind,session.state);}
  function resetForm(kind){const form=el(kind+'Form');form.reset();delete form.dataset.editIndex;delete form.dataset.dirty;el(kind+'FormTitle').textContent='Neuen Eintrag speichern';}
  function toggleTask(index,checked){if(!Number.isInteger(index)||!session.state?.tasks[index])return;session.change(d=>d.tasks[index].done=!!checked);}
  let mapRequest=null,importBusy=false;
  async function importFile(){
   if(importBusy)return;importBusy=true;const token=epoch,passwordField=el('sourcePassword');let password=passwordField.value;passwordField.value='';
   try{
    const file=el('importFile').files?.[0];if(!file)throw new Error('Bitte eine Backup-Datei auswählen.');if(file.size>10*1024*1024)throw new Error('Die Backup-Datei darf maximal 10 MiB groß sein.');
    const text=await file.text();if(new TextEncoder().encode(text).length>10*1024*1024)throw new Error('Die Backup-Datei darf maximal 10 MiB groß sein.');
    const parsed=JSON.parse(text);let candidate;
    if(parsed&&typeof parsed==='object'&&('ciphertext' in parsed||'cipher' in parsed||'kdf' in parsed))candidate=await (env.USVault||root.USVault).readBackup(text,password);
    else{if(!el('legacyConsent').checked)throw new Error('Unverschlüsselte Altdaten benötigen deine ausdrückliche Zustimmung.');candidate=parsed;}
    password='';candidate=C.normalize(candidate);
    if(token!==epoch||!session.state||doc.hidden)return;
    if(!confirm('Geprüftes Backup importieren und ALLE bisherigen gespeicherten Inhalte überschreiben? Nicht gespeicherte Formularentwürfe werden verworfen.'))return;
    await session.replace(candidate);if(token!==epoch||doc.hidden){await session.lock();return;}
    mapRequest=null;renderAll('settings');toast('Import erfolgreich – verschlüsselt gespeichert.');
   }finally{password='';passwordField.value='';if(el('sourcePassword'))el('sourcePassword').value='';importBusy=false;}
  }
  async function submit(form){
   if(form.dataset.form==='gate')return authenticate(el('password').value,el('repeatPassword')?.value||'');
   if(!session.state||session.busy)return;
   try{
    const kind=form.dataset.kind,type=form.dataset.form;
    if(type==='import'){await importFile();}
    else if(type==='collection'){
     if(!['dates','gifts','memories','goals','annual'].includes(kind))return;
     const title=value(form,'title').trim();if(!title)throw new Error('Bitte einen Titel eingeben.');
     const item=kind==='annual'?{title,day:value(form,'day').slice(5)}:{title,note:value(form,'note')};
     if(['dates','memories','goals'].includes(kind))item.when=value(form,'when');
     if(['dates','gifts'].includes(kind))item.cost=value(form,'cost');if(kind==='gifts')item.occasion=value(form,'occasion');
     session.put(kind,form.dataset.editIndex===undefined?null:Number(form.dataset.editIndex),item);resetForm(kind);refresh(kind);toast('Übernommen – wird verschlüsselt gespeichert.');
    }else if(type==='task'){
     const title=value(form,'title').trim();if(!title)return;session.change(d=>d.tasks.push({id:`task-${Date.now()}-${d.tasks.length}`,t:title,done:false}));form.reset();refresh('tasks');
    }else if(type==='action'){
     const title=value(form,'title').trim(),kind=value(form,'kind')||'self',note=value(form,'note').trim();if(!title||title.length>500||note.length>1000||!['repair','date','attention','talk','self'].includes(kind))throw new Error('Bitte eine konkrete gültige Action eingeben.');
     session.change(d=>d.actionLog.push({id:`action-${Date.now()}-${d.actionLog.length}`,date:C.todayISO(),kind,title,note,done:false}));form.reset();refresh('actionLog');toast('Action gesetzt – jetzt zählt der echte Schritt.');
    }else if(type==='accountability'){
     session.change(d=>{d.accountability={promise:value(form,'promise').trim(),checkin:value(form,'checkin').trim(),blocker:value(form,'blocker').trim(),next:value(form,'next').trim()};});toast('Verbindlichkeit gespeichert.');
    }else if(type==='helper'){
     const request={query:value(form,'query').trim(),city:value(form,'city').trim(),budget:value(form,'budget'),when:value(form,'when').trim()};
     if(!request.city||request.city.length>200||request.query.length>500||request.when.length>300)throw new Error('Bitte gültigen Suchtext und Stadt eingeben.');
     C.plan(request);session.change(d=>d.chat.push(request));refresh('chat');toast('Plan lokal erstellt – nichts versendet.');
    }else if(type==='maps'){
     const query=value(form,'query').trim(),city=value(form,'city').trim();if(!query||!city||query.length>500||city.length>200)throw new Error('Bitte Suchtext und Stadt eingeben (max. 500 / 200 Zeichen).');
     mapRequest={query,city};el('mapEmbed').innerHTML='';el('mapsResult').innerHTML=link('Maps-Suche öffnen',C.mapsSearch(query,city))+' '+button('Einverstanden – Google-Karte laden','load-map');
    }else if(type==='budget'){
     const min=Number(value(form,'min')),max=Number(value(form,'max'));session.change(d=>{d.budgetMin=min;d.budgetMax=max;});toast('Budget übernommen.');
    }
   }catch(error){toast(error.message||'Ungültige Eingabe.');}
  }
  function download(text,type,name){const urls=env.URL||root.URL,BlobType=env.Blob||root.Blob,url=urls.createObjectURL(new BlobType([text],{type})),a=doc.createElement('a');a.href=url;a.download=name;doc.body.appendChild(a);try{a.click();}finally{a.remove();later(()=>urls.revokeObjectURL(url),1000);}}
  async function action(target){
   const {action:a,kind}=target.dataset,index=target.dataset.index===undefined?null:Number(target.dataset.index);
   if(a==='lock')return lock();if(!session.state||session.busy)return;
   try{
    if(a==='go-special')return show('special');if(a==='go-settings')return show('settings');
    if(a==='load-map'&&mapRequest)el('mapEmbed').innerHTML=`<iframe title="Google Maps – freiwillig geladene Ortssuche" referrerpolicy="no-referrer" loading="lazy" src="${E(C.safeURL(C.mapsEmbed(mapRequest.query,mapRequest.city)))}"></iframe>`;
    if(a==='copy-draft'){
     if(!Number.isInteger(index)||!session.state.chat[index])throw new Error('Ungültiger Entwurf.');
     const draft=C.plan(session.state.chat[index]).draft,token=epoch;
     try{const clipboard=(env.navigator||root.navigator)?.clipboard;if(!clipboard?.writeText)throw new Error();await clipboard.writeText(draft);if(token===epoch&&session.state)toast('Entwurf kopiert – nichts versendet.');}
     catch{if(token===epoch&&session.state){toast('Zwischenablage nicht verfügbar. Bitte manuell kopieren.');cancel(toastTimer);el('toast').innerHTML=`<label for="copyDraftFallback">Zwischenablage nicht verfügbar – bitte manuell kopieren:</label><textarea id="copyDraftFallback" readonly>${E(draft)}</textarea>`;el('copyDraftFallback')?.select?.();}}
    }
    if(a==='export'){const token=epoch;await session.flush();if(token!==epoch||!session.state)return;download(vault.exportBackup(),'application/json','project-us-verschluesselt.json');toast('Verschlüsseltes Backup exportiert. Passwort getrennt aufbewahren.');}
    if(a==='calendar'){download(C.calendar(session.state.dates,session.state.annual),'text/calendar;charset=utf-8','project-us-kalender.ics');toast('Kalenderdatei unverschlüsselt exportiert – bitte selbst im Kalender importieren.');}
    if(a==='retry'){session.retry();await session.flush();toast('Verschlüsselt gespeichert.');}
    if(a==='next-intimacy'){session.change(d=>d.prefs.intimacyOffset++);el('intimacyCard').innerHTML=intimacyCard(session.state,content);}
    if(a==='reset-tasks'){session.change(d=>d.tasks.forEach(t=>t.done=false));refresh('tasks');}
    if(a==='done-action'){if(!Number.isInteger(index)||!session.state.actionLog[index])throw new Error('Ungültige Action.');session.change(d=>d.actionLog[index].done=true);refresh('actionLog');toast('Erledigt. Das ist der Unterschied zwischen App und echtem Leben.');}
    if(a==='cancel-edit'&&['dates','gifts','memories','goals','annual'].includes(kind))resetForm(kind);
    if(a==='edit'&&['dates','gifts','memories','goals','annual'].includes(kind)&&Number.isInteger(index)){
     const item=session.state[kind][index],form=el(kind+'Form');if(!item)return;
     if(form.dataset.dirty&&!confirm('Nicht gespeicherten Formularentwurf durch diesen Eintrag ersetzen?'))return;
     for(const [key,val]of Object.entries(item)){const field=form.elements.namedItem(key);if(field)field.value=key==='day'?'2000-'+val:val;}
     form.dataset.editIndex=String(index);delete form.dataset.dirty;el(kind+'FormTitle').textContent='Eintrag bearbeiten';form.elements.namedItem('title')?.focus?.();
    }
    if(a==='remove'&&confirm('Diesen gespeicherten Eintrag entfernen?')){
     session.remove(kind,index);if(['dates','gifts','memories','goals','annual'].includes(kind)){const form=el(kind+'Form'),editing=Number(form.dataset.editIndex);if(form.dataset.editIndex!==undefined){if(editing===index)resetForm(kind);else if(editing>index)form.dataset.editIndex=String(editing-1);}}refresh(kind);
    }
   }catch(error){toast(error.message||'Aktion fehlgeschlagen.');}
  }
  ui.authenticate=authenticate;ui.lock=lock;ui.show=show;ui.input=input;ui.submit=submit;ui.action=action;ui.toggleTask=toggleTask;
  doc.addEventListener('submit',e=>{if(e.target.dataset.form){e.preventDefault();submit(e.target);}});
  doc.addEventListener('input',e=>{activity();const form=e.target.closest?.('form[data-form="collection"]');if(form)form.dataset.dirty='true';input(e.target);});
  doc.addEventListener('change',e=>{if(e.target.dataset.bind)input(e.target);if(e.target.dataset.task!==undefined)toggleTask(Number(e.target.dataset.task),e.target.checked);});
  doc.addEventListener('click',e=>{activity();const target=e.target.closest?.('[data-go], [data-action]');if(!target)return;if(target.dataset.go)show(target.dataset.go);else action(target);});
  for(const name of ['pointerdown','keydown','scroll'])doc.addEventListener(name,activity,{passive:true});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)lock();});win.addEventListener?.('pagehide',()=>lock());
  gate();return ui;
 }
 let instance,booted=false;
 function boot(){
  if(booted)return instance;booted=true;
  try{
   if(!root.isSecureContext||!root.crypto?.subtle)throw new Error('Bitte über HTTPS oder localhost öffnen. Sichere Verschlüsselung ist hier nicht verfügbar.');
   if(!C||!root.USVault||!root.USContent)throw new Error('Eine lokale Komponente fehlt. Bitte die App vollständig neu laden.');
   const storage=root.localStorage;storage.getItem('project-us-vault-v1');
   instance=mount({storage});
   if(root.navigator?.serviceWorker)Promise.resolve().then(()=>root.navigator.serviceWorker.register('sw.js')).catch(()=>{root.document.getElementById('toast').textContent='Offline-Einrichtung fehlgeschlagen. Die App bleibt online nutzbar; bitte später neu laden.';const style=root.document.getElementById('toast').style;if(style)style.display='block';});
  }catch(error){const gate=root.document.getElementById('gate');gate.hidden=false;gate.textContent=/HTTPS|Komponente/.test(error.message)?error.message:'Der lokale Speicher ist nicht verfügbar. Bitte Browser-Speicher erlauben und neu laden.';}
  return instance;
 }
 const api={Session,page,mount,boot};root.USApp=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();}
})(globalThis);
