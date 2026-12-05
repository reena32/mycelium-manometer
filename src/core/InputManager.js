const playKeys = ['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];

export class InputManager {
  constructor(surface, isPlaying, dispatch) {
    this.held = new Set();
    this.pressed = new Set();
    this.buttons = new Set();
    this.mouse = { x: -1, y: -1 };
    this.events = new AbortController();
    const listen = (target, name, handler) => target.addEventListener(name, handler, { signal: this.events.signal });
    listen(window, 'keydown', event => {
      if (event.target.closest?.('dialog') || event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.('input,select,textarea,[contenteditable=true]')) return;
      if(surface.blocked || (event.code==='Space' && event.target.closest?.('button'))) return;
      const playing = isPlaying();
      const gameplay = playing && playKeys.includes(event.code);
      const command = gameplay || (playing && event.code === 'KeyT') || ['Escape','KeyR'].includes(event.code) || (import.meta.env.DEV && event.code==='F2');
      const menuEnter = event.code === 'Enter' && !event.target.closest?.('button');
      if (command || menuEnter) event.preventDefault();
      if (event.repeat || this.held.has(event.code)) {
        if (['Enter','Space'].includes(event.code)) event.preventDefault();
        return;
      }
      this.held.add(event.code);
      this.pressed.add(event.code);
      if (command || menuEnter)
        dispatch({ key: event.code, shift: event.shiftKey });
    });
    listen(window, 'keyup', event => this.held.delete(event.code));
    const locate = event => { this.mouse = surface.logicalPoint(event.clientX, event.clientY); };
    listen(window, 'pointermove', event => { if(event.pointerType==='mouse')locate(event); });
    listen(surface.stage, 'pointerdown', event => { locate(event); this.buttons.add(event.button); });
    listen(window, 'pointerup', event => this.buttons.delete(event.button));
    listen(window, 'pointercancel', () => this.clear());
    // Activation is dispatched only on click, including the native click from a tap.
    listen(surface.stage, 'click', event => {
      if (surface.blocked || event.button !== 0) return;
      if (event.detail) locate(event);
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action) dispatch({ action });
      else if (event.target === surface.canvas) dispatch({ point: surface.logicalPoint(event.clientX,event.clientY) });
    });
    listen(window, 'blur', () => this.clear());
  }

  endStep() { this.pressed.clear(); }
  clear() { this.held.clear(); this.buttons.clear(); this.endStep(); }
  destroy() { this.events.abort(); this.clear(); }
}
