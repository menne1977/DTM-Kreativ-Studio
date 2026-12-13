var _prodO=null;
/* ===================== Druck-Studio: Oberfläche ===================== */
(function(){const st=document.createElement('style');st.textContent=`#modal.wide{max-width:min(1180px,98vw)}
.ps{display:grid;grid-template-columns:minmax(320px,44%) 1fr;gap:16px;align-items:start}
body.phone .ps,body.noside.portrait .ps{grid-template-columns:1fr}
@media (max-width:820px){.ps{grid-template-columns:1fr}.ps-prev{position:static}.ps-pg{height:30vh}.slot{grid-template-columns:34px minmax(90px,1fr) repeat(3,46px);gap:4px}}
.ps-prev{position:sticky;top:0;display:flex;flex-direction:column;gap:8px;min-width:0}
.ps-pg{background:#2b2d33;border-radius:10px;padding:10px;display:flex;align-items:center;justify-content:center;height:min(50vh,470px)}
.ps-pg canvas{max-width:100%;max-height:100%;box-shadow:0 4px 16px #0008}
.ps-tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}
.ps-tabs button{min-height:36px;padding:0 12px;border-radius:9px;background:var(--panel2);color:var(--dim);border:1px solid var(--line)}
.ps-tabs button.on{background:var(--acc);color:#fff;border-color:transparent}
.ps-set{display:flex;flex-direction:column;gap:9px;min-width:0}
.ps h4{margin:10px 0 0;font-size:12px;color:var(--dim);font-weight:600;text-transform:uppercase;letter-spacing:.05em}
.ps select{min-height:38px;max-width:100%}
.slot{display:grid;grid-template-columns:76px minmax(120px,1.3fr) repeat(3,62px);gap:6px;align-items:center}
.slot input{width:100%;padding:5px 3px;text-align:center;min-height:34px}
.slot .hd{font-size:11px;color:var(--dim);text-align:center}
.sw{width:14px;height:14px;border-radius:50%;display:inline-block;border:1px solid #888;margin-right:6px;vertical-align:-2px}
.ps .note{color:var(--dim);font-size:12.5px;line-height:1.45}`;document.head.append(st)})();
function selEl(val,groups,onch){const e=H('select');for(const g of groups){const t=g.label?H('optgroup',{label:g.label}):e;for(const[v,l]of g.o)t.append(H('option',{value:v},l));if(g.label)e.append(t)}e.value=val;e.addEventListener('change',()=>onch(e.value));return e}
function numIn(val,min,max,step,onch,w){return H('input',{type:'number',min,max,step,value:val,style:'width:'+(w||90)+'px',onchange:e=>{let v=parseFloat(e.target.value);if(!isFinite(v))return;v=Math.min(max,Math.max(min,v));e.target.value=v;onch(v)}})}
function newProdState(){return{mode:'norm',wcm:Math.max(1,Math.round(S.w/S.dpi*25.4)/10),dpi:300,sharp:30,pix:true,n:1,sheet:0,gap:5,paper:'A4',pwC:210,phC:297,ori:S.w>=S.h?'landscape':'portrait',margin:8,layout:'fit',overlap:10,align:'c',view:'c',tab:0,...MODEDEF.norm}}
function sheetGeom(o){const L=prodFit(o),k=25.4/L.dpi,items=[];const tw=L.tw*k,th=L.th*k;
 if(L.n>1){const rowW=L.cols*L.tw+(L.cols-1)*L.gp,x0=Math.round((L.W-rowW)/2);let i=0;for(let r=0;r<L.rows;r++)for(let q=0;q<L.cols&&i<L.n;q++,i++)items.push({x:(x0+q*(L.tw+L.gp))*k,y:r*(L.th+L.gp)*k,w:tw,h:th})}
 else items.push({x:L.m*k,y:L.m*k,w:tw,h:th});return{L,Wmm:L.W*k,Hmm:L.H*k,items}}
function printDlg(keep){if(!hasDoc())return;
 const o=keep||_prodO||newProdState();_prodO=o;let tab=o.tab||0,prevRes=null,seq=0,t=null;
 const cv=mk(10,10),pgBox=H('div',{class:'ps-pg'},cv),_dragPh=0,info=H('div',{class:'note'}),setBox=H('div',{class:'ps-set'});
 let _dragP=null;const clampN=(v,a,b)=>Math.min(b,Math.max(a,v));
 cv.style.touchAction='none';cv.style.cursor='move';cv.addEventListener('pointerdown',ev=>{if(o.layout==='poster')return;ev.preventDefault();cv.setPointerCapture(ev.pointerId);_dragP={x:ev.clientX,y:ev.clientY,ox:+o.ox||0,oy:+o.oy||0}});
 cv.addEventListener('pointermove',ev=>{if(!_dragP||!cv._sc)return;const r=cv.getBoundingClientRect(),k=(parseFloat(cv.style.width)||r.width)/r.width;o.ox=Math.round((_dragP.ox+(ev.clientX-_dragP.x)*k/cv._sc)*2)/2;o.oy=Math.round((_dragP.oy+(ev.clientY-_dragP.y)*k/cv._sc)*2)/2;drawPage()});
 const dragEnd=()=>{if(_dragP){_dragP=null;refresh()}};cv.addEventListener('pointerup',dragEnd);cv.addEventListener('pointercancel',dragEnd);
 /* ---- Seitenansicht ---- */
 const drawPage=()=>{const G=sheetGeom(o),pg=placement(o,G.Wmm,G.Hmm),sc=Math.min(560/pg.pw,430/pg.ph),_u=cv._sc=sc,Wp=Math.round(pg.pw*sc),Hp=Math.round(pg.ph*sc);cv.width=Wp*2;cv.height=Hp*2;cv.style.width=Wp+'px';cv.style.height=Hp+'px';
  const g=cx(cv);g.setTransform(2,0,0,2,0,0);g.fillStyle='#fff';g.fillRect(0,0,Wp,Hp);
  g.strokeStyle='#c9ccd3';g.setLineDash([4,3]);g.strokeRect(pg.m*sc,pg.m*sc,pg.aw*sc,pg.ah*sc);g.setLineDash([]);
  const px=pg.x*sc,py=pg.y*sc,fw=pg.W*sc,fh=pg.Hh*sc,k=pg.W/G.Wmm;
  const show=prevRes?(o.view==='w'&&prevRes.white?prevRes.white:prevRes.c):null;
  const paintSheet=(clip)=>{g.save();if(clip){g.beginPath();g.rect(pg.m*sc,pg.m*sc,pg.aw*sc,pg.ah*sc);g.clip()}
   g.fillStyle=o.bgW||o.view==='w'?'#fff':'#e9eaee';g.fillRect(px,py,fw,fh);
   if(show)for(const it of G.items){g.drawImage(show,(pg.x+it.x*k)*sc,(pg.y+it.y*k)*sc,it.w*k*sc,it.h*k*sc)}
   g.restore()};
  if(pg.over){g.globalAlpha=.3;paintSheet(false);g.globalAlpha=1;paintSheet(true)}else paintSheet(false);
  g.strokeStyle='#4f8cff';g.lineWidth=1;g.strokeRect(px,py,fw,fh);
  if(o.layout==='poster'){g.strokeStyle='#e5484d';g.setLineDash([6,4]);for(let j=1;j<pg.cols;j++){const x=(pg.m+j*pg.sx)*sc;g.beginPath();g.moveTo(x,py);g.lineTo(x,py+fh);g.stroke()}for(let i=1;i<pg.rows;i++){const y=(pg.m+i*pg.sy)*sc;g.beginPath();g.moveTo(px,y);g.lineTo(px+fw,y);g.stroke()}g.setLineDash([])}
  g.strokeStyle='#999';g.lineWidth=1;g.strokeRect(.5,.5,Wp-1,Hp-1);
  const pages=o.layout==='poster'?pg.cols*pg.rows:1;
  info.innerHTML=`<b>${FMT[o.paper]?FMT[o.paper][0]:'Eigen'} ${o.ori==='landscape'?'quer':'hoch'}</b> (${pg.pw} × ${pg.ph} mm) · Rand ${o.margin} mm · Druckgröße <b>${(G.Wmm/10*(o.layout==='fit'?k:1)).toFixed(1)} × ${(G.Hmm/10*(o.layout==='fit'?k:1)).toFixed(1)} cm</b>`+(o.layout==='fit'&&k<0.999?` <span style="color:var(--acc)">(auf Papier verkleinert, ${Math.round(k*100)} %)</span>`:'')+(pages>1?` · <b>${pages} Seiten</b> (${pg.cols} × ${pg.rows})`:'')+(pg.over?' · <span style="color:var(--danger)">Bild ist größer als das Papier und wird abgeschnitten – „Einpassen“ oder „Poster“ wählen</span>':'')
   +`<br>Ausgabedatei: ${G.L.W} × ${G.L.H} px (${(G.L.W*G.L.H/1e6).toFixed(1)} MP) bei ${G.L.dpi} dpi`+(G.L.dpi<o.dpi?` <span style="color:var(--danger)">(wegen Dateigröße begrenzt)</span>`:'')+(G.L.n>1?` · ${G.L.n} Nutzen (${G.L.cols} × ${G.L.rows})`:'')
   +(o.wcm*10/25.4*o.dpi>S.w*3?` <br><span style="color:var(--acc)">Bild wird stark vergrößert – vorher „Bild → HD-Hochskalieren & Pixel glätten“ nutzen.</span>`:'')};
 const draw=async()=>{const my=++seq;prevRes=await produce({...o,n:1,sheet:0,marks:false},true);if(my!==seq)return;drawPage()};
 const refresh=()=>{try{drawPage()}catch(e){}clearTimeout(t);t=setTimeout(draw,140)};
 const rerender=()=>{o.tab=tab;renderTab();refresh()};
 /* ---- Hilfen ---- */
 const applyFmt=v=>{const f=FMT[v];if(!f)return;
  if(f[3]===0){o.sheet=f[2]/10;if(o.n<2)o.n=2;toast('Rolle gewählt – „Anzahl“ der Nutzen einstellen',3200);return}
  let fw=f[2],fh=f[3];if((S.w>=S.h)!==(fw>=fh)){const q=fw;fw=fh;fh=q}
  const m=(f[4]==='Papier'||f[4]==='DTF / Sublimation')?o.margin:0,aw=fw-2*m,ah=fh-2*m;const w=Math.min(aw,ah*S.w/S.h);o.wcm=Math.max(1,Math.floor(w/10*10)/10);
  if(f[4]==='Papier'){o.paper=v;o.ori=fw>=fh?'landscape':'portrait'}};
 const paperGroups=[{label:'Papierformat',o:FORMATS.filter(f=>f[4]==='Papier').map(f=>[f[0],f[1]])},{o:[['custom','Eigene Größe …']]}];
 const fmtGroups=[{o:[['','Format wählen …']]},...FGROUPS.map(g=>({label:g,o:FORMATS.filter(f=>f[4]===g).map(f=>[f[0],f[1]])}))];
 /* ---- Tabs ---- */
 const TAB0=()=>{const[pw,ph]=paperDims(o);return[
  H('h4',{},'Bildgröße'),
  H('div',{class:'fr'},H('label',{},'Vorlage'),selEl('',fmtGroups,v=>{applyFmt(v);rerender()})),
  H('div',{class:'fr'},H('label',{},'Breite'),numIn(o.wcm,1,300,0.1,v=>{o.wcm=v;rerender()}),H('span',{},'cm'),H('label',{style:'margin-left:10px'},'Höhe'),numIn(+(o.wcm*S.h/S.w).toFixed(1),1,300,0.1,v=>{o.wcm=+(v*S.w/S.h).toFixed(2);rerender()}),H('span',{},'cm')),
  H('div',{class:'fr'},H('button',{onclick:()=>{o.wcm=Math.round(S.w/S.dpi*25.4)/10;rerender()}},'Dokumentgröße'),H('button',{onclick:()=>{const G=Math.min((pw-2*o.margin)/10,(ph-2*o.margin)/10*S.w/S.h);o.wcm=Math.floor(G*10)/10;rerender()}},'Aufs Papier einpassen'),H('button',{onclick:()=>{o.wcm=Math.floor((pw-2*o.margin)/10*10)/10;rerender()}},'Volle Papierbreite')),
  H('div',{class:'fr'},H('label',{},'Auflösung'),tgl([[150,'150'],[300,'300'],[600,'600'],[720,'720']],o,'dpi',refresh),H('span',{class:'note'},'dpi · 300 Standard, 600/720 feinste Stufe')),
  numRow('Nachschärfen',o,'sharp',0,150,1,refresh),
  H('div',{class:'fr'},chk('Pixel-Blöcke auflösen (kleine Bilder)',o,'pix',refresh)),
  H('h4',{},'Papier'),
  H('div',{class:'fr'},H('label',{},'Papier'),selEl(o.paper,paperGroups,v=>{o.paper=v;rerender()}),tgl([['portrait','Hoch'],['landscape','Quer']],o,'ori',refresh)),
  ...(o.paper==='custom'?[H('div',{class:'fr'},H('label',{},'Breite × Höhe'),numIn(o.pwC,20,2000,1,v=>{o.pwC=v;refresh()}),H('span',{},'×'),numIn(o.phC,20,3000,1,v=>{o.phC=v;refresh()}),H('span',{},'mm'))]:[]),
  numRow('Papierrand (mm)',o,'margin',0,30,1,refresh),
  H('div',{class:'fr'},H('label',{},'Seitenaufteilung'),tgl([['fit','Einpassen'],['orig','Originalgröße'],['poster','Poster (Kacheln)']],o,'layout',rerender)),
  ...(o.layout==='poster'?[numRow('Überlappung (mm)',o,'overlap',0,40,1,refresh)]:[]),
  H('div',{class:'fr'},H('label',{},'Position'),tgl([['c','Mitte'],['tc','Oben Mitte'],['tl','Oben links']],o,'align',refresh)),
  ...(o.layout!=='poster'?[numRow('Bild verschieben seitlich (mm)',o,'ox',-300,300,0.5,refresh),numRow('Bild verschieben hoch/runter (mm)',o,'oy',-400,400,0.5,refresh),H('div',{class:'fr'},H('button',{onclick:()=>{o.ox=0;o.oy=0;rerender()}},'Position zurücksetzen'),H('span',{class:'note'},'Du kannst das Bild auch direkt in der Seitenansicht mit der Maus oder dem Finger verschieben.'))]:[]),
  H('h4',{},'Mehrfachnutzen (Bogen / Rolle)'),
  numRow('Anzahl der Nutzen',o,'n',1,200,1,refresh),numRow('Bogenbreite (cm, 0 = automatisch)',o,'sheet',0,120,1,refresh),numRow('Abstand (mm)',o,'gap',0,40,1,refresh)]};
 const setMode=m=>{Object.assign(o,MODEDEF[m]);o.mode=m;rerender()};
 const TAB1=()=>[
  H('h4',{},'Verfahren'),H('div',{class:'fr'},tgl([['norm','Normal drucken'],['sub','Sublimation'],['dtf','DTF-Film']],o,'mode',setMode)),
  H('div',{class:'note'},MODEHELP[o.mode]),
  H('div',{class:'fr'},chk('Spiegeln',o,'mirror',refresh),chk('Tinten-Profil & Farbabgleich anwenden',o,'rip',refresh)),
  ...(o.mode==='sub'?[numRow('Farben kräftiger (%)',o,'sat',0,60,1,refresh),numRow('Heller (%)',o,'bri',0,30,1,refresh),H('div',{class:'fr'},chk('Weißer Hintergrund',o,'bgW',refresh),chk('Schnittmarken',o,'marks',refresh))]:[]),
  ...(o.mode==='dtf'?[numRow('Ränder härten (Alpha-Schwelle %)',o,'cut',0,90,1,refresh),H('div',{class:'fr'},chk('Weiß-Maske für weiße Unterlage',o,'white',refresh),chk('Passermarken in den Ecken',o,'marks',refresh)),
   H('h4',{},'Aufbau & Reihenfolge (wie im RIP)'),
   H('div',{class:'fr'},H('label',{},'Schichtfolge'),tgl([['cw','Farbe zuerst → Weiß darüber'],['wc','Weiß zuerst → Farbe darüber']],o,'stack',v=>{o.mirror=v==='cw';rerender()})),
   H('div',{class:'note'},o.stack==='wc'?'Weiß wird zuerst gedruckt, Farbe kommt darüber. Bild bleibt ungespiegelt (Betrachtung von der Druckseite, z. B. Klebe-/Direktfolie).':'Standard-DTF: Auf dem Film liegt die Farbe unten (wird beim Übertragen oben sichtbar), das Weiß wird danach darübergedruckt. Bild wird gespiegelt.'),
   H('div',{class:'fr'},H('label',{},'Druckdurchgänge'),tgl([['two','Zwei getrennte Durchgänge'],['one','Ein Durchgang']],o,'pass',rerender)),
   H('div',{class:'note'},o.pass==='one'?'Farbe und Weiß in einem Lauf (Weiß-Maske wird zusätzlich als eigene Datei mitgespeichert). Dein Drucker/RIP legt das Weiß dann selbst darüber.':'Durchgang 1 druckt '+(o.stack==='wc'?'nur Weiß':'nur Farbe')+', Durchgang 2 druckt '+(o.stack==='wc'?'nur Farbe':'nur Weiß')+' – genau übereinander, ohne dass Weiß im selben Zug über die frische Farbe fährt. Zwischen den Durchgängen wirst du gefragt.'),
   H('div',{class:'note'},'Weiß-Dichte, Verkleinern/Vergrößern und Versatz stellst du unter „Tinten & Farbe“ ein.')]:[]),
  H('div',{class:'fr'},H('label',{},'Ansicht'),tgl([['c','Farbe'],['w','Weiß-Maske']],o,'view',refresh),H('span',{class:'note'},o.mirror?'Vorschau gespiegelt – so geht es zum Drucker':''))];
 const rv=()=>{ripSave();refresh()};
 const TAB2=()=>{const P=ripCur(),names=Object.keys(RIPDB.list);let nm=P.name||RIPDB.cur;const out=[];
  out.push(H('h4',{},'Profil'),
   H('div',{class:'fr'},selEl(RIPDB.cur,[{o:names.map(n=>[n,n])}],v=>{RIPDB.cur=v;ripSave();rerender()}),H('input',{type:'text',value:nm,placeholder:'Profilname',style:'width:150px',oninput:e=>{nm=e.target.value}}),
    H('button',{onclick:()=>{nm=(nm||'').trim()||'Profil';const cp=JSON.parse(JSON.stringify(P));cp.name=nm;RIPDB.list[nm]=cp;RIPDB.cur=nm;ripSave();rerender();toast('Profil gespeichert: '+nm)}},'Als Profil speichern'),
    H('button',{onclick:()=>{if(names.length<2){toast('Das letzte Profil bleibt erhalten');return}delete RIPDB.list[RIPDB.cur];RIPDB.cur=Object.keys(RIPDB.list)[0];ripSave();rerender()}},'Löschen')),
   H('div',{class:'fr'},H('button',{onclick:()=>download(new Blob([JSON.stringify(P,null,1)],{type:'application/json'}),'DTM-Druckprofil-'+safeName(P.name||'Profil')+'.json')},'Exportieren'),
    H('button',{onclick:()=>{const f=H('input',{type:'file',accept:'.json,application/json',onchange:async e=>{try{const j=JSON.parse(await e.target.files[0].text());const n=(j.name||'Import')+'';RIPDB.list[n]={...RIPDEF(),...j};RIPDB.cur=n;ripSave();rerender();toast('Profil importiert: '+n)}catch(err){toast('Datei ist kein Druckprofil')}}});f.click()}},'Importieren')));
  out.push(H('h4',{},'Patronen → Farben (Tintenkanäle)'),H('div',{class:'fr'},H('span',{class:'note'},'Voreinstellung:'),...Object.keys(SLOTSETS).map(k=>H('button',{onclick:()=>{SLOTSETS[k].forEach((ink,i)=>P.slots[i].ink=ink);ripSave();rerender()}},k))));
  out.push(H('div',{class:'slot'},H('span'),H('span',{class:'hd'},'Farbe der Patrone'),H('span',{class:'hd'},'Stärke %'),H('span',{class:'hd'},'Kurve'),H('span',{class:'hd'},'Limit %')));
  P.slots.forEach((q,i)=>{const white=q.ink==='W',off=q.ink==='-';out.push(H('div',{class:'slot'},H('span',{html:`<i class="sw" style="background:${INKCOL[q.ink]}"></i>${i+1}`}),
   selEl(q.ink,[{o:Object.entries(INKS)}],v=>{q.ink=v;ripSave();rerender()}),
   numIn(q.str,0,150,1,v=>{q.str=v;rv()},60),white||off?H('span',{class:'hd'},'–'):numIn(q.gam,50,200,1,v=>{q.gam=v;rv()},60),white||off?H('span',{class:'hd'},'–'):numIn(q.lim,0,100,1,v=>{q.lim=v;rv()},60)))});
  out.push(H('div',{class:'note'},'Stärke = wie kräftig die Patrone druckt (100 = normal). Kurve über 100 druckt Mitteltöne heller, unter 100 dunkler. Limit = höchste Tintenmenge dieser Farbe. Leere Patronen auf „— (leer)“ stellen.'));
  out.push(numRow('Gesamttinte max. (%)',P,'tac',100,400,5,rv),numRow('Schwarz-Anteil (GCR %)',P,'gcr',0,100,1,rv),
   H('div',{class:'fr'},chk('Je Patrone eine Kanal-Datei mitspeichern (für RIP/Einzeldruck)',P,'sep',ripSave)));
  if(!P.icc)P.icc={name:'',intent:0};
  out.push(H('h4',{},'ICC-Druckerprofil'),H('div',{class:'fr'},H('label',{},'Profil'),selEl(P.icc.name,[{o:[['','Keins (Treiber regelt die Farbe)'],...((typeof ICC!=='undefined'?ICC.list:[]).filter(r=>r.cs==='RGB').map(r=>[r.name,r.name]))]}],v=>{P.icc.name=v;ripSave();refresh()}),H('button',{onclick:()=>{closeModal();iccMgrDlg()}},'Profile laden …')),
   H('div',{class:'fr'},H('label',{},'Umrechnung'),selEl(String(P.icc.intent||0),[{o:[['0','Wahrnehmung (Fotos)'],['1','Relativ farbmetrisch (Logos)'],['2','Sättigung (Grafiken)']]}],v=>{P.icc.intent=+v;ripSave();refresh()})),
   H('div',{class:'fr'},chk('Softproof: Vorschau zeigt, wie der Druck auf dem Papier aussieht',P.icc,'soft',()=>{ripSave();refresh()})),H('div',{class:'note'},'Softproof ändert nur die Seitenvorschau, nicht den Druck. Ohne Softproof zeigt die Vorschau die Werte, die an den Drucker gehen (wirkt am Bildschirm oft blass). '),H('div',{class:'note'},'Mit Profil: im Druckertreiber Farbmanagement ausschalten („Keine Farbkorrektur“ / „Aus“), sonst wird doppelt korrigiert. Wirkt nur, wenn „Tinten-Profil & Farbabgleich anwenden“ (Reiter Verfahren) an ist. CMYK-Profile siehst du unter Filter → ICC als Softproof.'));
  out.push(H('h4',{},'Farbabgleich'),H('div',{class:'note'},'Drucke den Testchart (Knopf unten), vergleiche mit dem Bildschirm und korrigiere hier, bis die Farben stimmen.'));
  const C=P.corr;out.push(numRow('Helligkeit',C,'bri',-50,50,1,rv),numRow('Kontrast',C,'con',-50,100,1,rv),numRow('Gamma (100 = neutral)',C,'gam',50,200,1,rv),numRow('Sättigung',C,'sat',-100,100,1,rv),numRow('Farbton drehen (°)',C,'hue',-180,180,1,rv),
   numRow('Rot-Anteil',C,'r',-50,50,1,rv),numRow('Grün-Anteil',C,'g',-50,50,1,rv),numRow('Blau-Anteil',C,'b',-50,50,1,rv),numRow('Schwarzpunkt',C,'bp',0,30,1,rv),numRow('Weißpunkt',C,'wp',0,30,1,rv));
  out.push(H('h4',{},'Weiße Unterlage'));const W=P.white;out.push(numRow('Weiß-Dichte (%)',W,'dens',10,100,1,rv),numRow('Weiß verkleinern (px)',W,'choke',0,12,1,rv),numRow('Weiß vergrößern (px)',W,'spread',0,12,1,rv),numRow('Versatz Weiß seitlich (mm)',W,'dx',-5,5,0.05,rv),numRow('Versatz Weiß hoch/runter (mm)',W,'dy',-5,5,0.05,rv));out.push(...whiteExtraUI(W,rv));
  out.push(H('div',{class:'fr'},H('button',{class:'pri',onclick:()=>{closeModal();makeTestChart()}},'Testchart als neues Dokument'),H('button',{onclick:()=>{const n=P.name;Object.assign(P,RIPDEF(),{name:n});ripSave();rerender()}},'Profil zurücksetzen')));return out};
 const TAB3=()=>{const P=ripCur(),out=[H('h4',{},'Drucker')];
  if(window.dtmDesktop&&window.dtmDesktop.getPrinters){const sl=H('select',{style:'min-width:240px',onchange:e=>{P.printer=e.target.value;ripSave()}},H('option',{value:''},'Lade Drucker …'));
   const load=async()=>{try{const list=await window.dtmDesktop.getPrinters();sl.innerHTML='';sl.append(H('option',{value:''},'Systemdialog / Standarddrucker'));for(const p of list)sl.append(H('option',{value:p.name},(p.displayName||p.name)+(p.isDefault?' (Standard)':'')));sl.value=P.printer||'';if(sl.value!==(P.printer||''))sl.value=''}catch(e){sl.innerHTML='<option>Drucker nicht lesbar</option>'}};load();
   out.push(H('div',{class:'fr'},H('label',{},'Installierte Drucker'),sl,H('button',{onclick:load},'Aktualisieren')),
    H('div',{class:'fr'},chk('Ohne Dialog direkt an diesen Drucker senden',P,'silent',ripSave),chk('Farbdruck',P,'color',ripSave)),
    numRow('Kopien',P,'copies',1,50,1,ripSave),H('div',{class:'fr'},H('label',{},'Druckauflösung'),tgl([[300,'300'],[600,'600'],[720,'720'],[1440,'1440']],P,'pdpi',ripSave),H('span',{class:'note'},'dpi')),
    H('div',{class:'note'},'Die Zuordnung der Patronen, Stärken und der Farbabgleich (Tab „Tinten & Farbe“) werden ins Bild gerechnet. Papiersorte und Treiber-Feineinstellungen bleiben im Druckertreiber.'))}
  else out.push(H('div',{class:'note'},'In der Browser- und Android-Version wählst du den Drucker im System-Druckdialog. In der Windows-/Mac-App erscheint hier die Liste deiner installierten Drucker mit Direktdruck. Für RIP-Programme nutze „PNG speichern“ – die Datei enthält die dpi-Angabe.'),
   H('div',{class:'note'},'Windows-Tipp: im Druckdialog „Skalierung 100 %“ bzw. „Tatsächliche Größe“, Kopf-/Fußzeilen aus, Qualität „Foto/Hoch“.'));
  return out};
 const TABS=[['Papier & Größe',TAB0],['Verfahren',TAB1],['Tinten & Farbe',TAB2],['Drucker',TAB3]];
 const bar=H('div',{class:'ps-tabs'});
 const renderTab=()=>{bar.innerHTML='';TABS.forEach(([n],i)=>bar.append(H('button',{class:tab===i?'on':'',onclick:()=>{tab=i;o.tab=i;renderTab()}},n)));setBox.innerHTML='';setBox.append(...TABS[tab][1]())};
 const body=H('div',{class:'ps'},H('div',{class:'ps-prev'},pgBox,info),H('div',{style:'min-width:0'},bar,setBox));
 modal('Drucken & Druckvorbereitung',[body],[['Abbrechen'],['Zurücksetzen',()=>{_prodO=null;closeModal();setTimeout(()=>printDlg(),20);return false}],['Drucken',async()=>{closeModal();await prodPrint(o);return false}],['PNG speichern'+(o.mode==='dtf'&&o.white?' (+ Weiß)':''),async()=>{await prodSave(o)},'pri']]);
 $('#modal').classList.add('wide');renderTab();refresh()}
