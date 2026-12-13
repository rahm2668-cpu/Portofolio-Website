import * as THREE from 'three';

function makeRoundedRectShape(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function addSlotHole(shape, slotW, slotH, centerY) {
  const hole = new THREE.Path();
  const r = slotH / 2;
  const left = -slotW / 2;
  const right = slotW / 2;
  const bottom = centerY - r;
  const top = centerY + r;
  hole.moveTo(left + r, bottom);
  hole.lineTo(right - r, bottom);
  hole.absarc(right - r, centerY, r, -Math.PI / 2, Math.PI / 2, false);
  hole.lineTo(left + r, top);
  hole.absarc(left + r, centerY, r, Math.PI / 2, (Math.PI * 3) / 2, false);
  shape.holes.push(hole);
}

/**
 * Builds crisp beveled 3D PVC card geometries with a real pierced oblong lanyard slot
 * and exact normalized UVs on both front & back faces (unmirrored on backside!).
 */
export function buildPiercedCardGeometries({w, h, r = 0.095, depth = 0.028, pierced = true}) {
  const bevel = 0.0055;
  const slotW = w * 0.205;
  const slotH = h * 0.027;
  const slotY = h / 2 - h * 0.056;

  const bodyShape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, Math.max(0.02, r - bevel));
  if (pierced) addSlotHole(bodyShape, slotW, slotH, slotY);

  const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 18,
  });
  bodyGeom.translate(0, 0, -depth / 2);

  const faceShape = makeRoundedRectShape(w - bevel * 1.4, h - bevel * 1.4, Math.max(0.02, r - bevel));
  if (pierced) addSlotHole(faceShape, slotW * 0.98, slotH * 0.96, slotY);

  const createNormalizedFace = () => {
    const geom = new THREE.ShapeGeometry(faceShape, 18);
    const pos = geom.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = (pos.getX(i) + w / 2) / w;
      uv[i * 2 + 1] = (pos.getY(i) + h / 2) / h;
    }
    geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return geom;
  };

  const frontGeom = createNormalizedFace();
  const backGeom = createNormalizedFace();
  const faceZ = depth / 2 + bevel + 0.0012;

  return {bodyGeom, frontGeom, backGeom, faceZ, slotY};
}

/**
 * Builds a thickened curved 3D lanyard ribbon buffer geometry updated smoothly every frame.
 */
export function createRibbonGeometry(segments = 32) {
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const v = i / segments;
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = v;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = v;
    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}
