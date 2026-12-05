import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { LevelManager } from '../src/systems/LevelManager.js';
import { LiquidAnimation } from '../src/rendering/Renderer.js';
import { levels } from '../src/config/levels.js';
import { totalPressure, readPressure, validateTransfer, previewTransfer, applyTransfer,
  manometerReading, safetyState, isBlowout, evaluateObjective } from '../src/systems/PressureSystem.js';

function room(id = 1) {
  const state = new GameState();
  state.load(levels[id-1]);
  return state;
}
const command = (manometerId='M1', sourceId='A', destinationId='B', quantity=20) =>
  ({ manometerId, sourceId, destinationId, quantity });
const pressures = state => state.tanks.map(t => t.pressure);

for (const [level,total] of [[1,180],[2,300]]) {
  test('initial conserved quantity in room ' + level, () => assert.equal(totalPressure(room(level)),total));
}
test('forward transfer returns complete receipt and preserves unrelated tank', () => {
  const state = room();
  assert.deepEqual(applyTransfer(state,command()), { ok:true, ...command(), sourceBefore:90,
    sourceAfter:70,destinationBefore:30,destinationAfter:50,differenceBefore:60,differenceAfter:20,
    wasBalanced:false,nowBalanced:false,becameBalanced:false,blowout:false,totalBefore:180,totalAfter:180 });
  assert.deepEqual(pressures(state),[70,50,60]);
  assert.equal(totalPressure(state),180);
});
test('reverse uses configured difference orientation', () => {
  const s=room();
  applyTransfer(s,command());
  const r=applyTransfer(s,command('M1','B','A',10));
  assert.equal(r.differenceAfter,40); assert.deepEqual(pressures(s),[80,40,60]);
});
test('preview is pure and agrees with execution', () => {
  const s=room(), before=structuredClone(s), predicted=previewTransfer(s,command());
  assert.deepEqual({...s},before); assert.deepEqual(applyTransfer(s,command()),predicted);
});

for(const [reason,patch] of [
  ['zero',{quantity:0}],['negative',{quantity:-5}],['unsupported',{quantity:25}],
  ['fraction',{quantity:5.5}],['numeric string',{quantity:'10'}],['NaN',{quantity:NaN}],
  ['missing source',{sourceId:'X'}],['missing destination',{destinationId:'X'}],
  ['missing gauge',{manometerId:'M9'}],['disconnected',{destinationId:'C'}],['self',{destinationId:'A'}]
]){
  test('reject '+reason+' without mutation',()=>{
    const s=room(), before=structuredClone(s), request={...command(),...patch};
    const validation=validateTransfer(s,request);
    assert.equal(validation.ok,false); assert.ok(validation.error);
    assert.deepEqual(previewTransfer(s,request),validation);
    assert.deepEqual(applyTransfer(s,request),validation); assert.deepEqual({...s},before);
  });
}
test('insufficient source rejects without changing either tank',()=>{
  const s=room(), request=command('M2','B','C',20);
  applyTransfer(s,request);
  const before=structuredClone(s);
  assert.match(applyTransfer(s,request).error,/Insufficient/); assert.deepEqual({...s},before);
});
for(const mode of ['MENU','PAUSED','GAME_OVER','VICTORY','LEVEL_COMPLETE']){
  test('reject in '+mode,()=>{
    const s=room(); s.mode=mode;
    const before=structuredClone(s);
    assert.equal(applyTransfer(s,command()).ok,false); assert.deepEqual({...s},before);
  });
}
for(const difference of [-11,-10,-1,0,1,10,11]){
  test('signed gauge classification at '+difference,()=>{
    const s=room(); s.tanks[0].pressure=30+difference;
    assert.deepEqual(manometerReading(s,'M1'),{signedDifference:difference,absoluteDifference:Math.abs(difference),
      balanced:difference===0,classification:difference===0?'BALANCED':Math.abs(difference)<=10?'NEAR_BALANCED':'UNBALANCED'});
  });
}
test('shared tank updates both gauges; only selected edge gets match evidence',()=>{
  const s=room();
  applyTransfer(s,command());
  assert.equal(manometerReading(s,'M2').signedDifference,-10);
  const match=applyTransfer(s,command('M1','A','B',10));
  assert.ok(match.becameBalanced); assert.equal(match.manometerId,'M1');
  assert.ok(manometerReading(s,'M2').balanced);
  const next=applyTransfer(s,command('M2','C','B',5));
  assert.ok(next.wasBalanced); assert.equal(next.becameBalanced,false);
});
for(const [p,status] of [[0,'LOW'],[30,'LOW'],[31,'SAFE'],[70,'SAFE'],[71,'WARNING'],
  [89,'WARNING'],[90,'CRITICAL'],[99,'CRITICAL'],[100,'BLOWOUT'],[110,'BLOWOUT']]){
  test('safety at '+p,()=>{
    assert.equal(safetyState(p,100),status); assert.equal(isBlowout(p,100),p>=100);
  });
}
test('transfer uses configured failure threshold inclusively',()=>{
  const s=room(); s.blowoutThreshold=95;
  const result=applyTransfer(s,command('M1','B','A',5));
  assert.ok(result.blowout); assert.equal(s.mode,'GAME_OVER'); assert.equal(readPressure(s,'A'),95);
});
const solutions=[
  [command(),command('M1','A','B',10)],
  [command('M1','R','BA',20),command('M3','BA','HA',15),command('M2','BB','R',20),
    command('M1','R','BA',20),command('M3','BA','HA',15),command('M1','R','BA',10)]
];
for(const [index,steps] of solutions.entries()){
  test('documented safe solution for level '+(index+1),()=>{
    const s=room(index+1), total=totalPressure(s);
    assert.equal(evaluateObjective(s).satisfied,false);
    for(const step of steps){
      const result=applyTransfer(s,step);
      assert.ok(result.ok); assert.equal(result.blowout,false); assert.equal(totalPressure(s),total);
    }
    assert.ok(pressures(s).every(p=>p===60));
    assert.deepEqual(evaluateObjective(s),{targetsSatisfied:true,manometersBalanced:true,belowThreshold:true,satisfied:true});
    assert.equal(s.mode,'PLAYING'); assert.equal(s.remainingMoves,levels[index].moveBudget);
  });
}
test('heart targets alone cannot satisfy room 2',()=>{
  const s=room(2); s.tanks.find(t=>t.id==='HA').pressure=60;
  assert.deepEqual(evaluateObjective(s),{targetsSatisfied:true,manometersBalanced:false,belowThreshold:true,satisfied:false});
});
test('dangerous reverse transfer preserves 110 and restarts cleanly',()=>{
  const s=room(2), before=structuredClone(s);
  const r=applyTransfer(s,command('M2','BB','R',20));
  assert.ok(r.blowout); assert.deepEqual(pressures(s),[110,40,60,30,60]);
  assert.equal(s.mode,'GAME_OVER'); assert.equal(totalPressure(s),300); assert.equal(evaluateObjective(s).belowThreshold,false);
  new LevelManager(s).restart(); assert.deepEqual({...s},before);
});
test('visual fill interpolates independently, snaps on restart and room change',()=>{
  const s=room(), display=new LiquidAnimation();
  display.advance(s,0); applyTransfer(s,command()); display.advance(s,1/60);
  assert.ok(display.values.get('A')<90 && display.values.get('A')>70); assert.equal(readPressure(s,'A'),70);
  new LevelManager(s).restart(); display.advance(s,1/60); assert.equal(display.values.get('A'),90);
  s.load(levels[1]); display.advance(s,0); assert.equal(display.values.has('A'),false); assert.equal(display.values.get('R'),90);
});
