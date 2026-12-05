import {Effects} from '../src/rendering/Effects.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {AudioManager} from '../src/audio/AudioManager.js';
import {AudioSettings,defaults,validated} from '../src/audio/AudioSettings.js';
import {SoundLibrary} from '../src/audio/SoundLibrary.js';
import {GameState} from '../src/core/GameState.js';
import {LevelManager} from '../src/systems/LevelManager.js';
import {TransferSystem} from '../src/systems/TransferSystem.js';
import {ProgressStore} from '../src/systems/ProgressStore.js';
import {networkPressure} from '../src/systems/PressureSystem.js';

function fakeContext(){
  const sources=[];
  const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){}});
  const node=()=>({gain:param(),threshold:param(),Q:param(),frequency:param(),connect(){},disconnect(){this.disconnected=true}});
  const source=()=>{const obj={...node(),start(){},stop(){this.stopped=true}};sources.push(obj);return obj};
  return {state:'running',currentTime:1,sampleRate:32,sources,createGain:node,createBiquadFilter:node,createDynamicsCompressor:node,
    createOscillator:source,createBufferSource:source,createBuffer:()=>({getChannelData:()=>new Float32Array(64)}),
    suspend(){this.state='suspended';return Promise.resolve()},resume(){this.state='running';return Promise.resolve()},close(){return Promise.resolve()}};
}
function setup(){
  const c=fakeContext(),a=new AudioManager(new AudioSettings(null),()=>c),s=new GameState(),m=new LevelManager(s,new ProgressStore(null)),v=new TransferSystem(s);
  a.unlock();const cues=[];const play=a.sound.cue.bind(a.sound);a.sound.cue=n=>{cues.push(n);play(n)};
  return {a,s,c,m,v,cues};
}
test('preferences clamp finite levels, reject bad fields and survive restricted storage',()=>{
  assert.deepEqual(validated({master:4,ambient:-1,effects:NaN,muted:1}),{...defaults,master:1,ambient:0});
  for(const value of ['null','broken','{"version":9}'])assert.deepEqual(new AudioSettings({getItem:()=>value}).values,defaults);
  const prefs=new AudioSettings({getItem(){throw Error()},setItem(){throw Error()}});prefs.set('muted',true);assert.ok(prefs.values.muted);
});
test('audio initialization is lazy, muted gestures skip creation, failures are isolated',()=>{
  let calls=0;const a=new AudioManager(new AudioSettings(null),()=>{calls++;throw Error('unavailable')});
  a.sync(new GameState());a.preference('muted',true);a.unlock();assert.equal(calls,0);
  a.preference('muted',false);a.unlock();assert.equal(calls,1);assert.equal(a.sound,null);
});
test('voice limit, release callbacks and loop reuse',()=>{
  const c=fakeContext(),lib=new SoundLibrary(c);
  for(let i=0;i<100;i++)lib.cue('VICTORY');assert.equal(lib.voices.size,16);
  const bed=lib.layer('bed','menu');assert.equal(bed,lib.layer('bed','menu'));assert.equal(c.sources.length,20);
  lib.clear();assert.ok(c.sources.every(x=>x.stopped));for(const x of c.sources)x.onended();
  assert.equal(lib.voices.size,0);assert.ok(c.sources.every(x=>x.disconnected));assert.equal(lib.loops.size,0);
});
test('visibility stops beds until another unmuted gesture',async()=>{
  const {a,c,s}=setup();a.sync(s);assert.ok(a.sound.loops.size);a.visibility(true);a.visibility(false);
  a.sync(s);assert.equal(a.sound.loops.size,0);assert.equal(c.state,'suspended');a.unlock();await a.pending;a.sync(s);assert.ok(a.sound.loops.size);
  a.preference('muted',true);a.sync(s);assert.equal(a.sound.loops.size,0);
});
for(const status of ['TRAVELLING','TRAPPED','RETURNING'])test('pause and restart discard '+status+' audio',()=>{
  const {a,s,m,v,cues}=setup();m.load(2);a.sync(s);v.select('M3');v.execute();s.activePressurePulse.status=status;a.sync(s);
  const count=cues.length;a.sync(s);assert.equal(cues.length,count);
  m.action('pause');a.sync(s);assert.equal(a.sound.loops.size,0);m.action('resume');a.sync(s);
  assert.equal(a.sound.loops.has('flow'),status!=='TRAPPED');m.restart();a.sync(s);assert.equal(a.sound.loops.has('flow'),false);
});
test('authoritative phase and refund transitions do not replay',()=>{
  const {a,s,m,cues}=setup();m.load(1);a.sync(s);for(let i=0;i<500;i++)a.sync(s);assert.ok(!cues.includes('WARNING'));
  m.load(2);a.sync(s);s.hazards[0].state='WARNING';a.sync(s);a.sync(s);assert.equal(cues.filter(x=>x==='WARNING').length,1);
  s.lastTransferResult={becameBalanced:true,refunded:false};a.sync(s);assert.ok(!cues.includes('refund'));
  s.lastTransferResult={becameBalanced:true,refunded:true};a.sync(s);a.sync(s);assert.equal(cues.filter(x=>x==='refund').length,1);
  s.lastTransferResult={recovered:true,refunded:false};a.sync(s);assert.equal(cues.at(-1),'recovered');
});
test('blocked resume is handled and a later gesture retries',async()=>{
  const c=fakeContext();c.state='suspended';c.resume=()=>Promise.reject(Error('gesture required'));
  const a=new AudioManager(new AudioSettings(null),()=>c);a.unlock();await a.pending;assert.equal(a.pending,null);
  c.resume=()=>{c.state='running';return Promise.resolve()};a.unlock();await a.pending;assert.equal(c.state,'running');
});
test('critical entry and terminal reasons sound once',()=>{
  for(const reason of ['PRESSURE_BLOWOUT','MOVE_BUDGET_EXHAUSTED','TIME_EXPIRED']){
    const {a,s,m,cues}=setup();m.load(1);a.sync(s);s.tanks[1].pressure=92;a.sync(s);a.sync(s);
    assert.equal(cues.filter(x=>x==='critical').length,2);
    s.failure={reason};s.transition('GAME_OVER');a.sync(s);a.sync(s);
    assert.equal(cues.filter(x=>x===reason).length,1);assert.equal(a.sound.loops.size,0);
  }
});
for(const [mute,reduced] of [[false,false],[true,false],[true,true]])test('reference campaign with audio mute = '+mute+', reduced motion = '+reduced,()=>{
  const {a,s,m,v,cues}=setup();a.preference('muted',mute);
  const effects=new Effects();
  const sync=()=>a.sync(s),tick=()=>{m.update(v);sync();effects.update(s,1/60,reduced)};
  const send=(g,q,d='forward')=>{v.select(g);v.setQuantity(q);v.setDirection(d);assert.ok(v.execute().ok);sync();
    for(let i=0;i<600&&s.activePressurePulse;i++)tick();assert.equal(s.activePressurePulse,null)};
  m.action('play');m.action('begin');sync();send('M1',20);send('M1',10);
  for(let i=0;i<120;i++)tick();assert.equal(s.simulationTicks,346);assert.equal(networkPressure(s).total,180);
  m.action('continue');sync();m.action('begin');send('M1',20);send('M3',15);send('M2',20,'reverse');send('M1',20);
  while(s.simulationTicks<420)tick();send('M3',15);send('M1',10);for(let i=0;i<180;i++)tick();
  const before=structuredClone(s);sync();sync();assert.deepEqual({...s},before);assert.equal(s.mode,'VICTORY');assert.equal(s.simulationTicks,715);
  assert.equal(networkPressure(s).total,300);assert.equal(m.store.records.campaign.stars,6);
  assert.equal(cues.filter(x=>x==='VICTORY').length,mute?0:1);assert.equal(cues.filter(x=>x==='refund').length,mute?0:3);
});
