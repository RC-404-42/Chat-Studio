'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const e=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const kinds={text:'文字',photo:'照片',sticker:'貼圖',call:'通話',pay:'轉帳',loc:'定位',file:'檔案',voice:'錄音',gift:'送禮',date:'系統'};
function sample(empty=false){
 let people=['小橘','阿灰','媽咪','老爸'].map((name,i)=>({key:'a'+i,name,id:['orange','ash','mom','papa'][i],pic:avatars[i]}));
 if(empty)people=people.slice(0,2).map((a,i)=>({...a,name:'角色'+(i+1),id:'user'+(i+1)}));
 let msg=[['date',0,'今天　12月14日','20:15'],['text',2,'我在飲料店，有人要喝嗎？','20:16'],['text',0,'我要大杯奶茶！不要珍珠 🧋','20:16'],['sticker',0,'','20:16'],['text',1,'姊，妳昨天才說要戒糖。','20:17'],['text',0,'我今天喝無糖的啊 😌','20:17'],['text',3,'一樣四杯，我去接妳。','20:18']].map(([type,n,body,time])=>({key:uid(),type,from:'a'+n,body,time,read:true,n:3,media:type==='sticker'?stickers[0]:''}));
 return {...extraDefaults(people,empty),version:1,name:empty?'未命名群組':'家庭聊天室',mode:empty?'private':'group',privateName:'',people,me:'a0',peer:'a1',msg:empty?[]:msg,theme:1,wall:'forest',bg:'',opacity:88,size:16,round:16,sticker:136,header:true,statusBar:true,footer:true,now:'20:20',battery:86,ampm:false,merge:true,names:true,ids:false,count:true,avatars:true,times:true,reads:true}
}
let p=sample(),draft,editing='',tab='room',zoom=0,currentZoom=1,back=[],ahead=[],timer,db,saveTimer,member,selected,dialogType='',auto=false,latestSave=0;
const toast=t=>{let el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),3000)};
const clone=o=>JSON.parse(JSON.stringify(o));
const snapshot=()=>({...p,rooms:p.rooms.map(a=>({...a})),people:p.people.map(a=>({...a})),msg:p.msg.map(a=>({...a}))});
function blank(type='text',from=p.me,time=messages().at(-1)?.time||p.now){
 if(p.inbox)return {title:'',body:'',n:0,pin:false,muted:false,media:'',time};
 return {type,from,time,read:true,n:readLimit(),body:({voice:'00:12',date:'今天',call:'03:24',file:'150.52 KB'})[type]||'',media:'',title:'',detail:'',status:type==='call'?'已接聽':'已轉帳',video:false,currency:'NT$',amount:''}
}
function startDB(){
 try{let q=indexedDB.open(draftName,1);
 q.onupgradeneeded=()=>q.result.createObjectStore('project');
 q.onerror=noSave;q.onsuccess=()=>{
  db=q.result;
  db.onversionchange=()=>{clearTimeout(saveTimer);db.close();db=null;latestSave=0;noSave()};
  if(latestSave){save();return}
  loadDraft().then(saved=>{
   if(latestSave||cleanupBusy)return;
   if(saved){p=saved;resetUI()}
   $('#saved').innerHTML=ic('check',15)+(saved?'已載入草稿':'本機自動儲存')
  }).catch(noSave)
 }
 }catch{noSave()}
}
function noSave(){$('#saved').textContent='請另存專案';toast('瀏覽器無法儲存草稿，請用「專案」另存 JSON。')}
function save(){
 latestSave++;let seq=latestSave;
 $('#saved').textContent='儲存中…';clearTimeout(saveTimer);
 saveTimer=setTimeout(()=>persist(seq),200);
 $('[data-do=undo]').disabled=!back.length;$('[data-do=redo]').disabled=!ahead.length
}
// Store the font separately. An atomic read/write transaction also handles
// another open tab replacing the draft since this tab's last edit.
const fontIds=new WeakMap();
function loadDraft(){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('project'),store=tx.objectStore('project');
  const meta=store.get('current'),font=store.get('font');
  tx.onabort=()=>reject(tx.error);
  tx.oncomplete=()=>{
   try{
    const value=meta.result;
    if(value?.fontKey){
     if(!font.result)throw Error('缺少字體');
     value.fontData=font.result;fontIds.set(value.fontData,value.fontKey)
    }
    resolve(value?validate(value):null)
   }catch(e){reject(e)}
  }
 })
}
function writeDraft(project){
 return new Promise((resolve,reject)=>{
  const {fontData,...meta}=project;
  if(fontData&&!fontIds.has(fontData))fontIds.set(fontData,uid());
  const key=fontData?fontIds.get(fontData):'';
  const tx=db.transaction('project','readwrite'),store=tx.objectStore('project'),previous=store.get('current');
  previous.onsuccess=()=>{
   if((previous.result?.fontKey||'')!==key){
    if(fontData)store.put(fontData,'font');else store.delete('font')
   }
   store.put({...meta,fontData:'',fontKey:key},'current')
  };
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)
 })
}
async function persist(seq){
 if(!db){noSave();return}
 try{
  await writeDraft(snapshot());
  if(seq===latestSave)$('#saved').innerHTML=ic('check',15)+'已自動儲存'
 }catch{if(seq===latestSave)noSave()}
}
document.addEventListener('visibilitychange',()=>{if(!cleanupBusy&&document.hidden&&db&&latestSave){clearTimeout(saveTimer);persist(latestSave)}});
let lastField='',lastEditTime=0;
function record(k=''){
 if(!k||k!==lastField||Date.now()-lastEditTime>900){back.push(snapshot());if(back.length>40)back.shift()}
 ahead=[];lastField=k;lastEditTime=Date.now()
}
function resetUI(){if(!p.fontData)mountFont('',null);prepareTypography();pendingDraft=null;editing='';draft=blank();$('#scroll').scrollTop=0;refresh()}
function historyStep(forward){
 const source=forward?ahead:back;if(!source.length)return;
 (forward?back:ahead).push(snapshot());p=source.pop();rememberColors();lastField='';save();resetUI()
}
function refresh(){if(!p.inbox&&!persons().some(a=>a.key===draft.from))draft.from=p.me;if(editing&&!messages().some(m=>m.key===editing)){editing='';draft=blank()}settings();composer();paint()}
function changed(){save();refresh()}
function btn(act,icon,name='',cls='',title='',disabled=false){return `<button type="button" data-do="${e(act)}" class="${cls}" title="${e(title||name)}" aria-label="${e(title||name)}" ${disabled?'disabled':''}>${icon?ic(icon):''}${name}</button>`}
function field(title,k,v,placeholder='',scope='d',type='text',extra=''){
 if(type==='time')return timeField(title,k,v,scope);
 return `<label class="field"><span>${title}</span><input data-${scope}="${k}" type="${type}" value="${e(v)}" placeholder="${e(placeholder)}" ${extra}></label>`
}
function area(title,k,v,ph){return `<label class="field"><span>${title}</span><textarea maxlength="8000" data-d="${k}" placeholder="${e(ph)}">${e(v)}</textarea></label>`}
function select(title,k,value,options,scope='d'){
 return `<label class="field"><span>${title}</span><select data-${scope}="${k}">${options.map(o=>{let [v,n]=Array.isArray(o)?o:[o,o];return `<option value="${e(v)}" ${v==value?'selected':''}>${e(n)}</option>`}).join('')}</select></label>`
}
const check=(title,k,v=p[k],scope='p')=>`<label class="check">${title}<input type="checkbox" data-${scope}="${k}" ${v?'checked':''}></label>`;
const range=(t,k,min,max,unit='')=>`<label class="field"><span>${t}<small id="v${k}">${p[k]}${unit}</small></span><input type="range" min="${min}" max="${max}" data-p="${k}" data-unit="${unit}" value="${p[k]}"></label>`;
const mediaPanel=(key,value,placeholder)=>`<div class="media">${value?`<img src="${e(value)}" alt="所選圖片">`:`<p class="hint" style="margin-bottom:10px">${placeholder}</p>`}<div class="row">${btn('local:'+key,'upload','本機')}${btn('url:'+key,'link','網址')}${value?btn('clear:'+key,'close','','short bare','移除圖片'):''}</div></div>`;
function settings(){
 $('#tabs').innerHTML=btn('tab:room','chat','聊天室',tab==='room'?'active':'')+btn('tab:look','palette','外觀',tab==='look'?'active':'')+btn('tab:status','phone','狀態列',tab==='status'?'active':'');
 let group=p.mode==='group',opts=p.people.map(a=>[a.key,a.name]);
 if(tab==='status'){$('#settings').innerHTML=statusControls()+'<div class="block">'+check('聊天室標題列','header')+check('底部功能列','footer')+check('訊息使用上午／下午','ampm')+'</div>';return}
 if(tab==='room')$('#settings').innerHTML=`
 <div class="block">
 <div><div class="label">聊天類型</div><div class="seg">${btn('mode:private','user','私人',!p.inbox&&!group?'active':'')}${btn('mode:group','users','群組',group&&!p.inbox?'active':'')}${btn('mode:inbox','rows','列表',p.inbox?'active':'','聊天室列表')}</div></div>
 ${p.inbox?'':group?field('群組名稱','name',p.name,'輸入群組名稱','p','text','maxlength="100"'):select('聊天對象','peer',p.peer,opts.filter(a=>a[0]!==p.me),'p')+field('私聊標題','privateName',p.privateName,'預設使用對方暱稱','p')}
 ${group&&!p.inbox?field('群組總人數','groupTotal',p.groupTotal||'','自動（'+p.people.length+' 人）','p','number','min="'+p.people.length+'" max="99999" step="1"')+'<p class="hint groupNote">留空依角色數計算，未發言的成員也可計入總數。</p>':''}
 </div>
 ${p.inbox?inboxConfig():`<div class="block">
 <div class="between"><h3 class="line">${group?'發言角色':'角色名單'} <span class="badge">${p.people.length}</span></h3>${btn('peopleManager','rows','全部角色','bare')}</div>
 <div id="list">${p.people.map(a=>`<button class="person" data-do="member:${a.key}"><img class="av" alt="" src="${e(a.pic)}"><div class="info truncate"><div class="line"><span class="truncate">${e(a.name)}</span>${p.me===a.key?'<span class="badge me">我</span>':''}</div>${a.id?'<small>@'+e(a.id)+'</small>':''}</div>${ic('pen',16)}</button>`).join('')}</div>
 ${btn('member:new','plus','新增角色','add')}
 ${select('我的視角','me',p.me,opts,'p')}
 ${!group?'<p class="hint">私人模式只顯示兩人的發言，切回群組可找回其他人的訊息。</p>':''}
 </div>
 <div class="block"><h3>顯示設定</h3>
 ${group?check('顯示群組人數','count')+check('顯示發話暱稱','names')+check('暱稱旁顯示 ID','ids'):''}
 ${check('顯示對方頭像','avatars')+check('顯示訊息時間','times')+check('顯示已讀','reads')+check('合併同分鐘的連續發言','merge')}
 </div>`}`;
 else $('#settings').innerHTML=`${colorControls()}
 <div class="block">${select('聊天背景','wall',p.wall,[['forest','星夜山林'],['sky','塗鴉圖案'],['none','純色'],['custom','自訂圖片']],'p')}
 ${p.wall==='none'?solidControls():''}${p.wall==='custom'?mediaPanel('bg',p.bg,'選一張聊天背景'):''}${p.wall!=='none'?range('背景圖不透明度','opacity',0,100,'%'):''}</div>
 <div class="block"><h3>訊息樣式</h3>${fontControls()}${range('文字大小','size',12,23,' px')+range('字距','tracking',-1,6,' px')+range('訊息間距','gap',2,36,' px')+range('氣泡圓角','round',0,23,' px')+range('貼圖尺寸','sticker',70,220,' px')}</div>
 <div class="block">${btn('tab:status','phone','編輯手機狀態列','full')}</div>`;
 if(tab==='look')checkHarbor()
}
function fields(){
 let d=draft;
 switch(d.type){
 case 'voice':return field('錄音時長（分:秒）','body',d.body,'00:12','d','text','maxlength=6')+'<p class="hint">顯示播放鍵、波形與時長，不需錄製音訊。</p>';
 case 'gift':return field('禮物標題','title',d.title,'送你一份禮物','d','text','maxlength=120')+mediaPanel('media',d.media,'選填禮物圖片，留空顯示禮盒');
 case 'text':return area('訊息內容','body',d.body,'輸入訊息…');
 case 'date':return field('日期或系統通知','body',d.body,'例如：星期六 12月19日');
 case 'photo':return mediaPanel('media',d.media,'加入照片，保留比例並加上圓角');
 case 'sticker':return '<div class="grid picker">'+stickers.map((s,i)=>`<button data-do="sticker:${i}" class="${d.media===s?'active':''}" aria-label="貓咪貼圖 ${i+1}"><img src="${s}" alt=""></button>`).join('')+'</div>'+mediaPanel('media',d.media,'推薦使用透明 PNG 或 WebP');
 case 'call':return check('視訊通話','video',d.video,'d')+select('通話狀態','status',d.status,['已接聽','未接來電','無人接聽','已取消','已拒絕'])+(d.status==='已接聽'?field('通話時間','body',d.body,'00:30'):'');
 case 'pay':return '<div class="row">'+field('幣別','currency',d.currency,'NT$')+field('轉帳金額','amount',d.amount,'1,200')+'</div>'+field('備註','title',d.title,'轉帳')+select('狀態','status',d.status,['已轉帳','待收款','已收款','已退回']);
 case 'file':return field('檔案名稱','title',d.title,'商業履歷.pages')+field('檔案大小','body',d.body,'150.52 KB')+field('補充資訊（選填）','detail',d.detail,'下載期限：12/21 晚上10:19');
 case 'loc':return field('地點名稱','title',d.title,'位置資訊')+field('地址','body',d.body,'輸入地址或相約地點')+mediaPanel('media',d.media,'選填地圖截圖，留空時顯示示意圖')
 }
}
function composer(){
 let d=draft,all=messages(),idx=all.findIndex(m=>m.key===editing);
 document.body.classList.toggle('editing',!!editing);
 $('#compose').classList.toggle('floating',!!editing);
 $('#compose').innerHTML=`<div class="head"><h2>${ic('edit',20)}${(editing?'編輯':'新增')+(p.inbox?'聊天室':'訊息')}</h2>${editing?btn('cancel','close','取消','bare'):btn('manage','rows',p.inbox?'列表管理':'全部訊息','bare')}</div>
 <div class="form">${editing?`<div class="row">${btn('move:up','up','上移','','',idx<=0)+btn('move:down','down','下移','','',idx===messages().length-1)+btn('duplicate','copy','','','複製訊息')+btn('delete','trash','','danger','刪除訊息')}</div>`:''}
 ${!p.inbox&&idx>=0&&all[idx].type!=='date'?btn('replyNow','undo','回覆這則訊息','full'):''}
 ${p.inbox?roomFields(d):`${d.type==='date'?'':`<div><div class="label">發話角色</div><div class="grid senders">${persons().map(a=>`<button data-do="sender:${a.key}" class="${a.key===d.from?'active':''}" title="${e(a.name+(a.id?' @'+a.id:''))}"><span class="avwrap"><img class="av" src="${e(a.pic)}" alt="">${a.key===d.from?'<b>'+ic('check',12)+'</b>':''}</span><span class="truncate">${e(a.name)}</span></button>`).join('')}</div></div>`}
 <div class="typeGroup"><div class="label">訊息類型</div><div class="grid types">${Object.entries(kinds).map(([k,n])=>btn('type:'+k,k,n,d.type===k?'active':'')).join('')}</div></div>
 ${d.type==='text'?replyControls(d):''}
 <div class="form" id="fields">${fields()}</div>
 ${d.type==='date'?'':`<div class="row timing">${field('傳送時間','time',d.time,'','d','time')}${p.mode==='group'&&d.read?field('已讀人數','n',Math.min(readLimit(),d.n),'','d','number','min="1" max="'+readLimit()+'"'):''}</div>
 <div class="switchLine">${check('已讀','read',d.read,'d')}${!editing?check('下則 +1 分鐘','auto',auto,'x'):''}</div>`}
 `}${btn('send',editing?'check':'send',editing?'儲存修改':p.inbox?'加入列表':'加入對話','primary full')}
 <p class="hint">Ctrl / ⌘ + Enter　${editing?'儲存修改':p.inbox?'加入列表':'加入對話'}</p></div>`
}
function device(page){
 if(page==='compose'&&editing)page='studio';
 for(let id of ['setup','studio','compose'])$('#'+id).classList.toggle('visible',id===page);
 $('#mobile').innerHTML=[['setup','sliders','設定'],['studio','eye','預覽'],['compose','edit','訊息']].map(([id,i,t])=>btn('device:'+id,i,t,page===id?'active':'')).join('');
 if(page==='studio'&&(!$('#desk').offsetWidth||!$('#phone').offsetWidth))paint();else if(page==='studio'&&matchMedia('(max-width:1000px)').matches)paint()
}
function canvas(el,w,h,scale=2){
 el.width=Math.ceil(w*scale);el.height=Math.ceil(h*scale);
 ctx=el.getContext('2d');ctx.scale(scale,scale);ctx.imageSmoothingQuality='high'
}
function paint(){
 if(frame){cancelAnimationFrame(frame);frame=0}
 const desk=$('#desk'),scroll=$('#scroll'),phone=$('#phone');
 if(!desk.clientWidth)return;
 const old=scroll.scrollTop,ratio=old/currentZoom;
 ctx=$('#bar').getContext('2d');layout();
 let fit=Math.min(1.15,(desk.clientWidth-28)/W,(desk.clientHeight-16)/Math.min(H,750));
 currentZoom=zoom||Math.max(.55,fit);
 let z=currentZoom;
 phone.style.width=W*z+'px';phone.style.height=Math.min(H*z,Math.max(360,desk.clientHeight-16))+'px';
 $('#zoompct').textContent=Math.round(z*100)+'%';
 $('#bar').style.display=barH?'block':'none';$('#foot').style.display=footH?'block':'none';canvas($('#bar'),W,barH);headerDraw();canvas($('#foot'),W,footH);footerDraw();
 $('#sheet').style.height=bodyH*z+'px';
 scroll.scrollTop=ratio*z;paintWindow();
 let r=rows.find(r=>r.m.key===editing),mark=$('#mark');
 mark.style.display=r?'block':'none';if(r)Object.assign(mark.style,{top:(r.y-3)*z+'px',left:(r.x-3)*z+'px',width:(r.w+6)*z+'px',height:(r.h+6)*z+'px'});
 $('#tip').innerHTML=ic('mouse',16)+' 點訊息編輯，點空白處回到新增訊息';
 if(cache.size>100){let active=new Set([...p.people.map(a=>a.pic),...p.msg.map(m=>m.media),...p.rooms.map(m=>m.media),p.bg]);for(let k of cache.keys())if(!active.has(k))cache.delete(k)}
}
function reveal(key){
 device('studio');let r=rows.find(r=>r.m.key===key),s=$('#scroll');
 if(r)s.scrollTop=(r.y+r.h/2)*currentZoom-s.clientHeight/2;else s.scrollTop=s.scrollHeight
}
let pendingDraft=null;
function leaveEdit(){
 if(!editing)return;
 editing='';draft=pendingDraft||blank();pendingDraft=null;
 if(!p.inbox&&!persons().some(a=>a.key===draft.from))draft.from=p.me;
 composer();paint();$('#compose').scrollTop=0
}
$('#desk').onclick=ev=>{
 if(ev.target.id!=='thread'){leaveEdit();return}
 ctx=ev.target.getContext('2d');const rect=ev.target.getBoundingClientRect(),x=(ev.clientX-rect.left)*W/rect.width,y=(ev.clientY-rect.top)*(viewEnd-viewStart)/rect.height+viewStart;
 const r=rows.find(row=>{
  if(y<row.y||y>row.y+row.h)return false;
  if(p.inbox)return true;
  let {x:lx,w,h,m,same,mine}=row;
  let corners=bubbleCorners(mine,same);
  if(m.type==='date'){font(12,500);w=Math.min(345,ctx.measureText(m.body).width+27);lx=(W-w)/2;corners=13}
  if(m.type==='sticker')corners=0;
  let path=new Path2D();path.roundRect(lx,row.y,w,h,corners);
  if(!ctx.isPointInPath(path,x*2,y*2))return false;
  if(m.type==='sticker'&&row.img){
   const t=document.createElement('canvas');t.width=t.height=1;let c=t.getContext('2d');
   c.drawImage(row.img,lx-x,row.y-y,w,h);return c.getImageData(0,0,1,1).data[3]>8
  }
  return true
 });
 if(!r){leaveEdit();return}
 openItem(r.m.key);if(!matchMedia('(max-width:1000px)').matches)paint()
};
function nextTime(t){let [h,m]=t.split(':').map(Number);let v=(60*h+m+1)%1440;return [Math.floor(v/60),v%60].map(n=>String(n).padStart(2,'0')).join(':')}
function send(){
 if(p.inbox)return commitRoom();
 let d={...draft},kind=d.type;
 if(kind==='voice'){
 if(!/^\d{1,3}:[0-5]\d$/.test(d.body))return toast('請輸入錄音時長，例如 00:12');
 d.body=d.body.padStart(5,'0')
 }
 if(!d.time||!validTime(d.time))return toast('請設定傳送時間');
 if((kind==='photo'||kind==='sticker')&&!d.media)return toast('請先選擇圖片');
 if((['text','file','date','loc'].includes(kind)||kind==='call'&&d.status==='已接聽')&&!d.body.trim()||kind==='file'&&!d.title.trim()||kind==='pay'&&!d.amount.trim())return toast('請填寫這則訊息的內容');
 if((kind==='loc'&&d.body.length>300)||d.body.length>8000||d.body.split('\n').length>500)return toast('這則訊息太長，請拆成幾則加入');
 d.n=Math.max(1,Math.min(readLimit(),Math.round(+d.n)||1));d.key=editing||uid();
 record();if(editing)p.msg[p.msg.findIndex(m=>m.key===editing)]=d;else p.msg.push(d);
 let was=editing;editing='';draft=blank('text',d.from,auto&&!was?nextTime(d.time):d.time);draft.read=d.read;draft.n=d.n;changed();reveal(d.key);
 if(!matchMedia('(max-width:1000px)').matches&&kind==='text')$('[data-d=body]').focus({preventScroll:true})
}
const modal=$('#modal');
function show(title,content,type=''){
 dialogType=type;modal.classList.toggle('manager',type==='manage');modal.innerHTML='<div class="between"><h2>'+title+'</h2>'+btn('close','close','','bare','關閉')+'</div><div class="form">'+content+'<p id="error" class="error"></p></div>';
 if(!modal.open)modal.showModal()
}
function error(t){if(modal.open)$('#error').textContent=t;else toast(t)}
// Avatar edits are rendered into a new bitmap, never back into the source file.
function cropAvatar(image){
 show('裁切頭像',`<div id="cropFrame"><canvas id="crop" width="640" height="640" aria-label="拖曳調整頭像位置"></canvas></div>
 <div class="between"><span class="hint">拖曳圖片調整位置，圓圈內為頭像顯示範圍。</span>${btn('centerCrop',null,'重置','bare')}</div>
 <label class="field"><span>縮放<output id="factor">100%</output></span><input id="scalePic" type="range" min="100" max="500" step="1" value="100"></label>
 <div class="row">${btn('close',null,'取消')+btn('applyCrop','check','套用裁切','primary')}</div><p class="hint">只儲存正方形副本，不會修改原始圖片檔。</p>`,'crop');
 modal.scrollTop=0;
 const el=$('#crop'),g=el.getContext('2d'),slider=$('#scalePic'),size=el.width;
 const fit=size/Math.min(image.naturalWidth,image.naturalHeight);
 let dx=0,dy=0,factor=1,drag=null;
 function draw(){
  let w=image.naturalWidth*fit*factor,h=image.naturalHeight*fit*factor;
  let clamp=(x,b)=>Math.max(-b,Math.min(b,x));
  dx=clamp(dx,Math.max(0,(w-size)/2));dy=clamp(dy,Math.max(0,(h-size)/2));
  g.clearRect(0,0,size,size);g.imageSmoothingQuality='high';
  g.drawImage(image,(size-w)/2+dx,(size-h)/2+dy,w,h);
  $('#factor').textContent=slider.value+'%'
 }
 slider.oninput=()=>{const next=+slider.value/100;dx*=next/factor;dy*=next/factor;factor=next;draw()};
 el.onwheel=ev=>{ev.preventDefault();slider.value=+slider.value-Math.sign(ev.deltaY)*10;slider.oninput()};
 el.onpointerdown=ev=>{if(ev.button!==0||drag)return;el.setPointerCapture(ev.pointerId);drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY}};
 el.onpointermove=ev=>{if(drag?.id!==ev.pointerId)return;let k=size/el.getBoundingClientRect().width;dx+=(ev.clientX-drag.x)*k;dy+=(ev.clientY-drag.y)*k;drag.x=ev.clientX;drag.y=ev.clientY;draw()};
 el.onlostpointercapture=()=>drag=null;
 $('[data-do=centerCrop]').onclick=()=>{dx=dy=0;slider.value=100;slider.oninput()};
 $('[data-do=applyCrop]').onclick=()=>{delete member.letters;member.pic=el.toDataURL('image/webp',.96);memberDialog()};
 draw()
}
modal.addEventListener('cancel',ev=>{
 if(cleanupBusy){ev.preventDefault();return}
 if(dialogType==='crop'||dialogType==='url:pic'){ev.preventDefault();memberDialog()}
});

let memberReturn=false;
function finishMember(){
 if(memberReturn){memberReturn=false;manage(true,true)}else modal.close()
}
function memberDialog(){
 let a=member,add=!person(a.key);
 show(add?'新增角色':'編輯角色',`<div class="line"><img class="av" style="width:64px;height:64px" alt="" src="${e(a.pic)}">${btn('local:pic','upload','本機')+btn('url:pic','link','網址')}</div>
 ${avatarControls(a)}
 <div class="grid picker">${avatars.map((v,i)=>`<button data-do="avatar:${i}" class="${!a.letters&&a.pic===v?'active':''}" aria-label="頭像 ${i+1}"><img src="${v}" class="av" alt="" style="height:41px"></button>`).join('')}</div>
 ${field('暱稱','name',a.name,'例如：小橘','a','text','maxlength="60"')+field('帳號 ID（選填）','id',a.id,'例如：orange','a','text','maxlength="60"')}
 <div class="row">${!add?btn('remove','trash','移除','danger','至少保留兩個角色',p.people.length<=2):''}${btn('saveMember','check',add?'加入角色':'儲存','primary')}</div>`,'member')
 previewLetters()
}
function projectDialog(){
 show('專案管理',`<div class="menu">${btn('new','plus','建立空白聊天室')+btn('clearChat','trash','清空目前對話，保留角色')+btn('sample','chat','重置為預設範例')+btn('saveJSON','save','另存專案（JSON）')+btn('openJSON','folder','開啟專案（JSON）')+btn('storage','trash','清除快取與內容','danger')}</div>
 <p class="hint">自動儲存只保留此瀏覽器最近一份草稿。要切換故事或裝置，請先另存專案。檔案會包含所有角色、訊息和圖片。</p>
 <p class="hint">對話工坊 1.4.2　·　<span id="offline">${location.protocol==='file:'?'本機檔案模式':'正在確認離線狀態'}</span></p>`,'project');
 if(location.protocol!=='file:')cachesReady().then(ok=>{if($('#offline'))$('#offline').textContent=ok?'可離線開啟':'尚未完成離線快取'})
}
function confirmBox(title,body,act){
 show(title,'<p class="hint">'+body+'</p><div class="row">'+btn('close',null,'取消')+btn(act,'check','確定','primary')+'</div>')
}
function saveMember(){
 let a={...member,id:member.id.trim().replace(/^@+/,'').trim(),name:member.name.trim()};
 if(a.letters)a.pic=letterImage(a);
 if(!a.name||!a.pic)return error('請填寫暱稱並選擇頭像');
 if(a.id&&p.people.some(o=>o.key!==a.key&&o.id.toLowerCase()===a.id.toLowerCase()))return error('這個帳號 ID 已有人使用');
 record();let old=person(a.key);if(old){if(!a.letters)delete old.letters;Object.assign(old,a)}else{p.people.push(a);if(p.groupTotal)p.groupTotal=groupSize();if(p.mode==='private')p.peer=a.key;if(!editing&&!p.groupTotal)draft.n=readLimit()}
 changed();finishMember()
}
function deleteMember(){
 let k=member.key;if(p.people.length<=2)return;record();p.people=p.people.filter(a=>a.key!==k);p.msg=p.msg.filter(m=>m.from!==k||m.type==='date');
 if(k===p.me)p.me=p.people.find(a=>a.key!==p.peer).key;
 if(k===p.peer)p.peer=p.people.find(a=>a.key!==p.me).key;
 for(let m of p.msg){if(m.type==='date')m.from=p.me;m.n=Math.min(m.n,readLimit())}
 draft.n=Math.min(draft.n,readLimit());if(memberReturn)manager.chosen.delete(k);changed();finishMember()
}
function assignPic(key,url){
 if(key==='pic'){cropAvatar(url)}
 else if(key==='bg'){record();p.bg=url;p.wall=url?'custom':'none';changed()}
 else{draft.media=url;composer()}
}
function askURL(key){
 show('從網址匯入圖片',field('圖片直連網址','url','','https://…','url','url')+'<p class="hint">會向該網站讀取圖片，成功後內嵌到專案。若網站禁止跨站讀取，請先下載圖片，再用「本機」加入。</p>'+btn('fetch:'+key,'download','讀取圖片','primary full'),'url:'+key);
 $('[data-url]').focus()
}
async function toPicture(file,key){
 if(!file||file.size>24*1024*1024)throw Error('請選擇小於 24 MB 的圖片');
 if(file.type==='image/svg+xml')throw Error('請先把 SVG 轉為 PNG 或 WebP');
 let url=URL.createObjectURL(file);
 try{
 let im=new Image();im.src=url;await im.decode();
 if(key==='pic')return im;
 let mx=key==='bg'?2400:1800;
 let f=Math.min(1,mx/Math.max(im.naturalWidth,im.naturalHeight));
 let c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*f));c.height=Math.max(1,Math.round(im.naturalHeight*f));
 let g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);
 let result=c.toDataURL('image/webp',.94);
 if(!result.startsWith('data:image/'))throw Error();return result
 }catch{throw Error('圖片無法解碼，請改用 PNG、JPG 或 WebP。')}finally{URL.revokeObjectURL(url)}
}
async function loadURL(key,button){
 let url=$('[data-url]').value.trim();if(!/^https?:\/\//i.test(url))return error('請輸入完整的 http 或 https 圖片網址');
 let ctrl=new AbortController(),id=setTimeout(()=>ctrl.abort(),18000);
 button.disabled=true;button.textContent='讀取中…';
 try{
 let res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,mode:'cors'});
 if(!res.ok)throw Error();
 let value=await toPicture(await res.blob(),key);
 if(!button.isConnected||!modal.open)return;
 if(key!=='pic')modal.close();assignPic(key,value)
 }catch{if(button.isConnected)error('無法讀取。請確認是圖片直連網址，或先下載圖片再從本機加入。')}
 finally{clearTimeout(id);button.disabled=false;button.textContent='讀取圖片'}
}
$('#file').onchange=async ev=>{
 let f=ev.target.files[0],key=selected;ev.target.value='';if(!f)return;
 const owner=member;try{let picture=await toPicture(f,key);if(key==='pic'&&(!modal.open||dialogType!=='member'||owner!==member))return;assignPic(key,picture)}catch(err){error(err.message)}
};
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const filename=()=>roomName().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,55)||'對話';
const validTime=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
function validate(o){
 const bad=()=>{throw Error('專案內容或格式不符，請選擇對話工坊匯出的 JSON。')};
 if(o?.version!==1||!Array.isArray(o.people)||o.people.length<2||!Array.isArray(o.msg))bad();
 if(o.theme===6&&!Object.hasOwn(o,'customColors'))o={...o,theme:10};
 let base=sample(true),out={};o={...extraDefaults(o.people,true),...o};
 for(let [k,v] of Object.entries(base)){if(k!=='fontData'&&typeof o[k]!==typeof v)bad();out[k]=o[k]}
 if(!faceScopes.some(([id])=>id===o.fontScope)||!emojiChoices.some(([id])=>id===o.emojiStyle))bad();
 if(typeof o.fontData==='string'&&o.fontData)out.fontData=o.fontData=unpackLegacyFont(o.fontData);
 out.customColors=o.customColors=extendColors(o.customColors);
 if(!validColors(o.customColors)||(o.solid&&!isColor(o.solid))||!validFontInfo(o))bad();
 if(!(Object.hasOwn(faces,o.face)||o.face==='local'&&o.fontData)||!['group','private'].includes(o.mode)||!validTime(o.now)||!['custom','none','sky','forest'].includes(o.wall))bad();
 for(let [k,min,max] of [['groupTotal',0,99999],['size',12,23],['gap',2,36],['tracking',-1,6],['theme',0,11],['battery',0,100],['opacity',0,100],['round',0,23],['sticker',70,220]])if(!Number.isInteger(o[k])||o[k]<min||o[k]>max)bad();
 const picture=v=>typeof v==='string'&&(!v||avatars.includes(v)||stickers.includes(v)||/^data:image\/(png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(v));
 let keys=new Set(),valid=k=>{if(typeof k!=='string'||!/^[a-z0-9]+$/i.test(k)||keys.has(k))bad();keys.add(k)};
 for(let a of o.people){valid(a.key);if(a.letters!=null&&!validLetters(a.letters))bad();if(!picture(a.pic)||!a.pic||typeof a.name!=='string'||typeof a.id!=='string')bad()}
 if(!Array.isArray(o.rooms)||![o.signal,o.signal2].every(n=>Number.isInteger(n)&&n>=0&&n<=4)||!['5G','4G','3G','LTE','2G','隱藏'].includes(o.network))bad();
 const members=new Set(keys);
 for(let r of o.rooms){
 valid(r.key);if(!picture(r.media)||typeof r.title!=='string'||typeof r.body!=='string'||typeof r.pin!=='boolean'||typeof r.muted!=='boolean'||!validTime(r.time)||!Number.isInteger(r.n)||r.n<0)bad()
 }
 if(o.me===o.peer||!members.has(o.me)||!members.has(o.peer)||!picture(o.bg))bad();
 for(let m of o.msg){
 valid(m.key);if(m.reply!=null&&typeof m.reply!=='string')bad();if(!Object.hasOwn(kinds,m.type)||!validTime(m.time)||!members.has(m.from)||!picture(m.media)||typeof m.body!=='string'||m.body.length>8000||!Number.isFinite(m.n))bad();
 for(let k of ['title','detail','currency','amount','status'])if(m[k]!=null&&typeof m[k]!=='string')bad()
 }
 return out
}
$('#json').onchange=async ev=>{
 let f=ev.target.files[0];ev.target.value='';if(!f)return;
 try{let o=await readProject(f);record();p=o;save();resetUI();toast('已開啟專案')}catch{toast('無法開啟專案，請選擇對話工坊匯出的 JSON。')}
};
let outputURL='',exportJob=0,outputBlob=null;
function releasePreview(){
 exportJob++;if(outputURL)URL.revokeObjectURL(outputURL);
 outputURL='';outputBlob=null
}
modal.addEventListener('close',()=>{if(!modal.open&&dialogType==='export')releasePreview()});
function exportDialog(){
 const n=messages().length;
 show('匯出對話圖片',select('PNG 畫質','scale',2,[[1,'原尺寸・390 px'],[2,'高畫質・780 px'],[3,'超高畫質・1170 px']],'export')+
 (n>1?'<div class="row">'+field('從第幾則','start',1,'','export','number','min="1" max="'+n+'"')+field('到第幾則','end',n,'','export','number','min="1" max="'+n+'"')+'</div>':'')+
 '<div id="output"><img alt="PNG 長圖預覽，可捲動查看"></div><p id="dimensions" class="hint"></p><div class="row exportActions">'+btn('png','download','下載 PNG')+btn('sharePNG','upload','分享','primary')+'</div>'+
 '<p class="hint">iPhone 可按「分享」→「儲存影像」存入照片。也可長按上方圖片儲存。</p>','export');
 dimensions()
}
async function dimensions(){
 releasePreview();let job=exportJob;
 const b=$('[data-do=png]'),share=$('[data-do=sharePNG]'),status=$('#dimensions'),img=$('#output img');
 share.disabled=b.disabled=true;status.textContent='正在繪製…';img.hidden=true;$('#error').textContent='';
 try{
 const all=messages(),a=+($('[data-export=start]')?.value??1),z=+($('[data-export=end]')?.value??all.length);
 if(all.length&&(!Number.isInteger(a)||!Number.isInteger(z)||a<1||a>z||z>all.length))throw Error('請輸入有效範圍（1～'+all.length+'）。');
 const part=all.slice(a-1,z);
 const srcs=[...new Set([...persons().map(a=>a.pic),...part.map(m=>m.media),p.wall==='custom'?p.bg:''].filter(Boolean))];
 await Promise.all(srcs.map(async src=>{if(!getImage(src))await cache.get(src).decode()}));
 await prepareTypography();
 await document.fonts.ready;
 if(job!==exportJob||!modal.open)return;
 const c=document.createElement('canvas');ctx=c.getContext('2d');layout(part);
 let want=+$('[data-export=scale]').value;
 let width=Math.floor(Math.min(W*want,30000/H*W,Math.sqrt(48000000*W/H)));
 if(width<300){layout();throw Error('這段對話過長，請縮小起訖範圍，分段匯出。')}
 canvas(c,W,H,width/W);ctx.save();ctx.translate(0,barH);bodyDraw();ctx.restore();headerDraw();ctx.translate(0,barH+bodyH);footerDraw();
 ctx=$('#bar').getContext('2d');layout();
 let png=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
 if(job!==exportJob||!modal.open)return;
 if(!png)throw Error('無法產生圖片，請改用較低畫質或分段匯出。');
 outputBlob=png;outputURL=URL.createObjectURL(png);img.src=outputURL;img.hidden=false;$('#output').scrollTop=0;
 status.textContent='共 '+part.length+' 則　'+c.width+' × '+c.height+' px'+(c.width<W*want?'（長圖已自動縮小）':'');
 share.disabled=b.disabled=false
 }catch(err){if(job===exportJob){status.textContent='';error(err.message)}}
}
async function sharePNG(button){
 const png=outputBlob,job=exportJob;
 if(!png||button.disabled)return;
 $('#error').textContent='';
 const fallback='目前無法分享圖片。請長按預覽圖儲存，或使用「下載 PNG」。';
 if(!navigator.share||typeof File==='undefined')return error(fallback);
 button.disabled=true;
 try{
  // Invoke the share sheet in the tap event, using the already rendered PNG.
  const data={files:[new File([png],filename()+'.png',{type:'image/png'})]};
  if(navigator.canShare&&!navigator.canShare(data))return error(fallback);
  await navigator.share(data)
 }catch(err){
  if(err.name!=='AbortError'&&job===exportJob&&modal.open)error(fallback)
 }finally{if(job===exportJob)button.disabled=false}
}
function exportPNG(){
 if(!outputBlob)return;
 download(outputBlob,filename()+'.png');modal.close();toast('已產生 PNG 圖片')
}
document.addEventListener('change',ev=>{
 let el=ev.target;
 if(el.dataset.p==='groupTotal')el.value=p.groupTotal||'';
 if(el.dataset.p==='battery')el.value=p.battery;
 if(el.dataset.d==='n')el.value=draft.n=p.inbox?Math.max(0,Math.min(99999,Math.round(draft.n)||0)):Math.min(readLimit(),Math.max(1,Math.round(draft.n)||1));
 if(el.hasAttribute('data-clock'))el.value=el.dataset.d?draft.time:p.now
});
document.addEventListener('input',ev=>{
 let el=ev.target,k,val=el.type==='checkbox'?el.checked:el.type==='range'||el.type==='number'?Number(el.value):el.value;
 if(el.hasAttribute('data-clock')){val=normalizeTime(val);if(!val)return}
 if((k=el.dataset.p)){
 if(k==='groupTotal'){
  record(k);p.groupTotal=el.value===''?0:Math.min(99999,Math.max(p.people.length,Math.round(val)));
  const n=$('[data-d=n]');if(n){n.max=readLimit();n.value=Math.min(draft.n,readLimit())}
  schedulePaint();save();return
 }
 if(k==='signal'||k==='signal2')val=Number(val);
 if(k==='battery')val=Math.min(100,Math.max(0,Math.round(val)));
 record(k);if(k==='me'&&val===p.peer)p.peer=p.me;p[k]=val;
 if(el.type==='range')$('#v'+k).textContent=val+el.dataset.unit;
 if(k==='face'||k==='emojiStyle'){measured.clear();prepareTypography()}
 if(['me','peer','wall','dual'].includes(k))refresh();else schedulePaint();save()
 }else if((k=el.dataset.d)){
 draft[k]=val;
 if(k==='read'||k==='status'&&draft.type==='call')composer()
 }else if((k=el.dataset.a)){member[k]=val;if(k==='name')previewLetters()}
 else if(el.dataset.x)auto=val;
 else if(el.dataset.export)dimensions()
});
document.addEventListener('click',ev=>{
 let b=ev.target.closest('[data-do]');if(!b||b.disabled)return;
 let [act,x]=b.dataset.do.split(':'),seq=sequence(),i=seq.findIndex(m=>m.key===editing);
 switch(act){
 case 'undo':case 'redo':historyStep(act==='redo');break;
 case 'close':if(dialogType==='url:pic'||dialogType==='crop')memberDialog();else if(dialogType==='member')finishMember();else modal.close();break;
 case 'device':device(x);break;
 case 'tab':tab=x;settings();$('#setup').scrollTop=0;break;
 case 'mode':if((p.inbox?'inbox':p.mode)!==x){record();let swap=p.inbox!==(x==='inbox');p.inbox=x==='inbox';if(!p.inbox)p.mode=x;save();if(swap)resetUI();else refresh()}break;
 case 'peopleManager':manage(true);break;
 case 'manage':manage();break;
 case 'newRoom':case 'capture':makeRoom(act==='capture');break;
 case 'roomPic':draft.media=person(x).pic;composer();break;
 case 'openItem':{
 const back=p.inbox&&modal.open&&dialogType==='manage';
 if(back)manager.scroll=$('#records').scrollTop;
 if(modal.open)modal.close();openItem(x);roomReturn=back?draft:null;reveal(x);break}
 case 'shift':shiftSelection(x==='up');break;
 case 'reverse':manager.reverse=!manager.reverse;b.textContent=manager.reverse?'倒序':'正序';listRecords();break;
 case 'dropRow':bulkRemove(new Set([x]));break;
 case 'copyRow':{if(managingPeople()){copyPerson(x);break}let j=seq.findIndex(m=>m.key===x);record();seq.splice(j+1,0,{...seq[j],key:uid()});updateList();break}
 case 'upRow':case 'downRow':{let j=manager.view.findIndex(m=>m.key===x);moveTo(x,manager.view[j+(act==='upRow'?-1:1)]?.key);break}
 case 'wipe':case 'removePicked':{
 let keys=act==='wipe'?new Set(messages().map(m=>m.key)):new Set(manager.chosen);
 if(managingPeople()){bulkRemove(keys);break}
 if(keys.size&&confirm('確定刪除 '+keys.size+' 個項目？可用復原找回。'))bulkRemove(keys);break}

 case 'fixInk':fixInk();break;
 case 'solid':record();p.solid=x==='default'?'':solids[+x];changed();break;
 case 'importFont':$('#fontFile').click();break;
 case 'removeFont':record();p.fontName=p.fontData='';if(p.face==='local')p.face='default';syncFont();changed();break;
 case 'theme':record();p.theme=+x;changed();break;
 case 'letters':member.letters=member.letters||letterDefaults();memberDialog();break;
 case 'letterBg':member.letters={...member.letters,bg:'#'+x};$('#letterBg').value='#'+x;previewLetters();break;
 case 'member':memberReturn=managingPeople();if(memberReturn)manager.scroll=$('#records').scrollTop;member=x==='new'?{name:'',id:'',key:uid(),pic:avatars[p.people.length%avatars.length]}:{...person(x)};memberDialog();break;
 case 'saveMember':saveMember();break;
 case 'remove':confirmBox('移除角色','也會移除「'+e(member.name)+'」的所有發言。','yesRemove');break;
 case 'yesRemove':deleteMember();break;
 case 'avatar':delete member.letters;member.pic=avatars[+x];memberDialog();break;
 case 'local':selected=x;$('#file').click();break;
 case 'url':askURL(x);break;
 case 'fetch':loadURL(x,b);break;
 case 'clear':assignPic(x,'');break;
 case 'replyNow':{
 const m=seq[i];if(!m)break;
 leaveEdit();
 if(draft.type!=='text')draft=blank('text',p.me,auto?nextTime(seq.at(-1).time):seq.at(-1).time);
 draft.reply=m.key;composer();device('compose');$('[data-d=body]').focus();break}
 case 'pickReply':chooseReply();break;
 case 'quote':modal.close();draft.reply=x;composer();$('[data-d=body]').focus();break;
 case 'unquote':delete draft.reply;composer();break;
 case 'sender':draft.from=x;composer();break;
 case 'type':if(x!==draft.type){let old=draft;draft={...blank(x,old.from,old.time),read:old.read,n:old.n};
 if(['photo','sticker'].includes(x)&&['photo','sticker'].includes(old.type))draft.media=old.media;
 composer()}break;
 case 'sticker':draft.media=stickers[+x];composer();break;
 case 'send':send();break;
 case 'cancel':{const back=roomReturn===draft;roomReturn=null;leaveEdit();device('studio');if(back)manage(false,true);break}
 case 'move':{
 let all=messages(),other=all[all.findIndex(m=>m.key===editing)+(x==='down'?1:-1)];
 if(!other||i<0)break;moveTo(editing,other.key);if(p.inbox)draft.pin=seq.find(m=>m.key===editing).pin;reveal(editing);break}
 case 'duplicate':if(i>=0){record();editing=uid();seq.splice(i+1,0,{...seq[i],key:editing});draft={...blank(),...seq[i+1]};changed();reveal(editing)}break;
 case 'delete':if(i>=0){record();seq.splice(i,1);editing='';draft=blank();changed();device('studio');toast('已刪除項目，可按復原')}break;
 case 'zoom':zoom=x==='fit'?0:Math.max(.45,Math.min(1.8,Math.round((currentZoom+(x==='in'?.1:-.1))*100)/100));paint();break;
 case 'storage':cleanupPanel();break;
 case 'project':projectDialog();break;
 case 'sample':confirmBox('重置為預設範例','目前的角色、對話和外觀會換回預設值。確認後仍可按復原找回原專案。','replace:sample');break;
 case 'new':case 'clearChat':confirmBox(b.textContent,x||'會變更目前的草稿，重要內容請先另存 JSON。','replace:'+act);break;
 case 'replace':
 record();if(x==='clearChat'){if(p.inbox)p.rooms=[];else{let list=new Set(messages());p.msg=p.msg.filter(m=>!list.has(m))}}
 else p=sample(x==='new');if(x==='sample'){auto=false;zoom=0;tab='room';$('#setup').scrollTop=0;$('#compose').scrollTop=0}modal.close();save();resetUI();device('studio');break;
 case 'saveJSON':saveProjectFile(b);break;
 case 'openJSON':modal.close();$('#json').click();break;
 case 'export':exportDialog();break;
 case 'png':exportPNG();break;
 case 'sharePNG':sharePNG(b);break;
 }
});
document.addEventListener('keydown',ev=>{
 if(modal.open){if(ev.key==='Enter'&&ev.target.tagName==='INPUT')modal.querySelector('button.primary')?.click();return}
 if(ev.isComposing||!(ev.ctrlKey||ev.metaKey))return;
 if(ev.key==='Enter'&&($('#compose').offsetWidth||editing)){ev.preventDefault();send()}
 if(ev.key.toLowerCase()==='z'&&!ev.target.matches('input,textarea')){ev.preventDefault();historyStep(ev.shiftKey)}
});
async function cachesReady(){try{return !!(await navigator.serviceWorker.getRegistration())?.active&&!!await caches.match(new URL('index.html',location.href))}catch{return false}}
if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('未能啟用離線快取，請使用 HTTPS 開啟。'));
for(let k of ['undo','redo']){let b=$('[data-do='+k+']');b.innerHTML=ic(k,19);b.disabled=true}
$('.project').innerHTML=ic('folder')+'<span>專案</span>'+ic('down',15);$('.project').title='專案管理';
$('header .primary').innerHTML=ic('download')+'<span>匯出 PNG</span>';$('header .primary').title='匯出 PNG';
$('.actions').insertAdjacentHTML('afterbegin',btn('sample',null,'重置範例','sampleReset','重置為預設範例'));
$('#tools').innerHTML=`<div class="line">${ic('eye',19)}即時預覽</div><div class="line zoom">${btn('zoom:out','minus','','bare','縮小')}<button id="zoompct" class="bare" data-do="zoom:fit" title="符合視窗"></button>${btn('zoom:in','plus','','bare','放大')}<i class="divider"></i>${btn('zoom:fit','fit','','bare','符合視窗')}</div>`;
installExtras();new ResizeObserver(schedulePaint).observe($('#desk'));
typographyEvents();prepareTypography();draft=blank();device('studio');refresh();startDB();
