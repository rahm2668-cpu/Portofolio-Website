import React, {Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {Environment, Lightformer} from '@react-three/drei';
import {BallCollider, CuboidCollider, Physics, RigidBody, useRopeJoint, useSphericalJoint} from '@react-three/rapier';
import {buildPiercedCardGeometries, createRibbonGeometry} from './id-card-meshes';
import {createCardSoundEngine} from './id-card-sound';
import {createBackCardTexture, createFrontCardTexture, createShadowTexture, createWovenLanyardTexture} from './id-card-textures';

const ANCHOR = [0, 3.08, 0];
const ROPE_SEG_LEN = 0.56;
const CARD_W = 1.62;
const CARD_H = 2.46;
const CARD_DEPTH = 0.032;
const BACK_REST_ROLL = -0.35; // -20deg so backing card fans out cleanly bottom-left
const RIBBON_SEGS = 32;
const RIBBON_WIDTH = 0.32;

function SculptedClasp({metalMat, darkMetalMat, lanyardMat, slotY, yOffset}) {
  // Exact vertical coordinates so the metallic jaw visibly clamps OVER the top margin and THROUGH the pierced slot!
  const dRingY = yOffset;
  const swivelY = dRingY - 0.11;
  const jawTopY = slotY + 0.19;
  const jawMidY = slotY + 0.08;

  return (
    <group>
      {/* Folded navy fabric strap loop stitched cleanly around top bar of the D-ring */}
      <mesh position={[0, dRingY + 0.065, 0]} material={lanyardMat}>
        <boxGeometry args={[0.31, 0.135, 0.052]} />
      </mesh>

      {/* Metallic horizontal D-ring */}
      <mesh position={[0, dRingY - 0.015, 0]} scale={[1.18, 0.66, 0.92]} material={metalMat}>
        <torusGeometry args={[0.145, 0.022, 16, 36]} />
      </mesh>

      {/* Polished swivel collar & pivot pin */}
      <mesh position={[0, swivelY, 0]} material={metalMat}>
        <cylinderGeometry args={[0.044, 0.052, 0.075, 24]} />
      </mesh>
      <mesh position={[0, swivelY - 0.046, 0]} material={darkMetalMat}>
        <cylinderGeometry args={[0.036, 0.036, 0.022, 20]} />
      </mesh>

      {/* Sculpted lobster clasp head sitting cleanly above the top edge of the card */}
      <mesh position={[0, jawTopY, 0.016]} material={metalMat}>
        <capsuleGeometry args={[0.044, 0.075, 10, 20]} />
      </mesh>
      {/* Side spring thumb-trigger lever */}
      <mesh position={[0.058, jawTopY - 0.01, 0.022]} rotation={[0, 0, -0.55]} material={metalMat}>
        <capsuleGeometry args={[0.015, 0.055, 8, 12]} />
      </mesh>

      {/* FRONT clamping tongue curving down OVER the white top margin and directly INTO the pierced slot hole */}
      <mesh position={[0.008, jawMidY, 0.058]} rotation={[0.12, 0, -0.14]} material={metalMat}>
        <capsuleGeometry args={[0.022, 0.165, 10, 18]} />
      </mesh>
      {/* Secondary inner spring gate arm on the front-left of the jaw */}
      <mesh position={[-0.028, jawMidY + 0.03, 0.048]} rotation={[0.1, 0, 0.22]} material={darkMetalMat}>
        <capsuleGeometry args={[0.015, 0.105, 8, 14]} />
      </mesh>

      {/* BACK clamping arm hugging the rear of both cards */}
      <mesh position={[0, jawMidY, -0.092]} rotation={[-0.06, 0, 0]} material={metalMat}>
        <capsuleGeometry args={[0.02, 0.175, 10, 16]} />
      </mesh>

      {/* TRUE THROUGH-SLOT U-HOOK in the YZ plane: visibly enters the pierced slot from the front (z=+0.058) and wraps cleanly through to the back (z=-0.092)! */}
      <mesh position={[0.004, slotY + 0.004, -0.017]} rotation={[0, Math.PI / 2, 0]} scale={[1.05, 0.92, 1.0]} material={metalMat}>
        <torusGeometry args={[0.074, 0.022, 16, 32, Math.PI * 1.15]} />
      </mesh>
      {/* Solid cylindrical pin passing straight front-to-back through the center of the pierced hole */}
      <mesh position={[0.004, slotY - 0.004, -0.017]} rotation={[Math.PI / 2, 0, 0]} material={metalMat}>
        <cylinderGeometry args={[0.021, 0.021, 0.155, 18]} />
      </mesh>
    </group>
  );
}

function LanyardBadgeScene({onReady, controllerRef, onCursorChange, draggingRef, soundEngine}) {
  const fixed = useRef(null);
  const j1 = useRef(null);
  const j2 = useRef(null);
  const j3 = useRef(null);
  const card = useRef(null);
  const backCardGroup = useRef(null);
  const shadowRef = useRef(null);
  const ribbonRef = useRef(null);

  const [frontTex, setFrontTex] = useState(null);
  const [dragged, setDragged] = useState(false);
  const [hovered, setHovered] = useState(false);

  const {camera} = useThree();

  // Procedural textures & pierced 3D card geometries
  const assets = useMemo(() => {
    const backTex = createBackCardTexture(THREE);
    const lanyardTex = createWovenLanyardTexture(THREE);
    const shadowTex = createShadowTexture(THREE);
    const frontCardGeom = buildPiercedCardGeometries({w: CARD_W, h: CARD_H, r: 0.095, depth: CARD_DEPTH, pierced: true});
    const backCardGeom = buildPiercedCardGeometries({w: CARD_W * 0.97, h: CARD_H * 0.98, r: 0.095, depth: CARD_DEPTH * 0.9, pierced: true});
    const ribbonGeom = createRibbonGeometry(RIBBON_SEGS);

    const edgeMat = new THREE.MeshStandardMaterial({
      color: '#ece9e2',
      roughness: 0.45,
      metalness: 0.02,
      envMapIntensity: 0.35,
    });
    const backFaceMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.45,
    });
    const navyCardMat = new THREE.MeshPhysicalMaterial({
      color: '#0e223b',
      roughness: 0.46,
      metalness: 0.05,
      clearcoat: 0.42,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.42,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#d8dfe9',
      metalness: 0.95,
      roughness: 0.15,
      envMapIntensity: 1.65,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: '#7c8798',
      metalness: 0.92,
      roughness: 0.24,
      envMapIntensity: 1.35,
    });
    const lanyardMat = new THREE.MeshStandardMaterial({
      map: lanyardTex,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
      envMapIntensity: 0.35,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });

    return {
      backTex,
      lanyardTex,
      shadowTex,
      frontCardGeom,
      backCardGeom,
      ribbonGeom,
      edgeMat,
      backFaceMat,
      navyCardMat,
      metalMat,
      darkMetalMat,
      lanyardMat,
      shadowMat,
    };
  }, []);

  // Load front portrait canvas texture async
  useEffect(() => {
    let alive = true;
    let created = null;
    createFrontCardTexture(THREE).then(tex => {
      if (!alive) {
        tex.dispose();
        return;
      }
      created = tex;
      setFrontTex(tex);
      onReady?.();
    });
    return () => {
      alive = false;
      created?.dispose();
    };
  }, [onReady]);

  const frontFaceMat = useMemo(() => {
    if (!frontTex) return null;
    return new THREE.MeshPhysicalMaterial({
      map: frontTex,
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.55,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.45,
    });
  }, [frontTex]);

  useEffect(() => () => frontFaceMat?.dispose(), [frontFaceMat]);

  useEffect(() => {
    return () => {
      assets.backTex.dispose();
      assets.lanyardTex.dispose();
      assets.shadowTex.dispose();
      [assets.frontCardGeom.bodyGeom, assets.frontCardGeom.frontGeom, assets.frontCardGeom.backGeom].forEach(g => g.dispose());
      [assets.backCardGeom.bodyGeom, assets.backCardGeom.frontGeom, assets.backCardGeom.backGeom].forEach(g => g.dispose());
      assets.ribbonGeom.dispose();
      [assets.edgeMat, assets.backFaceMat, assets.navyCardMat, assets.metalMat, assets.darkMetalMat, assets.lanyardMat, assets.shadowMat].forEach(m => m.dispose());
    };
  }, [assets]);

  // Real Rapier 3D Rope & Spherical Joints (exact Vercel Ship 2024 topology)
  const slotPivotY = assets.frontCardGeom.slotY + 0.36; // Top of silver D-ring relative to card center
  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], ROPE_SEG_LEN]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], ROPE_SEG_LEN]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], ROPE_SEG_LEN]);
  useSphericalJoint(j3, card, [[0, 0, 0], [0, slotPivotY, 0]]);

  // Scratch vectors & drag state (zero per-frame allocations)
  const scratch = useMemo(() => ({
    curve: new THREE.CatmullRomCurve3([
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]),
    vec: new THREE.Vector3(),
    dir: new THREE.Vector3(),
    samplePt: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    side: new THREE.Vector3(),
    zAxis: new THREE.Vector3(0, 0, 1),
    quat: new THREE.Quaternion(),
    forward: new THREE.Vector3(),
    dRingLocal: new THREE.Vector3(0, slotPivotY, 0),
    dRingWorld: new THREE.Vector3(),
    dragOffset: new THREE.Vector3(),
    dragStartWorld: new THREE.Vector3(),
    prevDragPos: new THREE.Vector3(),
    dragVel: new THREE.Vector3(),
    dragMaxDist: 0,
    hoverNudgeX: 0,
    hoverNudgeY: 0,
    lastHoverX: null,
    lastHoverY: null,
    spinDir: 1,
    // Secondary Deep Navy backing card spring state
    backRoll: BACK_REST_ROLL,
    backVRoll: 0,
    // Smooth exponential interpolation on rope nodes to prevent high-speed stretch jitter
    j1Lerped: new THREE.Vector3(ANCHOR[0], ANCHOR[1] - ROPE_SEG_LEN, 0),
    j2Lerped: new THREE.Vector3(ANCHOR[0], ANCHOR[1] - ROPE_SEG_LEN * 2, 0),
    lerpInit: false,
    peakFallSpeed: 0,
    ribbonSynced: false,
  }), [slotPivotY]);

  useEffect(() => {
    onCursorChange?.(dragged ? 'grabbing' : hovered ? 'grab' : 'default');
    if (draggingRef) draggingRef.current = Boolean(dragged);
  }, [dragged, hovered, onCursorChange, draggingRef]);

  function wakeChain() {
    [card, j1, j2, j3, fixed].forEach(ref => ref.current?.wakeUp());
  }

  // Expose keyboard spin impulse to IdCardHero wrapper
  useEffect(() => {
    if (!controllerRef) return;
    controllerRef.current = {
      spin() {
        const body = card.current;
        if (!body) return;
        soundEngine?.unlock();
        wakeChain();
        const dir = scratch.spinDir;
        body.applyImpulse({x: dir * 1.4, y: 5.2, z: 0.45}, true);
        body.applyTorqueImpulse({x: -0.55, y: dir * 4.2, z: dir * 0.45}, true);
        soundEngine?.playReleaseSnap(0.45, 0.72);
        scratch.spinDir *= -1;
      },
    };
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef, scratch, soundEngine]);

  // Global release guard (in case pointerup happens outside canvas)
  useEffect(() => {
    if (!dragged) return;
    const finishDrag = () => {
      const body = card.current;
      if (draggingRef) draggingRef.current = false;
      setDragged(false);
      if (!body) return;

      const pos = body.translation();
      const dx = pos.x - ANCHOR[0];
      const dy = pos.y - (ANCHOR[1] - ROPE_SEG_LEN * 3 - slotPivotY);
      const distFromAnchor = Math.hypot(pos.x - ANCHOR[0], pos.y - ANCHOR[1]);
      const restDist = ROPE_SEG_LEN * 3 + slotPivotY;
      const stretch = Math.max(0, distFromAnchor - restDist);

      // Wait one micro-tick for RigidBody type switch to dynamic, then fire smooth elastic snap-back & 360° spin!
      window.requestAnimationFrame(() => {
        if (!card.current) return;
        wakeChain();
        if (scratch.dragMaxDist < 0.14 && stretch < 0.08) {
          // Quick tap / click -> smooth upward pop + graceful 360deg spin
          const d = scratch.spinDir;
          card.current.applyImpulse({x: d * 0.7, y: 3.4, z: 0.2}, true);
          card.current.applyTorqueImpulse({x: -0.32, y: d * 3.5, z: d * 0.25}, true);
          soundEngine?.playReleaseSnap(0.25, 0.58);
          scratch.spinDir *= -1;
          return;
        }

        const dirLen = Math.hypot(pos.x - ANCHOR[0], pos.y - ANCHOR[1]) || 1;
        const snapMag = Math.min(7.5, stretch * 5.8);
        const vx = Math.max(-6.5, Math.min(6.5, scratch.dragVel.x * 0.32 + (-(pos.x - ANCHOR[0]) / dirLen) * snapMag));
        const vy = Math.max(-3.5, Math.min(7.8, scratch.dragVel.y * 0.24 + (-(pos.y - ANCHOR[1]) / dirLen) * snapMag + stretch * 1.6));

        const spinDir = Math.abs(scratch.dragVel.x) > 0.8
          ? Math.sign(scratch.dragVel.x)
          : (Math.abs(dx) > 0.15 ? -Math.sign(dx) : scratch.spinDir);
        const spinTorque = Math.min(6.4, 2.6 + stretch * 2.9 + Math.abs(scratch.dragVel.x) * 0.32 + Math.abs(dy) * 0.4);

        card.current.applyImpulse({x: vx, y: vy, z: 0.18}, true);
        card.current.applyTorqueImpulse({
          x: Math.max(-1.0, Math.min(1.0, -stretch * 0.55 + scratch.dragVel.y * 0.05)),
          y: spinDir * spinTorque,
          z: Math.max(-0.9, Math.min(0.9, -dx * 0.35 + scratch.dragVel.x * 0.05)),
        }, true);
        soundEngine?.playReleaseSnap(Math.min(1, stretch / 1.45), Math.min(1, spinTorque / 6.4));
        scratch.spinDir = -spinDir;
      });
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    return () => {
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [dragged, scratch, slotPivotY, soundEngine]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    if (!fixed.current || !j1.current || !j2.current || !j3.current || !card.current) return;

    // 1. Kinematic pointer drag with soft elastic stretch resistance
    if (dragged) {
      scratch.vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(camera);
      scratch.dir.copy(scratch.vec).sub(camera.position).normalize();
      const t = -camera.position.z / (scratch.dir.z || -1);
      scratch.vec.copy(camera.position).addScaledVector(scratch.dir, t);

      let targetX = scratch.vec.x - scratch.dragOffset.x;
      let targetY = scratch.vec.y - scratch.dragOffset.y;

      // Soft elastic clamp beyond rest lanyard length so pulling feels physical & weighty
      const restDist = ROPE_SEG_LEN * 3 + slotPivotY;
      const maxStretch = 1.85;
      const relX = targetX - ANCHOR[0];
      const relY = targetY - ANCHOR[1];
      const dist = Math.hypot(relX, relY);
      if (dist > restDist) {
        const excess = dist - restDist;
        const softened = restDist + maxStretch * Math.tanh(excess / maxStretch);
        const scale = softened / (dist || 1);
        targetX = ANCHOR[0] + relX * scale;
        targetY = ANCHOR[1] + relY * scale;
      }
      targetY = Math.min(targetY, ANCHOR[1] - 0.65);

      wakeChain();
      card.current.setNextKinematicTranslation({x: targetX, y: targetY, z: 0.16});

      const safeDt = Math.max(dt, 1 / 240);
      const instVx = Math.max(-18, Math.min(18, (targetX - scratch.prevDragPos.x) / safeDt));
      const instVy = Math.max(-18, Math.min(18, (targetY - scratch.prevDragPos.y) / safeDt));
      scratch.dragVel.x = scratch.dragVel.x * 0.62 + instVx * 0.38;
      scratch.dragVel.y = scratch.dragVel.y * 0.62 + instVy * 0.38;
      scratch.prevDragPos.set(targetX, targetY, 0.16);

      const moved = Math.hypot(targetX - scratch.dragStartWorld.x, targetY - scratch.dragStartWorld.y);
      if (moved > scratch.dragMaxDist) scratch.dragMaxDist = moved;

      // Subtle woven-lanyard stretch & drag friction audio
      const stretchRatio = Math.max(0, Math.min(1, (dist - restDist) / maxStretch));
      const dragSpeed = Math.hypot(scratch.dragVel.x, scratch.dragVel.y);
      soundEngine?.updatePullTension(stretchRatio, dragSpeed);
      soundEngine?.updateSpinWhoosh(0, 0, 0);
      scratch.peakFallSpeed = 0;
    } else {
      // 2. Silky, whisper-soft cursor breeze (never bounces vertically or jerks when mouse passes over!)
      const rot = card.current.rotation();
      const ang = card.current.angvel();
      const lin = card.current.linvel();
      scratch.quat.set(rot.x, rot.y, rot.z, rot.w);
      scratch.forward.set(0, 0, 1).applyQuaternion(scratch.quat);

      // Peak-fall inflection detector: catches smooth damped Rapier lanyard drops & rebounds reliably
      if (lin.y < -0.35) {
        scratch.peakFallSpeed = Math.max(scratch.peakFallSpeed, -lin.y);
      }
      if (scratch.peakFallSpeed > 0.48 && lin.y > -scratch.peakFallSpeed * 0.56) {
        soundEngine?.playDropBounce(Math.min(1, scratch.peakFallSpeed / 4.2));
        scratch.peakFallSpeed = 0;
      }

      // Real-time aerodynamic spin & drop air-whoosh synced with Rapier velocity & card facing angle
      soundEngine?.updatePullTension(0, 0);
      soundEngine?.updateSpinWhoosh(Math.abs(ang.y), scratch.forward.x, Math.max(0, -lin.y));

      if (Math.abs(scratch.hoverNudgeX) > 0.002 || Math.abs(scratch.hoverNudgeY) > 0.002) {
        const cappedLinX = Math.abs(lin.x) < 0.75 ? scratch.hoverNudgeX * 0.65 * dt : 0;
        const cappedYaw = Math.abs(ang.y) < 1.25 ? scratch.hoverNudgeX * 0.52 * dt : 0;
        const cappedPitch = Math.abs(ang.x) < 0.6 ? scratch.hoverNudgeY * 0.18 * dt : 0;
        if (cappedLinX !== 0) card.current.applyImpulse({x: cappedLinX, y: 0, z: 0}, true);
        if (cappedYaw !== 0 || cappedPitch !== 0) {
          card.current.applyTorqueImpulse({x: cappedPitch, y: cappedYaw, z: -cappedYaw * 0.25}, true);
        }
        const decay = Math.exp(-8.5 * dt);
        scratch.hoverNudgeX *= decay;
        scratch.hoverNudgeY *= decay;
      }

      // Natural woven-lanyard torsional self-righting (spins freely when fast, gently settles facing forward when slowing)
      const yawError = Math.atan2(scratch.forward.x, scratch.forward.z);
      const speedY = Math.abs(ang.y);
      const restoreWeight = Math.max(0.05, Math.min(1, 1 - (speedY - 2.0) / 5.0));
      const torqueY = (-yawError * 1.85 * restoreWeight) - (ang.y * 0.18 * restoreWeight);
      if (Math.abs(torqueY) > 0.001) {
        card.current.applyTorqueImpulse({x: 0, y: torqueY * dt, z: 0}, false);
      }
    }

    // 3. Smooth exponential interpolation on rope nodes — skip geometry rebuilds when badge is resting still
    const cardLin = card.current.linvel();
    const cardAng = card.current.angvel();
    const motionMag = Math.hypot(cardLin.x, cardLin.y, cardLin.z) + Math.hypot(cardAng.x, cardAng.y, cardAng.z);
    const isMoving = dragged || !scratch.ribbonSynced || motionMag > 0.008 || Math.abs(scratch.backVRoll) > 0.004;

    if (!isMoving) return;

    const pFixed = fixed.current.translation();
    const p1 = j1.current.translation();
    const p2 = j2.current.translation();
    const cardPos = card.current.translation();
    const cardRot = card.current.rotation();
    soundEngine?.updateSpatialPosition?.(cardPos.x, cardPos.y, cardPos.z);
    scratch.quat.set(cardRot.x, cardRot.y, cardRot.z, cardRot.w);
    scratch.dRingWorld.copy(scratch.dRingLocal).applyQuaternion(scratch.quat).add(cardPos);

    if (!scratch.lerpInit) {
      scratch.j1Lerped.set(p1.x, p1.y, p1.z);
      scratch.j2Lerped.set(p2.x, p2.y, p2.z);
      scratch.lerpInit = true;
    } else {
      const smooth1 = Math.min(1, dt * 26);
      const smooth2 = Math.min(1, dt * 22);
      scratch.j1Lerped.lerp(scratch.vec.set(p1.x, p1.y, p1.z), smooth1);
      scratch.j2Lerped.lerp(scratch.vec.set(p2.x, p2.y, p2.z), smooth2);
    }
    scratch.ribbonSynced = true;

    // Spline runs from card's actual D-ring up through j2 -> j1 -> fixed anchor (zero gap even when stretched!)
    scratch.curve.points[0].copy(scratch.dRingWorld);
    scratch.curve.points[1].copy(scratch.j2Lerped);
    scratch.curve.points[2].copy(scratch.j1Lerped);
    scratch.curve.points[3].set(pFixed.x, pFixed.y, pFixed.z);

    // Update 3D ribbon mesh geometry along smooth spline
    const posAttr = assets.ribbonGeom.attributes.position;
    const twistAmount = Math.max(-0.5, Math.min(0.5, scratch.forward.x * 0.45));
    for (let i = 0; i <= RIBBON_SEGS; i++) {
      const u = i / RIBBON_SEGS;
      scratch.curve.getPoint(u, scratch.samplePt);
      scratch.curve.getTangent(u, scratch.tangent);
      scratch.side.crossVectors(scratch.tangent, scratch.zAxis).normalize();
      const twist = (1 - u) * twistAmount;
      const cosA = Math.cos(twist);
      const sinA = Math.sin(twist);
      const halfW = RIBBON_WIDTH * 0.5;
      const rx = scratch.side.x * cosA * halfW;
      const ry = scratch.side.y * cosA * halfW;
      const rz = sinA * halfW;
      posAttr.setXYZ(i * 2, scratch.samplePt.x - rx, scratch.samplePt.y - ry, scratch.samplePt.z - rz);
      posAttr.setXYZ(i * 2 + 1, scratch.samplePt.x + rx, scratch.samplePt.y + ry, scratch.samplePt.z + rz);
    }
    posAttr.needsUpdate = true;
    assets.ribbonGeom.computeVertexNormals();

    // 4. Independent secondary spring sway on the tilted Deep Navy backing card (zero Z-clipping!)
    if (backCardGroup.current) {
      const lin = card.current.linvel();
      const ang = card.current.angvel();
      const dynamicSpread = Math.max(-0.14, Math.min(0.18, Math.abs(ang.y) * 0.015 + Math.abs(lin.x) * 0.014 - lin.y * 0.008));
      const targetRoll = BACK_REST_ROLL - dynamicSpread - lin.x * 0.022;
      scratch.backVRoll += ((targetRoll - scratch.backRoll) * 34 - scratch.backVRoll * 5.2) * dt;
      scratch.backRoll += scratch.backVRoll * dt;
      backCardGroup.current.rotation.z = scratch.backRoll;
    }

    // 5. Dynamic grounded soft shadow behind the badge
    if (shadowRef.current) {
      const yawScale = 0.62 + 0.38 * Math.abs(scratch.forward.z);
      shadowRef.current.position.set(cardPos.x - 0.14, cardPos.y - 0.14, -0.68);
      shadowRef.current.scale.set(yawScale, 1, 1);
      assets.shadowMat.opacity = Math.max(0.28, 0.86 - Math.max(0, cardPos.z) * 0.75);
    }
  });

  const handlePointerDown = e => {
    // Let native hero links & buttons win if they sit beneath the pointer
    if (e.nativeEvent?.target?.closest?.('a, button, input, select, textarea')) return;
    e.stopPropagation();
    const body = card.current;
    if (!body) return;
    if (draggingRef) draggingRef.current = true;
    soundEngine?.unlock();
    soundEngine?.playGrab();
    const pos = body.translation();
    scratch.dragOffset.set(e.point.x - pos.x, e.point.y - pos.y, 0);
    scratch.dragStartWorld.set(pos.x, pos.y, pos.z);
    scratch.prevDragPos.set(pos.x, pos.y, pos.z);
    scratch.dragVel.set(0, 0, 0);
    scratch.dragMaxDist = 0;
    setDragged(true);
  };

  const handlePointerMove = e => {
    if (dragged || e.pointerType !== 'mouse') return;
    if (scratch.lastHoverX !== null) {
      // Smoothly accumulate a gentle breeze velocity instead of firing raw impulses per pointer event
      const dx = Math.max(-1.0, Math.min(1.0, (e.clientX - scratch.lastHoverX) * 0.02));
      const dy = Math.max(-0.6, Math.min(0.6, -(e.clientY - scratch.lastHoverY) * 0.012));
      scratch.hoverNudgeX = Math.max(-1.2, Math.min(1.2, scratch.hoverNudgeX * 0.72 + dx * 0.45));
      scratch.hoverNudgeY = Math.max(-0.7, Math.min(0.7, scratch.hoverNudgeY * 0.72 + dy * 0.3));
      if (Math.abs(dx) > 0.04) wakeChain();
      if (Math.abs(dx) > 0.08) soundEngine?.playNudge(Math.min(1, Math.abs(dx) * 1.25));
    }
    scratch.lastHoverX = e.clientX;
    scratch.lastHoverY = e.clientY;
  };

  const handlePointerOut = () => {
    setHovered(false);
    scratch.lastHoverX = null;
    scratch.lastHoverY = null;
  };

  const jointProps = {
    type: 'dynamic',
    canSleep: true,
    colliders: false,
    angularDamping: 2.6,
    linearDamping: 2.5,
  };

  return (
    <>
      {/* Studio Softbox Lightformers — crisp metallic reflections & subtle moving PVC clearcoat sheen without washing out colors */}
      <Environment resolution={64} environmentIntensity={0.48}>
        <Lightformer intensity={2.2} color="#FFFBF4" position={[3, 4, 5]} rotation={[0, -0.4, 0]} scale={[6, 6, 1]} />
        <Lightformer intensity={1.6} color="#FFFFFF" position={[-4, 1, 4]} rotation={[0, 0.7, 0]} scale={[3, 8, 1]} />
        <Lightformer intensity={1.2} color="#E6EEF8" position={[0, -3, 4]} rotation={[-0.6, 0, 0]} scale={[8, 2, 1]} />
        <Lightformer intensity={2.4} color="#FFF8EC" position={[4, 0, -4]} rotation={[0, Math.PI, 0]} scale={[6, 6, 1]} />
      </Environment>

      {/* Balanced studio key/fill lighting preserving true skin tones and rich Deep Navy #0F243E */}
      <ambientLight intensity={1.95} color="#FFFFFF" />
      <directionalLight position={[2.8, 4.4, 5.5]} intensity={0.85} color="#FFFAF2" />
      <directionalLight position={[-3.2, 1.4, 3.2]} intensity={0.32} color="#DCE6F5" />

      {/* Top anchor & rope joints starting tucked high for the opening drop-and-bounce entrance */}
      <RigidBody ref={fixed} type="fixed" position={ANCHOR} colliders={false} />
      <RigidBody ref={j1} {...jointProps} position={[ANCHOR[0] - 0.03, ANCHOR[1] - 0.06, 0.03]}>
        <BallCollider args={[0.08]} />
      </RigidBody>
      <RigidBody ref={j2} {...jointProps} position={[ANCHOR[0] - 0.06, ANCHOR[1] - 0.12, 0.05]}>
        <BallCollider args={[0.08]} />
      </RigidBody>
      <RigidBody ref={j3} {...jointProps} position={[ANCHOR[0] - 0.09, ANCHOR[1] - 0.18, 0.04]}>
        <BallCollider args={[0.08]} />
      </RigidBody>

      {/* Main 3D Dual-Card Assembly — starts cleanly above the top edge for a single smooth drop-in */}
      <RigidBody
        ref={card}
        type={dragged ? 'kinematicPosition' : 'dynamic'}
        position={[ANCHOR[0] - 0.04, ANCHOR[1] + 0.65, 0.03]}
        rotation={[-0.06, -0.18, -0.04]}
        colliders={false}
        canSleep={true}
        linearDamping={2.15}
        angularDamping={1.95}
      >
        <CuboidCollider args={[CARD_W * 0.48, CARD_H * 0.48, 0.04]} density={1.35} />

        <group
          onPointerOver={e => { e.stopPropagation(); setHovered(true); }}
          onPointerOut={handlePointerOut}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
        >
          {/* Sculpted Metallic Silver Clasp clamping visibly into the pierced oblong card slot */}
          <SculptedClasp
            metalMat={assets.metalMat}
            darkMetalMat={assets.darkMetalMat}
            lanyardMat={assets.lanyardMat}
            slotY={assets.frontCardGeom.slotY}
            yOffset={slotPivotY}
          />

          {/* Front Pierced White & Navy PVC ID Card */}
          <group position={[0, 0, 0.024]}>
            <mesh geometry={assets.frontCardGeom.bodyGeom} material={assets.edgeMat} />
            {frontFaceMat && (
              <mesh
                geometry={assets.frontCardGeom.frontGeom}
                material={frontFaceMat}
                position={[0, 0, assets.frontCardGeom.faceZ]}
              />
            )}
            <mesh
              geometry={assets.frontCardGeom.backGeom}
              material={assets.backFaceMat}
              position={[0, 0, -assets.frontCardGeom.faceZ]}
              rotation={[0, Math.PI, 0]}
            />
          </group>

          {/* Secondary Tilted Deep Navy Backing Card pivoted cleanly at the pierced slot (zero Z-clipping!) */}
          <group position={[0, assets.frontCardGeom.slotY, -0.058]} ref={backCardGroup} rotation={[0, 0, BACK_REST_ROLL]}>
            <group position={[0, -assets.frontCardGeom.slotY, 0]}>
              <mesh geometry={assets.backCardGeom.bodyGeom} material={assets.navyCardMat} />
              <mesh
                geometry={assets.backCardGeom.frontGeom}
                material={assets.navyCardMat}
                position={[0, 0, assets.backCardGeom.faceZ]}
              />
              <mesh
                geometry={assets.backCardGeom.backGeom}
                material={assets.navyCardMat}
                position={[0, 0, -assets.backCardGeom.faceZ]}
                rotation={[0, Math.PI, 0]}
              />
            </group>
          </group>

          {/* Invisible generous grab hitbox for effortless touch dragging on phones */}
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[CARD_W * 1.32, CARD_H * 1.2]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      </RigidBody>

      {/* Curved 3D Woven Deep Navy Lanyard Ribbon */}
      <mesh ref={ribbonRef} geometry={assets.ribbonGeom} material={assets.lanyardMat} frustumCulled={false} />

      {/* Grounded Soft Navy-Tinted Backdrop Shadow */}
      <mesh ref={shadowRef} position={[ANCHOR[0] - 0.14, -0.2, -0.68]} material={assets.shadowMat}>
        <planeGeometry args={[2.75, 3.35]} />
      </mesh>
    </>
  );
}

function CameraFrustumSync({wrapRef}) {
  const camera = useThree(state => state.camera);
  const size = useThree(state => state.size);

  // Keep the card's exact pixel size & vertical rest position while extending the WebGL frustum downward
  // so pulling the ID card down over mobile hero copy never clips against the bottom of the canvas.
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el || !camera?.isPerspectiveCamera || size.height <= 0) return;
    const raw = parseFloat(window.getComputedStyle(el).getPropertyValue('--id-canvas-extra-bottom')) || 0;
    const extraBottom = Math.max(0, Math.min(raw, size.height - 200));
    const refHeight = size.height - extraBottom;
    if (extraBottom > 0.5 && refHeight > 0 && size.width > 0) {
      camera.setViewOffset(size.width, refHeight, 0, 0, size.width, size.height);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    return () => {
      if (camera?.isPerspectiveCamera) {
        camera.clearViewOffset();
        camera.updateProjectionMatrix();
      }
    };
  }, [camera, size.width, size.height, wrapRef]);

  return null;
}

export default function IdCard3D({onReady, onUnavailable, controllerRef, soundEnabled = true}) {
  const wrapRef = useRef(null);
  const draggingRef = useRef(false);
  const [cursorState, setCursorState] = useState('default');
  const [inView, setInView] = useState(true);
  const [eventTarget, setEventTarget] = useState(() => (typeof document !== 'undefined' ? document.body : undefined));
  const soundEngineRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // StrictMode-safe stable proxy: delegates to the live soundEngineRef recreated across mount/remount cycles
  const soundEngine = useMemo(() => ({
    unlock: () => soundEngineRef.current?.unlock() ?? false,
    setEnabled: v => soundEngineRef.current?.setEnabled(v),
    isEnabled: () => soundEngineRef.current?.isEnabled() ?? soundEnabledRef.current,
    updateSpatialPosition: (x, y, z) => soundEngineRef.current?.updateSpatialPosition?.(x, y, z),
    playDropBounce: intensity => soundEngineRef.current?.playDropBounce(intensity),
    playGrab: () => soundEngineRef.current?.playGrab(),
    updatePullTension: (s, v) => soundEngineRef.current?.updatePullTension(s, v),
    playReleaseSnap: (s, sp) => soundEngineRef.current?.playReleaseSnap(s, sp),
    updateSpinWhoosh: (a, fx, fall) => soundEngineRef.current?.updateSpinWhoosh(a, fx, fall),
    playNudge: sp => soundEngineRef.current?.playNudge(sp),
    playToggleConfirmation: () => soundEngineRef.current?.playToggleConfirmation(),
    silenceContinuous: () => soundEngineRef.current?.silenceContinuous(),
  }), []);

  // Create fresh sound engine on every mount (survives React.StrictMode simulated unmount/remount cleanly!)
  useEffect(() => {
    const engine = createCardSoundEngine();
    engine.setEnabled(soundEnabledRef.current);
    soundEngineRef.current = engine;
    return () => {
      engine.dispose();
      if (soundEngineRef.current === engine) soundEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    soundEngineRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (!inView) soundEngineRef.current?.silenceContinuous();
  }, [inView]);

  // Passively unlock Web Audio on the first user gesture so hover nudges & bounces work cleanly
  useEffect(() => {
    const unlockOnce = () => {
      if (soundEnabledRef.current) soundEngineRef.current?.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, {passive: true});
    window.addEventListener('touchstart', unlockOnce, {passive: true});
    window.addEventListener('mousedown', unlockOnce, {passive: true});
    window.addEventListener('click', unlockOnce, {passive: true});
    window.addEventListener('keydown', unlockOnce, {passive: true});
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
      window.removeEventListener('mousedown', unlockOnce);
      window.removeEventListener('click', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') setEventTarget(document.body);
  }, []);

  // Sync grab/grabbing cursor and block accidental text selection while pulling the card across the hero
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (cursorState === 'grabbing') {
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
      document.body.style.webkitUserSelect = 'none';
    } else if (cursorState === 'grab') {
      document.body.style.cursor = 'grab';
      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
    } else {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
    }
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
    };
  }, [cursorState]);

  // Pause 3D WebGL frameloop automatically when scrolled below Hero to keep scrolling silky-smooth
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.some(entry => entry.isIntersecting);
      setInView(visible);
    }, {rootMargin: '120px 0px'});
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Mobile scroll ergonomics: block vertical scroll ONLY while actively grabbing/dragging the 3D card
  useEffect(() => {
    const onTouchMove = event => {
      if (draggingRef.current) event.preventDefault();
    };
    window.addEventListener('touchmove', onTouchMove, {passive: false});
    return () => window.removeEventListener('touchmove', onTouchMove);
  }, []);

  return (
    <div ref={wrapRef} className={'id-canvas-layer is-' + cursorState}>
      <Canvas
        className="id-webgl-canvas"
        eventSource={eventTarget}
        eventPrefix="client"
        frameloop={inView ? 'always' : 'demand'}
        camera={{position: [0, 0.02, 7.55], fov: 34}}
        dpr={typeof window !== 'undefined' && (window.innerWidth <= 768 || (navigator.hardwareConcurrency || 8) <= 4) ? [1, 1.25] : [1, 1.4]}
        gl={{alpha: true, antialias: true, powerPreference: 'default', toneMapping: THREE.NoToneMapping}}
        onCreated={({gl}) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.domElement.setAttribute('aria-hidden', 'true');
          gl.domElement.addEventListener('webglcontextlost', e => {
            e.preventDefault();
            onUnavailable?.();
          });
        }}
      >
        <CameraFrustumSync wrapRef={wrapRef} />
        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]} interpolate timeStep={1 / 60}>
            <LanyardBadgeScene
              onReady={onReady}
              controllerRef={controllerRef}
              onCursorChange={setCursorState}
              draggingRef={draggingRef}
              soundEngine={soundEngine}
            />
          </Physics>
        </Suspense>
      </Canvas>
    </div>
  );
}
