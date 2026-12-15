function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawSteppedNavyFooter(ctx, w, h) {
  const topY = h * 0.642;
  const dropY = h * 0.712;
  const kneeStart = w * 0.605;
  const kneeMid1 = w * 0.692;
  const kneeMid2 = w * 0.725;
  const kneeEnd = w * 0.808;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, topY);
  ctx.lineTo(kneeStart, topY);
  ctx.bezierCurveTo(kneeMid1, topY, kneeMid2, dropY, kneeEnd, dropY);
  ctx.lineTo(w, dropY);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = '#0F243E';
  ctx.fill();

  // Subtle editorial studio depth gradient on navy lower band
  const navGrad = ctx.createLinearGradient(0, topY, w, h);
  navGrad.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
  navGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  navGrad.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = navGrad;
  ctx.fill();

  // Crisp Champagne Gold contour accent
  ctx.beginPath();
  ctx.moveTo(0, topY);
  ctx.lineTo(kneeStart, topY);
  ctx.bezierCurveTo(kneeMid1, topY, kneeMid2, dropY, kneeEnd, dropY);
  ctx.lineTo(w, dropY);
  ctx.strokeStyle = '#C5A25D';
  ctx.lineWidth = Math.round(w * 0.0125);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

export async function createFrontCardTexture(THREE, portraitSrc = '/assets/profile/rahmawan-card.jpg') {
  const scale = 0.75;
  const w = 1024;
  const h = 1556;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  if (document.fonts?.ready) {
    try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]); } catch { /* ignore */ }
  }

  // Crisp Pure White PVC card face (actual slot hole is pierced in 3D geometry!)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // Portrait photo framed edge-to-edge cleanly into the navy band
  try {
    const img = await loadImage(portraitSrc);
    const drawW = w * 0.96;
    const drawH = (img.naturalHeight / img.naturalWidth) * drawW;
    const drawX = (w - drawW) / 2;
    const drawY = h * 0.66 - drawH * 0.85;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } catch {
    // Graceful fallback if portrait fails to decode
  }

  drawSteppedNavyFooter(ctx, w, h);

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 98px "__Plus_Jakarta_Sans_e12b3c", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Hans', w * 0.085, h * 0.778);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createBackCardTexture(THREE) {
  const scale = 0.75;
  const w = 1024;
  const h = 1556;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // Deep Navy satin backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#132C4B');
  bg.addColorStop(0.55, '#0F243E');
  bg.addColorStop(1, '#09182B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Thin Champagne Gold inset hairline border
  const inset = 68;
  ctx.strokeStyle = 'rgba(197, 162, 93, 0.38)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(inset, inset + 76, w - inset * 2, h - inset * 2 - 76, 26);
  ctx.stroke();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Gold horizontal accent rule
  ctx.fillStyle = '#C5A25D';
  ctx.fillRect(w / 2 - 52, h * 0.425, 104, 4);

  ctx.fillStyle = '#FDFBF7';
  ctx.font = '700 72px "__Plus_Jakarta_Sans_e12b3c", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.letterSpacing = '12px';
  ctx.fillText('HANS', w / 2, h * 0.488);

  const wordWidth = ctx.measureText('HANS').width;
  ctx.beginPath();
  ctx.arc(w / 2 + wordWidth / 2 + 18, h * 0.468, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#C5A25D';
  ctx.fill();

  // Role eyebrow
  ctx.letterSpacing = '4px';
  ctx.fillStyle = '#C5A25D';
  ctx.font = '600 24px "__Plus_Jakarta_Sans_e12b3c", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('ADMINISTRATION · AI-NATIVE FULL STACK DEV', w / 2, h * 0.548);

  // Footer hairline & caption
  ctx.fillStyle = 'rgba(197, 162, 93, 0.3)';
  ctx.fillRect(w * 0.22, h * 0.80, w * 0.56, 2);

  ctx.letterSpacing = '2px';
  ctx.fillStyle = 'rgba(253, 251, 247, 0.78)';
  ctx.font = '500 25px "__Plus_Jakarta_Sans_e12b3c", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('halo@itshans.dev · itshans.dev', w / 2, h * 0.855);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createWovenLanyardTexture(THREE) {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich Deep Navy woven strap base
  const base = ctx.createLinearGradient(0, 0, w, 0);
  base.addColorStop(0, '#081424');
  base.addColorStop(0.16, '#122947');
  base.addColorStop(0.5, '#1B3A62');
  base.addColorStop(0.84, '#102542');
  base.addColorStop(1, '#071220');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Crisp woven herringbone / grosgrain horizontal ribs
  for (let y = 0; y < h; y += 5) {
    ctx.fillStyle = y % 10 === 0 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(0, y, w, 2.5);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 2;
  for (let x = 12; x < w; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Woven edge seams
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(0, 0, 12, h);
  ctx.fillRect(w - 12, 0, 12, h);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 2.4);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function createShadowTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  grad.addColorStop(0, 'rgba(15, 36, 62, 0.24)');
  grad.addColorStop(0.55, 'rgba(15, 36, 62, 0.09)');
  grad.addColorStop(1, 'rgba(15, 36, 62, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
