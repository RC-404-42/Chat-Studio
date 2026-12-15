'use strict';
const faceScopes=[['all','整個模擬手機'],['title','訊息、標題與暱稱'],['time','訊息與時間'],['message','僅訊息和列表摘要']];
const emojiChoices=[['auto','跟隨表情補給站'],['fluent','Microsoft Fluent・3D'],['noto','Noto 彩色表情'],['system','裝置預設']];
const builtins={
 round:['ChatHuninn','Huninn-Regular.ttf'],
 fluent:['ChatFluent','fluent3d.woff2'],
 noto:['ChatNoto','noto.woff2']
};
const fontLoads=new Map();
function loadBundled(key){
 if(fontLoads.has(key))return fontLoads.get(key);
 const [family,path]=builtins[key];
 const job=(async()=>{
  try{
   const options=key==='round'?{}:{weight:'100 900',unicodeRange:'U+2000-FFFF,U+10000-10FFFF'};
   const face=await new FontFace(family,'url("./fonts/'+path+'")',options).load();
   document.fonts.add(face);measured.clear();schedulePaint();return true
  }catch{
   toast('無法載入'+family+'，暫用系統字體。請確認 fonts 資料夾完整。');return false
  }
 })();
 fontLoads.set(key,job);
 job.then(ok=>{if(!ok)fontLoads.delete(key)});
 return job
}
// Emoji Harbor registers its chosen face with these stable CSS names.
// No access to extension storage or user data is needed.
const harborNames=['EH_Harbor_Selected','EH_Harbor_Fallback'];
let harborFaces=[],harborScale='';
function checkHarbor(){
 const current=Array.from(document.fonts).filter(f=>harborNames.includes(f.family.replace(/["']/g,'')));
 const scale=current.map(f=>f.sizeAdjust).join('|');
 if(harborScale!==scale||current.length!==harborFaces.length||current.some((f,i)=>f!==harborFaces[i])){
  harborFaces=current;harborScale=scale;measured.clear();
  if(p.emojiStyle==='auto')schedulePaint()
 }
 const hint=$('#emojiNote');
 if(hint){
  const text=p.emojiStyle==='auto'?(current.length?'已偵測到表情補給站，使用目前的靜態字形。':'優先使用表情補給站。未載入時使用內建 Fluent 3D。'):'預覽與 PNG 皆使用靜態表情。';
  if(hint.textContent!==text)hint.textContent=text
 }
}
function emojiStack(){
 switch(p.emojiStyle){
  case 'auto':return '"EH_Harbor_Selected","EH_Harbor_Fallback","ChatFluent","ChatNoto",';
  case 'fluent':return '"ChatFluent","ChatNoto",';
  case 'noto':return '"ChatNoto",';
  default:return ''
 }
}
async function prepareTypography(){
 checkHarbor();
 const jobs=[];
 if(p.face==='round')jobs.push(loadBundled('round'));
 if(p.face==='local')jobs.push(syncFont());
 if(p.emojiStyle==='auto'||p.emojiStyle==='fluent')jobs.push(loadBundled('fluent'));
 if(p.emojiStyle!=='system')jobs.push(loadBundled('noto'));
 const results=await Promise.all(jobs);
 return results.every(Boolean)
}
function phoneFamily(role){
 const use=p.fontScope==='all'||p.fontScope===role;
 return emojiStack()+(use?messageFamily():fontStack)
}
function typographyEvents(){
 const recheck=()=>{if(!document.hidden&&p.emojiStyle==='auto')checkHarbor()};
 window.addEventListener('focus',recheck);
 document.addEventListener('visibilitychange',recheck);
 document.fonts.addEventListener('loadingdone',recheck);
 setInterval(recheck,1400)
}

// Keep the font binary for edits and IndexedDB. Split base64 I/O into
// aligned blocks so large files don't require several full-size strings.
async function assignFontKey(blob){
 if(!blob||fontIds.has(blob))return;
 if(!window.crypto?.subtle){fontIds.set(blob,uid());return}
 try{
  const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  fontIds.set(blob,Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join(''))
 }catch{fontIds.set(blob,uid())}
}
function unpackBlock(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
 const raw=atob(text),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes
}
function unpackLegacyFont(text){
 const parts=[];
 for(let i=0;i<text.length;i+=1048576)parts.push(unpackBlock(text.slice(i,i+1048576)));
 return new Blob(parts)
}
function encodeBlock(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onerror=()=>reject(reader.error);
  reader.onload=()=>resolve(reader.result.split(',')[1]);
  reader.readAsDataURL(blob)
 })
}
async function projectFile(project){
 const {fontData,...rest}=project;
 if(!fontData)return new Blob([JSON.stringify(project)],{type:'application/json'});
 const parts=['{"fontBytes":'+fontData.size+',"fontData":"'];
 const block=3*262144;
 for(let at=0;at<fontData.size;at+=block){
  parts.push(new Blob([await encodeBlock(fontData.slice(at,at+block))]))
 }
 parts.push('",',JSON.stringify(rest).slice(1));
 return new Blob(parts,{type:'application/json'})
}
async function readProject(file){
 const head=await file.slice(0,128).text();
 const prefix=head.match(/^\{"fontBytes":(\d+),"fontData":"/);
 if(prefix){
  const size=Number(prefix[1]),start=prefix[0].length,end=start+4*Math.ceil(size/3);
  if(size>0&&end<file.size&&await file.slice(end,end+2).text()==='",'){
   const parts=[];
   for(let i=start;i<end;i+=1048576){
    parts.push(unpackBlock(await file.slice(i,Math.min(i+1048576,end)).text()))
   }
   const data=new Blob(parts);
   if(data.size!==size)throw Error();
   const meta=JSON.parse('{'+await file.slice(end+2).text());
   await assignFontKey(data);return validate({...meta,fontData:data})
  }
 }
 return validate(JSON.parse(await file.text()))
}
async function saveProjectFile(b){
 const name=filename()+'.json';b.disabled=true;
 try{
  const file=await projectFile(snapshot());
  if(b.isConnected&&modal.open){download(file,name);modal.close()}
 }catch{error('專案太大或裝置空間不足，請移除不需要的圖片或字體後再試。')}
 finally{b.disabled=false}
}
