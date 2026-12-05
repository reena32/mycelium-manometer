import { fungus } from '../rendering/EnvironmentRenderer.js';
import { C } from '../rendering/visualTheme.js';
import { objectiveText, tutorialTip, roomScreen } from './RoomScreens.js';
import version from '../../package.json';
import { manometerReading, networkPressure } from '../systems/PressureSystem.js';
import { STEP } from '../config/constants.js';
import { valvePanel } from './ValvePanel.js';
import { levels } from '../config/levels.js';

const header = `<header><div class="brand"><span class="mark" aria-hidden="true">♧</span> GROVE LAB</div><span class="header-meta">GAMEHUB &nbsp; / &nbsp; T036</span></header>`;
const footer = `<footer><span><i></i> EQUILIBRIUM</span><span>G1470 &nbsp; / &nbsp; V${version.version}</span></footer>`;
const controls = `<div class="controls"><span><kbd>Enter</kbd> Start</span><span><kbd>Esc</kbd> Pause</span><span><kbd>R</kbd> Restart</span>${import.meta.env.DEV?'<span><kbd>F2</kbd> Debug</span>':''}</div>`;
const audioRetry='<button class="audio-retry" data-action="sound">Enable Sound</button>';
const fullscreen='<button class="fullscreen-control" data-action="fullscreen">Fullscreen</button><span class="fullscreen-status" role="status"></span>';
const menu = `<article class="menu"><div class="eyebrow"><b></b> PRESSURE SIMULATION</div>
  <h1>Mycelium<br><em>Manometer</em></h1><div class="subtitle">EQUILIBRIUM</div>
  <p>Restore the balance. Save the grove.</p>
  <button class="primary" data-action="play"><span class="triangle"></span> Play <kbd>Enter</kbd></button>
  <button class="audio-open" data-action="audio">Audio settings</button> ${audioRetry} ${fullscreen}</article>` + controls;

function fieldTools(state) {
  const pressure=state.tanks.map(t=>`<span title="${t.name}" aria-label="${t.name}: ${t.pressure}">${t.id} <b>${t.pressure}</b></span>`).join('');
  const valves=state.manometers.map(m=>{
    const delta=manometerReading(state,m.id).signedDifference;
    return `<button data-action="gauge-${m.id}" aria-pressed="${state.selectedManometer===m.id}" aria-label="${m.id}, pressure difference ${delta}">${m.id} · ${delta}</button>`;
  }).join('');
  return `<div class="field-tools"><div class="field-pressure" aria-label="Tank pressures">${pressure}</div>
    ${state.mode==='PLAYING'?'<div class="field-gauges" aria-label="Manometers">'+valves+'</div>':''}</div>`;
}

export class HUD {
  constructor(stage) {
    for(const [name,color] of Object.entries(C))stage.style.setProperty('--'+name,color);
    this.motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    this.stage=stage;
    this.ui=stage.querySelector('#ui');
    this.debug=stage.querySelector('#debug');
  }
  render(state,loop,surface,input,debugVisible,controller,manager) {
    const level=levels.find(item=>item.id===state.currentLevel);
    const pulse=state.activePressurePulse;
    const progress=pulse ? (pulse.status==='TRAPPED' ? pulse.recoveryTicks*STEP/state.transport.trapSeconds : pulse.distance/pulse.path.length) : 0;
    const key=[pulse?.id,pulse?.status,state.hazards.find(h=>h.lane===state.selectedManometer)?.state,state.mode,state.currentLevel,state.tutorial.step,state.tutorial.enabled,state.remainingMoves,state.selectedManometer,state.transferDirection,state.transferQuantity,state.tanks.map(t=>t.pressure),state.refundedManometerIds].join('|');
    if(this.key!==key || this.lastResult !== state.lastTransferResult){
      const newReceipt = state.lastTransferResult && this.lastResult !== state.lastTransferResult;
      this.lastResult = state.lastTransferResult;
      const focusAction = document.activeElement?.dataset.action;
      this.key=key;
      let content=menu;
      const best=manager.store.records.campaign;
      if(state.mode==='MENU' && best)content+='<div class="menu-best">Campaign bests · '+best.stars+' stars · fastest '+(best.ticks/60).toFixed(2)+' s</div>';
      const changedMode=this.mode!==state.mode;
      this.mode=state.mode;
      this.stage.toggleAttribute('data-room',state.mode!=='MENU');
      if(level && state.mode!=='MENU'){
        const active=['PLAYING','STABILIZING'].includes(state.mode);
        const tip=tutorialTip(state);
        content=`<div class="room-bar"><div><small>GROVE / 0${level.id}</small><h2>${level.name}</h2></div>
        <div class="objective"><small>OBJECTIVE</small>${objectiveText(state)}</div><div class="stats"><span><small>MOVES</small>${state.remainingMoves}</span><span><small>TIME</small><b id="clock"></b></span></div>
        ${audioRetry}<button data-action="pause">Pause <kbd>Esc</kbd></button><button data-action="restart">Restart <kbd>R</kbd></button></div>
        ${state.mode==='PLAYING' ? valvePanel(state,controller) : ''}
        ${state.mode==='STABILIZING' ? '<aside class="valve"><small>NETWORK ALIGNED</small><h3>Stabilizing</h3><progress aria-label="Stabilization progress" max="1"></progress><p>Holding pressure steady for '+level.stabilizationDuration+' seconds.</p></aside>' : ''}
        ${state.mode==='PLAYING' && tip ? '<div class="tip">'+tip+(state.tutorial.enabled?'<button data-action="skip" aria-keyshortcuts="T">Skip tips <kbd>T</kbd></button>':'')+'</div>':''}
        ${active?fieldTools(state):roomScreen(state,level,manager)}`;


      }
      this.ui.innerHTML=header+content+footer;
      const motif=this.ui.querySelector('.motif canvas');
      if(motif){
        const c=motif.getContext('2d');
        fungus(c,95,120,.93,.12,state.currentLevel===2?1:0,11);
        fungus(c,40,174,.46,-.23,2,19);
        fungus(c,142,192,.34,.25,1,27);
      }
      if (newReceipt && !this.motion.matches) this.ui.querySelector('.stats')?.animate([{color:'#ffb547'},{color:'#e4f5f2'}], 450);
      if (newReceipt && state.lastTransferResult.refunded) {
        const badge = document.createElement('b');
        badge.className = 'refund-flash'; badge.textContent = '+1 move';
        this.ui.querySelector('.stats').append(badge);
        badge.animate(this.motion.matches?[{opacity:1},{opacity:1}]:[{opacity:1},{opacity:0,transform:'translateY(-8px)'}],1200).onfinish = () => badge.remove();
      }
      if (focusAction) this.ui.querySelector('[data-action="'+focusAction+'"]:not(:disabled)')?.focus({preventScroll:true});
      if(this.ui.querySelector('.dialog')){
        this.ui.querySelector('.room-bar').inert=true;
        if (changedMode) this.ui.querySelector('.dialog button').focus({preventScroll:true});
      }
    }
    const clock=this.ui.querySelector('#clock');
    if (clock) {
      const seconds=Math.ceil(state.remainingTime);
      const value=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
      if (clock.textContent!==value) clock.textContent=value;
      const tone=seconds<=10?'danger':seconds<=30?'warning':'';
      if(clock.className!==tone)clock.className=tone;
    }
    const bar=this.ui.querySelector('progress');
    if(bar){const value=state.mode==='STABILIZING'?state.stabilizeTicks/state.requiredTicks:progress;
      if(bar.value!==value)bar.value=value;}
    const pressure=debugVisible && networkPressure(state);
    if(this.debug.hidden!==!debugVisible)this.debug.hidden=!debugVisible;
    if(debugVisible) this.debug.textContent=[
      'DEBUG   /   F2', 'FPS         '+loop.fps.toFixed(1), 'Frame       '+loop.frameMs.toFixed(2)+' ms',
      'Logical     1280 × 720','Canvas      '+surface.canvas.width+' × '+surface.canvas.height,
      'DPR         '+surface.dpr, 'Mode        '+state.mode,'Level       '+(level?.id ?? '—'),
      'Mouse       '+Math.round(input.mouse.x)+', '+Math.round(input.mouse.y),
      'Paused from '+(state.pausedFrom || '—'),'Time / active '+state.remainingTime.toFixed(2)+' / '+((state.simulationTicks||0)*STEP).toFixed(2),
      'Stabilizing '+(state.stabilizeTicks||0)+' / '+(state.requiredTicks||0),'Objective   '+(level?objectiveText(state):'—'),
      'Failure     '+(state.failure?.reason||'—'),'Campaign    '+(Object.keys(manager.campaign).join(', ')||'—'),
      'Sent / delivered '+(state.stats?.accepted||0)+' / '+(state.stats?.deliveries||0),
      'Units delivered / recovered '+(state.stats?.delivered||0)+' / '+(state.stats?.recovered||0),
      'Interceptions '+(state.stats?.interceptions||0),
      'Selected    '+(state.selectedManometer ?? '—'), 'Quantity    '+(state.transferQuantity ?? '—'),
      'Moves       '+state.remainingMoves,'Refunds used '+(state.refundedManometerIds?.join(', ') || '—'),
      'TX          '+(pulse ? pulse.id+' '+pulse.status : 'idle'),
      'Route       '+(pulse ? pulse.proposal.sourceId+' → '+pulse.proposal.destinationId+' · '+pulse.proposal.quantity : '—'),
      'Progress    '+Math.round(progress*100)+'%',
      'Tank/transit/trap '+pressure.tanks+' / '+pressure.transit+' / '+pressure.trapped,
      'Network     '+pressure.total,
      ...state.hazards.map(h=>h.id+' '+h.state+' '+h.phaseElapsed.toFixed(2)+' s'),
      'Tanks       '+state.tanks.length, 'Manometers  '+state.manometers.length
    ].join('\n');
  }
}
