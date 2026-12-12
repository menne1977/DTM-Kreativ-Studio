
/* ===================== Text: viele Effekte, Stile, Schriftliste mit Pfeiltasten ===================== */
var TXB={fill:'solid',c1:'#000000',c2:'#ffffff',fang:90,fsc:14,
 outline:0,oc:'#ffffff',opos:'out',o2:0,oc2:'#000000',
 shadow:false,shc:'#000000',shd:6,shb:8,sha:45,shop:60,
 glow:0,glc:'#ffd400',gls:2,
 depth:0,dst:'ext',dang:45,c3:'#444444',
 bevel:0,gloss:0,box:false,boxc:'#ffeb3b',boxp:20,boxr:12,
 curve:0,ls:0,lh:1.2,cas:'none',ul:false,st:false};
var FONT_EXTRA=['Verdana','Tahoma','Trebuchet MS','Segoe UI','Calibri','Cambria','Candara','Consolas','Constantia','Corbel','Franklin Gothic Medium','Palatino Linotype','Book Antiqua','Garamond','Lucida Console','Lucida Sans Unicode','Brush Script MT','Segoe Script','Ink Free','Gabriola','Bahnschrift','Century Gothic','Rockwell','Copperplate','Papyrus','Futura','Gill Sans','Helvetica Neue','Helvetica','Optima','Didot','Baskerville','Bookman','Avenir','Menlo','Monaco','Courier','Hoefler Text','Noteworthy','Marker Felt','Chalkboard SE','Roboto','Noto Sans','Noto Serif','Open Sans','Lato','Montserrat','Oswald'];
function fontHas(n){try{const m=document.createElement('canvas').getContext('2d'),t='mmmmmmmmmmlliWW@#';return['monospace','serif','sans-serif'].some(b=>{m.font='72px '+b;const w0=m.measureText(t).width;m.font='72px "'+n+'",'+b;return m.measureText(t).width!==w0})}catch(e){return false}}
function fontsExtra(){if(fontsExtra.done)return;fontsExtra.done=true;for(const n of FONT_EXTRA){const v='"'+n+'", sans-serif';if(!FONTS.some(f=>f[0]===v||f[1]===n)&&fontHas(n)){const i=FONTS.findIndex(f=>/★$/.test(f[1]));const e=[v,n];if(i<0)FONTS.push(e);else FONTS.splice(i,0,e)}}}
const txHexRgb=h=>{h=String(h||'#000').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0;return[(n>>16)&255,(n>>8)&255,n&255]};
const txMix=(a,b,t)=>{const x=txHexRgb(a),y=txHexRgb(b);return'#'+[0,1,2].map(i=>('0'+Math.round(x[i]+(y[i]-x[i])*t).toString(16)).slice(-2)).join('')};
const txRgba=(h,a)=>{const x=txHexRgb(h);return`rgba(${x[0]},${x[1]},${x[2]},${a})`};
function txRR(g,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
const TX_GRADS={rainbow:[[0,'#ff3b30'],[.17,'#ff9500'],[.33,'#ffd60a'],[.5,'#34c759'],[.67,'#0a84ff'],[.83,'#5e5ce6'],[1,'#ff2d92']],chrome:[[0,'#ffffff'],[.42,'#8fa4bd'],[.5,'#1f2a3a'],[.58,'#9db3cc'],[1,'#ffffff']],gold:[[0,'#fff6c0'],[.4,'#f5c84c'],[.5,'#9a6a00'],[.62,'#ffe27a'],[1,'#b07a10']],fire:[[0,'#fff3a0'],[.45,'#ff9a1f'],[1,'#d11a0a']],ice:[[0,'#ffffff'],[.5,'#9fe3ff'],[1,'#2f7de1']]};
/* Zeichnet Text mit allen Effekten auf eine eigene Fläche. k = Maßstab (Vorschau), Rückgabe {c, ox, oy} */
function txtRender(o,txt,k){k=k||1;const size=Math.max(3,o.size*k),lh=size*(o.lh||1.2),e=v=>(v||0)*k;
 let T=String(txt==null||txt===''?' ':txt);if(o.cas==='up')T=T.toUpperCase();else if(o.cas==='low')T=T.toLowerCase();const lines=T.split('\n');
 const fs=`${o.italic?'italic ':''}${o.bold?'bold ':''}${size}px ${o.font}`;const m0=mk(4,4),mg=cx(m0);mg.font=fs;const hasLS='letterSpacing'in mg,LS=(o.ls||0)*size/100;
 const wid=s=>{if(hasLS){mg.letterSpacing=LS+'px';return mg.measureText(s).width}return mg.measureText(s).width+LS*[...s].length};
 const W=lines.map(wid),BW=Math.max(1,...W),BH=lines.length*lh,th=(o.curve||0)*Math.PI/180,items=[];
 lines.forEach((ln,i)=>{if(Math.abs(th)<.01){items.push({t:ln,x:o.align==='center'?(BW-W[i])/2:o.align==='right'?BW-W[i]:0,y:i*lh,r:0,s:1})}
  else{const R=W[i]/th;let s=-W[i]/2;const xc=BW/2,yc=i*lh;if(hasLS)mg.letterSpacing='0px';for(const ch of ln){const cw=mg.measureText(ch).width,w=cw+LS,sm=s+w/2,phi=sm/R;items.push({t:ch,x:xc+R*Math.sin(phi),y:yc+R*(1-Math.cos(phi)),r:phi,s:0,w:cw});s+=w}}});
 let x0=0,y0=0,x1=BW,y1=BH;for(const it of items){if(!it.s){const r=size*.95;x0=Math.min(x0,it.x-r);x1=Math.max(x1,it.x+r);y0=Math.min(y0,it.y-r);y1=Math.max(y1,it.y+r*1.4)}}
 const pad=Math.ceil(e(o.outline)+e(o.o2)+(o.shadow?e(o.shd)+e(o.shb)*2:0)+e(o.glow)*2.2+e(o.depth)+size*.12+(o.box?e(o.boxp):0)+4);
 const ox=pad-x0,oy=pad-y0,cw=Math.ceil(x1-x0+2*pad),ch=Math.ceil(y1-y0+2*pad);if(cw*ch>40e6)throw new Error('Der Text ist zu groß für diese Effekte – bitte Größe oder Tiefe verkleinern');
 const c=mk(cw,ch),g=cx(c);const setup=x=>{x.translate(ox,oy);x.textBaseline='top';x.lineJoin='round';x.miterLimit=2;x.font=fs;if(hasLS)x.letterSpacing=LS+'px'};setup(g);
 const draw1=(x,mode,it)=>{const f=mode==='fill'?'fillText':'strokeText';if(it.s){if(hasLS||!LS)x[f](it.t,it.x,it.y);else{let px=it.x;for(const chh of it.t){x[f](chh,px,it.y);px+=x.measureText(chh).width+LS}}}else{x.save();x.translate(it.x,it.y);x.rotate(it.r);x[f](it.t,-it.w/2,0);x.restore()}};
 const pass=(x,mode)=>{for(const it of items)draw1(x,mode,it)};const olw=e(o.outline)+e(o.o2);const strokeAll=(x,w,col)=>{x.lineWidth=w*2;x.strokeStyle=col;pass(x,'stroke')};
 /* Hintergrundfläche */
 if(o.box){const bp=e(o.boxp),bx=Math.abs(th)<.01?0:x0+size*.05,bw=Math.abs(th)<.01?BW:x1-x0-size*.1,by=Math.abs(th)<.01?0:y0+size*.05,bh=Math.abs(th)<.01?BH:y1-y0-size*.1;g.fillStyle=o.boxc;txRR(g,bx-bp,by-bp,bw+2*bp,bh+2*bp,e(o.boxr));g.fill()}
 /* Tiefe / lange Schatten */
 if(o.depth>0){const D=Math.max(1,Math.round(e(o.depth))),a=(o.dang||0)*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),stp=Math.max(1,D/220);
  for(let n=D;n>=1;n-=stp){const f=n/D;let col=o.c3,al=1;if(o.dst==='ext')col=txMix(o.c3,'#000000',.45*f);else if(o.dst==='fade')al=Math.max(0,.85*(1-f));
   g.save();g.globalAlpha=al;g.translate(dx*n,dy*n);g.fillStyle=col;pass(g,'fill');if(olw>0){g.lineWidth=olw*2;g.strokeStyle=col;pass(g,'stroke')}g.restore()}}
 /* Schatten und Leuchten: Umriss außerhalb zeichnen, nur der Schatten landet im Bild */
 const OFF=cw+60,cast=(col,dx,dy,blur,n)=>{for(let i=0;i<n;i++){g.save();g.shadowColor=col;g.shadowBlur=blur;g.shadowOffsetX=dx+OFF;g.shadowOffsetY=dy;g.translate(-OFF,0);g.fillStyle='#000';g.strokeStyle='#000';if(o.fill!=='none')pass(g,'fill');if(olw>0||o.fill==='none'){g.lineWidth=Math.max(olw,0)*2;if(g.lineWidth>0)pass(g,'stroke')}g.restore()}};
 if(o.glow>0)cast(o.glc,0,0,e(o.glow)*2,Math.max(1,o.gls|0));
 if(o.shadow){const a=(o.sha||0)*Math.PI/180;cast(txRgba(o.shc,Math.max(0,Math.min(1,(o.shop==null?60:o.shop)/100))),Math.cos(a)*e(o.shd),Math.sin(a)*e(o.shd),e(o.shb)*2,1)}
 /* Konturen (außen) */
 if(o.o2>0)strokeAll(g,e(o.outline)+e(o.o2),o.oc2);if(o.outline>0&&o.opos!=='mid')strokeAll(g,e(o.outline),o.oc);
 /* Füllung */
 if(o.fill!=='none'){const a=(o.fang||0)*Math.PI/180,mx=BW/2,my=BH/2,L=(Math.abs(Math.cos(a))*BW+Math.abs(Math.sin(a))*BH)||1;
  const lg=st=>{const gr=g.createLinearGradient(mx-Math.cos(a)*L/2,my-Math.sin(a)*L/2,mx+Math.cos(a)*L/2,my+Math.sin(a)*L/2);st.forEach(([p,col])=>gr.addColorStop(p,col));return gr};
  let fsty=o.c1;const t=o.fill;
  if(t==='grad')fsty=lg([[0,o.c1],[1,o.c2]]);else if(TX_GRADS[t])fsty=lg(TX_GRADS[t]);
  else if(t==='stripes'||t==='dots'||t==='check'){const sz=Math.max(3,Math.round(e(o.fsc))),pc=mk(sz*2,sz*2),pg=cx(pc);pg.fillStyle=t==='stripes'?o.c1:o.c2;pg.fillRect(0,0,sz*2,sz*2);pg.fillStyle=t==='stripes'?o.c2:o.c1;
   if(t==='stripes')pg.fillRect(0,sz,sz*2,sz);else if(t==='dots'){pg.beginPath();pg.arc(sz,sz,sz*.55,0,7);pg.fill()}else{pg.fillRect(0,0,sz,sz);pg.fillRect(sz,sz,sz,sz)}
   fsty=g.createPattern(pc,'repeat');try{if(t==='stripes')fsty.setTransform(new DOMMatrix().rotate((o.fang||90)-90))}catch(x){}}
  g.fillStyle=fsty;pass(g,'fill')}
 if(o.outline>0&&o.opos==='mid')strokeAll(g,e(o.outline),o.oc);
 /* Relief und Glanz */
 const mask=()=>{const mm=mk(cw,ch),q=cx(mm);setup(q);q.fillStyle='#fff';pass(q,'fill');return mm};
 if(o.bevel>0&&o.fill!=='none'){const M=mask(),d=Math.max(1,Math.round(size*.02*(o.bevel/50)));
  const rim=(sx,sy,col,al)=>{const r=mk(cw,ch),rg=cx(r);rg.drawImage(M,0,0);rg.globalCompositeOperation='destination-out';rg.drawImage(M,sx,sy);rg.globalCompositeOperation='source-in';rg.fillStyle=col;rg.fillRect(0,0,cw,ch);
   const t2=mk(cw,ch),tg=cx(t2);try{tg.filter='blur('+Math.max(.4,d*.35)+'px)'}catch(x){}tg.drawImage(r,0,0);tg.filter='none';tg.globalCompositeOperation='destination-in';tg.drawImage(M,0,0);g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=al;g.drawImage(t2,0,0);g.restore()};
  rim(d,d,'#ffffff',Math.min(1,.15+.85*o.bevel/100));rim(-d,-d,'#000000',.65*o.bevel/100)}
 if(o.gloss>0&&o.fill!=='none'){const M=mask(),r=mk(cw,ch),rg=cx(r);for(let i=0;i<lines.length;i++){const yy=oy+i*lh,gr=rg.createLinearGradient(0,yy,0,yy+lh*.62);gr.addColorStop(0,'rgba(255,255,255,'+(.75*o.gloss/100)+')');gr.addColorStop(1,'rgba(255,255,255,0)');rg.fillStyle=gr;rg.fillRect(0,yy,cw,lh*.62)}
  rg.globalCompositeOperation='destination-in';rg.drawImage(M,0,0);g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(r,0,0);g.restore()}
 /* Unterstreichen / Durchstreichen */
 if((o.ul||o.st)&&Math.abs(th)<.01){g.fillStyle=o.fill==='solid'||o.fill==='none'?o.c1:txMix(o.c1,o.c2,.5);const tk=Math.max(1,size*.06);items.forEach((it,i)=>{const w=W[i];if(o.ul)g.fillRect(it.x,it.y+size*1.02,w,tk);if(o.st)g.fillRect(it.x,it.y+size*.56,w,tk)})}
 return{c,ox,oy,bw:BW,bh:BH}}
/* Stile: Werte in Bruchteilen der Schriftgröße s */
const TX_PRESETS=[
 ['Einfach',s=>({})],
 ['Kontur',s=>({outline:Math.round(s*.06),oc:'#ffffff'})],
 ['Schatten',s=>({shadow:true,shd:Math.round(s*.06),shb:Math.round(s*.07),shop:60,sha:45})],
 ['Aufkleber',s=>({outline:Math.round(s*.08),oc:'#ffffff',o2:Math.round(s*.025),oc2:'#c9ccd2',shadow:true,shd:Math.round(s*.03),shb:Math.round(s*.05),shop:50})],
 ['Neon',s=>({c1:'#ffffff',outline:Math.round(s*.025),oc:'#ff2bd6',opos:'mid',glow:Math.round(s*.2),glc:'#ff2bd6',gls:3})],
 ['Neon blau',s=>({c1:'#ffffff',outline:Math.round(s*.025),oc:'#22d3ff',opos:'mid',glow:Math.round(s*.2),glc:'#22d3ff',gls:3})],
 ['Gold',s=>({fill:'gold',outline:Math.round(s*.02),oc:'#5c3d00',opos:'mid',bevel:60,gloss:30,shadow:true,shd:Math.round(s*.04),shb:Math.round(s*.05)})],
 ['Chrom',s=>({fill:'chrome',outline:Math.round(s*.02),oc:'#1b2430',opos:'mid',bevel:40,gloss:25,shadow:true,shd:Math.round(s*.04),shb:Math.round(s*.05)})],
 ['Comic',s=>({c1:'#ffd400',outline:Math.round(s*.07),oc:'#111111',depth:Math.round(s*.07),dang:45,dst:'long',c3:'#111111'})],
 ['Retro 3D',s=>({c1:'#ff5e5b',outline:Math.round(s*.02),oc:'#ffffff',depth:Math.round(s*.12),dang:60,dst:'ext',c3:'#7a1fa2'})],
 ['Lange Schatten',s=>({c1:'#ffffff',depth:Math.round(s*.9),dang:45,dst:'fade',c3:'#1f2d3d'})],
 ['Regenbogen',s=>({fill:'rainbow',fang:0,outline:Math.round(s*.03),oc:'#000000'})],
 ['Feuer',s=>({fill:'fire',glow:Math.round(s*.12),glc:'#ff6a00',gls:2})],
 ['Eis',s=>({fill:'ice',outline:Math.round(s*.02),oc:'#ffffff',opos:'mid',glow:Math.round(s*.1),glc:'#7fd6ff',gloss:40})],
 ['Prägung',s=>({c1:'#d5d5d5',bevel:85,shadow:true,shd:Math.round(s*.03),shb:Math.round(s*.04),shop:45})],
 ['Hohl',s=>({fill:'none',outline:Math.round(s*.04),oc:'#000000',opos:'mid'})],
 ['Pop-Art',s=>({fill:'dots',c1:'#ff3b30',c2:'#ffe14d',fsc:Math.max(5,Math.round(s*.12)),outline:Math.round(s*.05),oc:'#000000',depth:Math.round(s*.06),dang:45,dst:'long',c3:'#000000'})],
 ['Streifen',s=>({fill:'stripes',c1:'#ffffff',c2:'#e11d48',fsc:Math.max(4,Math.round(s*.1)),fang:45,outline:Math.round(s*.03),oc:'#111111'})],
 ['Schild',s=>({c1:'#111111',box:true,boxc:'#ffeb3b',boxp:Math.round(s*.25),boxr:Math.round(s*.2)})],
 ['Bogen',s=>({curve:140,outline:Math.round(s*.04),oc:'#ffffff',shadow:true,shd:Math.round(s*.04),shb:Math.round(s*.05)})]];
function txtSaveOpts(){try{const o=Object.assign({},TO.text);localStorage.setItem('dtmTextOpts',JSON.stringify(o))}catch(e){}}
try{const sv=JSON.parse(localStorage.getItem('dtmTextOpts')||'null');if(sv)Object.assign(TO.text,sv)}catch(e){}
function textDialog(p,edit){const o=TO.text;for(const k in TXB)if(!(k in o))o[k]=TXB[k];if(edit&&edit.txt){Object.assign(o,JSON.parse(JSON.stringify(edit.txt.o)))}else{o.c1=hexOf(S.fg);if(!o._oc){o.oc=hexOf(S.bg);o._oc=1}}
 if(!o.rel)o.rel=1/12;if(!(edit&&edit.txt))o.size=Math.max(10,Math.round(o.rel*Math.min(S.w,S.h)));fontsExtra();
 const ta=H('textarea',{rows:2,style:'width:100%;font-size:18px',placeholder:'Dein Text…'});if(edit&&edit.txt)ta.value=edit.txt.text;
 const bgs=['checker','#ffffff','#1e1f24','#8a8f98'];let bgi=0;
 const prev=H('canvas',{style:'max-width:100%;display:block;margin:0 auto;cursor:pointer',title:'Antippen: Hintergrund der Vorschau wechseln'});const pbox=H('div',{style:'border-radius:10px;padding:8px;overflow:auto;max-height:190px;text-align:center;background-color:#ddd;background-image:repeating-conic-gradient(#bbb 0% 25%,#e8e8e8 0% 50%);background-size:16px 16px'},prev);const pnote=H('div',{style:'font-size:11.5px;color:var(--dim);text-align:center'});
 const setBg=()=>{const b=bgs[bgi];pbox.style.backgroundImage=b==='checker'?'repeating-conic-gradient(#bbb 0% 25%,#e8e8e8 0% 50%)':'none';pbox.style.backgroundColor=b==='checker'?'#ddd':b};prev.onclick=()=>{bgi=(bgi+1)%bgs.length;setBg()};
 let tmr=null,seq=0;const rp=()=>{clearTimeout(tmr);tmr=setTimeout(render,35)};
 const render=()=>{const my=++seq;try{const kp=Math.max(.05,Math.min(5,S.zoom));const r=txtRender(o,ta.value||'Vorschau',kp);if(my!==seq)return;prev.width=r.c.width;prev.height=r.c.height;cx(prev).drawImage(r.c,0,0);pnote.textContent='Vorschau in Bildschirmgröße (Zoom '+Math.round(S.zoom*100)+' %) – Text: '+o.size+' px'}catch(e){pnote.textContent=e.message}};
 ta.addEventListener('input',()=>{rp();if(showTxt)listRender()});
 /* ---- Schriftliste (Pfeiltasten) ---- */
 let q='',showTxt=false,shown=[];const search=H('input',{type:'text',placeholder:'Schrift suchen …',style:'flex:1;min-width:120px',oninput:e=>{q=e.target.value.trim().toLowerCase();listRender()}});
 const list=H('div',{id:'txtFontList',tabindex:0,style:'height:178px;overflow:auto;position:relative;border:1px solid var(--line);border-radius:9px;background:var(--panel2);outline-offset:2px'});
 const fidx=()=>FONTS.findIndex(f=>f[0]===o.font);
 const mark=sc=>{const cur=fidx();[...list.children].forEach(el=>{const on=+el.dataset.i===cur;el.style.background=on?'var(--acc,#4f8cff)':'';el.style.color=on?'#fff':'';if(on&&sc){const t=el.offsetTop,b=t+el.offsetHeight;if(t<list.scrollTop)list.scrollTop=t;else if(b>list.scrollTop+list.clientHeight)list.scrollTop=b-list.clientHeight}})};
 const pick=i=>{o.font=FONTS[i][0];mark(true);fcount.textContent=(shown.indexOf(i)+1)+' / '+shown.length;rp()};
 const stepF=d=>{if(!shown.length)return;let c=shown.indexOf(fidx());c=c<0?(d>0?0:shown.length-1):Math.max(0,Math.min(shown.length-1,c+d));pick(shown[c])};
 const listRender=()=>{list.innerHTML='';shown=[];const sample=(ta.value.split('\n')[0]||'').slice(0,28)||'Beispieltext';FONTS.forEach(([v,n],i)=>{if(q&&!n.toLowerCase().includes(q))return;shown.push(i);list.append(H('div',{'data-i':i,title:n,style:'padding:6px 10px;font-size:20px;line-height:1.25;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:'+v+';font-weight:'+(o.bold?'bold':'normal')+';font-style:'+(o.italic?'italic':'normal'),onclick:()=>{pick(i);list.focus()}},showTxt?sample:n))});mark(true);fcount.textContent=(shown.indexOf(fidx())+1)+' / '+shown.length};
 const fcount=H('span',{style:'font-size:12px;color:var(--dim);min-width:48px;text-align:right'});
 const onKey=e=>{if(!list.isConnected||!$('#modalWrap').classList.contains('show')){document.removeEventListener('keydown',onKey,true);return}const ae=document.activeElement,tag=ae&&ae.tagName,inField=tag==='TEXTAREA'||tag==='INPUT'||tag==='SELECT',inList=ae===list||ae===search,mod=e.ctrlKey||e.altKey||e.metaKey,k=e.key;
  if(k==='ArrowDown'||k==='ArrowUp'){if(inList||mod||!inField){e.preventDefault();e.stopPropagation();stepF(k==='ArrowDown'?1:-1)}}
  else if(inList&&(k==='PageDown'||k==='PageUp')){e.preventDefault();stepF(k==='PageDown'?8:-8)}
  else if(inList&&(k==='Home'||k==='End')){e.preventDefault();if(shown.length)pick(shown[k==='Home'?0:shown.length-1])}};
 document.addEventListener('keydown',onKey,true);
 const fontBox=H('div',{style:'display:flex;flex-direction:column;gap:6px'},H('div',{class:'fr',style:'gap:6px'},H('label',{},'Schrift'),search,H('button',{title:'Vorherige Schrift (↑)',onclick:()=>stepF(-1),style:'min-width:38px'},'▲'),H('button',{title:'Nächste Schrift (↓)',onclick:()=>stepF(1),style:'min-width:38px'},'▼'),fcount),list,
  H('div',{class:'fr',style:'justify-content:space-between;flex-wrap:wrap;gap:6px'},H('div',{style:'font-size:11.5px;color:var(--dim)'},'Mit den Pfeiltasten ↑ ↓ durch die Schriften gehen (Liste anklicken; im Textfeld Strg + ↑/↓). Bild↑/Bild↓ springt, Pos1/Ende zum Anfang/Ende.'),chk('Eigenen Text in der Liste zeigen',{get v(){return showTxt},set v(x){showTxt=x}},'v',()=>listRender())));
 /* ---- Stile ---- */
 const chips=H('div',{style:'display:flex;gap:8px;overflow-x:auto;padding:2px 0 6px'});
 const applyPreset=fn=>{const c1=o.c1,keep={font:o.font,size:o.size,bold:o.bold,italic:o.italic,align:o.align};Object.assign(o,TXB,{c1});Object.assign(o,fn(o.size));Object.assign(o,keep);build();rp()};
 TX_PRESETS.forEach(([n,fn],i)=>{const cv=H('canvas',{width:88,height:46,style:'width:88px;height:46px;border-radius:6px;background:#d8d8d8'});chips.append(H('button',{style:'flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 6px;min-height:0',title:n,onclick:()=>applyPreset(fn)},cv,H('span',{style:'font-size:11.5px'},n)));
  setTimeout(()=>{try{if(!document.body.contains(cv))return;const oo=Object.assign({},o,TXB,{c1:o.c1,size:26,font:o.font,bold:o.bold,italic:o.italic,align:'left'},fn(26));const r=txtRender(oo,'Abc',1);const s=Math.min(1,84/r.c.width,42/r.c.height);cx(cv).drawImage(r.c,(88-r.c.width*s)/2,(46-r.c.height*s)/2,r.c.width*s,r.c.height*s)}catch(x){}},40+i*25)});
 /* ---- Einstellungen ---- */
 const nr=(l,k,mn,mx,st,fm)=>numRow(l,o,k,mn,mx,st||1,rp,fm);
 const col=(l,k)=>H('div',{class:'fr'},H('label',{},l),H('input',{type:'color',value:o[k],oninput:e=>{o[k]=e.target.value;rp()},style:'width:56px;height:34px;padding:0;border:none;background:none'}));
 const sl=(l,k,opts)=>H('div',{class:'fr'},H('label',{},l),selEl(o[k],[{o:opts}],v=>{o[k]=v;rp()}));
 const ck=(l,k)=>H('div',{class:'fr'},chk(l,o,k,rp));
 const sec=(t,open,...ch)=>{const d=H('details',{style:'border:1px solid var(--line);border-radius:9px;padding:6px 10px'},H('summary',{style:'cursor:pointer;font-weight:600;padding:4px 0'},t),H('div',{style:'display:flex;flex-direction:column;gap:6px;padding:6px 0'},...ch));if(open)d.open=true;return d};
 const ctl=H('div',{style:'display:flex;flex-direction:column;gap:8px'});
 const build=()=>{const wasOpen=[...ctl.querySelectorAll('details')].map(d=>d.open);ctl.innerHTML='';
  const fills=[['solid','Einfarbig'],['grad','Verlauf (2 Farben)'],['rainbow','Regenbogen'],['gold','Gold'],['chrome','Chrom'],['fire','Feuer'],['ice','Eis'],['stripes','Streifen'],['dots','Punkte'],['check','Karo'],['none','Keine (hohl)']];
  const f=o.fill,needC2=f==='grad'||f==='stripes'||f==='dots'||f==='check',needAng=f==='grad'||f==='stripes'||TX_GRADS[f];
  const secs=[
   sec('Schrift & Form',true,H('div',{class:'fr'},chk('Fett',o,'bold',()=>{listRender();rp()}),chk('Kursiv',o,'italic',()=>{listRender();rp()})),numRow('Größe px',o,'size',6,2400,1,()=>{o.rel=o.size/Math.min(S.w,S.h);rp()}),H('div',{class:'fr'},H('label',{},'Ausrichtung'),tgl([['left','Links'],['center','Mitte'],['right','Rechts']],o,'align',rp)),nr('Buchstabenabstand %','ls',-20,100),nr('Zeilenabstand','lh',.6,3,.05,v=>(+v).toFixed(2)),nr('Bogen °  (− = Mulde)','curve',-300,300),sl('Schreibweise','cas',[['none','Wie getippt'],['up','GROSSBUCHSTABEN'],['low','kleinbuchstaben']]),H('div',{class:'fr'},chk('Unterstrichen',o,'ul',rp),chk('Durchgestrichen',o,'st',rp))),
   sec('Füllung',true,sl('Art','fill',fills),...(f==='none'?[]:[col(needC2?'Farbe 1':'Farbe','c1')]),...(needC2&&f!=='none'?[col('Farbe 2','c2')]:[]),...(needAng?[nr('Richtung °','fang',0,359)]:[]),...(f==='stripes'||f==='dots'||f==='check'?[nr('Muster-Größe px','fsc',3,200),...(f==='stripes'?[nr('Richtung °','fang',0,359)]:[])]:[])),
   sec('Kontur',false,nr('Breite px','outline',0,120),col('Farbe','oc'),sl('Lage','opos',[['out','Außen'],['mid','Mittig (über der Füllung)']]),nr('2. Kontur (außen) px','o2',0,120),col('Farbe 2. Kontur','oc2')),
   sec('Schatten',false,ck('Schatten an','shadow'),nr('Abstand px','shd',0,200),nr('Weichheit px','shb',0,150),nr('Richtung °','sha',0,359),nr('Deckkraft %','shop',0,100),col('Farbe','shc')),
   sec('Leuchten',false,nr('Größe px','glow',0,200),nr('Stärke (1–4)','gls',1,4),col('Farbe','glc')),
   sec('3D / Tiefe / Lange Schatten',false,nr('Tiefe px','depth',0,600),sl('Art','dst',[['ext','3D-Block (nach hinten dunkler)'],['long','Lange Schatten (einfarbig)'],['fade','Lange Schatten (verlaufen aus)']]),nr('Richtung °','dang',0,359),col('Farbe','c3')),
   sec('Relief & Glanz',false,nr('Relief (Prägung) %','bevel',0,100),nr('Glanz %','gloss',0,100)),
   sec('Hintergrundfläche (Schild)',false,ck('Fläche hinter dem Text','box'),col('Farbe','boxc'),nr('Rand px','boxp',0,300),nr('Rundung px','boxr',0,300))];
  secs.forEach((d,i)=>{if(wasOpen[i]!==undefined)d.open=wasOpen[i];ctl.append(d)})};
 modal(edit&&edit.txt?'Text bearbeiten':'Text einfügen',[H('div',{style:'display:flex;flex-direction:column;gap:10px;min-width:min(600px,86vw)'},ta,pbox,pnote,fontBox,H('div',{style:'font-weight:600'},'Stile'),chips,ctl)],
  [['Abbrechen'],[edit&&edit.txt?'Übernehmen':'Einfügen',()=>{const txt=ta.value;if(!txt.trim())return false;let r;try{r=txtRender(o,txt,1)}catch(e){toast(e.message,4000);return false}
   txtSaveOpts();const rec={text:txt,o:JSON.parse(JSON.stringify(o))};
   if(edit&&edit.txt){tfCommit();pushU(docE());const l=edit;const bb=alphaBBox(l.c);const cxp=bb?bb.x+bb.w/2:l.txt.cx,cyp=bb?bb.y+bb.h/2:l.txt.cy;l.x.save();l.x.setTransform(1,0,0,1,0,0);l.x.clearRect(0,0,S.w,S.h);l.x.restore();l.x.drawImage(r.c,Math.round(cxp-r.ox-r.bw/2),Math.round(cyp-r.oy-r.bh/2));rec.cx=cxp;rec.cy=cyp;l.txt=rec;l.name='Text: '+txt.slice(0,16);afterChange(true);return}
   rec.cx=p.x;rec.cy=p.y;const l=addLayer('Text: '+txt.slice(0,16));l.txt=rec;l.x.drawImage(r.c,Math.round(p.x-r.ox-r.bw/2),Math.round(p.y-r.oy-r.bh/2));thumbs();renderLayers();dirty();setTool('move');tfStart()},'pri']]);
 setBg();build();listRender();render();setTimeout(()=>ta.focus(),100)}
try{MANUAL.push(['Text: Schriften und Effekte',`<p>Werkzeug <b>Text (T)</b> – tippe aufs Bild, schreibe den Text und wähle Schrift und Stil.</p><p><b>Schriften durchblättern:</b> Klick in die Schriftliste, dann mit den Pfeiltasten <b>↑ ↓</b> eine Schrift nach der anderen ansehen – die Vorschau oben ändert sich sofort. Im Textfeld geht es mit <b>Strg + ↑/↓</b>. Bild↑/Bild↓ springt, Pos1/Ende zum Anfang/Ende. Auf dem Pad die Knöpfe ▲ ▼. Die Suche filtert die Liste. Eigene Schriften lädst du unter Extras → Schriften (Systemschriften am PC ebenfalls).</p><p><b>Stile:</b> ein Fingertipp setzt fertige Looks wie Neon, Gold, Chrom, Comic, Retro 3D, Aufkleber, Feuer, Eis, Prägung oder Bogen. Danach kannst du alles weiter anpassen.</p><p><b>Effekte:</b> Füllung (Verlauf, Regenbogen, Gold, Chrom, Muster), doppelte Kontur, Schatten, Leuchten, 3D-Tiefe und lange Schatten, Relief und Glanz, Bogen-Text, Buchstaben- und Zeilenabstand, Groß-/Kleinschreibung, Unter-/Durchstreichen und eine Hintergrundfläche (Schild). Ein Tipp auf die Vorschau wechselt deren Hintergrund.</p>`])}catch(e){}
