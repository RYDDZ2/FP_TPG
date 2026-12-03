/**
 * gameLoop.js
 * Single unified requestAnimationFrame loop separating update(dt) and render().
 */
window.EF = window.EF || {};

window.EF.GameLoop = class GameLoop {
  constructor(updateFn, renderFn) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.running = false;
    this.lastTime = 0;
    this.rafId = null;
    this.speedMultiplier = 1;
    this.tick = this.tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setSpeed(mult) {
    this.speedMultiplier = mult;
  }

  tick(now) {
    if (!this.running) return;
    const rawDt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.updateFn(rawDt * this.speedMultiplier, rawDt);
    this.renderFn();

    this.rafId = requestAnimationFrame(this.tick);
  }
};
