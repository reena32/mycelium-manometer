import { C } from './visualTheme.js';
import { seeded } from './EnvironmentRenderer.js';
import { ellipse,halo } from './drawing.js';

export class Effects {
  constructor(){
    this.sparks=Array.from({length:64},()=>({life:0}));
    const r=seeded(93);
    this.dust=Array.from({length:24},()=>({x:r()*1280,y:r()*720,size:.5+r()*1.3,phase:r()*6.28}));
  }
  reset(room){
    this.room=room;this.stage='';this.receipt=null;this.mode=null;this.clock=0;this.ring=null;
    for(const p of this.sparks)p.life=0;
  }
  burst(at,color,count,seed){
    if(!at)return;
    const rand=seeded(seed);
    for(const p of this.sparks){if(p.life>0)continue;
      const a=rand()*Math.PI*2,speed=12+rand()*29;
      Object.assign(p,{x:at.x,y:at.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:.35+rand()*.55,color});
      if(--count===0)break;
    }
  }
  update(s,dt,reduced){
    if(this.room!==s.tanks)this.reset(s.tanks);
    if(reduced){if(!this.reduced)this.reset(s.tanks);this.reduced=true;this.stage=s.activePressurePulse?.id+':'+s.activePressurePulse?.status;this.receipt=s.lastTransferResult;return;}
    this.reduced=false;
    if(s.mode==='PAUSED')return;
    if(s.mode!==this.mode && (s.mode==='VICTORY'||s.mode==='LEVEL_COMPLETE')){
      for(const t of s.tanks.filter(t=>s.targetTankIds.includes(t.id)))this.burst(t,C.green,10,17+t.x);
    }
    this.mode=s.mode;
    this.clock+=dt;
    for(const p of this.sparks)if(p.life>0){p.life=Math.max(0,p.life-dt);p.x+=p.vx*dt;p.y+=p.vy*dt;}
    if(this.ring)this.ring.life-=dt;
    const tx=s.activePressurePulse,key=tx?tx.id+':'+tx.status:'';
    if(tx && key!==this.stage){
      const color=tx.status==='RETURNING'?C.amber:tx.status==='TRAPPED'?C.magenta:C.cyan;
      this.burst(tx.position,color,9,tx.id);
    }
    this.stage=key;
    const r=s.lastTransferResult;
    if(r && this.receipt!==r){
      const at=s.tanks.find(t=>t.id===(r.recovered?r.sourceId:r.destinationId));
      this.burst(at,r.blowout?C.red:r.recovered?C.amber:C.cyan,r.blowout?32:12,r.id*91);
      const focus=r.refunded?s.manometers.find(m=>m.id===r.manometerId):at;
      this.ring={x:focus.x,y:focus.y,life:.85,color:r.refunded?C.green:r.blowout?C.red:C.cyan};
    }
    this.receipt=r;
  }
  ambient(c,id,restore,reduced){
    if(this.ring?.life>0&&this.receipt&&!this.receipt.blowout&&!this.receipt.recovered)halo(c,this.ring.x*.92-75,Math.min(620,this.ring.y*.92+130),85,C.green+Math.round(44*this.ring.life).toString(16).padStart(2,'0'));
    if(restore){
      c.save();c.globalAlpha=.32*restore;c.strokeStyle=C.mint;c.lineWidth=1.3;
      for(const edge of [0,1280]){const dir=edge===0?1:-1;c.beginPath();c.moveTo(edge,620);c.bezierCurveTo(edge+dir*100,561,edge+dir*130,644,edge+dir*250,583);c.stroke();}
      c.restore();
      halo(c,550,480,420,C.mint+Math.round(50*restore).toString(16).padStart(2,'0'));
      for(const x of [90,1150])halo(c,x,530,134,C.green+Math.round(39*restore).toString(16).padStart(2,'0'));
    }
    if(reduced)return;
    const t=this.clock;
    for(const p of this.dust){
      const x=p.x+7*Math.sin(t*.22+p.phase),y=((p.y-t*3)%720+720)%720;
      c.globalAlpha=.22+.16*Math.sin(p.phase+t*.8);
      ellipse(c,x,y,p.size,p.size,id===2?C.violet:C.mint,true);
    }
    c.globalAlpha=1;
    const x=id===0?946:66,y=id===0?276:550;
    const intensity=Math.round(18+7*Math.sin(t*.8));
    halo(c,x,y,id===0?130:105,(id===2?C.violet:C.green)+intensity.toString(16).padStart(2,'0'));
  }
  draw(c){
    for(const p of this.sparks)if(p.life>0){c.globalAlpha=Math.min(1,p.life*2);ellipse(c,p.x,p.y,1.6,1.6,p.color,true);}
    c.globalAlpha=1;
    if(this.ring?.life>0){const r=this.ring;c.globalAlpha=Math.min(1,r.life*1.6);ellipse(c,r.x,r.y,18+(1-r.life)*34,12+(1-r.life)*18,r.color);c.globalAlpha=1;}
  }
}
