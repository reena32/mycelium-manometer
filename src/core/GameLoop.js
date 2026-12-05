import { STEP } from '../config/constants.js';

export class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.frame = this.frame.bind(this);
    this.running = false;
    this.fps = 0;
    this.frameMs = 0;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.previous = null;
    this.accumulator = 0;
    this.request = requestAnimationFrame(this.frame);
  }

  setBlocked(blocked) {
    if (this.blocked === blocked) return;
    this.blocked = blocked;
    this.previous = null;
    this.accumulator = 0;
    this.frameMs = 0;
  }

  frame(now) {
    if (!this.running) return;
    if (this.blocked) {
      this.request = requestAnimationFrame(this.frame);
      return;
    }
    this.frameMs = this.previous === null ? 0 : now - this.previous;
    this.previous = now;
    if (this.frameMs > 0) this.fps = 1000 / this.frameMs;
    this.accumulator += Math.min(0.25, this.frameMs / 1000);
    let steps = 0;
    while (this.accumulator >= STEP && steps < 5) {
      this.update(STEP);
      this.accumulator -= STEP;
      steps++;
    }
    if (steps === 5) this.accumulator %= STEP;
    this.render();
    if (this.running) this.request = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.request);
  }
}
