import test from 'node:test'
import assert from 'node:assert/strict'
import {Board} from '../client/view.mjs'
import {artScene} from '../client/architecture.mjs'
import {Heist} from '../client/engine.mjs'
import {blank, newPlayer, ORDER} from '../client/rules.mjs'

// No browser required. Check the board's interactions independently of pixels.
// 用简化画布测试可点击区域以及首页城堡的更新。
const noop=()=>{}
function canvas(w=390,h=502){
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{
    get:(target,k)=>target[k]??noop
  })
  return {clientWidth:w,clientHeight:h,getContext:()=>ctx}
}
globalThis.Path2D=class {}
globalThis.window={devicePixelRatio:1}
globalThis.document={createElement:()=>canvas()}
const art=()=>({dogs:Array(4).fill({width:300,height:185}),used:{}})
const layout=()=>Array.from({length:30},(_,i)=>i<15?null:blank())

test('home keeps its canvas between frames and redraws after a layout edit or rotation',()=>{
  const A=art(),mobile=canvas(),{map}=newPlayer()
  artScene(mobile,A,0,map)
  const old=A.house
  assert.ok(old)
  artScene(mobile,A,1,map)
  assert.equal(A.house,old)
  map[2]=blank()
  artScene(mobile,A,2,map)
  assert.notEqual(A.house,old)
  const taller=A.house
  artScene(canvas(844,220),A,3,map)
  assert.notEqual(A.house,taller)
})

test('isolated room exposes only legal door targets and a stable chest hit area',()=>{
  const map=layout()
  map[16].kind='real'
  const g=new Heist(map),b=new Board(canvas(),art())
  const frame=t=>{b.draw(g,t,{isolated:true});return b.targets.map(o=>o.kind+o.id).sort()}
  g.select(0);g.enter(0)
  assert.deepEqual(frame(1),['move3'])
  g.go(1,0)
  assert.deepEqual(frame(1.1),[])
  g.advance(2)
  assert.deepEqual(frame(3),['move2','move3'])
  g.go(1,0);g.advance(2.6)
  assert.deepEqual(frame(5.6),['chest0','move0','move2','move3'])
  const hit=b.targets.find(o=>o.kind==='chest')
  frame(6.5)
  assert.deepEqual(b.targets.find(o=>o.kind==='chest'),hit)
  g.openChest()
  assert.ok(!frame(7).includes('chest0'))
})

test('each trap renders in the active room without creating neighboring room controls',()=>{
  for(const kind of ORDER){
    const map=layout()
    Object.assign(map[15],{kind,n:1,guard:true})
    const g=new Heist(map),b=new Board(canvas(844,270),art())
    g.select(1);g.enter(0);g.go(1,0);g.advance(2)
    b.draw(g,2,{isolated:true})
    assert.ok(b.targets.every(o=>o.kind==='move'&&[2,3].includes(o.id)),kind)
  }
})

test('both ladder directions animate in the isolated room without leaving a stale door hitbox',()=>{
  const map=layout();map[0]=blank()
  const g=new Heist(map),b=new Board(canvas(),art())
  g.select(0);g.enter(0);g.go(1,0);g.advance(2)
  for(const dy of [-1,1]){
    assert.ok(g.go(0,dy))
    g.advance(.6)
    const pose=g.agent.py
    b.draw(g,g.time,{isolated:true});assert.deepEqual(b.targets,[])
    g.advance(2.5)
    assert.ok(g.agent.move.ladder)
    assert.ok((g.agent.py-pose)*dy>0)
    b.draw(g,g.time,{isolated:true});assert.deepEqual(b.targets,[])
    g.advance(3)
    b.draw(g,g.time,{isolated:true})
    assert.ok(b.targets.some(o=>o.kind==='move'&&o.id===(dy===-1?2:1)))
  }
})
test('the six coin forms and their transitions produce finite projected coordinates',async()=>{
  const {forms,goldShape}=await import('../client/coin.mjs')
  assert.equal(new Set(forms).size,6)
  const points=new Set()
  for(let i=0;i<forms.length*2;i++){
    const path=[]
    const ctx=canvas().getContext()
    ctx.lineTo=(x,y)=>{assert.ok(Number.isFinite(x)&&Number.isFinite(y));path.push(x.toFixed(1),y.toFixed(1))}
    goldShape(ctx,50,50,100,i*3.35/2+.5)
    assert.ok(path.length>50)
    points.add(path.join(','))
  }
  assert.equal(points.size,12)
})
