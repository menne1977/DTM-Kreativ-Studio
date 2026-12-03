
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
