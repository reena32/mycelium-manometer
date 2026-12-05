import test from 'node:test';
import assert from 'node:assert/strict';
import { levels,validateLevel } from '../src/config/levels.js';

for(const [index,level] of levels.entries()){
  test(level.name+' has unique entities and valid connections',()=>{
    assert.doesNotThrow(()=>validateLevel(level));
    assert.equal(level.tanks.length,[3,5][index]);
    assert.equal(level.manometers.length,[2,4][index]);
    assert.equal(level.hazards.length,index+1);
  });
  test(level.name+' initial pressure total',()=>{
    const sum=level.tanks.reduce((total,tank)=>total+tank.initialPressure,0);
    assert.equal(sum,[180,300][index]); assert.equal(sum,level.totalInitialPressure);
  });
  test(level.name+' spore cycling configuration',()=>{
    assert.equal(level.sporeCycling,index===1);
  });
}
test('validation rejects duplicate IDs, missing references and self connections',()=>{
  const invalid=structuredClone(levels[0]);
  invalid.hazards[0].id='A'; assert.throws(()=>validateLevel(invalid),/Duplicate/);
  invalid.hazards[0].id='S1'; invalid.manometers[0].to='D'; assert.throws(()=>validateLevel(invalid),/connection/);
  invalid.manometers[0].to='A'; assert.throws(()=>validateLevel(invalid),/connection/);
});
