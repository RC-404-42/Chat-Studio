'use strict';
const draftPrefix='chatStudioLocal:',colorPrefix='chatStudio:colors:';
const studioRoot=new URL('.',location.href),draftName=draftPrefix+studioRoot.pathname;
const cacheGroup='chatstudio-'+studioRoot.origin;
let cleanupBusy=false;
function prettyPath(path){try{return decodeURIComponent(path)}catch{return path}}
async function studioInventory(){
 const items=[],notes=[],here=studioRoot.pathname;
 const add=(kind,key,path,label)=>items.push({kind,key,path,label,current:path===here});
 const active=()=>add('draft',draftName,here,'目前內容與草稿');
 active();
 try{
  const entries=await indexedDB.databases();
  for(const {name} of entries){
   if(name!==draftName&&name?.startsWith(draftPrefix+'/')&&name.endsWith('/'))
    add('draft',name,name.slice(draftPrefix.length),'草稿與匯入素材')
  }
 }catch{notes.push('瀏覽器無法列出其他路徑的草稿。')}
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   if(!key?.startsWith(colorPrefix+'/'))continue;
   const page=key.slice(colorPrefix.length);
   add('color',key,page.slice(0,page.lastIndexOf('/')+1),'記住的配色 · '+prettyPath(page.split('/').pop()||'首頁'))
  }
 }catch{notes.push('無法讀取本機配色。')}
 if(location.protocol!=='file:'){
  try{
   const names=await caches.keys();
   for(const key of names){
    if(!key.startsWith(cacheGroup+'/'))continue;
    const match=key.slice(cacheGroup.length).match(/^(\/.*\/|\/)-(\d+\.\d+\.\d+)$/);
    if(!match)continue;
    const [,path,version]=match;
    add('cache',key,path,'離線快取 · v'+version)
   }
  }catch{notes.push('無法列出離線快取。')}
 }
 items.sort((a,b)=>Number(b.current)-Number(a.current)||a.path.localeCompare(b.path));
 return {items,notes}
}
async function cleanupPanel(){
 show('清除快取與內容','<div id="storageList">正在檢查本機資料…</div>','storage');
 const area=$('#storageList');
 const {items,notes}=await studioInventory();if(!area.isConnected)return;
 const others=items.some(v=>!v.current);
 area.innerHTML='<p class="hint">只列出這個瀏覽器在相同來源可讀取的對話工坊資料。請先關閉其他工坊分頁，重要內容請先另存 JSON。</p>'+
 '<div class="line">'+(others?'<button id="otherPaths">只選其他路徑</button>':'')+'<button id="allPaths">全選</button><button id="noPaths">取消選取</button></div>'+
 '<div class="storeCards">'+items.map((v,i)=>
  (items[i-1]?.path===v.path?'':(i?'</section>':'')+'<section><strong>'+(v.current?'目前使用中':'其他路徑')+'</strong><code>'+e(prettyPath(v.path))+'</code>')+
  '<label><input type="checkbox" value="'+i+'">'+e(v.label)+'</label>').join('')+'</section></div>'+
 '<p class="hint">草稿含角色、訊息、列表、圖片與匯入字體。記住的配色是新專案預設值，已存入專案的配色仍保留。清除離線快取後，須再連網開啟才能恢復離線使用。</p>'+
 notes.map(n=>'<p class="hint">'+n+'</p>').join('')+
 '<div class="row">'+btn('project',null,'返回')+'<button class="danger" id="reviewClear" disabled>清除所選</button></div>';
 const boxes=[...area.querySelectorAll('input')],review=$('#reviewClear');
 const selected=()=>boxes.filter(b=>b.checked).map(b=>items[b.value]);
 function sync(){const n=selected().length;review.disabled=!n;review.textContent=n?'清除所選（'+n+'）':'清除所選'}
 function set(mode){boxes.forEach(b=>b.checked=mode==='all'||mode==='other'&&!items[b.value].current);sync()}
 area.onchange=sync;
 if(others)$('#otherPaths').onclick=()=>set('other');
 $('#allPaths').onclick=()=>set('all');$('#noPaths').onclick=()=>set('none');
 review.onclick=()=>{
  const choice=selected();if(!choice.length)return;
  show('確定要清除嗎？','<p>以下資料將永久清除，無法復原。</p>'+
  '<div class="storeCards">'+choice.map(v=>'<section><strong>'+ (v.current?'目前使用中 · ':'')+e(v.label)+'</strong><code>'+e(prettyPath(v.path))+'</code></section>').join('')+'</div>'+
  (choice.some(v=>v.kind==='draft'&&v.current)?'<p>目前的編輯內容及復原紀錄也會清空，畫面會回到空白聊天室。</p>':'')+
  '<div class="row">'+btn('storage',null,'返回')+'<button class="danger" id="doClear">確定清除</button></div>','confirmStorage');
  $('#doClear').onclick=()=>runCleanup(choice)
 }
}
function clearCurrent(){
 return new Promise((resolve,reject)=>{
  if(!db)throw Error('草稿尚未開啟，請稍後再試');
  const tx=db.transaction('project','readwrite');
  tx.onabort=()=>reject(Error('無法清除草稿'));
  tx.oncomplete=resolve;
  tx.objectStore('project').clear()
 })
}
function deleteOther(key){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.deleteDatabase(key);
  req.onsuccess=resolve;
  req.onblocked=()=>reject(Error('已排隊，關閉該路徑的其他分頁後會繼續清除'));
  req.onerror=()=>reject(Error('無法清除，請關閉其他分頁再試'))
 })
}
async function removeOffline(item){
 const scope=studioRoot.origin+item.path;
 if(navigator.serviceWorker){
  const regs=await navigator.serviceWorker.getRegistrations();
  for(const reg of regs){
   if(reg.scope!==scope)continue;
   const workers=[reg.active,reg.waiting,reg.installing].filter(Boolean);
   if(!workers.length||!workers.every(w=>w.scriptURL===scope+'sw.js'))continue;
   const siblings=(await caches.keys()).filter(k=>k.startsWith('chatstudio-'+scope+'-')&&/^\d+\.\d+\.\d+$/.test(k.slice(('chatstudio-'+scope+'-').length)));
   if(siblings.length===1&&siblings[0]===item.key)await reg.unregister()
  }
 }
 await caches.delete(item.key);
 if((await caches.keys()).includes(item.key))throw Error('離線快取仍在使用，請關閉其他分頁再試')
}
function forgetScreen(){
 latestSave=0;clearTimeout(saveTimer);back=[];ahead=[];member=null;roomReturn=null;
 auto=false;zoom=0;tab='room';cache.clear();measured.clear();releasePreview();
 for(const k of ['undo','redo'])$('[data-do='+k+']').disabled=true;
 p=sample(true);resetUI();device('studio');$('#saved').textContent='已清空，編輯後自動儲存'
}
async function runCleanup(choice){
 if(cleanupBusy)return;
 cleanupBusy=true;
 show('清理中','<p>正在清除所選資料…</p>','cleaning');
 modal.querySelector('button').disabled=true;
 const errors=[];
 const current=choice.find(v=>v.current&&v.kind==='draft');
 if(current)clearTimeout(saveTimer);
 try{
  for(const v of [...choice.filter(v=>v!==current),...(current?[current]:[])]){
   try{
    if(v===current){await clearCurrent();forgetScreen()}
    else if(v.kind==='draft')await deleteOther(v.key);
    else if(v.kind==='color')localStorage.removeItem(v.key);
    else await removeOffline(v)
   }catch(err){
    if(v===current&&latestSave)save();
    errors.push(e(prettyPath(v.path)+' · '+v.label+' — '+err.message))
   }
  }
 }finally{cleanupBusy=false}
 show('清理結果','<p>已完成 '+(choice.length-errors.length)+' / '+choice.length+' 項。下載到裝置的檔案不受影響。</p>'+
 errors.map(t=>'<p class="hint" style="overflow-wrap:anywhere">'+t+'</p>').join('')+
 '<div class="row">'+btn('storage',null,'重新檢查')+btn('close','check','完成','primary')+'</div>','storageResult')
}
