const P=$('panel'),song=$('song'),hour=()=>Math.floor((now()-s.at)/30000+8)%24
const icon=i=>typeof i==='number'?(sprites[i]?'<img class="sprite" src="'+(sprites[i].srcCache??=sprites[i].toDataURL())+'" alt="">':''):(i?'<img src="'+icons[i]+'" alt="">':'')
const button=(title,handler,i,sub='',primary=false,disabled=false)=>'<button '+(primary?'class="primary" ':'')+(disabled?'disabled ':'')+'onclick="'+handler+'">'+icon(i)+'<span>'+title+(sub?'<small>'+sub+'</small>':'')+'</span></button>'
const call=(fn,...args)=>fn+'('+args.map(x=>typeof x==='string'?"'"+x+"'":x).join(',')+')'
const pop=(title,body)=>{P.innerHTML='<h2>'+title+'<button aria-label="關閉" onclick="P.close()">×</button></h2><section>'+body+'</section>';if(!P.open)P.showModal();P.scrollTop=0}
P.onclick=e=>{if(e.target===P){let a=P.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)P.close()}}
let toast,hook
function notify(t){clearTimeout(toast);$('notice').textContent=t;toast=setTimeout(()=>$('notice').textContent='',3800)}
function done(t,id){P.close();save();hud();dirty=true;oldMarks='';if(id)focusTile(id);if(t)notify(t)}
function paint(id,html){let el=$(id);if(el.prev!==html){el.innerHTML=html;el.prev=html}}
function hud(){
let i=stage(),next=phases[i+1],day=hour(),minutes=Math.floor((now()-s.at)/500)%60
paint('date',icon('sun')+'<span><strong>春　'+s.day+' 日</strong><small>晴朗　'+String(day).padStart(2,'0')+':'+String(minutes).padStart(2,'0')+'</small></span>')
paint('resources',['coin',1,3,'wheat'].map((v,j)=>'<span title="'+resNames[j]+'">'+icon(v)+(unlimited?'∞':s[res[j]])+'</span>').join(''))
paint('tilt',views[s.tilt]+'　'+angles[s.tilt].toFixed(2));paint('gridKey',grid?'隱藏格線':'小六角格');paint('modeKey',unlimited?'∞ 自由建設':'旅行模式');let step=missing()[0]||'升級'+(next?.[0]||'')
paint('task','<strong><i>✦</i> '+phases[i][0]+'　'+N()+' 格</strong>'+(next?'<small>下一步　'+step+'</small><b><em style="width:'+Math.min(100,100*N()/phases[i][2])+'%"></em></b>':'<small>王國落成　繼續探索</small>'))
paint('guide',tool?'':N()===1?'點東邊的 ＋，試試銀溪谷':N()===2&&!stage()?'點「建造」鋪路架橋，或升級營地':!unlimited&&!s.food?'糧食用完了，點日期休息補給':'')
paint('dock',[['探霧','frontier()','map'],['建造','buildMenu()',5],['田園','farmMenu()',8],['旅團','team()',16],['手記','journal()','book']].map(([t,f,i])=>'<button onclick="'+f+'">'+icon(i)+t+'</button>').join(''))
}
function quiet(v){hide=v;$('ui').hidden=v;$('return').hidden=!v;oldMarks='';dirty=true}
function dayPanel(){pop('草原的一天','<p>每天約 12 分鐘。睡到明早，作物會成熟，旅團也會帶回補給。休息不收費，旅途中沒有期限。</p><div class="banner">'+icon('sun')+'<span>明早的收穫<small>'+cost(earn())+'</small></span></div>'+button('睡到明早','sleep()',4,'農田立即成熟',true)+button('隨身物品','inventory()','bag'))}
function sleep(){undo=null;advance();log('在草原迎接新的一天。');done('早安！補給已送到，作物也成熟了。')}
function inventory(){pop('隨身物品','<p>'+(unlimited?'建材與補給無限':cost(res.map(k=>s[k])))+' · 銀鱗魚 '+s.fish+'</p>'+button('煎銀鱗魚','trade(0)','fish','用 1 尾魚換 4 糧食',false,!s.fish)+button('購買補給','trade(1)','wheat','4 金幣換 3 糧食',false,s.gold<4)+button(s.bonus?'已備妥香草便當':'準備香草便當','trade(2)','bag','2 糧食換下一次擲骰 +4',false,!!s.bonus||!unlimited&&s.food<2)+button('休息與補給','dayPanel()',12,cost(earn())))}
function trade(i){undo=null;if(i===0&&s.fish){s.fish--;s.food+=4}if(i===1&&s.gold>=4){if(!unlimited)s.gold-=4;s.food+=3}if(i===2&&(unlimited||s.food>=2)&&!s.bonus){if(!unlimited)s.food-=2;s.bonus=4}save();hud();inventory()}
function goals(){let i=stage(),p=phases[i],m=missing()
pop('家園發展','<div class="banner">'+icon(builds[s.tiles[home].build][1])+'<span>'+p[0]+' · '+N()+' 格<small>'+phases.map(p=>p[0]).join(' / ')+'</small></span></div>'+(i<4?'<h3>下一階段　'+phases[i+1][0]+'</h3><p>'+(m.length?'尚需'+m.join('、'):'建設條件已達成')+'</p>'+button('升級為'+phases[i+1][0],'upgrade()',builds[p[1]][1],cost(p[3]),true,!!m.length||!has(p[3])):'<p>原野上的第一座帳篷，已經成為你的王國。接下來，由你決定它的模樣。</p>')+button('規劃建築','buildMenu()',5,'小屋與王宮在誕生地升級')+button('探索迷霧','frontier()','map','村莊、石門與古城藏在更遠處')+button('休息與補給','dayPanel()',12))}
function upgrade(){if(promote()){undo=null;setWorld();done('',home);pop('家園升級','<center>'+icon(builds[s.tiles[home].build][1]).replace('sprite','portrait')+'</center><p>'+['','第一盞燈亮了。從今天起，每一段旅程都有了歸處。','麥香飄過玫瑰籬笆，田園農莊落成了。','白鷺在風車上空盤旋，村民們送來了莊園的第一面旗幟。','從一片草地到雲丘王國，旅人們把這段故事寫進了歌裡。'][stage()]+'</p>'+button('看看家園','P.close();fit()',0,'',true))}else goals()}
function frontier(){if(!unlimited&&!s.food)return dayPanel();let id=adjacent(s.pos).some(free)?s.pos:ids().find(k=>adjacent(k).some(free));pop('選擇探路方向','<p>從（'+id+'）出發，選擇相鄰的迷霧。森林與山丘各連成三片，會迎來新的住民。</p>'+adjacent(id).map((n,i)=>free(n)?button(bear[i]+'方的雲霧',call('explore',n,i),'map',specials[N()+1]?'霧中似乎有座建築':'查看可選地形'):'').join('')+button('查看整張地圖','P.close();fit()',0,'也能直接點任意邊界的 ＋',true))}
function explore(id,dir=approach(id)){if(!free(id))return;if(!unlimited&&!s.food)return dayPanel()
let b=specials[N()+1],i=adjacent(id).findIndex(n=>s.tiles[n]);hot=id
pop('探開'+bear[dir]+'方迷霧',b?'<p>'+({village:'微風吹散霧氣，遠方傳來牧鈴和孩子的笑聲。',ruin:'青苔下的石柱，散發著幽藍色的光。',castle:'白鷺飛過一道又一道高牆，一面古老的旗幟在風裡獵獵作響。'})[b]+'</p>'+button('走近看看',call('reveal',id,0),'map',unlimited?'發現新地點':'消耗 1 糧食',true):'<p>選一片土地接在這裡。每相連一片同類地形，多得 2 金幣。下列收穫已含加成。</p>'+candidates().map(i=>button(types[i],call('reveal',id,i),21+i,cost(gain(id,i))+'<br>'+['適合農田、花園與牧羊','木材豐富，鄰近花園增收','可釣魚，鄰近農田增產','提供石材，適合風車','可建農田、花園或牧羊場','溪流相接，可架橋、垂釣與種花'][i])).join('')+(unlimited?'<small>自由建設 · 不消耗糧食</small>':'<small>探霧消耗 1 糧食，目前有 '+s.food+'。</small>'))}
function reveal(id,i){let from=s.pos,r=found(id,i);if(!r)return;undo=null;setWorld();discover={id,start:performance.now()}
walk(id);P.close();dirty=true;hud();hot=null
if(N()<=8||autoFit)fit();else focusTile(id)
if(r.b){pop('發現'+builds[r.b][0],icon(builds[r.b][1]).replace('sprite','portrait')+'<p>'+s.clues.at(-1)+'</p>'+button('前往拜訪',call('tileMenu',id),16,'獲得 '+cost(r.a),true)+button('欣賞地景','P.close()'))}
else notify(district(id)?(i===1?'林間出現精靈巡林人！':'矮人礦工來到山裡了！'):types[i]+'　'+cost(r.a))}
function listTiles(arr,fn){return arr.map(k=>{let t=s.tiles[k];return button((t.build?builds[t.build][0]:types[t.type])+'　('+k+')',call(fn,k),t.build?builds[t.build][1]:typeIcon[t.type],t.ripe?(t.ripe<=now()?'已成熟':'生長中'):t.build?types[t.type]:'尚未建設')}).join('')}
const options=t=>Object.keys(builds).filter(b=>allowed(t,b))
function tileMenu(id){
let t=s.tiles[id],b=t.build,info=(b?builds[b][0]:types[t.type]),st=''
if(district(id))st+='<p>'+ (t.type===1?'精靈林地 · 循著樹梢的風聲尋找巡林人。':'矮人石谷 · 山間傳來採礦聲。')+'</p>';if(id===home)st+=button('家園發展','goals()',builds[b][1],missing().join('、')||'查看發展進度',true)+button('紮營休息','dayPanel()',12)
if(t.type===2||t.type===5)st+=button('湖邊釣魚',call('lake',id),'fish',b==='dock'?'可使用悠閒垂釣':'建棧橋後可自動釣魚',true)
if(b==='farm')st+=cropPanel(id)
if(b==='sheep')st+=button('剪羊毛',call('wool',id),14,'每日可換 6 金幣',true,t.wool===s.day)
if(['castle','ruin','village'].includes(b))st+=adventure(id)
if(b==='garden'&&s.clues.length>=3)st+=button('在花叢間吹起搖籃曲','dragon()',19,'聽見花瓣在顫動嗎？',true)
if(b==='farm'&&t.harvests>=3)st+=button('檢查消失的麥穗','dragon(1)',8)
if(b&&builds[b][4])st+='<p>'+builds[b][4]+'</p>'
if(!b)st+='<small>可用資源　'+(unlimited?'建材與補給無限':cost(res.map(k=>s[k])))+'</small>'+options(t).map(n=>button('建造'+builds[n][0],call('place',id,n),builds[n][1],builds[n][4]+'<br>'+cost(builds[n][2]),false,!has(builds[n][2]))).join('')+button('補給材料','dayPanel()','bag')
if(b&&builds[b][2])st+=button('移動建築',call('moveMain',id),'map');st+=button('自由布置',call('decorate',id),'flower')+(b&&builds[b][2]?button('調整建築',call('removeAsk',id),'map','可全額收回建材'):'')
pop(info+'　·　'+(id===home?'誕生地':id),st)}
function removeAsk(id){pop('收回建材','<p>建材會全數歸還。地上的作物和該處的垂釣進度會清除，家園等級保留。</p>'+button('確認拆除',call('demolish',id))+button('原樣保留','P.close()'))}
function demolish(id){undo=null;let t=s.tiles[id];if(!unlimited)change(builds[t.build][2]);t.build='';delete t.ripe;delete t.anchor;delete t.turn;setWorld();if(s.boat===id)s.boat=0;done('建材已歸還',id)}
function farmMenu(){let a=ids().filter(k=>['farm','sheep','garden'].includes(s.tiles[k].build)||[2,5].includes(s.tiles[k].type))
pop('田園日常',(a.length?listTiles(a,'tileMenu'):'<p>先探霧，選擇草原或繁花原開墾農田。碧泉湖可以釣魚。</p>')+button('建造與布置','buildMenu()',5)+button('探霧','frontier()','map')+button('查看背包','inventory()','bag'))}
function cropPanel(id){let t=s.tiles[id];if(!t.ripe)return crops.map((n,i)=>button('種下'+n,call('sow',id,i),['wheat','berry','blue'][i],i===2&&!owns('ruin')?'探索古龍石門解鎖':[45,70,90][i]+' 秒 · 收成 '+[5,8,12][i]+' 金幣起',false,i===2&&!owns('ruin'))).join('')
return t.ripe<=now()?button('收成'+crops[t.crop],call('reap',id),'wheat','鄰湖或溪谷多收兩份糧，鄰磨坊多收五金幣',true):button('澆水',call('water',id),'sprout','再 '+Math.ceil((t.ripe-now())/1000)+' 秒成熟，每次澆水縮短 25 秒',true)}
function sow(id,i){undo=null;let t=s.tiles[id];t.crop=i;t.ripe=now()+[45,70,90][i]*1000;done('種下了'+crops[i]+'。點農田可澆水。',id)}
function water(id){s.tiles[id].ripe-=25000;done('澆水完成');tileMenu(id)}
function reap(id){undo=null;let t=s.tiles[id];if(!(t.ripe<=now()))return;let a=[[5,8,12][t.crop]+(near(id,'mill')?5:0),0,0,nt(id,2)+nt(id,5)?5:3];delete t.ripe;change(a);t.harvests=(t.harvests||0)+1;done('收成！'+cost(a)+(t.harvests===3?'　有小腳印…':''))}
function wool(id){undo=null;let t=s.tiles[id];if(t.wool!==s.day){t.wool=s.day;s.gold+=6;done('剪下的羊毛換得 6 金幣')}}
function lake(id){pop(s.tiles[id].type===2?'碧泉湖畔':'銀溪畔',button('拋竿','cast()','fish','等浮標下沉再按收線',true)+(s.tiles[id].build==='dock'?button(s.boat===id?'收起釣竿':'悠閒垂釣',call('net',id),13,'每 45 秒收一尾，魚簍可存 8 尾'):[2,5].includes(s.tiles[id].type)?button('建造棧橋',call('tileMenu',id),13):'')+button('湖邊料理','inventory()','bag','銀鱗魚 '+s.fish+' 尾'))}
function net(id){undo=null;s.castAt=now();s.boat=s.boat===id?0:id;done(s.boat?'開始悠閒垂釣':'釣竿收好了',id)}
function cast(){pop('等待魚訊','<p>水面很平靜…看到浮標下沉時就收線。</p>');hook=setTimeout(()=>{pop('浮標下沉了！',button('收線！','catchFish()','fish','',true));hook=setTimeout(()=>pop('魚溜走了',button('再試一次','cast()')),2400)},1500+Math.random()*2100)}
function catchFish(){clearTimeout(hook);s.fish++;done('釣到一尾銀鱗魚！')}
P.onclose=()=>clearTimeout(hook)
function team(){pop('同行旅人','<p>選兩人同行。點未上陣的旅人替換領隊，點已上陣的旅人可改為領隊。</p>'+party.map((n,i)=>button(n+(i===s.team[0]?' · 領隊':s.team.includes(i)?' · 同行':''),call('swap',i),16+i,['探林地或花原時木材 +2','每次探霧金幣 +1','探索岩石丘時石材 +2'][i],s.team.includes(i))).join('')+button('查看居民','residents()',36,'找到園丁、漁夫與鄰近的住民')+button('查看背包','inventory()','bag','準備旅途便當'))}
function swap(i){if(s.team.includes(i))s.team=[i,...s.team.filter(n=>n!==i)];else s.team=[s.team[1],i];save();team()}
function adventure(id){let t=s.tiles[id],i=['ruin','village','castle'].indexOf(t.build)
return '<p>'+['古代符文藏在滿是荊棘的山徑盡頭。','牧羊人的羊羔跑散了，牧童遞來一支舊笛。','塔樓的守門石偶舉起長槍，向你發起騎士挑戰。'][i]+'</p>'+(t.visit===s.day?'<p>今天已拜訪，明天再來吧。</p>':button(['尋找符文','吹奏牧歌','與石偶對戰'][i],call('roll',id,i),i+16,'D20 達 12 成功，'+party[i]+' +6，便當 +'+s.bonus,true)+button('花 2 糧食請村民協助',call('roll',id,i,1),'wheat','不用擲骰就能完成',false,!unlimited&&s.food<2))}
function roll(id,i,help=0){undo=null;let t=s.tiles[id];if(t.visit===s.day)return;t.visit=s.day
let die=1+Math.floor(Math.random()*20),bonus=(s.team.includes(i)?6:0)+s.bonus,win=help||die+bonus>=12
if(help){if(!unlimited)s.food-=2}else s.bonus=0
let a=win?[12,3,2,1]:[3,0,0,1];change(a);log(builds[t.build][0]+(win?'的委託完成。':'的村民送來慰勞品。'));save();hud()
pop(win?'委託完成':'差一點就成功了','<p>'+(help?'大家一起完成了任務。':'骰出 '+die+'，加成 '+bonus+'。')+(win?'村民開心地向你揮手。':'村民謝謝你的幫忙，邀你明天再來。')+'</p><p>'+cost(a)+'</p>'+button('回到原野','P.close()','map'))}
function dragon(i=0){if(!s.seen.includes(i)){s.seen.push(i);log(i?'麥穗龍在田埂睡著了。':'春風龍飛過雲海。')}
done(i?'田裡傳來小小的呼嚕聲。':'花瓣紛飛，春風龍掠過雲海。')
if(!i)effect=performance.now()+15300
else pop('麥穗龍的午睡','<p>田埂旁的小傢伙抱著麥穗，肚子圓得像剛出爐的麵包。牠在夢裡打了個小噴嚏，田裡便長出一排新芽。</p>'+button('輕輕離開','P.close()','wheat'))}
function journal(){pop('旅行手記','<div class="banner">'+icon('book')+'<span>雲海之丘 · '+phases[stage()][0]+'<small>足跡 '+N()+' 格　龍的線索 '+s.clues.length+' / 3</small></span></div>'+button('查看家園與目標','goals()',5,'',true)+'<h3>風中的傳說</h3><p>'+(s.clues.length?s.clues.join('<br>'):'牧童、古老的石門和失落的城堡，都曾留下龍的消息。繼續探霧吧。')+'</p>'+(s.clues.length===3?'<p>在玫瑰花園試著吹奏搖籃曲。</p>':'')+(s.seen.includes(0)?button('回想春風龍','dragon()',19):'')+(s.seen.includes(1)?button('麥穗龍的午睡','dragon(1)',8):'<small>還有農夫說，連收三次的田裡會有訪客。</small>')+riverLegend()+'<h3>沿途記事</h3><p>'+s.log.join('<br>')+'</p>')}
function music(){if(song.paused){song.volume=s.volume;song.play().catch(()=>notify('音樂未能播放，請再點一次'))}else song.pause()}
song.onplay=song.onpause=()=>{$('sound').classList.toggle('on',!song.paused);$('sound').title=song.paused?'播放草原配樂':'暫停草原配樂';$('sound').textContent=song.paused?'♫':'Ⅱ'}
function settings(){pop('原野設定','<p>風之旅團 · 雲海之丘　V0.4</p><small>原創配樂〈第一陣風〉</small><input aria-label="音量" type="range" min="0" max="1" step=".01" value="'+s.volume+'" oninput="song.volume=s.volume=+this.value;save()">'+button('播放／暫停','music()','sun')+button('純風景模式','P.close();quiet(true)',0)+button('世界與測試模式','modes()','map')+button('存檔搬家','transferMenu()','bag','匯出及匯入遊戲進度')+
 '<p>拖曳地圖，滾輪或雙指縮放。點空地散步、點建築操作。每片土地有 37 格，格線會在布置時顯示。按 R 旋轉占地，Esc 返回。</p><small>'+(storable?'自動存於此瀏覽器。首次會沿用同模式的 V0.3 進度，之後分開保存。':'此瀏覽器無法儲存進度。')+'</small><a class="link" href="v03/index.html">回到 V0.3 雲海之丘</a><a class="link" href="v02/index.html">回到 V0.2 雲海之丘</a><a class="link" href="classic/index.html">開啟 V0.1 春日原野</a>')}
function modes(){pop('遊玩模式','<p>目前是'+(unlimited?'自由建設。資源無限，建築立即落成，仍要保留地形和通道。':'旅行模式。每次探霧消耗 1 糧食，建設需備齊材料。')+'切換後會使用另一份獨立存檔。</p><a class="link" href="'+(unlimited?'index.html?journey':'index.html')+'">'+(unlimited?'切換至旅行模式':'切換至自由建設')+'</a>'+button('查看居民','residents()',36)+button('舊版與聲音設定','settings()','book'))}
function residents(){pop('原野居民','<p>農人會照料花草，漁夫在湖岸工作。三片相連的杉木林能遇見精靈，三片岩石丘會迎來矮人。居民不需要指派工作。</p>'+people.slice(1).map((p,i)=>button(p.name+' · '+p.job,call('lookAt',i+1),36+p.kind*4,p.next?'散步中':p.act)).join(''))}
function lookAt(n){let p=people[n];P.close();let a=cells[p.key];cam.x=a.x;cam.y=ground(a);cam.z=Math.max(cam.z,baseZoom*1.2);autoFit=false;notify(p.name+' · '+(p.next?'散步中':p.act))}
function talk(p){pop(p.name+' · '+p.job,icon(36+p.kind*4+2).replace('sprite','portrait')+'<p>'+['「溪邊的花今天開了，連山那一頭的蜜蜂都來了。」','「若看見葉子逆著風飛，記得往上看。說不定是春風龍翻了個身。」','「聽，這塊石頭敲起來很空。底下一定還有很深的洞。」','「我總在岸邊多坐一會兒。今天的雲像不像一尾大鯨魚？」'][p.kind]+'</p>'+button('看看其他居民','residents()',36)+button('繼續散步','P.close()','sprout'))}
function tilt(){s.tilt=(s.tilt+1)%3;cam.y=(cam.y+8)*angles[s.tilt]/angles[(s.tilt+2)%3]-8;for(let c of Object.values(cells))[c.x,c.y]=pxy(...c.key.split(',').map(Number));revision++;dirty=true;if(autoFit)fit();save();hud();notify(views[s.tilt]+'視角 · 高寬比 '+angles[s.tilt])}
function toggleGrid(){grid=!grid;dirty=true;hud();if(grid)notify('每片土地 37 格 · 點空格讓旅人走過去')}
function buildMenu(){let a=ids().filter(k=>!s.tiles[k].build)
pop('建造與布置',button('鋪路與架橋','wayMenu()',31,'選兩端，依地勢連成小徑或木橋',true)+button('小格自由布置','decorate()',32,'樹木、座椅、小屋與跨區城堡')+button(phases[stage()][0]+' · 升級家園','goals()',builds[s.tiles[home].build][1],missing().join('、')||'查看家園')+
(undo?button('復原上次布置','revert()','map'):'')+(a.length?'<h3>選一片地建造主要設施</h3>'+listTiles(a,'tileMenu'):'<p>每片土地可設一座主要設施，另可在空格布置多件物品。</p>')+button('探開新土地','frontier()','map'))}
function decorate(id){if(id)focusTile(id,true)
pop('小格自由布置','<p>點選物件，接著在地圖選位置。擺飾免費，可跨片布置。城堡需要 61 個連續小格，會保留水源和山峰。</p><div class="two">'+Object.entries(extras).filter(([k])=>k!=='moonstone'||s.seen.includes(2)).map(([k,d])=>button(d[0],call('begin',k),d[1],widthOf(k).length+' 格')).join('')+'</div>'+button('整理原生樹石',call('begin','cut'),3,'保留山峰、瀑布和水域')+(undo?button('復原上次布置','revert()','map'):'')+button('回建造選單','buildMenu()'))}
function moveMain(id){let t=s.tiles[id],o=taken[t.anchor||keyAt(id)];focusTile(id,true);begin(t.build,o)}
function place(id,k){focusTile(id,true);begin(k,null,id)}
function editItem(o){let j=s.extras.indexOf(o);if(j<0)return
pop(extras[o.kind][0],button('移動或旋轉','begin(s.extras['+j+'].kind,s.extras['+j+'])','map','',true)+button('收起布置','erase('+j+')')+button('前往所在地',call('tileMenu',cells[o.key].id)))}
function checkpoint(){undo=JSON.stringify({ways:s.ways,tiles:s.tiles,boat:s.boat,extras:s.extras,cut:s.cut,gold:s.gold,wood:s.wood,stone:s.stone,food:s.food,log:s.log})}
function erase(j){checkpoint();s.extras.splice(j,1);setWorld();done('已收起布置')}
function revert(){if(!undo)return;Object.assign(s,JSON.parse(undo));undo=null;setWorld();done('已復原上一次布置')}
function begin(kind,moving=null,land=null){P.close();tool={land,kind,moving,turn:moving?.turn||0,key:moving?.key||'',error:'',backup:grid}
 if(kind==='fort')fit()
 else if(cam.z<baseZoom*.8)focusTile(cells[moving?.key]?.id||s.pos,true)
 if(!tool.key&&kind!=='cut'){
 let choices=Object.keys(cells).filter(k=>(!land||cells[k].id===land)&&bounds(cells[k].id)).sort((a,b)=>Math.hypot(cells[a].x-cam.x,cells[a].y-cam.y)-Math.hypot(cells[b].x-cam.x,cells[b].y-cam.y))
 if(kind!=='fort'||choices.length>=61)tool.key=choices.find(k=>!validate(k,kind,0,moving))||''
 }
 if(tool.key)checkSpot()
 document.body.classList.add('editing');$('bar').hidden=false;toolbar();hud();dirty=true}
function checkSpot(){let o=tool
 o.error=o.land&&o.land!==cells[o.key]?.id?'請選原先指定的土地':o.kind==='cut'?(!cells[o.key]?.rock||cells[o.key]?.protected?'請選可整理的樹木或岩石':''):validate(o.key,o.kind,o.turn,o.moving)
}
function rotateTool(){if(!tool||tool.way)return;tool.turn=(tool.turn+1)%6;if(tool.key)checkSpot();toolbar();dirty=true}
function toolbar(){if(tool?.way)return wayBar()
 let o=tool,cut=o.kind==='cut',name=cut?'整理土地':(extras[o.kind]||builds[o.kind])[0]
 paint('bar','<div><b>'+name+(cut?'':' · '+widthOf(o.kind).length+' 格')+'</b>　'+(o.error||(!o.key?(o.kind==='fort'?'需跨片的平坦大地':'點選小格'):('位置可用'+(!cut?' · '+o.turn*60+'°':''))))+'</div><div><button onclick="stopEdit()">取消</button>'+(!cut&&widthOf(o.kind).length>1?'<button onclick="rotateTool()">旋轉</button>':'')+'<button class="go" onclick="confirmLot()" '+(o.error||!o.key?'disabled':'')+'>確認</button></div>')}
function stopEdit(){if(!tool)return;grid=tool.backup;tool=null;document.body.classList.remove('editing');$('bar').hidden=true;dirty=true;hud()}
function confirmLot(){if(tool?.way)return finishWay();if(!tool?.key)return;checkSpot();if(tool.error)return toolbar()
 let {key,turn,kind,moving}=tool,id=cells[key].id,main=!extras[kind]&&kind!=='cut'
 if(main&&!moving&&!has(builds[kind][2]))return notify('材料不足')
 checkpoint()
 if(kind==='cut')s.cut.push(key)
 else if(!main){
 if(kind==='fort')for(let k of footprint(key,kind,turn))if(cells[k].rock)s.cut.push(k)
 if(moving)Object.assign(moving,{key,turn});else s.extras.push({key,kind,turn})
 }else{
 let t=s.tiles[id]
 if(moving){let original=s.tiles[moving.id];if(moving.id!==id){
 for(let k of ['ripe','crop','harvests','wool']){if(k in original)t[k]=original[k];delete original[k]}
 original.build='';delete original.anchor;delete original.turn;if(s.boat===moving.id)s.boat=id
 }}else{change(builds[kind][2],-1);log('建好了'+builds[kind][0]+'。')}
 Object.assign(t,{build:kind,anchor:key,turn})}
 stopEdit();setWorld();done('布置完成');if(main&&kind==='farm'&&!moving)tileMenu(id)}
function previewLot(items,time){if(tool?.way)return previewWay()
 let o=tool;if(!o.key)return
 for(let key of (o.kind==='cut'?[o.key]:footprint(o.key,o.kind,o.turn))){
 let c=cells[key];if(!c)continue;outline(ctx,c,.94);ctx.fillStyle=o.error?'#e8484f99':'#3eeeb48c';ctx.fill();ctx.lineWidth=2/cam.z;ctx.strokeStyle=o.error?'#ffdacf':'#f7ffb8';ctx.stroke()
 }
 if(o.kind!=='cut'&&!o.error&&o.kind!=='path')buildImage({...o,id:cells[o.key].id},time,items,true)
}
function tap(x,y){
 let c=spot(x,y),[u,v]=unproject(x,y)
 let obj=shadowHits.slice().reverse().find(a=>Math.abs(a.x-u)<a.w*.4&&v>a.y-a.h*.86&&v<a.y+3)
 if(tool?.way)return pickWay(c)
 if(tool){tool.key=(tool.kind==='cut'&&obj?.key?obj.key:c?.key)||'';if(tool.key)checkSpot();else tool.error='請選已探索的土地';toolbar();dirty=true;return}
 if(!grid&&obj?.person){let p=obj.person;return p===hero?team():talk(p)}
 if(!grid&&obj?.tag){let o=obj.tag;return o.id?tileMenu(o.id):editItem(o)}
 if(!c){let id=atPoint(x,y);if(free(id))explore(id);return}
 let o=taken[c.key]||c.crossing||s.extras.find(o=>o.key===c.key)
 if(o)return o.id?tileMenu(o.id):editItem(o)
 if(grid&&c.way)return manageWay(c.way)
 if(c.water&&!c.bridge)return lake(c.id)
 if(!walkable(c.key))return tileMenu(c.id)
 if(!command(c.key))notify('暫時無法到達，請換個位置')
 else if(!grid&&!s.tiles[c.id].build)notify('已選 '+types[s.tiles[c.id].type]+' · 點「建造」規劃設施')
}
window.addEventListener('keydown',e=>{if(P.open)return;if(e.key==='Escape')tool?stopEdit():quiet(false);if(e.key.toLowerCase()==='r')rotateTool();if(e.key==='Home')fit();if(e.key==='+'||e.key==='=')zoom(1.2);if(e.key==='-')zoom(.83)})
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){s=JSON.parse(e.newValue);undo=null;stopEdit();setWorld();P.close();hud();dirty=true}})
resize();tickState();save();hud()
Promise.all([atlas,actors,tex,extrasImg,villagers].map(im=>im.decode())).then(generate).catch(err=>{console.error(err.stack);$('wait').textContent='圖像載入失敗，請重新整理'})
setInterval(()=>{if(document.hidden||tool)return;let a=s.day,b=s.fish;tickState();if(a!==s.day||b!==s.fish){save();undo=null}hud()},1000);requestAnimationFrame(frame)
