const labels={
  enabled:'Sound enabled',
  muted:'Sound muted',
  waiting:'Sound is waiting for a tap or key press.',
  blocked:'Sound paused or blocked. Choose Enable Sound to retry.',
  unavailable:'Web Audio is unavailable in this browser session.'
};

export class AudioPanel{
  constructor(stage,audio){
    this.audio=audio;this.dialog=document.createElement('dialog');this.dialog.className='audio-dialog';
    this.dialog.setAttribute('aria-labelledby','audio-title');
    this.dialog.innerHTML='<form method="dialog"><h2 id="audio-title">Audio settings</h2><label>Mute all sound <input type="checkbox" name="muted"></label>'+
      [['master','Master volume'],['effects','Effects & musical feedback'],['ambient','Ambience']].map(([key,name])=>'<label for="volume-'+key+'">'+name+' <output data-volume="'+key+'"></output><input id="volume-'+key+'" type="range" min="0" max="100" name="'+key+'"></label>').join('')+
      '<p class="sound-status" role="status"></p><div class="dialog-actions"><button type="button" data-sound-enable>Enable Sound</button><button class="primary">Done</button></div></form>';
    stage.append(this.dialog);
    this.dialog.addEventListener('input',({target})=>{audio.preference(target.name,target.type==='checkbox'?target.checked:Number(target.value)/100);this.showValue(target);this.updateStatus()});
  }
  updateStatus(){
    const status=this.audio.status;
    this.dialog.querySelector('.sound-status').textContent=labels[status];
    this.dialog.querySelector('[data-sound-enable]').hidden=!['blocked','waiting'].includes(status);
  }
  showValue(input){
    const output=this.dialog.querySelector('[data-volume="'+input.name+'"]');
    if(output){output.value=input.value+'%';input.setAttribute('aria-valuetext',output.value);}
  }
  open(){
    for(const el of this.dialog.querySelectorAll('input')){
      const value=this.audio.settings.values[el.name];
      if(el.type==='checkbox')el.checked=value;else el.value=Math.round(value*100);
      this.showValue(el);
    }
    this.updateStatus();
    this.dialog.showModal();
  }
}
