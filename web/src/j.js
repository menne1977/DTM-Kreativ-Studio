/* ===================== KI-Anbieter (eigene API-Schlüssel) ===================== */
var AIDB=(()=>{let d={};try{d=JSON.parse(localStorage.getItem('dtmAI')||'{}')}catch(e){}d.keys=d.keys||{};d.models=d.models||{};d.urls=d.urls||{};d.cur=d.cur||'gemini';return d})();
function aiSave(){try{localStorage.setItem('dtmAI',JSON.stringify(AIDB))}catch(e){}}
var AIP={
 gemini:{n:'Google Gemini',img:true,edit:true,vis:true,m:{img:'gemini-2.5-flash-image',txt:'gemini-2.5-flash'},hint:'Kostenloser Schlüssel: aistudio.google.com → „Get API key“.'},
 openai:{n:'OpenAI (GPT)',img:true,edit:true,vis:true,m:{img:'gpt-image-2',txt:'gpt-4.1'},base:'https://api.openai.com/v1',hint:'Schlüssel: platform.openai.com → API keys.'},
 anthropic:{n:'Anthropic (Claude)',vis:true,m:{txt:'claude-sonnet-5-5'},hint:'Schlüssel: console.anthropic.com. Claude erzeugt keine Bilder, beantwortet aber Fragen zum Bild.'},
 mistral:{n:'Mistral',vis:true,m:{txt:'pixtral-large-latest'},base:'https://api.mistral.ai/v1',hint:'Schlüssel: console.mistral.ai.'},
 openrouter:{n:'OpenRouter (viele Firmen)',img:true,edit:true,vis:true,m:{img:'google/gemini-2.5-flash-image',txt:'google/gemini-2.5-flash'},base:'https://openrouter.ai/api/v1',hint:'Ein Schlüssel für viele Modelle: openrouter.ai/keys.'},
 custom:{n:'Eigener Server (OpenAI-kompatibel)',vis:true,m:{txt:''},base:'',hint:'Z. B. Ollama, LM Studio, Groq, Together … Basis-Adresse bis /v1 eintragen.'}};
function aiKey(p){return (AIDB.keys[p]||'').trim()}
function aiModel(p,k){return (AIDB.models[p+':'+k]||AIP[p].m[k]||'').trim()}
function aiBase(p){return ((AIDB.urls[p]||AIP[p].base||'')+'').trim().replace(/\/+$/,'')}
function aiReady(){return Object.keys(AIP).filter(p=>aiKey(p)||(p==='custom'&&aiBase(p)))}
function cvB64(c,max,type){let w=c.width,h=c.height;const s=Math.min(1,max/Math.max(w,h));const t=mk(w*s,h*s);const g=cx(t);g.imageSmoothingQuality='high';g.drawImage(c,0,0,t.width,t.height);const u=t.toDataURL(type||'image/png',.92);return{url:u,mime:(type||'image/png'),b64:u.split(',')[1],w:t.width,h:t.height}}
async function jfetch(url,opt){let r;try{r=await fetch(url,opt)}catch(e){throw new Error('Keine Verbindung oder vom Anbieter blockiert ('+(e.message||e)+')')}
 const tx=await r.text();let j=null;try{j=JSON.parse(tx)}catch(e){}
 if(!r.ok){const m=(j&&(j.error&&(j.error.message||j.error)||j.message))||tx.slice(0,200);throw new Error('HTTP '+r.status+': '+(typeof m==='string'?m:JSON.stringify(m)))}return j}
function b64Blob(b64,mime){const bin=atob(b64),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:mime||'image/png'})}
async function urlToB64(u){if(u.startsWith('data:'))return u.split(',')[1];const r=await fetch(u);const b=await r.blob();return await new Promise(res=>{const f=new FileReader();f.onload=()=>res(String(f.result).split(',')[1]);f.readAsDataURL(b)})}
/* Aktionen: gen / edit / ask — liefern {img:b64|null, text:''} */
async function aiRun(p,act,prompt,src){const key=aiKey(p),P=AIP[p];if(!key&&p!=='custom')throw new Error('Für '+P.n+' ist noch kein API-Schlüssel eingetragen (KI → Schlüssel & Modelle).');
 const im=src?cvB64(src,act==='ask'?1536:2048,'image/png'):null;
 if(p==='gemini'){const mk_=act==='ask'?aiModel(p,'txt'):aiModel(p,'img');const parts=[{text:prompt}];if(im)parts.push({inline_data:{mime_type:im.mime,data:im.b64}});
  const body={contents:[{parts}]};if(act!=='ask')body.generationConfig={responseModalities:['TEXT','IMAGE']};
  const j=await jfetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(mk_)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(body)});
  const ps=(j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[];let img=null,text='';
  for(const q of ps){const d=q.inlineData||q.inline_data;if(d&&d.data)img=d.data;else if(q.text)text+=q.text}
  if(!img&&act!=='ask'&&!text)text=(j.promptFeedback&&j.promptFeedback.blockReason)?'Anfrage vom Anbieter abgelehnt ('+j.promptFeedback.blockReason+')':'';
  return{img,text}}
 if(p==='anthropic'){const j=await jfetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:aiModel(p,'txt'),max_tokens:8000,messages:[{role:'user',content:[...(im?[{type:'image',source:{type:'base64',media_type:im.mime,data:im.b64}}]:[]),{type:'text',text:prompt}]}]})});
  return{img:null,text:(j.content||[]).map(c=>c.text||'').join('')}}
 /* OpenAI-kompatibel: openai, mistral, openrouter, custom */
 const base=aiBase(p);if(!base)throw new Error('Basis-Adresse fehlt (KI → Schlüssel & Modelle).');const H_={Authorization:'Bearer '+key};
 if(act==='ask'||(p==='openrouter'&&act!=='ask')){const gen=act!=='ask';
  const body={model:gen?aiModel(p,'img'):aiModel(p,'txt'),messages:[{role:'user',content:[{type:'text',text:prompt},...(im?[{type:'image_url',image_url:{url:im.url}}]:[])]}]};if(gen)body.modalities=['image','text'];
  const j=await jfetch(base+'/chat/completions',{method:'POST',headers:{...H_,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const m=j.choices&&j.choices[0]&&j.choices[0].message||{};let text=typeof m.content==='string'?m.content:(m.content||[]).map(c=>c.text||'').join('');let img=null;
  if(m.images&&m.images[0]){const u=m.images[0].image_url&&m.images[0].image_url.url||m.images[0].url;if(u)img=await urlToB64(u)}
  return{img,text}}
 if(p==='openai'){let j;const mdl=aiModel(p,'img');
  if(act==='gen')j=await jfetch(base+'/images/generations',{method:'POST',headers:{...H_,'Content-Type':'application/json'},body:JSON.stringify({model:mdl,prompt,size:'1024x1024'})});
  else{const fd=new FormData();fd.append('model',mdl);fd.append('prompt',prompt);fd.append('image[]',b64Blob(im.b64,'image/png'),'bild.png');j=await jfetch(base+'/images/edits',{method:'POST',headers:H_,body:fd})}
  const d=j.data&&j.data[0]||{};return{img:d.b64_json||(d.url?await urlToB64(d.url):null),text:''}}
 throw new Error(P.n+' kann diese Aktion nicht.')}
function aiAddLayer(b64,name){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{if(!hasDoc())newDoc(im.naturalWidth,im.naturalHeight,300,null,name||'KI-Bild');
  pushU(docE());const l=newLayer(name||'KI-Bild');const s=Math.min(S.w/im.naturalWidth,S.h/im.naturalHeight);const w=im.naturalWidth*s,h=im.naturalHeight*s;l.x.imageSmoothingQuality='high';l.x.drawImage(im,(S.w-w)/2,(S.h-h)/2,w,h);S.layers.splice(S.ai+1,0,l);S.ai++;afterChange(true);res(l)};im.onerror=()=>rej(new Error('Antwortbild nicht lesbar'));im.src='data:image/png;base64,'+b64})}
/* ---- Dialog: Schlüssel & Modelle ---- */
function aiKeysDlg(back){const rows=[];
 for(const p of Object.keys(AIP)){const P=AIP[p];const kin=H('input',{type:'password',placeholder:'API-Schlüssel',value:AIDB.keys[p]||'',style:'flex:1;min-width:160px',oninput:e=>{AIDB.keys[p]=e.target.value}});
  const eye=H('button',{onclick:()=>{kin.type=kin.type==='password'?'text':'password'}},'👁');
  const ms=[];for(const k of ['img','txt'])if(P.m[k]!==undefined&&(k==='txt'||P.img))ms.push(H('div',{class:'fr'},H('label',{style:'min-width:90px'},k==='img'?'Bild-Modell':'Text-Modell'),H('input',{type:'text',value:AIDB.models[p+':'+k]||'',placeholder:P.m[k]||'Modellname',style:'flex:1;min-width:160px',oninput:e=>{AIDB.models[p+':'+k]=e.target.value}})));
  const url=('base' in P)?H('div',{class:'fr'},H('label',{style:'min-width:90px'},'Adresse'),H('input',{type:'text',value:AIDB.urls[p]||'',placeholder:P.base||'https://…/v1',style:'flex:1;min-width:160px',oninput:e=>{AIDB.urls[p]=e.target.value}})):null;
  rows.push(H('div',{style:'border:1px solid var(--line);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px'},H('b',{},P.n),H('div',{class:'fr'},kin,eye),...ms,...(url?[url]:[]),H('div',{class:'note',style:'color:var(--dim);font-size:12px'},P.hint)))}
 modal('KI – Schlüssel & Modelle',[H('div',{style:'color:var(--dim);font-size:12.5px;margin-bottom:8px'},'Die Schlüssel bleiben nur auf diesem Gerät gespeichert und gehen direkt an den jeweiligen Anbieter – nie an uns. Modellnamen ändern sich bei den Firmen oft: leer lassen = Vorgabe, oder eigenen Namen eintragen.'),H('div',{style:'display:flex;flex-direction:column;gap:10px'},...rows)],[['Fertig',()=>{aiSave();if(back)setTimeout(aiDlg,30)},'pri']])}
/* ---- Dialog: KI-Assistent ---- */
var _aiO={act:'gen',p:null,prompt:'',useSel:true};
function aiDlg(act){const o=_aiO;if(act)o.act=act;const rd=aiReady();if(!o.p||!AIP[o.p])o.p=rd[0]||AIDB.cur||'gemini';
 const can=(p,a)=>a==='gen'?AIP[p].img:a==='edit'?AIP[p].edit:AIP[p].vis;
 const out=H('div',{style:'display:flex;flex-direction:column;gap:8px'}),ta=H('textarea',{rows:4,placeholder:'',style:'width:100%',oninput:e=>{o.prompt=e.target.value}});ta.value=o.prompt;
 const provSel=H('select',{onchange:e=>{o.p=e.target.value;AIDB.cur=o.p;aiSave();aiDlg()}},...Object.keys(AIP).map(p=>H('option',{value:p,selected:p===o.p},AIP[p].n+(aiKey(p)||(p==='custom'&&aiBase(p))?' ✓':''))));
 const acts=[['gen','Bild erzeugen'],['edit','Bild per Text bearbeiten'],['ask','Frage zum Bild']].filter(([a])=>can(o.p,a));if(!can(o.p,o.act))o.act=acts[0][0];
 ta.placeholder=o.act==='gen'?'Beschreibe das Bild, z. B. „Aquarell eines Leuchtturms bei Sonnenuntergang“':o.act==='edit'?'Was soll geändert werden? z. B. „Himmel dramatischer, Hintergrund entfernen“':'Frage, z. B. „Was kann ich an der Komposition verbessern?“ oder „Beschreibe das Bild“';
 const run=async()=>{if(!o.prompt.trim()){toast('Bitte erst einen Text eingeben');return}
  if(o.act!=='gen'&&!hasDoc()){toast('Dafür zuerst ein Bild öffnen');return}
  out.innerHTML='';const src=o.act==='gen'?null:flatten();
  await busy('KI arbeitet … ('+AIP[o.p].n+')',async()=>{try{const r=await aiRun(o.p,o.act,o.prompt.trim(),src);
    if(r.img){await aiAddLayer(r.img,o.act==='gen'?'KI-Bild':'KI-Bearbeitung');toast('Ergebnis als neue Ebene eingefügt')}
    if(r.text)out.append(H('div',{style:'white-space:pre-wrap;background:var(--panel2);padding:10px;border-radius:8px;font-size:13.5px;max-height:240px;overflow:auto'},r.text));
    if(!r.img&&!r.text)out.append(H('div',{class:'note',style:'color:var(--danger)'},'Der Anbieter hat nichts zurückgegeben (evtl. Modellname prüfen oder Anfrage abgelehnt).'))
   }catch(e){out.append(H('div',{style:'color:var(--danger);font-size:13px'},String(e.message||e)))}})};
 modal('KI-Assistent',[H('div',{style:'display:flex;flex-direction:column;gap:10px'},
  H('div',{class:'fr'},H('label',{},'Anbieter'),provSel,H('button',{onclick:()=>{closeModal();aiKeysDlg(true)}},'Schlüssel & Modelle …')),
  H('div',{class:'fr'},tgl(acts,o,'act',()=>aiDlg())),ta,
  (aiKey(o.p)||o.p==='custom')?H('div'):H('div',{style:'color:var(--danger);font-size:13px'},'Noch kein Schlüssel für diesen Anbieter – oben auf „Schlüssel & Modelle …“.'),
  H('div',{class:'fr'},H('button',{class:'pri',onclick:run},'Los'),H('span',{style:'color:var(--dim);font-size:12px'},o.act==='ask'?'Das sichtbare Gesamtbild wird gesendet.':o.act==='edit'?'Das sichtbare Gesamtbild wird gesendet, das Ergebnis kommt als neue Ebene.':'Ergebnis kommt als neue Ebene.')),out)],[['Schließen']])}
try{const k=Object.keys(MENUS);const ai=[['KI-Assistent: Bild erzeugen…',()=>aiDlg('gen')],['KI-Assistent: Bild per Text bearbeiten…',()=>aiDlg('edit')],['KI-Assistent: Frage zum Bild…',()=>aiDlg('ask')],'-',['Schlüssel & Modelle…',()=>aiKeysDlg()]];
 const nm={};for(const x of k){nm[x]=MENUS[x];if(x==='Filter')nm['KI']=ai}if(!nm['KI'])nm['KI']=ai;for(const x of k)delete MENUS[x];Object.assign(MENUS,nm)}catch(e){}
try{buildMenubar()}catch(e){}
