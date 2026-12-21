// A tiny, flat shape vocabulary shared by the game, map and field guide.
export const INK='#3c4b64',cream='#fffaf1',gold='#ffda75',red='#f78080',mint='#65e4ae'
export const colors=['#ff8d80','#ffb260','#ffe07b']
export const tau=Math.PI*2
export function paint(c,f,s=INK,l=4){
  c.lineJoin=c.lineCap='round'
  if(f){c.fillStyle=f;c.fill()}
  if(s&&l){c.lineWidth=l;c.strokeStyle=s;c.stroke()}
}
export function box(c,x,y,w,h,r,f,s=INK,l=4){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(c,f,s,l)
}
export function oval(c,x,y,w,h,f,s=INK,l=4,rot=0){
  c.beginPath();c.ellipse(x,y,w,h,rot,0,tau);paint(c,f,s,l)
}
export function path(c,d,f,s=INK,l=4){
  let p=new Path2D(d)
  c.lineJoin=c.lineCap='round'
  if(f){c.fillStyle=f;c.fill(p)}
  if(s&&l){c.strokeStyle=s;c.lineWidth=l;c.stroke(p)}
}
export function line(c,x,y,xx,yy,s=INK,w=4){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);paint(c,null,s,w)
}
export function star(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r)
  path(c,'M0 -1 Q.11 -.12 .83 0 Q.11 .12 0 1 Q-.11 .12 -.83 0 Q-.11 -.12 0 -1',color,null)
  c.restore()
}
export function label(c,txt,x,y,size,f=cream,s=INK,l=.14){
  c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.font='bold '+size+'px Round,sans-serif'
  if(s){c.strokeStyle=s;c.lineWidth=size*l;c.strokeText(txt,x,y)}
  c.fillStyle=c.strokeStyle=f;c.lineWidth=size*.032;c.fillText(txt,x,y);c.strokeText(txt,x,y)
  c.restore()
}
// Three different silhouettes. Feet step independently while the head stays upright.
export function agent(c,id,x,base,h,dir=1,phase=0,tilt=0,blink=false,climb=false){
  const f=colors[id],action=Math.sin(phase),bunny=id===2,fox=id===0
  c.save();c.translate(x,base);c.scale(h/119*dir,h/119)
  if(bunny)c.scale(.91,.91)
  if(fox)path(c,'M-13 -17 Q-50 -10 -52 -46 Q-25 -46 -13 -17Z',f)
  if(fox)path(c,'M-48 -44 L-35 -40 -46 -33Z',cream,null)
  if(id===1)path(c,'M-11 -16 Q-40 -5 -40 -31',null,INK,13),path(c,'M-11 -16 Q-40 -5 -40 -31',null,f,6)
  if(bunny)oval(c,-20,-17,10,10,cream)
  for(const d of [-1,1]){
    const lift=climb?11*(1+d*action):Math.max(0,-action*d)*7
    const foot=climb?d*17:d*12+action*8*d
    if(climb)line(c,d*9,-15,foot,-6-lift,INK,9)
    oval(c,foot,-6-lift,9,6,INK,null)
  }
  c.rotate(tilt)
  box(c,-20,-48,40,39,14,'#869ab9')
  if(!climb)for(const d of [-1,1])oval(c,19*d,-27+action*d*6,6,9,INK,null)
  box(c,-22,-49,44,17,8,f)
  box(c,-5,-25,10,8,2,gold,INK,2.8)
  if(climb)for(const d of [-1,1]){
    const reach=-45+action*d*14
    line(c,18*d,-36,37*d,reach,INK,12)
    line(c,18*d,-36,37*d,reach,'#859ec3',6)
    oval(c,37*d,reach,7,7,cream,INK,3)
  }
  c.translate(0,-74-Math.abs(action)*2)
  for(const d of [-1,1]){
    c.save();c.scale(d,1)
    if(fox){
      path(c,'M10 -23 L32 -42 Q38 -46 38 -13 L32 -2Z',f)
      path(c,'M21 -22 L33 -33 33 -13Z','#c85d55',null)
    }else if(bunny){
      oval(c,17,-31,11,24,f,INK,4,.24)
      oval(c,18,-36,4,13,'#ff9389',null,0,.24)
    }else{
      oval(c,28,-24,13,13,f)
      oval(c,28,-24,7,7,'#bd5734',null)
    }
    c.restore()
  }
  box(c,-40,-30,80,64,29,f)
  if(id===1){
    for(let i=-1;i<=1;i++)line(c,i*11,-29+Math.abs(i)*2,i*10,-21+Math.abs(i)*2,INK,4.8)
  }
  oval(c,1,19,26,12,cream,null)
  path(c,'M-38 -8 Q-22 -16 -6 -10 Q0 -8 6 -10 Q22 -16 39 -8 L38 6 Q24 19 8 11 Q0 7 -7 11 Q-23 19 -38 6Z',INK,null)
  for(const d of [-1,1]){
    if(blink)line(c,d*18-5,1,d*18+5,1,'white',3)
    else{oval(c,d*18+1,0,5.6,7,'white',null);oval(c,d*18+2,1,3,4,INK,null)}
  }
  oval(c,1,14,4,2.8,INK,null)
  path(c,'M-7 19 Q-4 24 1 19 Q6 24 9 19',null,INK,2.3)
  c.restore()
}
function item(c,n){
  c.lineJoin=c.lineCap='round'
  const steel='#c5e1ed',wood='#db9059',orange='#f8ae61'
  if(n===2||n===3){
    if(n===3){box(c,-40,-40,80,38,10,wood);box(c,-32,-32,64,26,5,'#773f39');for(let k=-1;k<2;k++)oval(c,k*19,-9+Math.abs(k)*5,12,12,gold)}
    else box(c,-42,-32,84,41,15,wood)
    box(c,-41,-3,82,37,5,wood)
    for(const d of [-1,1])box(c,d*28-5,n===2?-30:-2,10,n===2?63:35,2,gold,INK,3)
    box(c,-44,-8,88,12,3,gold)
    box(c,-11,-11,22,25,5,'#ffe16a')
    oval(c,0,-2,4,4,INK,null);line(c,0,-1,0,6)
  }else if(n===4){
    for(let i=0;i<2;i++){
      c.save();c.translate(i?19:-18,i?10:0);c.rotate(i?1.16:-.24)
      box(c,-17,-30,34,62,5,i?'#6baff9':red)
      for(const d of [-1,1])box(c,-19,d*27-4,38,8,3,steel)
      line(c,-9,7,8,-7,cream,6);c.restore()
    }
  }else if(n===5){
    path(c,'M-4 -24 L-1 -37 7 -35 6 -21 Q24 5 39 -1 Q34 17 10 12 Q-2 14 -10 36 Q-23 24 -15 7 Q-34 17 -45 5 Q-20 5 -4 -24Z',gold)
    path(c,'M1 -19 Q-2 -2 -14 6 M4 -16 Q5 4 14 12',null,'#c57923',3)
  }else if(n===6){
    oval(c,0,-32,10,10,gold);oval(c,0,26,12,12,orange)
    path(c,'M-28 1 Q-28 -27 0 -27 Q28 -27 28 1 L39 19 Q40 24 33 24 H-33 Q-40 24 -39 19Z',gold)
    line(c,-28,12,28,12,'#c37e2b',4);line(c,-15,-10,-18,0,'#fff4bc',5)
  }else if(n===7){
    c.save();c.rotate(.65)
    box(c,-8,4,16,40,4,wood);oval(c,0,-11,30,31,red);line(c,-13,-24,-18,-15,'#ffb8a2',5)
    c.restore()
  }else if(n===8){
    for(let i=-1;i<=1;i++){
      c.save();c.translate(0,i*19);c.rotate(i*.112)
      box(c,-42,-9,84,18,3,'#ecab64');line(c,-32,0,-31,0);line(c,31,0,32,0)
      c.restore()
    }
    path(c,'M5 -27 L-4 -10 6 -4 -5 7 3 12 -1 25',null,INK,4)
  }else if(n===9){
    for(let d of [-1,1]){
      oval(c,d*20,-10,14,25,'#c6f0fa',INK,4,d*.9)
      line(c,d*12,19,d*22,32)
    }
    oval(c,0,8,19,24,'#ae77f5')
    line(c,-16,12,16,12);line(c,-12,23,12,23)
    oval(c,0,-9,16,14,'#a273db')
    for(const d of [-1,1])line(c,d*9,-14,d*4,-9)
  }else if(n===10){
    box(c,-42,-9,84,39,6,wood)
    path(c,'M-30 15 L-30 -28 19 -35 25 11 Z',null,INK,10)
    path(c,'M-30 15 L-30 -28 19 -35 25 11 Z',null,steel,4.5)
    box(c,-36,9,68,10,3,steel)
    path(c,'M0 2 L17 -16 37 -9 37 6Z',gold);oval(c,22,-5,3,3,'#d47a28',null)
  }else if(n===11){
    line(c,0,-24,-16,-42);line(c,0,-24,16,-42)
    box(c,-41,-27,82,61,8,'#5e568f')
    box(c,-33,-19,56,44,6,'#b864f3')
    c.beginPath()
    for(let j=0;j<112;j++){let a=j*.123;c.lineTo(-5+Math.cos(a)*j*.163,3+Math.sin(a)*j*.163)}
    paint(c,null,cream,3.9)
    oval(c,31,-8,4,4,gold,null);oval(c,31,6,4,4,mint,null)
  }else if(n===12){
    path(c,'M-11 4 L-41 -9 -35 13 -13 21Z','#6483be')
    oval(c,0,9,27,20,steel);oval(c,16,-10,16,16,'#7a95cd')
    path(c,'M29 -14 L43 -6 29 -4Z',gold,INK,2.7)
    path(c,'M5 7 Q-38 7 -28 -32 Q-5 -26 5 7Z','#97b9e3')
    oval(c,21,-13,3.2,3.2,INK,null)
  }else if(n===13){
    box(c,-27,-23,54,55,23,red);box(c,-37,19,74,15,4,steel)
    line(c,-13,-5,-13,6,cream,6)
    for(let i=-1;i<=1;i++)line(c,i*28,i?-22:-31,i*37,i?-31:-43)
  }else if(n===14){
    path(c,'M0 39 C-5 36 -44 9 -44 -13 C-44 -39 -15 -43 0 -26 C15 -43 44 -39 44 -13 C44 9 5 36 0 39Z',red,INK,6)
    path(c,'M-29 -13 Q-29 -22 -21 -22',null,'#ffb3a2',6)
  }else if(n===15)path(c,'M-1 -44 H33 L10 -9 33 -10 -17 44 -8 9 -34 9Z',gold,INK,6)
}
export function stamp(c,n,x,y,size,angle=0,dir=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/100*dir,size/100);item(c,n);c.restore()
}
export function dog(c,A,x,base,w,dir,sleep,gray){
  let n=(sleep?0:1)+(gray?2:0),img=A.dogs[n],h=w*img.height/img.width
  c.save();c.translate(x,base);c.scale(dir,1);c.drawImage(img,-w/2,-h,w,h);c.restore()
}
export async function assets(){
  const img=new Image();img.src='props.webp'
  await Promise.all([img.decode(),document.fonts.load('700 20px Round')])
  function sheet(w,h){let cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv}
  const dogs=[],used={}
  for(let i=0;i<4;i++){
    let [x,y,w,h]=i%2?[320,22,300,270]:[9,86,300,185]
    let cv=sheet(w,h),c=cv.getContext('2d')
    c.drawImage(img,x,y,w,h,0,0,w,h)
    if(i>=2){
      // A separate grayscale palette keeps the temporary dog recognizable.
      const b=c.getImageData(0,0,w,h)
      for(let n=0;n<b.data.length;n+=4){
        const k=.36*b.data[n]+.53*b.data[n+1]+.11*b.data[n+2]
        b.data[n]=b.data[n+1]=b.data[n+2]=k
      }
      c.putImageData(b,0,0)
    }
    dogs.push(cv)
  }
  for(let n=1;n<=15;n++){
    let cv=sheet(156,156),c=cv.getContext('2d')
    if(n===1)dog(c,{dogs},78,144,150,1,false,false)
    else stamp(c,n,78,78,151)
    document.documentElement.style.setProperty('--icon'+n,'url('+cv.toDataURL()+')')
    if(n===2||n===10){
      const b=c.getImageData(0,0,156,156)
      for(let k=0;k<b.data.length;k+=4){
        let gray=.34*b.data[k]+.55*b.data[k+1]+.11*b.data[k+2]
        b.data[k]=b.data[k+1]=b.data[k+2]=gray
      }
      c.putImageData(b,0,0)
      used[n]=cv
    }
  }
  for(let i=0;i<3;i++){
    const cv=sheet(220,220);agent(cv.getContext('2d'),i,110,214,199)
    document.documentElement.style.setProperty('--hero'+i,'url('+cv.toDataURL()+')')
  }
  return {dogs,used}
}
