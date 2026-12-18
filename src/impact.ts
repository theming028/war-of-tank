import {dirs, type Effect} from './game.ts'

// One shared noise buffer and compressor; keep volleys below the mix ceiling.
export class BattleAudio {
  private noise:AudioBuffer
  private bus:DynamicsCompressorNode
  constructor(private ctx:AudioContext){
    this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const data=this.noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    this.bus=ctx.createDynamicsCompressor()
    this.bus.threshold.value=-13;this.bus.knee.value=9;this.bus.ratio.value=9
    this.bus.attack.value=.002;this.bus.release.value=.15
    const master=ctx.createGain();master.gain.value=.72
    this.bus.connect(master).connect(ctx.destination)
  }
  private gale?:{gain:GainNode,filters:BiquadFilterNode[],pan:StereoPannerNode,level:number}
  weather(level:number){
    const ctx=this.ctx,now=ctx.currentTime
    if(!this.gale){
      if(!level)return
      // Low turbulent roar, whistling air and blowing powder share a single wind envelope.
      const gain=ctx.createGain(),pan=ctx.createStereoPanner()
      gain.gain.value=0;gain.connect(pan).connect(this.bus)
      const buffer=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate)
      const samples=buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      const filters=[.9,2.7,.18].map((amp,i)=>{
        const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
        src.buffer=buffer;src.loop=true;src.playbackRate.value=.84+.15*i
        f.type='bandpass';f.Q.value=[.75,14,1.2][i];f.frequency.value=[145,480,2100][i]
        g.gain.value=amp;src.connect(f).connect(g).connect(gain);src.start(now,i*1.8)
        return f
      })
      this.gale={gain,filters,pan,level:0}
    }
    const w=this.gale
    if(level===w.level)return
    w.level=level
    w.gain.gain.setTargetAtTime(level*.85,now,level?.14:.028)
    if(!level)return
    w.filters[0].frequency.setTargetAtTime(105+level*126,now,.22)
    w.filters[1].frequency.setTargetAtTime(315+level*370+32*Math.sin(now*2.4),now,.18)
    w.filters[2].frequency.setTargetAtTime(1240+level*1800,now,.12)
    w.pan.pan.setTargetAtTime(.32*Math.sin(now*.96),now,.22)
  }
  private engine?:{motor:AudioBufferSourceNode, gain:GainNode, tracks:GainNode, chain:AudioBufferSourceNode, state:number}
  drive(state:number){
    // 0 = off, 1 = idle, 2 = driving. Crossfade only on actual state changes.
    const ctx=this.ctx
    if(!this.engine){
      if(!state)return
      const layer=(track:boolean)=>{
        const src=ctx.createBufferSource(),gain=ctx.createGain()
        const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0)
        let rumble=0,grit=0
        for(let i=0;i<data.length;i++){
          const t=i/ctx.sampleRate,noise=Math.random()*2-1
          rumble+=.036*(noise-rumble);grit+=.25*(noise-grit)
          if(track){
            const beat=t*13,age=(beat%1)/13
            data[i]=(.72+.25*Math.sin(Math.floor(beat)*2.3))*(grit*.5+Math.exp(-age*95)*(.55*noise+.32*Math.sin(2950*age)+.2*Math.sin(7330*age)))
          }else{
            const phase=2*Math.PI*26*t+.12*Math.sin(13*Math.PI*t)+.07*Math.sin(3*Math.PI*t)
            const pulse=Math.exp(-5*((phase/(2*Math.PI))%1))
            data[i]=.14*Math.sin(phase)+.31*Math.sin(2*phase)+.18*Math.sin(3*phase+.3)+.09*Math.sin(5*phase)+rumble*(.8+2*pulse)+grit*.18*pulse
          }
          data[i]*=Math.min(1,i/120,(data.length-1-i)/120)
        }
        src.buffer=buffer;src.loop=true;gain.gain.value=0;src.connect(gain).connect(this.bus);src.start()
        return {src,gain}
      }
      const m=layer(false),t=layer(true)
      this.engine={motor:m.src,gain:m.gain,tracks:t.gain,chain:t.src,state:0}
    }
    const e=this.engine
    if(e.state===state)return
    const running=state===2,now=ctx.currentTime
    e.state=state
    e.motor.playbackRate.setTargetAtTime(running?1.72:1,now,running?.16:.26)
    e.chain.playbackRate.setTargetAtTime(running?1.22:.62,now,.095)
    e.gain.gain.setTargetAtTime(running?.34:state?.115:0,now,state?.09:.018)
    e.tracks.gain.setTargetAtTime(running?.19:0,now,running?.07:.025)
  }
  play(type:string){
    const ctx=this.ctx,now=ctx.currentTime, pitch=.95+Math.random()*.1
    const envelope=(start:number,duration:number,volume:number)=>{
      const g=ctx.createGain();g.gain.setValueAtTime(0,start)
      g.gain.linearRampToValueAtTime(volume,start+.003)
      g.gain.exponentialRampToValueAtTime(.0001,start+duration)
      g.connect(this.bus);return g
    }
    const thump=(from:number,to:number,len:number,vol:number,delay=0)=>{
      const src=ctx.createOscillator(),t=now+delay
      src.frequency.setValueAtTime(from*pitch,t)
      src.frequency.exponentialRampToValueAtTime(to*pitch,t+len*.38)
      src.connect(envelope(t,len,vol));src.start(t);src.stop(t+len)
    }
    const burst=(hz:number,len:number,vol:number,delay=0,q=.75)=>{
      const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),t=now+delay
      src.buffer=this.noise;f.type='bandpass';f.frequency.value=hz*pitch;f.Q.value=q
      src.connect(f).connect(envelope(t,len,vol));src.start(t,Math.random()*(1-len),len)
    }
    switch(type){
      case 'train':
        for(const delay of [0,.58]){thump(365,342,.62,.26,delay);thump(481,455,.63,.18,delay);burst(940,.5,.13,delay)}break
      case 'far':
        burst(155,.94,.27);thump(84,42,.82,.105);burst(290,.6,.09,.2);break
      case 'alert':thump(960,920,.085,.095);thump(960,920,.085,.095,.115);burst(2100,.16,.23);break
      case 'ptt':burst(2100,.13,.29);thump(1210,1050,.07,.064);burst(1550,.94,.032,.05,2);break
      case 'squelch':burst(2500,.12,.22);burst(820,.06,.13,.062);break
      case 'fire':case 'enemyFire':{
        const player=type==='fire',v=player?1:.43
        burst(2900,.067,.68*v);thump(player?215:285,player?53:89,.32,.68*v)
        burst(440,.31,.98*v);burst(175,.48,.72*v,.027);burst(1720,.09,.2*v,.105,3);break
      }
      case 'boom':
        burst(2200,.12,.8);thump(165,38,.72,.82);burst(395,.58,1.3);burst(138,.96,1.4,.05)
        thump(108,43,.48,.38,.094);burst(840,.38,.47,.12)
        burst(235,.78,.64,.19);for(let i=0;i<6;i++)burst(950+Math.random()*2600,.09,.19/(1+i*.32),.15+i*.074+Math.random()*.06,2)
        break
      case 'brick':case 'breach':
        burst(1430,.13,.7);thump(224,86,.16,.34)
        for(let i=0;i<(type==='breach'?7:3);i++)burst(650+Math.random()*2800,.085,.39/(1+i*.28),.02+i*.034,1.5)
        if(type==='breach'){burst(360,.42,1);thump(145,56,.36,.42)}break
      case 'metal':case 'armor':
        burst(3400,.09,.58);thump(1350,1170,.24,.15);thump(2560,2370,.15,.08)
        if(type==='armor'){thump(245,67,.32,.56);burst(560,.26,.76)}break
      case 'cancel':burst(4500,.09,.48);thump(1780,920,.12,.15);thump(2400,1390,.12,.09,.045);break
      case 'spawn':thump(490,860,.15,.13);break
      default:thump(660,320,.16,.13)
    }
  }
}

// Cache ragged, multi-scale billows rather than drawing uniform circles per frame.
const clouds:HTMLCanvasElement[]=[]
function billow(kind:number){
  if(clouds[kind])return clouds[kind]
  const tile=document.createElement('canvas');tile.width=tile.height=128
  const g=tile.getContext('2d')!
  let seed=931
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(let i=0;i<125;i++){
    const angle=rnd()*6.283,d=Math.sqrt(rnd())*42,r=(1-d/85)*(i<25?33:6+rnd()*16)
    const x=64+d*Math.cos(angle),y=64+d*Math.sin(angle)
    const grad=g.createRadialGradient(x,y,0,x,y,r)
    const v=Math.floor(32+rnd()*48+(64-y)*.48)
    grad.addColorStop(0,kind===0?`rgb(${v+4},${v},${v-3})`:kind===1?'#ff9a29':'#fffbd3')
    grad.addColorStop(.55,kind===0?'#26242bcc':kind===1?'#ef4104ce':'#ffbc32dc')
    grad.addColorStop(1,kind===0?'#29252600':'#e83c0000')
    g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
  }
  return clouds[kind]=tile
}
function detonate(c:CanvasRenderingContext2D,f:Effect,t:number,x:number,y:number){
  if(t>=1)return
  c.save();c.translate(x,y)
  const seed=f.x*13+f.y*71+f.time*89
  const noise=(i:number)=>{const n=Math.sin(seed+i*73.23)*43758;return n-Math.floor(n)}
  const puff=(kind:number,u:number,v:number,r:number,a:number,alpha:number)=>{
    if(alpha<=0)return
    c.save();c.translate(u,v);c.rotate(a);c.globalAlpha=Math.min(1,alpha)
    c.drawImage(billow(kind),-r,-r,2*r,2*r);c.restore()
  }
  // Debris-laden smoke rolls out behind the hotter core, then lifts and thins.
  for(let i=0;i<10;i++){
    const a=i*2.4+seed,age=t-noise(i)*.14
    if(age<=0)continue
    const d=(24+noise(i+10)*50)*(1-Math.exp(-age*5))
    puff(0,Math.cos(a)*d+age*22,Math.sin(a)*d*.72-age*58,18+Math.sqrt(age)*58,a+age*(i%2?1:-1),Math.min(1,age*8)*(1-t)**1.4)
  }
  c.globalCompositeOperation='lighter'
  if(t<.24){
    const light=c.createRadialGradient(0,0,0,0,0,160)
    light.addColorStop(0,'#fff9c5');light.addColorStop(.39,'#ff751e99');light.addColorStop(1,'#f94b0000')
    c.fillStyle=light;c.globalAlpha=(1-t/.24)**2;c.fillRect(-160,-160,320,320)
  }
  for(let i=0;i<9;i++){
    const a=seed+i*2.4,p=(t-(i?noise(i)*.11:0))/(.29+noise(i+17)*.25)
    if(p<0||p>=1)continue
    const d=i?(24+noise(i+9)*52)*(1-Math.exp(-p*5)):0
    const u=d*Math.cos(a),v=d*Math.sin(a)*.78-p*26,r=(i?34:60)*(.58+Math.sin(Math.PI*p)*.62)
    puff(1,u,v,r,a+p,1-p);puff(2,u,v,r*.78,a-p,1-p*2.7)
  }
  for(let i=0;i<47;i++){
    const a=seed+i*2.4,p=t/(.24+.72*noise(47+i));if(p>=1)continue
    const d=(45+noise(i+70)*122)*(1-Math.exp(-p*3)),u=d*Math.cos(a),v=d*Math.sin(a)*.68-235*p*(1-p)
    c.globalAlpha=1-p*p
    if(i%4===0){
      c.save();c.globalCompositeOperation='source-over';c.translate(u,v);c.rotate(a+t*16)
      c.fillStyle='#27201d';c.fillRect(-5,-3,10,7);c.fillStyle=p<.4?'#ff8a33':'#776054';c.fillRect(-5,-3,10,2);c.restore()
    }else{
      c.strokeStyle=p<.26?'#fff4ad':'#ff681b';c.lineWidth=1+noise(i)*2;c.beginPath();c.moveTo(u,v)
      c.lineTo(u-Math.cos(a)*18*(1-p),v+(11-24*p)-Math.sin(a)*10*(1-p));c.stroke()
    }
  }
  c.restore()
}

export function drawImpact(c:CanvasRenderingContext2D,f:Effect,age:number,x:number,y:number){
  if(f.type==='boom'){detonate(c,f,age,x,y);return}
  const shot=f.type==='fire'||f.type==='enemyFire',wall=f.type==='brick'||f.type==='breach'
  const metal=f.type==='metal'||f.type==='cancel'||f.type==='armor',broken=f.type==='breach'
  const duration=broken?.53:shot?.33:.31,p=age/duration
  if(p>=1)return
  const [dx,dy]=dirs[f.dir??0],reach=broken?70:shot?49:metal?53:39
  const phase=f.time*41+x*.03+y*.06
  c.save();c.translate(x,y);c.scale(1,.95)
  if(shot)c.rotate(Math.atan2(dy,dx))
  // Residual smoke drifts away from the projectile lane.
  if(wall||shot){
    for(let i=0;i<6;i++){
      const angle=phase+i*2.4,r=reach*(.09+p*.31),drift=p*reach*.55
      const u=Math.cos(angle)*drift+(shot?drift:0),v=Math.sin(angle)*drift-(shot?0:drift*.7)
      const fog=c.createRadialGradient(u,v,0,u,v,r)
      fog.addColorStop(0,wall?'#d19c75':shot?'#d8e2ed':'#34303a');fog.addColorStop(1,'transparent')
      c.globalAlpha=.46*(1-p);c.fillStyle=fog;c.fillRect(u-r,v-r,2*r,2*r)
    }
  }
  c.globalCompositeOperation='lighter'
  const flash=Math.max(0,1-p*3.4),radius=reach*(.78+.62*(1-flash))
  if(flash){
    c.globalAlpha=flash;const light=c.createRadialGradient(0,0,0,0,0,radius)
    light.addColorStop(0,'#ffffde');light.addColorStop(.26,metal?'#8adaff':'#ffae36');light.addColorStop(1,'#f3480000')
    c.fillStyle=light;c.fillRect(-radius,-radius,2*radius,2*radius)
    if(shot){c.fillStyle='#fffad2';c.beginPath();c.moveTo(-9,0);c.lineTo(14,-11);c.lineTo(56*flash,0);c.lineTo(14,11);c.fill()}
  }
  if(broken||f.type==='cancel'){
    c.globalAlpha=Math.max(0,1-p*2.3);c.strokeStyle='#ffe5ac';c.lineWidth=2+flash*5
    c.beginPath();c.arc(0,0,reach*(.18+Math.sqrt(p)*1.55),0,Math.PI*2);c.stroke()
  }
  for(let i=0;i<(shot?9:17);i++){
    const a=shot?Math.sin(phase+i*4)*.78:f.dir!==undefined&&f.type!=='cancel'?Math.atan2(-dy,-dx)+Math.sin(i*2.4+phase)*1.53:phase+i*2.4
    const dist=reach*(.42+(i*17%23)/23)*(1-(1-p)**3),u=Math.cos(a),v=Math.sin(a)
    const cx=u*dist,cy=v*dist+(shot?0:p*p*reach*.69)
    c.globalAlpha=(1-p)**1.5
    if(wall&&i%3!==0){
      c.globalCompositeOperation='source-over';c.fillStyle=i%2?'#ec9862':'#753b2b'
      c.save();c.translate(cx,cy);c.rotate(a+p*8);c.fillRect(-4,-3,broken?11:7,5);c.restore();continue
    }
    c.globalCompositeOperation='lighter';c.strokeStyle=i%3?'#ffb444':'#ffffda';c.lineWidth=i%3+1
    const tail=(1-p)*reach*.23;c.beginPath();c.moveTo(cx-u*tail,cy-v*tail);c.lineTo(cx,cy);c.stroke()
  }
  c.restore()
}
