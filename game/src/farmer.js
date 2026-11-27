// farmer.js — the chaser: a procedural farmer mesh plus the pursuit AI.
// States: PATROL (ambling, far behind), SEARCH (lost the turkey, looks
// around), CHASE (spotted it, sprinting, hat flapping), CORNER (closing in
// for the grab). The AI reads only the gap to the turkey and the turkey's
// hiding state, so it is fair: a fast, clean run always outruns him.

import * as THREE from 'three';
import { GAME, PALETTE } from './config.js';

function farmerMaterial(color, rough = 0.9) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
}

export function buildFarmerMesh() {
  const group = new THREE.Group();
  const shirtMat = farmerMaterial(PALETTE.farmerShirt);
  const overallsMat = farmerMaterial(PALETTE.farmerOveralls);
  const hatMat = farmerMaterial(PALETTE.farmerHat, 0.95);
  const skinMat = farmerMaterial(PALETTE.farmerSkin, 0.7);
  const beardMat = farmerMaterial(PALETTE.farmerBeard);
  const bootMat = farmerMaterial(0x4a2f1a);

  // Stocky torso in overalls.
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.7), overallsMat);
  torso.position.y = 1.55;
  group.add(torso);
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.75), shirtMat);
  shirt.position.y = 2.1;
  group.add(shirt);
  // Red-check shirt sleeves as arms, pumping while he runs.
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.05, 0.3), shirtMat);
    limb.position.y = -0.5;
    arm.add(limb);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skinMat);
    hand.position.y = -1.05;
    arm.add(hand);
    arm.position.set(side * 0.72, 2.2, 0);
    group.add(arm);
    arms.push(arm);
  }
  // Legs in boots.
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 0.34), overallsMat);
    limb.position.y = -0.42;
    leg.add(limb);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.6), bootMat);
    boot.position.set(0, -0.9, -0.08);
    leg.add(boot);
    leg.position.set(side * 0.3, 0.9, 0);
    group.add(leg);
    legs.push(leg);
  }
  // Head: round, bearded, with a straw hat and a moustache.
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), skinMat);
  head.position.y = 2.75;
  group.add(head);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), beardMat);
  beard.scale.set(1, 0.8, 0.9);
  beard.position.set(0, 2.5, -0.18);
  group.add(beard);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat);
  nose.position.set(0, 2.72, -0.5);
  group.add(nose);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.3 }),
    );
    eye.position.set(side * 0.19, 2.88, -0.44);
    group.add(eye);
  }
  // Straw hat with a wide brim.
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.08, 16), hatMat);
  brim.position.y = 3.12;
  group.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.34, 14), hatMat);
  crown.position.y = 3.3;
  group.add(crown);
  // The carving knife he waves while chasing — the threat, in his hand.
  const knife = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.02), farmerMaterial(PALETTE.knife, 0.25));
  blade.position.y = 0.5;
  knife.add(blade);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.06), farmerMaterial(0x3a2418, 0.6));
  handle.position.y = -0.05;
  knife.add(handle);
  knife.position.set(0, -1.05, -0.1);
  knife.rotation.x = -0.6;
  arms[1].add(knife);

  return { group, arms, legs, head };
}

// Farmer pursuit AI. gap is metres behind the turkey; returns the state
// name and how fast the farmer runs this frame.
export class FarmerAI {
  constructor() {
    this.state = 'PATROL'; // PATROL | SEARCH | CHASE | CORNER
    this.stateTime = 0;
    this.lookDirection = 0;
    this.spottedAt = -1;
  }

  update(dt, gap, turkeySpeed, turkeyHiding, distance) {
    this.stateTime += dt;
    let targetState = this.state;
    if (turkeyHiding) {
      targetState = 'SEARCH';
    } else if (gap <= GAME.farmerCatchGap + 1.5) {
      targetState = 'CORNER';
    } else if (gap <= GAME.farmerChaseGap) {
      targetState = 'CHASE';
    } else if (gap >= GAME.farmerSearchGap && this.state === 'CHASE') {
      targetState = 'SEARCH';
    } else if (this.state === 'SEARCH' && gap < GAME.farmerSearchGap - 2) {
      targetState = 'CHASE';
    } else if (this.state === 'PATROL' && gap <= GAME.farmerChaseGap + 3) {
      targetState = 'CHASE';
    }
    if (targetState !== this.state) {
      const was = this.state;
      this.state = targetState;
      this.stateTime = 0;
      if (targetState === 'CHASE' && was !== 'CHASE') this.spottedAt = distance;
    }
    // Farmer speed: a little slower than the turkey when patrolling, a
    // little faster when chasing, fastest when cornering. A clean run with
    // no hits always pulls away; hits let him close in.
    let speed = turkeySpeed;
    if (this.state === 'PATROL') speed = turkeySpeed * 0.82;
    else if (this.state === 'SEARCH') speed = turkeySpeed * 0.94;
    else if (this.state === 'CHASE') speed = turkeySpeed * 1.06 + 0.4;
    else if (this.state === 'CORNER') speed = turkeySpeed * 1.18 + 0.8;
    if (this.state === 'SEARCH') this.lookDirection = Math.sin(this.stateTime * 1.7) * 0.9;
    else this.lookDirection = 0;
    return speed;
  }

  // How alarmed the HUD meter shows: 0 calm, 1 the farmer is on top of you.
  alertLevel(gap) {
    const t = 1 - (gap - GAME.farmerCatchGap) / (GAME.farmerStartGap - GAME.farmerCatchGap);
    return Math.max(0, Math.min(1, t));
  }
}

// Run-cycle for the farmer mesh: arms pump, legs stride, hat bobs.
export function animateFarmer(mesh, runPhase, speed, state) {
  const sprint = state === 'CHASE' || state === 'CORNER';
  const amp = sprint ? 1 : 0.45;
  const freq = 2.2 + speed * 0.12;
  mesh.arms[0].rotation.x = Math.sin(runPhase * freq) * 0.9 * amp;
  mesh.arms[1].rotation.x = -Math.sin(runPhase * freq) * 0.9 * amp;
  mesh.legs[0].rotation.x = Math.sin(runPhase * freq) * 0.8 * amp;
  mesh.legs[1].rotation.x = -Math.sin(runPhase * freq) * 0.8 * amp;
  mesh.group.position.y = Math.abs(Math.sin(runPhase * freq)) * 0.08 * amp;
  mesh.group.rotation.y = state === 'SEARCH' ? Math.sin(runPhase * 0.4) * 0.5 : 0;
  mesh.head.rotation.y = state === 'SEARCH' ? Math.sin(runPhase * 0.9) * 0.6 : 0;
}
