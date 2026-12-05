import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { LevelManager } from '../src/systems/LevelManager.js';
import { levels } from '../src/config/levels.js';
import { CanvasManager } from '../src/core/CanvasManager.js';

test('initial menu has empty runtime fields', () => {
  assert.deepEqual({...new GameState()}, { mode:'MENU',currentLevel:null,remainingMoves:0,
    remainingTime:0,tanks:[],manometers:[],selectedManometer:null,hazards:[],
    activePressurePulse:null,tutorial:{enabled:false,step:0} });
});
test('mode graph supports pause, resume and terminal states',()=>{
  const s=new GameState();
  assert.equal(s.transition('VICTORY'),false);
  for(const mode of ['LEVEL_BRIEFING','PLAYING','PAUSED','PLAYING','GAME_OVER','PLAYING','STABILIZING','LEVEL_COMPLETE','LEVEL_BRIEFING','PLAYING','STABILIZING','VICTORY','MENU'])
    assert.equal(s.transition(mode),true);
});
for(const config of levels){
  test('restart restores fresh runtime for room '+config.id,()=>{
    const original=structuredClone(config);
    const s=new GameState(), manager=new LevelManager(s);
    manager.load(config.id);
    const expected=structuredClone(s), previous=s.tanks;
    s.tanks[0].pressure=0; s.manometers[0].from='missing'; s.hazards[0].state='active';
    s.selectedManometer='M1'; s.remainingTime=0; s.remainingMoves=0;
    s.activePressurePulse={}; s.tutorial.step=3; s.transition('PAUSED');
    manager.restart();
    assert.deepEqual({...s},expected);
    assert.notEqual(s.tanks,previous);
    assert.deepEqual(config,original);
  });
}
test('loads remain independent across rooms and instances',()=>{
  const a=new GameState(), b=new GameState();
  a.load(levels[0]); b.load(levels[0]);
  a.tanks[0].pressure=1;
  assert.equal(b.tanks[0].pressure,90);
  a.load(levels[1]); assert.equal(a.tanks.length,5); assert.equal(b.tanks.length,3);
});
test('logical mouse conversion accounts for letterbox and scale',()=>{
  const surface={canvas:{getBoundingClientRect:()=>({left:50,top:100,width:640,height:360})}};
  assert.deepEqual(CanvasManager.prototype.logicalPoint.call(surface,370,280),{x:640,y:360});
});
