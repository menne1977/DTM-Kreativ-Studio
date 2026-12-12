'use strict';
/* ===================== Grundlagen ===================== */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
function mk(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function cx(c){return c.getContext('2d')}
function cloneC(c){const n=mk(c.width,c.height);n.getContext('2d').drawImage(c,0,0);return n}
function H(tag,attrs,...kids){const e=document.createElement(tag);if(attrs)for(const k in attrs){const v=attrs[k];if(k==='class')e.className=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='style')e.style.cssText=v;else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}for(const k of kids.flat()){if(k==null||k===false)continue;e.append(k.nodeType?k:document.createTextNode(k))}return e}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function toast(t,ms=2200){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove('show'),ms)}
async function busy(txt,fn){$('#busyTxt').textContent=txt||'Bitte warten…';$('#busy').classList.add('show');await sleep(40);try{return await fn()}catch(e){console.error(e);toast('Fehler: '+(e.message||e))}finally{$('#busy').classList.remove('show')}}
const rgbStr=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a==null?c[3]:a})`;
const hex2=n=>(n|0).toString(16).padStart(2,'0');
const toHex=c=>'#'+hex2(c[0])+hex2(c[1])+hex2(c[2]);
function fromHex(h){h=h.replace('#','').trim();if(h.length===3)h=h.split('').map(x=>x+x).join('');if(!/^[0-9a-f]{6}$/i.test(h))return null;return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]}
function rgb2hsv(r,g,b){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;let h=0;if(d){if(M===r)h=((g-b)/d)%6;else if(M===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}return[h,M?d/M:0,M]}
function hsv2rgb(h,s,v){const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r,g,b;if(h<60)[r,g,b]=[c,x,0];else if(h<120)[r,g,b]=[x,c,0];else if(h<180)[r,g,b]=[0,c,x];else if(h<240)[r,g,b]=[0,x,c];else if(h<300)[r,g,b]=[x,0,c];else[r,g,b]=[c,0,x];return[Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)]}

/* ===================== Einstellungen ===================== */
const DEF={layout:'auto',perf:'auto',penOnly:false,pressSize:true,pressOpacity:false,gestures:true,longPick:true,pixelZoom:3,undoMax:20,big:false,left:false,theme:'dark',autosave:3,lock:false,showCursor:true,highQ:true};
let CFG={...DEF};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('dtmstudio.cfg')||'{}'))}catch(e){}
function saveCfg(){try{localStorage.setItem('dtmstudio.cfg',JSON.stringify(CFG))}catch(e){}}
function detectLayout(){const b=document.body,w=innerWidth,h=innerHeight;let ph=CFG.layout==='phone'||(CFG.layout!=='tablet'&&(Math.min(w,h)<600||(w<700&&h>w)));const was=b.classList.contains('phone');b.classList.toggle('phone',ph);b.classList.toggle('land',ph&&w>h);if(ph&&!was)b.classList.add('noside');if(!ph&&was)b.classList.remove('noside')}
function applyCfgUI(){const b=document.body;detectLayout();b.classList.toggle('big',!!CFG.big);b.classList.toggle('left',!!CFG.left);b.classList.toggle('light',CFG.theme==='light');b.classList.toggle('gray',CFG.theme==='gray');b.classList.toggle('locked',!!CFG.lock);readWS();setTimeout(resizeView,30)}

/* ===================== Icons ===================== */
const IC={
move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
hand:'<path d="M7 11V5.5a1.5 1.5 0 013 0V11M10 10V4a1.5 1.5 0 013 0v6M13 10V5a1.5 1.5 0 013 0v6M16 9.5a1.5 1.5 0 013 0V15a7 7 0 01-7 7h-1a7 7 0 01-5.6-2.8L3 15.5a1.6 1.6 0 012.4-2L7 15v-4"/>',
rsel:'<rect x="4" y="5" width="16" height="14" rx="1" stroke-dasharray="3 2.5"/>',
esel:'<ellipse cx="12" cy="12" rx="8.5" ry="7" stroke-dasharray="3 2.5"/>',
lasso:'<path d="M12 4c5 0 9 2.2 9 5s-4 5-9 5-9-2.2-9-5 4-5 9-5z" stroke-dasharray="3 2.5"/><path d="M6.5 13.5c-1.5 2 0 4 2 3.5s1.5 3-.5 4"/>',
wand:'<path d="M4 20L15 9M17 3v4M15 5h4M20 10v2M19 11h2M11 4v2M10 5h2"/>',
brush:'<path d="M9.5 14.5c-2 0-3.5 1.5-3.5 3.5 0 1.5-1 2-2 2 1.5 1.5 6 1.5 7.5-.5 1-1.3.8-3.3-2-5zM10.5 13.5l9-9a1.4 1.4 0 012 2l-9 9"/>',
pencil:'<path d="M4 20l1-5L16 4l4 4L9 19l-5 1zM14 6l4 4"/>',
eraser:'<path d="M8 20h12M4.5 15.5l9-9 5.5 5.5-8 8H8.5zM9 11l5.5 5.5"/>',
mag:'<path d="M8 20h7M4.5 15.5l7-7 5 5-6.5 6.5H8.5z"/><path d="M18 3v4M16 5h4M21 9v2M20 10h2"/>',
fill:'<path d="M5 11l7-7 7 7-7 7zM5 11h14M20 15s2 2.5 2 4a2 2 0 01-4 0c0-1.5 2-4 2-4z"/>',
grad:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14"/><path d="M11 5v14" opacity=".65"/><path d="M15 5v14" opacity=".35"/>',
shape:'<rect x="3" y="10" width="10" height="10" rx="1"/><circle cx="16" cy="8" r="5"/>',
text:'<path d="M5 7V4h14v3M12 4v16M9 20h6"/>',
drop:'<path d="M14 4l6 6-2 2-6-6zM13 7l-8 8-1 5 5-1 8-8"/>',
smudge:'<path d="M8 13V5a2 2 0 014 0v6l5 1a2 2 0 011.6 2.4l-1 5a2 2 0 01-2 1.6H11a3 3 0 01-2.4-1.2L5 15"/>',
blur:'<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/><path d="M9 15a3 3 0 003 3" opacity=".6"/>',
dodge:'<circle cx="14" cy="9" r="5"/><path d="M10.5 12.5L4 19"/>',
burn:'<path d="M5 19c0-7 4.5-12 10-12 2.5 0 4 1.3 4 3s-3 2.2-3 4.2 2 2 2 4.8"/><circle cx="12.5" cy="13" r="2.4"/>',
clone:'<path d="M9 3h6v5l2.5 3.5h-11L9 8zM5 14h14v3H5zM7 20.5h10"/>',
undo:'<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/>',
redo:'<path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3"/>',
plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
zin:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/>',
zout:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M7.5 10.5h6"/>',
fit:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
eyeoff:'<path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6C3.6 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2"/>',
trash:'<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
up:'<path d="M12 19V5M6 11l6-6 6 6"/>',down:'<path d="M12 5v14M6 13l6 6 6-6"/>',
merge:'<path d="M7 4v5l5 5 5-5V4M12 14v6"/>',
img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
side:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
focus:'<path d="M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5"/><circle cx="12" cy="12" r="3"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M5 12l5 5 9-10"/>',
more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
flipH:'<path d="M12 3v18M8 7L3 12l5 5zM16 7l5 5-5 5z"/>',flipV:'<path d="M3 12h18M7 8l5-5 5 5zM7 16l5 5 5-5z"/>',
rotL:'<path d="M4 4v6h6M4.5 15a8 8 0 102-9.5L4 10"/>',rotR:'<path d="M20 4v6h-6M19.5 15a8 8 0 11-2-9.5L20 10"/>',
sym:'<path d="M12 2v20" stroke-dasharray="2 2"/><path d="M9 7c-3 1-5 4-4 8M15 7c3 1 5 4 4 8"/>',
back:'<path d="M15 5l-7 7 7 7"/>',
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',ai:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 15l1.5-6h3L15 15M9.8 12.5h4.4"/><path d="M2 9h2M2 15h2M20 9h2M20 15h2M9 2v2M15 2v2M9 20v2M15 20v2"/>'
};
const icon=n=>`<svg viewBox="0 0 24 24">${IC[n]||''}</svg>`;

/* ===================== Zustand ===================== */
const S={w:0,h:0,dpi:300,name:'Unbenannt',projId:null,layers:[],ai:0,zoom:1,vx:0,vy:0,tool:'brush',
 fg:[25,25,30,1],bg:[255,255,255,1],editBg:false,sel:null,sym:false,cursor:null,recent:[],changed:false,clip:null};
let LID=1;
const SC={c:mk(1,1)};SC.x=cx(SC.c); // Strich-Puffer
const SCR={c:mk(1,1)};SCR.x=cx(SCR.c); // Komposit-Puffer
let strokeOn=false;
function auxResize(){SC.c.width=S.w;SC.c.height=S.h;SCR.c.width=S.w;SCR.c.height=S.h}
function newLayer(name,w=S.w,h=S.h){const c=mk(w,h);return{id:LID++,name:name||('Ebene '+LID),c,x:cx(c),vis:true,op:1,blend:'source-over',lockA:false,thumb:null}}
const AL=()=>S.layers[S.ai];
const hasDoc=()=>S.w>0&&S.layers.length>0;

/* ===================== Rückgängig ===================== */
let UNDO=[],REDO=[];
function pxE(c,r){if(r){const x=Math.max(0,Math.floor(r.x0)),y=Math.max(0,Math.floor(r.y0)),x1=Math.min(c.width,Math.ceil(r.x1)),y1=Math.min(c.height,Math.ceil(r.y1));if(x1>x&&y1>y&&(x1-x)*(y1-y)<c.width*c.height*0.85){const d=mk(x1-x,y1-y);cx(d).drawImage(c,x,y,x1-x,y1-y,0,0,x1-x,y1-y);return{t:'px',c,d,r:{x,y,w:x1-x,h:y1-y}}}}return{t:'px',c,d:cloneC(c)}}
function docE(){return{t:'doc',ls:S.layers.map(l=>({l,c:l.c,name:l.name,vis:l.vis,op:l.op,blend:l.blend,lockA:l.lockA,parts:l.parts,txt:l.txt})),ai:S.ai,w:S.w,h:S.h,dpi:S.dpi,sel:S.sel}}
function pushU(entries,key){
 if(!Array.isArray(entries))entries=[entries];
 const now=Date.now();
 if(key&&UNDO.length&&UNDO[UNDO.length-1].key===key&&now-UNDO[UNDO.length-1].tm<1500){UNDO[UNDO.length-1].tm=now;return}
 entries.key=key;entries.tm=now;UNDO.push(entries);REDO=[];while(UNDO.length>CFG.undoMax)UNDO.shift();S.changed=true;updUndoBtns();
}
function applyE(arr){const inv=[];for(let i=arr.length-1;i>=0;i--){const e=arr[i];if(e.t==='px'){const g=cx(e.c);g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;if(e.r){const r=e.r;inv.push(pxE(e.c,{x0:r.x,y0:r.y,x1:r.x+r.w,y1:r.y+r.h}));g.globalCompositeOperation='source-over';g.clearRect(r.x,r.y,r.w,r.h);g.drawImage(e.d,r.x,r.y)}else{inv.push(pxE(e.c));g.globalCompositeOperation='copy';g.drawImage(e.d,0,0)}g.restore()}else{inv.push(docE());const sz=e.w!==S.w||e.h!==S.h;S.layers=e.ls.map(o=>{const l=o.l;l.c=o.c;l.x=cx(o.c);l.name=o.name;l.vis=o.vis;l.op=o.op;l.blend=o.blend;l.lockA=o.lockA;l.parts=o.parts;l.txt=o.txt;return l});S.ai=clamp(e.ai,0,S.layers.length-1);S.w=e.w;S.h=e.h;S.dpi=e.dpi;setSel(e.sel);if(sz)auxResize()}}inv.reverse();return inv}
function undo(){tfCommit();if(!UNDO.length){toast('Nichts mehr rückgängig');return}const e=UNDO.pop();REDO.push(applyE(e));afterChange(true)}
function redo(){tfCommit();if(!REDO.length){toast('Nichts zum Wiederholen');return}const e=REDO.pop();UNDO.push(applyE(e));afterChange(true)}
function updUndoBtns(){$('#bUndo').disabled=!UNDO.length;$('#bRedo').disabled=!REDO.length}
function afterChange(all){S.changed=true;updUndoBtns();renderLayers();thumbs(all);dirty();updDocInfo()}

/* ===================== Ansicht ===================== */
const view=$('#view');const vg=view.getContext('2d');let DPR=1,SW=0,SH=0,stageRect=null;
let checker=null;
function lowEnd(){return (navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency||8)<=4}
function perfCap(){return CFG.perf==='fast'?1:CFG.perf==='mid'?1.5:CFG.perf==='sharp'?2:(lowEnd()?1.25:((navigator.deviceMemory||8)<=4?1.5:2))}
let WS='#0e0f11';function readWS(){try{WS=getComputedStyle(document.body).getPropertyValue('--ws').trim()||'#0e0f11'}catch(e){}}
function mkChecker(){const c=mk(16,16),g=cx(c);g.fillStyle='#fff';g.fillRect(0,0,16,16);g.fillStyle='#d4d4d8';g.fillRect(0,0,8,8);g.fillRect(8,8,8,8);checker=vg.createPattern(c,'repeat')}
function resizeView(){const st=$('#stage');DPR=Math.min(window.devicePixelRatio||1,perfCap());SW=st.clientWidth;SH=st.clientHeight;view.width=Math.max(1,SW*DPR);view.height=Math.max(1,SH*DPR);stageRect=st.getBoundingClientRect();mkChecker();dirty()}
let _sched=false,_full=true,_reg=null,_creg=null,_hqT=null,_lowQ=false;
function sched(){if(!_sched){_sched=true;requestAnimationFrame(render)}}
function dirty(){_full=true;sched()}
function uni(a,x0,y0,x1,y1){if(!a)return{x0,y0,x1,y1};if(x0<a.x0)a.x0=x0;if(y0<a.y0)a.y0=y0;if(x1>a.x1)a.x1=x1;if(y1>a.y1)a.y1=y1;return a}
function dirtyDoc(x0,y0,x1,y1){_reg=uni(_reg,x0,y0,x1,y1);sched()}
function dirtyComp(x0,y0,x1,y1){_creg=uni(_creg,x0,y0,x1,y1);dirtyDoc(x0,y0,x1,y1)}
function interact(){if(!_lowQ){_lowQ=true}clearTimeout(_hqT);_hqT=setTimeout(function f(){if(strokeOn||act||GEST){_hqT=setTimeout(f,200);return}_lowQ=false;dirty()},260)}
function fitView(){if(!hasDoc())return;const m=42;const z=Math.min((SW-m*2)/S.w,(SH-m*2)/S.h);S.zoom=clamp(z,0.02,32);S.vx=(SW-S.w*S.zoom)/2;S.vy=(SH-S.h*S.zoom)/2;updZoom();dirty()}
function zoomAt(f,sx=SW/2,sy=SH/2){const dx=(sx-S.vx)/S.zoom,dy=(sy-S.vy)/S.zoom;S.zoom=clamp(S.zoom*f,0.02,32);S.vx=sx-dx*S.zoom;S.vy=sy-dy*S.zoom;updZoom();dirty()}
function zoomTo(z){zoomAt(z/S.zoom)}
function updZoom(){$('#zoomLbl').textContent=Math.round(S.zoom*100)+'%'}
const s2d=(sx,sy)=>({x:(sx-S.vx)/S.zoom,y:(sy-S.vy)/S.zoom});
const d2s=(x,y)=>({x:x*S.zoom+S.vx,y:y*S.zoom+S.vy});
function updDocInfo(){try{buildTabs()}catch(e){}$('#docinfo').textContent=hasDoc()?`${S.name}${S.changed?' •':''} — ${S.w}×${S.h}px · ${S.dpi}dpi`:'';$('#emptyHint').style.display=hasDoc()?'none':'flex'}
function setCursor(p){const c=S.cursor;if(c)dirtyDoc(c.x-c.r,c.y-c.r,c.x+c.r,c.y+c.r);if(p){const o=TO[S.tool];const r=((o&&o.size)||10)/2+6/S.zoom+2;S.cursor={x:p.x,y:p.y,r};dirtyDoc(p.x-r,p.y-r,p.x+r,p.y+r)}else S.cursor=null}

/* Strich-Komposit: nur der geänderte Bereich wird neu zusammengesetzt */
function composeInit(){const l=AL();if(!l)return;const g=SCR.x;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='copy';g.drawImage(l.c,0,0);g.globalCompositeOperation='source-over';_creg=null}
function composeRegion(l,r){
 const x=Math.max(0,Math.floor(r.x0)),y=Math.max(0,Math.floor(r.y0)),x1=Math.min(S.w,Math.ceil(r.x1)),y1=Math.min(S.h,Math.ceil(r.y1)),w=x1-x,h=y1-y;if(w<=0||h<=0)return;
 const t=S.tool,o=TO[t]||{},g=SCR.x,s=SC.x;
 if((S.sel&&!S.sel.soft)||t==='dodge'||t==='burn'){s.save();s.beginPath();s.rect(x,y,w,h);s.clip();s.globalCompositeOperation='destination-in';if(S.sel&&!S.sel.soft)s.drawImage(S.sel.m,0,0);if(t==='dodge'||t==='burn')s.drawImage(l.c,0,0);s.restore()}
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(x,y,w,h);g.drawImage(l.c,x,y,w,h,x,y,w,h);
 if(t==='dodge'||t==='burn'){g.globalCompositeOperation='soft-light'}
 else{g.globalAlpha=o.op==null?1:o.op;g.globalCompositeOperation=t==='eraser'?'destination-out':(l.lockA?'source-atop':'source-over')}
 g.drawImage(SC.c,x,y,w,h,x,y,w,h);g.restore();
}
function render(){
 _sched=false;const g=vg;
 if(strokeOn&&_creg&&hasDoc())composeRegion(AL(),_creg);_creg=null;
 const full=_full,reg=_reg;_full=false;_reg=null;
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 if(!hasDoc()){g.fillStyle=WS;g.fillRect(0,0,view.width,view.height);return}
 const z=S.zoom*DPR,ox=S.vx*DPR,oy=S.vy*DPR,rw=S.w*z,rh=S.h*z;
 g.save();
 let c0=0,c1=0,c2=view.width,c3=view.height;
 if(!full){if(!reg){g.restore();return}let x0=Math.floor(ox+reg.x0*z)-3,y0=Math.floor(oy+reg.y0*z)-3,x1=Math.ceil(ox+reg.x1*z)+3,y1=Math.ceil(oy+reg.y1*z)+3;x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(view.width,x1);y1=Math.min(view.height,y1);if(x1<=x0||y1<=y0){g.restore();return}g.beginPath();g.rect(x0,y0,x1-x0,y1-y0);g.clip();c0=x0;c1=y0;c2=x1;c3=y1}
 g.fillStyle=WS;g.fillRect(c0,c1,c2-c0,c3-c1);
 g.fillStyle='rgba(0,0,0,.45)';g.fillRect(ox+5*DPR,oy+5*DPR,rw,rh);
 g.fillStyle=checker;g.fillRect(ox,oy,rw,rh);
 g.setTransform(z,0,0,z,ox,oy);
 g.imageSmoothingEnabled=S.zoom<CFG.pixelZoom;try{g.imageSmoothingQuality=(_lowQ||!CFG.highQ)?'low':'high'}catch(e){}
 /* nur den sichtbaren/geänderten Dokumentbereich zeichnen */
 const sx=Math.max(0,Math.floor((c0-ox)/z)-2),sy=Math.max(0,Math.floor((c1-oy)/z)-2),sx1=Math.min(S.w,Math.ceil((c2-ox)/z)+2),sy1=Math.min(S.h,Math.ceil((c3-oy)/z)+2),sw=sx1-sx,sh=sy1-sy,vis=sw>0&&sh>0;
 if(vis)for(let i=0;i<S.layers.length;i++){const l=S.layers[i];if(!l.vis)continue;g.globalAlpha=l.op;g.globalCompositeOperation=l.blend;g.drawImage(i===S.ai&&strokeOn?SCR.c:l.c,sx,sy,sw,sh,sx,sy,sw,sh)}
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
 if(S.sel&&vis){g.drawImage(S.sel.tint,sx,sy,sw,sh,sx,sy,sw,sh)}
 g.setTransform(1,0,0,1,0,0);
 if(S.sel&&S.sel.bb){const b=S.sel.bb;dash(g,ox+b.x*z,oy+b.y*z,b.w*z,b.h*z)}
 if(selDraft)drawSelDraft(g,z,ox,oy);
 if(TF.on)drawTF(g);
 if(S.tool==='grad'&&gradDraft){const a=gradDraft;g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(ox+a.x0*z,oy+a.y0*z);g.lineTo(ox+a.x1*z,oy+a.y1*z);g.stroke();for(const[px,py]of[[a.x0,a.y0],[a.x1,a.y1]]){g.beginPath();g.arc(ox+px*z,oy+py*z,6,0,7);g.fillStyle='#fff';g.fill();g.strokeStyle='#000';g.stroke()}}
 if(S.tool==='clone'&&CLONE.src){const p=CLONE.src;g.strokeStyle='#fff';g.lineWidth=2;const X=ox+p.x*z,Y=oy+p.y*z;g.beginPath();g.moveTo(X-10,Y);g.lineTo(X+10,Y);g.moveTo(X,Y-10);g.lineTo(X,Y+10);g.stroke()}
 if(S.sym&&BRUSHY.has(S.tool)){g.strokeStyle='rgba(79,140,255,.7)';g.setLineDash([6,6]);g.lineWidth=1.5;g.beginPath();g.moveTo(ox+S.w/2*z,oy);g.lineTo(ox+S.w/2*z,oy+rh);g.stroke();g.setLineDash([])}
 if(S.cursor&&CFG.showCursor&&BRUSHY.has(S.tool)){const o=TO[S.tool];const r=Math.max(2,(o.size||10)/2*z);const X=ox+S.cursor.x*z,Y=oy+S.cursor.y*z;g.lineWidth=DPR*1.2;g.strokeStyle='rgba(0,0,0,.8)';g.beginPath();g.arc(X,Y,r+DPR,0,7);g.stroke();g.strokeStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(X,Y,r,0,7);g.stroke()}
 g.restore();
}
let antsOff=0;
function dash(g,x,y,w,h){g.lineWidth=1.5*DPR;g.setLineDash([6*DPR,5*DPR]);g.strokeStyle='#000';g.lineDashOffset=antsOff;g.strokeRect(x,y,w,h);g.strokeStyle='#fff';g.lineDashOffset=antsOff+5.5*DPR;g.strokeRect(x,y,w,h);g.setLineDash([])}
setInterval(()=>{if(S.sel&&S.sel.bb&&hasDoc()&&!strokeOn&&!act&&!GEST){antsOff=(antsOff+2)%22;const b=S.sel.bb,m=4/S.zoom;dirtyDoc(b.x-m,b.y-m,b.x+b.w+m,b.y+b.h+m)}},200);
