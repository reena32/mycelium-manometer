import {AudioSettings} from './AudioSettings.js';
import {SoundLibrary} from './SoundLibrary.js';

export class AudioManager{
  constructor(settings=new AudioSettings(),create=()=>new (globalThis.AudioContext??globalThis.webkitAudioContext)(),library=c=>new SoundLibrary(c),onStatus=()=>{}){
    Object.assign(this,{settings,create,library,onStatus});this.phases=new Map();this.critical=new Set();
    this.contextChanged=()=>this.reportStatus();
    this.reportStatus();
  }
  get status(){
    if(this.settings.values.muted)return 'muted';
    if(this.failed)return 'unavailable';
    if(this.ctx?.state==='running')return 'enabled';
    return this.ctx?'blocked':'waiting';
  }
  reportStatus(){
    const status=this.status;
    if(this.lastStatus===status)return;
    this.lastStatus=status;
    this.onStatus(status);
  }
  unlock(){
    if(this.failed||this.hidden||this.blocked||this.settings.values.muted)return;
    if(!this.ctx){
      try{
        this.ctx=this.create();
        this.sound=this.library(this.ctx);
        this.sound.mix(this.settings.values);
        this.ctx.addEventListener?.('statechange',this.contextChanged);
      }catch{
        this.failed=true;
        this.destroy();
        this.reportStatus();
        return;
      }
    }
    if(this.ctx.state!=='running'){
      try{
        // A prior resume can stay pending until the browser sees a new activation.
        const attempt=Promise.resolve(this.ctx.resume()).catch(()=>{}).finally(()=>{
          if(this.pending===attempt)this.pending=null;
          this.reportStatus();
        });
        this.pending=attempt;
      }catch{
        this.reportStatus();
      }
    }
    this.reportStatus();
  }
  setBlocked(blocked){
    if(this.blocked===blocked)return;
    this.blocked=blocked;
    if(blocked)this.sound?.clear();
  }
  preference(name,value){
    this.settings.set(name,value);this.sound?.mix(this.settings.values);
    if(this.settings.values.muted)this.sound?.clear();else this.unlock();
    this.reportStatus();
  }
  visibility(hidden){
    this.hidden=hidden;
    if(hidden){this.sound?.clear();if(this.ctx?.state==='running')this.ctx.suspend().catch(()=>{});}
    this.reportStatus();
    // A hidden context can be unlocked by the next visible user gesture.
  }
  actionCue(name){
    if(this.ctx?.state==='suspended'&&this.pending){
      const room=this.room,mode=this.mode;
      this.pending.then(()=>{if(room===this.room&&mode===this.mode)this.cue(name)});
    }else this.cue(name);
  }
  cue(name){if(this.sound&&this.ctx.state==='running'&&!this.hidden&&!this.blocked&&!this.settings.values.muted)this.sound.cue(name)}
  sync(s){
    const previousMode=this.mode,fresh=this.room!==s.tanks,changed=previousMode!==s.mode;
    const playing=s.mode==='PLAYING',hold=s.mode==='STABILIZING',active=playing||hold;
    if(fresh){this.room=s.tanks;this.receipt=null;this.tx='';this.critical.clear();this.phases.clear();}
    if(fresh||changed&&!active)this.sound?.clear();
    this.mode=s.mode;
    const live=this.sound&&!this.hidden&&!this.blocked&&!this.settings.values.muted&&this.ctx.state==='running';
    const p=s.activePressurePulse,key=p?p.status+':'+p.id:'';
    if(live){
      const bed=s.mode==='MENU'?'menu':active||s.mode==='LEVEL_BRIEFING'?'room'+s.currentLevel:null;
      this.sound.layer('bed',bed);
      if(this.bed!==bed||fresh){this.bed=bed;this.nextTexture=this.ctx.currentTime+4.7;}
      if(bed&&this.ctx.currentTime>=this.nextTexture){
        this.sound.texture(bed);this.nextTexture=this.ctx.currentTime+5+Math.random()*4;
      }
      this.sound.layer('flow',playing&&p&&p.status!=='TRAPPED'?key:null);
      const chord=this.sound.layer('hold',hold?'restoring':null);
      if(chord&&this.holdTick!==s.stabilizeTicks)chord.voices[1].frequency.setTargetAtTime(386+6.44*s.stabilizeTicks/s.requiredTicks,this.ctx.currentTime,.04);
    }
    this.holdTick=hold?s.stabilizeTicks:null;
    if(playing&&key&&key!==this.tx)this.cue({TRAVELLING:'launch',TRAPPED:'intercept',RETURNING:'return'}[p.status]);
    this.tx=key;
    for(const pod of s.hazards){
      if(playing&&s.sporeCycling&&this.phases.has(pod.id)&&this.phases.get(pod.id)!==pod.state&&pod.state!=='DORMANT')this.cue(pod.state);
      this.phases.set(pod.id,pod.state);
    }
    let warn=false;
    for(const tank of s.tanks){
      if(tank.pressure>=90&&tank.pressure<s.blowoutThreshold){
        if(!this.critical.has(tank.id))warn=true;
        this.critical.add(tank.id);
      }else this.critical.delete(tank.id);
    }
    if(playing&&(warn||previousMode==='LEVEL_BRIEFING'&&this.critical.size>0))this.cue('critical');
    const r=s.lastTransferResult;
    if(r&&r!==this.receipt&&!r.blowout&&s.mode!=='GAME_OVER'){
      this.cue(r.recovered?'recovered':'delivery');
      if(r.becameBalanced&&!r.recovered)this.cue('alignment');
      if(r.refunded&&!r.recovered)this.cue('refund');
    }
    this.receipt=r;
    if(changed&&s.mode==='GAME_OVER')this.cue(s.failure.reason);
    if(changed&&['LEVEL_COMPLETE','VICTORY'].includes(s.mode))this.cue(s.mode);
  }
  destroy(){this.sound?.clear();this.ctx?.removeEventListener?.('statechange',this.contextChanged);this.ctx?.close().catch(()=>{});this.sound=null;this.ctx=null;}
}
