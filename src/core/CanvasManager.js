import { WIDTH, HEIGHT } from '../config/constants.js';

export class CanvasManager {
  constructor(stage) {
    this.stage = stage;
    this.canvas = stage.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const scale = Math.min(innerWidth / WIDTH, innerHeight / HEIGHT);
    this.stage.style.width = WIDTH * scale + 'px';
    this.stage.style.height = HEIGHT * scale + 'px';
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.max(1, Math.round(WIDTH * scale * this.dpr));
    this.canvas.height = Math.max(1, Math.round(HEIGHT * scale * this.dpr));
    this.ctx.setTransform(this.canvas.width / WIDTH, 0, 0, this.canvas.height / HEIGHT, 0, 0);
    this.version = (this.version || 0) + 1;
  }

  logicalPoint(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: (clientX - rect.left) * WIDTH / rect.width,
      y: (clientY - rect.top) * HEIGHT / rect.height };
  }

  destroy() { window.removeEventListener('resize', this.resize); }
}
