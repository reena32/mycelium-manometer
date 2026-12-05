import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { LevelManager } from '../src/systems/LevelManager.js';
import { TransferSystem } from '../src/systems/TransferSystem.js';
import { ProgressStore, starRating } from '../src/systems/ProgressStore.js';
import { networkPressure } from '../src/systems/PressureSystem.js';
import { tutorialTip } from '../src/ui/RoomScreens.js';

function room(id=1,store=new ProgressStore(null)) {
  const s=new GameState(), manager=new LevelManager(s,store), v=new TransferSystem(s);
  manager.load(id,'LEVEL_BRIEFING');
  const act=name=>manager.action(name), tick=(n=1)=>{for(let i=0;i<n;i++)manager.update(v)};
  const start=(id,q,d='forward')=>{v.select(id);v.setQuantity(q);v.setDirection(d);assert.ok(v.execute().ok)};
  const until=check=>{for(let i=0;i<600&&!check();i++)tick();assert.ok(check())};
  const send=(...request)=>{start(...request);until(()=>!s.activePressurePulse)};
  return {s,manager,v,act,tick,start,until,send};
}
const align=s=>s.tanks.forEach(t=>t.pressure=60);
const lastTick=s=>{s.simulationTicks=s.timeLimit*60-1;};
function frozen(game) {
  const before=structuredClone(game.s); game.tick(30);
  assert.deepEqual({...game.s},before);
}

for(const [id,limit] of [[1,120],[2,75]])test('room '+id+' starts only on Begin and freezes on pause',()=>{
  const g=room(id);frozen(g);assert.equal(g.s.remainingTime,limit);assert.equal(g.v.execute().ok,false);
  g.act('begin');g.tick(60);assert.equal(g.s.remainingTime,limit-1);g.act('pause');frozen(g);
  g.act('resume');g.tick(60);assert.equal(g.s.remainingTime,limit-2);g.act('restart');assert.equal(g.s.remainingTime,limit);
});

test('both reference routes complete through production commands with immutable snapshots',t=>{
  const g=room(),{act,s,manager,send,tick,v}=g;act('menu');frozen(g);act('play');act('play');assert.equal(s.mode,'LEVEL_BRIEFING');
  act('begin');send('M1',20);send('M1',10);assert.equal(s.mode,'STABILIZING');assert.equal(v.execute().ok,false);
  tick(119);assert.equal(s.mode,'STABILIZING');tick();const first=manager.campaign[1];
  assert.equal(s.mode,'LEVEL_COMPLETE');assert.deepEqual(s.tanks.map(t=>t.pressure),[60,60,60]);assert.equal(networkPressure(s).total,180);
  assert.deepEqual([first.accepted,first.deliveries,first.delivered,first.moves,first.refunds,first.stars],[2,2,30,7,1,3]);assert.ok(Object.isFrozen(first));frozen(g);
  act('continue');act('continue');frozen(g);assert.deepEqual(s.tanks.map(t=>t.pressure),[90,40,80,30,60]);assert.equal(s.remainingMoves,7);assert.equal(s.stats.accepted,0);assert.deepEqual(s.refundedManometerIds,[]);
  act('begin');send('M1',20);send('M3',15);send('M2',20,'reverse');send('M1',20);
  tick(420-s.simulationTicks);send('M3',15);send('M1',10);tick(179);assert.equal(s.mode,'STABILIZING');tick();
  const second=manager.campaign[2];assert.equal(s.mode,'VICTORY');frozen(g);assert.equal(v.execute().ok,false);
  assert.deepEqual(s.tanks.map(t=>t.pressure),[60,60,60,60,60]);assert.equal(networkPressure(s).total,300);
  assert.deepEqual([second.accepted,second.deliveries,second.delivered,second.moves,second.refunds,second.interceptions,second.stars],[6,6,100,3,2,0,3]);
  assert.deepEqual(manager.store.records.campaign,{completed:true,stars:6,ticks:first.ticks+second.ticks});
  assert.deepEqual([first.ticks,second.ticks],[346,715]);
  t.diagnostic('Reference completion ticks: '+first.ticks+' + '+second.ticks+' = '+(first.ticks+second.ticks));
  act('again');assert.deepEqual(manager.campaign,{});assert.equal(s.currentLevel,1);assert.equal(s.mode,'LEVEL_BRIEFING');act('menu');frozen(g);assert.deepEqual(s,new GameState());
});

for(const phase of ['TRAVELLING','TRAPPED','RETURNING'])test('time expiry preserves '+phase+' cargo and freezes terminal state',()=>{
  const g=room(2);g.act('begin');g.tick(240);g.start('M3',5);g.until(()=>g.s.activePressurePulse?.status===phase);
  const cargo=networkPressure(g.s);g.tick();assert.ok(Math.abs(g.s.remainingTime-(4500-g.s.simulationTicks)/60)<1e-9);
  lastTick(g.s);g.tick();assert.equal(g.s.mode,'GAME_OVER');assert.equal(g.s.failure.reason,'TIME_EXPIRED');assert.equal(g.s.remainingTime,0);
  assert.deepEqual(networkPressure(g.s),cargo);frozen(g);assert.equal(g.v.execute().ok,false);g.act('restart');assert.equal(g.s.activePressurePulse,null);
  assert.deepEqual([g.s.stats.accepted,g.s.stats.interceptions,g.s.stats.recovered],[0,0,0]);
});
test('intercepted return increments recovery once, never outgoing deliveries',()=>{
  const g=room(2);g.act('begin');assert.equal(g.v.execute().ok,false);g.tick(240);g.send('M3',5);g.tick(120);
  assert.deepEqual(g.s.stats,{completed:false,accepted:1,deliveries:0,delivered:0,interceptions:1,recovered:5});assert.equal(g.s.refundedManometerIds.length,0);
});

test('stabilization permits zero moves, locks execution and resumes its exact tick',()=>{
  const g=room();g.act('begin');align(g.s);g.s.remainingMoves=0;g.tick();g.tick(60);assert.equal(g.s.mode,'STABILIZING');assert.equal(g.v.execute().ok,false);
  g.act('pause');frozen(g);g.act('resume');assert.equal(g.s.mode,'STABILIZING');assert.equal(g.s.stabilizeTicks,60);g.tick(60);assert.equal(g.s.mode,'LEVEL_COMPLETE');
});
test('changed equilibrium cancels the hold and restart clears it',()=>{
  const g=room();g.act('begin');align(g.s);g.tick(30);g.s.tanks[0].pressure--;g.tick();assert.equal(g.s.mode,'PLAYING');assert.equal(g.s.stabilizeTicks,0);
  align(g.s);g.tick(45);g.act('restart');assert.equal(g.s.mode,'PLAYING');assert.equal(g.s.stabilizeTicks,0);assert.equal(g.s.simulationTicks,0);
});
for(const [remaining,expected] of [[1,'LEVEL_COMPLETE'],[2,'GAME_OVER']])test('last timer tick with '+remaining+' stabilization ticks remaining',()=>{
  const g=room();g.act('begin');align(g.s);g.tick();lastTick(g.s);g.s.stabilizeTicks=g.s.requiredTicks-remaining;
  g.tick();assert.equal(g.s.mode,expected);assert.equal(g.s.remainingTime,0);frozen(g);
});
test('rupture on final tick defeats a nearly completed hold and preserves actual pressure',()=>{
  const g=room();g.act('begin');align(g.s);g.tick();g.s.stabilizeTicks=119;lastTick(g.s);g.s.tanks[0].pressure=105;g.tick();
  assert.deepEqual(g.s.failure,{reason:'PRESSURE_BLOWOUT',entity:'Tank A',pressure:105});assert.equal(g.s.mode,'GAME_OVER');assert.deepEqual(g.manager.store.records.levels,{});
});
test('first reaching equilibrium on expiration cannot begin a hold',()=>{
  const g=room();g.act('begin');align(g.s);lastTick(g.s);g.tick();assert.equal(g.s.failure.reason,'TIME_EXPIRED');
});
test('tutorial follows selection, quantity, transport and delivery; skipping permits alternative solution',()=>{
  const g=room();g.act('begin');const tips=[tutorialTip(g.s)];g.v.select('M1');tips.push(tutorialTip(g.s));g.v.setQuantity(10);tips.push(tutorialTip(g.s));
  assert.deepEqual(g.s.tanks.map(t=>t.pressure),[90,30,60]);g.v.execute();tips.push(tutorialTip(g.s));g.until(()=>!g.s.activePressurePulse);tips.push(tutorialTip(g.s));
  assert.equal(new Set(tips).size,5);const before=structuredClone(g.s);g.act('skip');before.tutorial.enabled=false;assert.deepEqual({...g.s},before);
  assert.equal(tutorialTip(g.s),'');g.send('M1',20);g.tick(120);assert.equal(g.s.mode,'LEVEL_COMPLETE');
});
for(const [complete,hits,moves,stars] of [[false,0,8,0],[true,1,8,1],[true,0,2,2],[true,0,3,3]])test('rating for '+[complete,hits,moves],()=>assert.equal(starRating(complete,hits,moves),stars));

test('pending cargo prevents stabilization even at target readings',()=>{
  const g=room();g.act('begin');g.start('M1',5);align(g.s);g.tick();assert.equal(g.s.mode,'PLAYING');
  g.act('restart');align(g.s);g.s.hazards[0].trappedPressure=5;g.tick();assert.equal(g.s.mode,'PLAYING');
});
test('zero time on the delivery tick resolves blowout before timeout or exhaustion',()=>{
  const g=room();g.act('begin');g.s.remainingMoves=1;g.start('M1',10,'reverse');
  g.until(()=>g.s.activePressurePulse.distance+320/60>=g.s.activePressurePulse.path.length);
  lastTick(g.s);g.tick();assert.equal(g.s.failure.reason,'PRESSURE_BLOWOUT');assert.equal(g.s.failure.pressure,100);
  assert.equal(g.s.remainingTime,0);assert.equal(g.s.remainingMoves,0);assert.equal(networkPressure(g.s).total,180);
});
test('briefing, pause, stabilization and result screens ignore valve commands',()=>{
  const g=room();const check=()=>{const before=structuredClone(g.s);g.v.select('M1');g.v.setDirection('reverse');g.v.setQuantity(20);assert.equal(g.v.execute().ok,false);assert.deepEqual({...g.s},before)};
  check();g.act('begin');g.act('pause');check();g.act('resume');align(g.s);g.tick();check();g.tick(120);check();
});

function memory(value) {return {getItem:()=>value,setItem:(_,next)=>{value=next}}}
test('independent best times and ratings survive storage reloads',()=>{
  const storage=memory(),store=new ProgressStore(storage);
  const one={id:1,stars:3,ticks:600},two={id:2,stars:2,ticks:900};
  store.record(one,{1:one});store.record(two,{1:one,2:two});
  one.stars=1;one.ticks=400;two.stars=3;two.ticks=800;
  store.record(one,{1:one});store.record(two,{1:one,2:two});
  const records=new ProgressStore(storage).records;
  assert.deepEqual(records.levels[1],{completed:true,ticks:400,stars:3});
  assert.deepEqual(records.campaign,{completed:true,ticks:1200,stars:5});
});
for(const raw of ['no JSON','null','{"version":2}','{"version":1,"levels":{"1":{"completed":true,"ticks":-1,"stars":8}}}'])
  test('ignores invalid stored data '+raw,()=>assert.deepEqual(new ProgressStore(memory(raw)).records,{version:1,levels:{},campaign:null}));
test('denied storage or failed writes permit completion in memory',()=>{
  const store=new ProgressStore({getItem(){throw Error('restricted')},setItem(){throw Error('quota')}});
  const g=room(1,store);g.act('begin');g.send('M1',20);assert.deepEqual(store.records.levels,{});g.send('M1',10);g.tick(120);assert.equal(store.records.levels[1].stars,3);
});
