'use strict';
// The first eight colors follow the original palette order. The extra colors
// separate incoming text and inbox paper from the header and bubbles.
const colorNames=['聊天底色','上下欄','對方氣泡','我的氣泡','介面文字','我的文字','次要文字','強調色','對方文字','列表底色','發話暱稱','時間與已讀','聊天室名稱','列表摘要','對方・標記','對方・網址','我・標記','我・網址'];
// Light and dark ink variants retain the hue of each theme.
const richInks=[
 ['#80f4cf','#005145'],['#9ad4ff','#073e84'],['#ffda99','#613605'],
 ['#ffacd7','#81204e'],['#cbceff','#37395e'],['#00634d','#00513c'],
 ['#075eaf','#073f83'],['#974400','#7e3600'],['#b02b62','#8a1746'],
 ['#6841b7','#48259a'],['#14608c','#125b40']
];
function extendColors(a){
 if(!Array.isArray(a)||a.length!==14||!a.every(isColor))return a;
 const ink=bg=>contrastInk(bg,a[7]);
 return [...a,ink(a[2]),ink(a[2]),ink(a[3]),ink(a[3])]
}
function highlightInk(mine,type){
 return p.theme===11?p.customColors[(mine?16:14)+type-1]:richInks[p.theme][+mine]
}
const isColor=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const validColors=a=>Array.isArray(a)&&a.length===colorNames.length&&a.every(isColor);
function presetColors(i){
 const a=palettes[i];return [...a.slice(1),a[5],i<5?a[1]:a[3],a[5],a[7],a[5],a[7],...richInks[i].flatMap(c=>[c,c])]
}
function storedColors(){
 try{
  const a=extendColors(JSON.parse(localStorage.getItem('chatStudio:colors:'+location.pathname)));
  if(validColors(a))return a
 }catch{}
 return presetColors(6)
}
function rememberColors(){
 try{localStorage.setItem('chatStudio:colors:'+location.pathname,JSON.stringify(p.customColors))}
 catch{toast('無法記住配色，請另存 JSON 保留設定。')}
}
function palette(i=p.theme){return i===11?['自訂配色',...p.customColors]:palettes[i]}
function lightColor(c){
 const n=parseInt(c.slice(1),16);
 return (n>>16)*.299+((n>>8)&255)*.587+(n&255)*.114>147
}
const canvasBase=()=>p.wall==='none'&&p.solid?p.solid:palette()[1];
function contrastInk(bg,ink){
 const luminance=c=>c.slice(1).match(/../g).reduce((sum,pair,i)=>{
  const v=parseInt(pair,16)/255;
  return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 },.05);
 const a=luminance(bg),b=luminance(ink);
 if(Math.max(a,b)/Math.min(a,b)>=4.5)return ink;
 return a>.23?'#000000':'#ffffff'
}
function fixInk(){
 const a=p.customColors.slice(),base=canvasBase(),paper=p.wall==='none'&&p.solid?p.solid:a[9];
 for(const [i,bg] of [[9,a[2]],[6,a[3]],[5,a[1]],[7,a[1]],[11,base],[12,base],[13,paper],[14,paper],[15,a[2]],[16,a[2]],[17,a[3]],[18,a[3]]])
  a[i-1]=contrastInk(bg,a[i-1]);
 if(a.every((c,i)=>c===p.customColors[i]))return toast('文字和底色已有足夠對比');
 record();p.customColors=a;rememberColors();changed();toast('已調整低對比文字，可按復原')
}
function colorField(key,title,c){
 return `<div class="colorLine"><span>${title}</span><input type="color" aria-label="${title}調色板" data-color="${key}" value="${c}"><input class="hex" data-hex="${key}" aria-label="${title}色碼" type="text" maxlength="7" autocomplete="off" spellcheck="false" value="${c.toUpperCase()}"></div>`
}
function colorControls(){
 const cards=Array.from({length:12},(_,i)=>{
  const [name,bg,,a,b]=palette(i);
  return `<button data-do="theme:${i}" aria-pressed="${p.theme===i}" class="${p.theme===i?'active':''}"><span style="background:${bg}"><i style="background:${a}"></i><i style="background:${b}"></i></span>${name}</button>`
 }).join('');
 const edit=p.theme!==11?'':`<div class="customColors">
 ${select('套用現成配色','base','',[['','選擇起點…'],...palettes.map(([name],i)=>[String(i),name])],'preset')}
 <p class="hint">點色塊或輸入 HEX 色碼。修改會自動存入第 12 格，可按復原。</p>
 ${p.wall==='none'&&p.solid?'<div class="colorOverride">目前使用獨立底色。'+btn('solid:default','undo','跟隨配色','bare')+'</div>':''}
 ${btn('fixInk','palette','調整文字對比','full')}
 ${[3,9,15,16,4,6,17,18,1,11,12,2,5,7,8,10,13,14].map(i=>colorField(i,colorNames[i-1],p.customColors[i-1])).join('')}
 </div>`;
 return `<div class="block"><div class="between"><h3>聊天室配色</h3><small>${palette()[0]}</small></div><div class="swatches">${cards}</div>${edit}</div>`
}
const solids=['#ffffff','#f5eddc','#ffe5ed','#e8e2ff','#d7edff','#d7f2eb','#a9c4de','#526581','#342e41','#182641','#202125','#000000'];
function solidControls(){
 return `<div class="solidSet"><div class="between"><span class="label">純色背景</span>${btn('solid:default','undo','跟隨配色',p.solid?'bare':'active')}</div>
 <div class="solidGrid">${solids.map((c,i)=>`<button data-do="solid:${i}" aria-label="底色 ${c}" style="background:${c}" aria-pressed="${p.solid===c}"></button>`).join('')}</div>
 ${colorField('wall','自訂底色',canvasBase())}</div>`
}
function updateColor(key,color){
 if(!isColor(color))return;
 const c=color.toLowerCase(),wall=key==='wall';
 if(wall?p.solid===c:p.customColors[key-1]===c)return;
 record('color:'+key);
 if(wall){
  p.solid=c;
  document.querySelectorAll('.solidGrid button').forEach((b,i)=>b.setAttribute('aria-pressed',solids[i]===c));
  $('.solidSet [data-do="solid:default"]').className='bare';
  if(p.theme===11&&!$('.colorOverride'))$('.customColors .hint').insertAdjacentHTML('afterend','<div class="colorOverride">目前使用獨立底色。'+btn('solid:default','undo','跟隨配色','bare')+'</div>')
 }else{
  const a=p.customColors.slice();a[key-1]=c;p.customColors=a;rememberColors();
  const card=$('[data-do="theme:11"] span');
  card.style.background=a[0];card.firstChild.style.background=a[2];card.lastChild.style.background=a[3];
  if(!p.solid&&$('[data-color=wall]'))syncColor('wall',a[0])
 }
 save();schedulePaint()
}
function syncColor(k,c){
 $('[data-color="'+k+'"]').value=c;
 $('[data-hex="'+k+'"]').value=c.toUpperCase()
}
document.addEventListener('input',ev=>{
 const el=ev.target,k=el.dataset.color??el.dataset.hex;
 if(k===undefined)return;
 const c='#'+el.value.trim().replace(/^#/,'');
 if(!isColor(c))return;
 updateColor(k,c);
 if(el.type==='color')syncColor(k,c);
 else $('[data-color="'+k+'"]').value=c
});
document.addEventListener('focusout',ev=>{
 const el=ev.target,k=el.dataset.hex;
 if(k===undefined||!el.isConnected)return;
 let v=el.value.trim().replace(/^#/,'');
 if(/^[a-f0-9]{3}$/i.test(v))v=Array.from(v,x=>x+x).join('');
 if(isColor('#'+v))updateColor(k,'#'+v);else toast('請輸入 3 或 6 位 HEX 色碼，已保留原色。');
 syncColor(k,k==='wall'?canvasBase():p.customColors[k-1])
});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Enter'&&ev.target.dataset.hex!==undefined)ev.target.blur()
});
document.addEventListener('change',ev=>{
 if(ev.target.dataset.preset&&ev.target.value!==''){
  record();p.customColors=presetColors(+ev.target.value);rememberColors();changed()
 }
});

// One embedded font per project. Only binary sources reach FontFace.

let installedFont=null,fontTask=null,fontTicket=0;
function validFontInfo(o){
 return o.fontName.length<=180&&(o.fontData===''||o.fontData instanceof Blob&&o.fontData.size>0);
}
function fontControls(){
 const list=Object.entries(faces).map(([id,v])=>[id,v[0]]);
 if(p.fontData)list.push(['local','本機・'+p.fontName]);
 return select('聊天字體','face',p.face,list,'p')+
 '<div class="fontTools">'+btn('importFont','upload',p.fontData?'更換本機字體':'匯入本機字體','full')+
 (p.fontData?btn('removeFont','trash','','danger','移除本機字體'):'')+'</div>'+
 '<p class="hint fontNote">'+(p.fontData?'已匯入 '+e(p.fontName)+'。':'支援 TTF、OTF、WOFF、WOFF2。')+
 '每份專案可嵌入一個字體，另存 JSON 會包含字體檔。</p>'+
 select('字體套用範圍','fontScope',p.fontScope,faceScopes,'p')+
 select('Emoji 樣式','emojiStyle',p.emojiStyle,emojiChoices,'p')+
 '<p class="hint fontNote" id="emojiNote"></p>'
}
function messageFamily(){
 if(p.face!=='local')return faces[p.face][1];
 return installedFont?.data===p.fontData?'"'+installedFont.face.family+'", '+fontStack:fontStack
}
async function decodeFont(bytes){
 if(!window.FontFace||!document.fonts)throw Error();
 return new FontFace('Studio'+uid(),bytes).load()
}
function mountFont(data,face){
 if(installedFont)document.fonts.delete(installedFont.face);
 installedFont=face?{data,face}:null;
 if(face)document.fonts.add(face);
 measured.clear()
}
async function syncFont(){
 const data=p.fontData;
 if(!data){if(installedFont)mountFont('',null);return true}
 if(installedFont?.data===data)return true;
 if(p.face!=='local')return true;
 if(fontTask?.data===data)return fontTask.promise;
 const task={data};fontTask=task;
 task.promise=(async()=>{
  try{
   const face=await decodeFont(await data.arrayBuffer());
   if(data!==p.fontData)return false;
   mountFont(data,face);schedulePaint();return true
  }catch{
   if(p.fontData===data&&p.face==='local'){
    p.face='default';measured.clear();settings();schedulePaint();toast('無法載入專案字體，暫用預設字體。請重新匯入。')
   }
   return false
  }
 })();
 try{return await task.promise}finally{if(fontTask===task)fontTask=null}
}
document.getElementById('fontFile').addEventListener('change',async ev=>{
 const file=ev.target.files[0];ev.target.value='';
 if(!file)return;
 if(!/\.(ttf|otf|woff2?)$/i.test(file.name))return toast('請選擇 TTF、OTF、WOFF 或 WOFF2 字體。');
 if(!file.size)return toast('字體檔是空的。');
 const owner=p,ticket=++fontTicket;
 toast('正在載入字體…');
 try{
  const buffer=await file.arrayBuffer(),name=file.name.slice(0,180);
  const face=await decodeFont(buffer);
  const data=new Blob([buffer]);await assignFontKey(data);
  if(owner!==p||ticket!==fontTicket)return;
  record();mountFont(data,face);p.fontData=data;p.fontName=name;p.face='local';changed();
  toast('已套用本機字體')
 }catch{toast('無法讀取這個字體，請換一個有效的字體檔。')}
});
