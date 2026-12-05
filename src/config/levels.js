const tank = (id, name, initialPressure, x, y) => ({ id, name, initialPressure, x, y });
const gauge = (id, from, to, x, y) => ({ id, from, to, x, y });
const pod = (id,x,y,parent,lane=null,offset=0) => ({id,x,y,parent,lane,offset});
const transport = { speed:320, trapSeconds:1.5, durations:{ DORMANT:3, WARNING:1, ACTIVE:2, RECOVERY:1 } };

export const levels = [
  {
    transport, id: 1, name: 'The Awakening', targetPressure: 60, totalInitialPressure: 180,
    moveBudget: 8, timeLimit: 120, blowoutThreshold: 100, stabilizationDuration: 2,
    targetTankIds: ['A', 'B', 'C'], tutorialEnabled: true, sporeCycling: false,
    tanks: [tank('A','Tank A',90,345,245), tank('B','Tank B',30,885,245),
      tank('C','Tank C',60,885,515)],
    manometers: [gauge('M1','A','B',615,275), gauge('M2','B','C',885,385)],
    hazards: [pod('S1',625,540,'C')]
  },
  {
    transport, id: 2, name: 'The Twin Hearts', targetPressure: 60, totalInitialPressure: 300,
    moveBudget: 7, timeLimit: 75, blowoutThreshold: 100, stabilizationDuration: 3,
    targetTankIds: ['HA', 'HB'], tutorialEnabled: false, sporeCycling: true,
    tanks: [tank('R','Central Reservoir',90,640,194),
      tank('BA','Buffer A',40,400,355), tank('BB','Buffer B',80,880,355),
      tank('HA','Heart A',30,400,563), tank('HB','Heart B',60,880,563)],
    manometers: [gauge('M1','R','BA',400,240), gauge('M2','R','BB',880,240),
      gauge('M3','BA','HA',400,475), gauge('M4','BB','HB',880,475)],
    hazards: [pod('S1',265,425,'BA','M3'), pod('S2',1015,425,'BB','M4',3.5)]
  }
];

export function validateLevel(level) {
  const ids = [...level.tanks, ...level.manometers, ...level.hazards].map(entity => entity.id);
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate entity ID');
  const tanks = new Set(level.tanks.map(tank => tank.id));
  for (const { id, from, to } of level.manometers) {
    if (!tanks.has(from) || !tanks.has(to) || from === to)
      throw new Error('Invalid tank connection on ' + id);
  }
}
levels.forEach(validateLevel);
