/* Local encryption only. Losing the password means losing access to the data. */
(function(root){
  'use strict';
  const STORAGE_KEY='project-us-vault-v1', LEGACY_KEY='project-us-v1';
  const ITERATIONS=600000, AAD=new TextEncoder().encode('PROJECT-US:VAULT:1');
  const encode=bytes=>btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
  const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
  const MAX_BYTES=10*1024*1024;
  function envelope(text){
    try {
      if(typeof text!=='string' || text.length>MAX_BYTES || new TextEncoder().encode(text).length>MAX_BYTES) throw new Error();
      const value=JSON.parse(text);
      const fields=['version','kdf','hash','iterations','cipher','salt','iv','ciphertext'];
      if(!value || Array.isArray(value) || typeof value!=='object' || Object.keys(value).length!==fields.length || !fields.every(k=>Object.hasOwn(value,k))) throw new Error();
      if(value.version!==1 || value.kdf!=='PBKDF2' || value.hash!=='SHA-256' || value.iterations!==ITERATIONS || value.cipher!=='AES-GCM') throw new Error();
      for(const field of ['salt','iv','ciphertext']) {
        const encoded=value[field];
        if(typeof encoded!=='string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) throw new Error();
        const bytes=decode(encoded);
        if(encode(bytes)!==encoded || (field==='salt' && bytes.length!==16) || (field==='iv' && bytes.length!==12) || (field==='ciphertext' && bytes.length<18)) throw new Error();
      }
      return value;
    } catch (_) { throw new Error('Ungültiges Backup-Format oder nicht unterstützte Tresor-Daten (maximal 10 MiB).'); }
  }
  function isPlain(value){return value!==null && typeof value==='object' && (Object.getPrototypeOf(value)===Object.prototype || Object.getPrototypeOf(value)===null);}
  function snapshot(state){
    try {
      if(!isPlain(state)) throw new Error();
      const text=JSON.stringify(state),copy=JSON.parse(text);
      if(!isPlain(copy)) throw new Error();
      // Leave space for base64 expansion, authentication tag and envelope metadata.
      if(new TextEncoder().encode(text).length>Math.floor((MAX_BYTES-1024)*3/4)-16) throw new Error();
      return copy;
    } catch (_) { throw new Error('Die Daten müssen ein JSON-speicherbares Objekt sein und in ein Backup von maximal 10 MiB passen.'); }
  }
  async function derive(password,salt){
    if(typeof password!=='string' || password.length<12 || password.length>1024) throw new Error('Das Passwort muss 12 bis 1024 Zeichen lang sein.');
    const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function encrypt(key,salt,state){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD,tagLength:128},key,new TextEncoder().encode(JSON.stringify(state)));
    return JSON.stringify({version:1,kdf:'PBKDF2',hash:'SHA-256',iterations:ITERATIONS,cipher:'AES-GCM',salt:encode(salt),iv:encode(iv),ciphertext:encode(new Uint8Array(ciphertext))});
  }
  async function decrypt(envelope,password){
    const salt=decode(envelope.salt),key=await derive(password,salt);
    const plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(envelope.iv),additionalData:AAD,tagLength:128},key,decode(envelope.ciphertext));
    return {state:snapshot(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plaintext))),key,salt};
  }
  class USVault {
    #storage; #key=null; #salt=null; #queue=Promise.resolve(); #epoch=0; #last=null;
    constructor(storage=root.localStorage){this.#storage=storage;}
    exists(){return this.#storage.getItem(STORAGE_KEY)!==null;}
    get unlocked(){return this.#key!==null;}
    async setup(password,state){
      if(typeof password!=='string' || password.length<12 || password.length>1024) throw new Error('Das Passwort muss 12 bis 1024 Zeichen lang sein.');
      if(this.exists()) throw new Error('Ein verschlüsselter Tresor ist bereits vorhanden.');
      const copy=snapshot(state),epoch=this.#epoch;
      const salt=crypto.getRandomValues(new Uint8Array(16)),key=await derive(password,salt);
      const text=await encrypt(key,salt,copy);
      if(epoch!==this.#epoch) throw new Error('Der Tresor ist gesperrt; Einrichtung wurde abgebrochen.');
      if(this.exists()) throw new Error('Ein verschlüsselter Tresor ist bereits vorhanden.');
      let legacy;
      try {
        legacy=this.#storage.getItem(LEGACY_KEY);
        this.#storage.setItem(STORAGE_KEY,text);
        if(this.#storage.getItem(STORAGE_KEY)!==text) throw new Error();
        if(legacy!==null) {
          this.#storage.removeItem(LEGACY_KEY);
          if(this.#storage.getItem(LEGACY_KEY)!==null) throw new Error();
        }
      } catch (_) {
        this.lock();
        try {
          if(legacy!==undefined && legacy!==null) this.#storage.setItem(LEGACY_KEY,legacy);
          this.#storage.removeItem(STORAGE_KEY);
          if(this.#storage.getItem(STORAGE_KEY)!==null || (legacy!==undefined && this.#storage.getItem(LEGACY_KEY)!==legacy)) throw new Error();
        } catch (_) { throw new Error('Speicherfehler: Rücknahme nicht bestätigt. Bitte vorhandene Daten sichern und den Speicher prüfen.'); }
        throw new Error('Der Tresor konnte nicht sicher gespeichert werden. Die bisherigen Daten bleiben erhalten.');
      }
      this.#key=key; this.#salt=salt; this.#last=text;
      return copy;
    }
    async unlock(password){
      this.lock();
      const epoch=this.#epoch;
      try {
        const stored=this.#storage.getItem(STORAGE_KEY);
        const result=await decrypt(envelope(stored),password);
        if(this.#storage.getItem(STORAGE_KEY)!==stored) throw new Error();
        if(epoch!==this.#epoch) throw new Error();
        this.#key=result.key; this.#salt=result.salt; this.#last=stored;
        return result.state;
      } catch (_) { throw new Error('Der Tresor konnte nicht entschlüsselt werden. Bitte Passwort und Daten prüfen.'); }
    }
    async save(state){
      if(!this.#key) throw new Error('Der Tresor ist gesperrt.');
      const copy=snapshot(state),key=this.#key,salt=this.#salt,epoch=this.#epoch;
      const operation=this.#queue.then(async()=>{
        if(epoch!==this.#epoch) throw new Error('Der Tresor ist gesperrt; Speichern wurde abgebrochen.');
        const text=await encrypt(key,salt,copy);
        if(epoch!==this.#epoch) throw new Error('Der Tresor ist gesperrt; Speichern wurde abgebrochen.');
        const commit=async()=>{
        let previous;
        try { previous=this.#storage.getItem(STORAGE_KEY); }
        catch (_) { throw new Error('Der Tresor konnte nicht sicher gespeichert werden. Bitte den Speicher prüfen.'); }
        if(epoch!==this.#epoch) throw new Error('Der Tresor ist gesperrt.');
        if(previous!==this.#last) throw new Error('Konflikt: Daten wurden in einem anderen Fenster geändert. Bitte sperren und erneut entsperren, bevor du weiterarbeitest. Diese Änderung wurde nicht gespeichert.');
        try {
          this.#storage.setItem(STORAGE_KEY,text);
          if(this.#storage.getItem(STORAGE_KEY)!==text) throw new Error();
        } catch (_) {
          // A backend may mutate storage before throwing; always verify rollback.
          try {
            if(previous===null) this.#storage.removeItem(STORAGE_KEY);
            else this.#storage.setItem(STORAGE_KEY,previous);
          } catch (_) { /* Readback below decides whether rollback succeeded. */ }
          try {
            if(this.#storage.getItem(STORAGE_KEY)!==previous) throw new Error();
          } catch (_) { throw new Error('Speicherfehler: Rücknahme nicht bestätigt. Bitte vorhandene Daten sichern und den Speicher prüfen.'); }
          throw new Error('Der Tresor konnte nicht sicher gespeichert werden. Die bisherigen Daten bleiben erhalten.');
        }
        this.#last=text;
        };
        if(root.navigator?.locks?.request) return root.navigator.locks.request('project-us-vault-writer',commit);
        return commit();
      });
      this.#queue=operation.catch(()=>{});
      return operation;
    }
    exportBackup(){const text=this.#storage.getItem(STORAGE_KEY); envelope(text); return text;}
    static async readBackup(text,password){
      try { return (await decrypt(envelope(text),password)).state; }
      catch (_) { throw new Error('Das Backup konnte nicht entschlüsselt werden. Bitte Passwort und Datei prüfen.'); }
    }
    lock(){this.#epoch++;this.#key=null;this.#salt=null;this.#last=null;}
  }
  root.USVault=USVault;
  if(typeof module!=='undefined' && module.exports) module.exports=USVault;
})(globalThis);
