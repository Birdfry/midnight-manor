import {idx,xy,clamp,nextRoom,iconId,isChest,isTrap,blank} from './rules.mjs'
import {paint,box,oval,line,star,label,stamp,agent,dog,INK,cream,gold,mint,colors} from './art.mjs'
import {canvas2d,door,backdrop,tesser} from './architecture.mjs'
const mix=(a,b,q)=>a+(b-a)*q
const chest=r=>isChest(r.kind)||r.kind==='chest'
const rim='#697b96'
function glow(c,x,y,u,t){
  oval(c,x,y,u*(.64+.08*Math.sin(t*5)),u*.64,'#ffdf48b0',null)
  oval(c,x,y,u*.51,u*.51,'#fff493cd',null)
  stamp(c,3,x,y,u)
  for(let j of [-1,1])star(c,x+j*u*.48,y-u*(.32+.08*Math.sin(t*4+j)),u*.13,cream)
}
function ladder(c,x,y,ey,w){
  for(let side of [-1,1])line(c,x+side*w*.5,y,x+side*w*.5,ey,rim,w*.17)
  for(let h=y+w*.28;h<ey;h+=w*.55)line(c,x-w*.38,h,x+w*.38,h,'#f0b468',w*.17)
}
function crystal(c,x,y,w,h,edit){
  const f=edit?'#eaf2fb':'#f8fbff',r=Math.min(w,h)*.12
  box(c,x-w/2,y-h/2+5,w,h,r,'#b2c2d7',rim,2)
  box(c,x-w/2,y-h/2,w,h,r,f,rim,2)
}
export function buildGame(map){
  return {rows:6,rooms:map.map((r,i)=>r&&({...r,id:i,...xy(i),seen:true,decor:(i+Math.floor(i/5))%28})),doors:Array.from({length:6},(_,id)=>({id,y:3+Math.floor(id/2),side:id%2?1:-1,x:id%2?4:0,state:'open'})),dogs:[],agent:null,events:[],state:'edit'}
}
export class Board{
  constructor(el,A){
    this.el=el;this.A=A
    this.zoom=0;this.now=0;this.fx=[];this.last=0;this.targets=[]
  }
  draw(g,t,opts={}){
    const {edit,owner,zoom,onEvent,mini}=opts
    const ctx=canvas2d(this.el)
    if(!ctx)return
    let {w,h,c}=ctx
    this.targets=[]
    const a=g.agent
    const step=clamp(t-this.now,0,.06)
    this.now=t
    for(let e of g.events){
      if(e.id<=this.last)continue
      this.last=e.id
      if(g.time-e.time<1.6){
        this.fx.push({...e,start:t})
        if(onEvent)onEvent(e)
      }
    }
    this.fx=this.fx.filter(f=>t-f.start<1.45)
    if(opts.isolated)return this.chamber(g,c,w,h,t)
    const first=edit?0:Math.max(0,Math.floor(g.rooms.findIndex(Boolean)/5))
    let rows=g.rows-first
    let rw=Math.min((w-8)/6.34,(h-20)/(rows*.795+.29)),rh=.795*rw
    if(h>w*.8)rh=Math.min(rw*1.14,(h-17)/(rows+.36))
    if(mini){rw=(w-5)/6.44;rh=Math.min((h-5)/(rows+.24),rw*.98)}
    const active=!edit&&a&&['play','caught'].includes(g.state)
    this.zoom=clamp(this.zoom+step*(zoom&&active?4:-5),0,1)
    const z=this.zoom*this.zoom*(3-2*this.zoom)
    const sx=mix(rw,Math.min(w*.76,h*1.4),z)
    const sy=mix(rh,Math.min(h*.81,w*.86),z)
    const centre=(g.rows-1+first)*.5,camX=a?clamp(a.px,-.43,4.43):2
    const X=x=>w/2+(x-mix(2,camX,z))*sx,Y=y=>h/2+(y-mix(centre,a?.py??centre,z))*sy+sy*.09
    const bw=sx*.954,bh=sy*.942,u=Math.min(bw,bh)
    this.camera={X,Y,roomW:bw,roomH:bh,unit:u}
    this.chestRect=null
    if(!mini&&z<1){
      c.save();c.globalAlpha=1-z
      const base=Y(g.rows-1)+sy*.47
      box(c,X(-.6),base,sx*5.2,sy*.13,sy*.05,'#c3d1e7',rim,sy*.034)
      box(c,X(-.66),base-4,sx*5.32,sy*.085,sy*.05,'#ffe2a9',rim,sy*.025)
      if(!edit)for(let x=0;x<5;x++){
        const r=g.rooms.find(o=>o&&o.x===x)
        const l=X(x)-.51*sx,b=Y(r.y)-sy*.475
        c.beginPath();c.moveTo(l,b);c.lineTo(l+sx*.15,b-sy*.21);c.lineTo(l+sx*.9,b-sy*.21);c.lineTo(l+sx*1.02,b);c.closePath();paint(c,x%2?'#d5e3f4':'#b7c9e5',rim,2)
        line(c,l,b,l+sx*1.02,b,'#fff2cb',sy*.068)
      }
      c.restore()
    }
    for(let r of g.rooms)if(r){
      const n=nextRoom(g.rooms,r.id,0,1)
      if(n>r.id+5)ladder(c,X(r.x),Y(r.y)+bh*.36,Y(xy(n).y)-bh*.39,u*.23)
    }
    for(let i=0;i<g.rooms.length;i++){
      const r=g.rooms[i],p=xy(i),x=X(p.x),y=Y(p.y)
      if(x+bw*.6<0||x-bw*.6>w||y+bh*.6<0||y-bh*.6>h)continue
      if(edit)this.targets.push({x,y,w:sx,h:sy,id:i,kind:'tile'})
      if(!r){
        if(edit){
          c.save();c.setLineDash([6,4])
          box(c,x-bw/2,y-bh/2,bw,bh,u*.1,'#fffdf873','#99aec4',1.7)
          c.restore()
          label(c,'+',x,y,u*.34,'#61748e',cream,.09)
        }
        continue
      }
      if(!mini)crystal(c,x,y,bw,bh,edit)
      c.save();c.beginPath();c.roundRect(x-bw*.48,y-bh*.48,bw*.96,bh*.96,u*.09);c.clip()
      if(!r.seen&&!owner){
        box(c,x-bw/2,y-bh/2,bw,bh,0,'#cad4e2',null)
        if(!mini){
          box(c,x-bw*.41,y-bh*.4,bw*.82,bh*.8,u*.08,'#e1e9f4','#f8fbff',Math.max(1,u*.018))
          label(c,'?',x,y,u*.43,'#8595ac',null)
        }
      }else if(!mini)backdrop(c,x,y,bw,bh,r.decor)
      else box(c,x-bw/2,y-bh/2,bw,bh,0,g.drop===i?'#ffde62':'#ffffff',null)
      c.restore()
      if(!r.seen&&!owner)continue
      const small=mini||edit||owner||z<.3
      if(small){
        const occupied=!!r.guard&&(edit||g.dogs.some(d=>Math.round(d.x)===r.x&&Math.round(d.y)===r.y))
        if(r.kind!=='clear'){
          const n=iconId(r.kind),size=u*(occupied?.59:mini?.8:.7)
          let xx=x+(occupied?.16*u:0),yy=y-(occupied?.125*u:.06*u)
          if(r.spent)this.faded(c,n,xx,yy,size)
          else if(r.kind==='paddle'&&!mini){
            const fx=this.fx.findLast(f=>f.type==='trap'&&f.room===i)
            const hit=fx?Math.sin(Math.PI*clamp((t-fx.start)/.56,0,1)):0
            const {dx=0,dy=0}=fx?.approach||{}
            stamp(c,n,xx+dx*u*.21*hit,yy+dy*u*.21*hit,size,(dx||dy)*hit*1.1)
          }else stamp(c,n,xx,yy,size)
          if((owner||edit)&&r.kind==='fake')label(c,'?',xx+size*.33,yy-size*.22,size*.46,'#fff9dc',INK,.23)
          if(g.chestReady&&!owner&&a.cell===r.id)this.chestRect={x,y,r:Math.max(19,u*.48)}
        }
        if(edit&&r.guard)dog(c,this.A,x-(r.kind==='clear'?0:.21*u),y+.333*u,u*(r.kind==='clear'?.84:.55),1,true,false)
        if(g.drop===i)glow(c,x+u*.14,y+u*.12,u*.61,t)
      }else this.contents(c,g,r,x,y,bw,bh,u,z)
    }
    for(let d of g.doors){
      let x=X(d.x+d.side*.792),y=Y(d.y)
      const dw=Math.min(sx*.49,sy*.71),dh=Math.min(sx*.68,sy*.9)
      if(z>.8&&Math.abs(camX-d.x)<.1)x=X(d.x)+d.side*Math.min(sx*.74,(w+sx)*.25)
      if(!mini)box(c,x-sx*.255,y-sy*.47,sx*.51,sy*.95,u*.08,'#fff5da',rim,Math.max(1.5,u*.02))
      if(!mini&&a?.foyer!==d.id)door(c,x,y+dh*.5,dw,dh,d.side,d.state,t,false,!!a?.bag)
      else if(mini)box(c,x-2,y-sy*.35,4,sy*.7,2,d.state==='open'?a?.bag?mint:gold:rim,null)
      if(!mini&&!owner&&!edit&&d.state==='open'&&g.state==='pick')
        this.targets.push({x,y,w:Math.max(26,sx*.58),h:sy,id:d.id,kind:'door'})
      if(!mini&&a?.foyer===d.id&&z>.7)label(c,String(g.rows-d.y),x,y-u*.24,u*.18,INK,null)
    }
    for(let d of g.dogs){
      const r=g.rooms[idx(Math.round(d.x),Math.round(d.y))]
      if(!owner&&!r?.seen)continue
      if(z<.3||mini||owner){
        const dx=clamp(d.x-Math.round(d.x),-.24,.24)
        dog(c,this.A,X(Math.round(d.x)+dx),Y(d.y)+u*.405,u*(mini?.7:.55),d.dir,d.mode!=='hunt',d.gray)
      }else this.guard(c,d,X(d.x),Y(d.y)+bh*.395,u,z)
    }
    if(active){
      const x=X(a.px),y=Y(a.py)+bh*.42
      if(mini)oval(c,x+u*.25,y-u*.14,u*.19,u*.19,colors[a.id],INK,1.25)
      else{
        if(z<.3){
          const w=Math.min(sx*.95,sx*(a.foyer!=null?.65:.98))
          box(c,x-w/2,Y(a.py)-bh*.51,w,bh*1.02,u*.12,'#ffffff1a',owner?'#e87571':'#577da6',Math.max(u*.055,2))
        }
        this.player(c,g,x,y,u,z)
        if(z<.3&&g.ambushUntil){
          const t=clamp(1-(g.ambushUntil-g.time)/.72,0,1)
          dog(c,this.A,x+u*.26*(1-t),y-u*.38*Math.sin(t*Math.PI),u*(.33+t*.4),-1,false,true)
        }
      }
    }
    this.overlays(g,c,w,h,t,u,z,mini,owner)
  }
  // One isolated cross-section. No camera scroll or zoom-out can reveal a
  // second room. Ladders are drawn only while the agent is between floors.
  chamber(g,c,w,h,t){
    const a=g.agent
    this.chestRect=null
    if(!a)return
    const m=a.move,here=g.location
    const foyer=a.foyer!=null||m?.entry&&!here?.seen
    const climbing=m?.ladder&&g.time>=m.start
    const r=here?.seen?here:g.at
    const tall=g.rows-Math.floor(g.rooms.findIndex(Boolean)/5)>4
    const inset=w<h*1.94?Math.min(h*.25,tall?118:79):0
    const H=Math.min((h-inset)*.86,w*.79),W=Math.min(H*1.45,w*.9)*(foyer?.62:1)
    const x=w/2,y=(h+inset)*.5,depth=H*.048
    const X=n=>x+W*.8*(n-(r?.x??a.px)),Y=n=>y+H*.78*(n-(r?.y??a.py))
    this.camera={X,Y,roomW:W,roomH:H,unit:H}
    // Offset frames form a projected cube around the room.
    const shell=delta=>box(c,x-W*.5+delta,y-H*.5-delta,W,H,H*.054,'#edf3fc','#92a6be',Math.max(1.5,H*.006))
    shell(depth)
    for(const s of [-1,1])for(const d of [-1,1]){
      const px=x+s*(W*.5-H*.017),py=y+d*(H*.5-H*.017)
      line(c,px,py,px+depth,py-depth,'#849bb7',H*.006)
    }
    shell(0)
    c.save()
    c.beginPath();c.roundRect(x-W*.491,y-H*.489,W*.982,H*.978,H*.044);c.clip()
    backdrop(c,x,y,W,H,r?.decor??0,foyer)
    const passage=(dx,dy,px,py,width,height)=>{
      if(g.can(dx,dy))this.targets.push({kind:'move',id:dx?(dx===1?3:0):(dy===1?2:1),x:px,y:py,w:Math.max(38,width),h:Math.max(36,height)})
    }
    let px=X(a.px),py=Y(a.py)+H*.404
    if(foyer){
      const d=a.dir
      door(c,x+W*.296*d,y+H*.34,H*.219,H*.34,-d,'open',t,false,false)
      passage(d,0,x+W*.296*d,y+H*.18,H*.24,H*.37)
      px=x-W*.16*d
      if(m)px+=d*W*clamp(Math.abs(a.px-m.fx)*1.8,0,.57)
      label(c,(g.rows-a.py)+'F',x,y-H*.235,H*.118,INK,null)
    }else if(climbing){
      // Translate the ladder by the actual distance climbed, including descents.
      const offset=a.py-m.fy,tread=H*.11
      box(c,x-H*.21,y-H*.5,H*.42,H,0,'#dfebf9',null)
      for(let side of [-1,1]){
        const gx=x+side*H*.115
        line(c,gx,y-H*.55,gx,y+H*.55,rim,H*.038)
        line(c,gx,y-H*.55,gx,y+H*.55,'#e0ebfb',H*.019)
      }
      for(let j=-6;j<=6;j++){
        const ry=y+(j-offset*6%1)*tread
        line(c,x-H*.117,ry,x+H*.117,ry,rim,H*.037)
        line(c,x-H*.117,ry,x+H*.117,ry,'#ffdc94',H*.021)
      }
      px=x;py=y+H*(.17+.15*m.dy*(Math.abs(offset/(m.ty-m.fy))-.5))
      label(c,(g.rows-m.fy)+'F',x-W*.305,y-H*.14,H*.072,rim,null)
      label(c,m.dy<0?'↑':'↓',x-W*.305,y,H*.095,rim,null)
      label(c,(g.rows-m.ty)+'F',x-W*.305,y+H*.14,H*.072,rim,null)
    }else if(r){
      for(const side of [-1,1]){
        const d=g.doors.find(d=>d.side===side&&d.y===r.y&&d.x===r.x)
        const link=nextRoom(g.rooms,r.id,side,0)
        if(d||link>=0){
          const gx=x+W*.411*side
          passage(side,0,gx,y+H*.21,H*.218,H*.35)
          if(d)door(c,gx,y+H*.354,H*.185,H*.29,side,d.state,t,false,!!a.bag)
          else{
            c.beginPath();c.roundRect(gx-H*.079,y+H*.056,H*.158,H*.305,[H*.079,H*.079,0,0])
            paint(c,'#aebfd7',rim,H*.009)
            for(let s of [-1,1])line(c,gx-H*.022*side,y+H*(.214+.04*s),gx+H*.02*side,y+H*.214,'white',H*.017)
          }
        }
        const dest=nextRoom(g.rooms,r.id,0,side)
        if(dest>=0){
          const gy=y+side*H*.438
          passage(0,side,x,gy,H*.23,H*.12)
          if(Math.abs(dest-r.id)>5){
            ladder(c,x+W*.24,gy-H*.086,gy+H*.086,H*.105)
            passage(0,side,x+W*.24,gy,H*.14,H*.15)
          }
          for(let sign of [-1,1])line(c,x+sign*H*.046,gy-side*H*.008,x,gy+side*H*.021,rim,H*.014)
        }
      }
      if(r.seen)this.contents(c,g,r,x,y,W,H,H,1)
      for(const d of g.dogs)if(Math.round(d.x)===r.x&&Math.round(d.y)===r.y)
        this.guard(c,d,X(d.x),Y(d.y)+H*.395,H,1)
    }
    if(g.state!=='lost')this.player(c,g,px,py,H,1)
    c.restore()
    this.overlays(g,c,w,h,t,H,1,false,false)
  }
  overlays(g,c,w,h,t,u,z,mini,owner){
    const {X,Y}=this.camera
    if(this.chestRect&&!mini&&!owner){
      const {x,y,r}=this.chestRect
      this.targets.push({x,y,w:r*2,h:r*2,kind:'chest',id:0})
      star(c,x+r*.6,y-r*.65,Math.max(6,r*.21+3*Math.sin(t*5)),cream)
    }
    if(!mini)for(let f of this.fx){
      this.effect(c,f,u,z)
      if(f.type==='coin'){
        const v=clamp((t-f.start)/1.32,0,1),x=mix(X(f.x),w*.89,v*v),y=mix(Y(f.y),10,v)-Math.sin(v*Math.PI)*h*.18
        c.save();c.globalAlpha=1-v**4
        tesser(c,x,y,clamp(u*.48,23,52),t,true)
        label(c,'+'+f.n,x+22,y,clamp(u*.25,16,30),'#ffdb7e',INK,.17)
        c.restore()
      }
    }
  }
  faded(c,n,x,y,size){
    c.save();c.globalAlpha*=.64
    c.drawImage(this.A.used[n],x-size/2,y-size/2,size,size)
    c.restore()
  }
  contents(c,g,r,x,y,w,h,u,z){
    const t=this.now,a=g.agent
    const topY=y-h*.137
    const size=u*mix(.65,.46,z)
    let focus=g.agent?.cell===r.id,free=focus&&!a?.move
    let fx=this.fx.findLast(f=>f.type==='trap'&&f.room===r.id)
    let elapsed=fx?t-fx.start:2
    let bounce=Math.sin(clamp(elapsed/.56,0,1)*Math.PI)
    if(chest(r)){
      const py=topY+Math.sin(t*2.3)*u*.012
      if(r.spent)this.faded(c,2,x,py,size*1.12)
      else stamp(c,2,x,py,size*1.12)
      if(!r.spent){
        for(let j of [-1,1])star(c,x+size*.53*j,py-size*.28,size*(.076+.045*Math.sin(t*3+j)),cream)
        if(g.chestReady&&focus&&z>.9)this.chestRect={x,y:topY,r:Math.max(26,size*.59)}
      }
    }
    const n=iconId(r.kind)-4
    if(isTrap(r.kind)){
      if(r.spent&&elapsed>.55)this.faded(c,4+n,x,topY,size)
      else switch(r.kind){
        case 'bell':{
          let trapped=focus&&a.bell>0
          if(!trapped){
            line(c,x,y-h*.5,x,topY-size*.34,INK,.018*u)
            stamp(c,6,x,topY,size*1.08,.046*Math.sin(t*2))
          }
          break
        }
        case 'paddle':{
          const dir=fx?.approach||{dx:0,dy:0}
          const side=dir.dx||1,slap=bounce*u*.135
          const vertical=dir.dy!==0
          const contact=clamp(elapsed/.56,0,1)
          const arc=vertical?Math.sin(contact*Math.PI)*(1.4+dir.dy*(contact-.5)*2.7):bounce*1.35
          const dx=x+slap*dir.dx,dy=topY+u*.17*arc
          line(c,x,y-h*.5,x,topY-u*.22,INK,u*.065)
          line(c,x,topY-u*.22,dx,dy,INK,u*.071);line(c,x,topY-u*.22,dx,dy,'#adb5cf',u*.036)
          oval(c,x,topY-u*.22,u*.05,u*.05,'#a6b7d4',INK,.015*u)
          stamp(c,7,dx,dy,size*1.05,Math.PI+side*(.65+bounce*.87))
          break
        }
        case 'bugs':
          for(let j=-1;j<=1;j++){
            stamp(c,9,x+size*(j*.38+.064*Math.sin(t*5+j)),topY+size*(.11*Math.sin(t*6+j*4)+Math.abs(j)*.12),size*(j?.47:.66),.13*Math.cos(j*4+t*5))
          }
          break
        case 'birds':
          for(let j=0;j<4;j++){
            let k=j%2?1:-1
            stamp(c,12,x+size*(k*(.26+bounce*.29)),topY+size*((j>1?.22:-.21)+.04*Math.sin(t*4+j)-bounce*.15),size*.56,0,-k)
          }
          break
        default:
          stamp(c,4+n,x,topY-u*.05*bounce,size*(n===1||n===4?1.2:1.04),bounce*.25)
      }
    }
    if(g.drop===r.id)glow(c,x,y+u*.185,u*.36,t)
    if(free&&g.ambushUntil){
      const progress=clamp(1-(g.ambushUntil-g.time)/.72,0,1)
      const q=Math.sin(progress*Math.PI)
      dog(c,this.A,x+u*q*.19,topY+u*(.03+.51*progress-.22*q),u*(.21+.23*progress),-1,false,true)
    }
  }
  player(c,g,x,y,u,z){
    const a=g.agent,t=this.now
    const run=a.move&&!a.air&&a.move.start<=g.time
    let h=u*mix(.78,.352,z)
    const climbing=!!(a.move?.ladder&&a.move.start<=g.time)
    let k=climbing?(a.py-a.move.fy)*Math.PI*6:run?t*11:0
    if(climbing)x+=Math.sin(k)*h*.034
    const impact=this.fx.findLast(f=>f.type==='trap'&&f.kind==='paddle')
    const push=impact?Math.sin(Math.PI*clamp((t-impact.start)/.51,0,1)):0
    const side=impact?.approach?.dx||0
    x+=push*side*u*.14
    y+=push*(impact?.approach?.dy||0)*u*.058
    if(!climbing)oval(c,x,y,h*.387,h*.06,'#1d203b35',null)
    y-=a.hop*this.camera.roomH+Math.abs(Math.sin(k))*h*.033
    if(a.bag)stamp(c,3,x-h*.43*a.dir,y-h*.29,h*.5)
    let tilt=.048*Math.sin(k)+push*side*.31+(a.stumble>g.time?.19*Math.sin(t*12):0)
    agent(c,a.id,x,y,h,a.dir,k,tilt,t%3.6<.105,climbing)
    if(a.bell){
      line(c,x,y-this.camera.roomH*.91,x,y-h,INK,u*.014)
      c.save();c.globalAlpha=.82;stamp(c,6,x,y-h*.48,h*(z>.5?1.6:1.12),.052*Math.sin(t*18));c.restore()
    }
    if((a.dizzy||g.stunned)&&!a.bell){
      for(let k=0;k<3;k++)star(c,x+u*.15*Math.cos(t*4+k*2.1),y-h-u*(.038+.037*Math.sin(t*4+k*2.1)),u*.037,a.dizzy?'#917bd3':'#fff05d')
    }
  }
  guard(c,d,x,y,u,z){
    const nap=['sleep','wake'].includes(d.mode),w=u*mix(.41,.33,z)
    let p=this.now*9
    oval(c,x,y,w*.44,w*.064,'#1d203b2b',null)
    dog(c,this.A,x,y-d.hop*u-(nap?0:Math.abs(Math.sin(p))*u*.02),w,d.dir,nap,d.gray)
    if(nap)label(c,'Z',x+d.dir*u*.115,y-u*(.23+.02*Math.sin(this.now*2)),.075*u)
  }
  effect(c,f,u,z){
    const {X,Y,roomH}=this.camera,k=this.now-f.start
    if(f.type==='damage'&&k<1){
      c.save();c.globalAlpha=Math.min(1,(1-k)*3)
      label(c,'−'+f.n,X(f.x)+u*(.16+(f.id%3)*.037),Y(f.y)+roomH*.12-k*u*.4,clamp(.093*u,15,56),'#ff464a','#fff4dc')
      c.restore()
    }
    if(['treasure','recover'].includes(f.type)&&k<1)for(let i=0;i<15;i++){
      const p=i*2.4
      star(c,X(f.x)+u*(.2+k)*Math.cos(p),Y(f.y)+u*(.2+k)*Math.sin(p),(1-k)*u*.057,gold)
    }
  }
}
