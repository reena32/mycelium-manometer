import { transferQuantities } from '../systems/PressureSystem.js';

function feedback(result) {
  if (!result) return '';
  let text = 'Pressure transfer complete';
  if (result.recovered) text = 'Pressure recovered · move spent';
  if (result.refunded) text = 'Exact match · +1 move';
  if (result.refund === 'used') text = 'Exact match · refund already used';
  if (result.aligned) text += ' · Network aligned';
  if (result.blowout) text = 'Pressure blowout · ' + result.destinationId + ' at ' + result.destinationAfter;
  if (result.exhausted) text = (result.recovered ? 'Pressure recovered · ' : '')+'Move budget exhausted.';
  return `<p role="status" class="receipt ${result.refunded || result.aligned ? 'success' : ''} ${result.blowout || result.exhausted ? 'danger' : ''}">${text}</p>`;
}

export function valvePanel(state, controller) {
  const request = controller.request();
  const top = '<aside class="valve" aria-label="Valve control"><small>VALVE CONTROL</small>';
  if (!request) return top + '<p>Select a manometer to adjust its pressure valve.</p><kbd>Tab</kbd> Cycle instruments</aside>';
  const p = controller.preview();
  const result = state.lastTransferResult;
  const pulse=state.activePressurePulse;
  const lane=state.hazards.find(h=>h.lane===request.manometerId);
  if (pulse) {
    const tx=pulse.proposal;
    const trapped=pulse.status==='TRAPPED', returning=pulse.status==='RETURNING';
    const title=state.mode==='GAME_OVER'?'Spore chamber blowout':trapped?'Spore interception':returning?'Return flow active':'Pressure in transit';
    const detail=trapped?tx.quantity+' trapped in '+pulse.interceptedBy:
      tx.quantity+' units to '+(returning?tx.sourceId:tx.destinationId);
    return top+`<h3>${tx.manometerId}</h3><p class="${trapped||returning?'warning':'success'}">${title}</p>
      <p>${detail}</p><progress class="${trapped||returning?'returning':''}" aria-label="Transport progress" max="1"></progress>
      <p>${trapped?'Move spent · recovering pressure':returning ? pulse.interceptedBy+' → '+tx.sourceId : tx.sourceId+' → '+tx.destinationId}</p>
      <button class="execute" disabled>Execute transfer</button></aside>`;
  }
  const tankRow = (id, predicted, role) => {
    const tank = state.tanks.find(t => t.id === id);
    return `<div class="tank-row"><span><small>${role}</small>${tank.name}</span><b>${tank.pressure}${p.ok ? ' <i>→</i> <em>' + predicted+'</em>' : ''}</b></div>`;
  };
  const disabled = controller.available ? '' : 'disabled';
  let hint = 'Transfer ready';
  let tone = '';
  if (!p.ok) { hint = p.error; tone = result?.aligned ? 'success' : 'warning'; }
  else if (p.blowout) { hint = 'Warning · blowout risk'; tone = 'danger'; }
  else if (p.refund === 'available') { hint = 'Exact match · +1 if delivered safely'; tone = 'success'; }
  else if (p.refund === 'used') { hint = 'Exact match · refund already used'; tone = 'warning'; }
  const quantities = transferQuantities.map(q =>
    `<button data-action="q-${q}" aria-pressed="${q === state.transferQuantity}" ${disabled}>${q}</button>`).join('');
  return top + `<h3>${request.manometerId}</h3>
    ${tankRow(request.sourceId,p.sourceAfter,'FROM')}${tankRow(request.destinationId,p.destinationAfter,'TO')}
    <button class="reverse" data-action="reverse" ${disabled}>⇄ Reverse direction</button>
    <small>TRANSFER QUANTITY</small><div class="quantities">${quantities}</div>
    <dl class="readout"><dt>Predicted Δ</dt><dd>${p.ok ? p.differenceAfter : '—'}</dd>
    <dt>Move cost</dt><dd>1</dd><dt>Refund eligibility</dt><dd>${state.refundedManometerIds.includes(request.manometerId) ? 'Used' : 'Available'}</dd>
    <dt>Predicted refund</dt><dd>${p.refund==='available'?'+1 on arrival':'None'}</dd></dl>
    ${lane ? `<small class="lane">${lane.id} · ${lane.state} · ${lane.state==='ACTIVE'?'interception risk':lane.state==='WARNING'?'tip opening':'may change in transit'}</small>` : ''}
    <p class="hint ${tone}">${hint}</p><button class="execute" data-action="execute" ${p.ok ? '' : 'disabled'}>Execute transfer <kbd>Space</kbd></button>
    ${feedback(result)}</aside>`;
}
