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
