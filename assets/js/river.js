// Local water courses are recorded when a tile opens. Roads, gardens and
// buildings on an older bank remain in place as neighbours are discovered.
function openWater(id){
 const tile=s.tiles[id],water=new Set(),nearby=adjacent(id)
 const here=offsets.map(([u,v])=>makeCell(id,tile,u,v))
 const inner=new Map(here.map(c=>[c.key,c]))
 const dirs=[]
 function record(c){
   let land=s.tiles[c.id]
   if(!land.waters)land.waters=[]
   if(!land.waters.includes(c.local))land.waters.push(c.local)
   if(c.id===id)water.add(c.key)
 }
 function link(c){
   if(!water.size)return record(c)
   let k=c.key
   const current=[...water]
   const d=l=>Math.min(...current.map(n=>distance(l,n)))
   for(let n=0;n<10&&!water.has(k);n++){
     record(inner.get(k))
     k=adjacent(k).filter(j=>inner.has(j)).sort((a,b)=>d(a)-d(b))[0]
   }
 }
 if(tile.type===5)record(inner.get(keyAt(id)))
 else for(let c of here)if(c.water)water.add(c.key)
 const exits=nearby.map((land,i)=>here.filter(c=>adjacent(c.key).some(k=>land===cells[k]?.id||distance(k,keyAt(land))<=3))
   .sort((a,b)=>distance(a.key,keyAt(land))-distance(b.key,keyAt(land))||Math.abs(a.x-xyOfBank(id,land))-Math.abs(b.x-xyOfBank(id,land))))
 function xyOfBank(a,b){return (pxy(...center(a))[0]+pxy(...center(b))[0])/2}
 for(let [i,land] of nearby.entries()){
   if(!(s.tiles[land]?.type===5||s.tiles[land]?.type===2||land===home))continue
   if(tile.type===2&&s.tiles[land]?.type!==5)continue
   const costs=new Map(),queue=[]
   for(let c of byLand[land])if(c.water){queue.push(c);costs.set(c.key,[c])}
   // Only cut a new inlet through unoccupied ground.
   if(land!==home)for(let p=0;p<queue.length;p++){
     let c=queue[p]
     for(let n of c.neighbors){
       let next=cells[n]
       if(next.id!==land||costs.has(n)||next.protected||taken[n]||next.bridge||next.way||next.path)continue
       costs.set(n,[...costs.get(c.key),next]);queue.push(next)
     }
   }
   let best=null
   for(let e of exits[i])for(let k of adjacent(e.key)){
     if(!costs.has(k))continue
     let chain=costs.get(k)
     if(!best||chain.length<best.chain.length)best={e,chain}
   }
   if(best){
     for(let c of best.chain)if(!c.water||c.id!==home&&s.tiles[c.id].type===2)record(c)
     link(best.e);dirs.push(i)
   }
 }
 if(tile.type!==5)return
 const freeSides=nearby.map((n,i)=>!s.tiles[n]?i:-1).filter(i=>i>=0)
 while(dirs.length<2&&freeSides.length){
   let want=dirs.length?(dirs[0]+3)%6:((s.seed+N())%3)
   let i=freeSides.sort((a,b)=>Math.cos((b-want)*Math.PI/3)-Math.cos((a-want)*Math.PI/3)).shift()
   let exit=exits[i][1]||exits[i][0];link(exit);dirs.push(i)
 }
 if(water.size<4){link(here.find(c=>c.local==='-2,1'));link(here.find(c=>c.local==='2,-1'))}
}
function installWays(){
 for(let w of s.ways){
   w.keys.forEach((k,i)=>{
     const c=cells[k];if(!c)return
     c.way=w;c.index=i;c.rock=null
     if(c.water)c.bridge=true
   })
 }
}
const wayKinds={earth:'林間土徑',stone:'青石小路'}
function wayStats(w){
 let water=0,spans=0
 for(let [i,k] of w.keys.entries()){
   if(cells[k]?.water){water++;if(!cells[w.keys[i-1]]?.water)spans++}
 }
 return {water,spans,length:w.keys.length}
}
function wayLabel(w){
 let a=wayStats(w)
 return wayKinds[w.style]+' · '+a.length+' 格'+(a.spans?' · 木橋 '+a.spans+' 座':'')
}
function roadable(c){
 return !!c&&!c.closed&&!taken[c.key]&&!c.rock&&!c.path&&!c.crossing&&!c.way&&!(c.id===home&&dist(c.key)<2)
}
// A small bounded search. More costly rises and water encourage gentle routes.
// A short crossing can still win over a long detour around a lake.
function wayRoute(start,end){
 if(!roadable(cells[start])||!roadable(cells[end])||cells[start].water||cells[end].water||start===end)return []
 if(distance(start,end)>30)return []
 let todo=new Set([start]),costs=new Map([[start,0]]),prev=new Map()
 while(todo.size){
   let k,best=Infinity
   for(let j of todo){let d=costs.get(j)+distance(j,end);if(d<best){k=j;best=d}}
   todo.delete(k);let a=cells[k]
   if(k===end){let path=[];while(k){path.unshift(k);k=prev.get(k)}return path}
   for(let n of a.neighbors){
     let b=cells[n]
     if(!roadable(b))continue
     let delta=Math.abs(a.alt-b.alt)
     if(delta>48)continue
     let value=costs.get(k)+1+(b.water?.26:0)+delta*.006
     if(value<=(costs.get(n)??Infinity)-.001&&value<=39){costs.set(n,value);prev.set(n,k);todo.add(n)}
   }
 }
 return []
}
function exampleWay(){
 let best=null
 for(let c of Object.values(cells)){
   if(!c.water||!roadable(c))continue
   for(let i=0;i<3;i++){
     let run=[c.key]
     for(let dir of [i,i+3]){
       let a=c
       for(let step=0;step<7;step++){
         a=cells[adjacent(a.key)[dir]]
         if(!roadable(a))break
         dir===i?run.push(a.key):run.unshift(a.key)
         if(!a.water)break
       }
     }
     if(cells[run[0]].water||cells[run.at(-1)].water||run.length<3)continue
     let score=Math.abs(run.length-4)*1.4+(new Set(run.map(k=>cells[k].id)).size>1?-2:0)
       -(run.some(k=>cells[k].water&&s.tiles[cells[k].id].type===5)?12:0)
       +Math.abs(cells[run[0]].alt-cells[run.at(-1)].alt)*.2
     if(!best||score<best.score)best={keys:run,score}
   }
 }
 return best?.keys||[]
}
function wayMenu(){
 let example=exampleWay()
 pop('鋪路與架橋','<p>選兩塊空地作為起點和終點。小路可以跨越地界，遇到溪水會架起木橋，爬坡則會鋪上石階。選好後再確認，不消耗材料。</p>'+
 (example.length?button('試架一座木橋', "startWay('stone',true)",31,'先預覽一處合適的河岸',true):'<small>拓出銀溪谷，或在水面兩邊留出空地，就能架橋。</small>')+
 '<div class="two">'+button('林間土徑',call('startWay','earth'),0,'自選兩端')+button('青石小路',call('startWay','stone'),3,'自選兩端')+'</div>'+
 (s.ways.length?'<h3>已鋪設的路線</h3>'+s.ways.map((w,i)=>button(wayLabel(w),'manageWay(s.ways['+i+'])',wayStats(w).spans?31:3,'起點在 '+types[s.tiles[cells[w.keys[0]].id].type]+' '+cells[w.keys[0]].id)).join(''):'')+
 (undo?button('復原上次布置','revert()','map'):'')+button('回建造選單','buildMenu()'))
}
function manageWay(w){
 let i=s.ways.indexOf(w);if(i<0)return
 pop(wayLabel(w),button('前往查看','P.close();showWay(s.ways['+i+'].keys)',31,'',true)+
 button('收回整條路線','eraseWay('+i+')',3,'不影響房屋或其他布置')+button('所有路線','wayMenu()'))
}
function eraseWay(i){checkpoint();s.ways.splice(i,1);setWorld();done('已收回路線，必要的通道會保留便橋')}
function showWay(keys){
 const xs=keys.map(k=>cells[k].x),ys=keys.map(k=>ground(cells[k]))
 cam.x=(Math.max(...xs)+Math.min(...xs))/2;cam.y=(Math.max(...ys)+Math.min(...ys))/2
 cam.z=Math.min(baseZoom*1.28,cw*.8/(Math.max(...xs)-Math.min(...xs)+105),ch*.57/(Math.max(...ys)-Math.min(...ys)+90))
 autoFit=false;dirty=true
}
function startWay(style,auto=false){
 P.close()
 let keys=auto?exampleWay():[]
 tool={way:true,kind:'way',style,keys,backup:grid,error:''}
 if(keys.length)showWay(keys)
 document.body.classList.add('editing');$('bar').hidden=false;wayBar();hud();dirty=true
}
function pickWay(c){
 let o=tool
 if(!c||!roadable(c)||c.water){o.error=c?.water?'請點岸邊，木橋會自動跨過水面':'請選沒有樹石或建物的空地'}
 else if(o.keys.length!==1){o.keys=[c.key];o.error=''}
 else if(o.keys[0]===c.key){o.keys=[];o.error=''}
 else{
   let path=wayRoute(o.keys[0],c.key)
   if(path.length){o.keys=path;o.error=''}else o.error='無法連通，試著縮短路線或繞過建物'
 }
 wayBar();dirty=true
}
function wayBar(){
 let o=tool,ready=o.keys.length>1&&!o.error
 let msg=o.error||(ready?wayLabel(o):o.keys.length?'點終點，跨水會自動架橋':'點選岸邊或空地作為起點')
 paint('bar','<div><b>'+msg+'</b></div><div><button onclick="stopEdit()">取消</button><button onclick="tool.keys=[];tool.error=\'\';dirty=true;wayBar()">重選</button><button class="go" onclick="confirmLot()" '+(!ready?'disabled':'')+'>確認</button></div>')
}
function finishWay(){
 if(tool.keys.length<2||tool.error)return
 checkpoint()
 let w={style:tool.style,keys:tool.keys.slice()}
 s.ways.push(w);stopEdit();setWorld()
 let msg=wayLabel(w)+' 完成了'
 if(wayStats(w).spans&&s.ways.filter(o=>wayStats(o).spans).length===1){
    log('第一座木橋落成。有人說，銀溪支流相遇時，能在橋上看見龍的鱗光。')
 }
 done(msg)
}
function previewWay(){
 let keys=tool.keys
 if(!keys.length)return
 for(let k of keys){outline(ctx,cells[k],.94);ctx.fillStyle='#59ffd366';ctx.fill();ctx.strokeStyle='#f8ed94';ctx.lineWidth=1.5/cam.z;ctx.stroke()}
 if(keys.length>1)drawWay(tool)
 for(let k of new Set([keys[0],keys.at(-1)])){
   let c=cells[k];ctx.fillStyle='#fff4b2';ctx.strokeStyle='#744d2c';ctx.lineWidth=1.4/cam.z
   ctx.beginPath();ctx.arc(c.x,ground(c),5/cam.z,0,Math.PI*2);ctx.fill();ctx.stroke()
 }
}

// Trail and bridge drawing share the very same cell centres as travel.
function deckY(c){return ground(c)-(c.water&&c.way?10:0)}
function drawWay(w){
 const pts=w.keys.map(k=>cells[k])
 if(pts.length<2)return
 ctx.save()
 const seg=(a,b,color,size,offset=0)=>{
   ctx.strokeStyle=color;ctx.lineWidth=size;ctx.beginPath()
   ctx.moveTo(a.x,deckY(a)+offset);ctx.lineTo(b.x,deckY(b)+offset);ctx.stroke()
 }
 ctx.lineCap='round'
 for(let i=1;i<pts.length;i++){
   let a=pts[i-1],b=pts[i]
   if(a.water||b.water)continue
   let stone=w.style==='stone'
   seg(a,b,'#523d285e',22,2);seg(a,b,stone?'#76634e':'#b4854d',19)
   seg(a,b,stone?'#b6b3a0':'#e9c683',16)
   let x=b.x-a.x,y=deckY(b)-deckY(a),len=Math.hypot(x,y)
   let stairs=Math.abs(a.alt-b.alt)>=14
   ctx.save();ctx.translate(a.x,deckY(a));ctx.rotate(Math.atan2(y,x))
   if(stone||stairs){
     for(let j=0;j<len-3;j+=stairs?6:10){
       let blocks=stairs?1:2
       for(let l=0;l<blocks;l++){
         let u=j+1+l*2,v=l*8-8,h=16/blocks-1
         ctx.fillStyle='#746150';ctx.fillRect(u,v,stairs?5:9,h)
         ctx.fillStyle=['#b5b1a2','#cfbfa3','#bab7a2'][(j+l)%3]
         ctx.fillRect(u,v,stairs?4:8,h-1)
         ctx.fillStyle='#e9dcc5';ctx.fillRect(u,v,1,h-1)
       }
     }
   }else for(let n=0;n<40;n++){
     let f=rnd(a.x,n),g=rnd(n,a.y)
     ctx.fillStyle=n%3===0?'#b78142aa':'#ffe0a5'
     ctx.fillRect(f*len,16*g-8,2,1.4)
   }
   ctx.restore()
 }
 for(let i=1;i<pts.length;i++){
   let a=pts[i-1],b=pts[i]
   if(!a.water&&!b.water)continue
   seg(a,b,'#21303d66',27,7);seg(a,b,'#472b25',24,3);seg(a,b,'#653a2d',23)
   let x=b.x-a.x,y=deckY(b)-deckY(a),len=Math.hypot(x,y)
   ctx.save();ctx.translate(a.x,deckY(a));ctx.rotate(Math.atan2(y,x))
   let num=Math.max(2,Math.round(len/7)),step=len/num
   for(let j=0;j<=num;j++){
     let v=rnd(j,i)
     ctx.fillStyle=['#af673b','#c37a45','#d08d54'][(j+i)%3]
     ctx.fillRect(j*step-step/2,-11+v,step-1,22)
     ctx.fillStyle='#f2ba72';ctx.fillRect(j*step-step/2,-10,1.4,20)
     ctx.fillStyle='#623924';ctx.fillRect(j*step,-8,1.6,1.6);ctx.fillRect(j*step,7,1.6,1.6)
   }
   ctx.restore()
   for(let side of [1,-1]){
     let u=-side*10*y/len,v=side*10*x/len
     for(let c of [a,b]){
       let sx=c.x+u,sy=deckY(c)+v
       ctx.fillStyle='#472a23';ctx.fillRect(sx-2.6,sy-13,5.2,16)
       ctx.fillStyle='#995631';ctx.fillRect(sx-1.7,sy-12,2.5,13)
       ctx.fillStyle='#f1b568';ctx.fillRect(sx-2.5,sy-14,5,3)
     }
     ctx.beginPath();ctx.moveTo(a.x+u,deckY(a)+v-10)
     ctx.quadraticCurveTo(a.x+x*.5+u,deckY(a)+y*.5+v-6,b.x+u,deckY(b)+v-10)
     ctx.strokeStyle='#60361c';ctx.lineWidth=2.8;ctx.stroke()
     ctx.strokeStyle='#efbe74';ctx.lineWidth=1.1;ctx.stroke()
   }
 }
 ctx.restore()
}
function silverWater(c,time){
 if(c.bridge)return
 let next=c.neighbors.map(k=>cells[k]).filter(k=>k.water).sort((a,b)=>b.x-a.x)[0]
 if(next){
   let f=(time/2600+rnd(c.u,c.v))%1
   for(let j=0;j<3;j++){
     let x=Math.round(c.x+(next.x-c.x)*(f-.25)*.85)+j*2
     let y=Math.round(ground(c)+(ground(next)-ground(c))*(f-.25)*.85)+j*3
     ctx.fillStyle=j===1?'#d2fff8cc':'#90ffde99'
     ctx.fillRect(x,y,5+Math.round(3*Math.sin(f*6)),1.4)
   }
 }
 if(c.neighbors.length<6&&c.y>xy(c.id)[1]+35&&!cells[adjacent(c.key)[2]])cascade(c,time)
}
function riverLegend(){
 let ready=ids().some(id=>s.tiles[id].type===5&&byLand[id].some(c=>c.water&&c.neighbors.some(n=>cells[n].water&&cells[n].id!==id&&s.tiles[cells[n].id].type===5)))
 let bridge=s.ways.some(w=>wayStats(w).spans&&w.keys.some(k=>cells[k].water&&s.tiles[cells[k].id].type===5))
 if(s.seen.includes(2))return button('重讀銀溪龍的故事','greetBrook()',19,'橋下的收藏家')
 if(!ready&&!bridge)return ''
 return '<h3>橋下的收藏家</h3><p>沐禾說，有誰把他的銀釣鉤換成了漂亮的石子。</p>'+
  (ready&&bridge?button('到橋邊聽聽','greetBrook()',31,'水下傳來了三聲輕響。',true):
   '<small>'+(ready?'試著在銀溪谷的水上架一座木橋。':'再讓兩片銀溪谷相連，聽聽水聲。')+'</small>')
}
function greetBrook(){
 if(!s.seen.includes(2)){
   s.seen.push(2);undo=null
   log('銀溪龍汐洛送來一枚會發光的河石。');save()
 }
 pop('銀溪龍 · 汐洛','<p>你把一塊石子擱在橋上。水底鑽出兩根透明的角，一隻細長的龍把石子推了回來。</p><p>「這一顆有裂痕，你拿我的吧。」</p><p>牠把一枚閃亮的河石放在你手邊，卻悄悄捲走了你鞋帶上的銅扣。</p>'+button('布置月光河石',call('begin','moonstone'),3,'汐洛的贈禮 · 1 格',true)+button('回到橋邊','P.close()'))
}
function glowStone(x,y,time){
 let r=20+3*Math.sin(time/730),a=ctx.createRadialGradient(x,y-8,0,x,y-8,r)
 a.addColorStop(0,'#bcffffff');a.addColorStop(.38,'#48edfd95');a.addColorStop(1,'#b7fbfe00')
 ctx.fillStyle=a;ctx.fillRect(x-r,y-8-r,2*r,2*r)
 ctx.fillStyle='#c1ffff';ctx.fillRect(x-1,y-23,2,10);ctx.fillRect(x-4,y-19,8,2)
}
