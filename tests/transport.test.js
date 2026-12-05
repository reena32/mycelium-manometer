import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { STEP } from '../src/config/constants.js';
import { levels } from '../src/config/levels.js';
import { TransferSystem } from '../src/systems/TransferSystem.js';
import { evaluateObjective, networkPressure, totalPressure } from '../src/systems/PressureSystem.js';
import { pipePath } from '../src/rendering/roomLayout.js';
import { intercepts, branchJunction, chamberBlowout } from '../src/systems/HazardSystem.js';
import { makePath, positionAt, traversedPoints } from '../src/systems/PulseSystem.js';

function setup(level=2) {
  const s=new GameState(); s.load(levels[level-1]);
  const valve=new TransferSystem(s), initial=totalPressure(s);
  const tick=(count=1)=>{
    for(let i=0;i<count;i++){
      valve.update();
      assert.equal(networkPressure(s).total,initial,'conserved on each fixed step');
    }
  };
  const start=(id,q,d='forward')=>{
    valve.select(id); valve.setQuantity(q); valve.setDirection(d);
    assert.ok(valve.execute().ok);
  };
  const until=(condition)=>{
    for(let i=0;!condition() && i<700;i++) tick();
    assert.ok(condition(),'condition reached within bounded simulation time');
  };
  const settle=()=>until(()=>!s.activePressurePulse);
  return {s,valve,start,tick,until,settle};
}
const values=s=>s.tanks.map(t=>t.pressure);

test('commit escrows cargo, rejects duplicates and retains original route during inspection',()=>{
  const {s,valve,start,tick,settle}=setup(1);
  start('M1',20); assert.deepEqual(values(s),[70,30,60]); assert.equal(s.remainingMoves,7);
  assert.deepEqual(networkPressure(s),{tanks:160,transit:20,trapped:0,total:180});
  const before=structuredClone(s); assert.equal(valve.execute().ok,false); assert.deepEqual({...s},before);
  valve.select('M2'); valve.setQuantity(5); tick(15); assert.equal(s.activePressurePulse.proposal.quantity,20);
  settle(); tick(60); assert.deepEqual(values(s),[70,50,60]); assert.equal(s.remainingMoves,7);
  assert.equal(s.lastTransferResult.manometerId,'M1');
});
test('reverse path visits the same elbow and gauge positions, in reverse order',()=>{
  const {s}=setup(1), a=pipePath(s,'M1','A'), b=pipePath(s,'M1','B');
  for(let d=0;d<=a.length;d+=5) assert.deepEqual(positionAt(a,d),positionAt(b,a.length-d));
  assert.deepEqual(positionAt(a,20),{x:345,y:265});
  assert.deepEqual(positionAt(a,45),{x:360,y:275});
});
test('same commands and fixed ticks replay identical motion and phase',()=>{
  function replay(){const {s,tick,start}=setup(); tick(65); start('M1',10); tick(14); return structuredClone(s);}
  assert.deepEqual(replay(),replay());
});
test('tutorial remains dormant across multiple full cycles',()=>{
  const {s,tick}=setup(1); tick(900); assert.equal(s.hazards[0].state,'DORMANT'); assert.equal(s.hazards[0].phaseElapsed,0);
});
test('cycle boundaries, durations and initial offsets are exact at 60 Hz',()=>{
  const {s,tick}=setup(); const states=()=>s.hazards.map(h=>h.state);
  assert.deepEqual(states(),['DORMANT','WARNING']); assert.equal(s.hazards[1].phaseElapsed,.5);
  tick(180); assert.deepEqual(states(),['WARNING','RECOVERY']); tick(60); assert.equal(states()[0],'ACTIVE');
  tick(120); assert.equal(states()[0],'RECOVERY'); tick(60); assert.deepEqual(states(),['DORMANT','WARNING']);
});
test('swept circle only hits the matching active tip, including reverse and very fast crossings',()=>{
  const {s}=setup(), pod=s.hazards[0], tip=branchJunction(s,pod);
  const line=[{x:tip.x,y:tip.y-100},{x:tip.x,y:tip.y+100}];
  for(const state of ['DORMANT','WARNING','RECOVERY','ACTIVE']){
    const sprite={...pod,state}; assert.equal(intercepts(sprite,'M3',tip,line),state==='ACTIVE');
  }
  pod.state='ACTIVE'; assert.ok(intercepts(pod,'M3',tip,[...line].reverse()));
  assert.equal(intercepts(pod,'M4',tip,line),false);
  assert.equal(intercepts(pod,'M3',tip,line.map(p=>({...p,x:p.x+30}))),false);
  const elbow=makePath([{x:0,y:0},{x:0,y:100},{x:100,y:100}]);
  assert.equal(intercepts(pod,'M3',{x:50,y:50},traversedPoints(elbow,0,200)),false);
});
function captured(stage='TRAPPED',reverse=false,last=false){
  const game=setup(), {s,tick,start,until}=game;
  tick(240); if(last) s.remainingMoves=1;
  start('M3',5,reverse?'reverse':'forward');
  until(()=>s.activePressurePulse?.status==='TRAPPED');
  if(stage==='RETURNING') until(()=>s.activePressurePulse?.status==='RETURNING');
  return game;
}
for(const reverse of [false,true]) {
  test('interception and recovery in '+(reverse?'reverse':'forward')+' direction preserve distribution',()=>{
    const {s,tick,settle}=captured('TRAPPED',reverse);
    assert.equal(s.hazards[0].trappedPressure,5); assert.equal(s.hazards[1].trappedPressure,0);
    assert.deepEqual(values(s),reverse?[90,40,80,25,60]:[90,35,80,30,60]);
    assert.deepEqual(networkPressure(s),{tanks:295,transit:0,trapped:5,total:300});
    tick(89); assert.equal(s.activePressurePulse.status,'TRAPPED'); tick();
    assert.equal(s.activePressurePulse.status,'RETURNING'); assert.equal(s.activePressurePulse.cargo,5);
    assert.equal(s.hazards[0].trappedPressure,0); assert.equal(s.activePressurePulse.position.x,s.hazards[0].x);
    settle(); assert.deepEqual(values(s),[90,40,80,30,60]); assert.equal(s.remainingMoves,6);
    assert.ok(s.lastTransferResult.recovered); assert.equal(s.lastTransferResult.refunded,false);
    assert.deepEqual(s.refundedManometerIds,[]);
  });
}
test('M4 actually intercepts on its offset cycle while reservoir lanes stay clear',()=>{
  const {s,tick,start,until,settle}=setup(); tick(36); start('M4',10);
  until(()=>s.activePressurePulse?.status==='TRAPPED'); assert.equal(s.activePressurePulse.interceptedBy,'S2');
  settle(); start('M2',10); settle(); assert.equal(s.lastTransferResult.recovered,false);
});
test('chamber failure is inclusive and retains all pressure in failed chamber',()=>{
  const {s,tick,start,until}=setup(); tick(240);
  const pod=s.hazards[0]; pod.trappedPressure=95; s.tanks[0].pressure-=90; s.tanks[4].pressure-=5;
  assert.equal(chamberBlowout(s,pod),false); start('M3',5); until(()=>s.mode==='GAME_OVER');
  assert.equal(pod.trappedPressure,100); assert.ok(chamberBlowout(s,pod)); assert.equal(networkPressure(s).total,300);
});
test('spore cancels predicted exact match and last-move exhaustion waits for recovery',()=>{
  const {s,tick,settle}=captured('TRAPPED',false,true);
  assert.equal(s.activePressurePulse.proposal.becameBalanced,true); assert.equal(s.remainingMoves,0);
  tick(90); assert.equal(s.mode,'PLAYING'); settle(); assert.equal(s.mode,'GAME_OVER');
  assert.ok(s.lastTransferResult.exhausted); assert.deepEqual(s.refundedManometerIds,[]);
});
test('last-move exact match remains pending until arrival',()=>{
  const {s,start,settle,tick}=setup(1); start('M1',20); settle(); s.remainingMoves=1;
  start('M1',10); tick(30); assert.equal(s.mode,'PLAYING'); assert.equal(s.remainingMoves,0);
  assert.equal(evaluateObjective(s).satisfied,false); assert.deepEqual(s.refundedManometerIds,[]);
  settle(); assert.deepEqual(s.refundedManometerIds,['M1']); assert.equal(s.remainingMoves,1); assert.ok(s.lastTransferResult.aligned);
});
test('reservoir blowout is detected on delivery with actual pressure 110',()=>{
  const {s,start,tick,settle}=setup(); start('M2',20,'reverse'); tick(30);
  assert.equal(s.tanks[0].pressure,90); assert.equal(s.mode,'PLAYING');
  settle(); assert.equal(s.tanks[0].pressure,110); assert.equal(s.mode,'GAME_OVER'); assert.equal(s.remainingMoves,6);
});
for(const stage of ['TRAVELLING','TRAPPED','RETURNING']){
  test('pause, resume and restart isolate '+stage+' state',()=>{
    let game;
    if(stage==='TRAVELLING'){game=setup();game.start('M1',20);game.tick(5);}
    else game=captured(stage);
    const {s,tick}=game; s.transition('PAUSED'); const frozen=structuredClone(s); tick(120);
    assert.deepEqual({...s},frozen); s.transition('PLAYING'); tick(); assert.equal(s.simulationTicks,frozen.simulationTicks+1);
    s.load(levels[1]); assert.deepEqual({...s},{...setup().s});
    tick(180); assert.deepEqual(values(s),[90,40,80,30,60]); assert.equal(s.activePressurePulse,null); assert.equal(s.remainingMoves,7);
  });
}
test('matching tanks alone cannot finish while cargo or trapped storage exists',()=>{
  const {s}=setup(1); s.tanks.forEach(t=>t.pressure=60); assert.ok(evaluateObjective(s).satisfied);
  s.activePressurePulse={cargo:5}; assert.equal(evaluateObjective(s).satisfied,false);
  s.activePressurePulse=null; s.hazards[0].trappedPressure=5; assert.equal(evaluateObjective(s).satisfied,false);
});
test('reference solution uses real safe windows within the configured budget',t=>{
  const {s,start,tick,settle}=setup();
  const commands=[['M1',20],['M3',15],['M2',20,'reverse'],['M1',20],['M3',15],['M1',10]];
  const starts=[];
  for(const [i,command] of commands.entries()){
    if(i===4) while(s.simulationTicks<420) tick();
    starts.push(s.simulationTicks); start(...command); settle(); assert.equal(s.lastTransferResult.recovered,false);
  }
  t.diagnostic('Start ticks '+starts.join(', ')+'; finish tick '+s.simulationTicks);
  assert.ok(s.simulationTicks*STEP<75); assert.equal(s.remainingMoves,3);
  assert.deepEqual(s.refundedManometerIds,['M3','M1']); assert.ok(s.lastTransferResult.aligned);
});
