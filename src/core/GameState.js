import { updateHazards } from '../systems/HazardSystem.js';
import { Mode } from '../config/constants.js';

const transitions = {
  MENU: ['LEVEL_BRIEFING'], LEVEL_BRIEFING: ['PLAYING','MENU'], PLAYING: ['PAUSED','STABILIZING','GAME_OVER'],
  STABILIZING: ['PAUSED','PLAYING','LEVEL_COMPLETE','VICTORY','GAME_OVER'],
  PAUSED: ['PLAYING','STABILIZING','MENU'], LEVEL_COMPLETE: ['LEVEL_BRIEFING','PLAYING','MENU'],
  GAME_OVER: ['PLAYING','MENU'], VICTORY: ['LEVEL_BRIEFING','MENU']
};

export class GameState {
  constructor() {
    Object.assign(this, { mode: Mode.MENU, currentLevel: null, remainingMoves: 0,
      remainingTime: 0, tanks: [], manometers: [], selectedManometer: null,
      hazards: [], activePressurePulse: null, tutorial: { enabled: false, step: 0 } });
  }

  transition(next) {
    if (!transitions[this.mode].includes(next)) return false;
    this.mode = next;
    return true;
  }

  returnToMenu() {
    if (!this.transition(Mode.MENU)) return;
    // Keep the shared state object's identity while releasing all room-owned data.
    for (const field of Object.keys(this)) delete this[field];
    Object.assign(this,new GameState());
  }

  load(config,mode=Mode.PLAYING) {
    const level = structuredClone(config);
    Object.assign(this, { mode, currentLevel: level.id, pausedFrom:null, failure:null,
      timeLimit:level.timeLimit, stabilizeTicks:0, requiredTicks:Math.round(level.stabilizationDuration*60),
      threeStarMoves:level.threeStarMoves ?? 3,
      stats:{accepted:0,deliveries:0,delivered:0,interceptions:0,recovered:0,completed:false},
      simulationTicks: 0, nextTransactionId: 1, transport: level.transport, sporeCycling:level.sporeCycling,
      moveBudget: level.moveBudget, transferDirection: 'forward', transferQuantity: 5,
      refundedManometerIds: [], lastTransferResult: null,
      targetTankIds: level.targetTankIds, targetPressure: level.targetPressure,
      blowoutThreshold: level.blowoutThreshold, remainingMoves: level.moveBudget, remainingTime: level.timeLimit,
      tanks: level.tanks.map(tank => ({ ...tank, pressure: tank.initialPressure })),
      manometers: level.manometers, selectedManometer: null, hazards: level.hazards.map(pod => ({...pod,trappedPressure:0})),
      activePressurePulse: null, tutorial: { enabled: level.tutorialEnabled, step: 0 } });
    updateHazards(this);
  }
}
