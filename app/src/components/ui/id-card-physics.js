const TAU = Math.PI * 2;
const FIXED_DT = 1 / 120;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export const CARD_DIMENSIONS = {
  width: 1.54,
  height: 2.34,
  thickness: 0.03,
  anchorX: 0.14,
  anchorY: 2.68,
  ropeLength: 1.52,
  claspDrop: 0.30,
  backRestRoll: -0.35, // -20deg in Three.js +Z-out coordinates so backing card fans out cleanly bottom-left
};

export function createIdCardPhysics(options = {}) {
  const nodeCount = options.nodeCount ?? 10;
  const anchorX = options.anchorX ?? CARD_DIMENSIONS.anchorX;
  const anchorY = options.anchorY ?? CARD_DIMENSIONS.anchorY;
  const ropeLength = options.ropeLength ?? CARD_DIMENSIONS.ropeLength;
  const segLen = ropeLength / (nodeCount - 1);
  const maxStretch = options.maxStretch ?? 1.25;
  const gravity = options.gravity ?? 15.8;

  // Create Verlet rope nodes
  const nodes = Array.from({length: nodeCount}, (_, i) => {
    const t = i / (nodeCount - 1);
    const y = anchorY - t * ropeLength;
    return {x: anchorX, y, z: 0, oldX: anchorX, oldY: y, oldZ: 0};
  });

  const state = {
    nodes,
    anchorX,
    anchorY,
    ropeLength,
    segLen,
    // Front card orientation around clasp pivot
    pitch: 0,
    roll: 0,
    yaw: 0,
    vPitch: 0,
    vRoll: 0,
    vYaw: 0,
    // Secondary tilted navy backing card orientation (independent spring lag)
    backPitch: 0,
    backRoll: CARD_DIMENSIONS.backRestRoll,
    backYaw: 0,
    backVPitch: 0,
    backVRoll: 0,
    backVYaw: 0,
    // Drag tracking
    dragging: false,
    dragTargetX: anchorX,
    dragTargetY: anchorY - ropeLength,
    dragStartX: anchorX,
    dragStartY: anchorY - ropeLength,
    dragMaxDist: 0,
    dragVx: 0,
    dragVy: 0,
    spinDir: 1,
    awake: true,
    restFrames: 0,
    accumulator: 0,
  };

  function wake() {
    state.awake = true;
    state.restFrames = 0;
  }

  // Opening drop matching reference video: drops from above top edge, bounces when taut, and dangles
  function triggerDropEntrance() {
    for (let i = 0; i < nodeCount; i++) {
      const t = i / (nodeCount - 1);
      // Start compressed high above the viewport
      const y = anchorY + 0.55 - t * 0.25;
      const x = anchorX - t * 0.04;
      nodes[i].x = x;
      nodes[i].y = y;
      nodes[i].z = 0;
      // Slight initial downward velocity
      nodes[i].oldX = x;
      nodes[i].oldY = y + 0.012 * t;
      nodes[i].oldZ = 0;
    }
    state.pitch = -0.14;
    state.roll = -0.08;
    state.yaw = -0.22;
    state.vPitch = 0.7;
    state.vRoll = 0.65;
    state.vYaw = 1.65;
    state.backPitch = -0.18;
    state.backRoll = CARD_DIMENSIONS.backRestRoll - 0.14;
    state.backYaw = -0.28;
    state.backVPitch = 0.5;
    state.backVRoll = 0.9;
    state.backVYaw = 1.4;
    wake();
  }

  function startDrag(worldX, worldY) {
    const tip = nodes[nodeCount - 1];
    state.dragging = true;
    state.dragStartX = worldX;
    state.dragStartY = worldY;
    state.dragTargetX = tip.x;
    state.dragTargetY = tip.y;
    state.dragMaxDist = 0;
    state.dragVx = 0;
    state.dragVy = 0;
    wake();
  }

  function moveDrag(worldX, worldY, dt = 1 / 60) {
    if (!state.dragging) return;
    const dx = worldX - anchorX;
    const dy = worldY - anchorY;
    const dist = Math.hypot(dx, dy);
    const maxRadius = ropeLength + maxStretch;

    // Soft elastic resistance past rest ropeLength
    let clampedX = worldX;
    let clampedY = worldY;
    if (dist > ropeLength) {
      const excess = dist - ropeLength;
      const softened = ropeLength + maxStretch * Math.tanh(excess / maxStretch);
      const scale = Math.min(softened, maxRadius) / (dist || 1);
      clampedX = anchorX + dx * scale;
      clampedY = anchorY + dy * scale;
    }
    // Keep card below anchor ceiling
    clampedY = Math.min(clampedY, anchorY - 0.35);

    const safeDt = Math.max(dt, 1 / 240);
    const instVx = clamp((clampedX - state.dragTargetX) / safeDt, -18, 18);
    const instVy = clamp((clampedY - state.dragTargetY) / safeDt, -18, 18);
    state.dragVx = state.dragVx * 0.65 + instVx * 0.35;
    state.dragVy = state.dragVy * 0.65 + instVy * 0.35;
    state.dragTargetX = clampedX;
    state.dragTargetY = clampedY;

    const moveFromStart = Math.hypot(worldX - state.dragStartX, worldY - state.dragStartY);
    if (moveFromStart > state.dragMaxDist) state.dragMaxDist = moveFromStart;
    if (Math.abs(instVx) > 0.4) state.spinDir = Math.sign(instVx);
    wake();
  }

  function endDrag() {
    if (!state.dragging) return;
    state.dragging = false;
    const tip = nodes[nodeCount - 1];
    const dx = tip.x - anchorX;
    const dy = tip.y - anchorY;
    const dist = Math.hypot(dx, dy) || 1;
    const stretch = Math.max(0, dist - ropeLength);

    if (state.dragMaxDist < 0.08 && stretch < 0.05) {
      // Quick tap / click -> lively bounce + full 360deg spin
      triggerImpulse({bounce: 2.9, spin: 12.2 * state.spinDir, sway: 0.7 * state.spinDir});
      state.spinDir *= -1;
      return;
    }

    // Elastic snap-back impulse along lanyard vector + fling velocity
    const snapSpeed = stretch * 8.6;
    const snapVx = (-dx / dist) * snapSpeed + clamp(state.dragVx * 0.38, -6.5, 6.5);
    const snapVy = (-dy / dist) * snapSpeed + clamp(state.dragVy * 0.28, -5.5, 5.5);
    tip.oldX = tip.x - snapVx * FIXED_DT;
    tip.oldY = tip.y - snapVy * FIXED_DT;

    // Spin proportional to stretch + horizontal pull/fling so pulling always makes it bounce & spin!
    const spinDirection = Math.abs(state.dragVx) > 0.6
      ? Math.sign(state.dragVx)
      : (Math.abs(dx) > 0.12 ? -Math.sign(dx) : state.spinDir);
    const spinMagnitude = clamp(8.5 + stretch * 13.5 + Math.abs(state.dragVx) * 1.45 + Math.abs(dx) * 3.2, 8.5, 22);
    state.vYaw += spinDirection * spinMagnitude;
    state.vPitch += clamp(-stretch * 3.8 + state.dragVy * 0.3, -4.5, 4.5);
    state.vRoll += clamp(-dx * 2.2 + state.dragVx * 0.25, -4.5, 4.5);
    state.backVRoll += spinDirection * 2.4;
    state.spinDir = -spinDirection;
    wake();
  }

  // Gentle hover nudge when cursor brushes across the card
  function nudge(vx, vy = 0) {
    if (state.dragging) return;
    const tip = nodes[nodeCount - 1];
    const clampedVx = clamp(vx, -3.5, 3.5);
    const clampedVy = clamp(vy, -2.0, 2.0);
    tip.oldX -= clampedVx * 0.0022;
    tip.oldY -= clampedVy * 0.0014;
    state.vYaw = clamp(state.vYaw + clampedVx * 0.95, -9, 9);
    state.vRoll = clamp(state.vRoll - clampedVx * 0.35, -3.5, 3.5);
    state.vPitch = clamp(state.vPitch + clampedVy * 0.25, -2.5, 2.5);
    wake();
  }

  function triggerImpulse({bounce = 3.0, spin = 12.5, sway = 0.8} = {}) {
    const tip = nodes[nodeCount - 1];
    tip.oldX -= sway * FIXED_DT;
    tip.oldY -= bounce * FIXED_DT;
    state.vYaw += spin;
    state.vPitch -= 2.2;
    state.vRoll += sway * 1.2;
    state.backVRoll += Math.sign(spin || 1) * 2.1;
    wake();
  }

  function stepFixed(dt) {
    const damping = 0.992;

    // 1. Integrate Verlet rope nodes
    for (let i = 1; i < nodeCount; i++) {
      const n = nodes[i];
      const vx = (n.x - n.oldX) * damping;
      const vy = (n.y - n.oldY) * damping;
      const vz = (n.z - n.oldZ) * damping;
      n.oldX = n.x;
      n.oldY = n.y;
      n.oldZ = n.z;
      n.x += vx;
      n.y += vy - gravity * dt * dt;
      n.z += vz;
    }

    const tip = nodes[nodeCount - 1];
    if (state.dragging) {
      // Smooth spring follow toward dragged pointer
      tip.x += (state.dragTargetX - tip.x) * 0.42;
      tip.y += (state.dragTargetY - tip.y) * 0.42;
      tip.z += (0.14 - tip.z) * 0.22;
      tip.oldX = tip.x;
      tip.oldY = tip.y;
      tip.oldZ = tip.z;
    } else {
      // Gentle Z restoring to backdrop plane
      tip.z *= 0.96;
    }

    // 2. Relax rope segment constraints (slightly elastic so drop/pull bounces naturally!)
    const currentTipDist = Math.hypot(tip.x - anchorX, tip.y - anchorY);
    const activeSegLen = state.dragging && currentTipDist > ropeLength
      ? currentTipDist / (nodeCount - 1)
      : segLen;
    const stiffness = state.dragging ? 0.92 : 0.78;

    for (let iter = 0; iter < 10; iter++) {
      nodes[0].x = anchorX;
      nodes[0].y = anchorY;
      nodes[0].z = 0;

      for (let i = 0; i < nodeCount - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        // Rope pulls taut (only resists stretch, slackens gently if compressed)
        if (d > activeSegLen || state.dragging) {
          const diff = ((d - activeSegLen) / d) * stiffness;
          if (i === 0) {
            b.x -= dx * diff;
            b.y -= dy * diff;
            b.z -= dz * diff;
          } else if (i === nodeCount - 2 && state.dragging) {
            a.x += dx * diff;
            a.y += dy * diff;
            a.z += dz * diff;
          } else {
            a.x += dx * diff * 0.5;
            a.y += dy * diff * 0.5;
            a.z += dz * diff * 0.5;
            b.x -= dx * diff * 0.5;
            b.y -= dy * diff * 0.5;
            b.z -= dz * diff * 0.5;
          }
        }
      }
    }

    // Extra elastic rebound spring when released past rest length
    if (!state.dragging) {
      const dx = tip.x - anchorX;
      const dy = tip.y - anchorY;
      const dist = Math.hypot(dx, dy) || 1e-6;
      if (dist > ropeLength) {
        const stretch = dist - ropeLength;
        const pull = stretch * 165 * dt * dt;
        tip.x -= (dx / dist) * pull;
        tip.y -= (dy / dist) * pull;
      }
    }

    // 3. Front card 3D rotational dynamics (coupled to lanyard tangent + swivel spin)
    const prev = nodes[nodeCount - 2];
    const tangentX = tip.x - prev.x;
    const tangentY = tip.y - prev.y;
    const ropeAngle = Math.atan2(tangentX, -tangentY);
    const tipVx = (tip.x - tip.oldX) / dt;
    const tipVy = (tip.y - tip.oldY) / dt;

    const targetRoll = state.dragging
      ? clamp(ropeAngle * 0.85 + state.dragVx * 0.035, -0.55, 0.55)
      : clamp(ropeAngle * 1.08 - tipVx * 0.04, -0.65, 0.65);
    const targetPitch = state.dragging
      ? clamp(-0.18 + state.dragVy * 0.025, -0.42, 0.35)
      : clamp(tipVy * 0.032, -0.45, 0.45);

    // Spring-damper for roll & pitch
    state.vRoll += ((targetRoll - state.roll) * 44 - state.vRoll * 4.4) * dt;
    state.vPitch += ((targetPitch - state.pitch) * 40 - state.vPitch * 4.6) * dt;
    state.roll += state.vRoll * dt;
    state.pitch += state.vPitch * dt;

    // Swivel yaw: free spin at high angular velocity, settles cleanly to front face (0 mod 2pi) when slowing down
    if (state.dragging) {
      const dragYawTarget = Math.round(state.yaw / TAU) * TAU + clamp(state.dragVx * 0.06, -0.45, 0.45);
      state.vYaw += ((dragYawTarget - state.yaw) * 26 - state.vYaw * 5.2) * dt;
    } else {
      const nearestFront = Math.round(state.yaw / TAU) * TAU;
      const speed = Math.abs(state.vYaw);
      // Torsional lanyard twist spring activates strongly as spin slows so it always finishes facing forward
      const restoreFactor = clamp(1 - (speed - 2.5) / 7.5, 0.08, 1);
      const yawSpring = (nearestFront - state.yaw) * (13.5 * restoreFactor);
      const yawDrag = state.vYaw * (1.55 + 1.45 * restoreFactor);
      state.vYaw += (yawSpring - yawDrag) * dt;
    }
    state.yaw += state.vYaw * dt;

    // 4. Independent secondary Deep Navy backing card (in-plane Z-roll spring lag + subtle spread, never clips front card)
    const spreadBoost = clamp(Math.abs(state.vYaw) * 0.012 + Math.abs(tipVx) * 0.018, 0, 0.14);
    const backTargetRoll = state.roll + CARD_DIMENSIONS.backRestRoll - spreadBoost;
    const backTargetPitch = state.pitch * 0.94;
    const backTargetYaw = state.yaw;

    state.backVRoll += ((backTargetRoll - state.backRoll) * 28 - state.backVRoll * 4.2) * dt;
    state.backVPitch += ((backTargetPitch - state.backPitch) * 32 - state.backVPitch * 4.8) * dt;
    state.backVYaw += ((backTargetYaw - state.backYaw) * 36 - state.backVYaw * 5.2) * dt;

    state.backRoll += state.backVRoll * dt;
    state.backPitch += state.backVPitch * dt;
    state.backYaw += state.backVYaw * dt;
  }

  function step(frameDt) {
    if (!state.awake && !state.dragging) return false;
    const clampedDt = Math.min(Math.max(frameDt, 0), 0.05);
    state.accumulator += clampedDt;

    let steps = 0;
    while (state.accumulator >= FIXED_DT && steps < 8) {
      stepFixed(FIXED_DT);
      state.accumulator -= FIXED_DT;
      steps++;
    }

    if (!state.dragging) {
      const tip = nodes[nodeCount - 1];
      const linearEnergy = Math.hypot(tip.x - tip.oldX, tip.y - tip.oldY) / FIXED_DT;
      const nearestFront = Math.round(state.yaw / TAU) * TAU;
      const angularEnergy =
        Math.abs(state.vYaw) +
        Math.abs(state.vRoll) +
        Math.abs(state.vPitch) +
        Math.abs(state.backVRoll) +
        Math.abs(state.backVYaw) +
        Math.abs(state.yaw - nearestFront) +
        Math.abs(state.roll) +
        Math.abs(tip.x - anchorX);

      if (linearEnergy < 0.015 && angularEnergy < 0.015) {
        state.restFrames++;
        if (state.restFrames > 45) {
          // Snap cleanly to exact front-facing rest orientation
          state.yaw = nearestFront;
          state.vYaw = 0;
          state.awake = false;
        }
      } else {
        state.restFrames = 0;
      }
    }
    return true;
  }

  function isAtRest() {
    return !state.awake && !state.dragging;
  }

  return {
    state,
    triggerDropEntrance,
    startDrag,
    moveDrag,
    endDrag,
    nudge,
    triggerImpulse,
    step,
    wake,
    isAtRest,
  };
}
