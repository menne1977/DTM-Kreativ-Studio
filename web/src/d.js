/* ===================== Ebenen ===================== */
const BLENDS=[['source-over','Normal'],['multiply','Multiplizieren'],['screen','Negativ multiplizieren'],['overlay','Überlagern'],['soft-light','Weiches Licht'],['hard-light','Hartes Licht'],['darken','Abdunkeln'],['lighten','Aufhellen'],['color-dodge','Farbig abwedeln'],['color-burn','Farbig nachbelichten'],['difference','Differenz'],['exclusion','Ausschluss'],['hue','Farbton'],['saturation','Sättigung'],['color','Farbe'],['luminosity','Luminanz']];
let thumbT=null,thumbAll=false;
function thumbs(all){thumbAll=thumbAll||!!all;clearTimeout(thumbT);thumbT=setTimeout(()=>{const ls=thumbAll?S.layers:[AL()];thumbAll=false;for(const l of ls)if(l)drawThumb(l)},250)}
function drawThumb(l){const c=document.querySelector(`canvas[data-lid="${l.id}"]`);if(!c)return;const g=cx(c);c.width=96;c.height=72;for(let x=0;x<96;x+=12)for(let y=0;y<72;y+=12){g.fillStyle=((x+y)/12)%2?'#d4d4d8':'#fff';g.fillRect(x,y,12,12)}const s=Math.min(96/S.w,72/S.h);g.imageSmoothingQuality='high';g.drawImage(l.c,(96-S.w*s)/2,(72-S.h*s)/2,S.w*s,S.h*s)}
function renderLayers(){
 const L=$('#layerList');L.innerHTML='';$('#layerCount').textContent=S.layers.length?S.layers.length+'':'';
 for(let i=S.layers.length-1;i>=0;i--){const l=S.layers[i];
  const row=H('div',{class:'lr'+(i===S.ai?' on':'')+(l.vis?'':' hid'),onclick:()=>{if(S.ai!==i){tfCommit();S.ai=i;renderLayers();renderOpts()}}},
   H('button',{class:'ib',html:icon(l.vis?'eye':'eyeoff'),title:'Sichtbar',onclick:e=>{e.stopPropagation();pushU(docE(),'vis');l.vis=!l.vis;renderLayers();dirty()}}),
   H('canvas',{'data-lid':l.id}),
   H('div',{class:'nm'},l.name,H('small',{},(l.lockA?'🔒 ':'')+Math.round(l.op*100)+'% · '+(BLENDS.find(b=>b[0]===l.blend)||['','Normal'])[1])),
   H('button',{class:'ib',html:icon('more'),title:'Eigenschaften',onclick:e=>{e.stopPropagation();S.ai=i;renderLayers();layerDlg()}}));
  L.append(row);drawThumb(l)}
 const l=AL();const bs=$('#blendSel');bs.innerHTML='';BLENDS.forEach(([v,n])=>bs.append(H('option',{value:v,selected:l&&l.blend===v},n)));bs.disabled=!l;
 const os=$('#opStp');os.innerHTML='';if(l){const o={v:Math.round(l.op*100)};os.append(stepper('',o,'v',0,100,1,v=>v+'%',v=>{pushU(docE(),'op'+l.id);l.op=v/100;const sm=document.querySelector('.lr.on small');if(sm)sm.textContent=(l.lockA?'🔒 ':'')+v+'% · '+(BLENDS.find(b=>b[0]===l.blend)||['','Normal'])[1]}))}
}
$('#blendSel').addEventListener('change',e=>{const l=AL();if(!l)return;pushU(docE());l.blend=e.target.value;renderLayers();dirty()});
function addLayer(name){if(!hasDoc())return;tfCommit();pushU(docE());const l=newLayer(name||('Ebene '+(S.layers.length+1)));S.layers.splice(S.ai+1,0,l);S.ai++;afterChange();return l}
function dupLayer(){const l=AL();if(!l)return;tfCommit();pushU(docE());const n=newLayer(l.name+' Kopie');n.x.drawImage(l.c,0,0);Object.assign(n,{vis:l.vis,op:l.op,blend:l.blend,lockA:l.lockA});S.layers.splice(S.ai+1,0,n);S.ai++;afterChange()}
function delLayer(){if(S.layers.length<=1){clearLayer();return}tfCommit();pushU(docE());S.layers.splice(S.ai,1);S.ai=Math.max(0,S.ai-1);afterChange()}
function moveLayer(d){const j=S.ai+d;if(j<0||j>=S.layers.length)return;tfCommit();pushU(docE());const a=S.layers;[a[S.ai],a[j]]=[a[j],a[S.ai]];S.ai=j;afterChange()}
function mergeDown(){if(S.ai<1){toast('Keine Ebene darunter');return}tfCommit();const up=AL(),lo=S.layers[S.ai-1];pushU([docE(),pxE(lo.c)]);const g=lo.x;g.save();g.globalAlpha=up.op;g.globalCompositeOperation=up.blend;if(up.vis)g.drawImage(up.c,0,0);g.restore();S.layers.splice(S.ai,1);S.ai--;afterChange(true)}
function flattenAll(){if(S.layers.length<2)return;tfCommit();pushU(docE());const c=flatten();const l=newLayer('Hintergrund');l.x.drawImage(c,0,0);S.layers=[l];S.ai=0;afterChange(true)}
function clearLayer(){const l=AL();if(!l)return;tfCommit();pushU([pxE(l.c)]);if(S.sel){l.x.save();l.x.globalCompositeOperation='destination-out';l.x.drawImage(S.sel.m,0,0);l.x.restore()}else l.x.clearRect(0,0,S.w,S.h);afterStroke()}
function fillLayer(col){const l=AL();if(!l)return;tfCommit();SC.x.clearRect(0,0,S.w,S.h);SC.x.fillStyle=rgbStr(col,1);SC.x.fillRect(0,0,S.w,S.h);commitGeneric(col[3])}
function flipLayer(h){const l=AL();if(!l)return;tfCommit();pushU([pxE(l.c)]);const t=cloneC(l.c),g=l.x;g.save();g.clearRect(0,0,S.w,S.h);if(h){g.translate(S.w,0);g.scale(-1,1)}else{g.translate(0,S.h);g.scale(1,-1)}g.drawImage(t,0,0);g.restore();afterStroke()}
function buildLayerBar(){const b=$('#layerBar');b.innerHTML='';[['plus','Neue Ebene',()=>addLayer()],['dup','Duplizieren',dupLayer],['img','Bild als Ebene',()=>openImages('layers')],['up','Nach oben',()=>moveLayer(1)],['down','Nach unten',()=>moveLayer(-1)],['merge','Mit darunter zusammenfügen',mergeDown],['trash','Löschen',delLayer]].forEach(([i,t,f])=>b.append(H('button',{class:'ib',title:t,html:icon(i),onclick:f})))}

/* ===================== Menüs ===================== */
const MENUS={
 'Datei':[['Neu…',()=>newDlg(),'Strg+N'],['Bild öffnen…',()=>openImages('new')],['Bilder als Ebenen platzieren…',()=>openImages('layers')],['Collage aus mehreren Bildern…',()=>openImages('collage')],'-',['Meine Projekte…',()=>gallery()],['Speichern',()=>saveProject(false),'Strg+S'],['Speichern unter…',()=>saveProject(true)],'-',['Projektdatei exportieren (.dtmstudio)',()=>exportProjFile()],['Projektdatei öffnen…',()=>$('#fileProj').click()],'-',['Bild exportieren (PNG / JPG / WebP)…',()=>exportDlg()],['Drucken…',()=>printDlg()]],
 'Bearbeiten':[['Rückgängig',undo,'2 Finger tippen'],['Wiederholen',redo,'3 Finger tippen'],'-',['Ausschneiden',()=>copySel(true)],['Kopieren',()=>copySel(false)],['Kopieren (alle Ebenen)',()=>copySel(false,false,true)],['Einfügen als neue Ebene',()=>pasteClip()],'-',['Auswahl/Ebene löschen',()=>clearSel()],['Mit Vordergrundfarbe füllen',()=>fillLayer(S.fg)],['Mit Hintergrundfarbe füllen',()=>fillLayer(S.bg)]],
 'Bild':[['Bildgröße…',()=>imgSizeDlg()],['Arbeitsfläche…',()=>canvasDlg()],['HD-Hochskalieren & Glätten…',()=>upscaleDlg()],'-',['Auf Auswahl zuschneiden',()=>cropToSel()],['Auf Inhalt zuschneiden',()=>trimDoc()],'-',['90° nach rechts drehen',()=>rotateDoc(90)],['90° nach links drehen',()=>rotateDoc(-90)],['180° drehen',()=>rotateDoc(180)],['Horizontal spiegeln',()=>flipDoc(true)],['Vertikal spiegeln',()=>flipDoc(false)],'-',['✨ Hintergrund entfernen…',()=>bgRemoveDlg()]],
 'Ebene':[['Neue Ebene',()=>addLayer()],['Duplizieren',dupLayer],['Löschen',delLayer],['Eigenschaften…',()=>layerDlg()],'-',['Nach oben',()=>moveLayer(1)],['Nach unten',()=>moveLayer(-1)],['Mit darunter zusammenfügen',mergeDown],['Auf eine Ebene reduzieren',flattenAll],'-',['Transformieren (Größe/Drehen)',()=>{setTool('move');tfStart()}],['Ebene horizontal spiegeln',()=>flipLayer(true)],['Ebene vertikal spiegeln',()=>flipLayer(false)],['Transparenz schützen ein/aus',()=>{const l=AL();if(l){pushU(docE());l.lockA=!l.lockA;renderLayers();toast(l.lockA?'Transparenz geschützt – du malst nur auf vorhandene Pixel':'Transparenz frei')}}],'-',['Schlagschatten…',()=>fxDlg('shadow')],['Kontur…',()=>fxDlg('stroke')],['Leuchten außen…',()=>fxDlg('glow')],'-',['Ebene leeren',clearLayer]],
 'Auswahl':[['Alles auswählen',selAll,'Strg+A'],['Auswahl aufheben',selNone,'Strg+D'],['Umkehren',selInvert],'-',['Weiche Kante…',()=>numDlg('Weiche Kante','Radius (px)',8,1,200,selFeather)],['Erweitern…',()=>numDlg('Auswahl erweitern','Pixel',5,1,200,v=>selGrow(v))],['Verkleinern…',()=>numDlg('Auswahl verkleinern','Pixel',5,1,200,v=>selGrow(-v))],'-',['Auswahl aus Ebene (Motiv)',selFromAlpha],['Auswahl als neue Ebene',()=>copySel(false,true)],['Auf Auswahl zuschneiden',()=>cropToSel()]],
 'Filter':null,
 'Ansicht':[['Einpassen',fitView,'Strg+0'],['100 % (Pixel)',()=>zoomTo(1)],['Vergrößern',()=>zoomAt(1.25)],['Verkleinern',()=>zoomAt(0.8)],'-',['Ganzes Pad zum Malen',()=>setFocus(true)],['Seitenleiste ein/aus',toggleSide],['Echtes Vollbild ein/aus',toggleFS],'-',['Einstellungen…',()=>settingsPage()]]
};
function filterMenu(){const a=[{h:'Korrekturen'}];for(const k of['bc','hsl','bal','exp','temp','vib','auto','curves'])a.push([FILTERS[k].n+(FILTERS[k].p.length?'…':''),()=>filterDlg(k)]);a.push({h:'Schwarz-Weiß & Farbe'});for(const k of['gray','sepia','duo','inv','post','thr'])a.push([FILTERS[k].n+(FILTERS[k].p.length?'…':''),()=>filterDlg(k)]);a.push({h:'Schärfe & Qualität'});for(const k of['sharp','smooth','median','blur'])a.push([FILTERS[k].n+'…',()=>filterDlg(k)]);a.push(['HD-Hochskalieren…',()=>upscaleDlg()]);a.push({h:'Effekte'});for(const k of['glow','vig','pixel','emboss','edge','sketch','noise','oil'])a.push([FILTERS[k].n+(FILTERS[k].p.length?'…':''),()=>filterDlg(k)]);a.push('-',['✨ Hintergrund entfernen…',()=>bgRemoveDlg()]);return a}
function buildMenubar(){const m=$('#menubar');m.innerHTML='';for(const k of Object.keys(MENUS))m.append(H('button',{onclick:e=>openMenu(e.currentTarget,k==='Filter'?filterMenu():MENUS[k])},k))}
function openMenu(btn,items){const p=$('#menuPop');if(p.classList.contains('show')&&p._btn===btn){closeMenu();return}p.innerHTML='';p._btn=btn;$$('#menubar button').forEach(b=>b.classList.toggle('on',b===btn));
 for(const it of items){if(it==='-'){p.append(H('div',{class:'msep'}));continue}if(it.h){p.append(H('div',{class:'mh'},it.h));continue}p.append(H('button',{class:'mi',onclick:()=>{closeMenu();if(!hasDoc()&&!/Neu|öffnen|Projekte|Einstellungen|Collage|Vollbild|Seitenleiste|›|Zurück/.test(it[0])){toast('Erst eine Datei anlegen oder ein Bild öffnen');return}it[1]()}},H('span',{},it[0]),it[2]?H('small',{},it[2]):''))}
 const r=btn.getBoundingClientRect();p.style.left=Math.min(r.left,innerWidth-260)+'px';p.style.top=(r.bottom+4)+'px';p.classList.add('show')}
function phoneMenu(btn){const root=Object.keys(MENUS).map(k=>[k+'  ›',()=>openMenu(btn,[[ '‹ Zurück',()=>phoneMenu(btn)],'-'].concat(k==='Filter'?filterMenu():MENUS[k]))]);openMenu(btn,root)}
function closeMenu(){$('#menuPop').classList.remove('show');$$('#menubar button').forEach(b=>b.classList.remove('on'))}
document.addEventListener('pointerdown',e=>{const p=$('#menuPop');if(p.classList.contains('show')&&!p.contains(e.target)&&!e.target.closest('#menubar'))closeMenu()});

/* ===================== Dialog-Helfer ===================== */
let modalOk=null;
function modal(title,body,buttons){const m=$('#modal');m.innerHTML='';m.className='';const mb=H('div',{class:'mb'},body);const mf=H('div',{class:'mf'});
 for(const[l,f,cls]of buttons){mf.append(H('button',{class:cls||'',onclick:async()=>{const r=f?await f():undefined;if(r!==false)closeModal()}},l))}
 m.append(H('h3',{},title),mb,mf);$('#modalWrap').classList.add('show');return mb}
function closeModal(){$('#modalWrap').classList.remove('show')}
function numRow(label,obj,key,min,max,step,onch,fmt){return H('div',{class:'fr'},H('label',{},label),stepper('',obj,key,min,max,step,fmt||(v=>String(v)),onch),H('input',{type:'range',min,max,step,value:obj[key],style:'flex:1;min-width:120px',oninput:e=>{obj[key]=+e.target.value;const b=e.target.parentNode.querySelector('.stp b');if(b)b.textContent=fmt?fmt(obj[key]):obj[key];onch&&onch(obj[key])}}))}
function numDlg(title,label,def,min,max,fn){const o={v:def};modal(title,[numRow(label,o,'v',min,max,1)],[['Abbrechen'],['OK',()=>busy('',()=>fn(o.v)),'pri']])}
const UNITS={px:1,mm:25.4,cm:2.54,in:1};
const toPx=(v,u,dpi)=>u==='px'?v:u==='in'?v*dpi:v/UNITS[u]*dpi;
const fromPx=(px,u,dpi)=>u==='px'?px:u==='in'?px/dpi:px/dpi*UNITS[u];

/* ===================== Neue Datei ===================== */
const DOCPRE=[['Pad quer','2048×1280 px (Redmi Pad 2)',2048,1280,'px',250],['Pad hoch','1280×2048 px (Redmi Pad 2)',1280,2048,'px',250],['Full HD','1920×1080 px',1920,1080,'px',72],['4K','3840×2160 px',3840,2160,'px',72],['Quadrat','2048×2048 px',2048,2048,'px',72],['Insta Post','1080×1350 px',1080,1350,'px',72],['A4 hoch','210×297 mm · 300 dpi',210,297,'mm',300],['A4 quer','297×210 mm · 300 dpi',297,210,'mm',300],['A5 hoch','148×210 mm · 300 dpi',148,210,'mm',300],['A3 hoch','297×420 mm · 200 dpi',297,420,'mm',200],['Foto 10×15','100×150 mm · 300 dpi',100,150,'mm',300],['Foto 13×18','130×180 mm · 300 dpi',130,180,'mm',300],['Postkarte','148×105 mm · 300 dpi',148,105,'mm',300],['Visitenkarte','85×55 mm · 300 dpi',85,55,'mm',300]];
function newDlg(){
 const o={w:2048,h:1280,u:'px',dpi:250,bg:'white',name:'Unbenannt'};
 const wI=H('input',{type:'number',value:o.w,step:'any',min:1}),hI=H('input',{type:'number',value:o.h,step:'any',min:1}),dI=H('input',{type:'number',value:o.dpi,min:30,max:1200});
 const uS=H('select',{},['px','mm','cm','in'].map(u=>H('option',{value:u},u)));const info=H('div',{style:'color:var(--dim);font-size:13px'});
 const nI=H('input',{type:'text',value:o.name,style:'width:240px'});
 const upd=()=>{const w=Math.round(toPx(+wI.value||1,uS.value,+dI.value||72)),h=Math.round(toPx(+hI.value||1,uS.value,+dI.value||72));const mp=w*h/1e6;info.innerHTML=`Ergebnis: <b>${w} × ${h} px</b> (${mp.toFixed(1)} MP) · Druckgröße ${fromPx(w,'mm',+dI.value).toFixed(0)} × ${fromPx(h,'mm',+dI.value).toFixed(0)} mm`+(mp>30?' · <span style="color:var(--danger)">sehr groß – kann das Pad überlasten</span>':'');return[w,h]};
 [wI,hI,dI].forEach(i=>i.addEventListener('input',upd));
 uS.addEventListener('change',()=>{const d=+dI.value||72;const pw=toPx(+wI.value,o.u,d),ph=toPx(+hI.value,o.u,d);o.u=uS.value;wI.value=+fromPx(pw,o.u,d).toFixed(o.u==='px'?0:2);hI.value=+fromPx(ph,o.u,d).toFixed(o.u==='px'?0:2);upd()});
 const pick=p=>{o.u=p[4];uS.value=p[4];wI.value=p[2];hI.value=p[3];dI.value=p[5];upd()};const pre=H('div',{class:'presets'},[...(typeof upreList==='function'?upreList():[]),...DOCPRE].map(p=>H('button',{onclick:e=>{pre.querySelectorAll('button').forEach(b=>b.classList.remove('on'));e.currentTarget.classList.add('on');pick(p)}},p[0],H('small',{},p[1]))));
 const svN=H('input',{type:'text',placeholder:'Name der Größe, z. B. Tasse 20×9 cm',style:'flex:1;min-width:180px'});const svRow=H('div',{class:'fr'},H('label',{},'Eigene Größe'),svN,H('button',{onclick:()=>{const n=svN.value.trim();if(!n){toast('Bitte einen Namen eingeben');return}upreAdd({n,w:+wI.value,h:+hI.value,u:uS.value,dpi:+dI.value||72});toast('Größe „'+n+'“ gespeichert – erscheint oben und auf dem Startbildschirm');svN.value='';closeModal();setTimeout(newDlg,30)}},'★ Speichern'));
 if(newDlg._pre){pick(newDlg._pre);newDlg._pre=null}
 const bgT=tgl([['white','Weiß'],['transparent','Transparent'],['black','Schwarz'],['color','Hintergrundfarbe']],o,'bg');
 const swap=H('button',{onclick:()=>{const a=wI.value;wI.value=hI.value;hI.value=a;upd()}},'⇄ Hoch/Quer');
 modal('Neue Datei',[H('div',{class:'fr'},H('label',{},'Name'),nI),pre,H('div',{class:'fr'},H('label',{},'Breite'),wI,H('label',{style:'min-width:auto'},'Höhe'),hI,uS,swap),H('div',{class:'fr'},H('label',{},'Auflösung (dpi)'),dI,H('span',{style:'color:var(--dim);font-size:12px'},'300 = Fotodruck, 150 = Poster, 72 = Bildschirm')),H('div',{class:'fr'},H('label',{},'Hintergrund'),bgT),info,svRow],
  [['Abbrechen'],['Erstellen',()=>{const[w,h]=upd();if(w>12000||h>12000||w*h>60e6){toast('Zu groß – max. 12000 px pro Seite / 60 MP');return false}const bg=o.bg==='white'?'#fff':o.bg==='black'?'#000':o.bg==='color'?rgbStr(S.bg,1):null;newDoc(w,h,+dI.value||72,bg,nI.value||'Unbenannt')},'pri']]);upd();
}
function newDoc(w,h,dpi,bg,name){try{tabNew()}catch(e){}tfCommit();S.w=w;S.h=h;S.dpi=dpi;S.name=name||'Unbenannt';S.projId=null;S.sel=null;CLONE.src=null;auxResize();const l=newLayer(bg?'Hintergrund':'Ebene 1');if(bg){l.x.fillStyle=bg;l.x.fillRect(0,0,w,h)}S.layers=[l];S.ai=0;UNDO=[];REDO=[];S.changed=false;afterChange(true);S.changed=false;resizeView();fitView();updDocInfo()}

/* ===================== Bilder laden ===================== */
let openMode='new';
function openImages(mode){openMode=mode;$('#fileImg').value='';$('#fileImg').click()}
$('#fileImg').addEventListener('change',e=>{const f=[...e.target.files];if(f.length)loadImages(f,openMode)});
function fileToImg(f){return new Promise((res,rej)=>{const u=URL.createObjectURL(f);const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('Bild nicht lesbar: '+(f.name||'')));i.src=u})}
async function loadImages(files,mode){await busy('Bilder werden geladen…',async()=>{
 const imgs=[];for(const f of files){try{const im=await fileToImg(f);im._name=(f.name||'Bild').replace(/\.[^.]+$/,'');imgs.push(im)}catch(e){toast(e.message)}}
 if(!imgs.length)return;let start=0;
 if(mode==='new'||!hasDoc()){const a=imgs[0];let w=a.naturalWidth,h=a.naturalHeight;const mx=8000;if(w>mx||h>mx){const s=mx/Math.max(w,h);w=Math.round(w*s);h=Math.round(h*s)}
  if(mode==='collage'){w=Math.max(2048,w);h=Math.round(w*0.75)}
  newDoc(w,h,300,mode==='collage'?'#fff':null,a._name);if(mode!=='collage'){const l=AL();l.name=a._name;l.x.imageSmoothingQuality='high';l.x.drawImage(a,0,0,w,h);start=1;afterChange(true)}}
 if(start>=imgs.length){fitView();return}
 pushU(docE());const rest=imgs.slice(start);const n=rest.length;
 if(mode==='collage'){const cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols),gap=Math.round(Math.min(S.w,S.h)*0.02),cw=(S.w-gap*(cols+1))/cols,ch=(S.h-gap*(rows+1))/rows;
  rest.forEach((im,i)=>{const l=newLayer(im._name);const c=i%cols,r=Math.floor(i/cols);const s=Math.min(cw/im.naturalWidth,ch/im.naturalHeight);const w=im.naturalWidth*s,h=im.naturalHeight*s;const x=gap+c*(cw+gap)+(cw-w)/2,y=gap+r*(ch+gap)+(ch-h)/2;l.x.imageSmoothingQuality='high';l.x.drawImage(im,x,y,w,h);S.layers.splice(S.ai+1,0,l);S.ai++});
  toast(n+' Bilder als Collage angeordnet – mit „Verschieben“ einzeln anpassen')}
 else{rest.forEach((im,i)=>{const l=newLayer(im._name);let s=Math.min(1,S.w*0.9/im.naturalWidth,S.h*0.9/im.naturalHeight);const w=im.naturalWidth*s,h=im.naturalHeight*s;const off=i*Math.min(S.w,S.h)*0.03;l.x.imageSmoothingQuality='high';l.x.drawImage(im,(S.w-w)/2+off,(S.h-h)/2+off,w,h);S.layers.splice(S.ai+1,0,l);S.ai++});
  setTool('move');toast(n>1?n+' Bilder als Ebenen eingefügt':'Bild als Ebene eingefügt – jetzt verschieben/skalieren')}
 afterChange(true)})}

/* ===================== Auswahl-Aktionen ===================== */
let CLIP=null;
function clearSel(){clearLayer()}
function copySel(cut,toLayer,merged){if(!hasDoc())return;tfCommit();const src=merged?flatten():AL().c;const c=cloneC(src);if(S.sel){const g=cx(c);g.globalCompositeOperation='destination-in';g.drawImage(S.sel.m,0,0)}
 if(toLayer){pushU(docE());const l=newLayer((AL().name||'Ebene')+' Ausschnitt');l.x.drawImage(c,0,0);S.layers.splice(S.ai+1,0,l);S.ai++;afterChange();toast('Neue Ebene aus Auswahl');return}
 CLIP=c;_intClip=true;try{sysCopy(c)}catch(e){}if(cut)clearLayer();toast(cut?'Ausgeschnitten':'Kopiert')}
function pasteClip(){if(!CLIP){toast('Zwischenablage leer');return}pushU(docE());const l=newLayer('Eingefügt');l.x.drawImage(CLIP,0,0);S.layers.splice(S.ai+1,0,l);S.ai++;afterChange();setTool('move')}

/* ===================== Bild-Operationen (Dokument) ===================== */
function docOp(nw,nh,fn,dpi){tfCommit();pushU(docE());for(const l of S.layers){const c=mk(nw,nh),g=cx(c);g.imageSmoothingEnabled=true;try{g.imageSmoothingQuality='high'}catch(e){}fn(g,l.c);l.c=c;l.x=g}S.w=nw;S.h=nh;if(dpi)S.dpi=dpi;S.sel=null;auxResize();afterChange(true);fitView()}
function hqScale(src,w,h){let c=src,cw=src.width,ch=src.height;while(cw/2>w&&ch/2>h){const n=mk(Math.round(cw/2),Math.round(ch/2)),g=cx(n);g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);c=n;cw=n.width;ch=n.height}const o=mk(w,h),g=cx(o);g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h);return o}
function resizeDoc(w,h,dpi){if(w===S.w&&h===S.h){S.dpi=dpi;updDocInfo();return}docOp(w,h,(g,c)=>g.drawImage(hqScale(c,w,h),0,0),dpi)}
function rotateDoc(d){const sw=d!==180;docOp(sw?S.h:S.w,sw?S.w:S.h,(g,c)=>{g.translate(g.canvas.width/2,g.canvas.height/2);g.rotate(d*Math.PI/180);g.drawImage(c,-c.width/2,-c.height/2)})}
function flipDoc(h){docOp(S.w,S.h,(g,c)=>{if(h){g.translate(S.w,0);g.scale(-1,1)}else{g.translate(0,S.h);g.scale(1,-1)}g.drawImage(c,0,0)})}
function cropRect(b){if(!b||b.w<1||b.h<1)return;docOp(b.w,b.h,(g,c)=>g.drawImage(c,-b.x,-b.y))}
function cropToSel(){if(!S.sel){toast('Erst einen Bereich auswählen');return}cropRect(S.sel.bb)}
function trimDoc(){const b=alphaBBox(flatten());if(!b){toast('Bild ist leer');return}cropRect(b)}
function canvasDlg(){const o={w:S.w,h:S.h,a:4};const wI=H('input',{type:'number',value:S.w}),hI=H('input',{type:'number',value:S.h});
 const grid=H('div',{style:'display:grid;grid-template-columns:repeat(3,44px);gap:4px'});for(let i=0;i<9;i++)grid.append(H('button',{class:i===4?'pri':'',onclick:e=>{o.a=i;grid.querySelectorAll('button').forEach(b=>b.className='');e.currentTarget.className='pri'}},'•'));
 modal('Arbeitsfläche',[H('div',{class:'fr'},H('label',{},'Breite px'),wI),H('div',{class:'fr'},H('label',{},'Höhe px'),hI),H('div',{class:'fr'},H('label',{},'Anker'),grid)],[['Abbrechen'],['Anwenden',()=>{const w=Math.round(+wI.value),h=Math.round(+hI.value);if(!(w>0&&h>0))return false;const ax=o.a%3,ay=Math.floor(o.a/3);const dx=(w-S.w)*ax/2,dy=(h-S.h)*ay/2;docOp(w,h,(g,c)=>g.drawImage(c,dx,dy))},'pri']])}
function imgSizeDlg(){const o={u:'px',link:true,res:true};const r=S.w/S.h;
 const wI=H('input',{type:'number',step:'any',value:S.w}),hI=H('input',{type:'number',step:'any',value:S.h}),dI=H('input',{type:'number',value:S.dpi});const uS=H('select',{},['px','mm','cm','in','%'].map(u=>H('option',{value:u},u)));const info=H('div',{style:'color:var(--dim)'});
 const px=()=>{const d=+dI.value||72;if(o.u==='%')return[Math.round(S.w*wI.value/100),Math.round(S.h*hI.value/100)];return[Math.round(toPx(+wI.value,o.u,d)),Math.round(toPx(+hI.value,o.u,d))]};
 const show=(w,h)=>{const d=+dI.value||72;if(o.u==='%'){wI.value=+(w/S.w*100).toFixed(1);hI.value=+(h/S.h*100).toFixed(1)}else{wI.value=+fromPx(w,o.u,d).toFixed(o.u==='px'?0:2);hI.value=+fromPx(h,o.u,d).toFixed(o.u==='px'?0:2)}};
 const inf=()=>{const[w,h]=px();info.innerHTML=`Neu: <b>${w} × ${h} px</b> · Druck: ${fromPx(w,'cm',+dI.value).toFixed(1)} × ${fromPx(h,'cm',+dI.value).toFixed(1)} cm`};
 hI.addEventListener('input',()=>{if(o.link){const[,h]=px();const w=Math.round(h*r);const hv=hI.value;show(w,h);hI.value=hv}inf()});
 dI.addEventListener('input',()=>{if(!o.res){show(S.w,S.h)}inf()});
 uS.addEventListener('change',()=>{const[w,h]=px();o.u=uS.value;show(w,h);inf()});
 modal('Bildgröße',[H('div',{class:'fr'},H('label',{},'Breite'),wI,uS),H('div',{class:'fr'},H('label',{},'Höhe'),hI),H('div',{class:'fr'},H('label',{},'Auflösung dpi'),dI),H('div',{class:'fr'},chk('Seitenverhältnis halten',o,'link'),chk('Neu berechnen (Pixel ändern)',o,'res',()=>{if(!o.res)show(S.w,S.h);inf()})),info],
  [['Abbrechen'],['Anwenden',()=>{const[w,h]=o.res?px():[S.w,S.h];if(!(w>0&&h>0)||w>16000||h>16000||w*h>80e6){toast('Größe ungültig oder zu groß');return false}return busy('Bild wird neu berechnet…',()=>resizeDoc(w,h,+dI.value||S.dpi))},'pri']]);
 // linked width typing fix
 wI.oninput=()=>{if(o.link){const wv=wI.value;const[w]=px();show(w,Math.round(w/r));wI.value=wv}inf()};inf()}
