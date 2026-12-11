
/* ===================== Zeichentablett: Pad zeichnet, PC rechnet (WLAN) ===================== */
var PAD_PORT=47800;
const padHex2rgb=h=>{h=String(h||'').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0;return[(n>>16)&255,(n>>8)&255,n&255]};

/* -------------------- PC-Seite (Windows / Mac) -------------------- */
var PADH={on:false,conn:0,names:[],full:true,reg:null,sending:false,again:false,last:0,tm:null,max:2048,stateStr:'',docKey:'',dlg:false};
var PDK=(window.dtmDesktop&&window.dtmDesktop.pad)||null;
if(PDK){
 PDK.onEvent(m=>{
  if(m.t==='connected'){PADH.conn=m.n;if(m.screen&&m.screen.w)PADH.max=Math.max(1024,Math.min(2560,Math.max(m.screen.w,m.screen.h)));PADH.full=true;PADH.stateStr='';PADH.docKey='';toast('📲 Zeichentablett verbunden: '+m.name,3000);padHostRefresh();padPush();padState();return}
  if(m.t==='disconnected'){PADH.conn=m.n;toast('📲 Zeichentablett getrennt',2500);padHostRefresh();return}
  if(m.t==='need'){PADH.full=true;PADH.stateStr='';padPush();padState();return}
  if(m.t==='down'||m.t==='move'||m.t==='up'){padInput(m);return}
  try{
   if(m.t==='tool'&&TNAME[m.v]){setTool(m.v)}
   else if(m.t==='size'&&TO[S.tool]&&'size' in TO[S.tool]){TO[S.tool].size=Math.max(1,Math.min(1000,+m.v||1));renderOpts();renderFocusBar&&renderFocusBar()}
   else if(m.t==='op'&&TO[S.tool]&&'op' in TO[S.tool]){TO[S.tool].op=Math.max(.01,Math.min(1,+m.v||1));renderOpts()}
   else if(m.t==='color'){setColor(padHex2rgb(m.v));addRecent&&addRecent(S.fg)}
   else if(m.t==='undo'){undo()}
   else if(m.t==='redo'){redo()}
   else if(m.t==='pick'&&hasDoc()){const c=sampleColor(m.x,m.y);if(c)setColor(c)}
  }catch(e){console.warn('Pad',e)}
  padState()});
}
var PADA=null;
function padP(x,y,pr){return{x,y,pr:pr>0?pr:1,sx:S.vx+x*S.zoom,sy:S.vy+y*S.zoom}}
function padInput(m){if(!hasDoc())return;try{stageRect=$('#stage').getBoundingClientRect()}catch(e){}
 try{
  if(m.t==='down'){if(act&&act.id!=='pad')return;if(act&&act.id==='pad'){toolUp(PADA,{pointerType:'pen'});act=null}
   const p=padP(m.x,m.y,m.pr);PADA=p;act={id:'pad',kind:null,p0:p,pen:true};toolDown(p,{pointerType:'pen'});dirty();return}
  if(!act||act.id!=='pad')return;
  if(m.t==='move'){if(longT){clearTimeout(longT);longT=null}for(const q of m.pts||[]){const p=padP(q[0],q[1],q[2]);PADA=p;toolMove(p,{pointerType:'pen'})}return}
  if(m.t==='up'){clearTimeout(longT);longT=null;toolUp(PADA,{pointerType:'pen'});act=null}
 }catch(e){console.warn('Pad-Eingabe',e);act=null}}
/* Änderungen am Bild mitschneiden und als Bildausschnitte an das Pad schicken */
var _padRender0=render;
render=function(){const f=_full,r=_reg;_padRender0();if(!PADH.conn)return;
 if(f){PADH.full=true;padPush();return}if(!r)return;
 /* laufende Auswahl-Ameisen ändern das Bild nicht */
 const b=S.sel&&S.sel.bb;if(b&&!strokeOn&&!act){const m=4/S.zoom,e=1e-6;if(Math.abs(r.x0-(b.x-m))<e&&Math.abs(r.y0-(b.y-m))<e&&Math.abs(r.x1-(b.x+b.w+m))<e&&Math.abs(r.y1-(b.y+b.h+m))<e)return}
 PADH.reg=uni(PADH.reg,r.x0,r.y0,r.x1,r.y1);padPush()};
function padBlob(c,q){return new Promise(res=>c.toBlob(b=>res(b),'image/jpeg',q))}
async function padPush(){
 if(!PDK||!PADH.conn)return;
 if(PADH.sending){PADH.again=true;return}
 const wait=PADH.last+60-Date.now();if(wait>0){if(!PADH.tm)PADH.tm=setTimeout(()=>{PADH.tm=null;padPush()},wait);return}
 if(!hasDoc()){if(PADH.docKey!=='none'){PADH.docKey='none';PDK.send({t:'nodoc'})}return}
 const key=S.w+'x'+S.h;if(key!==PADH.docKey){PADH.docKey=key;PADH.full=true;padState(true)}
 const k=Math.min(1,PADH.max/Math.max(S.w,S.h)),MW=Math.max(1,Math.round(S.w*k)),MH=Math.max(1,Math.round(S.h*k));
 let x0,y0,x1,y1,full=PADH.full;
 if(full){x0=0;y0=0;x1=MW;y1=MH}
 else if(PADH.reg){const r=PADH.reg;x0=Math.max(0,Math.floor(r.x0*k)-2);y0=Math.max(0,Math.floor(r.y0*k)-2);x1=Math.min(MW,Math.ceil(r.x1*k)+2);y1=Math.min(MH,Math.ceil(r.y1*k)+2)}
 else return;
 const keepReg=PADH.reg;PADH.full=false;PADH.reg=null;
 if(x1<=x0||y1<=y0)return;
 const tw=x1-x0,th=y1-y0;
 PADH.sending=true;PADH.last=Date.now();
 try{
  const c=mk(tw,th),g=cx(c);g.fillStyle='#fff';g.fillRect(0,0,tw,th);g.imageSmoothingQuality='high';
  const sx=x0/k,sy=y0/k,sw=tw/k,sh=th/k;
  for(let i=0;i<S.layers.length;i++){const l=S.layers[i];if(!l.vis)continue;g.globalAlpha=l.op;g.globalCompositeOperation=l.blend;g.drawImage(i===S.ai&&strokeOn?SCR.c:l.c,sx,sy,sw,sh,0,0,tw,th)}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  const b=await padBlob(c,full?.85:.9);
  const r=await PDK.frame({t:'tile',x:x0,y:y0,w:tw,h:th,W:MW,H:MH,k,full},new Uint8Array(await b.arrayBuffer()));
  if(r&&r.busy){if(full)PADH.full=true;else PADH.reg=keepReg?uni(PADH.reg,keepReg.x0,keepReg.y0,keepReg.x1,keepReg.y1):PADH.reg;setTimeout(padPush,120)}
 }catch(e){console.warn('Pad-Bild',e)}
 finally{PADH.sending=false;if(PADH.again||PADH.reg||PADH.full){PADH.again=false;setTimeout(padPush,0)}}}
function padState(force){if(!PDK||!PADH.conn)return;const o=TO[S.tool]||{};
 const st={t:'state',tool:S.tool,size:o.size==null?null:o.size,op:o.op==null?null:o.op,color:hexOf(S.fg),w:hasDoc()?S.w:0,h:hasDoc()?S.h:0,name:hasDoc()?(S.name||''):'',canUndo:true};
 const js=JSON.stringify(st);if(!force&&js===PADH.stateStr)return;PADH.stateStr=js;PDK.send(st)}
setInterval(()=>{if(PADH.conn){padState();if(hasDoc()&&S.w+'x'+S.h!==PADH.docKey)padPush()}},400);

function padHostRefresh(){if(PADH.dlg&&$('#modalWrap').classList.contains('show')&&document.getElementById('padHostBox'))padHostDlg()}
async function padHostDlg(){
 if(!PDK){padClientOpen();return}
 const st=await PDK.start();
 if(st.error){modal('📲 Zeichentablett',[H('div',{style:'color:var(--danger)'},st.error)],[['OK',null,'pri']]);return}
 PADH.on=true;PADH.dlg=true;
 const big=t=>H('div',{style:'font-size:30px;font-weight:700;letter-spacing:2px;font-variant-numeric:tabular-nums'},t);
 const ipBox=H('div',{style:'display:flex;flex-direction:column;gap:4px'},...(st.ips.length?st.ips.map((a,i)=>H('div',{style:i?'color:var(--dim);font-size:13px':''},i?a.ip+'  ('+a.name+')':big(a.ip))):[H('div',{style:'color:var(--danger)'},'Kein Netzwerk gefunden – ist der PC im WLAN oder per Kabel am Router?')]));
 modal('📲 Pad als Zeichentablett',[H('div',{id:'padHostBox',style:'display:flex;flex-direction:column;gap:12px'},
  H('div',{style:'color:var(--dim);font-size:13px'},'Am Pad die DTM-App öffnen → Extras → „📲 Als Zeichentablett für PC“ (oder auf dem Startbildschirm). Dort „PC suchen“ tippen oder die Adresse eingeben, dann den Code.'),
  H('div',{style:'display:flex;gap:28px;flex-wrap:wrap'},H('div',{},H('div',{style:'color:var(--dim);font-size:12px'},'Adresse des PCs'),ipBox),H('div',{},H('div',{style:'color:var(--dim);font-size:12px'},'Code'),big(st.code))),
  H('div',{style:'font-size:14px'},st.clients.length?'✅ Verbunden: '+st.clients.join(', '):'⏳ Warte auf das Pad …'),
  H('div',{style:'color:var(--dim);font-size:12px'},'Pad und PC müssen im selben WLAN sein (oder Pad als Hotspot / per USB-Tethering). Fragt Windows nach der Firewall, „Zugriff zulassen“ für private Netzwerke wählen.'))],
  [['Verbindung ausschalten',async()=>{await PDK.stop();PADH.on=false;PADH.conn=0;PADH.dlg=false;toast('Zeichentablett ausgeschaltet')},'dang'],['Schließen',()=>{PADH.dlg=false},'pri']])}

/* -------------------- Pad-Seite (Tablet / Handy) -------------------- */
var PADC=null;
const PAD_TOOLS=[['brush','Pinsel'],['pencil','Bleistift'],['eraser','Radierer'],['smudge','Wischfinger'],['blur','Weichzeichner'],['fill','Füllen'],['drop','Pipette'],['lasso','Lasso'],['rsel','Rechteck'],['move','Verschieben']];
const PAD_COLS=['#000000','#ffffff','#7f7f7f','#e53935','#fb8c00','#fdd835','#43a047','#00acc1','#1e88e5','#5e35b1','#d81b60','#6d4c41'];
function padLs(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function padClientOpen(){
 const o={ip:padLs('dtmPadHost')||'',code:''};let found=[];
 const ipIn=H('input',{type:'text',inputmode:'decimal',value:o.ip,placeholder:'z. B. 192.168.178.20',style:'width:100%',oninput:e=>{o.ip=e.target.value.trim()}});
 const codeIn=H('input',{type:'text',inputmode:'numeric',maxlength:4,placeholder:'4 Ziffern',style:'width:120px;font-size:20px;letter-spacing:3px',oninput:e=>{o.code=e.target.value.replace(/\D/g,'')}});
 const list=H('div',{style:'display:flex;flex-direction:column;gap:6px'});const stat=H('div',{style:'color:var(--dim);font-size:13px;min-height:18px'});
 let tok=0;const search=async()=>{const my=++tok;stat.textContent='Suche im WLAN …';list.innerHTML='';const f=await padScan(o.ip,n=>{if(my===tok)stat.textContent='Suche im WLAN … '+n+' %'});if(my!==tok)return;found=f;
  stat.textContent=found.length?'Gefunden – antippen:':'Kein PC gefunden. Läuft am PC Extras → „Pad als Zeichentablett“? Sonst die Adresse vom PC eintippen.';
  for(const f of found)list.append(H('button',{onclick:()=>{o.ip=f.ip;ipIn.value=f.ip;codeIn.focus()}},'🖥 '+f.name+'  ('+f.ip+')'));
  if(found.length===1&&!o.ip){o.ip=found[0].ip;ipIn.value=o.ip}};
 modal('📲 Als Zeichentablett für den PC',[H('div',{style:'display:flex;flex-direction:column;gap:12px'},
  H('div',{style:'color:var(--dim);font-size:13px'},'Am PC (Windows oder Mac) im DTM Kreativ-Studio: Extras → „📲 Pad als Zeichentablett“. Dort stehen Adresse und Code. Pad und PC müssen im selben WLAN sein.'),
  H('div',{class:'fr'},H('button',{class:'pri',onclick:search},'🔍 PC suchen'),stat),list,
  H('div',{class:'fr'},H('label',{},'Adresse des PCs'),ipIn),H('div',{class:'fr'},H('label',{},'Code'),codeIn))],
  [['Abbrechen'],['Verbinden',()=>{if(!o.ip){toast('Bitte die Adresse des PCs eingeben oder suchen');return false}if(o.code.length!==4){toast('Bitte den 4-stelligen Code vom PC eingeben');return false}padLs('dtmPadHost',o.ip);closeModal();padConnect(o.ip,o.code);return false},'pri']]);
 if(!o.ip)setTimeout(search,200)}
async function padScan(hint,prog){
 let base='';try{if(window.AndroidBridge&&AndroidBridge.localIp)base=AndroidBridge.localIp()||''}catch(e){}
 if(!base&&/^\d+\.\d+\.\d+\.\d+$/.test(hint||''))base=hint;
 const bases=new Set();if(base)bases.add(base.split('.').slice(0,3).join('.'));if(!bases.size)['192.168.178','192.168.0','192.168.1','192.168.2','10.0.0','172.20.10','192.168.43'].forEach(b=>bases.add(b));
 const ips=[];for(const b of bases)for(let i=1;i<255;i++)ips.push(b+'.'+i);
 const out=[];let done=0,idx=0;
 const one=async ip=>{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),1500);try{const r=await fetch('http://'+ip+':'+PAD_PORT+'/dtm',{signal:ac.signal,cache:'no-store'});const j=await r.json();if(j&&j.app)out.push({ip,name:j.name||ip})}catch(e){}finally{clearTimeout(t);done++;prog&&prog(Math.round(done/ips.length*100))}};
 await Promise.all(Array.from({length:48},async()=>{while(idx<ips.length)await one(ips[idx++])}));
 return out}
function padConnect(ip,code,silent){
 if(PADC&&PADC.ws){try{PADC.ws.onclose=null;PADC.ws.close()}catch(e){}}
 const ws=new WebSocket('ws://'+ip+':'+PAD_PORT+'/pad');ws.binaryType='arraybuffer';
 const C=PADC=PADC&&PADC.ui?Object.assign(PADC,{ws,ip,code}):{ws,ip,code,st:{tool:'brush',size:24,color:'#000000',w:0,h:0},M:null,MW:0,MH:0,k:1,z:1,ox:0,oy:0,fitted:false,finger:(v=>v==='1'?true:v==='0'?false:'auto')(padLs('dtmPadFinger')),penSeen:false,pts:[],prev:null,host:''};
 if(!silent)toast('Verbinde mit '+ip+' …',2000);
 const to=setTimeout(()=>{if(ws.readyState!==1){try{ws.close()}catch(e){}if(!silent)padFail('Der PC antwortet nicht. Ist am PC „Pad als Zeichentablett“ geöffnet und sind beide im selben WLAN?')}},6000);
 ws.onopen=()=>{clearTimeout(to);const dpr=window.devicePixelRatio||1;ws.send(JSON.stringify({t:'hello',code,name:(navigator.userAgent.match(/;\s*([^;)]+)\s+Build/)||[])[1]||'Pad',screen:{w:Math.round(screen.width*dpr),h:Math.round(screen.height*dpr)}}))};
 ws.onmessage=e=>{if(typeof e.data==='string'){let m;try{m=JSON.parse(e.data)}catch(x){return}
   if(m.t==='welcome'){C.host=m.host||ip;C.lost=0;if(!C.ui)padUI();else padBanner('');padSend({t:'need'})}
   else if(m.t==='denied'){padFail('Der Code stimmt nicht. Bitte den Code vom PC-Bildschirm eingeben.')}
   else if(m.t==='state'){C.st=m;padSyncBar()}
   else if(m.t==='nodoc'){C.M=null;padDraw();padBanner('Am PC ist noch kein Bild offen.')}
   return}
  padTile(e.data)};
 ws.onclose=()=>{clearTimeout(to);if(PADC!==C||C.closing)return;if(C.ui){C.lost=(C.lost||0)+1;padBanner('Verbindung unterbrochen – verbinde neu …');if(C.lost<30)setTimeout(()=>{if(PADC===C&&!C.closing)padConnect(C.ip,C.code,true)},2000);else padBanner('Keine Verbindung zum PC. Oben links ✕ und neu verbinden.')}}}
function padFail(msg){if(PADC&&PADC.ui)padBanner(msg);else modal('📲 Zeichentablett',[H('div',{},msg)],[['Nochmal',()=>{setTimeout(padClientOpen,50)}],['OK',null,'pri']])}
function padSend(o){const C=PADC;if(C&&C.ws&&C.ws.readyState===1)C.ws.send(JSON.stringify(o))}
async function padTile(ab){const C=PADC;if(!C)return;try{
 const dv=new DataView(ab),hl=dv.getUint32(0),head=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,4,hl)));
 const blob=new Blob([new Uint8Array(ab,4+hl)],{type:'image/jpeg'});const bm=await createImageBitmap(blob);
 if(!C.M||C.MW!==head.W||C.MH!==head.H){C.M=mk(head.W,head.H);C.MW=head.W;C.MH=head.H;const g=cx(C.M);g.fillStyle='#fff';g.fillRect(0,0,head.W,head.H);if(!head.full)padSend({t:'need'});C.fitted=false}
 C.k=head.k;cx(C.M).drawImage(bm,head.x,head.y);bm.close&&bm.close();
 if(!C.fitted)padFit();if(C.prevUntil&&Date.now()>C.prevUntil){C.prev=null;C.prevUntil=0}padBanner('');padDraw()}catch(e){console.warn('Pad-Bild',e)}}
function padUI(){const C=PADC;C.ui=true;try{AndroidBridge.keepScreenOn(true)}catch(e){}
 const bar=H('div',{id:'padBar',style:'display:flex;align-items:center;gap:6px;padding:6px 8px;background:var(--panel,#1d1d22);border-bottom:1px solid var(--line,#333);overflow-x:auto;flex:none;touch-action:pan-x'});
 const cv=H('canvas',{id:'padCv',style:'flex:1;min-height:0;width:100%;touch-action:none;display:block;background:#2a2a2e'});
 const ban=H('div',{id:'padBan',style:'position:absolute;left:50%;top:64px;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;padding:8px 14px;border-radius:10px;font-size:14px;display:none;pointer-events:none;max-width:90%;text-align:center'});
 const w=H('div',{id:'padWrap',style:'position:fixed;inset:0;z-index:55;display:flex;flex-direction:column;background:#2a2a2e;color:var(--txt,#eee)'},bar,cv,ban);
 document.body.append(w);C.cv=cv;C.bar=bar;padBuildBar();padResize();window.addEventListener('resize',padResize);
 padInputSetup(cv)}
function padBtn(html,title,fn,id){return H('button',{title,id:id||'',style:'min-width:44px;min-height:44px;padding:0 8px;display:flex;align-items:center;justify-content:center;gap:4px;flex:none',onclick:fn,html})}
function padBuildBar(){const C=PADC,b=C.bar;b.innerHTML='';
 b.append(padBtn('✕','Trennen',()=>modal('Zeichentablett beenden?',[H('div',{},'Die Verbindung zum PC wird getrennt. Das Bild bleibt am PC.')],[['Weiter zeichnen'],['Beenden',padClose,'dang']])));
 b.append(H('div',{style:'width:1px;height:30px;background:var(--line,#444);flex:none'}));
 for(const[t,n]of PAD_TOOLS)b.append(padBtn(icon(t),n,()=>{padSend({t:'tool',v:t});C.st.tool=t;padSyncBar()},'padT_'+t));
 b.append(H('div',{style:'width:1px;height:30px;background:var(--line,#444);flex:none'}));
 const sz=H('input',{type:'range',min:1,max:300,value:C.st.size||24,id:'padSz',style:'width:150px;flex:none',oninput:e=>{C.st.size=+e.target.value;$('#padSzV').textContent=e.target.value;clearTimeout(C.szT);C.szT=setTimeout(()=>padSend({t:'size',v:C.st.size}),60)}});
 b.append(H('span',{style:'font-size:12px;flex:none'},'Größe'),sz,H('span',{id:'padSzV',style:'min-width:30px;font-size:13px;flex:none'},String(C.st.size||24)));
 const sw=H('button',{id:'padCol',title:'Farbe',style:'width:44px;height:44px;border-radius:50%;border:3px solid #fff;flex:none;background:'+C.st.color,onclick:()=>padColors()});
 b.append(sw);
 b.append(padBtn('↶','Rückgängig',()=>padSend({t:'undo'})),padBtn('↷','Wiederholen',()=>padSend({t:'redo'})),padBtn('⤢','Ganzes Bild zeigen',()=>{padFit();padDraw()}));
 b.append(padBtn(C.finger===true?'☝ an':C.finger===false?'☝ aus':'☝ auto','Mit dem Finger zeichnen: auto = bis ein Stift erkannt wird, an = immer, aus = Finger verschiebt nur die Ansicht',()=>{C.finger=C.finger==='auto'?true:C.finger===true?false:'auto';padLs('dtmPadFinger',C.finger===true?'1':C.finger===false?'0':'');padBuildBar();toast(C.finger===true?'Finger zeichnet immer':C.finger===false?'Finger verschiebt und zoomt – gezeichnet wird mit dem Stift':'Finger zeichnet, bis ein Stift benutzt wird')},'padFg'));
 b.append(H('span',{id:'padHost',style:'margin-left:auto;font-size:12px;color:var(--dim,#aaa);white-space:nowrap;padding-left:8px'},'🖥 '+(C.host||C.ip)));
 padSyncBar()}
function padSyncBar(){const C=PADC;if(!C||!C.bar)return;for(const[t]of PAD_TOOLS){const e=document.getElementById('padT_'+t);if(e){const on=C.st.tool===t;e.classList.toggle('on',on);e.style.background=on?'var(--acc,#4f8cff)':'';e.style.color=on?'#fff':''}}
 const s=document.getElementById('padSz'),v=document.getElementById('padSzV');if(s&&C.st.size!=null&&document.activeElement!==s){s.value=C.st.size;v.textContent=Math.round(C.st.size)}
 const c=document.getElementById('padCol');if(c)c.style.background=C.st.color}
function padColors(){const C=PADC;const inp=H('input',{type:'color',value:C.st.color,style:'width:64px;height:44px',onchange:e=>{pick(e.target.value)}});
 const pick=h=>{C.st.color=h;padSend({t:'color',v:h});padSyncBar();closeModal()};
 modal('Farbe',[H('div',{style:'display:grid;grid-template-columns:repeat(6,48px);gap:10px'},...PAD_COLS.map(h=>H('button',{style:'width:48px;height:48px;border-radius:50%;border:2px solid #888;background:'+h,onclick:()=>pick(h)}))),
  H('div',{class:'fr',style:'margin-top:12px'},H('label',{},'Eigene Farbe'),inp)],[['Schließen']])}
function padBanner(t){const b=document.getElementById('padBan');if(!b)return;b.textContent=t;b.style.display=t?'':'none'}
function padResize(){const C=PADC;if(!C||!C.cv)return;const r=C.cv.getBoundingClientRect(),d=window.devicePixelRatio||1;C.cv.width=Math.max(1,Math.round(r.width*d));C.cv.height=Math.max(1,Math.round(r.height*d));C.cw=r.width;C.ch=r.height;if(!C.userView)padFit();padDraw()}
function padFit(){const C=PADC;if(!C||!C.MW||!C.cw)return;C.z=Math.min(C.cw/C.MW,C.ch/C.MH)*.97;C.ox=(C.cw-C.MW*C.z)/2;C.oy=(C.ch-C.MH*C.z)/2;C.fitted=true;C.userView=false}
function padDraw(){const C=PADC;if(!C||!C.cv)return;if(C.raf)return;C.raf=requestAnimationFrame(()=>{C.raf=0;const g=cx(C.cv),d=window.devicePixelRatio||1;
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#2a2a2e';g.fillRect(0,0,C.cv.width,C.cv.height);
 if(!C.M){g.fillStyle='#bbb';g.font=(16*d)+'px sans-serif';g.textAlign='center';g.fillText('Warte auf das Bild vom PC …',C.cv.width/2,C.cv.height/2);return}
 g.setTransform(d,0,0,d,0,0);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(C.ox+4,C.oy+4,C.MW*C.z,C.MH*C.z);
 g.imageSmoothingEnabled=C.z<2;g.imageSmoothingQuality='high';g.drawImage(C.M,C.ox,C.oy,C.MW*C.z,C.MH*C.z);
 const P=C.prev;if(P&&P.pts.length){g.lineCap='round';g.lineJoin='round';
  if(P.thin){g.strokeStyle='rgba(79,140,255,.9)';g.lineWidth=1.5;g.setLineDash([6,5]);g.beginPath();P.pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();g.setLineDash([])}
  else{g.strokeStyle=P.col;for(let i=1;i<P.pts.length;i++){const a=P.pts[i-1],b=P.pts[i];g.lineWidth=Math.max(1,P.w*(b[2]||1));g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
   if(P.pts.length===1){const a=P.pts[0];g.fillStyle=P.col;g.beginPath();g.arc(a[0],a[1],Math.max(.5,P.w*(a[2]||1)/2),0,7);g.fill()}}}})}
function padToDoc(sx,sy){const C=PADC;const mx=(sx-C.ox)/C.z,my=(sy-C.oy)/C.z;return[mx/C.k,my/C.k]}
function padInputSetup(cv){const C=PADC;const T=new Map();let pen=false,stroke=null,gest=null;
 const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 const prOf=e=>e.pointerType==='pen'?(e.pressure>0?e.pressure:.5):1;
 const flush=()=>{if(stroke&&stroke.buf.length){padSend({t:'move',pts:stroke.buf});stroke.buf=[]}};
 const fingerDraws=()=>C.finger===true||(C.finger==='auto'&&!C.penSeen);
 const drawsWith=e=>e.pointerType==='pen'||e.pointerType==='mouse'||(fingerDraws()&&e.pointerType==='touch');
 cv.addEventListener('pointerdown',e=>{e.preventDefault();if(!C.M)return;
  if(e.pointerType==='touch'&&pen)return; // Handballen ignorieren
  try{cv.setPointerCapture(e.pointerId)}catch(x){}
  const [sx,sy]=pos(e);T.set(e.pointerId,{sx,sy,x0:sx,y0:sy,type:e.pointerType});
  if(e.pointerType==='pen'){pen=true;if(!C.penSeen){C.penSeen=true;if(C.finger==='auto')toast('Stift erkannt – der Finger verschiebt und zoomt jetzt die Ansicht',3500)}}
  const touches=[...T.values()].filter(q=>q.type==='touch');
  if(e.pointerType==='touch'&&(touches.length>=2||!fingerDraws())){
   if(stroke&&stroke.touch){padSend({t:'up'});stroke=null;C.prev=null;padSend({t:'undo'})}
   const a=touches[0],b=touches[1]||touches[0];gest={t0:Date.now(),n:touches.length,max:touches.length,moved:0,cx:(a.sx+b.sx)/2,cy:(a.sy+b.sy)/2,d:Math.hypot(a.sx-b.sx,a.sy-b.sy)||1,z:C.z,ox:C.ox,oy:C.oy};return}
  if(!drawsWith(e)||stroke)return;
  if(C.st.tool==='drop'){const[x,y]=padToDoc(sx,sy);padSend({t:'pick',x,y});return}
  const[x,y]=padToDoc(sx,sy),pr=prOf(e);
  const thin=!['brush','pencil','eraser','smudge','blur'].includes(C.st.tool);
  stroke={id:e.pointerId,buf:[],touch:e.pointerType==='touch'};
  C.prev={pts:[[sx,sy,pr]],col:C.st.tool==='eraser'?'rgba(255,255,255,.85)':C.st.tool==='smudge'||C.st.tool==='blur'?'rgba(128,128,128,.5)':C.st.color,w:(C.st.size||10)*C.k*C.z,thin};C.prevUntil=0;
  padSend({t:'down',x,y,pr});padDraw()});
 cv.addEventListener('pointermove',e=>{const q=T.get(e.pointerId);if(!q)return;const[sx,sy]=pos(e);q.sx=sx;q.sy=sy;
  if(gest){const t=[...T.values()].filter(v=>v.type==='touch');if(!t.length)return;gest.max=Math.max(gest.max,t.length);const a=t[0],b=t[1]||t[0];const cx2=(a.sx+b.sx)/2,cy2=(a.sy+b.sy)/2;
   if(t.length!==gest.n){gest.n=t.length;gest.cx=cx2;gest.cy=cy2;gest.d=Math.hypot(a.sx-b.sx,a.sy-b.sy)||1;gest.z=C.z;gest.ox=C.ox;gest.oy=C.oy;return}
   const d=t.length>1?Math.hypot(a.sx-b.sx,a.sy-b.sy)||1:gest.d;gest.moved=Math.max(gest.moved,Math.hypot(cx2-gest.cx,cy2-gest.cy),Math.abs(d-gest.d));
   const z=Math.max(.05,Math.min(40,gest.z*d/gest.d));const dx=(gest.cx-gest.ox)/gest.z,dy=(gest.cy-gest.oy)/gest.z;C.z=z;C.ox=cx2-dx*z;C.oy=cy2-dy*z;C.userView=true;if(C.prev)C.prev.w=(C.st.size||10)*C.k*C.z;padDraw();return}
  if(!stroke||stroke.id!==e.pointerId)return;
  const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];
  for(const ce of(evs.length?evs:[e])){const[px,py]=pos(ce),pr=prOf(ce),[x,y]=padToDoc(px,py);stroke.buf.push([Math.round(x*100)/100,Math.round(y*100)/100,Math.round(pr*1000)/1000]);C.prev.pts.push([px,py,pr])}
  if(!C.fl)C.fl=requestAnimationFrame(()=>{C.fl=0;flush()});padDraw()});
 const up=e=>{const q=T.get(e.pointerId);if(!q)return;T.delete(e.pointerId);if(e.pointerType==='pen')pen=false;
  if(gest){if(![...T.values()].some(v=>v.type==='touch')){const g=gest;gest=null;if(Date.now()-g.t0<300&&g.moved<12){if(g.max===2)padSend({t:'undo'});else if(g.max>=3)padSend({t:'redo'})}}return}
  if(stroke&&stroke.id===e.pointerId){flush();padSend({t:'up'});stroke=null;C.prevUntil=Date.now()+150;setTimeout(()=>{if(C.prevUntil&&Date.now()>=C.prevUntil){C.prev=null;C.prevUntil=0;padDraw()}},900)}};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();const[sx,sy]=pos(e);const f=Math.exp(-e.deltaY*.0018),dx=(sx-C.ox)/C.z,dy=(sy-C.oy)/C.z;C.z=Math.max(.05,Math.min(40,C.z*f));C.ox=sx-dx*C.z;C.oy=sy-dy*C.z;C.userView=true;padDraw()},{passive:false});
 cv.addEventListener('contextmenu',e=>e.preventDefault())}
function padClose(){const C=PADC;if(!C)return;C.closing=true;try{C.ws.close()}catch(e){}PADC=null;window.removeEventListener('resize',padResize);const w=document.getElementById('padWrap');if(w)w.remove();try{AndroidBridge.keepScreenOn(false)}catch(e){}toast('Zeichentablett beendet')}

/* -------------------- Menüs, Startbildschirm, Anleitung -------------------- */
try{MENUS['Extras'].push('-');if(PDK)MENUS['Extras'].push(['📲 Pad als Zeichentablett (PC)…',()=>padHostDlg()]);MENUS['Extras'].push(['📲 Als Zeichentablett für PC nutzen…',()=>padClientOpen()]);buildMenubar()}catch(e){}
(function(){const add=()=>{const card=$('#emptyHint .card');if(!card||card.querySelector('.padStart'))return;card.append(H('div',{class:'padStart',style:'margin-top:12px;display:flex;justify-content:center'},
 PDK?H('button',{style:'min-height:40px;font-size:13px',onclick:()=>padHostDlg()},'📲 Pad als Zeichentablett verbinden'):H('button',{style:'min-height:40px;font-size:13px',onclick:()=>padClientOpen()},'📲 Als Zeichentablett für PC nutzen')))};
 add();try{const r0=renderStartPresets;renderStartPresets=function(){r0();add()}}catch(e){}})();
try{MANUAL.push(['Pad als Zeichentablett am PC',`<p>Das Bild bleibt am PC (Windows oder Mac) – das Pad zeigt es live und wird zum Zeichentablett mit Stiftdruck.</p><p><b>1. Am PC:</b> Extras → <i>📲 Pad als Zeichentablett</i>. Es erscheinen die Adresse des PCs und ein 4-stelliger Code. Fragt Windows nach der Firewall: „Zugriff zulassen“ (private Netzwerke).</p><p><b>2. Am Pad:</b> Extras → <i>📲 Als Zeichentablett für PC nutzen</i> (auch auf dem Startbildschirm). „PC suchen“ tippen oder die Adresse eingeben, dann den Code.</p><p><b>Zeichnen:</b> Mit dem Stift zeichnen. Ohne Stift zeichnet der Finger; sobald ein Stift benutzt wird, verschiebt und zoomt der Finger nur noch die Ansicht (umstellbar mit „☝“). Zwei Finger verschieben und zoomen immer. Zwei Finger kurz tippen = Rückgängig, drei = Wiederholen. Oben: Werkzeug, Größe, Farbe, Rückgängig. Alle anderen Einstellungen (Pinselart, Ebenen, Filter) macht man am PC – das Pad übernimmt sie sofort.</p><p><b>Verbindung:</b> Beide Geräte im selben WLAN. Ohne Router: Pad-Hotspot einschalten und den PC damit verbinden, oder das Pad per USB-Kabel anschließen und „USB-Tethering“ einschalten – das ist am schnellsten. Bluetooth wird nicht genutzt, weil es für das Live-Bild zu langsam ist.</p><p>Bricht das WLAN kurz ab, verbindet sich das Pad von selbst neu.</p>`])}catch(e){}
