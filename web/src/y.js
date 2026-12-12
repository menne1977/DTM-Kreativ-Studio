/* ===================== DTF-RIP: Weiß-Modi, Tintenverbrauch, Testbild ===================== */
var _wm0=whiteMask;
whiteMask=function(c,W,dpi,cut){const mode=W.wmode||'sil';if(mode==='sil')return _wm0(c,W,dpi,cut);
 const W0=Object.assign({},W,{dx:0,dy:0});const base=_wm0(c,W0,dpi,cut),w=c.width,h=c.height,cg=cx(c),bg=cx(base);const vp=Math.round(255*(1-W.dens/100));const dk=(W.dark==null?40:W.dark)/100,thr=(W.thr==null?85:W.thr)/100;
 for(let y=0;y<h;y+=256){const hh=Math.min(256,h-y),ci=cg.getImageData(0,y,w,hh).data,bi=bg.getImageData(0,y,w,hh),d=bi.data;
  for(let i=0;i<d.length;i+=4){const lum=(ci[i]*.3+ci[i+1]*.59+ci[i+2]*.11)/255;
   if(mode==='sparse'){if(d[i]<255){const f=dk+(1-dk)*lum;const v=255-(255-d[i])*f;d[i]=d[i+1]=d[i+2]=v}}
   else if(mode==='img'){const a=ci[i+3]/255;let t=Math.max(0,Math.min(1,(lum-thr)/.1))*Math.min(1,a*2);const v=255-(255-vp)*t;d[i]=d[i+1]=d[i+2]=v}}
  bg.putImageData(bi,0,y)}
 const out=mk(w,h),og=cx(out);og.fillStyle='#fff';og.fillRect(0,0,w,h);og.drawImage(base,Math.round(W.dx/25.4*dpi),Math.round(W.dy/25.4*dpi));return out};
function whiteExtraUI(W,rv){return[H('div',{class:'fr'},H('label',{},'Weiß-Aufbau'),tgl([['sil','Silhouette (Standard)'],['sparse','Sparsam'],['img','Nur Weiß aus Bild']],W,'wmode',rv)),
 H('div',{class:'note'},({sil:'Weiß überall dort, wo das Motiv Farbe hat – volle Deckkraft.',sparse:'Spart Weißtinte: unter hellen Farben volles Weiß, unter dunklen Farben nur der eingestellte Anteil.',img:'Weiß wird nur dort gedruckt, wo das Bild selbst weiß/sehr hell ist (z. B. weiße Schrift auf dunklem Stoff). Dort ist die Farbe dann leer.'})[W.wmode||'sil']),
 numRow('„Sparsam“: Weiß unter Dunkel (%)',W,'dark',0,100,1,rv),numRow('„Nur Weiß aus Bild“: Helligkeits-Schwelle (%)',W,'thr',50,99,1,rv)]}

/* --- Tintenverbrauch schätzen --- */
function inkUsageDlg(){if(!hasDoc()){toast('Erst ein Bild öffnen');return}const P=ripCur();let st={};try{st=JSON.parse(localStorage.getItem('dtmInkCost')||'{}')}catch(e){}
 const cfg=Object.assign({mlc:7,mlw:11,pc:35,pw:35},st);const o0=_prodO||newProdState();const body=H('div',{style:'display:flex;flex-direction:column;gap:10px;min-width:min(460px,80vw)'});let res=null;
 const show=()=>{body.innerHTML='';body.append(H('div',{style:'font-size:12.5px;color:var(--dim);line-height:1.45'},'Schätzung für das aktuelle Bild mit den Einstellungen aus „Drucken & Druckvorbereitung“ und deinem Tinten-Profil. Die Werte unten sind Erfahrungswerte, die du an deinen Drucker anpasst.'),
  numRow('Farbtinte: ml je m² bei 100 %',cfg,'mlc',1,40,.5,()=>{save();show()}),numRow('Weißtinte: ml je m² bei 100 %',cfg,'mlw',1,60,.5,()=>{save();show()}),numRow('Preis Farbtinte (€ je 100 ml)',cfg,'pc',1,200,1,()=>{save();show()}),numRow('Preis Weißtinte (€ je 100 ml)',cfg,'pw',1,200,1,()=>{save();show()}));
  if(!res){body.append(H('div',{},'Berechne …'));return}
  let tot=0,cost=0;const rows=res.rows.map(r=>{const ml=r.cov*res.m2*(r.w?cfg.mlw:cfg.mlc),eur=ml/100*(r.w?cfg.pw:cfg.pc);tot+=ml;cost+=eur;return H('div',{style:'display:flex;justify-content:space-between;gap:10px;font-size:13px'},H('span',{},r.label),H('span',{},Math.round(r.cov*100)+' % Fläche'),H('b',{},ml.toFixed(2)+' ml'),H('span',{style:'color:var(--dim)'},eur.toFixed(2)+' €'))});
  body.append(H('div',{style:'font-size:13px'},'Druckfläche inkl. Rand: '+res.wcm.toFixed(1)+' × '+res.hcm.toFixed(1)+' cm'),...rows,H('div',{style:'display:flex;justify-content:space-between;font-weight:700;border-top:1px solid var(--line);padding-top:6px'},H('span',{},'Gesamt'),H('span',{},tot.toFixed(2)+' ml  ·  '+cost.toFixed(2)+' €')))};
 const save=()=>{try{localStorage.setItem('dtmInkCost',JSON.stringify(cfg))}catch(e){}};
 modal('Tintenverbrauch schätzen',[body],[['Schließen']]);show();
 setTimeout(async()=>{const oldSep=P.sep;try{P.sep=true;const o=Object.assign({},o0,{dpi:Math.min(o0.dpi||300,90),mode:'dtf',white:true,rip:true});const r=await produce(o,false);const rows=[];let cnt=0;for(const ch of(r.channels||[])){const cc=ch.make();if(!cc)continue;const g=cx(cc),d=g.getImageData(0,0,cc.width,cc.height).data;let sum=0;for(let i=0;i<d.length;i+=4)sum+=255-d[i];const cov=sum/(d.length/4)/255;rows.push({label:ch.label.replace(/^Patrone/,'Patrone '),cov,w:ch.ink==='W'});cnt++}
  res={rows,m2:r.Wmm*r.Hmm/1e6,wcm:r.Wmm/10,hcm:r.Hmm/10};if(!cnt)res.rows=[]}catch(e){res={rows:[],m2:0,wcm:0,hcm:0};toast('Schätzung nicht möglich: '+e.message,4000)}P.sep=oldSep;show()},60)}

/* --- Testbild: Farbkeile, Graukeil, Passer --- */
function rgbOfInk(k){return{C:'#00aeef',M:'#ec008c',Y:'#ffee00',K:'#000000',LC:'#8fd8f5',LM:'#f5a0cf',W:'#ffffff'}[k]||'#888'}
function dtfTestChart(){const dpi=300,W=Math.round(18/2.54*dpi*1.0),Hh=Math.round(13/2.54*dpi);newDoc(W,Hh,dpi,'#ffffff','DTF-Testbild');const g=AL().x,P=ripCur();g.fillStyle='#fff';g.fillRect(0,0,W,Hh);g.textBaseline='top';
 const mm=v=>v/25.4*dpi;g.fillStyle='#000';g.font='bold '+Math.round(mm(3.2))+'px sans-serif';g.fillText('DTF-Testbild – '+(P.name||'Standard'),mm(6),mm(4));
 const inks=[...new Set(P.slots.map(q=>q.ink).filter(k=>k!=='-'&&k!=='W'))];const bw=mm(110),bh=mm(11);let y=mm(14);g.font=Math.round(mm(2.6))+'px sans-serif';
 for(const k of inks){const col=rgbOfInk(k),n=11,sw=bw/n;for(let i=0;i<n;i++){const t=i/(n-1);const a=txHexRgb(col);g.fillStyle=`rgb(${Math.round(255-(255-a[0])*t)},${Math.round(255-(255-a[1])*t)},${Math.round(255-(255-a[2])*t)})`;g.fillRect(mm(6)+i*sw,y,sw+1,bh)}g.fillStyle='#000';g.fillText((INKS&&INKS[k]||k)+'  0 → 100 %',mm(6)+bw+mm(4),y+bh/3);y+=bh+mm(3)}
 g.fillStyle='#000';for(let i=0;i<11;i++){const v=Math.round(255-i*25.5);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(mm(6)+i*(bw/11),y,bw/11+1,bh)}g.fillStyle='#000';g.fillText('Graukeil',mm(6)+bw+mm(4),y+bh/3);y+=bh+mm(3);
 const cols=['#ff0000','#00ff00','#0000ff','#ffff00','#00ffff','#ff00ff','#ff8000','#8000ff','#804020','#ffc0a0'];cols.forEach((c,i)=>{g.fillStyle=c;g.fillRect(mm(6)+i*mm(11),y,mm(10),bh)});g.fillStyle='#000';g.fillText('Farbfelder',mm(6)+cols.length*mm(11)+mm(2),y+bh/3);
 /* Passer: feine Linien + Kreuze, zum Prüfen von Weiß-zu-Farbe-Versatz */
 const px=mm(134),py=mm(14),pw=mm(40),ph=mm(40);g.fillStyle='#000';g.fillRect(px,py,pw,ph);g.fillStyle='#fff';g.fillRect(px+mm(1),py+mm(1),pw-mm(2),ph-mm(2));g.fillStyle='#d00';const lw=Math.max(1,Math.round(mm(.25)));for(let i=1;i<10;i++){g.fillRect(px+i*pw/10-lw/2,py+mm(1),lw,ph-mm(2));g.fillRect(px+mm(1),py+i*ph/10-lw/2,pw-mm(2),lw)}
 g.fillStyle='#000';g.font=Math.round(mm(2.4))+'px sans-serif';g.fillText('Passer: Raster 4 mm',px,py+ph+mm(2));g.fillText('Weiß-Versatz am Rand prüfen',px,py+ph+mm(6));
 /* Eckkreuze */
 g.fillStyle='#000';for(const[cx0,cy0]of[[mm(4),mm(4)],[W-mm(4),mm(4)],[mm(4),Hh-mm(4)],[W-mm(4),Hh-mm(4)]]){g.fillRect(cx0-mm(3),cy0-lw/2,mm(6),lw);g.fillRect(cx0-lw/2,cy0-mm(3),lw,mm(6))}
 g.fillStyle='#888';g.font=Math.round(mm(2.2))+'px sans-serif';g.fillText('18 × 13 cm · 300 dpi – im Druck-Studio auf 100 % Größe stellen',mm(6),Hh-mm(6));
 afterChange(true);fitView();toast('Testbild erstellt – jetzt im Druck-Studio drucken')}
try{const di=MENUS['Datei'].findIndex(x=>x&&/^Drucken \/ Sublimation/.test(x[0]));MENUS['Datei'].splice(di+1,0,['DTF-RIP: Tintenverbrauch schätzen…',inkUsageDlg],['DTF-RIP: Testbild (Farbkeile, Passer) anlegen',dtfTestChart]);buildMenubar()}catch(e){}
try{MANUAL.push(['DTF-RIP: Weiß-Aufbau, Tintenverbrauch, Testbild',`<p><b>Weiß-Aufbau</b> (Druck-Studio → Tinten & Farbe → Weiße Unterlage): <i>Silhouette</i> druckt Weiß unter dem ganzen Motiv. <i>Sparsam</i> spart Weißtinte, indem unter dunklen Farben nur ein einstellbarer Anteil Weiß liegt. <i>Nur Weiß aus Bild</i> druckt Weiß nur an den hellen Stellen des Bildes (z. B. weiße Schrift auf dunklem Stoff). Dichte, Verkleinern/Vergrößern und Versatz gelten für alle Modi.</p><p><b>Passermarken</b> in den Ecken lassen sich jetzt auch für DTF einschalten.</p><p><b>Tintenverbrauch</b> (Datei-Menü): schätzt für das aktuelle Bild Milliliter und Kosten je Patrone aus der Flächendeckung. ml je m² und Preise stellst du auf deinen Drucker ein.</p><p><b>Testbild</b> (Datei-Menü): legt ein Dokument mit Farbkeilen je Tinte, Graukeil, Farbfeldern und einem Passer-Raster an – zum Prüfen von Tintenmenge, Weiß-Deckung und Weiß-zu-Farbe-Versatz.</p>`])}catch(e){}
