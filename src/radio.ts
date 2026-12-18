import type {Battle} from './game.ts'
import type {BattleAudio} from './impact.ts'

const caption=document.getElementById('radio')!
const button=document.getElementById('comms')!
const synth=window.speechSynthesis
const maleVoiceReady=()=>synth.getVoices().some(v=>/Kangkang|康康|Yunxi|Yunjian|Yunyang|云希|云健|云扬/i.test(v.name)&&!/(Huihui|Yaoyao|Xiaoxiao|女|female)/i.test(v.name))
const roles=['调度','车长','观察哨']
const banter:[number,string][]=[
  [0,'各车报位！'],[1,'阵地还在！'],
  [2,'盯紧北口！'],[1,'快！装填！'],
  [0,'守住防线！'],[1,'收到！'],
  [2,'看住两翼！'],[0,'顶住！别退！']
]
let mode=0
export function toggleRadio(){
  mode=(mode+1)%3
  button.textContent=['电台　开','电台　字幕','电台　关'][mode]
  radio.stop()
}
button.onclick=toggleRadio

class Radio {
  private battle?:Battle
  private until=0
  private priority=0
  private current?:SpeechSynthesisUtterance
  private nextTalk=0
  private nextFar=0
  private chatter=0
  private near=false
  private urgent=false
  private lock=false
  private wave=0
  private count=0
  private lost=0
  private warning=-1
  private stolen=false
  private cover=0
  stop(){
    if(this.current){this.current=undefined;synth.cancel()}
    caption.hidden=true;this.priority=0;this.until=0
  }
  private call(b:Battle,mix:BattleAudio|undefined,role:number,text:string,priority:number){
    if((b.time<this.until&&priority<=this.priority)||(priority<3&&this.current))return
    this.stop()
    this.priority=priority;this.until=b.time+1.75;this.nextTalk=b.time+3.8+Math.random()*1.6
    caption.textContent=roles[role]+'  /  '+text;caption.hidden=false
    caption.classList.toggle('urgent',priority>=4)
    if(mode||!mix)return
    mix.play(priority>=4?'alert':'ptt')
    const voices=synth?.getVoices().filter(v=>v.localService&&/^zh[-_](CN|Hans)/i.test(v.lang))??[]
    // Never fall back to Huihui/Yaoyao: those voices are female on Windows.
    const maleNames=/Kangkang|康康|Yunxi|Yunjian|Yunyang|云希|云健|云扬|male|男/i
    const femaleNames=/Huihui|Yaoyao|Xiaoxiao|Hui Hui|Yunxia|晓晓|小小|female|女/i
    const voice=voices.find(v=>maleNames.test(v.name)&&!femaleNames.test(v.name))
    if(!voice){caption.textContent='电台  /  未找到中文男声（请安装 Microsoft Kangkang 语音）';return}
    const line=new SpeechSynthesisUtterance(text)
    this.current=line;line.voice=voice;line.lang=voice.lang;line.volume=priority>=4?1:.9
    line.rate=priority>=4?2.08:priority>=2?1.92:1.8
    line.pitch=[.82,.75,.86][role]
    line.onend=()=>{if(this.current===line){this.current=undefined;mix.play('squelch')}}
    line.onerror=()=>{if(this.current===line)this.current=undefined}
    synth.speak(line)
  }
  update(b:Battle,mix?:BattleAudio){
    if(this.battle!==b){
      this.stop();this.battle=b;this.nextFar=3.5;this.nextTalk=5;this.chatter=0
      this.near=this.urgent=this.lock=this.stolen=false;this.wave=this.count=this.lost=this.cover=0;this.warning=-1
      if(mode!==2)this.call(b,mix,0,b.level.num===6?'东桥放行，盯住桥头！':'抢修组，守住信号机！',1)
    }
    if(b.result){this.stop();return}
    if(b.time>=this.nextFar){mix?.play('far');this.nextFar=b.time+4+Math.random()*6}
    if(mode===2)return
    if(b.time>=this.until&&!caption.hidden&&(!this.current||b.time>this.until+1.4))this.stop()
    const threat=b.tanks.find(t=>t.enemy&&t.y>=9&&Math.abs(t.x-8)<5)
    const urgent=b.shots.some(s=>s.enemy&&s.dir===2&&Math.abs(s.x-8)<.49&&s.y>8&&s.y<12)
    const side=(x:number)=>x<7?'左翼':x>9?'右翼':'中路'
    const switching=b.switching>0
    const say=(role:number,text:string,p:number)=>this.call(b,mix,role,text,p)
    if(b.lost>this.lost)say(1,'中弹！掩护！',5)
    else if(urgent&&!this.urgent)say(0,'中路！拦截！',5)
    else if(threat&&!this.near)say(2,side(threat.x)+'突破！回防！',4)
    else if(b.stolen&&!this.stolen)say(2,'浮筒被抢！守河岸！',4)
    else if(switching&&!this.lock)say(0,b.west?'东桥要开！':'西桥要开！',3)
    else if(b.wave!==this.wave)say(0,'又来一波！接敌！',3)
    else if(b.blocked>this.cover)say(1,'拦住了！',2)
    else if(b.count>this.count)say(1,['击毁！','命中！换目标！','干掉了！'][b.count%3],2)
    else if(b.warning>=0&&b.warning!==this.warning&&(b.time>=this.nextTalk-1||b.nextId===2))say(2,side(b.warning)+'有敌车！',2)
    else if(b.time>=this.nextTalk){const [role,text]=banter[this.chatter++%banter.length];say(role,text,1)}
    this.near=!!threat;this.urgent=urgent;this.lock=switching;this.wave=b.wave;this.count=b.count
    this.lost=b.lost;this.warning=b.warning;this.stolen=b.stolen;this.cover=b.blocked
  }
}
export const radio=new Radio()
