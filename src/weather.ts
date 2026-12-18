const canvas=document.querySelector<HTMLCanvasElement>('#weather')!
const c=canvas.getContext('2d')!
const modes=['大雪','暴雪','雨夜','晴夜']
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let mode=0,clock=0,last=0,drift=0
export let wind=0
let snowTime=0
function snowfall(t:number){
  // Full snowfall, gradual clearing, a dry interval, then a gradual return.
  const phase=t%44
  const v=phase<20?1:phase<26?(26-phase)/6:phase<38?0:(phase-38)/6
  return v*v*(3-2*v)
}
const wrap=(v:number,n:number)=>v-Math.floor(v/n)*n
const rand=Math.random
const particles=Array.from({length:2500},()=>({x:rand(),y:rand(),z:rand()**1.7,phase:rand()*6.28}))

// Irregular soft clumps, baked once. Foreground flakes are deliberately out of focus.
function sprite(mist:boolean,index:number){
 const tile=document.createElement('canvas');tile.width=mist?512:48;tile.height=mist?128:48
 const g=tile.getContext('2d')!
 for(let i=0;i<(mist?110:12);i++){
  const a=rand()*6.28,d=rand(),x=mist?256+205*Math.cos(a)*d:24+10*Math.cos(a)*d
  const y=mist?64+28*Math.sin(a)*d:24+8*Math.sin(a)*d
  const r=mist?10+rand()*25:3+rand()*6+index*1.3
  const light=g.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,mist?'rgba(217,237,252,.14)':'rgba(249,253,255,.92)')
  light.addColorStop(.48,mist?'rgba(202,224,247,.055)':'rgba(218,239,255,.53)')
  light.addColorStop(1,'rgba(196,222,248,0)');g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2)
 }
 return tile
}
const flakes=[0,1,2,3].map(i=>sprite(false,i)),mist=sprite(true,0)
function label(){
 document.getElementById('climate')!.textContent='天气 · '+modes[mode]
 document.getElementById('sky')!.textContent=modes[mode]
}
function cycle(){mode=(mode+1)%modes.length;label();drawWeather(0,true)}
document.getElementById('climate')!.onclick=cycle
document.getElementById('sky')!.onclick=cycle
label()
export function drawWeather(dt:number,force=false){
 if(force)snowTime=0
 if(mode<2)snowTime+=dt
 clock+=dt
 const w=innerWidth,h=innerHeight,resize=canvas.width!==w||canvas.height!==h
 if(!force&&!resize&&(mode===3||clock-last<1/40))return
 if(resize){canvas.width=w;canvas.height=h}
 const step=Math.min(.2,clock-last)*(reduced.matches?.28:1)
 last=clock;c.clearRect(0,0,w,h)
 const storm=mode===1,rain=mode===2,t=clock
 const gust=(.5+.5*Math.sin(t*1.09+.85*Math.sin(t*.51)))**2*(.86+.14*Math.sin(t*3.7))
 const snow=mode<2?snowfall(snowTime):0
 wind=(storm?.62+.38*gust:mode===0?.22+.37*gust:0)*(.14+.86*snow)
 if(mode===3||(!rain&&!snow))return
 const size=Math.max(.75,Math.min(1.55,h/850)),speed=(38+wind*wind*620)*size
 drift+=speed*step
 c.fillStyle=rain?'rgba(12,40,69,.12)':`rgba(165,202,232,${snow*(.05+wind*.078)})`;c.fillRect(0,0,w,h)
 if(!rain){
  c.save();c.rotate(-.13)
  for(let j=0;j<(storm?12:6);j++){
   const x=wrap(j*.618*w-drift*(.58+j*.052),w*1.8)-w*.4
   const y=wrap(j*.371*h+drift*.093,h*1.27)-h*.035
   c.globalAlpha=snow*(.17+wind*.33)*(reduced.matches?.4:1)
   c.drawImage(mist,x-w*.39,y-h*.1,w*.78,h*(.12+j%3*.06))
  }
  c.restore()
 }
 const n=Math.min(particles.length,Math.ceil(w*h/(rain?3500:storm?650:1200)))*(reduced.matches?.38:1)*(rain?1:.9*Math.sqrt(snow))
 c.strokeStyle=rain?'#b8ddf7':'#e6f5ff';c.lineCap='round'
 for(let i=0;i<n;i++){
  const p=particles[i],z=p.z,a=p.phase,depth=.36+z*1.28
  const vx=rain?-207*depth:depth*(-speed+size*(32*Math.sin(t*1.7+a)+wind*74*Math.cos(p.y*12+t*2)))
  const vy=rain?800*depth:depth*size*(105+46*Math.cos(a)+wind*(70+84*Math.sin(t*1.3+p.x*13+a)))
  p.x=wrap(p.x+vx*step/(w+48),1);p.y=wrap(p.y+vy*step/(h+48),1)
  const x=p.x*(w+48)-24,y=p.y*(h+48)-24
  if(rain||storm&&z<.75){
   c.globalAlpha=rain?.10+z*.28:Math.sqrt(snow)*(.19+z*.4);c.lineWidth=rain?.65+z*.65:size*(.6+z*1.28)
   const shutter=rain?.02:.009+.008*z
   c.beginPath();c.moveTo(x,y);c.lineTo(x-vx*shutter,y-vy*shutter);c.stroke()
   if(rain||z<.42)continue
  }
  const r=size*(3.2+z*z*13)*(1+.16*Math.sin(a+t*3))
  c.globalAlpha=Math.sqrt(snow)*(.42+z*.48)*(z>.89?.58:1)
  c.drawImage(flakes[z>.89?3:i%3],x-r/2,y-r/2,r,r)
 }
 c.globalAlpha=1
}
