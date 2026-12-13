import assert from 'node:assert/strict';
import test from 'node:test';
import {CARD_DIMENSIONS, createIdCardPhysics} from '../src/components/ui/id-card-physics.js';

test('opening drop entrance falls under gravity, bounces elastically, and settles at rest facing forward', () => {
  const sim = createIdCardPhysics();
  sim.triggerDropEntrance();
  const tip = () => sim.state.nodes[sim.state.nodes.length - 1];

  const startY = tip().y;
  assert.ok(startY > CARD_DIMENSIONS.anchorY, 'Card starts high above top frame');

  let minY = startY;
  let rebounded = false;
  let prevY = startY;
  for (let i = 0; i < 180; i++) {
    sim.step(1 / 60);
    const y = tip().y;
    if (y < minY) minY = y;
    if (minY < CARD_DIMENSIONS.anchorY - CARD_DIMENSIONS.ropeLength - 0.01 && y > prevY + 0.002) {
      rebounded = true;
    }
    prevY = y;
  }

  assert.ok(minY < CARD_DIMENSIONS.anchorY - CARD_DIMENSIONS.ropeLength, 'Card dips briefly past rest length');
  assert.ok(rebounded, 'Lanyard catches and rebounds elastically');

  // Continue simulating until settled
  for (let i = 0; i < 600; i++) sim.step(1 / 60);
  assert.equal(sim.isAtRest(), true, 'Physics sleeps cleanly once settled');
  assert.ok(Math.abs(sim.state.yaw % (Math.PI * 2)) < 0.05, 'Card finishes facing forward');
});

test('pulling lanyard stretches elastically; releasing bounces back and spins past 180deg revealing backside', () => {
  const sim = createIdCardPhysics();
  const tip = () => sim.state.nodes[sim.state.nodes.length - 1];
  const restY = CARD_DIMENSIONS.anchorY - CARD_DIMENSIONS.ropeLength;

  sim.startDrag(CARD_DIMENSIONS.anchorX, restY);
  // Pull downward and slightly sideways
  for (let i = 0; i < 20; i++) {
    sim.moveDrag(CARD_DIMENSIONS.anchorX + 0.35, restY - 1.15, 1 / 60);
    sim.step(1 / 60);
  }
  const pulledY = tip().y;
  assert.ok(pulledY < restY - 0.45, 'Lanyard stretches visibly downward while pulled');

  sim.endDrag();
  let maxAbsYaw = 0;
  let highestAfterRelease = pulledY;
  let maxBackLag = 0;
  for (let i = 0; i < 240; i++) {
    sim.step(1 / 60);
    maxAbsYaw = Math.max(maxAbsYaw, Math.abs(sim.state.yaw));
    highestAfterRelease = Math.max(highestAfterRelease, tip().y);
    maxBackLag = Math.max(maxBackLag, Math.abs(sim.state.backYaw - sim.state.yaw));
  }

  assert.ok(highestAfterRelease > restY - 0.05, 'Card snaps back elastically upward on release');
  assert.ok(maxAbsYaw > Math.PI, 'Card spins past 180 degrees to reveal the Navy & Gold backside');
  assert.ok(maxBackLag > 0.05, 'Secondary Deep Navy backing card exhibits independent spring lag');

  // Let it settle fully back to front face
  for (let i = 0; i < 700; i++) sim.step(1 / 60);
  const modYaw = Math.abs(sim.state.yaw - Math.round(sim.state.yaw / (Math.PI * 2)) * Math.PI * 2);
  assert.ok(modYaw < 0.05, 'Swivel restoring spring returns card to front face');
  assert.ok(Math.abs(sim.state.backRoll - CARD_DIMENSIONS.backRestRoll) < 0.08, 'Backing card returns to resting tilt');
});

test('hover nudge applies bounded velocity impulse and wakes resting simulation', () => {
  const sim = createIdCardPhysics();
  for (let i = 0; i < 120; i++) sim.step(1 / 60);
  sim.nudge(2.4, -0.5);
  assert.equal(sim.isAtRest(), false, 'Hover nudge wakes simulation');
  assert.ok(Math.abs(sim.state.vYaw) > 0.5 && Math.abs(sim.state.vYaw) <= 9, 'Yaw impulse is noticeable and bounded');
  for (let i = 0; i < 30; i++) sim.step(1 / 60);
  assert.ok(Number.isFinite(sim.state.yaw) && Number.isFinite(sim.state.roll), 'Simulation remains stable');
});
