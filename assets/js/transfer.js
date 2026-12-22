// JSON is treated as data, never markup. A successful import replaces only
// the chosen game mode, and retains one local backup of its previous state.
let pendingSave=null
const modeName=unlimited?'自由建設':'旅行模式'
function exportData(state=s){return JSON.stringify({game:'wind-hex',version:4,mode:MODE,state})}
function readData(data){
 const check=ok=>{if(!ok)throw new Error('這份存檔的內容不完整，請重新匯出。')}
 const int=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max
 const coord=v=>typeof v==='string'&&/^-?\d{1,6},-?\d{1,6}$/.test(v)&&v.split(',').map(Number).join(',')===v
 const arr=(a,n)=>Array.isArray(a)&&a.length<=n
 const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
 const obj=JSON.parse(data)
 if(obj?.game!=='wind-hex'||obj.version!==4)throw new Error('請選擇由《風之旅團》V0.4 匯出的 JSON 存檔。')
 if(obj.mode!==MODE)throw new Error('遊玩模式不同。請先在設定切換到'+(unlimited?'旅行模式':'自由建設')+'再匯入。')
 const v=obj.state,out=fresh()
 check(record(v)&&record(v.tiles)&&Object.hasOwn(v.tiles,home))
 const land=Object.keys(v.tiles);check(land.length<=1500)
 const allCells=new Map(),occupied=new Set()
 for(let id of land){check(coord(id));for(let p of offsets)allCells.set(keyAt(id,...p),id)}
 const reserve=k=>{check(allCells.has(k)&&!occupied.has(k));occupied.add(k)}
 for(let id of land){
   let t=v.tiles[id];check(record(t)&&int(t.type,5)&&typeof t.build==='string'&&(!t.build||Object.hasOwn(builds,t.build)))
   let b={type:t.type,build:t.build}
   if(id===home)check(t.type===0&&['camp','house','farmstead','estate','palace'].includes(t.build))
   else{
     check(coord(t.parent)&&Object.hasOwn(v.tiles,t.parent)&&adjacent(id).includes(t.parent))
     b.parent=t.parent
     check(!t.build||builds[t.build][3]?.includes(t.type)||['village','castle','ruin'].includes(t.build))
   }
   if(t.anchor!=null){check(allCells.get(t.anchor)===id);b.anchor=t.anchor}
   if(t.turn!=null){check(int(t.turn,5));b.turn=t.turn}
   if(t.build)for(let k of footprint(t.anchor||keyAt(id),t.build,t.turn))reserve(k)
   for(let prop of ['ripe','harvests','visit','crop','wool'])if(t[prop]!=null){
     check(int(t[prop],prop==='crop'?2:Number.MAX_SAFE_INTEGER));b[prop]=t[prop]
   }
   if(b.ripe)check(int(b.crop,2))
   if(t.waters){
     check([2,5].includes(t.type)&&arr(t.waters,37)&&t.waters.every(k=>coord(k)&&dist(k)<=3));b.waters=t.waters.slice()
   }
   out.tiles[id]=b
 }
 const connected=new Set([home])
 for(let id of connected)for(let n of adjacent(id))if(out.tiles[n])connected.add(n)
 check(connected.size===land.length)
 check(arr(v.extras,allCells.size)&&arr(v.ways,allCells.size))
 out.extras=v.extras.map(o=>{
   check(record(o)&&typeof o.kind==='string'&&Object.hasOwn(extras,o.kind)&&coord(o.key)&&int(o.turn??0,5))
   for(let k of footprint(o.key,o.kind,o.turn))reserve(k)
   return {kind:o.kind,key:o.key,turn:o.turn||0}
 })
 out.ways=v.ways.map(w=>{
   check(record(w)&&typeof w.style==='string'&&Object.hasOwn(wayKinds,w.style)&&arr(w.keys,48)&&w.keys.length>=2)
   w.keys.forEach((k,i)=>{reserve(k);check(!i||distance(k,w.keys[i-1])===1)})
   return {style:w.style,keys:w.keys.slice()}
 })
 check(arr(v.cut,allCells.size*2)&&v.cut.every(k=>allCells.has(k)));out.cut=v.cut.slice()
 check(coord(v.pos)&&out.tiles[v.pos]);out.pos=v.pos
 if(v.hero){check(allCells.has(v.hero));out.hero=v.hero}
 if(v.boat){check(coord(v.boat)&&out.tiles[v.boat]?.build==='dock');out.boat=v.boat}
 for(let p of ['day','gold','wood','stone','food','fish','at','seed','record','bonus','castAt']){
   if(v[p]!=null){check(int(v[p]));out[p]=v[p]}
 }
 check(int(v.tilt,2)&&Number.isFinite(v.volume)&&v.volume>=0&&v.volume<=1)
 out.tilt=v.tilt;out.volume=v.volume
 for(let p of ['log','clues']){
   check(arr(v[p],p==='log'?16:3)&&v[p].every(x=>typeof x==='string'&&x.length<=400&&!/[<>]/.test(x)));out[p]=v[p].slice()
 }
 check(arr(v.team,2)&&v.team.length===2&&v.team[0]!==v.team[1]&&v.team.every(x=>int(x,2)));out.team=v.team.slice()
 check(arr(v.seen,3)&&v.seen.every(x=>int(x,2)));out.seen=v.seen.slice()
 return out
}
function transferMenu(msg=''){
 pendingSave=null
 let backup=false;try{backup=!!localStorage.getItem(KEY+'backup')}catch{}
 pop('存檔搬家','<p>'+modeName+' · 第 '+s.day+' 天 · '+N()+' 片土地</p><p>換網址或電腦前，先匯出進度。在新地方選相同模式，再匯入這份檔案。存檔只保留在裝置上。</p>'+
 (msg?'<p role="alert">'+msg+'</p>':'')+
 button('匯出存檔','downloadSave()','book','下載 JSON 到這台裝置',true)+
 button('匯入存檔','chooseSave()','bag','先預覽土地數，再決定是否套用')+
 (backup?button('還原匯入前的進度','viewBackup()',0):'')+button('回到設定','settings()'))
}
function downloadSave(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([exportData()],{type:'application/json'}))
 a.download='Wind-Hex-'+MODE+'-day'+s.day+'-'+Date.now()+'.json'
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function chooseSave(){
 const el=$('uploadSave')
 el.value=''
 el.onchange=async()=>{
   let file=el.files[0];if(!file)return
   if(file.size>8*1024*1024)return transferMenu('存檔過大，請檢查檔案。')
   try{previewSave(await file.text())}catch{transferMenu('讀取失敗，請再試一次。')}
 }
 el.click()
}
function viewBackup(){try{previewSave(localStorage.getItem(KEY+'backup'))}catch{transferMenu('沒有可讀取的備份。')}}
function previewSave(data){
 try{pendingSave=readData(data)}
 catch(e){return transferMenu(e.message?.startsWith('遊玩模式不同')?'模式不符，請切換至'+(unlimited?'旅行模式':'自由建設')+'後再試。':'無法辨識這份存檔。請選擇 V0.4 匯出的 JSON 檔案。')}
 pop('匯入前確認','<p>'+modeName+' · 第 '+pendingSave.day+' 天 · '+Object.keys(pendingSave.tiles).length+' 片土地 · '+pendingSave.ways.length+' 條路線</p><p>套用後會取代目前進度，並將目前進度留作一份本機備份。另一個模式不受影響。</p>'+
 button('確認匯入','applySave()','book','',true)+button('取消','transferMenu()'))
}
function applySave(){
 if(!pendingSave)return
 let previous=s
 try{
   localStorage.setItem(KEY+'backup',exportData(previous))
   people=[];s=pendingSave;setWorld();tickState()
   localStorage.setItem(KEY,JSON.stringify(s))
 }catch{
   s=previous;people=[];setWorld();return transferMenu('無法套用，已保留原本進度。請檢查瀏覽器儲存空間。')
 }
 undo=null;pendingSave=null;effect=0;discover=null;grid=false;song.volume=s.volume;fit();done('旅團已經抵達新家！')
}
