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
    this.surface=new CanvasManager(stage);
    
    this.state=new GameState();
    this.levels=new LevelManager(this.state);
    this.valve=new TransferSystem(this.state);
    this.input=new InputManager(this.surface,()=>this.state.mode==='PLAYING',event=>this.handleInput(event));
    this.renderer=new Renderer(this.surface);
    this.hud=new HUD(stage);
    this.audio=new AudioManager();this.audioPanel=new AudioPanel(stage,this.audio);
    const opts={capture:true,signal:this.input.events.signal};
    const unlock=e=>{if(e.isTrusted&&!e.repeat)this.audio.unlock()};
    window.addEventListener('pointerdown',unlock,opts);window.addEventListener('click',unlock,opts);window.addEventListener('keydown',unlock,opts);
    document.addEventListener('visibilitychange',()=>this.audio.visibility(document.hidden),opts);
    this.debug=false;
    this.loop=new GameLoop(dt=>this.update(dt),()=>this.render());
  }

  action(name) {
    const before=this.state.tanks,mode=this.state.mode;
    this.levels.action(name);
    if(before!==this.state.tanks||mode!==this.state.mode){this.audio.sync(this.state);this.audio.actionCue(name);}
  }

  handleInput({ key, shift, action, point }) {
    if(action==='audio'){this.audioPanel.open();return;}
    const s=this.state,selection=s.selectedManometer,direction=s.transferDirection,quantity=s.transferQuantity;
    if (point) this.valve.select(hitManometer(this.state.manometers, point));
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
