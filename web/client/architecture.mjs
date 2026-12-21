import {goldShape} from './coin.mjs'
import {iconId,nextRoom} from './rules.mjs'
import {box,oval,line,path,paint,star,agent,dog,stamp,tau,INK,gold,cream,label} from './art.mjs'

const edge='#62728b', slate='#41536e', white='#fcfdff'
function poly(c,points,f,s=null,l=2){
  c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.closePath();paint(c,f,s,l)
}
function grad(c,y,h,...colors){
  let g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f));return g
}
export function canvas2d(el){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return null
  const k=Math.min(2,window.devicePixelRatio||1,3000/w)
  if(el.width!==Math.round(w*k)||el.height!==Math.round(h*k)){el.width=Math.round(w*k);el.height=Math.round(h*k)}
  const c=el.getContext('2d')
  c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h)
  return {c,w,h}
}
// A hypercube has 16 vertices. Changing one coordinate traces one of its 32 edges.
// 四维顶点按单个坐标的差异连接，在 XW 平面旋转后投影到画布。
export function tesser(c,x,y,size,time=0,coin=false){
  if(coin)return goldShape(c,x,y,size,time)
  c.save();c.translate(x,y);c.scale(size/100,size/100)
  const a=Math.sin(time*.6)*.11,cs=Math.cos(a),sn=Math.sin(a)
  const pts=Array.from({length:16},(_,i)=>{
    let X=i&1?1:-1,Y=i&2?1:-1,Z=i&4?1:-1,W=i&8?1:-1
    const k=48/(2.62-W*cs-X*sn)
    return [(X*cs-W*sn+Z*.45)*k,(Y-Z*.42)*k]
  })
  const colors=['#ffffff','#d7e9ff','#d9dff1']
  for(const [f,col] of [[[0,1,5,4],0],[[0,1,3,2],1],[[1,5,7,3],2]])
    poly(c,f.map(n=>pts[n+8]),colors[col]+'75')
  for(const [f,col] of [[[0,1,5,4],0],[[0,1,3,2],1],[[1,5,7,3],2]])
    poly(c,f.map(n=>pts[n]),colors[col])
  for(let i=0;i<16;i++)for(let step of [1,2,4,8])if(!(i&step)){
    const color=(step===8?'#98acca':'#7589a8')
    line(c,...pts[i],...pts[i+step],color,1.55)
  }
  for(let j of [8,9,10,11,13,14,15,12])oval(c,...pts[j],1.75,1.75,'#6584ac',null)
  c.restore()
}

export function sky(el){
  const ctx=canvas2d(el);if(!ctx)return
  const {c,w,h}=ctx,S=Math.min(w,h)
  c.fillStyle=grad(c,0,h,'#f5f8fe','#ffffff','#ecf1f8')
  c.fillRect(0,0,w,h)
  // Floating square lattice and fractured horizon / 浅灰悬空网格
  c.save();c.translate(w*.5,h*.52)
  let k=Math.max(36,S*.085)
  for(let i=-25;i<26;i++){
    for(let side of [-1,1])line(c,-w,k*i+w*side*.42,w,k*i-w*side*.42,'#a6b4ce26',1)
  }
  c.restore()
  const fog=c.createRadialGradient(.5*w,.48*h,S*.16,.5*w,.48*h,S*.69)
  fog.addColorStop(0,'#fffffffa');fog.addColorStop(1,'#ffffff00')
  c.fillStyle=fog;c.fillRect(0,0,w,h)
  for(const [x,y,u,r] of [[.084,.34,.133,-.21],[.9,.61,.164,.18],[.805,.19,.07,.18],[.145,.735,.072,.12],[.026,.88,.046,-.3],[.965,.3,.052,-.2]]){
    c.save();c.globalAlpha=.44;c.translate(w*x,h*y);c.rotate(r);tesser(c,0,0,u*S);c.restore()
  }
  for(let i=1;i<35;i++){
    const x=w*((i*31.7)%99)/99,y=h*((i*53.6)%101)/101
    if(i%4===0)star(c,x,y,5+i%7,i%3?'#b3c8e5':'#ecd4a6')
    else oval(c,x,y,2.2,2.2,'#c4d3e6',null)
  }
}
const tileColors=[['#f0f1ff','#d5dbf3'],['#ecf9f6','#c8e6e3'],['#fff5eb','#f3dac8'],['#eaf4ff','#c9def4']]
function furnishings(c,x,y,w,h,decor){
  const U=Math.min(w,h)
  if(U<36)return
  const color='#8095b2',light='#fffdfa',pale='#c4d6ed'
  // Details sit along the two side walls, away from doors and center traps.
  for(const dir of [-1,1]){
    if(U<102&&dir===1)continue
    const variant=(decor+(dir===1?3:0))%7
    const f=U*(U<115?.002:.0025)
    c.save();c.translate(x+w*.294*dir,y-h*(dir===1?.199:.184));c.scale(f,f)
    c.globalAlpha*=U<115?.78:.92
    const plank=()=>box(c,-38,23,76,8,3,light,color,3)
    if(variant===0){
      // A framed mountain print.
      box(c,-36,-29,72,57,5,light,color,3)
      box(c,-29,-22,58,43,2,'#ddebfc',null)
      oval(c,13,-9,7,7,'#facb72',null)
      poly(c,[[-28,13],[-11,-10],[2,7],[10,0],[29,19],[-28,19]],'#98c9c0')
      poly(c,[[-19,1],[-11,-10],[-5,-2],[-13,-4]],light)
    }else if(variant===1){
      plank()
      for(let j=0;j<4;j++){
        c.save();c.translate(-27+15*j,23)
        if(j===3)c.rotate(.28)
        const H=[45,34,42,39][j]
        box(c,-4,-H,11,H,2,['#9cc9db','#ffb6a7','#c5bce8','#ffe1a0'][j],color,2.5)
        line(c,-1,-H+9,4,-H+9,light,3);c.restore()
      }
    }else if(variant===2){
      plank()
      for(let j=-1;j<=1;j++){
        line(c,0,1,j*17,-17,color,3)
        oval(c,j*16,-20+9*Math.abs(j),8,16,j?'#99cfbc':'#74b29e',color,2,j*.85)
      }
      poly(c,[[-17,-1],[17,-1],[12,22],[-12,22]],'#ffc1a4',color,2.5)
      box(c,-19,-3,38,7,3,'#ffdcbd',color,2)
    }else if(variant===3){
      oval(c,0,0,28,28,'#ffdea1',color,3)
      oval(c,0,0,22,22,light,color,2)
      line(c,0,0,0,-13,color,4);line(c,0,0,10,6,color,4)
    }else if(variant===4){
      box(c,-23,-34,46,68,21,'#fbfdff',color,3)
      box(c,-17,-28,34,54,16,'#cfe5fb',null)
      line(c,0,-31,0,29,color,2);line(c,-19,0,19,0,color,2)
      box(c,-28,28,56,6,2,light,color,2)
    }else if(variant===5){
      line(c,0,-34,0,-21,color,2.5)
      line(c,-29,-21,29,-21,color,3)
      for(let j=-1;j<=1;j++){
        line(c,22*j,-20,22*j,j?1:17,color,2)
        star(c,22*j,j?5:22,13,j?'#ffce7a':'#98badf')
      }
    }else{
      tesser(c,0,0,66,.4)
      star(c,30,-28,10,'#e8b467')
    }
    c.restore()
  }
}
export function backdrop(c,x,y,w,h,decor,entry=false){
  const [wall,floor]=entry?['#fffbef','#f5e2b3']:tileColors[decor%4]
  const X=x-w*.5,Y=y-h*.5,U=Math.min(w,h)
  box(c,X,Y,w,h,0,wall,null)
  const stroke=Math.max(.8,U*.004)
  for(let s of [-1,1]){
    poly(c,[[x+s*.5*w,Y],[x+s*.4*w,Y+h*.1],[x+s*.4*w,y+h*.29],[x+s*.5*w,y+h*.5]],s<0?floor+'95':white+'af',floor,stroke)
    line(c,x+s*.4*w,Y+h*.1,x+s*.4*w,y+h*.29,'#a7b7ccaa',stroke)
  }
  poly(c,[[X,Y],[X+w,Y],[X+w*.9,Y+h*.1],[X+w*.1,Y+h*.1]],'#fff',floor,stroke)
  poly(c,[[X,y+h*.5],[x-w*.4,y+h*.29],[x+w*.4,y+h*.29],[x+w*.5,y+h*.5]],floor,'#a5b6cb',stroke)
  for(let j=-2;j<=2;j++)line(c,x+j*w*.13,y+h*.29,x+j*w*.166,y+h*.5,'#ffffffb0',stroke)
  if(entry)return
  furnishings(c,x,y,w,h,decor)
}
function turret(c,x,y,flip){
  c.save();c.translate(x,y);c.scale(flip,1)
  box(c,-37,0,74,153,5,white,edge,3.4)
  box(c,11,2,24,147,2,'#dce4f1',null)
  for(let d of [0,72]){
    box(c,-14,18+d,26,43,13,'#ffebbb',edge,3)
    line(c,-1,19+d,-1,60+d,edge,2)
    line(c,-14,39+d,11,39+d,edge,2)
    box(c,-19,57+d,36,7,2,white,edge,2)
  }
  poly(c,[[-47,0],[0,-94],[47,0]],'#b7cff6',edge,3.6)
  poly(c,[[0,-91],[44,-1],[14,-1]],'#94b0dc')
  poly(c,[[-44,-2],[0,-90],[-21,-2]],'#dfedff')
  box(c,-49,-4,98,11,4,white,edge,3.2)
  line(c,0,-95,0,-137,slate,3.4)
  path(c,'M0 -136 Q17 -146 43 -130 L31 -124 L41 -111 Q24 -120 0 -113Z','#ffc3b8',edge,3)
  oval(c,0,-94,6,6,gold,edge,2.5)
  c.restore()
}
function roof(c,x,y){
  c.save();c.translate(x,y)
  poly(c,[[-73,-3],[-45,-50],[45,-50],[73,-3]],'#b9cfed',edge,3)
  for(let i=1;i<=2;i++)line(c,-68+i*8,-3-i*14,68-i*8,-3-i*14,'#93aacb',2)
  box(c,-69,-6,138,10,3,white,edge,3)
  c.restore()
}
function clockTower(c,x,y){
  c.save();c.translate(x,y)
  path(c,'M-61 0V-67L0 -117L61 -67V0Z',white,edge,3.6)
  path(c,'M-77 -62 L0 -129 L77 -62 L67 -51 L0 -106 L-67 -51Z','#9fbce6',edge,3.4)
  oval(c,0,-47,35,35,'#ffe3a6',edge,3)
  oval(c,0,-47,29,29,white,edge,2.6)
  for(let i=0;i<12;i++)oval(c,23*Math.sin(i*tau/12),-47+23*Math.cos(i*tau/12),1.6,1.6,slate,null)
  line(c,0,-47,0,-66,slate,4)
  line(c,0,-47,12,-39,slate,4)
  oval(c,0,-47,3,3,gold,slate,1)
  box(c,-69,-6,138,10,3,white,edge,3)
  c.restore()
}
function castle(c,A,map,tops,row){
  const X=i=>(i%5-2)*132,Y=i=>(Math.floor(i/5)-6)*row
  const mobile=row>100
  // The outline grows with the highest occupied room of each column.
  for(let s of [-1,1])turret(c,s*363,(tops[s>0?4:0]-6)*row+30,s)
  for(let i=0;i<30;i++)if(map[i]){
    const j=nextRoom(map,i,0,1)
    if(j>i+5){
      for(let s of [-1,1])line(c,X(i)+s*14,Y(i)+row-10,X(i)+s*14,Y(j),edge,5)
      for(let b=Y(i)+row+3;b<Y(j);b+=15)line(c,X(i)-13,b,X(i)+13,b,'#92a5c0',4)
    }
  }
  for(let i=0;i<5;i++)roof(c,X(i),(tops[i]-6)*row)
  clockTower(c,0,(tops[2]-6)*row)
  for(let i=0;i<30;i++){
    const r=map[i]
    if(!r)continue
    const x=X(i),y=Y(i)+row/2
    box(c,x-66,Y(i),132,row,6,'#fdfefe',edge,3)
    c.save()
    c.beginPath();c.roundRect(x-60,Y(i)+6,120,row-12,4);c.clip()
    backdrop(c,x,y,120,row-12,(i+Math.floor(i/5))%28)
    c.restore()
    box(c,x-60,Y(i)+6,120,row-12,4,null,'#aab9ce',2)
    if(r.kind!=='clear'){
      const h=mobile?(r.guard?64:82):(r.guard?51:65),px=x+(r.guard?15:0),py=y-(r.guard?row*.15:4)
      stamp(c,iconId(r.kind),px,py,h)
      if(r.kind==='fake')label(c,'?',px+h*.36,py-h*.21,h*.48,white,slate,.23)
      if(r.kind==='real')for(let side of [-1,1])star(c,x+side*h*.55,y-20,9,'#efb956')
    }
    if(r.guard)dog(c,A,x-(r.kind==='clear'?0:18),y+row*.34,r.kind==='clear'?(mobile?102:86):(mobile?79:61),1,true,false)
  }
  // Narrow stair wings on the lower three levels mark the six entrances.
  for(let s of [-1,1])for(let j=0;j<3;j++){
    let x=s*363,y=(j-3)*row
    box(c,x-31,y,62,row,5,white,edge,3)
    box(c,x-25,y+6,50,row-15,4,'#e0e8f3','#adbbce',2)
    y+=(row-100)/2
    box(c,x-17,y+25,34,61,16,'#ffe7a9',edge,3)
    line(c,x-17,y+51,x+17,y+51,edge,2.1)
    line(c,x,y+26,x,y+84,edge,2.1)
    box(c,x-23,y+79,46,8,2,white,edge,2)
  }
  poly(c,[[-444,35],[444,35],[444,60],[310,86],[-310,86],[-444,60]],'#becde1',edge,4)
  poly(c,[[-401,-2],[401,-2],[444,35],[310,62],[-310,62],[-444,35]],'#fff',edge,4)
  for(let i=0;i<8;i++)line(c,-295+i*84,63,-295+i*84,84,'#8499b7',2.3)
  for(let s of [-1,1]){
    for(let j=0;j<3;j++){
      const x=(320+j*30)*s,y=21-j%2*10
      oval(c,x,y,25,j%2?33:22,['#d5eee9','#aedbd5','#c5e6ec'][j],edge,2.6)
      star(c,x-6,y-8,5,white)
    }
    for(let i=0;i<3;i++)box(c,s*(194+i*28)-10,94,20,5,2,'#b5c7de',null)
  }
  for(let j=0;j<3;j++)box(c,-114-j*12,58+j*14,228+j*24,15,3,j%2?'#e8effa':white,edge,3)
}
export function artScene(el,A,t,map){
  const ctx=canvas2d(el);if(!ctx)return
  const {w,h,c}=ctx
  const mobile=h>w*.93,row=mobile?150:100
  const signature=row+JSON.stringify(map)
  if(!A.house||A.signature!==signature){
    const tops=[0,1,2,3,4].map(col=>Math.floor(map.findIndex((r,i)=>r&&i%5===col)/5))
    const top=Math.min(...tops.map((v,i)=>(v-6)*row-[116,54,134,54,116][i]))
    const buffer=document.createElement('canvas')
    buffer.width=1840;buffer.height=(116-top)*2
    const b=buffer.getContext('2d')
    b.scale(2,2);b.translate(460,-top);castle(b,A,map,tops,row)
    A.house=buffer;A.signature=signature;A.castleTop=top
  }
  const top=A.castleTop,u=Math.min(w/(mobile?906:951),h/(136-top))
  c.save();c.translate(w/2,h/2-u*(top+110)/2+Math.sin(t*1.32)*u*3);c.scale(u,u)
  oval(c,0,106,347,11,'#6d84a31b',null)
  c.drawImage(A.house,-460,top,920,116-top)
  for(let [x,y,n] of (mobile?[[-106,67,1],[106,66,2],[0,93,0]]:[[-88,57,1],[85,56,2],[0,76,0]])){
    const phase=t*2+n*1.75
    oval(c,x,y,37,6,'#617da044',null)
    agent(c,n,x,y-4+Math.sin(phase)*1.8,(n===0?90:78)*(mobile?1.3:1),x>0?-1:1,0,Math.sin(phase)*.021,(t+n*1.37)%4<.14)
  }
  for(let [x,y,n,s] of [[-228,top+49,48,0],[222,top+31,53,2]]){
    const col=x<0?1:3
    if(map[(6+Math.floor((y+30)/row))*5+col])continue
    tesser(c,x,y+Math.sin(t+s)*5,n,t+s)
  }
  c.restore()
}
export function door(c,x,b,w,h,side,status,t,hover,escape){
  let open=status==='open',color=open?(escape?"#96e6bc":gold):'#c7cedb'
  c.save();c.translate(x,b);c.scale(w/100,h/126)
  if(hover&&open)c.scale(1.045,1.045)
  c.beginPath();c.moveTo(-44,0);c.lineTo(-44,-77);c.arc(0,-77,44,Math.PI,tau);c.lineTo(44,0);c.closePath()
  paint(c,color,INK,6)
  if(open){
    c.scale(escape?side:-side,1)
    c.translate(Math.sin(3*t)*3,-54)
    path(c,'M-21 -9 L0 -9 0 -24 24 0 0 24 0 9 -21 9Z',cream,INK,5)
    star(c,-19,-37,6+Math.cos(3*t)*2,cream)
  }else if(status==='sealed'){
    oval(c,0,-68,13,18,null,INK,7)
    box(c,-21,-64,42,36,6,'#fc7c68',INK,5);line(c,0,-49,0,-43,INK,6)
  }else{
    line(c,-18,-73,18,-36,'#61718c',9);line(c,-18,-36,18,-73,'#61718c',9)
  }
  c.restore()
}
