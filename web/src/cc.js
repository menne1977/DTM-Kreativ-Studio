/* ===================== Lineal, Mitte-Anzeige, Maße, Scan/Kamera, Presse-Notizen, Stoppuhr ===================== */
var RUL={on:false,guides:false,unit:'mm',mode:'layer'};
try{const j=JSON.parse(localStorage.getItem('dtm_rul')||'null');if(j)Object.assign(RUL,j)}catch(e){}
function rulSave(){try{localStorage.setItem('dtm_rul',JSON.stringify(RUL))}catch(e){}}
function pxPerUnit(u){u=u||RUL.unit;const d=S.dpi||72;return u==='px'?1:u==='mm'?d/25.4:d/2.54}
const toU=(px,u)=>px/pxPerUnit(u),fromU=(v,u)=>v*pxPerUnit(u);
function fmtU(px,u){u=u||RUL.unit;const v=toU(px,u);return(u==='px'?Math.round(v):Math.abs(v)>=100?v.toFixed(0):v.toFixed(u==='mm'?1:2))+' '+u}
const ovr=document.createElement('canvas');ovr.id='ovr';ovr.style.cssText='position:absolute;left:0;top:0;pointer-events:none;z-index:5';$('#stage').append(ovr);
var _ovBB=null,_ovT=null;
function ccBBox(exact,mode){if(!hasDoc())return null;const l=AL();const srcs=(mode||RUL.mode)==='all'?S.layers.filter(x=>x.vis):[l];if(!srcs.length||!srcs[0])return null;
 const s=exact?1:Math.min(1,512/Math.max(S.w,S.h)),w=Math.max(1,Math.round(S.w*s)),h=Math.max(1,Math.round(S.h*s)),c=mk(w,h),g=cx(c);for(const q of srcs){g.globalAlpha=q.op;g.drawImage(q.c,0,0,w,h)}
 let x0=w,y0=h,x1=-1,y1=-1;for(let y0b=0;y0b<h;y0b+=512){const hh=Math.min(512,h-y0b),d=g.getImageData(0,y0b,w,hh).data;for(let y=0;y<hh;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;const yy=y+y0b;if(yy<y0)y0=yy;if(yy>y1)y1=yy}}
 if(x1<0)return null;return{x:x0/s,y:y0/s,w:(x1-x0+1)/s,h:(y1-y0+1)/s}}
function ovSched(){clearTimeout(_ovT);_ovT=setTimeout(()=>{try{_ovBB=RUL.guides?ccBBox(false):null}catch(e){_ovBB=null}ovDraw()},260)}
function niceStep(minPx){const base=[1,2,5];let m=1;for(let k=0;k<12;k++){for(const b of base){const v=b*m;if(v*1>=minPx)return v}m*=10}return m}
function ovDraw(){const w=SW,h=SH,r=DPR;if(ovr.width!==Math.round(w*r)||ovr.height!==Math.round(h*r)){ovr.width=Math.round(w*r);ovr.height=Math.round(h*r);ovr.style.width=w+'px';ovr.style.height=h+'px'}
 const g=ovr.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);if(!hasDoc()||(!RUL.on&&!RUL.guides))return;
 const z=S.zoom,ox=S.vx,oy=S.vy,u=RUL.unit,ppu=pxPerUnit(),B=18,cs=getComputedStyle(document.documentElement),fg='#e8e8ee',acc=cs.getPropertyValue('--acc')||'#4aa8ff';
 g.font='10px system-ui,sans-serif';g.textBaseline='middle';
 if(RUL.on){g.fillStyle='rgba(28,30,38,.92)';g.fillRect(0,0,w,B);g.fillRect(0,0,B,h);
  /* Blattbereich hervorheben */
  g.fillStyle='rgba(74,168,255,.28)';g.fillRect(Math.max(B,ox),0,Math.min(w,ox+S.w*z)-Math.max(B,ox),B);g.fillRect(0,Math.max(B,oy),B,Math.min(h,oy+S.h*z)-Math.max(B,oy));
  const step=niceStep(48/(z*ppu));/*in Einheiten*/const sp=step*ppu*z;g.strokeStyle='#8b90a0';g.fillStyle=fg;g.lineWidth=1;g.textAlign='left';
  const i0=Math.floor((B-ox)/sp),i1=Math.ceil((w-ox)/sp);g.beginPath();for(let i=i0;i<=i1;i++){const x=Math.round(ox+i*sp)+.5;if(x<B)continue;g.moveTo(x,B-8);g.lineTo(x,B);for(let k=1;k<5;k++){const xm=Math.round(x+sp*k/5)+.5;if(xm>B)g.moveTo(xm,B-4),g.lineTo(xm,B)}}g.stroke();
  for(let i=i0;i<=i1;i++){const x=ox+i*sp;if(x>=B)g.fillText(String(+(i*step).toFixed(2)),x+2,6)}
  const j0=Math.floor((B-oy)/sp),j1=Math.ceil((h-oy)/sp);g.beginPath();for(let j=j0;j<=j1;j++){const y=Math.round(oy+j*sp)+.5;if(y<B)continue;g.moveTo(B-8,y);g.lineTo(B,y);for(let k=1;k<5;k++){const ym=Math.round(y+sp*k/5)+.5;if(ym>B)g.moveTo(B-4,ym),g.lineTo(B,ym)}}g.stroke();
  for(let j=j0;j<=j1;j++){const y=oy+j*sp;if(y>=B){g.save();g.translate(6,y+2);g.rotate(-Math.PI/2);g.textAlign='right';g.fillText(String(+(j*step).toFixed(2)),0,0);g.restore()}}
  g.fillStyle='#3a3f50';g.fillRect(0,0,B,B);g.fillStyle=fg;g.textAlign='center';g.fillText(u,B/2,B/2);
  /* Maße der Fläche */
  g.textAlign='left';g.fillStyle='rgba(20,22,30,.85)';const t1='Blatt '+fmtU(S.w)+' × '+fmtU(S.h)+'  ('+S.w+' × '+S.h+' px, '+(S.dpi||72)+' dpi)';const tw=g.measureText(t1).width+14;g.fillRect(B+6,h-24,tw,18);g.fillStyle=fg;g.fillText(t1,B+13,h-15);
  g.strokeStyle='rgba(74,168,255,.9)';g.setLineDash([]);g.strokeRect(ox+.5,oy+.5,S.w*z,S.h*z)}
 if(RUL.guides){const cxp=ox+S.w*z/2,cyp=oy+S.h*z/2;g.save();g.setLineDash([6,4]);g.lineWidth=1;g.strokeStyle='rgba(255,90,200,.85)';g.beginPath();g.moveTo(cxp+.5,oy);g.lineTo(cxp+.5,oy+S.h*z);g.moveTo(ox,cyp+.5);g.lineTo(ox+S.w*z,cyp+.5);g.stroke();g.restore();
  const b=_ovBB;g.font='bold 11px system-ui,sans-serif';
  if(b){const bx=ox+b.x*z,by=oy+b.y*z,bw=b.w*z,bh=b.h*z,L=b.x,R=S.w-(b.x+b.w),T=b.y,Bt=S.h-(b.y+b.h),tol=Math.max(1.5,S.w*.002),okH=Math.abs(L-R)<=tol,okV=Math.abs(T-Bt)<=tol;
   g.save();g.setLineDash([3,3]);g.strokeStyle='rgba(255,220,60,.95)';g.strokeRect(bx+.5,by+.5,bw,bh);g.restore();
   const col=(ok)=>ok?'#3ddc84':'#ff6b6b';const lab=(t,x,y,c)=>{g.textAlign='center';const wd=g.measureText(t).width+8;g.fillStyle='rgba(18,20,28,.88)';g.fillRect(x-wd/2,y-8,wd,16);g.fillStyle=c;g.fillText(t,x,y)};
   const my=by+bh/2,mx=bx+bw/2;
   g.lineWidth=1.5;g.strokeStyle=col(okH);g.beginPath();g.moveTo(ox,my);g.lineTo(bx,my);g.moveTo(bx+bw,my);g.lineTo(ox+S.w*z,my);g.stroke();
   g.strokeStyle=col(okV);g.beginPath();g.moveTo(mx,oy);g.lineTo(mx,by);g.moveTo(mx,by+bh);g.lineTo(mx,oy+S.h*z);g.stroke();
   lab(fmtU(L),Math.max(B+22,ox+(bx-ox)/2),my,col(okH));lab(fmtU(R),Math.min(w-22,bx+bw+(ox+S.w*z-bx-bw)/2),my,col(okH));lab(fmtU(T),mx,Math.max(B+10,oy+(by-oy)/2),col(okV));lab(fmtU(Bt),mx,Math.min(h-12,by+bh+(oy+S.h*z-by-bh)/2),col(okV));
   const msg='Bildgröße '+fmtU(b.w)+' × '+fmtU(b.h)+'   |   waagerecht '+(okH?'mittig ✓':'nicht mittig ('+fmtU(L-R)+')')+'   |   senkrecht '+(okV?'mittig ✓':'nicht mittig ('+fmtU(T-Bt)+')');
   g.font='11px system-ui,sans-serif';g.textAlign='left';const tw2=g.measureText(msg).width+14;g.fillStyle='rgba(20,22,30,.88)';g.fillRect(B+6,h-46,tw2,18);g.fillStyle=(okH&&okV)?'#3ddc84':'#ffd166';g.fillText(msg,B+13,h-37)}
  else{g.font='11px system-ui,sans-serif';g.fillStyle='rgba(20,22,30,.88)';g.fillRect(B+6,h-46,230,18);g.fillStyle='#ccc';g.textAlign='left';g.fillText('Ebene ist leer – nichts zum Ausrichten',B+13,h-37)}}}
var _rdCC=render;render=function(){_rdCC();try{ovDraw();if(RUL.guides)ovSched()}catch(e){}};
['afterChange','renderLayers'].forEach(n=>{try{const o=window[n];if(typeof o==='function')window[n]=function(){const r=o.apply(this,arguments);if(RUL.guides)ovSched();return r}}catch(e){}});
function rulToggle(k){RUL[k]=!RUL[k];rulSave();if(RUL.guides)ovSched();dirty();toast((k==='on'?'Lineal ':'Mitte-Anzeige ')+(RUL[k]?'an':'aus'))}
function rulDlg(){const o=Object.assign({},RUL);modal('Lineal & Mitte-Anzeige',[H('div',{class:'note'},'Das Lineal zeigt die Blattgröße. Die Mitte-Anzeige misst den Abstand deines Bildes (aktive Ebene) zu allen vier Rändern – grün = genau mittig.'),
  H('div',{class:'fr'},chk('Lineal anzeigen',o,'on')),H('div',{class:'fr'},chk('Mitte-Anzeige (waagerecht + senkrecht)',o,'guides')),
  H('div',{class:'fr'},H('label',{},'Einheit'),tgl([['px','px'],['mm','mm'],['cm','cm']],o,'unit')),
  H('div',{class:'fr'},H('label',{},'Messen'),tgl([['layer','Aktive Ebene'],['all','Alle sichtbaren Ebenen']],o,'mode'))],
  [['Abbrechen'],['Übernehmen',()=>{Object.assign(RUL,o);rulSave();if(RUL.guides)ovSched();dirty()},'pri']])}
/* ---- Ebene: Größe & Lage in px/mm/cm ---- */
function sizeDlg(){if(!hasDoc())return;tfCommit();const l=AL();if(!l)return;let bb=ccBBox(true,'layer');if(!bb){toast('Die Ebene ist leer');return}
 const o={u:RUL.unit==='px'?'mm':RUL.unit,keep:true};const inW=H('input',{type:'number',step:'any',style:'width:90px'}),inH=H('input',{type:'number',step:'any',style:'width:90px'}),inX=H('input',{type:'number',step:'any',style:'width:90px'}),inY=H('input',{type:'number',step:'any',style:'width:90px'});
 const info=H('div',{class:'note'});const fill=()=>{const p=fromU(1,o.u);const r=v=>+(v/p).toFixed(o.u==='px'?0:2);inW.value=r(bb.w);inH.value=r(bb.h);inX.value=r(bb.x);inY.value=r(bb.y);info.textContent='Blatt: '+fmtU(S.w,o.u)+' × '+fmtU(S.h,o.u)+'   ·   Bild: '+fmtU(bb.w,o.u)+' × '+fmtU(bb.h,o.u)+'   ·   Abstand links '+fmtU(bb.x,o.u)+', rechts '+fmtU(S.w-bb.x-bb.w,o.u)+', oben '+fmtU(bb.y,o.u)+', unten '+fmtU(S.h-bb.y-bb.h,o.u)};
 const apply=(nx,ny,nw,nh)=>{const td=!!(l.txt&&!l.txt.dirty);const crop=mk(Math.max(1,Math.round(bb.w)),Math.max(1,Math.round(bb.h)));cx(crop).drawImage(l.c,Math.round(bb.x),Math.round(bb.y),crop.width,crop.height,0,0,crop.width,crop.height);pushU([pxE(l.c)]);l.x.clearRect(0,0,S.w,S.h);l.x.imageSmoothingEnabled=true;l.x.imageSmoothingQuality='high';l.x.drawImage(crop,nx,ny,nw,nh);try{if(window.TXA&&TXA.on&&td)txaRender(l,Math.sqrt(nw*nh/(crop.width*crop.height)),nx+nw/2,ny+nh/2,true)}catch(e){}afterChange(true);bb=ccBBox(true,'layer')||bb;fill();if(RUL.guides)ovSched()};
 const cur=()=>{const p=fromU(1,o.u);return{w:parseFloat(inW.value)*p,h:parseFloat(inH.value)*p,x:parseFloat(inX.value)*p,y:parseFloat(inY.value)*p}};
 inW.onchange=()=>{if(o.keep&&bb.w)inH.value=+(inW.value*bb.h/bb.w).toFixed(2)};inH.onchange=()=>{if(o.keep&&bb.h)inW.value=+(inH.value*bb.w/bb.h).toFixed(2)};
 const unitT=tgl([['px','px'],['mm','mm'],['cm','cm']],o,'u',fill);fill();
 modal('Bildgröße & Lage (px / mm / cm)',[info,H('div',{class:'fr'},H('label',{},'Einheit'),unitT),
  H('div',{class:'fr'},H('label',{},'Breite'),inW,H('label',{style:'margin-left:10px'},'Höhe'),inH,chk('Seitenverhältnis halten',o,'keep')),
  H('div',{class:'fr'},H('label',{},'Links'),inX,H('label',{style:'margin-left:10px'},'Oben'),inY),
  H('div',{class:'fr'},H('button',{onclick:()=>{const c=cur();if(!(c.w>0&&c.h>0)){toast('Bitte Zahlen eingeben');return}apply(c.x,c.y,c.w,c.h)}},'Größe & Lage anwenden'),
   H('button',{onclick:()=>apply((S.w-bb.w)/2,bb.y,bb.w,bb.h)},'↔ Waagerecht mittig'),H('button',{onclick:()=>apply(bb.x,(S.h-bb.h)/2,bb.w,bb.h)},'↕ Senkrecht mittig'),H('button',{onclick:()=>apply((S.w-bb.w)/2,(S.h-bb.h)/2,bb.w,bb.h)},'✛ Genau in die Mitte')),
  H('div',{class:'fr'},H('button',{onclick:()=>{const s=Math.min(S.w/bb.w,S.h/bb.h);const w=bb.w*s,h=bb.h*s;apply((S.w-w)/2,(S.h-h)/2,w,h)}},'Aufs ganze Blatt vergrößern/verkleinern'),H('button',{onclick:()=>{const s=Math.min(S.w/bb.w,S.h/bb.h)*.9;const w=bb.w*s,h=bb.h*s;apply((S.w-w)/2,(S.h-h)/2,w,h)}},'Blatt füllen mit 5 % Rand'))],[['Schließen']])}
/* ---- Scan / Kamera ---- */
var SCN={stream:null};
function scanStop(){if(SCN.stream){SCN.stream.getTracks().forEach(t=>t.stop());SCN.stream=null}}
function scanEnhance(c,mode,crop){let w=c.width,h=c.height;let src=c;
 if(crop){const g=cx(c),id=g.getImageData(0,0,w,h);try{const P=bgGrab(id.data,w,h);let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(P[y*w+x]>.5){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1>x0+20&&y1>y0+20&&(x1-x0)*(y1-y0)>w*h*.15){const pad=Math.round(Math.min(w,h)*.004),a=Math.max(0,x0+pad),b=Math.max(0,y0+pad),cw=Math.min(w-a,x1-x0-2*pad),ch=Math.min(h-b,y1-y0-2*pad);src=mk(cw,ch);cx(src).drawImage(c,a,b,cw,ch,0,0,cw,ch);w=cw;h=ch}}catch(e){}}
 if(mode==='photo')return src;const out=mk(w,h),g=cx(out);g.drawImage(src,0,0);const id=g.getImageData(0,0,w,h),d=id.data,n=w*h;
 const sc=Math.min(1,600/Math.max(w,h)),sw=Math.max(8,Math.round(w*sc)),sh=Math.max(8,Math.round(h*sc)),sm=mk(sw,sh);cx(sm).drawImage(src,0,0,sw,sh);const sd=cx(sm).getImageData(0,0,sw,sh).data,L=new Float32Array(sw*sh);for(let i=0;i<sw*sh;i++)L[i]=sd[i*4]*.299+sd[i*4+1]*.587+sd[i*4+2]*.114;
 const Bs=fbBlur(L,sw,sh,Math.max(4,Math.round(Math.min(sw,sh)*.06)));
 for(let y=0;y<h;y++){const fy=Math.min(sh-1.001,y*sc);const y0=fy|0,ty=fy-y0;for(let x=0;x<w;x++){const fx=Math.min(sw-1.001,x*sc),x0=fx|0,tx=fx-x0,p=y0*sw+x0;const bg=Math.max(40,(Bs[p]*(1-tx)+Bs[p+1]*tx)*(1-ty)+(Bs[p+sw]*(1-tx)+Bs[p+sw+1]*tx)*ty),i=(y*w+x)*4,k=238/bg;
  let r=d[i]*k,gg=d[i+1]*k,b=d[i+2]*k;if(mode==='bw'){const l=(r*.299+gg*.587+b*.114);const v=l<150?Math.max(0,(l-90)*1.3):255;r=gg=b=v}else{const f=1.12;r=(r-128)*f+128;gg=(gg-128)*f+128;b=(b-128)*f+128}d[i]=r;d[i+1]=gg;d[i+2]=b}}
 g.putImageData(id,0,0);return out}
async function scanInsert(c,o,name){const b=await new Promise(r=>c.toBlob(r,'image/png'));const f=new File([b],name+'.png',{type:'image/png'});await loadImages([f],(o.into==='layer'&&hasDoc())?'layers':'new');if(o.into!=='layer'||!hasDoc())S.dpi=o.dpi||S.dpi;(typeof updDocInfo==='function')&&updDocInfo()}
function scanDlg(){const o={mode:'doc',crop:true,into:hasDoc()?'layer':'new',dpi:300};const vid=H('video',{autoplay:true,playsinline:true,muted:true,style:'width:100%;max-height:38vh;background:#000;border-radius:8px'});vid.muted=true;
 const sel=H('select',{style:'max-width:240px'});const info=H('div',{class:'note'},'Kamera starten, Vorlage (Foto, Dokument, Zeichnung) in die Kamera halten und aufnehmen. Oder „Kamera-App / Scan-Datei“ nutzen.');
 const start=async()=>{scanStop();try{const cs={video:{width:{ideal:3840},height:{ideal:2160},facingMode:sel.value?undefined:'environment',deviceId:sel.value?{exact:sel.value}:undefined},audio:false};SCN.stream=await navigator.mediaDevices.getUserMedia(cs);vid.srcObject=SCN.stream;await vid.play().catch(()=>{});
   try{const dv=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');if(sel.options.length!==dv.length){sel.innerHTML='';dv.forEach((d,i)=>sel.append(H('option',{value:d.deviceId},d.label||('Kamera '+(i+1)))))}}catch(e){}info.textContent='Kamera läuft.'}catch(e){info.textContent='Kamera nicht verfügbar ('+(e.name||e.message)+'). Nutze „Kamera-App / Scan-Datei“.'}};
 const shot=async()=>{if(!vid.videoWidth){toast('Erst Kamera starten');return}const c=mk(vid.videoWidth,vid.videoHeight);cx(c).drawImage(vid,0,0);await finish(c,'Scan')};
 const finish=async(c,nm)=>{await busy('Scan wird verbessert…',async()=>{await sleep(30);const r=scanEnhance(c,o.mode,o.crop);await scanInsert(r,o,nm)});scanStop();closeModal()};
 const fileIn=H('input',{type:'file',accept:'image/*',capture:'environment',style:'display:none',onchange:async()=>{const f=fileIn.files[0];if(!f)return;const im=await createImageBitmap(f);const c=mk(im.width,im.height);cx(c).drawImage(im,0,0);await finish(c,(f.name||'Scan').replace(/\.[^.]+$/,''))}});
 const fileIn2=H('input',{type:'file',accept:'image/*,.tif,.tiff',style:'display:none',onchange:async()=>{const f=fileIn2.files[0];if(!f)return;const im=await createImageBitmap(f);const c=mk(im.width,im.height);cx(c).drawImage(im,0,0);await finish(c,(f.name||'Scan').replace(/\.[^.]+$/,''))}});
 modal('Scannen / Kamera',[vid,info,H('div',{class:'fr'},H('label',{},'Kamera'),sel,H('button',{onclick:start},'▶ Kamera starten'),H('button',{class:'pri',onclick:shot},'📷 Aufnehmen')),
  H('div',{class:'fr'},H('label',{},'Art'),tgl([['photo','Foto (unverändert)'],['doc','Dokument (Licht ausgleichen)'],['bw','Schwarz-Weiß-Scan']],o,'mode')),
  H('div',{class:'fr'},chk('Ränder automatisch zuschneiden',o,'crop')),H('div',{class:'fr'},H('label',{},'Einfügen als'),tgl([['new','Neues Bild'],['layer','Ebene im Bild']],o,'into')),
  H('div',{class:'fr'},H('button',{onclick:()=>fileIn.click()},'Kamera-App (Handy/Tablet)'),H('button',{onclick:()=>fileIn2.click()},'Scan-Datei wählen'),fileIn,fileIn2),
  H('div',{class:'note'},'Flachbettscanner am PC: mit der Scan-Software des Herstellers (oder „Windows-Scan“) als Bild speichern und hier über „Scan-Datei wählen“ laden – dann wird er sofort verbessert und eingefügt.')],[['Schließen',()=>scanStop()]]);setTimeout(start,50)}
/* ---- Presse: Richtwerte, Notizzettel, Stoppuhr ---- */
const PRESS=[
 ['Sublimation','Polyester-Stoff (Shirt)',[204,204],[35,40],'mittel (ca. 40 psi)','Vorpressen 3–5 s','Sawgrass'],
 ['Sublimation','Polyester / Textil allgemein',[200,200],[40,40],'hoch','warm abziehen','HTVRONT'],
 ['Sublimation','Mauspad / Polyester-Fläche',[210,210],[60,60],'ca. 75 kg','kalt abziehen','xTool'],
 ['Sublimation','Keramiktasse (Tassenpresse)',[180,180],[180,180],'–','–','Brother'],
 ['Sublimation','Keramiktasse (Mug-Presse langsam)',[188,198],[380,420],'–','–','HTVRONT'],
 ['Sublimation','Edelstahlbecher',[190,190],[130,130],'–','warm abziehen','HTVRONT'],
 ['Sublimation','Glas-Tumbler',[182,192],[270,330],'–','–','HTVRONT'],
 ['Sublimation','Untersetzer (Metall mit Kork)',[190,190],[45,45],'–','–','Brother'],
 ['Sublimation','Backofen-Modul (Flachware)',[210,210],[120,120],'–','–','xTool'],
 ['DTF','Folie auf Baumwolle',[160,175],[8,10],'mittel bis fest','–','xTool'],
 ['DTF','Folie allgemein',[150,150],[15,15],'–','–','HTVRONT'],
 ['HTV','Standard-Flex',[152,157],[10,15],'–','–','Printify'],
 ['HTV','Basis / PU / Muster',[145,145],[15,15],'hoch (80 kg)','–','HTVRONT'],
 ['HTV','Glitzer / Holo / Reflex / Flock',[150,150],[15,15],'hoch (80 kg)','–','HTVRONT'],
 ['HTV','Puff (3D)',[145,155],[10,15],'hoch','kalt/warm je nach Folie','xTool, HTVRONT'],
 ['HTV','Soft-Metallic',[140,140],[10,10],'–','–','HTVRONT'],
 ['Transfer','Printable HTV / Transferpapier',[160,160],[20,20],'hoch (80 kg)','–','HTVRONT']];
var PRT={run:false,up:true,t0:0,acc:0,target:0,label:'',laps:[],iv:null};
const ptNow=()=>PRT.acc+(PRT.run?(Date.now()-PRT.t0)/1000:0);
const ptFmt=s=>{s=Math.max(0,s);const m=Math.floor(s/60),r=s-m*60;return String(m).padStart(2,'0')+':'+r.toFixed(1).padStart(4,'0')};
const pill=H('div',{id:'ptPill',style:'position:absolute;right:10px;top:26px;z-index:6;background:rgba(20,22,30,.92);color:#fff;border:1px solid var(--line);border-radius:18px;padding:6px 12px;font:600 14px system-ui;display:none;cursor:pointer',title:'Stoppuhr öffnen',onclick:()=>pressDlg(2)});$('#stage').append(pill);
function ptBeep(){try{const a=new (window.AudioContext||window.webkitAudioContext)();for(let i=0;i<4;i++){const o=a.createOscillator(),g=a.createGain();o.frequency.value=1000;o.connect(g);g.connect(a.destination);g.gain.value=.25;o.start(a.currentTime+i*.3);o.stop(a.currentTime+i*.3+.16)}}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,100,200,100,400])}catch(e){}}
function ptTick(){const t=PRT.up?ptNow():PRT.target-ptNow();const e=document.getElementById('ptBig');if(PRT.run||e){const txt=(PRT.label?PRT.label+'  ':'')+ptFmt(t);pill.textContent=(PRT.up?'⏱ ':'⏳ ')+txt;pill.style.display=(PRT.run||PRT.acc>0)?'block':'none';if(e)e.textContent=ptFmt(t)}
 if(!PRT.up&&PRT.run&&t<=0){PRT.run=false;PRT.acc=PRT.target;clearInterval(PRT.iv);PRT.iv=null;pill.textContent='✅ Fertig! '+(PRT.label||'');pill.style.background='#1f7a46';ptBeep();toast('Zeit abgelaufen: '+(PRT.label||'Timer'));setTimeout(()=>{pill.style.display='none';pill.style.background='rgba(20,22,30,.92)';PRT.acc=0},8000)}}
function ptStart(up,target,label){PRT.up=up;PRT.target=target||0;PRT.label=label||'';PRT.acc=0;PRT.t0=Date.now();PRT.run=true;PRT.laps=[];clearInterval(PRT.iv);PRT.iv=setInterval(ptTick,100);pill.style.background='rgba(20,22,30,.92)';ptTick()}
function ptToggle(){if(PRT.run){PRT.acc=ptNow();PRT.run=false;clearInterval(PRT.iv);PRT.iv=null}else{PRT.t0=Date.now();PRT.run=true;PRT.iv=setInterval(ptTick,100)}ptTick()}
function ptReset(){PRT.run=false;PRT.acc=0;PRT.laps=[];clearInterval(PRT.iv);PRT.iv=null;pill.style.display='none';const e=document.getElementById('ptBig');if(e)e.textContent=ptFmt(PRT.up?0:PRT.target)}
function notesLoad(){try{return JSON.parse(localStorage.getItem('dtm_press_notes')||'[]')}catch(e){return[]}}
function notesSave(a){try{localStorage.setItem('dtm_press_notes',JSON.stringify(a))}catch(e){toast('Notizen konnten nicht gespeichert werden')}}
function pressDlg(tab){const st={tab:tab||0,f:'Alle'};const body=H('div',{style:'min-width:min(560px,86vw)'});
 const tabs=()=>H('div',{class:'tg',style:'margin-bottom:8px'},['Richtwerte','Notizzettel','Stoppuhr / Timer'].map((t,i)=>H('button',{class:st.tab===i?'on':'',onclick:()=>{st.tab=i;draw()}},t)));
 const draw=()=>{body.innerHTML='';body.append(tabs());
  if(st.tab===0){body.append(H('div',{class:'note'},'Richtwerte aus Herstellerangaben (Sawgrass, Brother, xTool, HTVRONT, Printify). Es sind Startwerte: Maßgeblich ist immer das Datenblatt deiner Folie, Tinte und Presse – erst eine Probe pressen. Temperaturen in °C (400 °F ≈ 204 °C).'),
   H('div',{class:'fr'},H('label',{},'Verfahren'),tgl([['Alle','Alle'],['Sublimation','Sublimation'],['DTF','DTF'],['HTV','HTV / Flex'],['Transfer','Transfer']],st,'f',draw)));
   const tb=H('div',{style:'max-height:46vh;overflow:auto'});for(const r of PRESS){if(st.f!=='Alle'&&r[0]!==st.f)continue;const T=r[2][0]===r[2][1]?r[2][0]+' °C':r[2][0]+'–'+r[2][1]+' °C',D=r[3][0]===r[3][1]?r[3][0]+' s':r[3][0]+'–'+r[3][1]+' s';
    tb.append(H('div',{style:'border:1px solid var(--line);border-radius:8px;padding:7px 9px;margin:5px 0'},H('div',{style:'font-weight:600'},r[0]+' · '+r[1]),H('div',{},'🌡 '+T+'   ⏱ '+D+'   ⬇ '+r[4]),H('div',{style:'color:var(--dim);font-size:.9em'},(r[5]!=='–'?r[5]+' · ':'')+'Quelle: '+r[6]),
     H('div',{class:'fr'},H('button',{onclick:()=>{ptStart(false,Math.round((r[3][0]+r[3][1])/2),r[1]);toast('Timer läuft: '+Math.round((r[3][0]+r[3][1])/2)+' s')}},'▶ Timer starten'),H('button',{onclick:()=>{const a=notesLoad();a.unshift({id:Date.now(),title:r[0]+' · '+r[1],temp:String(r[2][0]===r[2][1]?r[2][0]:r[2][0]+'–'+r[2][1]),time:String(r[3][0]===r[3][1]?r[3][0]:r[3][0]+'–'+r[3][1]),press:r[4],txt:r[5]!=='–'?r[5]:'',ts:Date.now()});notesSave(a);toast('In Notizzettel übernommen')}},'📝 Notiz anlegen'))))}
   body.append(tb)}
  else if(st.tab===1){const f={title:'',temp:'',time:'',press:'',txt:''};const inp=(k,ph,w)=>H('input',{placeholder:ph,style:'width:'+w+'px',oninput:e=>f[k]=e.target.value});
   body.append(H('div',{class:'fr'},inp('title','Titel (z. B. Shirt weiß, DTF)',220),inp('temp','°C',60),inp('time','Sekunden',70),inp('press','Druck',90)),
    H('div',{class:'fr'},H('textarea',{placeholder:'Notizen (Abzieh-Art, Folie, Tinte, Presse …)',style:'width:100%;min-height:64px',oninput:e=>f.txt=e.target.value})),
    H('div',{class:'fr'},H('button',{class:'pri',onclick:()=>{if(!f.title&&!f.txt){toast('Titel oder Notiz eingeben');return}const a=notesLoad();a.unshift({...f,id:Date.now(),ts:Date.now()});notesSave(a);draw()}},'Speichern'),H('button',{onclick:()=>{const a=notesLoad();if(!a.length){toast('Keine Notizen');return}download(new Blob([a.map(n=>`${n.title}\n  ${n.temp?n.temp+' °C  ':''}${n.time?n.time+' s  ':''}${n.press||''}\n  ${n.txt||''}\n  (${new Date(n.ts).toLocaleString('de-DE')})`).join('\n\n')],{type:'text/plain'}),'Presse-Notizen.txt')}},'Als Textdatei sichern')));
   const lst=H('div',{style:'max-height:36vh;overflow:auto'});for(const n of notesLoad())lst.append(H('div',{style:'border:1px solid var(--line);border-radius:8px;padding:7px 9px;margin:5px 0'},H('div',{style:'font-weight:600'},n.title||'Notiz'),H('div',{},(n.temp?'🌡 '+n.temp+' °C   ':'')+(n.time?'⏱ '+n.time+' s   ':'')+(n.press?'⬇ '+n.press:'')),n.txt?H('div',{style:'white-space:pre-wrap;color:var(--dim)'},n.txt):'',
     H('div',{class:'fr'},n.time&&parseFloat(n.time)>0?H('button',{onclick:()=>{ptStart(false,parseFloat(n.time),n.title);toast('Timer läuft')}},'▶ Timer'):'',H('button',{onclick:()=>{notesSave(notesLoad().filter(x=>x.id!==n.id));draw()}},'🗑 Löschen'))));body.append(lst)}
  else{const q={m:0,s:15};body.append(H('div',{id:'ptBig',style:'font:700 44px system-ui;text-align:center;margin:8px 0'},ptFmt(PRT.up?ptNow():Math.max(0,PRT.target-ptNow()))),
   H('div',{class:'fr',style:'justify-content:center'},H('button',{class:'pri',onclick:()=>{if(PRT.acc>0||PRT.run)ptToggle();else ptStart(true,0,'Stoppuhr');draw()}},PRT.run?'⏸ Pause':'▶ Start'),H('button',{onclick:()=>{if(PRT.run){PRT.laps.push(ptNow());draw()}}},'Runde'),H('button',{onclick:()=>{ptReset();draw()}},'Zurück auf 0')),
   PRT.laps.length?H('div',{style:'text-align:center;color:var(--dim)'},PRT.laps.map((l,i)=>(i+1)+': '+ptFmt(l)).join('   ')):'',
   H('h4',{},'Countdown (mit Alarm)'),H('div',{class:'fr'},H('label',{},'Min'),numIn(0,0,120,1,v=>q.m=v,60),H('label',{},'Sek'),numIn(15,0,59,1,v=>q.s=v,60),H('button',{class:'pri',onclick:()=>{const t=q.m*60+q.s;if(t<1){toast('Zeit eingeben');return}ptStart(false,t,'Timer');draw()}},'▶ Timer starten')),
   H('div',{class:'fr'},[10,15,20,40,60,180,300].map(t=>H('button',{onclick:()=>{ptStart(false,t,t+' s');draw()}},t<60?t+' s':t/60+' min'))),
   H('div',{class:'note'},'Die Zeit läuft auch weiter, wenn du den Dialog schließt – oben rechts im Bild siehst du sie, ein Klick darauf öffnet die Stoppuhr wieder. Am Ende piept es (und vibriert am Handy).'))}};
 draw();modal('Presse: Richtwerte · Notizzettel · Stoppuhr',[body],[['Schließen']]);$('#modal').classList.add('wide')}
/* ---- Chrom / Gummi ---- */
Object.assign(FILTERS,{
 chrome:{n:'Chrom / Metall-Look',p:[['a','Stärke %',0,100,80],['r','Formglättung',1,100,22],['b','Reflexionsbänder',1,8,3],['m','Metall (0 Silber 1 Gold 2 Kupfer 3 Blau 4 Originalfarbe)',0,4,0,1]],f(d,w,h,p){const n=w*h,L=fbLum(d,n),Hh=fbBlur(L,w,h,Math.max(1,p.r/100*.05*Math.min(w,h))),A=p.a/100,m=Math.round(p.m);
  const ramps=[[[16,18,24],[120,128,140],[245,248,255]],[[50,28,4],[200,150,40],[255,238,160]],[[48,20,10],[190,100,60],[255,205,170]],[[8,14,40],[70,120,200],[215,235,255]]];
  for(let y=0;y<h;y++){const ym=Math.max(0,y-1),yp=Math.min(h-1,y+1);for(let x=0;x<w;x++){const i=y*w+x,xm=Math.max(0,x-1),xp=Math.min(w-1,x+1),gy=(Hh[yp*w+x]-Hh[ym*w+x])*.5,gx=(Hh[y*w+xp]-Hh[y*w+xm])*.5;
   const v0=Hh[i]/255*p.b*Math.PI*2+gy*.45-gx*.2,v=.5+.5*Math.sin(v0),t=Math.min(1,Math.max(0,v*v*(3-2*v)));const sp=Math.pow(Math.max(0,Math.sin(v0*2+1)),14)*.35;const j=i*4;let R,G,B;
   if(m<4){const rp=ramps[m],a=t<.5?rp[0]:rp[1],b=t<.5?rp[1]:rp[2],k=t<.5?t*2:(t-.5)*2;R=a[0]+(b[0]-a[0])*k+sp*255;G=a[1]+(b[1]-a[1])*k+sp*255;B=a[2]+(b[2]-a[2])*k+sp*255}
   else{const s=.35+t*1.15;R=d[j]*s+sp*255;G=d[j+1]*s+sp*255;B=d[j+2]*s+sp*255}
   d[j]=d[j]+(R-d[j])*A;d[j+1]=d[j+1]+(G-d[j+1])*A;d[j+2]=d[j+2]+(B-d[j+2])*A}}}},
 rubber:{n:'Gummi / Soft-Touch (matt, weich geprägt)',p:[['a','Stärke %',0,100,60],['r','Weichheit',1,100,20],['ang','Licht °',0,359,300],['mat','Mattheit %',0,100,40]],f(d,w,h,p){const n=w*h,L=fbLum(d,n),Hh=fbBlur(L,w,h,Math.max(1,p.r/100*.04*Math.min(w,h))),A=p.a/100,lx=Math.cos(p.ang*Math.PI/180),ly=Math.sin(p.ang*Math.PI/180),mt=p.mat/100;
  for(let y=0;y<h;y++){const ym=Math.max(0,y-1),yp=Math.min(h-1,y+1);for(let x=0;x<w;x++){const xm=Math.max(0,x-1),xp=Math.min(w-1,x+1),i=y*w+x,sh=-(((Hh[y*w+xp]-Hh[y*w+xm])*.5)*lx+((Hh[yp*w+x]-Hh[ym*w+x])*.5)*ly)*5*A,j=i*4;
   const l=d[j]*.299+d[j+1]*.587+d[j+2]*.114;for(let c=0;c<3;c++){let v=d[j+c]+(l-d[j+c])*mt*.35+sh;v=v*(1-mt*.15)+mt*18;d[j+c]=v}}}}}
});
var _fmCC=filterMenu;filterMenu=function(){const a=_fmCC();const i=a.findIndex(x=>x&&x.h==='Farbeffekte');a.splice(i<0?a.length:i,0,['Chrom / Metall-Look…',()=>filterDlg('chrome')],['Gummi / Soft-Touch…',()=>filterDlg('rubber')]);return a};
/* ---- Reset-Hilfe andere Hersteller ---- */
function otherResetDlg(){const b=H('div',{style:'line-height:1.5;max-height:60vh;overflow:auto;min-width:min(560px,86vw)'},
 H('div',{class:'note'},'Ehrliche Einordnung: Das Auslesen und Zurücksetzen per Programm geht hier für alle Epson-Modelle der Liste (ET, L, XP, WF, PX u. a.). Bei Canon, Brother und HP ist der Zähler herstellerintern gesichert – dafür gibt es kein freies Protokoll, deshalb kann dieses Programm sie nicht selbst zurücksetzen. Das ist hier nur die Hilfe zum Weitermachen.'),
 H('h4',{},'Epson (andere Modelle als in der Liste)'),H('div',{},'Steht dein Modell nicht in der Liste, hilft meist ein ähnliches Schwester-Modell der gleichen Reihe nicht automatisch – falsche Adressen können Einstellungen verändern. Dann: Modellname beim Programm-Autor von „epson_print_conf“ (GitHub, Ircama) melden oder den Hersteller-Service nutzen. Tipp: Nach dem Zurücksetzen auch das Tintenkissen wirklich leeren oder den Schlauch nach außen in einen Behälter führen (wie bei deinem Umbau).'),
 H('h4',{},'Canon PIXMA (Fehler 5B00 / Absorber voll)'),H('div',{},'Der Zähler lässt sich nur im Servicemodus mit einem Service-Tool („WIC Reset“) löschen. Nutzer berichten von einer Tastenfolge für den Servicemodus (Drucker aus, Ein-Taste halten, Stopp/Resume-Taste drücken …), die je nach Modell abweicht und bei neueren G-Modellen oft nicht mehr funktioniert. Canon selbst bietet das nicht an. Das Tintenkissen sollte vorher gereinigt oder ersetzt werden.'),
 H('h4',{},'Brother'),H('div',{},'Meldung „Tintenauffangbehälter voll“: Wartungsmodus nur mit modellabhängigem Tastencode oder Service-Tool, sonst Brother-Service. Auch hier Schwamm/Auffangbehälter wirklich leeren.'),
 H('h4',{},'HP'),H('div',{},'Bei HP ist meist die Tintenpatrone/der Druckkopf der Auslöser (Zähler/Chip), nicht ein Tintenkissen. Bei Fehlern „Wartungsset“ gehört das zum Service.'),
 H('h4',{},'Wichtig'),H('div',{},'Ein Zähler-Reset ändert nur die Zahl im Drucker – das Tintenkissen füllt sich trotzdem. Prüfe es regelmäßig oder leite die Resttinte nach außen, sonst läuft Tinte ins Gehäuse.'));
 modal('Reset-Hilfe: andere Drucker & Hersteller',[b],[['Epson-Wartung öffnen',()=>{try{epDlg()}catch(e){}}],['Schließen']])}
/* ---- Menüs ---- */
try{MENUS['Ansicht'].push('-',['Lineal an/aus',()=>rulToggle('on')],['Mitte-Anzeige an/aus (waagerecht/senkrecht)',()=>rulToggle('guides')],['Lineal & Maße einstellen…',()=>rulDlg()]);
 MENUS['Bild'].push('-',['Bildgröße & Lage in px / mm / cm…',()=>sizeDlg()]);
 MENUS['Datei'].splice(Math.max(0,MENUS['Datei'].findIndex(x=>x&&/^Bild öffnen/.test(x[0])))+1,0,['Scannen / Kamera…',()=>scanDlg()]);
 if(!MENUS['Extras'])MENUS['Extras']=[];MENUS['Extras'].push('-',['Presse: Richtwerte, Notizzettel, Stoppuhr…',()=>pressDlg(0)],['Reset-Hilfe: andere Drucker & Hersteller…',()=>otherResetDlg()]);buildMenubar()}catch(e){console.error(e)}
try{MANUAL.push(['Lineal, Mitte, Maße, Scan, Presse-Notizen',`<p><b>Ansicht → Lineal</b> zeigt Blattgröße und Maßstab (px/mm/cm). <b>Mitte-Anzeige</b> misst den Abstand deines Bildes zu den vier Rändern (grün = mittig). <b>Bild → Bildgröße & Lage</b>: Größe und Position in mm/cm/px eintippen oder mit einem Klick mittig setzen.</p><p><b>Datei → Scannen / Kamera</b> fügt Fotos/Scans direkt als Bild oder Ebene ein (Dokument-Modus gleicht Licht aus und schneidet zu).</p><p><b>Extras → Presse</b>: Richtwerte aus Herstellerangaben, Notizzettel (bleibt gespeichert), Stoppuhr und Countdown mit Alarm.</p>`])}catch(e){}
