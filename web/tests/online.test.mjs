import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sqlite} from '../server/sqlite.mjs'
import {handle} from '../server/api.mjs'
import {blank} from '../client/rules.mjs'

function fixture(t){
  const db=sqlite()
  t.after(()=>db.close())
  const call=(who,op,arg,now=1000,code=undefined,cmd=crypto.randomUUID())=>
    handle(db,{op,arg,cmd,key:who.repeat(48),code},now)
  return {db,call}
}

async function match(t){
  const {db,call}=fixture(t)
  for(const who of ['a','b','c']){
    const profile=await call(who,'profile')
    assert.equal(profile.profile.coins,200)
    const map=Array.from({length:30},(_,i)=>i<15?null:blank())
    map[16].kind='real'
    assert.ok((await call(who,'save',map)).profile)
  }
  const {race}=await call('a','create')
  const {code}=race
  assert.match(code,/^\d{6}$/)
  const both=await call('b','join',code)
  assert.equal(both.race.joined,true)
  assert.equal(both.race.host,false)
  assert.equal((await call('c','join',code)).error,'roomFull')
  const act=(who,op,arg,now)=>call(who,op,arg,now,code)
  const first=await act('a','ready',true,1100)
  assert.equal(first.race.start,0)
  const second=await act('b','ready',true,1200)
  assert.equal(second.race.start,6200)
  const sync=(who,ms)=>act(who,'sync',null,6200+ms)
  const input=(who,ms,op,value)=>act(who,'action',{op,value},6200+ms)
  return {db,call,code,sync,input,act}
}

test('a second identical payment has no effect. Invalid builds and unowned defenses fail',async t=>{
  const {call}=fixture(t)
  await call('a','profile')
  const pay=()=>call('a','buy',{kind:'room'},1000,null,'same-id')
  const [first,retry]=await Promise.all([pay(),pay()])
  assert.equal(first.profile.coins,130)
  assert.equal(retry.profile.coins,130)
  assert.equal((await call('a','profile')).profile.stock.room,16)
  const m=first.profile.map
  m[1]={kind:'snap',n:1,guard:false}
  Object.assign(m.find(r=>r?.kind==='clear'),{kind:'snap',n:1})
  assert.equal((await call('a','save',m)).error,'short')
  m[1].n=2
  assert.equal((await call('a','save',m)).error,'occupied')
  assert.equal((await call('a','save',[])).error,'layout')
  assert.equal((await call('a','buy',{kind:'snap'})).error,'poor')
})
test('two guests racing to join leave exactly two seats and no orphan profile',async t=>{
  const {call}=fixture(t)
  for(let k of ['a','b','c'])await call(k,'profile')
  const {race:{code}}=await call('a','create')
  const replies=await Promise.all(['b','c'].map(k=>call(k,'join',code)))
  assert.equal(replies.filter(r=>r.race).length,1)
  assert.equal(replies.filter(r=>r.error==='roomFull').length,1)
  for(const [i,k] of ['b','c'].entries()){
    assert.equal((await call(k,'profile')).profile.active,replies[i].race?code:null)
  }
})
test('five-second lock, hidden contents, synchronized raid, manual chest and one-time payment',async t=>{
  const {call,sync,input,code}=await match(t)
  assert.equal((await call('a','buy',{kind:'peel'})).error,'inRace')
  assert.equal((await input('a',-1,'choose',0)).race.attack,undefined)
  const first=(await sync('a',0)).race
  assert.equal(first.attack.chosen,null)
  assert.equal(first.attack.rooms[16].kind,'fog')
  assert.equal(first.defense,undefined)
  assert.equal((await sync('a',0)).profile.map[16].kind,'real')
  assert.ok(!JSON.stringify(first.attack).includes('"real"'))
  await input('a',10,'choose',0)
  await input('a',25,'enter',0)
  let state=await input('a',40,'move',[1,0])
  assert.ok(state.race.attack.agent.move.entry)
  assert.equal((await sync('b',1500)).race.defense,undefined)
  assert.equal((await sync('a',1500)).race.attack.agent.id,0)
  state=await input('a',2000,'move',[1,0])
  assert.ok(state.race.attack.rooms[15].seen)
  const rejoin=await call('a','profile',null,6200+4600)
  assert.equal(rejoin.race.code,code)
  assert.equal(rejoin.race.attack.agent.bag,false)
  assert.equal(rejoin.race.attack.rooms[16].kind,'chest')
  state=await input('a',4700,'chest')
  assert.ok(state.race.attack.agent.bag)
  assert.equal(state.race.attack.doors.filter(d=>d.state==='open').length,3)
  const target=state.race.attack.doors.find(d=>d.state==='open')
  let ms=4800,x=1,y=3
  while(y!==target.y){
    await input('a',ms,'move',[0,1]);ms+=1400;y++
  }
  while(x!==target.x){
    const dx=Math.sign(target.x-x)
    await input('a',ms,'move',[dx,0]);ms+=2600;x+=dx
  }
  const leaving=await input('a',ms,'move',[target.side,0])
  assert.ok(leaving.race.attack.agent.move.exit)
  ms+=2000
  const replies=await Promise.all([sync('a',ms),sync('b',ms),sync('a',ms+1)])
  const a=replies[0].race?.result??replies[2].race?.result,b=replies[1].race.result
  assert.equal(b.outcome,'defeat');assert.equal(b.total,10)
  assert.equal(a.outcome,'victory')
  assert.ok(a.mult>=4&&a.mult<=8)
  assert.equal(a.total,(30+90+a.loot)*a.mult)
  const profile=(await call('a','profile',null,6200+ms+100)).profile
  assert.equal(profile.coins,200+a.total)
  assert.equal(profile.wins,1)
  assert.equal(profile.played,1)
  assert.equal(profile.active,null)
  assert.ok((await call('a','create',null,6200+ms+200)).race.code)
})
test('waiting in the half-room is permitted until the shared deadline',async t=>{
  const {sync,input}=await match(t)
  await input('a',10,'choose',1)
  await input('a',20,'enter',1)
  const end=await sync('a',149990)
  assert.equal(end.race.attack.energy,300)
  assert.equal(end.race.attack.agent.foyer,1)
  assert.equal(end.race.attack.loot,0)
  for(const who of ['a','b']){
    const {race,profile}=await sync(who,150000)
    assert.equal(race.end,'timeout');assert.equal(race.result.total,10)
    assert.equal(race.result.outcome,'draw')
    assert.equal(profile.coins,210)
  }
})
test('an expired lobby releases both profiles without rewards',async t=>{
  const {call}=fixture(t)
  for(const who of ['a','b'])await call(who,'profile')
  const {race:{code}}=await call('a','create')
  await call('b','join',code)
  for(const who of ['a','b']){
    const r=await call(who,'sync',null,1900000,code)
    assert.equal(r.race.end,'expired');assert.equal(r.profile.active,null)
    assert.equal(r.profile.coins,200)
  }
})

test('live rival visibility starts on re-pick only and ends on selection, including reconnects',async t=>{
  const {call}=fixture(t)
  for(let who of 'ab'){
    await call(who,'profile')
    const map=Array.from({length:30},(_,i)=>i<15?null:blank())
    map[16].kind='fake'
    map[17].kind='real'
    assert.ok((await call(who,'save',map)).profile)
  }
  const {race:{code}}=await call('a','create')
  await call('b','join',code)
  await call('a','ready',true,1000,code)
  await call('b','ready',true,1000,code)
  const input=async(who,ms,op,value)=>(await call(who,'action',{op,value},6000+ms,code)).race
  const read=async(ms,op='sync')=>(await call('a',op,null,6000+ms,code)).race
  const hide=r=>assert.ok(!Object.hasOwn(r,'defense'))
  await input('b',10,'choose',2)
  await input('b',20,'enter',1)
  await input('b',30,'move',[-1,0])
  hide(await read(2000))
  hide(await input('a',2010,'choose',0))
  hide(await input('a',2020,'enter',0))
  hide(await input('a',2030,'move',[1,0]))
  hide(await input('a',4000,'move',[1,0]))
  hide(await read(6600,'profile'))
  hide(await input('a',6700,'chest'))
  const caught=await read(7500)
  assert.equal(caught.attack.state,'caught')
  hide(caught)
  const picking=await read(8500)
  assert.equal(picking.attack.state,'pick')
  assert.equal(picking.defense.agent.cell,19)
  assert.equal(picking.defense.agent.id,2)
  await input('b',8600,'move',[-1,0])
  assert.equal((await read(11300,'profile')).defense.agent.cell,18)
  hide(await input('a',11310,'choose',1))
  hide(await read(11320,'profile'))
  hide(await input('a',11330,'enter',2))
  hide(await read(11340))
})
