/* ===================== Intelligentes Löschen (Inpainting) ===================== */
function inpaintData(img,W,H,unk){/* img Float32Array W*H*4, unk Uint8Array(1=fehlt). füllt unk-Pixel */
 const lv=[];{let cw=W,ch=H,ci=img,cu=unk;lv.push({W:cw,H:ch,img:ci,unk:cu});
  while(lv.length<5&&Math.min(cw,ch)>=80){const nw=cw>>1,nh=ch>>1,ni=new Float32Array(nw*nh*4),nu=new Uint8Array(nw*nh);
   for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){let n=0,s=[0,0,0,0],un=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const k=(2*y+dy)*cw+2*x+dx;if(cu[k]){un=1;continue}n++;for(let c=0;c<4;c++)s[c]+=ci[k*4+c]}
    const k2=y*nw+x;if(un&&n===0||un){nu[k2]=1}if(n)for(let c=0;c<4;c++)ni[k2*4+c]=s[c]/n}
   /* Löcher, die komplett verschwinden würden, bleiben erhalten (any-unknown) */
   cw=nw;ch=nh;ci=ni;cu=nu;lv.push({W:cw,H:ch,img:ci,unk:cu})}}
 const onion=(L)=>{const{W,H,img,unk}=L;const u=Uint8Array.from(unk);let left=0;for(let i=0;i<u.length;i++)if(u[i])left++;let guard=0;
  while(left>0&&guard++<W+H){const fill=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x;if(!u[k])continue;let n=0,s=[0,0,0,0];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const q=yy*W+xx;if(u[q])continue;n++;for(let c=0;c<4;c++)s[c]+=img[q*4+c]}if(n)fill.push([k,s.map(v=>v/n)])}
   if(!fill.length)break;for(const[k,v]of fill){for(let c=0;c<4;c++)img[k*4+c]=v[c];u[k]=0;left--}}};
 const R=3,P=2*R+1;
 const refine=(L,iters)=>{const{W,H,img,unk}=L;const N=W*H;
  const bad=new Int32Array(N+W+1);/* Anzahl unbekannter Pixel im Patch (Integralbild) */const ii=new Int32Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=unk[y*W+x];ii[(y+1)*(W+1)+x+1]=ii[y*(W+1)+x+1]+row}}
  const okS=new Uint8Array(N),vs=[];for(let y=R;y<H-R;y++)for(let x=R;x<W-R;x++){const a=ii[(y+R+1)*(W+1)+x+R+1]-ii[(y-R)*(W+1)+x+R+1]-ii[(y+R+1)*(W+1)+x-R]+ii[(y-R)*(W+1)+x-R];if(a===0){okS[y*W+x]=1;vs.push(y*W+x)}}
  if(!vs.length)return;const tl=[];for(let i=0;i<N;i++)if(unk[i])tl.push(i);if(!tl.length)return;
  const nnf=new Int32Array(N).fill(-1),bd=new Float32Array(N);let seed=99;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
  const cl=(v,a,b)=>v<a?a:v>b?b:v;
  const dist=(p,q,lim)=>{const px=p%W,py=(p/W)|0,qx=q%W,qy=(q/W)|0;let s=0;for(let dy=-R;dy<=R;dy++){const py2=cl(py+dy,0,H-1)*W,qy2=(qy+dy)*W;for(let dx=-R;dx<=R;dx++){const a=(py2+cl(px+dx,0,W-1))*4,b=(qy2+qx+dx)*4;const d0=img[a]-img[b],d1=img[a+1]-img[b+1],d2=img[a+2]-img[b+2],d3=(img[a+3]-img[b+3])*.5;s+=d0*d0+d1*d1+d2*d2+d3*d3}if(s>=lim)return s}return s};
  for(const t of tl){nnf[t]=vs[(rnd()*vs.length)|0]}
  for(let it=0;it<iters;it++){for(const t of tl)bd[t]=dist(t,nnf[t],1e18);
   for(let pass=0;pass<2;pass++){const fw=(pass===0)===((it&1)===0),dir=fw?1:-1;
    for(let n=0;n<tl.length;n++){const t=tl[fw?n:tl.length-1-n],x=t%W,y=(t/W)|0;let best=nnf[t],b=bd[t];
     const tryQ=q=>{if(q<0||q>=N||!okS[q])return;const d=dist(t,q,b);if(d<b){b=d;best=q}};
     const xn=x-dir;if(xn>=0&&xn<W){const nq=nnf[y*W+xn];if(nq>=0)tryQ(nq+dir)}
     const yn=y-dir;if(yn>=0&&yn<H){const nq=nnf[yn*W+x];if(nq>=0)tryQ(nq+dir*W)}
     let rad=Math.max(W,H)>>1;const bx=best%W,by=(best/W)|0;while(rad>=1){const qx=cl(Math.round(bx+(rnd()*2-1)*rad),R,W-R-1),qy=cl(Math.round(by+(rnd()*2-1)*rad),R,H-R-1);tryQ(qy*W+qx);rad>>=1}
     nnf[t]=best;bd[t]=b}}
   /* Abstimmung */
   const acc=new Float32Array(N*4),wt=new Float32Array(N);
   for(const t of tl){const q=nnf[t],tx=t%W,ty=(t/W)|0,qx=q%W,qy=(q/W)|0,wgt=Math.exp(-bd[t]/(P*P*3*900));for(let dy=-R;dy<=R;dy++){const y2=ty+dy;if(y2<0||y2>=H)continue;for(let dx=-R;dx<=R;dx++){const x2=tx+dx;if(x2<0||x2>=W)continue;const u=y2*W+x2;if(!unk[u])continue;const s=((qy+dy)*W+qx+dx)*4;wt[u]+=wgt;for(let c=0;c<4;c++)acc[u*4+c]+=img[s+c]*wgt}}}
   for(const t of tl){if(wt[t]>0)for(let c=0;c<4;c++)img[t*4+c]=acc[t*4+c]/wt[t]}}};
 /* grob → fein */
 const top=lv.length-1;onion(lv[top]);refine(lv[top],6);
 for(let l=top-1;l>=0;l--){const F=lv[l],C=lv[l+1];for(let y=0;y<F.H;y++)for(let x=0;x<F.W;x++){const k=y*F.W+x;if(!F.unk[k])continue;const cxx=Math.min(C.W-1,x>>1),cyy=Math.min(C.H-1,y>>1),q=(cyy*C.W+cxx)*4;for(let c=0;c<4;c++)F.img[k*4+c]=C.img[q+c]}
  onion({...F,unk:F.unk});/* Pixel, die im groben Bild unbekannt blieben, sind schon gefüllt */refine(F,l===0?3:4)}}
function eraseMaskOn(l,mask,opts){opts=opts||{};tfCommit();const md=cx(mask).getImageData(0,0,S.w,S.h).data;let x0=S.w,y0=S.h,x1=0,y1=0;
 for(let y=0;y<S.h;y++)for(let x=0;x<S.w;x++)if(md[(y*S.w+x)*4+3]>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<x0)return false;x1++;y1++;const bw=x1-x0,bh=y1-y0,mg=Math.max(40,Math.round(Math.max(bw,bh)*.7));
 const rx=Math.max(0,x0-mg),ry=Math.max(0,y0-mg),rx1=Math.min(S.w,x1+mg),ry1=Math.min(S.h,y1+mg),rw=rx1-rx,rh=ry1-ry;
 const sc=Math.min(1,440/Math.max(rw,rh)),ww=Math.max(16,Math.round(rw*sc)),wh=Math.max(16,Math.round(rh*sc));
 const wc=mk(ww,wh),wg=cx(wc);wg.imageSmoothingQuality='high';wg.drawImage(l.c,rx,ry,rw,rh,0,0,ww,wh);const id=wg.getImageData(0,0,ww,wh);
 const mc=mk(ww,wh),mg2=cx(mc);mg2.drawImage(mask,rx,ry,rw,rh,0,0,ww,wh);const mdd=mg2.getImageData(0,0,ww,wh).data;
 const unk=new Uint8Array(ww*wh);for(let i=0;i<unk.length;i++)if(mdd[i*4+3]>20)unk[i]=1;
 const grow=Math.max(1,Math.round(2*Math.max(sc,.6)));for(let g=0;g<grow;g++){const u2=Uint8Array.from(unk);for(let y=1;y<wh-1;y++)for(let x=1;x<ww-1;x++){const k=y*ww+x;if(!unk[k]&&(unk[k-1]||unk[k+1]||unk[k-ww]||unk[k+ww]))u2[k]=1}unk.set(u2)}
 const img=new Float32Array(ww*wh*4);for(let i=0;i<img.length;i++)img[i]=id.data[i];
 inpaintData(img,ww,wh,unk);
 const out=wg.createImageData(ww,wh);for(let i=0;i<out.data.length;i++)out.data[i]=img[i];
 /* Nur gefüllte Pixel zurückschreiben; Ergebnis hochskalieren und weich einblenden */
 const fc=mk(ww,wh);cx(fc).putImageData(out,0,0);const um=mk(ww,wh),ug=cx(um),ud=ug.createImageData(ww,wh);for(let i=0;i<unk.length;i++){ud.data[i*4]=255;ud.data[i*4+1]=255;ud.data[i*4+2]=255;ud.data[i*4+3]=unk[i]?255:0}ug.putImageData(ud,0,0);
 const fr=mk(rw,rh),fg=cx(fr);fg.imageSmoothingQuality='high';fg.drawImage(fc,0,0,rw,rh);
 const fm=mk(rw,rh),fmg=cx(fm);fmg.imageSmoothingQuality='high';try{fmg.filter='blur('+Math.max(.8,1.2/sc)+'px)'}catch(e){}fmg.drawImage(um,0,0,rw,rh);
 /* Auswahl der Ebene beachten: Maske des Benutzers (nicht die vergrößerte) begrenzt die Wirkung */
 const lim=mk(rw,rh),lg=cx(lim);try{lg.filter='blur('+Math.max(1,1.5/sc)+'px)'}catch(e){}lg.drawImage(mask,rx,ry,rw,rh,0,0,rw,rh);lg.filter='none';
 fg.globalCompositeOperation='destination-in';fg.drawImage(fm,0,0);
 pushU([pxE(l.c,{x0:rx,y0:ry,x1:rx1,y1:ry1})]);
 /* Pixel in der (leicht vergrößerten) Maske ersetzen, nicht nur überblenden */
 l.x.save();l.x.globalCompositeOperation='source-over';l.x.drawImage(fr,rx,ry);l.x.restore();
 afterStroke();return true}
function smartEraseSel(){if(!hasDoc())return;if(!S.sel){toast('Erst das Objekt mit Lasso oder Zauberstab auswählen – oder das Werkzeug „Intelligenter Radierer“ nutzen',4200);return}
 busy('Objekt wird entfernt …',async()=>{const ok=eraseMaskOn(AL(),S.sel.m);if(ok)toast('Entfernt – Lücke aus der Umgebung gefüllt')})}
/* Werkzeug: Intelligenter Radierer (übermalen) */
IC.heal='<path d="M4.5 15.5l7-7 5 5-6.5 6.5H8.5z"/><path d="M13 6l2-3 2 3 3 2-3 2-2 3-2-3-3-2z" opacity=".0"/><circle cx="18.5" cy="5.5" r="2.2"/><path d="M18.5 1.5v1.5M18.5 8v1.5M14.5 5.5H16M21 5.5h1.5"/>';
TNAME.heal='Intelligenter Radierer';TO.heal={size:48};
(()=>{const i=TOOLS.findIndex(t=>t[0]==='mag');TOOLS.splice(i+1,0,['heal','Intelligenter Radierer – Objekt übermalen, Lücke füllt sich automatisch']);try{buildTools()}catch(e){}})();
var _opts0=renderOpts;renderOpts=function(){_opts0();if(S.tool==='heal'){const b=$('#opts');b.innerHTML='';b.append(H('span',{class:'tname'},TNAME.heal),stepper('Größe',TO.heal,'size',4,300,2),H('span',{style:'color:var(--dim);font-size:12px;margin-left:8px'},'Über das störende Objekt malen, loslassen – fertig.'))}};
var _td=toolDown,_tm=toolMove,_tu=toolUp,_HD=null;
toolDown=function(p,e){if(S.tool!=='heal')return _td(p,e);const l=AL();if(!l||!l.vis){act.kind='none';return}tfCommit();_HD={pts:[{x:p.x,y:p.y}]};act.kind='heal';strokeOn=true;composeInit();healDraw()};
function healDraw(){const g=SC.x;g.clearRect(0,0,S.w,S.h);g.lineCap='round';g.lineJoin='round';g.strokeStyle='rgba(255,50,70,.75)';g.fillStyle='rgba(255,50,70,.75)';g.lineWidth=TO.heal.size;g.beginPath();_HD.pts.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));if(_HD.pts.length===1){g.arc(_HD.pts[0].x,_HD.pts[0].y,TO.heal.size/2,0,7);g.fill()}else g.stroke();interact();dirtyComp(0,0,S.w,S.h)}
toolMove=function(p,e){if(act&&act.kind==='heal'){const l=_HD.pts[_HD.pts.length-1];if(Math.hypot(p.x-l.x,p.y-l.y)>TO.heal.size/8){_HD.pts.push({x:p.x,y:p.y});healDraw()}return}return _tm(p,e)};
toolUp=function(p,e){if(act&&act.kind==='heal'){const mc=mk(S.w,S.h);cx(mc).drawImage(SC.x.canvas,0,0);strokeOn=false;SC.x.clearRect(0,0,S.w,S.h);_HD=null;dirty();const l=AL();
  busy('Objekt wird entfernt …',async()=>{
   if(S.sel){const g=cx(mc);g.globalCompositeOperation='destination-in';g.drawImage(S.sel.m,0,0)}
   await eraseMaskOn(l,mc)});return}return _tu(p,e)};
var _ea=endAct;endAct=function(){if(act&&act.kind==='heal'){act=null;return}_ea()};
try{MENUS['Bearbeiten'].push('-',['Intelligentes Löschen (Auswahl füllen)',()=>smartEraseSel()])}catch(e){}
try{KEYS.j='heal'}catch(e){}
/* ===================== Pro-Korrekturen: Kurven, Tonwerte, Farbbereiche ===================== */
function lutCurve(pts){pts=pts.slice().sort((a,b)=>a[0]-b[0]);const n=pts.length,x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),dx=[],m=[],lut=new Uint8ClampedArray(256);
 for(let i=0;i<n-1;i++){dx[i]=x[i+1]-x[i]||1e-6;m[i]=(y[i+1]-y[i])/dx[i]}const t=[m[0]];for(let i=1;i<n-1;i++)t[i]=m[i-1]*m[i]<=0?0:(m[i-1]+m[i])/2;t[n-1]=m[n-2];
 for(let i=0;i<n-1;i++){if(m[i]===0){t[i]=0;t[i+1]=0}else{const a=t[i]/m[i],b=t[i+1]/m[i],s=a*a+b*b;if(s>9){const k=3/Math.sqrt(s);t[i]=k*a*m[i];t[i+1]=k*b*m[i]}}}
 for(let v=0;v<256;v++){if(v<=x[0]){lut[v]=y[0];continue}if(v>=x[n-1]){lut[v]=y[n-1];continue}let i=0;while(i<n-2&&v>x[i+1])i++;const h=dx[i],tt=(v-x[i])/h,t2=tt*tt,t3=t2*tt;lut[v]=(2*t3-3*t2+1)*y[i]+(t3-2*t2+tt)*h*t[i]+(-2*t3+3*t2)*y[i+1]+(t3-t2)*h*t[i+1]}return lut}
Object.assign(FILTERS,{
 curvesp:{n:'Kurven',p:[],f(d,w,h,p){const cv=p.cv||{};const L=[0,1,2,3].map(k=>cv[k]?lutCurve(cv[k]):null);const A=L[0];for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++){let v=d[i+c];if(A)v=A[v];const Lc=L[c+1];if(Lc)v=Lc[v];d[i+c]=v}}},
 levels:{n:'Tonwertkorrektur',p:[],f(d,w,h,p){const mk1=(ib,g,iw,ob,ow)=>{const t=new Uint8ClampedArray(256);for(let v=0;v<256;v++){let x=clamp((v-ib)/Math.max(1,iw-ib),0,1);x=Math.pow(x,1/g);t[v]=ob+(ow-ob)*x}return t};const a=mk1(p.ib,p.g/100,p.iw,p.ob,p.ow);for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++)d[i+c]=a[d[i+c]]}},
 hslc:{n:'Farbbereiche (HSL pro Farbe)',p:[],f(d,w,h,p){const T=p.t||[];const cen=[0,30,60,120,180,240,285,330];for(let i=0;i<d.length;i+=4){const[hh,s,l]=rgb2hsl(d[i],d[i+1],d[i+2]);if(s<.03){continue}const hd=hh*360;let dh=0,ds=0,dl=0,wsum=0;for(let k=0;k<8;k++){let df=Math.abs(hd-cen[k]);if(df>180)df=360-df;const wgt=Math.max(0,1-df/38);if(wgt>0&&T[k]){dh+=T[k][0]*wgt;ds+=T[k][1]*wgt;dl+=T[k][2]*wgt;wsum+=wgt}}if(!wsum)continue;
   const H2=((hh+dh/360/1)%1+1)%1,S2=clamp(s*(1+ds/100),0,1),L2=dl>0?l+(1-l)*dl/100:l*(1+dl/100);const c=hsl2rgb(H2,S2,L2);d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2]}}},
 cbal:{n:'Farbbalance (Tiefen/Mitten/Lichter)',p:[['sr','Tiefen: Cyan ↔ Rot',-100,100,0],['sg','Tiefen: Magenta ↔ Grün',-100,100,0],['sb','Tiefen: Gelb ↔ Blau',-100,100,0],['mr','Mitten: Cyan ↔ Rot',-100,100,0],['mg','Mitten: Magenta ↔ Grün',-100,100,0],['mb','Mitten: Gelb ↔ Blau',-100,100,0],['hr','Lichter: Cyan ↔ Rot',-100,100,0],['hg','Lichter: Magenta ↔ Grün',-100,100,0],['hb','Lichter: Gelb ↔ Blau',-100,100,0]],
  f(d,w,h,p){for(let i=0;i<d.length;i+=4){const l=L_(d,i)/255,sh=Math.pow(1-l,2),hi=l*l,mi=1-sh-hi>0?1-sh-hi:0;d[i]+=(p.sr*sh+p.mr*mi+p.hr*hi)*.8;d[i+1]+=(p.sg*sh+p.mg*mi+p.hg*hi)*.8;d[i+2]+=(p.sb*sh+p.mb*mi+p.hb*hi)*.8}}}});
function histOf(c){const id=cx(c).getImageData(0,0,c.width,c.height).data,h=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)];for(let i=0;i<id.length;i+=4){if(id[i+3]<8)continue;h[0][id[i]]++;h[1][id[i+1]]++;h[2][id[i+2]]++;h[3][Math.round(L_(id,i))]++}return h}
function drawHist(cv,h,ch,col){const g=cx(cv),W=cv.width,Hh=cv.height;g.clearRect(0,0,W,Hh);let mx=1;const a=h[ch];for(let i=1;i<255;i++)mx=Math.max(mx,a[i]);g.fillStyle=col;for(let i=0;i<256;i++){const bh=Math.min(1,a[i]/mx)*Hh;g.fillRect(i*W/256,Hh-bh,Math.ceil(W/256)+.5,bh)}}
function proDlg(k,o,top,sliders,reset){const F=FILTERS[k],l=AL();if(!l)return;const{c:src,s}=previewSrc();const pv=mk(src.width,src.height);const box=H('div',{class:'prev',style:'height:min(34vh,300px)'},pv);let t=null,orig=false;
 const draw=()=>{const g=cx(pv);g.clearRect(0,0,pv.width,pv.height);if(orig){g.drawImage(src,0,0);return}const id=cx(src).getImageData(0,0,src.width,src.height);runFilter(k,id,{...o});g.putImageData(id,0,0)};
 const sched=()=>{clearTimeout(t);t=setTimeout(draw,50)};
 const cmp=H('button',{onpointerdown:()=>{orig=true;draw()},onpointerup:()=>{orig=false;draw()},onpointerleave:()=>{if(orig){orig=false;draw()}}},'Vorher (gedrückt halten)');
 modal(F.n,[box,...top(sched,src),...sliders(sched),H('div',{class:'fr'},cmp,S.sel?H('span',{style:'color:var(--acc)'},'Wirkt nur in der Auswahl'):'')],[['Abbrechen'],['Zurücksetzen',()=>{reset();closeModal();setTimeout(()=>{window['_re_'+k]()},20);return false}],['Anwenden',()=>busy('Wird angewendet…',()=>applyFilterToLayer(k,{...o})),'pri']]);draw()}
var _lvO=null,_cvO=null,_hsO=null;
function levelsDlg(){if(!hasDoc())return;const o={ib:0,g:100,iw:255,ob:0,ow:255};_lvO=o;let hist=null,ch=0;const hc=mk(256,90);hc.style.cssText='width:100%;height:90px;background:var(--panel2);border-radius:8px';
 window._re_levels=levelsDlg;proDlg('levels',o,(sched,src)=>{hist=histOf(src);const dr=()=>drawHist(hc,hist,ch,['#bbb','#e55','#5c5','#58f'][ch]);dr();const cho={v:0};return[H('div',{class:'fr'},tgl([[0,'Hell'],[1,'Rot'],[2,'Grün'],[3,'Blau']],cho,'v',()=>{ch=cho.v;dr()}),H('span',{style:'color:var(--dim);font-size:12px'},'Verteilung der Töne (Histogramm)')),hc]},sched=>[numRow('Schwarzpunkt',o,'ib',0,250,1,sched),numRow('Mitten (Gamma 100 = neutral)',o,'g',20,300,1,sched),numRow('Weißpunkt',o,'iw',5,255,1,sched),numRow('Ausgabe Schwarz',o,'ob',0,250,1,sched),numRow('Ausgabe Weiß',o,'ow',5,255,1,sched),H('div',{class:'fr'},H('button',{onclick:()=>{const id=cx(AL().c).getImageData(0,0,S.w,S.h).data;const hs=new Uint32Array(256);let n=0;for(let i=0;i<id.length;i+=4){if(id[i+3]<8)continue;hs[Math.round(L_(id,i))]++;n++}let a=0,b=0,c=0;for(;b<254&&(c+=hs[b])<n*.005;b++);c=0;let e=255;for(;e>1&&(c+=hs[e])<n*.005;e--);o.ib=b;o.iw=Math.max(b+5,e);closeModal();levelsDlg();_lvO.ib=b;_lvO.iw=Math.max(b+5,e)}},'Auto-Tonwerte')),H('div',{style:'display:none'})],()=>{})}
function curvesDlg(){if(!hasDoc())return;const o={cv:{}};_cvO=o;let ch=0;const SZ=256,cv=mk(SZ*2,SZ*2);cv.style.cssText='width:min(100%,300px);aspect-ratio:1;background:#202228;border-radius:8px;touch-action:none;align-self:center';
 const pts=k=>o.cv[k]||(o.cv[k]=[[0,0],[255,255]]);let hist=null,sched=null,drag=-1;const cols=['#fff','#f55','#5d5','#69f'];
 const draw=()=>{const g=cx(cv);g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,SZ,SZ);g.strokeStyle='#3a3d46';g.lineWidth=.5;for(let i=1;i<4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,SZ);g.moveTo(0,i*64);g.lineTo(SZ,i*64);g.stroke()}
  if(hist){g.globalAlpha=.35;g.fillStyle=cols[ch];let mx=1;const a=hist[ch===0?3:ch];for(let i=1;i<255;i++)mx=Math.max(mx,a[i]);for(let i=0;i<256;i++)g.fillRect(i,SZ-a[i]/mx*SZ*.9,1,a[i]/mx*SZ*.9);g.globalAlpha=1}
  g.strokeStyle='#666';g.beginPath();g.moveTo(0,SZ);g.lineTo(SZ,0);g.stroke();const P=pts(ch),lut=lutCurve(P);g.strokeStyle=cols[ch];g.lineWidth=1.6;g.beginPath();for(let v=0;v<256;v++){const y=SZ-lut[v];v?g.lineTo(v,y):g.moveTo(v,y)}g.stroke();
  g.fillStyle='#fff';for(const p of P){g.beginPath();g.arc(p[0],SZ-p[1],4.5,0,7);g.fill();g.strokeStyle=cols[ch];g.lineWidth=1.5;g.stroke()}};
 const pos=e=>{const r=cv.getBoundingClientRect();return[clamp(Math.round((e.clientX-r.left)/r.width*256),0,255),clamp(Math.round(255-(e.clientY-r.top)/r.height*256),0,255)]};
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const[x,y]=pos(e),P=pts(ch);let bi=-1,bd=1e9;P.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;bi=i}});
  if(bd<16)drag=bi;else{P.push([x,y]);P.sort((a,b)=>a[0]-b[0]);drag=P.findIndex(p=>p[0]===x&&p[1]===y)}draw();sched&&sched()});
 cv.addEventListener('pointermove',e=>{if(drag<0)return;const P=pts(ch),[x,y]=pos(e);const lo=drag>0?P[drag-1][0]+1:0,hi=drag<P.length-1?P[drag+1][0]-1:255;P[drag]=[(drag===0||drag===P.length-1)?P[drag][0]:clamp(x,lo,hi),y];draw();sched&&sched()});
 cv.addEventListener('pointerup',()=>{drag=-1});
 cv.addEventListener('dblclick',e=>{const[x,y]=pos(e),P=pts(ch);const i=P.findIndex((p,j)=>j>0&&j<P.length-1&&Math.hypot(p[0]-x,p[1]-y)<16);if(i>0){P.splice(i,1);draw();sched&&sched()}});
 window._re_curvesp=curvesDlg;proDlg('curvesp',o,(sc,src)=>{sched=sc;hist=histOf(src);draw();return[H('div',{class:'fr'},tgl([[0,'RGB'],[1,'Rot'],[2,'Grün'],[3,'Blau']],{v:0},'v',()=>{}),H('span',{style:'color:var(--dim);font-size:12px'},'Tippen = Punkt, Ziehen = formen, Doppeltipp = Punkt löschen')),cv]},()=>[],()=>{});
 /* Kanal-Umschalter verdrahten */const tg=document.querySelectorAll('#modal .tg button');tg.forEach((b,i)=>b.addEventListener('click',()=>{ch=i;draw()}))}
/* der Kanalschalter im Tonwert-Dialog wirkt nur auf die Histogramm-Anzeige */
function hslcDlg(){if(!hasDoc())return;const names=['Rot','Orange','Gelb','Grün','Cyan','Blau','Violett','Magenta'],cc=['#e33','#f90','#ee3','#3b3','#3dd','#36f','#93f','#e3b'];const o={t:names.map(()=>[0,0,0])};let cur=0;_hsO=o;
 window._re_hslc=hslcDlg;proDlg('hslc',o,sched=>{const row=H('div',{class:'fr',style:'flex-wrap:wrap'});const sl=H('div');const build=()=>{sl.innerHTML='';const v=o.t[cur];for(const[i,lb,mn,mx]of[[0,'Farbton',-60,60],[1,'Sättigung',-100,100],[2,'Helligkeit',-100,100]]){const q={v:v[i]};sl.append(numRow(lb,q,'v',mn,mx,1,()=>{v[i]=q.v;sched()}))}row.querySelectorAll('button').forEach((b,i)=>b.style.outline=i===cur?'2px solid var(--acc)':'none')};
  names.forEach((n,i)=>row.append(H('button',{style:'background:'+cc[i]+';color:#000;min-width:64px',onclick:()=>{cur=i;build()}},n)));setTimeout(build,0);return[row,sl]},()=>[],()=>{})}
try{const fm=filterMenu;filterMenu=function(){const a=fm();const i=a.findIndex(x=>x&&x.h==='Schwarz-Weiß & Farbe');const add=[['Kurven…',()=>curvesDlg()],['Tonwertkorrektur (Histogramm)…',()=>levelsDlg()],['Farbbereiche (HSL pro Farbe)…',()=>hslcDlg()],['Farbbalance (Tiefen/Mitten/Lichter)…',()=>filterDlg('cbal')]];a.splice(i>0?i:1,0,...add);return a}}catch(e){}
