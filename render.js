'use strict';
// name, base, bars, incoming, outgoing, main text, outgoing text, secondary, accent
const palettes=[
['松林夜色','#173439','#152628','#294144','#73e6bf','#f3faf9','#0c352b','#c2d3d3','#7deece'],
['深海藍','#142039','#11192d','#283959','#86bdff','#f5f8ff','#102b52','#bacbe7','#9dceff'],
['黑糖奶茶','#302924','#201d1b','#4d4037','#e3bc89','#fff7ef','#402910','#d8cabb','#f6cf93'],
['暮光莓果','#301f32','#251929','#51354e','#f8a7c7','#fff6fb','#47102b','#e3c5d9','#f8aac8'],
['曜石黑','#191a1d','#101113','#343538','#dfdfe4','#fafafa','#202024','#bfc2c7','#eeeef5'],
['薄荷蘇打','#dbf1e7','#f6fffa','#ffffff','#89eabb','#17312b','#073822','#4b7061','#117959'],
['晴空藍','#c9def4','#ecf5ff','#ffffff','#89c9ff','#193048','#102f51','#425e7c','#225b9c'],
['杏仁奶霜','#f5e7d6','#fff8ef','#ffffff','#ffd497','#432d1b','#3a260f','#795a42','#994e24'],
['櫻花粉','#fbe2e7','#fff5f7','#ffffff','#ffbcd1','#462735','#3c1727','#865264','#b63867'],
['丁香紫','#eae5fa','#f9f8ff','#ffffff','#c5baff','#312952','#2a1b50','#685c88','#6449c4'],
['藍天青草','#c9def4','#ecf5ff','#ffffff','#8de795','#193048','#152f20','#425e7c','#225b9c']
];
const W=390, cache=new Map(),fontStack='Arial,"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"';
const persons=()=>p.people.filter(a=>p.mode==='group'||a.key===p.me||a.key===p.peer);
const dialogMessages=()=>p.mode==='group'?p.msg.slice():p.msg.filter(m=>m.type==='date'||m.from===p.me||m.from===p.peer);
const messages=()=>p.inbox?p.rooms.slice().sort((a,b)=>Number(b.pin)-Number(a.pin)):dialogMessages();
const person=k=>p.people.find(a=>a.key===k);
const roomName=()=>p.inbox?(p.listTitle||'聊天'):p.mode==='group'?(p.name||'群組聊天'):(p.privateName||person(p.peer).name);
const getImage=s=>{
 if(!s)return null;
 if(!cache.has(s)){const a=new Image();a.onload=schedulePaint;a.src=s;cache.set(s,a)}
 const a=cache.get(s);return a.complete&&a.naturalWidth?a:null
};
function clock(t){if(!p.ampm)return t;let h=Number(t.slice(0,2));return (h>=12?'下午':'上午')+(h%12||12)+t.slice(2)}
let ctx,rows=[],H=0,barH=0,footH=0,bodyH=0;
function box(x,y,w,h,r,c){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(c){ctx.fillStyle=c;ctx.fill()}}
function circle(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=c;ctx.fill()}
function font(s=15,w=400,role='ui'){ctx.font=w+' '+s+'px '+phoneFamily(role)}
function label(t,x,y,s,c,w=400,a='left',max,role='ui'){font(s,w,role);ctx.fillStyle=c;ctx.textAlign=a;ctx.textBaseline='middle';if(max&&role==='time'){ctx.fillText(t,x,y,max);return Math.min(max,ctx.measureText(t).width)}if(max&&ctx.measureText(t).width>max){let u=split(t.slice(0,256));while(u.length&&ctx.measureText(u.join('')+'…').width>max)u.pop();t=u.join('')+'…'}ctx.fillText(t,x,y);return ctx.measureText(t).width}
function glyph(key,x,y,s,c,width=1.8){ctx.save();ctx.translate(x,y);ctx.scale(s/24,s/24);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(new Path2D(shapes[key]));ctx.restore()}
function drawImg(a,x,y,w,h,rad=0,contain=false){if(!a)return;let f=(contain?Math.min:Math.max)(w/a.naturalWidth,h/a.naturalHeight),dw=f*a.naturalWidth,dh=f*a.naturalHeight;ctx.save();box(x,y,w,h,rad);ctx.clip();ctx.drawImage(a,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore()}
const segment=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-Hant',{granularity:'grapheme'}):null;
const split=t=>segment?Array.from(segment.segment(t),a=>a.segment):Array.from(t);
function wrap(text,width,s){
 font(s);let lines=[];
 for(let part of text.split('\n')){
  let line='';
  for(let unit of part.match(/[A-Za-z0-9'’_-]+|[^A-Za-z0-9'’_-]+/gu)||[]){
   for(let u of (/^[A-Za-z0-9'’_-]/.test(unit)&&ctx.measureText(unit).width<=width?[unit]:split(unit))){
    if(line&&ctx.measureText(line+u).width>width){lines.push(line);line=''}line+=u
   }
  }lines.push(line)
 }return lines
}
function background(h){
 let base=canvasBase(),light=lightColor(base);
 box(0,0,W,h,0,base);
 if(p.wall==='none')return;
 ctx.save();ctx.globalAlpha=p.opacity/100;
 if(p.wall==='custom'){drawImg(getImage(p.bg),0,0,W,h);ctx.restore();return}
 let seed=501,rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
 if(p.wall==='sky'){
 for(let y=9;y<h;y+=36)for(let x=9;x<W;x+=36)glyph(['smile','chat','sticker','photo'][Math.floor(rand()*4)],x+(y%72===9?0:18),y,16,light?'#14234823':'#ffffff26',1.4);
 }else{
 let g=ctx.createLinearGradient(0,Math.max(0,h-620),0,h);
 g.addColorStop(0,base);g.addColorStop(.74,['#396967','#305286','#73543a','#774362','#505159','#b6dfd8','#b2ceeb','#dfc0a5','#efbad4','#c8b9eb','#b2ceeb',palette()[4]][p.theme]);g.addColorStop(1,base);box(0,0,W,h,0,g);
 for(let i=0;i<h*.31;i++)circle(rand()*W,rand()*h,rand()*1.05,light?'#fff9':'#edffff80');
 for(let j=0;j<4;j++){
 let fill=(p.theme===1?['#223960','#192e50','#13243e','#091831']:light?['#a5ccc6','#87b6b4','#6b9998','#406e76']:['#254b50','#183b42','#122d35','#0a222b'])[j];
 let ground=x=>h-145+j*39+23*Math.sin(x/64+2*j)+14*Math.cos(x/28-j)+9*Math.sin(x/18+3*j);
 ctx.beginPath();ctx.moveTo(0,h);for(let x=0;x<=W;x+=2)ctx.lineTo(x,ground(x));ctx.lineTo(W,h);ctx.fillStyle=fill;ctx.fill();
 for(let x=0;x<W;x+=2+rand()*6){let y=ground(x)+6,s=10+rand()*(10+j*j*6);ctx.beginPath();
 for(let t=0;t<5;t++){let r=s*(.06+t*.026),b=y-s*(1-t*.16);ctx.moveTo(x,b);ctx.lineTo(x-r,b+s*.42);ctx.lineTo(x+r,b+s*.42);ctx.closePath()}ctx.fill()}
 }
 }ctx.restore()
}
function mapPicture(x,y,w,h){
 ctx.save();box(x,y,w,h,0);ctx.clip();ctx.translate(x,y);box(0,0,w,h,0,'#e4e8e6');ctx.rotate(-.26);
 box(25,36,98,58,6,'#b0dfbd');box(172,126,80,62,7,'#bde2ca');
 for(let i=-30;i<300;i+=32)box(i,-5,5,240,0,'#fff');
 for(let i=1;i<230;i+=27)box(-50,i,360,4,0,'#fff');
 ctx.beginPath();ctx.moveTo(136,-10);ctx.bezierCurveTo(240,42,46,69,90,207);ctx.lineWidth=24;ctx.strokeStyle='#90d7f5';ctx.stroke();
 box(-50,84,400,8,0,'#ffe1a2');ctx.restore();
 ctx.save();ctx.translate(x+w/2,y+h/2+9);ctx.beginPath();ctx.moveTo(0,3);ctx.bezierCurveTo(-44,-42,44,-42,0,3);ctx.fillStyle='#ef4f48';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();circle(0,-18,5,'white');ctx.restore()
}
function layout(list=messages()){
 barH=p.header?(p.statusBar?80:50):p.statusBar?30:0;footH=p.footer?57:0;
 if(p.inbox){if(p.header)barH+=45;return inboxLayout(list)}
 const sources=new Map(dialogMessages().filter(m=>m.type!=='date').map(m=>[m.key,m]));
 let y=14;rows=[];let prev=null;
 for(let m of list){
 let mine=m.from===p.me,group=p.mode==='group',same=prev&&prev.type!=='date'&&prev.from===m.from&&prev.time===m.time&&p.merge;
 let name=!mine&&group&&p.names&&!same, off=name?21:0;
 let x=mine?0:p.avatars?56:13,w=226,h=70,lines=[],img=getImage(m.media),s=p.size,lh=Math.ceil(s*1.45);
 if(m.type==='text'){
 lines=richLines(m.body,s);w=Math.max(36,Math.ceil(Math.max(...lines.map(l=>l.width)))+24);h=lines.length*lh+15
 }else if(m.type==='date'){w=340;h=26;x=25;off=0}
 else if(m.type==='sticker'||m.type==='photo'){
 let max=m.type==='sticker'?p.sticker:228,ratio=img?img.naturalWidth/img.naturalHeight:1;
 w=Math.min(max,(m.type==='photo'?300:max)*ratio);h=Math.max(38,w/ratio);if(m.type==='photo'){w=Math.max(32,w+8);h+=8}
 }else if(m.type==='loc'){lines=wrap(m.body.trim(),202,14);h=106+8+lines.length*20+8+32}
 else if(m.type==='voice'){w=202;h=43}
 else if(m.type==='gift'){lines=wrap(m.title||'送你一份禮物',172,15);h=166+20*lines.length}
 else if(m.type==='pay'){h=112}
 else if(m.type==='call'){w=191;h=65}
 else if(m.type==='file'){h=m.detail?83:72}
 const quote=m.type==='text'&&m.reply?quoteInfo(sources.get(m.reply)):null;
 if(quote){w=Math.max(w,quote.width);h+=58}
 if(mine&&m.type!=='date')x=W-w-14;
 if(rows.length)y+=same&&m.type!=='date'?Math.max(1,Math.round(p.gap*5/13)):p.gap;
 rows.push({quote,m,x,y:y+off,top:y,w,h,lines,img,mine,same,name,lh});y+=off+h;prev=m
 }
 bodyH=Math.max(604,y+18);H=barH+bodyH+footH
}
function headerDraw(){
 const [,,bar,,,fg]=palette();box(0,0,W,barH,0,bar);
 if(p.statusBar){
 drawStatus(fg,bar);
 }
 if(p.header){
 if(p.inbox)return inboxHeader(fg,palette()[7],palette()[8]);
 let cy=barH-25;glyph('left',9,cy-12,24,fg,2.2);
 const suffix=p.mode==='group'&&p.count?' ('+groupSize()+')':'';
 font(18,700,'title');const available=208-ctx.measureText(suffix).width;
 const width=label(roomName(),42,cy+1,18,fg,700,'left',available,'title');
 if(suffix)label(suffix,42+width,cy+1,18,fg,700,'left',undefined,'title');
 ['search','call','menu'].forEach((k,i)=>glyph(k,266+i*43,cy-10,21,fg,2))
 }
}
function footerDraw(){
 let [,,bar,inc,,fg,,mut]=palette();
 box(0,0,W,57,0,bar);if(p.inbox)return inboxFoot(fg,mut,palette()[8]);['plus','camera','photo'].forEach((k,i)=>glyph(k,11+36*i,17,23,fg));
 box(118,11,226,35,18,inc);const inputInk=p.theme===11?contrastInk(inc,mut):mut;label('Aa',133,30,16,inputInk);glyph('smile',312,17,22,inputInk);glyph('mic',355,16,24,fg)
}
function bodyDraw(start=0,end=bodyH){
 const [,base,bar,inc,out,fg,ofg,sub,accent]=palette();
 const light=lightColor(canvasBase());
 const auto=p.theme!==11&&p.wall==='none'&&p.solid&&light!==lightColor(base);
 const nick=palette()[11]||(auto?(light?'#172c46':'#f2f6ff'):fg),meta=palette()[12]||(auto?(light?'#45556a':'#cbd9ec'):sub);
 if(p.inbox)return inboxBody(start,end);
 background(bodyH);
 for(let r of rows){
 let {m,x,y,w,h,mine,name,same,img,lines,lh}=r;
 if(y+h<start||r.top>end)continue;
 if(m.type==='date'){
 font(12,500);let width=Math.min(345,ctx.measureText(m.body).width+27);
 box((W-width)/2,y,width,h,13,'#00000047');label(m.body,W/2,y+h/2+1,12,'#fff',500,'center',width-18);continue
 }
 let a=person(m.from),c=mine?out:inc,t=mine?ofg:(palette()[9]||fg);
 if(!mine&&p.avatars&&!same)drawImg(getImage(a.pic),11,r.top,36,36,18);
 if(name){ctx.save();ctx.shadowColor=!light?'#0009':'#fff';ctx.shadowBlur=3;label(a.name+(p.ids&&a.id?'  @'+a.id:''),x+2,r.top+9,13,nick,600,'left',290,'title');ctx.restore()}
 let tx=mine?x-7:x+w+7,side=mine?'right':'left';
 ctx.save();ctx.shadowColor=!light?'#000b':'#fff';ctx.shadowBlur=3;
 if(p.times)label(clock(m.time),tx,y+h-7,11,meta,400,side,Math.max(16,mine?tx-5:W-tx-5),'time');
 if(mine&&m.read&&p.reads)label('已讀'+(p.mode==='group'?' '+Math.min(readLimit(),m.n):''),tx,y+h-(p.times?21:7),11,meta,400,side,Math.max(16,mine?tx-5:W-tx-5),'time');ctx.restore();
 if(m.type==='sticker'){drawImg(img,x,y,w,h,0,true);continue}
 box(x,y,w,h,bubbleCorners(mine,same),c);
 if(m.type==='text'){if(r.quote)drawQuote(r,t);drawRich(lines,x,y+(r.quote?58:0),lh,t,mine);continue}
 if(['gift','voice','photo'].includes(m.type)){extraCard(r,c,t);continue}
 ctx.save();ctx.clip();
 if(m.type==='loc'){
 if(img)drawImg(img,x,y,w,106);else mapPicture(x,y,w,106);
 lines.forEach((l,i)=>label(l,x+12,y+124+20*i,14,t));box(x,y+h-32,w,1,0,t+'28');glyph('loc',x+12,y+h-24,16,t);label(m.title||'位置資訊',x+33,y+h-15,12,t,600,'left',168);glyph('right',x+w-23,y+h-23,15,t)
 }else if(m.type==='pay'){
 glyph('pay',x+13,y+12,20,t);label(m.title||'轉帳',x+40,y+23,14,t,600,'left',168);label(m.currency+' '+m.amount,x+14,y+57,23,t,700,'left',202);
 box(x,y+h-33,w,1,0,t+'28');label(m.status,x+14,y+h-16,13,t,500);glyph('right',x+w-24,y+h-25,16,t)
 }else{
 let call=m.type==='call';box(x+11,y+(h-44)/2,44,44,call?22:9,t+'1d');
 glyph(call?(m.video?'video':'call'):'file',x+21,y+h/2-12,24,call&&m.status==='未接來電'?'#ff665b':t);
 label(call?(m.video?'視訊通話':'語音通話'):m.title,x+66,y+h/2-(m.detail&&!call?18:9),15,t,600,'left',w-77);
 ctx.globalAlpha=.77;label(call?(m.status==='已接聽'?m.body:m.status):'檔案大小：'+m.body,x+66,y+h/2+(m.detail&&!call?3:12),12,t,400,'left',w-76);
 if(!call&&m.detail)label(m.detail,x+66,y+h/2+21,12,t,400,'left',w-76)
 }ctx.restore()
 }
}

function quoteInfo(source){
 const a=source&&person(source.from);
 const name=a?.name||'原訊息無法顯示',body=a?summary(source).replace(/\s+/g,' ').trim().slice(0,180):'已刪除或不在此對話中';
 font(13,600,'title');const w=ctx.measureText(name).width;
 font(13,400,'message');
 return {name,body,pic:a?.pic,width:Math.ceil(Math.min(237,Math.max(144,64+w,64+ctx.measureText(body).width)))}
}
function drawQuote({quote:q,x,y,w},ink){
 ctx.save();
 circle(x+27,y+29,15,ink+'21');
 drawImg(getImage(q.pic),x+12,y+14,30,30,15);
 label(q.name,x+51,y+20,13,ink,600,'left',w-63,'title');
 ctx.globalAlpha=.7;label(q.body,x+51,y+39,13,ink,400,'left',w-63,'message');
 ctx.globalAlpha=.15;box(x,y+57,w,1,0,ink);ctx.restore()
}
function bubbleCorners(mine,same){
 const r=p.round, facing=same?r:0;
 return mine?[r,facing,r,r]:[facing,r,r,r]
}
