/**
 * inputManager.js
 * Maps mouse pointer coordinates cleanly to internal 1280x720 Canvas space
 * and dispatches keyboard shortcuts.
 */
window.EF = window.EF || {};

window.EF.InputManager = class InputManager {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.mouseX = 640;
    this.mouseY = 360;
    this.isPointerDown = false;
    this.bindEvents();
  }

  toCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const worldW = window.EF.CONFIG.WORLD_WIDTH || 640;
    const worldH = window.EF.CONFIG.WORLD_HEIGHT || 360;
    if (rect.width === 0 || rect.height === 0) return { x: worldW / 2, y: worldH / 2 };
    const x = ((clientX - rect.left) / rect.width) * worldW;
    const y = ((clientY - rect.top) / rect.height) * worldH;
    return {
      x: Math.max(0, Math.min(worldW, x)),
      y: Math.max(0, Math.min(worldH, y))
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

    window.addEventListener('blur', () => {
      this.isPointerDown = false;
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
