// A radius-three macrocell on a continuous axial lattice. Basis determinant = 37.
const disk=n=>{let a=[];for(let q=-n;q<=n;q++)for(let r=-n;r<=n;r++)if(Math.abs(q+r)<=n)a.push([q,r]);return a}
const offsets=disk(3), angles=[.66,.72,.82], views=['賞景','漫遊','建設']
function center(id){let [q,r]=id.split(',').map(Number);return [4*q-3*r,3*q+7*r]}
function keyAt(id,u=0,v=0){let [q,r]=center(id);return [q+u,r+v].join(',')}
function pxy(q,r){return [(5.5*q+5*r)*360/37,(4*r-3*q)*270*angles[s.tilt]/37]}
const lots={
camp:[[0,0],[-1,0],[0,-1]],farm:[[0,0],[1,0],[0,1],[-1,1]],garden:[[0,0],[1,0],[0,1]],lodge:disk(1),mill:disk(1),sheep:disk(1),dock:[[0,0],[1,0],[0,1]],cabin:[[0,0],[0,-1],[1,-1],[-1,0]],bench:[[0,0],[1,0]],fort:disk(4)}
const extras={
moonstone:['月光河石',3,32],
oak:['老橡樹',30,95],bush:['繡球花',2,37],willow:['垂柳',29,104],pine:['杉樹',1,84],seat:['花園長椅',33,46],well:['許願井',32,68],fire:['暖營火',12,40],flag:['旅團旗',34,58],cabin:['旅人小屋',5,103],fort:['雲海城堡',7,262],bench:['樹幹小橋',31,46],stone:['苔岩',3,38],tent:['旅行帳篷',4,68],path:['石板路','map',0]}
const widthOf=k=>lots[k]||(extras[k]?[[0,0]]:disk(1))
function footprint(key,k,turn=0){let [x,y]=key.split(',').map(Number)
return widthOf(k).map(([q,r])=>{for(let i=0;i<turn;i++)[q,r]=[-r,r+q];return [x+q,y+r].join(',')})}
let cells={},taken={},byLand={},people=[],hero,links=[],populations=[],undo=null,grid=false,tool=null,hover='',pins=[],revision=0
const walkable=k=>!!cells[k]&&!cells[k].closed&&!taken[k]&&!cells[k].rock&&(!cells[k].water||cells[k].bridge)
const distance=(k,l)=>{let a=k.split(','),b=l.split(',');return dist([a[0]-b[0],a[1]-b[1]].join(','))}
function route(start,goal,blocked=new Set()){
 if(!walkable(start)||!walkable(goal)||blocked.has(goal))return []
 let q=[start],prev=new Map([[start,null]])
 for(let i=0;i<q.length;i++){
 let k=q[i]
 if(k===goal){let a=[];for(let v=k;v!==null;v=prev.get(v))a.unshift(v);return a}
 for(let n of cells[k].neighbors)if(!prev.has(n)&&!blocked.has(n)&&walkable(n)){prev.set(n,k);q.push(n)}
 }return []}
function reachable(start,occupied){let q=[start],seen=new Set(q)
for(let i=0;i<q.length;i++)for(let n of cells[q[i]].neighbors)if(!seen.has(n)&&!occupied.has(n)&&!cells[n].rock&&(!cells[n].water||cells[n].bridge)){seen.add(n);q.push(n)}
return seen}
function validate(key,kind,turn=0,moving=null){
 const footprintKeys=footprint(key,kind,turn),proposed=new Set(footprintKeys),f=kind==='fort',a=cells[key],main=!extras[kind]
 if(!a||footprintKeys.some(k=>!cells[k]))return '需要更多相鄰土地'
 if(main&&(!builds[kind][3].includes(s.tiles[a.id].type)||(s.tiles[a.id].build&&a.id!==moving?.id)))return '地形不符，或這片地已有主建築'
 if(footprintKeys.some(k=>taken[k]&&taken[k]!==moving))return '此處已有建築或布置'
 if(footprintKeys.some(k=>cells[k].way))return '這裡已有路或橋，可在建造選單收回'
 if(footprintKeys.some(k=>cells[k].closed))return "這裡沒有可通行的路";if(footprintKeys.some(k=>cells[k].rock&&!f))return '有原生樹石，請改位置或整理土地'
 if(kind==='bench'&&!footprintKeys.some(k=>cells[k].water))return '小橋至少要橫跨一格水面'
 if(kind==='dock'&&!footprintKeys.some(k=>cells[k].water||cells[k].neighbors.some(n=>cells[n].water)))return '請選湖邊的小格'
 if(!['bench','dock'].includes(kind)&&footprintKeys.some(k=>cells[k].water))return '保留自然水域'
 if(f&&footprintKeys.some(k=>cells[k].protected))return '城堡避開瀑布與山峰'
 if(footprintKeys.some(k=>s.extras.some(o=>o!==moving&&footprint(o.key,o.kind,o.turn).includes(k))))return '已有其他擺飾'
 if(footprintKeys.some(k=>cells[k].id===home&&distance(home,k)<2))return '營地中央預留給家園升級'
 if(Math.max(...footprintKeys.map(k=>cells[k].alt))-Math.min(...footprintKeys.map(k=>cells[k].alt))>(f?15:kind==='bench'||kind==='dock'?32:10))return '地勢落差過大，請找平坦處'
 if(['path','bench'].includes(kind))return ''
 if(people.some(p=>proposed.has(p.key)||proposed.has(p.next)))return '有人在這裡，請稍等或換一格'
 let blocked=new Set(Object.keys(taken).filter(k=>taken[k]!==moving));for(let k of proposed)blocked.add(k)
 if(!hero)return ''
 let open=reachable(hero.key,blocked)
 if(!byLand[home].some(c=>distance(home,c.key)>=2&&open.has(c.key)))return '請為家園留一條路'
 if(people.some(p=>!open.has(p.key)))return '請為居民保留通道'
 for(let k of Object.keys(cells))if(!blocked.has(k)&&!cells[k].closed&&!cells[k].rock&&(!cells[k].water||cells[k].bridge)&&!open.has(k))return '會封住通道，請留一格路'
 return ''
}
const scene={
'0,-3':[0,105],'1,-3':[1,90],'2,-3':[1,65],'3,-3':[3,33],'3,-1':[27,138],'0,-2':[2,40],'-1,-2':[1,66],'-2,-1':[2,35],'-3,1':[2,36],'-3,2':[3,34],'0,3':[2,32]}
function makeCell(id,t,u,v){
 let local=u+','+v,key=keyAt(id,u,v),[q,r]=key.split(',').map(Number),[x,y]=pxy(q,r),[dx,dy]=pxy(u,v),radius=dist(local)
 dy*=.72/angles[s.tilt]
 // Vary landscapes by position, keeping a consistent palette across neighbouring land.
 let [gx,gy]=center(id),noise=(n=0)=>{let a=Math.sin((gx+u*7)*45.81+(gy+v*7)*82.1+n)*44731.4;return a-Math.floor(a)}
 let alt=[10,18,-3,44,10,9][t.type],rock,water=false,protect=false
 if(id===home){
 rock=scene[local];if(['3,0','2,1','1,2'].includes(local)){water=true;protect=true}
 if(local==='3,-1'||dy<-55&&dx<0)alt+=17
 }else if(t.type===2){
 water=radius<2||['2,0','2,1','-1,2','0,2','-2,1','1,-2'].includes(local)
 if(!water)alt+=8
 if(local==='1,-3')rock=[29,120]
 if(local==='3,-2')rock=noise()>.48?[27,133]:[0,102]
 }else if(t.type===5){
 if(radius===3&&dy<-24){alt=35;rock=dx<-60?[26,104]:dx>75?[1,78]:[3,46]}
 if(local==='-3,2')rock=[29,84]
 }else if(t.type===3){
 if(radius>1&&dy<-25){
 alt+=radius===3?32:17
 if(dx<100){
 if(radius===3)rock=noise()>.26||local==='2,-3'?[26,Math.round(90+noise(1)*57)]:[1,79]
 else if(noise()>.72)rock=[1,Math.round(59+noise(1)*31)]
 else if(noise()>.24)rock=[3,38+noise(2)*23]
 }
 }
 if(local==='3,-1')rock=[28,82]
 if(local==='-3,1')rock=[3,42+noise()*8]
 }else if(t.type===1){
 if(radius===3&&(noise()<(dy<-55?.88:dx>131?.49:.29)||local==='2,-3')){
 let id=local==='2,-3'?30:noise(2)<.27?0:1
 rock=[id,id===30?142:Math.round(65+47*noise(3))]
 }
 if(radius===3&&dy<-30)alt+=12
 }else if(radius>1&&dy<-50){
 if(local==='1,-3'||local==='3,-1')rock=[t.type===4?(noise()<.67?29:0):(noise()<.7?0:1),Math.round(79+noise(4)*34)]
 if(local==='2,-3')rock=[2,39]
 }
 if(t.waters?.includes(local)){rock=null;protect=true;water=true;alt=-3}
 protect=protect||!!(rock&&[26,27,28].includes(rock[0]))
 if(s.cut.includes(key)&&!protect)rock=null
 return {id,key,u,v,local,x,y,alt,rock,water,protected:protect}
}
function mainItem(id){
 let t=s.tiles[id];if(!t?.build)return null
 return {key:t.anchor||keyAt(id),kind:t.build,turn:t.turn||0,id}}
function setWorld(){
 let previous=people;cells={};taken={};byLand={};links=[];populations=[];revision++
 for(let id of ids()){
 byLand[id]=offsets.map(([u,v])=>{let c=makeCell(id,s.tiles[id],u,v);cells[c.key]=c;return c})
 let o=mainItem(id);if(o)for(let k of footprint(o.key,o.kind,o.turn))taken[k]=o
 }
 for(let o of s.extras)for(let k of footprint(o.key,o.kind,o.turn)){
 if(o.kind==='path')cells[k].path=true
 else if(o.kind==='bench'){cells[k].bridge=true;cells[k].crossing=o}
 else taken[k]=o}
 for(let c of Object.values(cells)){
  c.neighbors=adjacent(c.key).filter(k=>cells[k])
  if(taken[c.key]||c.crossing||c.path)c.rock=null
 }
 for(let id of ids()){
 let t=s.tiles[id]
 if(t.type===2)for(let c of byLand[id]){
 if(c.rock||c.water||taken[c.key]||c.path||c.bridge||s.ways.some(w=>w.keys.includes(c.key))||!c.neighbors.some(k=>cells[k].id!==id&&(s.tiles[cells[k].id].type===2||cells[k].id===home&&cells[k].water)))continue
 // Fill the edge only where it can join an existing inlet.
 if(c.neighbors.some(k=>cells[k].id===id&&cells[k].water)){c.water=true;c.alt=-3;c.protected=true;(t.waters??=[]).push(c.local)}
 }
 if(t.parent)links.push([id,t.parent])
 }
 installWays();joinLands();spawn(previous)
}
function district(id){
 let t=s.tiles[id].type;if(![1,3].includes(t))return null
 let region=new Set([id]);for(let k of region)for(let n of adjacent(k))if(s.tiles[n]?.type===t)region.add(n)
 return region.size>=3?[...region].sort():null}
function spawn(old){
 people=[];let used=new Set()
 function add(id,n,job,base,kind=-1){
 let code=id+'|'+job,prior=old.find(v=>v.code===code)
 let start=prior?.key||(kind<0?s.hero:null)||keyAt(id,...base)
 let options=byLand[id].filter(c=>walkable(c.key)&&!used.has(c.key))
 let k=options.some(c=>c.key===start)?start:options.sort((a,b)=>distance(a.key,start)-distance(b.key,start))[0]?.key
 if(!k&&kind<0)k=Object.keys(cells).find(walkable)
 if(!k)return
 let person={code,id,name:n,job,key:k,kind,rest:0,progress:0,queue:[],next:null,turn:0,act:'欣賞風景',timer:performance.now()+500+people.length*236,flip:false}
 used.add(k);people.push(person);return person}
 let start=s.hero&&cells[s.hero]?cells[s.hero].id:home
 hero=add(start,'旅人','領隊',[0,1]);s.hero=hero.key
 add(home,'米菈','園丁',[-2,0],0)
 for(let id of ids()){
 let t=s.tiles[id]
 if(t.build==='village')add(id,'杏子','農人',[0,2],0)
 if(t.build==='dock'||t.type===2||t.type===5)add(id,'沐禾','漁夫',[-2,0],3)
 if(t.build==='castle')add(id,'艾銅','修繕師',[-2,0],2)
 let d=district(id)
 if(d&&d[0]===id){
 let elf=t.type===1;populations.push([id,elf?'精靈林地':'矮人石谷'])
 add(id,elf?'芙蕾':'銅釘',elf?'精靈巡林人':'矮人礦工',[0,1],elf?1:2)}
 }}
function command(key){
 if(!walkable(key))return false
 let a=route(hero.key,key,new Set(people.slice(1).map(p=>p.key)))
 if(!a.length)return false
 hero.queue=a.slice(1);hero.next=null;hero.progress=0;hero.act='散步';return true
}
function wander(p,time){
 let places=byLand[p.id].filter(c=>walkable(c.key)&&c.key!==p.key)
 if(p.kind===1||p.kind===2){let d=district(p.id);if(d)places=d.flatMap(id=>byLand[id].filter(c=>walkable(c.key)&&distance(p.key,c.key)<12))}
 let target=places.filter(c=>c.neighbors.some(k=>p.kind===3?cells[k].water:p.kind===2?cells[k].rock:(cells[k].rock||taken[k])))
 if(p.kind===2){let rocks=target.filter(c=>c.neighbors.some(k=>[26,3,28].includes(cells[k].rock?.[0])));if(rocks.length)target=rocks}
 if(!target.length||p.turn%3===1)target=places
 let dest=target[(p.turn++*7+Math.floor(Math.random()*target.length))%target.length]
 if(dest)p.queue=route(p.key,dest.key,new Set(people.filter(v=>v!==p).map(v=>v.key))).slice(1,16)
 p.timer=time+1400
}
function step(dt,time){
 let busy=new Set(people.flatMap(p=>[p.key,p.next]))
 for(let p of people){
 if(p!==hero&&!p.next&&!p.queue.length&&time>=p.timer)wander(p,time)
 if(!p.next&&p.queue.length){
 let n=p.queue.shift()
 if(busy.has(n)||!walkable(n)){p.queue=[];p.timer=time+700;continue}
 p.next=n;p.flip=cells[n].x<cells[p.key].x;busy.add(n)
 }
 if(p.next){
 p.progress+=dt/(p===hero?290:720)
 if(p.progress>=1){p.key=p.next;p.next=null;p.progress=0
 if(p===hero){s.hero=p.key;s.pos=cells[p.key].id;if(!p.queue.length)save()}
 else if(!p.queue.length){p.timer=time+2900+Math.random()*3400;p.act=['照料花草','察看樹苗','敲石採樣','整理魚網'][p.kind]}
 }}
 }}
// Connect terrain components by opening a trail in the thicket or spanning water.
function joinLands(){
 let start=byLand[home].find(c=>walkable(c.key))?.key||Object.keys(cells).find(walkable)
 if(!start)return
 for(let pass=0;pass<ids().length*4+4;pass++){
 let seen=reachable(start,new Set(Object.keys(taken)))
 let orphan=Object.keys(cells).find(k=>walkable(k)&&!seen.has(k))
 if(!orphan)return
 let q=[orphan],parents=new Map([[orphan,null]]),hit=null
 for(let i=0;i<q.length&&!hit;i++){
 let k=q[i]
 for(let n of cells[k].neighbors){
 if(taken[n]||parents.has(n)||cells[n].protected&&cells[n].rock)continue
 parents.set(n,k);q.push(n)
 if(seen.has(n)){hit=n;break}
 }}
 if(hit){for(let k=hit;k;k=parents.get(k)){
 if(cells[k].water&&!cells[k].bridge)cells[k].bridge=cells[k].trail=true
 if(cells[k].rock)cells[k].rock=null
 }}else{
 let pocket=reachable(orphan,new Set(Object.keys(taken)))
 for(let k of pocket)cells[k].closed=true
 }
 }}
