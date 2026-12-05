import { STEP } from '../config/constants.js';
import { isBlowout } from './PressureSystem.js';
import { pipePath } from '../rendering/roomLayout.js';
import { nearestJunction, PULSE_RADIUS } from './PulseSystem.js';

export const tendrilRadius = 8;
const phases = ['DORMANT','WARNING','ACTIVE','RECOVERY'];

export function updateHazards(state) {
  for (const pod of state.hazards) {
    pod.state = 'DORMANT';
    pod.phaseElapsed = 0;
    if (!state.sporeCycling) continue;
    const durations = state.transport.durations;
    const period = phases.reduce((sum,key)=>sum+durations[key],0);
    let phase = (state.simulationTicks * STEP + pod.offset) % period;
    for (const name of phases) {
      if (phase < durations[name]) { pod.state=name; pod.phaseElapsed=phase; break; }
      phase -= durations[name];
    }
  }
}

export function branchJunction(state,pod) {
  if (pod.lane) return nearestJunction(pipePath(state,pod.lane),pod);
  const tank=state.tanks.find(t=>t.id===pod.parent);
  return {x:tank.x,y:pod.y};
}

// Swept circle vs the circular tip. Clamp the closest point to each swept
// segment so corners cannot introduce diagonal collisions.
export function intercepts(pod, lane, tip, points) {
  if (pod.state !== 'ACTIVE' || pod.lane !== lane) return false;
  return points.slice(1).some((b,i)=>{
    const a=points[i], dx=b.x-a.x, dy=b.y-a.y;
    const lengthSquared=dx*dx+dy*dy;
    const fraction=lengthSquared ? ((tip.x-a.x)*dx+(tip.y-a.y)*dy)/lengthSquared : 0;
    const t=Math.max(0,Math.min(1,fraction));
    return Math.hypot(tip.x-a.x-t*dx,tip.y-a.y-t*dy) <= PULSE_RADIUS+tendrilRadius;
  });
}

export function chamberBlowout(state,pod) {
  return isBlowout(pod.trappedPressure,state.blowoutThreshold);
}
