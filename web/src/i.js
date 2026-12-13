/* ===================== Druck-Studio: Formate, Profile, Tintenkanäle, Berechnung ===================== */
const FORMATS=[
 ['A0','A0 (841 × 1189 mm)',841,1189,'Papier'],['A1','A1 (594 × 841 mm)',594,841,'Papier'],['A2','A2 (420 × 594 mm)',420,594,'Papier'],['A3','A3 (297 × 420 mm)',297,420,'Papier'],
 ['A4','A4 (210 × 297 mm)',210,297,'Papier'],['A5','A5 (148 × 210 mm)',148,210,'Papier'],['A6','A6 (105 × 148 mm)',105,148,'Papier'],
 ['B4','B4 (250 × 353 mm)',250,353,'Papier'],['B5','B5 (176 × 250 mm)',176,250,'Papier'],['Letter','Letter (216 × 279 mm)',216,279,'Papier'],['Legal','Legal (216 × 356 mm)',216,356,'Papier'],['Tabloid','Tabloid (279 × 432 mm)',279,432,'Papier'],
 ['f9x13','Foto 9 × 13 cm',90,130,'Foto'],['f10x15','Foto 10 × 15 cm',100,150,'Foto'],['f13x18','Foto 13 × 18 cm',130,180,'Foto'],['f15x21','Foto 15 × 21 cm',150,210,'Foto'],['f20x30','Foto 20 × 30 cm',200,300,'Foto'],['f30x45','Foto 30 × 45 cm',300,450,'Foto'],
 ['t10','Logo klein 10 × 10 cm',100,100,'Textil / Werbung'],['t8','Ärmel 8 × 8 cm',80,80,'Textil / Werbung'],['tk','Kinder-Shirt 20 × 22 cm',200,220,'Textil / Werbung'],['tb','T-Shirt Brust 28 × 30 cm',280,300,'Textil / Werbung'],['tbg','T-Shirt Brust groß 30 × 35 cm',300,350,'Textil / Werbung'],
 ['tr','T-Shirt Rücken 30 × 40 cm',300,400,'Textil / Werbung'],['trg','T-Shirt Rücken groß 35 × 45 cm',350,450,'Textil / Werbung'],['bag','Stoffbeutel 28 × 30 cm',280,300,'Textil / Werbung'],['cap','Kappe 12 × 6 cm',120,60,'Textil / Werbung'],
 ['mug','Tasse (Wrap) 20 × 9 cm',200,90,'Textil / Werbung'],['mp','Mousepad 24 × 20 cm',240,200,'Textil / Werbung'],['pil','Kissen 40 × 40 cm',400,400,'Textil / Werbung'],
 ['dA4','DTF-Bogen A4',210,297,'DTF / Sublimation'],['dA3','DTF-Bogen A3',297,420,'DTF / Sublimation'],['dA3p','DTF-Bogen A3+ (329 × 483 mm)',329,483,'DTF / Sublimation'],
 ['r30','Rolle 30 cm Breite (mehrere Nutzen)',300,0,'DTF / Sublimation'],['r42','Rolle 42 cm Breite (mehrere Nutzen)',420,0,'DTF / Sublimation'],['r60','Rolle 60 cm Breite (mehrere Nutzen)',600,0,'DTF / Sublimation']];
const FMT=Object.fromEntries(FORMATS.map(f=>[f[0],f]));
const FGROUPS=['Papier','Foto','Textil / Werbung','DTF / Sublimation'];
const INKS={C:'Cyan','M':'Magenta',Y:'Gelb',K:'Schwarz',LC:'Hell-Cyan',LM:'Hell-Magenta',W:'Weiß','-':'— (leer)'};
const INKCOL={C:'#00b7ee',M:'#ec008c',Y:'#ffd800',K:'#222',LC:'#7fdbf5',LM:'#f58ac9',W:'#fff','-':'#555'};
const SLOTSETS={
 'CMYK + Weiß':['C','M','Y','K','W','W','-','-'],
 'CMYK + 2× Weiß (DTF)':['C','M','Y','K','W','W','-','-'],
 '6 Farben (C M Y K LC LM)':['K','C','M','Y','LC','LM','-','-'],
 '6 Farben + Weiß':['K','C','M','Y','LC','LM','W','W'],
 'Nur Schwarz + Weiß':['K','W','-','-','-','-','-','-']};
const RIPDEF=()=>({name:'Standard',printer:'',silent:false,pdpi:720,color:true,copies:1,
 slots:['C','M','Y','K','W','W','-','-'].map(k=>({ink:k,str:100,gam:100,lim:100})),tac:400,gcr:100,
 corr:{bri:0,con:0,gam:100,sat:0,hue:0,r:0,g:0,b:0,bp:0,wp:0},white:{dens:100,choke:2,spread:0,dx:0,dy:0},sep:false});
function ripLoad(){try{const j=JSON.parse(localStorage.getItem('dtmRip')||'null');if(j&&j.list&&j.cur)return j}catch(e){}return{cur:'Standard',list:{Standard:RIPDEF()}}}
function ripSave(){try{localStorage.setItem('dtmRip',JSON.stringify(RIPDB))}catch(e){}}
var RIPDB=ripLoad();
function ripCur(){if(!RIPDB.list[RIPDB.cur])RIPDB.list[RIPDB.cur]=RIPDEF();const P=RIPDB.list[RIPDB.cur],D=RIPDEF();for(const k in D)if(P[k]==null)P[k]=D[k];P.corr={...D.corr,...P.corr};P.white={...D.white,...P.white};return P}

/* ---- Farbkorrektur (Abgleich) ---- */
function corrIsId(c){return!(c.bri||c.con||c.gam!==100||c.sat||c.hue||c.r||c.g||c.b||c.bp||c.wp)}
function corrApply(cv,c){if(corrIsId(c))return;const lut=[0,1,2].map(ch=>{const t=new Uint8ClampedArray(256),gain=[c.r,c.g,c.b][ch]/200;
  for(let v=0;v<256;v++){let x=(v-c.bp*2.55*0.4)/(255-c.bp*2.55*0.4-c.wp*2.55*0.4);x=Math.min(1,Math.max(0,x));x=Math.pow(x,100/c.gam);x=(x-0.5)*(1+c.con/100)+0.5;x+=c.bri/200;x*=1+gain;t[v]=x*255}return t});
 const sat=1+c.sat/100,ang=c.hue*Math.PI/180,cs=Math.cos(ang),sn=Math.sin(ang);
 const m=[.213+cs*.787-sn*.213,.715-cs*.715-sn*.715,.072-cs*.072+sn*.928,.213-cs*.213+sn*.143,.715+cs*.285+sn*.140,.072-cs*.072-sn*.283,.213-cs*.213-sn*.787,.715-cs*.715+sn*.715,.072+cs*.928+sn*.072];
 const g=cx(cv),w=cv.width,h=cv.height;
 for(let y=0;y<h;y+=256){const hh=Math.min(256,h-y),id=g.getImageData(0,y,w,hh),d=id.data;
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;let r=lut[0][d[i]],gg=lut[1][d[i+1]],b=lut[2][d[i+2]];
   if(c.hue){const r2=m[0]*r+m[1]*gg+m[2]*b,g2=m[3]*r+m[4]*gg+m[5]*b,b2=m[6]*r+m[7]*gg+m[8]*b;r=r2;gg=g2;b=b2}
   if(c.sat){const l=.299*r+.587*gg+.114*b;r=l+(r-l)*sat;gg=l+(gg-l)*sat;b=l+(b-l)*sat}
   d[i]=r;d[i+1]=gg;d[i+2]=b}
  g.putImageData(id,0,y)}}

/* ---- Tintentrennung (CMYK + Hellfarben) mit Stärke, Kurve, Limit je Patrone ---- */
function inkIsId(P){const need=['C','M','Y','K'];for(const k of need){const q=P.slots.find(s=>s.ink===k);if(!q||q.str!==100||q.gam!==100||q.lim!==100)return false}
 if(P.slots.some(s=>s.ink==='LC'||s.ink==='LM'))return false;return P.tac>=400}
function prepInk(P){const S={};for(const k of['C','M','Y','K','LC','LM'])S[k]={on:false,s:1,g:1,l:1,lut:null};
 P.slots.forEach(q=>{const k=q.ink;if(!S[k]||S[k].on)return;const s={on:true,s:q.str/100,g:q.gam/100,l:q.lim/100};const lut=new Float32Array(1025);for(let i=0;i<=1024;i++){const y=Math.pow(i/1024,s.g)*s.s;lut[i]=y>s.l?s.l:y}s.lut=lut;S[k]=s});return S}
function inkCalc(r,g,b,S,gcr,tac,o){r/=255;g/=255;b/=255;const K0=1-Math.max(r,g,b),Kg=K0*gcr,den=1-Kg;let C=0,M=0,Y=0;
 if(den>1e-4){C=(1-r-Kg)/den;M=(1-g-Kg)/den;Y=(1-b-Kg)/den}C=C<0?0:C>1?1:C;M=M<0?0:M>1?1:M;Y=Y<0?0:Y>1?1:Y;
 const f=(x,s)=>s.on?s.lut[(x*1024)|0]:0;let c=0,lc=0,m=0,lm=0,cE,mE;
 if(S.LC.on&&S.C.on){if(C<=0.5){lc=f(C*2,S.LC)}else{lc=f(1,S.LC);c=f((C-0.5)*2,S.C)}cE=0.5*lc+0.5*c}else if(S.C.on){c=f(C,S.C);cE=c}else{lc=f(C,S.LC);cE=lc}
 if(S.LM.on&&S.M.on){if(M<=0.5){lm=f(M*2,S.LM)}else{lm=f(1,S.LM);m=f((M-0.5)*2,S.M)}mE=0.5*lm+0.5*m}else if(S.M.on){m=f(M,S.M);mE=m}else{lm=f(M,S.LM);mE=lm}
 let yE=f(Y,S.Y),kE=f(Kg,S.K);const tot=cE+mE+yE+kE;if(tot>tac){const k=tac/tot;cE*=k;mE*=k;yE*=k;kE*=k;c*=k;lc*=k;m*=k;lm*=k}
 o[0]=c;o[1]=m;o[2]=yE;o[3]=kE;o[4]=lc;o[5]=lm;o[6]=255*(1-cE)*(1-kE);o[7]=255*(1-mE)*(1-kE);o[8]=255*(1-yE)*(1-kE)}
function inkApply(cv,P){if(inkIsId(P))return;const S=prepInk(P),gcr=P.gcr/100,tac=P.tac/100,o=new Float32Array(9),g=cx(cv),w=cv.width,h=cv.height;
 for(let y=0;y<h;y+=256){const hh=Math.min(256,h-y),id=g.getImageData(0,y,w,hh),d=id.data;
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;inkCalc(d[i],d[i+1],d[i+2],S,gcr,tac,o);d[i]=o[6];d[i+1]=o[7];d[i+2]=o[8]}g.putImageData(id,0,y)}}
const INKIDX={C:0,M:1,Y:2,K:3,LC:4,LM:5};
function inkChannel(dPre,P,slotIdx){const q=P.slots[slotIdx],idx=INKIDX[q.ink],S=prepInk(P),gcr=P.gcr/100,tac=P.tac/100,first=P.slots.find(s=>s.ink===q.ink),mult=first&&first.str>0?q.str/first.str:1;
 const w=dPre.width,h=dPre.height,out=mk(w,h),og=cx(out),sg=cx(dPre),o=new Float32Array(9);
 for(let y=0;y<h;y+=256){const hh=Math.min(256,h-y),id=sg.getImageData(0,y,w,hh),d=id.data;
  for(let i=0;i<d.length;i+=4){let v=255;if(d[i+3]){inkCalc(d[i],d[i+1],d[i+2],S,gcr,tac,o);v=255-255*Math.min(1,o[idx]*mult*d[i+3]/255)}d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}og.putImageData(id,0,y)}
 return out}

/* ---- Weiße Unterlage ---- */
function silhouette(c){const w=c.width,h=c.height,s=mk(w,h),g=cx(s);g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,w,h);return s}
function morphMask(sil,amt){if(!amt)return{c:sil,th:128};const w=sil.width,h=sil.height,t=mk(w,h),tg=cx(t);if(!('filter' in tg))return{c:sil,th:128};
 tg.filter=`blur(${Math.max(0.5,Math.abs(amt)/2)}px)`;tg.drawImage(sil,0,0);tg.filter='none';return{c:t,th:amt<0?250:8}}
function whiteMask(c,W,dpi,cut){const w=c.width,h=c.height,sil=silhouette(c),mm=morphMask(sil,W.spread>0?W.spread:-W.choke);
 const out=mk(w,h),og=cx(out);og.fillStyle='#fff';og.fillRect(0,0,w,h);const ink=Math.round(255*(1-W.dens/100));
 const tmp=mk(w,h),tg=cx(tmp);
 for(let y=0;y<h;y+=256){const hh=Math.min(256,h-y),id=cx(mm.c).getImageData(0,y,w,hh),d=id.data;
  for(let i=0;i<d.length;i+=4){const a=d[i+3];let v=255;if(cut||mm.c!==sil){if(a>=mm.th)v=ink}else v=255-(255-ink)*(a/255);d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}tg.putImageData(id,0,y)}
 const dx=Math.round(W.dx/25.4*dpi),dy=Math.round(W.dy/25.4*dpi);og.drawImage(tmp,dx,dy);return out}
function scaleGray(c,mult){if(mult>=0.999)return c;const w=c.width,h=c.height,o=mk(w,h),g=cx(o),sg=cx(c);for(let y=0;y<h;y+=256){const hh=Math.min(256,h-y),id=sg.getImageData(0,y,w,hh),d=id.data;for(let i=0;i<d.length;i+=4){const v=255-(255-d[i])*mult;d[i]=d[i+1]=d[i+2]=v}g.putImageData(id,0,y)}return o}

/* ---- Papier, Platzierung, Seiten ---- */
function paperDims(o){const p=o.paper==='custom'?[o.pwC,o.phC]:(FMT[o.paper]?[FMT[o.paper][2],FMT[o.paper][3]]:[210,297]);const a=Math.min(p[0],p[1]),b=Math.max(p[0],p[1]);return o.ori==='landscape'?[b,a]:[a,b]}
function placement(o,w,h){const[pw,ph]=paperDims(o),m=o.margin,aw=Math.max(10,pw-2*m),ah=Math.max(10,ph-2*m);let W=w,Hh=h,cols=1,rows=1,sx=aw,sy=ah,over=false;
 if(o.layout==='fit'&&(W>aw||Hh>ah)){const s=Math.min(aw/W,ah/Hh);W*=s;Hh*=s}
 let x=m+(o.align==='tl'?0:(aw-W)/2),y=m+(o.align==='c'?(ah-Hh)/2:0);
 if(o.layout==='orig'&&(W>aw||Hh>ah)){over=true;if(W>aw)x=m;if(Hh>ah)y=m}
 if(o.layout!=='poster'){x+=+o.ox||0;y+=+o.oy||0}
 if(o.layout==='poster'){x=m;y=m;sx=Math.max(20,aw-o.overlap);sy=Math.max(20,ah-o.overlap);cols=W<=aw?1:Math.ceil((W-o.overlap)/sx);rows=Hh<=ah?1:Math.ceil((Hh-o.overlap)/sy)}
 return{pw,ph,m,aw,ah,W,Hh,x,y,cols,rows,sx,sy,over}}
function pagesCss(pw,ph){return`@page{size:${pw}mm ${ph}mm;margin:0}.pg{position:relative;width:${pw}mm;height:${ph-0.7}mm;overflow:hidden;page-break-after:always;background:#fff}.pg:last-child{page-break-after:auto}.cl{position:absolute;overflow:hidden}.cl img{position:absolute;display:block;image-rendering:auto;max-width:none}`}
function pagesBody(o,r,src){const P=placement(o,r.Wmm,r.Hmm);let h='';const img=(l,t)=>`<img src="${src}" style="left:${l}mm;top:${t}mm;width:${P.W}mm;height:${P.Hh}mm">`;
 if(o.layout==='poster'){for(let i=0;i<P.rows;i++)for(let j=0;j<P.cols;j++)h+=`<div class="pg"><div class="cl" style="left:${P.m}mm;top:${P.m}mm;width:${P.aw}mm;height:${P.ah}mm">${img(-j*P.sx,-i*P.sy)}</div></div>`}
 else h=`<div class="pg"><div class="cl" style="left:${P.m}mm;top:${P.m}mm;width:${P.aw}mm;height:${P.ah}mm">${img(P.x-P.m,P.y-P.m)}</div></div>`;
 return{html:h,css:pagesCss(P.pw,P.ph),P}}

/* ---- Berechnung ---- */
const MODEDEF={
 norm:{mirror:false,sat:0,bri:0,cut:0,white:false,bgW:false,marks:false,rip:false},
 sub:{mirror:true,sat:15,bri:6,cut:0,white:false,bgW:true,marks:true,rip:true},
 dtf:{mirror:true,sat:0,bri:0,cut:35,white:true,bgW:false,marks:false,rip:true,stack:'cw',pass:'two'}};
const MODEHELP={
 norm:'Normaler Ausdruck: Das Bild wird in hoher Auflösung auf die gewünschte Größe gerechnet und exakt in dieser Größe gedruckt.',
 sub:'Sublimation: gespiegelt, weißer Grund, Farben leicht angehoben (Sublimationstinte wirkt blasser). Schnittmarken helfen beim Zuschneiden.',
 dtf:'DTF (Direct-to-Film): gespiegelt, harte Ränder und eine Weiß-Maske für die weiße Unterlage (schwarz = Weißtinte). Tintenkanäle, Stärke und Farbabgleich stellst du unter „Tinten & Farbe“ ein.'};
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
function mirrorC(c){const n=mk(c.width,c.height),g=cx(n);g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return n}
function composeSheet(d,lay,fill,marks){
 if(lay.n>1){const c=mk(lay.W,lay.H),g=cx(c);if(fill){g.fillStyle=fill;g.fillRect(0,0,lay.W,lay.H)}const rowW=lay.cols*lay.tw+(lay.cols-1)*lay.gp,x0=Math.round((lay.W-rowW)/2);let i=0;
  for(let r=0;r<lay.rows;r++)for(let q=0;q<lay.cols&&i<lay.n;q++,i++)g.drawImage(d,x0+q*(lay.tw+lay.gp),r*(lay.th+lay.gp));return c}
 if(lay.m>0&&marks){const c=mk(lay.W,lay.H),g=cx(c);g.fillStyle='#fff';g.fillRect(0,0,lay.W,lay.H);g.drawImage(d,lay.m,lay.m);
  const len=Math.round(5/25.4*lay.dpi),gm=Math.round(1.5/25.4*lay.dpi),lw=Math.max(1,Math.round(0.25/25.4*lay.dpi)),m=lay.m;g.fillStyle='#000';
  for(const[a,b]of[[m,m],[m+lay.tw,m],[m,m+lay.th],[m+lay.tw,m+lay.th]]){const sx=a===m?-1:1,sy=b===m?-1:1;g.fillRect(sx<0?a-gm-len:a+gm,b-Math.floor(lw/2),len,lw);g.fillRect(a-Math.floor(lw/2),sy<0?b-gm-len:b+gm,lw,len)}return c}
 return d}
async function produce(o,prev){
 const P=ripCur(),L=prev?null:prodFit(o);let src=flatten(o.bgW?'#fff':null);let pixk=0;let lay=L,fullTw=L?L.tw:0;
 if(prev){const base=prodLayout({...o,n:1,marks:false,sheet:0},o.dpi);fullTw=base.tw;const s=Math.min(1,440/Math.max(base.tw,base.th));lay={tw:Math.max(2,Math.round(base.tw*s)),th:Math.max(2,Math.round(base.th*s)),n:1,cols:1,rows:1,m:0,gp:0,dpi:Math.max(20,Math.round(o.dpi*s))};lay.W=lay.tw;lay.H=lay.th}
 if(o.pix&&fullTw>src.width*1.2){const k=detectBlock(src);if(k>1){src=deblock(src,k);pixk=k}}
 let d=scaleSmooth(src,lay.tw,lay.th);
 if(o.sharp>0&&lay.tw*lay.th<=40e6){const g=cx(d),id=g.getImageData(0,0,d.width,d.height);FILTERS.sharp.f(id.data,d.width,d.height,{a:o.sharp,r:Math.max(1,Math.round(lay.tw/Math.max(600,src.width)))});g.putImageData(id,0,0)}
 postPx(d,o);
 let dPre=null;
 if(o.rip){if(P.icc&&P.icc.name){try{const dP=await iccGet(P.icc.name);const key=P.icc.name+'|'+P.icc.intent;if(!produce._x||produce._k!==key){produce._x=iccBuild({src:null,dst:dP,intent:+P.icc.intent||0,proof:false});produce._k=key}iccApplyCanvas(d,produce._x)}catch(e){if(!prev)toast('ICC-Profil: '+e.message,4000)}}corrApply(d,P.corr);if(P.sep&&!prev&&!inkIsId(P))dPre=cloneC(d);else if(P.sep&&!prev)dPre=cloneC(d);inkApply(d,P);if(prev&&P.icc&&P.icc.name&&P.icc.soft){try{const dP=await iccGet(P.icc.name);if(dP&&dP.cs==='RGB'){const key=P.icc.name+'|'+(P.icc.intent||0);if(!produce._xs||produce._ks!==key){produce._xs=iccBuild({src:dP,dst:null,intent:+P.icc.intent||0,proof:false});produce._ks=key}iccApplyCanvas(d,produce._xs)}}catch(e){}}}
 let wm=null;if(o.white&&o.mode==='dtf')wm=whiteMask(d,P.white,lay.dpi,o.cut>0);
 let c=composeSheet(d,lay,o.bgW?'#fff':null,o.marks),white=wm?composeSheet(wm,lay,'#fff',false):null;
 let channels=null;
 if(!prev&&o.rip&&P.sep){channels=[];P.slots.forEach((q,i)=>{if(q.ink==='-')return;const label='Patrone'+(i+1)+'_'+INKS[q.ink].replace(/[^A-Za-zäöüÄÖÜß]/g,'');
  channels.push({label,ink:q.ink,make:()=>{let g;if(q.ink==='W'){if(!wm)return null;g=scaleGray(wm,q.str/100)}else g=inkChannel(dPre||d,P,i);let cc=composeSheet(g,lay,'#fff',false);if(o.mirror)cc=mirrorC(cc);return cc}})})}
 if(o.mirror){c=mirrorC(c);if(white)white=mirrorC(white)}
 return{c,white,channels,dpi:lay.dpi,pixk,wmm:lay.tw/lay.dpi*25.4,hmm:lay.th/lay.dpi*25.4,Wmm:c.width/lay.dpi*25.4,Hmm:c.height/lay.dpi*25.4}}
function passList(o,r){/* Reihenfolge der Druckdurchgänge */
 if(o.mode==='dtf'&&r.white&&o.pass!=='one'){const col={label:'Farbe',c:r.c},wh={label:'Weiß',c:r.white};return o.stack==='wc'?[wh,col]:[col,wh]}
 return[{label:'Farbe',c:r.c}]}
function askNext(title,text,btn){return new Promise(res=>{modal(title,[H('div',{style:'line-height:1.5'},text)],[['Abbrechen',()=>res(false)],[btn,()=>res(true),'pri']])})}
async function prodSave(o){await busy('Druckdatei wird berechnet…',async()=>{const r=await produce(o);const mode={norm:'Druck',sub:'Sublimation',dtf:'DTF'}[o.mode];
  const nm=safeName(S.name)+'_'+mode+'_'+Math.round(r.Wmm/10)+'x'+Math.round(r.Hmm/10)+'cm_'+r.dpi+'dpi'+(o.mirror?'_gespiegelt':'');
  const ps=passList(o,r);
  if(ps.length>1){for(let i=0;i<ps.length;i++){if(i)await sleep(500);download(await pngDpi(await canvasBlob(ps[i].c,'image/png'),r.dpi),nm+'_Durchgang'+(i+1)+'_'+ps[i].label.toUpperCase().replace('ß','SS')+'.png')}}
  else{download(await pngDpi(await canvasBlob(r.c,'image/png'),r.dpi),nm+'.png');
   if(r.white){await sleep(500);download(await pngDpi(await canvasBlob(r.white,'image/png'),r.dpi),nm+'_WEISS-Maske.png')}}
  if(r.channels)for(const ch of r.channels){const cc=ch.make();if(!cc)continue;await sleep(500);download(await pngDpi(await canvasBlob(cc,'image/png'),r.dpi),nm+'_'+ch.label+'.png')}})}
async function prodPrint(o){let job=null;const P=ripCur();
 await busy('Druck wird vorbereitet…',async()=>{const r=await produce(o);const ps=passList(o,r);const bl=[];for(const p of ps)bl.push(await canvasBlob(p.c,'image/png'));job={r,ps,bl}});if(!job)return;const{r,ps,bl}=job;
 for(let i=0;i<ps.length;i++){
  if(i>0){const ok=await askNext('Durchgang '+(i+1)+' von '+ps.length+': '+ps[i].label,'Durchgang '+i+' ('+ps[i-1].label+') ist fertig gedruckt.\n\nFilm wieder genau gleich einlegen (nicht drehen), Tinte kurz antrocknen lassen und im Druckertreiber nur '+(ps[i].label==='Weiß'?'die Weiß-Patrone/den Weiß-Kanal':'die Farb-Patronen')+' aktivieren. Dann weiter.','Durchgang '+(i+1)+' drucken');if(!ok)return}
  const b=bl[i];
  if(window.dtmDesktop&&window.dtmDesktop.printImage){const bytes=await b.arrayBuffer();const pg=pagesBody(o,r,'__IMG__');
   const res=await window.dtmDesktop.printImage({bytes,html:pg.html,css:pg.css,pw:pg.P.pw,ph:pg.P.ph,deviceName:P.printer||'',silent:!!(P.silent&&P.printer),copies:P.copies||1,dpi:P.pdpi||600,color:P.color!==false});
   if(res&&res.ok)toast('Durchgang '+(i+1)+' ('+ps[i].label+') an den Drucker gesendet',2500);else{toast('Druck fehlgeschlagen: '+((res&&res.error)||'unbekannt'),4000);return}continue}
  const u=URL.createObjectURL(b),pa=$('#printArea'),pg=pagesBody(o,r,u);pa.innerHTML=pg.html;pa.style.padding='0';$('#pageStyle').textContent=pg.css;
  await sleep(300);const im=pa.querySelector('img');if(im&&!im.complete)await new Promise(res=>{im.onload=res;setTimeout(res,2500)});
  try{window.print()}catch(e){toast('Drucken wird hier nicht unterstützt – speichere die PNG-Datei und drucke sie im RIP/Druckprogramm');return}
  setTimeout(()=>URL.revokeObjectURL(u),120000)}}

/* ---- Testchart zum Farbabgleich ---- */
function makeTestChart(){const W=2400,Hh=1700;newDoc(W,Hh,300,'#ffffff','Testchart');const l=AL(),g=l.x;g.clearRect(0,0,W,Hh);
 const T=(t,x,y,s=26,col='#222')=>{g.fillStyle=col;g.font=`${s}px sans-serif`;g.fillText(t,x,y)};
 const patch=(x,y,w,h,col,lab)=>{g.fillStyle=col;g.fillRect(x,y,w,h);if(lab)T(lab,x+4,y+h+26,22)};
 T('DTM Testchart – Farbabgleich & Weiß-Versatz',40,56,40);
 const prim=[['#ff0000','R'],['#00ff00','G'],['#0000ff','B'],['#00ffff','C'],['#ff00ff','M'],['#ffff00','Y'],['#000000','K'],['#ffffff','Weiß'],['#808080','50%'],['#c68642','Haut1'],['#f1c27d','Haut2'],['#8d5524','Haut3']];
 prim.forEach((p,i)=>patch(40+i*195,100,170,150,p[0],p[1]));
 T('Graukeil 0–100 %',40,320,26);for(let i=0;i<=10;i++){const v=Math.round(255*(1-i/10));patch(40+i*210,340,190,110,`rgb(${v},${v},${v})`,i*10+'%')}
 const ramps=[['Cyan',t=>`rgb(${255*(1-t)|0},${255-t*18|0},${255-t*17|0})`],['Magenta',t=>`rgb(${255-t*19|0},${255*(1-t)|0},${255-t*115|0})`],['Gelb',t=>`rgb(255,255,${255*(1-t)|0})`],['Schwarz',t=>{const v=255*(1-t)|0;return`rgb(${v},${v},${v})`}]];
 ramps.forEach((rp,j)=>{T(rp[0]+' 0–100 %',40,520+j*190,24);for(let i=0;i<=10;i++)patch(40+i*210,535+j*190,190,100,rp[1](i/10),i*10+'%')});
 T('Farbverläufe',40,1310,26);const grd=(x,y,w,h,stops)=>{const gr=g.createLinearGradient(x,0,x+w,0);stops.forEach((s,i)=>gr.addColorStop(i/(stops.length-1),s));g.fillStyle=gr;g.fillRect(x,y,w,h)};
 grd(40,1325,1100,70,['#000','#f00']);grd(40,1405,1100,70,['#000','#0f0']);grd(40,1485,1100,70,['#000','#00f']);grd(1180,1325,1180,95,['#f00','#ff0','#0f0','#0ff','#00f','#f0f','#f00']);grd(1180,1435,1180,95,['#fff','#000']);
 T('Weiß-Versatz: Rahmen dünn, Farbe über Weiß – Lücken zeigen Versatz',1180,1570,22);
 for(let i=0;i<4;i++){g.strokeStyle=['#e00','#0a0','#00e','#000'][i];g.lineWidth=3;g.strokeRect(1190+i*210,1595+i*0,170,70)}
 for(const[x,y]of[[8,8],[W-48,8],[8,Hh-48],[W-48,Hh-48]]){g.fillStyle='#000';g.fillRect(x,y+18,40,4);g.fillRect(x+18,y,4,40)}
 afterChange(true);fitView();toast('Testchart erzeugt – jetzt über Datei → Drucken ausgeben und mit dem Bildschirm vergleichen',4500)}
