// Shared catalogue and building rules / 双端共用的价格、库存与建筑规则
export const ORDER=['cans','peel','bell','paddle','boards','bugs','snap','tv','birds','siren']
export const PRICE={
  peel:[100,300,700],cans:[120,350,800],boards:[150,400,900],birds:[180,450,1050],
  bugs:[200,500,1100],siren:[220,550,1200],paddle:[240,600,1300],tv:[260,650,1450],
  bell:[300,750,1650],snap:[420,1000,2200]
}
export const POWER={cans:[30,35,40],peel:[15,20,25],bell:[30,35,40],paddle:[50,55,60],bugs:[4,5,6],snap:[120,130,140],birds:[25,30,35],siren:[25,30,35],boards:[2,3,4],tv:[1,2,3]}
export const SHAPES={cans:'wide',peel:'below',bell:'cross',paddle:'row',boards:'wide',birds:'diag',siren:'column',tv:'vertical'}
export const idx=(x,y)=>y*5+x
export const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
export const xy=i=>({x:i%5,y:Math.floor(i/5)})
export const blank=()=>({kind:'clear',guard:false,n:0})
export const isTrap=k=>ORDER.includes(k)
export const isChest=k=>k==='real'||k==='fake'
export const iconId=k=>isChest(k)||k==='chest'?2:k==='guard'?1:ORDER.indexOf(k)+4
export const priceRoom=n=>roomCost(n,DEFAULT)
const roomCost=(n,c)=>n>=30?null:Math.round(c.roomPrice*Math.pow(1+c.roomGrowth/100,n-15))
export const energyFor=n=>initialEnergy(n,DEFAULT)
export const initialEnergy=(n,c)=>c.baseEnergy+c.roomEnergy*(n-15)
export const damageAt=(base,stage)=>base===0?0:Math.max(1,Math.round(base*(6-Math.min(stage,5))/5))
export const roomCount=map=>map.filter(Boolean).length
export const directions=[[-1,0],[0,-1],[0,1],[1,0]]
export const directionNames=['left','up','down','right']
export function inventory(map){
  const count={room:0,guard:0,real:0,fake:0,...Object.fromEntries(ORDER.map(k=>[k,0]))}
  for(const r of map)if(r){
    count.room++
    if(r.guard)count.guard++
    if(isTrap(r.kind))count[r.kind]+=r.n
    if(isChest(r.kind))count[r.kind]++
  }
  return count
}
export function newPlayer(random=Math.random,c=DEFAULT){
  let map=Array.from({length:30},(_,i)=>i<15?null:blank())
  // Each new profile gets the same starter items in a different arrangement.
  const choices=[16,17,18,21,22,23,26,27,28]
  const take=()=>choices.splice(Math.floor(random()*choices.length),1)[0]
  for(const kind of ['real','fake','birds','boards','cans','paddle'])
    Object.assign(map[take()],{kind,n:+isTrap(kind)})
  map[take()].guard=true
  Object.assign(map[[15,19,20,24,25,29][Math.floor(random()*6)]],{kind:'peel',n:1})
  return initializeProfile({map,stock:inventory(map),coins:c.starter,levels:Object.fromEntries(ORDER.map(k=>[k,1])),active:null,played:0,wins:0})
}
export function cost(p,k,upgrade=false,c=DEFAULT){
  if(k==='room')return roomCost(p.stock.room,c)
  if(k==='guard')return [0,c.guard2,c.guard3,c.guard4][p.stock.guard]??null
  if(k==='fake')return p.stock.fake===1?c.fakePrice:null
  if(!isTrap(k))return null
  return c[k+'Price'+(upgrade?p.levels[k]+1:1)]??null
}
export function buy(p,k,upgrade,c=DEFAULT){
  if(upgrade&&!isTrap(k))return 'limit'
  const n=cost(p,k,upgrade,c)
  if(n==null||(!upgrade&&isTrap(k)&&p.stock[k]>=16))return 'limit'
  if(p.coins<n)return 'poor'
  if(upgrade&&p.stock[k]===0)return 'ownFirst'
  p.coins-=n
  if(upgrade)p.levels[k]++
  else p.stock[k]++
  return ''
}
// A vertical gap is bridged by the next occupied cell in that column.
export function nextRoom(map,id,dx,dy){
  const {x,y}=xy(id)
  if(Math.abs(dx)+Math.abs(dy)!==1||x+dx<0||x+dx>=5)return -1
  for(let j=y+dy;j>=0&&j<map.length/5;j+=dy){
    let n=idx(x+dx,j)
    if(map[n])return n
    if(!dy)break
  }
  return -1
}
export function neighbors(map,id){
  return directions.map(([x,y])=>nextRoom(map,id,x,y)).filter(n=>n>=0)
}
export function reachable(map,from){
  const visited=new Set([from])
  for(let n of visited)for(let v of neighbors(map,n))visited.add(v)
  return visited
}
export function validate(map,stock){
  if(!Array.isArray(map)||map.length!==30)return 'layout'
  let num=0
  for(let i=0;i<30;i++){
    const r=map[i]
    if(r===null&&i<15)continue
    if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.guard!=='boolean'||!Number.isInteger(r.n))return 'layout'
    if(isChest(r.kind)){
      if(r.guard||r.n!==0||i%5===0||i%5===4)return 'inner'
      if(neighbors(map,i).length<2)return 'twoLinks'
    }else if(isTrap(r.kind)){
      if(r.n!==1)return 'occupied'
      num+=r.n
    }else if(r.kind!=='clear'||r.n!==0)return 'layout'
  }
  const counts=inventory(map)
  if(counts.real!==1)return 'realOnly'
  if(counts.guard>4||counts.fake>2||num>16)return 'limit'
  for(let k in counts)if(counts[k]>stock[k])return 'short'
  for(let col of [0,4]){
    if(![15,20,25].some(i=>['clear','boards','tv'].includes(map[i+col].kind)))return 'entrances'
  }
  // Edges work both ways. Each chest must still have an exit after one door is used.
  const path=reachable(map,map.findIndex(r=>r?.kind==='real'))
  if(path.size!==counts.room||[15,19,20,24,25,29].some(i=>!path.has(i)))return 'route'
  return ''
}
export function clean(map){return map.map(r=>r?{kind:r.kind,n:r.n,guard:r.guard}:null)}
export function place(map,index,tool,stock){
  const r=map[index],cnt=inventory(map)
  if(tool==='erase'){
    if(!r)return ''
    if(r.guard)r.guard=false
    else if(r.kind!=='clear')map[index]=blank()
    else if(index<15)map[index]=null
    return ''
  }
  if(tool==='room'){
    if(r)return 'occupied'
    if(cnt.room>=stock.room)return 'buyRoom'
    map[index]=blank()
    return ''
  }
  if(!r)return 'buildFirst'
  if(tool==='guard'){
    if(isChest(r.kind))return 'occupied'
    if(!r.guard&&cnt.guard>=stock.guard)return 'short'
    r.guard=!r.guard
    return ''
  }
  if(isChest(tool)){
    if([0,4].includes(index%5))return 'inner'
    if(r.kind===tool)return ''
    if(r.guard||r.kind!=='clear')return 'occupied'
    if(tool==='real'){
      let old=map.findIndex(o=>o?.kind==='real')
      if(old!==-1)map[old]=blank()
    }else if(cnt.fake>=stock.fake)return 'short'
    r.kind=tool
    return ''
  }
  if(!isTrap(tool)||r.kind!=='clear')return 'occupied'
  if(ORDER.reduce((n,k)=>n+cnt[k],0)>=16)return 'limit'
  if(cnt[tool]>=stock[tool])return 'short'
  r.kind=tool;r.n++
  return ''
}

// Intruder visibility is granted only between a capture and the next pick.
// 只有被捕后、选下一名角色之前才能看到入侵者。
export function raidView(g){
  if(g.state!=='pick')return 'room'
  return g.chosen===null&&g.life.includes(false)?'recruit':'plan'
}

// Free starter stock also applies to castles saved before the catalogue expanded.
// 老存档只补齐缺失的陷阱，保留已购库存、等级与布局。
export const defaultKeys=['KeyA','KeyW','KeyS','KeyD','Space','KeyM']
export const keyOptions=[...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',s=>'Key'+s),'Space','Enter','ShiftLeft','ShiftRight','Comma','Period']
export function validKeys(keys){
  return Array.isArray(keys)&&keys.length===defaultKeys.length&&new Set(keys).size===keys.length&&keys.every(k=>keyOptions.includes(k))
}
export function bindKey(keys,index,code){
  if(!keyOptions.includes(code)||index<0||index>=keys.length)return
  const other=keys.indexOf(code)
  if(other!==-1)keys[other]=keys[index]
  keys[index]=code
}
export function initializeProfile(p){
  for(const k of ORDER)p.stock[k]=Math.max(1,p.stock[k]||0)
  p.name??=''
  if(!validKeys(p.keys))p.keys=[...defaultKeys]
  return p
}

// Upper rooms move as a whole into empty sky. Within built rooms move only
// the selected occupant, keeping any co-located guard in place.
// 拖到空中时整间搬迁，拖到已有房间时只移动选中的道具。
export function relocate(map,from,to,part){
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||from>=30||to<0||to>=30||!map[from])return 'buildFirst'
  if(from===to)return ''
  const a=map[from],b=map[to]
  if(!b){
    if(from>=15)return 'buildFirst'
    if(isChest(a.kind)&&[0,4].includes(to%5))return 'inner'
    map[to]=a;map[from]=null
    return ''
  }
  if(part==='room'){
    if(from>=15||to>=15)return 'skyOnly'
    if(isChest(a.kind)&&[0,4].includes(to%5)||isChest(b.kind)&&[0,4].includes(from%5))return 'inner'
    map[to]=a;map[from]=b;return ''
  }
  if(part==='guard'){
    if(!a.guard||b.guard||isChest(b.kind))return 'occupied'
    a.guard=false;b.guard=true;return ''
  }
  if(!isChest(a.kind)&&!isTrap(a.kind))return 'occupied'
  if(isChest(a.kind)&&(b.guard||[0,4].includes(to%5))||isChest(b.kind)&&(a.guard||[0,4].includes(from%5)))return 'inner'
  const old={kind:a.kind,n:a.n}
  a.kind=b.kind;a.n=b.n;Object.assign(b,old)
  return ''
}

// One schema for the workbook, live editor, engine and shop.
// 共用参数表，数值范围由服务器再次校验。
export const specs=[]
function setting(group,id,label,initial,unit,min,max,integer=true){
  specs.push({group,id,label,initial,unit,min,max,integer})
}
const run='行动 / Movement',match='对局 / Match',earn='收益 / Rewards',shop='商店 / Shop'
setting(match,'baseEnergy','初始能量 · Base energy',300,'HP',1,10000)
setting(match,'roomEnergy','每加一间 · Extra room',30,'HP',0,1000)
setting(match,'drain','自然消耗 · Drain per second',5,'HP/s',1,60)
setting(match,'roundSeconds','比赛时长 · Round time',150,'s',10,900)
setting(match,'countdown','倒计时 · Countdown',5,'s',1,30)
setting(run,'walk','玩家横移 · Walk',2.5,'s/间',.2,15,false)
setting(run,'climb','玩家爬梯 · Climb',2,'s/层',.2,15,false)
setting(run,'wake','守卫唤醒 · Guard wake',1,'s',0,15,false)
setting(run,'dogWalk','守卫移动 · Guard step',3,'s/间',.2,15,false)
setting(run,'dogClimb','守卫爬梯 · Guard climb',3.5,'s/层',.2,15,false)
setting(run,'stun','眩晕 · Stun',2.5,'s',0,15,false)
setting(run,'bugInterval','虫咬间隔 · Bite interval',.5,'s',.05,10,false)
setting(run,'bellTaps','脱钟次数 · Bell taps',10,'次',1,60)
for(const [id,label,n] of [
  ['lootLow','探索最低 · Visit min',3],['lootHigh','探索最高 · Visit max',7],
  ['lootCap','探索上限 · Visit cap',120],['win','胜利 · Win',30],
  ['loss','平局或失败 · Draw / loss',10],['guardBonus','守卫抓捕 · Capture',50],
  ['perfect','全员胜利加成 · Full crew',90],['starter','新账号初始 · New player',200]
])setting(earn,id,label,n,'T',0,100000)
setting(shop,'roomPrice','首间房价 · First room',70,'T',0,100000)
setting(shop,'roomGrowth','房价涨幅 · Room growth',25,'%',0,50,false)
setting(shop,'fakePrice','第二假箱 · Second decoy',850,'T',0,100000)
for(const [i,n] of [450,1050,2100].entries())setting(shop,'guard'+(i+2),'守卫 · Guard '+(i+2),n,'T',0,100000)
const trapNames=['罐头 Cans','香蕉 Peel','钟 Bell','球拍 Paddle','地板 Boards','虫群 Bugs','鼠夹 Snap','电视 TV','鸽子 Birds','警报 Siren']
for(const type of ['Power','Price'])for(const [i,k] of ORDER.entries()){
  const range=type==='Power'&&['tv','boards'].includes(k)
  for(let lv=1;lv<=3;lv++){
    const purchase=type==='Price'
    setting(purchase?'购买与升级 / Prices':'陷阱效果 / Effects',k+type+lv,
      trapNames[i]+' · '+(purchase?(lv===1?'购买 Buy':'升级 Lv.'+lv):'Lv.'+lv),
      (purchase?PRICE:POWER)[k][lv-1],purchase?'T':range?'间':k==='bugs'?'HP/次':'HP',range?1:0,range?6:purchase?100000:10000)
  }
}
export const DEFAULT=Object.freeze(Object.fromEntries(specs.map(s=>[s.id,s.initial])))
export function invalidSetting(c){
  if(!c||typeof c!=='object'||Object.keys(c).length!==specs.length)return 'format'
  for(const {id,min,max,integer} of specs){
    if(!Number.isFinite(c[id])||c[id]<min||c[id]>max||integer&&!Number.isInteger(c[id]))return id
  }
  return c.lootLow>c.lootHigh?'lootLow':''
}
