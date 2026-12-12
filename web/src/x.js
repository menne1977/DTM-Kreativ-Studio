/* ===================== Zuschneiden, Farbbereich, Körnung, Vignette, Pfeiltasten, docOp mit Ebenen-Teilen ===================== */
/* docOp: Ebenen-Teile (⛓) mitdrehen/skalieren, damit Trennen nach Größenänderung klappt */
function docOp(nw,nh,fn,dpi){tfCommit();pushU(docE());
 const tr=c=>{const n=mk(nw,nh),g=cx(n);g.imageSmoothingEnabled=true;try{g.imageSmoothingQuality='high'}catch(e){}fn(g,c);return n};
 const trp=p=>p&&p.recs?{dirty:p.dirty,recs:p.recs.map(r=>Object.assign({},r,{c:tr(r.c),parts:trp(r.parts)}))}:null;
 for(const l of S.layers){const c=tr(l.c);l.c=c;l.x=cx(c);if(l.parts)l.parts=trp(l.parts)}
 S.w=nw;S.h=nh;if(dpi)S.dpi=dpi;S.sel=null;auxResize();afterChange(true);fitView()}

/* --- Zuschneiden --- */
const CROP_AR=[['Frei',0],['Original',-1],['1:1',1],['4:3',4/3],['3:2',3/2],['16:9',16/9],['5:4',5/4],['A4 (√2)',Math.SQRT2],['Karte 85×55',85/55]];
function cropDlg(){if(!hasDoc())return;tfCommit();const src=flatten();const maxW=Math.min(640,innerWidth-70),maxH=Math.max(220,innerHeight-420);const sc=Math.min(maxW/S.w,maxH/S.h);const pw=Math.max(60,Math.round(S.w*sc)),ph=Math.max(60,Math.round(S.h*sc));
 const st={x:0,y:0,w:S.w,h:S.h,ang:0,ar:0,flip:false,drag:null};
 const cv=H('canvas',{width:pw,height:ph,style:'width:'+pw+'px;height:'+ph+'px;touch-action:none;cursor:crosshair;border-radius:6px;background:#222;max-width:100%'});
 const info=H('div',{style:'text-align:center;color:var(--dim);font-size:13px'});const g=cx(cv);
 const arNum=()=>{let a=CROP_AR[st.ar][1];if(a===-1)a=S.w/S.h;if(a&&st.flip)a=1/a;return a};
 const clampR=()=>{st.w=Math.max(8,Math.min(S.w,st.w));st.h=Math.max(8,Math.min(S.h,st.h));st.x=Math.max(0,Math.min(S.w-st.w,st.x));st.y=Math.max(0,Math.min(S.h-st.h,st.y))};
 const fitAR=()=>{const a=arNum();if(!a)return;const cxp=st.x+st.w/2,cyp=st.y+st.h/2;let w=st.w,h=w/a;if(h>S.h){h=S.h;w=h*a}if(w>S.w){w=S.w;h=w/a}st.w=w;st.h=h;st.x=cxp-w/2;st.y=cyp-h/2;clampR()};
 const draw=()=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,pw,ph);g.fillStyle='#222';g.fillRect(0,0,pw,ph);g.save();g.translate(pw/2,ph/2);g.rotate(st.ang*Math.PI/180);g.translate(-pw/2,-ph/2);g.drawImage(src,0,0,pw,ph);g.restore();
  const x=st.x*sc,y=st.y*sc,w=st.w*sc,h=st.h*sc;g.fillStyle='rgba(0,0,0,.6)';g.beginPath();g.rect(0,0,pw,ph);g.rect(x,y,w,h);g.fill('evenodd');g.strokeStyle='#fff';g.lineWidth=1.5;g.strokeRect(x+.5,y+.5,w,h);
  g.lineWidth=.6;g.strokeStyle='rgba(255,255,255,.55)';g.beginPath();for(let i=1;i<3;i++){g.moveTo(x+w*i/3,y);g.lineTo(x+w*i/3,y+h);g.moveTo(x,y+h*i/3);g.lineTo(x+w,y+h*i/3)}g.stroke();
  g.fillStyle='#fff';g.strokeStyle='#4f8cff';g.lineWidth=2;for(const[hx,hy]of hp(x,y,w,h)){g.beginPath();g.rect(hx-6,hy-6,12,12);g.fill();g.stroke()}
  info.textContent=Math.round(st.w)+' × '+Math.round(st.h)+' px'+(st.ang?'  ·  Drehung '+st.ang.toFixed(1)+'°':'')};
 const hp=(x,y,w,h)=>[[x,y],[x+w/2,y],[x+w,y],[x+w,y+h/2],[x+w,y+h],[x+w/2,y+h],[x,y+h],[x,y+h/2]];
 const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*pw/r.width/sc,y:(e.clientY-r.top)*ph/r.height/sc}};
 cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);const p=pos(e),x=st.x*sc,y=st.y*sc,w=st.w*sc,h=st.h*sc;const r=cv.getBoundingClientRect(),k=r.width/pw;let hit=-1;hp(x,y,w,h).forEach(([hx,hy],i)=>{if(hit<0&&Math.hypot(hx*k-p.x*sc*k,hy*k-p.y*sc*k)<18)hit=i});
  if(hit>=0)st.drag={m:'h',i:hit,r:{x:st.x,y:st.y,w:st.w,h:st.h}};else if(p.x>=st.x&&p.x<=st.x+st.w&&p.y>=st.y&&p.y<=st.y+st.h)st.drag={m:'m',dx:p.x-st.x,dy:p.y-st.y};else{st.drag={m:'n',x0:p.x,y0:p.y};st.x=p.x;st.y=p.y;st.w=8;st.h=8}});
 cv.addEventListener('pointermove',e=>{const d=st.drag;if(!d)return;const p=pos(e);p.x=Math.max(0,Math.min(S.w,p.x));p.y=Math.max(0,Math.min(S.h,p.y));const a=arNum();
  if(d.m==='m'){st.x=p.x-d.dx;st.y=p.y-d.dy;clampR()}
  else if(d.m==='n'){let x0=d.x0,y0=d.y0,w=p.x-x0,h=p.y-y0;if(a){h=Math.sign(h||1)*Math.abs(w)/a}let nx=Math.min(x0,x0+w),ny=Math.min(y0,y0+h);st.x=nx;st.y=ny;st.w=Math.abs(w);st.h=Math.abs(h);if(st.x<0||st.y<0||st.x+st.w>S.w||st.y+st.h>S.h){st.w=Math.min(st.w,S.w);st.h=Math.min(st.h,S.h);clampR()}}
  else{const r=d.r,i=d.i;let L=r.x,T=r.y,R=r.x+r.w,B=r.y+r.h;if([0,6,7].includes(i))L=Math.min(p.x,R-8);if([2,3,4].includes(i))R=Math.max(p.x,L+8);if([0,1,2].includes(i))T=Math.min(p.y,B-8);if([4,5,6].includes(i))B=Math.max(p.y,T+8);
   if(a){const corner=[0,2,4,6].includes(i);let w=R-L,h=B-T;if(corner||i===1||i===5){h=w/a;if(i===1||i===5){w=(B-T)*a;h=B-T}}else{w=(B-T)*a;h=B-T}
    if(i===1||i===5||i===3||i===7){const cxp=(L+R)/2,cyp=(T+B)/2;if(i===1||i===5){const hh=B-T;w=hh*a;L=cxp-w/2;R=cxp+w/2}else{const ww=R-L;h=ww/a;T=cyp-h/2;B=cyp+h/2}}else{if([0,6].includes(i))L=R-w;else R=L+w;if([0,2].includes(i))T=B-h;else B=T+h}}
   st.x=L;st.y=T;st.w=R-L;st.h=B-T;if(st.x<0){st.w+=st.x;st.x=0}if(st.y<0){st.h+=st.y;st.y=0}if(st.x+st.w>S.w)st.w=S.w-st.x;if(st.y+st.h>S.h)st.h=S.h-st.y;if(a){const w2=Math.min(st.w,st.h*a);st.w=w2;st.h=w2/a}}
  draw()});
 cv.addEventListener('pointerup',()=>{st.drag=null});cv.addEventListener('pointercancel',()=>{st.drag=null});
 const arSel=H('select',{onchange:e=>{st.ar=+e.target.value;fitAR();draw()}},CROP_AR.map((a,i)=>H('option',{value:i},a[0])));
 const angIn=H('input',{type:'range',min:-45,max:45,step:.1,value:0,style:'flex:1',oninput:e=>{st.ang=+e.target.value;angNum.textContent=st.ang.toFixed(1)+'°';draw()}});const angNum=H('span',{style:'min-width:48px;text-align:right'},'0.0°');
 const inscribe=()=>{const th=st.ang*Math.PI/180;if(!th)return;const a=st.w/st.h,cxp=S.w/2,cyp=S.h/2;const ok=(w,h)=>{for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const dx=sx*w/2+(st.x+st.w/2-cxp),dy=sy*h/2+(st.y+st.h/2-cyp);const rx=dx*Math.cos(-th)-dy*Math.sin(-th),ry=dx*Math.sin(-th)+dy*Math.cos(-th);if(Math.abs(rx)>S.w/2||Math.abs(ry)>S.h/2)return false}return true};let lo=8,hi=Math.min(S.w,S.h*a);for(let i=0;i<30;i++){const m=(lo+hi)/2;ok(m,m/a)?lo=m:hi=m}st.x+=(st.w-lo)/2;st.y+=(st.h-lo/a)/2;st.w=lo;st.h=lo/a;draw()};
 modal('Zuschneiden',[H('div',{style:'display:flex;flex-direction:column;gap:10px;align-items:center;max-width:100%'},cv,info,
  H('div',{class:'fr',style:'width:100%;flex-wrap:wrap;gap:8px'},H('label',{},'Seitenverhältnis'),arSel,H('button',{title:'Hoch/Quer tauschen',onclick:()=>{st.flip=!st.flip;if(arNum()){const w=st.w;st.w=st.h;st.h=w}fitAR();draw()}},'⇄ Hoch/Quer'),H('button',{onclick:()=>{st.x=0;st.y=0;st.w=S.w;st.h=S.h;draw()}},'Alles')),
  H('div',{class:'fr',style:'width:100%;gap:8px'},H('label',{},'Gerade ausrichten'),angIn,angNum,H('button',{title:'Rechteck so groß wie möglich ohne leere Ecken',onclick:inscribe},'Ecken füllen')),
  H('div',{style:'font-size:12px;color:var(--dim);text-align:center'},'Rahmen ziehen oder an den Griffen ändern. Der Bildinhalt aller Ebenen wird zugeschnitten.'))],
  [['Abbrechen'],['Zuschneiden',()=>{const x=Math.round(st.x),y=Math.round(st.y),w=Math.max(1,Math.round(st.w)),h=Math.max(1,Math.round(st.h)),th=st.ang*Math.PI/180;if(w===S.w&&h===S.h&&!th)return;const W=S.w,Hh=S.h;docOp(w,h,(gg,c)=>{gg.translate(-x,-y);gg.translate(W/2,Hh/2);gg.rotate(th);gg.translate(-W/2,-Hh/2);gg.drawImage(c,0,0)});toast('Zugeschnitten auf '+w+' × '+h+' px')},'pri']]);draw()}

/* --- Farbbereich auswählen --- */
function colorRangeDlg(){if(!hasDoc())return;tfCommit();const src=flatten();const maxW=Math.min(560,innerWidth-70),maxH=Math.max(200,innerHeight-430);const sc=Math.min(maxW/S.w,maxH/S.h,1);const pw=Math.max(40,Math.round(S.w*sc)),ph=Math.max(40,Math.round(S.h*sc));
 const small=mk(pw,ph);cx(small).drawImage(src,0,0,pw,ph);const sd=cx(small).getImageData(0,0,pw,ph).data;
 const o={col:hexOf(S.fg),tol:40,soft:20,mode:'new'};const cv=H('canvas',{width:pw,height:ph,style:'width:'+pw+'px;max-width:100%;cursor:crosshair;border-radius:6px;touch-action:none'});const info=H('div',{style:'text-align:center;color:var(--dim);font-size:13px'},'Tippe aufs Bild, um die Farbe aufzunehmen.');
 const calc=(d,n,out)=>{const [r0,g0,b0]=txHexRgb(o.col);let cnt=0;for(let i=0;i<n;i++){const j=i*4,dr=d[j]-r0,dg=d[j+1]-g0,db=d[j+2]-b0,dist=Math.sqrt(dr*dr+dg*dg+db*db)/441.7*100;let a=dist<=o.tol?1:o.soft>0?Math.max(0,1-(dist-o.tol)/o.soft):0;if(d[j+3]<8)a=0;if(out){out[j]=255;out[j+1]=255;out[j+2]=255;out[j+3]=Math.round(a*255)}if(a>.5)cnt++}return cnt};
 const draw=()=>{const g=cx(cv);g.drawImage(small,0,0);const id=g.getImageData(0,0,pw,ph),ov=new Uint8ClampedArray(sd.length);const cnt=calc(sd,pw*ph,ov);const d=id.data;for(let i=0;i<d.length;i+=4){const a=ov[i+3]/255;if(a>0){d[i]=d[i]*(1-.55*a)+255*.55*a;d[i+1]=d[i+1]*(1-.55*a);d[i+2]=d[i+2]*(1-.55*a)+80*.55*a}}g.putImageData(id,0,0);info.textContent=Math.round(cnt/(pw*ph)*100)+' % des Bildes ausgewählt'};
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*pw/r.width),y=Math.floor((e.clientY-r.top)*ph/r.height),j=(y*pw+x)*4;if(j>=0&&j<sd.length){o.col=hexOf([sd[j],sd[j+1],sd[j+2]]);col.value=o.col;draw()}};
 const col=H('input',{type:'color',value:o.col,oninput:e=>{o.col=e.target.value;draw()},style:'width:56px;height:34px;padding:0'});
 modal('Farbbereich auswählen',[H('div',{style:'display:flex;flex-direction:column;gap:10px;align-items:center'},cv,info,H('div',{class:'fr',style:'width:100%'},H('label',{},'Farbe'),col),numRow('Toleranz %',o,'tol',0,100,1,draw),numRow('Weiche Kante %',o,'soft',0,60,1,draw),H('div',{class:'fr',style:'width:100%'},H('label',{},'Auswahl'),tgl([['new','Neu'],['add','Hinzufügen'],['sub','Abziehen']],o,'mode',()=>{})))],
  [['Abbrechen'],['Auswählen',()=>{const full=cx(src).getImageData(0,0,S.w,S.h),m=mk(S.w,S.h),mg=cx(m),out=mg.createImageData(S.w,S.h);const cnt=calc(full.data,S.w*S.h,out.data);mg.putImageData(out,0,0);if(!cnt){toast('Keine Pixel in diesem Farbbereich');return false}pushU(docE());combineSel(g=>g.drawImage(m,0,0),o.mode);toast('Farbbereich ausgewählt')},'pri']]);draw()}

/* --- Filter: Körnung, Vignette --- */
Object.assign(FILTERS,{
 grain:{n:'Körnung / Rauschen hinzufügen',p:[['a','Stärke',0,100,25],['c','Farbrauschen',0,100,0]],f(d,w,h,p){const a=p.a*1.6,c=p.c/100,nz=()=>Math.random()+Math.random()+Math.random()-1.5;for(let i=0;i<d.length;i+=4){const n=nz()*a;d[i]+=n+(nz()*a-n)*c;d[i+1]+=n+(nz()*a-n)*c;d[i+2]+=n+(nz()*a-n)*c}}},
 vign:{n:'Vignette (Randabdunklung)',p:[['a','Stärke (− = aufhellen)',-100,100,45],['r','Größe %',10,100,70],['s','Weichheit %',1,100,60]],f(d,w,h,p){const cxp=w/2,cyp=h/2,R=Math.hypot(cxp,cyp),r0=R*p.r/100*.9,sp=Math.max(1,R*p.s/100),k=p.a/100;for(let y=0;y<h;y++){for(let x=0;x<w;x++){const dist=Math.hypot(x-cxp,y-cyp);let t=(dist-r0)/sp;t=t<0?0:t>1?1:t;t=t*t*(3-2*t);const i=(y*w+x)*4;if(k>=0){const f=1-k*t;d[i]*=f;d[i+1]*=f;d[i+2]*=f}else{const f=-k*t*255;d[i]+=(255-d[i])*(-k*t);d[i+1]+=(255-d[i+1])*(-k*t);d[i+2]+=(255-d[i+2])*(-k*t)}}}}}});
var _fmX=filterMenu;filterMenu=function(){const a=_fmX();a.push({h:'Neu'},['Körnung / Rauschen hinzufügen…',()=>filterDlg('grain')],['Vignette…',()=>filterDlg('vign')]);return a};

/* --- Menüs, Tasten --- */
try{const bi=MENUS['Bild'].findIndex(x=>x&&/Auf Auswahl zuschneiden/.test(x[0]));MENUS['Bild'].splice(bi,0,['Zuschneiden… (Rahmen, Seitenverhältnis, gerade ausrichten)',cropDlg,'C']);
 const ai=MENUS['Auswahl'].findIndex(x=>x&&/Auswahl aus Ebene/.test(x[0]));MENUS['Auswahl'].splice(ai,0,['Farbbereich auswählen…',colorRangeDlg]);buildMenubar()}catch(e){}
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!hasDoc()||$('#modalWrap').classList.contains('show'))return;const k=e.key;
 if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&k.toLowerCase()==='c'){e.preventDefault();cropDlg();return}
 if(S.tool==='move'&&k.startsWith('Arrow')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(!TF.on&&!tfStart())return;const st=e.shiftKey?10:1;if(k==='ArrowLeft')TF.tx-=st;if(k==='ArrowRight')TF.tx+=st;if(k==='ArrowUp')TF.ty-=st;if(k==='ArrowDown')TF.ty+=st;tfApply();renderOpts&&0}});
try{const li=MENUS['Ebene'];MANUAL.push(['Zuschneiden, Farbbereich, Körnung',`<p><b>Zuschneiden</b> (Bild → Zuschneiden oder Taste <b>C</b>): Rahmen aufziehen, an den Griffen ändern, Seitenverhältnis wählen (1:1, 4:3, 16:9 …), Hoch/Quer tauschen und mit dem Regler das Bild <b>gerade ausrichten</b>. „Ecken füllen“ vergrößert den Rahmen so, dass keine leeren Ecken entstehen. Alle Ebenen werden zugeschnitten.</p><p><b>Farbbereich auswählen</b> (Auswahl-Menü): Farbe im Bild antippen, Toleranz und weiche Kante einstellen – alle ähnlichen Farben werden ausgewählt.</p><p><b>Körnung</b> und <b>Vignette</b> findest du im Filter-Menü. Im Verschieben-Werkzeug bewegen die <b>Pfeiltasten</b> die Ebene um 1 px (mit Umschalt 10 px).</p>`])}catch(e){}
try{MANUAL.push(['Drucker auslesen (Tinte, Seitenzähler, Tintenkissen)',`<p>Extras → <b>Epson-Wartung</b> → Verbinden (WLAN oder USB). Danach siehst du den <b>Füllstand des Resttinten-Kissens</b> in Prozent und – über WLAN – die <b>Tintenstände</b> jeder Farbe, den <b>Seitenzähler</b>, Status, Meldung am Display, Seriennummer, MAC-Adresse und die Betriebszeit. „Alle Werte neu lesen“ aktualisiert alles. Über USB gibt es nur die Statusdaten des Druckers; ob dort Tintenstände dabei sind, hängt vom Modell ab.</p>`])}catch(e){}
