/* ===================== ICC-Farbprofile (Farbmanagement) ===================== */
var ICC={list:[],db:null};
const D50=[0.9642,1,0.8249];
const SRGB_M=[[0.4360747,0.3850649,0.1430804],[0.2225045,0.7168786,0.0606169],[0.0139322,0.0971045,0.7141733]];
const sRGBlin=v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);
const sRGBenc=v=>v<=0.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-0.055;
function m3inv(m){const[a,b,c]=m[0],[d,e,f]=m[1],[g,h,i]=m[2];const A=e*i-f*h,B=-(d*i-f*g),C=d*h-e*g,det=a*A+b*B+c*C;return[[A/det,-(b*i-c*h)/det,(b*f-c*e)/det],[B/det,(a*i-c*g)/det,-(a*f-c*d)/det],[C/det,-(a*h-b*g)/det,(a*e-b*d)/det]]}
const m3v=(m,v)=>[m[0][0]*v[0]+m[0][1]*v[1]+m[0][2]*v[2],m[1][0]*v[0]+m[1][1]*v[1]+m[1][2]*v[2],m[2][0]*v[0]+m[2][1]*v[1]+m[2][2]*v[2]];
const SRGB_MI=m3inv(SRGB_M);
function xyz2lab(x){const f=t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116;const fx=f(x[0]/D50[0]),fy=f(x[1]/D50[1]),fz=f(x[2]/D50[2]);return[116*fy-16,500*(fx-fy),200*(fy-fz)]}
function lab2xyz(l){const fy=(l[0]+16)/116,fx=fy+l[1]/500,fz=fy-l[2]/200;const fi=t=>{const t3=t*t*t;return t3>216/24389?t3:(116*t-16)/(24389/27)};return[fi(fx)*D50[0],fi(fy)*D50[1],fi(fz)*D50[2]]}
/* ---- Parser ---- */
function iccParse(buf){const dv=new DataView(buf),u8=new Uint8Array(buf);const str=(o,n)=>String.fromCharCode(...u8.slice(o,o+n));
 if(buf.byteLength<132||str(36,4)!=='acsp')throw new Error('Keine gültige ICC-Datei');
 const P={cs:str(16,4).trim(),pcs:str(20,4).trim(),ver:u8[8],cls:str(12,4),tags:{}};const n=dv.getUint32(128);
 for(let i=0;i<n;i++){const o=132+i*12;P.tags[str(o,4)]={off:dv.getUint32(o+4),size:dv.getUint32(o+8)}}
 const s15=o=>dv.getInt32(o)/65536;
 const curveAt=(o)=>{const t=str(o,4);if(t==='curv'){const c=dv.getUint32(o+8);if(c===0)return{fn:x=>x,len:12};if(c===1){const g=dv.getUint16(o+12)/256;return{fn:x=>Math.pow(Math.max(0,x),g),len:14}}const tb=new Float32Array(c);for(let k=0;k<c;k++)tb[k]=dv.getUint16(o+12+k*2)/65535;return{fn:x=>{const p=Math.max(0,Math.min(1,x))*(c-1),i=Math.min(c-2,Math.floor(p)),f=p-i;return tb[i]+(tb[i+1]-tb[i])*f},len:12+2*c}}
  if(t==='para'){const ty=dv.getUint16(o+8);const np=[1,3,4,5,7][ty];const p=[];for(let k=0;k<np;k++)p.push(s15(o+12+k*4));const[g,a,b,c,d,e,f]=p;let fn;
   if(ty===0)fn=x=>Math.pow(Math.max(0,x),g);else if(ty===1)fn=x=>x>=-b/a?Math.pow(Math.max(0,a*x+b),g):0;else if(ty===2)fn=x=>x>=-b/a?Math.pow(Math.max(0,a*x+b),g)+c:c;else if(ty===3)fn=x=>x>=d?Math.pow(Math.max(0,a*x+b),g):c*x;else fn=x=>x>=d?Math.pow(Math.max(0,a*x+b),g)+e:c*x+f;return{fn,len:12+4*np}}
  throw new Error('Kurventyp '+t+' nicht unterstützt')};
 P.curveAt=curveAt;
 const xyzTag=k=>{const t=P.tags[k];if(!t)return null;return[s15(t.off+8),s15(t.off+12),s15(t.off+16)]};
 if(P.tags.rXYZ&&P.tags.rTRC){const r=xyzTag('rXYZ'),g=xyzTag('gXYZ'),b=xyzTag('bXYZ');P.mat=[[r[0],g[0],b[0]],[r[1],g[1],b[1]],[r[2],g[2],b[2]]];P.trc=['rTRC','gTRC','bTRC'].map(k=>curveAt(P.tags[k].off).fn);
  P.mati=m3inv(P.mat);P.trci=P.trc.map(fn=>{const N=4096,t=new Float32Array(N+1);for(let i=0;i<=N;i++)t[i]=fn(i/N);return y=>{if(y<=t[0])return 0;if(y>=t[N])return 1;let lo=0,hi=N;while(hi-lo>1){const m=(lo+hi)>>1;if(t[m]<y)lo=m;else hi=m}const f=(y-t[lo])/((t[hi]-t[lo])||1);return(lo+f)/N}})}
 if(P.tags.kTRC&&P.cs==='GRAY'){P.gtrc=curveAt(P.tags.kTRC.off).fn}
 P.lut=k=>{const t=P.tags[k];if(!t)return null;if(P['_'+k])return P['_'+k];const L=lutParse(dv,u8,t.off,P,curveAt);P['_'+k]=L;return L};
 P.desc=(()=>{const t=P.tags.desc;if(!t)return'';const ty=str(t.off,4);try{if(ty==='desc'){const n=dv.getUint32(t.off+8);return str(t.off+12,Math.max(0,n-1))}if(ty==='mluc'){const n=dv.getUint32(t.off+8);if(!n)return'';const len=dv.getUint32(t.off+20),off=dv.getUint32(t.off+24);let s='';for(let k=0;k<len;k+=2)s+=String.fromCharCode(dv.getUint16(t.off+off+k));return s}}catch(e){}return''})();
 return P}
function clutInterp(grid,inC,outC,data,v,out){/* multilineare Interpolation, v in 0..1 */
 const idx=[],fr=[];for(let i=0;i<inC;i++){const g=grid[i]-1,p=Math.max(0,Math.min(1,v[i]))*g;let k=Math.floor(p);if(k>=g)k=g-1;idx.push(k);fr.push(p-k)}
 const strides=new Array(inC);let s=outC;for(let i=inC-1;i>=0;i--){strides[i]=s;s*=grid[i]}
 for(let o=0;o<outC;o++)out[o]=0;const corners=1<<inC;
 for(let c=0;c<corners;c++){let w=1,off=0;for(let i=0;i<inC;i++){const bit=(c>>(inC-1-i))&1;w*=bit?fr[i]:1-fr[i];off+=(idx[i]+bit)*strides[i]}if(w===0)continue;for(let o=0;o<outC;o++)out[o]+=w*data[off+o]}return out}
function lutParse(dv,u8,o,P,curveAt){const ty=String.fromCharCode(...u8.slice(o,o+4));const inC=u8[o+8],outC=u8[o+9];const s15=a=>dv.getInt32(a)/65536;
 if(ty==='mft1'||ty==='mft2'){const g=u8[o+10];const M=[[s15(o+12),s15(o+16),s15(o+20)],[s15(o+24),s15(o+28),s15(o+32)],[s15(o+36),s15(o+40),s15(o+44)]];
  const b16=ty==='mft2';let p=o+48,ni=256,no=256;if(b16){ni=dv.getUint16(o+48);no=dv.getUint16(o+50);p=o+52}
  const rd=()=>{let v;if(b16){v=dv.getUint16(p)/65535;p+=2}else{v=u8[p]/255;p+=1}return v};
  const tabIn=[];for(let c=0;c<inC;c++){const t=new Float32Array(ni);for(let k=0;k<ni;k++)t[k]=rd();tabIn.push(t)}
  const npts=Math.pow(g,inC)*outC,cl=new Float32Array(npts);for(let k=0;k<npts;k++)cl[k]=rd();
  const tabOut=[];for(let c=0;c<outC;c++){const t=new Float32Array(no);for(let k=0;k<no;k++)t[k]=rd();tabOut.push(t)}
  const lk=(t,x)=>{const n=t.length,q=Math.max(0,Math.min(1,x))*(n-1),i=Math.min(n-2,Math.floor(q)),f=q-i;return t[i]+(t[i+1]-t[i])*f};
  const grid=new Array(inC).fill(g),tmp=new Float32Array(outC);
  return{inC,outC,legacy:b16,eval(v){let x=v;if(inC===3&&P._xyzIn){x=m3v(M,x)}x=x.map((a,i)=>lk(tabIn[i],a));clutInterp(grid,inC,outC,cl,x,tmp);return Array.from(tmp,(a,i)=>lk(tabOut[i],a))}}}
 if(ty==='mAB '||ty==='mBA '){const ob=dv.getUint32(o+12),om=dv.getUint32(o+16),oM=dv.getUint32(o+20),oc=dv.getUint32(o+24),oa=dv.getUint32(o+28);
  const curves=(off,n)=>{if(!off)return null;const r=[];let p=o+off;for(let i=0;i<n;i++){const c=curveAt(p);r.push(c.fn);p+=c.len;p+=(4-(c.len%4))%4}return r};
  const isAB=ty==='mAB ';const A=curves(oa,isAB?inC:outC),B=curves(ob,isAB?outC:inC),Mc=curves(oM,isAB?outC:inC);
  let mat=null;if(om){const q=o+om;mat=[[s15(q),s15(q+4),s15(q+8)],[s15(q+12),s15(q+16),s15(q+20)],[s15(q+24),s15(q+28),s15(q+32)]];mat.off=[s15(q+36),s15(q+40),s15(q+44)]}
  let cl=null;if(oc){const q=o+oc;const cin=isAB?inC:outC===0?0:inC,grid=[];/* CLUT: Eingänge = Kanäle vor der CLUT */const nIn=isAB?inC:inC;for(let i=0;i<nIn;i++)grid.push(u8[q+i]);const prec=u8[q+16];const nOut=isAB?outC:outC;const npts=grid.reduce((a,b)=>a*b,1)*nOut;const d=new Float32Array(npts);for(let k=0;k<npts;k++)d[k]=prec===1?u8[q+20+k]/255:dv.getUint16(q+20+2*k)/65535;cl={grid,d,nIn,nOut}}
  const ap=(cs,v)=>cs?v.map((a,i)=>cs[i](a)):v;const mx=v=>mat?[0,1,2].map(r=>mat[r][0]*v[0]+mat[r][1]*v[1]+mat[r][2]*v[2]+mat.off[r]):v;
  const tmp=new Float32Array(outC);const cv=v=>cl?Array.from(clutInterp(cl.grid,cl.nIn,cl.nOut,cl.d,v,tmp)):v;
  return{inC,outC,legacy:false,eval(v){if(isAB){let x=ap(A,v);x=cv(x);x=ap(Mc,x);x=mx(x);return ap(B,x)}let x=ap(B,v);x=mx(x);x=ap(Mc,x);x=cv(x);return ap(A,x)}}}
 throw new Error('Tabellentyp '+ty+' nicht unterstützt')}
/* PCS-Kodierung */
function pcsEnc(P,lut,xyz){/* XYZ(D50) -> normierte PCS-Werte für B2A */
 if(P.pcs==='Lab'){const l=xyz2lab(xyz);if(lut.legacy)return[l[0]/100*65280/65535,(l[1]+128)/255*65280/65535,(l[2]+128)/255*65280/65535];return[l[0]/100,(l[1]+128)/255,(l[2]+128)/255]}
 return xyz.map(v=>v*32768/65535)}
function pcsDec(P,lut,v){if(P.pcs==='Lab'){let l;if(lut.legacy)l=[v[0]*65535/65280*100,v[1]*65535/65280*255-128,v[2]*65535/65280*255-128];else l=[v[0]*100,v[1]*255-128,v[2]*255-128];return lab2xyz(l)}return v.map(x=>x*65535/32768)}
const INTENT={0:['A2B0','B2A0'],1:['A2B1','B2A1'],2:['A2B2','B2A2']};
function devToXYZ(P,v,intent){if(P.cs==='GRAY'&&P.gtrc){const y=P.gtrc(v[0]);return[y*D50[0],y,y*D50[2]]}const t=INTENT[intent]||INTENT[0];const L=P.lut(t[0])||P.lut('A2B0');if(L){P._xyzIn=false;return pcsDec(P,L,L.eval(v))}if(P.mat)return m3v(P.mat,v.map((a,i)=>P.trc[i](a)));throw new Error('Profil kann nicht gelesen werden (keine A2B/Matrix)')}
function xyzToDev(P,xyz,intent){const t=INTENT[intent]||INTENT[0];const L=P.lut(t[1])||P.lut('B2A0');if(L){P._xyzIn=P.pcs==='XYZ';return L.eval(pcsEnc(P,L,xyz))}if(P.mat){const lin=m3v(P.mati,xyz);return lin.map((a,i)=>P.trci[i](Math.max(0,Math.min(1,a))))}if(P.cs==='GRAY'&&P.gtrc){return[Math.pow(Math.max(0,xyz[1]),1/2.2)]}throw new Error('Profil kann nicht als Ziel benutzt werden (keine B2A/Matrix)')}
function srgbToXYZ(rgb){return m3v(SRGB_M,rgb.map(sRGBlin))}
function xyzToSrgb(x){return m3v(SRGB_MI,x).map(v=>sRGBenc(Math.max(0,Math.min(1,v))))}
/* Transformation als 3D-Tabelle (33³) – schnell auf große Bilder anwendbar */
function iccBuild(o){/* o:{src:Profil|null(sRGB), dst:Profil|null(sRGB), intent, proof:bool, bpc} */
 const N=33,T=new Float32Array(N*N*N*3);let i=0;
 for(let r=0;r<N;r++)for(let g=0;g<N;g++)for(let b=0;b<N;b++){const v=[r/(N-1),g/(N-1),b/(N-1)];
  let xyz=o.src?devToXYZ(o.src,v,o.intent):srgbToXYZ(v);let out;
  if(o.dst){const dev=xyzToDev(o.dst,xyz,o.intent);if(o.proof){const x2=devToXYZ(o.dst,dev.map(a=>Math.max(0,Math.min(1,a))),1);out=xyzToSrgb(x2)}else{if(dev.length!==3)throw new Error('Ziel ist kein RGB-Profil – für CMYK-Profile „Druckvorschau (Softproof)“ wählen');out=dev}}
  else out=xyzToSrgb(xyz);
  T[i++]=out[0];T[i++]=out[1];T[i++]=out[2]}return{N,T}}
function iccApplyData(d,X){const{N,T}=X,M=N-1,S1=N*N*3,S2=N*3;
 for(let i=0;i<d.length;i+=4){if(d[i+3]===0)continue;const r=d[i]/255*M,g=d[i+1]/255*M,b=d[i+2]/255*M;let r0=r|0,g0=g|0,b0=b|0;if(r0>=M)r0=M-1;if(g0>=M)g0=M-1;if(b0>=M)b0=M-1;const fr=r-r0,fg=g-g0,fb=b-b0;const o=r0*S1+g0*S2+b0*3;
  for(let c=0;c<3;c++){const c000=T[o+c],c001=T[o+3+c],c010=T[o+S2+c],c011=T[o+S2+3+c],c100=T[o+S1+c],c101=T[o+S1+3+c],c110=T[o+S1+S2+c],c111=T[o+S1+S2+3+c];
   const v=((c000*(1-fb)+c001*fb)*(1-fg)+(c010*(1-fb)+c011*fb)*fg)*(1-fr)+((c100*(1-fb)+c101*fb)*(1-fg)+(c110*(1-fb)+c111*fb)*fg)*fr;d[i+c]=v*255}}}
function iccApplyCanvas(cv,X){const g=cx(cv);for(let y=0;y<cv.height;y+=256){const hh=Math.min(256,cv.height-y),id=g.getImageData(0,y,cv.width,hh);iccApplyData(id.data,X);g.putImageData(id,0,y)}}
/* ---- Speicher ---- */
function iOpen(){return new Promise((res,rej)=>{try{const r=indexedDB.open('dtmIcc',1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{keyPath:'name'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function iTx(m,fn){const d=ICC.db||(ICC.db=await iOpen());return new Promise((res,rej)=>{const t=d.transaction('p',m),q=fn(t.objectStore('p'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})}
const _iccCache={};
async function iccLoadAll(){try{ICC.list=(await iTx('readonly',s=>s.getAll()))||[]}catch(e){ICC.list=[]}}
async function iccGet(name){if(!name)return null;if(_iccCache[name])return _iccCache[name];const r=ICC.list.find(x=>x.name===name)||await iTx('readonly',s=>s.get(name));if(!r)return null;const P=iccParse(r.buf);_iccCache[name]=P;return P}
async function iccAddFiles(files){let n=0;for(const f of files){try{const buf=await f.arrayBuffer();const P=iccParse(buf);const name=(P.desc||f.name.replace(/\.(icc|icm)$/i,'')).slice(0,80);const rec={name,file:f.name,cs:P.cs,pcs:P.pcs,cls:P.cls,buf};await iTx('readwrite',s=>s.put(rec));delete _iccCache[name];try{produce._k=null}catch(x){}n++}catch(e){toast(f.name+': '+e.message,4000)}}await iccLoadAll();if(n)toast(n+' Farbprofil(e) geladen');return n}
iccLoadAll();
const CLSN={mntr:'Bildschirm',prtr:'Drucker',scnr:'Scanner/Kamera',spac:'Farbraum',link:'Geräteverknüpfung',abst:'Abstrakt',nmcl:'Sonderfarben'};
function iccOptions(filter){return[['','sRGB (Standard)'],...ICC.list.filter(r=>!filter||filter(r)).map(r=>[r.name,r.name+' · '+r.cs+(CLSN[r.cls]?' · '+CLSN[r.cls]:'')])]}
function iccMgrDlg(){const list=H('div',{style:'display:flex;flex-direction:column;gap:6px;max-height:42vh;overflow:auto'});
 const render=()=>{list.innerHTML='';if(!ICC.list.length)list.append(H('div',{style:'color:var(--dim)'},'Noch keine Profile. ICC/ICM-Dateien bekommst du vom Druckerhersteller, Papier-/Folienhersteller oder DTF-Tintenlieferanten.'));
  ICC.list.forEach(r=>list.append(H('div',{class:'fr',style:'justify-content:space-between;border:1px solid var(--line);border-radius:9px;padding:6px 10px'},H('div',{},H('b',{},r.name),H('div',{style:'color:var(--dim);font-size:12px'},r.file+' · '+r.cs+' → '+r.pcs+(CLSN[r.cls]?' · '+CLSN[r.cls]:''))),H('button',{onclick:async()=>{await iTx('readwrite',s=>s.delete(r.name));delete _iccCache[r.name];await iccLoadAll();render()}},'Entfernen'))))};render();
 modal('Farbprofile (ICC / ICM)',[H('div',{style:'display:flex;flex-direction:column;gap:10px'},H('div',{style:'color:var(--dim);font-size:13px;line-height:1.45'},'Lade die ICC-Profile deines Druckers, Papiers oder deiner DTF-Folie. Benutzt werden sie unter Filter → „ICC-Farbprofil anwenden“ und im Druck-Studio (Reiter „Tinten & Farbe“).'),
  H('div',{class:'fr'},H('button',{class:'pri',onclick:()=>{const i=H('input',{type:'file',multiple:true,accept:'.icc,.icm',onchange:async e=>{await iccAddFiles([...e.target.files]);render()}});i.click()}},'ICC-/ICM-Dateien laden …')),list)],[['Fertig']])}
function iccFilterDlg(pre){if(!hasDoc()){toast('Erst ein Bild öffnen');return}const o={src:'',dst:(pre&&pre.dst)||'',intent:(pre&&pre.intent)||0,mode:(pre&&pre.mode)||'conv'};let X=null,t=null;const{c:src}=previewSrc();const pv=mk(src.width,src.height);const box=H('div',{class:'prev',style:'height:min(36vh,320px)'},pv);const msg=H('div',{style:'font-size:12.5px;color:var(--dim)'});
 const sel=(k,opts)=>{const e=H('select',{onchange:ev=>{o[k]=ev.target.value;sched()}},...opts.map(([v,l])=>H('option',{value:v,selected:String(o[k])===String(v)},l)));return e};
 const draw=async()=>{try{const sP=await iccGet(o.src),dP=await iccGet(o.dst);if(!sP&&!dP&&o.mode!=='proof'){msg.textContent='Quelle und Ziel sind sRGB – keine Änderung.';X=null}else{X=iccBuild({src:sP,dst:dP,intent:+o.intent,proof:o.mode==='proof'});msg.textContent=o.mode==='proof'?'Vorschau: so ungefähr sieht das Bild gedruckt aus. Beim Anwenden wird diese Simulation ins Bild gerechnet.':'Bild wird in den Zielfarbraum umgerechnet. Danach im Druckertreiber das Farbmanagement ausschalten („Keine Farbkorrektur“).'}
   const g=cx(pv);g.clearRect(0,0,pv.width,pv.height);g.drawImage(src,0,0);if(X)iccApplyCanvas(pv,X)}catch(e){msg.textContent=e.message;msg.style.color='var(--danger)';X=null}};
 const sched=()=>{msg.style.color='var(--dim)';clearTimeout(t);t=setTimeout(draw,60)};
 modal('ICC-Farbprofil anwenden',[box,H('div',{class:'fr'},H('label',{},'Art'),tgl([['conv','In Profil umwandeln'],['proof','Druckvorschau (Softproof)']],o,'mode',sched)),
  H('div',{class:'fr'},H('label',{},'Quelle (Bild ist in)'),sel('src',iccOptions(r=>r.cs==='RGB'))),H('div',{class:'fr'},H('label',{},'Ziel (Drucker/Papier)'),sel('dst',iccOptions())),
  H('div',{class:'fr'},H('label',{},'Umrechnung'),sel('intent',[[0,'Wahrnehmung (Fotos)'],[1,'Relativ farbmetrisch (Logos, Sonderfarben)'],[2,'Sättigung (Grafiken)']])),msg,H('div',{class:'fr'},H('button',{onclick:iccMgrDlg},'Profile verwalten …'))],
  [['Abbrechen'],['Anwenden',()=>{if(!X){toast('Erst Profile wählen');return false}busy('Farbprofil wird angewendet…',async()=>{const l=AL();pushU([pxE(l.c,{x0:0,y0:0,x1:S.w,y1:S.h})]);if(S.sel){const tmp=cloneC(l.c);iccApplyCanvas(tmp,X);const m=cloneC(tmp);const mg=cx(m);mg.globalCompositeOperation='destination-in';mg.drawImage(S.sel.m,0,0);l.x.save();l.x.globalCompositeOperation='destination-out';l.x.drawImage(S.sel.m,0,0);l.x.globalCompositeOperation='source-over';l.x.drawImage(m,0,0);l.x.restore()}else iccApplyCanvas(l.c,X);afterChange(true)})},'pri']]);draw()}
try{const fm=filterMenu;filterMenu=function(){const a=fm();const i=a.findIndex(x=>Array.isArray(x)&&x[0]==='Kurven…');a.splice(i>=0?i:1,0,['ICC-Farbprofil anwenden / Softproof…',()=>iccFilterDlg()]);return a}}catch(e){}
try{MENUS['Extras'].splice(2,0,['Farbprofile (ICC/ICM) laden…',()=>iccMgrDlg()]);buildMenubar()}catch(e){}
