import assert from 'node:assert/strict';
import test from 'node:test';
import { backingSize, logicalPoint, measureViewport } from '../src/core/CanvasManager.js';
import { GameLoop } from '../src/core/GameLoop.js';
import { fullscreenRequest, toggleFullscreen } from '../src/core/DisplayControls.js';
import { AudioManager } from '../src/audio/AudioManager.js';
import { AudioSettings } from '../src/audio/AudioSettings.js';
import { InputManager } from '../src/core/InputManager.js';

test('viewport fitting preserves the field aspect ratio and only blocks narrow coarse portrait', () => {
  for (const [width, height] of [[2560,1440],[1366,768],[1024,600],[1180,820],[667,375]]) {
    const view = measureViewport(width,height,true);
    assert.ok(Math.abs(view.width / view.height - 1280 / 720) < 1e-9);
    assert.ok(view.width <= width && view.height <= height);
    assert.equal(view.blocked,false);
  }
  assert.equal(measureViewport(390,844,true).blocked,true);
  assert.equal(measureViewport(1024,1366,true).blocked,true);
  assert.equal(measureViewport(390,844,false).blocked,false);
  assert.equal(measureViewport(1366,768,false).compact,false);
});

test('display bounds and offsets map clicks independently of allocated pixels', () => {
  const rect = {left:37,top:24,width:480,height:270};
  for (const [dpr,width,height] of [[1,480,270],[1.25,600,338],[1.5,720,405],[2,960,540],[3,960,540]]) {
    assert.deepEqual(backingSize(rect.width,rect.height,dpr),[width,height]);
    assert.deepEqual(logicalPoint(rect,277,159),{x:640,y:360});
  }
  assert.deepEqual(logicalPoint({...rect,width:0},37,24),{x:-1,y:-1});
});

test('touch pointer events activate only through one click and obey the orientation gate', t => {
  const fakeWindow = new EventTarget();
  globalThis.window = fakeWindow;
  t.after(()=>delete globalThis.window);
  const stage = new EventTarget(), canvas = {};
  const surface = {stage,canvas,logicalPoint:(x,y)=>({x,y})};
  const calls = [];
  const input = new InputManager(surface,()=>true,action=>calls.push(action));
  t.after(()=>input.destroy());
  function send(type){
    const event = new Event(type);
    Object.defineProperties(event,{
      target:{value:{closest:()=>({dataset:{action:'execute'}})}},
      pointerType:{value:'touch'},button:{value:0},clientX:{value:30},clientY:{value:30},detail:{value:1}
    });
    stage.dispatchEvent(event);
  }
  send('pointerdown');send('pointerup');send('click');
  surface.blocked=true;
  send('click');
  assert.deepEqual(calls,[{action:'execute'}]);
});

test('orientation gate freezes the fixed step and discards elapsed real time', t => {
  globalThis.requestAnimationFrame=()=>1;
  globalThis.cancelAnimationFrame=()=>{};
  t.after(()=>{delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame});
  let updates=0;
  const loop = new GameLoop(()=>updates++,()=>{});
  loop.start();
  loop.frame(100);
  loop.frame(117);
  loop.setBlocked(true);
  loop.frame(15000);
  assert.equal(updates,1);
  loop.setBlocked(false);
  loop.frame(20000);
  assert.equal(updates,1);
  loop.frame(20017);
  assert.equal(updates,2);
});

test('fullscreen is optional and failed requests leave the window usable', async () => {
  assert.equal(fullscreenRequest({},{}),null);
  assert.equal(await toggleFullscreen({},{}),false);
  let entered=false;
  assert.equal(await toggleFullscreen({requestFullscreen(){entered=true}},{fullscreenEnabled:true}),true);
  assert.equal(entered,true);
  assert.equal(await toggleFullscreen({requestFullscreen(){throw Error('denied')}},{fullscreenEnabled:true}),false);
});

test('a trusted retry can recover interrupted audio even while an earlier resume stays pending', async () => {
  let attempts=0, builds=0, clears=0;
  const ctx={state:'interrupted',resume(){
    attempts++;
    if(attempts===1)return new Promise(()=>{});
    this.state='running';
    return Promise.resolve();
  }};
  const statuses=[];
  const manager=new AudioManager(new AudioSettings(null),()=>ctx,()=>{builds++;return {mix(){},clear(){clears++}}},s=>statuses.push(s));
  manager.unlock();
  assert.equal(manager.status,'blocked');
  manager.unlock();
  await manager.pending;
  assert.equal(manager.status,'enabled');
  assert.equal(builds,1);
  manager.setBlocked(true);
  assert.equal(clears,1);
  manager.unlock();
  assert.equal(attempts,2);
  assert.deepEqual(statuses,['waiting','blocked','enabled']);
});

test('a saved mute prevents context creation and orientation recovery respects that preference', () => {
  let attempts=0;
  const settings=new AudioSettings({getItem:()=>JSON.stringify({version:1,muted:true})});
  const manager=new AudioManager(settings,()=>{attempts++;throw Error('not expected')});
  manager.setBlocked(true);
  manager.unlock();
  manager.setBlocked(false);
  manager.unlock();
  assert.equal(manager.status,'muted');
  assert.equal(attempts,0);
});
