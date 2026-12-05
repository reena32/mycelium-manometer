// Every note uses a soft attack and exponential release. Frequencies are in Hz.
const cues={
 play:[262,392],begin:[330,440],select:[495],direction:[294,349],quantity:[392],rejected:[155,140],
 pause:[330,247],resume:[247,330],restart:[196,294],continue:[392,494],again:[330,392],menu:[330,262],
 launch:[174,261],delivery:[440,554],alignment:[330,415,494],refund:[554,659,831],
 WARNING:[211,235],ACTIVE:[151,178],RECOVERY:[208,156],intercept:[117,83],return:[164,196],recovered:[196,294],
 critical:[98,98],PRESSURE_BLOWOUT:[117,65],CHAMBER_BLOWOUT:[105,60],MOVE_BUDGET_EXHAUSTED:[294,247,196],
 TIME_EXPIRED:[247,220,165],LEVEL_COMPLETE:[262,330,392,523],VICTORY:[262,330,392,494,523,659]
};
const musical=new Set(['alignment','refund','LEVEL_COMPLETE','VICTORY','MOVE_BUDGET_EXHAUSTED','TIME_EXPIRED']);
export class SoundLibrary{
  constructor(ctx){
    this.ctx=ctx;this.sources=new Set();this.voices=new Set();this.loops=new Map();
    this.master=ctx.createGain();this.master.gain.value=0;
    this.limiter=ctx.createDynamicsCompressor();this.limiter.threshold.value=-16;
    this.master.connect(this.limiter);this.limiter.connect(ctx.destination);
    this.buses={};for(const name of ['effects','ambient','music']){
      const bus=ctx.createGain();bus.connect(this.master);this.buses[name]=bus;
    }
    this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const data=this.noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  mix(v){
    const t=this.ctx.currentTime;
    for(const [node,level] of [[this.master,v.muted?0:v.master],[this.buses.effects,v.effects],[this.buses.music,v.effects*.85],[this.buses.ambient,v.ambient]]){
      node.gain.setTargetAtTime(level,t,.008);
    }
  }
  voice(bus,hz,volume,type='sine',duration=0,delay=0){
    const c=this.ctx,start=c.currentTime+delay,env=c.createGain();
    const source=type==='noise'?c.createBufferSource():c.createOscillator();
    this.sources.add(source);
    let filter,stopping=false;
    if(type==='noise'){source.buffer=this.noise;source.loop=true;filter=c.createBiquadFilter();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.6;source.connect(filter);filter.connect(env);}
    else{source.type=type;source.frequency.value=hz;source.connect(env);}
    env.connect(this.buses[bus]);env.gain.value=.00001;env.gain.setValueAtTime(.00001,start);
    env.gain.exponentialRampToValueAtTime(volume,start+(duration ? .018 : .16));
    const voice={source,frequency:filter?.frequency??source.frequency,stop:()=>{
      if(stopping)return;stopping=true;
      const now=c.currentTime;
      if(env.gain.cancelAndHoldAtTime)env.gain.cancelAndHoldAtTime(now);
      else env.gain.cancelScheduledValues?.(now);
      env.gain.setTargetAtTime(.00001,now,.008);source.stop(now+.04);
    }};
    source.onended=()=>{this.sources.delete(source);source.disconnect();filter?.disconnect();env.disconnect();this.voices.delete(voice)};
    source.start(start);
    if(duration){env.gain.exponentialRampToValueAtTime(.00001,start+duration);source.stop(start+duration+.01);this.voices.add(voice);}
    return voice;
  }
  texture(key){
    if(this.voices.size>=16||this.sources.size>=32)return;
    const hz=key==='room2'?165:key==='room1'?587:392;
    const v=this.voice('ambient',hz,.022,'sine',.48);
    v.frequency.exponentialRampToValueAtTime(hz*.71,this.ctx.currentTime+.32);
  }
  cue(name){
    const notes=cues[name];if(!notes)return;
    const music=musical.has(name),organic=['launch','WARNING','ACTIVE','RECOVERY','intercept','PRESSURE_BLOWOUT','CHAMBER_BLOWOUT'].includes(name);
    const note=(...args)=>{if(this.voices.size<16&&this.sources.size<32)return this.voice(...args)};
    if(organic)note('effects',name.includes('BLOWOUT')?320:740,.08,'noise',.27);
    notes.forEach((hz,i)=>{
      const v=note(music?'music':'effects',hz,music ? .08 : .06,i%2?'triangle':'sine',music ? .7 : .23,i*(music?.085:.047));
      if(v&&!music)v.frequency.exponentialRampToValueAtTime(hz*.94,this.ctx.currentTime+i*.047+.18);
    });
  }
  layer(slot,key){
    const old=this.loops.get(slot);if(old?.key===key)return old;
    if(old){old.voices.forEach(v=>v.stop());this.loops.delete(slot);}
    if(!key||this.sources.size+(slot==='bed'?4:2)>32)return;
    let voices;
    if(slot==='bed'){
      const root=key==='menu'?98:key==='room1'?110:82.41;
      voices=[this.voice('ambient',root,.048),this.voice('ambient',root*(key==='room2'?1.19:1.501),.035,'triangle'),
        this.voice('ambient',root*2+.31,.021),this.voice('ambient',root*6,.055,'noise')];
    }else if(slot==='flow'){
      const back=key.startsWith('RETURNING');voices=[this.voice('effects',back?183:384,.059,'noise'),this.voice('effects',back?146.83:293.66,.024)];
    }else voices=[this.voice('music',261.63,.052),this.voice('music',386,.043,'triangle')];
    const layer={key,voices};this.loops.set(slot,layer);return layer;
  }
  clear(){
    for(const key of this.loops.keys())this.layer(key,null);
    for(const v of this.voices)v.stop();
  }
}
