import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { levels } from '../src/config/levels.js';
import { TransferSystem } from '../src/systems/TransferSystem.js';
import { evaluateObjective, totalPressure } from '../src/systems/PressureSystem.js';
import { hitManometer, roomView } from '../src/rendering/roomLayout.js';

function deliver(valve) {
  const accepted=valve.execute();
  if (!accepted.ok) return accepted;
  for (let i=0;i<600 && valve.state.activePressurePulse;i++) valve.update();
  assert.equal(valve.state.activePressurePulse,null);
  return valve.state.lastTransferResult;
}

function room(id=1) {
  const s = new GameState();
  s.load(levels[id-1]);
  const valve = new TransferSystem(s);
  const act = (g,q,d='forward') => {
    valve.select(g); valve.setQuantity(q); valve.setDirection(d);
    return deliver(valve);
  };
  return {s,valve,act};
}
const pressures = s => s.tanks.map(t => t.pressure);

test('selection, controls and repeated previews cost zero and leave pressures untouched',()=>{
  const {s,valve}=room(); valve.select('M2');
  assert.equal(s.transferDirection,'reverse'); assert.equal(s.transferQuantity,5);
  valve.setQuantity(10); valve.setDirection('forward');
  const before=structuredClone(s); assert.deepEqual(valve.preview(),valve.preview());
  assert.deepEqual({...s},before); assert.equal(s.remainingMoves,8); assert.deepEqual(pressures(s),[90,30,60]);
});
test('navigation wraps both ways; quantity changes clamp to available steps',()=>{
  const {s,valve}=room(2); valve.navigate(-1); assert.equal(s.selectedManometer,'M4');
  valve.navigate(1); assert.equal(s.selectedManometer,'M1'); valve.navigate(-1); assert.equal(s.selectedManometer,'M4');
  for(let i=0;i<6;i++) valve.adjustQuantity(1);
  assert.equal(s.transferQuantity,20); for(let i=0;i<6;i++) valve.adjustQuantity(-1);
  assert.equal(s.transferQuantity,5);
});
test('equal endpoints default forward; same selection preserves chosen direction',()=>{
  const {s,valve}=room(); s.tanks[1].pressure=60; valve.select('M2');
  assert.equal(s.transferDirection,'forward'); valve.setDirection('reverse'); valve.select('M2');
  assert.equal(s.transferDirection,'reverse');
});
for(const mode of ['PAUSED','GAME_OVER']){
  test(mode+' rejects execution and selection without mutation',()=>{
    const {s,valve}=room(); valve.select('M1'); s.transition(mode);
    const before=structuredClone(s); valve.select('M2'); assert.equal(valve.execute().ok,false);
    assert.deepEqual({...s},before);
  });
}
test('unselected, empty budget, and insufficient pressure reject atomically',()=>{
  const {s,valve}=room(); assert.equal(valve.execute().ok,false); valve.select('M1');
  for (const [pressure,moves] of [[0,8],[90,0]]){
    s.tanks[0].pressure=pressure; s.remainingMoves=moves;
    const before=structuredClone(s); assert.equal(valve.preview().ok,false);
    for(let i=0;i<2;i++) assert.equal(valve.execute().ok,false);
    assert.deepEqual({...s},before);
  }
});
test('partial and near-balanced outcomes both cost a move',()=>{
  const {s,act}=room(); assert.equal(act('M1',20).refunded,false); assert.equal(s.remainingMoves,7);
  const near=act('M1',5); assert.equal(near.differenceAfter,10); assert.equal(near.refunded,false);
  assert.equal(s.remainingMoves,6);
});
test('level 1 solution: exact M1 only, indirect M2 excluded, objective locks',()=>{
  const {s,valve,act}=room(); act('M1',20); assert.deepEqual(pressures(s),[70,50,60]);
  assert.equal(s.remainingMoves,7); valve.setQuantity(10);
  assert.equal(valve.preview().refund,'available'); const result=deliver(valve);
  assert.ok(result.refunded && result.aligned); assert.deepEqual(s.refundedManometerIds,['M1']);
  assert.equal(s.remainingMoves,7); assert.equal(totalPressure(s),180); assert.ok(evaluateObjective(s).satisfied);
  const before=structuredClone(s); assert.equal(valve.execute().ok,false); assert.deepEqual({...s},before);
});
test('level 2 solution: M3 and M1 each award exactly once',()=>{
  const {s,act,valve}=room(2);
  const steps=[['M1',20],['M3',15],['M2',20,'reverse'],['M1',20],['M3',15],['M1',10]];
  const moves=[6,6,5,4,3,3];
  steps.forEach((step,i)=>{
    if (i===4) while (s.simulationTicks<420) valve.update();
    const r=act(...step); assert.equal(r.refunded,[1,5].includes(i));
    assert.equal(s.remainingMoves,moves[i]); assert.equal(totalPressure(s),300);
  });
  assert.deepEqual(pressures(s),[60,60,60,60,60]); assert.deepEqual(s.refundedManometerIds,['M3','M1']);
  assert.ok(s.lastTransferResult.aligned);
});
test('moving off balance and returning cannot farm another refund',()=>{
  const {s,act,valve}=room(2); act('M1',20); act('M3',15);
  const away=act('M3',5); assert.ok(away.wasBalanced); assert.equal(away.refunded,false);
  valve.setDirection('reverse'); assert.equal(valve.preview().refund,'used');
  const back=deliver(valve); assert.ok(back.becameBalanced); assert.equal(back.refunded,false);
  assert.deepEqual(s.refundedManometerIds,['M3']); assert.equal(s.remainingMoves,4);
});
test('blowout consumes final move and takes precedence over exhaustion',()=>{
  const {s,act}=room(2); s.remainingMoves=1; const r=act('M2',20,'reverse');
  assert.ok(r.blowout); assert.equal(r.refunded,false); assert.equal(r.exhausted,false);
  assert.equal(r.aligned,false); assert.equal(s.remainingMoves,0); assert.equal(s.mode,'GAME_OVER');
  assert.deepEqual(pressures(s),[110,40,60,30,60]); assert.equal(totalPressure(s),300);
});
test('failed application cannot partially commit a blowout or move',()=>{
  const {s,valve}=room(2); valve.select('M2'); valve.setDirection('reverse'); valve.setQuantity(20);
  s.transition=()=>{throw Error('injected failure')};
  assert.throws(()=>deliver(valve),/injected failure/); assert.equal(s.remainingMoves,7);
  assert.equal(s.mode,'PLAYING'); assert.deepEqual(pressures(s),[90,40,80,30,60]); assert.equal(s.lastTransferResult,null);
});
test('unsatisfied final move exhausts the budget exactly once',()=>{
  const {s,act,valve}=room(); s.remainingMoves=1; assert.ok(act('M1',5).exhausted);
  assert.equal(s.mode,'GAME_OVER'); assert.equal(valve.execute().ok,false); assert.equal(s.remainingMoves,0);
});
test('last-move refund resolves before defeat in an unaligned room',()=>{
  const {s,act}=room(2); act('M1',20); s.remainingMoves=1;
  const r=act('M3',15); assert.ok(r.refunded); assert.equal(r.aligned,false);
  assert.equal(s.mode,'PLAYING'); assert.equal(s.remainingMoves,1);
});
test('zero-move alignment remains successful with refund already used',()=>{
  const {s,act}=room(); act('M1',20); s.remainingMoves=1; s.refundedManometerIds.push('M1');
  const r=act('M1',10); assert.ok(r.aligned); assert.equal(r.refunded,false);
  assert.equal(s.remainingMoves,0); assert.equal(s.mode,'STABILIZING');
});
test('restart resets all interaction state and refund history',()=>{
  const {s,act}=room(); const before=structuredClone(s); act('M1',20); act('M1',10);
  s.load(levels[0]); assert.deepEqual({...s},before);
});
test('hit geometry includes tube, label and margin for all four instruments',()=>{
  const {s}=room(2); for(const g of s.manometers){
    for(const dx of [-30,0,118]) assert.equal(hitManometer(s.manometers,{
      x:roomView.x+(g.x+dx)*roomView.scale,y:roomView.y+g.y*roomView.scale}),g.id);
  }
  assert.equal(hitManometer(s.manometers,{x:0,y:0}),null);
});
