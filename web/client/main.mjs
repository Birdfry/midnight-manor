import {animateCoins} from './coin.mjs'
import {assets} from './art.mjs'
import {sky,artScene,canvas2d,tesser} from './architecture.mjs'
import {Board,buildGame} from './view.mjs'
import {languages,descriptions,guide,icon} from './guide.mjs'
import {Heist} from './engine.mjs'
import {newPlayer,inventory,validate,place,cost,clean,clamp,iconId,isTrap,ORDER,DEFAULT,PRICE,directions,directionNames,raidView,relocate,defaultKeys,keyOptions,bindKey} from './rules.mjs'
const $=s=>document.getElementById(s)
const get=(k,d)=>{try{return localStorage.getItem('manor.'+k)??d}catch{return d}}
const put=(k,v)=>{try{localStorage.setItem('manor.'+k,v)}catch{}}
let L=+(get('lang','0')==='1'),muted=get('sound','1')==='0'
const t=k=>languages[k]?.[L]??k
let ctx
function audioStart(){
  if(muted)return
  try{
    if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)()
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }catch{}
}
function note(hz,d=.1,v=.055,at=0,type='sine',end=hz*.92){
  if(!ctx||muted||ctx.state!=='running')return
  let f=ctx.createOscillator(),g=ctx.createGain(),n=ctx.currentTime+at
  f.type=type;f.frequency.setValueAtTime(hz,n);f.frequency.exponentialRampToValueAtTime(end,n+d)
  g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(v,n+.009);g.gain.exponentialRampToValueAtTime(.0001,n+d)
  f.connect(g);g.connect(ctx.destination);f.start(n);f.stop(n+d+.005)
}
function sfx(s){
  if(muted)return
  if(['select','click','resume'].includes(s)){note(660,.085,.048);note(988,.12,.036,.04)}
  else if(s==='step'){for(let i=0;i<4;i++)note(110+i%2*22,.11,.057,i*.295,'triangle',50)}
  else if(s==='jump')note(220,.28,.07,0,'sine',675)
  else if(s==='enter'){note(330,.26,.065,0,'triangle',190);note(590,.42,.06,.07,'sine',300)}
  else if(s==='ring'){note(890,.45,.054);note(1340,.4,.035,.016)}
  else if(s==='trap'){note(236,.32,.06,0,'triangle',54);note(119,.18,.07,.07,'sawtooth',56)}
  else if(s==='caught'||s==='lost'){[392,329.63,246.94,196].forEach((n,i)=>note(n,.5,.07,.145*i,'triangle',n*.875))}
  else if(s==='treasure'||s==='won'){(s==='won'?[392,523,659,784,1046,1318,1568]:[659,784,988,1318]).forEach((n,i)=>note(n,.55,.069,.095*i,'triangle',n))}
}
const icons={
 settings:'<path d="m9.5 2 5 0 .6 2.3 2 .9 2.3-1.1 2.5 4.2-1.8 1.7v3.8l1.8 1.8-2.5 4.2-2.4-1-1.9.9-.6 2.3h-5l-.6-2.3-2-.9-2.3 1-2.5-4.2 1.8-1.8v-3.8L2.1 8.3l2.5-4.2L7 5.2l1.9-.9Z"/><circle cx="12" cy="12" r="3.6"/>',
 message:'<path d="M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-6 4v-5a3 3 0 0 1-1-2V7a3 3 0 0 1 3-3Z"/><path d="M8 9h8m-8 4h5"/>',
 language:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.35" ry="9.5"/><path d="M3 12h18"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 9a4.4 4.4 0 0 1 0 6M19 5.8a8.7 8.7 0 0 1 0 12.4"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m17 10 5 5m0-5-5 5"/>',
 help:'<path d="M7 7.8C7 1 17.5 1 17.5 7.1c0 3.9-5.4 3.9-5.4 7" stroke-width="3.6"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/>',
 pause:'<path stroke-width="4.8" d="M7.5 5v14m9-14v14"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 arrow:'<path d="M12 20V4M4 12l8-8 8 8"/>'
}
const svg=(k,r=0)=>'<svg aria-hidden="true" viewBox="0 0 24 24" style="transform:rotate('+r+'deg)">'+icons[k]+'</svg>'
Object.assign(icons,{
 home:'<path d="M3 11l9-8 9 8v9h-6v-6H9v6H3Z"/>',
 shop:'<path d="M4 12v9h16v-9M5 3h14l3 6a3.3 3.3 0 0 1-6.6 0 3.4 3.4 0 0 1-6.8 0A3.3 3.3 0 0 1 2 9Z"/><path d="M10 21v-5h4v5"/>',
 sword:'<path d="M3 3l4 1 12 13-2 2L4 7Z" fill="#fff3cd"/><path d="m15 20 5-5m-2 3 3.5 3.5M8.8 14 5 17l2 2 4-4M14 9l3-5 4-1-1 4-4 4M4 15l5 5m-3-2-3.5 3.5"/>',
 solo:'<path d="M6 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5a1 1 0 0 0-1.5.9Z" fill="currentColor"/>',
 check:'<path d="m4 12 5 5L20 6"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 4V3H4v12h1"/>',
 zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',map:'<path d="M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
 room:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 20V12l9-5M3 7l9 5"/>',undo:'<path d="M4 10h11a6 6 0 0 1 0 12h-3M9 5l-5 5 5 5"/>',
 erase:'<path d="M8 20 3 15 15 3l7 7-10 10H8Zm-1-9 7 7m-4 2h11"/>',plus:'<path d="M4 12h16M12 4v16"/>',
 tools:'<path d="m3 21 3-7L17 3l4 4-11 11-7 3Zm11-15 4 4M6 14l4 4"/>'
})
const tr=(en,zh)=>L?zh:en
const escaped=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const title=k=>k==='fake'?t('decoyItem'):t(k)
const btn=(action,txt,cls='',attrs='')=>'<button class="'+cls+'" data-do="'+action+'" '+attrs+'>'+txt+'</button>'
const circle=(action,name,label)=>btn(action,svg(name),'circle','aria-label="'+label+'" title="'+label+'"')
const token='<canvas class="token" aria-hidden="true" width="120" height="120"></canvas>', hero=i=>'<i class="hero" style="background-image:var(--hero'+i+')"></i>'
const faces=['fox','tiger','bunny']
const piece=k=>['room','erase'].includes(k)?svg(k):icon(iconId(k))
const money=n=>Number(n).toLocaleString('en-US')
const query=new URLSearchParams(location.search)
const guest=query.has('guest')
const makeId=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('')
let key=get('player','')
if(guest){try{key=sessionStorage.getItem('guest')||makeId();sessionStorage.setItem('guest',key)}catch{key=makeId()}}
else if(!key){key=makeId();put('player',key)}
const page=$('page'),dialog=$('dialog')
let tuning=DEFAULT,version=-1
function applyTuning(state){
  if(!state||state.version<=version)return
  version=state.version;tuning=state.values
  if(game)game.config=tuning
  if(['purchase','detail','help'].includes(modal))close()
  if(view==='shop'){
    const pos=document.querySelector('.cards')?.scrollTop||0
    storePage();document.querySelector('.cards').scrollTop=pos
  }
  if(view==='edit'&&draft&&!carry)refreshEditor()
  if(view==='wait'&&race)waiting()
}
async function pollTuning(){
  try{
    if(!document.hidden&&!['wait','race'].includes(view)){
      const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"balance"}',signal:AbortSignal.timeout(5000)})
      if(res.ok)applyTuning(await res.json())
    }
  }catch{}finally{setTimeout(pollTuning,2400)}
}
const description=k=>k==='bugs'?tr('Silent bites every '+tuning.bugInterval+' s.','每 '+tuning.bugInterval+' 秒叮咬一次，无声。'):
  k==='bell'?descriptions[k][L].replace('10',tuning.bellTaps):descriptions[k][L]
let A,p=newPlayer(),loaded=false,race=null,game=null,view='home',modal='',connected=false,noticeTimer,elapsed=0
let safeCastle,choiceInFlight=null,board,other,small,activeTool='real',draft,history=[],shopTab=0,zoom=false,dirty=false,practice=false
let serverDelta=0,nextSync=0,pending=0,queue=Promise.resolve(),retry=0,lastClock=0,roomWinner,now=0,resultTime=0
function toast(msg){
  const box=$('toast')
  clearTimeout(noticeTimer)
  box.textContent=msg;box.hidden=false
  noticeTimer=setTimeout(()=>box.hidden=true,2600)
}
function write(el,html){if(el.__last!==html){el.innerHTML=html;el.__last=html}}
function header(){
  const playing=view==='race'||view==='solo',back=view!=='home'&&view!=='result'
  const cash='<div class="wallet" title="Tesser">'+token+'<b>'+money(p.coins)+'</b><span>Tesser</span></div>'
  const home=back?circle('back',view==='race'||view==='wait'?'close':'home',view==='race'||view==='wait'?t('leave'):t('home')):''
  const right=btn('lang',svg('language')+(L?'中':'EN'),'lang','aria-label="English / 中文"')+circle('sound',muted?'mute':'sound',t(muted?'soundOn':'soundOff'))+circle('help','help',t('help'))+(view==='home'?circle('settings','settings',t('settings')):'')
  let heading={shop:t('shop'),edit:t('manor'),lobby:t('lobby'),solo:t(practice?'test':'solo')}[view]
  write($('bar'),'<div class="inline">'+home+(playing?'':cash)+'</div>'+(view==='race'?'<span class="timer" id="timer"></span>':heading?'<h2>'+heading+'</h2>':'')+'<div class="inline">'+right+(view==='solo'?circle('pause','pause',t('pause')):'')+'</div>')
  document.documentElement.lang=L?'zh-CN':'en'
}
function castleStats(){
  const count=inventory(p.map)
  const traps=ORDER.reduce((n,k)=>n+count[k],0)
  write($('homeStats'),'<b>'+(p.name?escaped(p.name)+tr('’s castle','的城堡'):tr('My castle','我的城堡'))+'</b>'+[
    ['room',count.room,30,t('room')],['guard',count.guard,4,t('guard')],['cans',traps,16,t('traps')]
  ].map(([key,n,cap,name])=>'<span title="'+name+'" aria-label="'+name+' '+n+' / '+cap+'">'+piece(key)+n+'<small>/'+cap+'</small></span>').join(''))
}
function render(){
  header()
  $('app').dataset.view=view
  if(view==='home'){
    page.innerHTML='<section class="cover">'+
      '<h1 aria-label="Midnight Manor">Midnight <strong>Manor</strong></h1>'+
      '<div class="homeStats" id="homeStats"></div>'+
      btn('edit','<canvas id="island"></canvas>','castle','aria-label="'+tr('Open my castle editor','编辑我的城堡')+'"')+
      '<nav class="menuBtns">'+
      btn('lobby',svg('sword')+t('lobby'),'purple battle')+
      btn('solo',svg('solo')+t('solo'),'soloBtn')+
      btn('edit',svg('tools')+t('edit'),'editBtn')+
      btn('shop',svg('shop')+t('shop'),'yellow shopBtn')+'</nav></section>'
    if(loaded)castleStats()
    else $('homeStats').textContent=tr('Loading your castle…','正在载入你的城堡…')
  }else if(view==='lobby'){
    const code=query.get('room')
    page.innerHTML='<div class="center"><section class="panel lobby"><div class="duo">'+hero(0)+'<strong>VS</strong>'+hero(1)+'</div><h2>'+tr('Race a friend','和好友竞速')+'</h2><p>'+tr('Break into each other’s manor. First out with the treasure wins.','互闯对方的宅邸，先带出真宝箱的人获胜。')+'</p>'+
      btn('create',svg('sword')+t('create'),'purple wide')+'<div class="divider">'+t('joinTitle')+'</div><form id="join"><input aria-label="'+t('code')+'" id="code" autocomplete="off" inputmode="numeric" maxlength="6" placeholder="000000" value="'+(/^\d{6}$/.test(code)?code:'')+'">'+btn('join',t('join'),'yellow')+'</form><div class="summary">'+tr('Wins','胜利')+' '+p.wins+'　 · 　'+tr('Races','对局')+' '+p.played+'</div></section></div>'
    $('join').onsubmit=e=>{e.preventDefault();join()}
    $('code').oninput=e=>e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)
  }else if(view==='wait')waiting()
  else if(view==='shop')storePage()
  else if(view==='edit')editor()
  else if(view==='solo'||view==='race')playPage()
  else if(view==='result')resultPage()
}
function go(v){
  close()
  if((v==='edit'||v==='shop')&&!loaded){toast(t('server'));if(!pending)transmit('profile');return}
  if(v==='edit'){draft=clean(p.map);history=[];activeTool='real';dirty=false}
  if(v==='shop')shopTab=0
  view=v;render()
}
function openDialog(k,html){
  modal=k
  dialog.innerHTML='<div class="dialogBody">'+circle('close','close',t('close'))+html+'</div>'
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function close(){modal='';if(dialog.open)dialog.close()}
dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
dialog.addEventListener('click',e=>{if(e.target===dialog)close()})
function confirmBox(label,desc,action,confirm=t('yes')){
  openDialog('confirm','<h2>'+label+'</h2><p>'+desc+'</p>'+btn(action,confirm,'purple wide')+btn('close',t('stay'),'wide'))
}
function back(){
  if(view==='race')confirmBox(t('leaveGame'),tr('Leaving after the start gives your rival the win. You earn no Tesser.','开赛后中途退出，对手获胜，你将放弃本局奖励。'),'leave',t('quit'))
  else if(view==='wait')transmit('leave')
  else if(view==='edit'&&dirty)confirmBox(tr('Discard edits?','放弃编辑？'),tr('Your last saved defense will be kept.','将保留上一次保存的布防。'),'home',t('quit'))
  else if(view==='solo'&&practice){view='edit';close();render()}
  else if(view==='solo')confirmBox(t('quit')+'?',tr('This solo run will end.','将结束本次单人挑战。'),'home',t('quit'))
  else go('home')
}
function pause(){
  openDialog('pause','<h2>'+t('paused')+'</h2>'+btn('close',t('resume'),'purple wide')+btn(practice?'test':'solo',tr('Restart','重新开始'),'wide')+btn('finishSolo',practice?t('manor'):t('home'),'wide'))
}
function help(){openDialog('help','<h2>'+t('help')+'</h2>'+'<div class="instructions">'+guide(L,t,p.keys.map(keyLabel),tuning)+'</div>'+btn('close',t('ready'),'wide yellow'))}

let preferences
const keyLabel=k=>k.startsWith('Key')?k.slice(3):({Space:tr('Space','空格'),Enter:tr('Enter','回车'),ShiftLeft:tr('L Shift','左 Shift'),ShiftRight:tr('R Shift','右 Shift'),Period:'.',Comma:','}[k]||k)
function keyGrid(){
  const keys=preferences.keys
  $('keys').innerHTML=[...directionNames.map(t),tr('Interact','互动'),tr('Solo map','单人地图')].map((name,i)=>
    '<label><span>'+name+'</span><select data-key="'+i+'" aria-label="'+name+'">'+keyOptions.map(k=>'<option value="'+k+'" '+(keys[i]===k?'selected':'')+'>'+keyLabel(k)+'</option>').join('')+'</select></label>').join('')
}
function settings(keep=false){
  if(!loaded)return toast(t('server'))
  if(!keep)preferences={name:p.name||'',keys:[...p.keys]}
  openDialog('settings','<h2>'+t('settings')+'</h2><div class="prefs"><label for="playerName">'+tr('Player name','玩家昵称')+'</label>'+
    '<input id="playerName" autocomplete="off" maxlength="32" placeholder="'+tr('Agent','特工')+'"><small>'+tr('Up to 16 characters. Your rival sees this name.','最多 16 个字符。对手可以看到昵称。')+'</small>'+
    '<div class="row"><b>'+tr('Controls','按键设置')+'</b>'+btn('defaults',t('defaults'),'linkBtn')+'</div>'+
    '<div id="keys"></div><small>'+tr('Arrow keys also work. Interact opens a chest or frees you from a bell.','方向键始终可用。互动键用于开箱、敲钟脱困。')+'</small></div>'+
    '<div class="formError" role="alert"></div><div class="twins">'+btn('feedback',svg('message')+t('feedback'))+btn('saveSettings',svg('check')+tr('Save','保存'),'purple')+'</div>')
  $('playerName').value=preferences.name
  $('playerName').oninput=e=>preferences.name=e.target.value
  $('keys').onchange=e=>{
    const index=Number(e.target.dataset.key)
    bindKey(preferences.keys,index,e.target.value);keyGrid()
    $('keys').children[index].querySelector('select').focus()
  }
  keyGrid()
}
function feedback(){
  openDialog('feedback','<h2>'+t('feedback')+'</h2><div class="prefs"><label for="noteText">'+tr('What would you like to tell us?','你有什么建议？')+'</label>'+
    '<textarea id="noteText" maxlength="600" rows="5" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="'+tr('Write a message…','输入反馈…')+'"></textarea>'+
    '<small>'+tr('Up to 600 characters. Please leave out personal details.','最多 600 个字符，请勿填写个人信息。')+'</small></div>'+
    '<div class="formError" role="alert"></div><div class="twins">'+btn('backSettings',tr('Back','返回'))+btn('sendNote',tr('Submit','提交'),'purple')+'</div>')
}
function submitPrefs(op,arg){
  const el=dialog.querySelector('.formError')
  if(dialog.dataset.sending==='yes')return
  if(op==='feedback'&&!arg.trim()){el.textContent=t('badFeedback');return}
  el.textContent=t('saving')
  dialog.dataset.sending='yes'
  const old=modal
  const done=transmit(op,arg)
  Promise.resolve(done).finally(()=>{
    dialog.dataset.sending=''
    if(old===modal&&el.textContent===t('saving'))el.textContent=t('server')
  })
}
function itemInfo(k){
  const lv=p.levels[k]||1,n=p.stock[k],free=n-inventory(draft)[k]
  const info={
    room:tr('Add a room to any open tile above the first three floors. Gaps get ladders. Drag a room to a new open tile to move everything inside it.','在前三层上方的任意空格扩建。悬空处自动接梯子。把扩建房拖到空格，房内物品一起移动。'),
    guard:tr('A sleeping guard cannot catch you. It wakes in '+tuning.wake+' s, then moves up, down, left or right toward the last sound it heard. Jump from floor 1 to floor 2 and a guard in your starting room follows you to floor 2. A guard can share a trap room.','睡着的守卫不会抓人。听到声音后用 '+tuning.wake+' 秒醒来，沿上下左右四个方向追查最近听到的声音。你从一楼跳到二楼，起跳房间的守卫也会跟到二楼搜索。守卫可与一个陷阱同房。'),
    real:tr('Hide the treasure alone in a middle column with two routes. When opened, up to two doors lock. Escape through green. Recover dropped treasure in the glowing room.','真箱独占中间三列里的房间，至少保留两条通路。开箱后最多锁两扇门，从绿门逃出。宝箱丢失时回发光房间找回。'),
    fake:tr('Opening a decoy catches one agent and uses up that decoy. When the real chest opens, all unused decoys together release at most one gray guard for a single capture.','先开假箱会被伏击一次，随后假箱失效。真箱开启时，剩余假箱合计最多放出一只只能抓人一次的灰狗。')
  }
  const value=tuning[k+'Power'+lv]
  const scope=['tv','boards'].includes(k)
  const detail=isTrap(k)?'<div class="itemFacts"><span>Lv.'+lv+'</span><span>'+(scope?tr('Sound range','传声范围'):tr('Energy','能量'))+' '+(scope?value+tr(' rooms',' 间'):'−'+value+(k==='bugs'?' / '+tuning.bugInterval+'s':''))+'</span></div>':''
  let text=info[k]||description(k)
  if(isTrap(k)&&k!=='bell')text+=' '+tr('The first hit stuns for '+tuning.stun+' s. Repeat hits in the same chain do not extend the stun.','首次触发眩晕 '+tuning.stun+' 秒。同一串内再次触发不会延长控制。')
  openDialog('detail','<div class="purchaseArt">'+piece(k)+'</div><h2>'+title(k)+'</h2>'+detail+'<p>'+text+'</p><div class="itemStock">'+tr('Available','可用')+' '+free+'　·　'+t('stock')+' '+n+'</div>'+btn('close',tr('Got it','知道了'),'purple wide'))
}

function storePage(){
  const keys=shopTab?Object.keys(PRICE):['room','guard','fake']
  page.innerHTML='<section class="shopFrame"><div class="tabs">'+['buildings','traps'].map((k,i)=>btn('tab:'+i,t(k),i===shopTab?'purple':'')).join('')+'</div><div class="cards">'+keys.map(card).join('')+'</div><div class="shopFoot">'+btn('edit',svg('tools')+t('edit'),'yellow')+'</div></section>'
}
function stats(k,lv){
  if(!isTrap(k))return {
    room:tr('Build upward, one room at a time. The next price rises by '+tuning.roomGrowth+'%.','逐间向上建造。每买一间，下一间价格提高 '+tuning.roomGrowth+'%。'),
    guard:tr('Wakes to sound. Can share a room with traps.','听到声音才醒来。可与陷阱共用房间。'),
    fake:tr('Ambushes one agent. Two decoys release at most one gray guard.','伏击一名角色。开真箱时最多放出一只灰狗。')
  }[k]
  let value=tuning[k+'Power'+lv],unit=['boards','tv'].includes(k)?tr(' rooms',' 间'):tr(' damage',' 伤害')
  return '<strong>'+value+unit+'</strong> · '+description(k)
}
function card(k){
  const lv=p.levels[k]||1,own=p.stock[k]
  const price=cost(p,k,false,tuning),up=cost(p,k,true,tuning)
  return '<article class="card"><div class="itemHeader">'+piece(k)+'<div><h3>'+title(k)+'</h3><small>'+t('stock')+' '+own+(isTrap(k)?' · Lv.'+lv:' / '+({room:30,guard:4,fake:2}[k]))+'</small></div></div><p>'+stats(k,lv)+'</p><div class="sale">'+
    btn('buy:'+k,price==null||isTrap(k)&&own===16?t('max'):t('buy')+' '+token+money(price),'yellow',price==null||isTrap(k)&&own===16?'disabled':'')+
    (isTrap(k)?btn('upgrade:'+k,lv===3?t('max'):t('upgrade')+' '+token+money(up),'',lv===3?'disabled':''):'')+'</div></article>'
}
function askBuy(k,up,slot=''){
  const price=cost(p,k,up,tuning)
  if(up&&!p.stock[k])return toast(t('ownFirst'))
  if(p.coins<price)return toast(t('poor')+' · '+money(price-p.coins)+' '+tr('more','差额'))
  openDialog('purchase','<div class="purchaseArt">'+piece(k)+'</div><h2>'+title(k)+(up?' · Lv.'+(p.levels[k]+1):'')+'</h2><p>'+stats(k,(p.levels[k]||1)+Number(up))+'</p>'+btn('pay:'+k+':'+Number(up)+':'+slot,t(up?'upgrade':'buy')+' '+token+price,'yellow wide'))
}
function editor(){
  page.innerHTML='<section class="workspace"><div class="blueprint"><div class="editActions"><div class="counts" id="counts"></div>'+btn('tool:erase',svg('erase')+t('erase'),'removeTool','id="removeTool"')+'</div><div class="canvasWrap" id="editWrap"><canvas id="build"></canvas></div></div><div class="toolbox panel"><div class="row"><h3>'+t('inventory')+'</h3>'+circle('undo','undo',t('undo'))+circle('toShop','shop',t('shop'))+'</div><div id="tools"></div><p id="instruction"></p><div class="twins">'+btn('test',t('practice'))+btn('save',svg('check')+tr('Save','保存'),'purple')+'</div></div></section>'
  board=new Board($('build'),A)
  refreshEditor()
}
function refreshEditor(){
  const count=inventory(draft),howMany=ORDER.reduce((s,k)=>s+count[k],0)
  $('counts').innerHTML=[['room',count.room,30],['guard',count.guard,4],['cans',howMany,16],['real',count.real+count.fake,3]].map(([k,n,cap])=>'<span>'+piece(k)+n+'/'+cap+'</span>').join('')
  $('removeTool').classList.toggle('removing',activeTool==='erase')
  $('removeTool').setAttribute('aria-pressed',String(activeTool==='erase'))
  const pos=document.querySelector('.toolbox').scrollTop
  $('tools').innerHTML=['room','real','fake','guard',...ORDER].map(k=>{
    const remain=p.stock[k]-count[k]
    const badge=remain===0&&count[k]&&k!=='room'?'<b class="placed" aria-label="'+tr('All placed','已放置')+'">✓</b>':'<b>'+remain+'</b>'
    return '<div class="slot '+(k==='room'?'roomSlot':'')+'">'+
      btn('tool:'+k,piece(k)+'<span>'+title(k)+'</span>'+badge,'equip'+(activeTool===k?' selected':''),'title="'+title(k)+'" aria-pressed="'+(activeTool===k)+'"')+
      btn('info:'+k,'i','infoBtn','aria-label="'+title(k)+' · '+tr('Info','说明')+'"')+'</div>'
  }).join('')
  document.querySelector('.toolbox').scrollTop=pos
  const free=p.stock.room-count.room
  const text={
    room:free?tr('Tap a free tile to build. A gap creates a ladder.','点空格建房。悬空处自动接梯子。'):tr('Tap a free tile to buy a room for ','点空格买房，价格 ')+(cost(p,'room',false,tuning)??'—')+' Tesser',
    erase:tr('Remove a guard, one trap, chest or empty extra room. It returns to inventory.','依次收回守卫、单个陷阱、宝箱或空置的扩建房。'),
    guard:tr('Tap a room to add or remove its guard.','点击房间放置或收回守卫。'),
    real:tr('Tap to place treasure. Drag items between rooms or move extra rooms to open tiles.','点击放置真箱。拖动道具换房，拖到上方空格可搬迁扩建房。'),
    fake:tr('Tap an empty interior room to place a decoy.','点击中间三列空房放置假宝箱。')
  }
  $('instruction').textContent=(text[activeTool]||tr('Drag to move or swap traps. A guard can share the room.','拖动可移动或交换陷阱，可以与守卫同房。'))
  document.querySelector('[data-do="undo"]').disabled=!history.length
  board.preview=buildGame(draft)
  board.draw(board.preview,now,{edit:true})
  targets(board)
  for(const el of $('editWrap').querySelectorAll('.hit')){
    const i=+el.dataset.do.split(':')[1],r=draft[i]
    el.classList.toggle('movable',!!r&&(i<15||r.guard||r.kind!=='clear'))
    el.classList.toggle('extra',i<15&&!!r)
    const desc=r?[r.kind==='clear'?'':title(r.kind),r.guard?t('guard'):'',i<15?tr('Movable room','可移动房间'):''].filter(Boolean).join(' · '):''
    el.title=desc
    if(desc)el.setAttribute('aria-description',desc)
    else el.removeAttribute('aria-description')
  }
}
function targets(v){
  const layer=v.el.parentNode
  const key=v.targets.map(o=>[o.kind,o.id,Math.round(o.x),Math.round(o.y),Math.round(o.w),Math.round(o.h)].join('')).join('-')+L
  if(layer.dataset.key===key)return
  layer.dataset.key=key
  layer.querySelectorAll('.hit').forEach(x=>x.remove())
  for(const o of v.targets){
    const b=document.createElement('button')
    b.className='hit'
    const floor=o.kind==='door'?3-Math.floor(o.id/2):6-Math.floor(o.id/5)
    const desc=o.kind==='move'?tr('Go ','移动 · ')+t(directionNames[o.id]).toLowerCase():o.kind==='chest'?t('openChest'):t('floor')+' '+floor+' · '+(o.kind==='door'?t(o.id%2?'right':'left'):t('room')+' '+(o.id%5+1))
    b.setAttribute('aria-label',desc)
    b.dataset.do=o.kind+':'+o.id
    b.style.cssText='left:'+o.x+'px;top:'+o.y+'px;width:'+o.w+'px;height:'+o.h+'px;'
    layer.appendChild(b)
  }
}
function tile(i){
  const prev=clean(draft),error=place(draft,i,activeTool,p.stock)
  if(error==='buyRoom'){
    if(p.stock.room===30)return toast(t('limit'))
    return askBuy('room',false,i)
  }
  if(error)return toast(t(error))
  commitEdit(prev)
}
let carry=null,ignoreDropClick=false
function dragCandidate(e){
  if(view!=='edit'||modal||!e.isPrimary||e.button!==0)return
  const el=e.target.closest('[data-do^="tile:"],[data-do^="tool:"]')
  if(!el||el.disabled)return
  const [type,id]=el.dataset.do.split(':')
  if(id==='erase')return
  const source=type==='tile'?+id:null,r=draft[source]
  let part=id
  if(type==='tile'){
    if(!r)return
    const rect=el.getBoundingClientRect()
    const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height
    if(source<15&&(r.kind==='clear'&&!r.guard||x<.31&&y<.32))part='room'
    else if(r.guard&&(r.kind==='clear'||x<.46&&y>.48))part='guard'
    else if(r.kind!=='clear')part=r.kind
    else return
  }
  carry={source,part,el,id:e.pointerId,x:e.clientX,y:e.clientY}
  if(el.hasPointerCapture?.(e.pointerId)===false)el.setPointerCapture(e.pointerId)
}
function dropAt(move,index){
  const {source,part}=move
  if(source!==null)return relocate(draft,source,index,part)
  // If the only copy is already in the castle, drag its icon to reposition it.
  if(part!=='room'&&p.stock[part]===1&&inventory(draft)[part]===1){
    const i=draft.findIndex(r=>part==='guard'?r?.guard:r?.kind===part)
    if(i>=0&&draft[index])return relocate(draft,i,index,part)
  }
  if(part==='guard'&&draft[index]?.guard)return 'occupied'
  return place(draft,index,part,p.stock)
}
function dropTarget(x,y){
  return document.elementFromPoint(x,y)?.closest('[data-do^="tile:"],#removeTool')
}
function carryMove(e){
  const m=carry
  if(!m||m.id!==e.pointerId)return
  if(!m.ghost){
    if(Math.hypot(e.clientX-m.x,e.clientY-m.y)<7)return
    const ghost=document.createElement('div')
    ghost.className='dragGhost'
    ghost.setAttribute('aria-hidden','true')
    ghost.innerHTML=piece(m.part)
    document.body.append(ghost);m.ghost=ghost
    m.el.classList.add('lifted')
    $('editWrap').classList.add('dragging')
  }
  m.ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,-76%)'
  const target=dropTarget(e.clientX,e.clientY)
  if(target!==m.over){
    m.over?.classList.remove('dropHere')
    m.over=target;target?.classList.add('dropHere')
    const i=target?+target.dataset.do.split(':')[1]:-1
    const part=m.source!==null&&m.source<15&&i>=0&&!draft[i]?'room':m.part
    if(m.shown!==part){m.ghost.innerHTML=piece(part);m.shown=part}
  }
}
function finishCarry(e,cancel=false){
  const m=carry
  if(!m||e&&m.id!==e.pointerId)return
  carry=null
  if(m.el.hasPointerCapture?.(m.id))m.el.releasePointerCapture(m.id)
  if(!m.ghost)return
  m.ghost.remove();m.el.classList.remove('lifted')
  $('editWrap')?.classList.remove('dragging');m.over?.classList.remove('dropHere')
  ignoreDropClick=true
  if(cancel||view!=='edit'||modal)return
  const target=dropTarget(e.clientX,e.clientY)
  if(!target)return
  const prev=clean(draft)
  if(target.id==='removeTool'){
    if(m.source===null)return
    const room=draft[m.source]
    if(m.part==='room'&&m.source<15)draft[m.source]=null
    else if(m.part==='guard')room.guard=false
    else {room.kind='clear';room.n=0}
    commitEdit(prev)
    return
  }
  const index=+target.dataset.do.split(':')[1]
  const error=dropAt(m,index)
  if(error==='buyRoom')return p.stock.room>=30?toast(t('limit')):askBuy('room',false,index)
  if(error)return toast(t(error))
  commitEdit(prev)
}
document.addEventListener('pointerdown',e=>{
  ignoreDropClick=false
  dragCandidate(e)
})
document.addEventListener('pointermove',carryMove)
document.addEventListener('pointerup',e=>finishCarry(e))
document.addEventListener('pointercancel',e=>finishCarry(e,true))
document.addEventListener('lostpointercapture',e=>finishCarry(e,true))
window.addEventListener('blur',()=>finishCarry(null,true))
function commitEdit(prev){
  if(JSON.stringify(prev)===JSON.stringify(draft))return
  history.push(prev);dirty=true
  refreshEditor();sfx('select')
}

function startSolo(test){
  if(test){let error=validate(draft,p.stock);if(error)return toast(t(error))}
  practice=test
  game=test?new Heist(draft,p.levels,undefined,tuning):new Heist(null,{},undefined,tuning)
  game.pvp=false
  zoom=true
  go('solo')
}
function join(){
  const code=$('code').value.trim()
  if(!/^\d{6}$/.test(code))return toast(t('invalidCode'))
  transmit('join',code)
}
function waiting(){
  if(!race)return
  const label=race.joined?race.otherReady?t('readyUp'):t('waiting2'):t('waiting')
  page.innerHTML='<div class="center"><div class="panel lobby"><h3>'+t('code')+'</h3><div class="codeRow"><strong>'+race.code+'</strong>'+circle('copy','copy',t('copy'))+'</div><div class="seats">'+[0,1].map(i=>'<div class="'+(i===1&&!race.joined?'vacant':'')+'">'+hero(i?1:0)+'<b>'+(escaped(i?race.rivalName||'':p.name)||t(i?'opponent':'me'))+'</b><small>'+(!i?race.ready?t('readyUp'):t('waiting2'):label)+'</small></div>').join('')+'</div>'+
    btn('ready',svg('check')+t(race.ready?'unready':'readyUp'),race.ready?'wide':'purple wide')+'<p>'+tr('The '+tuning.countdown+'-second countdown starts when both players are ready.','双方都准备后，开始 '+tuning.countdown+' 秒倒计时。')+'</p></div></div>'
}
function playPage(){
  const multi=view==='race'
  const minimap=multi?'<div class="mini" role="img" aria-label="'+tr('Discovered rooms','已探索的房间')+'" hidden><canvas id="mini"></canvas></div>':'<button class="mini" data-do="zoom" aria-label="'+t('map')+'" hidden><canvas id="mini"></canvas></button>'
  const half=(id,owner)=>'<section class="half '+(owner?'own':'away')+'"><div class="halfHead"><b>'+(multi?t(owner?'defend':'attack'):tr('Find the treasure','寻找真宝箱'))+'</b><span id="'+id+'hp"></span></div><div class="canvasWrap"><canvas id="'+id+'"></canvas>'+(owner?'':minimap)+'</div><div id="'+id+'foot" class="halfFoot"></div></section>'
  page.innerHTML='<div class="boards">'+(multi?half('left',true):'')+half('right',false)+'</div><div id="hud"><div id="hint"></div><div id="controls"></div></div><div id="countdown" hidden></div>'
  board=new Board($('right'),A)
  other=multi?new Board($('left'),A):null
  safeCastle=multi?new Heist(p.map,p.levels,1,tuning):null
  small=new Board($('mini'),A)
  if(multi&&!race?.attack)countdown()
}
function countdown(){
  const count=$('countdown')
  if(!count)return
  const n=Math.ceil((race.start-Date.now()-serverDelta)/1000)
  count.hidden=!!race.attack
  if(!count.hidden)write(count,'<span>'+tr('Get ready','准备出发')+'</span><b>'+(n>0?n:t('go'))+'</b>')
}
function choice(g){
  return faces.map((f,i)=>btn('agent:'+i,hero(i)+'<b>'+t(f)+'</b>','face face'+i+(g.chosen===i?' chosen':''),g.life[i]?'':'disabled')).join('')
}
function hint(g){
  const a=g.agent
  if(g.state==='pick')return t(g.chosen!==null?'send':g.drop!=null?'dropped':g.reason||'pick')
  if(g.state==='caught')return t(g.reason)
  if(g.state==='lost')return t(g.reason==='energy'?'energy':'noCrew')+(view==='race'?tr(' · Waiting for the result',' · 等待对局结束'):'')
  if(g.state==='reveal')return t('reveal')
  if(g.state==='won')return t('won')
  if(a.foyer!=null)return t(a.dir>0?'enterRight':'enterLeft')
  if(g.ambushUntil)return t('decoy')
  if(a.bell)return t('tap')
  if(g.stunned)return t('stun')+' · '+Math.max(.1,a.until-g.time).toFixed(1)+' s'
  if(g.chestReady)return t('tapChest')
  if(a.dizzy)return t('dizzy')
  if(a.bag)return t('out')
  if(g.drop!=null)return t('recover')
  if(!a.move&&g.at?.kind==='boards')return t('creak')
  if(!a.move&&g.at?.kind==='bugs')return t('bugs')+' · −'+(a.bugDmg??tuning['bugsPower'+g.at.level])+' / '+tuning.bugInterval+' s'
  return t(window.innerWidth>800?'move':'moveMobile')
}
function actions(g){
  if(g.state==='pick')return choice(g)
  if(g.state==='reveal')return btn('resume',t('escapeNow'),'green')
  if(g.state!=='play')return ''
  if(g.agent.bell)return btn('ring',t('bellFree')+' · '+g.agent.bell,'yellow')
  return directions.map(([x,y],i)=>btn('move:'+i,svg('arrow',[-90,0,180,90][i]),x&&g.exitDoor(x)&&g.agent.bag?'move green':'move','aria-label="'+t(directionNames[i])+'" '+(g.can(x,y)?'':'disabled'))).join('')+
    (g.chestReady?btn('chest',icon(2)+t('openChest'),'yellow chestBtn'):'')
}
function hudPart(id,g,owner){
  const m=g.energy/g.max
  write($(id+'hp'),'<span class="lives '+(g.lives===1?'low':'')+'">'+Array.from({length:3},(_,i)=>'<i class="life '+(g.life[i]?'':'off')+'">'+icon(14)+'</i>').join('')+'</span><span class="hp"><i style="width:'+m*100+'%;background:'+(m>.33?'#81e5bf':'#ffa49b')+'"></i><b>'+g.energy+' / '+g.max+'</b></span>')
  const goal=g.state==='lost'?t(g.reason==='energy'?'energy':'noCrew'):owner?(g.agent?.bag?tr('Treasure taken','宝箱被拿走'):tr('On defense','自动防守')):g.agent?.bag?t('escape'):g.drop!=null?t('retrieve'):t('steal')
  let status='<span>'+icon(owner?1:g.agent?.bag?3:2)+goal+'</span>'
  if(view==='race')status+=owner?'<span>'+tr('Caught','抓捕')+' × '+g.captures+'</span>':'<span>'+token+g.loot+' / '+tuning.lootCap+'</span>'
  if(!owner&&view==='solo'&&g.state==='play'&&!zoom)status+=circle('zoom','zoom',t('focus'))
  write($(id+'foot'),status)
}
function effects(e){
  if(e.type==='trap'&&['snap','bugs'].includes(e.kind))return
  sfx(e.type)
}
function command(op,value){
  if(modal)return
  const g=current()
  if(!g)return
  if(op==='enter'&&g.chosen==null)return toast(t('chooseFirst'))
  if(view==='solo')game.action(op,value)
  else if(view==='race'){
    if(op==='choose'){
      // Queue the door behind the selection even on a slow connection.
      if(!g.select(value))return
      choiceInFlight=value
      delete race.defense
      drawGame()
    }
    transmit('action',{op,value})
  }
}
function current(){return view==='race'?race?.attack:view==='solo'?game:null}
function resultPage(){
  const r=roomWinner
  page.innerHTML='<div class="center"><section class="panel result"><canvas id="reward"></canvas><h2>'+t(r.outcome)+'</h2><p>'+t(race?.end==='timeout'?'timeout':race?.end==='bothOut'?'bothOut':'finish')+'</p><div class="ledger">'+['base','guard','full','loot'].map((k,i)=>'<div><span>'+t(['reward','guards','bonus','explore'][i])+'</span><b>+'+r[k]+'</b></div>').join('')+'</div><div class="payout">'+r.subtotal+' <strong>× '+r.mult+'</strong> = '+token+'<b id="earned">0</b></div><div class="twins">'+btn('home',t('home'))+btn('lobby',t('again'),'purple')+'</div></section></div>'
}

function receive(response,op,rtt,arg){
  applyTuning(response.tuning)
  if(response.error==='priceChanged')return toast(tr('Prices changed. Check the new price.','价格已更新，请重新确认。'))
  if(response.error){
    if(['stale','inRace','profile'].includes(response.error))connected=false
    if(dialog.open&&dialog.querySelector('.formError'))dialog.querySelector('.formError').textContent=t(response.error)
    else toast(t(response.error))
    return
  }
  connected=true
  retry=0
  const oldRace=race
  const balance=p.coins
  p=response.profile;loaded=true
  race=response.race
  if(view==='home')castleStats()
  header()
  if(!oldRace&&op==='profile'&&!dirty&&view==='edit'){draft=clean(p.map);refreshEditor()}
  if(op==='profile'&&view==='shop')storePage()
  if(race){
    serverDelta=race.now-Date.now()+Math.min(500,rtt/2)
    if(race.end){
      if(!race.result){toast(t(race.end));race=null;go('home');return}
      resultTime=now;roomWinner=race.result
      sfx(roomWinner.outcome==='victory'?'won':'caught')
      go('result');return
    }
    if(!race.start){
      if(view!=='wait')go('wait')
      else if([oldRace?.ready,oldRace?.otherReady,oldRace?.joined].join()!=[race.ready,race.otherReady,race.joined].join())waiting()
    }else{
      race.received=performance.now()
      if(race.attack){
        Heist.load(race.attack)
        if(choiceInFlight!==null&&race.attack.state==='pick'){
          race.attack.select(choiceInFlight)
          delete race.defense
        }
        if(race.defense)Heist.load(race.defense)
        for(const part of [race.attack,race.defense])if(part)for(const d of part.dogs)d.xBase=d.x
      }
      if(view!=='race'){zoom=false;choiceInFlight=null;go('race')}
    }
  }else if(op==='settings'||op==='feedback'){
    const gain=p.coins-balance
    if(op==='feedback'&&response.notice==='grant'){
      sfx('treasure')
      openDialog('credit','<div class="creditToken">'+token+'</div><h2>'+t('grant')+'</h2><p>+'+money(gain)+' Tesser</p>'+btn('backSettings',tr('Done','完成'),'yellow wide'))
    }else{
      const keep=op==='feedback'&&modal==='feedback'
      if(keep){settings(true);dialog.querySelector('.formError').textContent=t(response.notice)}
      else {close();toast(t(response.notice))}
    }
  }else if(op==='buy'){
    close();toast(t(arg.upgrade?'upgraded':'bought'))
    if(view==='edit'){
      if(arg.kind==='room'&&arg.slot!==''&&arg.slot!=null){activeTool='room';tile(Number(arg.slot))}
      else refreshEditor()
    }
    if(view==='shop'){let pos=document.querySelector('.cards').scrollTop;storePage();document.querySelector('.cards').scrollTop=pos}
  }else if(op==='save'){
    toast(t('saved'));dirty=false;history=[]
    if(modal==='shopSave')go('shop')
    else go('home')
  }else if(['race','wait'].includes(view)){
    if(p.last?.code===oldRace?.code&&p.last.result){
      roomWinner=p.last.result;resultTime=now;go('result')
    }else go('home')
  }
}
function transmit(op,arg){
  const packet={key,op,arg,version,cmd:['profile','sync'].includes(op)?undefined:makeId(),code:['leave','ready','sync','action'].includes(op)?race?.code:undefined}
  if(['settings','feedback','create','join','buy','save','ready','leave'].includes(op)&&$('app').classList.contains('working'))return
  const lock=!['sync','action','profile'].includes(op)
  if(lock)$('app').classList.add('working')
  pending++
  queue=queue.then(async()=>{
    if(op==='action'&&(!race||race.end))return
    let last
    for(let i=0;i<(packet.cmd?2:1);i++){
      try{
        const sent=Date.now()
        const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(packet),signal:AbortSignal.timeout(7500)})
        if(!res.ok)throw Error(res.status)
        const body=await res.json()
        receive(body,op,Date.now()-sent,arg)
        return
      }catch(e){last=e}
    }
    console.warn('Connection',last?.message)
    if(retry===0)toast(t('server'))
    retry=Math.min(6,retry+1)
    connected=false
  }).finally(()=>{
    pending--
    if(op==='action'&&arg.op==='choose'&&choiceInFlight===arg.value)choiceInFlight=null
    if(lock)$('app').classList.remove('working')
    const delay=retry?retry*950:view==='wait'?900:race?.attack?370:240
    nextSync=Date.now()+delay
  })
  return queue
}
function interpolate(g,dt){
  if(!g)return
  const a=g.agent,m=a?.move
  if(m){
    const pct=clamp((g.time+dt-m.start)/m.dur,0,1)
    if(m.dy){
      let t=clamp((g.time+dt-m.start-.5)/(5/6),0,1)
      a.py=m.fy+(m.ty-m.fy)*(m.ladder?pct:t)
    }else a.px=m.fx+(m.tx-m.fx)*pct
  }
  for(let d of g.dogs)if(d.vx)d.x=d.xBase+dt*d.vx
}
function drawGame(){
  if(view==='race'){
    countdown()
    const left=Math.max(0,Math.min((race.deadline-race.start)/1000,Math.ceil((race.deadline-Date.now()-serverDelta)/1000)))
    write($('timer'),String(Math.floor(left/60))+':'+String(left%60).padStart(2,'0'))
    if(!race.attack)return
    const dt=clamp((performance.now()-race.received)/1000,0,.39)
    interpolate(race.attack,dt)
    const mode=raidView(race.attack)
    const wrap=board.el.closest('.boards')
    wrap.classList.toggle('roomOnly',mode==='room')
    const peek=mode==='recruit'&&!!race.defense
    if(other.peek!==peek){
      // Discard transient footprints and effects from the previous view.
      other.peek=peek;other.fx=[];other.last=0
      if(!peek)other.el.getContext('2d').clearRect(0,0,other.el.width,other.el.height)
    }
    if(mode!=='room'){
      if(peek){
        interpolate(race.defense,dt)
        other.draw(race.defense,now,{owner:true})
        hudPart('left',race.defense,true)
      }else{
        other.draw(safeCastle,now,{owner:true})
        write($('lefthp'),'')
        write($('leftfoot'),'<span>'+svg('home')+tr('Saved defenses','已保存的布防')+'</span>')
      }
    }
  }
  const g=current()
  if(!g)return
  const isolated=view==='race'&&raidView(g)==='room'
  const closeup=isolated||view==='solo'&&zoom&&g.state==='play'
  board.draw(g,now,{isolated,zoom:closeup,onEvent:effects})
  if(!modal)targets(board)
  const mini=$('mini')
  mini.parentNode.hidden=!closeup
  if(closeup){
    mini.parentNode.style.aspectRatio=g.rows-Math.floor(g.rooms.findIndex(Boolean)/5)>4?'1.18':'1.8'
    small.draw(g,now,{mini:true})
  }
  hudPart('right',g,false)
  write($('hint'),hint(g))
  write($('controls'),actions(g))
}
function tick(ms){
  now=ms/1000
  const dt=clamp(now-lastClock,0,.15);lastClock=now
  if(!pending&&Date.now()>nextSync){
    if(!connected)transmit('profile')
    else if(['race','wait'].includes(view))transmit('sync')
  }
  if(view==='home'&&loaded)artScene($('island'),A,now,p.map)
  if(view==='result'){
    const ctx=canvas2d($('reward'))
    const t=clamp((now-resultTime)/2.2,0,1)
    if(ctx)tesser(ctx.c,ctx.w/2,ctx.h/2,ctx.h*(.75+.24*Math.sin(Math.PI*t)),now+.72*t,true)
    $('earned').textContent=money(Math.round(roomWinner.total*clamp((t-.26)/.7,0,1)))
  }
  if(view==='solo'||view==='race'){
    if(view==='solo'&&!modal){
      game.advance(dt)
      if(['lost','won'].includes(game.state)){
        let won=game.state==='won'
        openDialog('finished','<h2>'+t(game.state)+'</h2><p>'+(won?tr('You escaped with the treasure!','你带着宝箱逃出了宅邸！'):t(game.reason==='energy'?'energy':game.reason==='fake'?'lastFake':'lastGuard'))+'</p>'+btn(practice?'test':'solo',t('start'),'purple wide')+btn('finishSolo',t(practice?'manor':'home'),'wide'))
      }
    }
    drawGame()
  }
  animateCoins(now)
  requestAnimationFrame(tick)
}
function click(action){
  let [k,n,m,slot]=action.split(':')
  switch(k){
    case 'lang':L=1-L;put('lang',L);render();break
    case 'sound':muted=!muted;put('sound',muted?0:1);header();break
    case 'close':close();break
    case 'help':help();break
    case 'settings':settings();break
    case 'backSettings':settings(true);break
    case 'defaults':preferences.keys=[...defaultKeys];keyGrid();break
    case 'feedback':feedback();break
    case 'saveSettings':submitPrefs('settings',preferences);break
    case 'sendNote':submitPrefs('feedback',$('noteText').value);break
    case 'info':itemInfo(n);break
    case 'home':case 'lobby':case 'edit':case 'shop':go(k);break
    case 'back':back();break
    case 'solo':case 'test':startSolo(k==='test');break
    case 'pause':pause();break
    case 'finishSolo':if(practice){close();view='edit';render()}else go('home');break
    case 'create':case 'leave':transmit(k);break
    case 'join':join();break
    case 'ready':transmit('ready',!race.ready);break
    case 'copy':navigator.clipboard?.writeText(race.code).then(()=>toast(t('copied'))).catch(()=>toast(race.code));break
    case 'tab':shopTab=Number(n);storePage();break
    case 'buy':case 'upgrade':askBuy(n,k==='upgrade');break
    case 'pay':transmit('buy',{kind:n,upgrade:!!Number(m),slot});break
    case 'toShop':if(dirty){confirmBox(t('save'),tr('Save your changes before visiting the shop.','先保存布防再进入商店。'),'save',t('save'));modal='shopSave'}else go('shop');break
    case 'tool':activeTool=n;refreshEditor();break
    case 'tile':tile(+n);break
    case 'save':{
      const err=validate(draft,p.stock)
      if(err)toast(t(err));else transmit('save',draft)
      break
    }
    case 'undo':if(history.length){draft=history.pop();dirty=history.length>0;refreshEditor()}break
    case 'agent':command('choose',+n);break
    case 'door':command('enter',+n);break
    case 'move':command('move',directions[+n]);break
    case 'chest':case 'resume':command(k);break
    case 'ring':command('tap');break
    case 'zoom':if(view==='solo')zoom=!zoom;break
  }
}
document.addEventListener('click',e=>{
  if(ignoreDropClick&&e.detail){e.preventDefault();return}
  if(dialog.dataset.sending==='yes')return
  const b=e.target.closest('button[data-do]')
  if(!b||b.disabled)return
  e.preventDefault()
  if(swiped&&b.classList.contains('hit'))return
  audioStart()
  if(!['move','ring','pay'].includes(b.dataset.do.split(':')[0]))sfx('click')
  click(b.dataset.do)
})
let drag,swiped=false
document.addEventListener('pointerdown',e=>{
  swiped=false
  if(!e.isPrimary||e.button!==0||modal||!current()||!e.target.closest('.away .canvasWrap')||e.target.closest('.mini'))return
  drag=[e.clientX,e.clientY,e.pointerId]
})
document.addEventListener('pointercancel',()=>drag=null)
document.addEventListener('pointerup',e=>{
  if(!drag||drag[2]!==e.pointerId)return
  let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=null
  if(Math.max(Math.abs(dx),Math.abs(dy))>21){
    swiped=true;command('move',Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)])
  }else if(current()?.agent?.bell)command('tap')
})
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.repeat||modal||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'&&carry){finishCarry(null,true);return}
  if(e.key==='Escape'){if(view==='solo')pause();else if(view!=='home')back();return}
  const g=current();if(!g)return
  const code=e.code
  const arrows=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight']
  const i=[...arrows,...p.keys.slice(0,4)].indexOf(code)
  if(i>=0){e.preventDefault();command('move',directions[i%4])}
  if(code===p.keys[5]&&view==='solo'){e.preventDefault();zoom=!zoom}
  if(/^Digit[1-3]$/.test(code))command('choose',Number(code.at(-1))-1)
  if(/^Digit[4-9]$/.test(code)&&g.state==='pick')command('enter',Number(code.at(-1))-4)
  if(code===p.keys[4]){
    e.preventDefault()
    if(g.state==='reveal')command('resume')
    else if(g.chestReady)command('chest')
    else if(g.agent?.bell)command('tap')
  }
})
function resize(){
  finishCarry(null,true)
  sky($('sky'))
  if(view==='edit'&&board)refreshEditor()
}
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&view==='solo'&&!modal)pause()
  if(!document.hidden)nextSync=0
})
async function boot(){
  A=await assets()
  resize()
  setTimeout(pollTuning,2000)
  if(query.has('room'))view='lobby'
  render()
  transmit('profile')
  requestAnimationFrame(tick)
}
boot().catch(e=>{console.error(e);page.textContent=tr('Reload to retry loading the manor.','请刷新重试。')})
