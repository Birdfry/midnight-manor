import {idx,xy,clamp,blank,ORDER,DEFAULT,SHAPES,initialEnergy,damageAt,roomCount,isTrap,isChest,nextRoom,neighbors,reachable} from './rules.mjs'

export const WALK=DEFAULT.walk,LAUNCH=.5,FLIGHT=5/6,DOG_WALK=DEFAULT.dogWalk,WAKE=DEFAULT.wake,STUN=DEFAULT.stun,ENTRY=.75
const EPS=1e-7, mix=(a,b,t)=>a+(b-a)*t
export function noiseHits(shape,dx,dy,reach=1){
  switch(shape){
    case 'wide':return !dy&&Math.abs(dx)<=reach
    case 'row':return !dy&&Math.abs(dx)<=1
    case 'below':return dy===1||(!dx&&!dy)
    case 'column':return !dx
    case 'vertical':return !dx&&Math.abs(dy)<=reach
    case 'diag':return Math.abs(dx)===Math.abs(dy)
    case 'cross':return Math.abs(dx)+Math.abs(dy)<=1
    case 'point':return !dx&&!dy
    default:return false
  }
}
function soloMap(){
  const map=Array.from({length:15},blank)
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  const [x,y]=shuffle([1,2,3,6,7,8,11,12,13])
  map[x].kind='real';map[y].kind='fake'
  const vacant=shuffle(map.filter(r=>r.kind==='clear'))
  for(let r of vacant.splice(0,3))r.guard=true
  const types=shuffle(ORDER.slice())
  for(let i=0;i<8;i++)Object.assign(vacant[i],{kind:types[i],n:1})
  return map
}
// Only the server runs this state machine in PvP. The numeric seed and small
// step remainder make a read-only poll and a later saved step agree.
export class Heist{
  constructor(map=null,levels={},seed=Math.floor(Math.random()*4294967295),config=DEFAULT){
    this.config=config
    this.seed=seed>>>0
    this.pvp=!!map
    map??=soloMap()
    this.rooms=map.map((r,i)=>!r?null:{...r,...xy(i),id:i,level:levels[r.kind]||1,spent:false,seen:false,decor:(i+Math.floor(i/5))%28})
    this.rows=map.length/5
    this.max=initialEnergy(roomCount(map),config)
    this.energy=this.max
    this.life=[true,true,true]
    this.agent=null
    this.chosen=null
    this.doors=Array.from({length:6},(_,i)=>({id:i,x:i%2?4:0,side:i%2?1:-1,y:this.rows-3+Math.floor(i/2),state:'open'}))
    this.state='pick'
    this.time=0
    this.residue=0
    this.nextTick=1/this.tuning.drain
    this.drop=null
    this.ambushUntil=0
    this.reason=''
    this.dogs=[]
    this.events=[]
    this.eventId=0
    this.loot=0
    this.captures=0
    this.caughtDelay=0
    for(let r of this.rooms)if(r?.guard)this.addDog(r,false)
  }
  static load(o){return Object.setPrototypeOf(o,Heist.prototype)}
  rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
  emit(type,extra={}){
    this.events.push({type,id:++this.eventId,x:this.agent?.px,y:this.agent?.py,time:this.time,...extra})
    if(this.events.length>22)this.events.shift()
  }
  get tuning(){return this.config||DEFAULT}
  get lives(){return this.life.filter(Boolean).length}
  get at(){return !this.agent||this.agent.foyer!=null?null:this.rooms[this.agent.cell]}
  get location(){
    const a=this.agent
    if(!a||a.foyer!=null||a.px<-.5||a.px>4.5)return null
    return this.rooms[idx(Math.round(a.px),Math.round(a.py))]
  }
  get stunned(){return this.agent?.until>this.time+EPS}
  get free(){const a=this.agent;return this.state==='play'&&a&&!a.move&&!this.stunned&&!a.bell&&!this.ambushUntil}
  get chestReady(){return this.free&&(isChest(this.at?.kind)||this.at?.kind==='chest')&&!this.at.spent}
  select(i){
    if(this.state!=='pick'||!Number.isInteger(i)||!this.life[i])return false
    this.chosen=i;return true
  }
  enter(i){
    const d=this.doors[i]
    if(this.state!=='pick'||this.chosen===null||!Number.isInteger(i)||d?.state!=='open')return false
    d.state='used'
    this.reason=''
    this.agent={id:this.chosen,cell:idx(d.x,d.y),foyer:i,px:d.x+ENTRY*d.side,py:d.y,dir:-d.side,move:null,bag:false,bell:0,until:0,dizzy:false,air:false,hop:0,chain:'',stage:0,gap:0,bugAt:null}
    this.nextTick=this.time+1/this.tuning.drain
    this.state='play'
    this.emit('enter')
    return true
  }
  can(dx,dy){
    if(!this.free||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false
    const a=this.agent
    if(a.foyer!=null)return dx===a.dir
    if(nextRoom(this.rooms,a.cell,dx,dy)>=0)return true
    return !!(dx&&a.bag&&this.exitDoor(dx))
  }
  exitDoor(dx){return this.doors.find(d=>d.state==='open'&&d.side===dx&&this.agent.cell===idx(d.x,d.y))}
  go(dx,dy){
    if(!this.can(dx,dy))return false
    const a=this.agent,r=this.at,entry=a.foyer!=null
    const target=entry?a.cell:nextRoom(this.rooms,a.cell,dx,dy)
    const exit=target<0
    const {x,y}=exit?{x:a.px+dx*ENTRY,y:a.py}:xy(target)
    const span=Math.abs(a.py-y),ladder=span>1
    if(r?.kind==='boards')this.trigger(r)
    a.foyer=null
    if(dx)a.dir=dx
    a.move={fx:a.px,fy:a.py,tx:x,ty:y,target,dx,dy,exit,entry,ladder,start:Math.max(this.time,a.until),dur:dy?(ladder?span*this.tuning.climb:LAUNCH+FLIGHT):Math.abs(x-a.px)*this.tuning.walk}
    a.air=!!dy&&!this.stunned
    if(!this.stunned)this.beginMove(a.move)
    return true
  }
  beginMove(m){
    m.begun=true
    this.emit(m.dy?'jump':'step')
    // Takeoff is heard on the floor we leave. Search the landing room, even
    // across a ladder. A squeaky floor delays takeoff until control returns.
    // 在实际起跳时判断谁能听见。守卫跟到落点，悬空房间沿梯子追。
    if(m.dy)this.noise(this.at,m.ladder?'point':'row',1,m.target)
  }
  updateMove(){
    const a=this.agent,m=a.move
    const t=this.time-m.start
    if(t+EPS<0)return
    if(!m.begun)this.beginMove(m)
    const pct=clamp(t/m.dur,0,1)
    if(m.dy){
      a.air=true
      a.hop=m.ladder?0:Math.sin(Math.min(t/LAUNCH,1)*Math.PI)*.2
      a.py=mix(m.fy,m.ty,m.ladder?pct:clamp((t-LAUNCH)/FLIGHT,0,1))
    }else a.px=mix(m.fx,m.tx,pct)
    if(this.location)this.location.seen=true
    if(t+EPS<m.dur)return
    a.px=m.tx;a.py=m.ty;a.hop=0;a.air=false;a.move=null
    if(m.exit){this.state='won';this.emit('won');return}
    a.cell=m.target
    a.approach={dx:-m.dx,dy:-m.dy}
    this.arrive(!!m.dy,m.ladder)
  }
  noise(source,shape,reach=1,target=source.id){
    for(const d of this.dogs){
      // Hearing follows the dog, not its empty bed. Keep the latest audible
      // destination even while waking. Quiet movement never calls this method.
      const dx=Math.round(d.x)-source.x,dy=Math.round(d.y)-source.y
      if(!noiseHits(shape,dx,dy,reach))continue
      if(d.mode==='sleep'){
        d.mode='wake'
        d.start=this.time
      }else if(d.mode==='hunt'){
        if(d.goal===target&&!d.motion?.returning)continue
        d.redirect=true
      }
      d.goal=target
      d.local=d.home===target
    }
  }
  addDog(r,gray){
    const side=this.rand()<.5?-1:1
    const d={home:r.id,gray,x0:r.x,y0:r.y,side}
    this.dogs.push(d);this.settle(d)
  }
  settle(d){
    Object.assign(d,{x:d.x0+d.side*.31,y:d.y0,dir:-d.side,mode:'sleep',motion:null,path:[],trail:[],redirect:false,hop:0,air:false,goal:null,local:false})
  }
  // Try a single right-angle bend first. With floating rooms use a shortest
  // connected path if the selected bend crosses a missing room.
  route(d,from=d.home){
    const start=xy(from),goal=xy(d.goal)
    const vertical=start.x!==goal.x&&start.y!==goal.y&&this.rand()<.5
    const walk=first=>{
      let id=from,route=[id]
      for(let axis of [first,!first]){
        let step=axis?Math.sign(goal.y-start.y):Math.sign(goal.x-start.x)
        if(!step)continue
        while(axis?xy(id).y!==goal.y:xy(id).x!==goal.x){
          let n=nextRoom(this.rooms,id,axis?0:step,axis?step:0)
          if(n<0||axis&&(goal.y-xy(n).y)*step<0)return null
          route.push(n);id=n
        }
      }
      return route
    }
    const selected=walk(vertical)||walk(!vertical)
    if(selected)return selected
    const seen=new Set([from]),queue=[[from]]
    for(const path of queue){
      if(path.at(-1)===d.goal)return path
      for(const n of neighbors(this.rooms,path.at(-1)))if(!seen.has(n)){seen.add(n);queue.push([...path,n])}
    }
    return [from]
  }
  planDog(d){
    // A new sound may interrupt the trip home. Keep the unfinished return
    // waypoint so the dog can retrace this detour after its next search.
    if(d.motion?.returning&&(d.motion.tx!==d.x||d.motion.ty!==d.y))d.trail.push({x:d.motion.tx,y:d.motion.ty})
    d.redirect=false
    const from=idx(Math.round(d.x),Math.round(d.y))
    const route=this.route(d,from),goal=xy(d.goal)
    const points=[{x:d.x,y:d.y}]
    for(const id of route.slice(1)){
      const point=xy(id),prev=points.at(-1)
      if(point.y!==prev.y)point.x=prev.x
      points.push(point)
    }
    const side=Math.sign(points.at(-2)?.x-goal.x)||d.side
    const pace=[{x:goal.x-side*.34,y:goal.y},{x:goal.x+side*.34,y:goal.y},points.at(-1)]
    d.path=[...points.slice(1),...pace.map((p,i)=>({...p,sweep:i>0}))]
    this.nextLeg(d)
  }
  nextLeg(d){
    // Save actual turns, excluding the back-and-forth search inside a room.
    // 保存实际走过的转折点，避免改道后瞬移或穿过空格。
    while(d.path.length||d.trail.length){
      const returning=!d.path.length
      const p=returning?d.trail.pop():d.path.shift()
      const span=Math.abs(p.y-d.y),dx=p.x-d.x
      if(!span&&Math.abs(dx)<EPS)continue
      if(!returning&&!p.sweep){
        const earlier=d.trail.findIndex(q=>q.x===d.x&&q.y===d.y)
        if(earlier>=0)d.trail.length=earlier
        d.trail.push({x:d.x,y:d.y})
      }
      d.mode='hunt';d.air=!!span
      d.motion={fx:d.x,fy:d.y,tx:p.x,ty:p.y,start:this.time,dur:span?(span>1?span*this.tuning.dogClimb:this.tuning.dogWalk):Math.abs(dx)*this.tuning.dogWalk,ladder:span>1,returning}
      if(dx)d.dir=Math.sign(dx)
      return
    }
    this.settle(d)
  }
  updateDog(d){
    if(d.mode==='sleep')return
    d.trail??=[] // Active matches saved before the new hearing rules.
    if(d.mode==='wake'){
      if(this.time-d.start+EPS<this.tuning.wake)return
      if(d.local&&d.home===this.agent.cell&&(this.stunned||this.agent.bell))return
      this.planDog(d)
    }else if(d.redirect&&!d.air)this.planDog(d)
    const m=d.motion
    if(!m)return
    const t=this.time-m.start
    if(d.air){
      d.hop=m.ladder?0:Math.sin(Math.min(t,1)*Math.PI)*.17
      d.y=mix(m.fy,m.ty,clamp(m.ladder?t/m.dur:(t-1)/2,0,1))
    }else d.x=mix(m.fx,m.tx,clamp(t/m.dur,0,1))
    if(t+EPS>=m.dur){
      d.x=m.tx;d.y=m.ty;d.air=false;d.hop=0
      // Never turn in midair. Finish the current crossing, then change route.
      if(d.redirect)this.planDog(d)
      else this.nextLeg(d)
    }
  }
  collision(){
    const a=this.agent
    if(this.state!=='play'||a.air||a.bell||a.foyer!=null||this.ambushUntil)return
    for(const d of this.dogs){
      if(d.mode!=='hunt'||d.air||Math.abs(d.y-a.py)>EPS||Math.abs(d.x-a.px)>=.135)continue
      if(d.gray)this.dogs=this.dogs.filter(x=>x!==d)
      this.captures++
      this.catchAgent('dog');return
    }
  }
  damage(n,passive=false){
    const amt=Math.min(this.energy,n)
    this.energy-=amt
    if(!passive)this.emit('damage',{n:amt})
    if(this.energy===0){this.state='lost';this.reason='energy';this.emit('lost')}
  }
  trigger(r){
    const a=this.agent,k=r.kind,power=this.tuning[k+'Power'+r.level]
    const first=a.chain!==k||a.gap>=2
    if(first){a.chain=k;a.stage=0}
    a.gap=0
    a.stage=Math.min(5,a.stage+1)
    const total=k==='tv'||k==='boards'?0:damageAt(power,a.stage)
    this.emit('trap',{kind:k,room:r.id,approach:a.approach})
    if(SHAPES[k])this.noise(r,SHAPES[k],k==='boards'||k==='tv'?power:2)
    // A stack has one control effect. Additional hits cannot extend the timer.
    if(first){
      if(k==='bell')a.bell=this.tuning.bellTaps
      else if(!this.stunned)a.until=this.time+this.tuning.stun
      if(k==='tv')a.dizzy=true
    }
    if(k==='snap')r.spent=true
    if(k==='bugs'){a.bugDmg=total;a.bugAt=this.time+this.tuning.bugInterval}
    else if(total)this.damage(total)
  }
  arrive(vertical,ladder=false){
    const r=this.at,a=this.agent
    r.seen=true
    if(vertical)this.noise(r,ladder||r.kind==='birds'?'point':'row')
    if(this.pvp&&this.loot<this.tuning.lootCap){
      const n=Math.min(this.tuning.lootCap-this.loot,this.tuning.lootLow+Math.floor(this.rand()*(1+this.tuning.lootHigh-this.tuning.lootLow)))
      this.loot+=n;this.emit('coin',{n})
    }
    if(this.drop===r.id){a.bag=true;this.drop=null;this.emit('recover')}
    if(a.dizzy){a.dizzy=false;a.stumble=a.until=this.time+this.tuning.stun;this.emit('stumble')}
    if(isTrap(r.kind)&&!r.spent){
      if(r.kind!=='boards')this.trigger(r)
    }else a.gap++
  }
  openChest(){
    if(!this.chestReady)return false
    const r=this.at;r.spent=true
    if(r.kind==='fake'){
      this.ambushUntil=this.time+.72;this.emit('ambush');return true
    }
    this.agent.bag=true
    const accessible=reachable(this.rooms,r.id)
    const opened=this.doors.filter(d=>d.state==='open'&&accessible.has(idx(d.x,d.y)))
    // Keep a door for each spare agent plus the final escape.
    for(let i=0;i<2&&opened.length>this.lives;i++)opened.splice(Math.floor(this.rand()*opened.length),1)[0].state='sealed'
    const fakes=this.rooms.filter(v=>v?.kind==='fake'&&!v.spent)
    if(fakes.length){
      this.addDog(fakes[Math.floor(this.rand()*fakes.length)],true)
      for(let f of fakes)f.spent=true
    }
    if(!this.pvp)this.state='reveal'
    this.emit('treasure')
    return true
  }
  tap(){
    if(this.state!=='play'||!this.agent.bell)return false
    this.agent.bell--
    this.noise(this.at,'cross')
    this.emit('ring')
    this.damage(1)
    if(!this.agent.bell)this.collision()
    return true
  }
  catchAgent(reason){
    const a=this.agent
    this.life[a.id]=false
    this.reason=reason;this.chosen=null;this.ambushUntil=0
    if(a.bag){
      const r=this.location||this.at
      this.drop=r.id;r.seen=true;a.bag=false
      this.emit('drop',{room:r.id})
    }
    this.state=this.lives?'caught':'lost'
    this.caughtDelay=.9
    this.emit(this.state)
  }
  regroup(){
    if(this.state!=='caught')return
    this.agent=null
    for(let d of this.dogs)this.settle(d)
    this.state='pick'
  }
  step(dt){
    this.time+=dt
    const a=this.agent
    if(this.ambushUntil){
      if(this.time+EPS>=this.ambushUntil)this.catchAgent('fake')
      return
    }
    if(this.time+EPS>=this.nextTick){
      this.nextTick+=1/this.tuning.drain;this.damage(1,true)
      if(this.state!=='play')return
    }
    if(a.move)this.updateMove()
    if(this.state!=='play')return
    if(a.bugAt!=null){
      if(a.air||this.location?.kind!=='bugs'||this.location?.id!==a.cell)a.bugAt=null
      else if(this.time+EPS>=a.bugAt){a.bugAt+=this.tuning.bugInterval;this.damage(a.bugDmg)}
    }
    for(const d of this.dogs)this.updateDog(d)
    this.collision()
  }
  advance(seconds){
    const dt=1/60
    this.residue+=seconds
    const steps=Math.floor((this.residue+EPS)*60)
    this.residue-=steps*dt
    for(let i=0;i<steps;i++){
      if(this.state==='caught'){this.caughtDelay-=dt;if(this.caughtDelay<EPS)this.regroup();continue}
      if(this.state!=='play'||this.agent.foyer!=null)break
      this.step(dt)
      if(this.state==='won')return i+1
    }
    return null
  }
  action(op,n){
    if(op==='choose')return this.select(n)
    if(op==='enter')return this.enter(n)
    if(op==='move'&&Array.isArray(n)&&n.length===2)return this.go(n[0],n[1])
    if(op==='tap')return this.tap()
    if(op==='chest')return this.openChest()
    if(!this.pvp&&op==='resume'&&this.state==='reveal'){this.state='play';return true}
    return false
  }
}
