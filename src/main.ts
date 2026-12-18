import {Battle,DT,levels,survivalIndex,weapon,type UpgradeChoice} from './game.ts'
import {View} from './view.ts'
import {drawWeather,wind} from './weather.ts'
import {applyTerrain} from './terrain.ts'
const el=(id:string)=>document.getElementById(id)!
let state='home',stage=0,players=1,assist=false,mute=false,ready=false
let b:Battle,view:View,audio:AudioContext|undefined
const held=new Set<string>(), taps=new Set<string>()
const keys=[['KeyW','KeyD','KeyS','KeyA','KeyJ','KeyK','KeyE'],['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Enter','ShiftRight','Slash']]
import {radio,toggleRadio} from './radio.ts'
import {BattleAudio} from './impact.ts'
let mix:BattleAudio|undefined
function tone(type:string){if(audio&&!mute)(mix??=new BattleAudio(audio)).play(type)}
function buttons(parent:string,items:[string,()=>void][]){el(parent).replaceChildren(...items.map(([label,fn])=>{const btn=document.createElement('button');btn.textContent=label;btn.setAttribute('aria-label',label);btn.onclick=()=>{btn.blur();fn()};return btn}))}
function modal(k:string,title:string,info:string,items:[string,()=>void][]){held.clear();taps.clear();el('overlay').hidden=false;el('kicker').textContent=k;document.querySelector('h2')!.textContent=title;el('details').textContent=info;buttons('actions',items)}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{el('fullscreen').textContent=el('expand').textContent='请按 F11'}
}
el('fullscreen').onclick=el('expand').onclick=fullscreen
document.addEventListener('fullscreenchange',()=>{el('fullscreen').textContent=el('expand').textContent=document.fullscreenElement?'退出全屏':'全屏'})
function home(){if(stage===survivalIndex)stage=0;state='home';el('overlay').hidden=true;el('home').hidden=false;held.clear();taps.clear();buttons('start',[['单人出车',()=>begin(1)],['双人出车',()=>begin(2)],['选站 · '+station(stage),selectStation],['无尽生存',survival]])}
function station(i:number){return i===survivalIndex?'无尽生存':String(levels[i].num).padStart(2,'0')+'　'+levels[i].name}
function records(n:number,save=false){
 try{
  const key=`nightshift:best:${n}:${assist}`,r=JSON.parse(localStorage.getItem(key)||'[0,0,0]')
  if(save){r[0]=Math.max(r[0],b.wave+1);r[1]=Math.max(r[1],b.count);r[2]=Math.max(r[2],b.score);localStorage.setItem(key,JSON.stringify(r))}
  return `${n}P 纪录　${r[0]} 波 / ${r[1]} 击毁 / ${r[2]} 分`
 }catch{return '本机未开启纪录保存'}
}
function survival(){
 state='select';modal('ENDLESS / 08','最后的防线',`守住信号机。每 3 波有精英，每 5 波迎战摆渡人。\n红线亮起就离开铁轨，远离油桶再开炮。\n波间有 15 秒整备，装备跨波保留。\n${records(1)}\n${records(2)}`,[['单人挑战',()=>{stage=survivalIndex;begin(1)}],['双人挑战',()=>{stage=survivalIndex;begin(2)}],['返回车站',home]])
}
function restMenu(){
 state='rest';radio.stop();mix?.weather(0);mix?.drive(0);last=performance.now()
 const shop:[string,()=>void][]=[['继续迎战',leaveRest]]
 const goods:[string,'ammo'|'repair'|'turret',number][]=[['全队爆破弹 +3','ammo',2],['基地护盾 +1','repair',3],['下波支援炮塔','turret',5]]
 for(const [label,id,cost] of goods)shop.push([id==='turret'&&b.turret?'炮塔已部署':`${label} · ${cost} 件`,()=>{if(b.buy(id)){tone('pickup');restMenu()}}])
 shop.push(['退出挑战并结算',()=>{b.result='主动撤离';finish()}])
 modal('FIELD SERVICE',`第 ${b.wave+1} 波守住了`,`可用零件 ${b.credits}　·　余款保留　·　得分 ${b.score}\n${b.wave%5===3?'下一波：摆渡人。击靶封桥可让它搁浅。':'整备结束自动出发，空格可提前迎战。'}`,shop)
 goods.forEach(([,id,cost],i)=>{(el('actions').children[i+1] as HTMLButtonElement).disabled=b.credits<cost||!!(id==='turret'&&b.turret)})
}
function leaveRest(){b.nextWave();resume()}
function selectStation(){state='select';modal('NIGHT ROUTE','选择车站','选择后返回出车台，可单人或双人出发。',levels.slice(0,survivalIndex).map((level,i)=>[station(i)+' · '+level.scene,()=>{stage=i;home()}]))}
function begin(n:number){players=n;start()}
function start(){if(!ready)return;audio??=new AudioContext();void audio.resume();b=new Battle(stage,players,assist);applyTerrain();drawWeather(0,true);el('home').hidden=true;resume();render()}
function resume(){held.clear();taps.clear();el('overlay').hidden=true;state='play';last=performance.now();acc=0}
function pause(){if(state!=='play')return;radio.stop();mix?.weather(0);mix?.drive(0);state='pause';modal('PAUSED','暂停调度',b.level.brief+'\n'+b.kits.slice(0,players).map((k,i)=>`${i+1}P · ${weapon(k)}　${[...k].join(' / ')||'驶过青色部件自动装备'}`).join('\n')+'\n双联 + 速装 → 四联速射　散射 + 冰芯 → 极寒风暴\n穿甲可贯穿两辆车，重复部件换爆破弹。',[['继续战斗',resume],['重新出车',start],[b.endless?'退出挑战并结算':'返回车站',()=>{if(b.endless){b.result='主动撤离';finish()}else home()}]])}
function offerUpgrade(){
 if(state!=='play'||!b.upgradePending)return
 state='upgrade';radio.stop();mix?.weather(0);mix?.drive(0)
 const pool:[UpgradeChoice,string][]=[['piercer','火力 +1 · 爆破弹 +2'],['field','装甲一层 · 无敌 2 秒'],['reserve','信号机护盾 +1']]
 if(b.boost<1.9)pool.push(['overdrive','移速 +'+Math.min(.55,1.9-b.boost).toFixed(2)])
 if(b.tanks.some(t=>t.enemy))pool.push(['emp','敌车停机 5 秒'])
 const offers:[string,()=>void][]=[]
 while(offers.length<3){const [id,label]=pool.splice(Math.floor(Math.random()*pool.length),1)[0];offers.push([`${offers.length+1}　${label}`,()=>chooseUpgrade(id)])}
 modal('FIELD PROMOTION','战术升级','战斗已暂停。按 1 / 2 / 3 或点击选择一项，全队生效。',offers)
}
function chooseUpgrade(choice:UpgradeChoice){b.upgrade(choice);if(b.rest)restMenu();else resume()}
function finish(){
 state='end';const won=b.result==='通行', next=stage+1
 const actions:[string,()=>void][]=[['重新出车',start],['返回车站',home]]
 if(b.endless){modal('LAST STAND',`坚守至第 ${b.wave+1} 波`,`${b.result} · 击毁 ${b.count} · 得分 ${b.score}\n${records(players,true)}`,actions);return}
 if(won&&next<survivalIndex)actions.unshift(['下一站 · '+station(next),()=>{stage=next;start()}])
 const summary=won?(b.level.num===6?(b.stolen?'浮筒被敌车夺走，专项章未获得。':'获得专项章 · 未让敌车夺走浮筒'):'汽笛响了。下一座站，等我们。'):'守住信号机前的砖墙，注意拦截敌弹。'
 modal(won?'SIGNAL CLEAR':'SIGNAL LOST',won?'列车已放行':b.result,`击毁 ${b.count} 辆　　得分 ${b.score}　　损失 ${b.lost} 辆\n${summary}`,actions)
}
el('pause').onclick=pause;el('audio').onclick=()=>{mute=!mute;el('audio').textContent='声音　'+(mute?'关':'开')};el('assist').onclick=()=>{assist=!assist;el('assist').textContent='辅助　'+(assist?'开':'关')}
el('help').onclick=()=>{state='help';modal('FIELD MANUAL','操作说明','1P　WASD 移动，单人也可用方向键，空格或 J 开火，K 标记\n2P　方向键移动，回车开火，右 Shift 标记\n爆破弹：1P 按 E，2P 按 /。共享普通炮冷却，命中炸伤附近敌车。\n驶过青色部件自动装备，敌车也能抢。暂停可查组合。\n每 4 点经验随机三选一。暗泥减速，摆渡人搁浅或卸甲时可攻击。\n双闸口：射击同心靶换桥。双箭头通行，横杠封闭。\n浮筒可渡水，敌车也能抢。\n按住连续射击，Esc 暂停，R 切换电台。炮弹可以互相抵消。\n砖墙两炮击穿，钢箱不可破坏。守住下方的信号机。\n辅助模式降低敌弹速度，信号机可抵挡一次攻击。',[['返回车站',home]])}
window.addEventListener('keydown',e=>{if(e.repeat||state==='blast')return;if(state==='rest'&&e.code==='Escape'){e.preventDefault();return}if(state==='upgrade'){if(/^(Digit|Numpad)[123]$/.test(e.code))document.querySelector<HTMLButtonElement>(`#actions button:nth-child(${e.code.slice(-1)})`)?.click();return}if(state==='play'&&e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){toggleRadio();b.tell(el('comms').textContent!,1.2);return}if(e.code==='KeyF'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){void fullscreen();return}if(e.code==='Escape'){if(state==='pause')resume();else if(state==='play')pause();else home();return}if(state==='play'&&(e.code==='Space'||keys.flat().includes(e.code))){e.preventDefault();held.add(e.code);taps.add(e.code)}else if((e.code==='Space'||e.code==='Enter')&&!(document.activeElement instanceof HTMLButtonElement)){e.preventDefault();document.querySelector<HTMLButtonElement>(state==='home'?'#start button':'#actions button')?.click()}})
window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',pause)
function read(){return keys.map((row,i)=>{
 const arrows=players===1&&i===0
 const direction=(code:string)=>{const d=row.slice(0,4).indexOf(code);return d<0&&arrows?keys[1].slice(0,4).indexOf(code):d}
 const k=[...held,...taps].reverse().find(code=>direction(code)>=0)
 return {dir:k?direction(k):-1,special:taps.has(row[6]),fire:held.has(row[4])||taps.has(row[4])||(row===keys[0]&&(held.has('Space')||taps.has('Space'))),mark:held.has(row[5])||taps.has(row[5])}})}
function set(id:string,t:string){if(el(id).textContent!==t)el(id).textContent=t}
function render(){view.draw(b);set('station',station(b.stage));set('wave',b.endless?`第 ${b.wave+1} 波 · ${b.credits} 零件`:`第 ${b.wave+1} 波 / 共 ${b.level.waves.length} 波`);set('enemy',`剩余敌车　${b.remaining}　经验 ${b.xp}/${b.nextUpgrade}`);set('p1',`1P　${'◆ '.repeat(b.lives[0])||'离场'}　E 爆破 ×${b.ammo[0]}`);set('p2',players===2?`2P　${'◆ '.repeat(b.lives[1])||'离场'}　/ 爆破 ×${b.ammo[1]}`:`得分　${String(b.score).padStart(5,'0')}`);set('signal',b.freeze>0?`停机 ${b.freeze.toFixed(1)}s`:b.shields?`护盾 ×${b.shields}`:'信号正常');set('notice',b.notice>0?b.message:'');for(const sound of b.sounds.splice(0))tone(sound)
 set('kit1',b.kits[0].size?weapon(b.kits[0]):'');set('kit2',players===2&&b.kits[1].size?weapon(b.kits[1]):'')
 radio.update(b,mute?undefined:mix)
 mix?.weather(mute||b.result?0:wind*(el('radio').hidden?1:.55))
 const crew=b.tanks.filter(t=>!t.enemy)
 mix?.drive(mute||b.result||!crew.length?0:crew.some(t=>t.moving)?2:1)
}
let last=0,acc=0
function frame(now:number){requestAnimationFrame(frame);if(state==='rest'){
 const elapsed=!document.hidden&&document.hasFocus()?Math.max(0,(now-last)/1000):0
 last=now;if(elapsed>=b.rest){leaveRest();return}
 b.rest-=elapsed;set('kicker',`战地整备　/　${Math.ceil(b.rest)} 秒`);return
 }if(state==='blast'){const tail=(now-last)/1000;view.draw(b,tail);if(tail>=.65)finish();return}if(state!=='play')return;const delta=Math.min(.2,(now-last)/1000);drawWeather(delta);acc+=delta;last=now;while(acc>=DT&&!b.result){b.step(read());taps.clear();acc-=DT;if(b.upgradePending||b.rest)break}render();if(b.upgradePending&&!b.result){offerUpgrade();return}if(b.rest){restMenu();return}if(b.result){if(b.fx.some(f=>f.type==='boom'&&b.time-f.time<.2))state='blast';else finish()}}
async function init(){try{el('start').textContent='正在整备车辆…';view=new View();await view.load();ready=true;home();requestAnimationFrame(frame)}catch(e){console.error(e);el('start').textContent='加载失败，请检查网络并开启 WebGL 2 后刷新。'}}
void init()
