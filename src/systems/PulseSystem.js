// Distances and sprite positions use logical room coordinates.
export const PULSE_RADIUS = 7;

export function makePath(points) {
  const nodes = [];
  let length = 0;
  for (const {x,y} of points) {
    const last = nodes.at(-1);
    const span = last ? Math.hypot(x-last.x,y-last.y) : 0;
    if (last && !span) continue;
    length += span;
    nodes.push({ x,y,distance:length });
  }
  return { nodes, length };
}

export function positionAt(path, distance) {
  const d = Math.max(0, Math.min(distance,path.length));
  const i = path.nodes.findIndex(p => p.distance >= d);
  const b = path.nodes[i];
  if (!i) return {x:b.x,y:b.y};
  const a = path.nodes[i-1];
  const t = (d-a.distance)/(b.distance-a.distance);
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
}

// Preserve corners when a single fixed update crosses several pipe segments.
export function traversedPoints(path, start, end) {
  return [positionAt(path,start), ...path.nodes.filter(p=>p.distance>start && p.distance<end), positionAt(path,end)];
}

export function nearestJunction(path, pod) {
  let closest, minimum = Infinity;
  for (let i=1; i<path.nodes.length; i++) {
    const a=path.nodes[i-1], b=path.nodes[i], span=b.distance-a.distance;
    const projection=((pod.x-a.x)*(b.x-a.x)+(pod.y-a.y)*(b.y-a.y))/(span*span);
    const distance=a.distance+span*Math.max(0,Math.min(1,projection));
    const p=positionAt(path,distance), gap=Math.hypot(p.x-pod.x,p.y-pod.y);
    if (gap < minimum) { minimum=gap; closest={...p,distance}; }
  }
  return closest;
}
