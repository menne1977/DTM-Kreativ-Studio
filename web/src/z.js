/* ===================== Verläufe: Metallic, Licht, Schimmer, Glitzer, Selbstbau ===================== */
function gdMix(a,b,t){const x=txHexRgb(a),y=txHexRgb(b);return[0,1,2].map(i=>x[i]+(y[i]-x[i])*t)}
function gdColAt(st,t){if(t<=st[0][0])return txHexRgb(st[0][1]);for(let i=1;i<st.length;i++)if(t<=st[i][0]){const a=st[i-1],b=st[i],k=b[0]===a[0]?0:(t-a[0])/(b[0]-a[0]);return gdMix(a[1],b[1],k)}return txHexRgb(st[st.length-1][1])}
const gdHex=c=>'#'+c.map(v=>('0'+Math.round(Math.max(0,Math.min(255,v))).toString(16)).slice(-2)).join('');
function gdStops(G,rev){let st=G.s.slice().sort((x,y)=>x[0]-y[0]);if(rev)st=st.slice().reverse().map(([p,c])=>[1-p,c]);const f=G.fx||{};
 if(f.rep>1){const n=Math.round(f.rep),out=[];for(let k=0;k<n;k++){const seg=(f.mir&&k%2)?st.slice().reverse().map(([p,c])=>[1-p,c]):st;for(const[p,c]of seg)out.push([(k+p)/n,c])}st=out.sort((a,b)=>a[0]-b[0])}
 if(f.steps>=2){const n=Math.round(f.steps),out=[];for(let i=0;i<n;i++){const c=gdHex(gdColAt(st,(i+.5)/n));out.push([i/n,c],[Math.min(1,(i+1)/n-.0005),c])}st=out}
 return st}
const _gdNoise={};
function gdPattern(kind){if(_gdNoise[kind])return _gdNoise[kind];let seed=kind==='glit'?7:kind==='brush'?3:11;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const sz=256,c=mk(sz,sz),g=cx(c);
 if(kind==='glit'){g.clearRect(0,0,sz,sz);for(let i=0;i<260;i++){const x=rnd()*sz,y=rnd()*sz,r=.5+rnd()*1.3,a=.35+rnd()*.65;g.fillStyle=`rgba(255,255,255,${a})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();if(rnd()<.25){g.fillRect(x-r*3,y-.4,r*6,.8);g.fillRect(x-.4,y-r*3,.8,r*6)}}}
 else{const id=g.createImageData(sz,sz),d=id.data;for(let i=0;i<d.length;i+=4){const v=kind==='brush'?(rnd()<.5?rnd()*255:128+(rnd()-.5)*90):rnd()*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}g.putImageData(id,0,0)}
 return _gdNoise[kind]=c}
function gdOverlay(g,W,H,kind,comp,alpha,ang,sx,sy){const pat=g.createPattern(gdPattern(kind),'repeat');if(!pat)return;try{pat.setTransform(new DOMMatrix().rotate(ang||0).scale(sx||1,sy||1))}catch(e){}g.save();g.globalCompositeOperation=comp;g.globalAlpha=Math.max(0,Math.min(1,alpha));g.fillStyle=pat;g.fillRect(0,0,W,H);g.restore()}
function gradPaint(g,G,o,a,W,H,fast){const st=gdStops(G,o.rev),L=Math.hypot(a.x1-a.x0,a.y1-a.y0)||1;let gr;
 if(o.type==='radial')gr=g.createRadialGradient(a.x0,a.y0,0,a.x0,a.y0,L);else if(o.type==='conic'&&g.createConicGradient)gr=g.createConicGradient(Math.atan2(a.y1-a.y0,a.x1-a.x0),a.x0,a.y0);else gr=g.createLinearGradient(a.x0,a.y0,a.x1,a.y1);
 if(o.type==='mirror'){gr=g.createLinearGradient(a.x0-(a.x1-a.x0),a.y0-(a.y1-a.y0),a.x1,a.y1);for(const[p,c]of st){gr.addColorStop(p/2,c);gr.addColorStop(1-p/2,c)}}else for(const[p,c]of st)gr.addColorStop(Math.max(0,Math.min(1,p)),c);
 g.save();g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle=gr;g.fillRect(0,0,W,H);g.restore();
 const f=G.fx;if(!f)return;const diag=Math.hypot(W,H);
 if(f.iri>0){const an=(f.iriAng==null?30:f.iriAng)*Math.PI/180,d=Math.abs(Math.cos(an))*W+Math.abs(Math.sin(an))*H,mx=W/2,my=H/2,q=g.createLinearGradient(mx-Math.cos(an)*d/2,my-Math.sin(an)*d/2,mx+Math.cos(an)*d/2,my+Math.sin(an)*d/2);const rb=['#ff5ea8','#ffd35e','#5effa0','#5ec8ff','#a35eff','#ff5ea8'];rb.forEach((c,i)=>q.addColorStop(i/(rb.length-1),c));g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=Math.min(1,f.iri/100);g.fillStyle=q;g.fillRect(0,0,W,H);g.globalCompositeOperation='overlay';g.globalAlpha=Math.min(1,f.iri/260);g.fillRect(0,0,W,H);g.restore()}
 if(f.shim>0&&!(fast&&W*H>4e6))gdOverlay(g,W,H,'brush','overlay',f.shim/100,f.shimAng||0,Math.max(1,f.shimLen==null?18:f.shimLen),1);
 if(f.grain>0&&!(fast&&W*H>4e6))gdOverlay(g,W,H,'noise','overlay',f.grain/100,0,1,1);
 if(f.gloss>0){const an=(f.glAng==null?35:f.glAng)*Math.PI/180,dx=Math.cos(an),dy=Math.sin(an),d=Math.abs(dx)*W+Math.abs(dy)*H,mx=W/2,my=H/2,x0=mx-dx*d/2,y0=my-dy*d/2,x1=mx+dx*d/2,y1=my+dy*d/2,pos=(f.glPos==null?45:f.glPos)/100,w=Math.max(.02,(f.glW==null?18:f.glW)/100/2);
  const q=g.createLinearGradient(x0,y0,x1,y1);const A=Math.min(1,f.gloss/100);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(Math.max(0,pos-w),'rgba(255,255,255,0)');q.addColorStop(pos,'rgba(255,255,255,'+A+')');q.addColorStop(Math.min(1,pos+w),'rgba(255,255,255,0)');q.addColorStop(1,'rgba(255,255,255,0)');
  g.save();g.globalCompositeOperation='soft-light';g.fillStyle=q;g.fillRect(0,0,W,H);g.globalCompositeOperation='screen';g.globalAlpha=.55;g.fillRect(0,0,W,H);
  if(f.glDark){const q2=g.createLinearGradient(x0,y0,x1,y1),p2=Math.min(1,pos+w*2.2);q2.addColorStop(0,'rgba(0,0,0,0)');q2.addColorStop(Math.max(0,p2-w),'rgba(0,0,0,0)');q2.addColorStop(p2,'rgba(0,0,0,'+A*.5+')');q2.addColorStop(Math.min(1,p2+w),'rgba(0,0,0,0)');q2.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=1;g.globalCompositeOperation='multiply';g.fillStyle=q2;g.fillRect(0,0,W,H)}g.restore()}
 if(f.spot>0){const cx0=W*(f.spX==null?30:f.spX)/100,cy0=H*(f.spY==null?30:f.spY)/100,r=Math.max(W,H)*(f.spR==null?40:f.spR)/100;const q=g.createRadialGradient(cx0,cy0,0,cx0,cy0,r);const A=Math.min(1,f.spot/100);q.addColorStop(0,'rgba(255,255,255,'+A+')');q.addColorStop(.35,'rgba(255,255,255,'+A*.35+')');q.addColorStop(1,'rgba(255,255,255,0)');g.save();g.globalCompositeOperation='screen';g.fillStyle=q;g.fillRect(0,0,W,H);g.restore()}
 if(f.vig>0){const q=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.2,W/2,H/2,diag*.55);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,'+Math.min(.9,f.vig/100)+')');g.save();g.globalCompositeOperation='multiply';g.fillStyle=q;g.fillRect(0,0,W,H);g.restore()}
 if(f.glit>0&&!(fast&&W*H>4e6))gdOverlay(g,W,H,'glit','screen',f.glit/100,0,(f.glSz||1.5),(f.glSz||1.5))}
drawGrad=function(g,o,a){if(o.mode!=='preset')return _dg0(g,o,a);const G=gAll()[o.gid||0]||GRADS[0];gradPaint(g,G,o,a,S.w,S.h,typeof gradDraft!=='undefined'&&!!gradDraft)};
function gradSwatch(G,rev){if(!G.fx)return gradCss(G.s,rev);try{const c=mk(150,44),g=cx(c);gradPaint(g,G,{rev,type:'linear'},{x0:0,y0:0,x1:150,y1:0},150,44);return'url('+c.toDataURL('image/png')+') center/100% 100%'}catch(e){return gradCss(G.s,rev)}}

/* --- Vorlagen --- */
(function(){const M=(n,s,fx)=>({n,s,fx});const add=[
 M('Gold glänzend',[[0,'#6b4a00'],[.18,'#f7d56a'],[.32,'#fff4c2'],[.5,'#c8921c'],[.68,'#ffe08a'],[.85,'#8a5d06'],[1,'#e8b84a']],{gloss:45,glAng:40,glPos:40,glW:20,shim:18,shimAng:0}),
 M('Silber gebürstet',[[0,'#8a9099'],[.25,'#e9edf1'],[.5,'#a9b0b8'],[.75,'#f5f7f9'],[1,'#8f959d']],{shim:45,shimAng:0,shimLen:26,gloss:25,glAng:30}),
 M('Chrom-Spiegel',[[0,'#0a0f18'],[.3,'#c9d6e6'],[.48,'#ffffff'],[.5,'#3b4759'],[.7,'#9fb2c9'],[1,'#0e1420']],{gloss:50,glAng:20,glPos:50,glW:14}),
 M('Kupfer glänzend',[[0,'#4a1f0c'],[.25,'#d98a55'],[.45,'#ffd0a8'],[.65,'#b05c2a'],[1,'#e39a66']],{gloss:40,shim:15,glAng:35}),
 M('Roségold',[[0,'#7a4a46'],[.3,'#f4c4b8'],[.5,'#fff0ea'],[.7,'#d9998f'],[1,'#a86b66']],{gloss:40,shim:14,glit:12}),
 M('Bronze',[[0,'#3b2610'],[.35,'#a8722f'],[.55,'#e2b377'],[1,'#6b4518']],{shim:25,shimAng:10,gloss:20}),
 M('Titan dunkel',[[0,'#1c2128'],[.4,'#5d6874'],[.55,'#9ba7b4'],[1,'#242a32']],{shim:35,shimAng:0,gloss:22,glAng:30}),
 M('Stahlblau metallic',[[0,'#0f2036'],[.35,'#4f7fb3'],[.5,'#cfe3f7'],[.7,'#3a6595'],[1,'#10233a']],{gloss:35,shim:20}),
 M('Hologramm',[[0,'#ff7ad9'],[.25,'#7af0ff'],[.5,'#b6ff7a'],[.75,'#ffd27a'],[1,'#c07aff']],{iri:80,iriAng:35,gloss:30,glit:20}),
 M('Perlmutt',[[0,'#fdf2f8'],[.4,'#e3f2fd'],[.7,'#f3e5f5'],[1,'#fff8e1']],{iri:45,gloss:35,glPos:50}),
 M('Ölfilm',[[0,'#1b1030'],[.3,'#2c5f8f'],[.55,'#2fa58f'],[.8,'#c0589a'],[1,'#3a1c63']],{iri:60,iriAng:60,gloss:25}),
 M('Glitzer Pink',[[0,'#ff9ad5'],[.5,'#ff4fb0'],[1,'#b0176f']],{glit:80,glSz:1.6,gloss:30,spot:35,spX:25,spY:25}),
 M('Glitzer Gold',[[0,'#8a5a00'],[.5,'#e8b838'],[1,'#fff0b0']],{glit:85,glSz:1.8,shim:15}),
 M('Sternenhimmel',[[0,'#05061a'],[.5,'#1a1f5c'],[1,'#3b1d6e']],{glit:70,glSz:1.2,spot:25,spX:70,spY:30,spR:50}),
 M('Neon-Röhre',[[0,'#ff2bd6'],[.5,'#7a5cff'],[1,'#22d3ff']],{spot:55,spX:50,spY:50,spR:55,gloss:20}),
 M('Lava',[[0,'#1a0500'],[.35,'#a31500'],[.65,'#ff6a00'],[1,'#ffe27a']],{grain:25,spot:30,spX:60,spY:70}),
 M('Eis-Kristall',[[0,'#e8f8ff'],[.5,'#7fd0ff'],[1,'#2b74d6']],{gloss:45,glit:30,glAng:50}),
 M('Wüstensonne',[[0,'#2c1b3d'],[.4,'#c4503b'],[.7,'#f2a65a'],[1,'#ffe8b0']],{spot:60,spX:75,spY:80,spR:55,grain:12}),
 M('Regenbogen-Bänder',[[0,'#ff3b30'],[.2,'#ff9500'],[.4,'#ffd60a'],[.6,'#34c759'],[.8,'#0a84ff'],[1,'#bf5af2']],{steps:6,gloss:25}),
 M('Streifen-Metall',[[0,'#555c66'],[.5,'#e6eaee'],[1,'#555c66']],{rep:4,mir:true,shim:30,gloss:20}),
 M('Sonnenstrahlen',[[0,'#ff9a3c'],[.5,'#ffe06a'],[1,'#ff9a3c']],{rep:6,mir:true,spot:40,spX:50,spY:50})];
for(const g of add)GRADS.push(g)})();

/* --- Verlauf-Editor mit Effekten --- */
function gradEdit(idx){const base=idx!=null?gAll()[idx]:{n:'Mein Verlauf',s:[[0,hexOf(S.fg)],[1,hexOf(S.bg)]]};const G={n:base.n+(idx!=null&&idx<GRADS.length?' (Kopie)':''),s:base.s.map(x=>x.slice()),fx:Object.assign({},base.fx||{})};const own=idx!=null&&idx>=GRADS.length;const f=G.fx;
 const PW=360,PH=76;const pc=H('canvas',{width:PW,height:PH,style:'width:100%;max-width:'+PW+'px;height:'+PH+'px;border-radius:8px;border:1px solid var(--line)'});const stopsBox=H('div',{style:'display:flex;flex-direction:column;gap:6px'}),fxBox=H('div',{style:'display:flex;flex-direction:column;gap:6px'});
 const prev=()=>{G.s.sort((a,b)=>a[0]-b[0]);const g=cx(pc);g.clearRect(0,0,PW,PH);try{gradPaint(g,G,{type:TO.grad.type==='radial'?'radial':'linear',rev:false},TO.grad.type==='radial'?{x0:PW/2,y0:PH/2,x1:PW,y1:PH/2}:{x0:0,y0:0,x1:PW,y1:0},PW,PH)}catch(e){}};
 const drawStops=()=>{G.s.sort((a,b)=>a[0]-b[0]);stopsBox.innerHTML='';G.s.forEach((st,i)=>stopsBox.append(H('div',{class:'fr'},H('input',{type:'color',value:gdHex(txHexRgb(st[1])),style:'width:46px;height:34px;padding:0',oninput:e=>{st[1]=e.target.value;prev()}}),H('input',{type:'range',min:0,max:100,value:Math.round(st[0]*100),style:'flex:1',oninput:e=>{st[0]=e.target.value/100;prev()},onchange:drawStops}),H('span',{style:'width:36px;text-align:right'},Math.round(st[0]*100)+'%'),G.s.length>2?H('button',{onclick:()=>{G.s.splice(i,1);drawStops()}},'✕'):H('span'))));prev()};
 const sl=(l,k,mn,mx,st,def)=>{if(f[k]==null)f[k]=def==null?0:def;return numRow(l,f,k,mn,mx,st||1,prev)};
 const drawFx=()=>{fxBox.innerHTML='';const sec=(t,...c)=>{const d=H('details',{style:'border:1px solid var(--line);border-radius:9px;padding:6px 10px'},H('summary',{style:'cursor:pointer;font-weight:600;padding:4px 0'},t),H('div',{style:'display:flex;flex-direction:column;gap:6px;padding:6px 0'},...c));return d};
  const keep=(k,def)=>{if(f[k]==null)f[k]=def};
  fxBox.append(sec('Muster & Aufbau',sl('Wiederholen (×)','rep',1,12,1,1),H('div',{class:'fr'},chk('Abwechselnd spiegeln',f,'mir',prev)),sl('Stufen (0 = weich)','steps',0,24,1,0)),
   sec('Licht (Glanzband)',sl('Stärke %','gloss',0,100,1,0),sl('Winkel °','glAng',0,359,1,35),sl('Position %','glPos',0,100,1,45),sl('Breite %','glW',2,80,1,18),H('div',{class:'fr'},chk('Schattenkante dahinter',f,'glDark',prev))),
   sec('Lichtpunkt & Vignette',sl('Lichtpunkt %','spot',0,100,1,0),sl('Position links→rechts %','spX',0,100,1,30),sl('Position oben→unten %','spY',0,100,1,30),sl('Größe %','spR',5,120,1,40),sl('Randabdunklung %','vig',0,100,1,0)),
   sec('Metallic-Schimmer (gebürstet)',sl('Stärke %','shim',0,100,1,0),sl('Richtung °','shimAng',0,359,1,0),sl('Streifenlänge','shimLen',1,60,1,18),sl('Körnung %','grain',0,100,1,0)),
   sec('Glitzer & Hologramm',sl('Glitzer %','glit',0,100,1,0),sl('Glitzergröße','glSz',.5,4,.1,1.5),sl('Regenbogen-Schimmer %','iri',0,100,1,0),sl('Schimmer-Winkel °','iriAng',0,359,1,30)))};
 const nm=H('input',{type:'text',value:G.n,style:'width:100%',oninput:e=>{G.n=e.target.value}});
 const metal=()=>{const c=txHexRgb(hexOf(S.fg));const m=(t)=>gdHex(t<0?c.map(v=>v*(1+t)):c.map(v=>v+(255-v)*t));G.s=[[0,m(-.7)],[.22,m(.15)],[.36,m(.75)],[.5,m(-.1)],[.68,m(.45)],[.86,m(-.55)],[1,m(.2)]];Object.assign(f,{gloss:40,glAng:38,glPos:42,glW:20,shim:20,shimAng:0,shimLen:20});drawStops();drawFx()};
 drawStops();drawFx();
 modal('Verlauf bearbeiten',[H('div',{style:'display:flex;flex-direction:column;gap:10px;min-width:min(430px,82vw)'},nm,pc,stopsBox,H('div',{class:'fr',style:'flex-wrap:wrap'},H('button',{onclick:()=>{G.s.push([.5,hexOf(S.fg)]);drawStops()}},'+ Farbstopp'),H('button',{onclick:()=>{G.s=G.s.map(([p,c])=>[1-p,c]);drawStops()}},'Umdrehen'),H('button',{title:'Baut aus der Vordergrundfarbe einen Metall-Verlauf mit Licht und Schimmer',onclick:metal},'✨ Metall aus Vordergrundfarbe'),H('button',{onclick:()=>{for(const k of Object.keys(f))delete f[k];drawFx();prev()}},'Effekte aus')),fxBox)],
  [['Abbrechen',()=>{setTimeout(()=>palDlg(2),30)}],['Speichern',()=>{const fx={};for(const k of Object.keys(f)){const v=f[k];if(v===true||(typeof v==='number'&&v!==0&&!(k==='rep'&&v===1)))fx[k]=v}const o={n:G.n.trim()||'Mein Verlauf',s:G.s};if(Object.keys(fx).length){const keepKeys=['glAng','glPos','glW','spX','spY','spR','shimAng','shimLen','glSz','iriAng'];for(const k of keepKeys)if(f[k]!=null)fx[k]=f[k];o.fx=fx}
   if(own)GDB.own[idx-GRADS.length]=o;else GDB.own.push(o);gSave();TO.grad.mode='preset';TO.grad.gid=own?idx:GRADS.length+GDB.own.length-1;setTool('grad');renderOpts();setTimeout(()=>palDlg(2),30)},'pri']])}
try{MANUAL.push(['Verläufe: Metallic, Licht und Schimmer',`<p>Unter <b>Extras → Farbpalette → Verläufe</b> findest du jetzt viele fertige Metall-Verläufe (Gold, Silber gebürstet, Chrom, Kupfer, Roségold, Titan), Hologramm, Perlmutt, Glitzer und Licht-Verläufe. Antippen wählt den Verlauf, dann im Bild ziehen (Verlauf-Werkzeug; Linear, Radial, Kegel, Spiegel).</p><p><b>Selber bauen:</b> „+ Neuer Verlauf“ oder bei einem vorhandenen „kopie/bearbeiten“. Farbstopps setzen und verschieben, dazu Effekte: <i>Wiederholen/Spiegeln</i>, <i>Stufen</i>, <i>Licht-Glanzband</i> mit Winkel, Position und Breite, <i>Lichtpunkt</i>, <i>Randabdunklung</i>, <i>Metallic-Schimmer</i> (gebürstet), <i>Körnung</i>, <i>Glitzer</i> und <i>Regenbogen-Schimmer</i>. „✨ Metall aus Vordergrundfarbe“ baut aus deiner Farbe sofort einen Metall-Verlauf. Die Vorschau zeigt alles live; eigene Verläufe bleiben gespeichert.</p>`])}catch(e){}
