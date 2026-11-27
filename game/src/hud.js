// hud.js — the dense HUD and the menus: score, distance, hearts, stage,
// speed, farmer alert meter, progress bar to the woods, minimap, toasts,
// and the title / pause / caught / escaped overlays. All DOM, no canvas
// except the minimap strip, so every number is readable at a glance.

import { GAME, STAGES } from './config.js';

export class Hud {
  constructor(doc) {
    this.doc = doc;
    const $ = (id) => doc.getElementById(id);
    this.el = {
      hud: $('hud'),
      score: $('score'), distance: $('distance'), best: $('best'),
      hearts: $('hearts'), stageName: $('stageName'), stageHint: $('stageHint'),
      speed: $('speed'), alertFill: $('alertFill'), alertLabel: $('alertLabel'),
      progressFill: $('progressFill'), progressLabel: $('progressLabel'),
      toast: $('toast'), warn: $('warnText'),
      overlay: $('overlay'), overlayTitle: $('overlayTitle'),
      overlayBody: $('overlayBody'), overlayHint: $('overlayHint'),
      startBtn: $('startBtn'), restartBtn: $('restartBtn'),
      minimap: $('minimap'),
    };
    this.mapCtx = this.el.minimap.getContext('2d');
    this._toastTimer = 0;
    this._warnTimer = 0;
  }

  showHud(show) {
    this.el.hud.classList.toggle('hidden', !show);
  }

  // One call per frame while running: every number, bar and meter.
  update(game) {
    const e = this.el;
    e.score.textContent = String(Math.floor(game.score)).padStart(5, '0');
    e.distance.textContent = `${Math.floor(game.distance)} m`;
    e.best.textContent = `${Math.floor(game.bestDistance)} m`;
    e.hearts.textContent = '♥'.repeat(Math.max(0, game.lives)) + '♡'.repeat(Math.max(0, 3 - game.lives));
    e.stageName.textContent = STAGES[game.stageIndex].name;
    e.stageHint.textContent = STAGES[game.stageIndex].hint;
    e.speed.textContent = `${Math.round(game.speed * 3.6)} km/h`;
    const alert = Math.round(game.alertLevel * 100);
    e.alertFill.style.width = `${alert}%`;
    e.alertFill.className = 'alert-fill' + (game.alertLevel > 0.75 ? ' danger' : game.alertLevel > 0.45 ? ' warn' : '');
    e.alertLabel.textContent = game.farmerState === 'CHASE'
      ? '⚠ FARMER CHASING!'
      : game.farmerState === 'CORNER'
        ? '‼ HE IS RIGHT BEHIND YOU!'
        : game.farmerState === 'SEARCH'
          ? '👀 FARMER SEARCHING…'
          : 'FARMER PATROLLING';
    const progress = Math.min(1, game.distance / GAME.escapeDistance);
    e.progressFill.style.width = `${(progress * 100).toFixed(1)}%`;
    e.progressLabel.textContent = `ESCAPE: ${Math.floor(game.distance)} / ${GAME.escapeDistance} m — ${Math.max(0, Math.ceil(GAME.escapeDistance - game.distance))} m TO THE WOODS`;
    this._drawMinimap(game);
  }

  _drawMinimap(game) {
    const ctx = this.mapCtx;
    const w = 220, h = 64;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(20,12,6,0.85)';
    ctx.fillRect(0, 0, w, h);
    // Stage bands: farmyard, barn, kitchen, woods.
    const bands = ['#b5772e', '#8a5a28', '#6e4a2f', '#4d6b2f'];
    for (let i = 0; i < 4; i++) {
      const x0 = (STAGES[i].from / GAME.escapeDistance) * w;
      const x1 = (Math.min(STAGES[i].to, GAME.escapeDistance) / GAME.escapeDistance) * w;
      ctx.fillStyle = bands[i];
      ctx.fillRect(x0, 6, x1 - x0, h - 12);
    }
    // Corn dots the turkey has passed, farmer behind, turkey ahead.
    const px = (game.distance / GAME.escapeDistance) * w;
    const fx = Math.max(0, ((game.distance - game.farmerGap) / GAME.escapeDistance) * w);
    ctx.fillStyle = '#3b6ea5';
    ctx.beginPath(); ctx.arc(fx, h / 2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd21f';
    ctx.beginPath(); ctx.arc(px, h / 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, h / 2, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('🌲 WOODS', w - 62, 14);
    ctx.fillText('🏠 FARM', 4, 14);
  }

  toast(text, ms = 1800) {
    this.el.toast.textContent = text;
    this.el.toast.classList.remove('hidden');
    this._toastTimer = ms;
  }

  warn(text, ms = 1400) {
    this.el.warn.textContent = text;
    this.el.warn.classList.remove('hidden');
    this._warnTimer = ms;
  }

  tick(dt) {
    if (this._toastTimer > 0) {
      this._toastTimer -= dt * 1000;
      if (this._toastTimer <= 0) this.el.toast.classList.add('hidden');
    }
    if (this._warnTimer > 0) {
      this._warnTimer -= dt * 1000;
      if (this._warnTimer <= 0) this.el.warn.classList.add('hidden');
    }
  }

  hideOverlay() {
    this.el.overlay.classList.add('hidden');
  }

  // Full-screen menus. kind: title | paused | caught | escaped.
  showOverlay(kind, game) {
    const e = this.el;
    e.overlay.classList.remove('hidden');
    e.startBtn.classList.add('hidden');
    e.restartBtn.classList.add('hidden');
    if (kind === 'title') {
      e.overlayTitle.textContent = "🦃 TURKEY'S GREAT ESCAPE";
      e.overlayBody.innerHTML =
        'Thanksgiving is coming — and <b>YOU</b> are the main course.<br>' +
        'Outrun the farmer, dodge the oven and the carving knife,<br>' +
        'eat the corn, hide in the hay, and reach the woods <b>1,500 m</b> away.<br><br>' +
        '🏆 Best escape so far: <b>' + Math.floor(game.bestDistance) + ' m</b> &nbsp;·&nbsp; ' +
        'Score: <b>' + Math.floor(game.score) + '</b>';
      e.overlayHint.textContent =
        '◀ ▶ / A D steer · SPACE jump · SHIFT dash · H hide in hay · P pause · Mouse steers too';
      e.startBtn.textContent = '▶ RUN FOR YOUR LIFE';
      e.startBtn.classList.remove('hidden');
    } else if (kind === 'paused') {
      e.overlayTitle.textContent = '⏸ PAUSED';
      e.overlayBody.innerHTML = 'The farmer waits for no turkey.<br>Distance: <b>' +
        Math.floor(game.distance) + ' m</b> · Score: <b>' + Math.floor(game.score) + '</b>';
      e.overlayHint.textContent = 'Press P or ENTER to keep running';
      e.startBtn.textContent = '▶ KEEP RUNNING';
      e.startBtn.classList.remove('hidden');
    } else if (kind === 'caught') {
      e.overlayTitle.textContent = '😱 CAUGHT!';
      e.overlayBody.innerHTML = 'The farmer got you at <b>' + Math.floor(game.distance) +
        ' m</b> — ' + Math.floor(GAME.escapeDistance - game.distance) +
        ' m short of the woods.<br><br>Score: <b>' + Math.floor(game.score) +
        '</b> · Best: <b>' + Math.floor(game.bestDistance) + ' m</b><br>' +
        '<span class="sub">Dinner is served… unless you run again.</span>';
      e.overlayHint.textContent = 'Press R or click RESTART to run again';
      e.restartBtn.textContent = '↻ RUN AGAIN';
      e.restartBtn.classList.remove('hidden');
    } else if (kind === 'escaped') {
      e.overlayTitle.textContent = '🎉 ESCAPED!';
      e.overlayBody.innerHTML = 'You made it to the woods — <b>' + Math.floor(game.distance) +
        ' m</b> in ' + game.elapsedSec.toFixed(1) + ' s!<br><br>Score: <b>' +
        Math.floor(game.score) + '</b> · Corn eaten: <b>' + game.cornEaten +
        '</b> · Near misses: <b>' + game.nearMisses + '</b><br>' +
        '<span class="sub">No turkey was served this Thanksgiving. 🦃</span>';
      e.overlayHint.textContent = 'Press R or click RESTART for a faster run';
      e.restartBtn.textContent = '↻ RUN AGAIN — FASTER';
      e.restartBtn.classList.remove('hidden');
    }
  }
}
