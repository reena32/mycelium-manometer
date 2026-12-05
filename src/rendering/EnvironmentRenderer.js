import { C } from './visualTheme.js';
import { path, ellipse, gradient, halo, label } from './drawing.js';

export function seeded(seed) {
  let value=seed>>>0;
  return ()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296};
}

// A longitudinal section through a fruiting body. All marks use its own cap coordinates.
export function fungus(c,x,y,scale,lean,variety=0,seed=1) {
  const rand=seeded(seed), violet=variety===1, shelf=variety===2;
  const light=violet?'#e9c8ff':shelf?'#eed8a4':'#beffe4';
  const rim=violet?'#ae81c2':shelf?'#ad8e54':'#70d7ae';
  const mid=violet?'#61476d':shelf?'#6c5940':'#366e5b';
  const dark=violet?'#342e43':'#1d4035';
  const w=shelf?100:65+rand()*30,h=shelf?18+rand()*11:36+rand()*43;
  c.save();c.translate(x,y);c.rotate(lean);c.scale(scale,scale);
  c.beginPath();c.moveTo(-7,-5);c.bezierCurveTo(-1,53,-23,98,-22,132);
  c.quadraticCurveTo(-11,139,4,129);c.bezierCurveTo(-6,86,24,39,12,-5);
  c.fillStyle=gradient(c,-23,0,18,8,dark,mid,light,mid,dark);c.fill();
  for(let i=0;i<15;i++){const t=i/14;c.beginPath();c.moveTo(-7+19*t,-4);c.bezierCurveTo(7+18*t,51,-28+25*t,100,-21+25*t,130);
    c.strokeStyle=i%3?dark+'88':light+'88';c.lineWidth=.8;c.stroke();}
  // The visible underside is a continuous fan of bent lamellae.
  c.fillStyle=gradient(c,0,-12,0,16,mid,light,rim,dark);
  ellipse(c,0,0,w,15,c.fillStyle,true);
  for(let i=0;i<85;i++){const a=i*Math.PI/84,dx=w*Math.cos(a),dy=15*Math.sin(a);
    c.beginPath();c.moveTo(2,-5);c.quadraticCurveTo(dx*.65,dy*.18-3,dx,dy);c.strokeStyle=i%4?dark+'af':light;c.lineWidth=1;c.stroke();}
  const outline=new Path2D();outline.moveTo(-w,0);outline.bezierCurveTo(-w*.7,-h*.39,-w*.36,-h*1.12,-4,-h);
  outline.bezierCurveTo(w*.38,-h*1.08,w*.71,-h*.27,w,0);
  outline.quadraticCurveTo(w*.19,-11,-w*.15,-5);outline.quadraticCurveTo(-w*.72,1,-w,0);
  c.fillStyle=gradient(c,-w*.15,-h,w*.36,6,light,rim,mid,dark);c.fill(outline);
  c.save();c.clip(outline);
  for(let i=0;i<130;i++){const u=(i/129)*2-1;c.beginPath();c.moveTo(-4,-h+1);
    c.bezierCurveTo(w*u*.40,-h*1.05,w*u*.64,-h*.30,w*u,3+2*Math.sin(i));
    c.strokeStyle=i%5===0?light+'76':dark+'45';c.lineWidth=.38+rand()*.8;c.stroke();}
  for(let i=0;i<140;i++){const xx=(rand()-.5)*2*w,yy=-rand()*h;ellipse(c,xx,yy,rand()*2+.4,.65,light+'8c',true);}
  c.restore();c.strokeStyle=rim;c.lineWidth=1;c.stroke(outline);c.restore();
}

function specimen(ctx) {
  const x=930,y=355;
  const halo=ctx.createRadialGradient(x,y,5,x,y,320);
  halo.addColorStop(0,'#183d34'); halo.addColorStop(0.6,'#102924'); halo.addColorStop(1,'#0a171700');
  ctx.fillStyle=halo; ctx.fillRect(610,42,650,630);
  ctx.save(); ctx.setLineDash([2,7]);
  ellipse(ctx,x,y,213,213,'#467765'); ctx.restore();
  ellipse(ctx,x,y,198,198,'#24463e');
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36,r=i%6===0?223:217;
    path(ctx,[[x+213*Math.cos(a),y+213*Math.sin(a)],[x+r*Math.cos(a),y+r*Math.sin(a)]],'#496e60');
  }
  // Fan of hyphal filaments under the fruiting bodies.
  for(let i=0;i<110;i++){
    const t=i/109, endX=730+t*385, endY=493+39*Math.sin(t*Math.PI)+10*Math.sin(i*21);
    ctx.beginPath(); ctx.moveTo(940+10*Math.sin(i),475);
    ctx.bezierCurveTo(941+(t-0.5)*110,510, endX+20*Math.sin(i),endY-13,endX,endY);
    ctx.strokeStyle=i%5===0?'#668475':'#28483f'; ctx.lineWidth=0.8; ctx.stroke();
  }
  fungus(ctx,949,296,1.38,0.15);
  fungus(ctx,833,383,0.77,-0.35);
  fungus(ctx,1026,402,0.64,0.4,1);
  fungus(ctx,900,439,0.38,-0.23,1);
  path(ctx,[[1032,260],[1060,226],[1118,226]],'#627b70');
  label(ctx,'PILEUS',1124,230,11,'#a2b6a6','left');
  path(ctx,[[810,499],[777,535],[722,535]],'#627b70');
  label(ctx,'HYPHAE',717,539,11,'#a2b6a6','right');
  for (const [xx,yy] of [[1032,260],[810,499]]) ellipse(ctx,xx,yy,2,2,C.green,true);
  label(ctx,'FIG. 01   /   MYCELIAL COLONY',930,620,13,'#a3b6a7');
}


function ridge(c,rand,base,amplitude,fill,edge) {
  const ridge=[];let last=rand();
  for(let x=-40;x<1330;x+=18+rand()*32){last=.7*last+.3*rand();ridge.push([x,base-amplitude*(last+.35*Math.sin(x/121)+.12*Math.sin(x/47))]);}
  c.beginPath();c.moveTo(-50,740);for(const [x,y] of ridge)c.lineTo(x,y);c.lineTo(1350,740);c.fillStyle=fill;c.fill();path(c,ridge,edge,1);
  for(const [x,y] of ridge){const dx=-8-rand()*33;path(c,[[x,y+1],[x+dx,y+10+rand()*18],[x+dx-24,y+32]],edge,.7);}
}
function roots(c,r,x,y,length,angle,depth,ink){
  const bend=(r()-.5)*.8, end=angle+bend,xx=x+Math.cos(end)*length,yy=y+Math.sin(end)*length;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(angle)*length*.6,y+Math.sin(angle)*length*.6,xx,yy);
  c.strokeStyle=ink;c.lineWidth=.4+depth*.54;c.stroke();
  if(depth>0){roots(c,r,xx,yy,length*(.58+.19*r()),end-.1-r()*.47,depth-1,ink);roots(c,r,xx,yy,length*(.55+.21*r()),end+.1+r()*.55,depth-1,ink);}
}
export function makeColonies(id) {
  const r=seeded(397+id),deep=id===2,items=[];
  const beds=deep?[[70,494,.86],[1220,468,.99],[420,647,.42],[104,634,1.1],[1160,670,.85]]:[[82,501,.65],[1130,465,.7],[398,606,.42],[64,668,.9],[1127,673,.68]];
  for(const [x,y,size] of beds)for(let i=0;i<6;i++){const scale=size*(.2+r()*.8);
    items.push({x:x+(r()-.5)*167,y:y-130*scale+r()*18,scale,lean:(r()-.5)*.62,variety:deep&&i%3!==2?1:i%4===0?2:0,seed:Math.floor(r()*99999)});}
  return items;
}
function cavern(c,id) {
  const r=seeded(971+id), deep=id===2, menu=id===0;
  c.fillStyle=gradient(c,0,0,0,720,C.background,deep?'#182631':'#183a32',deep?'#122427':'#15392e',C.ink);c.fillRect(0,0,1280,720);
  halo(c,deep?860:370,285,525,deep?'#79588265':'#7ab99b65');
  // A limestone aperture around the luminous back wall. Each layer has fluted strata.
  for(let layer=0;layer<3;layer++){
    const roof=new Path2D();roof.moveTo(-10,-10);roof.lineTo(-10,290-layer*55);
    const pts=[];
    for(let x=-10;x<=1330;x+=15){
      const edge=Math.abs((x-620)/655), crag=14*Math.sin(x/24+layer)+8*Math.sin(x/10+layer);
      const yy=60+200*edge*edge+44*Math.sin(x/182+layer)+crag-layer*30;
      pts.push([x,yy]);roof.lineTo(x,yy);
    }
    roof.lineTo(1330,-10);roof.closePath();c.fillStyle=gradient(c,0,0,0,300,C.background,deep?'#2c333b':'#2c453a');c.fill(roof);
    c.save();c.clip(roof);
    for(let j=0;j<14;j++){
      c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i],yy=y-j*6+Math.sin(x/46+j*.27)*j;
        if(i)c.lineTo(x,yy);else c.moveTo(x,yy);}
      c.strokeStyle=j%3?'#81907b16':'#12201c65';c.lineWidth=1+j%3;c.stroke();
    }c.restore();
  }
  // Distant vaulted columns, with strata running down their shaded edges.
  for(let i=0;i<15;i++){const x=i*94+r()*43,w=10+r()*43,end=96+r()*125+100*Math.abs((x-620)/655);
    c.beginPath();c.moveTo(x-w,-20);c.bezierCurveTo(x+w*.4,93,x-w*.8,215,x-6,end);
    c.bezierCurveTo(x+13,end-110,x+w*.1,160,x+w,-20);c.fillStyle=gradient(c,x-w,0,x+w,0,'#11282280','#172d2a80','#2c48425a');c.fill();}
  for(let i=0;i<16;i++){const x=r()*1280,width=8+r()*50;
    c.fillStyle=gradient(c,0,48,0,520,deep?'#9b94d413':'#a7ead719','#aaccc000');
    c.beginPath();c.moveTo(x,45);c.lineTo(x+width,45);c.lineTo(x-100,550);c.lineTo(x-width-160,550);c.fill();}
  ridge(c,r,530,63,'#102921','#3d62533a');ridge(c,r,608,75,deep?'#152428':'#15312a','#43695278');
  // Far fruiting bodies are silhouettes in the mist.
  c.save();c.globalAlpha=.32;for(let i=0;i<30;i++){const x=r()*1280,s=.06+r()*.16;
    fungus(c,x,515+r()*63-132*s,s,(r()-.5)*.5,deep?1:0,i);}c.restore();
  for(let i=0;i<(deep?30:19);i++){const x=r()*1280,y=-28-r()*20;
    roots(c,r,x,y,22+r()*(deep?67:44),1.5,4,'#1f3a32');}
  ridge(c,r,686,76,deep?'#101f23':'#112a22','#6c86674d');
  for(let i=0;i<48;i++){const x=r()*1280,y=654+r()*63;roots(c,r,x,y,8+r()*26,-.3-r()*2.3,3,deep?'#766a795a':'#8ca78a54');}
  // Leaf mould and fern fronds anchor the shelves to the near floor.
  for(let i=0;i<54;i++){
    const x=r()*1280, y=(i%4?691:602)+r()*25, height=11+r()*(deep?49:35),lean=(r()-.5)*height;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+lean*.25,y-height*.6,x+lean,y-height);
    c.strokeStyle='#718e6d77';c.lineWidth=.9;c.stroke();
    for(let j=1;j<=7;j++){const t=j/8,baseX=x+lean*t*t,baseY=y-height*t;
      for(const side of [-1,1]){const length=height*.38*Math.sin(Math.PI*t);
        c.beginPath();c.moveTo(baseX,baseY);c.quadraticCurveTo(baseX+side*length*.6,baseY-1,baseX+side*length,baseY-length*.7);
        c.quadraticCurveTo(baseX+side*length*.4,baseY-length*.62,baseX,baseY);c.fillStyle=deep?'#40534c':'#365743';c.fill();}
    }
  }
  for(const f of makeColonies(deep?2:1)){
    if(menu&&f.x>600)continue;
    const footX=f.x-f.scale*(11*Math.cos(f.lean)+130*Math.sin(f.lean)),footY=f.y+f.scale*130*Math.cos(f.lean);
    c.save();c.translate(footX,footY);
    const sw=35*f.scale;ellipse(c,0,1,sw+4,4+3*f.scale,'#091b16bb',true);
    for(let i=0;i<12;i++){
      const xx=(r()-.5)*sw*1.8,yy=(r()-.5)*4;
      ellipse(c,xx,yy,3+r()*8*f.scale,1+r()*2,deep?'#41473f':'#3b503e',true);
      path(c,[[xx,yy],[xx+6,yy-.5]],'#85937850',.8);
    }c.restore();
    halo(c,f.x,f.y,62*f.scale,(f.variety===1?'#cb8ef5':'#7fedb8')+'29');
    fungus(c,f.x,f.y,f.scale,f.lean,f.variety,f.seed);
  }
  // Light grazes the limestone rim and catches only the upper edges of the near bed.
  if(!menu){
    halo(c,deep?980:355,185,265,deep?'#ac80d81b':'#b5e9b919');
    for(let i=0;i<28;i++){
      const x=r()*1280,y=654+r()*29;
      path(c,[[x-5,y+1],[x,y],[x+4+r()*11,y+1]],deep?'#b293c641':'#b9c99c43',.8);
    }
  }
  // Static pigment grain, embedded in the cached plate.
  for(let i=0;i<12000;i++){c.fillStyle=i%2?'#c5eac00a':'#010d1115';c.fillRect(r()*1280,r()*720,1+r()*2,1);}
  if(menu){c.fillStyle=gradient(c,0,0,1050,0,'#071411ef','#0b211be6','#0d211bd0','#0a171875');c.fillRect(0,0,1280,720);specimen(c);}
  c.fillStyle=gradient(c,0,0,0,720,'#06110eee','#07141122','#08191205','#07181300','#08140fd9');c.fillRect(0,0,1280,720);
}

export class EnvironmentRenderer {
  draw(ctx,id) {
    if(this.id!==id){
      this.id=id;this.canvas??=document.createElement('canvas');
      this.canvas.width=1280;this.canvas.height=720;cavern(this.canvas.getContext('2d'),id);
    }
    ctx.drawImage(this.canvas,0,0);
  }
}
