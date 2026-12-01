/**
 * main.js
 * Application bootstrap for Elemental Frontier.
 */
window.addEventListener('DOMContentLoaded', () => {
  const game = new window.EF.Game();
  window.EF.instance = game;
  game.init();
});
