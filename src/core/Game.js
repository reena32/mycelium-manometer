import { fullscreenRequest, toggleFullscreen } from './DisplayControls.js';
import { CanvasManager } from './CanvasManager.js';
import { GameLoop } from './GameLoop.js';
import { GameState } from './GameState.js';
import { InputManager } from './InputManager.js';
import { LevelManager } from '../systems/LevelManager.js';
import { Renderer } from '../rendering/Renderer.js';
import { TransferSystem } from '../systems/TransferSystem.js';
import { hitManometer } from '../rendering/roomLayout.js';
import { HUD } from '../ui/HUD.js';

import { AudioManager } from '../audio/AudioManager.js';
import { AudioPanel } from '../ui/AudioPanel.js';

export class Game {
  constructor(stage) {
    this.rotate=document.querySelector('#rotate');
    this.viewport=document.querySelector('#viewport');
    stage.toggleAttribute('data-fullscreen',!!fullscreenRequest(this.viewport,document));
    const rotateFullscreen=this.rotate.querySelector('[data-rotate-fullscreen]');
    rotateFullscreen.hidden=!stage.hasAttribute('data-fullscreen');
    this.surface=new CanvasManager(stage,blocked=>this.orientation(blocked));
    this.state=new GameState();
    this.levels=new LevelManager(this.state);
    this.valve=new TransferSystem(this.state);
    this.input=new InputManager(this.surface,()=>this.state.mode==='PLAYING',event=>this.handleInput(event));
    this.renderer=new Renderer(this.surface);
    this.hud=new HUD(stage);
    this.audio=new AudioManager(undefined,undefined,undefined,status=>{
      stage.dataset.sound=status;
      this.audioPanel?.updateStatus();
    });
    this.audioPanel=new AudioPanel(stage,this.audio);
    this.audio.setBlocked(this.surface.blocked);
    const opts={capture:true,signal:this.input.events.signal};
    const unlock=e=>{if(e.isTrusted&&!e.repeat&&!this.surface.blocked)this.audio.unlock()};
    window.addEventListener('click',unlock,opts);
    window.addEventListener('keydown',unlock,opts);
    rotateFullscreen.addEventListener('click',()=>this.fullscreen(this.rotate),opts);
    document.addEventListener('visibilitychange',()=>this.audio.visibility(document.hidden),opts);
    this.debug=false;
    this.loop=new GameLoop(dt=>this.update(dt),()=>this.render());
    this.loop.setBlocked(this.surface.blocked);
  }

  orientation(blocked) {
    this.rotate.hidden=!blocked;
    this.loop?.setBlocked(blocked);
    this.input?.clear();
    this.audio?.setBlocked(blocked);
    if(blocked){
      this.previousFocus=document.activeElement;
      this.reopenAudio=!!this.audioPanel?.dialog.open;
      if(this.reopenAudio)this.audioPanel.dialog.close();
      this.rotate.focus({preventScroll:true});
    }else if(this.reopenAudio){
      this.audioPanel.open();
      this.reopenAudio=false;
    }else{
      this.previousFocus?.focus({preventScroll:true});
    }
  }

  async fullscreen(container) {
    const success=await toggleFullscreen(this.viewport,document);
    const status=container.querySelector('.fullscreen-status');
    if(status)status.textContent=success?'':'Fullscreen unavailable. You can keep playing in this window.';
  }

  action(name) {
    const before=this.state.tanks,mode=this.state.mode;
    this.levels.action(name);
    if(before!==this.state.tanks||mode!==this.state.mode){this.audio.sync(this.state);this.audio.actionCue(name);}
  }

  handleInput({ key, shift, action, point }) {
    if(this.surface.blocked)return;
    if(action==='fullscreen'){this.fullscreen(this.surface.stage);return;}
    if(action==='sound')return;
    if(action==='audio'){this.audioPanel.open();return;}
    const s=this.state,selection=s.selectedManometer,direction=s.transferDirection,quantity=s.transferQuantity;
    if (point) this.valve.select(hitManometer(this.state.manometers, point));
    if (action?.startsWith('gauge-')) this.valve.select(action.slice(6));
    if (action?.startsWith('q-')) this.valve.setQuantity(Number(action.slice(2)));
    if (action === 'reverse') this.valve.setDirection(this.state.transferDirection === 'forward' ? 'reverse' : 'forward');
    if ((action === 'execute' || key === 'Space') && s.mode==='PLAYING' && !this.valve.execute().ok)this.audio.cue('rejected');
    if (key === 'Tab') this.valve.navigate(shift ? -1 : 1);
    if (key === 'ArrowLeft') this.valve.setDirection('forward');
    if (key === 'ArrowRight') this.valve.setDirection('reverse');
    if (key === 'ArrowUp' || key === 'ArrowDown') this.valve.adjustQuantity(key === 'ArrowUp' ? 1 : -1);
    if (import.meta.env.DEV && key === 'F2') this.debug = !this.debug;
    if (key === 'Enter') this.action('play');
    if (key === 'Escape') this.action(this.state.mode === 'PAUSED' ? 'resume' : 'pause');
    if (key === 'KeyT') this.action('skip');
    if (key === 'KeyR') this.action('restart');
    if (action) this.action(action);
    if(selection!==s.selectedManometer&&s.selectedManometer)this.audio.cue('select');
    else if(direction!==s.transferDirection&&selection===s.selectedManometer)this.audio.cue('direction');
    else if(quantity!==s.transferQuantity&&s.selectedManometer)this.audio.cue('quantity');
    this.audio.sync(s);this.render();
  }

  update() { this.levels.update(this.valve);this.audio.sync(this.state); this.input.endStep(); }

  render() {
    const hover = this.valve.available ? hitManometer(this.state.manometers, this.input.mouse) : null;
    this.surface.canvas.style.cursor = hover ? 'pointer' : 'default';
    this.renderer.render(this.state, this.loop.frameMs / 1000, hover, this.debug);
    this.hud.render(this.state,this.loop,this.surface,this.input,this.debug,this.valve,this.levels);
  }

  destroy() { this.audio.destroy();this.audioPanel.dialog.remove();this.loop.stop(); this.input.destroy(); this.surface.destroy(); }
}
