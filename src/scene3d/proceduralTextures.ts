import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

export function createAsphaltTexture(repeatX = 2, repeatY = 24): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#3b4252';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle deterministic micro-aggregate grain
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(15,23,42,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Slight tire wear tracks
  ctx.fillStyle = 'rgba(15,23,42,0.12)';
  ctx.fillRect(46, 0, 34, 256);
  ctx.fillRect(176, 0, 34, 256);

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createTomareRoadDecalTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 66px "Noto Sans TC", "Yu Gothic", sans-serif';
  ctx.fillText('止', 128, 50);
  ctx.fillText('ま', 128, 128);
  ctx.fillText('れ', 128, 206);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createCrosswalkDiamondTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 256);
  ctx.clearRect(0, 0, 128, 256);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(64, 18);
  ctx.lineTo(112, 128);
  ctx.lineTo(64, 238);
  ctx.lineTo(16, 128);
  ctx.closePath();
  ctx.stroke();

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createTomareSignTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Outer white triangle
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(14, 24);
  ctx.lineTo(242, 24);
  ctx.lineTo(128, 234);
  ctx.closePath();
  ctx.fill();

  // Inner red triangle
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(28, 34);
  ctx.lineTo(228, 34);
  ctx.lineTo(128, 218);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px "Noto Sans TC", "Yu Gothic", sans-serif';
  ctx.fillText('止まれ', 128, 76);
  ctx.font = '800 22px sans-serif';
  ctx.fillText('STOP', 128, 120);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createBuildingFacadeTexture(variant: 'commercial' | 'residential'): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);

  if (variant === 'commercial') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      const y = 14 + row * 62;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, y + 46, 256, 6);
      for (let col = 0; col < 4; col++) {
        const x = 14 + col * 60;
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, y, 44, 38);
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(x + 3, y + 3, 38, 14);
      }
    }
  } else {
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      const y = 12 + row * 62;
      // Balcony slab + railing
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(8, y + 36, 240, 12);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(8, y + 26, 240, 4);
      for (let col = 0; col < 3; col++) {
        const x = 18 + col * 78;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y, 58, 28);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 3, y + 3, 24, 22);
      }
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createShopSignTexture(lines: readonly string[], bg: string, fg: string): CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 118, 246);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 40px "Noto Sans TC", "Yu Gothic", sans-serif';
  const step = 216 / Math.max(1, lines.length);
  lines.forEach((ch, idx) => {
    ctx.fillText(ch, 64, 24 + step * (idx + 0.5));
  });

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createOverheadBlueSignTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 192);
  ctx.fillStyle = '#005bac';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 34px "Noto Sans TC", "Yu Gothic", sans-serif';
  ctx.fillText('↑  新宿・渋谷', 256, 54);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Shinjuku / Shibuya', 256, 86);

  ctx.font = 'bold 28px "Noto Sans TC", "Yu Gothic", sans-serif';
  ctx.fillText('← 駅前', 132, 134);
  ctx.fillText('国道246 →', 378, 134);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createArrowLensTexture(dir: 'left' | 'straight' | 'right'): CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 64);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 64, 64);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(32, 32, 27, 0, Math.PI * 2);
  ctx.fillStyle = '#0a121f';
  ctx.fill();

  ctx.save();
  ctx.translate(32, 32);
  if (dir === 'left') ctx.rotate(-Math.PI / 2);
  else if (dir === 'right') ctx.rotate(Math.PI / 2);

  // Draw crisp upward arrow (rotated per direction)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(15, -4);
  ctx.lineTo(6, -4);
  ctx.lineTo(6, 19);
  ctx.lineTo(-6, 19);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-15, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createNavScreenTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 160);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 160);

  // Grid streets
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  for (let x = 24; x < 256; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 160);
    ctx.stroke();
  }
  for (let y = 24; y < 160; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Highlighted left-side route
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(116, 150);
  ctx.lineTo(116, 46);
  ctx.stroke();

  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(116, 22);
  ctx.lineTo(132, 50);
  ctx.lineTo(100, 50);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('左側通行 NAVI', 242, 28);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}
