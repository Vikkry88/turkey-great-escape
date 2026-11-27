// main.js — Turkey's Great Escape: boot, game loop, chase camera, state
// machine, collisions, farmer-gap chase, scoring and end screens.
// A complete 3D turkey escape game: outrun the farmer from the farmyard,
// through the barn and the farmhouse kitchen, to the woods 1,500 m away.

import * as THREE from 'three';
import { GAME, STAGES, OBSTACLES, SCORES } from './config.js';
import { buildTurkeyMesh, animateTurkey } from './turkey.js';
import { buildFarmerMesh, FarmerAI, animateFarmer } from './farmer.js';
import { World } from './world.js';
import { Hud } from './hud.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { parseShot, applyShot } from './shots.js';

const BEST_KEY = 'turkey-great-escape-best';

class Game {
  constructor() {
    this.state = 'title'; // title | running | paused | caught | escaped
    this.frozen = false;
    this.distance = 0;
    this.speed = 0;
    this.score = 0;
    this.lives = GAME.startLives;
    this.bestDistance = this._loadBest();
    this.elapsedSec = 0;
    this.cornEaten = 0;
    this.nearMisses = 0;
    this.farmerGap = GAME.farmerStartGap;
    this.farmerState = 'PATROL';
    this.alertLevel = 0;
    this.stageIndex = 0;
    this.cameraShake = 0;
    this.time = 0;
    this.runPhase = 0;

    // Player physics.
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.grounded = true;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.hideTimer = 0;
    this.invulnerableTimer = 0;
    this.onPuddle = false;
    this.lastStage = 0;

    const canvas = document.getElementById('scene');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 500);
    this.camera.position.set(0, 5, 10);

    this.world = new World(this.scene);
    const turkey = buildTurkeyMesh();
    this.turkey = turkey;
    this.turkey.group.position.set(0, 0, 0);
    this.scene.add(this.turkey.group);
    const farmer = buildFarmerMesh();
    this.farmer = farmer;
    this.scene.add(this.farmer.group);
    this.farmerAI = new FarmerAI();

    this.hud = new Hud(document);
    this.audio = new AudioEngine();
    this.input = new Input(document);
    this.shot = parseShot();

    this.hud.showOverlay('title', this);
    this.hud.showHud(false);
    document.getElementById('startBtn').addEventListener('click', () => this.startRun());
    document.getElementById('restartBtn').addEventListener('click', () => this.startRun());
    window.addEventListener('resize', () => this._resize());
    window.__game = this;

    if (this.shot) {
      applyShot(this, this.shot);
    } else {
      this._resetRun();
    }
    this.renderer.setAnimationLoop(() => this._frame());
  }

  _loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch { return 0; }
  }

  _saveBest() {
    try { window.localStorage.setItem(BEST_KEY, String(Math.floor(this.bestDistance))); } catch { /* private mode */ }
  }

  _resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  _resetRun() {
    this.distance = 0;
    this.speed = 0;
    this.score = 0;
    this.lives = GAME.startLives;
    this.elapsedSec = 0;
    this.cornEaten = 0;
    this.nearMisses = 0;
    this.farmerGap = GAME.farmerStartGap;
    this.farmerState = 'PATROL';
    this.alertLevel = 0;
    this.stageIndex = 0;
    this.lastStage = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.grounded = true;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.hideTimer = 0;
    this.invulnerableTimer = 0;
    this.cameraShake = 0;
    this.farmerAI = new FarmerAI();
    this.world.reset();
    this.turkey.group.position.set(0, 0, 0);
  }

  startRun() {
    this.audio.ensure();
    this.audio.gobble();
    this._resetRun();
    this.state = 'running';
    this.hud.hideOverlay();
    this.hud.showHud(true);
    this.hud.toast('🦃 RUN! The farmer is coming!', 2200);
  }

  _endRun(kind) {
    this.state = kind;
    this.bestDistance = Math.max(this.bestDistance, this.distance);
    this._saveBest();
    if (kind === 'caught') this.audio.caught();
    else this.audio.escaped();
    this.hud.showOverlay(kind, this);
  }

  _frame() {
    const dt = Math.min(0.05, this.renderer.info.render.frame === 0 ? 0.016 : this._dt());
    this.time += dt;
    if (!this.frozen) this._update(dt);
    this._render(dt);
  }

  _dt() {
    const now = performance.now();
    const dt = this._lastNow ? (now - this._lastNow) / 1000 : 0.016;
    this._lastNow = now;
    return Math.min(0.05, Math.max(0.001, dt));
  }

  _update(dt) {
    const input = this.input.poll();
    if (input.pause && (this.state === 'running' || this.state === 'paused')) {
      if (this.state === 'running') {
        this.state = 'paused';
        this.hud.showOverlay('paused', this);
      } else {
        this.state = 'running';
        this.hud.hideOverlay();
      }
      return;
    }
    if (this.state === 'title' && (input.start || input.any)) {
      // Clicking anywhere on the title starts the run; the button does too.
      if (input.start) this.startRun();
      return;
    }
    if ((this.state === 'caught' || this.state === 'escaped') && (input.restart || input.start)) {
      this.startRun();
      return;
    }
    if (this.state !== 'running') return;
    this.audio.ensure();

    // Stage and speed: faster every stage, plus dash bursts.
    this.stageIndex = this.world.stageFor(this.distance);
    if (this.stageIndex !== this.lastStage) {
      this.lastStage = this.stageIndex;
      if (this.stageIndex > 0) {
        this.score += SCORES.stageBonus;
        this.hud.toast(`📍 ${STAGES[this.stageIndex].name} — +${SCORES.stageBonus} pts!`, 2200);
        this.audio.gobble();
      }
      if (this.stageIndex === 2) this.audio.startSizzle();
      else this.audio.stopSizzle();
    }
    const stage = STAGES[this.stageIndex];
    let targetSpeed = stage.speed;
    if (this.dashTimer > 0) {
      targetSpeed = GAME.dashSpeed;
      this.dashTimer -= dt;
    }
    if (this.onPuddle) targetSpeed *= 0.6;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 3);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);

    // Hiding: tucked behind a hay bale, the farmer loses the trail.
    if (this.hideTimer > 0) {
      this.hideTimer -= dt;
      this.farmerGap = Math.min(GAME.farmerStartGap + 6, this.farmerGap + (GAME.hideGapBonus / GAME.hideTime) * dt);
      this.distance += this.speed * dt * 0.15; // creeping, not sprinting
      this.runPhase += dt * 2;
      this._updateFarmer(dt);
      this._updateCamera(dt);
      return;
    }
    if (input.hide) {
      const hay = this.world.obstacles.find((o) =>
        o.type === 'hay' && Math.abs(o.z - (-this.distance - 4)) < 6 && Math.abs(o.x - this.playerX) < 3.5);
      if (hay) {
        this.hideTimer = GAME.hideTime;
        this.audio.gobble();
        this.hud.toast('🤫 HIDDEN! The farmer lost you…', 1600);
        return;
      }
    }
    if (input.dash && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.dashTimer = GAME.dashTime;
      this.dashCooldown = GAME.dashCooldown;
      this.audio.flap();
      this.farmerGap = Math.min(GAME.farmerStartGap + 4, this.farmerGap + 1.5);
    }

    // Steering: keys or mouse, clamped to the track.
    const steerSpeed = 13;
    this.playerX = Math.max(-GAME.laneHalfWidth, Math.min(GAME.laneHalfWidth, this.playerX + input.steer * steerSpeed * dt));

    // Jump physics with gravity.
    if (input.jump && this.grounded) {
      this.playerVy = GAME.jumpVelocity;
      this.grounded = false;
      this.audio.flap();
    }
    if (!this.grounded) {
      this.playerVy -= GAME.gravity * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.grounded = true;
        this.cameraShake = Math.max(this.cameraShake, 0.15); // landing thump
      }
    }

    this.distance += this.speed * dt;
    this.elapsedSec += dt;
    this.score += this.speed * dt * 1.5; // distance trickle
    this.runPhase += dt * this.speed * 0.9;

    // Pickups: corn feeds the score and buys a little distance from the farmer.
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      const dz = p.z - (-this.distance);
      if (Math.abs(dz) < 1.4 && Math.abs(p.x - this.playerX) < 1.1) {
        p.taken = true;
        p.mesh.userData.dead = true;
        this.scene.remove(p.mesh);
        const golden = p.kind === 'goldenCorn';
        this.score += golden ? SCORES.goldenCorn : SCORES.corn;
        this.cornEaten++;
        this.farmerGap = Math.min(GAME.farmerStartGap + 4, this.farmerGap + GAME.cornGapBonus);
        this.audio.pickup(golden);
        if (golden) this.hud.toast('🌟 GOLDEN CORN! +150', 1200);
      }
    }

    // Obstacles: jump the low ones, dodge the tall ones, slip the puddles.
    this.onPuddle = false;
    for (const o of this.world.obstacles) {
      const dz = o.z - (-this.distance);
      if (Math.abs(dz) > 1.6) continue;
      if (Math.abs(o.x - this.playerX) > 1.25) {
        // Slipped past with less than a metre to spare: near miss.
        if (!o.passed && Math.abs(o.x - this.playerX) < 2.2 && Math.abs(dz) < 1.6) {
          o.passed = true;
          this.score += SCORES.nearMiss;
          this.nearMisses++;
        }
        continue;
      }
      const def = OBSTACLES[o.type];
      if (o.type === 'puddle') {
        this.onPuddle = true;
        o.passed = true;
        continue;
      }
      if (def.jumpable && this.playerY > def.height - 0.25) {
        if (!o.passed) {
          o.passed = true;
          this.score += SCORES.nearMiss;
          this.nearMisses++;
        }
        continue;
      }
      if (this.invulnerableTimer > 0 || o.passed) continue;
      o.passed = true;
      this._hitObstacle(o);
    }
    this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);

    this._updateFarmer(dt);
    this.world.update(dt, this.distance, this.time);
    this._updateCamera(dt);
    this.hud.update(this);
    this.hud.tick(dt);

    // Escape or caught?
    if (this.distance >= GAME.escapeDistance) {
      this.score += SCORES.escapeBonus;
      this._endRun('escaped');
    } else if (this.farmerGap <= GAME.farmerCatchGap) {
      this._endRun('caught');
    }
  }

  _hitObstacle(o) {
    this.lives -= 1;
    this.farmerGap = Math.max(GAME.farmerCatchGap + 0.5, this.farmerGap - GAME.hitGapPenalty);
    this.invulnerableTimer = GAME.invulnerableTime;
    this.cameraShake = 1;
    this.audio.hit();
    if (o.type === 'oven') {
      this.hud.warn('🔥 OUCH! THE OVEN BURNED YOU!', 1800);
    } else if (o.type === 'knife') {
      this.hud.warn('🔪 THE KNIFE NICKED YOU!', 1800);
    } else {
      this.hud.warn('💥 SMACK! The farmer is closer!', 1600);
    }
    if (this.lives <= 0) this._endRun('caught');
  }

  _updateFarmer(dt) {
    const hiding = this.hideTimer > 0;
    const prevState = this.farmerAI.state;
    const farmerSpeed = this.farmerAI.update(dt, this.farmerGap, this.speed, hiding, this.distance);
    this.farmerState = this.farmerAI.state;
    this.alertLevel = this.farmerAI.alertLevel(this.farmerGap);
    if (this.farmerAI.state === 'CHASE' && prevState !== 'CHASE') {
      this.audio.spotted();
      this.hud.warn('⚠ SPOTTED! RUN! RUN! RUN!', 1800);
    }
    // Gap closes when the farmer outruns the turkey, opens when he lags.
    this.farmerGap -= (farmerSpeed - this.speed) * dt;
    this.farmerGap = Math.max(0.5, Math.min(40, this.farmerGap));
    const farmerZ = -this.distance + this.farmerGap;
    // The farmer chases one lane over, never dead-centre behind the turkey,
    // so he never blocks the camera when he closes in.
    this.farmer.group.position.set(
      this.playerX * 0.55 + 2.8 + Math.sin(this.time * 0.7) * 0.4,
      0,
      farmerZ,
    );
    animateFarmer(this.farmer, this.runPhase, farmerSpeed, this.farmerAI.state);
  }

  _updateCamera(dt) {
    const px = this.playerX;
    const pz = -this.distance;
    const dashing = this.dashTimer > 0;
    const targetFov = dashing ? 80 : 68 + Math.min(6, this.speed * 0.2);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
    this.camera.updateProjectionMatrix();
    // Chase camera: behind and above, leaning into the turkey's steering.
    const shake = this.cameraShake * this.cameraShake;
    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.8);
    const sx = (Math.random() - 0.5) * shake * 0.9;
    const sy = (Math.random() - 0.5) * shake * 0.7;
    this.camera.position.set(px * 0.55 + sx, 4.6 + this.playerY * 0.25 + sy, pz + 9.5);
    this.camera.lookAt(px * 0.7, 1.4 + this.playerY * 0.4, pz - 12);
  }

  _render(dt) {
    const pz = -this.distance;
    if (this.frozen) {
      // Staged screenshot frame: hold the chase camera on the action.
      this.turkey.group.position.set(this.playerX, this.playerY, pz);
      animateTurkey(this.turkey, this.time * 4 + this.runPhase, this.speed, 0, true, false);
      this.farmer.group.position.set(this.playerX * 0.55 + 2.8, 0, pz + this.farmerGap);
      animateFarmer(this.farmer, this.time * 4, this.speed || 3, this.farmerState);
      this.world.update(0, this.distance, this.time);
      // Pulled a little further back than the live chase camera so a close
      // farmer stays in frame at the turkey's shoulder, not out of shot.
      this.camera.position.set(this.playerX * 0.5, 5.4, pz + 11);
      this.camera.lookAt(this.playerX * 0.7, 1.3, pz - 12);
      this.hud.tick(dt);
    } else if (this.state === 'title') {
      // Title screen: the turkey idles in the farmyard, farmer ambling behind.
      this.turkey.group.position.set(this.playerX, this.playerY, pz);
      animateTurkey(this.turkey, this.time * 4, 0, 0, true, false);
      this.farmer.group.position.set(1.5, 0, pz + this.farmerGap);
      animateFarmer(this.farmer, this.time * 2, 2, 'PATROL');
      this.world.update(0, this.distance, this.time);
      this.camera.position.set(
        Math.sin(this.time * 0.12) * 3, 5.2, pz + 11,
      );
      this.camera.lookAt(0, 1.6, pz - 10);
    } else if (this.state === 'running' || this.state === 'paused') {
      this.turkey.group.position.set(this.playerX, this.playerY, pz);
      const hiding = this.hideTimer > 0;
      animateTurkey(this.turkey, this.runPhase, this.speed, this.playerVy, this.grounded, hiding);
      // Blink while invulnerable after a hit.
      this.turkey.group.visible = this.invulnerableTimer <= 0 || Math.floor(this.time * 12) % 2 === 0;
    } else {
      // Caught / escaped: freeze the turkey in place, camera holds the scene.
      this.turkey.group.position.set(this.playerX, this.playerY, pz);
      this.turkey.group.visible = true;
    }
    this.renderer.render(this.scene, this.camera);
  }
}

new Game();
