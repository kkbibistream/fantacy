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
paint('resources',['coin',1,3,'wheat'].map((v,j)=>'<span title="'+resNames[j]+'">'+icon(v)+s[res[j]]+'</span>').join(''))
let step=missing()[0]||'升級'+(next?.[0]||'')
paint('task','<strong><i>✦</i> '+phases[i][0]+'　'+N()+' 格</strong>'+(next?'<small>下一步　'+step+'</small><b><em style="width:'+Math.min(100,100*N()/phases[i][2])+'%"></em></b>':'<small>王國落成　繼續探索</small>'))
paint('guide',N()===1?'點選雲霧中的 ＋，拓展第一片土地':N()===2&&!stage()?'點草地建造，點營地升級小屋':!s.food?'糧食用完了，點日期休息補給':'')
paint('dock',[['探霧','frontier()','map'],['建造','buildMenu()',5],['田園','farmMenu()',8],['旅團','team()',16],['手記','journal()','book']].map(([t,f,i])=>'<button onclick="'+f+'">'+icon(i)+t+'</button>').join(''))
}
function quiet(v){hide=v;$('ui').hidden=v;$('return').hidden=!v;oldMarks='';dirty=true}
function dayPanel(){pop('草原的一天','<p>每天約 12 分鐘。睡到明早，作物會成熟，旅團也會帶回補給。休息不收費，旅途中沒有期限。</p><div class="banner">'+icon('sun')+'<span>明早的收穫<small>'+cost(earn())+'</small></span></div>'+button('睡到明早','sleep()',4,'農田立即成熟',true)+button('隨身物品','inventory()','bag'))}
function sleep(){advance();log('在草原迎接新的一天。');done('早安！補給已送到，作物也成熟了。')}
function inventory(){pop('隨身物品','<p>'+cost(res.map(k=>s[k]))+' · 銀鱗魚 '+s.fish+'</p>'+button('煎銀鱗魚','trade(0)','fish','用 1 尾魚換 4 糧食',false,!s.fish)+button('購買補給','trade(1)','wheat','4 金幣換 3 糧食',false,s.gold<4)+button(s.bonus?'已備妥香草便當':'準備香草便當','trade(2)','bag','2 糧食換下一次擲骰 +4',false,!!s.bonus||s.food<2)+button('休息與補給','dayPanel()',12,cost(earn())))}
function trade(i){if(i===0&&s.fish){s.fish--;s.food+=4}if(i===1&&s.gold>=4){s.gold-=4;s.food+=3}if(i===2&&s.food>=2&&!s.bonus){s.food-=2;s.bonus=4}save();hud();inventory()}
function goals(){let i=stage(),p=phases[i],m=missing()
pop('家園發展','<div class="banner">'+icon(builds[s.tiles[home].build][1])+'<span>'+p[0]+' · '+N()+' 格<small>'+phases.map(p=>p[0]).join(' / ')+'</small></span></div>'+(i<4?'<h3>下一階段　'+phases[i+1][0]+'</h3><p>'+(m.length?'尚需'+m.join('、'):'建設條件已達成')+'</p>'+button('升級為'+phases[i+1][0],'upgrade()',builds[p[1]][1],cost(p[3]),true,!!m.length||!has(p[3])):'<p>原野上的第一座帳篷，已經成為你的王國。接下來，由你決定它的模樣。</p>')+button('規劃建築','buildMenu()',5,'小屋與王宮在誕生地升級')+button('探索迷霧','frontier()','map','村莊、石門與古城藏在更遠處')+button('休息與補給','dayPanel()',12))}
function upgrade(){if(promote()){done('',home);pop('家園升級','<center>'+icon(builds[s.tiles[home].build][1]).replace('sprite','portrait')+'</center><p>'+['','第一盞燈亮了。從今天起，每一段旅程都有了歸處。','麥香飄過玫瑰籬笆，田園農莊落成了。','白鷺在風車上空盤旋，村民們送來了莊園的第一面旗幟。','從一片草地到雲丘王國，旅人們把這段故事寫進了歌裡。'][stage()]+'</p>'+button('看看家園','P.close();fit()',0,'',true))}else goals()}
function frontier(){if(!s.food)return dayPanel();let id=adjacent(s.pos).some(free)?s.pos:ids().find(k=>adjacent(k).some(free));pop('選擇探路方向','<p>從（'+id+'）出發，每次用 1 糧食揭開相鄰的一格。遇到自然地形時，可以從三片板塊中選一片。</p>'+adjacent(id).map((n,i)=>free(n)?button(bear[i]+'方的雲霧',call('explore',n,i),'map',specials[N()+1]?'霧中似乎有座建築':'查看可選地形'):'').join('')+button('查看整張地圖','P.close();fit()',0,'也能直接點任意邊界的 ＋',true))}
function explore(id,dir=approach(id)){if(!free(id))return;if(!s.food)return dayPanel()
let b=specials[N()+1],i=adjacent(id).findIndex(n=>s.tiles[n]);hot=id
pop('探開'+bear[dir]+'方迷霧',b?'<p>'+({village:'微風吹散霧氣，遠方傳來牧鈴和孩子的笑聲。',ruin:'青苔下的石柱，散發著幽藍色的光。',castle:'白鷺飛過一道又一道高牆，一面古老的旗幟在風裡獵獵作響。'})[b]+'</p>'+button('走近看看',call('reveal',id,0),'map','消耗 1 糧食',true):'<p>選一片土地接在這裡。每相連一片同類地形，多得 2 金幣。下列收穫已含加成。</p>'+candidates().map(i=>button(types[i],call('reveal',id,i),21+i,cost(gain(id,i))+'<br>'+['適合農田、花園與牧羊','木材豐富，鄰近花園增收','可釣魚，鄰近農田增產','提供石材，適合風車','可建農田、花園或牧羊場'][i])).join('')+'<small>探霧消耗 1 糧食，目前有 '+s.food+'。</small>')}
function reveal(id,i){let from=s.pos,r=found(id,i);if(!r)return;discover={id,start:performance.now()}
s.pos=from;walk(id);P.close();dirty=true;hud();hot=null
if(N()<=8||autoFit)fit();else focusTile(id)
if(r.b){pop('發現'+builds[r.b][0],icon(builds[r.b][1]).replace('sprite','portrait')+'<p>'+s.clues.at(-1)+'</p>'+button('前往拜訪',call('tileMenu',id),16,'獲得 '+cost(r.a),true)+button('欣賞地景','P.close()'))}
else notify(types[i]+'　'+cost(r.a))}
function listTiles(arr,fn){return arr.map(k=>{let t=s.tiles[k];return button((t.build?builds[t.build][0]:types[t.type])+'　('+k+')',call(fn,k),t.build?builds[t.build][1]:typeIcon[t.type],t.ripe?(t.ripe<=now()?'已成熟':'生長中'):t.build?types[t.type]:'尚未建設')}).join('')}
const options=t=>Object.keys(builds).filter(b=>allowed(t,b))
function buildMenu(){let a=ids().filter(k=>!s.tiles[k].build)
pop('建造與布置',button(phases[stage()][0]+' · 升級家園','goals()',builds[s.tiles[home].build][1],missing().join('、')||'查看家園',true)+button('自由布置','decorList()','flower','純裝飾，不花費材料')+(a.length?'<h3>選一片空地</h3>'+listTiles(a,'tileMenu'):'<p>目前沒有空地，再探開一片迷霧吧。</p>')+button('探開新土地','frontier()','map'))}
function decorList(){pop('選擇布置地點',listTiles(ids(),'decorate'))}
function decorate(id){focusTile(id);let t=s.tiles[id];pop('自由布置','<p>可在每一格加上一件擺飾，重複使用不花費材料。</p><div class="two">'+[0,2,3,12,1,4].map((n,i)=>button(['橡樹','花叢','苔石','營火','杉樹','小帳篷'][i],call('put',id,n),n,'',t.deco===n)).join('')+'</div>'+(t.deco!=null?button('換到另一側',call('put',id,-2))+button('收起裝飾',call('put',id,-1)) :''))}
function put(id,n){let t=s.tiles[id];if(n===-2)t.side=!t.side;else t.deco=n<0?null:n;done('布置完成',id)}
function tileMenu(id){
let t=s.tiles[id],b=t.build,info=(b?builds[b][0]:types[t.type]),st=''
if(id===home)st+=button('家園發展','goals()',builds[b][1],missing().join('、')||'查看發展進度',true)+button('紮營休息','dayPanel()',12)
if(t.type===2)st+=button('湖邊釣魚',call('lake',id),'fish',b==='dock'?'可使用悠閒垂釣':'建棧橋後可自動釣魚',true)
if(b==='farm')st+=cropPanel(id)
if(b==='sheep')st+=button('剪羊毛',call('wool',id),14,'每日可換 6 金幣',true,t.wool===s.day)
if(['castle','ruin','village'].includes(b))st+=adventure(id)
if(b==='garden'&&s.clues.length>=3)st+=button('在花叢間吹起搖籃曲','dragon()',19,'聽見花瓣在顫動嗎？',true)
if(b==='farm'&&t.harvests>=3)st+=button('檢查消失的麥穗','dragon(1)',8)
if(b&&builds[b][4])st+='<p>'+builds[b][4]+'</p>'
if(!b)st+='<small>可用資源　'+cost(res.map(k=>s[k]))+'</small>'+options(t).map(n=>button('建造'+builds[n][0],call('place',id,n),builds[n][1],builds[n][4]+'<br>'+cost(builds[n][2]),false,!has(builds[n][2]))).join('')+button('補給材料','dayPanel()','bag')
st+=button('布置這一格',call('decorate',id),'flower')+(b&&builds[b][2]?button('調整建築',call('removeAsk',id),'map','可全額收回建材'):'')
pop(info+'　·　'+(id===home?'誕生地':id),st)}
function removeAsk(id){pop('收回建材','<p>建材會全數歸還。地上的作物和該處的垂釣進度會清除，家園等級保留。</p>'+button('確認拆除',call('demolish',id))+button('原樣保留','P.close()'))}
function demolish(id){let t=s.tiles[id];change(builds[t.build][2]);t.build='';delete t.ripe;if(s.boat===id)s.boat=0;done('建材已歸還',id)}
function place(id,b){if(construct(id,b)){walk(id);done(builds[b][0]+' 建好了',id);if(b==='farm')tileMenu(id)}}
function farmMenu(){let a=ids().filter(k=>['farm','sheep','garden'].includes(s.tiles[k].build)||s.tiles[k].type===2)
pop('田園日常',(a.length?listTiles(a,'tileMenu'):'<p>先探霧，選擇草原或繁花原開墾農田。碧泉湖可以釣魚。</p>')+button('建造與布置','buildMenu()',5)+button('探霧','frontier()','map')+button('查看背包','inventory()','bag'))}
function cropPanel(id){let t=s.tiles[id];if(!t.ripe)return crops.map((n,i)=>button('種下'+n,call('sow',id,i),['wheat','berry','blue'][i],i===2&&!owns('ruin')?'探索古龍石門解鎖':[45,70,90][i]+' 秒 · 收成 '+[5,8,12][i]+' 金幣起',false,i===2&&!owns('ruin'))).join('')
return t.ripe<=now()?button('收成'+crops[t.crop],call('reap',id),'wheat','鄰湖多收兩份糧，鄰磨坊多收五金幣',true):button('澆水',call('water',id),'sprout','再 '+Math.ceil((t.ripe-now())/1000)+' 秒成熟，每次澆水縮短 25 秒',true)}
function sow(id,i){let t=s.tiles[id];t.crop=i;t.ripe=now()+[45,70,90][i]*1000;done('種下了'+crops[i]+'。點農田可澆水。',id)}
function water(id){s.tiles[id].ripe-=25000;done('澆水完成');tileMenu(id)}
function reap(id){let t=s.tiles[id];if(!(t.ripe<=now()))return;let a=[[5,8,12][t.crop]+(near(id,'mill')?5:0),0,0,nt(id,2)?5:3];delete t.ripe;change(a);t.harvests=(t.harvests||0)+1;done('收成！'+cost(a)+(t.harvests===3?'　有小腳印…':''))}
function wool(id){let t=s.tiles[id];if(t.wool!==s.day){t.wool=s.day;s.gold+=6;done('剪下的羊毛換得 6 金幣')}}
function lake(id){pop('碧泉湖畔',button('拋竿','cast()','fish','等浮標下沉再按收線',true)+(s.tiles[id].build==='dock'?button(s.boat===id?'收起釣竿':'悠閒垂釣',call('net',id),13,'每 45 秒收一尾，魚簍可存 8 尾'):button('建造棧橋',call('tileMenu',id),13))+button('湖邊料理','inventory()','bag','銀鱗魚 '+s.fish+' 尾'))}
function net(id){s.boat=s.boat===id?0:id;done(s.boat?'開始悠閒垂釣':'釣竿收好了',id)}
function cast(){pop('等待魚訊','<p>水面很平靜…看到浮標下沉時就收線。</p>');hook=setTimeout(()=>{pop('浮標下沉了！',button('收線！','catchFish()','fish','',true));hook=setTimeout(()=>pop('魚溜走了',button('再試一次','cast()')),2400)},1500+Math.random()*2100)}
function catchFish(){clearTimeout(hook);s.fish++;done('釣到一尾銀鱗魚！')}
P.onclose=()=>clearTimeout(hook)
function team(){pop('同行旅人','<p>選兩人同行。點未上陣的旅人替換領隊，點已上陣的旅人可改為領隊。</p>'+party.map((n,i)=>button(n+(i===s.team[0]?' · 領隊':s.team.includes(i)?' · 同行':''),call('swap',i),16+i,['探林地或花原時木材 +2','每次探霧金幣 +1','探索岩石丘時石材 +2'][i],s.team.includes(i))).join('')+button('查看背包','inventory()','bag','準備旅途便當'))}
function swap(i){if(s.team.includes(i))s.team=[i,...s.team.filter(n=>n!==i)];else s.team=[s.team[1],i];save();team()}
function adventure(id){let t=s.tiles[id],i=['ruin','village','castle'].indexOf(t.build)
return '<p>'+['古代符文藏在滿是荊棘的山徑盡頭。','牧羊人的羊羔跑散了，牧童遞來一支舊笛。','塔樓的守門石偶舉起長槍，向你發起騎士挑戰。'][i]+'</p>'+(t.visit===s.day?'<p>今天已拜訪，明天再來吧。</p>':button(['尋找符文','吹奏牧歌','與石偶對戰'][i],call('roll',id,i),i+16,'D20 達 12 成功，'+party[i]+' +6，便當 +'+s.bonus,true)+button('花 2 糧食請村民協助',call('roll',id,i,1),'wheat','不用擲骰就能完成',false,s.food<2))}
function roll(id,i,help=0){let t=s.tiles[id];if(t.visit===s.day)return;t.visit=s.day
let die=1+Math.floor(Math.random()*20),bonus=(s.team.includes(i)?6:0)+s.bonus,win=help||die+bonus>=12
if(help)s.food-=2;else s.bonus=0
let a=win?[12,3,2,1]:[3,0,0,1];change(a);log(builds[t.build][0]+(win?'的委託完成。':'的村民送來慰勞品。'));save();hud()
pop(win?'委託完成':'差一點就成功了','<p>'+(help?'大家一起完成了任務。':'骰出 '+die+'，加成 '+bonus+'。')+(win?'村民開心地向你揮手。':'村民謝謝你的幫忙，邀你明天再來。')+'</p><p>'+cost(a)+'</p>'+button('回到原野','P.close()','map'))}
function dragon(i=0){if(!s.seen.includes(i)){s.seen.push(i);log(i?'麥穗龍在田埂睡著了。':'春風龍飛過雲海。')}
done(i?'田裡傳來小小的呼嚕聲。':'花瓣紛飛，春風龍掠過雲海。')
if(!i)effect=performance.now()+15300
else pop('麥穗龍的午睡','<p>田埂旁的小傢伙抱著麥穗，肚子圓得像剛出爐的麵包。牠在夢裡打了個小噴嚏，田裡便長出一排新芽。</p>'+button('輕輕離開','P.close()','wheat'))}
function journal(){pop('旅行手記','<div class="banner">'+icon('book')+'<span>雲海之丘 · '+phases[stage()][0]+'<small>足跡 '+N()+' 格　龍的線索 '+s.clues.length+' / 3</small></span></div>'+button('查看家園與目標','goals()',5,'',true)+'<h3>風中的傳說</h3><p>'+(s.clues.length?s.clues.join('<br>'):'牧童、古老的石門和失落的城堡，都曾留下龍的消息。繼續探霧吧。')+'</p>'+(s.clues.length===3?'<p>在玫瑰花園試著吹奏搖籃曲。</p>':'')+(s.seen.includes(0)?button('回想春風龍','dragon()',19):'')+(s.seen.includes(1)?button('麥穗龍的午睡','dragon(1)',8):'<small>還有農夫說，連收三次的田裡會有訪客。</small>')+'<h3>沿途記事</h3><p>'+s.log.join('<br>')+'</p>')}
function music(){if(song.paused){song.volume=s.volume;song.play().catch(()=>notify('音樂未能播放，請再點一次'))}else song.pause()}
song.onplay=song.onpause=()=>{$('sound').classList.toggle('on',!song.paused);$('sound').title=song.paused?'播放草原配樂':'暫停草原配樂';$('sound').textContent=song.paused?'♫':'Ⅱ'}
function settings(){pop('原野設定','<p>風之旅團 · 雲海之丘　V0.2</p><small>原創配樂〈第一陣風〉</small><input aria-label="音量" type="range" min="0" max="1" step=".01" value="'+s.volume+'" oninput="song.volume=s.volume=+this.value;save()">'+button('播放／暫停','music()','sun')+button('純風景模式','P.close();quiet(true)',0)+'<p>拖曳移動地圖，滾輪或雙指縮放。點土地拜訪或建造，點左上角日期可睡到隔天。離線最多累計三天補給。</p><small>'+(storable?'進度自動保存在這個瀏覽器。':'此瀏覽器無法儲存進度。')+'舊版家園和新版各自存檔。</small><a class="link" href="classic/index.html">開啟 V0.1 春日原野</a>')}
window.addEventListener('keydown',e=>{if(P.open)return;if(e.key==='Escape')quiet(false);if(e.key==='Home')fit();if(e.key==='+'||e.key==='=')zoom(1.2);if(e.key==='-')zoom(.83)})
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){s=JSON.parse(e.newValue);terrainCache.clear();oldMarks='';P.close();hud();dirty=true}})
resize();tickState();save();hud()
Promise.all([atlas,actors,tex].map(im=>im.decode())).then(generate).catch(err=>{console.error(err.stack);$('wait').textContent='圖像載入失敗，請重新整理'})
setInterval(()=>{if(document.hidden)return;let a=s.day,b=s.fish;tickState();if(a!==s.day||b!==s.fish)save();hud()},1000);requestAnimationFrame(frame)
