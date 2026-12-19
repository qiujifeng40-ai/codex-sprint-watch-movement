'use strict';
// The XY drawing plane is viewed from the dial. Positive rotations are clockwise.
const TAU = 2 * Math.PI, DEG = Math.PI / 180;
const clamp = (n, a=0, b=1) => Math.min(b, Math.max(a, n));
const ease = (t, a=0, b=1) => { const x=clamp((t-a)/(b-a)); return x*x*(3-2*x) };
const mix = (a,b,t) => a + (b-a)*t;
const pos = (x,y,r) => ({ x,y,r });
const train = [
  {id:'barrel', x:99, y:-180, teeth:88, a0:.07},
  {id:'center', x:0, y:0, teeth:80, pin:11, a0:-.28},
  {id:'third', x:-190, y:-45, teeth:75, pin:10, a0:.31},
  {id:'fourth', x:-205, y:122, teeth:96, pin:10, a0:-.12},
  {id:'escape', x:-87, y:222, teeth:15, pin:6, r:94, a0:0}
];
const balance = pos(154,170,166), esc = train[4], barrel=train[0];
const leverAngle = Math.atan2(balance.y-esc.y,balance.x-esc.x);
const leverLength = Math.hypot(balance.y-esc.y,balance.x-esc.x);
function fromEsc(x,y=0) {
  const c=Math.cos(leverAngle),s=Math.sin(leverAngle);
  return {x:esc.x+x*c-y*s,y:esc.y+x*s+y*c};
}
const fork = {...fromEsc(118), r:46};
// The 84° span between the pallets is 3.5 tooth pitches.  At an
// entry lock the tip lies at -42°, after a 12° step it lies at +42°.
esc.a0=leverAngle+6*DEG;
const winding = {x:281,y:-89,teeth:40}, ratchet={...barrel, teeth:60, a0:.04};
// For each external mesh, the two normalised phases at the pitch point
// add to half a tooth. Each driven pinion is rigidly fixed to its wheel.
function mesh(driver, follower, count) {
  const dx=follower.x-driver.x, dy=follower.y-driver.y;
  const d=Math.atan2(dy,dx), z=driver.teeth, m=2*Math.hypot(dx,dy)/(z+count);
  driver.r=z*m/2;
  follower.pr=count*m/2;
  follower.offset = d+Math.PI-(Math.PI-z*(d-driver.a0))/count;
}
for (let i=1;i<train.length;i++) mesh(train[i-1],train[i],train[i].pin);
mesh(ratchet,winding,winding.teeth);
const parts = {
  barrel:['发条盒','Mainspring Barrel','88 齿','满链 48 小时','像一块能反复充电的机械电池。转动表冠，卷紧里面的钢带。钢带慢慢舒展，就能推着整套齿轮走。','发条断了，上链时就感觉不到阻力。即使刚刚上满链，表也会很快停下。'],
  center:['中心轮','Center Wheel','80 齿 · 11 叶轴','每小时 1 圈','它守在表盘正中，接过发条盒的力，每小时转一圈。套在它轴上的分轮带着分针，走完一整圈就是一小时。','轮齿变形会让传动时紧时松，分针可能在同一个位置反复卡住。'],
  third:['三轮','Third Wheel','75 齿 · 10 叶轴','每 7.5 分钟 1 圈','它像自行车的变速齿盘。小齿轴接住中心轮，大轮片再推动秒轮，一步步把慢悠悠的转动提起速来。','缺一颗齿，动力就可能传不过去。手表走一阵停一阵，轻晃一下又会走。'],
  fourth:['秒轮','Fourth Wheel','96 齿 · 10 叶轴','每分钟 1 圈','小秒针装在它的轴上。它每秒前进八小步，步子小得连在一起，看起来就像指针在平滑地扫过表盘。','轮轴一弯，小秒针就可能蹭到表盘。严重时，整个轮系都会被拖停。'],
  escape:['擒纵轮','Escape Wheel','15 齿 · 6 叶轴','每拍 12°','看它像小靴子一样的轮齿。擒纵叉每放行一次，它就转过半个齿距，轻推一下叉瓦，紧接着又被另一块叉瓦挡住。','齿尖受损会让它漏走或多跳一步。摆轮得不到稳定的推力，手表就会忽快忽慢。'],
  fork:['擒纵叉','Pallet Fork','2 枚红宝石叉瓦','每秒换向 8 次','它是轮系的门卫。摆轮上的圆盘钉拨动叉口，两端的红宝石就轮流拦住、放开擒纵轮，再把推力传回摆轮。','叉瓦松了，轮齿就可能锁不住。你会听到滴答声乱了节奏，甚至突然消失。'],
  balance:['摆轮与游丝','Balance & Hairspring','4 Hz','28,800 次 / 小时','像一架来回荡的秋千。蓝色游丝把转开的摆轮拉回来，擒纵叉每次再轻推一把。摆轮每秒往返四次，定下八个节拍。','游丝一旦受磁，几圈就可能粘在一起。有效长度变短，摆轮来回更快，手表就会越走越快。'],
  bridge:['夹板','Bridge','镀铑黄铜','日内瓦波纹','它像一座跨过齿轮的小桥。桥上的轴承托住轮轴的一端，让各个轮片保持合适的距离，既能咬合又不会互相摩擦。','固定螺丝一松，轮轴就可能歪斜，齿轮开始蹭到夹板，白白耗掉发条的力气。'],
  jewel:['红宝石轴承','Jewel Bearing','合成刚玉','莫氏硬度 9','它给细如发丝的轮轴做了个光滑的窝。小孔托住轴尖，凹槽留住一滴润滑油，轮轴转上千百万圈也不容易磨损。','宝石崩口或润滑油干了，摩擦会变大。摆轮越摆越小，原本能走两天的表可能一天就停。']
};
const phases = [
  ['① 进瓦锁止','进瓦挡住轮齿，等待摆轮回摆'],
  ['② 圆盘钉拨叉','摆轮带动圆盘钉，推开叉口'],
  ['③ 释放与传冲','轮齿滑过叉瓦，给摆轮一推'],
  ['④ 出瓦锁止','出瓦接住下一齿，轮系再次停住'],
  ['② 圆盘钉拨叉','圆盘钉回摆，带动叉口反向'],
  ['③ 释放与传冲','擒纵轮再走半个齿距']
];
class Movement {
  constructor() {
    this.power=75; this.speed=1; this.beat=0; this.level=0; this.amplitude=1;
    this.wind=0; this.clicks=0; this.crown=0; this.coast=0;
    this.evaluate();
  }
  advance(dt) {
    const sec=dt*this.speed, running=Math.min(sec,this.power/0.012);
    if (running>0) {
      this.beat+=running*8;
      this.power=Math.max(0,this.power-running*.012);
      if (this.power<1e-8) this.power=0;
      this.amplitude = mix(this.amplitude,.44+.56*ease(this.power,0,.06),1-Math.exp(-running*6));
    }
    if(!this.power) {
      this.coast+=(sec-running)*8;
      this.amplitude*=Math.exp(-(sec-running)*2.45);
      if (this.amplitude<.002) this.amplitude=0;
    }
    this.evaluate();
  }
  turn(delta) {
    const added=Math.min(100-this.power, Math.abs(delta)*.14);
    if (!this.power && added>0) {
      this.coast=0;
      this.beat = Math.round(this.steps)+.04;
    }
    this.power+=added;
    this.crown+=delta;
    this.wind+=added*.06*TAU;
    const before=this.clicks;
    this.clicks=Math.floor(this.wind/TAU*ratchet.teeth);
    this.evaluate();
    return this.clicks-before;
  }
  evaluate() {
    const b=Math.floor(this.beat), f=this.beat-b, back=b%2;
    this.phase=f<.305 ? (back?3:0) : f<.486 ? (back?4:1) : f<.68 ? (back?5:2) : (back?0:3);
    this.steps=b+ease(f,.475,.552);
    this.tick=Math.floor(this.beat+.5);
    this.swing=this.amplitude ? -Math.sin(Math.PI*(this.beat+this.coast-.5))*4.42*this.amplitude : 0;
    this.lever=(back?1:-1)*(1-2*ease(f,.464,.536))*5.3*DEG;
    const a=-this.steps*TAU/30;
    const angles=[0,0,0,0,a];
    for(let i=4;i>0;i--) angles[i-1]=-angles[i]*train[i].pin/train[i-1].teeth;
    this.angles=angles;
  }
}
