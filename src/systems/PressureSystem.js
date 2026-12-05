export const transferQuantities = Object.freeze([5, 10, 15, 20]);

function tankById(state, id) {
  return state.tanks.find(tank => tank.id === id);
}

export function readPressure(state, tankId) {
  return tankById(state, tankId)?.pressure;
}

export function totalPressure(state) {
  return state.tanks.reduce((sum, tank) => sum + tank.pressure, 0);
}

export function networkPressure(state) {
  const tanks = totalPressure(state);
  const transit = state.activePressurePulse?.cargo ?? 0;
  const trapped = state.hazards.reduce((sum,h)=>sum+(h.trappedPressure ?? 0),0);
  return { tanks, transit, trapped, total:tanks+transit+trapped };
}

export function manometerReading(state, id) {
  const gauge = state.manometers.find(item => item.id === id);
  if (!gauge) return null;
  const signedDifference = readPressure(state, gauge.from) - readPressure(state, gauge.to);
  const absoluteDifference = Math.abs(signedDifference);
  const balanced = signedDifference === 0;
  const classification = balanced ? 'BALANCED' : absoluteDifference <= 10 ? 'NEAR_BALANCED' : 'UNBALANCED';
  return { signedDifference, absoluteDifference, balanced, classification };
}

export function isBlowout(pressure, threshold) {
  return pressure >= threshold;
}

export function safetyState(pressure, threshold) {
  if (isBlowout(pressure, threshold)) return 'BLOWOUT';
  if (pressure >= 90) return 'CRITICAL';
  if (pressure >= 71) return 'WARNING';
  if (pressure >= 31) return 'SAFE';
  return 'LOW';
}

export function evaluateObjective(state) {
  const targetsSatisfied = !!state.targetTankIds?.length && state.targetTankIds.every(
    id => readPressure(state, id) === state.targetPressure);
  const manometersBalanced = state.manometers.length > 0 && state.manometers.every(
    gauge => manometerReading(state, gauge.id).balanced);
  const belowThreshold = state.tanks.every(tank => !isBlowout(tank.pressure, state.blowoutThreshold));
  return { targetsSatisfied, manometersBalanced, belowThreshold,
    satisfied: !state.activePressurePulse && !state.hazards.some(h=>h.trappedPressure>0) && targetsSatisfied && manometersBalanced && belowThreshold };
}

export function validateTransfer(state, { manometerId, sourceId, destinationId, quantity }) {
  const reject = error => ({ ok: false, error });
  if (state.mode !== 'PLAYING') return reject('Transfers require an active room.');
  const source = tankById(state, sourceId);
  if (!source) return reject('Unknown source tank.');
  if (!tankById(state, destinationId)) return reject('Unknown destination tank.');
  if (sourceId === destinationId) return reject('Choose two distinct tanks.');
  const gauge = state.manometers.find(item => item.id === manometerId);
  if (!gauge) return reject('Unknown manometer.');
  const forward = gauge.from === sourceId && gauge.to === destinationId;
  const reverse = gauge.to === sourceId && gauge.from === destinationId;
  if (!forward && !reverse) return reject('This manometer does not connect those tanks.');
  if (!transferQuantities.includes(quantity)) return reject('Choose 5, 10, 15 or 20 integer units.');
  if (source.pressure < quantity) return reject('Insufficient source pressure.');
  return { ok: true };
}

export function previewTransfer(state, request) {
  const validation = validateTransfer(state, request);
  if (!validation.ok) return validation;
  const { manometerId, sourceId, destinationId, quantity } = request;
  const sourceBefore = readPressure(state, sourceId);
  const destinationBefore = readPressure(state, destinationId);
  const sourceAfter = sourceBefore - quantity;
  const destinationAfter = destinationBefore + quantity;
  const gauge = state.manometers.find(item => item.id === manometerId);
  const sign = gauge.from === sourceId ? 1 : -1;
  const differenceBefore = sign * (sourceBefore - destinationBefore) || 0;
  const differenceAfter = sign * (sourceAfter - destinationAfter) || 0;
  const wasBalanced = differenceBefore === 0;
  const nowBalanced = differenceAfter === 0;
  const totalBefore = totalPressure(state);
  return { ok: true, manometerId, sourceId, destinationId, quantity,
    sourceBefore, sourceAfter, destinationBefore, destinationAfter,
    differenceBefore, differenceAfter, wasBalanced, nowBalanced,
    becameBalanced: !wasBalanced && nowBalanced,
    blowout: isBlowout(destinationAfter, state.blowoutThreshold), totalBefore,
    totalAfter: totalBefore - sourceBefore - destinationBefore + sourceAfter + destinationAfter };
}

export function applyTransfer(state, request) {
  const result = previewTransfer(state, request);
  if (!result.ok) return result;
  tankById(state, result.sourceId).pressure = result.sourceAfter;
  tankById(state, result.destinationId).pressure = result.destinationAfter;
  if (result.blowout) state.transition('GAME_OVER');
  return result;
}
