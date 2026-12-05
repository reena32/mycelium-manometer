import { manometerReading, readPressure } from '../systems/PressureSystem.js';

export const duration=ticks=>(ticks/60).toFixed(2)+' s';
const button=(action,text,primary=false)=>`<button data-action="${action}" class="${primary?'primary':''}">${text}</button>`;
const menuButton=button('menu','Main menu');
const metric=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`;
const metrics=(...items)=>'<div class="metrics">'+items.join('')+'</div>';
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);

export function objectiveText(s) {
  if (s.currentLevel===1) return 'Restore all tanks to '+s.targetPressure+' · '+s.tanks.filter(t=>t.pressure===s.targetPressure).length+' / '+s.tanks.length+' at target';
  return 'Heart A '+readPressure(s,'HA')+'/'+s.targetPressure+' · Heart B '+readPressure(s,'HB')+'/'+s.targetPressure+' · '+ 
    s.manometers.filter(m=>manometerReading(s,m.id).balanced).length+'/'+s.manometers.length+' gauges aligned';
}
export function tutorialTip(s) {
  if (s.currentLevel===2) return 'Watch the spore tip. A warning gives you one second before it becomes active.';
  if (!s.tutorial.enabled) return '';
  if (s.activePressurePulse) return 'Follow the cyan pulse. Pressure reaches the destination when the pulse arrives.';
  if (s.refundedManometerIds.length) return 'Exact match earned. Bring each tank to 60 and hold the network steady.';
  if (s.stats.deliveries) return 'Aim for Δ 0 on the selected gauge. Its first safe exact match refunds one move.';
  if (s.tutorial.step>=2) return 'Check the predicted pressures, then execute with the button or Space.';
  if (s.selectedManometer) return 'Compare From and To in the valve console. Choose a quantity or reverse the flow.';
  return 'Click a U-tube or press Tab to select a manometer.';
}
function recordLine(record) {
  return record ? `<p class="best">Independent bests · ${record.stars} stars · fastest ${duration(record.ticks)}</p>` : '';
}
function report(s) {
  return metrics(metric('Active time',duration(s.simulationTicks)),metric('Moves left',s.remainingMoves),
    metric('Refunds',s.refundedManometerIds.length),metric('Intercepted',s.stats.interceptions));
}
export function roomScreen(s,level,manager) {
  let title='', body='', actions='', eyebrow=level.name;
  switch(s.mode) {
    case 'LEVEL_BRIEFING': {
      const first=level.id===1;
      eyebrow='Room briefing · 0'+level.id; title=level.name;
      body=first ? `<p>The grove’s pressure network has fallen out of equilibrium. Restore its circulation before the linked tanks rupture.</p>
        <h4>Bring all three tanks to 60.</h4><p>Pressure is the quantity stored in each tank. A U-tube measures the difference between its two tanks. Choose a direction and amount, then spend one move to transfer it. The first safe transfer that brings a selected gauge to zero refunds a move. A tank at 100 ruptures.</p>` :
        `<p>Two fungal hearts depend on a shared reservoir. Cycling spores threaten the pressure lanes. Restore both hearts before the grove collapses.</p>
        <h4>Bring both hearts to 60 and balance all four gauges.</h4><p>Watch each lane’s warning tip and time your transfer. An interception spends the move and returns the trapped pressure after cooldown. Safe exact matches can refund moves.</p>`;
      body+=metrics(metric('Moves',level.moveBudget),metric('Time',level.timeLimit+' s'),metric('Spores',first?'Dormant':'Cycling'));
      actions=button('begin','Begin',true)+menuButton; break;
    }
    case 'PAUSED':
      title='Grove paused'; body='<p>The room clock and pressure network are paused.</p>';
      actions=button('resume','Resume',true)+button('audio','Audio settings')+'<button class="fullscreen-control" data-action="fullscreen">Fullscreen</button><span class="fullscreen-status" role="status"></span>'+button('restart','Restart level')+menuButton; break;
    case 'LEVEL_COMPLETE': {
      const run=manager.campaign[1];
      title='Grove restored'; body='<p>The first network has reached equilibrium.</p>'+report(s)+
        `<div class="rating" aria-label="${run.stars} stars">${stars(run.stars)}</div>`+recordLine(manager.store.records.levels[1]);
      actions=button('continue','Continue to The Twin Hearts',true)+button('restart','Replay Level 1')+menuButton; break;
    }
    case 'VICTORY': {
      const runs=Object.values(manager.campaign), total=key=>runs.reduce((n,r)=>n+r[key],0);
      title='Equilibrium restored'; eyebrow='Campaign complete';
      body='<p>Both fungal hearts are stable. Pressure flows safely through the grove, and the mycelial network lives again.</p>'+
        runs.map(r=>`<div class="run-row"><b>${r.id===1?'The Awakening':'The Twin Hearts'}</b><span>${duration(r.ticks)} · ${r.moves} moves left</span><span class="star">${stars(r.stars)}</span></div>`).join('')+
        metrics(metric('Active time',duration(total('ticks'))),metric('Refunds',total('refunds')),metric('Intercepted',total('interceptions')),metric('Stars',total('stars')+' / '+runs.length*3))+
        recordLine(manager.store.records.campaign)+'<div class="campaign-stars" aria-label="'+total('stars')+' campaign stars">'+'★'.repeat(total('stars'))+'☆'.repeat(3*runs.length-total('stars'))+'</div>';
      actions=button('again','Play again',true)+menuButton; break;
    }
    case 'GAME_OVER': {
      const f=s.failure;
      if (f.reason==='TIME_EXPIRED') { title='Grove collapsed'; body='<p>The network was not stabilized before time expired.</p>'; }
      else if (f.reason==='MOVE_BUDGET_EXHAUSTED') { title='Network unrestored'; body='<p>No moves remain. Aim for exact matches to recover moves.</p>'; }
      else { title=f.reason==='CHAMBER_BLOWOUT'?'Spore chamber blowout':'Pressure blowout'; body=`<p>${f.entity} reached <b>${f.pressure} pressure units</b>. The rupture threshold is ${s.blowoutThreshold}.</p>`; }
      body+=report(s); actions=button('restart','Restart level',true)+menuButton; break;
    }
    default:return '';
  }
  return `<div class="shade" data-outcome="${s.failure?.reason || s.mode}"><section class="dialog lifecycle ${s.mode==='GAME_OVER'?'failed':''}" role="dialog" aria-modal="true" aria-labelledby="screen-title">
    <div class="motif" aria-hidden="true"><canvas width="190" height="300"></canvas></div><small>${eyebrow}</small><h2 id="screen-title">${title}</h2>${body}<div class="screen-actions">${actions}</div></section></div>`;
}
