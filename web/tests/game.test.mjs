import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Heist,WAKE,DOG_WALK,WALK,STUN} from '../client/engine.mjs'
import {blank,validate,inventory,place,nextRoom,damageAt,priceRoom,buy,cost,energyFor,newPlayer,ORDER} from '../client/rules.mjs'
import {visible,reward,advanceRace} from '../server/api.mjs'

export const layout=()=>Array.from({length:30},(_,i)=>i<15?null:blank())
const item=(m,i,kind,guard=false)=>m[i]={kind,guard,n:+ORDER.includes(kind)}
function begin(m=layout(),door=0){
  const g=new Heist(m,{},173)
  assert.ok(g.select(0)&&g.enter(door))
  return g
}
function at(g,i){
  const r=g.rooms[i]
  Object.assign(g.agent,{cell:i,foyer:null,px:r.x,py:r.y,move:null})
  g.arrive(false)
  return g
}

test('500 starter and solo maps use the right items and obey placement constraints',()=>{
  const positions=new Set()
  for(let n=0;n<500;n++){
    const p=newPlayer()
    assert.equal(validate(p.map,p.stock),'')
    assert.equal(p.stock.guard,1)
    for(const k of ORDER)assert.equal(p.stock[k],1)
    positions.add(p.map.findIndex(r=>r?.kind==='real'))
    const g=new Heist()
    assert.equal(g.dogs.length,3)
    assert.equal(g.rooms.filter(r=>r.n===1).length,8)
    assert.equal(g.max,300)
  }
  assert.equal(positions.size,9)
})
test('room costs and energy scale through the full sixth floor',()=>{
  const p=newPlayer()
  assert.deepEqual([15,16,17,30].map(priceRoom),[70,88,109,null])
  assert.deepEqual([15,20,25,30].map(energyFor),[300,450,600,750])
  p.coins=100000
  for(let i=0;i<15;i++){
    assert.equal(buy(p,'room',false),'')
    assert.equal(place(p.map,i,'room',p.stock),'')
  }
  assert.equal(buy(p,'room',false),'limit')
  assert.equal(new Heist(p.map).max,750)
  assert.equal(validate(p.map,p.stock),'')
  for(let price of [450,1050,2100]){
    assert.equal(cost(p,'guard'),price)
    assert.equal(buy(p,'guard'),"")
  }
  assert.equal(buy(p,'guard'),'limit')
  assert.equal(buy(p,'fake'),'')
  assert.equal(buy(p,'fake'),'limit')
  assert.equal(p.stock.snap,1)
  for(let u of [false,true,true])assert.equal(buy(p,'snap',u),'')
  assert.equal(p.levels.snap,3)
  assert.equal(buy(p,'snap',true),'limit')
})
test('floating rooms connect both ways and a chest with only one exit is rejected',()=>{
  const m=layout()
  item(m,2,'real')
  assert.equal(validate(m,inventory(m)),'twoLinks')
  m[3]=blank()
  assert.equal(validate(m,inventory(m)),'')
  assert.equal(nextRoom(m,2,0,1),17)
  assert.equal(nextRoom(m,17,0,-1),2)
  assert.equal(nextRoom(m,2,-1,0),-1)
  const g=at(begin(m),17)
  assert.ok(g.go(0,-1))
  assert.ok(g.agent.move.ladder)
  g.advance(5.99);assert.equal(g.agent.cell,17)
  g.advance(.02);assert.equal(g.agent.cell,2)
})
test('one guard and one trap can share. Chests, entrances and total limits are enforced',()=>{
  const m=layout(),stock={...inventory(m),real:1,guard:4,fake:2,tv:16,cans:16}
  assert.equal(place(m,15,'real',stock),'inner')
  assert.equal(place(m,16,'real',stock),'')
  assert.equal(place(m,16,'guard',stock),'occupied')
  assert.equal(place(m,15,'cans',stock),'')
  assert.equal(place(m,15,'cans',stock),'occupied')
  assert.equal(place(m,15,'guard',stock),'')
  assert.equal(validate(m,stock),'')
  item(m,20,'cans');item(m,25,'cans')
  assert.equal(validate(m,stock),'entrances')
  m[20]=blank()
  assert.equal(validate(m,stock),'')
  for(let i=0;i<15;i++)m[i]=blank()
  stock.room=30
  for(let i=0;i<14;i++)assert.equal(place(m,i,'tv',stock),'')
  assert.equal(validate(m,stock),'')
  assert.equal(place(m,14,'tv',stock),'limit')
  item(m,14,'tv')
  assert.equal(validate(m,stock),'limit')
})
test('foyer has no personal deadline. Passive drain is quiet and exactly five per second',()=>{
  const g=begin()
  g.advance(75)
  assert.equal(g.energy,300)
  assert.equal(g.loot,0)
  assert.equal(g.go(-1,0),false)
  assert.equal(g.go(1,1),false)
  assert.ok(g.go(1,0))
  g.advance(.199);assert.equal(g.energy,300)
  g.advance(.001);assert.equal(g.energy,299)
  g.advance(1.8);assert.equal(g.energy,290)
  assert.ok(g.at.seen)
  assert.equal(g.events.some(e=>e.type==='damage'),false)
  assert.equal(WALK,2.5);assert.equal(DOG_WALK,3);assert.equal(WAKE,1)
})
test('all rooms earn exploration on every visit, capped at 120',()=>{
  const m=layout()
  item(m,16,'real');item(m,17,'cans');m[18].guard=true
  const g=begin(m)
  for(let i=0;i<50;i++){
    const old=g.loot
    at(g,15+i%4)
    const delta=g.loot-old
    assert.ok(delta>=Math.min(120-old,3)&&delta<=Math.min(120-old,7))
  }
  assert.equal(g.loot,120)
})
test('one control per chain, fifth damage tier persists, two quiet rooms reset it',()=>{
  const m=layout()
  for(let i=15;i<=20;i++)item(m,i,'cans')
  const g=begin(m)
  for(let [i,dmg] of [30,24,18,12,6,6].entries()){
    const before=g.energy
    at(g,i+15)
    assert.equal(before-g.energy,dmg)
    if(i===0){
      g.advance(2.49);assert.ok(g.stunned)
      g.advance(.01)
    }
    assert.equal(g.stunned,false)
  }
  assert.equal(g.agent.stage,5)
  at(g,22);at(g,15);assert.equal(g.agent.stage,5)
  at(g,21);at(g,22);at(g,15)
  assert.equal(g.agent.stage,1);assert.equal(g.agent.until,g.time+STUN)
  assert.equal(damageAt(0,1),0)
})
test('one bell requires ten taps, stacks never add taps, no capture inside',()=>{
  const m=layout()
  for(let i=15;i<20;i++)item(m,i,'bell')
  const g=at(begin(m),15)
  const d={x:0,y:3,mode:'hunt',air:false,gray:true}
  g.dogs.push(d)
  for(let i=0;i<9;i++){g.collision();assert.ok(g.tap())}
  assert.equal(g.state,'play');assert.equal(g.agent.bell,1)
  g.dogs=[]
  assert.ok(g.tap());assert.equal(g.energy,260)
  for(let i=16;i<20;i++){at(g,i);assert.equal(g.agent.bell,0)}
  assert.equal(g.energy,200)
})
test('TV has a single initial effect and one stumble, even with consecutive TVs',()=>{
  const m=layout()
  for(let i=15;i<20;i++)item(m,i,'tv')
  const g=at(begin(m),15)
  assert.ok(g.agent.dizzy);g.advance(2.5)
  at(g,16);assert.ok(g.stunned);assert.ok(!g.agent.dizzy);g.advance(2.5)
  for(let i=17;i<20;i++){at(g,i);assert.ok(g.free);assert.ok(!g.agent.dizzy)}
})
test('bugs bite for four per half second without waking a sleeping dog',()=>{
  const m=layout();item(m,15,'bugs',true)
  const g=at(begin(m),15)
  g.advance(.49);assert.equal(g.energy,298)
  g.advance(.01);assert.equal(g.energy,294)
  g.advance(2);assert.equal(g.energy,268)
  assert.equal(g.dogs[0].mode,'sleep')
  assert.equal(g.agent.stage,1)
})
test('a sprung mouse trap stays gray, deals 120 once and makes no noise',()=>{
  const m=layout();item(m,15,'snap',true)
  const g=at(begin(m),15)
  assert.equal(g.energy,180)
  assert.ok(g.at.spent)
  g.advance(2.5);assert.equal(g.dogs[0].mode,'sleep')
  const prev=g.energy
  at(g,15);assert.equal(g.energy,prev)
  assert.ok(visible(g,false).rooms[15].spent)
})
test('quiet movement can cross a sleeping dog, local noise waits for control to end',()=>{
  const m=layout();m[15].guard=true
  const g=begin(m)
  g.go(1,0);g.advance(4);g.go(1,0);g.advance(4)
  assert.equal(g.dogs[0].mode,'sleep');assert.equal(g.captures,0)
  item(m,15,'cans',true);m[16].guard=true
  const h=at(begin(m),15)
  h.advance(.99);assert.deepEqual(h.dogs.map(d=>d.mode),['wake','wake'])
  h.advance(.02);assert.deepEqual(h.dogs.map(d=>d.mode),['wake','hunt'])
  h.advance(1.48);assert.equal(h.dogs[0].mode,'wake')
  h.advance(.02);assert.equal(h.dogs[0].mode,'hunt')
})
test('diagonal pursuit picks either bend with equal probability and never clips through gaps',()=>{
  const m=layout();m[15].guard=true
  const g=begin(m),d=g.dogs[0]
  d.goal=27
  g.rand=()=>.499;assert.deepEqual(g.route(d),[15,20,25,26,27])
  g.rand=()=>.5;assert.deepEqual(g.route(d),[15,16,17,22,27])
  g.rooms[1]={...blank(),x:1,y:0,id:1};d.goal=1
  assert.deepEqual(g.route(d),[15,16,1])
})
test('unseen rooms and unopened chest types are never disclosed by the server',()=>{
  const m=layout();item(m,16,'fake');item(m,17,'real');item(m,18,'cans',true)
  const g=at(begin(m),16)
  let v=visible(g,false)
  assert.equal(v.rooms[16].kind,'chest')
  assert.equal(v.rooms[17].kind,'fog')
  assert.equal(v.rooms[18].guard,undefined)
  assert.equal(v.dogs.length,0);assert.ok(!('seed' in v))
  assert.equal(visible(g,true).rooms[17].kind,'real')
  assert.ok(Heist.load(v).chestReady)
})
test('a decoy needs a tap, captures once, then cannot spawn another dog',()=>{
  const m=layout();item(m,16,'fake');item(m,17,'real')
  const g=at(begin(m),16)
  g.advance(2);assert.ok(g.free);assert.ok(!g.agent.bag)
  assert.ok(g.openChest());assert.ok(!g.openChest())
  g.advance(2);assert.equal(g.lives,2);assert.equal(g.captures,0)
  assert.ok(g.select(1)&&g.enter(1));at(g,16);assert.ok(!g.openChest())
  at(g,17);assert.ok(g.openChest());assert.equal(g.dogs.length,0)
  assert.equal(g.doors.filter(d=>d.state==='open').length,2)
})
test('two unopened decoys give one gray guard. Dropped loot can only be recovered on site',()=>{
  const m=layout();item(m,16,'fake');item(m,17,'real');item(m,18,'fake')
  const g=at(begin(m),17)
  assert.ok(!g.agent.bag);assert.ok(g.openChest())
  assert.equal(g.dogs.length,1);assert.ok(g.dogs[0].gray)
  assert.ok(g.rooms[16].spent&&g.rooms[18].spent)
  assert.equal(g.doors.filter(d=>d.state==='open').length,3)
  at(g,20)
  Object.assign(g.dogs[0],{mode:'hunt',x:0,y:4})
  g.collision();assert.equal(g.drop,20);assert.equal(g.dogs.length,0)
  g.advance(1)
  g.select(1);g.enter(g.doors.find(d=>d.state==='open').id)
  at(g,17);assert.ok(!g.openChest());assert.ok(!g.agent.bag)
  at(g,20);assert.ok(g.agent.bag);assert.equal(g.drop,null)
})
test('all earnings are added before the survivor bonus. Losses and draws pay 10',()=>{
  for(const [count,lo,hi] of [[1,1,4],[2,2,6],[3,4,8]]){
    const g=begin(),d=begin()
    g.state='won';g.loot=120;d.captures=2
    g.life=g.life.map((_,i)=>i<count)
    const base=30+120+100+(count===3?90:0)
    assert.equal(reward(g,d,true,false,()=>0).total,lo*base)
    assert.equal(reward(g,d,true,false,()=>hi-lo).total,hi*base)
    assert.equal(reward(g,d,false,true).total,230)
    assert.equal(reward(g,d,false,false).total,230)
  }
})
test('first escape frame ends both sides even when polling late',()=>{
  const a=at(begin(),19),b=at(begin(),15)
  a.agent.bag=true;assert.ok(a.go(1,0))
  const r={games:[a,b],start:1,last:1}
  advanceRace(r,120001)
  assert.equal(r.end,'escape')
  assert.equal(r.results[0].outcome,'victory')
  assert.equal(r.games[1].energy,291)
})

test('jump up or down from a sleeping guard and it searches the landing room',()=>{
  for(const [from,to,dy] of [[25,20,-1],[20,25,1]]){
    const m=layout()
    m[from].guard=true
    const g=at(begin(m),from),d=g.dogs[0]
    assert.ok(g.go(0,dy))
    assert.equal(d.goal,to)
    assert.equal(d.mode,'wake')
    g.advance(.99);assert.equal(d.mode,'wake')
    g.advance(.01);assert.equal(d.mode,'hunt')
    assert.ok(d.air);assert.equal(d.motion.ty,g.rooms[to].y)
    g.advance(3);assert.equal(d.y,g.rooms[to].y)
    assert.equal(g.captures,0)
    g.advance(1);assert.equal(g.captures,1)
  }
})
test('jump sound reaches the takeoff and landing neighborhoods, not remote rooms',()=>{
  const m=layout()
  for(const i of [25,26,21,24])m[i].guard=true
  const g=at(begin(m),25),guard=i=>g.dogs.find(d=>d.home===i)
  assert.ok(!g.go(0,1))
  assert.ok(g.dogs.every(d=>d.mode==='sleep'))
  g.go(0,-1)
  assert.equal(guard(26).goal,20);assert.equal(guard(21).mode,'sleep')
  g.advance(1.4)
  assert.equal(guard(21).goal,20);assert.equal(guard(24).mode,'sleep')
  assert.equal(guard(25).start,0)
})
test('the guard checks the last sound and returns home if the player walks away quietly',()=>{
  const m=layout();m[25].guard=true
  const g=at(begin(m),25),d=g.dogs[0]
  g.go(0,-1);g.advance(1.4)
  g.go(1,0);g.advance(3)
  assert.equal(g.agent.cell,21);assert.equal(d.goal,20)
  g.advance(10)
  assert.equal(g.captures,0);assert.equal(d.mode,'sleep')
  assert.equal(d.y,5);assert.equal(d.x,d.x0+d.side*.31)
})
test('a noisy trap redirects a moving guard using its current position, not its bed',()=>{
  const m=layout();m[25].guard=true;item(m,21,'cans')
  const g=at(begin(m),25),d=g.dogs[0]
  g.go(0,-1);g.advance(1.4);g.go(1,0);g.advance(2.55)
  assert.equal(d.goal,21);assert.equal(d.air,true)
  assert.equal(d.motion.ty,4)
  const copy=Heist.load(JSON.parse(JSON.stringify(g)))
  for(const h of [g,copy]){
    h.advance(.1)
    assert.equal(h.dogs[0].motion.tx,1);assert.equal(h.dogs[0].motion.fy,4)
    h.advance(5);assert.equal(h.captures,1)
  }
})
test('a ladder leads the starting guard to the far end, without stopping in empty space',()=>{
  const m=layout();m[15].guard=true;m[0]=blank()
  const g=at(begin(m),15),d=g.dogs[0]
  g.go(0,-1);g.advance(1)
  assert.equal(d.goal,0);assert.equal(d.motion.ty,0);assert.ok(d.motion.ladder)
  g.advance(10.5);assert.equal(d.y,0)
})
test('a guard hearing a new noise on the way home turns around and can still retrace the route',()=>{
  const m=layout();m[25].guard=true
  const g=at(begin(m),19),d=g.dogs[0]
  g.noise(g.rooms[26],'row')
  for(let i=0;i<120&&!d.motion?.returning;i++)g.advance(.1)
  assert.equal(d.motion.returning,true)
  g.advance(.25)
  const x=d.x
  g.noise(g.rooms[21],'column');g.advance(.1)
  assert.equal(d.goal,21);assert.equal(d.motion.fx,x)
  for(let i=0;i<240&&d.mode!=='sleep';i++){
    assert.ok(d.motion.fx===d.motion.tx||d.motion.fy===d.motion.ty)
    g.advance(.1)
  }
  assert.equal(d.mode,'sleep');assert.equal(d.y,5)
})
