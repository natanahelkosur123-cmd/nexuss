const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)};
function clock(){const d=new Date();$("#clock").textContent=d.toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit",hour12:false});$("#date").textContent=d.toLocaleDateString("es-AR",{weekday:"long",day:"2-digit",month:"long"}).toUpperCase()}
clock();setInterval(clock,1000);
function go(id){$$(".screen").forEach(x=>x.classList.toggle("active",x.id===id));$$(".nav-item").forEach(x=>x.classList.toggle("selected",x.dataset.go===id));window.scrollTo({top:0,behavior:"smooth"})}
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
let deferredPrompt;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").classList.remove("hidden")});$("#installBtn").onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null}else toast("Usá el menú de Chrome → Instalar aplicación")};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
$("#netStatus").textContent=navigator.onLine?"· CONECTADO":"· SIN CONEXIÓN";window.addEventListener("online",()=>$("#netStatus").textContent="· CONECTADO");window.addEventListener("offline",()=>$("#netStatus").textContent="· SIN CONEXIÓN");

let selectedDeck="A";
async function search(q){
  const box=$("#results");box.innerHTML='<div class="empty">Buscando pistas online…</div>';
  try{
    const r=await fetch("/.netlify/functions/search?q="+encodeURIComponent(q));
    if(!r.ok)throw Error("No se pudo consultar el catálogo ("+r.status+")");
    const data=await r.json();
    if(!data.items?.length){box.innerHTML='<div class="empty">No encontramos pistas reproducibles. Probá con otro artista o género.</div>';return}
    box.innerHTML="";
    data.items.forEach(item=>{
      const el=document.createElement("article");el.className="result";
      const cover=document.createElement("div");cover.className="cover";cover.textContent="♫";
      const info=document.createElement("div");info.className="result-info";
      const title=document.createElement("strong");title.textContent=item.title||"Pista sin título";
      const sub=document.createElement("small");sub.textContent=(item.creator||"Artista desconocido")+" · Internet Archive";
      const hint=document.createElement("small");hint.className="load-hint";hint.textContent="Elegí dónde cargarla:";
      info.append(title,sub,hint);
      const actions=document.createElement("div");actions.className="result-actions";
      ["A","B"].forEach(deck=>{const b=document.createElement("button");b.type="button";b.textContent="CARGAR "+deck;b.setAttribute("aria-label","Cargar "+item.title+" en Deck "+deck);b.onclick=e=>{e.stopPropagation();loadDeck(deck,item)};actions.append(b)});
      el.append(cover,info,actions);
      el.addEventListener("click",()=>loadDeck(selectedDeck,item));
      box.append(el);
    });
  }catch(e){box.innerHTML='<div class="empty">No se pudo conectar al catálogo. Revisá Internet e intentá de nuevo.</div>';toast(e.message)}
}
$("#searchForm").onsubmit=e=>{e.preventDefault();const q=$("#searchInput").value.trim();if(q)search(q)};
$$("[data-target]").forEach(b=>b.addEventListener("click",()=>{selectedDeck=b.dataset.target;$$("[data-target]").forEach(x=>x.classList.toggle("selected",x===b));toast("Los resultados se cargarán en Deck "+selectedDeck)}));
$$("[data-query]").forEach(b=>b.addEventListener("click",()=>{const q=b.dataset.query;$("#searchInput").value=q;search(q)}));
const audios={A:$("#audioA"),B:$("#audioB")},tracks={A:null,B:null};
let audioCtx,analyser,sourceNodes={},gainNodes={},masterCompressor,masterGain,raf;
// Headroom prevents two full-volume decks from clipping when their signals overlap.
const deckVol={A:.82,B:.82};
function setupAudio(){
  if(audioCtx)return;
  audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  analyser=audioCtx.createAnalyser();analyser.fftSize=256;
  // A master dynamics stage catches peaks created by overlapping tracks.
  masterCompressor=audioCtx.createDynamicsCompressor();
  masterCompressor.threshold.setValueAtTime(-10,audioCtx.currentTime);
  masterCompressor.knee.setValueAtTime(4,audioCtx.currentTime);
  masterCompressor.ratio.setValueAtTime(16,audioCtx.currentTime);
  masterCompressor.attack.setValueAtTime(.004,audioCtx.currentTime);
  masterCompressor.release.setValueAtTime(.22,audioCtx.currentTime);
  masterGain=audioCtx.createGain();masterGain.gain.value=.72;
  analyser.connect(masterCompressor);masterCompressor.connect(masterGain);masterGain.connect(audioCtx.destination);
  ["A","B"].forEach(k=>{sourceNodes[k]=audioCtx.createMediaElementSource(audios[k]);gainNodes[k]=audioCtx.createGain();sourceNodes[k].connect(gainNodes[k]);gainNodes[k].connect(analyser)});
  applyMix();drawViz();
}
function applyMix(){
  if(!gainNodes.A)return;
  const x=Number($("#crossfader").value);
  // Equal-power crossfade, with each deck's own volume control.
  gainNodes.A.gain.setTargetAtTime(deckVol.A*Math.cos(x*Math.PI/2),audioCtx.currentTime,.035);
  gainNodes.B.gain.setTargetAtTime(deckVol.B*Math.sin(x*Math.PI/2),audioCtx.currentTime,.035);
  $("#mixLabel").textContent=Math.round((1-x)*100)+"% A / "+Math.round(x*100)+"% B";
}
function loadDeck(k,item,quiet=false){
  if(!item?.url||!(/^(https:\/\/|blob:)/i.test(item.url))){if(!quiet)toast("Esta pista no tiene un enlace de audio válido");return false}
  const a=audios[k],oldUrl=tracks[k]?.url;a.pause();a.crossOrigin="anonymous";a.src=item.url;a.load();tracks[k]=item;
  if(oldUrl?.startsWith("blob:")&&oldUrl!==item.url)URL.revokeObjectURL(oldUrl);
  $("#name"+k).textContent=item.title||"Pista cargada";$("#sub"+k).textContent=item.creator||"Internet Archive";$("#disc"+k).textContent="♫";$("#disc"+k).setAttribute("aria-label",(item.title||"Pista")+" cargada en Deck "+k);
  if(!quiet){toast("Pista cargada en Deck "+k);go("dj")}return true;
}
["A","B"].forEach(k=>audios[k].addEventListener("error",()=>{if(tracks[k])toast("No se pudo reproducir esa pista. Probá otra del catálogo.")}));
async function play(k){
  if(!tracks[k]){toast("Primero cargá una pista en Deck "+k+" desde Music Hub");return false}
  try{setupAudio();await audioCtx.resume();await audios[k].play();$("#disc"+k).classList.add("playing");return true}
  catch(e){toast("No se pudo reproducir esta pista. Probá con otra canción.");return false}
}
function stop(k){audios[k].pause();audios[k].currentTime=0;$("#disc"+k).classList.remove("playing")}

function formatTime(value){if(!Number.isFinite(value)||value<0)return "0:00";const m=Math.floor(value/60),s=Math.floor(value%60);return m+":"+String(s).padStart(2,"0")}
["A","B"].forEach(k=>{
 const audio=audios[k],bar=$("#progress"+k);
 audio.addEventListener("loadedmetadata",()=>{$("#duration"+k).textContent=formatTime(audio.duration);bar.value="0"});
 audio.addEventListener("timeupdate",()=>{if(Number.isFinite(audio.duration)&&audio.duration>0){bar.value=String(Math.round(audio.currentTime/audio.duration*1000));$("#current"+k).textContent=formatTime(audio.currentTime);$("#duration"+k).textContent=formatTime(audio.duration)}});
 bar.addEventListener("input",()=>{if(Number.isFinite(audio.duration)&&audio.duration>0){audio.currentTime=(Number(bar.value)/1000)*audio.duration;$("#current"+k).textContent=formatTime(audio.currentTime)}});
});

["A","B"].forEach(k=>audios[k].addEventListener("pause",()=>$("#disc"+k).classList.remove("playing")));
["A","B"].forEach(k=>audios[k].addEventListener("play",()=>$("#disc"+k).classList.add("playing")));
$("#playA").onclick=()=>play("A");$("#playB").onclick=()=>play("B");$("#stopA").onclick=()=>stop("A");$("#stopB").onclick=()=>stop("B");
$("#crossfader").oninput=()=>{if(gainNodes.A)applyMix();else $("#mixLabel").textContent=Math.round((1-Number($("#crossfader").value))*100)+"% A / "+Math.round(Number($("#crossfader").value)*100)+"% B"};
["A","B"].forEach(k=>$("#vol"+k).oninput=e=>{deckVol[k]=Number(e.target.value);if(gainNodes.A)applyMix()});
$("#magicMix").onclick=async()=>{
  if(!tracks.A||!tracks.B){toast("Cargá una pista en los dos decks para usar MAGIC MIX");return}
  try{setupAudio();await audioCtx.resume();const start=Number($("#crossfader").value),end=start<.5?1:0,dur=Number($("#mixDuration").value)*1000,begin=performance.now();
    if(audios.A.paused)await audios.A.play();if(audios.B.paused)await audios.B.play();
    const step=now=>{const p=Math.min(1,(now-begin)/dur);$("#crossfader").value=String(start+(end-start)*p);applyMix();if(p<1)requestAnimationFrame(step);else toast("MAGIC MIX completado ✦")};requestAnimationFrame(step);
  }catch(e){toast("No se pudieron iniciar las dos pistas. Probá otras publicaciones.")}
};
function drawViz(){
 const c=$("#viz"),ctx=c.getContext("2d"),home=$("#homeOrb"),wave=$("#homeWave"),wctx=wave.getContext("2d");
 const draw=()=>{
  raf=requestAnimationFrame(draw);
  const active=(!audios.A.paused&&!audios.A.ended)||(!audios.B.paused&&!audios.B.ended);
  home.classList.toggle("audio-active",active);
  if(!analyser){home.style.setProperty("--audio-pulse","0");return}
  const freq=new Uint8Array(analyser.frequencyBinCount);analyser.getByteFrequencyData(freq);
  const time=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(time);
  let energy=0;for(let i=0;i<Math.min(12,freq.length);i++)energy+=freq[i];
  const bass=Math.min(1,(energy/12)/180);
  home.style.setProperty("--audio-pulse",(active?bass:0).toFixed(3));
  const dpr=window.devicePixelRatio||1,ww=wave.clientWidth,wh=wave.clientHeight;
  if(ww&&wh){if(wave.width!==Math.round(ww*dpr)||wave.height!==Math.round(wh*dpr)){wave.width=Math.round(ww*dpr);wave.height=Math.round(wh*dpr)}wctx.clearRect(0,0,wave.width,wave.height);wctx.beginPath();
   for(let i=0;i<time.length;i++){const x=i/(time.length-1)*wave.width;const y=wave.height/2+(time[i]-128)/128*wave.height*.34; if(i===0)wctx.moveTo(x,y);else wctx.lineTo(x,y)}
   wctx.lineWidth=1.5*dpr;wctx.strokeStyle="#45e8ff";wctx.shadowBlur=(active?8+bass*20:2)*dpr;wctx.shadowColor="#45e8ff";wctx.globalAlpha=active?.22+bass*.65:.08;wctx.stroke();wctx.globalAlpha=1;wctx.shadowBlur=0;
  }
  const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;if(c.width!==w*dpr||c.height!==h*dpr){c.width=w*dpr;c.height=h*dpr}ctx.clearRect(0,0,c.width,c.height);const bw=c.width/freq.length;freq.forEach((v,i)=>{const bh=v/255*c.height;ctx.fillStyle=i%2?"#9c67ff":"#45e8ff";ctx.fillRect(i*bw,c.height-bh,Math.max(1,bw-2),bh)});
 };
 draw();
}

const fx=[["AIRHORN","♬"],["SIREN","◉"],["SCRATCH","〰"],["LASER","✧"],["BOOM","✹"],["CLAP","✋"],["RISER","↗"],["IMPACT","✦"],["DROP","⬇"],["VINYL","◍"],["ECHO",")))"],["HIT","✕"]];
const pads=$("#pads");fx.forEach(([n,ic])=>{const b=document.createElement("button");b.type="button";b.className="pad";b.innerHTML=`<b>${ic}</b><span>${n}</span>`;b.onclick=()=>{soundFX(n);if($("#vibeToggle").checked&&navigator.vibrate)navigator.vibrate(35);b.animate([{transform:"scale(1)"},{transform:"scale(.94)"},{transform:"scale(1)"}],{duration:180})};pads.append(b)});
let fxCtx,fxCompressor,fxMaster;function soundFX(type){
  fxCtx=fxCtx||new (window.AudioContext||window.webkitAudioContext)();fxCtx.resume();const t=fxCtx.currentTime;
  if(!fxCompressor){fxCompressor=fxCtx.createDynamicsCompressor();fxCompressor.threshold.value=-12;fxCompressor.knee.value=5;fxCompressor.ratio.value=14;fxCompressor.attack.value=.004;fxCompressor.release.value=.18;fxMaster=fxCtx.createGain();fxMaster.gain.value=.58;fxCompressor.connect(fxMaster);fxMaster.connect(fxCtx.destination)}
  const out=fxCtx.createGain();out.gain.value=.38;out.connect(fxCompressor);
  const tone=(wave,f1,f2,dur,vol=.25,delay=0)=>{const o=fxCtx.createOscillator(),g=fxCtx.createGain();o.type=wave;o.frequency.setValueAtTime(Math.max(1,f1),t+delay);o.frequency.exponentialRampToValueAtTime(Math.max(1,f2),t+delay+dur);g.gain.setValueAtTime(.0001,t+delay);g.gain.exponentialRampToValueAtTime(vol,t+delay+.012);g.gain.exponentialRampToValueAtTime(.0001,t+delay+dur);o.connect(g);g.connect(out);o.start(t+delay);o.stop(t+delay+dur+.03)};
  const noise=(dur,vol=.3,filter="highpass",freq=900,delay=0)=>{const len=Math.ceil(fxCtx.sampleRate*dur),buf=fxCtx.createBuffer(1,len,fxCtx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);const src=fxCtx.createBufferSource(),f=fxCtx.createBiquadFilter(),g=fxCtx.createGain();src.buffer=buf;f.type=filter;f.frequency.setValueAtTime(freq,t+delay);g.gain.setValueAtTime(.0001,t+delay);g.gain.exponentialRampToValueAtTime(vol,t+delay+.006);g.gain.exponentialRampToValueAtTime(.0001,t+delay+dur);src.connect(f);f.connect(g);g.connect(out);src.start(t+delay)};
  switch(type){
    case "AIRHORN": tone("sawtooth",440,430,.75,.22);tone("sawtooth",554,540,.75,.2);tone("sawtooth",659,650,.75,.18);break;
    case "SIREN": {
      // Three punchy party air-horn blasts: FOO, FOO, FOOOO.
      const blast=(delay,dur)=>{[[220,.20],[277,.17],[330,.15],[440,.08],[554,.07],[659,.06]].forEach(([hz,vol])=>tone("sawtooth",hz,hz*.985,dur,vol,delay))};
      blast(0,.27);blast(.42,.27);blast(.84,.72);break;
    }
    case "SCRATCH": tone("sawtooth",1100,120,.12,.2);tone("sawtooth",180,900,.11,.2,.13);tone("sawtooth",950,100,.15,.2,.26);tone("sawtooth",150,750,.12,.18,.43);break;
    case "LASER": tone("sine",1800,90,.42,.3);tone("sine",900,60,.3,.12,.04);break;
    case "BOOM": noise(.55,.5,"lowpass",180);tone("sine",95,28,.62,.48);break;
    case "CLAP": [0,.055,.11].forEach((d,i)=>noise(.12,.32-i*.07,"highpass",1300,d));break;
    case "RISER": noise(1.05,.28,"bandpass",260,0);tone("sawtooth",90,1250,1.05,.13);break;
    case "IMPACT": noise(.24,.48,"lowpass",750);tone("sine",180,38,.38,.42);break;
    case "DROP": tone("sine",1000,42,.72,.3);noise(.3,.18,"lowpass",500,.25);break;
    case "VINYL": noise(.8,.14,"highpass",4200);[.05,.19,.37,.62].forEach(d=>noise(.018,.18,"highpass",5200,d));tone("triangle",170,80,.65,.07);break;
    case "ECHO": [0,.16,.32,.48,.64].forEach((d,i)=>tone("sine",660,440,.13,.22*Math.pow(.65,i),d));break;
    case "HIT": tone("square",220,55,.16,.32);tone("sine",880,180,.22,.18,.015);noise(.07,.2,"highpass",2400);break;
  }
  setTimeout(()=>{try{out.disconnect()}catch{}},1800);
}
let timerStart=0,timerElapsed=0,timerRun=false,timerInterval;$("#timerToggle").onclick=()=>{if(!timerRun){timerStart=performance.now()-timerElapsed;timerRun=true;$("#timerToggle").textContent="PAUSAR";timerInterval=setInterval(()=>{let x=performance.now()-timerStart;$("#timerOut").textContent=(x/60000|0).toString().padStart(2,"0")+":"+((x/1000|0)%60).toString().padStart(2,"0")+"."+(x%1000/100|0)},100)}else{timerElapsed=performance.now()-timerStart;timerRun=false;clearInterval(timerInterval);$("#timerToggle").textContent="SEGUIR"}};
$("#qrBtn").onclick=()=>{const q=$("#qrText").value.trim();if(!q)return toast("Escribí algo para generar el QR");const img=document.createElement("img");img.alt="Código QR";img.src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data="+encodeURIComponent(q);$("#qrResult").replaceChildren(img)};
const notes=$("#notes");notes.value=localStorage.getItem("nexus-notes")||"";notes.oninput=()=>{localStorage.setItem("nexus-notes",notes.value);$("#saveNote").textContent="Guardado ✓"};
$("#motionToggle").onchange=e=>document.body.classList.toggle("reduced",!e.target.checked);

// Biblioteca musical local: importa archivos/carpetas y conserva las pistas en IndexedDB.
const DB_NAME='nexus-local-library', DB_STORE='tracks';
let libraryItems=[], currentFolder='', autoDJOn=false, autoCurrentDeck=null, autoNextDeck=null, autoTransitioning=false, autoFadeFrame=0, autoLastId=null;
const AUTO_FADE_MS=5000;
function openLibraryDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore(DB_STORE,{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function dbPutMany(items){const db=await openLibraryDB();return new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readwrite');items.forEach(x=>tx.objectStore(DB_STORE).put(x));tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}
async function dbGetAll(){const db=await openLibraryDB();return new Promise((resolve,reject)=>{const req=db.transaction(DB_STORE).objectStore(DB_STORE).getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error)})}
function niceFolder(path){const parts=(path||'').split('/').filter(Boolean);return parts.length>1?parts.slice(0,-1).join('/'):'Sin carpeta'}
function makeLocalUrl(item){return URL.createObjectURL(item.blob)}
async function refreshLibrary(){try{libraryItems=await dbGetAll();renderLibrary()}catch(e){toast('No se pudo abrir la biblioteca local')}}
let openFolders=new Set();
function renderLibrary(){
 const groups=new Map();
 libraryItems.forEach(item=>{const folder=item.folder||'Sin carpeta';if(!groups.has(folder))groups.set(folder,[]);groups.get(folder).push(item)});
 const root=$('#folderList');root.innerHTML='';$('#folderCrumb').textContent='BIBLIOTECA · '+libraryItems.length+' TEMAS';$('#backFolder').disabled=true;
 const trackNode=item=>{const row=document.createElement('div');row.className='local-track';const meta=document.createElement('div');meta.className='track-meta';const title=document.createElement('strong');title.textContent=item.name;title.title=item.name;const sub=document.createElement('small');sub.textContent=(item.folder||'Sin carpeta')+' · '+(item.size/1048576).toFixed(1)+' MB';meta.append(title,sub);const actions=document.createElement('div');actions.className='local-track-actions';const a=document.createElement('button');a.textContent='A';a.setAttribute('aria-label','Cargar en Deck A');a.onclick=()=>loadLocalDeck('A',item);const b=document.createElement('button');b.textContent='B';b.setAttribute('aria-label','Cargar en Deck B');b.onclick=()=>loadLocalDeck('B',item);actions.append(a,b);row.append(meta,actions);return row};
 if(!groups.size){$('#localTracks').innerHTML='<div class="empty">Todavía no agregaste música. Tocá SUBIR TEMAS para elegir archivos o una carpeta.</div>';return}
 const tracksBox=$('#localTracks');tracksBox.innerHTML='';
 [...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0])).forEach(([folder,items])=>{
  const section=document.createElement('section');section.className='folder-section';
  const head=document.createElement('button');head.type='button';head.className='folder-row'+(openFolders.has(folder)?' open':'');head.setAttribute('aria-expanded',String(openFolders.has(folder)));
  const ico=document.createElement('span');ico.className='folder-icon';ico.textContent=openFolders.has(folder)?'▾':'▸';
  const name=document.createElement('strong');name.textContent=folder;
  const count=document.createElement('small');count.textContent=items.length+' temas';head.append(ico,name,count);
  const contents=document.createElement('div');contents.className='folder-contents';contents.hidden=!openFolders.has(folder);
  head.onclick=()=>{if(openFolders.has(folder))openFolders.delete(folder);else openFolders.add(folder);renderLibrary()};
  items.forEach(item=>contents.append(trackNode(item)));section.append(head,contents);tracksBox.append(section);
 });
}

async function loadLocalDeck(deck,item,quiet=false){const url=makeLocalUrl(item);return loadDeck(deck,{title:item.name,creator:item.folder||'Biblioteca local',url,localId:item.id},quiet)}
function importMusicFiles(fileList){const files=[...fileList].filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name));if(!files.length){toast('No encontré archivos de audio compatibles');return}const hasFolderPaths=files.some(f=>!!f.webkitRelativePath);let fallbackFolder='';if(!hasFolderPaths&&files.length>1){fallbackFolder=(prompt('¿Cómo querés llamar a la carpeta de estas canciones? (Ej.: Romeo Santos)')||'').trim()||'Sin carpeta'}const items=files.map((f,i)=>({id:`${Date.now()}-${i}-${Math.random().toString(36).slice(2)}`,name:f.name,folder:niceFolder(f.webkitRelativePath||'')!=='Sin carpeta'?niceFolder(f.webkitRelativePath):fallbackFolder||'Sin carpeta',size:f.size,blob:f}));dbPutMany(items).then(()=>{toast(`${items.length} tema(s) agregados a tu biblioteca`);currentFolder='';refreshLibrary()}).catch(()=>toast('No se pudieron guardar. Revisá el espacio disponible del teléfono.'))}
$('#uploadMusic').addEventListener('click',()=>{const choice=document.createElement('div');choice.className='upload-choice';choice.innerHTML='';const files=$('#musicFiles'),folders=$('#musicFolders');const useFiles=confirm('Aceptar: elegir canciones (podés seleccionar varias y ponerles nombre de carpeta). Cancelar: intentar elegir una carpeta completa.');(useFiles?files:folders).click()});
$('#musicFiles').addEventListener('change',e=>{importMusicFiles(e.target.files);e.target.value=''});
$('#musicFolders').addEventListener('change',e=>{importMusicFiles(e.target.files);e.target.value=''});
$('#backFolder').onclick=()=>{openFolders.clear();renderLibrary()};$('#allTracks').onclick=()=>{openFolders.clear();renderLibrary()};
function stopAutoDJ(){
 autoDJOn=false;$('#autoDJ').textContent='▶ AUTO DJ: APAGADO';$('#autoDJ').classList.remove('selected');toast('Auto DJ detenido');
}
function randomLibraryItem(excludeIds=[]){
 const excluded=new Set(excludeIds.filter(Boolean));let pool=libraryItems.filter(x=>!excluded.has(x.id));
 if(!pool.length)pool=libraryItems;
 if(!pool.length)return null;
 let item=pool[Math.floor(Math.random()*pool.length)];
 if(pool.length>1&&item.id===autoLastId){const alternatives=pool.filter(x=>x.id!==autoLastId);if(alternatives.length)item=alternatives[Math.floor(Math.random()*alternatives.length)]}
 autoLastId=item.id;return item;
}
function otherDeck(k){return k==='A'?'B':'A'}
function setCrossfaderFor(k){$('#crossfader').value=k==='A'?'0':'1';if(gainNodes.A)applyMix();else $('#mixLabel').textContent=k==='A'?'100% A / 0% B':'0% A / 100% B'}
function nextFolderItem(currentItem){
 if(!currentItem?.localId)return null;
 const current=libraryItems.find(x=>x.id===currentItem.localId);if(!current)return null;
 const folder=current.folder||'Sin carpeta';
 const items=libraryItems.filter(x=>(x.folder||'Sin carpeta')===folder).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'}));
 const index=items.findIndex(x=>x.id===current.id);
 return index>=0&&index<items.length-1?items[index+1]:null;
}
function chooseAutoNext(){
 if($('#autoDJMode').value==='folder')return nextFolderItem(tracks[autoCurrentDeck]);
 return randomLibraryItem([tracks[autoCurrentDeck]?.localId]);
}
function preloadAutoNext(){
 if(!autoDJOn||!autoCurrentDeck)return false;
 const next=otherDeck(autoCurrentDeck),item=chooseAutoNext();if(!item){autoNextDeck=null;return false}
 loadLocalDeck(next,item,true);autoNextDeck=next;return true;
}
async function beginAutoTransition(){
 if(!autoDJOn||autoTransitioning||!autoCurrentDeck)return;
 autoTransitioning=true;const from=autoCurrentDeck,to=otherDeck(from);
 if(autoNextDeck!==to||!tracks[to]||!tracks[to].localId){if(!preloadAutoNext()){autoTransitioning=false;stopAutoDJ();toast('Terminó la carpeta · Auto DJ detenido');return}}
 setCrossfaderFor(from);
 let started=await play(to);
 if(!started){
   const retry=randomLibraryItem([tracks[from]?.localId,tracks[to]?.localId]);
   if(retry){loadLocalDeck(to,retry,true);started=await play(to)}
 }
 if(!started){autoTransitioning=false;toast('No se pudo iniciar la siguiente canción; sigue la actual');return}
 const begin=performance.now(),duration=AUTO_FADE_MS;
 const fade=now=>{
   const p=Math.min(1,(now-begin)/duration),value=from==='A'?p:1-p;
   $('#crossfader').value=String(value);if(gainNodes.A)applyMix();
   if(p<1){autoFadeFrame=requestAnimationFrame(fade);return}
   stop(from);autoCurrentDeck=to;autoNextDeck=null;autoTransitioning=false;
   if(autoDJOn)preloadAutoNext();
 };
 autoFadeFrame=requestAnimationFrame(fade);
}
function checkAutoTransition(deck){
 if(!autoDJOn||deck!==autoCurrentDeck||autoTransitioning)return;
 const a=audios[deck];if(Number.isFinite(a.duration)&&a.duration>0&&a.duration-a.currentTime<=AUTO_FADE_MS/1000)beginAutoTransition();
}
async function startAutoDJ(){
 if(!libraryItems.length){toast('Primero subí canciones a tu biblioteca');return}
 let playing=['A','B'].filter(k=>tracks[k]&&!audios[k].paused&&!audios[k].ended);
 let current=null;
 if(playing.length===1)current=playing[0];
 else if(playing.length===2)current=Number($('#crossfader').value)<.5?'A':'B';
 else {
   const loaded=['A','B'].filter(k=>tracks[k]);
   if(loaded.length)current=loaded.length===1?loaded[0]:(Number($('#crossfader').value)<.5?'A':'B');
   else {const item=randomLibraryItem();current='A';if(item)loadLocalDeck('A',item,true)}
 }
 if(!tracks[current]){const item=randomLibraryItem();if(!item)return;loadLocalDeck(current,item,true)}
 autoCurrentDeck=current;autoDJOn=true;autoTransitioning=false;
 $('#autoDJ').textContent='Ⅱ AUTO DJ: ACTIVO';$('#autoDJ').classList.add('selected');
 setCrossfaderFor(current);
 if(audios[current].paused){const ok=await play(current);if(!ok){stopAutoDJ();return}}
 preloadAutoNext();
 toast($('#autoDJMode').value==='folder'?'Auto DJ continuo · seguirá esta carpeta':'Auto DJ aleatorio · mezcla toda tu biblioteca');
 checkAutoTransition(current);
}
$('#autoDJ').onclick=()=>{if(autoDJOn){stopAutoDJ();return}startAutoDJ()};
['A','B'].forEach(k=>{
 audios[k].addEventListener('timeupdate',()=>checkAutoTransition(k));
 audios[k].addEventListener('ended',()=>{if(autoDJOn&&k===autoCurrentDeck&&!autoTransitioning)beginAutoTransition()});
});
refreshLibrary();
