const $=id=>document.getElementById(id),L=$('land'),V=$('view'),P=$('panel'),now=()=>Date.now(),key='wind01'
const art={
sun:'.....y...../..y.....y../....ooo..../...oyyyo.../..oywwyyo../y.oywyyyo.y/..oyyyyyo../...oyyyo.../....ooo..../..y.....y../.....y.....',
coin:'...oooo.../..oyyyyo../.oywyyyyo./oywyoyyyyo/oywoyooyyo/oyyyoyoyyo/oyyyooyyyo/.oyyyyyyo./..oyyyyo../...oooo...',
sprout:'.......ggg/ggg...gllg/gllgggllg./.gllgggg../..gggg..../....g...../....g...../..bbbbbb../.baaaabbb./..bbbbbb..',
wheat:'....y..y.../.y.yoyyoy../.oyyoyoyo.y/.yooooyoyyo/.oyyyoyoooy/g.oooyoyoy./lg.oyooog.g/.lggoyggglg/.gllgggllg./..ggggggg../....ggg....',
berry:'..gg..gg.../.gllggllg../.ggllggggg./rrrgggrrrr./rwpprrwrpr./rpyprrpprr./.rrrwrprr../..rppypr.../...rprr..../....rr.....',
blue:'...gggg.../ggglllg.../glggggggg./.gddggddg./.dsdddsdd./.dddddddd./..dddsdd../...dddd...',
fish:'......dd.../...dddddd../..dssssssd./d.dsswsksd./sdswwwwwwd./.dssssssd../sddddddd.../d...dd.....',
flower:'....rrr..../..rrppprr../..rpwywpr../..rpyyypr../..rrppprr../....rrr..../.....g..ggg/ggg..g.gllg/gllggggllg./.gggggggg../.....g.....',
map:'....bb...b./.bbbwwbbbwb/bwwwsswwwwb/bwlwwswwrlb/blllwsswrwb/bwwwllswwwb/bwowllssllb/bwbbwwwbbwb/bb..bbb..bb',
bag:'....bbb..../...bwwwb.../..bbbbbbb../.baaaaaaab./.bayyyyyab./bbaaaaaaabb/bbbbbbbbbbb/babwwywwbab/babaaaaabab/bbbbbbbbbbb',
book:'.rrrrrrrr../rbwwwwwwrb/rbyyyyyyrb/rbwwggwwrb/rbwgllgwrb/rbwgggwwrb/rbwwgwwwrb/rbyyyyyyrb/rbwwwwwwrb/.bbbbbbbbb',
lamp:'....b..../...bab.../....b..../..bbbbb../.bdddddb./bdddddddb/.byyyyyb./.bywwwyb./.byyyyyb./.bbbbbbb./....b..../....b..../...bbb...',
pine:'.....g...../....glg..../...gllgg.../..gllgggg../...gglgg.../..glllggg../.gllgggggg./..ggllggg../.glllggggg./ggggggggggg/....bab..../....bbb....',
sheep:'..wwww..../.wwwwwww../wwwwwwbbbb/wwwwwwbwwb/wwwwwwbkkb/.wwwwwbbb./..b...b...',
tent:'....r.../....rr../....b.../...byb../..byyyb./.byybayb/byybbbbb'}
let icons={}
for(let [name,rows] of Object.entries(art)){
let c=document.createElement('canvas'),a=rows.split('/'),n=c.width=c.height=Math.max(...a.map(r=>r.length),a.length)+2,x=c.getContext('2d')
for(let pass of [0,1])a.forEach((r,j)=>[...r].forEach((z,i)=>{if(z=='.')return;x.fillStyle=pass?({a:'#c37a41',b:'#73402b',g:'#29613e',l:'#92ce43',r:'#be3736',p:'#ff7771',d:'#375886',s:'#69c5eb',o:'#d7811b',y:'#ffcf38',w:'#fff7cb',k:'#25181c'})[z]:'#432c23';x.fillRect(i+pass,j+pass,3-2*pass,3-2*pass)}));icons[name]=c.toDataURL()}
const img=n=>'<img class="ico" alt="" src="'+icons[n]+'">',types=['wheat','berry','blue'],names=['小麥','草莓','月光莓'],crew=['巡林人','吟遊詩人','騎士'],things=['flower','lamp','pine','tent','sheep'],labels=['野玫瑰','星燈','松樹','旅行帳篷','小綿羊']
let s={money:42,food:3,fish:0,time:0,last:now(),seed:0,plots:[0,1,0,1,null,0,null,1].map((v,i)=>v===null?null:[v,i<4?1:now()+30000]),deco:{1:4,4:0,5:3},trip:[0,0,0],dragon:[],team:[0,1],log:[],net:0,bonus:0}
try{Object.assign(s,JSON.parse(localStorage.getItem(key)))}catch{}
let save=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch{$('stock').title='無法存檔'}}
let pick=-1,tip=0,hidden=false
function say(t){$('hint').textContent=t;tip=now()+5000}
function log(t){s.log.unshift(t);s.log=s.log.slice(0,10);save()}
function btn(t,f,i='',on=false,off=false){return '<button '+(off?'disabled':'')+' class="'+(on?'on':'')+'" onclick="'+f+'">'+(i?img(i):'')+t+'</button>'}
function pop(t,b){P.innerHTML='<button class=close onclick="P.close()">×</button><h2>'+t+'</h2>'+b;P.showModal()}
function done(t){P.close();save();render();say(t)}
function tag(x,y,t,f){return '<button class=tag style="left:'+x+'%;top:'+y+'%" onclick="'+f+'">'+t+'</button>'}
$('tags').innerHTML=tag(27,38,'小屋','rest()')+tag(72,24,'去旅行','travel()')+tag(82,58,'釣魚','lake()')
$('dock').innerHTML=['農田','布置','釣魚','旅行','背包','手記'].map((t,i)=>btn(t,['farm','dress','lake','travel','bag','journal'][i]+'()',['sprout','flower','fish','map','bag','book'][i])).join('')
function pan(x=.5){V.scrollLeft=L.offsetWidth*x-innerWidth/2}
onresize=()=>pan();pan()
function quiet(v){hidden=v;pick=-1;drawDecor();for(let id of ['hud','tags'])$(id).classList.toggle('hide',v);$('back').classList.toggle('hide',!v);$('garden').style.pointerEvents=v?'none':''}
function field(i){let p=s.plots[i];if(!p){s.plots[i]=[s.seed,now()+[45000,70000,90000][s.seed]];done('種下了'+names[s.seed]+'，點幼苗可澆水');return}
if(p[1]>now()){p[1]-=25000;done(p[1]<=now()?'成熟了！再點一下收成':'澆水後還需 '+Math.ceil((p[1]-now())/1000)+' 秒');return}
let pay=[4,7,11][p[0]];s.money+=pay;s.food++;s.plots[i]=null;done('收成'+names[p[0]]+'　金幣 +'+pay+'　糧食 +1')}
function farm(){pan();pop('春日農田','<p>點成熟作物收成，點空地播種。澆水一次可加速 25 秒，種子可重複使用。</p>'+names.map((n,i)=>btn(n+'　'+[45,70,90][i]+' 秒　'+(i==2&&!s.trip[0]?'森林取得':'售價 '+[4,7,11][i]),'s.seed='+i+';done(\'點空地種下'+n+'\')',types[i],s.seed===i,i===2&&!s.trip[0])).join('')+btn('照料綿羊，收取羊毛　＋8 金幣','s.wool=day();s.money+=8;done(\'綿羊開心地蹭了蹭你\')','sheep',false,s.wool===day()||!Object.values(s.deco).includes(4)))}
let points=[[34,59],[26,69],[34,77],[34,69],[63,79],[66,72],[65,58],[55,54],[43,54],[20,79],[71,80]]
function drawDecor(){$('decor').innerHTML=points.map(([x,y],i)=>{let v=s.deco[i];if(pick<0&&v==null)return '';return '<button class="placed '+(pick>=0?'slot':'')+'" style="left:'+x+'%;top:'+y+'%;pointer-events:'+(hidden?'none':'auto')+'" onclick="place('+i+')">'+(v==null?'+':img(things[v]))+'</button>'}).join('')}
function dress(){pan();pop('布置家園','<p>選一件擺飾，再點草地上的位置。可自由替換或收起，不影響能力。</p>'+labels.map((t,i)=>btn(t+(i===1&&!s.trip[2]?'　探索石塔解鎖':''),'selectItem('+i+')',things[i],pick===i,i===1&&!s.trip[2])).join('')+btn('收起擺飾','selectItem(5)')+btn('完成布置','selectItem(-1)'))}
function selectItem(i){pick=i;P.close();drawDecor();say(i<0?'布置完成':'點草地標記放置 · 可左右滑動')}
function place(i){if(pick<0)return s.deco[i]===4?farm():dress();if(pick==5)delete s.deco[i];else s.deco[i]=pick;selectItem(-1);save()}
function lake(){pan(.8);pop('風鈴湖','<p>魚群聚在睡蓮下。'+(s.net?'悠閒垂釣中，每 45 秒收一尾，魚簍可裝 8 尾。':'試試手氣，或把釣竿留在岸邊。')+'</p>'+btn('拋竿　看準魚訊再收線','cast()','fish')+btn(s.net?'收起釣竿':'開始悠閒垂釣','s.net=s.net?0:now();done(s.net?\'開始悠閒垂釣\':\'釣竿收好了\')','fish',!!s.net))}
let hook
function cast(){pop('等待魚訊','<p>看到浮標下沉時，按下收線。</p>'+btn('水面很平靜…','', 'fish',false,true));hook=setTimeout(()=>{pop('浮標下沉了！',btn('收線！','clearTimeout(hook);s.fish++;done(\'釣到一尾銀鱗魚！\')','fish',true));hook=setTimeout(()=>pop('魚溜走了',btn('再試一次','cast()')),2300)},1200+Math.random()*2000)}
P.onclose=()=>clearTimeout(hook)
function bag(){pop('旅行背包','<p>金幣 '+s.money+'　糧食 '+s.food+'　銀鱗魚 '+s.fish+'</p>'+btn('烤魚　消耗 1 尾魚，糧食 +3','s.fish--;s.food+=3;save();bag()','fish',false,!s.fish)+btn('買 3 份糧食　花費 8 金幣','s.money-=8;s.food+=3;save();bag()','wheat',false,s.money<8)+btn(s.bonus?'已備妥香草便當':'做香草便當　2 糧食換下次擲骰 +4','s.food-=2;s.bonus=4;save();bag()','bag',false,s.food<2||!!s.bonus))}
const day=()=>1+Math.floor((s.time+480)/1440)
function rest(){pop('風丘小屋','<p>春季第 '+day()+' 日。時間會自然流逝，也可以直接休息到隔天。作物會成熟，動物不會挨餓。</p>'+btn('睡到明早','s.time=day()*1440;s.plots.forEach(p=>{if(p)p[1]=0});done(\'新的一天，田裡的作物成熟了\')','sun')+btn('欣賞風景　隱藏介面','P.close();quiet(true)','pine'))}
const roads=['霧杉林','風笛丘','舊石塔'],clues=['嫩芽間有一片帶著花香的青鱗。','牧童說，春風龍最愛聽笛子，也最討厭被叫醒。','塔壁刻著一行字，三處春風相遇之地，請輕輕吹奏。']
function travel(){pop('原野旅行','<p>選兩位同行，點選候補即可替換最早加入的夥伴。每趟消耗 1 糧食。</p>'+crew.map((n,i)=>btn(n+'　'+roads[i]+' 判定 +6','swap('+i+')','',s.team.includes(i))).join('')+'<small>選擇路線　✦ 代表已探索</small>'+roads.map((n,i)=>btn((s.trip[i]?'✦ ':'◇ ')+n+'　'+['月光莓種子','牧童的傳說','星燈圖紙'][i],'encounter('+i+')',['pine','wheat','lamp'][i],false,!s.food)).join('')+(!s.food?btn('糧食用完了，回農田收成','farm()'):'')+(s.trip.every(Boolean)&&!s.dragon.length?btn('追尋春風龍','seek()','flower',true):''))}
function swap(i){if(!s.team.includes(i))s.team=[s.team[1],i];save();travel()}
function encounter(i){pop(roads[i],'<p>'+['樹根堵住了林道，月光莓在對岸閃爍。','牧童的羊群走散了，只有一支舊笛能喚牠們回來。','石偶守著塔門，胸前刻著一輪太陽。'][i]+'</p><p>擲 D20 達到 12，隊伍加成 +'+((s.team.includes(i)?6:0)+s.bonus)+'。失敗仍有線索。</p>'+btn(['攀樹越溪','吹笛喚羊','迎戰石偶'][i],'resolveTrip('+i+',0)','map')+btn(['繞過小溪','沿山路逐隻尋找','走地下密道'][i]+'　多用 1 糧食，必定成功','resolveTrip('+i+',1)','bag',false,s.food<2))}
function resolveTrip(i,safe){let die=1+Math.floor(Math.random()*20),plus=(s.team.includes(i)?6:0)+s.bonus,win=safe||die+plus>=12;s.food-=1+safe;s.time+=safe?180:90;if(!safe)s.bonus=0;let newOne=!s.trip[i];s.trip[i]++;s.money+=win?12:2;let result=(safe?'平安抵達':'骰出 '+die+' + '+plus+(win?'　成功':'　遇到小麻煩'))+'，金幣 +'+(win?12:2);log(roads[i]+' · '+result);render();pop(roads[i],'<p>'+result+'</p><p>'+clues[i]+'</p><p>'+(newOne?['帶回月光莓種子！','學會了牧童的曲子。','解鎖星燈布置！'][i]:'沿途又見熟悉的景色。')+'</p>'+btn('繼續探索','travel()','map')+btn('回家','pan();P.close()','tent'))}
function seek(){pop('風從三處吹來','<p>山脊上有一團綠色的雲，正隨著呼吸一上一下。你會怎麼做？</p>'+btn('吹起牧童的曲子','s.dragon=[day()];log(\'第 \'+day()+\' 日 · 遠遠見到春風龍菲莉亞\');P.close();flight()','flower')+btn('大聲呼喚','done(\'雲團翻身了。或許該用柔和的聲音…\')'))}
function flight(){pan();say('菲莉亞打了個哈欠，整座山谷的花都開了。');let e=document.createElement('div');e.id='sky';e.innerHTML='<svg viewBox="0 0 200 100" fill="#26565b" opacity=".85"><path d="M0 68Q18 90 63 64L88 48L44 6Q92 10 113 43L139 11L133 46Q161 55 170 32L157 17L177 27L190 24L184 32L200 38L194 44L180 42Q161 72 137 64L157 76L143 75L122 65L98 65L74 84L80 69Q19 93 0 68"/></svg>';L.append(e);e.onanimationend=()=>e.remove()}
function journal(){pop('旅行手記','<small>春日篇　·　風之旅團　V0.1</small><p>傳說春風龍經過時，整片草原會在一夜之間開花。</p>'+clues.map((c,i)=>'<p>'+roads[i]+'　'+(s.trip[i]?c:'尚未調查')+'</p>').join('')+(s.dragon.length?btn('回想第 '+s.dragon[0]+' 日的相遇','P.close();flight()','flower'):btn('跟隨線索','travel()','map'))+'<small>最近足跡</small><p>'+s.log.slice(0,4).join('<br>')+'</p><small>進度自動保存在此瀏覽器。窄視窗可左右滑動。</small>')}
let prev=''
function render(){let m=(s.time+480)%1440,h=Math.floor(m/60),dark=h<6||h>=20
$('clock').innerHTML=img('sun')+'春　'+day()+' 日　'+String(h).padStart(2,0)+':'+String(Math.floor(m%60)).padStart(2,0)
$('light').style.background=dark?'#14245699':h>=17?'#fe833738':'transparent'
$('stock').innerHTML=img('coin')+s.money+img('wheat')+s.food+img('fish')+s.fish
let a=s.plots.map(p=>!p?'':p[1]<=now()?types[p[0]]:'sprout')
if(prev!==a.join()){prev=a.join();$('garden').innerHTML=a.map((n,i)=>'<button aria-label="'+(n||'播種')+'" onclick="field('+i+')">'+(n?img(n):'+')+'</button>').join('')}
if(now()>tip)$('hint').textContent=pick>=0?'點草地標記放置':a.some(n=>types.includes(n))?'✦　作物成熟了，點一下收成':a.includes('')?'點空地種下'+names[s.seed]:'點幼苗澆水，或去湖邊釣魚'}
function tick(){let t=now();s.time+=Math.max(0,t-s.last)/1000;s.last=t;if(s.net&&t-s.net>=45000){let n=Math.floor((t-s.net)/45000);s.fish+=Math.min(n,Math.max(0,8-s.fish));s.net+=45000*n}render();if(!document.hidden)save()}
drawDecor();tick();setInterval(tick,1000)
let c=$('fx'),ctx=c.getContext('2d');c.width=850;c.height=480
setInterval(()=>{let t=now()/1000;ctx.clearRect(0,0,850,480);for(let i=0;i<55;i++){ctx.fillStyle='rgba(255,255,193,'+(.45+.42*Math.sin(i+t))+')';ctx.fillRect((i*127+t*9)%850,190+i*53%275+Math.sin(t+i)*9,2,2)}
for(let i=0;i<7;i++){ctx.fillStyle='#fff9';ctx.fillRect(675+i*21,260+i*35%65,7+Math.sin(t*2+i)*6,1)}
for(let i=0;i<10;i++){ctx.fillStyle='#fff7';ctx.fillRect(154+Math.sin(t*.9+i*.3)*4-i,134-(t*6+i*5)%48,4,3)}},70)
let ac,timer,step=0
function music(){if(ac){clearInterval(timer);ac.close();ac=null;$('sound').innerText='♫';return}
ac=new AudioContext();$('sound').innerText='Ⅱ'
function note(n,v,d,type){let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.value=440*2**((n-69)/12);o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.07);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start();o.stop(t+d)}
timer=setInterval(()=>{let k=step++%48,b=Math.floor(k/6),n=[50,45,47,43,50,43,45,50][b];note(n+[0,7,12,16,12,7][k%6]-(b==2&&k%6==3?1:0),.041,1.1,'triangle');let f=[74,0,76,78,81,0,76,0,73,69,0,0,71,74,78,81,0,78,79,0,76,74,0,0,78,0,81,86,0,85,83,81,79,74,0,71,73,76,81,76,0,73,74,0,0,0,0,0][k];if(f)note(f,.049,.78,'sine')},260)}
V.addEventListener('wheel',e=>{if(!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX))V.scrollLeft+=e.deltaY})
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){Object.assign(s,JSON.parse(e.newValue));drawDecor();render()}})
