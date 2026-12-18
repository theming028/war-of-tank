const choices=document.querySelectorAll<HTMLButtonElement>('#terrain button')
const cache=new Map<number,string>()
let terrain=0
choices.forEach((button,i)=>button.onclick=()=>{
  terrain=i
  choices.forEach((item,j)=>item.setAttribute('aria-pressed',String(i===j)))
})

// Bake the ground once per biome. Never consume the battle's seeded RNG.
function bake(sand:boolean){
  const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1280
  const c=canvas.getContext('2d')!
  let seed=739
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  c.fillStyle=sand?'#b88656':'#526d43';c.fillRect(0,0,1920,1280)
  for(let i=0;i<650;i++){
    const x=rand()*1920,y=rand()*1280,r=30+rand()*180
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,sand?(i%2?'#ffe29941':'#693c2d34'):(i%2?'#b1b25544':'#092d294f'));g.addColorStop(1,'#00000000')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  if(sand){
    for(let i=0;i<520;i++){
      const x=rand()*1920,y=rand()*1280
      for(let j=0;j<6;j++){
        c.beginPath();c.moveTo(x,y+j*7);c.quadraticCurveTo(x+40,y+j*8-18,x+90,y+j*8-14)
        c.strokeStyle=j%2?'#ffecb721':'#4b1f1015';c.lineWidth=1+rand()*2;c.stroke()
      }
    }
  }
  // Rutted north-south lanes and a horizontal service track.
  function tracks(x:number,y:number,angle:number){
    c.save();c.translate(x,y);c.rotate(angle)
    for(let i=0;i<1920;i+=4){
      const bend=Math.sin(i*.009+x)*9+Math.sin(i*.021)*3
      c.fillStyle=sand?'#75463424':'#b1956142';c.fillRect(bend-38,i,76,4)
      for(const s of [-1,1]){
        c.fillStyle=sand?'#6d3c2d45':'#31281752';c.fillRect(bend+s*24-8,i,16,2+rand()*2)
        c.fillStyle='#f5d58830';c.fillRect(bend+s*24-9,i,2,4)
      }
    }
    c.restore()
  }
  for(const x of [686,1234])tracks(x,0,0)
  tracks(0,984,-Math.PI/2)
  for(let i=0;i<105000;i++){
    const x=rand()*1920,y=rand()*1280
    c.fillStyle=rand()<.5?'#fff9b428':'#1b14102b';c.fillRect(x,y,1+rand()*2,1+rand())
  }
  for(let i=0;i<(sand?650:5800);i++){
    const x=rand()*1920,y=rand()*1280,edge=Math.abs(x-960)>790||Math.abs(y-640)>572
    if(!edge&&(Math.abs(Math.abs(x-960)-274)<44||Math.abs(y-984)<42))continue
    const size=(edge?3:1)*(2+rand()*6)
    if(sand||i%9===0){
      c.fillStyle='#241c1640';c.beginPath();c.ellipse(x+size*.3,y+size*.33,size,size*.6,0,0,7);c.fill()
      c.fillStyle=sand?'#905539':'#6b6855';c.beginPath();c.moveTo(x-size,y);c.lineTo(x-size*.5,y-size*.65);c.lineTo(x+size*.6,y-size*.48);c.lineTo(x+size,y);c.lineTo(x,y+size*.4);c.fill()
      c.fillStyle='#ffdf9666';c.fillRect(x-size*.5,y-size*.56,size,size*.21)
    }else{
      for(let j=0;j<5;j++){
        c.fillStyle=['#273d2c99','#425632','#aac06488','#72934399','#c9ca7388'][j]
        c.beginPath();c.moveTo(x-1,y);c.lineTo(x+size*(rand()*1.8-.9),y-size*(.4+rand()));c.lineTo(x+2,y);c.fill()
      }
    }
  }
  const shade=c.createRadialGradient(960,600,390,960,600,1060)
  shade.addColorStop(0,'#07132119');shade.addColorStop(.75,'#0713214d');shade.addColorStop(1,'#03111fcc');c.fillStyle=shade;c.fillRect(0,0,1920,1280)
  return canvas.toDataURL('image/jpeg',.91)
}
export function applyTerrain(){
  const play=document.getElementById('play')!
  if(!terrain){play.style.removeProperty('--yard');return}
  if(!cache.has(terrain))cache.set(terrain,bake(terrain===2))
  play.style.setProperty('--yard',`url("${cache.get(terrain)}") center/cover`)
}
