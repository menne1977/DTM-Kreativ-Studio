/* ===================== Mehrere Dokumente (Tabs) ===================== */
var DOCS=[],curTab=-1,tabbar=null,_intClip=false;
function docSnap(){return{w:S.w,h:S.h,dpi:S.dpi,name:S.name,projId:S.projId,layers:S.layers,ai:S.ai,zoom:S.zoom,vx:S.vx,vy:S.vy,sel:S.sel,changed:S.changed,U:UNDO,R:REDO,cs:CLONE.src,co:CLONE.off}}
function docLoad(d){S.w=d.w;S.h=d.h;S.dpi=d.dpi;S.name=d.name;S.projId=d.projId;S.layers=d.layers;S.ai=d.ai;S.zoom=d.zoom;S.vx=d.vx;S.vy=d.vy;S.sel=d.sel;UNDO=d.U;REDO=d.R;CLONE.src=d.cs;CLONE.off=d.co;S.cursor=null;selDraft=null;gradDraft=null;shapeDraft=null;strokeOn=false;auxResize();afterChange(true);S.changed=d.changed;updZoom();renderOpts();dirty();updDocInfo();updUndoBtns()}
/* wird vor dem Anlegen/Öffnen eines neuen Dokuments aufgerufen: das aktuelle bleibt als Tab offen */
function tabNew(){if(!DOCS)return;
 if(hasDoc()){if(curTab<0||curTab>=DOCS.length||DOCS[curTab]!==null){DOCS.push(null);curTab=DOCS.length-1}tfCommit();DOCS[curTab]=docSnap()}
 DOCS.push(null);curTab=DOCS.length-1;
 if(DOCS.length>6)toast('Viele Dokumente offen – das braucht Arbeitsspeicher. Schließe nicht benötigte Tabs.',3500)}
function tabSwitch(i){if(i===curTab||i<0||i>=DOCS.length||strokeOn)return;tfCommit();closeMenu();DOCS[curTab]=docSnap();const d=DOCS[i];DOCS[i]=null;curTab=i;docLoad(d)}
function tabReset(){S.w=0;S.h=0;S.layers=[];S.ai=0;S.sel=null;S.name='Unbenannt';S.projId=null;S.changed=false;UNDO=[];REDO=[];strokeOn=false;renderLayers();dirty();updDocInfo();updUndoBtns()}
function tabClose(i,force){if(strokeOn)return;const cur=i===curTab,d=cur?null:DOCS[i];const nm=cur?S.name:d.name,ch=cur?S.changed:d.changed;
 if(ch&&!force){modal('Dokument schließen?',[H('div',{},'„'+nm+'“ hat ungespeicherte Änderungen.')],[['Abbrechen'],['Ohne Speichern schließen',()=>{tabClose(i,true)},'dang']]);return}
 if(cur){tfCommit();DOCS.splice(i,1);if(!DOCS.length){curTab=-1;tabReset()}else{const j=Math.min(i,DOCS.length-1),n=DOCS[j];DOCS[j]=null;curTab=j;docLoad(n)}}
 else{DOCS.splice(i,1);if(i<curTab)curTab--}
 buildTabs()}
function buildTabs(){if(!tabbar)return;tabbar.innerHTML='';if(!hasDoc()&&!DOCS.length){tabbar.style.display='none';return}tabbar.style.display='flex';
 DOCS.forEach((d,i)=>{const cur=i===curTab,nm=cur?S.name:d.name,ch=cur?S.changed:d.changed;
  tabbar.append(H('div',{class:'dtab'+(cur?' on':''),title:nm,onclick:()=>tabSwitch(i)},H('span',{class:'tn'},(ch?'• ':'')+nm),H('button',{class:'tx',title:'Schließen',onclick:e=>{e.stopPropagation();tabClose(i)}},'×')))});
 tabbar.append(H('button',{class:'dtab plus',title:'Neues Dokument – das aktuelle bleibt offen',onclick:()=>newDlg()},'＋'))}
(function(){
 const st=document.createElement('style');st.textContent=`#tabbar{position:absolute;left:8px;right:8px;top:6px;z-index:6;display:none;gap:4px;overflow-x:auto;scrollbar-width:none;pointer-events:none}
#tabbar::-webkit-scrollbar{display:none}#tabbar>*{pointer-events:auto}
.dtab{display:flex;align-items:center;gap:4px;max-width:190px;flex:0 0 auto;height:30px;padding:0 6px 0 12px;border-radius:9px;background:rgba(30,32,38,.86);color:var(--dim);border:1px solid var(--line);font-size:13px;cursor:pointer;min-height:0;box-sizing:border-box}
.dtab.on{background:var(--acc);color:#fff;border-color:transparent}
.dtab .tn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtab .tx{all:unset;width:22px;height:22px;display:grid;place-items:center;border-radius:6px;cursor:pointer;font-size:16px}
.dtab .tx:hover{background:rgba(255,255,255,.22)}
.dtab.plus{padding:0 12px;font-size:16px}
body.focus #tabbar{display:none!important}
#dropHint{position:fixed;inset:0;z-index:99;display:none;align-items:center;justify-content:center;background:rgba(10,12,16,.72);color:#fff;font-size:22px;font-weight:600;pointer-events:none;border:4px dashed var(--acc);box-sizing:border-box}
#dropHint.show{display:flex}`;document.head.append(st);
 tabbar=H('div',{id:'tabbar'});$('#stage').append(tabbar);
 ['pointerdown','pointermove','pointerup','pointercancel','wheel','contextmenu','dblclick'].forEach(t=>tabbar.addEventListener(t,e=>e.stopPropagation()));
 buildTabs();
})();
function newWindow(){try{const w=window.open(location.href.split('#')[0]+'#neu','_blank');if(!w)toast('Das Fenster wurde blockiert – erlaube Pop-ups oder nutze die Tabs (＋)')}catch(e){toast('Neues Fenster geht hier nicht – nutze die Tabs oben (＋)')}}

/* ===================== Einfügen & Ziehen von Bildern ===================== */
window.addEventListener('blur',()=>{_intClip=false});
async function sysCopy(c){try{if(!navigator.clipboard||!window.ClipboardItem)return;let src=c;if(S.sel&&S.sel.bb){const b=S.sel.bb,x=Math.max(0,Math.floor(b.x)),y=Math.max(0,Math.floor(b.y)),w=Math.min(S.w-x,Math.ceil(b.w)),h=Math.min(S.h-y,Math.ceil(b.h));if(w>0&&h>0){src=mk(w,h);cx(src).drawImage(c,x,y,w,h,0,0,w,h)}}
 const b=await canvasBlob(src,'image/png');if(b)await navigator.clipboard.write([new ClipboardItem({'image/png':b})])}catch(e){}}
function imgFilesFromData(dt){const out=[];for(const f of [...(dt.files||[])])if(f.type.startsWith('image/')||/\.(png|jpe?g|webp|gif|bmp|avif|heic)$/i.test(f.name))out.push(f);
 if(!out.length)for(const it of [...(dt.items||[])])if(it.kind==='file'&&it.type.startsWith('image/')){const f=it.getAsFile();if(f)out.push(f)}return out}
async function urlToFile(u){try{const r=await fetch(u);const b=await r.blob();if(b.type.startsWith('image/'))return new File([b],'Eingefügt.'+(b.type.split('/')[1]||'png').replace('jpeg','jpg'),{type:b.type})}catch(e){}
 try{const im=await new Promise((res,rej)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=rej;i.src=u});const c=mk(im.naturalWidth,im.naturalHeight);cx(c).drawImage(im,0,0);const b=await canvasBlob(c,'image/png');return new File([b],'Eingefügt.png',{type:'image/png'})}catch(e){return null}}
async function filesFromHtmlOrUrl(dt){let u=null;const html=dt.getData&&dt.getData('text/html');if(html){const m=/<img[^>]+src=["']([^"']+)["']/i.exec(html);if(m)u=m[1].replace(/&amp;/g,'&')}
 if(!u){const t=(dt.getData&&(dt.getData('text/uri-list')||dt.getData('text/plain'))||'').trim();if(/^(https?:|data:image\/)/i.test(t)&&(/\.(png|jpe?g|webp|gif|bmp|avif)(\?|#|$)/i.test(t)||t.startsWith('data:image/')))u=t}
 if(!u)return[];const f=await urlToFile(u);return f?[f]:[]}
async function openProjFile(f){await busy('Projekt wird geladen…',async()=>{const j=JSON.parse(await f.text());if(!j.layers)throw new Error('Keine gültige Projektdatei');await deserialize(j);S.projId=null})}
async function takeInput(dt,forceNew){
 const proj=[...(dt.files||[])].find(f=>/\.dtmstudio$/i.test(f.name));if(proj){await openProjFile(proj);return true}
 let files=imgFilesFromData(dt);if(!files.length)files=await filesFromHtmlOrUrl(dt);
 if(!files.length){if([...(dt.files||[])].some(f=>/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)))toast('PDF-Dateien öffnest du über „Bild öffnen“ in der App (Android)');return false}
 await loadImages(files,(!hasDoc()||forceNew)?'new':'layers');return true}
window.addEventListener('paste',async e=>{const t=e.target;if(t&&t.closest&&t.closest('input,textarea,[contenteditable=true]'))return;if($('#modalWrap').classList.contains('show'))return;
 const dt=e.clipboardData;if(!dt)return;
 if(_intClip&&CLIP&&hasDoc()&&!e.shiftKey){e.preventDefault();pasteClip();return}
 e.preventDefault();const ok=await takeInput(dt,e.shiftKey);if(!ok&&CLIP&&hasDoc())pasteClip();else if(!ok)toast('Kein Bild in der Zwischenablage')});
async function pasteFromClipboard(){
 try{if(!navigator.clipboard||!navigator.clipboard.read)throw 0;const items=await navigator.clipboard.read();const files=[];
  for(const it of items){const t=it.types.find(x=>x.startsWith('image/'));if(t){const b=await it.getType(t);files.push(new File([b],'Eingefügt.png',{type:t}))}}
  if(files.length){await loadImages(files,hasDoc()?'layers':'new');return}
  if(CLIP&&hasDoc()){pasteClip();return}toast('Kein Bild in der Zwischenablage')}
 catch(e){if(CLIP&&hasDoc())pasteClip();else toast('Zugriff auf die Zwischenablage nicht erlaubt – drücke Strg+V oder ziehe das Bild ins Fenster',3500)}}
(function(){
 const hint=H('div',{id:'dropHint'},'Bild(er) hier ablegen');document.body.append(hint);let depth=0;
 const hasFiles=e=>{const t=e.dataTransfer&&e.dataTransfer.types;return t&&([...t].includes('Files')||[...t].includes('text/uri-list')||[...t].includes('text/html'))};
 document.addEventListener('dragenter',e=>{if(!hasFiles(e))return;depth++;hint.classList.add('show')});
 document.addEventListener('dragleave',e=>{depth=Math.max(0,depth-1);if(!depth)hint.classList.remove('show')});
 document.addEventListener('dragover',e=>{if(!hasFiles(e)||(e.target.closest&&e.target.closest('input,textarea')))return;e.preventDefault();e.dataTransfer.dropEffect='copy'});
 document.addEventListener('drop',async e=>{depth=0;hint.classList.remove('show');if(!e.dataTransfer||(e.target.closest&&e.target.closest('input,textarea')))return;e.preventDefault();await takeInput(e.dataTransfer,e.shiftKey)});
 /* Menüs & Startbildschirm */
 const dm=MENUS['Datei'];const ip=dm.findIndex(x=>x[0]==='Drucken…');if(ip>=0)dm.splice(ip,1,['Drucken / Sublimation / DTF…',()=>printDlg()]);
 dm.splice(1,0,['Aus Zwischenablage öffnen / einfügen',()=>pasteFromClipboard(),'Strg+V']);
 if(!window.AndroidBridge)dm.splice(1,0,['Neues Fenster öffnen (PC)',()=>newWindow()]);
 dm.push('-',['Aktuelles Dokument schließen',()=>{if(curTab>=0)tabClose(curTab)}]);
 const bm=MENUS['Bearbeiten'];const ie=bm.findIndex(x=>x[0]==='Einfügen als neue Ebene');bm.splice(ie+1,0,['Aus Zwischenablage öffnen / einfügen',()=>pasteFromClipboard(),'Strg+V']);
 const row=$('#emptyHint .row');if(row)row.append(H('button',{onclick:()=>pasteFromClipboard()},'Aus Zwischenablage'));
 const p=$('#emptyHint p');if(p)p.textContent='Malen, zeichnen, Fotos bearbeiten, Collagen bauen und drucken. Bilder kannst du auch einfach hereinziehen oder mit Strg+V einfügen.';
})();

/* ===================== PNG/JPG mit Auflösung (dpi) ===================== */
const _crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u,s,e){let c=0xFFFFFFFF;for(let i=s;i<e;i++)c=_crcT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
async function pngDpi(blob,dpi){try{const buf=new Uint8Array(await blob.arrayBuffer());if(buf[0]!==0x89||buf[1]!==0x50||buf[12]!==0x49)return blob;
 const ppm=Math.round(dpi/0.0254),ch=new Uint8Array(21),dv=new DataView(ch.buffer);dv.setUint32(0,9);ch.set([0x70,0x48,0x59,0x73],4);dv.setUint32(8,ppm);dv.setUint32(12,ppm);ch[16]=1;dv.setUint32(17,crc32(ch,4,17));
 const out=new Uint8Array(buf.length+21);out.set(buf.subarray(0,33),0);out.set(ch,33);out.set(buf.subarray(33),54);return new Blob([out],{type:'image/png'})}catch(e){return blob}}
async function jpgDpi(blob,dpi){try{const buf=new Uint8Array(await blob.arrayBuffer());if(buf[2]===0xFF&&buf[3]===0xE0&&buf[6]===0x4A&&buf[7]===0x46){buf[13]=1;buf[14]=(dpi>>8)&255;buf[15]=dpi&255;buf[16]=(dpi>>8)&255;buf[17]=dpi&255;return new Blob([buf],{type:'image/jpeg'})}return blob}catch(e){return blob}}
