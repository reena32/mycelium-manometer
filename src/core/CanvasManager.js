import { WIDTH, HEIGHT } from '../config/constants.js';

export function measureViewport(width, height, coarse = false) {
  const scale = Math.max(0, Math.min(width / WIDTH, height / HEIGHT));
  return {
    compact: width <= 1050 || height <= 610 || (coarse && width <= 1400),
    blocked: coarse && width < height && width <= 1100,
    width: WIDTH * scale,
    height: HEIGHT * scale
  };
}

export function backingSize(width, height, dpr) {
  const density = Math.min(2, Math.max(1, dpr || 1));
  return [Math.max(1, Math.round(width * density)), Math.max(1, Math.round(height * density))];
}

export function logicalPoint(rect, x, y) {
  if (!rect.width || !rect.height) return { x: -1, y: -1 };
  return { x: (x - rect.left) * WIDTH / rect.width, y: (y - rect.top) * HEIGHT / rect.height };
}

export class CanvasManager {
  constructor(stage, orientation) {
    this.stage = stage;
    this.host = stage.parentElement;
    this.field = stage.querySelector('#field');
    this.canvas = this.field.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.events = new AbortController();
    this.coarse = matchMedia('(pointer: coarse)');
    this.orientation = orientation;
    this.resize = this.resize.bind(this);
    const options = { signal: this.events.signal };
    const viewport = window.visualViewport;
    window.addEventListener('resize', this.resize, options);
    window.addEventListener('orientationchange', this.resize, options);
    document.addEventListener('fullscreenchange', this.resize, options);
    document.addEventListener('webkitfullscreenchange', this.resize, options);
    viewport?.addEventListener('resize', this.resize, options);
    this.coarse.addEventListener?.('change', this.resize, options);
    if (globalThis.ResizeObserver) {
      this.observer = new ResizeObserver(this.resize);
      this.observer.observe(this.host);
      this.observer.observe(this.field);
    }
    this.resize();
  }

  resize() {
    const view = measureViewport(this.host.clientWidth, this.host.clientHeight, this.coarse.matches);
    this.stage.classList.toggle('compact', view.compact);
    this.stage.style.setProperty('--stage-width', view.width + 'px');
    this.stage.style.setProperty('--stage-height', view.height + 'px');
    if (this.blocked !== view.blocked) {
      this.blocked = view.blocked;
      this.stage.inert = view.blocked;
      this.stage.toggleAttribute('data-blocked', view.blocked);
      this.orientation(view.blocked);
    }
    if (!this.field.clientWidth || !this.field.clientHeight) return;
    const fit = measureViewport(this.field.clientWidth, this.field.clientHeight);
    this.canvas.style.width = fit.width + 'px';
    this.canvas.style.height = fit.height + 'px';
    this.dpr = window.devicePixelRatio || 1;
    const [width, height] = backingSize(fit.width, fit.height, this.dpr);
    if (width === this.canvas.width && height === this.canvas.height && this.version) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
    this.version = (this.version || 0) + 1;
  }

  logicalPoint(clientX, clientY) {
    return logicalPoint(this.canvas.getBoundingClientRect(), clientX, clientY);
  }

  destroy() {
    this.events.abort();
    this.observer?.disconnect();
  }
}
