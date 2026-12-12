/* ===================== Text bearbeitbar, Schriften dauerhaft, Rechtsklick-Menü, Ausschneiden-Varianten ===================== */
/* --- Schriften: als ArrayBuffer speichern, dauerhaften Speicher anfragen, Systemschriften merken --- */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
async function fReg(rec){const buf=rec.buf||(rec.blob&&await rec.blob.arrayBuffer());const ff=new FontFace(rec.family,buf.slice(0));await ff.load();document.fonts.add(ff);const v='"'+rec.family+'", sans-serif';if(!FONTS.some(x=>x[0]===v))FONTS.push([v,rec.family+' ★'])}
fAddFiles=async function(files){let n=0;for(const f of files){if(!/\.(ttf|otf|woff2?|ttc)$/i.test(f.name)){toast('Nur TTF, OTF, WOFF, WOFF2: '+f.name);continue}
 const fam=f.name.replace(/\.[^.]+$/,'').replace(/[-_](regular|bold|italic)$/i,'').replace(/["\\]/g,'').slice(0,60);let buf;try{buf=await f.arrayBuffer()}catch(e){toast('Schrift nicht lesbar: '+f.name);continue}
 const rec={family:fam,buf,name:f.name,size:f.size};try{await fReg(rec);const ok=await fPut(rec);if(!ok)toast('Schrift geladen, konnte aber nicht dauerhaft gespeichert werden');if(!FDB.list.some(x=>x.family===fam))FDB.list.push(rec);n++}catch(e){toast('Schrift nicht lesbar: '+f.name)}}
 if(n)toast(n+(n>1?' Schriften':' Schrift')+' gespeichert – im Text-Werkzeug unter ★ wählbar')};
try{const sf=JSON.parse(localStorage.getItem('dtmSysFonts')||'[]');for(const f of sf){const v='"'+f+'", sans-serif';if(!FONTS.some(x=>x[0]===v))FONTS.push([v,f])}}catch(e){}
(function(){const q=window.queryLocalFonts;if(!q)return;window.queryLocalFonts=async function(){const l=await q.apply(this,arguments);try{localStorage.setItem('dtmSysFonts',JSON.stringify([...new Set(l.map(f=>f.family))].slice(0,3000)))}catch(e){}return l}})();
/* Geladene Schriften erneut laden (falls beim Start noch nichts fertig war) */
setTimeout(()=>{try{if(FDB.list&&FDB.list.length&&!FONTS.some(x=>/★$/.test(x[1])))fLoadAll()}catch(e){}},1500);

/* --- Textebenen --- */
function textLayerAt(p){const r=Math.max(2,6/S.zoom);for(let i=S.layers.length-1;i>=0;i--){const l=S.layers[i];if(!l.txt||!l.vis)continue;try{const x=Math.max(0,Math.floor(p.x-r)),y=Math.max(0,Math.floor(p.y-r)),w=Math.min(S.w-x,Math.ceil(2*r)),h=Math.min(S.h-y,Math.ceil(2*r));if(w<=0||h<=0)continue;const d=cx(l.c).getImageData(x,y,w,h).data;for(let k=3;k<d.length;k+=4)if(d[k]>8)return l}catch(e){}}return null}
function editTextLayer(l){l=l||AL();if(!l||!l.txt){toast('Das ist keine Textebene');return}tfCommit();S.ai=S.layers.indexOf(l);renderLayers();textDialog({x:l.txt.cx,y:l.txt.cy},l)}
var _pushU1=pushU;pushU=function(en,key){try{for(const x of(Array.isArray(en)?en:[en])){if(x&&x.t==='px'){const l=S.layers.find(L=>L.c===x.c);if(l&&l.txt)l.txt.dirty=true}}}catch(e){}return _pushU1.apply(this,arguments)};
var _rl2=renderLayers;renderLayers=function(){_rl2();try{const rows=document.querySelectorAll('#layerList .lr');const n=S.layers.length;rows.forEach((row,k)=>{const i=n-1-k,l=S.layers[i];if(!l||!l.txt)return;const more=row.querySelector('button:last-child');const b=H('button',{class:'ib',title:'Text bearbeiten (auch Doppelklick auf den Text)',style:'font-size:15px;font-weight:700',onclick:e=>{e.stopPropagation();editTextLayer(l)}},'T');row.insertBefore(b,more)})}catch(e){}};
var _ser2=serialize;serialize=async function(){const p=await _ser2();for(let i=0;i<S.layers.length;i++)if(S.layers[i].txt&&p.layers[i])p.layers[i].txt=S.layers[i].txt;return p};
var _rec2=recOf;recOf=async function(s){const p=await _rec2(s);for(let i=0;i<s.layers.length;i++)if(s.layers[i].txt&&p.layers[i])p.layers[i].txt=s.layers[i].txt;return p};
var _des2=deserialize;deserialize=async function(p){await _des2(p);for(let i=0;i<S.layers.length;i++){const q=p.layers[i]&&p.layers[i].txt;if(q)S.layers[i].txt=q}renderLayers()};
try{const ei=MENUS['Ebene'].findIndex(x=>x&&x[0]==='Eigenschaften…');MENUS['Ebene'].splice(ei+1,0,['Text bearbeiten…',()=>editTextLayer()]);buildMenubar()}catch(e){}
stage.addEventListener('dblclick',e=>{if(!hasDoc())return;stageRect=stage.getBoundingClientRect();const p=evP(e);const l=textLayerAt(p);if(l){e.preventDefault();editTextLayer(l)}});

/* --- Ausschneiden / Einfügen: Varianten --- */
function cutToLayer(){if(!hasDoc())return;if(!S.sel){toast('Erst etwas auswählen');return}tfCommit();const src=AL();const c=cloneC(src.c);const g=cx(c);g.globalCompositeOperation='destination-in';g.drawImage(S.sel.m,0,0);pushU(docE());const l=newLayer((src.name||'Ebene')+' Ausschnitt');l.x.drawImage(c,0,0);Object.assign(l,{op:src.op});const sg=src.x;sg.save();sg.globalCompositeOperation='destination-out';sg.drawImage(S.sel.m,0,0);sg.restore();S.layers.splice(S.ai+1,0,l);S.ai++;afterChange(true);toast('Ausgeschnitten in neue Ebene')}
function pasteCenter(){if(!CLIP){toast('Zwischenablage leer');return}pushU(docE());const bb=alphaBBox(CLIP);const l=newLayer('Eingefügt');if(bb){const dx=Math.round(S.w/2-(bb.x+bb.w/2)),dy=Math.round(S.h/2-(bb.y+bb.h/2));l.x.drawImage(CLIP,dx,dy)}else l.x.drawImage(CLIP,0,0);S.layers.splice(S.ai+1,0,l);S.ai++;afterChange(true);setTool('move');tfStart()}
function pasteClip(){if(!CLIP){toast('Zwischenablage leer');return}pushU(docE());const l=newLayer('Eingefügt');l.x.drawImage(CLIP,0,0);S.layers.splice(S.ai+1,0,l);S.ai++;afterChange(true);setTool('move');tfStart()}
try{const bi=MENUS['Bearbeiten'].findIndex(x=>x&&x[0]==='Kopieren');MENUS['Bearbeiten'].splice(bi+1,0,['Ausschneiden in neue Ebene',cutToLayer,'Strg+Umschalt+J'],['Einfügen in Bildmitte',pasteCenter]);buildMenubar()}catch(e){}
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!hasDoc())return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='j'){e.preventDefault();e.shiftKey?cutToLayer():copySel(false,true)}});

/* --- Rechtsklick-Menü --- */
var CTX=null;
function ctxClose(){if(CTX){CTX.remove();CTX=null}}
function ctxOpen(x,y,items){ctxClose();const m=H('div',{id:'ctxMenu',style:'position:fixed;z-index:9999;min-width:220px;max-width:300px;max-height:80vh;overflow:auto;background:var(--panel,#25262b);border:1px solid var(--line,#3a3c44);border-radius:10px;padding:5px;box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:14px'});
 for(const it of items){if(it==='-'){m.append(H('div',{style:'height:1px;background:var(--line,#3a3c44);margin:4px 6px'}));continue}if(it.h){m.append(H('div',{style:'padding:4px 10px;font-size:11px;color:var(--dim,#999);text-transform:uppercase'},it.h));continue}
  const dis=it[3]===false;m.append(H('button',{class:'mi',style:'display:flex;width:100%;justify-content:space-between;gap:16px;text-align:left;'+(dis?'opacity:.4;pointer-events:none':''),onclick:()=>{ctxClose();try{it[1]()}catch(e){console.error(e)}}},H('span',{},it[0]),it[2]?H('small',{style:'color:var(--dim,#999)'},it[2]):''))}
 document.body.append(m);CTX=m;const r=m.getBoundingClientRect();m.style.left=Math.max(4,Math.min(x,innerWidth-r.width-4))+'px';m.style.top=Math.max(4,Math.min(y,innerHeight-r.height-4))+'px'}
document.addEventListener('pointerdown',e=>{if(CTX&&!CTX.contains(e.target))ctxClose()},true);
window.addEventListener('blur',ctxClose);document.addEventListener('keydown',e=>{if(e.key==='Escape')ctxClose()});
function ctxItems(p){const l=AL(),has=!!S.sel,tl=p&&textLayerAt(p),L=[];
 L.push(['Rückgängig',undo,'Strg+Z',UNDO.length>0],['Wiederholen',redo,'Strg+Y',REDO.length>0],'-');
 if(tl)L.push(['Text bearbeiten…',()=>editTextLayer(tl),'Doppelklick'],'-');
 L.push(['Ausschneiden',()=>copySel(true),'Strg+X',has||!!l],['Kopieren',()=>copySel(false),'Strg+C',has||!!l],['Einfügen',pasteClip,'Strg+V',!!CLIP],['Einfügen in Bildmitte',pasteCenter,'',!!CLIP]);
 if(has)L.push('-',{h:'Auswahl'},['Neue Ebene durch Kopieren',()=>copySel(false,true),'Strg+J'],['Neue Ebene durch Ausschneiden',cutToLayer,'Strg+Umschalt+J'],['Auswahl umkehren',selInvert],['Auswahl aufheben',selNone,'Strg+D'],['Inhalt löschen',clearLayer,'Entf']);
 else L.push('-',['Alles auswählen',selAll,'Strg+A']);
 L.push('-',{h:'Ebene'},['Ebene duplizieren',dupLayer],['Neue Ebene',()=>addLayer()],['Nach oben',()=>moveLayer(1)],['Nach unten',()=>moveLayer(-1)],['Mit darunter zusammenfügen',mergeDown,'',S.ai>0]);
 if(l&&l.parts)L.push(['⛓ Zusammenfügen trennen',()=>splitLayer()]);
 L.push(['Transformieren',()=>{setTool('move');tfStart()}],['Eigenschaften…',()=>layerDlg()],'-');
 if(p)L.push(['Farbe hier aufnehmen',()=>{const c=sampleColor(p.x,p.y);if(c){setColor(c);toast('Farbe aufgenommen')}}]);
 L.push(['Ansicht einpassen',fitView,'Strg+0'],['Zoom 100 %',()=>zoomTo(1)]);return L}
stage.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===2){e.preventDefault();e.stopImmediatePropagation()}},true);
stage.addEventListener('contextmenu',e=>{e.preventDefault();if(!hasDoc())return;stageRect=stage.getBoundingClientRect();tfCommit&&0;const p=evP(e);ctxOpen(e.clientX,e.clientY,ctxItems(p))});
document.addEventListener('contextmenu',e=>{const row=e.target.closest&&e.target.closest('#layerList .lr');if(!row||!hasDoc())return;e.preventDefault();const rows=[...document.querySelectorAll('#layerList .lr')];const k=rows.indexOf(row);if(k>=0){const i=S.layers.length-1-k;if(i!==S.ai){tfCommit();S.ai=i;renderLayers()}}ctxOpen(e.clientX,e.clientY,ctxItems(null))});
try{MANUAL.push(['Rechtsklick-Menü',`<p>Mit der <b>rechten Maustaste</b> (am PC) auf das Bild oder auf eine Ebene öffnet sich ein Menü: Rückgängig, Ausschneiden, Kopieren, Einfügen, Auswahl umkehren, Neue Ebene durch Kopieren oder Ausschneiden, Ebene duplizieren, Zusammenfügen und Trennen, Transformieren, Farbe aufnehmen und mehr. Steht der Zeiger auf einem Text, gibt es zusätzlich <i>Text bearbeiten</i>.</p><p>Tastenkürzel: <b>Strg+J</b> neue Ebene durch Kopieren, <b>Strg+Umschalt+J</b> neue Ebene durch Ausschneiden.</p>`],['Text nachträglich ändern',`<p>Text bleibt bearbeitbar: Doppelklick auf den Text, Text-Werkzeug auf den Text tippen, der <b>T</b>-Knopf in der Ebenenliste oder <i>Ebene → Text bearbeiten</i>. Schrift, Stil und Wortlaut lassen sich ändern, der Text behält seine Mitte. Hast du die Textebene danach bemalt, werden diese Änderungen beim Bearbeiten ersetzt (Rückgängig bringt sie zurück). Die Textdaten bleiben beim Speichern erhalten.</p><p>Eigene Schriften (Extras → Schriften) werden dauerhaft auf dem Gerät gespeichert.</p>`])}catch(e){}
