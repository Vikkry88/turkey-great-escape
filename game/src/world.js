// world.js — the farm itself: ground, fences, pumpkins, hay bales, the barn,
// the farmhouse kitchen with its ovens and sliding carving knives, the woods
// gate, plus obstacle and corn spawning that grows denser every stage.
// Everything is built from Three.js primitives; nothing is loaded.

import * as THREE from 'three';
import { GAME, STAGES, OBSTACLES, PALETTE, mulberry32 } from './config.js';

function mat(color, rough = 0.9) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
}
function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  return m;
}
function cyl(rt, rb, h, color, x = 0, y = 0, z = 0, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
  m.position.set(x, y, z);
  return m;
}

function buildFence() {
  const g = new THREE.Group();
  for (const dx of [-1.2, 0, 1.2]) {
    const post = box(0.18, 1.1, 0.18, PALETTE.fence, dx, 0.55, 0);
    g.add(post);
  }
  for (const dy of [0.5, 0.95]) g.add(box(2.6, 0.12, 0.08, PALETTE.fence, 0, dy, 0));
  return g;
}

function buildPumpkin() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 10), mat(PALETTE.pumpkin, 0.6));
  body.scale.set(1, 0.85, 1);
  body.position.y = 0.55;
  g.add(body);
  const stem = cyl(0.07, 0.1, 0.35, 0x4d6b2f, 0, 1.2, 0, 8);
  g.add(stem);
  return g;
}

function buildHayBale() {
  const g = new THREE.Group();
  const bale = cyl(0.95, 0.95, 1.5, PALETTE.hay, 0, 0.95, 0, 14);
  bale.rotation.x = Math.PI / 2;
  bale.rotation.z = 0.4;
  g.add(bale);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.05, 8, 20), mat(0x8a6a2a));
  band.position.set(0, 0.95, 0);
  band.rotation.y = Math.PI / 2;
  g.add(band);
  return g;
}

function buildCrate() {
  const g = new THREE.Group();
  g.add(box(1.3, 1.3, 1.3, 0x9a6a35, 0, 0.65, 0));
  g.add(box(1.34, 0.1, 1.34, 0x7a5230, 0, 1.0, 0));
  return g;
}

function buildOven() {
  const g = new THREE.Group();
  const body = box(2.4, 2.2, 1.4, PALETTE.oven, 0, 1.1, 0);
  g.add(body);
  const door = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.1),
    new THREE.MeshStandardMaterial({
      color: PALETTE.ovenGlow, emissive: PALETTE.ovenGlow, emissiveIntensity: 1.6,
    }),
  );
  // The glowing door faces +Z: toward the turkey running at it.
  door.position.set(0, 1.0, 0.71);
  g.add(door);
  const glow = new THREE.PointLight(0xff5a00, 18, 12, 1.8);
  glow.position.set(0, 1.2, 1.6);
  g.add(glow);
  const pipe = cyl(0.22, 0.22, 1.2, 0x2a2a2f, 0.7, 2.8, 0, 10);
  g.add(pipe);
  return g;
}

function buildKnife() {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.5),
    new THREE.MeshStandardMaterial({ color: PALETTE.knife, roughness: 0.25, metalness: 0.8 }));
  blade.position.y = 0.35;
  g.add(blade);
  const handle = box(0.7, 0.12, 0.18, 0x3a2418, -1.25, 0.35, 0);
  g.add(handle);
  const glint = new THREE.PointLight(0xffffff, 4, 5, 2);
  glint.position.set(0, 0.8, 0);
  g.add(glint);
  return g;
}

function buildCorn(golden = false) {
  const g = new THREE.Group();
  const cob = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 0.6, 4, 10),
    new THREE.MeshStandardMaterial({
      color: golden ? 0xffe14d : PALETTE.corn, roughness: 0.4,
      emissive: golden ? 0xaa8800 : 0x000000, emissiveIntensity: golden ? 0.7 : 0,
    }),
  );
  cob.rotation.z = Math.PI / 2;
  cob.position.y = 0.9;
  g.add(cob);
  for (const s of [-1, 1]) {
    const husk = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), mat(PALETTE.cornHusk, 0.8));
    husk.rotation.z = s * 0.9;
    husk.position.set(s * 0.35, 0.75, 0);
    g.add(husk);
  }
  return g;
}

function buildTree(rng) {
  const g = new THREE.Group();
  const trunk = cyl(0.25, 0.35, 2.2, 0x6b4423, 0, 1.1, 0, 8);
  g.add(trunk);
  const leafColor = [PALETTE.leafOrange, PALETTE.leafGold, PALETTE.leafRed][Math.floor(rng() * 3)];
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rng(), 12, 10), mat(leafColor, 0.95));
  crown.position.y = 3.1;
  g.add(crown);
  return g;
}

function buildBarn() {
  const g = new THREE.Group();
  const walls = box(14, 8, 10, PALETTE.barnRed, 0, 4, 0);
  g.add(walls);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(7.1, 7.1, 10.2, 3, 1), mat(0x6b2a1e, 0.9));
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.scale.set(1, 1, 0.62);
  roof.position.y = 8;
  g.add(roof);
  const door = box(5, 6, 0.3, 0x5a1e14, 0, 3, -5.05);
  g.add(door);
  g.add(box(5.4, 0.4, 0.35, 0xd9d9d9, 0, 6.2, -5.05));
  return g;
}

function buildFarmhouse() {
  const g = new THREE.Group();
  g.add(box(16, 7, 10, 0xe8dcc0, 0, 3.5, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(11.5, 4.5, 4), mat(0x7a3b22, 0.9));
  roof.position.y = 9.2;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  for (const wx of [-4, 0, 4]) {
    g.add(box(2, 2.4, 0.2, 0xffd98a, wx, 3.5, -5.05));
  }
  const chimney = box(1.2, 3, 1.2, 0x8a4a3a, 4.5, 10.5, 0);
  g.add(chimney);
  return g;
}

function buildWoodsGate() {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const post = cyl(0.4, 0.5, 6, 0x5a3a1e, side * 7, 3, 0, 10);
    g.add(post);
  }
  const beam = box(15.5, 0.9, 0.9, 0x5a3a1e, 0, 6, 0);
  g.add(beam);
  const sign = box(6, 1.6, 0.3, 0x8a6a35, 0, 4.8, 0);
  g.add(sign);
  return g;
}

// Falling autumn leaves, one instanced mesh drifting around the camera.
function buildLeaves(scene, rng) {
  const count = 90;
  const geo = new THREE.PlaneGeometry(0.35, 0.5);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
  const inst = new THREE.InstancedMesh(geo, m, count);
  const colors = [PALETTE.leafOrange, PALETTE.leafGold, PALETTE.leafRed];
  const dummy = new THREE.Object3D();
  const data = [];
  for (let i = 0; i < count; i++) {
    data.push({
      x: (rng() - 0.5) * 50,
      y: 1 + rng() * 12,
      z: -rng() * 120,
      fall: 0.8 + rng() * 1.4,
      sway: 1 + rng() * 2,
      phase: rng() * Math.PI * 2,
    });
    dummy.position.set(data[i].x, data[i].y, data[i].z);
    dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, new THREE.Color(colors[i % 3]));
  }
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(inst);
  return { inst, data, dummy };
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.rng = mulberry32(GAME.seed);
    this.obstacles = []; // { type, x, z, mesh, passed, phase }
    this.pickups = []; // { kind, x, z, mesh, taken }
    this.decor = []; // scenery chunks, recycled
    this.nextSpawnAt = 26;
    this.nextDecorAt = 0;
    this.stageIndex = 0;
    this.barnPlaced = false;
    this.housePlaced = false;
    this.gatePlaced = false;

    // Sky dome + golden-hour sun.
    scene.background = new THREE.Color(STAGES[0].sky);
    scene.fog = new THREE.Fog(STAGES[0].sky, 40, 190);
    const hemi = new THREE.HemisphereLight(0xffe0b3, 0x6b4a2a, 1.1);
    scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xffc46b, 2.2);
    this.sun.position.set(30, 40, 20);
    scene.add(this.sun);
    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    this.sun.target = this.sunTarget;

    // Ground: one big slab that follows the turkey, recoloured per stage.
    this.groundMat = new THREE.MeshStandardMaterial({ color: STAGES[0].ground, roughness: 1 });
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 420), this.groundMat);
    this.ground.rotation.x = -Math.PI / 2;
    scene.add(this.ground);
    // The dirt track the turkey runs down.
    this.trackMat = new THREE.MeshStandardMaterial({ color: 0xc98a4a, roughness: 1 });
    this.track = new THREE.Mesh(new THREE.PlaneGeometry(17, 420), this.trackMat);
    this.track.rotation.x = -Math.PI / 2;
    this.track.position.y = 0.02;
    scene.add(this.track);
    // Kitchen checkerboard strip, faded in during stage 3.
    this.tileMat = new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.7 });
    this.tiles = new THREE.Mesh(new THREE.PlaneGeometry(17, 420), this.tileMat);
    this.tiles.rotation.x = -Math.PI / 2;
    this.tiles.position.y = 0.03;
    this.tiles.visible = false;
    scene.add(this.tiles);

    this.leaves = buildLeaves(scene, this.rng);
    this._spawnDecorChunk(0);

    // Low golden-hour sun and a few drifting clouds so the sky is never flat.
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(9, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }),
    );
    scene.add(this.sunDisc);
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      const cloud = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(3 + this.rng() * 3, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0xfff2d8, roughness: 1 }),
        );
        puff.scale.y = 0.45;
        puff.position.set(j * 4 - 4, this.rng(), this.rng() * 2);
        cloud.add(puff);
      }
      cloud.position.set((this.rng() - 0.5) * 120, 26 + this.rng() * 14, -this.rng() * 160);
      scene.add(cloud);
      this.clouds.push(cloud);
    }
  }

  stageFor(distance) {
    for (let i = STAGES.length - 1; i >= 0; i--) {
      if (distance >= STAGES[i].from) return i;
    }
    return 0;
  }

  reset() {
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const d of this.decor) this.scene.remove(d.mesh);
    this.obstacles = [];
    this.pickups = [];
    this.decor = [];
    this.nextSpawnAt = 26;
    this.nextDecorAt = 0;
    this.stageIndex = 0;
    this.barnPlaced = false;
    this.housePlaced = false;
    this.gatePlaced = false;
    this.rng = mulberry32(GAME.seed);
    this._spawnDecorChunk(0);
  }

  _spawnDecorChunk(dist) {
    // One chunk every 15 m: fences along the track, trees and pumpkins off it.
    const z = -dist - 60;
    const chunk = new THREE.Group();
    const rng = this.rng;
    for (const side of [-1, 1]) {
      const fence = buildFence();
      fence.position.set(side * 8.8, 0, -dist - 7.5);
      chunk.add(fence);
      const fence2 = buildFence();
      fence2.position.set(side * 8.8, 0, -dist - 22.5);
      chunk.add(fence2);
    }
    const nTrees = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < nTrees; i++) {
      const tree = buildTree(rng);
      const side = rng() > 0.5 ? 1 : -1;
      tree.position.set(side * (14 + rng() * 22), 0, -dist - rng() * 15);
      chunk.add(tree);
    }
    if (rng() > 0.5) {
      const pumpkin = buildPumpkin();
      pumpkin.position.set((rng() > 0.5 ? 1 : -1) * (10 + rng() * 8), 0, -dist - rng() * 15);
      chunk.add(pumpkin);
    }
    if (rng() > 0.6) {
      const hay = buildHayBale();
      hay.position.set((rng() > 0.5 ? 1 : -1) * (11 + rng() * 10), 0, -dist - rng() * 15);
      chunk.add(hay);
    }
    // Landmark buildings at fixed distances.
    if (!this.barnPlaced && dist >= 430) {
      const barn = buildBarn();
      barn.position.set(-26, 0, -dist - 40);
      barn.rotation.y = 0.5;
      chunk.add(barn);
      this.barnPlaced = true;
    }
    if (!this.housePlaced && dist >= 880) {
      const house = buildFarmhouse();
      house.position.set(28, 0, -dist - 40);
      house.rotation.y = -0.4;
      chunk.add(house);
      this.housePlaced = true;
    }
    if (!this.gatePlaced && dist >= GAME.escapeDistance - 30) {
      const gate = buildWoodsGate();
      gate.position.set(0, 0, -GAME.escapeDistance - 6);
      chunk.add(gate);
      this.gatePlaced = true;
    }
    this.scene.add(chunk);
    this.decor.push({ mesh: chunk, z: -dist });
  }

  _spawnPattern(dist, stage) {
    const rng = this.rng;
    const z = -dist;
    const lanes = [-4.5, -1.5, 1.5, 4.5];
    const pickLane = () => lanes[Math.floor(rng() * lanes.length)];
    // A corn trail most patterns, so the run always has something to grab.
    if (rng() > 0.25) {
      const lane = pickLane();
      const n = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) {
        const golden = rng() > 0.93;
        const mesh = buildCorn(golden);
        mesh.position.set(lane, 0, z - i * 2.2);
        this.scene.add(mesh);
        this.pickups.push({ kind: golden ? 'goldenCorn' : 'corn', x: lane, z: z - i * 2.2, mesh, taken: false });
      }
    }
    // Obstacles: pick a pattern by stage. Always leave one lane open.
    const openLane = pickLane();
    const types = stage === 0
      ? ['fence', 'pumpkin', 'crate', 'puddle']
      : stage === 1
        ? ['hay', 'fence', 'crate', 'pumpkin']
        : stage === 2
          ? ['oven', 'knife', 'crate', 'oven']
          : ['fence', 'pumpkin', 'crate'];
    const count = stage === 2 ? 3 : 1 + Math.floor(rng() * 2);
    const used = new Set([openLane]);
    for (let i = 0; i < count; i++) {
      let lane = pickLane();
      let guard = 0;
      while (used.has(lane) && guard++ < 8) lane = pickLane();
      if (used.has(lane)) continue;
      used.add(lane);
      const type = types[Math.floor(rng() * types.length)];
      let mesh;
      if (type === 'fence') mesh = buildFence();
      else if (type === 'pumpkin') mesh = buildPumpkin();
      else if (type === 'hay') mesh = buildHayBale();
      else if (type === 'crate') mesh = buildCrate();
      else if (type === 'oven') mesh = buildOven();
      else if (type === 'knife') mesh = buildKnife();
      else mesh = box(2, 0.15, 2, 0x5a4a2a, 0, 0.07, 0); // puddle
      mesh.position.set(lane, 0, z);
      // Ovens face the turkey head-on: their glowing door is the warning.
      this.scene.add(mesh);
      this.obstacles.push({
        type, x: lane, z, mesh, passed: false, phase: rng() * Math.PI * 2,
        baseX: lane, slideSpeed: 1.5 + rng() * 1.5,
      });
    }
  }

  // Advance the world: spawn ahead, recycle behind, animate knives/leaves,
  // recolour the ground per stage. Called every frame while running.
  update(dt, distance, time) {
    const playerZ = -distance;
    // Stage colour: lerp ground, track, sky and fog toward the stage palette.
    const si = this.stageFor(distance);
    if (si !== this.stageIndex) {
      this.stageIndex = si;
      this.tiles.visible = si === 2;
    }
    const stage = STAGES[si];
    const targetGround = new THREE.Color(stage.ground);
    const targetSky = new THREE.Color(stage.sky);
    this.groundMat.color.lerp(targetGround, dt * 1.5);
    this.scene.background.lerp(targetSky, dt * 1.5);
    this.scene.fog.color.copy(this.scene.background);
    this.ground.position.z = playerZ - 160;
    this.track.position.z = playerZ - 160;
    this.tiles.position.z = playerZ - 160;
    this.sunTarget.position.set(0, 0, playerZ - 40);
    this.sun.position.set(30, 40, playerZ - 20);
    // Sun disc and clouds travel with the player so the sky stays dressed.
    this.sunDisc.position.set(-55, 34, playerZ - 150);
    for (const cloud of this.clouds) {
      if (cloud.position.z > playerZ + 20) cloud.position.z = playerZ - 140 - Math.random() * 40;
    }

    // Spawn scenery chunks and obstacle patterns ahead of the turkey.
    while (this.nextDecorAt < distance + 140) {
      this._spawnDecorChunk(this.nextDecorAt);
      this.nextDecorAt += 15;
    }
    while (this.nextSpawnAt < distance + 130) {
      if (this.rng() < stage.density) this._spawnPattern(this.nextSpawnAt, si);
      this.nextSpawnAt += 13 + this.rng() * 9;
    }

    // Sliding knives sweep across the track in the kitchen.
    for (const o of this.obstacles) {
      if (o.type === 'knife') {
        o.x = o.baseX + Math.sin(time * o.slideSpeed + o.phase) * 4.5;
        o.mesh.position.x = o.x;
        o.mesh.rotation.y = Math.sin(time * o.slideSpeed + o.phase) * 0.4;
      }
    }
    // Leaves drift and fall around the camera.
    const { inst, data, dummy } = this.leaves;
    for (let i = 0; i < data.length; i++) {
      const leaf = data[i];
      leaf.y -= leaf.fall * dt;
      leaf.z += Math.sin(time * leaf.sway + leaf.phase) * dt * 2;
      if (leaf.y < 0.2) {
        leaf.y = 10 + this.rng() * 4;
        leaf.z = playerZ - 40 - this.rng() * 100;
        leaf.x = (this.rng() - 0.5) * 50;
      }
      if (leaf.z > playerZ + 12) leaf.z = playerZ - 100 - this.rng() * 30;
      dummy.position.set(leaf.x, leaf.y, leaf.z);
      dummy.rotation.set(time * leaf.sway + leaf.phase, leaf.phase, time * 0.5 + leaf.phase);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;

    // Recycle anything the camera has passed.
    const behind = playerZ + 18;
    for (const o of this.obstacles) {
      if (o.z > behind && !o.mesh.userData.dead) {
        o.mesh.userData.dead = true;
        this.scene.remove(o.mesh);
      }
    }
    for (const p of this.pickups) {
      if (p.z > behind && !p.mesh.userData.dead) {
        p.mesh.userData.dead = true;
        this.scene.remove(p.mesh);
      }
    }
    for (const d of this.decor) {
      if (d.z > playerZ + 30 && !d.mesh.userData.dead) {
        d.mesh.userData.dead = true;
        this.scene.remove(d.mesh);
      }
    }
    this.obstacles = this.obstacles.filter((o) => !o.mesh.userData.dead);
    this.pickups = this.pickups.filter((p) => !p.mesh.userData.dead);
    this.decor = this.decor.filter((d) => !d.mesh.userData.dead);
  }
}
