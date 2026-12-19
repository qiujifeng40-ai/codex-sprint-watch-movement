'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const m=new Movement(), canvas=$('#movement'),ctx=canvas.getContext('2d');
const mobile=matchMedia('(max-width:899px)'),reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
const testCtx=document.createElement('canvas').getContext('2d');
const cam={z:1,x:0,y:0,slow:0},target={...cam};
let width,height,dpr,view,selected=null,inspector=null,focused=false,oldFocus;
let dirty=true,layerTarget=null,prevSpeed=1,lastTime=0,noticeTimer,drawCount=0;
const indexIds=Object.keys(parts);
const labels=['表盘','夹板','轮系透视','爆炸视图'], stops=[0,40,75,100];
const pressed=(el,val)=>el.setAttribute('aria-pressed',!!val);
function icon(el,name) {el.querySelector('use').setAttribute('href','#'+name)}
function notice(message,delay=1400){
  clearTimeout(noticeTimer);
  $('#notice').textContent=message;
  $('#notice').classList.add('show');
  noticeTimer=setTimeout(()=>$('#notice').classList.remove('show'),delay);
}

// A short impact excites several damped, inharmonic steel resonances.
// The tick, tock, click and detent use separate buffers, generated once.
class Sound {
  enabled=true;
  context=null;
  ready(){
    if(!window.AudioContext&&!window.webkitAudioContext)return;
    if(!this.context) {
      const Context=window.AudioContext||window.webkitAudioContext;
      const ac=this.context=new Context({latencyHint:'interactive'});
      this.master=ac.createGain();this.master.gain.value=this.enabled?.42:0;
      this.master.connect(ac.destination);
      this.tones=[[4020,6940,9271],[3451,5890,8350],[2410,4704,7437],[1100,2750,5500]].map((freq,j)=>{
        const buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*.066),ac.sampleRate);
        const ch=buf.getChannelData(0);
        for (let i=0;i<ch.length;i++){
          const t=i/ac.sampleRate;
          for(const offset of [0,j===2?.009:.0036]){
            const u=t-offset;if(u<0)continue;
            const hit=(Math.random()-.5)*Math.exp(-u*1430)*.65;
            let tone=0;
            freq.forEach((f,k)=>{tone+=Math.sin(TAU*f*u)*Math.exp(-u*(190+85*k))/(3+k)});
            ch[i]+=(hit+tone)*(offset?.32:.58);
          }
        }return buf;
      });
    }
    if(this.context.state==='suspended')this.context.resume().catch(()=>{});
  }
  emit(j,dt=0){
    if(!this.enabled||this.context?.state!=='running'||document.hidden)return;
    const ac=this.context,node=ac.createBufferSource();
    node.buffer=this.tones[j];node.connect(this.master);
    node.playbackRate.value=j===2?.96+Math.random()*.1:j===3?.67:1;
    node.start(ac.currentTime+dt);
  }
  toggle(){
    this.enabled=!this.enabled;
    if(this.context)this.master.gain.setTargetAtTime(this.enabled?.42:0,this.context.currentTime,.005);
    this.show();
    if(this.enabled)this.emit(3);
  }
  show(){
    icon($('#sound'),this.enabled?'on':'off');
    pressed($('#sound'),this.enabled);
    $('#sound').setAttribute('aria-label',this.enabled?'静音':'开启音效');
  }
}
const audio=new Sound();
audio.show();
for(const type of ['pointerdown','pointerup','keydown','click']){
  document.addEventListener(type,()=>audio.ready(),{capture:true,passive:true});
}
$('#sound').onclick=()=>audio.toggle();

function setSpeed(value) {
  if(value)prevSpeed=value;
  m.speed=value;target.slow=+(prevSpeed===.1);
  pressed($('#slowToggle'),target.slow);
  pressed($('#normalSpeed'),value===1);
  pressed($('#slowSpeed'),value===.1);
  pressed($('#pauseButton'),!value);
  icon($('#pauseButton'),value?'pause':'play');
  $('#pauseButton').setAttribute('aria-label',value?'暂停':'继续');
  dirty=true;
}
$('#pauseButton').onclick=()=>setSpeed(m.speed?0:prevSpeed);
$('#slowToggle').onclick=()=>setSpeed(m.speed===.1?1:.1);
$('#slowSpeed').onclick=()=>setSpeed(.1);
$('#normalSpeed').onclick=()=>setSpeed(1);
function wind(delta,manual=false) {
  const count=m.turn(delta);
  if(count){
    audio.emit(2);
    if(manual)for(let i=1;i<4;i++)audio.emit(2,i*.038);
    else if(count>2)audio.emit(2,.014);
  }
  if(manual||m.power===100)notice(m.power===100?'已上满链 · 48 小时':'已上链 · 约可运行 '+Math.round(m.power*.48)+' 小时');
  dirty=true;
}
function windOnce(){wind(5/.14,true)}
$('#wind').onclick=$('#windHint').onclick=windOnce;
function crownPoint(e){
  return {id:e.pointerId,y:e.clientY,moved:false};
}
let crank=null;
const crownButton=$('#crown');
crownButton.onpointerdown=e=>{
  if(crank||!e.isPrimary)return;
  crank=crownPoint(e);
  crownButton.setPointerCapture(e.pointerId);
};
crownButton.onpointermove=e=>{
  if(crank?.id!==e.pointerId)return;
  const delta=e.clientY-crank.y;
  if(!crank.moved&&Math.abs(delta)<2)return;
  crank.moved=true;crank.y=e.clientY;
  wind(delta);
};
crownButton.onpointerup=e=>{
  if(crank?.id!==e.pointerId)return;
  if(!crank.moved)windOnce();
  crank=null;
};
crownButton.onpointercancel=crownButton.onlostpointercapture=()=>crank=null;
crownButton.onclick=e=>{if(e.detail===0)windOnce()};
function nearestLayer(value){return value<20?0:value<57.5?1:value<87.5?2:3}
function layers(value) {
  const layer=nearestLayer(value);
  if(nearestLayer(m.level)!==layer)audio.emit(3);
  m.level=value;
  $('.scrub').style.setProperty('--fill',value+'%');
  $('.console').dataset.layer=labels[layer];
  $('#layersRange').value=value;
  $('#layersRange').setAttribute('aria-valuetext',labels[layer]+' '+Math.round(value)+'%');
  $$('.levels button').forEach((el,i)=>pressed(el,i===layer));
  $$('.groove i').forEach((el,i)=>el.classList.toggle('past',value>=stops[i]));
  dirty=true;
}
$('#layersRange').oninput=e=>{
  if(target.z>1||focused)resetView();
  layerTarget=null;layers(+e.target.value);
};
$$('[data-level]').forEach(el=>el.onclick=()=>{
  resetView();layerTarget=+el.dataset.level;
});

function bound(z,x,y) {
  const s=Math.min(width/1112,height/1050);
  return {x:clamp(x,-(z-1)*s*514,(z-1)*s*544),y:clamp(y,-(z-1)*s*514,(z-1)*s*514)};
}
function setCamera(z,x,y,jump=false) {
  z=clamp(z,1,4.4);
  Object.assign(target,{z,...bound(z,x,y)});
  if(jump)Object.assign(cam,{z,x:target.x,y:target.y});
  $('#fit').classList.toggle('visible',z>1.001&&!selected);
  pressed($('#focusButton'),focused);
  $('#focusButton span').textContent=focused?'退出聚焦':'聚焦擒纵';
  $('#minusButton').disabled=z<=1;
  dirty=true;
}
function resetView(jump=false){focused=false;setCamera(1,0,0,jump)}
function zoom(z,cx=width/2,cy=height/2){
  const k=clamp(z,1,4.4)/target.z;
  focused=false;
  setCamera(z,target.x*k+(1-k)*(cx-width/2),target.y*k+(1-k)*(cy-height/2));
}
$('#minusButton').onclick=()=>zoom(target.z/1.44);
$('#plusButton').onclick=()=>zoom(target.z*1.44);
$('#fit').onclick=()=>resetView();
function focusEsc(){
  if(focused){resetView();return}
  focused=true;
  if(m.level>75||m.level<65)layerTarget=75;
  const size=Math.min(width/1112,(height-target.slow*37)/1050);
  const z=2.32;
  setCamera(z,(-50*z+30)*size,-191*z*size);
}
$('#focusButton').onclick=focusEsc;
canvas.onwheel=e=>{
  e.preventDefault();
  const box=canvas.getBoundingClientRect();
  zoom(target.z*Math.exp(-e.deltaY*.002),e.clientX-box.left,e.clientY-box.top);
};
const pointers=new Map();
let start,gesture=false;
function pt(e){
  const rect=canvas.getBoundingClientRect();
  return {x:e.clientX-rect.left,y:e.clientY-rect.top};
}
function centerPoint(){
  const [a,b]=pointers.values();
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:a;
}
function beginGesture(){start={...centerPoint(),cam:{...cam}}}
canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,pt(e));beginGesture();gesture=pointers.size>1;
};
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,pt(e));
  const p=centerPoint(),dx=p.x-start.x,dy=p.y-start.y;
  if(Math.hypot(dx,dy)>6)gesture=true;
  if(!gesture)return;
  const c=start.cam,z=clamp(c.z*(p.d&&start.d?p.d/start.d:1),1,4.4),k=z/c.z;
  if(z===1&&pointers.size===1)return;
  focused=false;
  setCamera(z,c.x*k+dx+(1-k)*(start.x-width/2),c.y*k+dy+(1-k)*(start.y-height/2),true);
};
canvas.onpointerup=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  if(pointers.size){beginGesture();return}
  if(!gesture&&view){
    const {x,y}=pt(e),id=closestPart(x,y,view,testCtx);
    if(id)openSheet(id);
    else if(inspector)closeSheet();
  }
};
canvas.onpointercancel=()=>pointers.clear();

function listing(container){
  indexIds.forEach(id=>{
    const b=document.createElement('button');
    b.className='part';b.dataset.id=id;b.setAttribute('aria-label',parts[id][0]);
    b.innerHTML='<canvas aria-hidden="true"></canvas><span>'+(id==='balance'?'摆轮游丝':id==='jewel'?'红宝石':parts[id][0])+'</span>';
    b.onclick=()=>openSheet(id);
    thumbnail(b.firstChild,id);container.append(b);
  });
}
const sheet=$('#sheet'),content=$('#sheetContent');
let returnView=null;
function openSheet(kind) {
  if(!inspector){
    oldFocus=document.activeElement;
    returnView={...target,focused,level:layerTarget??m.level};
  }
  inspector=kind;selected=parts[kind]?kind:null;
  $('body').classList.add('inspecting');
  if(selected){
    const [name,en,p1,p2,role,broken]=parts[selected];
    content.innerHTML='<div class="part-heading"><canvas aria-hidden="true"></canvas><div><h2 id="sheetTitle">'+name+'</h2><small lang="en">'+en+'</small></div></div><div class="params"><span>'+p1+'</span><span>'+p2+'</span></div><h4>它是干什么的？</h4><p>'+role+'</p><h4>坏了会怎样？</h4><p>'+broken+'</p>';
    thumbnail(content.querySelector('canvas'),selected);
    layerTarget=null;
    if(m.level>75||selected==='bridge'&&m.level>48)layers(selected==='bridge'?40:75);
    if(kind==='jewel'&&m.level>58)layers(40);
    if(kind==='bridge'&&m.level<40)layers(40);
    resetView();
  }else if(kind==='all'){
    content.innerHTML='<h2 id="sheetTitle">零件图鉴</h2><div class="catalog"></div>';
    listing(content.lastChild);
  }else{
    content.innerHTML='<h2 id="sheetTitle">动力储存</h2><p>满链可走约 48 小时。上下滑动右侧表冠，或轻点「上链」，就能把发条卷紧。</p><h4>动力耗尽时，机芯会怎样？</h4><p>这里加快了动力消耗，方便观察。试着把动力降到最低，看看摆轮怎样慢慢停下。再次上链，它就会重新起振。</p><div class="sheet-actions"><button id="drain">演示停摆</button><button id="full">上满链</button></div>';
    $('#drain').onclick=()=>{
      closeSheet();resetView();layerTarget=75;m.power=.054;setSpeed(1);notice('动力即将耗尽，请观察摆轮',2700);
    };
    $('#full').onclick=()=>{wind(100/.14,true);closeSheet()};
  }
  $$('#catalog .part').forEach(b=>b.classList.toggle('selected',b.dataset.id===selected));
  $('.veil').hidden=!!selected;
  sheet.hidden=false;sheet.dataset.kind=kind;
  sheet.scrollTop=0;sheet.focus({preventScroll:true});
  positionSelection();dirty=true;
}
function positionSelection(){
  if(!selected)return;
  const area=canvas.getBoundingClientRect();
  const top=sheet.offsetHeight;
  if (mobile.matches) {
    const space=Math.max(165,window.innerHeight-top-area.top);
    $('.stage').style.setProperty('--room',space+'px');
  }
  const available=mobile.matches?Math.min(height,window.innerHeight-top-area.top):height;
  const obj=train.find(t=>t.id===selected)||(selected==='balance'?balance:selected==='fork'?fork:null);
  const size=Math.min(width/1112,height/1050);
  if(obj){
    const r=selected==='fork'?122:obj.r;
    const z=clamp(Math.min(width,available)*.254/(size*r),1.06,2.1);
    setCamera(z,30*size-obj.x*z*size*.75,-obj.y*z*size*.75-(height-available)/2);
  }
}
function closeSheet(){
  sheet.hidden=true;$('.veil').hidden=true;
  $('body').classList.remove('inspecting');
  inspector=selected=null;
  $('.stage').style.removeProperty('--room');
  $$('#catalog .selected').forEach(b=>b.classList.remove('selected'));
  if(returnView){
    focused=returnView.focused;
    setCamera(returnView.z,returnView.x,returnView.y);
    if(m.level!==returnView.level)layerTarget=returnView.level;
    returnView=null;
  }
  oldFocus?.focus({preventScroll:true});
  dirty=true;
}
$('#close').onclick=$('.veil').onclick=closeSheet;
$('#allParts').onclick=()=>openSheet('all');
$('#powerInfo').onclick=$('#hours').onclick=()=>openSheet('power');
let sheetStart=null;
sheet.addEventListener('touchstart',e=>{sheetStart=sheet.scrollTop?null:e.touches[0].clientY},{passive:true});
sheet.addEventListener('touchend',e=>{if(sheetStart!==null&&e.changedTouches[0].clientY-sheetStart>70)closeSheet()},{passive:true});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')inspector?closeSheet():resetView();
  if(e.key==='Tab'&&inspector){
    const controls=[...sheet.querySelectorAll('button')];
    const first=controls[0],last=controls.at(-1);
    if(e.shiftKey&&(document.activeElement===first||document.activeElement===sheet)){last.focus();e.preventDefault()}
    else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}
  }
  if(inspector)return;
  if(e.code==='Space'&&document.activeElement===document.body){e.preventDefault();$('#pauseButton').click()}
  if(e.key==='+'||e.key==='=')zoom(target.z*1.44);
  if(e.key==='-')zoom(target.z/1.44);
});
const phase=$('#phase'),powerText=$('#percent'),hourText=$('#hours span'),bar=$('#meter div');
let prevPercent=-1,prevPhase=-1,prevState='';
function gauges(){
  const power=Math.ceil(m.power);
  if(power!==prevPercent){
    powerText.value=power+'%';
    bar.style.width=power+'%';$('#meter').setAttribute('aria-valuenow',power);
    hourText.textContent=power&&m.power<1.04?'<1 h':Math.round(m.power*.48)+' h';
    prevPercent=power;
  }
  const state=!m.speed?'已暂停':m.power?'28,800 次/时':m.amplitude?'动力耗尽':'已停摆';
  if(state!==prevState){
    $('#vph').textContent=state;$('#run').classList.toggle('stopped',!m.power||!m.speed);
    $('#windHint span').textContent=!m.power?'轻点上链起振':'滑动表冠上链';
    prevState=state;
  }
  const phaseNo=target.slow&&!selected&&m.power?m.phase:-1;
  if(phaseNo!==prevPhase){
    phase.hidden=phaseNo<0;
    if(phaseNo>=0){
      phase.firstElementChild.textContent=phases[phaseNo][0];
      phase.lastElementChild.textContent=phases[phaseNo][1];
    }
    prevPhase=phaseNo;
  }
}
function resize(){
  const rect=canvas.getBoundingClientRect();
  width=rect.width;height=rect.height;dpr=clamp(window.devicePixelRatio,1,3);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  if(focused){focused=false;focusEsc()}
  if(selected)positionSelection();
  dirty=true;
}
function draw(){
  view=renderScene(ctx,m,cam,selected,width,height,dpr);
  const p=project(view.base,541,0);
  const visible=!selected&&cam.z<1.06&&view.split<.22;
  if(!crank)crownButton.hidden=!visible;
  if(visible){
    const x=clamp(p.x,21,width-21);
    const y=p.y;
    const key=x.toFixed(2)+' '+y.toFixed(2);
    if(crownButton.dataset.pos!==key){
      crownButton.dataset.pos=key;
      crownButton.style.left=x+'px';crownButton.style.top=y+'px';
      crownButton.style.height=Math.max(84,view.base.sy*200)+'px';
      crownButton.querySelector('svg').style.height=crownButton.style.height;
      crownButton.querySelector('svg').style.width=Math.max(24,view.base.sy*56)+'px';
    }
  }
  const op=String(1-view.split);
  if($('#guides').style.opacity!==op)$('#guides').style.opacity=op;
  drawCount++;dirty=false;
}
function frame(time){
  const dt=lastTime?Math.min((time-lastTime)/1000,.25):0;
  lastTime=time;
  const prev=m.tick;
  if(m.speed&&(m.amplitude||m.power)){
    m.advance(dt);
    if(m.tick!==prev&&m.power)audio.emit(m.tick%2);
    dirty=true;
  }
  const t=reduceMotion.matches?1:1-Math.exp(-dt*14);
  if(layerTarget!==null) {
    const x=mix(m.level,layerTarget,t);
    if(Math.abs(x-layerTarget)<.08){layers(layerTarget);layerTarget=null}
    else layers(x);
  }
  for(const key of ['z','x','y','slow']){
    if(cam[key]===target[key])continue;
    cam[key]=mix(cam[key],target[key],t);
    if(Math.abs(cam[key]-target[key])<.0005)cam[key]=target[key];
    dirty=true;
  }
  if(dirty){gauges();draw()}
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{lastTime=0});
resize();
prepare(clamp(Math.min(width/1112,height/1050)*dpr*1.55,1.16,1.88));
listing($('#catalog'));layers(0);resetView();gauges();draw();
new ResizeObserver(resize).observe(canvas);
new ResizeObserver(()=>{if(selected)positionSelection()}).observe(sheet);
requestAnimationFrame(frame);
// Read-only instrumentation, including the live projected centres for touch tests.
window.watchMuseum=Object.freeze({
  read(){
    const points={};
    for(const [i,t] of [...train,fork,balance].entries()){
      points[t.id||(i===5?'fork':'balance')]=project(view.train,t.x,t.y);
    }
    return {angles:[...m.angles],swing:m.swing,lever:m.lever,beat:m.beat,steps:m.steps,amplitude:m.amplitude,
      power:m.power,hours:m.power*.48,wind:m.wind,speed:m.speed,level:m.level,layer:labels[nearestLayer(m.level)],
      split:view.split,phase:m.phase,zoom:cam.z,focused,selected,points,frames:drawCount,audio:audio.context?.state||'idle',sound:audio.enabled};
  }
});
