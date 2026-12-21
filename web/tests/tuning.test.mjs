import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handle,visible,reward} from '../server/api.mjs'
import {sqlite} from '../server/sqlite.mjs'
import {DEFAULT,specs,invalidSetting,blank} from '../client/rules.mjs'
import {Heist} from '../client/engine.mjs'

test('tuning is private, atomic, versioned and validated / 权限、范围与版本检查',async t=>{
  const db=sqlite(),secret=crypto.randomUUID()
  t.after(()=>db.close())
  const call=body=>handle(db,body,123,'',secret)
  const read=()=>call({op:'balance'})
  assert.equal(specs.length,Object.keys(DEFAULT).length)
  assert.deepEqual(await read(),{version:0,values:DEFAULT})
  assert.equal((await call({op:'tune'})).error,'denied')
  const change={op:'tune',version:0,secret,values:{...DEFAULT,roomPrice:40,starter:300}}
  assert.equal((await handle(db,change)).error,'denied')
  for(const patch of [{wake:-1},{win:1.5},{lootLow:10},{walk:NaN},{drain:0},{stun:'1'},{admin:1}]){
    const values={...DEFAULT,...patch}
    assert.ok(invalidSetting(values))
    assert.equal((await call({...change,values})).error,'invalid')
  }
  assert.equal((await call(change)).version,1)
  assert.equal((await call(change)).error,'conflict')
  assert.equal((await call({...change,version:1})).version,2)
  assert.equal(JSON.stringify(await read()).includes(secret),false)
  const key='a'.repeat(48)
  assert.equal((await call({op:'profile',key})).profile.coins,300)
  const pay={op:'buy',key,cmd:'receipt',arg:{kind:'room'}}
  assert.equal((await call({...pay,version:1})).error,'priceChanged')
  assert.equal((await call({...pay,version:2})).profile.coins,260)
})

test('both runners receive the same update without changing the deadline / 对战双方同步',async t=>{
  const db=sqlite(),secret=crypto.randomUUID()
  t.after(()=>db.close())
  let now=1000,code
  const call=(op,key,arg)=>handle(db,{op,code,key:key.repeat(48),arg,cmd:crypto.randomUUID()},now,'',secret)
  const change=(version,values)=>handle(db,{op:'tune',secret,version,values:{...DEFAULT,...values}},now,'',secret)
  await change(0,{baseEnergy:499,countdown:2,roundSeconds:200})
  for(const k of ['a','b'])await call('profile',k)
  code=(await call('create','a')).race.code
  await call('join','b',code)
  await call('ready','a',true)
  assert.equal((await call('ready','b',true)).race.start,3000)
  now=3100
  await change(1,{baseEnergy:600,stun:4})
  for(const k of ['a','b']){
    const {race}=await call('sync',k)
    assert.equal(race.deadline,203000)
    assert.equal(race.attack.max,499)
  }
  const row=db.prepare('SELECT data FROM races WHERE code=?').bind(code).first()
  assert.deepEqual(JSON.parse(row.data).games.map(g=>g.config.stun),[4,4])
})

test('guards are visible only in the occupied room, with no hints on visited cells / 守卫位置隐藏',()=>{
  const map=Array.from({length:15},blank)
  map[0].guard=map[1].guard=true
  const g=new Heist(map)
  g.rooms.forEach(r=>r.seen=true)
  g.select(1);g.enter(0)
  assert.deepEqual(visible(g,false).dogs,[])
  g.go(1,0);g.advance(2)
  const snapshot=visible(g,false)
  assert.equal(snapshot.dogs.length,1)
  assert.equal(Math.abs(Math.round(snapshot.dogs[0].x)),0)
  assert.equal(snapshot.rooms.some(r=>'guard' in r),false)
  assert.deepEqual(visible(g,true).dogs,[])
  assert.equal(g.dogs.length,2)
})

test('live config changes subsequent movement, damage, rewards and energy / 数值实际生效',()=>{
  const map=Array.from({length:15},blank)
  Object.assign(map[0],{kind:'snap',n:1})
  const g=new Heist(map,{},1,{...DEFAULT,walk:1,drain:4,stun:1,snapPower1:33,lootLow:8,lootHigh:9,lootCap:6,win:60,perfect:12,guardBonus:15})
  g.select(0);g.enter(0);g.go(1,0)
  assert.equal(g.agent.move.dur,.75)
  g.advance(1)
  assert.equal(g.energy,263);assert.equal(g.loot,6)
  assert.equal(reward(g,{captures:1},true,false).total,93)
})
