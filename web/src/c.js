/* ===================== Eingabe (Stift, Finger, Maus) ===================== */
const PT=new Map();let GEST=null,penDown=false,act=null,longT=null,spaceKey=false;
function evP(e){const sx=e.clientX-stageRect.left,sy=e.clientY-stageRect.top;const d=s2d(sx,sy);let pr=1;if(e.pointerType==='pen'){pr=e.pressure||0.5;if(pr<=0)pr=0.5}return{x:d.x,y:d.y,pr,sx,sy}}
const stage=$('#stage');
stage.addEventListener('contextmenu',e=>e.preventDefault());
stage.addEventListener('pointerdown',e=>{
 if(!hasDoc())return;e.preventDefault();if(document.body.classList.contains('phone')&&!document.body.classList.contains('noside')){document.body.classList.add('noside');return}stageRect=stage.getBoundingClientRect();
 if(e.pointerType==='touch'&&penDown)return; // Handballen ignorieren
 try{stage.setPointerCapture(e.pointerId)}catch(_){}
 const p=evP(e);PT.set(e.pointerId,{sx:p.sx,sy:p.sy,x0:p.sx,y0:p.sy,type:e.pointerType});
 if(e.pointerType==='pen')penDown=true;
 const touchNav=e.pointerType==='touch'&&CFG.penOnly;
 const touches=[...PT.values()].filter(q=>q.type!=='pen');
 if(e.pointerType!=='pen'&&touches.length>=2){ // Geste
  if(act){if(act.kind==='stroke'&&Date.now()-STR.t0<450)cancelStroke();else endAct(null);act=null}
  clearTimeout(longT);startGesture(touches);return}
 if(e.button===1||e.button===2||spaceKey||S.tool==='hand'||touchNav){act={kind:'pan',sx:p.sx,sy:p.sy,vx:S.vx,vy:S.vy,id:e.pointerId,tap:touchNav};return}
 act={id:e.pointerId,kind:null,p0:p,pen:e.pointerType==='pen'};toolDown(p,e);
});
stage.addEventListener('pointermove',e=>{
 if(!hasDoc())return;const p=evP(e);
 if(e.pointerType!=='touch'&&BRUSHY.has(S.tool))setCursor(p);
 const q=PT.get(e.pointerId);if(!q)return;q.sx=p.sx;q.sy=p.sy;
 if(GEST){moveGesture();return}
 if(!act||act.id!==e.pointerId)return;
 if(act.kind==='pan'){S.vx=act.vx+p.sx-act.sx;S.vy=act.vy+p.sy-act.sy;interact();dirty();return}
 if(longT&&Math.hypot(p.sx-act.p0.sx,p.sy-act.p0.sy)>8){clearTimeout(longT);longT=null}
 const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];
 for(const ce of (evs.length?evs:[e]))toolMove(evP(ce),e);
 if(e.pointerType==='touch'&&BRUSHY.has(S.tool))setCursor(p);
});
function ptrUp(e){
 const q=PT.get(e.pointerId);if(!q)return;PT.delete(e.pointerId);if(e.pointerType==='pen')penDown=false;
 if(GEST){if(PT.size===0||[...PT.values()].filter(v=>v.type!=='pen').length<2){endGesture()}return}
 if(act&&act.id===e.pointerId){clearTimeout(longT);longT=null;
  if(act.kind==='pan'){act=null;return}
  toolUp(evP(e),e);act=null}
 if(e.pointerType==='touch')setCursor(null);
}
stage.addEventListener('pointerup',ptrUp);stage.addEventListener('pointercancel',ptrUp);
stage.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&!act)setCursor(null)});
stage.addEventListener('wheel',e=>{if(!hasDoc())return;e.preventDefault();stageRect=stage.getBoundingClientRect();const sx=e.clientX-stageRect.left,sy=e.clientY-stageRect.top;if(e.ctrlKey||!e.shiftKey&&Math.abs(e.deltaY)>0&&!e.deltaX){zoomAt(Math.exp(-e.deltaY*0.0018),sx,sy)}else{S.vx-=e.deltaX;S.vy-=e.deltaY;dirty()}},{passive:false});
function startGesture(t){const[a,b]=t;const cx0=(a.sx+b.sx)/2,cy0=(a.sy+b.sy)/2;const d=Math.hypot(a.sx-b.sx,a.sy-b.sy)||1;const ang=Math.atan2(b.sy-a.sy,b.sx-a.sx);
 GEST={t0:Date.now(),n:t.length,max:t.length,moved:0,cx0,cy0,d0:d,a0:ang,z0:S.zoom,vx0:S.vx,vy0:S.vy,doc:s2d(cx0,cy0),tf:null};
 if(S.tool==='move'&&TF.on){const poly=tfCorners();if(inPoly({x:cx0,y:cy0},poly))GEST.tf={s:TF.s,r:TF.r,tx:TF.tx,ty:TF.ty}}}
function moveGesture(){const t=[...PT.values()].filter(v=>v.type!=='pen');if(t.length<2)return;GEST.max=Math.max(GEST.max,t.length);const[a,b]=t;const cx0=(a.sx+b.sx)/2,cy0=(a.sy+b.sy)/2;const d=Math.hypot(a.sx-b.sx,a.sy-b.sy)||1;
 GEST.moved=Math.max(GEST.moved,Math.hypot(cx0-GEST.cx0,cy0-GEST.cy0),Math.abs(d-GEST.d0));
 if(GEST.tf){interact();TF.s=clamp(GEST.tf.s*d/GEST.d0,0.01,50);TF.r=GEST.tf.r+Math.atan2(b.sy-a.sy,b.sx-a.sx)-GEST.a0;TF.tx=GEST.tf.tx+(cx0-GEST.cx0)/S.zoom;TF.ty=GEST.tf.ty+(cy0-GEST.cy0)/S.zoom;tfApply();return}
 S.zoom=clamp(GEST.z0*d/GEST.d0,0.02,32);S.vx=cx0-GEST.doc.x*S.zoom;S.vy=cy0-GEST.doc.y*S.zoom;updZoom();interact();dirty()}
function endGesture(){const g=GEST;GEST=null;for(const k of [...PT.keys()]){if(PT.get(k).type!=='pen')PT.delete(k)}
 if(g.tf)renderOpts();
 if(CFG.gestures&&Date.now()-g.t0<320&&g.moved<14){if(g.max===2)undo();else if(g.max>=3)redo()}}

function toolDown(p,e){
 const t=S.tool;act.kind=t;
 if(BRUSHY.has(t)){
  if(t==='clone'&&CLONE.setting){CLONE.src={x:p.x,y:p.y};CLONE.off=null;CLONE.setting=false;renderOpts();toast('Quelle gesetzt – jetzt malen');act.kind='none';dirty();return}
  if(!strokeBegin(p,e.pointerType==='pen')){act.kind='none';return}
  act.kind='stroke';
  if(CFG.longPick&&t!=='eraser'&&e.pointerType!=='mouse'){longT=setTimeout(()=>{longT=null;if(act&&act.kind==='stroke'&&STR.pts<6){cancelStroke();const c=sampleColor(p.x,p.y);if(c){setColor(c);toast('Farbe aufgenommen')}act.kind='none'}},550)}
  return}
 switch(t){
  case'move':{if(!tfStart()){act.kind='none';return}const rh=tfRotHandle();const c=tfCenterS();
   if(Math.hypot(p.sx-rh.x,p.sy-rh.y)<26){act.mode='rot';act.a0=Math.atan2(p.sy-c.y,p.sx-c.x);act.r0=TF.r;return}
   const cs=tfCorners();for(const q of cs){if(Math.hypot(p.sx-q.x,p.sy-q.y)<26){act.mode='scale';act.d0=Math.hypot(p.sx-c.x,p.sy-c.y)||1;act.s0=TF.s;return}}
   act.mode='drag';act.tx=TF.tx;act.ty=TF.ty;return}
  case'rsel':case'esel':selDraft={type:t,x0:p.x,y0:p.y,x1:p.x,y1:p.y};return;
  case'lasso':selDraft={type:'lasso',pts:[{x:p.x,y:p.y}]};return;
  case'wand':wandSelect(p);act.kind='none';return;
  case'mag':magicErase(p);act.kind='none';return;
  case'fill':doFill(p);act.kind='none';return;
  case'drop':{const c=sampleColor(p.x,p.y);if(c)setColor(c);act.kind='dropping';return}
  case'text':{act.kind='none';const tl=textLayerAt(p);if(tl){tfCommit();S.ai=S.layers.indexOf(tl);renderLayers();textDialog(p,tl)}else textDialog(p);return}
  case'shape':tfCommit();shapeDraft={x0:p.x,y0:p.y,x1:p.x,y1:p.y};strokeOn=true;composeInit();return;
  case'grad':tfCommit();gradDraft={x0:p.x,y0:p.y,x1:p.x,y1:p.y};strokeOn=true;composeInit();return;
 }
}
function toolMove(p,e){
 if(!act)return;switch(act.kind){
  case'stroke':strokeMove(p);return;
  case'move':{if(act.mode==='drag'){TF.tx=act.tx+(p.sx-act.p0.sx)/S.zoom;TF.ty=act.ty+(p.sy-act.p0.sy)/S.zoom}else if(act.mode==='scale'){const c=tfCenterS();TF.s=clamp(act.s0*Math.hypot(p.sx-c.x,p.sy-c.y)/act.d0,0.01,50)}else if(act.mode==='rot'){const c=tfCenterS();let r=act.r0+Math.atan2(p.sy-c.y,p.sx-c.x)-act.a0;const st=Math.PI/12;if(Math.abs(r/st-Math.round(r/st))<0.08)r=Math.round(r/st)*st;TF.r=r}interact();tfApply();return}
  case'rsel':case'esel':selDraft.x1=p.x;selDraft.y1=p.y;dirty();return;
  case'lasso':{const l=selDraft.pts[selDraft.pts.length-1];if(Math.hypot(p.x-l.x,p.y-l.y)*S.zoom>3)selDraft.pts.push({x:p.x,y:p.y});dirty();return}
  case'dropping':{const c=sampleColor(p.x,p.y);if(c)setColor(c,true);return}
  case'shape':shapeDraft.x1=p.x;shapeDraft.y1=p.y;SC.x.clearRect(0,0,S.w,S.h);drawShape(SC.x,TO.shape,shapeDraft.x0,shapeDraft.y0,p.x,p.y);interact();dirtyComp(0,0,S.w,S.h);return;
  case'grad':gradDraft.x1=p.x;gradDraft.y1=p.y;SC.x.clearRect(0,0,S.w,S.h);drawGrad(SC.x,TO.grad,gradDraft);interact();dirtyComp(0,0,S.w,S.h);return;
 }
}
function toolUp(p,e){
 if(!act)return;switch(act.kind){
  case'stroke':strokeEnd(null);return;
  case'move':renderOpts();return;
  case'rsel':case'esel':{const d=selDraft;selDraft=null;const w=Math.abs(d.x1-d.x0),h=Math.abs(d.y1-d.y0);if(w*S.zoom<4||h*S.zoom<4){selNone();dirty();return}const x=Math.min(d.x0,d.x1),y=Math.min(d.y0,d.y1);combineSel(g=>{g.beginPath();if(d.type==='esel')g.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,7);else g.rect(x,y,w,h);g.fill()},TO[d.type].mode);return}
  case'lasso':{const d=selDraft;selDraft=null;if(d.pts.length<3){selNone();dirty();return}combineSel(g=>{g.beginPath();d.pts.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.closePath();g.fill()},TO.lasso.mode);return}
  case'dropping':addRecent(S.fg);return;
  case'shape':{const d=shapeDraft;shapeDraft=null;if(Math.hypot(d.x1-d.x0,d.y1-d.y0)*S.zoom<3){strokeOn=false;SC.x.clearRect(0,0,S.w,S.h);dirty();return}commitGeneric(TO.shape.op*S.fg[3],TO.shape.newLayer);addRecent(S.fg);return}
  case'grad':{const d=gradDraft;gradDraft=null;if(Math.hypot(d.x1-d.x0,d.y1-d.y0)*S.zoom<3){strokeOn=false;SC.x.clearRect(0,0,S.w,S.h);dirty();return}commitGeneric(TO.grad.op);return}
 }
}
function endAct(){if(!act)return;if(act.kind==='stroke')commitStroke();act=null}

/* ===================== Tastatur ===================== */
const KEYS={b:'brush',p:'pencil',e:'eraser',v:'move',h:'hand',m:'rsel',l:'lasso',w:'wand',g:'fill',t:'text',i:'drop',u:'shape',s:'clone',r:'smudge'};
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){if(k==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if(k==='y'){e.preventDefault();redo()}else if(k==='s'){e.preventDefault();saveProject()}else if(k==='c'){e.preventDefault();copySel(false)}else if(k==='x'){e.preventDefault();copySel(true)}else if(k==='a'){e.preventDefault();selAll()}else if(k==='d'){e.preventDefault();selNone()}else if(k==='n'){e.preventDefault();newDlg()}else if(k==='0'){e.preventDefault();fitView()}return}
 if(k===' '){spaceKey=true;return}if(k==='escape'){closeMenu();if(TF.on)tfCommit();return}if(k==='enter'&&TF.on){tfCommit();return}
 if(k==='delete'||k==='backspace'){clearSel();return}
 if(k==='['){chgSize(-1)}else if(k===']'){chgSize(1)}else if(k==='+'){zoomAt(1.25)}else if(k==='-'){zoomAt(0.8)}else if(k==='x'){swapColors()}else if(KEYS[k])setTool(KEYS[k])});
document.addEventListener('keyup',e=>{if(e.key===' ')spaceKey=false});
function chgSize(dir){const o=TO[S.tool];if(o&&o.size){o.size=clamp(Math.round(o.size*(dir>0?1.15:0.87)+dir),1,1500);renderOpts();dirty()}}

/* ===================== Werkzeugleiste ===================== */
const TOOLS=[
 ['move','Verschieben / Transformieren (V)'],['hand','Hand – Ansicht verschieben (H)'],
 ['rsel','Rechteck-Auswahl (M)'],['esel','Ellipsen-Auswahl'],['lasso','Lasso-Auswahl (L)'],['wand','Zauberstab (W)'],'-',
 ['brush','Pinsel (B)'],['pencil','Bleistift (P)'],['eraser','Radierer (E)'],['mag','Magischer Radierer – Hintergrund weg'],
 ['fill','Füllen (G)'],['grad','Farbverlauf'],['shape','Formen (U)'],['text','Text (T)'],'-',
 ['drop','Pipette (I)'],['smudge','Wischfinger (R)'],['blur','Weichzeichner-Pinsel'],['clone','Kopierstempel (S)'],['dodge','Aufhellen'],['burn','Abdunkeln / Schattieren']];
const TNAME={move:'Verschieben',hand:'Hand',rsel:'Rechteck-Auswahl',esel:'Ellipsen-Auswahl',lasso:'Lasso',wand:'Zauberstab',brush:'Pinsel',pencil:'Bleistift',eraser:'Radierer',mag:'Magischer Radierer',fill:'Füllen',grad:'Farbverlauf',shape:'Formen',text:'Text',drop:'Pipette',smudge:'Wischfinger',blur:'Weichzeichner',clone:'Kopierstempel',dodge:'Aufhellen',burn:'Abdunkeln'};
function buildTools(){const g=$('#toolGrid');g.innerHTML='';for(const t of TOOLS){if(t==='-'){g.append(H('div',{class:'tdiv'}));continue}g.append(H('button',{class:'tb'+(S.tool===t[0]?' on':''),title:t[1],'data-t':t[0],html:icon(t[0]),onclick:()=>setTool(t[0])}))}}
function setTool(t){if(S.tool==='move'&&t!=='move')tfCommit();S.tool=t;CLONE.setting=false;$$('.tb').forEach(b=>b.classList.toggle('on',b.dataset.t===t));renderOpts();renderFocusBar();dirty()}

/* ===================== Optionsleiste ===================== */
function stepper(label,obj,key,min,max,step,fmt,onch){
 const v=()=>fmt?fmt(obj[key]):obj[key];const b=H('b',{},String(v()));
 const set=nv=>{obj[key]=clamp(Math.round(nv/step)*step,min,max);if(step<1)obj[key]=+obj[key].toFixed(3);b.textContent=v();onch&&onch(obj[key]);dirty()};
 const rep=(dir,getBt)=>{let t=0,n=0;const stop=()=>{clearTimeout(t);t=0;window.removeEventListener('pointerup',stop,true);window.removeEventListener('pointercancel',stop,true)};const go=()=>{const bt=getBt();if(!bt||!bt.isConnected){stop();return}const s=obj[key]>200&&step>=1?Math.max(step,Math.round(obj[key]*0.05)):step;set(obj[key]+dir*s*(n>8?3:1));n++;if(!bt.isConnected){stop();return}t=setTimeout(go,n===1?380:70)};return{down:e=>{e.preventDefault();stop();n=0;window.addEventListener('pointerup',stop,true);window.addEventListener('pointercancel',stop,true);go()},up:stop}};
 const mkB=(txt,dir)=>{let bt;const r=rep(dir,()=>bt);bt=H('button',{onpointerdown:r.down,onpointerup:r.up,onpointerleave:r.up,onpointercancel:r.up},txt);return bt};
 b.addEventListener('click',e=>sliderPop(e.target,label,obj[key],min,max,step,nv=>set(nv)));
 return H('div',{class:'stp'},H('span',{},label),mkB('−',-1),b,mkB('+',1));
}
const pct=v=>Math.round(v*100)+'%';
function tgl(opts,obj,key,onch){return H('div',{class:'tg'},opts.map(([v,lbl,ic])=>H('button',{class:obj[key]===v?'on':'',html:(ic?icon(ic):'')+(lbl?`<span>${lbl}</span>`:''),title:lbl,onclick:e=>{obj[key]=v;e.currentTarget.parentNode.querySelectorAll('button').forEach(x=>x.classList.remove('on'));e.currentTarget.classList.add('on');onch&&onch(v)}})))}
function chk(lbl,obj,key,onch){const e=H('div',{class:'chk'+(obj[key]?' on':''),onclick:()=>{obj[key]=!obj[key];e.classList.toggle('on',!!obj[key]);onch&&onch(obj[key]);dirty()}},H('i'),lbl);return e}
const sep=()=>H('div',{class:'sep'});
function sliderPop(anchor,label,val,min,max,step,cb){const p=$('#sliderPop');p.innerHTML='';const lab=H('div',{style:'display:flex;justify-content:space-between;margin-bottom:8px'},H('b',{},label),H('span',{},String(val)));const r=H('input',{type:'range',min,max,step,value:val});r.addEventListener('input',()=>{cb(+r.value);lab.lastChild.textContent=r.value});p.append(lab,r);const rc=anchor.getBoundingClientRect();p.style.left=Math.min(rc.left,innerWidth-320)+'px';p.style.top=(rc.bottom+6)+'px';p.classList.add('show');setTimeout(()=>document.addEventListener('pointerdown',function f(ev){if(!p.contains(ev.target)){p.classList.remove('show');document.removeEventListener('pointerdown',f)}}),10)}
function selModeTgl(o){return tgl([['new','Neu'],['add','＋ Hinzu'],['sub','− Weg']],o,'mode')}
function renderOpts(){
 const b=$('#opts');b.innerHTML='';const t=S.tool,o=TO[t];b.append(H('span',{class:'tname'},TNAME[t]));
 const add=(...x)=>b.append(...x);
 const sz=()=>stepper('Größe',o,'size',1,1500,1,v=>v+'px');
 switch(t){
  case'brush':{const sel=H('select',{onchange:e=>{o.preset=e.target.value;const p=preset();o.hard=p.hard;o.flow=p.flow;if(p.op)o.op=p.op;else if(o.op<0.7)o.op=1;renderOpts()}},Object.entries(PRESETS).map(([k,p])=>H('option',{value:k,selected:o.preset===k},p.n)));
   add(sel,sz(),stepper('Deckkraft',o,'op',0.02,1,0.02,pct),stepper('Härte',o,'hard',0,1,0.05,pct),stepper('Fluss',o,'flow',0.02,1,0.02,pct),stepper('Glättung',o,'smooth',0,0.95,0.05,pct),symBtn());break}
  case'pencil':add(sz(),stepper('Deckkraft',o,'op',0.05,1,0.05,pct),stepper('Glättung',o,'smooth',0,0.95,0.05,pct),symBtn());break;
  case'eraser':add(sz(),stepper('Stärke',o,'op',0.05,1,0.05,pct),stepper('Härte',o,'hard',0,1,0.05,pct),stepper('Glättung',o,'smooth',0,0.95,0.05,pct),symBtn());break;
  case'smudge':case'blur':add(sz(),stepper('Stärke',o,'str',0.05,1,0.05,pct));break;
  case'dodge':case'burn':add(sz(),stepper('Stärke',o,'op',0.05,1,0.05,pct),H('span',{style:'color:var(--dim);font-size:12px'},t==='dodge'?'Hellt Bereiche auf (Lichter)':'Dunkelt ab – ideal für Schattierungen'));break;
  case'clone':add(H('button',{class:CLONE.setting?'pri':'',onclick:()=>{CLONE.setting=!CLONE.setting;renderOpts();if(CLONE.setting)toast('Tippe auf die Stelle, die kopiert werden soll')}},CLONE.setting?'Tippe auf Quelle…':'◎ Quelle setzen'),sz(),stepper('Deckkraft',o,'op',0.05,1,0.05,pct),stepper('Härte',o,'hard',0,1,0.05,pct),chk('Ausgerichtet',o,'aligned'));break;
  case'fill':add(stepper('Toleranz',o,'tol',0,100,1),stepper('Deckkraft',o,'op',0.05,1,0.05,pct),chk('Zusammenhängend',o,'contig'),chk('Alle Ebenen prüfen',o,'all'));break;
  case'mag':add(stepper('Toleranz',o,'tol',0,100,1),chk('Zusammenhängend',o,'contig'),H('button',{onclick:()=>bgRemoveDlg()},'✨ Hintergrund automatisch entfernen…'));break;
  case'wand':add(selModeTgl(o),stepper('Toleranz',o,'tol',0,100,1),chk('Zusammenhängend',o,'contig'),chk('Alle Ebenen',o,'all'),sep(),...selBtns());break;
  case'rsel':case'esel':case'lasso':add(selModeTgl(o),sep(),...selBtns());break;
  case'grad':add(tgl([['linear','Linear'],['radial','Radial'],['mirror','Gespiegelt'],['conic','Kegel']],o,'type'),tgl([['fgbg','Vorder → Hinter'],['fgt','Vorder → Transparent']],o,'mode'),stepper('Deckkraft',o,'op',0.05,1,0.05,pct));break;
  case'shape':{const s=H('select',{onchange:e=>{o.kind=e.target.value}},[['rect','Rechteck'],['round','Abgerundet'],['ellipse','Ellipse / Kreis'],['tri','Dreieck'],['star','Stern'],['heart','Herz'],['line','Linie'],['arrow','Pfeil']].map(([v,n])=>H('option',{value:v,selected:o.kind===v},n)));
   add(s,tgl([['fill','Gefüllt'],['outline','Kontur'],['both','Beides']],o,'style'),stepper('Linie',o,'lw',1,300,1,v=>v+'px'),stepper('Deckkraft',o,'op',0.05,1,0.05,pct),chk('Proportional',o,'prop'),chk('Als neue Ebene',o,'newLayer'));break}
  case'text':add(H('span',{style:'color:var(--dim)'},'Tippe auf das Bild, um Text zu setzen. Danach mit „Verschieben“ positionieren.'));break;
  case'drop':add(chk('Alle Ebenen',o,'all'),H('span',{style:'color:var(--dim)'},'Tippen oder ziehen. Tipp: Beim Malen lange drücken nimmt auch eine Farbe auf.'));break;
  case'hand':add(H('span',{style:'color:var(--dim)'},'Ziehen verschiebt die Ansicht. Zwei Finger = Zoomen.'),H('button',{onclick:fitView},'Einpassen'),H('button',{onclick:()=>zoomTo(1)},'100 %'));break;
  case'move':{if(TF.on)add(H('button',{class:'pri',html:icon('check')+' Fertig',onclick:tfCommit}),H('button',{onclick:tfCancel},'Abbrechen'),sep());add(H('button',{html:icon('flipH'),title:'Horizontal spiegeln',onclick:()=>{if(tfStart()){TF.fx*=-1;tfApply()}}}),H('button',{html:icon('flipV'),title:'Vertikal spiegeln',onclick:()=>{if(tfStart()){TF.fy*=-1;tfApply()}}}),H('button',{html:icon('rotL'),title:'−90°',onclick:()=>{if(tfStart()){TF.r-=Math.PI/2;tfApply()}}}),H('button',{html:icon('rotR'),title:'+90°',onclick:()=>{if(tfStart()){TF.r+=Math.PI/2;tfApply()}}}),sep());
   const so={v:Math.round((TF.on?TF.s:1)*100)};add(stepper('Größe',so,'v',1,5000,1,v=>v+'%',v=>{if(tfStart()){TF.s=v/100;tfApply()}}));
   const ro={v:Math.round((TF.on?TF.r:0)*180/Math.PI)};add(stepper('Drehung',ro,'v',-360,360,1,v=>v+'°',v=>{if(tfStart()){TF.r=v*Math.PI/180;tfApply()}}));
   add(H('button',{onclick:tfFit},'Einpassen'),H('button',{onclick:()=>{if(TF.on){TF.tx=TF.ty=0;TF.s=1;TF.r=0;TF.fx=TF.fy=1;tfApply();renderOpts()}}},'Zurücksetzen'));

   if(!TF.on)add(H('span',{style:'color:var(--dim)'},'Ziehen = verschieben · Ecken = Größe · ↻ = drehen · 2 Finger auf dem Objekt = skalieren/drehen'));break}
 }
}
function symBtn(){return H('button',{class:S.sym?'pri':'',html:icon('sym')+' Symmetrie',onclick:()=>{S.sym=!S.sym;renderOpts();dirty()}})}
function selBtns(){return[H('button',{onclick:selAll},'Alles'),H('button',{onclick:selNone},'Aufheben'),H('button',{onclick:selInvert},'Umkehren'),H('button',{onclick:cropToSel},'Zuschneiden'),H('button',{onclick:clearSel},'Inhalt löschen'),H('button',{onclick:()=>copySel(false,true)},'Als neue Ebene')]}

/* ===================== Farbe ===================== */
let HSV=[0,0,0];
function curC(){return S.editBg?S.bg:S.fg}
function setColor(c,noRecent){const t=S.editBg?S.bg:S.fg;t[0]=c[0];t[1]=c[1];t[2]=c[2];if(c[3]!=null)t[3]=c[3];HSV=rgb2hsv(t[0],t[1],t[2]);updColorUI()}
function swapColors(){const a=S.fg;S.fg=S.bg;S.bg=a;HSV=rgb2hsv(...curC().slice(0,3));updColorUI()}
function addRecent(c){const hx=toHex(c);if(S.recent[0]===hx)return;S.recent=S.recent.filter(x=>x!==hx);S.recent.unshift(hx);S.recent.length=Math.min(S.recent.length,12);renderRecent();try{localStorage.setItem('dtmstudio.recent',JSON.stringify(S.recent))}catch(e){}}
const PAL=['#000000','#3c3c3c','#7a7a7a','#b8b8b8','#ffffff','#7a3b16','#e01e37','#ff6b35','#ffb703','#ffe45e','#8ac926','#2a9d8f','#0081a7','#3a86ff','#4361ee','#7b2cbf','#c77dff','#ff5d8f','#ffc8dd','#f4d6b0','#d9a066','#2d6a4f','#023047','#1d3557'];
function buildColor(){
 const sv=$('#svC'),hue=$('#hueC'),al=$('#alphaC');
 const sizeC=()=>{for(const c of[sv,hue,al]){const r=c.parentNode.getBoundingClientRect();c.width=Math.max(10,r.width);c.height=Math.max(10,r.height)}drawPick()};
 new ResizeObserver(sizeC).observe($('#svBox'));
 const drag=(box,fn)=>{box.addEventListener('pointerdown',e=>{e.preventDefault();box.setPointerCapture(e.pointerId);fn(e);const mv=ev=>fn(ev);const up=()=>{box.removeEventListener('pointermove',mv);box.removeEventListener('pointerup',up);addRecent(curC())};box.addEventListener('pointermove',mv);box.addEventListener('pointerup',up)})};
 drag($('#svBox'),e=>{const r=sv.getBoundingClientRect();HSV[1]=clamp((e.clientX-r.left)/r.width,0,1);HSV[2]=1-clamp((e.clientY-r.top)/r.height,0,1);fromHSV()});
 drag($('#hueBox'),e=>{const r=hue.getBoundingClientRect();HSV[0]=clamp((e.clientX-r.left)/r.width,0,0.9999)*360;fromHSV()});
 drag($('#alphaBox'),e=>{const r=al.getBoundingClientRect();curC()[3]=+clamp((e.clientX-r.left)/r.width,0,1).toFixed(2);updColorUI()});
 $('#hexIn').addEventListener('change',e=>{const c=fromHex(e.target.value);if(c){setColor(c);addRecent(curC())}else updColorUI()});
 for(const[id,i]of[['#rIn',0],['#gIn',1],['#bIn',2]])$(id).addEventListener('change',e=>{const c=curC().slice();c[i]=clamp(+e.target.value||0,0,255);setColor(c)});
 $('#palette').innerHTML='';PAL.forEach(hx=>$('#palette').append(H('div',{style:'background:'+hx,title:hx,onclick:()=>{setColor(fromHex(hx));addRecent(curC())}})));
 $('#swFg').onclick=()=>{S.editBg=false;HSV=rgb2hsv(...S.fg.slice(0,3));updColorUI()};$('#swBg').onclick=()=>{S.editBg=true;HSV=rgb2hsv(...S.bg.slice(0,3));updColorUI()};
 $('#bSwap').onclick=swapColors;$('#miniColors .sw').onclick=swapColors;
 $('#miniColors .fg').onclick=()=>{S.editBg=false;HSV=rgb2hsv(...S.fg.slice(0,3));updColorUI();if(document.body.classList.contains('noside'))colorDlg()};
 $('#miniColors .bgc').onclick=()=>{S.editBg=true;HSV=rgb2hsv(...S.bg.slice(0,3));updColorUI();if(document.body.classList.contains('noside'))colorDlg()};
 try{S.recent=JSON.parse(localStorage.getItem('dtmstudio.recent')||'[]')}catch(e){}
 HSV=rgb2hsv(...S.fg.slice(0,3));sizeC();updColorUI();renderRecent();
}
function fromHSV(){const c=hsv2rgb(HSV[0],HSV[1],HSV[2]);const t=curC();t[0]=c[0];t[1]=c[1];t[2]=c[2];updColorUI(true)}
function drawPick(){const sv=$('#svC'),g=cx(sv),w=sv.width,h=sv.height;g.fillStyle=`hsl(${HSV[0]},100%,50%)`;g.fillRect(0,0,w,h);let gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,0,w,h);
 const hu=$('#hueC'),hg=cx(hu);gr=hg.createLinearGradient(0,0,hu.width,0);for(let i=0;i<=6;i++)gr.addColorStop(i/6,`hsl(${i*60},100%,50%)`);hg.fillStyle=gr;hg.fillRect(0,0,hu.width,hu.height);
 const al=$('#alphaC'),ag=cx(al);ag.fillStyle=checker||'#ccc';for(let x=0;x<al.width;x+=8)for(let y=0;y<al.height;y+=8){ag.fillStyle=((x+y)/8)%2?'#ccc':'#fff';ag.fillRect(x,y,8,8)}const c=curC();gr=ag.createLinearGradient(0,0,al.width,0);gr.addColorStop(0,rgbStr(c,0));gr.addColorStop(1,rgbStr(c,1));ag.fillStyle=gr;ag.fillRect(0,0,al.width,al.height)}
function updColorUI(keepHsv){const c=curC();if(!keepHsv){const h=rgb2hsv(c[0],c[1],c[2]);if(h[1]>0.001&&h[2]>0.001)HSV[0]=h[0];HSV[1]=h[1];HSV[2]=h[2]}drawPick();
 const sv=$('#svBox').getBoundingClientRect();$('#svK').style.left=HSV[1]*sv.width+'px';$('#svK').style.top=(1-HSV[2])*sv.height+'px';$('#svK').style.background=toHex(c);
 $('#hueK').style.left=HSV[0]/360*sv.width+'px';$('#alphaK').style.left=c[3]*sv.width+'px';
 if(document.activeElement!==$('#hexIn'))$('#hexIn').value=toHex(c).toUpperCase();$('#rIn').value=c[0];$('#gIn').value=c[1];$('#bIn').value=c[2];
 $('#swFg').style.background=rgbStr(S.fg,S.fg[3]);$('#swBg').style.background=rgbStr(S.bg,S.bg[3]);$('#swFg').classList.toggle('act',!S.editBg);$('#swBg').classList.toggle('act',S.editBg);
 $('#miniColors .fg').style.background=rgbStr(S.fg,1);$('#miniColors .bgc').style.background=rgbStr(S.bg,1);
 const sh=$('#shades');sh.innerHTML='';for(let i=0;i<9;i++){const k=(i-4)/4;const col=k<0?c.slice(0,3).map(v=>Math.round(v*(1+k*0.85))):c.slice(0,3).map(v=>Math.round(v+(255-v)*k*0.85));sh.append(H('div',{style:`background:${toHex(col)};${i===4?'outline:2px solid var(--acc);outline-offset:1px':''}`,title:'Schattierung',onclick:()=>{setColor(col);addRecent(curC())}}))}
 renderFocusBar();
}
function renderRecent(){const r=$('#recent');r.innerHTML='';S.recent.slice(0,12).forEach(hx=>r.append(H('div',{style:'background:'+hx,title:'Zuletzt: '+hx,onclick:()=>setColor(fromHex(hx))})))}
