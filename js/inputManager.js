/**
 * inputManager.js
 * Maps mouse pointer coordinates cleanly to 640x360 internal Canvas space
 * and dispatches keyboard shortcuts.
 */
window.EF = window.EF || {};

window.EF.InputManager = class InputManager {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.mouseX = 320;
    this.mouseY = 180;
    this.isPointerDown = false;
    this.bindEvents();
  }

  toCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 320, y: 180 };
    const x = ((clientX - rect.left) / rect.width) * this.canvas.width;
    const y = ((clientY - rect.top) / rect.height) * this.canvas.height;
    return {
      x: Math.max(0, Math.min(this.canvas.width, x)),
      y: Math.max(0, Math.min(this.canvas.height, y))
    };
  }

  bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      const pos = this.toCanvasCoords(e.clientX, e.clientY);
      this.mouseX = pos.x;
      this.mouseY = pos.y;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      const pos = this.toCanvasCoords(e.clientX, e.clientY);
      this.mouseX = pos.x;
      this.mouseY = pos.y;
      if (e.button === 0) {
        this.isPointerDown = true;
        this.game.handleCanvasClick(pos.x, pos.y);
      } else if (e.button === 2) {
        this.game.handleCanvasRightClick(pos.x, pos.y);
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.isPointerDown = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Touch support for smaller viewports
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        const t = e.touches[0];
        const pos = this.toCanvasCoords(t.clientX, t.clientY);
        this.mouseX = pos.x;
        this.mouseY = pos.y;
        this.game.handleCanvasClick(pos.x, pos.y);
      }
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
      this.game.handleKeyDown(e);
    });
  }
};
