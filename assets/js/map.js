const cvs=$('map'),ctx=cvs.getContext('2d'),marks=$('marks'),world=$('world'),loadImage=src=>{let im=new Image;im.src=imageSource(src);return im},atlas=loadImage('land.webp'),actors=loadImage('actors.webp'),tex=loadImage('texture.webp')
const cropPics=['sprout','berry','blue'].map(i=>loadImage(icons[i])),sprites=[],H=124,W=160,minmax=(x,a,b)=>Math.min(b,Math.max(a,x))
let cam={x:0,y:0,z:1},cw,ch,baseZoom,scale=1,prepared=false,hide=false,discover=null,effect=0,walking=null,drag=null,lastDraw=0,clouds=[],dpr=1,dirty=true,autoFit=true,hot=null,oldMarks='',snapped=false
const extrasImg=loadImage('overlook.webp'),villagers=loadImage('folk.webp')
const ground=c=>c.y-c.alt
let roadCache=new Map(),roadKeys=new Set(),heights=[],terrainCache=new Map(),terrainOrder=[],frameMillis=0,activePath=[],guides=[],shadowHits=[]
function xy(id){return pxy(...center(id))}
function screen(id){let [x,y]=xy(id);return [(x-cam.x)*cam.z+cw/2,(y-cam.y)*cam.z+ch*.49]}
function resize(){cw=innerWidth;ch=innerHeight;dpr=Math.min(1.5,devicePixelRatio);cvs.width=cw*dpr;cvs.height=ch*dpr;ctx.imageSmoothingEnabled=false
baseZoom=Math.min(cw/(cw<650?478:757),ch/554);if(autoFit)fit();dirty=true}
function fit(){
let pts=ids().map(xy),ax=pts.map(p=>p[0]),ay=pts.map(p=>p[1]),l=Math.min(...ax),r=Math.max(...ax),u=Math.min(...ay),d=Math.max(...ay)
cam={x:(l+r)/2,y:(d+u)/2-8,z:Math.min(baseZoom,(cw*.95)/(r-l+440),(ch*.83)/(d-u+475))};dirty=true;autoFit=true}
function focusTile(id,close=false){let [x,y]=xy(id);cam.x=x;cam.y=y-6;if(close)cam.z=baseZoom;dirty=true;autoFit=false}
function zoom(f,x=cw/2,y=ch*.49){let orig=cam.z;cam.z=minmax(orig*f,.05,Math.max(baseZoom*2.6,2));cam.x+=(x-cw/2)*(1/orig-1/cam.z);cam.y+=(y-ch*.49)*(1/orig-1/cam.z);autoFit=false;dirty=true}
function corners(){let a=360*angles[s.tilt]/2;return [[0,-a],[180,-a/2],[180,a/2],[0,a],[-180,a/2],[-180,-a/2]]}
function hex(c,k=1){c.beginPath();for(let [x,y] of corners())c.lineTo(x*k,y*k);c.closePath()}
function sheet(im,n,start,H){
 for(let k=0;k<n*n;k++){
 let a=document.createElement('canvas'),cell=im.width/n,cc=a.getContext('2d',{willReadFrequently:true})
 a.width=a.height=H;cc.imageSmoothingQuality='high';cc.drawImage(im,(k%n)*cell+2,Math.floor(k/n)*cell+2,cell-4,cell-4,0,0,H,H)
 let data=cc.getImageData(0,0,H,H),pixels=data.data
 for(let j=3;j<pixels.length;j+=4) pixels[j]=pixels[j]<117?0:255
 // Remove stray pixels of adjoining objects where sprites touch the edge of their atlas cell.
 let seen=new Uint8Array(H*H),largest=[]
 for(let n=0;n<seen.length;n++){
 if(seen[n]||!pixels[n*4+3])continue
 let component=[n];seen[n]=1
 for(let i=0;i<component.length;i++){
 let l=component[i]
 for(let v of [-H-1,-H,-H+1,-1,1,H-1,H,H+1]){
 let m=l+v
 if(!seen[m]&&pixels[m*4+3]&&Math.abs(l%H-m%H)<2){seen[m]=1;component.push(m)}
 }}
 if(component.length>largest.length)largest=component
 }
 for(let i of largest)seen[i]=2
 for(let i=0;i<seen.length;i++)if(seen[i]!==2)pixels[i*4+3]=0
 cc.putImageData(data,0,0);sprites[start+k]=a
 }}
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
sheet(extrasImg,3,26,139);sheet(villagers,4,36,48)
for(let i=0;i<5;i++)sprites[21+i]=sprites[[0,30,27,26,2][i]]
setWorld();prepared=true;dirty=true;document.body.classList.remove("loading");hud()}
function sprite(i,x,y,h,shadow=true,flip=false,c=ctx){
let im=sprites[i],w=Math.round(im.width*h/im.height)
if(shadow){c.save();c.translate(x+3,y-3);c.scale(w*.48,h*.115);let fade=c.createRadialGradient(0,0,.15,0,0,1);fade.addColorStop(0,'#112a26aa');fade.addColorStop(1,'#172b2800');c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore()}
c.save();c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.drawImage(im,-Math.floor(w/2),-Math.round(h),w,Math.round(h));c.restore()}
function material(c,i,x,y,w,h){
let a=tex.width*.5,b=tex.height*.5
c.drawImage(tex,(i%2)*a+6,Math.floor(i/2)*b+6,a-12,b-12,x,y,w,h)}
function rnd(x,y=0){let a=Math.sin(x*127.1+y*311.7+10.6)*43758.54;return a-Math.floor(a)}
function polygon(c,a){c.beginPath();for(let p of a)c.lineTo(...p);c.closePath()}
function outline(c,a,ratio=1,offset=0){let y=ground(a);polygon(c,heights.map(([dx,dy])=>[a.x+dx*ratio,y+dy*ratio+offset]))}
function drawCell(c,a,x,y){
 let type=s.tiles[a.id].type,xx=a.x,yy=ground(a)
 for(let i of [1,2,3]){
 let b=cells[adjacent(a.key)[i]],depth=b?a.alt-b.alt:84+a.alt+Math.round(rnd(xx,a.u)*13)
 if(depth<=0)continue
 let [l,h]=heights[i-1],[m,k]=heights[i],x0=xx+l,x1=xx+m,y0=yy+h,y1=yy+k
 c.save()
 polygon(c,[[x0+.65,y0-1],[x1-.65,y1-1],[x1-.65,y1+depth+1],[x0+.65,y0+depth+1]]);c.clip()
 material(c,1,x1-12-Math.floor(33*rnd(a.u,a.v)),Math.min(y1,y0)-20-Math.floor(27*rnd(xx,a.v)),115,depth+84)
 let grad=c.createLinearGradient(0,Math.min(y0,y1),0,Math.max(y0,y1)+depth)
 grad.addColorStop(0,i===1?'#311b37a3':'#81532c4f');grad.addColorStop(.32,i===1?'#231f5069':'#37305609');grad.addColorStop(.65,b?'#2b335663':'#2b33567e');grad.addColorStop(1,b?'#15173575':'#c7e2f5fb')
 c.fillStyle=grad;c.fillRect(x1-2,Math.min(y0,y1)-1,x0-x1+4,depth+50)
 for(let j=0;j<=30;j++){let px=x0+(x1-x0)*j/30,py=y0+(y1-y0)*j/30,r=rnd(Math.floor(px*.5),Math.floor(py))
 c.fillStyle=a.water?'#def5ef':r>.4?'#658533':'#427339';c.fillRect(px,py-2,2,1+r*5)
 if(r>.89&&!a.water){c.fillStyle='#396135';c.fillRect(px,py,2,Math.min(depth,rnd(py,px)*21));c.fillStyle='#95bd3d';c.fillRect(px-2,py+3,4,4)}
 }
 c.restore()
 }
 c.save();outline(c,a,1.026);c.clip()
 let i=a.water?2:0
 material(c,i,x-227,y-222,454,434)
 c.fillStyle=a.water?'#0c526f33':['#a8cd3308','#33744a52','#99c27920','#7d63496b','#efde6b22','#639c782e'][type];c.fillRect(xx-37,yy-36,74,75)
 let neigh=adjacent(a.key)
 for(let j=0;j<6;j++){
 let n=cells[neigh[j]]
 if(n&&n.water===a.water&&a.alt===n.alt)continue
 let [dx,dy]=heights[(j+5)%6],[u,v]=heights[j];c.beginPath();c.moveTo(xx+dx,yy+dy);c.lineTo(xx+u,yy+v)
 c.strokeStyle=a.water?'#f4ffff':n?.water?'#ead498':n&&n.alt>a.alt?'#30443852':'#e4eb82'
 c.lineWidth=a.water?3:n?.water?7:n&&n.alt>a.alt?6:2.3;c.stroke()
 if(a.water||n?.water||!n||n.alt<a.alt)for(let t=0;t<20;t++){
 let r=rnd(a.u*9+t,j+a.v*17),amount=t/20,f=1-r*r*(a.water?.21:.19)
 let px=Math.round(xx+(dx+(u-dx)*amount)*f),py=Math.round(yy+(dy+(v-dy)*amount)*f)
 if(a.water){c.fillStyle=r>.8?'#b8f7e9b0':'#88dcd999';c.fillRect(px-2,py,3+3*r,1+Math.floor(r*1.6))}
 else{
 c.fillStyle=n?.water?(r>.44?'#dfc084':'#ffe3ac'):(r>.5?'#95bb37':'#9bcb44');c.fillRect(px-1,py-1,2+r*3,2)
 if(r>.76){c.fillStyle='#597e38';c.fillRect(px-1,py,2,2);c.fillStyle='#c9de5c';c.fillRect(px,py-2,1,3)}
 }}
 }
 if(!a.water)for(let j=0;j<(type===4?17:4);j++){let px=Math.round(xx+(rnd(xx+j,a.y)-.5)*56),py=Math.round(yy+(rnd(a.y,j+xx)-.5)*36)
 c.fillStyle='#608539';c.fillRect(px,py,1,3);c.fillStyle=['#ffdc79','#fffadc','#fa9693','#fff'][j%4];c.fillRect(px-1,py-2,3,2)}
 if(type===5&&!a.water&&!a.rock){
 let banks=a.neighbors.map(k=>cells[k]).filter(p=>p.water)
 for(let n of banks){
 let bx=(n.x+xx*1.4)/2.4,by=(ground(n)+yy*1.4)/2.4-6
 for(let j=0;j<9;j++){
 let dx=Math.round(bx+14*rnd(xx,j)-7),dy=Math.round(by+rnd(j,xx)*6-3)
 c.fillStyle=j%2?'#50926a':'#558843';c.fillRect(dx,dy-5,2,6)
 c.fillStyle=j%2?'#caef6e':'#f6c973';c.fillRect(dx,dy-7,2,3)
 }}
 }
 if(a.path){c.fillStyle='#bca87b';outline(c,a,.97);c.fill();for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){c.fillStyle=(i+j)%2?'#f3d8a2':'#d7c197';c.fillRect(xx-8+i*19,yy-5+j*12,17,10)}}
 c.restore()
}
function terrain(id){
 if(terrainCache.has(id))return terrainCache.get(id)
 let a=document.createElement('canvas');a.width=452;a.height=492;let c=a.getContext('2d'),[x,y]=xy(id)
 c.translate(226-x,235-y)
 for(let p of byLand[id].slice().sort((a,b)=>a.y-b.y))drawCell(c,p,x,y)
 if(terrainCache.size>140)terrainCache.delete(terrainCache.keys().next().value)
 terrainCache.set(id,a)
 return a}
function rebuild(){
 terrainCache.clear();roadKeys.clear();roadCache.clear();guides=[];activePath=[]
 let vectors=directions.map(k=>pxy(...k));heights=vectors.map(([x,y],i)=>[(x+vectors[(i+1)%6][0])/3,(y+vectors[(i+1)%6][1])/3])
 terrainOrder=ids().sort((a,b)=>xy(a)[1]-xy(b)[1]||xy(a)[0]-xy(b)[0])
 for(let [a,b] of links){
 let start=byLand[a].filter(c=>walkable(c.key)).sort((x,y)=>dist(x.local)-dist(y.local))[0],end=byLand[b].filter(c=>walkable(c.key)).sort((x,y)=>dist(x.local)-dist(y.local))[0]
 if(start&&end){let path=route(start.key,end.key);if(path.length<16&&path.length>1){activePath.push(path);for(let k of path)roadKeys.add(k)}}
 }
 oldMarks='';dirty=true;rebuild.last=revision
}
function pathDraw(path,ghost=false){
 let c=ctx,buffer,ox,oy,pts=path.map(k=>[cells[k].x,ground(cells[k])])
 if(!ghost){
 if(roadCache.has(path)){ctx.drawImage(...roadCache.get(path));return}
 let xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 ox=Math.floor(Math.min(...xs))-18;oy=Math.floor(Math.min(...ys))-18
 buffer=document.createElement('canvas');buffer.width=Math.ceil(Math.max(...xs))-ox+18;buffer.height=Math.ceil(Math.max(...ys))-oy+18
 c=buffer.getContext('2d');c.translate(-ox,-oy)
 }
 c.save();c.beginPath()
 for(let i=0;i<pts.length;i++){let [x,y]=pts[i],b=pts[i+1];if(i===0)c.moveTo(x,y);if(b)c.quadraticCurveTo(x,y,(b[0]+x)/2,(b[1]+y)/2);else c.lineTo(x,y)}
 c.lineJoin='round';c.lineCap='round';c.lineWidth=ghost?4:18;c.strokeStyle=ghost?'#fff89c':'#83652f77'
 if(ghost)c.setLineDash([1,8]);c.stroke()
 if(!ghost){
 c.lineWidth=16;c.strokeStyle='#d7ad66';c.stroke();c.lineWidth=12;c.strokeStyle='#e7bf7a';c.stroke()
 for(let i=0;i<pts.length;i++){
 let [x,y]=pts[i],p=pts[i-1]||pts[i],n=pts[i+1]||pts[i]
 for(let j=0;j<90;j++){
 let f=j/90,g=1-f,t=rnd(i,j),a=rnd(j,i+4)*6.28,d=rnd(j+1,i+2)*10
 let u=Math.round((x+p[0])*g*g/2+2*f*g*x+(n[0]+x)*f*f/2+Math.cos(a)*d)
 let v=Math.round((y+p[1])*g*g/2+2*f*g*y+(n[1]+y)*f*f/2+Math.sin(a)*d)
 c.fillStyle=d>8?(t>.6?'#98ba40':'#d5ad67'):(t>.5?'#ffdf90ad':'#b3884d99')
 c.fillRect(u,v,1+Math.round(t*2),1+(t>.78?1:0))
 }
 }
 roadCache.set(path,[buffer,ox,oy]);ctx.drawImage(buffer,ox,oy)}
 c.restore()
}
function mist(id){ctx.save();let [x,y]=xy(id);ctx.translate(x,y)
hex(ctx,.967);ctx.fillStyle=hot===id?'#fff9cf82':'#f0fbff3d';ctx.fill()
ctx.strokeStyle=hot===id?'#ffdf7c':'#ffffffbd';ctx.lineWidth=1.7/cam.z;ctx.setLineDash([7/cam.z,6/cam.z]);ctx.stroke();ctx.restore()}
function bounds(id,range=326){let [x,y]=screen(id);return x>-range*cam.z&&x<cw+range*cam.z&&y>-range*cam.z&&y<ch+range*cam.z}
function nodes(){
let b=border(),z=cam.z,key=[!!tool,grid,hide,z,cam.x,cam.y,cw,ch,N(),...ids().filter(n=>s.tiles[n].ripe<=now())].join('|')
if(oldMarks===key)return;oldMarks=key
marks.innerHTML='';if(hide||tool)return
let nearest=b.reduce((a,k)=>dist(k)>dist(a)?k:a,b[0])
function node(id,ready=false){
let [x,y]=screen(id);if(ready){let a=cells[s.tiles[id].anchor||keyAt(id)];x=(a.x-cam.x)*cam.z+cw/2;y=(ground(a)-cam.y)*cam.z+ch*.49}
if(!ready){
let origin=adjacent(id).filter(n=>s.tiles[n]).map(screen).sort((a,b)=>Math.hypot(a[0]-cw/2,a[1]-ch/2)-Math.hypot(b[0]-cw/2,b[1]-ch/2))[0]
let dx=x-origin[0],dy=y-origin[1],pad=z<.68?17:25
let rects=['task','dock','top','zooms','night','guide','angle'].map(i=>$(i).getBoundingClientRect()).filter(q=>q.width>0)
let k=0
while(k<.38&&(x<pad||x>cw-pad||y<pad||y>ch-pad||rects.some(q=>x>=q.left-pad&&x<=q.right+pad&&y>=q.top-pad&&y<=q.bottom+pad))){
 x-=dx*.04;y-=dy*.04;k+=.04
}
}
if(x<0||x>cw||y<0||y>ch)return
let el=document.createElement('button')
el.className='node'+(ready?' ready':z<.68?' tiny':'')+(nearest===id?' focus':'')
el.style.left=x+'px';el.style.top=(y-(ready?56*z:0))+'px'
let i=adjacent(id).findIndex(k=>s.tiles[k])
el.title=ready?'收成':bear[approach(id)]+'方迷霧 ('+id+')';el.setAttribute('aria-label',el.title)
if(ready)el.innerHTML='<img src="'+icons.wheat+'" alt="">';else el.textContent='＋'
el.onclick=e=>{if(!snapped||e.detail===0)ready?reap(id):explore(id)}
marks.append(el)}
b.forEach(k=>node(k));ids().forEach(k=>{if(s.tiles[k].ripe<=now())node(k,true)})}
function cascade(a,time){
 let x=a.x,y=ground(a)+13
 ctx.save()
 for(let j=0;j<15;j++){let dx=j-7
 ctx.fillStyle=['#2daac8cc','#81edeeef','#428acaeb','#50d6edcc'][j%4];ctx.fillRect(x+dx*2,y-9,2.3,91+Math.sin(time/154+j)*6)
 ctx.fillStyle='#deffffd4';ctx.fillRect(x+dx*2,y+(j*19+time*.088)%69,1.6,10)}
 for(let j=0;j<14;j++){ctx.fillStyle='#f6ffff85';ctx.beginPath();ctx.arc(x-20+j*3,y+78+4*Math.sin(time/250+j),7+Math.sin(time/110+j)*2,0,7);ctx.fill()}
 ctx.restore()}
function buildImage(o,time,items,preview=false){
 let a=cells[o.key];if(!a)return
 let id=o.id,t=s.tiles[id],k=o.kind,i=extras[k]?.[1]??builds[k][1],h=extras[k]?.[2]??({camp:85,house:128,farmstead:132,estate:156,palace:174,mill:139,sheep:101,lodge:135,dock:72,farm:94,garden:97,castle:138,village:157,ruin:102})[k]
 let space=footprint(o.key,k,o.turn).map(v=>cells[v]).filter(Boolean)
 let x=space.reduce((n,c)=>n+c.x,0)/space.length,y=space.reduce((n,c)=>n+ground(c),0)/space.length+h*.20
 if(!h)return
 if(k==='farm'&&!preview){
 if(!t.ripe||t.crop>0){ctx.save();ctx.translate(x,y-16);ctx.transform(1,.1,-.32,1,0,0)
 ctx.fillStyle='#774426';ctx.fillRect(-44,-26,88,54)
 for(let j=-2;j<=2;j++){ctx.fillStyle='#b4773f';ctx.fillRect(-43,j*10-4,86,7);ctx.fillStyle='#e09c56';ctx.fillRect(-41,j*10-4,80,2)}
 if(t.ripe)for(let j=0;j<8;j++)ctx.drawImage(cropPics[t.ripe<=now()?t.crop:0],-44+j%4*22,-39+Math.floor(j/4)*26,24,24)
 ctx.restore();return}
 if(t.ripe>now())h=55}
 if(k==='fort'){
 for(let i of [0,1,2,3,4,5]){let [q,r]=directions[i],p=pxy(q*3,r*3);items.push({i:11,x:x+p[0],y:y+p[1]-29,h:83,preview,tag:o})}
 }
 if(k==='farmstead'||k==='estate')items.push({i:14,x:x-63,y:y+6,h:60,preview,tag:o})
 if(k==='palace')items.push({i:34,x:x-73,y:y+12,h:75,preview,tag:o})
 items.push({i,x,y,h,preview,tag:o,flip:(o.turn||0)>=3})
}
function render(time){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,ch);if(!prepared)return
 if(rebuild.last!==revision)rebuild()
 if(!tool&&!P.open)step(Math.min(100,time-frameMillis),time)
 frameMillis=time
 ctx.save();ctx.translate(cw/2-cam.x*cam.z,ch*.49-cam.y*cam.z);ctx.scale(cam.z,cam.z)
 if(!hide&&!tool)for(let id of border())if(bounds(id))mist(id)
 let list=terrainOrder.filter(k=>bounds(k)),items=[],front=[]
 for(let id of list){let [x,y]=xy(id);ctx.drawImage(terrain(id),x-226,y-235)}
 for(let path of activePath)if(path.some(k=>bounds(cells[k].id)))pathDraw(path)
 for(let id of list){
 let t=s.tiles[id]
 for(let a of byLand[id]){
 let x=a.x,y=ground(a)
 if(a.water){if(t.type===5)silverWater(a,time);for(let j=0;j<4;j++){ctx.fillStyle='#f7ffffac';ctx.fillRect(x-18+j*8,y+Math.sin(time/510+j)*1.5+10-j*6,8+Math.sin(time/405+j)*5,1.3)}
 if(id===home&&a.local==='1,2'&&!cells['1,3'])cascade(a,time)}
 if(a.trail)items.push({i:31,x,y:y+6,h:55,minor:true})
 if(a.rock){items.push({i:a.rock[0],x,y:y+7,h:a.rock[1],key:a.key,flip:a.rock[0]===26&&rnd(a.x,a.u)>.5})}
 if(!a.water&&!a.rock&&!taken[a.key]&&!a.path&&!a.way&&!tool?.keys?.includes(a.key)&&!roadKeys.has(a.key)&&rnd(x,a.v)>.73)items.push({i:2,x:x+12,y:y+9,h:15+12*rnd(a.v,x),minor:true})
 if(grid||tool){
 let busy=taken[a.key]||a.rock||a.water||a.way
 ctx.fillStyle=busy?'#56383332':'#ffffff11';outline(ctx,a,.975);ctx.fill()
 ctx.strokeStyle=busy?'#542c259c':'#fffde6b0';ctx.lineWidth=1.1/cam.z;ctx.stroke()}
 }
 if(t.build)buildImage(mainItem(id),time,items)
 if(t.build==='camp')items.push({i:12,x:8,y:23,h:34+Math.sin(time/150)*2,minor:true})
 if(s.boat===id){let a=cells[t.anchor||keyAt(id)],x=a.x,y=ground(a)
 ctx.strokeStyle='#faefd4';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+8,y-19);ctx.lineTo(x+28,y+7);ctx.stroke()
 ctx.fillStyle='#e56a4d';ctx.fillRect(x+25,y+5+Math.sin(time/410)*2,7,6)}
 }
 for(let o of s.extras)if(bounds(cells[o.key].id))buildImage(o,time,items)
 for(let w of s.ways)if(w.keys.some(k=>bounds(cells[k].id)))drawWay(w)
 if(tool)previewLot(items,time)
 if(hero.queue.length)pathDraw([hero.key,...(hero.next?[hero.next]:[]),...hero.queue],true)
 if(!tool&&hover&&walkable(hover)&&!hide){ctx.strokeStyle='#ffffd3ad';ctx.lineWidth=2/cam.z;outline(ctx,cells[hover],.87);ctx.stroke()}
 for(let p of people){
 let a=cells[p.key],b=cells[p.next]||a,f=p.progress,x=a.x+(b.x-a.x)*f,y=deckY(a)+(deckY(b)-deckY(a))*f
 let moving=p.next!=null,work=!moving&&p.act!=='欣賞風景'&&p!==hero
 let i=p===hero?16+s.team[0]:36+p.kind*4+(moving?[1,0,3,0][Math.floor(time/164)%4]:work&&time%1800<800?2:0)
 items.push({i,x,y:y+6-(moving?Math.abs(Math.sin(time/113))*3:0),h:(p===hero?52:49)+Math.sin(time/580+p.turn)*.65,person:p,work,flip:p.flip})
 }
 items.sort((a,b)=>a.y-b.y);shadowHits=[]
 let heads=items.filter(o=>o.person)
 for(let obj of items){
 let {x,y,i,h,flip,person,preview}=obj,w=h*sprites[i].width/sprites[i].height
 if(grid||tool){if(!preview&&!person)ctx.globalAlpha=tool?.moving&&obj.tag?.key===tool.moving.key?0.23:.6}
 if(preview)ctx.globalAlpha=.72
 if(!person&&heads.some(head=>y>head.y+5&&y-h<head.y-5&&Math.abs(x-head.x)<w*.42))ctx.globalAlpha*=.6
 sprite(i,x,y,h,true,flip);if(obj.tag?.kind==='moonstone')glowStone(x,y,time);ctx.globalAlpha=1
 if(obj.work&&!tool){
 let a=person.kind,f=(time%1800)/1800,side=flip?-1:1
 if(a===3){
 let lake=cells[person.key].neighbors.map(k=>cells[k]).find(c=>c.water)
 if(lake){
 let tx=x+(lake.x-x)*.71,ty=y+(ground(lake)-y)*.82+Math.sin(time/240)
 ctx.beginPath();ctx.moveTo(x,y-21);ctx.lineTo(tx,ty);ctx.lineWidth=.85;ctx.strokeStyle='#fff9df';ctx.stroke()
 ctx.fillStyle='#f96848';ctx.fillRect(tx-2,ty-3,4,4);ctx.beginPath();ctx.ellipse(tx,ty,7+f*9,3+f*4,0,0,Math.PI*2);ctx.strokeStyle='#e1ffff96';ctx.stroke()
 }
 }else if(f<.54){
 ctx.fillStyle=['#8aeafe','#fff499','#ffdd79'][a]
 for(let j=0;j<5;j++){
 let u=x+side*(12+f*17)+Math.sin(j*7.51)*7*f,v=y-8+(a===0?1:-1)*f*(16+j*4)
 ctx.fillRect(u,v,2,2.5)
 }
 }}
 if(i===28&&(hour()<6||hour()>=18)){
 let glow=ctx.createRadialGradient(x,y-27,1,x,y-27,39);glow.addColorStop(0,'#ffbb3aa1');glow.addColorStop(1,'#ffba3b00');ctx.fillStyle=glow;ctx.fillRect(x-39,y-66,78,78)
 }
 if(!obj.minor)shadowHits.push({...obj,w})
 if(person===hero&&!hide&&!tool&&cam.z>.46){ctx.fillStyle='#fff4a6';ctx.strokeStyle='#80583d';ctx.lineWidth=1.2;let v=y-h-7+Math.sin(time/470)*2;polygon(ctx,[[x-5,v-6],[x+5,v-6],[x,v]]);ctx.fill();ctx.stroke()}
 }
 if(discover){
 let f=(time-discover.start)/1150
 if(f>=1)discover=null
 else{let [x,y]=xy(discover.id)
 for(let j=0;j<10;j++){
 let xx=x+Math.cos(j*.628)*(60+f*150),yy=y+Math.sin(j*.628)*(55+f*118)-f*65
 let m=ctx.createRadialGradient(xx,yy,0,xx,yy,147);m.addColorStop(0,'#f4fcff');m.addColorStop(1,'#eafcff00')
 ctx.globalAlpha=(1-f)**1.6;ctx.fillStyle=m;ctx.fillRect(xx-147,yy-147,294,294)
 }ctx.globalAlpha=1}}
 ctx.restore()
 let hr=hour();if(hr<6||hr>=18){ctx.fillStyle=hr<5||hr>=20?'#182e6175':'#ff982531';ctx.fillRect(0,0,cw,ch)}
 for(let i=0;i<45;i++){ctx.fillStyle='rgba(255,255,184,'+(.55+.4*Math.sin(i+time/608))+')';ctx.fillRect((i*149+time*.017)%(cw+10),ch*.32+i*61%(ch*.68)+Math.sin(time/1300+i)*15,2.6,2.6)}
 if(hr<6||hr>=18)for(let [id,name] of populations){
 if(name!=='精靈林地')continue
 let [x,y]=screen(id)
 for(let i=0;i<25;i++){
 let px=x+(Math.sin(i*17.76)*119+Math.sin(i+time/1360)*14)*cam.z,py=y+(Math.cos(i*13.21)*62-Math.sin(time/897+i)*7-41)*cam.z
 ctx.globalAlpha=.49+.42*Math.sin(i+time/705);ctx.fillStyle='#e9ff98';ctx.fillRect(px,py,3,3)
 }ctx.globalAlpha=1
 }
 if(effect>time){let f=1-(effect-time)/15300;sprite(19,-145+(cw+300)*f,ch*(.31+.06*Math.cos(f*10)),Math.min(188,cw*.29),false)}
 nodes()
}
function frame(t){if(dirty||t-lastDraw>(drag||discover||hero?.next?26:61)){render(t);lastDraw=t;dirty=false}requestAnimationFrame(frame)}
function unproject(x,y){return [(x-cw/2)/cam.z+cam.x,(y-ch*.49)/cam.z+cam.y]}
function atPoint(x,y){
 let [u,v]=unproject(x,y),z=v/(270*angles[s.tilt]),r=Math.round(z),q=Math.round((u-180*r)/360),id=q+','+r
 return [id,...adjacent(id)].find(k=>{let [a,b]=xy(k);return Math.abs(a-u)<=180&&Math.abs(b-v)+Math.abs(a-u)*angles[s.tilt]/2<=180*angles[s.tilt]})}
function spot(x,y){let [u,v]=unproject(x,y)
 for(let j=terrainOrder.length-1;j>=0;j--){
 let id=terrainOrder[j];if(!bounds(id))continue
 for(let c of byLand[id]){
 if(Math.abs(u-c.x)>38||Math.abs(v-ground(c))>28)continue
 if(heights.every(([dx,dy],i)=>{let [tx,ty]=heights[(i+1)%6];return (tx-dx)*(v-ground(c)-dy)-(ty-dy)*(u-c.x-dx)>=-.01}))return c}
 }}
function walk(id){
 let goals=byLand[id].filter(c=>walkable(c.key)).sort((a,b)=>dist(a.local)-dist(b.local))
 for(let goal of goals)if(command(goal.key))break
}
const fingers=new Map()
world.addEventListener('pointerdown',e=>{fingers.set(e.pointerId,[e.clientX,e.clientY]);snapped=false;drag={x:e.clientX,y:e.clientY,a:cam.x,b:cam.y};if(e.target===cvs)cvs.setPointerCapture(e.pointerId)})
world.addEventListener('pointermove',e=>{
if(!drag){hot=atPoint(e.clientX,e.clientY);hover=spot(e.clientX,e.clientY)?.key;dirty=true;return}
if(!fingers.has(e.pointerId))return
let last=[...fingers.values()];fingers.set(e.pointerId,[e.clientX,e.clientY])
if(fingers.size===2){let span=([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1]);zoom(span([...fingers.values()])/Math.max(1,span(last)));snapped=true;drag.multi=true;return}
if(drag.multi)return
let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>6)snapped=true
if(snapped){cam.x=drag.a-dx/cam.z;cam.y=drag.b-dy/cam.z;dirty=true;autoFit=false}})
window.addEventListener('pointerup',e=>{
fingers.delete(e.pointerId);if(fingers.size)return
if(drag&&!snapped&&!drag.multi&&e.target===cvs&&!hide){tap(e.clientX,e.clientY)}
drag=null})
window.addEventListener('pointercancel',()=>{fingers.clear();drag=null})
world.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY)},{passive:false})
onresize=resize
