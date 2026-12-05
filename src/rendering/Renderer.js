import { pipePath,roomView } from './roomLayout.js';
import { branchJunction } from '../systems/HazardSystem.js';
import { EnvironmentRenderer } from './EnvironmentRenderer.js';
import { Effects } from './Effects.js';
import { conduit,chamber,instrument,spore,transport } from './Instruments.js';

// These display values are owned by the renderer. A fresh tank array marks a room reset.
export class LiquidAnimation {
  constructor() { this.values = new Map(); }

  advance(state, elapsedSeconds) {
    const reset = this.tanks !== state.tanks;
    this.tanks = state.tanks;
    if (reset) this.values.clear();
    const blend = 1 - Math.exp(-8 * elapsedSeconds);
    let changed = reset;
    for (const tank of state.tanks) {
      const previous = this.values.get(tank.id);
      let value = tank.pressure;
      if (!reset && Math.abs(previous - value) > 0.025) {
        value = previous + (value - previous) * blend;
      }
      if (previous !== value) changed = true;
      this.values.set(tank.id, value);
    }
    return changed;
  }
}



export class Renderer {
  constructor(surface){
    this.surface=surface;this.liquid=new LiquidAnimation();this.environment=new EnvironmentRenderer();
    this.effects=new Effects();this.motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  }
  render(state,elapsedSeconds,hover,debug){
    const surface=this.surface,c=surface.ctx,reduced=this.motion.matches;
    if(surface.dpr!==window.devicePixelRatio)surface.resize();
    const active=state.mode==='PLAYING'||state.mode==='STABILIZING';
    this.elapsed=(this.elapsed||0)+elapsedSeconds;
    if(active&&this.room===state.tanks&&this.mode===state.mode&&this.tick===state.simulationTicks&&
      this.selection===state.selectedManometer&&this.hover===hover&&this.tx===state.activePressurePulse&&
      this.version===surface.version&&this.debug===debug&&this.reduced===reduced)return;
    elapsedSeconds=this.elapsed;this.elapsed=0;this.tick=state.simulationTicks;this.mode=state.mode;
    this.selection=state.selectedManometer;this.hover=hover;this.tx=state.activePressurePulse;
    if(this.room!==state.tanks){
      this.room=state.tanks;
      this.routes=state.manometers.map(m=>pipePath(state,m.id).nodes.map(p=>[p.x,p.y]));
      this.tips=state.hazards.map(p=>branchJunction(state,p));
    }
    // A paused room can reuse its last frame, including the exact liquid and spark positions.
    const paused=state.mode==='PAUSED';
    if(paused && this.wasPaused && this.version===surface.version && this.debug===debug && this.reduced===reduced)return;
    this.wasPaused=paused;this.version=surface.version;this.debug=debug;this.reduced=reduced;
    const dt=state.mode==='PAUSED'?0:Math.min(.1,elapsedSeconds);
    this.effects.update(state,dt,reduced);
    this.liquid.advance(state,reduced?10:dt);
    const id=state.mode==='MENU'?0:state.currentLevel;
    this.environment.draw(c,id);
    const restore=state.requiredTicks?state.stabilizeTicks/state.requiredTicks:0;
    this.effects.ambient(c,id,restore,reduced);
    if(!id)return;
    c.save();c.translate(roomView.x,roomView.y);c.scale(roomView.scale,roomView.scale);
    const selected=state.manometers.find(m=>m.id===state.selectedManometer);
    state.manometers.forEach((m,i)=>conduit(c,this.routes[i],m===selected,restore));
    state.hazards.forEach((p,i)=>spore(c,p,this.tips[i],state,debug));
    for(const t of state.tanks)chamber(c,t,state,this.liquid.values.get(t.id),selected&&(t.id===selected.from||t.id===selected.to),restore,reduced);
    for(const m of state.manometers)instrument(c,m,state,this.liquid.values,m===selected,m.id===hover);
    transport(c,state.activePressurePulse,debug,reduced);this.effects.draw(c);c.restore();
  }
}
