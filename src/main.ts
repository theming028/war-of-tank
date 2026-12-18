import {Battle,DT} from './game.ts'
import {View} from './view.ts'
const el=(id:string)=>document.getElementById(id)!
let state='home',stage=0,players=1,assist=false,mute=false,ready=false
let b:Battle,view:View,audio:AudioContext|undefined
const held=new Set<string>(), taps=new Set<string>()
const keys=[['KeyW','KeyD','KeyS','KeyA','KeyJ','KeyK'],['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Enter','ShiftRight']]
function tone(type:string){if(!audio||mute)return;const a=audio,t=a.currentTime,o=a.createOscillator(),g=a.createGain();const hz=({fire:158,enemyFire:120,brick:280,metal:790,spawn:490,boom:100,cancel:1300} as Record<string,number>)[type]??660;const len=type==='boom'?.42:.12;o.type=hz>400?'sine':'triangle';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(type==='spawn'?860:hz*.18,t+len);g.gain.setValueAtTime(hz>400?.11:.28,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(a.destination);o.start();o.stop(t+len)}
function buttons(parent:string,items:[string,()=>void][]){el(parent).replaceChildren(...items.map(([label,fn])=>{const btn=document.createElement('button');btn.textContent=label;btn.onclick=()=>{btn.blur();fn()};return btn}))}
function modal(k:string,title:string,info:string,items:[string,()=>void][]){held.clear();taps.clear();el('overlay').hidden=false;el('kicker').textContent=k;document.querySelector('h2')!.textContent=title;el('details').textContent=info;buttons('actions',items)}
function home(){state='home';el('overlay').hidden=true;el('home').hidden=false;held.clear();taps.clear();buttons('start',[['单人出车',()=>begin(1)],['双人出车',()=>begin(2)]])}
function begin(n:number){players=n;start()}
function start(){if(!ready)return;audio??=new AudioContext();void audio.resume();b=new Battle(stage,players,assist);el('home').hidden=true;resume();render()}
function resume(){held.clear();taps.clear();el('overlay').hidden=true;state='play';last=performance.now();acc=0}
function pause(){if(state!=='play')return;state='pause';modal('PAUSED','暂停调度',b.level.brief,[['继续战斗',resume],['重新出车',start],['返回车站',home]])}
function finish(){state='end';const won=b.result==='通行';modal(won?'SIGNAL CLEAR':'SIGNAL LOST',won?'列车已放行':b.result,`击毁 ${b.count} 辆　　得分 ${b.score}　　损失 ${b.lost} 辆\n${won?'汽笛响了。下一座站，等我们。':'先守住中央射线，别让敌弹击穿信号机。'}`,[['重新出车',start],['返回车站',home]])}
el('pause').onclick=pause;el('audio').onclick=()=>{mute=!mute;el('audio').textContent='声音　'+(mute?'关':'开')};el('assist').onclick=()=>{assist=!assist;el('assist').textContent='辅助　'+(assist?'开':'关')}
el('help').onclick=()=>{state='help';modal('FIELD MANUAL','操作说明','1P　W A S D 移动，J 开火\n2P　方向键移动，回车开火\n按住连续射击，Esc 暂停。炮弹可以互相抵消。\n砖墙两炮击穿，钢箱不可破坏。守住下方的信号机。\n辅助模式降低敌弹速度，信号机可抵挡一次攻击。',[['返回车站',home]])}
window.addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'){if(state==='pause')resume();else if(state==='play')pause();else home();return}if(state==='play'&&keys.flat().includes(e.code)){e.preventDefault();held.add(e.code);taps.add(e.code)}else if((e.code==='Space'||e.code==='Enter')&&!(document.activeElement instanceof HTMLButtonElement)){e.preventDefault();document.querySelector<HTMLButtonElement>(state==='home'?'#start button':'#actions button')?.click()}})
window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',pause)
function read(){return keys.map(row=>{const k=[...held,...taps].reverse().find(key=>row.slice(0,4).includes(key));return {dir:k?row.indexOf(k):-1,fire:held.has(row[4])||taps.has(row[4]),mark:held.has(row[5])}})}
function set(id:string,t:string){if(el(id).textContent!==t)el(id).textContent=t}
function render(){view.draw(b);set('station',`${String(stage+1).padStart(2,'0')}　${b.level.name}`);set('wave',`第 ${b.wave+1} 波 / 共 ${b.level.waves.length} 波`);set('enemy',`剩余敌车　${b.remaining}`);set('p1',`1P　${'◆ '.repeat(b.lives[0])||'离场'}`);set('p2',players===2?`2P　${'◆ '.repeat(b.lives[1])||'离场'}`:`得分　${String(b.score).padStart(5,'0')}`);set('signal',b.shields?'护盾就绪':'信号正常');set('notice',b.notice>0?b.message:'');for(const sound of b.sounds.splice(0))tone(sound)}
let last=0,acc=0
function frame(now:number){requestAnimationFrame(frame);if(state!=='play')return;acc+=Math.min(.2,(now-last)/1000);last=now;while(acc>=DT&&!b.result){b.step(read());taps.clear();acc-=DT}render();if(b.result)finish()}
async function init(){try{el('start').textContent='正在整备车辆…';view=new View();await view.load();ready=true;home();requestAnimationFrame(frame)}catch(e){console.error(e);el('start').textContent='加载失败，请检查网络并开启 WebGL 2 后刷新。'}}
void init()
