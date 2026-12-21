import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,inventory,nextRoom,relocate,defaultKeys,bindKey,ORDER} from '../client/rules.mjs'
import {sqlite} from '../server/sqlite.mjs'
import {handle} from '../server/api.mjs'
const map=()=>Array.from({length:30},(_,i)=>i<15?null:blank())
const trap=(kind,guard=false)=>({kind,guard,n:1})
test('swapping traps leaves the guard in its room and conserves inventory',()=>{
  const m=map()
  m[15]=trap('bell',true)
  m[16]=trap('tv')
  const owned=inventory(m)
  assert.equal(relocate(m,15,16,'bell'),'')
  assert.deepEqual(m[15],trap('tv',true))
  assert.deepEqual(m[16],trap('bell'))
  assert.equal(relocate(m,15,16,'guard'),'')
  assert.equal(relocate(m,16,17,'bell'),'')
  assert.deepEqual(m[16],{...blank(),guard:true})
  assert.deepEqual(m[17],trap('bell'))
  assert.deepEqual(inventory(m),owned)
})
test('moving an expansion moves its occupants and reconnects the correct ladder',()=>{
  const m=map()
  m[1]=trap('bugs',true)
  const owned=inventory(m)
  assert.equal(nextRoom(m,16,0,-1),1)
  assert.equal(relocate(m,1,7,'bugs'),'')
  assert.deepEqual(m[7],trap('bugs',true))
  assert.equal(m[1],null)
  assert.equal(nextRoom(m,16,0,-1),-1)
  assert.equal(nextRoom(m,17,0,-1),7)
  assert.equal(nextRoom(m,7,0,1),17)
  m[9]=blank()
  assert.equal(relocate(m,7,9,'room'),'')
  assert.deepEqual(m[9],trap('bugs',true))
  assert.deepEqual(inventory(m),{...owned,room:17})
})
test('invalid drags never erase a room, a guard or the treasure',()=>{
  const m=map()
  m[16].kind='real'
  m[17]=trap('cans',true)
  const copy=structuredClone(m)
  for(const [a,b,k] of [[16,19,'real'],[17,16,'guard'],[17,16,'cans'],[16,5,'room'],[15,0,'room'],[19,-1,'room']]){
    assert.ok(relocate(m,a,b,k));assert.deepEqual(m,copy)
  }
})
function fixtures(t){
  const DB=sqlite()
  t.after(()=>DB.close())
  const mock=crypto.randomUUID()
  const send=(k,op,arg,cmd=crypto.randomUUID())=>handle(DB,{op,key:k.repeat(48),arg,cmd},1000,mock)
  const row=sql=>DB.prepare(sql).bind().first()
  return {DB,send,row,mock}
}
test('legacy inventory receives only missing traps, preserving upgrades, balance and placement',async t=>{
  const {DB,send,row}=fixtures(t)
  const p=(await send('a','profile')).profile
  delete p.name;delete p.keys
  p.stock.snap=0;p.stock.tv=3;p.levels.tv=3;p.coins=811
  DB.prepare('UPDATE players SET data=?').bind(JSON.stringify(p)).run()
  const saved=(await send('a','profile')).profile
  for(const k of ORDER)assert.ok(saved.stock[k]>=1)
  assert.equal(saved.stock.tv,3);assert.equal(saved.levels.tv,3)
  assert.deepEqual(saved.map,p.map);assert.equal(saved.coins,811)
  assert.deepEqual(JSON.parse(row('SELECT data FROM players').data),saved)
  assert.deepEqual((await send('a','profile')).profile,saved)
})
test('remaps swap conflicting keys, persist on reconnect and only share the name with a rival',async t=>{
  const {send}=fixtures(t)
  for(const who of 'ab')await send(who,'profile')
  const keys=[...defaultKeys]
  bindKey(keys,0,'KeyM')
  assert.equal(keys[5],'KeyA');assert.equal(keys[0],'KeyM')
  assert.equal((await send('a','settings',{keys,name:'<bad>'})).error,'badName')
  assert.equal((await send('a','settings',{keys:Array(6).fill('KeyA'),name:'A'})).error,'badSettings')
  await send('a','settings',{name:' 云杉 ',keys})
  const p=(await send('a','profile')).profile
  assert.equal(p.name,'云杉');assert.deepEqual(p.keys,keys)
  const {race}=await send('a','create')
  const other=(await send('b','join',race.code)).race
  assert.equal(other.rivalName,p.name);assert.equal(other.keys,undefined)
  assert.equal((await send('a','settings',{keys,name:'A'})).error,'inRace')
})
test('a test credit is case-sensitive, per profile, atomic, and never written into feedback',async t=>{
  const {send,row,mock}=fixtures(t)
  for(const who of 'ab')await send(who,'profile')
  const wrong=mock+'x'
  assert.equal((await send('a','feedback',wrong)).notice,'thanks')
  const both=await Promise.all([send('a','feedback',' '+mock+' '),send('a','feedback',mock)])
  assert.deepEqual(both.map(x=>x.notice).sort(),['claimed','grant'])
  assert.equal((await send('a','profile')).profile.coins,10000200)
  assert.equal((await send('b','profile')).profile.coins,200)
  assert.equal(row('SELECT count(*) AS n FROM feedback').n,1)
  assert.equal(row('SELECT message FROM feedback').message,wrong)
  assert.equal((await send('b','feedback',mock)).profile.coins,10000200)
})
test('feedback is private, length-limited and deduplicated even after a concurrent retry',async t=>{
  const {send,row}=fixtures(t)
  await send('a','profile')
  assert.equal((await send('a','feedback','   ')).error,'badFeedback')
  assert.equal((await send('a','feedback','a'.repeat(601))).error,'badFeedback')
  const post=()=>send('a','feedback','Improve the map','note-1')
  for(const r of await Promise.all([post(),post()]))assert.equal(r.notice,'thanks')
  assert.equal(row('SELECT count(*) AS n FROM feedback').n,1)
  assert.equal((await send('a','feedback','too early')).error,'slowNote')
  assert.ok(!JSON.stringify(await send('a','profile')).includes('Improve the map'))
})
