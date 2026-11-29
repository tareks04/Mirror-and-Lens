import * as THREE from 'three';

/**
 * Generates a high-contrast calibrated centimeter ruler texture for the optical bench rail.
 */
export function createBenchRulerTexture(
  benchLengthCm: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 2048;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Dark anodized slate-metal base
  ctx.fillStyle = '#182234';
  ctx.fillRect(0, 0, width, height);

  // Subtle brushed horizontal lines
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Center optical zero line
  const halfCm = benchLengthCm / 2;
  const cmToPx = (cm: number) => ((cm + halfCm) / benchLengthCm) * width;

  // Border bevel lines
  ctx.fillStyle = '#293750';
  ctx.fillRect(0, 0, width, 10);
  ctx.fillRect(0, height - 10, width, 10);

  // Tick marks every 2 cm, major ticks every 10 cm
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let cm = -Math.floor(halfCm); cm <= Math.floor(halfCm); cm += 2) {
    const x = cmToPx(cm);
    const isZero = cm === 0;
    const isMajor = cm % 10 === 0;

    ctx.strokeStyle = isZero ? '#38bdf8' : isMajor ? '#94a3b8' : '#475569';
    ctx.lineWidth = isZero ? 4 : isMajor ? 2.5 : 1.5;

    const tickLen = isZero ? 72 : isMajor ? 52 : 26;

    // Top edge ticks
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x, 10 + tickLen);
    ctx.stroke();

    // Bottom edge ticks
    ctx.beginPath();
    ctx.moveTo(x, height - 10);
    ctx.lineTo(x, height - 10 - tickLen);
    ctx.stroke();

    if (isMajor) {
      ctx.fillStyle = isZero ? '#38bdf8' : '#cbd5e1';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      const label = cm === 0 ? '0' : `${Math.abs(cm)}`;
      ctx.fillText(label, x, height / 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a subtle radial contact-shadow disc texture for grounding props on the lab floor.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(3, 7, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(3, 7, 18, 0.28)');
  grad.addColorStop(1, 'rgba(3, 7, 18, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a procedural brushed metal grayscale bump/roughness map.
 */
export function createBrushedMetalMap(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const v = 110 + Math.floor(Math.sin(y * 1.7) * 14 + (y % 5) * 4);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a crisp 3D billboard sprite badge for focal points (F, 2F, C) and object/image markers.
 */
export function createBadgeTexture(
  text: string,
  accentColor: string,
  bgColor = 'rgba(15, 23, 42, 0.92)'
): THREE.CanvasTexture {
  const width = 320;
  const height = 96;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Rounded badge rect
  const pad = 8;
  const r = 18;
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(width - pad - r, pad);
  ctx.quadraticCurveTo(width - pad, pad, width - pad, pad + r);
  ctx.lineTo(width - pad, height - pad - r);
  ctx.quadraticCurveTo(width - pad, height - pad, width - pad - r, height - pad);
  ctx.lineTo(pad + r, height - pad);
  ctx.quadraticCurveTo(pad, height - pad, pad, height - pad - r);
  ctx.lineTo(pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 38px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
