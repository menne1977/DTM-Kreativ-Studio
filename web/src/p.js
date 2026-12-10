/* ===================== Eigene Bildgrößen (Startbildschirm) ===================== */
function upreGet(){try{return JSON.parse(localStorage.getItem('dtmPresets')||'[]')}catch(e){return[]}}
function upreSet(a){try{localStorage.setItem('dtmPresets',JSON.stringify(a))}catch(e){}renderStartPresets()}
const upreDesc=p=>(p.u==='px'?Math.round(p.w)+'×'+Math.round(p.h)+' px':(+p.w).toFixed(p.u==='mm'?0:1)+'×'+(+p.h).toFixed(p.u==='mm'?0:1)+' '+p.u)+' · '+p.dpi+' dpi';
function upreList(){return upreGet().map(p=>['★ '+p.n,upreDesc(p),p.w,p.h,p.u,p.dpi])}
function upreAdd(p){const a=upreGet().filter(x=>x.n!==p.n);a.unshift(p);upreSet(a.slice(0,40))}
function upreNew(p){newDlg._pre=['',  '',p.w,p.h,p.u,p.dpi];newDlg()}
function upreDlg(){const list=H('div',{style:'display:flex;flex-direction:column;gap:6px;max-height:40vh;overflow:auto'});
 const f={n:'',w:20,h:9,u:'cm',dpi:300};
 const render=()=>{list.innerHTML='';const a=upreGet();if(!a.length)list.append(H('div',{style:'color:var(--dim)'},'Noch keine eigenen Größen. Unten anlegen oder im Fenster „Neue Datei“ mit ★ speichern.'));
  a.forEach((p,i)=>list.append(H('div',{class:'fr',style:'justify-content:space-between;border:1px solid var(--line);border-radius:9px;padding:6px 10px'},H('div',{},H('b',{},p.n),H('div',{style:'color:var(--dim);font-size:12px'},upreDesc(p))),H('div',{class:'fr'},
   H('button',{class:'pri',onclick:()=>{closeModal();setTimeout(()=>upreNew(p),30)}},'Neu damit'),
   H('button',{onclick:()=>{const n=prompt('Neuer Name',p.n);if(n&&n.trim()){a[i].n=n.trim();upreSet(a);render()}}},'Umbenennen'),
   i>0?H('button',{onclick:()=>{a.splice(i-1,0,a.splice(i,1)[0]);upreSet(a);render()}},'↑'):'',
   H('button',{onclick:()=>{a.splice(i,1);upreSet(a);render()}},'✕')))))};
 const nI=H('input',{type:'text',placeholder:'Name, z. B. Tassendruck',style:'flex:1;min-width:150px',oninput:e=>{f.n=e.target.value}});
 const num=(k,st)=>H('input',{type:'number',value:f[k],step:st,min:0.1,style:'width:86px',oninput:e=>{f[k]=+e.target.value}});
 const uS=H('select',{onchange:e=>{f.u=e.target.value}},...['px','mm','cm','in'].map(u=>H('option',{value:u,selected:u===f.u},u)));
 render();
 modal('Meine Bildgrößen',[H('div',{style:'display:flex;flex-direction:column;gap:10px'},list,H('h4',{style:'margin:6px 0 0'},'Neue Größe anlegen'),
  H('div',{class:'fr'},H('label',{},'Name'),nI),H('div',{class:'fr'},H('label',{},'Breite × Höhe'),num('w','any'),H('span',{},'×'),num('h','any'),uS),H('div',{class:'fr'},H('label',{},'Auflösung'),num('dpi',1),H('span',{style:'color:var(--dim);font-size:12px'},'dpi')),
  H('div',{class:'fr'},H('button',{class:'pri',onclick:()=>{if(!f.n.trim()){toast('Bitte einen Namen eingeben');return}if(!(f.w>0&&f.h>0&&f.dpi>0)){toast('Größe prüfen');return}upreAdd({...f,n:f.n.trim()});nI.value='';f.n='';render();toast('Gespeichert')}},'★ Größe speichern'),
   H('button',{onclick:()=>download(new Blob([JSON.stringify(upreGet(),null,1)],{type:'application/json'}),'DTM-Bildgroessen.json')},'Exportieren'),
   H('button',{onclick:()=>{const i=H('input',{type:'file',accept:'.json',onchange:async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!Array.isArray(j))throw 0;const a=upreGet();for(const p of j)if(p&&p.n&&p.w>0&&p.h>0)a.push({n:String(p.n),w:+p.w,h:+p.h,u:['px','mm','cm','in'].includes(p.u)?p.u:'px',dpi:+p.dpi||72});upreSet(a);render()}catch(x){toast('Datei nicht lesbar')}}});i.click()}},'Importieren')))],[['Schließen']])}
function renderStartPresets(){const card=$('#emptyHint .card');if(!card)return;let r=card.querySelector('.upre');if(!r){r=H('div',{class:'upre',style:'margin-top:14px;display:flex;flex-direction:column;gap:8px'});card.append(r)}r.innerHTML='';
 const a=upreGet();r.append(H('div',{style:'display:flex;align-items:center;justify-content:center;gap:8px;color:var(--dim);font-size:13px'},'Meine Bildgrößen',H('button',{style:'min-height:32px;padding:0 10px;font-size:13px',onclick:upreDlg},a.length?'Verwalten':'＋ Anlegen')));
 if(a.length)r.append(H('div',{class:'row'},...a.slice(0,8).map(p=>H('button',{style:'min-height:40px;font-size:13px;display:flex;flex-direction:column;justify-content:center;line-height:1.15',title:upreDesc(p),onclick:()=>upreNew(p)},'★ '+p.n,H('small',{style:'color:var(--dim);font-size:11px'},upreDesc(p))))))}
renderStartPresets();
try{MENUS['Datei'].splice(1,0,['Meine Bildgrößen…',()=>upreDlg()])}catch(e){}
/* ===================== Oberflächengröße (Windows/Mac) ===================== */
function uiZoomRow(){if(!(window.dtmDesktop&&dtmDesktop.uiZoom))return null;const o={m:'auto'};const lab=H('span',{style:'color:var(--dim);font-size:12px;margin-left:6px'});
 const set=async m=>{try{const r=await dtmDesktop.uiZoom(m);o.m=r.mode;lab.textContent='aktuell '+Math.round(r.factor*100)+' %';setTimeout(()=>{try{resizeView();fitView()}catch(e){}},200)}catch(e){}};
 const t=H('div',{style:'display:flex;flex-wrap:wrap;gap:6px;align-items:center'});
 const build=()=>{t.innerHTML='';[['auto','Wie Pad (automatisch)'],[1,'100 %'],[1.25,'125 %'],[1.5,'150 %'],[1.75,'175 %'],[2,'200 %']].forEach(([v,l])=>t.append(H('button',{class:String(o.m)===String(v)?'pri':'',onclick:async()=>{await set(v);build()}},l)));t.append(lab)};
 dtmDesktop.uiZoom().then(r=>{o.m=r.mode;lab.textContent='aktuell '+Math.round(r.factor*100)+' %';build()}).catch(()=>{});build();
 return H('div',{class:'sgrp'},H('h4',{},'Oberflächengröße (Windows / Mac)'),H('div',{class:'srow'},H('div',{class:'d'},'Größe von Menüs, Knöpfen und Leisten',H('small',{},'„Wie Pad“ passt alles an deinen Bildschirm an, so dass es so groß und aufgeräumt wirkt wie auf dem Tablet.')),t))}
(function(){const sp=settingsPage;settingsPage=function(){sp.apply(this,arguments);try{const r=uiZoomRow();if(r){const g=$('#settingsPage .sgrp');if(g)g.parentNode.insertBefore(r,g);}}catch(e){}}})();
try{$('#bSettings').onclick=()=>settingsPage()}catch(e){}
