import {DEFAULT,invalidSetting,newPlayer,buy,clean,validate,idx,raidView,initializeProfile,validKeys} from '../client/rules.mjs'
import {Heist} from '../client/engine.mjs'

const WAIT=30*60*1000, ROUND=150000
const random32=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const roomKey=()=>String(100000+random32()%900000)
const fail=error=>({error})
const guestId=async key=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),x=>x.toString(16).padStart(2,'0')).join('')
const changes=r=>r.meta.changes>0
function seat(id,p){
  return {id,name:p.name,map:p.map,levels:p.levels,ready:false,commands:[]}
}
// The owner's dashboard receives their own whole layout. The attacker gets only
// explored cells, with both unopened chest types encoded as "chest".
export function visible(game,owner){
  const g=Heist.load(game)
  const rooms=g.rooms.map(r=>{
    if(!r)return null
    if(!owner&&!r.seen)return {id:r.id,x:r.x,y:r.y,seen:false,kind:'fog'}
    const copy={...r}
    delete copy.guard
    if(!owner&&!r.spent&&['real','fake'].includes(r.kind))copy.kind='chest'
    return copy
  })
  const here=!owner&&g.state==='play'&&g.location
  const dogs=g.dogs.filter(d=>here?.seen&&Math.round(d.x)===here.x&&Math.round(d.y)===here.y).map(d=>({
    x:d.x,y:d.y,dir:d.dir,gray:d.gray,hop:d.hop,mode:d.mode==='hunt'?'hunt':'sleep',
    vx:d.motion?(d.motion.tx-d.motion.fx)/d.motion.dur:0,air:d.air
  }))
  const {energy,max,life,state,chosen,time,rows,drop,doors,loot,captures,reason,ambushUntil}=g
  const agent=g.agent?{...g.agent}:null
  if(agent){delete agent.chain;delete agent.stage}
  const events=g.events.filter(e=>e.time>=time-1.6)
  return {energy,max,life,state,chosen,time,rows,drop,doors,loot,captures,reason,ambushUntil,rooms,dogs,agent,events}
}
export function reward(g,defense,success,tie,random=random32){
  const lives=g.life.filter(Boolean).length,range=[[1,1],[1,4],[2,6],[4,8]][lives]
  const escaped=success&&g.state==='won'
  const mult=escaped?range[0]+random()%(1+range[1]-range[0]):1
  const c=g.config||DEFAULT
  const base=success?c.win:c.loss,full=success&&lives===3?c.perfect:0,guard=c.guardBonus*defense.captures
  const subtotal=base+full+guard+g.loot
  return {outcome:success?'victory':tie?'draw':'defeat',base,full,guard,loot:g.loot,mult,subtotal,total:subtotal*mult}
}
function finish(r,win,reason){
  r.end=reason
  r.results=r.games.map((g,i)=>reward(g,r.games[1-i],i===win,win===-1))
}
function startRace(r,now,c,version){
  r.tuningVersion=version
  r.duration=c.roundSeconds*1000
  r.start=r.last=now+c.countdown*1000
  r.games=r.seats.map((_,i)=>{
    const target=r.seats[1-i]
    return new Heist(target.map,target.levels,random32(),c)
  })
  for(const s of r.seats){delete s.map;delete s.levels}
}
export function advanceRace(r,now){
  if(!r.start||r.end||now<r.start)return
  const stop=Math.min(r.start+(r.duration||ROUND),now)
  const elapsed=Math.max(0,stop-r.last)/1000
  // If a player is heading out, stop both boards on the first escape frame.
  const original=r.games.some(g=>g.agent?.move?.exit)?structuredClone(r.games):null
  const [a,b]=r.games.map(g=>Heist.load(g).advance(elapsed))
  if(original&&(a!==null||b!==null)){
    const cutoff=Math.min(a??Infinity,b??Infinity)
    for(let i=0;i<2;i++){
      if([a,b][i]===cutoff)continue
      const g=Heist.load(original[i])
      g.advance(Math.max(0,cutoff/60-g.residue))
      r.games[i]=g
    }
  }
  r.last=Math.max(stop,r.last)
  if(a!==null||b!==null)finish(r,a===b?-1:b===null||a!==null&&a<b?0:1,'escape')
  else if(r.games.every(g=>g.state==='lost'))finish(r,-1,'bothOut')
  else if(stop>=r.start+(r.duration||ROUND))finish(r,-1,'timeout')
}
function snapshot(r,i,now){
  const common={rivalName:r.seats[1-i]?.name||'',code:r.code,now,start:r.start||0,deadline:r.start?r.start+(r.duration||ROUND):0,host:i===0,ready:r.seats[i].ready,otherReady:!!r.seats[1-i]?.ready,joined:r.seats.length===2}
  if(r.end)return {...common,end:r.end,result:r.results?.[i]}
  if(!r.start)return {...common,expires:r.created+WAIT}
  if(now<r.start)return common
  const own=r.games[i]
  // The owner's static castle is already in their profile. No rival tracks,
  // moving guards, used doors or events leave the server outside a re-pick.
  const view={...common,attack:visible(own,false)}
  if(raidView(own)==='recruit')view.defense=visible(r.games[1-i],true)
  return view
}
// The public response contains only numbers. Editors use compare-and-swap
// so that an old browser tab cannot overwrite a more recent save.
// 管理码只用于写入。用版本号拦截旧页面的并发修改。
async function balanceState(db){
  const row=await db.prepare('SELECT data,version FROM tuning WHERE id=1').bind().first()
  return {version:row?.version||0,values:row?{...DEFAULT,...JSON.parse(row.data)}:DEFAULT}
}
export async function handle(db,data,now=Date.now(),testCode='',balanceKey=''){
  if(data.op==='balance')return balanceState(db)
  if(data.op==='tune'||data.op==='unlock'){
    if(!balanceKey||data.secret!==balanceKey)return fail('denied')
    if(data.op==='unlock')return balanceState(db)
    const bad=invalidSetting(data.values)
    if(bad)return {error:'invalid',field:bad}
    if(!Number.isSafeInteger(data.version)||data.version<0)return fail('conflict')
    const json=JSON.stringify(data.values)
    const query=data.version===0?
      db.prepare('INSERT OR IGNORE INTO tuning (id,data,version) VALUES (1,?,1)').bind(json):
      db.prepare('UPDATE tuning SET data=?,version=version+1 WHERE id=1 AND version=?').bind(json,data.version)
    return changes(await query.run())?{version:data.version+1,values:data.values}:fail('conflict')
  }
  const tuning=['profile','buy','ready','action','sync','leave'].includes(data.op)?await balanceState(db):null
  const config=tuning?.values||DEFAULT
  const {key,op,arg,cmd}=data
  if(typeof key!=='string'||!/^([a-f0-9]{32,80})$/.test(key))return fail('profile')
  const id=await guestId(key)
  const q=(sql,...args)=>db.prepare(sql).bind(...args)
  const getPlayer=()=>q('SELECT data,version FROM players WHERE id=?',id).first()
  const getRace=code=>q('SELECT data,version FROM races WHERE code=?',code).first()
  const updatePlayer=(p,v)=>q('UPDATE players SET data=?,version=version+1 WHERE id=? AND version=?',JSON.stringify(p),id,v)
  const updateRace=(r,v)=>q('UPDATE races SET data=?,updated=?,version=version+1 WHERE code=? AND version=?',JSON.stringify(r),now,r.code,v)
  for(let attempt=0;attempt<6;attempt++){
    const row=await getPlayer()
    if(!row){
      if(op!=='profile')return fail('profile')
      await q('INSERT OR IGNORE INTO players (id,data,version) VALUES (?,?,0)',id,JSON.stringify(newPlayer(Math.random,config))).run()
      continue
    }
    const p=initializeProfile(JSON.parse(row.data))
    if(op==='profile'&&JSON.stringify(p)!==row.data){
      if(!changes(await updatePlayer(p,row.version).run()))continue
      continue
    }
    const reply=(race=null)=>({profile:p,race,...(tuning&&tuning.version!==data.version?{tuning}:{})})
    if(op==='profile'&&!p.active)return reply()
    if(!['profile','sync'].includes(op)&&(typeof cmd!=='string'||!cmd.length||cmd.length>64))return fail('request')
    if(op==='settings'||op==='feedback'){
      if(p.active)return fail('inRace')
      if(p.latest===cmd)return {...reply(),notice:p.notice}
      let message
      if(op==='settings'){
        if(typeof arg?.name!=='string'||!validKeys(arg.keys))return fail('badSettings')
        const name=arg.name.normalize('NFC').trim()
        if([...name].length>16||/[<>\p{Cc}\p{Cf}]/u.test(name))return fail('badName')
        p.name=name;p.keys=arg.keys;p.notice='settingsSaved'
      }else{
        if(typeof arg!=='string'||!arg.trim()||arg.length>600)return fail('badFeedback')
        const value=arg.trim()
        if(testCode&&value===testCode){
          p.notice=p.testGranted?'claimed':'grant'
          if(!p.testGranted){
            p.coins+=10000000
            p.testGranted=true
          }
        }else{
          if(p.lastNote!=null&&now-p.lastNote<10000)return fail('slowNote')
          p.lastNote=now
          p.notice='thanks'
          message=value
        }
      }
      p.latest=cmd
      const update=updatePlayer(p,row.version)
      if(message){
        // Store only the message, a random receipt and its timestamp. This
        // separate table is never included in a profile or a race response.
        const note=q('INSERT INTO feedback(id,message,created) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM players WHERE id=? AND version=?)',crypto.randomUUID(),message,now,id,row.version)
        if(!changes((await db.batch([note,update]))[1]))continue
      }else if(!changes(await update.run()))continue
      return {...reply(),notice:p.notice}
    }
    if(['buy','save'].includes(op)){
      if(p.active)return fail('inRace')
      if(p.latest===cmd)return reply()
      if(op==='save'){
        const error=validate(arg,p.stock)
        if(error)return fail(error)
        p.map=clean(arg)
      }else{
        if(data.version!=null&&data.version!==tuning.version)return {error:'priceChanged',tuning}
        const error=buy(p,arg?.kind,!!arg?.upgrade,config)
        if(error)return fail(error)
      }
      p.latest=cmd
      if(changes(await updatePlayer(p,row.version).run()))return reply()
      continue
    }
    if(op==='create'||op==='join'){
      if(p.active&&p.latest!==cmd)return fail('inRace')
      if(!p.active){
        const error=validate(p.map,p.stock)
        if(error)return fail(error)
        const code=op==='create'?roomKey():arg
        if(typeof code!=='string'||!/^\d{6}$/.test(code))return fail('invalidCode')
        let r,mutation
        if(op==='create'){
          r={code,created:now,registration:cmd,seats:[seat(id,p)]}
          mutation=q('INSERT OR IGNORE INTO races(code,data,version,updated) SELECT ?,?,0,? WHERE EXISTS(SELECT 1 FROM players WHERE id=? AND version=?)',code,JSON.stringify(r),now,id,row.version)
        }else{
          const rowR=await getRace(code)
          if(!rowR)return fail('notFound')
          r=JSON.parse(rowR.data)
          if(r.end||now>r.created+WAIT)return fail('notFound')
          if(r.seats.length>=2||r.start)return fail('roomFull')
          if(r.seats[0].id===id)return fail('self')
          r.seats.push(seat(id,p));r.registration=cmd
          mutation=q('UPDATE races SET data=?,version=version+1,updated=? WHERE code=? AND version=? AND EXISTS(SELECT 1 FROM players WHERE id=? AND version=?)',JSON.stringify(r),now,code,rowR.version,id,row.version)
        }
        p.active=code;p.latest=cmd
        // D1 batch transaction: reserve the seat and link the profile together.
        const link=q('UPDATE players SET data=?,version=version+1 WHERE id=? AND version=? AND EXISTS(SELECT 1 FROM races WHERE code=? AND data=?)',JSON.stringify(p),id,row.version,code,JSON.stringify(r))
        const result=await db.batch([mutation,link])
        if(!changes(result[0])||!changes(result[1]))continue
        return reply(snapshot(r,r.seats.length-1,now))
      }
    }
    if(!p.active)return reply()
    if(['ready','leave','action'].includes(op)&&data.code!==p.active)return fail('stale')
    if(op==='sync'&&data.code&&data.code!==p.active)return fail('stale')
    let raceRow=await getRace(p.active)
    if(!raceRow)return fail('notFound')
    const r=JSON.parse(raceRow.data)
    const i=r.seats.findIndex(s=>s.id===id)
    if(i<0)return fail('notFound')
    const s=r.seats[i]
    const wasEnded=!!r.end
    if(!r.start&&!r.end&&now>=r.created+WAIT)r.end='expired'
    const checkpoint=r.start&&now-r.last>=3000
    advanceRace(r,now)
    const updated=!r.end&&r.games&&tuning&&tuning.version>(r.tuningVersion||0)
    if(updated){
      for(const g of r.games)g.config=config
      r.tuningVersion=tuning.version
    }
    let write=!wasEnded&&!!r.end
    if(!r.end&&cmd&&!s.commands.includes(cmd)){
      if(op==='leave'){
        if(!r.games||now<r.start)r.end='cancelled'
        else{
          finish(r,1-i,'forfeit')
          r.results[i]={outcome:'forfeit',total:0,base:0,loot:0,guard:0,full:0,mult:1,subtotal:0}
        }
        write=true
      }else if(op==='ready'&&!r.start){
        s.ready=!!arg
        if(r.seats.length===2&&r.seats.every(x=>x.ready))startRace(r,now,config,tuning.version)
        write=true
      }else if(op==='action'&&r.start&&now>=r.start){
        const g=Heist.load(r.games[i])
        write=!!g.action(arg?.op,arg?.value)
        if(r.games.every(o=>o.state==='lost')){finish(r,-1,'bothOut');write=true}
      }
      if(write){
        s.commands.push(cmd)
        if(s.commands.length>32)s.commands.shift()
      }
    }
    if(updated||checkpoint&&!wasEnded)write=true
    if(write&&!changes(await updateRace(r,raceRow.version).run()))continue
    if(r.end){
      const reward=r.results?.[i]
      if(reward){
        p.coins+=reward.total
        p.played++
        if(reward.outcome==='victory')p.wins++
      }
      p.active=null
      p.last={code:r.code,at:now,result:reward}
      if(!changes(await updatePlayer(p,row.version).run()))continue
    }
    return reply(snapshot(r,i,now))
  }
  return fail('busy')
}

export async function api(request,env){
  const headers={'Content-Type':'application/json','Cache-Control':'no-store'}
  try{
    if(request.method!=='POST'||!request.headers.get('content-type')?.includes('application/json'))return new Response('{}',{status:405,headers})
    const body=await request.text()
    if(body.length>10000)return new Response('{}',{status:413,headers})
    const data=JSON.parse(body)
    if(!data||typeof data!=='object')return new Response('{}',{status:400,headers})
    return new Response(JSON.stringify(await handle(env.DB,data,Date.now(),env.TESSER_TEST_CODE,env.BALANCE_KEY)),{headers})
  }catch(e){
    console.error('Race service',e.message)
    return new Response('{"error":"server"}',{status:500,headers})
  }
}
