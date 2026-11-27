// shots.js — deterministic screenshot staging for the maker.
// ?shot=title   — title screen over the farmyard at golden hour
// ?shot=play    — mid-chase: farmer right behind, corn trail, full HUD (cover)
// ?shot=kitchen — the kitchen stage: oven glow + sliding knife near-miss
// ?shot=end     — the CAUGHT end screen after a long run
// Each stage settles, then sets window.__shotReady so the capture script
// knows the frame is stable. The game itself is unchanged by staging.

import { GAME } from './config.js';

export const SHOTS = {
  title: { state: 'title', distance: 0, gap: 22, lives: 3, score: 0, speed: 0 },
  play: { state: 'running', distance: 312, gap: 6.5, lives: 3, score: 1240, speed: 11.5, cornEaten: 18, nearMisses: 4 },
  kitchen: { state: 'running', distance: 1180, gap: 8, lives: 2, score: 4860, speed: 15, cornEaten: 61, nearMisses: 11 },
  end: { state: 'caught', distance: 1214, gap: 2, lives: 0, score: 5120, speed: 0, cornEaten: 64, nearMisses: 12 },
};

export function parseShot() {
  const q = new URLSearchParams(window.location.search);
  const name = q.get('shot');
  if (!name || !SHOTS[name]) return null;
  return { name, ...SHOTS[name] };
}

// Place the game at the staged state. The loop is frozen so the staged
// frame cannot run on and spoil the screenshot.
export function applyShot(game, shot) {
  game.distance = shot.distance;
  game.farmerGap = shot.gap;
  game.lives = shot.lives;
  game.score = shot.score;
  game.speed = shot.speed;
  game.cornEaten = shot.cornEaten ?? 0;
  game.nearMisses = shot.nearMisses ?? 0;
  game.elapsedSec = shot.distance / Math.max(1, shot.speed || 10);
  game.bestDistance = Math.max(game.bestDistance, 1214);
  game.state = shot.state;
  game.frozen = true;
  // Stage follows the distance so the HUD names the right stage and hint.
  game.stageIndex = game.world.stageFor(shot.distance);
  game.world.stageIndex = game.stageIndex;
  // Farmer right behind for the chase shots, far for the title.
  game.farmerAI.state = shot.state === 'caught' ? 'CORNER'
    : shot.gap <= GAME.farmerChaseGap ? 'CHASE' : 'PATROL';
  game.alertLevel = game.farmerAI.alertLevel(shot.gap);
  game.farmerState = game.farmerAI.state;
  if (shot.state === 'title') {
    game.hud.showOverlay('title', game);
    game.hud.showHud(false);
  } else if (shot.state === 'caught') {
    game.hud.showOverlay('caught', game);
    game.hud.showHud(true);
    game.hud.update(game);
  } else {
    game.hud.hideOverlay();
    game.hud.showHud(true);
    game.hud.update(game);
    if (shot.name === 'play') game.hud.warn('⚠ FARMER CHASING — DASH! (SHIFT)', 999999);
    if (shot.name === 'kitchen') game.hud.warn('🔥 OVEN! HOT — KNIFE LOOSE!', 999999);
  }
  // Let the renderer draw a few settled frames, then signal the capturer.
  setTimeout(() => { window.__shotReady = true; }, 1500);
}
