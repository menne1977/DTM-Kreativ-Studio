/* ===================== Auswahl ===================== */
let selDraft=null;
function setSel(sel){S.sel=sel||null;dirty()}
function maskToSel(m,soft){
 const t=mk(S.w,S.h),g=cx(t);g.drawImage(m,0,0);g.globalCompositeOperation='source-in';g.fillStyle='rgba(79,140,255,0.22)';g.fillRect(0,0,S.w,S.h);
 const bb=alphaBBox(m);if(!bb)return null;return{m,tint:t,bb,soft:!!soft};
}
function alphaBBox(c){const w=c.width,h=c.height,d=cx(c).getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++){let row=y*w*4;for(let x=0;x<w;x++){if(d[row+x*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}}}if(x1<0)return null;return{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}}
function combineSel(drawFn,mode){
 const m=mk(S.w,S.h),g=cx(m);
 if(mode!=='new'&&S.sel){g.drawImage(S.sel.m,0,0)}
 g.fillStyle='#fff';g.globalCompositeOperation=mode==='sub'?'destination-out':'source-over';drawFn(g);
 pushU(docE());setSel(maskToSel(m));if(!S.sel)toast('Auswahl aufgehoben');
}
function drawSelDraft(g,z,ox,oy){const d=selDraft;g.save();g.lineWidth=1.5*DPR;g.setLineDash([6*DPR,5*DPR]);g.strokeStyle='#fff';g.beginPath();
 if(d.type==='lasso'){d.pts.forEach((p,i)=>i?g.lineTo(ox+p.x*z,oy+p.y*z):g.moveTo(ox+p.x*z,oy+p.y*z));g.closePath()}
 else{const x=Math.min(d.x0,d.x1),y=Math.min(d.y0,d.y1),w=Math.abs(d.x1-d.x0),h=Math.abs(d.y1-d.y0);if(d.type==='esel')g.ellipse(ox+(x+w/2)*z,oy+(y+h/2)*z,w/2*z,h/2*z,0,0,7);else g.rect(ox+x*z,oy+y*z,w*z,h*z)}
 g.stroke();g.strokeStyle='#000';g.lineDashOffset=5.5*DPR;g.stroke();g.restore()}
function selAll(){if(!hasDoc())return;combineSel(g=>g.fillRect(0,0,S.w,S.h),'new')}
function selNone(){if(S.sel){pushU(docE());setSel(null)}}
function selInvert(){if(!hasDoc())return;const m=mk(S.w,S.h),g=cx(m);g.fillStyle='#fff';g.fillRect(0,0,S.w,S.h);if(S.sel){g.globalCompositeOperation='destination-out';g.drawImage(S.sel.m,0,0)}pushU(docE());setSel(maskToSel(m,S.sel&&S.sel.soft))}
function selFromAlpha(){const l=AL();if(!l)return;const m=mk(S.w,S.h),g=cx(m);g.drawImage(l.c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,S.w,S.h);pushU(docE());setSel(maskToSel(m,true))}
function selFeather(r){if(!S.sel)return;const id=cx(S.sel.m).getImageData(0,0,S.w,S.h);blurAlpha(id.data,S.w,S.h,r);const m=mk(S.w,S.h);cx(m).putImageData(id,0,0);pushU(docE());setSel(maskToSel(m,true))}
function selGrow(px){if(!S.sel)return;const id=cx(S.sel.m).getImageData(0,0,S.w,S.h);blurAlpha(id.data,S.w,S.h,Math.abs(px));const d=id.data,th=px>0?20:235;for(let i=3;i<d.length;i+=4){const v=d[i]>th?255:0;d[i-3]=d[i-2]=d[i-1]=255;d[i]=v}const m=mk(S.w,S.h);cx(m).putImageData(id,0,0);pushU(docE());setSel(maskToSel(m))}
function blurAlpha(d,w,h,r){r=Math.max(1,Math.round(r));const n=w*h,a=new Uint8ClampedArray(n);for(let i=0;i<n;i++)a[i]=d[i*4+3];const t=new Uint8ClampedArray(n);for(let p=0;p<2;p++){boxBlur1(a,t,w,h,r,true);boxBlur1(t,a,w,h,r,false)}for(let i=0;i<n;i++){d[i*4]=d[i*4+1]=d[i*4+2]=255;d[i*4+3]=a[i]}}
function boxBlur1(s,o,w,h,r,horiz){const div=2*r+1;if(horiz){for(let y=0;y<h;y++){const b=y*w;let sum=0;for(let k=-r;k<=r;k++)sum+=s[b+clamp(k,0,w-1)];for(let x=0;x<w;x++){o[b+x]=sum/div;sum+=s[b+Math.min(x+r+1,w-1)]-s[b+Math.max(x-r,0)]}}}else{for(let x=0;x<w;x++){let sum=0;for(let k=-r;k<=r;k++)sum+=s[clamp(k,0,h-1)*w+x];for(let y=0;y<h;y++){o[y*w+x]=sum/div;sum+=s[Math.min(y+r+1,h-1)*w+x]-s[Math.max(y-r,0)*w+x]}}}}

/* ===================== Werkzeug-Optionen ===================== */
const TO={
 move:{},hand:{},
 rsel:{mode:'new'},esel:{mode:'new'},lasso:{mode:'new'},
 wand:{tol:32,contig:true,mode:'new',all:false},
 brush:{size:24,op:1,hard:0.5,flow:1,smooth:0.35,preset:'round'},
 pencil:{size:3,op:1,smooth:0.15},
 eraser:{size:40,op:1,hard:0.5,smooth:0.25},
 mag:{tol:40,contig:true},
 fill:{tol:32,contig:true,op:1,all:false},
 grad:{type:'linear',mode:'fgbg',op:1},
 shape:{kind:'rect',style:'fill',lw:8,op:1,newLayer:false,prop:false},
 text:{font:'sans-serif',size:90,bold:true,italic:false,align:'left',outline:0,shadow:false},
 drop:{all:true},
 smudge:{size:40,str:0.55,smooth:0.2},
 blur:{size:60,str:0.5,smooth:0.2},
 dodge:{size:70,op:0.35,smooth:0.2},burn:{size:70,op:0.35,smooth:0.2},
 clone:{size:60,op:1,hard:0.5,smooth:0.2,aligned:true}
};
const BRUSHY=new Set(['brush','pencil','eraser','smudge','blur','dodge','burn','clone']);
const PRESETS={
 round:{n:'Rund weich',type:'round',hard:0.35,flow:1,sp:0.1},
 hard:{n:'Rund hart',type:'round',hard:0.95,flow:1,sp:0.08},
 ink:{n:'Tusche / Fineliner',type:'round',hard:1,flow:1,sp:0.04,minS:0.08},
 marker:{n:'Marker',type:'round',hard:0.85,flow:1,sp:0.06,op:0.6},
 air:{n:'Airbrush',type:'round',hard:0,flow:0.07,sp:0.08},
 water:{n:'Aquarell',type:'round',hard:0.05,flow:0.22,sp:0.05,jit:0.1},
 calli:{n:'Kalligrafie',type:'calli',hard:1,flow:1,sp:0.03},
 chalk:{n:'Kreide',type:'chalk',hard:0.9,flow:0.85,sp:0.14,rot:true},
 charcoal:{n:'Kohle',type:'chalk',hard:0.5,flow:0.5,sp:0.08,rot:true},
 spray:{n:'Spraydose',type:'spray',hard:1,flow:1,sp:0.2},
 star:{n:'Sterne / Glitzer',type:'star',hard:1,flow:1,sp:1.2,rot:true,jit:0.5}
};
function preset(){return PRESETS[TO.brush.preset]||PRESETS.round}

/* ===================== Pinsel-Stempel ===================== */
const stampCache=new Map();let noiseC=null;
function getNoise(){if(noiseC)return noiseC;noiseC=mk(256,256);const g=cx(noiseC),id=g.createImageData(256,256);for(let i=0;i<id.data.length;i+=4){const v=Math.random();id.data[i]=id.data[i+1]=id.data[i+2]=255;id.data[i+3]=v>0.45?Math.min(255,(v-0.45)*600):0}g.putImageData(id,0,0);return noiseC}
function stamp(type,size,hard,col){
 const s=Math.max(1,Math.round(size)),hq=Math.round(hard*20)/20,key=type+'|'+s+'|'+hq+'|'+col.join(',');
 let c=stampCache.get(key);if(c)return c;if(stampCache.size>80)stampCache.clear();
 const P=s+2;c=mk(P,P);const g=cx(c),m=P/2,r=s/2,rgb=`${col[0]},${col[1]},${col[2]}`;
 if(type==='calli'){g.fillStyle=`rgb(${rgb})`;g.translate(m,m);g.rotate(-Math.PI/4);g.beginPath();g.ellipse(0,0,r,Math.max(0.6,r*0.2),0,0,7);g.fill()}
 else if(type==='star'){g.fillStyle=`rgb(${rgb})`;g.translate(m,m);g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*0.42:r;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();g.fill()}
 else if(hq>=0.98||s<=2){g.fillStyle=`rgb(${rgb})`;g.beginPath();g.arc(m,m,Math.max(0.5,r),0,7);g.fill()}
 else{const gr=g.createRadialGradient(m,m,0,m,m,r);gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(Math.min(0.97,hq),`rgba(${rgb},1)`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(0,0,P,P)}
 if(type==='chalk'){g.globalCompositeOperation='destination-in';const n=getNoise();g.drawImage(n,Math.random()*200,Math.random()*200,P,P,0,0,P,P)}
 stampCache.set(key,c);return c;
}

/* ===================== Malmotor ===================== */
const STR={last:null,sm:null,rem:0,pen:false,pts:0,t0:0,direct:false,undoE:null,snap:null,angle:0};
const CLONE={src:null,off:null,setting:false};
const TMP={};function tmpC(k,s){let c=TMP[k];if(!c){c=TMP[k]=mk(s,s)}if(c.width!==s||c.height!==s){c.width=s;c.height=s}else{const g=cx(c);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,s,s)}return c}
function curColor(){return S.fg}
function sizeFor(p,base){const o=TO[S.tool];let s=base;if(STR.pen&&CFG.pressSize){const mn=(S.tool==='brush'&&preset().minS)||0.15;s=base*(mn+(1-mn)*p.pr)}return Math.max(0.5,s)}
function alphaFor(p,base){return(STR.pen&&CFG.pressOpacity)?base*(0.1+0.9*p.pr):base}
function strokeBegin(p,isPen){
 tfCommit();const l=AL();if(!l)return false;if(!l.vis){toast('Ebene ist ausgeblendet');return false}
 STR.pen=isPen;STR.last={...p};STR.sm={...p};STR.rem=0;STR.pts=0;STR.t0=Date.now();STR.direct=(S.tool==='smudge'||S.tool==='blur');STR.undoE=null;
 SC.x.setTransform(1,0,0,1,0,0);SC.x.globalAlpha=1;SC.x.globalCompositeOperation='source-over';SC.x.clearRect(0,0,S.w,S.h);
 if(STR.direct){STR.undoE=pxE(l.c)}
 if(S.tool==='clone'){if(!CLONE.src){toast('Erst Quelle setzen (Knopf „Quelle setzen“ und tippen)');return false}STR.snap=cloneC(l.c);if(!CLONE.off||!TO.clone.aligned)CLONE.off={x:CLONE.src.x-p.x,y:CLONE.src.y-p.y}}
 STR.bb=null;strokeOn=!STR.direct;if(strokeOn)composeInit();interact();dirty();dabAt(p);return true;
}
function strokeMove(p){
 const o=TO[S.tool];const k=1-clamp(o.smooth||0,0,0.95)*0.92;
 STR.sm.x+= (p.x-STR.sm.x)*k;STR.sm.y+=(p.y-STR.sm.y)*k;STR.sm.pr+= (p.pr-STR.sm.pr)*0.5;
 seg(STR.last,{...STR.sm});STR.last={...STR.sm};interact();
}
function strokeEnd(p){if(p){seg(STR.last,p)}commitStroke()}
function seg(a,b){
 const o=TO[S.tool];const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<0.01)return;
 STR.angle=Math.atan2(dy,dx);
 const spF=S.tool==='brush'?preset().sp:(S.tool==='pencil'?0.15:(STR.direct?0.18:0.1));
 let t=STR.rem;
 while(t<=d){const k=t/d;const q={x:a.x+dx*k,y:a.y+dy*k,pr:lerp(a.pr,b.pr,k)};dabAt(q);const sz=sizeFor(q,o.size||10);t+=Math.max(0.5,sz*spF*(S.tool==='brush'?1.3:1))}
 STR.rem=t-d;
}
function dabAt(p){dab1(p);if(S.sym){dab1({x:S.w-p.x,y:p.y,pr:p.pr},true)}STR.pts++}
function dab1(p,mir){
 const t=S.tool,o=TO[t],g=SC.x;const sz=sizeFor(p,o.size||10);{const R=sz*0.8+3;STR.bb=uni(STR.bb,p.x-R,p.y-R,p.x+R,p.y+R);if(STR.direct)dirtyDoc(p.x-R,p.y-R,p.x+R,p.y+R);else dirtyComp(p.x-R,p.y-R,p.x+R,p.y+R)}
 if(t==='brush'){const pr=preset();let a=alphaFor(p,o.flow);const col=curColor();
  if(pr.type==='spray'){g.fillStyle=rgbStr(col,1);const n=Math.max(3,sz*0.6|0);g.globalAlpha=clamp(a,0,1);for(let i=0;i<n;i++){const ang=Math.random()*6.283,rr=Math.sqrt(Math.random())*sz/2;g.fillRect(p.x+Math.cos(ang)*rr,p.y+Math.sin(ang)*rr,Math.max(1,sz/40),Math.max(1,sz/40))}g.globalAlpha=1;return}
  const st=stamp(pr.type,sz*(pr.jit?(1-pr.jit/2+Math.random()*pr.jit):1),o.hard,col);
  g.globalAlpha=clamp(a,0,1);
  if(pr.rot){g.save();g.translate(p.x,p.y);g.rotate(Math.random()*6.283);g.drawImage(st,-st.width/2,-st.height/2);g.restore()}else g.drawImage(st,p.x-st.width/2,p.y-st.height/2);
  g.globalAlpha=1;return}
 if(t==='pencil'){const st=stamp('round',sz,1,curColor());g.globalAlpha=alphaFor(p,0.85+Math.random()*0.15);g.drawImage(st,p.x-st.width/2,p.y-st.height/2);g.globalAlpha=1;return}
 if(t==='eraser'){const st=stamp('round',sz,o.hard,[0,0,0]);g.globalAlpha=alphaFor(p,1);g.drawImage(st,p.x-st.width/2,p.y-st.height/2);g.globalAlpha=1;return}
 if(t==='dodge'||t==='burn'){const st=stamp('round',sz,0.2,t==='dodge'?[255,255,255]:[0,0,0]);g.globalAlpha=alphaFor(p,0.25);g.drawImage(st,p.x-st.width/2,p.y-st.height/2);g.globalAlpha=1;return}
 if(t==='clone'){const off=CLONE.off;const sx=p.x+(mir?-off.x:off.x),sy=p.y+off.y;const s=Math.ceil(sz)+2;const tmp=tmpC('cl',s),tg=cx(tmp);tg.drawImage(STR.snap,sx-s/2,sy-s/2,s,s,0,0,s,s);tg.globalCompositeOperation='destination-in';tg.drawImage(stamp('round',sz,o.hard,[0,0,0]),0,0,s,s);tg.globalCompositeOperation='source-over';g.globalAlpha=alphaFor(p,1);g.drawImage(tmp,p.x-s/2,p.y-s/2);g.globalAlpha=1;return}
 if(t==='smudge'||t==='blur'){const l=AL(),lg=l.x;const s=Math.ceil(sz)+2;const tmp=tmpC('sm',s),tg=cx(tmp);
  if(t==='smudge'){const lp=STR.lastDab||p;tg.drawImage(l.c,lp.x-s/2,lp.y-s/2,s,s,0,0,s,s)}
  else{const q=Math.max(2,Math.round(s/8));const sm=tmpC('bq',q);const sg=cx(sm);sg.imageSmoothingQuality='high';sg.drawImage(l.c,p.x-s/2,p.y-s/2,s,s,0,0,q,q);tg.imageSmoothingQuality='high';tg.drawImage(sm,0,0,s,s)}
  tg.globalCompositeOperation='destination-in';tg.drawImage(stamp('round',sz,0.1,[0,0,0]),0,0,s,s);
  if(S.sel){tg.globalCompositeOperation='destination-in';tg.drawImage(S.sel.m,p.x-s/2,p.y-s/2,s,s,0,0,s,s)}
  lg.save();lg.globalAlpha=alphaFor(p,o.str);if(l.lockA)lg.globalCompositeOperation='source-atop';lg.drawImage(tmp,p.x-s/2,p.y-s/2);lg.restore();if(!mir)STR.lastDab={x:p.x,y:p.y};return}
}
function commitStroke(){
 const l=AL();STR.lastDab=null;
 if(STR.direct){if(STR.undoE)pushU([STR.undoE]);STR.undoE=null;afterStroke();return}
 if(!strokeOn)return;strokeOn=false;
 const t=S.tool,o=TO[t]||{};pushU([pxE(l.c,STR.bb)]);
 const bb=STR.bb||{x0:0,y0:0,x1:S.w,y1:S.h};
 const x=Math.max(0,Math.floor(bb.x0)),y=Math.max(0,Math.floor(bb.y0)),x1=Math.min(S.w,Math.ceil(bb.x1)),y1=Math.min(S.h,Math.ceil(bb.y1)),w=x1-x,h=y1-y;
 if(w<=0||h<=0){SC.x.clearRect(0,0,S.w,S.h);afterStroke();return}
 const sg=SC.x;sg.save();sg.beginPath();sg.rect(x,y,w,h);sg.clip();
 if(S.sel){sg.globalCompositeOperation='destination-in';sg.drawImage(S.sel.m,0,0)}
 if(t==='dodge'||t==='burn'){sg.globalCompositeOperation='destination-in';sg.drawImage(l.c,0,0)}
 sg.restore();
 const g=l.x;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 if(t==='dodge'||t==='burn'){g.globalAlpha=1;g.globalCompositeOperation='soft-light';g.drawImage(SC.c,x,y,w,h,x,y,w,h);g.globalAlpha=Math.max(0,o.op-0.35);if(g.globalAlpha>0)g.drawImage(SC.c,x,y,w,h,x,y,w,h)}
 else{g.globalAlpha=o.op==null?1:o.op;g.globalCompositeOperation=t==='eraser'?'destination-out':(l.lockA?'source-atop':'source-over');g.drawImage(SC.c,x,y,w,h,x,y,w,h)}
 g.restore();SC.x.clearRect(x,y,w,h);afterStroke();
}
function cancelStroke(){strokeOn=false;SC.x.clearRect(0,0,S.w,S.h);if(STR.direct&&STR.undoE){applyE([STR.undoE]);STR.undoE=null}dirty()}
function afterStroke(){S.changed=true;updUndoBtns();thumbs();interact();dirty();updDocInfo();if(S.tool==='brush'||S.tool==='pencil')addRecent(S.fg)}

/* ===================== Flutfüllung ===================== */
function floodRegion(d,w,h,x0,y0,tol,contig){
 x0|=0;y0|=0;const out=new Uint8Array(w*h);if(x0<0||y0<0||x0>=w||y0>=h)return out;
 const i0=(y0*w+x0)*4,r=d[i0],g=d[i0+1],b=d[i0+2],a=d[i0+3];const T=tol*2.55;
 const ok=i=>{const j=i*4;const aa=d[j+3];if(a<8&&aa<8)return true;return Math.abs(d[j]-r)<=T&&Math.abs(d[j+1]-g)<=T&&Math.abs(d[j+2]-b)<=T&&Math.abs(aa-a)<=T};
 if(!contig){for(let i=0;i<w*h;i++)if(ok(i))out[i]=1;return out}
 const st=[x0,y0];
 while(st.length){let y=st.pop(),x=st.pop();let i=y*w+x;while(x>=0&&!out[i]&&ok(i)){x--;i--}x++;i++;let up=false,dn=false;
  while(x<w&&!out[i]&&ok(i)){out[i]=1;
   if(y>0){const j=i-w;if(!out[j]&&ok(j)){if(!up){st.push(x,y-1);up=true}}else up=false}
   if(y<h-1){const j=i+w;if(!out[j]&&ok(j)){if(!dn){st.push(x,y+1);dn=true}}else dn=false}
   x++;i++}}
 return out;
}
function dilate(m,w,h){const o=new Uint8Array(m);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(m[i])continue;if((x>0&&m[i-1])||(x<w-1&&m[i+1])||(y>0&&m[i-w])||(y<h-1&&m[i+w]))o[i]=1}return o}
function compositeImageData(){const c=flatten();return cx(c).getImageData(0,0,S.w,S.h)}
function flatten(bgCol){const c=mk(S.w,S.h),g=cx(c);if(bgCol){g.fillStyle=bgCol;g.fillRect(0,0,S.w,S.h)}for(const l of S.layers){if(!l.vis)continue;g.globalAlpha=l.op;g.globalCompositeOperation=l.blend;g.drawImage(l.c,0,0)}g.globalAlpha=1;g.globalCompositeOperation='source-over';return c}
function doFill(p){const l=AL();if(!l)return;const o=TO.fill;const src=o.all?compositeImageData():l.x.getImageData(0,0,S.w,S.h);let m=floodRegion(src.data,S.w,S.h,p.x,p.y,o.tol,o.contig);m=dilate(m,S.w,S.h);
 const id=SC.x.createImageData(S.w,S.h),d=id.data,c=S.fg;for(let i=0;i<m.length;i++)if(m[i]){const j=i*4;d[j]=c[0];d[j+1]=c[1];d[j+2]=c[2];d[j+3]=255}
 SC.x.clearRect(0,0,S.w,S.h);SC.x.putImageData(id,0,0);strokeOn=true;const op=TO.fill.op;const keep=S.tool;commitGeneric(op*S.fg[3]);addRecent(S.fg)}
function commitGeneric(op,toNewLayer){
 const l=AL();strokeOn=false;
 if(S.sel){SC.x.globalCompositeOperation='destination-in';SC.x.drawImage(S.sel.m,0,0);SC.x.globalCompositeOperation='source-over'}
 if(toNewLayer){pushU(docE());const nl=newLayer('Form');nl.x.globalAlpha=op;nl.x.drawImage(SC.c,0,0);nl.x.globalAlpha=1;S.layers.splice(S.ai+1,0,nl);S.ai++;SC.x.clearRect(0,0,S.w,S.h);afterChange();return}
 pushU([pxE(l.c)]);const g=l.x;g.save();g.globalAlpha=op;g.globalCompositeOperation=l.lockA?'source-atop':'source-over';g.drawImage(SC.c,0,0);g.restore();SC.x.clearRect(0,0,S.w,S.h);afterStroke();
}
function magicErase(p){const l=AL();if(!l)return;const id=l.x.getImageData(0,0,S.w,S.h),d=id.data;const m=floodRegion(d,S.w,S.h,p.x,p.y,TO.mag.tol,TO.mag.contig);const ring=dilate(m,S.w,S.h);
 let sm=null;if(S.sel)sm=cx(S.sel.m).getImageData(0,0,S.w,S.h).data;pushU([pxE(l.c)]);
 for(let i=0;i<m.length;i++){const f=sm?sm[i*4+3]/255:1;if(m[i])d[i*4+3]*=1-f;else if(ring[i])d[i*4+3]*=1-0.5*f}
 l.x.putImageData(id,0,0);afterStroke();}
function wandSelect(p){const l=AL();if(!l)return;const o=TO.wand;const src=o.all?compositeImageData():l.x.getImageData(0,0,S.w,S.h);const m=floodRegion(src.data,S.w,S.h,p.x,p.y,o.tol,o.contig);
 const mc=mk(S.w,S.h),g=cx(mc),id=g.createImageData(S.w,S.h);for(let i=0;i<m.length;i++)if(m[i]){id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=255;id.data[i*4+3]=255}g.putImageData(id,0,0);
 combineSel(gg=>{gg.globalCompositeOperation=o.mode==='sub'?'destination-out':'source-over';gg.drawImage(mc,0,0)},o.mode)}
function sampleColor(x,y){const c=mk(1,1),g=cx(c);x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=S.w||y>=S.h)return null;
 if(TO.drop.all){for(const l of S.layers){if(!l.vis)continue;g.globalAlpha=l.op;g.globalCompositeOperation=l.blend;g.drawImage(l.c,x,y,1,1,0,0,1,1)}}else g.drawImage(AL().c,x,y,1,1,0,0,1,1);
 const d=g.getImageData(0,0,1,1).data;if(d[3]<5)return null;return[d[0],d[1],d[2],1]}

/* ===================== Formen & Verlauf ===================== */
let shapeDraft=null,gradDraft=null;
function drawShape(g,o,x0,y0,x1,y1){
 if(o.prop&&o.kind!=='line'&&o.kind!=='arrow'){const s=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));x1=x0+Math.sign(x1-x0||1)*s;y1=y0+Math.sign(y1-y0||1)*s}
 const x=Math.min(x0,x1),y=Math.min(y0,y1),w=Math.abs(x1-x0),h=Math.abs(y1-y0);
 g.beginPath();g.lineWidth=o.lw;g.lineJoin='round';g.lineCap='round';
 const fillC=rgbStr(S.fg,1),strokeC=o.style==='both'?rgbStr(S.bg,1):rgbStr(S.fg,1);
 switch(o.kind){
  case'rect':g.rect(x,y,w,h);break;
  case'round':{const r=Math.min(w,h)*0.18;if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);break}
  case'ellipse':g.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,7);break;
  case'tri':g.moveTo(x+w/2,y);g.lineTo(x+w,y+h);g.lineTo(x,y+h);g.closePath();break;
  case'star':{const cx0=x+w/2,cy0=y+h/2;for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,k=i%2?0.42:1;g.lineTo(cx0+Math.cos(a)*w/2*k,cy0+Math.sin(a)*h/2*k)}g.closePath();break}
  case'heart':{const cx0=x+w/2;g.moveTo(cx0,y+h*0.3);g.bezierCurveTo(cx0,y,x,y,x,y+h*0.32);g.bezierCurveTo(x,y+h*0.62,cx0,y+h*0.8,cx0,y+h);g.bezierCurveTo(cx0,y+h*0.8,x+w,y+h*0.62,x+w,y+h*0.32);g.bezierCurveTo(x+w,y,cx0,y,cx0,y+h*0.3);break}
  case'line':g.moveTo(x0,y0);g.lineTo(x1,y1);g.strokeStyle=fillC;g.stroke();return;
  case'arrow':{g.moveTo(x0,y0);g.lineTo(x1,y1);const a=Math.atan2(y1-y0,x1-x0),L=Math.max(12,o.lw*3.5);g.moveTo(x1,y1);g.lineTo(x1-L*Math.cos(a-0.45),y1-L*Math.sin(a-0.45));g.moveTo(x1,y1);g.lineTo(x1-L*Math.cos(a+0.45),y1-L*Math.sin(a+0.45));g.strokeStyle=fillC;g.stroke();return}
 }
 if(o.style!=='outline'){g.fillStyle=fillC;g.fill()}
 if(o.style!=='fill'){g.strokeStyle=strokeC;g.stroke()}
}
function drawGrad(g,o,a){
 let gr;const c1=rgbStr(S.fg,S.fg[3]),c2=o.mode==='fgbg'?rgbStr(S.bg,S.bg[3]):rgbStr(S.fg,0);
 const L=Math.hypot(a.x1-a.x0,a.y1-a.y0)||1;
 if(o.type==='radial')gr=g.createRadialGradient(a.x0,a.y0,0,a.x0,a.y0,L);
 else if(o.type==='conic'&&g.createConicGradient)gr=g.createConicGradient(Math.atan2(a.y1-a.y0,a.x1-a.x0),a.x0,a.y0);
 else gr=g.createLinearGradient(a.x0,a.y0,a.x1,a.y1);
 if(o.type==='mirror'){gr=g.createLinearGradient(a.x0-(a.x1-a.x0),a.y0-(a.y1-a.y0),a.x1,a.y1);gr.addColorStop(0,c2);gr.addColorStop(0.5,c1);gr.addColorStop(1,c2)}
 else{gr.addColorStop(0,c1);gr.addColorStop(1,c2)}
 g.fillStyle=gr;g.fillRect(0,0,S.w,S.h);
}

/* ===================== Transformieren (Verschieben) ===================== */
const TF={on:false};
function contentBBox(c){return alphaBBox(c)}
function tfStart(){const l=AL();if(!l)return false;if(TF.on&&TF.layer===l)return true;tfCommit();const bb=contentBBox(l.c);if(!bb){toast('Ebene ist leer');return false}
 pushU([pxE(l.c)]);Object.assign(TF,{on:true,layer:l,orig:cloneC(l.c),bb,tx:0,ty:0,s:1,r:0,fx:1,fy:1});renderOpts();dirty();return true}
function tfApply(){if(!TF.on)return;const g=TF.layer.x,b=TF.bb;g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S.w,S.h);const cx0=b.x+b.w/2,cy0=b.y+b.h/2;g.translate(cx0+TF.tx,cy0+TF.ty);g.rotate(TF.r);g.scale(TF.s*TF.fx,TF.s*TF.fy);g.translate(-cx0,-cy0);g.imageSmoothingEnabled=true;try{g.imageSmoothingQuality='high'}catch(e){}g.drawImage(TF.orig,0,0);g.restore();dirty()}
function tfCorners(){const b=TF.bb,cx0=b.x+b.w/2,cy0=b.y+b.h/2,c=Math.cos(TF.r),s=Math.sin(TF.r);return[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]].map(([x,y])=>{let dx=(x-cx0)*TF.s*TF.fx,dy=(y-cy0)*TF.s*TF.fy;return d2s(cx0+TF.tx+dx*c-dy*s,cy0+TF.ty+dx*s+dy*c)})}
function tfCenterS(){const b=TF.bb;return d2s(b.x+b.w/2+TF.tx,b.y+b.h/2+TF.ty)}
function tfRotHandle(){const p=tfCorners(),c=tfCenterS();const mx=(p[0].x+p[1].x)/2,my=(p[0].y+p[1].y)/2;const dx=mx-c.x,dy=my-c.y,L=Math.hypot(dx,dy)||1;return{x:mx+dx/L*34,y:my+dy/L*34,mx,my}}
function drawTF(g){const p=tfCorners();g.save();g.scale(DPR,DPR);g.strokeStyle='#4f8cff';g.lineWidth=2;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.closePath();g.stroke();const rh=tfRotHandle();g.beginPath();g.moveTo(rh.mx,rh.my);g.lineTo(rh.x,rh.y);g.stroke();
 for(const q of p){g.fillStyle='#fff';g.beginPath();g.arc(q.x,q.y,9,0,7);g.fill();g.stroke()}g.fillStyle='#4f8cff';g.beginPath();g.arc(rh.x,rh.y,10,0,7);g.fill();g.fillStyle='#fff';g.font='bold 13px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('↻',rh.x,rh.y+1);g.restore()}
function tfCommit(){if(!TF.on)return;TF.on=false;TF.orig=null;TF.layer=null;thumbs();renderOpts();dirty()}
function tfCancel(){if(!TF.on)return;const g=TF.layer.x;g.save();g.globalCompositeOperation='copy';g.drawImage(TF.orig,0,0);g.restore();TF.on=false;UNDO.pop();updUndoBtns();thumbs();renderOpts();dirty()}
function tfFit(){if(!TF.on&&!tfStart())return;const b=TF.bb;TF.s=Math.min(S.w/b.w,S.h/b.h)/Math.max(TF.fx,TF.fy,1)*1;TF.r=0;TF.tx=S.w/2-(b.x+b.w/2);TF.ty=S.h/2-(b.y+b.h/2);tfApply();renderOpts()}
function inPoly(p,poly){let ins=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x))ins=!ins}return ins}
