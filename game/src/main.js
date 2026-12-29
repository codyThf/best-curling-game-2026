import { CurlingGame } from './game.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const hudRoot = document.getElementById('hud-root');
  if (!canvas || !hudRoot) return;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed')) || 7;

  const game = new CurlingGame(canvas, hudRoot, { shot, seed });
  window.__curlingGame = game;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
