import { makePath } from '../systems/PulseSystem.js';

export function pipePath(state,id,sourceId) {
  const gauge=state.manometers.find(m=>m.id===id);
  const first=state.tanks.find(t=>t.id===gauge.from), second=state.tanks.find(t=>t.id===gauge.to);
  const points=[first,{x:first.x,y:gauge.y},gauge,{x:second.x,y:gauge.y},second];
  return makePath(sourceId===gauge.to ? points.reverse() : points);
}

// Fit the room schematic beside the valve console in the logical 1280 × 720 scene.
export const roomView = { x: -75, y: 58, scale: 0.92 };
export function instrumentBounds(gauge) {
  return { x: gauge.x - 25, y: gauge.y - 32, width: 147, height: 61 };
}
export function hitManometer(gauges, point) {
  const x = (point.x - roomView.x) / roomView.scale;
  const y = (point.y - roomView.y) / roomView.scale;
  return gauges.find(g => {
    const b = instrumentBounds(g);
    return x >= b.x-7 && x <= b.x+b.width+7 && y >= b.y-7 && y <= b.y+b.height+7;
  })?.id ?? null;
}
