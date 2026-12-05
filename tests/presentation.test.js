import { AudioPanel } from '../src/ui/AudioPanel.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { levels } from '../src/config/levels.js';
import { Effects } from '../src/rendering/Effects.js';
import { Renderer } from '../src/rendering/Renderer.js';
import { liquidSurfaces, spore, sporePose, transport } from '../src/rendering/Instruments.js';
import { makeColonies } from '../src/rendering/EnvironmentRenderer.js';
import { branchJunction,tendrilRadius } from '../src/systems/HazardSystem.js';
import { PULSE_RADIUS } from '../src/systems/PulseSystem.js';
import { TransferSystem } from '../src/systems/TransferSystem.js';

const room=(id=2)=>{const s=new GameState();s.load(levels[id-1]);return s};
function context(){
  const ellipses=[];
  const gradient=()=>({addColorStop(){}});
  return new Proxy({ellipses,ellipse:(...args)=>ellipses.push(args),createLinearGradient:gradient,createRadialGradient:gradient},
    {get:(target,key)=>target[key]??(()=>{})});
}

test('static fungal beds are repeatable and distinct between rooms',()=>{
  assert.deepEqual(makeColonies(1),makeColonies(1));assert.notDeepEqual(makeColonies(1),makeColonies(2));
});
test('U-tube surfaces align at zero, reverse together and stay inside the glass',()=>{
  assert.deepEqual(liquidSurfaces(0),{left:-9,right:-9});
  for(const diff of [1,10,60,2000]){
    const a=liquidSurfaces(diff),b=liquidSurfaces(-diff);
    assert.ok(a.left>a.right && a.right>=-25 && a.left<8);
    assert.equal(a.left,b.right);assert.equal(a.right,b.left);
  }
});
test('only an active spore draws a full-size collision tip at the shared junction',()=>{
  const s=room(),pod=s.hazards[0],tip=branchJunction(s,pod);
  for(const phase of ['DORMANT','WARNING','ACTIVE','RECOVERY']){
    pod.state=phase;pod.phaseElapsed=.5;const c=context();spore(c,pod,tip,s,false);
    const atTip=c.ellipses.some(([x,y,rx,ry])=>x===tip.x && y===tip.y && rx===tendrilRadius && ry===rx);
    assert.equal(atTip,phase==='ACTIVE');assert.equal(sporePose(pod,s.transport).reach===1,atTip);
  }
});
test('capsule core uses the authoritative position and collision radius',()=>{
  const s=room(1),v=new TransferSystem(s);v.select('M1');v.execute();v.update();
  const c=context(),p=s.activePressurePulse;transport(c,p,false,false);
  assert.ok(c.ellipses.some(([x,y,rx,ry])=>x===p.position.x && y===p.position.y && rx===PULSE_RADIUS && ry===rx));
});
test('range adjustments keep displayed and accessible percentages in sync',()=>{
  const output={value:''};
  const input={name:'effects',value:'38',setAttribute(name,value){this[name]=value}};
  AudioPanel.prototype.showValue.call({dialog:{querySelector:()=>output}},input);
  assert.equal(output.value,'38%');assert.equal(input['aria-valuetext'],'38%');
});

test('particle pool has a hard cap and returns to idle after expiry',()=>{
  const s=room(),fx=new Effects();fx.update(s,0,false);
  for(let i=0;i<300;i++)fx.burst(s.tanks[0],'green',10,i);
  assert.equal(fx.sparks.filter(p=>p.life>0).length,64);assert.equal(fx.dust.length,24);
  fx.update(s,1,false);assert.ok(fx.sparks.every(p=>p.life===0));
});
test('room reset clears events and repeated frames emit one launch burst',()=>{
  const s=room(1),v=new TransferSystem(s),fx=new Effects();v.select('M1');v.execute();
  fx.update(s,0,false);assert.equal(fx.sparks.filter(p=>p.life>0).length,9);
  fx.update(s,0,false);assert.equal(fx.sparks.filter(p=>p.life>0).length,9);
  s.load(levels[0]);fx.update(s,0,false);assert.equal(fx.ring,null);assert.ok(fx.sparks.every(p=>!p.life));
});
test('pause freezes visual effects and reduced motion clears decorative motion',()=>{
  const s=room(1),v=new TransferSystem(s),fx=new Effects();v.select('M1');v.execute();fx.update(s,.1,false);
  const before=structuredClone(fx.sparks);s.transition('PAUSED');fx.update(s,1,false);assert.deepEqual(fx.sparks,before);
  fx.update(s,.1,true);assert.ok(fx.sparks.every(p=>!p.life));assert.equal(fx.clock,0);
});
test('repeated rendering preserves the entire authoritative state during transport',()=>{
  const previousWindow=globalThis.window,previousPath=globalThis.Path2D;
  globalThis.window={devicePixelRatio:1,matchMedia:()=>({matches:false})};
  globalThis.Path2D=class {constructor(){return new Proxy({},{get:()=>()=>{}})}};
  try{
    const s=room(),v=new TransferSystem(s);v.select('M1');v.execute();v.update();const before=structuredClone(s);
    const renderer=new Renderer({ctx:context(),dpr:1});let paints=0;renderer.environment.draw=()=>{paints++};
    renderer.render(s,.016,'M1',false);renderer.render(s,.007,'M1',false);
    assert.equal(paints,1,'same tick can reuse the scene');renderer.render(s,.016,null,true);
    assert.equal(paints,2,'input changes redraw immediately');
    assert.deepEqual({...s},before);
  }finally{if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
    if(previousPath===undefined)delete globalThis.Path2D;else globalThis.Path2D=previousPath;}
});
