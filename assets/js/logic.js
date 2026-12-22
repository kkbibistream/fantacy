'use strict'
const $=id=>document.getElementById(id),now=()=>Date.now(),MODE=location.search.includes('journey')?'story':'sandbox',KEY='windHex04'+MODE,home='0,0',directions=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],bear=['東','東南','西南','西','西北','東北']
function adjacent(id){let [a,b]=id.split(',').map(Number);return directions.map(([x,y])=>[a+x,b+y].join(','))}
function dist(id){let [a,b]=id.split(',').map(Number);return Math.max(Math.abs(a),Math.abs(b),Math.abs(a+b))}
const unlimited=MODE==='sandbox'
function fresh(){return {ways:[],extras:[],cut:[],tilt:1,tiles:{[home]:{type:0,build:'camp'}},gold:25,wood:6,stone:3,food:5,fish:0,day:1,at:now(),team:[0,1],clues:[],seen:[],log:['旅行的第一天，在雲海之丘搭起了帳篷。'],boat:0,pos:home,volume:.48,special:[],bonus:0,seed:Math.floor(Math.random()*900000),record:0}}
let s=fresh(),storable=true
try{let old=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem('windHex03'+MODE));if(old?.tiles?.[home])s={...fresh(),...old}}catch{storable=false}
const save=()=>{try{if(storable)localStorage.setItem(KEY,JSON.stringify(s))}catch{storable=false}}
const N=()=>Object.keys(s.tiles).length,ids=()=>Object.keys(s.tiles),all=()=>Object.values(s.tiles),owns=b=>all().some(t=>t.build===b),nt=(id,t)=>adjacent(id).filter(n=>s.tiles[n]?.type===t).length,near=(id,b)=>adjacent(id).some(n=>s.tiles[n]?.build===b)
const free=(id)=>!s.tiles[id]&&adjacent(id).some(n=>s.tiles[n]),border=()=>[...new Set(ids().flatMap(adjacent).filter(free))]
const types=['晴草原','杉木林','碧泉湖','岩石丘','繁花原','銀溪谷'],typeIcon=[0,1,13,3,2,27],harvests=[[2,1,0,2],[0,5,0,0],[3,0,0,3],[0,1,4,0],[5,1,0,1],[2,2,2,2]],res=['gold','wood','stone','food'],resNames=['金幣','木材','石材','糧食'],crops=['小麥','草莓','月光莓'],specials={5:'village',9:'ruin',13:'castle'},party=['巡林人','吟遊詩人','騎士']
const builds={
camp:['誕生營地',4],house:['花園小屋',5],farm:['農田',8,[3,2,0,0],[0,4],'種田收成，鄰湖增產'],garden:['玫瑰花園',9,[4,1,0,0],[0,1,4,5],'每日金幣 +2，鄰林再 +2'],mill:['風車磨坊',6,[8,4,2,0],[0,3,4],'相鄰農田每次增收 5 金幣'],sheep:['牧羊場',14,[7,3,1,0],[0,4],'每日糧食 +2，可剪羊毛'],dock:['釣魚棧橋',13,[2,2,0,0],[2,5],'開放悠閒垂釣'],lodge:['林間木屋',5,[4,2,1,0],[1],'每日木材 +2'],estate:['莊園主屋',15],palace:['王國議事廳',15],village:['鈴草村',10],castle:['白鷺城門',11],ruin:['古龍石門',11]}
const phases=[
['旅人營地','house',2,[5,3,0,0],[]],
['花園小屋','farmstead',4,[8,4,2,0],['garden','farm']],
['田園農莊','estate',8,[14,6,4,0],['sheep','mill','village']],
['莊園主屋','palace',16,[28,9,7,0],['castle','dock','ruin']],
['雲丘王國']]
builds.farmstead=['田園農莊',5]
function stage(){return ['camp','house','farmstead','estate','palace'].indexOf(s.tiles[home].build)}
function missing(){if(stage()===4)return [];let [,,count,,req]=phases[stage()];return [...(N()<count?['拓展至 '+count+' 格']:[]),...req.filter(b=>!owns(b)).map(b=>(['village','castle','ruin'].includes(b)?'尋訪':'建造')+builds[b][0])]}
function cost(a){return a.map((v,i)=>v?resNames[i]+' '+v:'').filter(Boolean).join(' · ')}
function has(a){return unlimited||a.every((v,i)=>s[res[i]]>=v)}
function change(a,f=1){if(unlimited&&f<0)return;a.forEach((v,i)=>s[res[i]]+=v*f)}
function log(t){s.log.unshift('第 '+s.day+' 日　'+t);s.log.length=Math.min(16,s.log.length)}
function earn(){let a=[4,2,1,2];for(let id of ids()){
let t=s.tiles[id]
if(t.build==='garden')a[0]+=nt(id,1)?4:2
if(t.build==='sheep')a[3]+=2
if(t.build==='lodge')a[1]+=2
if(t.build==='village')a[0]+=3
}return a}
function advance(n=1){s.day+=n;change(earn(),Math.min(n,3));s.at=now();for(let t of all())if(t.ripe)t.ripe=1}
function tickState(){
let n=Math.floor((now()-s.at)/720000)
if(n>0)advance(Math.min(n,3))
if(s.boat){s.castAt??=now();let a=Math.floor((now()-s.castAt)/45000);if(a>0){s.fish+=Math.min(a,Math.max(0,8-s.fish));s.castAt+=a*45000}}
}
function approach(id){
let n=adjacent(id),from=n.includes(s.pos)?s.pos:n.filter(k=>s.tiles[k]).sort((a,b)=>dist(a)-dist(b))[0]
return (n.indexOf(from)+3)%6
}
function candidates(){
let n=N()+1
if(specials[n])return []
let first=[0,1,2],h=(s.seed+N()*13)%5
if(n>2)first=[[0,1,4],[2,3,0],[1,4,3],[0,2,4],[3,0,1]][h].slice()
if(unlimited)return [5,0,1,2,3,4];if(n<=4)first=[0,4,n===3?1:2]
if(n>4&&!all().some(t=>t.type===2))first=[2,0,1]
return [5,...first]}
function gain(id,i){let a=[...harvests[i]],match=nt(id,i);a[0]+=2*match
if(s.team.includes(0)&&(i==1||i==4))a[1]+=2
if(s.team.includes(2)&&i==3)a[2]+=2
if(s.team.includes(1))a[0]++
return a}
const rumors=[
'鈴草村的牧童說，春風龍每次打哈欠，山谷便會開滿小花。',
'古龍石門，刻著一段只用三個音的搖籃曲。',
'白鷺城門的鐘樓上，有一枚帶花香的青鱗。請在花園裡輕聲吹奏。']
function found(id,i){
if(!free(id)||(!unlimited&&s.food<1))return false
let b=specials[N()+1];if(b)i=b==='castle'?3:b==='ruin'?1:0
if(!b&&!candidates().includes(i))return false
let a=gain(id,i);if(!unlimited)s.food--;change(a);let connected=adjacent(id).filter(k=>s.tiles[k])
let parent=connected.includes(s.pos)?s.pos:connected.sort((a,b)=>dist(a)-dist(b))[0]
s.tiles[id]={type:i,build:b||'',parent}
if(i===2||i===5)openWater(id)
if(b)s.clues.push(rumors[['village','ruin','castle'].indexOf(b)])
log('探開雲霧，發現'+(b?builds[b][0]:types[i])+'。')
s.pos=id;save();return {b,a}}
function allowed(t,b){let def=builds[b];return !!(t&&!t.build&&def?.[3]?.includes(t.type))}
function construct(id,b){let t=s.tiles[id],def=builds[b];if(!allowed(t,b)||!has(def[2]))return false
change(def[2],-1);t.build=b;log('建好了'+def[0]+'。');save();return true}
function promote(){let p=phases[stage()];if(!p[1]||missing().length||!has(p[3]))return false
change(p[3],-1);s.tiles[home].build=p[1];log('誕生地發展為'+phases[stage()][0]+'！');save();return true}
