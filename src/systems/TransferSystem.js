import { pipePath } from '../rendering/roomLayout.js';
import { makePath, nearestJunction, positionAt, traversedPoints } from './PulseSystem.js';
import { branchJunction, chamberBlowout, intercepts, updateHazards } from './HazardSystem.js';
import { STEP } from '../config/constants.js';
import { isBlowout, evaluateObjective, manometerReading, previewTransfer, transferQuantities } from './PressureSystem.js';

const rejected = error => ({ ok: false, error });

export class TransferSystem {
  constructor(state) { this.state = state; }

  get available() {
    return this.state.mode === 'PLAYING';
  }

  select(id) {
    if (!this.available || id === this.state.selectedManometer) return;
    const reading = manometerReading(this.state, id);
    if (!reading) return;
    this.state.selectedManometer = id;
    this.state.tutorial.step=Math.max(1,this.state.tutorial.step);
    this.state.transferDirection = reading.signedDifference < 0 ? 'reverse' : 'forward';
  }

  navigate(step) {
    const gauges = this.state.manometers;
    if (!gauges.length) return;
    let index = gauges.findIndex(m => m.id === this.state.selectedManometer);
    if (index < 0 && step < 0) index = 0;
    this.select(gauges[(index + step + gauges.length) % gauges.length].id);
  }

  setDirection(direction) {
    if (this.available && this.state.selectedManometer && ['forward','reverse'].includes(direction)) {
      this.state.transferDirection = direction;
      this.state.tutorial.step=Math.max(2,this.state.tutorial.step);
    }
  }

  setQuantity(quantity) {
    if (this.available && this.state.selectedManometer && transferQuantities.includes(quantity)) {
      this.state.transferQuantity = quantity;
      this.state.tutorial.step=Math.max(2,this.state.tutorial.step);
    }
  }

  adjustQuantity(step) {
    const index = transferQuantities.indexOf(this.state.transferQuantity);
    this.setQuantity(transferQuantities[Math.max(0, Math.min(transferQuantities.length - 1, index + step))]);
  }

  request() {
    const s = this.state;
    const gauge = s.manometers.find(m => m.id === s.selectedManometer);
    if (!gauge) return null;
    const forward = s.transferDirection === 'forward';
    return { manometerId: gauge.id, sourceId: forward ? gauge.from : gauge.to,
      destinationId: forward ? gauge.to : gauge.from, quantity: s.transferQuantity };
  }

  refundStatus(receipt) {
    if (!receipt.ok || receipt.recovered || receipt.blowout || !receipt.becameBalanced) return 'none';
    return this.state.refundedManometerIds.includes(receipt.manometerId) ? 'used' : 'available';
  }

  preview() {
    const request = this.request();
    if (!this.available) return rejected(this.state.lastTransferResult?.aligned ? 'Network aligned' : 'Valve offline');
    if (this.state.activePressurePulse) return rejected('Transfer in progress');
    if (!request) return rejected('Select a manometer');
    if (this.state.remainingMoves < 1) return rejected('No moves remaining');
    const receipt = previewTransfer(this.state, request);
    return { ...receipt, refund: this.refundStatus(receipt) };
  }

  execute() {
    const s=this.state, proposal=this.preview();
    if (!proposal.ok) return proposal;
    const path=pipePath(s,proposal.manometerId,proposal.sourceId);
    const pulse={id:s.nextTransactionId, proposal, status:'TRAVELLING', path,
      distance:0, position:positionAt(path,0), cargo:proposal.quantity, interceptedBy:null, recoveryTicks:0};
    const source=s.tanks.find(t=>t.id===proposal.sourceId);
    source.pressure=proposal.sourceAfter;
    s.remainingMoves--;
    s.stats.accepted++;
    s.nextTransactionId++;
    s.activePressurePulse=pulse;
    s.lastTransferResult=null;
    return {ok:true,id:pulse.id};
  }

  // Called once per fixed step. All transient state belongs to this room.
  update() {
    const s=this.state;
    if (!['PLAYING','STABILIZING'].includes(s.mode)) return;
    s.simulationTicks++;
    s.remainingTime=Math.max(0,(Math.round(s.timeLimit / STEP)-s.simulationTicks)*STEP);
    updateHazards(s);
    if (s.mode==='PLAYING') this.advancePulse();
    if (s.mode==='GAME_OVER') return;

    const ruptured=s.tanks.find(t=>isBlowout(t.pressure,s.blowoutThreshold));
    if (ruptured) { this.fail('PRESSURE_BLOWOUT',ruptured.name,ruptured.pressure); return; }
    const aligned=evaluateObjective(s).satisfied;
    if (s.mode==='STABILIZING') {
      if (!aligned) { s.stabilizeTicks=0; s.transition('PLAYING'); }
      else if (++s.stabilizeTicks >= s.requiredTicks) {
        s.stats.completed=true;
        s.transition(s.currentLevel===1?'LEVEL_COMPLETE':'VICTORY');
        return;
      }
    } else if (aligned && s.remainingTime>0) s.transition('STABILIZING');
    if (s.remainingTime===0) this.fail('TIME_EXPIRED');
    else if (!aligned && !s.activePressurePulse && s.remainingMoves===0) this.fail('MOVE_BUDGET_EXHAUSTED');
  }

  fail(reason,entity=null,pressure=null) {
    this.state.failure={reason,entity,pressure};
    this.state.transition('GAME_OVER');
  }

  advancePulse() {
    const s=this.state;
    const pulse=s.activePressurePulse;
    if (!pulse) return;
    if (pulse.status==='TRAPPED') {
      pulse.recoveryTicks++;
      if (pulse.recoveryTicks * STEP >= s.transport.trapSeconds) this.beginReturn(pulse);
      return;
    }
    const end=Math.min(pulse.path.length,pulse.distance+s.transport.speed*STEP);
    if (pulse.status==='TRAVELLING' && s.sporeCycling) {
      const swept=traversedPoints(pulse.path,pulse.distance,end);
      for (const pod of s.hazards) {
        if (pod.lane !== pulse.proposal.manometerId) continue;
        if (intercepts(pod,pulse.proposal.manometerId,branchJunction(s,pod),swept)) {
          pod.trappedPressure+=pulse.cargo;
          pulse.cargo=0;
          pulse.interceptedBy=pod.id;
          pulse.status='TRAPPED';
          pulse.position={x:pod.x,y:pod.y};
          s.stats.interceptions++;
          if (chamberBlowout(s,pod)) this.fail('CHAMBER_BLOWOUT',pod.id,pod.trappedPressure);
          return;
        }
      }
    }
    pulse.distance=end;
    pulse.position=positionAt(pulse.path,end);
    if (end===pulse.path.length) this.finish(pulse);
  }

  beginReturn(pulse) {
    if (pulse !== this.state.activePressurePulse || pulse.status !== 'TRAPPED') return;
    const pod=this.state.hazards.find(h=>h.id===pulse.interceptedBy);
    const junction=nearestJunction(pulse.path,pod);
    pulse.path=makePath([pod,...traversedPoints(pulse.path,0,junction.distance).reverse()]);
    pulse.distance=0;
    pulse.position=positionAt(pulse.path,0);
    pulse.cargo=pulse.proposal.quantity;
    pod.trappedPressure-=pulse.cargo;
    pulse.status='RETURNING';
  }

  finish(pulse) {
    const s=this.state;
    if (pulse !== s.activePressurePulse || pulse.status === 'TRAPPED' || pulse.distance < pulse.path.length) return;
    const p=pulse.proposal;
    const recovered=pulse.status==='RETURNING';
    const receiver=recovered ? p.sourceId : p.destinationId;
    // Stage the arrival before publishing the credit, refund and terminal mode.
    const draft=Object.assign(Object.create(Object.getPrototypeOf(s)),s,{
      activePressurePulse:null,tanks:s.tanks.map(t=>({...t}))
    });
    const tank=draft.tanks.find(t=>t.id===receiver);
    tank.pressure+=pulse.cargo;
    const differenceAfter=manometerReading(draft,p.manometerId).signedDifference;
    const nowBalanced=differenceAfter===0;
    const blowout=isBlowout(tank.pressure,s.blowoutThreshold);
    const receipt={...p,sourceAfter:draft.tanks.find(t=>t.id===p.sourceId).pressure,
      destinationAfter:draft.tanks.find(t=>t.id===p.destinationId).pressure,
      differenceAfter,nowBalanced,becameBalanced:!recovered && !p.wasBalanced && nowBalanced,blowout,recovered};
    const refund=this.refundStatus(receipt);
    const refunded=refund==='available';
    if (refunded) draft.remainingMoves=Math.min(s.moveBudget,draft.remainingMoves+1);
    const aligned=!blowout && evaluateObjective(draft).satisfied;
    const exhausted=!blowout && !aligned && draft.remainingMoves===0;
    try {
      if (blowout) draft.transition('GAME_OVER');
    } catch (error) {
      // Undo this still-exclusive transaction if terminal-state application fails.
      s.tanks.find(t=>t.id===p.sourceId).pressure=p.sourceBefore;
      s.remainingMoves++;
      s.stats.accepted--;
      s.activePressurePulse=null;
      throw error;
    }
    s.tanks.find(t=>t.id===receiver).pressure=tank.pressure;
    s.remainingMoves=draft.remainingMoves;
    if (refunded) s.refundedManometerIds.push(p.manometerId);
    s.mode=draft.mode;
    if (blowout) s.failure={reason:'PRESSURE_BLOWOUT',entity:tank.name,pressure:tank.pressure};
    if (recovered) s.stats.recovered+=pulse.cargo;
    else { s.stats.deliveries++; s.stats.delivered+=pulse.cargo; }
    s.lastTransferResult={...receipt,id:pulse.id,refund,refunded,aligned,exhausted,interceptedBy:pulse.interceptedBy};
    s.activePressurePulse=null;
  }
}
