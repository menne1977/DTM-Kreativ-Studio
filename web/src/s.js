
/* ===================== Offline-KI (Windows und Mac, ohne Internet) ===================== */
var OKI=(window.dtmDesktop&&window.dtmDesktop.ai)||null;
var OKIM={
 upscale:{n:'Hochskalieren (Real-ESRGAN)',d:'Vergrößert Bilder 2× oder 4× mit neuen, scharfen Details.'},
 lama:{n:'Objekt entfernen (LaMa)',d:'Füllt ausgewählte oder übermalte Bereiche sehr natürlich – für den Intelligenten Radierer und „Auswahl füllen“.'},
 rmbg:{n:'Hintergrund entfernen (IS-Net)',d:'Stellt Personen, Tiere und Gegenstände automatisch frei.'},
 sd:{n:'Bild erzeugen (SD-Turbo)',d:'Erzeugt Bilder aus einer Beschreibung (am besten auf Englisch). Braucht etwa 5 GB Platz und 8–16 GB Arbeitsspeicher; mit Grafikkarte wenige Sekunden, nur mit Prozessor etwa 10–60 Sekunden pro Bild.'}};
var OKIST=null,OKIDL={};
function okiProg(d){const el=document.getElementById('okiP_'+d.model);if(!el)return;
 if(d.error)el.innerHTML='<span style="color:var(--danger)">'+d.error+'</span>';
 else if(d.fin)el.textContent='Fertig ✓';
 else{const p=d.total?Math.min(100,d.done/d.total*100):0;el.innerHTML='<div style="height:6px;background:var(--panel2);border-radius:4px;overflow:hidden"><div style="height:100%;width:'+p.toFixed(1)+'%;background:var(--acc)"></div></div><div style="font-size:11.5px;color:var(--dim);margin-top:3px">'+okiGB(d.done)+' von '+okiGB(d.total)+' ('+p.toFixed(0)+' %)</div>'}}
const okiGB=b=>b>=1e9?(b/1e9).toFixed(1).replace('.',',')+' GB':Math.round(b/1e6)+' MB';
async function okiStatus(){if(!OKI)return null;try{OKIST=await OKI.status()}catch(e){OKIST=null}return OKIST}
function okiHas(k){return !!(OKIST&&OKIST.runtime&&OKIST.models[k]&&OKIST.models[k].ok)}
if(OKI){OKI.onEvent(d=>{
 if(d.type==='run'){const t=$('#busyTxt');if(t&&d.text)t.textContent=d.text}
 if(d.type==='dl'){OKIDL[d.model]=d;okiProg(d)}
});okiStatus();
 const bc=$('#busyCancel');if(bc){const old=bc.onclick;bc.onclick=e=>{try{OKI.cancel()}catch(x){}try{old&&old(e)}catch(x){}}}}
async function okiRun(o,txt){const bc=$('#busyCancel');return await busy(txt||'KI rechnet …',async()=>{if(bc)bc.style.display='';try{const r=await OKI.run(o);if(r&&r.error)throw new Error(r.error);return r}finally{if(bc)bc.style.display='none'}})}
function okiNeed(k,then){if(!OKI){modal('Offline-KI',[H('div',{},'Die Offline-KI gibt es in der Windows- und Mac-Version des DTM Kreativ-Studios. Auf dem Tablet nutze die KI mit eigenem Schlüssel (Menü KI) oder den Intelligenten Radierer.')],[['OK',null,'pri']]);return false}
 if(!OKIST||!OKIST.runtime){okiDlg();return false}
 if(okiHas(k))return true;
 modal(OKIM[k].n,[H('div',{},'Dieses KI-Modell ist noch nicht auf dem PC. Einmal herunterladen ('+okiGB(OKIST.models[k].size)+'), danach funktioniert es ohne Internet.')],[['Abbrechen'],['Jetzt herunterladen',()=>{okiDownload(k,then)},'pri']]);return false}
async function okiDownload(k,then){okiDlg();try{const r=await OKI.download(k);await okiStatus();if(r&&r.error){toast('Download: '+r.error,4500)}else{toast(OKIM[k].n+' ist bereit',3000);if($('#modalWrap').classList.contains('show')&&document.getElementById('okiP_'+k))okiDlg();if(then)then()}}catch(e){toast('Download fehlgeschlagen: '+(e.message||e),4500)}}

/* ---- Verwaltung ---- */
async function okiDlg(){
 if(!OKI){okiNeed('lama');return}
 const st=await okiStatus();
 if(!st){toast('Offline-KI nicht erreichbar');return}
 const rows=[];
 for(const k of ['lama','rmbg','upscale','sd']){const m=st.models[k];const dl=m.loading||(OKIDL[k]&&!OKIDL[k].fin&&!OKIDL[k].error);
  const prog=H('div',{id:'okiP_'+k,style:'min-height:4px'});
  const btns=H('div',{class:'fr'});
  if(m.bundled)btns.append(H('span',{style:'color:var(--ok,#4caf50)'},'In der App enthalten ✓'));
  else if(m.ok)btns.append(H('span',{style:'color:var(--ok,#4caf50)'},'Geladen ✓ ('+okiGB(m.size)+')'),H('button',{onclick:()=>{modal('Modell löschen?',[H('div',{},OKIM[k].n+' vom PC löschen? Du kannst es jederzeit neu laden.')],[['Abbrechen'],['Löschen',async()=>{await OKI.remove(k);await okiStatus();okiDlg()},'dang']])}},'Löschen'));
  else if(dl)btns.append(H('span',{},'Wird geladen …'),H('button',{onclick:()=>OKI.cancel()},'Abbrechen'));
  else btns.append(H('button',{class:'pri',onclick:()=>okiDownload(k)},'Herunterladen ('+okiGB(m.size)+')'));
  rows.push(H('div',{style:'border:1px solid var(--line);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px'},H('b',{},OKIM[k].n),H('div',{style:'color:var(--dim);font-size:12.5px'},OKIM[k].d),btns,prog));}
 const o={ep:st.ep};
 const epOpts=st.platform==='win32'?[['auto','Grafikkarte (DirectML), sonst Prozessor'],['cpu','Nur Prozessor']]:st.platform==='darwin'?[['auto','Prozessor (stabil)'],['gpu','Apple Neural Engine (Versuch)'],['cpu','Nur Prozessor']]:[['auto','Automatisch'],['cpu','Nur Prozessor']];
 const ram=st.ram?Math.round(st.ram/1073741824):0;
 modal('🧠 Offline-KI (auf diesem PC)',[H('div',{style:'display:flex;flex-direction:column;gap:10px'},
  H('div',{style:'color:var(--dim);font-size:13px'},'Diese KI rechnet direkt auf deinem PC, ohne Internet und ohne Schlüssel. Die Modelle werden nur einmal heruntergeladen.'),
  st.runtime?H('div'):H('div',{style:'color:var(--danger);font-size:13px'},'Die KI-Laufzeit konnte nicht gestartet werden: '+st.runtimeError),
  ...rows,
  H('div',{class:'fr'},H('label',{},'Rechnen mit'),H('select',{onchange:async e=>{o.ep=e.target.value;await OKI.set({ep:o.ep});toast('Gespeichert')}},...epOpts.map(([v,t])=>H('option',{value:v,selected:v===o.ep},t)))),
  H('div',{style:'color:var(--dim);font-size:12px'},(st.lastEpName?'Zuletzt gerechnet mit: '+st.lastEpName+'. ':'')+(ram?'Arbeitsspeicher: '+ram+' GB'+(ram<12?' – für „Bild erzeugen“ eher knapp.':'.'):'')),
  H('div',{class:'fr'},H('button',{onclick:()=>OKI.openDir()},'Modell-Ordner öffnen'),H('button',{onclick:()=>okiDlg()},'Aktualisieren')))],[['Schließen']]);
 for(const k in OKIDL){const d=OKIDL[k];if(d&&!d.fin&&!d.error)okiProg(d)}}

/* ---- Bild-Helfer ---- */
function okiPix(c,w,h){const t=mk(w,h),g=cx(t);g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h);return g.getImageData(0,0,w,h)}
function okiCanvas(rgba,w,h){const c=mk(w,h),g=cx(c),id=g.createImageData(w,h);id.data.set(rgba);g.putImageData(id,0,0);return c}

/* ---- Objekt entfernen (LaMa) ---- */
async function okiErase(l,mask){
 const md=cx(mask).getImageData(0,0,S.w,S.h).data;let x0=S.w,y0=S.h,x1=0,y1=0;
 for(let y=0;y<S.h;y++)for(let x=0;x<S.w;x++)if(md[(y*S.w+x)*4+3]>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<x0)return false;x1++;y1++;
 const bw=x1-x0,bh=y1-y0,side=Math.max(bw,bh)*2.2+64;
 let rw=Math.min(S.w,Math.max(Math.round(side),Math.min(512,S.w))),rh=Math.min(S.h,Math.max(Math.round(side),Math.min(512,S.h)));
 rw=Math.max(rw,bw);rh=Math.max(rh,bh);
 const rx=clamp(Math.round((x0+x1)/2-rw/2),0,S.w-rw),ry=clamp(Math.round((y0+y1)/2-rh/2),0,S.h-rh);
 const N=512,sc=N/Math.max(rw,rh);
 /* Maske etwas vergrößern, damit Ränder und Schatten mit verschwinden */
 const grow=Math.max(3,Math.round(Math.max(bw,bh)*.02));
 const gm=mk(rw,rh),gg=cx(gm);try{gg.filter='blur('+grow+'px)'}catch(e){}gg.drawImage(mask,rx,ry,rw,rh,0,0,rw,rh);gg.filter='none';
 const gd=gg.getImageData(0,0,rw,rh);for(let i=3;i<gd.data.length;i+=4)gd.data[i]=gd.data[i]>8?255:0;gg.putImageData(gd,0,0);
 const src=mk(rw,rh),sg=cx(src);sg.fillStyle='#808080';sg.fillRect(0,0,rw,rh);sg.drawImage(l.c,rx,ry,rw,rh,0,0,rw,rh);
 const im=okiPix(src,N,N),mm=okiPix(gm,N,N),m1=new Uint8Array(N*N);for(let i=0;i<m1.length;i++)m1[i]=mm.data[i*4+3]>60?255:0;
 const r=await OKI.run({task:'lama',rgba:new Uint8Array(im.data.buffer),mask:m1});if(r.error)throw new Error(r.error);
 const res=okiCanvas(r.rgba,N,N);
 const fr=mk(rw,rh),fg=cx(fr);fg.imageSmoothingQuality='high';fg.drawImage(res,0,0,rw,rh);
 /* Nur innerhalb der Maske einsetzen, Rand weich */
 const fm=mk(rw,rh),fmg=cx(fm);try{fmg.filter='blur('+Math.max(1,1.5/sc)+'px)'}catch(e){}fmg.drawImage(gm,0,0);
 fg.globalCompositeOperation='destination-in';fg.drawImage(fm,0,0);
 pushU([pxE(l.c,{x0:rx,y0:ry,x1:rx+rw,y1:ry+rh})]);
 l.x.save();l.x.setTransform(1,0,0,1,0,0);l.x.globalCompositeOperation='source-over';l.x.globalAlpha=1;l.x.drawImage(fr,rx,ry);l.x.restore();
 afterStroke();return true}
/* Intelligenter Radierer und „Auswahl füllen“ nutzen LaMa, sobald es geladen ist */
var OKI_ERASE=(()=>{try{return localStorage.getItem('dtmOkiErase')!=='0'}catch(e){return true}})();
var _eraseMaskOn0=eraseMaskOn;
eraseMaskOn=function(l,mask,opts){if(OKI&&OKI_ERASE&&okiHas('lama')){return (async()=>{tfCommit();$('#busyTxt').textContent='Offline-KI füllt die Lücke …';try{return await okiErase(l,mask)}catch(e){toast('Offline-KI: '+(e.message||e)+' – nutze einfache Füllung',4000);return _eraseMaskOn0(l,mask,opts)}})()}return _eraseMaskOn0(l,mask,opts)};
smartEraseSel=function(){if(!hasDoc())return;if(!S.sel){toast('Erst das Objekt mit Lasso oder Zauberstab auswählen – oder das Werkzeug „Intelligenter Radierer“ nutzen',4200);return}
 busy('Objekt wird entfernt …',async()=>{const ok=await eraseMaskOn(AL(),S.sel.m);if(ok)toast('Entfernt – Lücke aus der Umgebung gefüllt')})};
function okiEraseSel(){if(!hasDoc())return;if(!okiNeed('lama',okiEraseSel))return;if(!S.sel){toast('Erst das Objekt auswählen (Lasso, Zauberstab) oder mit dem Intelligenten Radierer (J) übermalen',4200);return}
 const l=AL();if(!l)return;okiRun0('Offline-KI entfernt das Objekt …',async()=>{tfCommit();if(await okiErase(l,S.sel.m))toast('Objekt entfernt (Offline-KI)')})}
async function okiRun0(txt,fn){const bc=$('#busyCancel');return await busy(txt,async()=>{if(bc)bc.style.display='';try{return await fn()}finally{if(bc)bc.style.display='none'}})}

/* ---- Hintergrund entfernen (IS-Net) ---- */
var _okiBg={act:'del'};
function okiBgDlg(){if(!hasDoc()){toast('Erst ein Bild öffnen');return}if(!okiNeed('rmbg',okiBgDlg))return;const o=_okiBg;
 modal('🧠 Hintergrund entfernen (Offline-KI)',[H('div',{style:'color:var(--dim);font-size:13px'},'Die KI erkennt das Hauptmotiv der aktiven Ebene „'+AL().name+'“ und trennt es vom Hintergrund.'),
  H('div',{class:'fr'},H('label',{},'Ergebnis'),tgl([['del','Hintergrund löschen'],['layer','Motiv als neue Ebene'],['sel','Als Auswahl']],o,'act'))],
  [['Abbrechen'],['Starten',()=>{closeModal();okiBg(o.act)},'pri']])}
async function okiBg(act){const l=AL();if(!l)return;
 await okiRun0('Offline-KI sucht das Motiv …',async()=>{tfCommit();const N=1024;
  const src=mk(S.w,S.h),sg=cx(src);sg.fillStyle='#fff';sg.fillRect(0,0,S.w,S.h);sg.drawImage(l.c,0,0);
  const im=okiPix(src,N,N);const r=await OKI.run({task:'rmbg',rgba:new Uint8Array(im.data.buffer)});if(r.error)throw new Error(r.error);
  const mc=mk(N,N),mg=cx(mc),md=mg.createImageData(N,N);for(let i=0;i<N*N;i++){md.data[i*4]=md.data[i*4+1]=md.data[i*4+2]=255;md.data[i*4+3]=r.alpha[i]}mg.putImageData(md,0,0);
  const m=mk(S.w,S.h),g=cx(m);g.imageSmoothingQuality='high';g.drawImage(mc,0,0,S.w,S.h);
  if(act==='sel'){pushU(docE());setSel(maskToSel(m,true));toast('Motiv ausgewählt');return}
  if(act==='layer'){pushU(docE());const nl=newLayer(l.name+' (freigestellt)');nl.x.drawImage(l.c,0,0);nl.x.globalCompositeOperation='destination-in';nl.x.drawImage(m,0,0);nl.x.globalCompositeOperation='source-over';S.layers.splice(S.ai+1,0,nl);S.ai++;afterChange(true);toast('Freigestelltes Motiv als neue Ebene');return}
  pushU([pxE(l.c)]);l.x.save();l.x.setTransform(1,0,0,1,0,0);l.x.globalCompositeOperation='destination-in';l.x.drawImage(m,0,0);l.x.restore();afterStroke();toast('Hintergrund entfernt')})}

/* ---- Hochskalieren (Real-ESRGAN, auf dem PC) ---- */
if(OKI){window.aiDialog=function(){if(!hasDoc()){toast('Erst ein Bild öffnen');return}if(!okiNeed('upscale'))return;
 const l=AL();if(!l)return;const o={model:'foto',scale:2};const maxPx=120e6;
 const info=H('div',{style:'color:var(--dim)'});const upd=()=>{const w=S.w*o.scale,h=S.h*o.scale;info.innerHTML='Neu: <b>'+w+' × '+h+' px</b>'+(w*h>maxPx?' – <span style="color:var(--danger)">zu groß (max. '+maxPx/1e6+' MP)</span>':'')};
 modal('🤖 KI-Hochskalieren (auf diesem PC)',[H('div',{style:'color:var(--dim);font-size:13px'},'Die KI (Real-ESRGAN) vergrößert die aktive Ebene und erzeugt neue, scharfe Details – ohne Internet. Mit Grafikkarte schnell, sonst je nach Bildgröße einige Sekunden bis Minuten.'),
  H('div',{class:'fr'},H('label',{},'Bildart'),tgl([['foto','Foto (sauber, entrauscht)'],['foto_details','Foto (feine Details)'],['zeichnung','Zeichnung / Comic / Grafik']],o,'model')),
  H('div',{class:'fr'},H('label',{},'Vergrößern'),tgl([[2,'2×'],[4,'4×']],o,'scale',upd)),info,
  S.layers.length>1?H('div',{style:'color:var(--dim);font-size:12px'},'Die KI bearbeitet die aktive Ebene „'+l.name+'“; die übrigen Ebenen werden normal vergrößert.'):''],
  [['Abbrechen'],['Starten',async()=>{const w=S.w*o.scale,h=S.h*o.scale;if(w*h>maxPx){toast('Zu groß');return false}closeModal();
   await okiRun0('KI wird gestartet …',async()=>{tfCommit();const id=cx(l.c).getImageData(0,0,S.w,S.h);
    const r=await OKI.run({task:'upscale',rgba:new Uint8Array(id.data.buffer),w:S.w,h:S.h,model:o.model,scale:o.scale});if(r.error)throw new Error(r.error);
    $('#busyTxt').textContent='Ergebnis wird übernommen …';const im=okiCanvas(r.rgba,r.w,r.h);pushU(docE());
    for(const L of S.layers){const c=mk(w,h),g2=cx(c);g2.imageSmoothingQuality='high';g2.drawImage(L===l?im:L.c,0,0,w,h);L.c=c;L.x=g2}
    S.w=w;S.h=h;S.dpi=Math.round(S.dpi*o.scale);S.sel=null;auxResize();afterChange(true);fitView();toast('KI-Hochskalieren fertig: '+w+' × '+h+' px ('+r.epName+')',3500)})},'pri']]);upd()}}

/* ---- Bild erzeugen (SD-Turbo) ---- */
var _okiG={prompt:'',steps:2,size:'512x512',seed:'',to:'layer'};
function okiGenDlg(){if(!okiNeed('sd',okiGenDlg))return;const o=_okiG;
 const ta=H('textarea',{rows:4,style:'width:100%',placeholder:'z. B. „watercolor painting of a lighthouse at sunset, soft light“',oninput:e=>{o.prompt=e.target.value}});ta.value=o.prompt;
 const sd=H('input',{type:'text',value:o.seed,placeholder:'leer = Zufall',style:'width:120px',oninput:e=>{o.seed=e.target.value.replace(/\D/g,'')}});
 modal('🧠 Bild erzeugen (Offline-KI)',[H('div',{style:'display:flex;flex-direction:column;gap:10px'},
  H('div',{style:'color:var(--dim);font-size:13px'},'Beschreibe das Bild – Englisch versteht die KI am besten. Das Bild entsteht komplett auf deinem PC.'),ta,
  H('div',{class:'fr'},H('label',{},'Qualität'),tgl([[1,'Schnell (1 Schritt)'],[2,'Gut (2)'],[4,'Beste (4)']],o,'steps')),
  H('div',{class:'fr'},H('label',{},'Format'),tgl([['512x512','Quadrat 512'],['768x512','Quer 768×512'],['512x768','Hoch 512×768']],o,'size')),
  H('div',{class:'fr'},H('label',{},'Startwert'),sd,H('span',{style:'color:var(--dim);font-size:12px'},'gleicher Wert + gleicher Text = gleiches Bild')),
  H('div',{class:'fr'},H('label',{},'Einfügen als'),tgl([['layer','Neue Ebene'],['doc','Neues Bild']],o,'to')))],
  [['Schließen'],['Erzeugen',async()=>{if(!o.prompt.trim()){toast('Bitte erst eine Beschreibung eingeben');return false}const [w,h]=o.size.split('x').map(Number);
   const r=await okiRun({task:'sd',prompt:o.prompt.trim(),steps:o.steps,w,h,seed:o.seed===''?-1:+o.seed},'KI wird gestartet (beim ersten Mal lädt das Modell, das dauert etwas) …');if(!r)return false;
   const c=okiCanvas(r.rgba,r.w,r.h);
   if(o.to==='doc'||!hasDoc()){newDoc(r.w,r.h,300,null,'KI-Bild');const l=AL();l.x.drawImage(c,0,0);afterChange(true);fitView()}
   else{const b64=c.toDataURL('image/png').split(',')[1];await aiAddLayer(b64,'KI-Bild')}
   toast('Bild erzeugt (Startwert '+r.seed+', '+r.epName+')',4000);return false},'pri']])}
/* Auch im KI-Assistenten als Anbieter wählbar */
if(OKI){AIP.local={n:'Offline auf diesem PC (SD-Turbo)',img:true,m:{},nokey:true,hint:'Keine Schlüssel nötig – Modelle unter Extras → Offline-KI laden.'};
 const _ak=aiKey;aiKey=function(p){return p==='local'?'offline':_ak(p)};
 const _ar=aiRun;aiRun=async function(p,act,prompt,src){if(p!=='local')return _ar(p,act,prompt,src);
  if(act!=='gen')throw new Error('Offline kann nur Bilder erzeugen.');if(!okiHas('sd'))throw new Error('Erst unter Extras → Offline-KI „Bild erzeugen“ herunterladen.');
  const r=await OKI.run({task:'sd',prompt,steps:2,w:512,h:512,seed:-1});if(r.error)throw new Error(r.error);
  return{img:okiCanvas(r.rgba,r.w,r.h).toDataURL('image/png').split(',')[1],text:''}};
 const _kd=aiKeysDlg;aiKeysDlg=function(b){const L=AIP.local;delete AIP.local;try{_kd(b)}finally{AIP.local=L}}}

/* ---- Menüs und Anleitung ---- */
try{const om=[['🧠 Offline-KI: Objekt entfernen (Auswahl)',()=>okiEraseSel()],['🧠 Offline-KI: Hintergrund entfernen…',()=>okiBgDlg()],['🧠 Offline-KI: Bild erzeugen…',()=>okiGenDlg()],['🧠 Offline-KI: Hochskalieren…',()=>aiDialog()],['🧠 Offline-KI verwalten (Modelle)…',()=>okiDlg()]];
 if(OKI){MENUS['KI']=(MENUS['KI']||[]).concat(['-',...om]);
  MENUS['Extras'].push('-',['🧠 Offline-KI (auf diesem PC)…',()=>okiDlg()],['Intelligenter Radierer: Offline-KI an/aus',()=>{OKI_ERASE=!OKI_ERASE;try{localStorage.setItem('dtmOkiErase',OKI_ERASE?'1':'0')}catch(e){}toast(OKI_ERASE?'Intelligenter Radierer nutzt die Offline-KI, wenn geladen':'Intelligenter Radierer nutzt die einfache Füllung')}]);}
 buildMenubar()}catch(e){}
try{MANUAL.push(['Offline-KI (Windows und Mac)',`<p>In der Windows- und Mac-Version rechnet die KI direkt auf dem PC – ohne Internet, ohne Schlüssel. Unter <b>Extras → Offline-KI</b> lädst du die Modelle einmal herunter:</p><p><b>Objekt entfernen (LaMa, ca. 210 MB):</b> Danach nutzen der <i>Intelligente Radierer (J)</i> und <i>Bearbeiten → Intelligentes Löschen</i> automatisch die KI – deutlich natürlicher bei großen Objekten. Abschalten unter Extras.</p><p><b>Hintergrund entfernen (IS-Net, ca. 180 MB):</b> KI → Offline-KI: Hintergrund entfernen. Ergebnis wahlweise gelöscht, als neue Ebene oder als Auswahl.</p><p><b>Hochskalieren:</b> ist schon enthalten. Bild → KI-Hochskalieren.</p><p><b>Bild erzeugen (SD-Turbo, ca. 5 GB):</b> KI → Offline-KI: Bild erzeugen, oder im KI-Assistenten den Anbieter „Offline auf diesem PC“ wählen. Englische Beschreibungen klappen am besten. Gleicher Startwert und Text ergeben das gleiche Bild.</p><p><b>Rechnen mit:</b> Unter Windows wird die Grafikkarte genutzt (DirectML), sonst der Prozessor. Auf dem Mac rechnet der Prozessor; die Apple Neural Engine kann man versuchsweise einschalten. Läuft etwas auf der Grafikkarte nicht, wiederholt die App es automatisch mit dem Prozessor.</p><p><b>Speicher:</b> Für Bild erzeugen sind 16 GB Arbeitsspeicher ideal, 8 GB gehen knapp. Nach 10 Minuten ohne KI wird der Speicher wieder freigegeben.</p><p><b>Lizenzen:</b> SD-Turbo steht unter der Stability AI Community License (frei für Privatleute und Firmen unter 1 Mio. $ Umsatz), LaMa unter Apache 2.0, IS-Net und Real-ESRGAN unter freien Lizenzen.</p>`])}catch(e){}
