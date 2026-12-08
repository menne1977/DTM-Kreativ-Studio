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
function newWindow(){try{const w=window.open(location.href,'_blank');if(!w)toast('Das Fenster wurde blockiert – erlaube Pop-ups oder nutze die Tabs (＋)')}catch(e){toast('Neues Fenster geht hier nicht – nutze die Tabs oben (＋)')}}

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

/* ===================== Druck & Produktion (Normal / Sublimation / DTF) ===================== */
const PAPER={A4:[210,297],A5:[148,210],A3:[297,420],'10x15':[100,150],Letter:[216,279]};
const MODEDEF={
 norm:{mirror:false,sat:0,bri:0,cut:0,white:false,bgW:false,marks:false,choke:2},
 sub:{mirror:true,sat:15,bri:6,cut:0,white:false,bgW:true,marks:true,choke:2},
 dtf:{mirror:true,sat:0,bri:0,cut:35,white:true,bgW:false,marks:false,choke:2}};
const MODEHELP={
 norm:'Normaler Ausdruck: Das Bild wird auf die gewünschte Größe in hoher Auflösung gerechnet (weich vergrößert, scharf verkleinert) und exakt in dieser Größe gedruckt.',
 sub:'Sublimation: Motiv wird gespiegelt, auf weißem Grund mit leicht angehobenen Farben ausgegeben (Sublimationstinte wirkt auf dem Papier blasser). Schnittmarken helfen beim Zuschneiden.',
 dtf:'DTF (Direct-to-Film): Motiv gespiegelt, Ränder hart geschnitten (keine halbtransparenten Pixel), dazu eine Weiß-Maske für die weiße Unterlage – schwarz = Weißtinte. Transparenter Hintergrund bleibt erhalten.'};
function prodLayout(o,dpi){const wmm=o.wcm*10,hmm=wmm*S.h/S.w;let tw=Math.max(2,Math.round(wmm/25.4*dpi)),th=Math.max(2,Math.round(hmm/25.4*dpi));
 const n=Math.max(1,Math.round(o.n)),gp=Math.round(o.gap/25.4*dpi);let cols=1,rows=1,W=tw,H_=th,m=0;
 if(n>1){cols=o.sheet>0?Math.max(1,Math.floor((o.sheet*10/25.4*dpi+gp)/(tw+gp))):Math.ceil(Math.sqrt(n));rows=Math.ceil(n/cols);
  W=o.sheet>0?Math.max(tw,Math.round(o.sheet*10/25.4*dpi)):cols*tw+(cols-1)*gp;H_=rows*th+(rows-1)*gp}
 else if(o.marks){m=Math.round(8/25.4*dpi);W=tw+2*m;H_=th+2*m}
 return{tw,th,n,gp,cols,rows,W,H:H_,m,dpi}}
function prodFit(o){let dpi=o.dpi,L=prodLayout(o,dpi);while((L.W*L.H>120e6||L.W>20000||L.H>30000)&&dpi>40){dpi=Math.floor(dpi*0.9);L=prodLayout(o,dpi)}return L}
function scaleSmooth(src,w,h){if(w<=src.width&&h<=src.height)return hqScale(src,w,h);let c=src;while(c.width*2<=w&&c.height*2<=h){const n=mk(c.width*2,c.height*2),g=cx(n);g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);c=n}const out=mk(w,h),g=cx(out);g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h);return out}
function postPx(c,o){if(!(o.sat||o.bri||o.cut))return;const g=cx(c),w=c.width,h=c.height,sat=1+o.sat/100,bri=1+o.bri/100,cut=o.cut*2.55;
 for(let y=0;y<h;y+=256){const hh=Math.min(256,h-y),id=g.getImageData(0,y,w,hh),d=id.data;
  for(let i=0;i<d.length;i+=4){if(o.cut)d[i+3]=d[i+3]>=cut?255:0;if(!d[i+3])continue;let r=d[i],gg=d[i+1],b=d[i+2];
   if(o.sat){const l=.299*r+.587*gg+.114*b;r=l+(r-l)*sat;gg=l+(gg-l)*sat;b=l+(b-l)*sat}
   if(o.bri){r*=bri;gg*=bri;b*=bri}d[i]=r;d[i+1]=gg;d[i+2]=b}
  g.putImageData(id,0,y)}}
function whiteMask(c,choke){const w=c.width,h=c.height;const sil=mk(w,h),sg=cx(sil);sg.drawImage(c,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#000';sg.fillRect(0,0,w,h);
 let m=sil;if(choke>0){const t=mk(w,h),tg=cx(t);if('filter' in tg){tg.filter=`blur(${Math.max(0.5,choke/2)}px)`;tg.drawImage(sil,0,0);tg.filter='none';m=t}}
 const out=mk(w,h),og=cx(out);
 for(let y=0;y<h;y+=256){const hh=Math.min(256,h-y),id=cx(m).getImageData(0,y,w,hh),d=id.data;const th=choke>0&&m!==sil?250:128;
  for(let i=0;i<d.length;i+=4){const v=d[i+3]>=th?0:255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}og.putImageData(id,0,y)}
 return out}
function mirrorC(c){const n=mk(c.width,c.height),g=cx(n);g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return n}
async function produce(o,prev){
 const L=prev?null:prodFit(o);let src=flatten(o.bgW?'#fff':null);let pixk=0;
 let lay=L;let fullTw=L?L.tw:0;if(prev){const base=prodLayout({...o,n:1,marks:false,sheet:0},o.dpi);fullTw=base.tw;const s=Math.min(1,440/Math.max(base.tw,base.th));lay={tw:Math.max(2,Math.round(base.tw*s)),th:Math.max(2,Math.round(base.th*s)),n:1,cols:1,rows:1,m:0,gp:0,dpi:o.dpi};lay.W=lay.tw;lay.H=lay.th}
 if(o.pix&&fullTw>src.width*1.2){const k=detectBlock(src);if(k>1){src=deblock(src,k);pixk=k}}
 let d=scaleSmooth(src,lay.tw,lay.th);
 if(o.sharp>0&&lay.tw*lay.th<=40e6){const g=cx(d),id=g.getImageData(0,0,d.width,d.height);FILTERS.sharp.f(id.data,d.width,d.height,{a:o.sharp,r:Math.max(1,Math.round(lay.tw/Math.max(600,src.width)))});g.putImageData(id,0,0)}
 postPx(d,o);
 const wm=o.white&&o.mode==='dtf'?whiteMask(d,o.choke):null;
 let c=d,white=wm;
 if(lay.n>1){c=mk(lay.W,lay.H);const g=cx(c);if(o.bgW){g.fillStyle='#fff';g.fillRect(0,0,lay.W,lay.H)}let wc=null,wg=null;if(wm){wc=mk(lay.W,lay.H);wg=cx(wc);wg.fillStyle='#fff';wg.fillRect(0,0,lay.W,lay.H)}
  const rowW=lay.cols*lay.tw+(lay.cols-1)*lay.gp,x0=Math.round((lay.W-rowW)/2);let i=0;
  for(let r=0;r<lay.rows;r++)for(let q=0;q<lay.cols&&i<lay.n;q++,i++){const x=x0+q*(lay.tw+lay.gp),y=r*(lay.th+lay.gp);g.drawImage(d,x,y);if(wg)wg.drawImage(wm,x,y)}
  white=wc}
 else if(lay.m>0){c=mk(lay.W,lay.H);const g=cx(c);g.fillStyle='#fff';g.fillRect(0,0,lay.W,lay.H);g.drawImage(d,lay.m,lay.m);
  const len=Math.round(5/25.4*lay.dpi),gm=Math.round(1.5/25.4*lay.dpi),lw=Math.max(1,Math.round(0.25/25.4*lay.dpi));g.fillStyle='#000';const m=lay.m;
  for(const[cx_,cy_]of[[m,m],[m+lay.tw,m],[m,m+lay.th],[m+lay.tw,m+lay.th]]){const sx=cx_===m?-1:1,sy=cy_===m?-1:1;
   g.fillRect(sx<0?cx_-gm-len:cx_+gm,cy_-Math.floor(lw/2),len,lw);g.fillRect(cx_-Math.floor(lw/2),sy<0?cy_-gm-len:cy_+gm,lw,len)}}
 if(o.mirror){c=mirrorC(c);if(white)white=mirrorC(white)}
 return{c,white,dpi:lay.dpi,pixk,wmm:lay.tw/lay.dpi*25.4,hmm:lay.th/lay.dpi*25.4,Wmm:c.width/lay.dpi*25.4,Hmm:c.height/lay.dpi*25.4}}
async function prodSave(o){let res=null;await busy('Druckdatei wird berechnet…',async()=>{const r=await produce(o);const mode={norm:'Druck',sub:'Sublimation',dtf:'DTF'}[o.mode];
  const nm=safeName(S.name)+'_'+mode+'_'+Math.round(r.Wmm/10)+'x'+Math.round(r.Hmm/10)+'cm_'+r.dpi+'dpi'+(o.mirror?'_gespiegelt':'');
  download(await pngDpi(await canvasBlob(r.c,'image/png'),r.dpi),nm+'.png');
  if(r.white){await sleep(400);download(await pngDpi(await canvasBlob(r.white,'image/png'),r.dpi),nm+'_WEISS-Maske.png')}res=r});
 return res}
async function prodPrint(o){let job=null;await busy('Druck wird vorbereitet…',async()=>{const r=await produce(o);const b=await canvasBlob(r.c,'image/png');job={u:URL.createObjectURL(b),r}});
 if(!job)return;const{u,r}=job;const pa=$('#printArea');pa.innerHTML='';const P=PAPER[o.paper],pw=o.ori==='portrait'?P[0]:P[1],ph=o.ori==='portrait'?P[1]:P[0],m=o.margin;
 let w=r.Wmm,h=r.Hmm;const aw=pw-2*m,ah=ph-2*m;if(o.fit&&(w>aw||h>ah)){const s=Math.min(aw/w,ah/h);w*=s;h*=s}
 const img=H('img',{src:u,style:`width:${w}mm;height:${h}mm;display:block;margin:0 auto;image-rendering:auto`});pa.style.padding=m+'mm';pa.append(img);
 $('#pageStyle').textContent=`@page{size:${o.paper==='10x15'?'100mm 150mm':o.paper==='Letter'?'letter':o.paper} ${o.ori};margin:0}`;
 await new Promise(res=>{img.onload=res;setTimeout(res,2000)});try{window.print()}catch(e){toast('Drucken wird hier nicht unterstützt – speichere die PNG-Datei und drucke sie im RIP/Druckprogramm')}
 setTimeout(()=>URL.revokeObjectURL(u),120000)}
var _prodO=null;
function printDlg(keep){if(!hasDoc())return;
 const o=keep||_prodO||{mode:'norm',wcm:Math.max(1,Math.round(S.w/S.dpi*25.4)/10),dpi:300,sharp:30,pix:true,n:1,sheet:0,gap:5,paper:'A4',ori:S.w>=S.h?'landscape':'portrait',margin:8,fit:true,view:'c',...MODEDEF.norm};
 _prodO=o;const info=H('div',{style:'color:var(--dim);font-size:13px'});
 const pv=mk(8,8);const box=H('div',{class:'prev',style:'height:200px;flex:none'},pv);let t=null,seq=0;
 const draw=async()=>{const my=++seq;const r=await produce({...o,n:1,sheet:0,marks:false},true);if(my!==seq)return;const show=o.view==='w'&&r.white?r.white:r.c;pv.width=show.width;pv.height=show.height;const g=cx(pv);g.fillStyle='#fff';g.fillRect(0,0,pv.width,pv.height);g.drawImage(show,0,0)};
 const upd=()=>{const L=prodFit(o);const mp=(L.W*L.H/1e6).toFixed(1);info.innerHTML=`Ausgabe: <b>${L.W} × ${L.H} px</b> (${mp} MP) · <b>${(L.W/L.dpi*2.54).toFixed(1)} × ${(L.H/L.dpi*2.54).toFixed(1)} cm</b> bei ${L.dpi} dpi`+(L.n>1?` · ${L.n} Nutzen in ${L.cols} × ${L.rows}`:'')+(L.dpi<o.dpi?` · <span style="color:var(--danger)">Auflösung wegen Dateigröße auf ${L.dpi} dpi begrenzt</span>`:'')+(o.wcm*10/25.4*o.dpi>S.w*3?` · <span style="color:var(--acc)">Bild wird stark vergrößert – vorher „Bild → HD-Hochskalieren & Pixel glätten“ nutzen</span>`:'');clearTimeout(t);t=setTimeout(draw,120)};
 const setMode=m=>{Object.assign(o,MODEDEF[m]);o.mode=m;closeModal();printDlg(o);return false};
 const sub=o.mode==='sub',dtf=o.mode==='dtf';
 const body=[
  H('div',{class:'fr'},H('label',{},'Verfahren'),tgl([['norm','Normal drucken'],['sub','Sublimation'],['dtf','DTF-Film']],o,'mode',m=>setMode(m))),
  H('div',{style:'color:var(--dim);font-size:12.5px'},MODEHELP[o.mode]),
  box,
  H('div',{class:'fr'},H('label',{},'Ansicht'),tgl([['c','Farbe'],['w','Weiß-Maske']],o,'view',()=>draw()),H('span',{style:'color:var(--dim);font-size:12px'},o.mirror?'Vorschau gespiegelt – so geht es zum Drucker':'')),
  numRow('Breite (cm)',o,'wcm',1,200,0.5,upd),
  H('div',{class:'fr'},H('label',{},'Auflösung'),tgl([[150,'150 dpi'],[300,'300 dpi'],[600,'600 dpi'],[720,'720 dpi']],o,'dpi',upd),H('span',{style:'color:var(--dim);font-size:12px'},'300 = Standard · 600/720 = feinste Druckstufe')),
  H('div',{class:'fr'},chk('Spiegeln',o,'mirror',()=>draw()),chk('Pixel-Blöcke auflösen (bei kleinen Bildern)',o,'pix',()=>draw())),
  numRow('Nachschärfen',o,'sharp',0,150,1,upd),
  ...(sub?[numRow('Farben kräftiger (%)',o,'sat',0,60,1,upd),numRow('Heller (%)',o,'bri',0,30,1,upd),H('div',{class:'fr'},chk('Weißer Hintergrund',o,'bgW',upd),chk('Schnittmarken',o,'marks',upd))]:[]),
  ...(dtf?[numRow('Ränder härten (Alpha-Schwelle %)',o,'cut',0,90,1,upd),H('div',{class:'fr'},chk('Weiß-Maske mitliefern',o,'white',()=>draw())),numRow('Weiß verkleinern (px)',o,'choke',0,12,1,upd)]:[]),
  numRow('Mehrfachnutzen – Anzahl',o,'n',1,200,1,upd),
  numRow('Bogenbreite (cm, 0 = automatisch)',o,'sheet',0,120,1,upd),
  numRow('Abstand (mm)',o,'gap',0,40,1,upd),
  H('div',{class:'fr'},H('label',{},'Papier'),tgl(Object.keys(PAPER).map(k=>[k,k]),o,'paper'),tgl([['portrait','Hoch'],['landscape','Quer']],o,'ori'),chk('Einpassen',o,'fit')),
  numRow('Papierrand (mm)',o,'margin',0,20,1),
  info,
  H('div',{style:'color:var(--dim);font-size:12px'},'Windows-Tipp: Im Druckdialog „Skalierung: 100 %“ bzw. „Tatsächliche Größe“ wählen, Kopf-/Fußzeilen aus, Druckerqualität „Foto/Hoch“. Für RIP-Software (AcroRIP, CADlink…) lieber „PNG speichern“ – die Datei enthält die dpi-Angabe.')];
 modal('Drucken & Druckvorbereitung',body,[['Abbrechen'],['Drucken',async()=>{closeModal();await prodPrint(o);return false}],['PNG speichern'+(dtf&&o.white?' (+ Weiß)':''),async()=>{await prodSave(o)},'pri']]);upd()}
