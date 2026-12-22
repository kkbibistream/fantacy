const cvs=$('map'),ctx=cvs.getContext('2d'),marks=$('marks'),world=$('world'),loadImage=src=>{let im=new Image;im.src=imageSource(src);return im},atlas=loadImage('land.webp'),actors=loadImage('actors.webp'),tex=loadImage('texture.webp')
const cropPics=['sprout','berry','blue'].map(i=>loadImage(icons[i])),sprites=[],H=124,W=160,minmax=(x,a,b)=>Math.min(b,Math.max(a,x))
let cam={x:0,y:0,z:1},cw,ch,baseZoom,scale=1,prepared=false,hide=false,discover=null,effect=0,walking=null,drag=null,lastDraw=0,clouds=[],dpr=1,dirty=true,autoFit=true,hot=null,oldMarks='',snapped=false
function xy(id){let [q,r]=id.split(',').map(Number);return [320*q+160*r,186*r]}
function screen(id){let [x,y]=xy(id);return [(x-cam.x)*cam.z+cw/2,(y-cam.y)*cam.z+ch*.505]}
function resize(){
cw=innerWidth;ch=innerHeight;dpr=Math.min(1.5,devicePixelRatio);cvs.width=cw*dpr;cvs.height=ch*dpr;ctx.imageSmoothingEnabled=false
baseZoom=Math.min(cw/(cw<650?498:724),ch/513)
if(autoFit)fit();else cam.z=minmax(cam.z,.16,baseZoom*2.3)
dirty=true}
function fit(){let pts=ids().map(xy),ax=pts.map(p=>p[0]),ay=pts.map(p=>p[1]),l=Math.min(...ax),r=Math.max(...ax),u=Math.min(...ay),d=Math.max(...ay)
cam={x:(l+r)/2,y:(d+u)/2,z:Math.min(baseZoom,(cw*.94)/(r-l+410),(ch*.77)/(d-u+385))};dirty=true;autoFit=true}
function focusTile(id,close=false){let [x,y]=xy(id);cam.x=x;cam.y=y;if(close)cam.z=baseZoom;dirty=true;autoFit=false}
function zoom(f,x=cw/2,y=ch*.505){let orig=cam.z;cam.z=minmax(orig*f,.04,baseZoom*2.4);cam.x+=(x-cw/2)*(1/orig-1/cam.z);cam.y+=(y-ch*.505)*(1/orig-1/cam.z);autoFit=false;dirty=true}
const corners=[[0,-124],[160,-62],[160,62],[0,124],[-160,62],[-160,-62]]
function hex(c,k=1){c.beginPath();for(let [x,y] of corners)c.lineTo(x*k,y*k);c.closePath()}
function rect(i){
if(i>=16)return [[65,0,447,611],[696,0,395,616],[20,616,435,638],[463,625,791,629]][i-16]
let r=Math.floor(i/4),c=i%4
let div=[[0,316,615,939,1254],[0,317,638,935,1254],[0,310,630,936,1254],[0,310,624,930,1254]][r],hor=[0,315,631,928,1254]
return [div[c],hor[r],div[c+1]-div[c],hor[r+1]-hor[r]]}
function generate(){
for(let i=0;i<20;i++){
let a=document.createElement('canvas'),[x,y,w,h]=rect(i);a.height=i>=16&&i<19?64:120;a.width=Math.round(a.height*w/h)
let c=a.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(i<16?atlas:actors,x,y,w,h,0,0,a.width,a.height)
let data=c.getImageData(0,0,a.width,a.height);for(let j=3;j<data.data.length;j+=4){let u=(j>>2)%a.width,v=Math.floor((j>>2)/a.width);if(data.data[j]<100||u<1||v<1||u>=a.width-1||v>=a.height-1)data.data[j]=0;else data.data[j]=255}
c.putImageData(data,0,0);sprites[i]=a}
for(let i=0;i<5;i++){
let a=document.createElement('canvas');a.width=328;a.height=330
let c=a.getContext('2d');c.drawImage(landform('10000,'+i,{type:i}),0,0);c.translate(164,128)
for(let [asset,u,v,h] of [[[0,-22,32,115],[2,58,31,48]],[[0,-62,23,96],[1,8,32,131],[1,58,55,95]],[[13,-37,30,90]],[[3,-45,26,96],[3,44,47,70]],[[2,-40,25,87],[2,45,39,72]]][i])sprite(asset,u,v,h,true,false,c)
sprites[21+i]=a}
prepared=true;dirty=true;document.body.classList.remove("loading");hud()}
function sprite(i,x,y,h,shadow=true,flip=false,c=ctx){
let im=sprites[i],w=Math.round(im.width*h/im.height)
if(shadow){c.fillStyle='#1d382b55';c.beginPath();c.ellipse(x+3,y-3,w*.44,h*.106,0,0,7);c.fill()}
c.save();c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.drawImage(im,-Math.floor(w/2),-Math.round(h),w,Math.round(h));c.restore()}
function material(c,i,x,y,w,h){
let a=tex.width*.5,b=tex.height*.5
c.drawImage(tex,(i%2)*a+6,Math.floor(i/2)*b+6,a-12,b-12,x,y,w,h)}
let terrainCache=new Map()
function landform(id,t){
let road=adjacent(id).map(k=>Number(!!s.tiles[k]&&(s.tiles[k].parent===id||t.parent===k||(!s.tiles[k].parent&&!t.parent))))
let sides=adjacent(id).map(k=>s.tiles[k]?1:0),key=id+'|'+sides.join('')+road.join('')+'|'+t.type+'|'+(t.build||'')
if(terrainCache.has(key))return terrainCache.get(key)
if(terrainCache.size>150)terrainCache.clear()
let tile=document.createElement('canvas');tile.width=328;tile.height=340;let c=tile.getContext('2d');c.translate(164,128);c.imageSmoothingQuality='high'
let a=id.split(',').map(Number),r=(a[0]*937+a[1]*427+7591)&65535
function random(){r=(r*16807)%2147483647;return r/2147483647}
for(let i=1;i<3;i++){
if(sides[i])continue
let [x,y]=corners[i+1],[u,v]=corners[i+2];c.save();c.beginPath();c.moveTo(x,y-2);c.lineTo(u,v-2);c.lineTo(u,v+59);c.lineTo(x,y+59);c.closePath();c.clip()
material(c,1,-160,-60,320,251);c.fillStyle=i===1?'#2335565a':'#23355624';c.fillRect(-161,-124,322,330)
let m=(v-y)/(u-x),dy=55/(1+m*m),grad=c.createLinearGradient(x,y,x-m*dy,y+dy);grad.addColorStop(0,'#86b6ea00');grad.addColorStop(.66,'#bbd9f424');grad.addColorStop(1,'#c4e1ff90');c.fillStyle=grad;c.fillRect(-161,-124,322,338);c.restore()}
c.save();hex(c,1.003);c.clip();material(c,0,-164,-128,328,256)
if(t.type===1||t.type===3||t.type===4){c.fillStyle=['','#25715a59','','#a6805280','#ffba5938'][t.type];c.fillRect(-163,-126,326,252)}
let isWater=t.type===2
if(isWater){c.save();c.beginPath()
for(let z=0;z<126;z++){let t=z*.05,d=1+Math.sin(3*t+.6)*.062+Math.cos(5*t+1)*.054+Math.cos(7*t)*.038
c.lineTo(Math.round(22+112*Math.cos(t)*d),Math.round(75*Math.sin(t)*d-9*Math.cos(t)))}c.closePath()
adjacent(id).forEach((n,i)=>{if(s.tiles[n]?.type===2){let [x,y]=corners[(i+1)%6],[u,v]=corners[(i+2)%6];c.moveTo(30,0);c.lineTo(x*1.13,y*1.13);c.lineTo(u*1.13,v*1.13);c.closePath()}})
c.lineWidth=12;c.strokeStyle='#839a41';c.stroke();c.lineWidth=7;c.strokeStyle='#f6de8c';c.stroke();c.clip();material(c,2,-164,-128,328,256)
c.lineWidth=9;c.strokeStyle='#dcfff981';c.stroke()
for(let k=0;k<19;k++){
let x=(k<10?-45:73)+random()*43,y=(k<10?43:-48)+random()*22
c.fillStyle='#418760';c.beginPath();c.ellipse(x,y,6,4,0,0,6.2);c.fill()
c.fillStyle='#a0cb5d';c.fillRect(x-4,y-3,7,3)
if(k%4===1){c.fillStyle='#ff9da5';c.fillRect(x-3,y-6,6,4);c.fillStyle='#ffefe3';c.fillRect(x-1,y-8,3,4)}
}c.restore()
for(let j=0;j<17;j++){let x=-82+random()*22,y=40+random()*11;c.fillStyle=j%2?'#4e963b':'#90b338';c.fillRect(x,y,2,-random()*16-6)}
}
if(!isWater){
c.save();c.beginPath()
for(let i=0;i<6;i++){
let [x,y]=directions[i],xx=x*160+y*80,yy=y*93
if(!road[i]&&!(id===home&&i===1&&N()===1))continue
let p=new Path2D();p.moveTo(0,0);p.quadraticCurveTo(xx*.4+10,yy*.65+8,xx,yy)
c.lineCap='round';c.lineWidth=19;c.strokeStyle='#dfb873';c.stroke(p)
for(let j=0;j<60;j++){let z=random(),l=1-z;c.rect(2*z*l*(xx*.4+10)+z*z*xx+random()*24-12,2*z*l*(yy*.65+8)+z*z*yy+random()*22-11,4,4)}
}
c.moveTo(52,0);for(let k=0;k<64;k++){let z=k*.1,d=1+Math.sin(z*4+.2)*.08+Math.cos(z*7)*.049;c.lineTo((t.build?55:35)*d*Math.cos(z),(t.build?32:21)*d*Math.sin(z))}c.closePath();c.clip();material(c,3,-161,-124,322,248);c.restore()}
for(let j=0;j<(t.type===4?230:32);j++){
let x=Math.floor(random()*320)-160,y=Math.floor(random()*238)-119;if(isWater&&x>-75||Math.abs(x)<55&&Math.abs(y)<33)continue
c.fillStyle='#618d37';c.fillRect(x,y,2,4);c.fillStyle=['#fdf6aa','#fffcda','#ff8a99','#fff'][j%4];c.fillRect(x-1,y-1,4,2);c.fillRect(x,y-2,2,4)}
for(let i=0;i<6;i++){
let [x,y]=corners[(i+1)%6],[u,v]=corners[(i+2)%6];c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=sides[i]?'#fffad372':'#fffabd';c.lineWidth=sides[i]?1.2:4;c.stroke()}
c.restore()
for(let i=1;i<3;i++)if(!sides[i]){
let [x,y]=corners[i+1],[u,v]=corners[i+2];for(let j=0;j<160;j+=2){let k=j/160;c.fillStyle=['#9bc143','#609036','#428145'][j%3];c.fillRect(x+k*(u-x)-1,y+k*(v-y),3,2+random()*6)}}
terrainCache.set(key,tile);return tile}
function mist(id){
ctx.save();let [x,y]=xy(id);ctx.translate(x,y)
hex(ctx,.977);ctx.fillStyle=hot===id?'#fffbd28c':'#effbff4d';ctx.fill()
ctx.strokeStyle=hot===id?'#fffbc4':'#ffffffdf';ctx.lineWidth=2/cam.z;ctx.setLineDash([8/cam.z,6/cam.z]);ctx.stroke();ctx.restore()}
function bounds(id,range=230){let [x,y]=screen(id);return x>-range*cam.z&&x<cw+range*cam.z&&y>-range*cam.z&&y<ch+range*cam.z}
function nodes(){
let b=border(),z=cam.z,key=[hide,z,cam.x,cam.y,cw,ch,N(),...ids().filter(n=>s.tiles[n].ripe<=now())].join('|')
if(oldMarks===key)return;oldMarks=key
marks.innerHTML='';if(hide)return
let nearest=b.reduce((a,k)=>dist(k)>dist(a)?k:a,b[0])
function node(id,ready=false){
let [x,y]=screen(id)
if(!ready){
let origin=adjacent(id).filter(n=>s.tiles[n]).map(screen).sort((a,b)=>Math.hypot(a[0]-cw/2,a[1]-ch/2)-Math.hypot(b[0]-cw/2,b[1]-ch/2))[0]
let dx=x-origin[0],dy=y-origin[1],pad=z<.68?17:25
let rects=['task','dock','top','zooms','night','guide'].map(i=>$(i).getBoundingClientRect()).filter(q=>q.width>0)
let k=0
while(k<.38&&(x<pad||x>cw-pad||y<pad||y>ch-pad||rects.some(q=>x>=q.left-pad&&x<=q.right+pad&&y>=q.top-pad&&y<=q.bottom+pad))){
 x-=dx*.04;y-=dy*.04;k+=.04
}
}
if(x<0||x>cw||y<0||y>ch)return
let el=document.createElement('button')
el.className='node'+(ready?' ready':z<.68?' tiny':'')+(nearest===id?' focus':'')
el.style.left=x+'px';el.style.top=(y-(ready?82*z:0))+'px'
let i=adjacent(id).findIndex(k=>s.tiles[k])
el.title=ready?'收成':bear[approach(id)]+'方迷霧 ('+id+')';el.setAttribute('aria-label',el.title)
if(ready)el.innerHTML='<img src="'+icons.wheat+'" alt="">';else el.textContent='＋'
el.onclick=e=>{if(!snapped||e.detail===0)ready?reap(id):explore(id)}
marks.append(el)}
b.forEach(k=>node(k));ids().forEach(k=>{if(s.tiles[k].ripe<=now())node(k,true)})}
function render(time){
ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,ch);if(!prepared)return
ctx.save();ctx.translate(cw/2-cam.x*cam.z,ch*.505-cam.y*cam.z);ctx.scale(cam.z,cam.z)
if(!hide)for(let id of border())if(bounds(id))mist(id)
let list=ids().filter(k=>bounds(k)).sort((a,b)=>xy(a)[1]-xy(b)[1]),objects=[]
for(let id of list){
let [x,y]=xy(id),t=s.tiles[id]
ctx.save();ctx.translate(x,y);ctx.drawImage(landform(id,t),-164,-128)
if(hot===id&&!hide){hex(ctx,.985);ctx.lineWidth=2/cam.z;ctx.strokeStyle='#fffbba';ctx.stroke()}
if(t.type==2){for(let j=0;j<13;j++){ctx.fillStyle='#fff9';ctx.fillRect(-50+j*13,-29+j*7%63,5+4*Math.sin(time/510+j),1.5)}}
ctx.restore()
function add(i,u,v,h,flip=false){objects.push([i,u+x,v+y,h,true,flip])}
if(id===home){add(0,-99,-14,103);add(1,98,-26,87);add(1,128,-11,60);add(2,-122,24,35);add(3,116,38,35);add(2,79,64,24);add(2,-78,62,25);add(3,-123,-6,26)}
else {
if(t.type===1){for(let a of [[1,-84,-31,82],[0,-116,10,75],[1,83,-27,100],[1,123,0,72],[0,-65,58,50],[1,35,-58,84]])add(...a)}
if(t.type===3){add(3,-79,-14,85);add(3,84,-32,75);add(3,110,38,47);add(1,-108,29,52)}
if(t.type===2){add(1,-105,-10,87);add(3,117,-21,35);add(2,-112,35,34)}
if(t.type===0||t.type===4){let sign=(x/160+y/186+s.seed)%2===0?1:-1
add(0,sign*95,-9,74+Math.abs(x+y)%30);add(2,-sign*110,26,34);add(3,sign*125,29,26);if(t.type===4){add(2,-sign*64,-39,47);add(2,sign*67,51,38)}}}
if(t.build){
let i=builds[t.build][1],h=({farm:78,garden:96,camp:84,house:112,farmstead:120,estate:130,palace:151,castle:153,dock:81,mill:120,village:123})[t.build]||105
if(t.build==='farm'){if(!t.ripe){
ctx.save();ctx.translate(x,y);ctx.transform(1,.18,-.48,1,0,-11)
ctx.fillStyle='#754124';ctx.fillRect(-45,-26,90,54)
for(let j=0;j<6;j++){ctx.fillStyle='#a36537';ctx.fillRect(-44,-25+j*8,88,7);ctx.fillStyle='#ca8750';ctx.fillRect(-44,-25+j*8,88,3)
for(let k=0;k<13;k++){ctx.fillStyle=k%3?'#ecad60':'#814823';ctx.fillRect((k*43+j*11)%82-41,-25+j*8+k%5,3,1)}}
for(let j=0;j<5;j++){let a=j*22-45;ctx.fillStyle='#6e3820';ctx.fillRect(a,-41,5,18);ctx.fillStyle='#f0ae5b';ctx.fillRect(a,-41,4,3);ctx.fillStyle='#c67735';ctx.fillRect(a,-36,j===4?3:22,4)}
ctx.restore()}else if(t.ripe>now())h=46}
if(t.build==='farm'&&t.ripe&&t.crop>0){
ctx.fillStyle='#976135';ctx.fillRect(x-46,y-35,96,54)
for(let j=0;j<8;j++)ctx.drawImage(cropPics[t.ripe<=now()?t.crop:0],x-45+j%4*23,y-45+Math.floor(j/4)*29,26,26)
}else if(t.build!=='farm'||t.ripe)add(i,t.build==='dock'?-47:t.build==='camp'?-32:0,8,h)
if(t.build==='camp')add(12,3,43,32+Math.sin(time/175)*1.6)
if(t.build==='farmstead')add(14,70,47,52)
}
if(t.deco!=null)add(t.deco,t.side?84:-85,49,t.deco===0?80:41)
if(t.type===2&&s.boat===id)add(17,0,6,43)
}
let [hx,hy]=xy(s.pos)
if(walking){let f=Math.min(1,(time-walking.start)/walking.duration);let v=f*(walking.path.length-1),j=Math.floor(v),[x,y]=xy(walking.path[j]||s.pos),[xx,yy]=xy(walking.path[j+1]||s.pos);hx=x+(xx-x)*(v-j);hy=y+(yy-y)*(v-j)+Math.abs(Math.sin(time/54))*-3;if(f>=1)walking=null}
let lead=s.team[0],stand=s.tiles[s.pos].type===2?-86:38
objects.push([lead+16,hx+stand,hy+41,54+Math.sin(time/710)*.8,true,stand>0])
objects.sort((a,b)=>a[2]-b[2]);for(let a of objects)sprite(...a)
if(discover){
 let f=(time-discover.start)/1300
 if(f>=1)discover=null
 else{
 let [xx,yy]=xy(discover.id)
 ctx.save();ctx.translate(xx,yy)
 for(let j=0;j<12;j++){
 let dx=Math.cos(j*Math.PI/6)*(70+f*147),dy=Math.sin(j*Math.PI/6)*(61+f*100)-f*45
 let mist=ctx.createRadialGradient(dx,dy,0,dx,dy,141)
 mist.addColorStop(0,'#f4fcff');mist.addColorStop(.58,'#d9f4ffb0');mist.addColorStop(1,'#eafcff00')
 ctx.globalAlpha=Math.max(0,1-f)**1.6;ctx.fillStyle=mist;ctx.fillRect(dx-141,dy-141,282,282)
 }
 ctx.restore()
 }
}
ctx.restore()
let hr=hour();if(hr<6||hr>=18){ctx.fillStyle=hr<5||hr>=20?'#24386b69':'#ff983836';ctx.fillRect(0,0,cw,ch)}
for(let i=0;i<42;i++){
ctx.fillStyle='rgba(255,255,184,'+(.55+.4*Math.sin(i+time/608))+')'
let x=(i*149+time*.017)%(cw+10),y=ch*.32+i*61%(ch*.68)+Math.sin(time/1300+i)*15;ctx.fillRect(x,y,2.6,2.6)}
if(effect>time){let f=1-(effect-time)/15300;sprite(19,-145+(cw+300)*f,ch*(.31+.06*Math.cos(f*10)),Math.min(188,cw*.29),false)}
nodes()}
function frame(time){if(dirty||time-lastDraw>(walking||effect>time?32:100)){render(time);lastDraw=time;dirty=false}requestAnimationFrame(frame)}
function atPoint(x,y){
let u=(x-cw/2)/cam.z+cam.x,v=(y-ch*.505)/cam.z+cam.y
let r=Math.round(v/186),q=Math.round((u-r*160)/320),id=[q,r].join(',')
return [id,...adjacent(id)].find(k=>{let [a,b]=xy(k);return Math.abs(a-u)<=160&&Math.abs(b-v)+Math.abs(a-u)*62/160<=124})}
function walk(id){
let queue=[[s.pos]],visited=new Set()
for(let path of queue){let last=path.at(-1);if(last===id){if(path.length>1)walking={path,start:performance.now(),duration:Math.min(2000,350*path.length)};break}if(visited.has(last))continue;visited.add(last);for(let n of adjacent(last))if(s.tiles[n]&&!visited.has(n))queue.push([...path,n])}
s.pos=id;save();dirty=true}
const fingers=new Map()
world.addEventListener('pointerdown',e=>{fingers.set(e.pointerId,[e.clientX,e.clientY]);snapped=false;drag={x:e.clientX,y:e.clientY,a:cam.x,b:cam.y};if(e.target===cvs)cvs.setPointerCapture(e.pointerId)})
world.addEventListener('pointermove',e=>{
if(!drag){hot=atPoint(e.clientX,e.clientY);return}
if(!fingers.has(e.pointerId))return
let last=[...fingers.values()];fingers.set(e.pointerId,[e.clientX,e.clientY])
if(fingers.size===2){let span=([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1]);zoom(span([...fingers.values()])/Math.max(1,span(last)));snapped=true;drag.multi=true;return}
if(drag.multi)return
let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>6)snapped=true
if(snapped){cam.x=drag.a-dx/cam.z;cam.y=drag.b-dy/cam.z;dirty=true;autoFit=false}})
window.addEventListener('pointerup',e=>{
fingers.delete(e.pointerId);if(fingers.size)return
if(drag&&!snapped&&!drag.multi&&e.target===cvs&&!hide){let id=atPoint(e.clientX,e.clientY);if(s.tiles[id]){walk(id);tileMenu(id)}else if(free(id))explore(id)}
drag=null})
window.addEventListener('pointercancel',()=>{fingers.clear();drag=null})
world.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY)},{passive:false})
onresize=resize
