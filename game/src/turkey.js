// turkey.js — the hero: a procedural low-poly turkey built from Three.js
// primitives. Body, fanned tail, wattle, beak, wings, legs — all original
// geometry, no loaded model. Includes the run-cycle animation (bob, wing
// flutter, tail wag) and squash-and-stretch on jump and landing.

import * as THREE from 'three';
import { PALETTE } from './config.js';

function turkeyMaterial(color, rough = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
}

export function buildTurkeyMesh() {
  const group = new THREE.Group();
  const bodyMat = turkeyMaterial(PALETTE.turkeyBody);
  const wingMat = turkeyMaterial(PALETTE.turkeyWing);
  const tailMat = turkeyMaterial(PALETTE.turkeyTail);
  const tailTipMat = turkeyMaterial(PALETTE.turkeyTailTip);
  const headMat = turkeyMaterial(PALETTE.turkeyHead);
  const wattleMat = turkeyMaterial(PALETTE.turkeyWattle, 0.5);
  const beakMat = turkeyMaterial(PALETTE.turkeyBeak, 0.4);
  const legMat = turkeyMaterial(PALETTE.turkeyLeg, 0.6);

  // Plump body, tilted slightly forward like a bird mid-sprint.
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 16), bodyMat);
  body.scale.set(1, 1.05, 1.25);
  body.position.y = 1.15;
  group.add(body);

  // Fanned tail: seven feathers spread like a hand fan behind the body.
  const tail = new THREE.Group();
  tail.position.set(0, 1.35, 0.95);
  for (let i = -3; i <= 3; i++) {
    const feather = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.5, 0.08), tailMat);
    blade.position.y = 0.75;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.09), tailTipMat);
    tip.position.y = 1.42;
    feather.add(blade);
    feather.add(tip);
    feather.rotation.z = -i * 0.28;
    feather.rotation.x = 0.35;
    tail.add(feather);
  }
  group.add(tail);

  // Head on a short neck, with beak, snood and wattle.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.7, 10), headMat);
  neck.position.set(0, 2.05, -0.75);
  neck.rotation.x = -0.25;
  group.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), headMat);
  head.position.set(0, 2.45, -0.95);
  group.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 10), beakMat);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 2.42, -1.4);
  group.add(beak);
  const snood = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.42, 8), wattleMat);
  snood.position.set(0, 2.2, -1.32);
  group.add(snood);
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), wattleMat);
  wattle.scale.set(1, 1.6, 0.8);
  wattle.position.set(0, 2.12, -1.18);
  group.add(wattle);
  // Beady eyes, one each side.
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.3 }),
    );
    eye.position.set(side * 0.3, 2.55, -1.22);
    group.add(eye);
  }

  // Wings tucked at the sides, flapping while running.
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.8, 1.1), wingMat);
    panel.position.set(0, -0.1, 0.1);
    wing.add(panel);
    wing.position.set(side * 0.85, 1.35, 0.1);
    wing.rotation.z = side * 0.25;
    group.add(wing);
    wings.push(wing);
  }

  // Skinny orange legs, pumping as it runs.
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 8), legMat);
    shin.position.y = -0.4;
    leg.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.5), legMat);
    foot.position.set(0, -0.8, -0.08);
    leg.add(foot);
    leg.position.set(side * 0.32, 0.85, 0);
    group.add(leg);
    legs.push(leg);
  }

  // Facing -Z: the turkey runs away from the camera down the track.
  group.rotation.y = Math.PI;
  return { group, tail, wings, legs, body };
}

// Run-cycle + squash-and-stretch. runPhase advances with distance; the
// turkey bobs, wings flutter, legs pump, and the whole bird squashes on
// landing and stretches at the top of a jump.
export function animateTurkey(mesh, runPhase, speed, yVelocity, grounded, hiding) {
  const t = runPhase;
  const speedNorm = Math.min(1, speed / 17);
  const bob = Math.abs(Math.sin(t)) * 0.14 * (0.5 + speedNorm);
  mesh.group.position.y = bob + (hiding ? -0.55 : 0);
  mesh.group.scale.set(1, 1, 1);
  if (!grounded) {
    // Stretched mid-air, squashed the instant it lands (handled by caller).
    const stretch = Math.min(0.14, Math.abs(yVelocity) * 0.012);
    mesh.group.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
  }
  if (hiding) {
    mesh.group.scale.set(1.15, 0.55, 1.15); // tucked low behind the bale
    mesh.tail.rotation.x = -0.5;
  } else {
    mesh.tail.rotation.x = 0;
  }
  mesh.wings[0].rotation.z = 0.25 + Math.sin(t * 2) * 0.5 * speedNorm;
  mesh.wings[1].rotation.z = -0.25 - Math.sin(t * 2) * 0.5 * speedNorm;
  mesh.tail.rotation.y = Math.sin(t * 0.5) * 0.08;
  mesh.legs[0].rotation.x = Math.sin(t * 2) * 0.9 * speedNorm;
  mesh.legs[1].rotation.x = -Math.sin(t * 2) * 0.9 * speedNorm;
  mesh.body.position.y = 1.15 + Math.sin(t * 2) * 0.03;
}
