import { C,safetyColors,phaseColors } from './visualTheme.js';
import {path,ellipse,gradient,halo,plate,label} from './drawing.js';
import { instrumentBounds } from './roomLayout.js';
import { safetyState,manometerReading } from '../systems/PressureSystem.js';
import { positionAt,PULSE_RADIUS } from '../systems/PulseSystem.js';
import { tendrilRadius } from '../systems/HazardSystem.js';

export function conduit(c,route,selected,restore) {
  const fiber=selected?C.cyan:C.metal;
  c.save();c.lineJoin='round';c.lineCap='round';
  path(c,route,C.ink,12);path(c,route,'#577364',8);path(c,route,'#293f35',6);
  path(c,route,restore?C.green:fiber,2.4);
  // Fine helical fibers wrap the sheath while the luminous lumen stays on its centerline.
  for(let j=1;j<route.length;j++){
    const [ax,ay]=route[j-1],[bx,by]=route[j],length=Math.hypot(bx-ax,by-ay);
    if(!length)continue;
    const dx=(bx-ax)/length,dy=(by-ay)/length;
    for(let d=14;d<length-7;d+=37){
      const x=ax+dx*d,y=ay+dy*d;
      c.beginPath();c.moveTo(x+dy*4,y-dx*4);c.quadraticCurveTo(x+dx*4,y+dy*4,x+dx*6-dy*4,y+dy*6+dx*4);
      c.bezierCurveTo(x+dx*11-dy*5,y+dy*11+dx*5,x+dx*14-dy*4,y+dy*14+dx*4,x+dx*18,y+dy*18);
      c.strokeStyle=C.brass+'9e';c.lineWidth=1.1;c.stroke();
    }
  }
  if(restore){c.globalAlpha=.75;c.setLineDash([Math.max(1,restore*1400),1800]);path(c,route,C.green,4);}
  c.restore();
}

export function chamber(c,t,s,value,selected,restore,reduced=false) {
  const {x,y}=t, heart=t.id==='HA'||t.id==='HB', reservoir=t.id==='R';
  const safety=safetyState(t.pressure,s.blowoutThreshold),ink=safetyColors[safety],w=reservoir?71:61;
  c.save();c.translate(x,y);
  if(restore||selected||safety==='CRITICAL')halo(c,0,4,83,(restore?C.green:selected?C.cyan:ink)+'31');
  // Tapered glass shoulder, a brass retaining collar, and an engraved scale.
  for(const side of [-1,1]){
    plate(c,side*(w+4)-6,-10,12,20,3,gradient(c,0,-10,0,10,C.ink,C.brass,C.metal,C.ink),C.metal);
    ellipse(c,side*(w+5),0,3,3,C.ink,true);
  }
  const body=new Path2D();body.moveTo(-w+19,-29);body.lineTo(w-19,-29);
  body.bezierCurveTo(w-4,-26,w,-18,w,-8);body.lineTo(w,12);
  body.bezierCurveTo(w,23,w-12,30,w-25,31);body.lineTo(-w+25,31);
  body.bezierCurveTo(-w+7,30,-w,22,-w,12);body.lineTo(-w,-8);body.bezierCurveTo(-w,-19,-w+8,-26,-w+19,-29);body.closePath();
  c.fillStyle=gradient(c,-w,-18,w,26,'#48645c',C.ink,'#142e2c','#3b5851');c.fill(body);
  c.lineWidth=4;c.strokeStyle=C.ink;c.stroke(body);c.lineWidth=1.6;c.strokeStyle=selected?C.cyan:C.metal;c.stroke(body);
  c.save();c.clip(body);
  const surface=29-57*Math.min(1,value/s.blowoutThreshold);
  c.fillStyle=gradient(c,0,surface,0,34,ink+'ae',ink+'6a',C.ink);c.fillRect(-w,surface,2*w,65);
  path(c,[[-w,surface],[-w+8,surface+1],[w-8,surface+1],[w,surface]],ink,1.6);
  for(let i=0;i<11;i++){const yy=28-i*5.65;path(c,[[-w+5,yy],[-w+(i%2?10:15),yy]],C.text+'a0');}
  const target=29-57*s.targetPressure/s.blowoutThreshold;
  path(c,[[w-3,target-3],[w-10,target],[w-3,target+3]],C.mint,1.5);
  path(c,[[w-9,target],[w-15,target]],C.mint,1);
  label(c,String(s.targetPressure),w-13,target+2,9,C.mint,'right');
  for(let i=0;i<6;i++){
    const xx=-w+17+(i*29)%Math.max(1,2*w-34),yy=22-i%3*6;
    if(yy>surface+3)ellipse(c,xx,yy,1+i%2,1+i%2,ink+'88');
  }
  c.beginPath();c.moveTo(-w+5,-7);c.quadraticCurveTo(-w+7,-21,-w+24,-24);c.strokeStyle=C.text+'ab';c.lineWidth=1.6;c.stroke();
  c.fillStyle=gradient(c,-w,0,w,0,'#ffffff00','#e6ffed38','#ffffff00','#ffffff00','#ffffff16','#ffffff00');c.fillRect(-w,-30,w*2,63);
  if(heart){const hx=-w+23;
    const breath=reduced?1:.7+.3*Math.cos(s.simulationTicks/20+(restore?0:t.id==='HA'?0:1.2));
    halo(c,hx,0,21,(t.pressure===60?C.green:C.violet)+Math.round(84*breath).toString(16).padStart(2,'0'));
    for(let j=-1;j<=1;j++)path(c,[[hx,7],[hx+j*4,13],[hx+j*9,18],[hx+j*11,23]],C.mint+'a5',1);
    c.beginPath();c.moveTo(hx,7);c.bezierCurveTo(hx-16,-6,hx-8,-14,hx,-7);c.bezierCurveTo(hx+10,-16,hx+15,-5,hx,7);c.strokeStyle=C.mint;c.stroke();}
  if(reservoir){for(let i=0;i<3;i++)path(c,[[-w+17+i*4,-19],[-w+17+i*4,16]],C.brass+'90');}
  c.restore();
  for(const yy of [-30,29])plate(c,-w+20,yy,w*2-40,5,2,gradient(c,-w,0,w,0,C.ink,C.brass,C.metal,C.ink));
  plate(c,-23,-15,46,28,8,C.ink+'bd');c.font='bold 24px Georgia';c.fillStyle=C.text;c.textAlign='center';c.fillText(t.pressure,0,6);
  plate(c,-35,12,70,15,6,C.ink+'ea');label(c,safety==='CRITICAL'?'! CRITICAL':safety,0,23,12,ink);
  const name=t.name.toUpperCase();const nw=Math.max(83,name.length*8.2+20);
  plate(c,-nw/2,-54,nw,19,9,C.ink+'ed',C.metal+'86');label(c,name,0,-40,13,C.text);c.restore();
}

export function liquidSurfaces(difference){
  const offset=14*Math.tanh(difference/32);
  return {left:-9+offset,right:-9-offset};
}
export function instrument(c,m,state,liquid,selected,hover) {
  const {x,y}=m,b=instrumentBounds(m),reading=manometerReading(state,m.id);
  const color=reading.balanced?C.green:reading.classification==='NEAR_BALANCED'?C.amber:C.cyan;
  plate(c,b.x,b.y,b.width,b.height,10,gradient(c,b.x,b.y,b.x+b.width,b.y+b.height,'#28433b',C.shadow,C.ink),selected?C.cyan:hover?C.mint:C.metal);
  for(const dx of [-14,14])plate(c,x+dx-6,y-31,12,6,2,C.brass,C.ink);
  if(reading.balanced)halo(c,x,y+8,31,C.green+'34');
  plate(c,x-20,y-28,44,54,7,C.background);
  for(let i=0;i<7;i++)path(c,[[x-4,y-21+i*6],[x+(i%2?1:5),y-21+i*6]],C.muted+'91');
  const u=(left,right,width,ink)=>{c.beginPath();c.moveTo(x-14,y+left);c.lineTo(x-14,y+8);
    c.arc(x,y+8,14,Math.PI,0,true);c.lineTo(x+14,y+right);c.strokeStyle=ink;c.lineWidth=width;c.stroke();};
  u(-25,-25,11,C.muted);u(-25,-25,8,'#183734');
  const {left,right}=liquidSurfaces(liquid.get(m.from)-liquid.get(m.to));
  u(left,right,6,color);for(const [offset,v] of [[-14,left],[14,right]]){
    path(c,[[x+offset-3,y+v],[x+offset+3,y+v]],C.text,1.5);
    path(c,[[x+offset-4,y-25],[x+offset-4,y+6]],C.text+'ac',1);}
  label(c,m.id,x+32,y-12,12,C.muted,'left');
  label(c,'Δ '+(reading.signedDifference>0?'+':'')+reading.signedDifference,x+32,y+6,20,C.text,'left');
  label(c,reading.classification.replace('_',' '),x+32,y+21,11,color,'left');
  ellipse(c,b.x+b.width-9,b.y+9,2,2,selected?C.mint:C.brass,true);
}

export function sporePose(pod,transport){
  const progress=pod.phaseElapsed/transport.durations[pod.state];
  const reach={DORMANT:0,WARNING:.1+.38*progress,ACTIVE:1,RECOVERY:.75*(1-progress)}[pod.state];
  return {reach,progress,color:phaseColors[pod.state]};
}
export function spore(c,pod,tip,state,debug){
  const {x,y}=pod,{reach,progress,color}=sporePose(pod,state.transport);
  const active=pod.state==='ACTIVE', warning=pod.state==='WARNING', ink=C.violet;
  c.save();c.setLineDash([3,5]);path(c,[[x,y],[tip.x,tip.y]],ink+'92',2);c.restore();
  if(reach>0){const xx=x+(tip.x-x)*reach,yy=y+(tip.y-y)*reach;c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(x+(xx-x)*.32,y-16,xx-(xx-x)*.3,yy+14,xx,yy);
    c.strokeStyle=C.ink;c.lineWidth=6;c.stroke();c.strokeStyle=color;c.lineWidth=3;c.stroke();
    if(active){halo(c,xx,yy,21,color+'4f');ellipse(c,xx,yy,tendrilRadius,tendrilRadius,color,true);ellipse(c,xx,yy,3,3,C.text,true);}
  }
  c.save();c.translate(x,y);halo(c,0,0,29,color+(active?'55':'22'));
  for(let i=-3;i<=3;i++){
    c.save();c.rotate(i*.32);c.beginPath();c.moveTo(0,9);
    c.quadraticCurveTo(-10,-4,-3,-21-reach*3);c.quadraticCurveTo(4,-7,0,9);
    c.fillStyle=gradient(c,0,8,-3,-22,C.ink,ink,color);c.fill();c.restore();
  }
  for(let i=-2;i<=2;i++){c.save();c.rotate(i*(.17+.16*reach));c.beginPath();c.moveTo(0,9);
    c.bezierCurveTo(-12,-2,-5,-15,0,-17-4*reach);c.bezierCurveTo(6,-13,10,0,0,9);
    c.fillStyle=gradient(c,-7,5,6,-12,C.ink,'#4b3d55',color);c.fill();c.strokeStyle=C.ink;c.lineWidth=1;c.stroke();c.restore();}
  for(let i=-2;i<=2;i++)path(c,[[i*2,7],[i*5,14],[i*8,12]],ink,1.1);
  if(warning){path(c,[[-24,-9],[-27,-15],[-21,-14]],color,1.5);path(c,[[24,-9],[27,-15],[21,-14]],color,1.5);}
  const name=(warning?'! ':'')+pod.state;plate(c,-42,-40,84,18,7,C.ink+'ed');
  label(c,name,0,-27,13,color);
  if(state.sporeCycling){path(c,[[-19,19],[19,19]],C.ink,3);path(c,[[-19,19],[-19+38*progress,19]],color,2);}
  if(pod.trappedPressure)label(c,pod.trappedPressure+' TRAPPED',0,36,13,C.amber);
  c.restore();if(debug&&pod.lane)ellipse(c,tip.x,tip.y,tendrilRadius,tendrilRadius,active?C.red:C.violet);
}
export function transport(c,p,debug,reduced) {
  if(!p||p.status==='TRAPPED')return;
  const {x,y}=p.position,color=p.status==='RETURNING'?C.amber:C.cyan;
  if(!reduced)for(let i=5;i>0;i--){const t=positionAt(p.path,Math.max(0,p.distance-i*4));
    ellipse(c,t.x,t.y,5-i*.64,5-i*.64,color+'80',true);}
  halo(c,x,y,19,color+'77');ellipse(c,x,y,PULSE_RADIUS,PULSE_RADIUS,color,true);
  if(p.distance>1&&!reduced){
    const behind=positionAt(p.path,Math.max(0,p.distance-2)),angle=Math.atan2(y-behind.y,x-behind.x);
    c.save();c.translate(x,y);c.rotate(angle);path(c,[[-3,-3],[2,0],[-3,3]],C.ink,1.4);c.restore();
  }
  ellipse(c,x+1,y-1,2.4,2.4,C.text,true);plate(c,x+8,y-20,25,17,6,C.ink);label(c,p.cargo,x+20,y-7,13,color);
  if(debug)ellipse(c,x,y,PULSE_RADIUS,PULSE_RADIUS,C.text);
}
