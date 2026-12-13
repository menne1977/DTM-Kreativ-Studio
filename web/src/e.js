/* ===================== Filter-Engine ===================== */
function premul(d){for(let i=0;i<d.length;i+=4){const a=d[i+3]/255;d[i]*=a;d[i+1]*=a;d[i+2]*=a}}
function unpremul(d){for(let i=0;i<d.length;i+=4){const a=d[i+3];if(a>0&&a<255){const k=255/a;d[i]=d[i]*k;d[i+1]=d[i+1]*k;d[i+2]=d[i+2]*k}}}
function boxRGBA(s,o,w,h,r,horiz){const div=2*r+1;if(horiz){for(let y=0;y<h;y++){const b=y*w*4;let s0=0,s1=0,s2=0,s3=0;for(let k=-r;k<=r;k++){const j=b+clamp(k,0,w-1)*4;s0+=s[j];s1+=s[j+1];s2+=s[j+2];s3+=s[j+3]}for(let x=0;x<w;x++){const i=b+x*4;o[i]=s0/div;o[i+1]=s1/div;o[i+2]=s2/div;o[i+3]=s3/div;const a=b+Math.min(x+r+1,w-1)*4,c=b+Math.max(x-r,0)*4;s0+=s[a]-s[c];s1+=s[a+1]-s[c+1];s2+=s[a+2]-s[c+2];s3+=s[a+3]-s[c+3]}}}
 else{const W=w*4;for(let x=0;x<w;x++){let s0=0,s1=0,s2=0,s3=0;for(let k=-r;k<=r;k++){const j=clamp(k,0,h-1)*W+x*4;s0+=s[j];s1+=s[j+1];s2+=s[j+2];s3+=s[j+3]}for(let y=0;y<h;y++){const i=y*W+x*4;o[i]=s0/div;o[i+1]=s1/div;o[i+2]=s2/div;o[i+3]=s3/div;const a=Math.min(y+r+1,h-1)*W+x*4,c=Math.max(y-r,0)*W+x*4;s0+=s[a]-s[c];s1+=s[a+1]-s[c+1];s2+=s[a+2]-s[c+2];s3+=s[a+3]-s[c+3]}}}}
function blurRGBA(d,w,h,r){r=Math.max(1,Math.round(r));premul(d);const t=new Uint8ClampedArray(d.length);const rr=Math.max(1,Math.round(r*0.58));for(let p=0;p<3;p++){boxRGBA(d,t,w,h,rr,true);boxRGBA(t,d,w,h,rr,false)}unpremul(d)}
const L_=(d,i)=>0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b);let h=0,s=0;const l=(M+m)/2;if(M!==m){const d=M-m;s=l>0.5?d/(2-M-m):d/(M+m);h=M===r?(g-b)/d+(g<b?6:0):M===g?(b-r)/d+2:(r-g)/d+4;h/=6}return[h,s,l]}
function hue2(p,q,t){if(t<0)t+=1;if(t>1)t-=1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p}
function hsl2rgb(h,s,l){if(!s){const v=l*255;return[v,v,v]}const q=l<0.5?l*(1+s):l+s-l*s,p=2*l-q;return[hue2(p,q,h+1/3)*255,hue2(p,q,h)*255,hue2(p,q,h-1/3)*255]}
const FILTERS={
 bc:{n:'Helligkeit / Kontrast',p:[['b','Helligkeit',-100,100,0],['c','Kontrast',-100,100,0]],f(d,w,h,p){const c=(p.c+100)/100,cc=c*c,b=p.b*2.55;for(let i=0;i<d.length;i+=4){d[i]=(d[i]-128)*cc+128+b;d[i+1]=(d[i+1]-128)*cc+128+b;d[i+2]=(d[i+2]-128)*cc+128+b}}},
 hsl:{n:'Farbton / Sättigung',p:[['h','Farbton',-180,180,0],['s','Sättigung',-100,100,0],['l','Helligkeit',-100,100,0]],f(d,w,h,p){const hs=p.h/360,sm=1+p.s/100,lm=p.l/100;for(let i=0;i<d.length;i+=4){let[H_,S_,L]=rgb2hsl(d[i],d[i+1],d[i+2]);H_=(H_+hs+1)%1;S_=clamp(S_*sm,0,1);L=lm>0?L+(1-L)*lm:L*(1+lm);const c=hsl2rgb(H_,S_,L);d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2]}}},
 bal:{n:'Farbbalance',p:[['r','Cyan ↔ Rot',-100,100,0],['g','Magenta ↔ Grün',-100,100,0],['b','Gelb ↔ Blau',-100,100,0]],f(d,w,h,p){const r=p.r*1.2,g=p.g*1.2,b=p.b*1.2;for(let i=0;i<d.length;i+=4){d[i]+=r;d[i+1]+=g;d[i+2]+=b}}},
 exp:{n:'Belichtung / Gamma',p:[['e','Belichtung',-100,100,0],['g','Gamma',20,300,100]],f(d,w,h,p){const m=Math.pow(2,p.e/50),gi=100/p.g;const lut=new Uint8ClampedArray(256);for(let v=0;v<256;v++)lut[v]=Math.pow(clamp(v/255*m,0,1),gi)*255;for(let i=0;i<d.length;i+=4){d[i]=lut[d[i]];d[i+1]=lut[d[i+1]];d[i+2]=lut[d[i+2]]}}},
 temp:{n:'Temperatur / Tönung',p:[['t','Kalt ↔ Warm',-100,100,0],['ti','Grün ↔ Magenta',-100,100,0]],f(d,w,h,p){const t=p.t*0.6,ti=p.ti*0.5;for(let i=0;i<d.length;i+=4){d[i]+=t+ti*0.5;d[i+1]-=ti;d[i+2]+=-t+ti*0.5}}},
 vib:{n:'Dynamik (Farbkraft)',p:[['v','Dynamik',-100,100,30]],f(d,w,h,p){const a=p.v/100;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],M=Math.max(r,g,b),avg=(r+g+b)/3,amt=(Math.abs(M-avg)*2/255)*-3*a+a*1.5;d[i]=r+(r-avg)*amt;d[i+1]=g+(g-avg)*amt;d[i+2]=b+(b-avg)*amt}}},
 auto:{n:'Auto-Tonwert (Auto-Korrektur)',p:[],f(d){const hs=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)];let n=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<10)continue;hs[0][d[i]]++;hs[1][d[i+1]]++;hs[2][d[i+2]]++;n++}if(!n)return;const lo=[],hi=[];for(let c=0;c<3;c++){let a=0,k=0;while(k<255&&(a+=hs[c][k])<n*0.005)k++;lo[c]=k;a=0;k=255;while(k>0&&(a+=hs[c][k])<n*0.005)k--;hi[c]=Math.max(k,lo[c]+1)}for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++)d[i+c]=(d[i+c]-lo[c])*255/(hi[c]-lo[c])}},
 curves:{n:'Tiefen / Lichter',p:[['s','Tiefen aufhellen',0,100,30],['hl','Lichter abdunkeln',0,100,20]],f(d,w,h,p){const s=p.s/100,hl=p.hl/100;const lut=new Uint8ClampedArray(256);for(let v=0;v<256;v++){let x=v/255;x=x+s*Math.pow(1-x,3)*x*3-hl*Math.pow(x,3)*(1-x)*3;lut[v]=x*255}for(let i=0;i<d.length;i+=4){d[i]=lut[d[i]];d[i+1]=lut[d[i+1]];d[i+2]=lut[d[i+2]]}}},
 gray:{n:'Schwarz-Weiß',p:[['a','Stärke',0,100,100],['c','Kontrast',-50,100,10]],f(d,w,h,p){const a=p.a/100,c=1+p.c/100;for(let i=0;i<d.length;i+=4){const l=(L_(d,i)-128)*c+128;d[i]+=(l-d[i])*a;d[i+1]+=(l-d[i+1])*a;d[i+2]+=(l-d[i+2])*a}}},
 sepia:{n:'Sepia (Alt-Foto)',p:[['a','Stärke',0,100,100]],f(d,w,h,p){const a=p.a/100;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];const nr=r*.393+g*.769+b*.189,ng=r*.349+g*.686+b*.168,nb=r*.272+g*.534+b*.131;d[i]=r+(nr-r)*a;d[i+1]=g+(ng-g)*a;d[i+2]=b+(nb-b)*a}}},
 duo:{n:'Duoton (Vorder-/Hintergrundfarbe)',p:[['a','Stärke',0,100,100]],f(d,w,h,p){const a=p.a/100,A=S.fg,B=S.bg;for(let i=0;i<d.length;i+=4){const t=L_(d,i)/255;for(let c=0;c<3;c++){const v=A[c]+(B[c]-A[c])*t;d[i+c]+=(v-d[i+c])*a}}}},
 inv:{n:'Invertieren',p:[],f(d){for(let i=0;i<d.length;i+=4){d[i]=255-d[i];d[i+1]=255-d[i+1];d[i+2]=255-d[i+2]}}},
 post:{n:'Tontrennung (Poster)',p:[['l','Stufen',2,32,6]],f(d,w,h,p){const s=255/(p.l-1);for(let i=0;i<d.length;i+=4){d[i]=Math.round(d[i]/s)*s;d[i+1]=Math.round(d[i+1]/s)*s;d[i+2]=Math.round(d[i+2]/s)*s}}},
 thr:{n:'Schwellenwert (Strichbild)',p:[['t','Schwelle',0,255,128]],f(d,w,h,p){for(let i=0;i<d.length;i+=4){const v=L_(d,i)>=p.t?255:0;d[i]=d[i+1]=d[i+2]=v}}},
 blur:{n:'Weichzeichnen',p:[['r','Radius',1,80,4,1]],f(d,w,h,p){blurRGBA(d,w,h,p.r)}},
 sharp:{n:'Schärfen (Unscharf maskieren)',p:[['a','Stärke',0,300,80],['r','Radius',1,12,2,1]],f(d,w,h,p){const b=new Uint8ClampedArray(d);blurRGBA(b,w,h,p.r);const a=p.a/100;for(let i=0;i<d.length;i+=4){d[i]+= (d[i]-b[i])*a;d[i+1]+=(d[i+1]-b[i+1])*a;d[i+2]+=(d[i+2]-b[i+2])*a}}},
 smooth:{n:'Glätten (Pixel, Rauschen, JPEG-Fehler)',p:[['s','Stärke',0,100,70],['r','Radius',1,8,2,1],['e','Kantenschutz',5,100,25]],f(d,w,h,p){const b=new Uint8ClampedArray(d);blurRGBA(b,w,h,p.r);const s=p.s/100,e2=Math.pow(p.e*1.2,2);for(let i=0;i<d.length;i+=4){const dl=L_(d,i)-L_(b,i);const k=Math.exp(-(dl*dl)/e2)*s;d[i]+=(b[i]-d[i])*k;d[i+1]+=(b[i+1]-d[i+1])*k;d[i+2]+=(b[i+2]-d[i+2])*k;d[i+3]+=(b[i+3]-d[i+3])*k*0.5}}},
 median:{n:'Staub & Kratzer (Median)',p:[['s','Stärke',0,100,100]],f(d,w,h,p){const s=new Uint8ClampedArray(d),k=p.s/100,v=new Array(9);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4;for(let c=0;c<3;c++){let n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)v[n++]=s[i+(dy*w+dx)*4+c];v.sort((a,b)=>a-b);d[i+c]=s[i+c]+(v[4]-s[i+c])*k}}}},
 glow:{n:'Weiches Leuchten',p:[['r','Radius',1,60,12,1],['a','Stärke',0,100,40]],f(d,w,h,p){const b=new Uint8ClampedArray(d);blurRGBA(b,w,h,p.r);const a=p.a/100;for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++){const s=255-(255-d[i+c])*(255-b[i+c])/255;d[i+c]+=(s-d[i+c])*a}}},
 vig:{n:'Vignette',p:[['a','Stärke (− = hell)',-100,100,50],['s','Größe',10,100,60]],f(d,w,h,p){const a=p.a/100,cxx=w/2,cy=h/2,R=Math.hypot(cxx,cy),in0=p.s/100;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const r=Math.hypot(x-cxx,y-cy)/R;let k=clamp((r-in0*0.7)/(1.05-in0*0.7),0,1);k=k*k*(3-2*k)*a;const i=(y*w+x)*4;if(k>0){d[i]*=1-k;d[i+1]*=1-k;d[i+2]*=1-k}else{d[i]+=(255-d[i])*-k;d[i+1]+=(255-d[i+1])*-k;d[i+2]+=(255-d[i+2])*-k}}}},
 pixel:{n:'Verpixeln',p:[['s','Pixelgröße',2,120,12,1]],f(d,w,h,p){const s=Math.max(2,Math.round(p.s));for(let y=0;y<h;y+=s)for(let x=0;x<w;x+=s){let r=0,g=0,b=0,a=0,n=0;for(let yy=y;yy<Math.min(y+s,h);yy++)for(let xx=x;xx<Math.min(x+s,w);xx++){const i=(yy*w+xx)*4;r+=d[i];g+=d[i+1];b+=d[i+2];a+=d[i+3];n++}r/=n;g/=n;b/=n;a/=n;for(let yy=y;yy<Math.min(y+s,h);yy++)for(let xx=x;xx<Math.min(x+s,w);xx++){const i=(yy*w+xx)*4;d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=a}}}},
 emboss:{n:'Relief',p:[['a','Stärke',0,100,100]],f(d,w,h,p){const s=new Uint8ClampedArray(d),a=p.a/100;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4,j=i-(w+1)*4,k=i+(w+1)*4;const v=128+(L_(s,k)-L_(s,j))*2;for(let c=0;c<3;c++)d[i+c]=s[i+c]+(v-s[i+c])*a}}},
 edge:{n:'Kanten finden',p:[],f(d,w,h){const s=new Uint8ClampedArray(d);const l=(x,y)=>L_(s,(y*w+x)*4);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const gx=-l(x-1,y-1)-2*l(x-1,y)-l(x-1,y+1)+l(x+1,y-1)+2*l(x+1,y)+l(x+1,y+1),gy=-l(x-1,y-1)-2*l(x,y-1)-l(x+1,y-1)+l(x-1,y+1)+2*l(x,y+1)+l(x+1,y+1);const v=255-clamp(Math.hypot(gx,gy),0,255);const i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=v}}},
 sketch:{n:'Bleistiftzeichnung',p:[['r','Strichbreite',1,30,6,1],['a','Kontrast',0,100,50]],f(d,w,h,p){const g=new Uint8ClampedArray(d.length);for(let i=0;i<d.length;i+=4){const v=L_(d,i);g[i]=g[i+1]=g[i+2]=255-v;g[i+3]=255}blurRGBA(g,w,h,p.r);const ex=1+p.a/50;for(let i=0;i<d.length;i+=4){const base=L_(d,i),bl=g[i];let v=bl>=255?255:Math.min(255,base*255/(255-bl));v=255*Math.pow(v/255,ex);d[i]=d[i+1]=d[i+2]=v}}},
 noise:{n:'Rauschen / Körnung',p:[['a','Stärke',0,100,15],['m','Einfarbig (1=ja)',0,1,1]],f(d,w,h,p){const a=p.a*1.5;for(let i=0;i<d.length;i+=4){if(p.m>=1){const n=(Math.random()-0.5)*a;d[i]+=n;d[i+1]+=n;d[i+2]+=n}else{d[i]+=(Math.random()-0.5)*a;d[i+1]+=(Math.random()-0.5)*a;d[i+2]+=(Math.random()-0.5)*a}}}},
 oil:{n:'Ölgemälde',p:[['r','Pinselgröße',1,6,3,1],['l','Farbstufen',4,30,14]],f(d,w,h,p){const s=new Uint8ClampedArray(d),r=Math.round(p.r),L=p.l;const cnt=new Uint32Array(L),sr=new Uint32Array(L),sg=new Uint32Array(L),sb=new Uint32Array(L);for(let y=0;y<h;y++)for(let x=0;x<w;x++){cnt.fill(0);sr.fill(0);sg.fill(0);sb.fill(0);for(let yy=Math.max(0,y-r);yy<=Math.min(h-1,y+r);yy++)for(let xx=Math.max(0,x-r);xx<=Math.min(w-1,x+r);xx++){const j=(yy*w+xx)*4;const k=Math.min(L-1,(L_(s,j)/256*L)|0);cnt[k]++;sr[k]+=s[j];sg[k]+=s[j+1];sb[k]+=s[j+2]}let m=0;for(let k=1;k<L;k++)if(cnt[k]>cnt[m])m=k;const i=(y*w+x)*4;d[i]=sr[m]/cnt[m];d[i+1]=sg[m]/cnt[m];d[i+2]=sb[m]/cnt[m]}}}
};
function runFilter(k,id,p){FILTERS[k].f(id.data,id.width,id.height,p);return id}
function applyFilterToLayer(k,p){const l=AL();if(!l)return;tfCommit();const id=l.x.getImageData(0,0,S.w,S.h);const orig=S.sel?new Uint8ClampedArray(id.data):null;runFilter(k,id,p);
 if(S.sel){const m=cx(S.sel.m).getImageData(0,0,S.w,S.h).data,d=id.data;for(let i=0;i<d.length;i+=4){const a=m[i+3]/255;if(a<1){d[i]=orig[i]+(d[i]-orig[i])*a;d[i+1]=orig[i+1]+(d[i+1]-orig[i+1])*a;d[i+2]=orig[i+2]+(d[i+2]-orig[i+2])*a;d[i+3]=orig[i+3]+(d[i+3]-orig[i+3])*a}}}
 pushU([pxE(l.c)]);l.x.putImageData(id,0,0);afterStroke()}
function previewSrc(maxS=560){const l=AL();const s=Math.min(1,maxS/Math.max(S.w,S.h));const c=hqScale(l.c,Math.max(1,Math.round(S.w*s)),Math.max(1,Math.round(S.h*s)));return{c,s}}
function filterDlg(k){const F=FILTERS[k];const l=AL();if(!l)return;const o={};F.p.forEach(q=>o[q[0]]=q[4]);
 const{c:src,s}=previewSrc();const pv=mk(src.width,src.height);const box=H('div',{class:'prev',style:'height:min(46vh,400px)'},pv);let showOrig=false;
 const draw=()=>{const g=cx(pv);g.clearRect(0,0,pv.width,pv.height);if(showOrig){g.drawImage(src,0,0);return}const id=cx(src).getImageData(0,0,src.width,src.height);const pp={...o};F.p.forEach(q=>{if(q[5])pp[q[0]]=Math.max(1,o[q[0]]*s)});runFilter(k,id,pp);g.putImageData(id,0,0)};
 let t=null;const sched=()=>{clearTimeout(t);t=setTimeout(draw,60)};
 const cmp=H('button',{onpointerdown:()=>{showOrig=true;draw()},onpointerup:()=>{showOrig=false;draw()},onpointerleave:()=>{if(showOrig){showOrig=false;draw()}}},'Vorher (gedrückt halten)');
 modal(F.n,[box,...F.p.map(q=>numRow(q[1],o,q[0],q[2],q[3],1,sched)),H('div',{class:'fr'},cmp,S.sel?H('span',{style:'color:var(--acc)'},'Wirkt nur in der Auswahl'):'',H('span',{style:'color:var(--dim);font-size:12px'},'Ebene: '+l.name))],
  [['Abbrechen'],['Zurücksetzen',()=>{F.p.forEach(q=>o[q[0]]=q[4]);closeModal();filterDlg(k);return false}],['Anwenden',()=>busy('Filter wird angewendet…',()=>applyFilterToLayer(k,o)),'pri']]);draw()}

/* ===================== HD-Hochskalieren ===================== */
function upscaleDlg(){const o={f:2,dn:30,sh:60,blk:true,ed:35};const info=H('div',{style:'color:var(--dim)'});const upd=()=>{const w=Math.round(S.w*o.f),h=Math.round(S.h*o.f);info.innerHTML=`Neu: <b>${w} × ${h} px</b> (${(w*h/1e6).toFixed(1)} MP)`+(w*h>40e6?' – <span style="color:var(--danger)">sehr groß, bitte kleineren Faktor</span>':'')};
 modal('HD-Hochskalieren & Pixel glätten',[H('div',{style:'color:var(--dim);font-size:13px'},'Löst Pixel-Blöcke auf, vergrößert in mehreren weichen Stufen, glättet die Treppen an den Kanten und schärft danach nach. Ideal für kleine, pixelige oder stark vergrößerte Bilder vor dem Drucken. (Mit „1× nur glätten“ bleibt die Größe gleich.)'),
  H('div',{class:'fr'},H('label',{},'Faktor'),tgl([[1,'1× (nur glätten)'],[1.5,'1,5×'],[2,'2×'],[3,'3×'],[4,'4×']],o,'f',upd)),
  H('div',{class:'fr'},chk('Pixel-Blöcke erkennen & auflösen',o,'blk')),
  numRow('Glätten vorher (Rauschen, JPEG)',o,'dn',0,100,1),numRow('Treppen an Kanten glätten',o,'ed',0,100,1),numRow('Nachschärfen',o,'sh',0,200,1),info],
  [['Abbrechen'],['Hochskalieren',()=>{const w=Math.round(S.w*o.f),h=Math.round(S.h*o.f);if(w*h>60e6||w>14000||h>14000){toast('Ergebnis zu groß');return false}return busy('HD-Berechnung läuft… (kann dauern)',()=>doUpscale(o))},'pri']]);upd()}
/* erkennt Bilder, die aus großen Pixelblöcken bestehen (Blockgröße k) */
function detectBlock(c){const w=c.width,h=c.height;if(w<24||h<24)return 1;const sw=Math.min(w,1200),sh=Math.min(h,1200),x0=Math.max(0,(w-sw)>>1),y0=Math.max(0,(h-sh)>>1);
 const d=cx(c).getImageData(x0,y0,sw,sh).data;const eq=(i,j)=>Math.abs(d[i]-d[j])+Math.abs(d[i+1]-d[j+1])+Math.abs(d[i+2]-d[j+2])+Math.abs(d[i+3]-d[j+3])<=10;
 let best=1,bs=0.3;
 for(let k=2;k<=20;k++){let ie=0,inn=0,be=0,bn=0;
  for(let y=0;y<sh;y+=3)for(let x=0;x<sw-1;x++){const i=(y*sw+x)*4,e=eq(i,i+4);if((x0+x+1)%k===0){bn++;if(e)be++}else{inn++;if(e)ie++}}
  for(let x=0;x<sw;x+=3)for(let y=0;y<sh-1;y++){const i=(y*sw+x)*4,e=eq(i,i+sw*4);if((y0+y+1)%k===0){bn++;if(e)be++}else{inn++;if(e)ie++}}
  const ir=ie/Math.max(1,inn),br=be/Math.max(1,bn);if(ir>0.92&&ir-br>bs+0.02){best=k;bs=ir-br}}
 return best}
function deblock(c,k){const w=c.width,h=c.height,nw=Math.ceil(w/k),nh=Math.ceil(h/k),d=cx(c).getImageData(0,0,w,h).data,o=new ImageData(nw,nh),od=o.data;
 for(let by=0;by<nh;by++)for(let bx=0;bx<nw;bx++){let r=0,g=0,b=0,a=0,n=0;const xe=Math.min(w,bx*k+k),ye=Math.min(h,by*k+k);for(let y=by*k;y<ye;y++)for(let x=bx*k;x<xe;x++){const i=(y*w+x)*4,al=d[i+3];r+=d[i]*al;g+=d[i+1]*al;b+=d[i+2]*al;a+=al;n++}
  const j=(by*nw+bx)*4;if(a>0){od[j]=r/a;od[j+1]=g/a;od[j+2]=b/a}od[j+3]=a/n}
 const out=mk(nw,nh);cx(out).putImageData(o,0,0);return out}
async function doUpscale(o){const nw=Math.round(S.w*o.f),nh=Math.round(S.h*o.f);tfCommit();pushU(docE());let found=0;
 for(const l of S.layers){let src=l.c;
  if(o.blk){const k=detectBlock(src);if(k>1){src=deblock(src,k);found=Math.max(found,k)}}
  if(o.dn>0){const t=cloneC(src),g=cx(t),id=g.getImageData(0,0,t.width,t.height);FILTERS.smooth.f(id.data,id.width,id.height,{s:o.dn,r:1,e:22});g.putImageData(id,0,0);src=t}
  let c=src;while(c.width*2<=nw&&c.height*2<=nh){const n=mk(c.width*2,c.height*2),g=cx(n);g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);c=n}
  const out=mk(nw,nh),og=cx(out);og.imageSmoothingQuality='high';og.drawImage(c,0,0,nw,nh);
  if(o.ed>0&&nw*nh<=36e6){const id=og.getImageData(0,0,nw,nh);FILTERS.smooth.f(id.data,nw,nh,{s:o.ed,r:o.f>=2?2:1,e:25});og.putImageData(id,0,0)}
  if(o.sh>0){const id=og.getImageData(0,0,nw,nh);FILTERS.sharp.f(id.data,nw,nh,{a:o.sh,r:Math.max(1,Math.round(o.f))});og.putImageData(id,0,0)}
  l.c=out;l.x=og;await sleep(1)}
 S.w=nw;S.h=nh;S.dpi=Math.round(S.dpi*o.f);S.sel=null;auxResize();afterChange(true);fitView();toast((found?'Pixel-Blöcke ('+found+'×'+found+') erkannt und geglättet · ':'')+'Fertig: '+nw+' × '+nh+' px')}

/* ===================== Hintergrund entfernen ===================== */
/* Automatische Freistellung nach Farbmodell (Art GrabCut): Rand = Hintergrund, Mitte = Motiv, dazwischen entscheiden Farbmodelle + kantenbewusste Glättung */
var _bgCache={d:null,w:0,h:0,P:null};
function bgGrab(d,w,h){if(_bgCache.d===d&&_bgCache.w===w&&_bgCache.h===h)return _bgCache.P;
 const sc=Math.min(1,340/Math.max(w,h)),sw=Math.max(8,Math.round(w*sc)),sh=Math.max(8,Math.round(h*sc)),N=sw*sh;const sm=new Float32Array(N*3),al=new Uint8Array(N);
 for(let y=0;y<sh;y++){const sy=Math.min(h-1,Math.floor((y+.5)/sc));for(let x=0;x<sw;x++){const sx=Math.min(w-1,Math.floor((x+.5)/sc)),i=(sy*w+sx)*4,p=y*sw+x;sm[p*3]=d[i];sm[p*3+1]=d[i+1];sm[p*3+2]=d[i+2];al[p]=d[i+3]}}
 /* leichte Glättung gegen Rauschen/Raster */
 const sm2=new Float32Array(sm);for(let y=1;y<sh-1;y++)for(let x=1;x<sw-1;x++){const p=y*sw+x;for(let c=0;c<3;c++){sm2[p*3+c]=(sm[p*3+c]*4+sm[(p-1)*3+c]+sm[(p+1)*3+c]+sm[(p-sw)*3+c]+sm[(p+sw)*3+c])/8}}
 const seed=new Int8Array(N);/*1 Motiv, -1 Hintergrund, 0 offen*/const bw=Math.max(2,Math.round(Math.min(sw,sh)*.03));
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const p=y*sw+x;if(al[p]<10||x<bw||y<bw||x>=sw-bw||y>=sh-bw)seed[p]=-1;else{const ex=(x-sw/2)/(sw*.2),ey=(y-sh/2)/(sh*.2);if(ex*ex+ey*ey<1)seed[p]=1}}
 let P=new Float32Array(N);for(let p=0;p<N;p++)P[p]=seed[p]>0?1:seed[p]<0?0:.5;
 const pick=(cond,max)=>{const pts=[],step=Math.max(1,Math.floor(N/max));for(let p=0;p<N;p+=step)if(cond(p))pts.push([sm2[p*3],sm2[p*3+1],sm2[p*3+2]]);return pts};
 const dist=(cs,p)=>{let m=1e9;const r=sm2[p*3],g=sm2[p*3+1],b=sm2[p*3+2];for(const c of cs){const dd=(r-c[0])**2+(g-c[1])**2+(b-c[2])**2;if(dd<m)m=dd}return Math.sqrt(m)};
 let P0=new Float32Array(N);
 for(let round=0;round<3;round++){
  const fgP=pick(p=>seed[p]>0||(round>0&&P[p]>.8),9000),bgP=pick(p=>seed[p]<0||(round>0&&P[p]<.2),9000);if(fgP.length<10||bgP.length<10)break;
  const cf=bgKMeans(fgP,6),cb=bgKMeans(bgP,6);
  for(let p=0;p<N;p++){if(seed[p]){P0[p]=seed[p]>0?1:0;continue}const df=dist(cf,p),db=dist(cb,p);P0[p]=1/(1+Math.exp(-(db-df)/26))}
  /* Mean-Field: Nachbarn mit ähnlicher Farbe ziehen sich an */
  P.set(P0);const nP=new Float32Array(N),lam=.55,s2=2*20*20;
  for(let it=0;it<36;it++){for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const p=y*sw+x;if(seed[p]){nP[p]=P[p];continue}let sw_=lam,sv=lam*P0[p];const r=sm2[p*3],g=sm2[p*3+1],b=sm2[p*3+2];
    if(x>0){const q=p-1,e=(r-sm2[q*3])**2+(g-sm2[q*3+1])**2+(b-sm2[q*3+2])**2,wt=Math.exp(-e/s2);sw_+=wt;sv+=wt*P[q]}
    if(x<sw-1){const q=p+1,e=(r-sm2[q*3])**2+(g-sm2[q*3+1])**2+(b-sm2[q*3+2])**2,wt=Math.exp(-e/s2);sw_+=wt;sv+=wt*P[q]}
    if(y>0){const q=p-sw,e=(r-sm2[q*3])**2+(g-sm2[q*3+1])**2+(b-sm2[q*3+2])**2,wt=Math.exp(-e/s2);sw_+=wt;sv+=wt*P[q]}
    if(y<sh-1){const q=p+sw,e=(r-sm2[q*3])**2+(g-sm2[q*3+1])**2+(b-sm2[q*3+2])**2,wt=Math.exp(-e/s2);sw_+=wt;sv+=wt*P[q]}
    nP[p]=sv/sw_}P.set(nP)}}
 /* hochskalieren (bilinear) auf Bildgröße */
 const out=new Float32Array(w*h);for(let y=0;y<h;y++){const fy=Math.max(0,Math.min(sh-1.001,(y+.5)*sc-.5)),y0=fy|0,ty=fy-y0;for(let x=0;x<w;x++){const fx=Math.max(0,Math.min(sw-1.001,(x+.5)*sc-.5)),x0=fx|0,tx=fx-x0,p=y0*sw+x0;out[y*w+x]=(P[p]*(1-tx)+P[p+1]*tx)*(1-ty)+(P[p+sw]*(1-tx)+P[p+sw+1]*tx)*ty}}
 _bgCache={d,w,h,P:out};return out}
/* Nachbearbeitung der Maske: Farbmodell-Verfeinerung der Kante, Inseln entfernen, Löcher füllen */
function bgKMeans(pts,k){if(!pts.length)return[];const cs=[];for(let i=0;i<k;i++)cs.push(pts[Math.floor(i*pts.length/k)].slice());for(let it=0;it<6;it++){const sum=cs.map(()=>[0,0,0,0]);for(const p of pts){let b=0,bd=1e9;for(let j=0;j<cs.length;j++){const c=cs[j],dd=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;if(dd<bd){bd=dd;b=j}}const s=sum[b];s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];s[3]++}for(let j=0;j<cs.length;j++)if(sum[j][3]){cs[j]=[sum[j][0]/sum[j][3],sum[j][1]/sum[j][3],sum[j][2]/sum[j][3]]}}return cs}
function bgLabel(a,w,h,fgv){/* 4er-Komponenten: liefert {lab,sizes,touch} */const lab=new Int32Array(w*h),sizes=[0],touch=[0];let n=0;const st=[];for(let s=0;s<w*h;s++){if(lab[s]||((a[s]>127)!==fgv))continue;n++;lab[s]=n;st.length=0;st.push(s);let cnt=0,tb=false;while(st.length){const p=st.pop();cnt++;const x=p%w,y=(p/w)|0;if(x===0||y===0||x===w-1||y===h-1)tb=true;const nb=[x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1];for(const q of nb){if(q>=0&&!lab[q]&&((a[q]>127)===fgv)){lab[q]=n;st.push(q)}}}sizes.push(cnt);touch.push(tb)}return{lab,sizes,touch}}
function bgClean(a,d,w,h,xo){const N=w*h;
 if(xo.ref>0){const R=Math.max(1,xo.ref|0);for(let pass=0;pass<2;pass++){
   const t1=new Uint8ClampedArray(N),t2=new Uint8ClampedArray(N);boxBlur1(a,t1,w,h,R,true);boxBlur1(t1,t2,w,h,R,false);
   const fgP=[],bgP=[],step=Math.max(1,Math.floor(N/24000));for(let p=0;p<N;p+=step){const i=p*4;if(d[i+3]<10)continue;if(t2[p]>=250)fgP.push([d[i],d[i+1],d[i+2]]);else if(t2[p]<=5)bgP.push([d[i],d[i+1],d[i+2]])}
   if(fgP.length<20||bgP.length<20)break;const cf=bgKMeans(fgP,6),cb=bgKMeans(bgP,6);let ch=0;const nm=new Uint8ClampedArray(a);
   for(let p=0;p<N;p++){if(t2[p]<6||t2[p]>249)continue;const i=p*4;let df=1e9,db=1e9;for(const c of cf){const dd=(d[i]-c[0])**2+(d[i+1]-c[1])**2+(d[i+2]-c[2])**2;if(dd<df)df=dd}for(const c of cb){const dd=(d[i]-c[0])**2+(d[i+1]-c[1])**2+(d[i+2]-c[2])**2;if(dd<db)db=dd}const v=df<=db*1.15?255:0;if(v!==a[p]){nm[p]=v;ch++}}
   /* Mehrheitsfilter 3x3 gegen Rauschen */
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const p=y*w+x;if(t2[p]<6||t2[p]>249)continue;let s=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)s+=nm[p+dy*w+dx]>127?1:0;a[p]=s>=5?255:0}
   for(let p=0;p<N;p++)if(t2[p]>=6&&t2[p]<=249&&(p%w===0||p%w===w-1||p<w||p>=N-w))a[p]=nm[p];if(!ch)break}}
 if(xo.isl>0){const L=bgLabel(a,w,h,true);let big=0;for(let i=1;i<L.sizes.length;i++)if(L.sizes[i]>big)big=L.sizes[i];const th=big*xo.isl/100;for(let p=0;p<N;p++){const l=L.lab[p];if(l&&L.sizes[l]<th)a[p]=0}}
 if(xo.hole>0){const L=bgLabel(a,w,h,false);const th=N*xo.hole/100;for(let p=0;p<N;p++){const l=L.lab[p];if(l&&!L.touch[l]&&L.sizes[l]<th)a[p]=255}}}
function bgMask(d,w,h,tol,soft,shrink,xo){
 if(xo&&xo.mode==='gc'){const P=bgGrab(d,w,h),thr=.25+tol/100*.5,a=new Uint8ClampedArray(w*h);for(let i=0;i<a.length;i++)a[i]=P[i]>thr?255:0;bgClean(a,d,w,h,xo);
  if(shrink>0){const t=new Uint8ClampedArray(w*h);boxBlur1(a,t,w,h,shrink,true);boxBlur1(t,a,w,h,shrink,false);for(let i=0;i<w*h;i++)a[i]=a[i]>=250?255:0}
  if(soft>0){const t=new Uint8ClampedArray(w*h);boxBlur1(a,t,w,h,soft,true);boxBlur1(t,a,w,h,soft,false)}return{a,n:0}}
 const q=new Map();const add=(i)=>{if(d[i+3]<10)return;const k=(d[i]>>4)<<8|(d[i+1]>>4)<<4|(d[i+2]>>4);q.set(k,(q.get(k)||0)+1)};
 for(let x=0;x<w;x++){add(x*4);add(((h-1)*w+x)*4)}for(let y=0;y<h;y++){add(y*w*4);add((y*w+w-1)*4)}
 const tot=2*(w+h);const cols=[...q.entries()].sort((a,b)=>b[1]-a[1]).filter(e=>e[1]>tot*0.04).slice(0,5).map(([k])=>[((k>>8)&15)*16+8,((k>>4)&15)*16+8,(k&15)*16+8]);
 const T=tol*2.2;const bgd=i=>{let m=1e9;for(const c of cols){const dd=Math.max(Math.abs(d[i]-c[0]),Math.abs(d[i+1]-c[1]),Math.abs(d[i+2]-c[2]));if(dd<m)m=dd}return m};
 const reg=new Uint8Array(w*h);const st=[];
 const push=(p,from)=>{if(reg[p])return;const i=p*4;if(d[i+3]<10){reg[p]=1;st.push(p);return}const bd=bgd(i);let ok=bd<=T;if(!ok&&from>=0&&bd<=T*2.5){const j=from*4;ok=Math.max(Math.abs(d[i]-d[j]),Math.abs(d[i+1]-d[j+1]),Math.abs(d[i+2]-d[j+2]))<=T*0.22}if(ok){reg[p]=1;st.push(p)}};
 for(let x=0;x<w;x++){push(x,-1);push((h-1)*w+x,-1)}for(let y=0;y<h;y++){push(y*w,-1);push(y*w+w-1,-1)}
 while(st.length){const p=st.pop(),x=p%w,y=(p/w)|0;if(x>0)push(p-1,p);if(x<w-1)push(p+1,p);if(y>0)push(p-w,p);if(y<h-1)push(p+w,p)}
 const a=new Uint8ClampedArray(w*h);for(let i=0;i<w*h;i++)a[i]=reg[i]?0:255;
 if(xo)bgClean(a,d,w,h,xo);
 if(shrink>0){const t=new Uint8ClampedArray(w*h);boxBlur1(a,t,w,h,shrink,true);boxBlur1(t,a,w,h,shrink,false);for(let i=0;i<w*h;i++)a[i]=a[i]>=250?255:0}
 if(soft>0){const t=new Uint8ClampedArray(w*h);boxBlur1(a,t,w,h,soft,true);boxBlur1(t,a,w,h,soft,false)}
 return{a,n:cols.length};
}
function applyBgMask(id,o,scale){const{a}=bgMask(id.data,id.width,id.height,o.tol,Math.round(o.soft*scale),Math.round(o.shrink*scale),{mode:o.mode,isl:o.isl,hole:o.hole,ref:Math.round((o.ref||0)*scale)});const d=id.data;for(let i=0;i<a.length;i++){const m=o.inv?255-a[i]:a[i];d[i*4+3]=d[i*4+3]*m/255}return id}
function bgRemoveDlg(){const l=AL();if(!l)return;const o={tol:30,soft:1,shrink:0,inv:false,asSel:false,isl:3,hole:.2,ref:2,mode:'gc'};const{c:src,s}=previewSrc(520);const pv=mk(src.width,src.height);const box=H('div',{class:'prev',style:'height:min(44vh,380px)'},pv);
 const draw=()=>{const id=cx(src).getImageData(0,0,src.width,src.height);applyBgMask(id,o,s);cx(pv).putImageData(id,0,0)};let t;const sch=()=>{clearTimeout(t);t=setTimeout(draw,80)};
 modal('✨ Hintergrund entfernen',[H('div',{style:'color:var(--dim);font-size:13px'},'Automatisch: Der Rand zählt als Hintergrund, die Bildmitte als Motiv – das Programm lernt die Farben beider und trennt sie sauber, auch bei Verläufen und Sternen. Das Motiv sollte in der Mitte liegen. Einfarbiger Hintergrund: schnelle Methode für ruhige Flächen. Feinarbeit danach mit Radierer, Magischem Radierer oder Pinsel bei „Transparenz schützen“.'),box,H('div',{class:'fr'},H('label',{},'Erkennung'),tgl([['gc','Automatisch (Farbmodell)'],['flood','Einfarbiger Hintergrund']],o,'mode',sch)),numRow('Toleranz (höher = mehr wird entfernt)',o,'tol',1,100,1,sch),numRow('Kante weich',o,'soft',0,12,1,sch),numRow('Kante einziehen',o,'shrink',0,12,1,sch),numRow('Kleine Inseln entfernen (Sterne, Staub) %',o,'isl',0,40,.5,sch),numRow('Kleine Löcher im Motiv füllen %',o,'hole',0,10,.1,sch),numRow('Kante verfeinern (Farbabgleich) px',o,'ref',0,12,1,sch),H('div',{class:'fr'},chk('Umkehren (Motiv entfernen)',o,'inv',sch),chk('Nur als Auswahl',o,'asSel'))],
  [['Abbrechen'],['Anwenden',()=>busy('Hintergrund wird entfernt…',()=>{tfCommit();const id=l.x.getImageData(0,0,S.w,S.h);
   if(o.asSel){const r=bgMask(id.data,S.w,S.h,o.tol,o.soft,o.shrink,{mode:o.mode,isl:o.isl,hole:o.hole,ref:o.ref}).a;const m=mk(S.w,S.h),mi=cx(m).createImageData(S.w,S.h);for(let i=0;i<r.length;i++){mi.data[i*4]=mi.data[i*4+1]=mi.data[i*4+2]=255;mi.data[i*4+3]=o.inv?255-r[i]:r[i]}cx(m).putImageData(mi,0,0);pushU(docE());setSel(maskToSel(m,o.soft>0));return}
   pushU([pxE(l.c)]);applyBgMask(id,o,1);l.x.putImageData(id,0,0);afterStroke();toast('Hintergrund entfernt')}),'pri']]);draw()}

/* ===================== Ebenen-Effekte ===================== */
function silhouette(c,col){const t=cloneC(c),g=cx(t);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,t.width,t.height);return t}
function fxDlg(kind){const l=AL();if(!l)return;const o=kind==='shadow'?{d:20,a:135,b:15,op:60}:kind==='stroke'?{w:8,op:100}:{b:25,op:80};
 const T={shadow:'Schlagschatten',stroke:'Kontur',glow:'Leuchten außen'}[kind];
 const rows=kind==='shadow'?[numRow('Abstand',o,'d',0,300,1),numRow('Winkel',o,'a',0,359,1),numRow('Weichheit',o,'b',0,100,1),numRow('Deckkraft %',o,'op',0,100,1)]:kind==='stroke'?[numRow('Breite',o,'w',1,100,1),numRow('Deckkraft %',o,'op',0,100,1)]:[numRow('Größe',o,'b',1,150,1),numRow('Deckkraft %',o,'op',0,100,1)];
 modal(T,[H('div',{style:'color:var(--dim);font-size:13px'},(kind==='shadow'?'Schatten in Schwarz':kind==='stroke'?'Kontur in der Vordergrundfarbe':'Leuchten in der Vordergrundfarbe')+' – wird als eigene Ebene unter „'+l.name+'“ angelegt.'),...rows],
  [['Abbrechen'],['Anwenden',()=>busy('Effekt wird berechnet…',()=>{tfCommit();const n=newLayer(l.name+' – '+T);const g=n.x;
   if(kind==='stroke'){const sil=silhouette(l.c,rgbStr(S.fg,1));const steps=Math.max(16,Math.round(o.w*2.5));for(let i=0;i<steps;i++){const a=i/steps*6.283;g.drawImage(sil,Math.cos(a)*o.w,Math.sin(a)*o.w)}for(let r=1;r<o.w;r+=Math.max(1,o.w/4)){for(let i=0;i<16;i++){const a=i/16*6.283;g.drawImage(sil,Math.cos(a)*r,Math.sin(a)*r)}}}
   else{const col=kind==='shadow'?'#000':rgbStr(S.fg,1);const sil=silhouette(l.c,col);const id=cx(sil).getImageData(0,0,S.w,S.h);const b=kind==='shadow'?o.b:o.b;if(b>0)blurRGBA(id.data,S.w,S.h,b);if(kind==='glow'){for(let i=3;i<id.data.length;i+=4)id.data[i]=Math.min(255,id.data[i]*1.8)}const t=mk(S.w,S.h);cx(t).putImageData(id,0,0);const rad=o.a*Math.PI/180;g.drawImage(t,kind==='shadow'?-Math.cos(rad)*o.d:0,kind==='shadow'?Math.sin(rad)*o.d:0)}
   n.op=o.op/100;pushU(docE());S.layers.splice(S.ai,0,n);S.ai++;afterChange(true)}),'pri']])}

/* ===================== Text ===================== */
const FONTS=[['sans-serif','Standard (Sans)'],['serif','Serif'],['monospace','Schreibmaschine'],['cursive','Handschrift'],['fantasy','Fantasy'],['Impact, sans-serif','Impact'],['Georgia, serif','Georgia'],['"Arial Black", sans-serif','Arial Black'],['"Comic Sans MS", cursive','Comic'],['"Times New Roman", serif','Times'],['"Courier New", monospace','Courier']];
function textDialog(p){const o=TO.text;const ta=H('textarea',{rows:3,style:'width:100%;font-size:18px',placeholder:'Dein Text…'});const fs=H('select',{onchange:e=>{o.font=e.target.value;pv()}},FONTS.map(([v,n])=>H('option',{value:v,selected:o.font===v},n)));
 const prev=H('div',{style:'background:var(--panel2);border-radius:10px;padding:10px;min-height:80px;overflow:hidden;white-space:pre-wrap;word-break:break-word'});
 const pv=()=>{prev.textContent=ta.value||'Vorschau';prev.style.font=`${o.italic?'italic ':''}${o.bold?'bold ':''}${Math.min(o.size,60)}px ${o.font}`;prev.style.color=rgbStr(S.fg,1);prev.style.textAlign=o.align;prev.style.webkitTextStroke=o.outline?`${Math.min(o.outline,4)}px ${rgbStr(S.bg,1)}`:'';prev.style.textShadow=o.shadow?'3px 3px 6px rgba(0,0,0,.6)':''};ta.addEventListener('input',pv);
 modal('Text einfügen',[ta,H('div',{class:'fr'},H('label',{},'Schrift'),fs,chk('Fett',o,'bold',pv),chk('Kursiv',o,'italic',pv)),numRow('Größe px',o,'size',6,1200,1,pv),H('div',{class:'fr'},H('label',{},'Ausrichtung'),tgl([['left','Links'],['center','Mitte'],['right','Rechts']],o,'align',pv)),numRow('Umriss (Hintergrundfarbe)',o,'outline',0,60,1,pv),H('div',{class:'fr'},chk('Schatten',o,'shadow',pv)),prev],
  [['Abbrechen'],['Einfügen',()=>{const txt=ta.value;if(!txt.trim())return false;const l=addLayer('Text: '+txt.slice(0,16));const g=l.x;g.font=`${o.italic?'italic ':''}${o.bold?'bold ':''}${o.size}px ${o.font}`;g.textAlign=o.align;g.textBaseline='top';const lines=txt.split('\n');const lh=o.size*1.2;
   if(o.shadow){g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=o.size*0.08;g.shadowOffsetX=g.shadowOffsetY=o.size*0.05}
   lines.forEach((ln,i)=>{if(o.outline){g.lineJoin='round';g.lineWidth=o.outline*2;g.strokeStyle=rgbStr(S.bg,1);g.strokeText(ln,p.x,p.y+i*lh)}});g.shadowColor='transparent';
   g.fillStyle=rgbStr(S.fg,S.fg[3]);lines.forEach((ln,i)=>g.fillText(ln,p.x,p.y+i*lh));thumbs();dirty();setTool('move');tfStart()},'pri']]);setTimeout(()=>ta.focus(),100);pv()}

/* ===================== Ebenen-Eigenschaften & Farbdialog ===================== */
function layerDlg(){const l=AL();if(!l)return;const o={op:Math.round(l.op*100),lockA:l.lockA,vis:l.vis};const nI=H('input',{type:'text',value:l.name,style:'width:260px'});const bs=H('select',{},BLENDS.map(([v,n])=>H('option',{value:v,selected:l.blend===v},n)));
 modal('Ebenen-Eigenschaften',[H('div',{class:'fr'},H('label',{},'Name'),nI),H('div',{class:'fr'},H('label',{},'Füllmethode'),bs),numRow('Deckkraft %',o,'op',0,100,1),H('div',{class:'fr'},chk('Sichtbar',o,'vis'),chk('Transparenz schützen',o,'lockA')),H('div',{class:'fr'},H('button',{onclick:()=>{closeModal();fxDlg('shadow')}},'Schlagschatten…'),H('button',{onclick:()=>{closeModal();fxDlg('stroke')}},'Kontur…'),H('button',{onclick:()=>{closeModal();fxDlg('glow')}},'Leuchten…'),H('button',{onclick:()=>{closeModal();selFromAlpha()}},'Motiv auswählen'))],
  [['Löschen',()=>delLayer(),'dang'],['Abbrechen'],['OK',()=>{pushU(docE());l.name=nI.value||l.name;l.blend=bs.value;l.op=o.op/100;l.lockA=o.lockA;l.vis=o.vis;renderLayers();dirty()},'pri']])}
function colorDlg(){const o={};const c=curC();const inp=H('input',{type:'color',value:toHex(c),style:'width:100%;height:120px;padding:0'});const pal=H('div',{class:'swatches',style:'grid-template-columns:repeat(8,1fr)'},PAL.concat(S.recent).map(hx=>H('div',{style:'background:'+hx+';height:34px',onclick:()=>{inp.value=hx}})));
 modal('Farbe wählen',[inp,pal],[['Abbrechen'],['Übernehmen',()=>{setColor(fromHex(inp.value));addRecent(curC())},'pri']])}
