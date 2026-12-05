import { levels } from '../config/levels.js';
import { ProgressStore, starRating } from './ProgressStore.js';

export class LevelManager {
  constructor(state, store=new ProgressStore()) {
    this.state=state;
    this.store=store;
    this.campaign={};
  }

  load(id, mode='PLAYING') {
    const level=levels.find(config=>config.id===id);
    if (!level) throw new RangeError('Unknown level '+id);
    this.state.load(level,mode);
  }

  restart() {
    if (this.state.currentLevel !== null) {
      delete this.campaign[this.state.currentLevel];
      this.load(this.state.currentLevel);
    }
  }

  action(name) {
    const s=this.state, mode=s.mode;
    if ((name==='play' && mode==='MENU') || (name==='again' && mode==='VICTORY')) {
      this.campaign={}; this.load(1,'LEVEL_BRIEFING');
    } else if (name==='continue' && mode==='LEVEL_COMPLETE') this.load(2,'LEVEL_BRIEFING');
    else if (name==='begin' && mode==='LEVEL_BRIEFING') s.transition('PLAYING');
    else if (name==='pause' && ['PLAYING','STABILIZING'].includes(mode)) {
      s.pausedFrom=mode; s.transition('PAUSED');
    } else if (name==='resume' && mode==='PAUSED') {
      s.transition(s.pausedFrom); s.pausedFrom=null;
    } else if (name==='restart' && ['PLAYING','STABILIZING','PAUSED','GAME_OVER','LEVEL_COMPLETE'].includes(mode)) this.restart();
    else if (name==='skip' && mode==='PLAYING') s.tutorial.enabled=false;
    else if (name==='menu' && ['PAUSED','LEVEL_COMPLETE','GAME_OVER','VICTORY','LEVEL_BRIEFING'].includes(mode)) {
      s.returnToMenu(); this.campaign={};
    }
  }

  update(valve) {
    const s=this.state, before=s.mode;
    valve.update();
    if (before!=='STABILIZING' || !['LEVEL_COMPLETE','VICTORY'].includes(s.mode)) return;
    const snapshot=Object.freeze({...s.stats,id:s.currentLevel,ticks:s.simulationTicks,moves:s.remainingMoves,
      refunds:s.refundedManometerIds.length,stars:starRating(true,s.stats.interceptions,s.remainingMoves,s.threeStarMoves)});
    this.campaign[s.currentLevel]=snapshot;
    this.store.record(snapshot,this.campaign);
  }
}
