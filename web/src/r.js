/* ===================== Plug-ins (eigene Erweiterungen) ===================== */
var PLUG={list:[],loaded:{},menu:[],filters:[]};
function plGet(){try{return JSON.parse(localStorage.getItem('dtmPlugins')||'[]')}catch(e){return[]}}
function plSet(a){try{localStorage.setItem('dtmPlugins',JSON.stringify(a))}catch(e){toast('Plug-in zu groß zum Speichern')}}
const PLUGIN_API_DOC=`DTM Kreativ-Studio – Plug-in-Schnittstelle (JavaScript)
Ein Plug-in ist reines JavaScript. Es bekommt das Objekt DTM und ruft dessen Funktionen auf. Kein import/export, kein fetch, kein eval.
Kopfzeilen (optional): // @name Mein Plug-in   // @version 1.0   // @author Name   // @description Was es tut

DTM.filter({ id:'kurzer-id', name:'Anzeigename', group:'Gruppe (optional)',
  params:[ ['key','Beschriftung', min, max, standard, schritt?], ... ],
  run(data, w, h, p){ /* data = Uint8ClampedArray RGBA, Länge w*h*4. p.key = Reglerwerte. Pixel direkt ändern. */ } })
   -> erscheint im Filter-Menü unter „Plug-ins“, mit Vorschau, Reglern, Auswahl-Maske und Rückgängig automatisch.

DTM.menu('Menüpunkt', function(){ ... })  -> Eintrag im Menü „Plug-ins“.
DTM.hasDoc() -> true/false        DTM.doc() -> {w,h,dpi,name,layers:Anzahl}
DTM.newDoc(w,h,dpi,'#ffffff'|null,name)
DTM.editLayer(function(ctx, canvas, w, h){ ... })   -> zeichnet auf die aktive Ebene (Canvas 2D), mit Rückgängig.
DTM.addLayer(name, function(ctx, canvas, w, h){ ... }) -> neue Ebene darüber und zeichnen.
DTM.pixels(function(data, w, h){ ... })   -> Pixel der aktiven Ebene bearbeiten, mit Rückgängig.
DTM.selection() -> Canvas der Auswahl-Maske oder null.
DTM.fg() / DTM.bg() -> [r,g,b] Vorder-/Hintergrundfarbe; DTM.setFg([r,g,b]).
DTM.toast('Text')   DTM.ask(titel, felder, ok)   felder: [['key','Beschriftung',min,max,standard,schritt]] -> ok({key:wert})
DTM.canvas(w,h) -> neues Canvas   DTM.clamp(v,a,b)   DTM.hsl2rgb(h,s,l) (0..1) / DTM.rgb2hsl(r,g,b)
`;
function plApi(pl){const api={version:'1.0',
 filter(d){if(!d||!d.id||typeof d.run!=='function')throw new Error('DTM.filter braucht id und run()');const k='pl_'+String(d.id).replace(/[^\w-]/g,'');FILTERS[k]={n:String(d.name||d.id),p:(d.params||[]).map(q=>[String(q[0]),String(q[1]),+q[2],+q[3],+q[4],q[5]!=null?+q[5]:undefined]),f(data,w,h,p){d.run(data,w,h,p)},plugin:pl.id,grp:d.group||pl.name};if(!PLUG.filters.includes(k))PLUG.filters.push(k);return k},
 menu(label,fn){PLUG.menu.push([String(label),()=>{try{fn()}catch(e){toast(pl.name+': '+e.message,4000)}},pl.id])},
 hasDoc:()=>hasDoc(),doc:()=>({w:S.w,h:S.h,dpi:S.dpi,name:S.name,layers:S.layers.length}),
 newDoc:(w,h,dpi,bg,name)=>newDoc(Math.max(1,Math.min(12000,w|0)),Math.max(1,Math.min(12000,h|0)),dpi||300,bg===undefined?'#fff':bg,name||'Plug-in'),
 editLayer(fn){if(!hasDoc())throw new Error('Kein Bild offen');const l=AL();pushU([pxE(l.c,{x0:0,y0:0,x1:S.w,y1:S.h})]);l.x.save();fn(l.x,l.c,S.w,S.h);l.x.restore();afterChange(true)},
 addLayer(name,fn){if(!hasDoc())throw new Error('Kein Bild offen');pushU(docE());const l=newLayer(name||'Plug-in');if(fn){l.x.save();fn(l.x,l.c,S.w,S.h);l.x.restore()}S.layers.splice(S.ai+1,0,l);S.ai++;afterChange(true)},
 pixels(fn){api.editLayer((g,c,w,h)=>{const id=g.getImageData(0,0,w,h);fn(id.data,w,h);g.putImageData(id,0,0)})},
 selection:()=>S.sel?S.sel.m:null,fg:()=>[S.fg[0],S.fg[1],S.fg[2]],bg:()=>[S.bg[0],S.bg[1],S.bg[2]],setFg:c=>{setColor(c);addRecent(curC())},
 toast:t=>toast(String(t)),canvas:(w,h)=>mk(w,h),clamp,hsl2rgb:(h,s,l)=>hsl2rgb(h,s,l),rgb2hsl:(r,g,b)=>rgb2hsl(r,g,b),
 ask(title,fields,ok){const o={};for(const f of fields)o[f[0]]=f[4];modal(String(title),fields.map(f=>numRow(f[1],o,f[0],f[2],f[3],f[5]||1)),[['Abbrechen'],['OK',()=>{try{ok(o)}catch(e){toast(e.message,4000)}},'pri']])}};
 return Object.freeze(api)}
function plMeta(code){const g=k=>{const m=code.match(new RegExp('@'+k+'\\s+([^\\n*]+)'));return m?m[1].trim():''};return{name:g('name'),version:g('version'),author:g('author'),desc:g('description')}}
function plUnload(id){PLUG.menu=PLUG.menu.filter(m=>m[2]!==id);PLUG.filters=PLUG.filters.filter(k=>{if(FILTERS[k]&&FILTERS[k].plugin===id){delete FILTERS[k];return false}return true});delete PLUG.loaded[id]}
function plLoad(pl){plUnload(pl.id);try{const fn=new Function('DTM','"use strict";\n'+pl.code+'\n//# sourceURL=plugin-'+pl.id+'.js');fn(plApi(pl));PLUG.loaded[pl.id]=true;return true}catch(e){PLUG.loaded[pl.id]='Fehler: '+e.message;return false}}
function plLoadAll(){PLUG.list=plGet();for(const p of PLUG.list)if(p.on!==false)plLoad(p);plMenu()}
function plMenu(){try{MENUS['Plug-ins']=[['Plug-ins verwalten / laden…',()=>plMgrDlg()],['Plug-in mit KI erstellen…',()=>plAiDlg()],'-',...PLUG.menu.map(m=>[m[0],m[1]]),...(PLUG.filters.length?['-',{h:'Plug-in-Filter'},...PLUG.filters.map(k=>[FILTERS[k].n+'…',()=>filterDlg(k)])]:[])];
 const keys=Object.keys(MENUS);if(keys.indexOf('Plug-ins')!==keys.indexOf('Hilfe')-1){const h=MENUS['Hilfe'],p=MENUS['Plug-ins'];delete MENUS['Hilfe'];delete MENUS['Plug-ins'];MENUS['Plug-ins']=p;MENUS['Hilfe']=h}buildMenubar()}catch(e){}}
function plSave(code,on,id){const a=plGet();const m=plMeta(code);const pid=id||('p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));const rec={id:pid,name:m.name||'Plug-in '+(a.length+1),version:m.version,author:m.author,desc:m.desc,code,on:on!==false,date:Date.now()};const i=a.findIndex(x=>x.id===pid||(!id&&x.name===rec.name));if(i>=0){rec.id=a[i].id;a[i]=rec}else a.push(rec);plSet(a);PLUG.list=a;const ok=rec.on?plLoad(rec):true;plMenu();return{rec,ok}}
async function plAddFiles(files){let n=0;for(const f of files){const code=await f.text();if(code.length>400000){toast(f.name+': zu groß');continue}const{rec,ok}=plSave(code,true);n++;toast(ok?'Plug-in „'+rec.name+'“ geladen':'„'+rec.name+'“: '+PLUG.loaded[rec.id],4500)}return n}
function plMgrDlg(){const list=H('div',{style:'display:flex;flex-direction:column;gap:6px;max-height:44vh;overflow:auto'});
 const render=()=>{list.innerHTML='';const a=plGet();if(!a.length)list.append(H('div',{style:'color:var(--dim)'},'Noch keine Plug-ins.'));
  a.forEach((p,i)=>{const st=PLUG.loaded[p.id];list.append(H('div',{style:'border:1px solid var(--line);border-radius:9px;padding:8px 10px;display:flex;flex-direction:column;gap:5px'},
   H('div',{class:'fr',style:'justify-content:space-between'},H('div',{},H('b',{},p.name),' ',H('span',{style:'color:var(--dim);font-size:12px'},[p.version&&'v'+p.version,p.author].filter(Boolean).join(' · '))),
    H('div',{class:'fr'},chk('aktiv',p,'on',()=>{a[i].on=p.on;plSet(a);if(p.on)plLoad(p);else plUnload(p.id);plMenu();render()}),H('button',{onclick:()=>{closeModal();plEditDlg(p)}},'Code'),H('button',{onclick:()=>download(new Blob([p.code],{type:'text/javascript'}),safeName(p.name)+'.dtmplugin.js')},'Export'),H('button',{onclick:()=>{plUnload(p.id);a.splice(i,1);plSet(a);plMenu();render()}},'✕'))),
   p.desc?H('div',{style:'font-size:12.5px;color:var(--dim)'},p.desc):'',typeof st==='string'?H('div',{style:'font-size:12px;color:var(--danger)'},st):''))})};render();
 modal('Plug-ins',[H('div',{style:'display:flex;flex-direction:column;gap:10px'},H('div',{style:'font-size:12.5px;color:var(--dim);line-height:1.45'},'Plug-ins sind JavaScript-Dateien (.js / .dtmplugin.js), die neue Filter und Menüpunkte hinzufügen. Sie laufen mit vollen Rechten in der App – lade nur Plug-ins aus Quellen, denen du vertraust.'),
  H('div',{class:'fr'},H('button',{class:'pri',onclick:()=>{const i=H('input',{type:'file',multiple:true,accept:'.js,.dtmplugin,.txt',onchange:async e=>{await plAddFiles([...e.target.files]);render()}});i.click()}},'Plug-in-Datei laden …'),H('button',{onclick:()=>{closeModal();plAiDlg()}},'Mit KI erstellen …'),H('button',{onclick:()=>{closeModal();plEditDlg(null)}},'Leeres Plug-in'),H('button',{onclick:()=>download(new Blob([PLUGIN_API_DOC],{type:'text/plain'}),'DTM-Plugin-Schnittstelle.txt')},'Schnittstelle (Doku)')),list)],[['Fertig']]);$('#modal').classList.add('wide')}
const PL_SAMPLE=`// @name Beispiel: Sepia-Duoton
// @version 1.0
// @description Färbt das Bild in zwei wählbaren Tönen ein.
DTM.filter({ id:'sepia-duo', name:'Sepia-Duoton', params:[['a','Stärke',0,100,80],['w','Wärme',0,100,60]],
  run(d,w,h,p){ const a=p.a/100, k=p.w/100;
    for(let i=0;i<d.length;i+=4){ const l=0.3*d[i]+0.59*d[i+1]+0.11*d[i+2];
      const r=l+40*k, g=l+15*k, b=l-25*k;
      d[i]+= (r-d[i])*a; d[i+1]+=(g-d[i+1])*a; d[i+2]+=(b-d[i+2])*a; } } });`;
function plEditDlg(p){const ta=H('textarea',{spellcheck:false,style:'width:100%;height:46vh;font-family:ui-monospace,Consolas,monospace;font-size:12.5px;white-space:pre;tab-size:2'});ta.value=p?p.code:PL_SAMPLE;const msg=H('div',{style:'font-size:12.5px'});
 const test=()=>{const tmp={id:'__test',name:'Test',code:ta.value};plUnload('__test');const before=PLUG.filters.slice();const ok=plLoad(tmp);if(!ok){msg.style.color='var(--danger)';msg.textContent=PLUG.loaded.__test;return null}const nf=PLUG.filters.filter(k=>!before.includes(k));msg.style.color='#3c3';msg.textContent='Läuft ✓ '+(nf.length?nf.length+' Filter':'')+(PLUG.menu.filter(m=>m[2]==='__test').length?' · Menüpunkte':'');return nf};
 modal(p?'Plug-in: '+p.name:'Neues Plug-in',[ta,msg],[['Abbrechen',()=>{plUnload('__test');plMenu()}],['Testen',()=>{const nf=test();plMenu();if(nf&&nf.length&&hasDoc()){setTimeout(()=>{filterDlg(nf[0])},30)}else return false;return false}],['Speichern',()=>{plUnload('__test');const r=plSave(ta.value,true,p&&p.id);toast(r.ok?'Plug-in „'+r.rec.name+'“ gespeichert':'Gespeichert, aber Fehler: '+PLUG.loaded[r.rec.id],4500)},'pri']]);$('#modal').classList.add('wide')}
var _plAi={desc:'',p:null};
function plAiDlg(){const o=_plAi;const rd=typeof aiReady==='function'?aiReady():[];if(!o.p||!AIP[o.p])o.p=rd[0]||'gemini';
 const ta=H('textarea',{rows:4,style:'width:100%',placeholder:'Beschreibe das Plug-in, z. B. „Filter, der das Bild in 4 Farben wie ein Siebdruck zerlegt, mit Regler für Kontrast“ oder „Menüpunkt, der einen Rahmen mit abgerundeten Ecken und Schatten zeichnet“',oninput:e=>{o.desc=e.target.value}});ta.value=o.desc;
 const out=H('div');
 const go=async()=>{if(!o.desc.trim()){toast('Bitte beschreiben, was das Plug-in tun soll');return}out.innerHTML='';
  const prompt='Du schreibst ein Plug-in für die Bildbearbeitung „DTM Kreativ-Studio“. Halte dich exakt an diese Schnittstelle:\n\n'+PLUGIN_API_DOC+'\nBeispiel:\n'+PL_SAMPLE+'\n\nAufgabe des Plug-ins: '+o.desc.trim()+'\n\nRegeln: Antworte NUR mit dem JavaScript-Code in einem einzigen ```js-Block, ohne Erklärung davor oder danach. Beginne mit den Kopfzeilen // @name, // @version 1.0, // @description (deutsch). Beschriftungen auf Deutsch. Keine Netzwerkzugriffe, kein eval, keine Endlosschleifen. Schnell genug für Bilder mit 20 Megapixeln.';
  await busy('KI schreibt das Plug-in … ('+AIP[o.p].n+')',async()=>{try{const r=await aiRun(o.p,'ask',prompt,null);const t=r.text||'';const m=t.match(/```(?:js|javascript)?\s*\n([\s\S]*?)```/);const code=(m?m[1]:t).trim();if(!code)throw new Error('Keine Antwort erhalten');closeModal();plEditDlg({id:null,name:plMeta(code).name||'KI-Plug-in',code});toast('Code geprüft? „Testen“ drücken, dann „Speichern“',4000)}catch(e){out.append(H('div',{style:'color:var(--danger);font-size:13px'},String(e.message||e)))}})};
 modal('Plug-in mit KI erstellen',[H('div',{style:'display:flex;flex-direction:column;gap:10px'},H('div',{class:'fr'},H('label',{},'KI-Anbieter'),H('select',{onchange:e=>{o.p=e.target.value}},...Object.keys(AIP).filter(p=>AIP[p].vis||p==='custom').map(p=>H('option',{value:p,selected:p===o.p},AIP[p].n+(aiKey(p)||(p==='custom'&&aiBase(p))?' ✓':'')))),H('button',{onclick:()=>{closeModal();aiKeysDlg()}},'Schlüssel …')),ta,
  H('div',{style:'font-size:12px;color:var(--dim)'},'Die KI bekommt die Plug-in-Schnittstelle und deine Beschreibung. Danach siehst du den Code, kannst ihn testen, ändern und speichern.'),H('div',{class:'fr'},H('button',{class:'pri',onclick:go},'Plug-in erzeugen')),out)],[['Schließen']])}
plLoadAll();
try{const fm2=filterMenu;filterMenu=function(){const a=fm2();if(PLUG.filters.length){a.push({h:'Plug-ins'});for(const k of PLUG.filters)if(FILTERS[k])a.push([FILTERS[k].n+'…',()=>filterDlg(k)])}return a}}catch(e){}
