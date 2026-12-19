'use strict';
// All metal parts are painted at their own pivot and cached. One model unit
// corresponds to 1/1000 of the case diameter. No image textures are loaded.
let g, quality=1.4, seed=173;
const sprites=new Map();
const random=() => (seed=(seed*1664525+1013904223)>>>0)/4294967296;
const steel=['#536079','#fbffff','#94a6b9','#242e3d','#e7eef5','#fffefa','#616e82','#b0b9ca','#303844','#f8fcff','#959eaa','#404c5d','#dce5ec','#fcffff','#626e82','#536079'];
const gilt=['#8d501c','#ffd682','#fff3bf','#b66921','#f8b74a','#fff6ca','#a66422','#e4a34a','#fff1b3','#eea947','#835022','#ffe097','#fff6ca','#cc8530','#8d501c'];
const copper=['#9c481a','#eca85e','#fff0ac','#ab4c18','#ffca7e','#f1a858','#7a3616','#ffbd71','#ffe6a9','#b55624','#9c481a'];
const blue=['#00112d','#096fc8','#6fbafa','#154db7','#001d72','#090e37','#2b85e3','#082661','#00112d'];
const darkMetal=['#101720','#68798b','#263445','#131820','#5d6e82','#2b3745','#091019','#454e62','#101720'];
const mirror=['#0e131c','#fff','#b7c2ce','#75849a','#e6ecf5','#fff','#374454','#161f2c','#7c94aa','#fcfcff','#586173','#192534','#d7e2ee','#fbffff','#46586d','#0e131c'];
const lip=['#fff','#f7fafb','#566378','#17202d','#708092','#eef6fd'];
const goldLip=['#fff9e0','#ffe799','#a26625','#542509','#e2943a','#fff5b4'];
function withStops(grad,colors) {
  colors.forEach((s,i)=>typeof s==='string'?grad.addColorStop(i/(colors.length-1),s):grad.addColorStop(...s));
  return grad;
}
function linear(x,y,X,Y,colors){return withStops(g.createLinearGradient(x,y,X,Y),colors)}
function cone(pal=steel,a=-.13,x=0,y=0){return withStops(g.createConicGradient(a,x,y),pal)}
function radial(x,y,r,colors,dx=0,dy=0){return withStops(g.createRadialGradient(x+dx,y+dy,0,x,y,r),colors)}
function save(x=0,y=0,a=0){g.save();g.translate(x,y);if(a)g.rotate(a)}
function end(){g.restore()}
function path(d){return typeof d==='string'?new Path2D(d):d}
function disk(r,x=0,y=0){const p=new Path2D();p.arc(x,y,r,0,TAU);return p}
function ring(r,ri){const p=disk(r);p.moveTo(ri,0);p.arc(0,0,ri,0,TAU,true);return p}
function paint(d,f,s,w=1){
  const p=path(d);
  if(f){g.fillStyle=f;g.fill(p,'evenodd')}
  if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}
  return p;
}
function circle(r,f,s,w=1,x=0,y=0){return paint(disk(r,x,y),f,s,w)}
function stroke(d,s,w){paint(d,null,s,w)}
function line(x,y,X,Y,s,w=1){const p=new Path2D();p.moveTo(x,y);p.lineTo(X,Y);stroke(p,s,w)}
function clip(p){g.clip(path(p),'evenodd')}
function dot(x,y,r,col){circle(r,col,null,0,x,y)}
function glow(x,y,r,colors){dot(x,y,r,radial(x,y,r,colors))}
function arc(x,y,r,s,e,c,w){const p=new Path2D();p.arc(x,y,r,s,e);stroke(p,c,w)}
function caption(str,x,y,font,c,align='center'){
  g.fillStyle=c;g.font=font;g.textBaseline='middle';g.textAlign=align;g.fillText(str,x,y);
}
function engraving(str,r,a,size,gap,reverse=false,light=false){
  const dir=reverse?-1:1;
  save(0,0,a-(str.length-1)*gap*dir/2);
  for(const ch of str){
    save(0,-r,reverse?Math.PI:0);
    caption(ch,0,1.35,size+'px Georgia,serif',light?'#020204':'#fff9');
    caption(ch,0,0,size+'px Georgia,serif',light?'#ffe8b5':'#293140');
    end();g.rotate(dir*gap);
  }end();
}
function cached(id,w,h,draw,shadow=0,res=quality) {
  const canvas=document.createElement('canvas'),pad=shadow?Math.ceil(shadow*2.8):1;
  const width=w+pad*2,height=h+pad*2;
  canvas.width=Math.ceil(width*res);canvas.height=Math.ceil(height*res);
  const prev=g;g=canvas.getContext('2d');
  g.translate(canvas.width/2,canvas.height/2); g.scale(res,res);
  g.lineJoin='round';g.lineCap='round';draw();
  if(shadow){
    g.resetTransform();g.globalCompositeOperation='destination-over';
    g.shadowColor='#010207e0';g.shadowBlur=shadow*res;g.shadowOffsetY=shadow*res*.9;
    g.drawImage(canvas,0,0);g.shadowBlur=g.shadowOffsetY=0;
  }
  sprites.set(id,{canvas,w:canvas.width/res,h:canvas.height/res});
  g=prev;
}
function put(id,x=0,y=0,a=0,scale=1) {
  const {canvas,w,h}=sprites.get(id);
  save(x,y,a);if(scale!==1)g.scale(scale,scale);g.drawImage(canvas,-w/2,-h/2,w,h);end();
}
// Circular satin finish, hairline cuts and reflections.
function brushing(p,r,n=350,amount=.18,radialBrush=false) {
  save();clip(p);
  for(let i=0;i<n;i++){
    const a=random()*TAU;
    g.globalAlpha=amount*random();
    const col=random()>.52?'#fffef1':'#160e0b';
    if(radialBrush)line(0,0,Math.cos(a)*r*1.45,Math.sin(a)*r*1.45,col,.3+random()*1.2);
    else arc(0,0,random()*r,a,a+random()*2.7,col,random()+.35);
  }
  end();
}
function lathe(r,r0,pal,offset=0,width=1.2){
  paint(ring(r,r0),cone(pal,offset));
  circle(r,null,'#000a',width);circle(r0,null,'#0009',width);
  circle(r-width,null,'#fffff685',width*.8);
  circle(r0+width,null,'#fffffa7d',width*.64);
}
function jewel(x,y,r) {
  save(x,y);g.scale(r/30,r/30);
  circle(33,'#06080dcf');circle(31,cone(mirror));
  circle(28,cone(gilt,-.9),'#37230c',1.5);
  circle(22,cone(goldLip),'#fff3ae',1.2);
  circle(18,'#51162a','#39131c',1.9);
  circle(16.8,radial(0,0,17,['#300021','#9e0034','#fb1360','#ff7dab','#64001c'],-3,-6));
  circle(14,cone(['#ce003f','#ff357c','#6a0017','#340219','#bd003e','#ff445b','#ff9faf','#ce003f'],-.2));
  circle(9,'#620023','#ff508c',1.3);
  circle(6,cone(steel),'#2a0710',1.6);
  circle(3.4,'#2f1a29');dot(-1.3,-1.7,1.6,'#ffe9f2');
  arc(0,0,12.5,3.55,4.8,'#ffd8ed',2.1);
  dot(-8,-8,2,'#fff');
  arc(0,0,13,.22,1.98,'#ff1c68',2);
  end();
}
function screw(x,y,r=16,a=.46,pal=blue) {
  save(x,y);g.scale(r/16,r/16);
  circle(20,linear(-10,-16,8,17,['#202834','#070b14','#feffff']));
  circle(17.2,'#040c19');
  circle(15.9,cone(pal,-.3),'#121b2a',1);
  circle(13.2,cone(pal,.22),'#7dcaff88',.9);
  arc(0,0,14.7,3.44,5.12,'#f4fcfe',1.05);
  save(0,0,a);
  g.lineCap='butt';line(-14,1.3,14,1.3,'#c4edff',3.8);
  line(-14,-.45,14,-.45,'#020819',3.9);line(-12,-1.85,12,-1.85,'#00030c',1);
  end();end();
}
// Involute flanks from base to tip. The pinion shares its parent's module.
// Clipping at the base circle leaves room for the root fillet on low leaf counts.
function teeth(r,z,small=false) {
  const p=new Path2D(),m=2*r/z,step=TAU/z,alpha=(small?24:20)*DEG;
  const rb=r*Math.cos(alpha),root=r-m*(small?1.02:1.16),tip=r+m*(small?.81:.92);
  const inv=t=>Math.tan(t)-t;
  const flank=R=>Math.max(.045*step,.244*step+inv(alpha)-inv(Math.acos(Math.min(1,rb/R))));
  const base=Math.max(root+.18*m,rb);
  function pt(R,t,first){p[first?'moveTo':'lineTo'](R*Math.cos(t),R*Math.sin(t))}
  for(let i=0;i<z;i++){
    const a=i*step;
    pt(root,a-.5*step,!i);pt(root,a-.345*step);
    for(let k=0;k<=4;k++){const R=mix(base,tip,k/4);pt(R,a-flank(R))}
    for(let k=4;k>=0;k--){const R=mix(base,tip,k/4);pt(R,a+flank(R))}
    pt(root,a+.345*step);
  }p.closePath();return p;
}
function cutSpokes(p,r0,r1,n,w,slant=0) {
  for(let i=0;i<n;i++){
    const gap=TAU/n, a=gap*i,b=a+gap;
    const A=a+w/r0, B=b-w/r0, C=b-w/r1+slant,D=a+w/r1+slant;
    const v=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
    p.moveTo(...v(r0,A));p.arc(0,0,r0,A,B);
    p.bezierCurveTo(...v(r0+9,B+.12),...v(r1-13,C),...v(r1-6,C));
    p.quadraticCurveTo(...v(r1,C),...v(r1,C-6/r1));
    p.arc(0,0,r1,C-6/r1,D+6/r1,true);
    p.quadraticCurveTo(...v(r1,D),...v(r1-6,D));
    p.bezierCurveTo(...v(r1-13,D),...v(r0+9,A-.12),...v(r0,A));p.closePath();
  }return p;
}
function clubWheel(){
  const p=new Path2D(),step=TAU/15;
  for(let i=0;i<15;i++){
    const a=i*step;
    const v=(r,t)=>[r*Math.cos(t+a),r*Math.sin(t+a)];
    if(!i)p.moveTo(...v(72,-.18));else p.lineTo(...v(72,-.18));
    p.lineTo(...v(88,-.064));p.lineTo(...v(94,-.088));p.lineTo(...v(94,.04));
    p.lineTo(...v(78,.006));p.quadraticCurveTo(...v(72,.002),...v(72,.08));
  }p.closePath();
  return cutSpokes(p,19,64,5,5,.08);
}
function relief(p,fill,edge,base='#5b3011',depth=4,bevel=2.4) {
  save(0,depth);paint(p,base,'#090b0edb',1.3);end();
  save(0,depth*.55);paint(p,base,edge,bevel*.65);end();
  paint(p,fill,edge,bevel);
  save();clip(p);stroke(p,'#1b11134f',bevel*2.5);stroke(p,edge,bevel*1.45);end();
}
function wheel(t,i){
  const r=t.r,pal=i===2?copper:gilt;
  const outline=i===4?clubWheel():cutSpokes(teeth(r,t.teeth),32,r-21,i===3?6:5,8,i===2?.065:0);
  const bevel=linear(-r,-r,r,r,goldLip);
  relief(outline,cone(pal,.64),bevel,'#6f380d',4.8,1.9);
  brushing(outline,r,480,.16);
  if(i!==4) {
    circle(r-14,null,'#704017',1.1);circle(r-15.6,null,'#fff5bd',1);
    circle(r-20.6,null,cone(goldLip),2.5);
  }
  circle(i===4?17:27,cone(goldLip),'#633414',1.4);circle(i===4?14:23,cone(pal));
  circle(i===4?8:16,'#231913',cone(steel),2);
}
function pinion(t){
  const p=teeth(t.pr,t.pin,true);
  relief(p,cone(steel,-1),cone(lip),'#24202a',3,1.15);
  circle(t.pr*.52,cone(gilt),'#383032',1);
}
function barrelBody(){
  const r=barrel.r,outline=teeth(r,barrel.teeth);
  relief(outline,cone(gilt,-.3),cone(goldLip),'#5d3915',6,1.8);
  brushing(outline,r,710,.24);
  lathe(r-12,r-24,copper,.65);
  circle(r-24,radial(0,0,r-24,['#010712','#4c5662','#141c24','#070a11']),'#271701',3);
  for(let i=0;i<12;i++){
    save(0,0,TAU*i/12);
    dot(0,r-17,2.1,'#fff3c4');dot(0,r-18,2,'#654124');end();
  }
}
function mainspring(power,wind) {
  const p=new Path2D(), fraction=power/100;
  const count=9+fraction*6;
  // The inner end is keyed to the arbor, while the outer end stays at the drum.
  for(let i=0;i<=650;i++){
    const u=i/650,a=TAU*(u-1)*count+.2;
    const r=28+125*(u+(.54-fraction*.86)*u*(1-u));
    p[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
  }
  stroke(p,'#020710',7);stroke(p,cone(['#505970','#f3f5ff','#666a72','#191f28','#b1c4d5','#c6cdda','#3d4350','#cddce0','#505970'],.41),4.7);
  save(0,-1.5);stroke(p,'#eaf7ff78',1.15);end();
  lathe(32,19,gilt,.8);screw(0,0,16,wind);
}
// Slow discharge changes the spring by less than a pixel per second.
// Keep its surface until winding or a visible change invalidates it.
let lastCoil=NaN;
function drumSpring(m){
  const bucket=Math.round(m.power*100);
  if(lastCoil!==bucket){
    cached('spring',322,322,()=>mainspring(m.power,-m.wind));
    lastCoil=bucket;
  }
  put('spring');
}
function windWheel(obj,isRatchet){
  const r=isRatchet?obj.r:obj.pr;
  const outline=teeth(r,obj.teeth);
  if(isRatchet)cutSpokes(outline,38,r-18,6,9,.1);
  relief(outline,cone(steel),cone(mirror),'#353b4b',4,1.7);
  brushing(outline,r,940,.27,true);
  lathe(r-10,r-14,steel,.6,1);
  lathe(r*.5,r*.5-4,mirror,.73,1);
  if(!isRatchet){
    lathe(35,26,gilt,.2);
    for(let i=0;i<3;i++){save(0,0,TAU*i/3);circle(5,'#182135','#ccd7e7',1.2,0,48);end()}
  }
  screw(0,0,isRatchet?22:20,-.53);
}
function makeBalance(){
  const p=ring(164,143);
  relief(p,cone(gilt,.3),cone(goldLip),'#814320',7,2.5);
  brushing(p,164,600,.27);
  lathe(158,151,gilt,-.5,1);
  for(let i=0;i<4;i++){
    save(0,0,i*Math.PI/2);
    const arm='M-17 4 Q-8 -46 -9 -126 Q-10 -142 -26 -144 L26 -144 Q10 -142 9 -126 Q8 -46 17 4Z';
    relief(arm,linear(-12,0,12,0,['#aa551b','#fff4b1','#eaac4b','#a0551d']),cone(goldLip),'#643418',4,1.5);
    end();
  }
  for(let i=0;i<16;i++){
    save(0,0,TAU*i/16);
    if(i%2===0){
      paint('M-11 -158H11V-139Q0 -117 -11 -139Z',cone(gilt,.5,0,-144),'#65310d',1.5);
      screw(0,-142,8.3,Math.PI*.36,gilt);
    }else{
      dot(0,-154,4,'#744215');dot(-1,-155,3,'#fff6c0');
    }end();
  }
  lathe(33,11,gilt);
}
function hairspring(angle) {
  const p=new Path2D();
  const turns=9.4-angle/TAU, rMax=111+angle*2.35;
  for(let j=0;j<=460;j++){
    const u=j/460,r=21+(rMax-21)*u,a=(u-1)*turns*TAU-.9;
    p[j?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
  }
  p.quadraticCurveTo(96,-66,117,-61);
  stroke(p,'#000b29',5.8);
  stroke(p,cone(['#46bfff','#1350ae','#86ddff','#2176e4','#051f77','#248ffc','#87d9ff','#2351c0','#46bfff']),3.6);
  save(0,-1);stroke(p,'#a3e5ffb5',.9);end();
  screw(117,-61,8,.33);
}
function makeFork() {
  const d='M-5 -8 Q-21 -36 -33 -48 L-49 -59 L-40 -72 C-20 -72 -12 -43 2 -23 Q9 -13 17 -8 L74 -6 Q82 -6 87 -15 L106 -22 L99 -9 L88 -6 L88 6 L99 9 L106 22 L87 15 Q82 6 74 6 L17 8 Q9 13 2 23 C-12 43 -20 72 -40 72 L-49 59 L-33 48 Q-21 36 -5 8Z';
  relief(d,linear(-18,-48,9,57,['#b5c0d2','#435570','#ffffff','#8997b2','#f5fbff','#546176']),cone(lip),'#171a23',4,2.6);
  for (const k of [-1,1]){
    save(-41,k*65,k*.64);
    paint('M-11 -7H11V7H-11Z',linear(-7,7,8,-7,['#70001c','#ff1963','#ffacc3','#ad0035','#540728']),'#ff638e',1.2);end();
  }
  lathe(18,8,gilt);
}
// Overlapping circular graining. The same small lapped spot is stamped in rows.
function perlageStamp(){
  const p=circle(25,cone(['#273446','#485667','#172437','#536176','#263344','#111b2b','#364355','#273446'],.15),'#131d2b',1);
  brushing(p,25,260,.31);circle(24,null,'#dce8f331',1);
}
function base(){
  circle(447,cone(mirror),'#121724',2);
  lathe(442,414,darkMetal,.14);
  circle(415,'#132030');
  save();clip(disk(414));
  for(let i=-26;i<27;i++)for(let j=-13;j<14;j++) put('spot',j*37+(i%2)*18,i*20,random()*.5);
  circle(416,radial(0,0,416,['#050e19c7','#08132642','#0811225e','#040913b4']));
  // Recesses in the mainplate, below the individual pivots.
  for(const t of [train[0],train[2],train[3],train[4],balance]){
    save(t.x,t.y);
    const r=t.r+9;
    circle(r,'#02060c6b',cone(steel),3);circle(r-3,null,'#02050be8',3);
    circle(r*.66,null,'#7a86934d',2);
    lathe(34,25,copper,1);jewel(0,0,20);end();
  }
  end();
  lathe(419,409,gilt,.51);
  for(let i=0;i<24;i++){
    save(0,0,TAU*i/24+.1);
    if(i%3===1)screw(0,-388,12,i*1.1,steel);
    else circle(6,'#070d19',cone(steel,.23,0,-393),1.4,0,-393);
    end();
  }
  // Visible machined arcs and a lever in the keyless works.
  const spring='M324 -169 C366 -119 392 -28 386 27 Q385 42 371 56 L335 86 L329 71 L359 37 Q367 32 366 18 Q370 -91 314 -156Z';
  relief(spring,cone(steel),cone(lip),'#050914',5,2.7);
  screw(375,17,10,-1.25);
  for(let i=0;i<4;i++){
    save(0,0,i*.068+.08);
    line(324,0,346,0,'#dca254',4);end();
  }
}
const upperBridge='M-398 -54 C-370 -239 -201 -403 4 -402 C91 -402 186 -369 248 -316 Q272 -289 242 -269 Q219 -257 190 -276 C125 -323 28 -326 -43 -238 C-78 -194 -76 -138 -112 -99 C-151 -56 -142 -10 -181 -2 C-207 3 -227 -15 -229 -41 C-236 -140 -314 -160 -338 -79 Q-346 -35 -382 -36 Q-400 -38 -398 -54Z';
const barrelBridge='M-74 -385 Q21 -415 134 -382 Q157 -373 140 -348 C102 -310 80 -268 122 -215 C145 -188 134 -154 106 -149 C79 -143 57 -159 58 -197 C60 -262 19 -309 -61 -328 Q-117 -343 -74 -385Z';
const lowerBridge='M-401 38 C-386 205 -248 376 -71 397 Q-42 398 -48 370 C-57 330 -61 293 -45 239 Q-34 200 -69 185 Q-100 172 -121 202 C-169 271 -229 241 -219 177 Q-214 153 -185 146 C-159 133 -168 87 -203 88 Q-232 86 -244 116 C-272 182 -337 174 -339 78 Q-342 17 -376 14 Q-401 10 -401 38Z';
const cock='M336 33 Q349 21 388 31 Q407 37 403 60 Q381 208 266 306 C246 322 212 307 221 286 Q235 253 210 233 C177 206 135 220 115 193 C93 162 122 120 157 126 C198 132 216 165 259 145 C302 126 306 59 336 33Z';
const sideBridge='M273 -265 Q299 -278 320 -247 Q385 -166 402 -38 Q407 -15 384 -12 L351 -12 Q329 -12 331 -40 Q339 -79 301 -70 C260 -59 231 -90 262 -121 Q300 -153 260 -207 Q236 -243 273 -265Z';
const bridgePaths=[upperBridge,barrelBridge,lowerBridge,cock,sideBridge].map(path);
const jewels=[[99,-180,21],[-190,-45,25],[-205,122,21],[-87,222,22],[154,170,29],[-291,-208,18],[-157,325,19],[332,131,17],[281,-89,17]];
const bolts=[[-359,-86,15,.4],[-218,-270,19,1.2],[-74,-355,17,.55],[86,-362,14,2.1],[184,-309,13,-.63],[302,-203,17,.15],[362,-78,13,1.4],[-366,63,16,-.82],[-290,212,18,1.21],[-101,345,15,.37],[253,275,15,-1.23],[360,68,15,.5]];
function geneva(){
  // Diagonal, scalloped passes of the abrasive wheel.
  g.rotate(-.31);
  for(let i=-10;i<=10;i++){
    const x=i*51;
    g.fillStyle=linear(x,0,x+51,0,['#7e8a98','#aab5c2','#cdd6de','#d9dfe5','#f1f5f7','#a2aeb9']);
    g.fillRect(x,-490,52,980);
    save();g.beginPath();g.rect(x,-490,51,980);g.clip();
    for(let j=-540;j<524;j+=1.05){
      const p=new Path2D();p.moveTo(x,j);p.quadraticCurveTo(x+25.5,j+15,x+51,j);
      stroke(p,random()>.53?'#fff4':'#0f26432e',.4+random()*.66);
    }
    end();
  }
  g.fillStyle=linear(40,-390,20,395,['#030c2140','#ffffff22','#03091950','#ffffff12','#10214159','#ffffff30','#17253452']);
  g.fillRect(-460,-460,920,920);
}
function bridges(){
  for(const p of bridgePaths){
    save(0,9);paint(p,'#191d24','#060712',5);end();
    save(0,5);paint(p,cone(steel),cone(mirror),5);end();
    paint(p,cone(steel),cone(mirror,-.83),7);
    save();clip(p);put('geneva');
    stroke(p,'#263341',11);stroke(p,cone(mirror,.22),8.5);
    stroke(p,'#fffefdb5',2);end();
  }
  engraving('MÉCANIQUE',315,-.47,18,.047);
  for(const b of bolts)screw(...b);
  for(const [x,y,r] of jewels){
    save(x,y);circle(r+5,cone(mirror),'#39414a',1);circle(r+2,'#14131a');end();
  }
  // Fine regulator and its engraved scale.
  save(154,170,-.2);
  arc(0,0,157,-.28,.67,'#192631',2);
  for(let i=0;i<=12;i++){
    save(0,0,-.26+i*.067);line(143,0,i%3?153:161,0,'#323f56',1.9);end();
  }
  caption('+',165,-20,'bold 18px sans-serif','#172334');
  caption('−',144,90,'bold 18px sans-serif','#172334');
  save(0,0,.21);
  relief('M25 -10L68 -6L153 0L66 7L27 10Z',linear(0,-12,0,10,blue),cone(lip),'#111526',4,1.3);
  end();end();
}
function caseback(){
  circle(498,'#030710','#000',2);
  lathe(500,482,mirror,-.4,2);
  lathe(483,468,steel,-.73);
  lathe(469,459,mirror,.1,1.5);
  lathe(459,444,darkMetal,.51,2);
  lathe(445,428,steel,.25,1);
  lathe(432,417,mirror,1);
  circle(417,'#111d2a');
  brushing(ring(494,469),494,1600,.17);
  for(let i=0;i<12;i++){
    save(0,0,TAU*i/12+.26);
    screw(0,-447,9,.6*i,steel);end();
  }
  put('plate');
}
function dial(){
  lathe(490,476,mirror,.05,1.6);
  lathe(477,469,gilt,.45,1.1);
  lathe(469,463,darkMetal,.62,1);
  const p=paint(ring(464,397),cone(['#111e35','#233e5f','#0c1c32','#0c1726','#2a4666','#0e2035','#182945','#0b1122','#111e35'],.12));
  brushing(p,467,3800,.16,true);
  lathe(401,395,gilt,.36,.92);
  lathe(395,389,mirror,1.3,.82);
  circle(457,null,'#c9a879',1.2);circle(442,null,'#8c7c63',.9);
  for(let i=0;i<120;i++){
    save(0,0,TAU*i/120);
    if(i%10===0){
      dot(0,-450,4.5,'#080812');dot(0,-450,3.6,'#ffde96');dot(-.8,-451,2.2,'#fffce9');
    }else if(i%2===0) line(0,-455,0,-445,'#f5edda',2.2);
    else line(0,-455,0,-451,'#adbbce',1.25);
    if(i%10===0 && i%30!==0){
      const marker='M-9 -438H9L7 -408L0 -397L-7 -408Z';
      save(0,3);paint(marker,'#01040a','#020407',3);end();
      paint(marker,linear(-9,0,10,0,['#b97532','#fff6b8','#946126','#ffefab']),'#ffe4a3',1.5);
      paint('M-4 -433L4 -433L3 -409L0 -405L-3 -409Z','#fffbe3');
    }
    end();
  }
  for(let i=0;i<4;i++){
    const a=TAU*i/4;
    const x=420*Math.sin(a),y=-420*Math.cos(a);
    caption(['12','3','6','9'][i],x,y+4,'bold 43px "Times New Roman",serif','#020711');
    caption(['12','3','6','9'][i],x,y+1,'bold 43px "Times New Roman",serif',linear(0,y-20,0,y+17,['#f7c367','#fffbd9','#facb78']));
  }
  // Small seconds printed on an open chapter ring.
  save(train[3].x,train[3].y);
  paint(ring(123,92),cone(['#091527','#1f344c','#091527','#213347','#091527']));
  circle(123,null,cone(gilt),3);circle(92,null,cone(gilt),2);
  for(let i=0;i<60;i++){
    save(0,0,TAU*i/60);line(0,-118,0,i%5?-113:-106,'#f9deb1',i%5?1.4:2.6);end();
  }
  end();
}
function hand(isHour) {
  const l=isHour?265:417,w=isHour?27:20;
  const p=path('M-12 45 Q0 66 12 45 L13 -46 L'+w+' -'+l*.58+' L0 -'+l+' L-'+w+' -'+l*.58+' L-13 -46Z');
  save(0,6);paint(p,'#010613','#010716',6);end();
  paint(p,linear(-w,0,w,0,['#091840','#125bd3','#3887ff','#000d45','#041e63','#2350a0']),linear(-w,0,w,0,['#fff6d8','#b4d0ed','#fefefe','#7c95b0']),3.8);
  paint('M0 -'+(l-7)+' L-'+(w-3)+' -'+l*.58+' L-8 -44 L0 -65Z','#59aff680');
  paint('M0 -'+(l*.88)+' L-'+(w*.38)+' -'+l*.58+' L0 -87 L'+(w*.38)+' -'+l*.58+' Z',linear(0,-l*.9,0,-90,['#fffdf0','#d5e8e8','#fdfbdc']),'#040e36',1.7);
}
function crown(turn){
  save(496,0);
  g.fillStyle=linear(0,-28,0,28,steel);g.fillRect(-14,-27,51,54);
  for(let i=0;i<3;i++) {
    const x=i*7-5;
    g.fillStyle=linear(0,-41,0,41,['#2d3441','#f3f7fa','#909aad','#1c2834','#d2dbe0']);
    g.fillRect(x,-38,6,76);
  }
  const d=path('M19 -48 L28 -57 H66 Q77 -57 79 -41 V41 Q77 57 66 57 H28 L19 48Z');
  paint(d,linear(0,-57,0,57,['#141823','#fff','#7c8692','#1b2431','#f5f5f1','#274259']),'#04080d',2);
  save();clip(d);
  for(let i=-9;i<=9;i++) {
    const a=i*.20944+((turn/40)%.20944);
    if(Math.abs(a)>Math.PI/2)continue;
    const y=57*Math.sin(a),h=11.65*Math.cos(a);
    g.fillStyle=linear(0,y-h/2,0,y+h/2,['#1d202f','#fffef5','#c3ccd4','#545e6f','#151e29','#050919']);
    g.fillRect(26,y-h/2,42,h+.4);
  }
  g.fillStyle=linear(0,-57,0,57,['#09101999','#ffffff38','#ffffff0c','#050f22aa','#010b19b8','#fff5','#01040b55']);
  g.fillRect(16,-57,64,114);end();
  line(70,-51,70,51,'#fafcfb8c',1.6);end();
}
function prepare(q){
  quality=q;seed=113;
  cached('spot',53,53,perlageStamp);
  cached('plate',904,904,base);
  cached('geneva',904,904,geneva);
  cached('case',1010,1010,caseback,13);
  cached('bridge',850,850,bridges,10);
  cached('bridgeEdge',850,920,sideOfBridges,3,.78);
  cached('dial',992,992,dial,9);
  cached('hour',74,552,()=>hand(true),7);
  cached('minute',57,855,()=>hand(false),7);
  cached('barrel',397,397,barrelBody,6);
  train.slice(1).forEach((t,j)=>{
    cached(t.id,2*t.r+33,2*t.r+33,()=>wheel(t,j+1),6);
    cached(t.id+'Pin',90,90,()=>pinion(t),3);
  });
  cached('winder',196,196,()=>windWheel(winding,false),5);
  cached('ratchet',276,276,()=>windWheel(ratchet,true),6);
  cached('balance',355,355,makeBalance,7);
  cached('fork',228,171,makeFork,4);
  cached('ruby',90,90,()=>jewel(0,0,30),4);
  cached('collet',90,90,()=>{lathe(31,13,gilt,.2);screw(0,0,14,.24)},4);
}

function project(t,x,y) {return {x:t.x+t.sx*x,y:t.y+t.sy*y}}
function unproject(t,x,y) {return {x:(x-t.x)/t.sx,y:(y-t.y)/t.sy}}
function projections(w,h,m,cam,inspect) {
  const split=ease(m.level,75,100), slow=cam.slow;
  const top=slow*(w>540?48:37);
  const space=h-top;
  const size=Math.min(w/1112,space/1050);
  const lift=ease(m.level,0,40),rise=ease(m.level,40,75);
  const scale=size*cam.z;
  const originX=w/2-30*size+cam.x,originY=space/2+top+cam.y;
  function sheet(index,offset=0){
    const explodedY=space*[.842,.602,.365,.123][index]+top;
    const compressed=Math.min(w/1330,space/1080)*cam.z;
    return {
      x:mix(originX,w*.407+cam.x,split),
      y:mix(originY+offset*scale,explodedY+cam.y,split),
      sx:mix(scale,compressed,split),
      sy:mix(scale,space*(index===1?.00029:index===0?.00022:.000236)*cam.z,split),
    };
  }
  return {
    base:sheet(0), train:sheet(1), bridge:sheet(2,-rise*104+104*split),
    dial:sheet(3,-lift*131+131*split), split,
    bridgeAlpha:mix(1-rise,1,split),dialAlpha:mix(1-lift,1,split),
    size, top, h,w,teaching:Math.max(slow,ease(cam.z,1.4,2.15))*(1-split)
  };
}
const at=(t)=>{save(t.x,t.y);g.scale(t.sx,t.sy)};
const jewelPos=(view,i)=>view.bridgeAlpha<.34&&i<5?view.train:view.bridge;
function drawDial(m){
  put('dial');
  // The small hand is carried by the fourth wheel.
  save(train[3].x,train[3].y,m.angles[3]+3.68);
  paint('M-3 30L-3 -72L0 -117L3 -72L3 30Z','#ffd480','#72441f',1.5);
  circle(13,cone(gilt),'#20110b',2);screw(0,0,8,1.6);end();
  put('hour',0,0,(10+9.58/60)*TAU/12+m.angles[1]/12);
  put('minute',0,0,TAU*9.58/60+m.angles[1]);
  circle(31,cone(steel),'#0b0c15',3);circle(26,cone(blue),'#85b8e5',1.5);
  lathe(19,11,gilt);circle(10,cone(steel));
}
function drawPart(id,m,view){
  const i=train.findIndex(t=>t.id===id);
  if(i===0) {
    save(barrel.x,barrel.y,m.angles[0]+barrel.a0);
    put('barrel');
    drumSpring(m);end();
  }else if(i>0){
    const t=train[i];
    put(id,t.x,t.y,m.angles[i]+t.a0);
  }else if(id==='balance'){
    save(balance.x,balance.y);
    put('balance',0,0,m.swing+.55);
    save(0,0,m.swing+leverAngle);
    circle(40,'#203049aa',cone(steel),1.9);
    dot(-36,0,8,'#710327');dot(-37,-1,5,'#ff2368');
    end();
    hairspring(m.swing);
    put('collet',0,0,m.swing, .68);
    end();
  }else if(id==='fork'){
    put('fork',fork.x,fork.y,m.lever+leverAngle);
    put('ruby',fork.x,fork.y,0,.46);
  }
}
function drawTrain(m,v){
  drawPart('barrel',m,v);
  train.slice(1).forEach((t,j)=>{
    put(t.id+'Pin',t.x,t.y,t.offset+m.angles[j+1]);
    drawPart(t.id,m,v);
    if(t.id!=='escape')put('collet',t.x,t.y,m.angles[j+1],.67);
  });
  const a=-m.wind+ratchet.a0;
  // During disassembly the winding works leave with the upper bridge.
  if(m.level<75||v.split>0) {
    save(0,-ease(m.level,40,75)*50*(1-v.split));
    g.globalAlpha=v.bridgeAlpha;
    put('ratchet',barrel.x,barrel.y,a);
    put('winder',winding.x,winding.y,winding.offset+m.wind*ratchet.teeth/winding.teeth);
    end();
  }
  drawPart('fork',m,v);
  drawPart('balance',m,v);
  // A local cutaway exposes the fork horns and impulse jewel behind the balance.
  if (v.teaching>0) {
    save();g.globalAlpha=v.teaching;
    save(balance.x,balance.y,leverAngle);
    circle(47,'#091426bb',cone(steel),2);
    lathe(42,36,steel);end();
    drawPart('fork',m,v);
    save(balance.x,balance.y,leverAngle+m.swing);
    paint('M-19 -6L-36 -9L-36 9L-19 6Z',cone(gilt),'#5d2f09',1);
    circle(8,radial(-36,0,8,['#ff93a9','#fc1255','#79002d'],-3,-2),'#ff91b5',1.5,-36,0);
    put('collet',0,0,0,.59);end();end();
  }
  if(v.bridgeAlpha<1){
    save();g.globalAlpha=1-v.bridgeAlpha;
    for(const [x,y,r] of jewels.slice(0,5))put('ruby',x,y,0,r/43);
    end();
  }
}
// Extrude the cut edges in the viewing direction. Their reflections stay
// vertical even as the planar faces tilt away from the viewer.
function cylinderEdge(r,h,back=false) {
  const arcY=back?Math.PI:0;
  const side=new Path2D();
  side.arc(0,0,r,arcY,arcY+Math.PI);
  side.arc(0,h,r,arcY+Math.PI,arcY,true);side.closePath();
  paint(side,linear(-r,0,r,0,back?darkMetal:mirror),'#0c1521',2);
  save(0,h*.8);arc(0,0,r,arcY,arcY+Math.PI,'#070e1aa8',h*.22);end();
  save(0,h*.9);arc(0,0,r,arcY,arcY+Math.PI,'#eaf0f999',2.8);end();
}
function sideOfBridges(){
  const mat=linear(-410,0,410,0,darkMetal);
  for(let i=38;i>0;i-=4) {
    save(0,i);
    for(const p of bridgePaths)paint(p,mat,i===38?'#67727d':null,3);
    end();
  }
}
function construction(v){
  save();g.globalAlpha=v.split*.72;
  g.setLineDash([3,5]);g.lineWidth=.85;g.strokeStyle='#d0ba8c';
  for(const [x,y] of [[-356,-114],[276,-222],[-180,296],[330,146]]){
    const a=project(v.base,x,y),b=project(v.dial,x,y);
    g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
  }
  end();
}
function legend(v) {
  const size=clamp(v.w*.03,11,16);
  save();g.globalAlpha=v.split;
  for(const [part,text,x] of [['dial','表盘',438],['bridge','夹板',365],['train','轮系',310],['base','底板',430]]){
    const t=v[part],p=project(t,x,0),right=v.w-size*1.3;
    const tip=right-size*2.6;
    const y=p.y-size*1.35;
    dot(p.x,p.y,3.6,'#070f1a');dot(p.x,p.y,2.2,'#ffe2a9');
    const l=new Path2D();l.moveTo(p.x,p.y);l.lineTo(p.x+size*1.4,y);l.lineTo(tip,y);
    stroke(l,'#080d14',2.3);stroke(l,'#d1b884',1);
    caption(text,right,y,'500 '+size+'px sans-serif','#f6e1bb','right');
  }
  end();
}
function pointer(m,v,cam) {
  const state=m.phase,t=v.train,sz=clamp(v.w/390,1,1.45);
  const loc=state===1||state===4?fromEsc(211):state===2||state===5?fromEsc(60,state===2?-47:47):fromEsc(71,state===0?-61:61);
  const p=project(t,loc.x,loc.y);
  if(p.x<0||p.x>v.w||p.y<0||p.y>v.h)return;
  save(p.x,p.y);
  g.scale(sz,sz);
  const r=state===2||state===5?13:9;
  const beam=1+Math.sin(m.beat*TAU)*.08;
  glow(0,0,26,['#ffae3255','#ffbb2c00']);
  circle(r*beam,null,'#060913cb',3.7);circle(r*beam,null,'#ffdb78',1.9);
  if(v.split>.5)g.rotate(-.25);
  else g.rotate(-.81);
  g.translate(0,-r*beam);
  const l=25+beam*5;
  const a='M0 -'+l+'V-5 M-6 -12L0 -5L6 -12';
  stroke(a,'#0c111d',5);stroke(a,'#ffe28b',2.4);
  end();
}
function highlight(id,v,m){
  save();
  g.fillStyle='#020711af';g.fillRect(0,0,v.w,v.h);
  if(id==='bridge'){
    at(v.bridge);put('bridge');for(const [x,y,r] of jewels)put('ruby',x,y,0,r/30);end();
  }else if(id==='jewel'){
    const n=v.bridgeAlpha<.34?5:jewels.length;
    for(let i=0;i<n;i++){
      const [x,y,r]=jewels[i],p=project(jewelPos(v,i),x,y);
      const sz=Math.min(1.5,v.train.sx);
      save(p.x,p.y);g.scale(sz,sz);glow(0,0,76,['#f7ad5977','#ffc97f00']);put('ruby',0,0,0,r/27);circle(43,null,'#ffdf8c',2.4);end();
    }
  }else{
    const obj=train.find(t=>t.id===id)||(id==='balance'?balance:fork);
    const r=id==='fork'?113:obj.r+15;
    at(v.train);save(obj.x+(id==='fork'?16:0),obj.y);
    glow(0,0,r+32,['#e9bf6e10','#ffb94625','#ffce654d','#ffdb8600']);
    circle(r,null,'#ffe5ab',2.8);
    save();g.setLineDash([2,12]);circle(r+10,null,'#f8dd9fa6',2.3);end();end();
    drawPart(id,m,v);
    if(id!=='fork'&&id!=='balance'&&id!=='barrel')put('ruby',obj.x,obj.y,0,.57);
    end();
  }
  end();
}
function renderScene(ctx,m,cam,selected,width,height,dpr){
  g=ctx;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,width,height);
  g.lineCap='round';g.lineJoin='round';
  const v=projections(width,height,m,cam,selected);
  g.imageSmoothingQuality=v.split>.2?'medium':'low';
  if(v.split>0)construction(v);
  at(v.base);
  if(v.split>0)cylinderEdge(500,102*v.split);
  put('case');crown(m.crown);end();
  at(v.train);
  if(v.split>0){
    save();g.globalAlpha=v.split;
    for(const t of [...train,balance]){
      save(t.x,t.y);
      const tall=t===barrel?42:21;
      g.fillStyle=linear(-10,0,10,0,steel);g.fillRect(-9,-40,18,105);
      for(let i=tall;i>2;i-=4){
        save(0,i);
        paint(ring(t.r-3,t.r-19),linear(-t.r,0,t.r,0,['#3c220e','#b2702c','#512b12','#df9741','#431f09','#90501c','#52260c']));
        end();
      }
      end();
    }end();
  }
  drawTrain(m,v);end();
  if(v.bridgeAlpha>0){
    at(v.bridge);
    if(v.split>0){g.globalAlpha=v.split;put('bridgeEdge')}
    g.globalAlpha=v.bridgeAlpha;
    put('bridge');
    for(const [x,y,r] of jewels)put('ruby',x,y,0,r/30);
    end();
  }
  if(v.dialAlpha>0){
    at(v.dial);g.globalAlpha=v.dialAlpha;
    if(v.split>0){
      cylinderEdge(489,61*v.split);cylinderEdge(390,54*v.split,true);
      save(-205,122);cylinderEdge(123,29*v.split);end();
    }
    drawDial(m);end();
  }
  if(v.split>0)legend(v);
  if(selected)highlight(selected,v,m);
  else if(cam.slow>.5&&m.power>0)pointer(m,v,cam);
  return v;
}
function closestPart(x,y,v,ctx){
  const trainPt=unproject(v.train,x,y);
  const bridgePt=unproject(v.bridge,x,y);
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  if(v.bridgeAlpha>.33){
    for(const [jx,jy,r] of jewels){
      if(dist(bridgePt,{x:jx,y:jy})<r*.84 && (v.dialAlpha<.7||jx!==-205))return 'jewel';
    }
  }
  const onBridge=v.bridgeAlpha>.4&&bridgePaths.some(p=>ctx.isPointInPath(p,bridgePt.x,bridgePt.y));
  const onTrain=Math.hypot(trainPt.x,trainPt.y)<424;
  if(!onTrain || v.split>.6 && onBridge)return onBridge?'bridge':null;
  const fLocal={x:(trainPt.x-fork.x)*Math.cos(leverAngle)+(trainPt.y-fork.y)*Math.sin(leverAngle),y:(trainPt.y-fork.y)*Math.cos(leverAngle)-(trainPt.x-fork.x)*Math.sin(leverAngle)};
  if(fLocal.x>-53&&fLocal.x<85&&Math.abs(fLocal.y)<(fLocal.x<-8?74:32))return 'fork';
  if(dist(trainPt,esc)<esc.r-18)return 'escape';
  if(dist(trainPt,balance)<balance.r*.74)return 'balance';
  if(onBridge)return 'bridge';
  if(v.bridgeAlpha<=.33){
    for(const [jx,jy,r] of jewels.slice(0,5)){
      if(dist(trainPt,{x:jx,y:jy})<r*.55)return 'jewel';
    }
  }
  if(dist(trainPt,balance)<balance.r+5)return 'balance';
  if(dist(trainPt,esc)<esc.r+5)return 'escape';
  if(dist(trainPt,winding)<winding.pr && v.bridgeAlpha>.65)return 'barrel';
  const nearest=train.slice(0,4).sort((a,b)=>dist(trainPt,a)/a.r-dist(trainPt,b)/b.r)[0];
  if(dist(trainPt,nearest)<nearest.r+10)return nearest.id;
  return 'bridge';
}
function thumbnail(canvas,id){
  const prev=g;
  canvas.width=220;canvas.height=192;
  g=canvas.getContext('2d');g.translate(110,96);
  g.lineJoin='round';g.lineCap='round';g.imageSmoothingQuality='high';
  const t=train.find(el=>el.id===id);
  if(t) {
    g.scale(76/t.r,76/t.r);put(id,0,0,t.a0);
    if(id==='barrel'){mainspring(64,.4);put('ratchet',0,0,1,.79)}
    else put('ruby',0,0,0,id==='escape'?.43:.66);
  }else if(id==='bridge') {
    g.scale(.235,.235);put('bridge');
  }else if(id==='jewel'){
    put('ruby',0,0,0,2.14);
  }else if(id==='balance'){
    g.scale(.46,.46);put('balance',0,0,.48);hairspring(.3);put('ruby',0,0,0,.9);
  }else if(id==='fork'){
    g.rotate(-.65);g.translate(-23,0);put('fork');put('ruby',0,0,0,.58);
  }
  g=prev;
}
