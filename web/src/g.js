
/* ===================== Android-App (APK) Brücke ===================== */
(function(){
 const A=window.AndroidBridge;
 const blobToB64=b=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]||'');fr.onerror=()=>rej(fr.error);fr.readAsDataURL(b)});
 const mimeOf=(b,name)=>/\.dtmstudio$/i.test(name)?'application/octet-stream':(b.type||'application/octet-stream');
 // PDF-Menüpunkt (in der App über Android, im Browser mit Hinweis)
 MENUS['Datei'].splice(3,0,['PDF öffnen (Seiten als Bild)…',()=>pdfOpen()]);
 window.pdfOpen=function(){if(A&&A.pickPdf){A.pickPdf()}else toast('PDF öffnen geht in der DTM-Kreativ-Studio-App (APK)')};
 window.onPdfOpened=function(count,name){pdfDialog(count,name)};
 window.onPdfError=function(msg){toast('PDF-Fehler: '+msg)};
 function pdfDialog(count,name){
  const o={dpi:200,mode:hasDoc()?'layers':'new'};const sel=new Set([0]);
  const grid=H('div',{style:'display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;max-height:40vh;overflow-y:auto;touch-action:pan-y'});
  const info=H('div',{style:'color:var(--dim)'});const upd=()=>{info.textContent=sel.size+' von '+count+' Seiten gewählt'};
  for(let i=0;i<count;i++){const im=H('img',{style:'width:100%;display:block;background:#fff;border-radius:6px;min-height:80px'});
   const cell=H('div',{style:'border:3px solid '+(sel.has(i)?'var(--acc)':'transparent')+';border-radius:9px;padding:2px;cursor:pointer;text-align:center;font-size:12px',onclick:()=>{if(sel.has(i))sel.delete(i);else sel.add(i);cell.style.borderColor=sel.has(i)?'var(--acc)':'transparent';upd()}},im,'Seite '+(i+1));
   grid.append(cell);setTimeout(()=>{try{im.src=A.pdfPage(i,24,0.7)}catch(e){}},60+i*40)}
  modal('PDF: '+name,[grid,H('div',{class:'fr'},H('button',{onclick:()=>{for(let i=0;i<count;i++)sel.add(i);grid.childNodes.forEach(c=>c.style.borderColor='var(--acc)');upd()}},'Alle'),H('button',{onclick:()=>{sel.clear();grid.childNodes.forEach(c=>c.style.borderColor='transparent');upd()}},'Keine'),info),
   H('div',{class:'fr'},H('label',{},'Auflösung'),tgl([[72,'72 dpi'],[150,'150 dpi'],[200,'200 dpi'],[300,'300 dpi (Druck)']],o,'dpi')),
   H('div',{class:'fr'},H('label',{},'Öffnen als'),tgl([['new','Neues Bild'],['layers','Ebenen'],['collage','Collage']],o,'mode'))],
   [['Abbrechen'],['Öffnen',async()=>{if(!sel.size){toast('Keine Seite gewählt');return false}const pages=[...sel].sort((a,b)=>a-b);const files=[];
    await busy('PDF-Seiten werden berechnet…',async()=>{for(const p of pages){$('#busyTxt').textContent='Seite '+(p+1)+' wird berechnet…';await sleep(20);const url=A.pdfPage(p,o.dpi,0.93);if(!url||url.startsWith('ERR'))throw new Error(url||'Seite nicht lesbar');const b=await (await fetch(url)).blob();files.push(new File([b],name.replace(/\.pdf$/i,'')+' S'+(p+1)+'.jpg',{type:'image/jpeg'}))}});
    if(files.length){await loadImages(files,o.mode);if(o.mode!=='layers')S.dpi=o.dpi;updDocInfo()}},'pri']]);upd()}

 // ---------- KI-Hochskalieren (Real-ESRGAN in der App) ----------
 MENUS['Bild'].splice(3,0,['🤖 KI-Hochskalieren (wie Pixelmator)…',()=>aiDialog()]);
 const _fm=filterMenu;filterMenu=function(){const a=_fm();const i=a.findIndex(x=>Array.isArray(x)&&/^HD-Hochskalieren/.test(x[0]));a.splice(i+1,0,['🤖 KI-Hochskalieren…',()=>aiDialog()]);return a};
 const AI={job:0,cb:null};
 const fmtEta=s=>s<60?Math.max(1,Math.round(s))+' s':Math.round(s/60)+' min';
 window.onAiProgress=function(id,done,total,eta){if(id!==AI.job)return;$('#busyTxt').textContent='KI rechnet… '+done+' / '+total+' Kacheln'+(eta>0?' · noch ca. '+fmtEta(eta):'')};
 window.onAiDone=function(id,res){if(id!==AI.job||!AI.cb)return;const cb=AI.cb;AI.cb=null;cb(String(res))};
 $('#busyCancel').onclick=()=>{try{A&&A.aiCancel()}catch(e){}};
 async function aiRun(canvas,model,scale){const b64=await blobToB64(await canvasBlob(canvas,'image/png'));return new Promise((res,rej)=>{AI.job++;const id=AI.job;AI.cb=r=>{if(r.startsWith('ERR'))rej(new Error(r.slice(4)||'KI-Fehler'));else res(r)};const r=A.aiStart(b64,model,scale,id);if(r!=='OK'){AI.cb=null;rej(new Error(r))}})}
 async function urlToImg(url){return fileToImg(await (await fetch(url)).blob())}
 window.aiDialog=function(){
  if(!A||!A.aiStart){modal('🤖 KI-Hochskalieren',[H('div',{},'Die KI-Verbesserung läuft nur in der DTM-Kreativ-Studio-App (APK). Im HTML-Viewer nutze Bild → HD-Hochskalieren.')],[['OK',null,'pri']]);return}
  const l=AL();if(!l)return;const o={model:'foto',scale:2};let maxPx=16e6;try{maxPx=+A.aiMaxPixels()||maxPx}catch(e){}
  const info=H('div',{style:'color:var(--dim)'});
  const upd=()=>{const w=S.w*o.scale,h=S.h*o.scale,t=Math.ceil(S.w/128)*Math.ceil(S.h/128);info.innerHTML='Neu: <b>'+w+' × '+h+' px</b> · '+t+' Kacheln'+(w*h>maxPx?' – <span style="color:var(--danger)">zu groß für dieses Gerät (max. '+(maxPx/1e6).toFixed(0)+' MP). Wähle 2× oder schneide vorher zu.</span>':'')};
  const pvA=mk(4,4),pvB=mk(4,4);
  const box=(c,t)=>H('div',{},H('div',{class:'prev',style:'aspect-ratio:1/1'},c),H('div',{style:'text-align:center;font-size:12px;color:var(--dim);margin-top:4px'},t));
  const crop=()=>{const s=Math.min(96,S.w,S.h);let cx0=S.w/2,cy0=S.h/2;if(S.sel){const b=S.sel.bb;cx0=b.x+b.w/2;cy0=b.y+b.h/2}const x=clamp(Math.round(cx0-s/2),0,S.w-s),y=clamp(Math.round(cy0-s/2),0,S.h-s);const c=mk(s,s);cx(c).drawImage(l.c,x,y,s,s,0,0,s,s);return c};
  const pvBtn=H('button',{onclick:async()=>{const c=crop();pvA.width=pvB.width=c.width*4;pvA.height=pvB.height=c.height*4;const ga=cx(pvA);ga.imageSmoothingQuality='high';ga.drawImage(c,0,0,pvA.width,pvA.height);
   await busy('KI-Vorschau wird berechnet…',async()=>{$('#busyCancel').style.display='';try{const im=await urlToImg(await aiRun(c,o.model,4));const gb=cx(pvB);gb.clearRect(0,0,pvB.width,pvB.height);gb.drawImage(im,0,0,pvB.width,pvB.height)}finally{$('#busyCancel').style.display='none'}})}},'Vorschau berechnen (Ausschnitt)');
  modal('🤖 KI-Hochskalieren',[H('div',{style:'color:var(--dim);font-size:13px'},'Eine KI (Real-ESRGAN) vergrößert die aktive Ebene und erzeugt dabei neue, scharfe Details – ideal für kleine, pixelige oder unscharfe Bilder. Läuft komplett auf dem Gerät, ohne Internet. Auf älteren Tablets kann das einige Minuten dauern.'),
   H('div',{class:'fr'},H('label',{},'Bildart'),tgl([['foto','Foto (sauber, entrauscht)'],['foto_details','Foto (feine Details)'],['zeichnung','Zeichnung / Comic / Grafik (schneller)']],o,'model')),
   H('div',{class:'fr'},H('label',{},'Vergrößern'),tgl([[2,'2×'],[4,'4×']],o,'scale',upd)),
   H('div',{style:'display:grid;grid-template-columns:1fr 1fr;gap:10px'},box(pvA,'Normal vergrößert'),box(pvB,'Mit KI')),pvBtn,info,
   S.layers.length>1?H('div',{style:'color:var(--dim);font-size:12px'},'Die KI bearbeitet die aktive Ebene „'+l.name+'“; die übrigen Ebenen werden normal vergrößert.'):''],
   [['Abbrechen'],['Starten',async()=>{const w=S.w*o.scale,h=S.h*o.scale;if(w*h>maxPx){toast('Zu groß für dieses Gerät');return false}closeModal();
    await busy('KI wird gestartet…',async()=>{$('#busyCancel').style.display='';try{const url=await aiRun(l.c,o.model,o.scale);$('#busyTxt').textContent='Ergebnis wird übernommen…';const im=await urlToImg(url);tfCommit();pushU(docE());
     for(const L of S.layers){const c=mk(w,h),g2=cx(c);g2.imageSmoothingQuality='high';g2.drawImage(L===l?im:L.c,0,0,w,h);L.c=c;L.x=g2}
     S.w=w;S.h=h;S.dpi=Math.round(S.dpi*o.scale);S.sel=null;auxResize();afterChange(true);fitView();toast('KI-Hochskalieren fertig: '+w+' × '+h+' px',3500)}finally{$('#busyCancel').style.display='none'}})},'pri']]);upd()};
 if(!A)return;
 document.body.classList.add('apk');
 // Speichern direkt in Bilder / Downloads
 download=async function(blob,name){try{const r=A.saveFile(await blobToB64(blob),name,mimeOf(blob,name));if(r==='PERM')toast('Bitte Speicher-Zugriff erlauben und nochmal speichern',3500);else if(r&&r.startsWith('OK:'))toast('Gespeichert in '+r.slice(3),3200);else toast('Speichern fehlgeschlagen: '+r,3500)}catch(e){toast('Speichern fehlgeschlagen')}};
 // Teilen über Android
 try{Object.defineProperty(navigator,'canShare',{value:()=>true,configurable:true});Object.defineProperty(navigator,'share',{value:async(d)=>{const f=d.files&&d.files[0];if(f)A.share(await blobToB64(f),f.name,f.type||'image/png')},configurable:true})}catch(e){}
 // Drucken über Android-Druckdienst
 window.print=function(){A.print(S.name||'DTM Kreativ-Studio')};
 // Vollbild über Android
 toggleFS=function(){A.toggleFullscreen()};
 // Zurück-Taste
 window.dtmBack=function(){
  const sp=$('#sliderPop');if(sp.classList.contains('show')){sp.classList.remove('show');return true}
  if($('#menuPop').classList.contains('show')){closeMenu();return true}
  if($('#modalWrap').classList.contains('show')){closeModal();return true}
  for(const id of['#viewPage','#galleryPage','#settingsPage'])if($(id).classList.contains('show')){$(id).classList.remove('show');setTimeout(resizeView,30);return true}
  if(document.body.classList.contains('focus')){setFocus(false);return true}
  if(TF.on){tfCommit();return true}
  if(hasDoc()&&S.changed){modal('App beenden?',[H('div',{},'Es gibt ungespeicherte Änderungen.')],[['Abbrechen'],['Speichern',()=>{saveProject(false)},'pri'],['Beenden ohne Speichern',()=>{A.exit()},'dang']]);return true}
  return false};
 // Beim Verlassen automatisch sichern
 window.dtmPause=async function(){if(hasDoc()&&S.changed){try{const o=await serialize();o.id='autosave';o.name=S.name;await DB.put(o)}catch(e){}}};
})();
