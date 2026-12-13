/* ===================== PDF speichern und laden ===================== */
function pdfBuild(pages){/* pages:[{jpg:Uint8Array,w,h,wpt,hpt}] */
 const enc=new TextEncoder(),parts=[],offs=[];let len=0;const push=b=>{if(typeof b==='string')b=enc.encode(b);parts.push(b);len+=b.length};
 const obj=(n,body)=>{offs[n]=len;push(n+' 0 obj\n');if(typeof body==='string')push(body);else body.forEach(push);push('\nendobj\n')};
 push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');const N=pages.length;const kids=pages.map((_,i)=>(4+i*3)+' 0 R').join(' ');
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,`<< /Type /Pages /Count ${N} /Kids [${kids}] >>`);obj(3,'<< /Producer (DTM Kreativ-Studio) >>');
 pages.forEach((p,i)=>{const pn=4+i*3,cn=pn+1,im=pn+2,cs=`q ${p.wpt.toFixed(2)} 0 0 ${p.hpt.toFixed(2)} 0 0 cm /Im0 Do Q`;
  obj(pn,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.wpt.toFixed(2)} ${p.hpt.toFixed(2)}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${cn} 0 R >>`);
  obj(cn,`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  obj(im,[`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpg.length} >>\nstream\n`,p.jpg,'\nendstream'])});
 const xr=len,tot=4+N*3;push(`xref\n0 ${tot}\n0000000000 65535 f \n`);for(let n=1;n<tot;n++)push(String(offs[n]).padStart(10,'0')+' 00000 n \n');
 push(`trailer\n<< /Size ${tot} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xr}\n%%EOF\n`);return new Blob(parts,{type:'application/pdf'})}
async function pdfSaveDlg(){
 if(!hasDoc())return;tfCommit();const o={q:92,bg:true,dpi:S.dpi||300,fit:'doc',pw:210,ph:297};
 modal('Als PDF speichern',[H('div',{class:'note'},'Das ganze Bild (alle sichtbaren Ebenen) wird als PDF-Seite gespeichert. Die Seitengröße richtet sich nach der Auflösung (dpi), so druckt das PDF in der richtigen Größe.'),
  H('div',{class:'fr'},H('label',{},'Seite'),tgl([['doc','Bildgröße'],['a4','A4 (Bild einpassen)'],['a3','A3 (Bild einpassen)']],o,'fit')),
  numRow('Auflösung (dpi)',o,'dpi',50,1200,1),numRow('JPEG-Qualität %',o,'q',50,100,1),
  H('div',{class:'fr'},chk('Weißer Hintergrund (statt transparent)',o,'bg'))],
  [['Abbrechen'],['Speichern',async()=>{await busy('PDF wird erstellt…',async()=>{await sleep(30);const c=flatten(o.bg?'#fff':'#fff');
   const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',o.q/100));const jpg=new Uint8Array(await blob.arrayBuffer());let wpt=c.width/o.dpi*72,hpt=c.height/o.dpi*72,w=c.width,h=c.height;
   if(o.fit!=='doc'){const P=o.fit==='a3'?[297,420]:[210,297],port=c.height>=c.width,pw=(port?P[0]:P[1])/25.4*72,ph=(port?P[1]:P[0])/25.4*72;const s=Math.min(pw*.94/wpt,ph*.94/hpt,1e9);const iw=wpt*s,ih=hpt*s;
    /* Bild auf Seite zentrieren: Seite als Bild mit weißem Rand */
    const k=Math.min(pw*.94/c.width,ph*.94/c.height);const pc=mk(Math.round(pw/72*o.dpi),Math.round(ph/72*o.dpi)),pg=cx(pc);pg.fillStyle='#fff';pg.fillRect(0,0,pc.width,pc.height);
    const dw=iw/72*o.dpi,dh=ih/72*o.dpi;pg.drawImage(c,(pc.width-dw)/2,(pc.height-dh)/2,dw,dh);const b2=await new Promise(r=>pc.toBlob(r,'image/jpeg',o.q/100));
    const j2=new Uint8Array(await b2.arrayBuffer());download(pdfBuild([{jpg:j2,w:pc.width,h:pc.height,wpt:pw,hpt:ph}]),(S.name||'Bild')+'.pdf');return}
   download(pdfBuild([{jpg,w,h,wpt,hpt}]),(S.name||'Bild')+'.pdf')})},'pri']])}
/* PDF laden ohne Android: eingebettete JPEG-Seiten (auch eigene PDFs, Scans) auslesen; sonst PDF.js falls vorhanden */
async function pdfExtractJpegs(buf){const u=new Uint8Array(buf),dec=new TextDecoder('latin1'),res=[];const txt=dec.decode(u);let pos=0;
 while(true){const i=txt.indexOf('/DCTDecode',pos);if(i<0)break;const st=txt.indexOf('stream',i);if(st<0)break;let a=st+6;if(txt[a]==='\r')a++;if(txt[a]==='\n')a++;const en=txt.indexOf('endstream',a);if(en<0)break;
  let b=en;while(b>a&&(txt[b-1]==='\n'||txt[b-1]==='\r'))b--;if(u[a]===0xFF&&u[a+1]===0xD8)res.push(u.slice(a,b));pos=en}return res}
async function pdfLoadFile(f){try{await busy('PDF wird gelesen…',async()=>{const buf=await f.arrayBuffer();let files=[];
  if(window.pdfjsLib){const pdf=await pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;for(let p=1;p<=pdf.numPages;p++){const pg=await pdf.getPage(p),vp=pg.getViewport({scale:200/72}),c=mk(Math.round(vp.width),Math.round(vp.height));await pg.render({canvasContext:cx(c),viewport:vp}).promise;const b=await new Promise(r=>c.toBlob(r,'image/png'));files.push(new File([b],f.name.replace(/\.pdf$/i,'')+' S'+p+'.png',{type:'image/png'}))}}
  else{const js=await pdfExtractJpegs(buf);js.forEach((j,i)=>files.push(new File([j],f.name.replace(/\.pdf$/i,'')+' S'+(i+1)+'.jpg',{type:'image/jpeg'})))}
  if(!files.length){toast('In diesem PDF wurden keine Bildseiten gefunden (nur Text/Vektor-PDFs gehen in der Android-App oder mit PDF-Modul).');return}
  await loadImages(files,hasDoc()?'layers':files.length>1?'collage':'new')})}catch(e){toast('PDF konnte nicht gelesen werden: '+(e.message||e))}}
window.pdfOpen=function(){const A=window.AndroidBridge;if(A&&A.pickPdf){A.pickPdf();return}const i=H('input',{type:'file',accept:'application/pdf,.pdf',style:'display:none'});document.body.append(i);i.onchange=()=>{const f=i.files[0];i.remove();if(f)pdfLoadFile(f)};i.click()};
MENUS['Datei'].splice(Math.max(0,MENUS['Datei'].findIndex(x=>/^PDF öffnen/.test(x[0])))+1,0,['Als PDF speichern…',()=>pdfSaveDlg()]);
if(typeof buildMenubar==='function')try{buildMenubar()}catch(e){}
/* PDF per Drag&Drop */
document.addEventListener('drop',ev=>{const f=[...(ev.dataTransfer&&ev.dataTransfer.files||[])].find(x=>/pdf/i.test(x.type)||/\.pdf$/i.test(x.name));if(f&&!(window.AndroidBridge&&window.AndroidBridge.pickPdf)){ev.preventDefault();ev.stopPropagation();pdfLoadFile(f)}},true);
try{MANUAL.push(['PDF speichern und laden',`<p><b>Datei → Als PDF speichern…</b> erzeugt ein PDF in der richtigen Druckgröße (aus dpi) – auch eingepasst auf A4/A3. <b>Datei → PDF öffnen…</b> lädt PDF-Seiten als Bild (in der Android-App mit dem System-Renderer; am PC/Mac PDFs mit Bildseiten, z. B. Scans oder hier gespeicherte PDFs). Du kannst PDFs auch ins Fenster ziehen.</p>`])}catch(e){}
