// Six iridescent solids share the same mesh. A smooth interpolation moves each
// vertex to its counterpart before the next solid turns into view.
// 六种流彩几何体共用顶点与面，连续变形。所有小图标共享一帧。
import {tau,paint,line,star} from './art.mjs'
const N=60,R=8
const polygon=(n,u,star=false)=>{
  const k=Math.floor(u*n),p=u*n-k
  const corner=j=>{
    const a=tau*j/n-Math.PI/2+(n===4?Math.PI/4:0)
    const r=star&&j%2?.55:1
    return [Math.cos(a)*r,Math.sin(a)*r]
  }
  const [x,z]=corner(k),[X,Z]=corner(k+1)
  return [x+(X-x)*p,z+(Z-z)*p]
}
export const forms=['cube','sphere','octahedron','star','prism','pyramid']
function vertex(form,u,v){
  const y=v*2-1
  if(form===1){
    const lat=y*Math.PI/2,k=42*Math.cos(lat)
    return [k*Math.cos(tau*u-Math.PI/4),42*Math.sin(lat),k*Math.sin(tau*u-Math.PI/4)]
  }
  const [x,z]=polygon([4,0,4,10,6,4][form],u,form===3)
  if(form===0)return [x*40,y*28,z*40]
  if(form===2){const r=45*(1-Math.abs(y));return [x*r,46*y,z*r]}
  if(form===3)return [x*46,z*46,-y*10]
  if(form===4)return [x*39,y*26,z*39]
  return [x*44*v,77*v-44,z*44*v]
}
const meshes=forms.map((_,n)=>Array.from({length:R+1},(_,j)=>Array.from({length:N},(_,i)=>vertex(n,i/N,j/R))))
const widths=[4,6,4,10,6,4]
export function goldShape(c,x,y,size,time){
  const k=time/2.4,idx=Math.floor(k)%forms.length,next=(idx+1)%forms.length
  const phase=k%1
  const a=.45*phase+.55*phase*phase*(3-2*phase)
  const hue=191+time*39
  const yaw=.58+.32*Math.sin(time*.91)+.19*Math.sin(.22*time),tilt=.34+.13*Math.cos(time*.72)
  const orient=1-((idx===3?1-a:0)+(next===3?a:0))*.76
  const cs=Math.cos(yaw*orient),sn=Math.sin(yaw*orient),ct=Math.cos(tilt*orient),st=Math.sin(tilt*orient)
  const pts=meshes[idx].map((row,j)=>row.map((p,i)=>{
    const q=meshes[next][j][i]
    const X=p[0]*(1-a)+q[0]*a,Y=p[1]*(1-a)+q[1]*a,Z=p[2]*(1-a)+q[2]*a
    const z=Z*cs-X*sn,x=X*cs+Z*sn
    return [x,Y*ct-z*st,Y*st+z*ct]
  }))
  c.save();c.translate(x,y);c.scale(size/100,size/100)
  c.rotate(.065*Math.sin(time*.84))
  // Sort faces from back to front. Draw silhouette edges where the direction changes.
  const faces=[],edge=new Map()
  const face=list=>{
    const p=list.map(n=>pts[Math.floor(n/N)][n%N])
    let z=0,nx=0,ny=0,nz=0
    for(let i=0;i<p.length;i++){
      const [X,Y,Z]=p[i],[u,v,w]=p[(i+1)%p.length]
      nx+=(Y-v)*(Z+w);ny+=(Z-w)*(X+u);nz+=(X-u)*(Y+v);z+=Z
    }
    const len=Math.hypot(nx,ny,nz)
    if(len<1e-6)return
    for(let i=0;i<list.length;i++){
      const m=list[i],n=list[(i+1)%list.length],id=Math.min(m,n)*1000+Math.max(m,n)
      const old=edge.get(id)
      if(old)old.outline=old.front!==(nz>0)
      else edge.set(id,{p:p[i],q:p[(i+1)%p.length],front:nz>0})
    }
    if(nz<=0)return
    const light=(.48*nx-.78*ny+.42*nz)/len
    const band=p.reduce((s,[x,y])=>s+x*1.55+y*1.15,0)/p.length
    const tint=hue+band+light*38+19*Math.sin(time*2+band/25)
    faces.push({p,z:z/p.length,ink:'hsl('+tint+' 80% '+(73+14*light)+'%)'})
  }
  for(let j=0;j<R;j++)for(let i=0;i<N;i++){
    const l=j*N+i,r=j*N+(i+1)%N
    face([l,l+N,r+N,r])
  }
  face(Array.from({length:N},(_,i)=>i))
  face(Array.from({length:N},(_,i)=>R*N+N-1-i))
  faces.sort((a,b)=>a.z-b.z)
  for(const f of faces){
    c.beginPath();c.moveTo(f.p[0][0],f.p[0][1])
    for(let i=1;i<f.p.length;i++)c.lineTo(f.p[i][0],f.p[i][1])
    c.closePath();paint(c,f.ink,f.ink,1.4)
  }
  c.lineCap=c.lineJoin='round'
  const edges=edge.values()
  for(const {p,q,outline} of edges)if(outline)line(c,p[0],p[1],q[0],q[1],'hsl('+(hue+44)+' 40% 42%)',4.2)
  const draw=(p,q)=>line(c,p[0],p[1],q[0],q[1],'hsl('+(hue+61+p[1])+' 54% 54%)',2.3)
  const n=a<.5?idx:next
  for(let i=0;i<N;i++){
    for(const j of n===1?[2,4,6]:n===2?[4]:[0,R]){
      const p=pts[j][i],q=pts[j][(i+1)%N]
      if(p[2]+q[2]>-1||n===3&&j===0)draw(p,q)
    }
    if(i%(N/widths[n])===0)for(let j=0;j<R;j++){
      const p=pts[j][i],q=pts[j+1][i]
      if(p[2]+q[2]>0)draw(p,q)
    }
  }
  if(n===0||n===4){
    c.save();c.scale(.49,.49)
    for(const {p,q,outline} of edge.values())if(outline)line(c,p[0],p[1],q[0],q[1],'#fffaff',5)
    c.restore()
  }
  star(c,-11,-10,11+2*Math.sin(time*3),'#ffffff')
  c.restore()
}
let sprite,frame=-1
export function animateCoins(time){
  const f=Math.floor(time*24)
  if(frame===f)return
  frame=f
  const targets=document.querySelectorAll('#app .token,dialog[open] .token')
  if(!targets.length)return
  if(!sprite){sprite=document.createElement('canvas');sprite.width=sprite.height=140}
  const ctx=sprite.getContext('2d')
  ctx.clearRect(0,0,140,140);goldShape(ctx,70,70,136,time)
  for(const el of targets){
    const c=el.getContext('2d')
    c.clearRect(0,0,el.width,el.height)
    c.drawImage(sprite,0,0,el.width,el.height)
  }
}
