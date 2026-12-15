'use strict';
Object.assign(shapes,{
 voice:'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
 gift:'M3 12h18v9H3zM2 7h20v5H2zM12 7v14M12 7C1 7 5-5 12 7c7-12 11 0 0 0Z',
 rows:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
 pin:'m9 3 10 10M7 7l-4 5 9 9 1-5 6-5-8-8-4 4ZM8 16l-6 6',
 wifi:'M2 8q10-9 20 0M5 12q7-6 14 0M9 16q3-3 6 0M12 20h.1',
 bluetooth:'m5 6 13 12-6 4V2l6 4L5 18',
 bolt:'M14 1 4 14h7l-1 9 10-14h-8z',
 silent:'M3 3l18 18M6 7Q4 9 4 15l-2 2h14M9 4q10-4 10 10M10 21h4',
 location:'M2 11 22 2 14 22l-3-9Z',
 grip:'M8 5h.3M15 5h.3M8 12h.3M15 12h.3M8 19h.3M15 19h.3'
});
function groupSize(){return Math.max(p.people.length,p.groupTotal)}
function readLimit(){return groupSize()-1}
const statusDefaults={groupTotal:0,signal:4,network:'5G',wifi:false,bluetooth:false,charging:false,percent:true,location:false,silent:false,dual:false,signal2:3,status12:false};
function extraDefaults(people,empty=false){
 const rooms=empty?[]:people.map((a,i)=>({key:uid(),title:a.name,body:['我今天喝無糖的啊 😌','[錄音] 00:12','晚餐想吃什麼？','[照片]'][i],media:a.pic,n:[3,0,8,1][i],pin:i===0,muted:i===1,time:['20:17','20:14','19:55','18:03'][i]}));
 return {...statusDefaults,fontScope:'all',emojiStyle:'auto',customColors:storedColors(),solid:'',fontData:'',fontName:'',face:"default",tracking:0,gap:13,inbox:false,listTitle:'聊天',rooms}
}
function statusControls(){
 const sig=[0,1,2,3,4].map(x=>[x,x+' 格']);
 return '<div class="block"><h3>手機狀態列</h3>'+check('顯示狀態列','statusBar')+
 '<div class="row">'+field('手機時間','now',p.now,'','p','time')+field('電量 %','battery',p.battery,'','p','number','min="0" max="100"')+'</div>'+
 '<div class="row">'+select('行動網路','network',p.network,['5G','4G','LTE','3G','2G','隱藏'],'p')+select('訊號強度','signal',p.signal,sig,'p')+'</div>'+
 check('雙 SIM 卡','dual')+(p.dual?select('第二張 SIM 卡','signal2',p.signal2,sig,'p'):'')+
 '<div class="statusGrid">'+[['wifi','Wi-Fi'],['bluetooth','藍牙'],['charging','充電中'],['percent','電量數字'],['location','定位'],['silent','靜音'],['status12','12 小時制']].map(([k,n])=>check(n,k)).join('')+'</div></div>'
}
function drawStatus(fg,bar){
 const hour=+p.now.slice(0,2);
 label(p.status12?(hour%12||12)+p.now.slice(2)+(hour<12?' AM':' PM'):p.now,22,17,14,fg,700,'left',104,'time');
 let x=339;
 box(x,10,29,14,4,fg+'62');box(x+30,14,2,6,1,fg+'b8');
 const fill=p.charging?'#64cf8b':p.battery<20?'#ff6868':fg;
 if(p.battery)box(x,10,29*p.battery/100,14,3,fill);
 if(p.percent){ctx.save();ctx.shadowColor=fg;ctx.shadowBlur=3;label(''+p.battery,x+14.5,17.5,11,bar,700,'center');ctx.restore()}
 for(const k of ['charging','bluetooth','wifi','silent','location'])if(p[k]){x-=19;glyph(k==='charging'?'bolt':k,x,9,16,k==='charging'?'#40c880':fg,2.5)}
 if(p.network!=='隱藏'){x-=26;label(p.network,x+11,17,11,fg,700,'center')}
 for(let bars of p.dual?[p.signal2,p.signal]:[p.signal]){
  x-=22;
  for(let j=0;j<4;j++)box(x+4.6*j,22-4-j*2.5,3.3,4+j*2.5,.9,j<bars?fg:fg+'45')
 }
}
// Cache measured runs, including the token's style across soft line wraps.
// Keep the simulated phone UI independent of the author's text settings.
const faces={
 default:['預設・聊天黑體',fontStack],
 system:['系統字體','system-ui, sans-serif'],
 serif:['明體・宋體','"Times New Roman","Songti TC","PMingLiU","Noto Serif CJK TC",serif'],
 kai:['楷體','"Kaiti TC","BiauKai","DFKai-SB","KaiTi",serif'],
 round:['粉圓體・Huninn','"ChatHuninn",ui-rounded,"Arial Rounded MT Bold","Yuanti TC","Hiragino Maru Gothic ProN",sans-serif'],
 mono:['等寬字體','"SFMono-Regular",Menlo,Consolas,"MingLiU",monospace']
};
function messageFont(size,weight){
 const emoji=', "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
 ctx.font=weight+' '+size+'px '+emojiStack()+messageFamily()+(p.face==='default'?'':emoji);
 if('letterSpacing' in ctx)ctx.letterSpacing=p.tracking+'px'
}
function manualSpacing(){return p.tracking!==0&&!('letterSpacing' in ctx)}
function textWidth(str){
 if(!manualSpacing())return ctx.measureText(str).width;
 return split(str).reduce((w,u)=>w+ctx.measureText(u).width+p.tracking,0)
}
function messageText(str,x,y,size,color,weight,max){
 ctx.save();messageFont(size,weight);ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign='left';
 if(max&&textWidth(str)>max){
  let units=split(str.slice(0,256)),lo=0,hi=units.length;
  while(lo<hi){let mid=Math.ceil((lo+hi)/2);if(textWidth(units.slice(0,mid).join('')+'…')<=max)lo=mid;else hi=mid-1}
  str=units.slice(0,lo).join('')+'…'
 }
 if(manualSpacing())for(const u of split(str)){ctx.fillText(u,x,y);x+=ctx.measureText(u).width+p.tracking}
 else ctx.fillText(str,x,y);
 ctx.restore()
}
const measured=new Map();
function richLines(body,s){
 let id=[p.face,p.emojiStyle,p.tracking,s,body].join('|');if(measured.has(id))return measured.get(id);
 ctx.save();const lines=[];let line;
 const newline=()=>{line={width:0,runs:[]};lines.push(line)};newline();
 function run(value,type){
  const bold=type===1?700:400;
  messageFont(s,bold);
  let add=str=>{
   let w=textWidth(str);
   if(line.width+w>213&&line.width)newline();
   let prev=line.runs.at(-1);
   if(prev&&prev.type===type){prev.text+=str;prev.width+=w}
   else line.runs.push({type,text:str,x:line.width,width:w});
   line.width+=w
  };
  for(const part of value.match(/\n|[A-Za-z0-9_’'\-]+|[^A-Za-z0-9_’'\-\n]+/gu)||[]){
   if(part==='\n')newline();
   else if(/^[A-Za-z0-9_’'\-]/.test(part)&&textWidth(part)<=213)add(part);
   else split(part).forEach(add)
  }
 }
 let pos=0;
 for(const token of body.matchAll(/ (?:@[^\s]+|https?:\/\/[^\s]+)(?= )/gi)){
  const at=token.index+1;run(body.slice(pos,at),0);
  run(token[0].slice(1),body[at]==='@'?1:2);pos=token.index+token[0].length
 }
 run(body.slice(pos),0);
 if(measured.size>=600)measured.delete(measured.keys().next().value);
 ctx.restore();measured.set(id,lines);return lines
}
function drawRich(lines,x,y,lh,color,mine){

 lines.forEach((l,i)=>{const cy=y+9+lh*(.5+i);
 for(let a of l.runs){
  const ink=a.type?highlightInk(mine,a.type):color;
  messageText(a.text,x+12+a.x,cy,p.size,a.type?ink:color,a.type===1?700:400);
  if(a.type===2)box(x+12+a.x,cy+p.size*.55,a.width,1,0,ink)
 }})
}
function extraCard(r,c,t){
 let {x,y,w,h,m,img,lines}=r;
 if(m.type==='photo'){drawImg(img,x+4,y+4,w-8,h-8,Math.min(12,p.round),true);return}
 ctx.save();ctx.clip();
 if(m.type==='voice'){
  ctx.beginPath();ctx.moveTo(x+15,y+14);ctx.lineTo(x+15,y+29);ctx.lineTo(x+27,y+21.5);ctx.fillStyle=t;ctx.fill();
  for(let j=0;j<22;j++){let v=4+Math.abs(Math.sin(j*2.75+1)*Math.sin(j*.72))*18;box(x+37+j*3.7,y+21.5-v/2,1.8,v,1,t)}
  label(m.body,x+w-12,y+22,14,t,500,'right',w-140)
 }else if(m.type==='gift'){
  if(img){box(x+5,y+5,w-10,138,12,c);drawImg(img,x+5,y+5,w-10,138,12,true)}
  else {box(x+5,y+5,w-10,138,12,t+'12');glyph('gift',x+w/2-35,y+39,70,t,1.3)}
  glyph('gift',x+12,y+156,20,t);
  lines.forEach((l,i)=>label(l,x+40,y+167+i*20,15,t,600,'left',w-51))
 }
 ctx.restore()
}
function inboxLayout(list){
 rows=list.map((m,i)=>({m,x:0,y:i*79,top:i*79,w:W,h:79,img:getImage(m.media)}));
 bodyH=Math.max(604,rows.length*79+5);H=barH+bodyH+footH
}
function inboxBody(start,end){
 let [,base,bar,inc,out,fg,ofg,sub,accent]=palette();
 const paper=p.wall==='none'&&p.solid?p.solid:palette()[10]||(p.theme<5?base:inc);box(0,0,W,bodyH,0,paper);
 if(p.theme===11){fg=palette()[13];sub=palette()[14]}
 if(p.theme!==11&&lightColor(paper)!==lightColor(base)){
  const light=lightColor(paper);
  fg=light?'#172c46':'#f2f6ff';sub=light?'#45556a':'#cbd9ec';accent=light?'#225b9c':'#9dceff';bar=light?'#ffffff':'#11192d';inc=light?'#e4eaf3':'#283959'
 }
 for(let r of rows){
  let {m,y,img}=r;if(y+79<start||y>end)continue;

  if(img)drawImg(img,14,y+13,53,53,27);
  else{circle(40,y+39,26,inc);label(split(m.title)[0]||'?',40,y+40,21,palette()[9]||fg,600,'center')}
  if(m.pin){
   circle(60,y+58,10.5,paper);circle(60,y+58,8.8,'#4b79ef');
   ctx.save();ctx.translate(60,y+58);ctx.rotate(Math.PI/4);ctx.fillStyle='#fff';
   ctx.fill(new Path2D('M-4 -5H4V-3H3V0L5 2H.9L.4 6H-.4L-.9 2H-5L-3 0V-3H-4Z'));ctx.restore()
  }
  const titleWidth=label(m.title,80,y+26,16,fg,700,'left',m.muted?201:222,'title');
  if(m.muted){
   ctx.save();ctx.translate(87+titleWidth,y+18);ctx.fillStyle=sub;ctx.strokeStyle=sub;ctx.lineWidth=1.9;ctx.lineCap='round';
   ctx.fill(new Path2D('M1 5H4L9 1V15L4 11H1Z'));ctx.stroke(new Path2D('M1 1L15 15'));ctx.restore()
  }
  label(clock(m.time),373,y+25,12,sub,400,'right',85,'time');
  messageText(m.body,80,y+53,14,sub,400,243);
  if(m.n>0){let count=m.n>999?'999+':String(m.n),width=Math.max(22,12+count.length*7);
  box(374-width,y+42,width,22,11,m.muted?sub:accent);label(count,374-width/2,y+54,12,p.theme===11?contrastInk(m.muted?sub:accent,bar):bar,700,'center')}
  box(80,y+78,W-80,1,0,fg+'16')
 }
}
function inboxHeader(fg,mut,accent){
 const cy=barH-68;
 label(roomName(),18,cy,25,fg,700,'left',260,'title');
 glyph('edit',304,cy-11,22,fg);glyph('sliders',348,cy-11,22,fg);
 box(16,barH-44,W-32,33,12,fg+'12');
 glyph('search',27,barH-36,17,mut);label('搜尋',51,barH-27,14,mut);
 box(0,barH-1,W,1,0,fg+'1a')
}
function inboxFoot(fg,mut,accent){
 box(0,0,W,1,0,fg+'22');
 const unread=p.rooms.reduce((n,m)=>n+m.n,0);
 ['user','chat','call','sliders'].forEach((k,i)=>{
  const x=49+i*97,on=i===1,c=on?accent:mut;
  if(on)box(x-36,5,72,47,23,accent+'26');
  glyph(k,x-11,9,22,c,on?2.5:1.7);
  label(['好友','聊天','通話','設定'][i],x,41,11,c,on?700:500,'center');
  if(on&&unread){
   const t=unread>99?'99+':String(unread),w=Math.max(16,8+t.length*6);
   box(x+7,4,w,16,8,accent);label(t,x+7+w/2,12.5,10,palette()[2],700,'center')
  }
 })
}
function inboxConfig(){
 return '<div class="block">'+field('列表標題','listTitle',p.listTitle,'聊天','p','text','maxlength=50')+
 '<div class="between"><h3 class="line">聊天室列表 <span class="badge">'+p.rooms.length+'</span></h3>'+btn('manage','rows','列表管理','bare')+'</div><div class="roomset">'+messages().map(m=>`<button class="person" data-do="openItem:${m.key}">${m.media?'<img class="av" alt="" src="'+e(m.media)+'">':ic('chat')}<span class="info truncate">${e(m.title)}<small class="truncate">${e(m.body)}</small></span>${m.pin?ic('pin',16):''}${ic('pen',15)}</button>`).join('')+'</div>'+
 btn('newRoom','plus','新增聊天室','full add')+btn('capture','copy','從目前對話建立一列','full')+'<p class="hint">這是可獨立匯出的聊天首頁。釘選項目排在上方，最新訊息可自行填寫。切換模式會保留兩邊的內容。</p></div>'
}
function roomFields(d){
 return field('聊天室名稱','title',d.title,'例如：家庭聊天室','d','text','maxlength=100')+
 field('最後訊息','body',d.body,'例如：[照片]','d','text','maxlength=500')+
 '<div class="row">'+field('顯示時間','time',d.time,'','d','time')+field('未讀數','n',d.n,'','d','number','min=0 max=99999')+'</div><div class="switchLine">'+check('釘選','pin',d.pin,'d')+check('靜音','muted',d.muted,'d')+'</div>'+
 mediaPanel('media',d.media,'選擇聊天室頭像，留空顯示首字')+
 '<div class="grid picker">'+p.people.map(a=>`<button title="${e(a.name)}" data-do="roomPic:${a.key}"><img class="av" src="${e(a.pic)}" alt="${e(a.name)}" style="height:42px"></button>`).join('')+'</div>'
}
function summary(m){
 return ({voice:'[錄音] '+m.body,gift:'[禮物] '+m.title,photo:'[照片]',sticker:'[貼圖]',file:'[檔案] '+m.title,pay:'[轉帳] '+m.currency+' '+m.amount,loc:'[位置] '+m.body,call:'['+(m.video?'視訊':'語音')+'通話] '+(m.status==='已接聽'?m.body:m.status)})[m.type]||m.body
}
function makeRoom(capture){
 leaveEdit();draft=blank();
 if(capture){
  let last=dialogMessages().filter(m=>m.type!=='date').at(-1);
  draft.title=p.mode==='group'?p.name:p.privateName||person(p.peer).name;
  draft.media=person(p.mode==='group'?last?.from||p.me:p.peer).pic;
  if(last){draft.time=last.time;draft.body=summary(last).slice(0,500)}
 }
 composer();device('compose');$('#compose').scrollTop=0
}
function openItem(key){
 const m=messages().find(a=>a.key===key);if(!m)return;
 if(!editing)pendingDraft=draft;
 editing=key;draft={...blank(m.type),...m};
 if(!p.inbox)draft.n=Math.min(draft.n,readLimit());
 composer();device('compose');$('#compose').scrollTop=0
}
const sequence=()=>p.inbox?p.rooms:p.msg;
let roomReturn=null;
function commitRoom(){
 if(!draft.title.trim())return toast('請填寫聊天室名稱');
 if(!validTime(draft.time))return toast('請輸入有效時間');
 let m={...draft,key:editing||uid(),n:Math.max(0,Math.min(99999,Math.round(draft.n)||0))};
 record();if(editing)p.rooms[p.rooms.findIndex(a=>a.key===editing)]=m;else p.rooms.push(m);
 const resume=roomReturn===draft;roomReturn=null;editing='';draft=resume&&pendingDraft||blank();pendingDraft=null;changed();reveal(m.key);if(resume)manage(false,true)
}
// A single editor for the active sequence, shared by conversation and inbox.
let manager,dragKey='';
const managingPeople=()=>modal.open&&dialogType==='manage'&&manager.roles;
function manage(roles=false,resume=false){
 if(!resume)manager={roles,filter:'',q:'',reverse:false,chosen:new Set()};
 dragKey='';
 show(roles?'聊天角色':p.inbox?'聊天室列表':'完整對話列表',`<div class="filters"><input type="search" id="findMsg" placeholder="${roles?'搜尋暱稱、ID…':p.inbox?'搜尋聊天室…':'搜尋角色、訊息…'}" aria-label="搜尋"><select id="kindFilter" aria-label="篩選"><option value="">全部</option>${roles?'<option value="talk">有發言</option><option value="quiet">無發言</option>':p.inbox?'<option value="pin">已釘選</option><option value="n">未讀</option>':Object.entries(kinds).map(([k,name])=>'<option value="'+k+'">'+name+'</option>').join('')}</select>${btn('reverse','rows',manager.reverse?'倒序':'正序','','切換檢視順序')}</div>
 <div id="records"></div><div class="mass"><label><input id="pickAll" type="checkbox"> 全選</label><small id="picked"></small><div class="bulkMoves" hidden>${btn('shift:up','up','上移')+btn('shift:down','down','下移')}</div>${btn('removePicked','trash','刪除所選','danger')+(roles?btn('member:new','plus','新增角色','bare'):btn('wipe',null,'全部清除','bare'))}</div>`,'manage');
 $('#findMsg').value=manager.q;$('#kindFilter').value=manager.filter;
 $('#findMsg').oninput=ev=>{manager.q=ev.target.value.trim().toLowerCase();listRecords()};
 $('#kindFilter').oninput=ev=>{manager.filter=ev.target.value;listRecords()};
 $('#pickAll').onchange=ev=>{for(let m of manager.view)ev.target.checked?manager.chosen.add(m.key):manager.chosen.delete(m.key);listRecords()};
 let area=$('#records');
 area.onchange=ev=>{const k=ev.target.dataset.pick;if(k){ev.target.checked?manager.chosen.add(k):manager.chosen.delete(k);syncSelection()}};
 area.ondragstart=ev=>{dragKey=ev.target.closest('[data-item]').dataset.item;ev.dataTransfer.setData('text/plain',dragKey)};
 area.ondragend=()=>{dragKey='';area.querySelectorAll('.over').forEach(el=>el.classList.remove('over'))};
 area.ondragover=ev=>{if(!dragKey)return;ev.preventDefault();let t=ev.target.closest('[data-item]');area.querySelectorAll('.over').forEach(el=>el.classList.remove('over'));t?.classList.add('over')};
 area.ondrop=ev=>{ev.preventDefault();let k=ev.target.closest('[data-item]')?.dataset.item;if(dragKey&&k)moveTo(dragKey,k);dragKey=''};
 listRecords();area.scrollTop=manager.scroll||0
}
function syncSelection(){
 const {chosen,view}=manager,all=$('#pickAll');
 let n=view.filter(m=>chosen.has(m.key)).length;
 all.indeterminate=n>0&&n<view.length;all.checked=view.length>0&&n===view.length;
 $('#picked').textContent='已選 '+chosen.size+' / '+(manager.roles?p.people:messages()).length;
 $('.bulkMoves').hidden=!n;
 $('[data-do=removePicked]').disabled=!chosen.size
}
function author(m){return p.inbox?m.title:m.type==='date'?'系統':person(m.from)?.name||''}
function listRecords(){
 const {filter,q,reverse,chosen}=manager;
 const counts=new Map();
 if(manager.roles)for(const m of p.msg)if(m.type!=='date')counts.set(m.from,(counts.get(m.from)||0)+1);
 let view=manager.roles?p.people.filter(a=>(!filter||counts.has(a.key)===(filter==='talk'))&&(a.name+(a.id?' @'+a.id:'')).toLowerCase().includes(q)):messages().filter(m=>(!filter||(p.inbox?m[filter]:filter===m.type))&&[author(m),summary(m),m.time,m.title,kinds[m.type]].join(' ').toLowerCase().includes(q));
 if(reverse)view.reverse();manager.view=view;
 const area=$('#records'),old=area.scrollTop;
 area.innerHTML=view.map((m,i)=>{
 const roles=manager.roles,edit=(roles?'member:':'openItem:')+m.key;
 const title=roles?m.name:author(m),pic=roles?m.pic:p.inbox?m.media:'';
 const info=roles?(p.me===m.key?'我 · ':'')+(counts.get(m.key)||0)+' 則':m.type==='date'?'':m.time+' · '+(p.inbox?(m.pin?'釘選 · ':'')+(m.muted?'靜音 · ':'')+'未讀 '+m.n:kinds[m.type]);
 return `<div data-item="${m.key}" class="record ${(roles?m.key:m.from)===p.me?'self':''}">
 <input type="checkbox" data-pick="${m.key}" aria-label="選取第 ${i+1} 列" ${chosen.has(m.key)?'checked':''}>
 <button class="recordText" data-do="${edit}">${pic?'<img class="av" alt="" src="'+e(pic)+'">':''}<span class="recBody"><span class="truncate">${e(title)} <small>${e(info)}</small></span><span class="truncate">${e(roles?(m.id?'@'+m.id:'未設定 ID'):summary(m))}</span></span></button>
 <div class="recActions">${btn('copyRow:'+m.key,'copy','','bare','複製')+btn(edit,'pen','','bare','編輯')+btn('dropRow:'+m.key,'trash','','bare danger','刪除',roles&&p.people.length<=2)+btn('upRow:'+m.key,'up','','bare','上移',!i)+btn('downRow:'+m.key,'down','','bare','下移',i===view.length-1)}<span class="handle" draggable="true" title="拖曳排序">${ic('grip')}</span></div></div>`
 }).join('')||'<p class="hint">沒有符合條件的項目</p>';
 area.scrollTop=old;syncSelection()
}
function updateList(){
 changed();if(modal.open&&dialogType==='manage')listRecords()
}
function moveTo(from,to){
 const roles=managingPeople(),sorted=roles?p.people.slice():messages();
 const a=sorted.findIndex(m=>m.key===from),b=sorted.findIndex(m=>m.key===to);
 if(a<0||b<0||a===b)return;
 record();if(p.inbox)sorted[a].pin=sorted[b].pin;
 sorted.splice(b,0,sorted.splice(a,1)[0]);
 saveOrder(sorted,roles)
}
function shiftSelection(up){
 const {roles,chosen,view,reverse}=manager;
 const sorted=roles?p.people.slice():messages();
 const keys=new Set(view.map(m=>m.key)),visible=sorted.filter(m=>keys.has(m.key));
 const backwards=up===reverse;
 if(backwards)visible.reverse();
 let moved=false;
 for(let i=1;i<visible.length;i++){
  const a=visible[i],b=visible[i-1];
  if(!chosen.has(a.key)||chosen.has(b.key))continue;
  if(!moved)record();moved=true;
  if(p.inbox)a.pin=b.pin;
  visible[i-1]=a;visible[i]=b
 }
 if(!moved)return;
 if(backwards)visible.reverse();
 let i=0;saveOrder(sorted.map(a=>keys.has(a.key)?visible[i++]:a),roles)
}
function saveOrder(sorted,roles){
 if(roles)p.people=sorted;
 else if(p.inbox)p.rooms=sorted;
 else{let active=new Set(sorted.map(m=>m.key)),idx=0;p.msg=p.msg.map(m=>active.has(m.key)?sorted[idx++]:m)}
 updateList()
}
function removePeople(keys){
 if(p.people.length-keys.size<2)return error('請至少保留兩個角色。');
 const count=p.msg.filter(m=>keys.has(m.from)&&m.type!=='date').length;
 if(!confirm('移除 '+keys.size+' 個角色和他們的 '+count+' 則發言？可用復原找回。'))return;
 record();p.people=p.people.filter(a=>!keys.has(a.key));p.msg=p.msg.filter(m=>m.type==='date'||!keys.has(m.from));
 if(keys.has(p.me))p.me=p.people.find(a=>a.key!==p.peer).key;
 if(keys.has(p.peer))p.peer=p.people.find(a=>a.key!==p.me).key;
 for(const m of p.msg){if(m.type==='date')m.from=p.me;m.n=Math.min(m.n,readLimit())}
 draft.n=Math.min(draft.n,readLimit());
 for(const k of keys)manager.chosen.delete(k);
 $('#error').textContent='';updateList()
}
function copyPerson(key){
 const a=person(key),base=a.id.slice(0,48);let n=2;
 while(p.people.some(b=>b.id.toLowerCase()===(base+'_'+n).toLowerCase()))n++;
 record();p.people.splice(p.people.indexOf(a)+1,0,{...a,key:uid(),name:a.name.slice(0,55)+' 副本',id:base?base+'_'+n:''});
 if(p.groupTotal)p.groupTotal=groupSize();updateList()
}
function bulkRemove(keys){
 if(!keys.size)return;
 if(managingPeople())return removePeople(keys);
 record();if(p.inbox)p.rooms=p.rooms.filter(m=>!keys.has(m.key));else p.msg=p.msg.filter(m=>!keys.has(m.key));
 for(let k of keys)manager.chosen.delete(k);
 updateList()
}
function wireTime(el){
 const wrap=el.closest('.timeBox'),pop=wrap.querySelector('.timePop');
 if(!pop.hidden)return;
 document.querySelectorAll('.timePop').forEach(a=>a.hidden=true);
 const values=(n,val)=>Array.from({length:n},(_,i)=>String(i).padStart(2,'0')).map(s=>'<option '+(s===val?'selected':'')+'>'+s+'</option>').join('');
 const t=validTime(el.value)?el.value:el.dataset.p?p.now:draft.time;
 pop.innerHTML='<select aria-label="時" size="5">'+values(24,t.slice(0,2))+'</select><select aria-label="分" size="5">'+values(60,t.slice(3))+'</select><button type="button">完成</button>';
 const pos=el.getBoundingClientRect(),max=window.visualViewport?.height||innerHeight;
 pop.style.left=Math.max(6,Math.min(pos.left,innerWidth-210))+'px';
 pop.style.top=Math.max(4,pos.bottom+202>max?pos.top-201:pos.bottom+4)+'px';
 pop.hidden=false;
 for(const s of pop.querySelectorAll('select')){s.scrollTop=Math.max(0,s.selectedOptions[0].offsetTop-s.offsetTop-40);s.onchange=()=>{el.value=Array.from(pop.querySelectorAll('select'),a=>a.value).join(':');el.dispatchEvent(new Event('input',{bubbles:true}))}}
 pop.querySelector('button').onclick=()=>pop.hidden=true
}
function timeField(title,k,v,scope){
 return `<div class="timeBox field"><span>${title}</span><input aria-label="${title}" data-clock data-${scope}="${k}" value="${e(v)}" type="text" inputmode="numeric" placeholder="HH:MM" maxlength="5" autocomplete="off"><div class="timePop" hidden></div></div>`
}
function closeTimes(){document.querySelectorAll('.timePop:not([hidden])').forEach(t=>t.hidden=true)}
document.addEventListener('pointerdown',ev=>{if(!ev.target.closest('.timeBox'))closeTimes()},true);
document.addEventListener('click',ev=>{if(ev.target.hasAttribute('data-clock'))wireTime(ev.target)});
document.addEventListener('focusin',ev=>{if(ev.target.hasAttribute('data-clock'))ev.target.select()});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if($('.timePop:not([hidden])'))closeTimes();else if(!modal.open&&editing){leaveEdit();device('studio')}}});
function normalizeTime(t){
 let a=t.match(/^(\d{1,2}):?(\d{2})$/);if(!a)return '';
 let value=a[1].padStart(2,'0')+':'+a[2];return validTime(value)?value:''
}
let frame;
function schedulePaint(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})}
let viewStart=0,viewEnd=0;
function paintWindow(){
 const scroll=$('#scroll'),el=$('#thread'),z=currentZoom;
 const y=scroll.scrollTop/z,span=scroll.clientHeight/z;
 viewStart=bodyH<2400?0:Math.max(0,Math.floor(y-440));
 viewEnd=bodyH<2400?bodyH:Math.min(bodyH,Math.ceil(y+span+440));
 const h=viewEnd-viewStart;
 el.style.top=viewStart*z+'px';el.style.height=h*z+'px';
 canvas(el,W,h,2);ctx.translate(0,-viewStart);bodyDraw(viewStart,viewEnd);
 ctx.setTransform(2,0,0,2,0,0)
}
let scrollFrame;
function installExtras(){
 $('#scroll').addEventListener('scroll',()=>{
  if(scrollFrame)return;scrollFrame=requestAnimationFrame(()=>{
   scrollFrame=0;const el=$('#scroll');if(!el.clientHeight)return;
   if(viewStart&&el.scrollTop/currentZoom<viewStart+100||viewEnd<bodyH&&(el.scrollTop+el.clientHeight)/currentZoom>viewEnd-100)paintWindow()
  })
 });
 $('#veil').onclick=()=>{leaveEdit();device('studio')};
 for(const pane of [$('#setup'),$('#compose')])pane.addEventListener('scroll',()=>{if(!pane.classList.contains('floating'))closeTimes()})
}

// Keep a PNG alongside the editable initials so avatars remain portable.
const letterDefaults=()=>({text:'',bg:'#566473',ink:'#ffffff',size:48});
function validLetters(v){
 return typeof v.text==='string'&&v.text.length<=32&&isColor(v.bg)&&isColor(v.ink)&&Number.isInteger(v.size)&&v.size>=20&&v.size<=76
}
function letterImage(a){
 const {text,bg,ink,size}=a.letters;
 const str=text.trim()||split(a.name.trim().slice(0,64))[0]||'字';
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 const g=tile.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,256,256);
 const set=s=>g.font='600 '+s+'px '+emojiStack()+fontStack;
 set(size*2.56);
 set(size*2.56*Math.min(1,205/Math.max(1,g.measureText(str).width)));
 g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle=ink;
 const m=g.measureText(str);
 g.fillText(str,128,128+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
 return tile.toDataURL('image/png')
}
function avatarControls(a){
 const v=a.letters;
 if(!v)return btn('letters','text','使用文字頭像','full');
 const chips=['566473','366bb0','397882','70629c','a85475','b26348','393c49'];
 return `<div class="letters">
 ${field('頭像文字','text',v.text,'留空自動取暱稱首字','letter','text','maxlength="32"')}
 <div class="row"><label>底色<input type="color" id="letterBg" data-letter="bg" value="${v.bg}"></label>
 <label>字色<input type="color" data-letter="ink" value="${v.ink}"></label></div>
 <div class="chips">${chips.map(c=>'<button data-do="letterBg:'+c+'" style="background:#'+c+'" aria-label="底色 #'+c+'"></button>').join('')}</div>
 <label class="line">字級<input type="range" min="20" max="76" data-letter="size" value="${v.size}"></label></div>`
}
function previewLetters(){
 if(dialogType==='member'&&member?.letters)$('#modal img.av').src=letterImage(member)
}
document.addEventListener('input',ev=>{
 const k=ev.target.dataset.letter;if(!k)return;
 member.letters={...member.letters,[k]:k==='size'?+ev.target.value:ev.target.value};previewLetters()
});

function replyControls(d){
 if(!d.reply)return btn('pickReply','undo','引用訊息','full bare','選擇要回覆的訊息');
 const m=dialogMessages().find(v=>v.key===d.reply&&v.type!=='date');
 return '<div class="quoteBar"><button class="quoteLink" data-do="pickReply"><strong class="truncate">'+e(m?author(m):'原訊息無法顯示')+'</strong><span class="truncate">'+e(m?summary(m):'重新選擇')+'</span></button>'+btn('unquote','close','','bare','取消引用')+'</div>'
}
function chooseReply(){
 const list=dialogMessages().filter(m=>m.key!==editing&&m.type!=='date').reverse();
 show('引用訊息','<input id="replySearch" type="search" placeholder="搜尋暱稱、內容或時間" aria-label="搜尋原訊息"><div id="replyList"></div>','reply');
 const area=$('#replyList'),search=$('#replySearch');
 function update(){
  const q=search.value.toLowerCase().trim();
  area.innerHTML=list.filter(m=>[author(m),summary(m),m.time].join(' ').toLowerCase().includes(q)).map(m=>
   `<button class="person" data-do="quote:${m.key}"><img class="av" src="${e(person(m.from).pic)}" alt=""><span class="quoteLine"><strong class="truncate">${e(author(m))}</strong><span class="truncate">${e(summary(m))}</span></span><small>${e(m.time)}</small></button>`).join('')||'<p class="hint">沒有符合的訊息</p>';
  area.scrollTop=0
 }
 search.oninput=update;update()
}
