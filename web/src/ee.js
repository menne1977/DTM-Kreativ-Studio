/* ===================== Text-Automatik (Schrift passt sich an) + Scannen vom Drucker (eSCL / AirScan) ===================== */
var TXA={on:true,t:null};
try{const v=localStorage.getItem('dtm_txa');if(v!==null)TXA.on=v==='1'}catch(e){}
function txaSet(v){TXA.on=!!v;try{localStorage.setItem('dtm_txa',TXA.on?'1':'0')}catch(e){}}
/* Textebene mit Faktor k (Größe) neu und scharf rendern, Mitte bei (cxp,cyp). Gibt true zurück, wenn neu gezeichnet. */
function txaRender(l,k,cxp,cyp,force){if(!l||!l.txt||(l.txt.dirty&&!force)||!(k>0)||Math.abs(k-1)<.01)return false;const rec=l.txt,ns=Math.max(3,Math.min(5000,rec.o.size*k)),o2=Object.assign({},rec.o,{size:ns,rel:ns/Math.min(S.w,S.h)});let r;
 try{r=txtRender(o2,rec.text,1)}catch(e){return false}
 l.x.save();l.x.setTransform(1,0,0,1,0,0);l.x.clearRect(0,0,S.w,S.h);l.x.restore();l.x.drawImage(r.c,Math.round(cxp-r.ox-r.bw/2),Math.round(cyp-r.oy-r.bh/2));
 l.txt=Object.assign({},rec,{o:o2,cx:cxp,cy:cyp,dirty:false});return true}
/* Beim Ziehen/Verkleinern mit dem Verschieben-Werkzeug: nach kurzer Pause scharf neu berechnen */
/* tfStart markiert den Text über pushU als „bearbeitet“ – das hier zurücknehmen */
var _tsE=tfStart;tfStart=function(){const l0=AL(),was=l0&&l0.txt?!!l0.txt.dirty:null;const r=_tsE.apply(this,arguments);try{if(l0&&l0.txt&&TF.on&&TF.layer===l0)l0.txt.dirty=was}catch(e){}return r};
var _tfAE=tfApply;tfApply=function(){_tfAE();if(!TXA.on||!TF.on||!TF.layer||!TF.layer.txt||TF.layer.txt.dirty)return;clearTimeout(TXA.t);TXA.t=setTimeout(txaRefit,160)};
function txaRefit(){try{if(!TXA.on||!TF.on||!TF.layer||!TF.layer.txt||TF.layer.txt.dirty)return;const k=TF.s*TF.fy;if(Math.abs(k-1)<.01)return;const b=TF.bb,cxp=b.x+b.w/2+TF.tx,cyp=b.y+b.h/2+TF.ty,l=TF.layer;
 if(!txaRender(l,k,cxp,cyp))return;const nb=alphaBBox(l.c);if(!nb)return;const fx=TF.fx/TF.fy;TF.orig=cloneC(l.c);TF.bb=nb;TF.tx=0;TF.ty=0;TF.s=1;TF.fy=1;TF.fx=fx;_tfAE();renderOpts();dirty()}catch(e){console.error(e)}}
/* Bildgröße / Arbeitsfläche ändern: Textebenen bleiben scharf und passen sich an */
var _dopTX=docOp;docOp=function(nw,nh,fn,dpi){const pre=TXA.on?S.layers.filter(l=>l.txt&&!l.txt.dirty).map(l=>[l,alphaBBox(l.c)]).filter(a=>a[1]):[];const r=_dopTX.apply(this,arguments);
 try{let ch=false;for(const[l,b0]of pre){const b1=alphaBBox(l.c);if(!b1)continue;const kx=b1.w/b0.w,ky=b1.h/b0.h;if(Math.abs(kx/ky-1)>.06)continue;const k=Math.sqrt(kx*ky);if(Math.abs(k-1)<.01)continue;if(txaRender(l,k,b1.x+b1.w/2,b1.y+b1.h/2))ch=true}if(ch){afterChange(true);toast('Textebenen wurden scharf angepasst')}}catch(e){console.error(e)}return r};
/* Größe & Lage (Dialog) */
var _sizeTX=typeof sizeDlg==='function'?sizeDlg:null;
/* Optionsleiste: Haken */
var _roTX=renderOpts;renderOpts=function(){_roTX();try{if(S.tool==='move'||S.tool==='text'){const l=AL();if(S.tool==='text'||(l&&l.txt)){$('#opts').append(chk('Schrift passt sich beim Ziehen/Verkleinern an',{v:TXA.on},'v',function(){}));const bx=$('#opts').lastElementChild.querySelector('input');if(bx){bx.checked=TXA.on;bx.onchange=()=>{txaSet(bx.checked);toast('Text-Automatik '+(TXA.on?'an':'aus'))}}}}}catch(e){}};
try{MENUS['Ansicht'].push('-',['Text-Automatik (Schrift passt sich an) an/aus',()=>{txaSet(!TXA.on);toast('Text-Automatik '+(TXA.on?'an':'aus'))}]);buildMenubar()}catch(e){}
/* ===== Scannen vom Drucker ===== */
async function esclHttp(method,url,body,timeout){timeout=timeout||15000;const D=window.dtmDesktop,A=window.AndroidBridge;
 if(D&&D.http)return await D.http({method,url,body,timeout});
 if(A&&A.httpRaw){const t=await new Promise(r=>setTimeout(()=>r(A.httpRaw(method,url,body||'',timeout)),0));try{return JSON.parse(t)}catch(e){return{error:'Antwort unlesbar'}}}
 try{const r=await fetch(url,{method,body:body||undefined,headers:body?{'Content-Type':'text/xml'}:undefined});const bu=new Uint8Array(await r.arrayBuffer());let s='';for(let i=0;i<bu.length;i+=8192)s+=String.fromCharCode.apply(null,bu.subarray(i,i+8192));return{status:r.status,location:r.headers.get('Location')||'',b64:btoa(s)}}catch(e){return{error:'Der Browser darf nicht direkt auf den Drucker zugreifen (nur PC- oder Android-App).'}}}
const b64txt=b=>{try{return decodeURIComponent(escape(atob(b||'')))}catch(e){return''}};
async function esclFind(){const D=window.dtmDesktop,A=window.AndroidBridge;if(D&&D.esclFind)return await D.esclFind();if(A&&A.esclFind){const t=await new Promise(r=>setTimeout(()=>r(A.esclFind()),0));try{return JSON.parse(t)}catch(e){return[]}}return[]}
const ESCL_PAPER={a4:[2480,3508],letter:[2550,3300],foto:[1181,1772],a5:[1748,2480],full:null};
const esclMode=()=>window.dtmDesktop?'PC-App':window.AndroidBridge?'Android-App':'Browser';
// Probiert alle üblichen Adressen: http/https, Port 80/443/8080, /eSCL und /escl; folgt Weiterleitungen
async function esclProbe(ip){ip=String(ip||'').trim().replace(/^https?:\/\//,'').replace(/\/.*$/,'');const log=[];if(!ip)return{log,error:'Bitte IP-Adresse des Druckers eingeben'};
 const origins=['http://'+ip,'https://'+ip,'http://'+ip+':8080','https://'+ip+':8443'];
 for(const o of origins)for(const rt of ['/eSCL','/escl']){let url=o+rt+'/ScannerCapabilities';
  for(let hop=0;hop<3;hop++){const r=await esclHttp('GET',url,null,3500);
   if(r.error){log.push(url.replace(/\/ScannerCapabilities$/,'')+' → '+r.error);break}
   if(r.status===200&&/ScannerCapabilities/.test(b64txt(r.b64))){const u=new URL(url);return{base:u.origin+rt,caps:b64txt(r.b64),log}}
   if([301,302,307,308].includes(r.status)&&r.location){try{url=new URL(r.location,url).href;if(!/ScannerCapabilities/.test(url))break;continue}catch(e){}}
   log.push(url.replace(/\/ScannerCapabilities$/,'')+' → Status '+r.status);break}}
 return{log,error:'Unter '+ip+' antwortet kein Scanner (eSCL/AirScan).'}}
async function esclScan(ip,st,prog){prog&&prog('Verbinde mit dem Drucker…');const pr=await esclProbe(ip);
 let base=pr.base,caps=pr.caps||'';
 if(!base)throw new Error(pr.error+(esclMode()==='Browser'?' Im Browser ist der Zugriff auf den Drucker nicht erlaubt – bitte die PC-App (Windows/Mac) oder die Android-App nehmen.':' Geprüft: '+pr.log.slice(0,4).join('; ')+'. Ist der Drucker an, im selben WLAN, und AirScan/Scannen über Netzwerk am Gerät aktiv?'));
 const src=st.source==='feeder'?'Feeder':'Platen';const blk=new RegExp('<scan:'+src+'(?:Input)?Caps>([\\s\\S]*?)</scan:'+src+'(?:Input)?Caps>').exec(caps);const mx=(blk?blk[1]:caps);
 if(st.source==='feeder'&&!blk)throw new Error('Dieser Drucker meldet keinen Dokumenteneinzug');
 const mw=+((/<scan:MaxWidth>(\d+)/.exec(mx)||[])[1])||2550,mh=+((/<scan:MaxHeight>(\d+)/.exec(mx)||[])[1])||3507;let [w,h]=ESCL_PAPER[st.paper]||[mw,mh];w=Math.min(w,mw);h=Math.min(h,mh);
 const xml=`<?xml version="1.0" encoding="UTF-8"?><scan:ScanSettings xmlns:pwg="http://www.pwg.org/schemas/2010/12/sm" xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03"><pwg:Version>2.0</pwg:Version><pwg:ScanRegions><pwg:ScanRegion><pwg:Height>${h}</pwg:Height><pwg:ContentRegionUnits>escl:ThreeHundredthsOfInches</pwg:ContentRegionUnits><pwg:Width>${w}</pwg:Width><pwg:XOffset>0</pwg:XOffset><pwg:YOffset>0</pwg:YOffset></pwg:ScanRegion></pwg:ScanRegions><scan:InputSource>${src}</scan:InputSource><scan:ColorMode>${st.color==='gray'?'Grayscale8':'RGB24'}</scan:ColorMode><scan:XResolution>${st.dpi}</scan:XResolution><scan:YResolution>${st.dpi}</scan:YResolution><pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat></scan:ScanSettings>`;
 let job=null;for(let t=0;t<6;t++){prog&&prog('Scan wird gestartet…');const r=await esclHttp('POST',base+'/ScanJobs',xml,15000);if(r.error)throw new Error(r.error);if(r.status===201||r.status===200){job=r.location;break}if(r.status===503){await sleep(1500);continue}throw new Error('Der Drucker lehnt den Scan ab (Status '+r.status+')')}
 if(!job)throw new Error('Der Drucker ist beschäftigt – bitte später erneut versuchen');
 const jurl=(()=>{const bo=new URL(base).origin;try{const u=new URL(job,base+'/');return bo+u.pathname.replace(/\/$/,'')}catch(e){return bo+(job.startsWith('/')?'':'/')+job}})();const pages=[];
 for(let n=0;n<(st.source==='feeder'?50:1);n++){let got=null;for(let t=0;t<90;t++){prog&&prog(n?'Seite '+(n+1)+' wird gescannt…':'Der Drucker scannt…');const r=await esclHttp('GET',jurl+'/NextDocument',null,120000);if(r.error)throw new Error(r.error);
   if(r.status===200){got=r.b64;break}if(r.status===503||r.status===409){await sleep(1000);continue}if(r.status===404)break;throw new Error('Scan fehlgeschlagen (Status '+r.status+')')}
  if(!got)break;const bin=atob(got),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);pages.push(new Blob([u],{type:'image/jpeg'}))}
 try{esclHttp('DELETE',jurl,null,4000)}catch(e){}
 if(!pages.length)throw new Error('Der Drucker hat kein Bild geliefert (Vorlage aufgelegt?)');return pages}
function printerScanDlg(){if(!hasDoc()&&0)return;let ip='';try{ip=localStorage.getItem('dtm_escl_ip')||''}catch(e){}
 const o={ip,dpi:300,color:'rgb',source:'platen',paper:'a4',mode:'doc',crop:true,into:hasDoc()?'layer':'new'};const info=H('div',{class:'note'},'Der Drucker (Multifunktionsgerät) muss im selben WLAN/Netzwerk sein. Das Scannen läuft über das Standardverfahren „AirScan / eSCL“ (viele Epson, Canon, HP, Brother).');
 const inp=H('input',{value:ip,placeholder:'IP-Adresse, z. B. 192.168.178.45',style:'width:210px',oninput:e=>o.ip=e.target.value});const list=H('div',{style:'display:flex;gap:6px;flex-wrap:wrap'});
 const find=async()=>{list.innerHTML='';const typed=String(inp.value||o.ip||'').trim();o.ip=typed;
  if(typed){info.textContent='Prüfe '+typed+' (http/https, alle üblichen Pfade) …';const pr=await esclProbe(typed);
   if(pr.base){const nm=(/<pwg:MakeAndModel>([^<]*)</.exec(pr.caps)||[])[1]||typed;info.textContent='✓ Scanner gefunden: '+nm+' ('+pr.base+'). Jetzt unten „Scannen“ drücken.';return}
   info.textContent=pr.error+(esclMode()==='Browser'?' Du bist im Browser – dort darf die Seite nicht auf den Drucker zugreifen. Bitte PC-App (Windows/Mac) oder Android-App benutzen.':' Geprüft: '+pr.log.slice(0,4).join('; ')+'. Tipp: am Drucker/Epson-Menü AirScan aktivieren, Drucker neu starten, gleiche IP prüfen. Ohne IP im Feld sucht „Suchen“ das ganze Netzwerk.');return}
  if(esclMode()==='Browser'){info.textContent='Im Browser kann nicht gesucht werden. Bitte PC-App (Windows/Mac) oder Android-App benutzen.';return}
  info.textContent='Suche Scanner im Netzwerk … (kann bis zu 40 s dauern)';const r=await esclFind();if(!r.length){info.textContent='Kein Scanner im Netzwerk gefunden. IP-Adresse des Druckers eintippen (am Drucker im Netzwerk-Menü) und nochmal „Suchen“ drücken.';return}
  info.textContent=r.length+' Scanner gefunden – antippen:';r.forEach(x=>list.append(H('button',{onclick:()=>{o.ip=x.ip;inp.value=x.ip}},x.name+' ('+x.ip+')')));if(r.length===1){o.ip=r[0].ip;inp.value=o.ip}};
 const go=async()=>{try{localStorage.setItem('dtm_escl_ip',o.ip)}catch(e){}let pages;try{await busy('Scannen …',async()=>{pages=await esclScan(o.ip,o,t=>{try{$('#busyTxt').textContent=t}catch(e){}})})}catch(e){info.textContent='Fehler: '+(e.message||e);return}
  await finish(pages)};
 const finish=async pages=>{  if(!pages||!pages.length){info.textContent='Kein Bild erhalten';return}
  await busy('Scan wird verbessert …',async()=>{let first=true;for(let i=0;i<pages.length;i++){const im=await createImageBitmap(pages[i]);const c=mk(im.width,im.height);cx(c).drawImage(im,0,0);const r=scanEnhance(c,o.mode,o.crop);await scanInsert(r,Object.assign({},o,{into:(i>0||o.into==='layer')&&hasDoc()?'layer':'new'}),'Druckerscan '+(i+1))}});closeModal()};
 const wia=async()=>{let r;try{r=await window.dtmDesktop.wiaScan()}catch(e){info.textContent='Fehler: '+(e.message||e);return}
  if(r.cancel){info.textContent='Scan abgebrochen.';return}if(r.error){info.textContent='Windows-Scan fehlgeschlagen: '+r.error;return}
  const bin=atob(r.b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);await finish([new Blob([u],{type:'image/jpeg'})])};
 modal('Scannen vom Drucker',[info,H('div',{class:'fr'},H('label',{},'Drucker'),inp,H('button',{onclick:find},'🔍 Suchen')),list,(window.dtmDesktop&&window.dtmDesktop.wiaScan?H('div',{class:'fr'},H('button',{class:'pri',onclick:wia},'🖥 Über Windows-Scannertreiber scannen (Epson Scan)')):H('span')),
  H('div',{class:'fr'},H('label',{},'Auflösung'),tgl([[150,'150'],[300,'300'],[600,'600']],o,'dpi')),H('div',{class:'fr'},H('label',{},'Farbe'),tgl([['rgb','Farbe'],['gray','Graustufen']],o,'color')),
  H('div',{class:'fr'},H('label',{},'Vorlage'),tgl([['platen','Auflegeglas'],['feeder','Einzug (mehrere Seiten)']],o,'source')),H('div',{class:'fr'},H('label',{},'Größe'),tgl([['a4','A4'],['a5','A5'],['letter','Letter'],['foto','Foto 10×15'],['full','Ganze Fläche']],o,'paper')),
  H('div',{class:'fr'},H('label',{},'Art'),tgl([['photo','Foto (unverändert)'],['doc','Dokument (Licht ausgleichen)'],['bw','Schwarz-Weiß-Scan']],o,'mode')),H('div',{class:'fr'},chk('Ränder automatisch zuschneiden',o,'crop')),H('div',{class:'fr'},H('label',{},'Einfügen als'),tgl([['new','Neues Bild'],['layer','Ebene im Bild']],o,'into'))],
  [['Schließen'],['Scannen',()=>{go();return false},'pri']])}
try{MENUS['Datei'].splice(Math.max(0,MENUS['Datei'].findIndex(x=>x&&/^Scannen \/ Kamera/.test(x[0])))+1,0,['Vom Drucker scannen…',()=>printerScanDlg()]);buildMenubar()}catch(e){}
/* auch im Kamera-Scan-Dialog erreichbar */
var _scanDlgE=scanDlg;scanDlg=function(){_scanDlgE();try{const m=document.querySelector('#modal .mb')||document.querySelector('#modal');const row=H('div',{class:'fr'},H('button',{class:'pri',onclick:()=>{scanStop();closeModal();setTimeout(printerScanDlg,50)}},'🖨 Vom Drucker scannen…'));m.append(row)}catch(e){}};
try{MANUAL.push(['Scannen vom Drucker & Text-Automatik',`<p><b>Datei → Vom Drucker scannen…</b>: Multifunktionsdrucker im selben Netzwerk (AirScan/eSCL). Mit „Suchen“ wird der Scanner gefunden, sonst die IP-Adresse eintippen. Auflösung, Farbe, Auflegeglas oder Einzug (mehrere Seiten) und Größe wählen, dann Scannen – das Bild landet sofort im Studio. Funktioniert in der PC- und der Android-App, nicht im normalen Browser. Reine USB-Scanner ohne Netzwerk gehen so nicht: Scan-Software des Herstellers nutzen und die Datei laden.</p><p><b>Text-Automatik:</b> Der Haken in der Optionsleiste (Verschieben/Text) bzw. Ansicht → Text-Automatik. Ist er an, wird eine Textebene beim Ziehen an den Ecken und beim Ändern der Bildgröße <i>scharf neu berechnet</i> (Schriftgröße wächst/schrumpft mit), statt nur gedehnt zu werden. Aus = klassisches Strecken der Pixel.</p>`])}catch(e){}
