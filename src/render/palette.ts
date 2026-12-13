export const SEPIA = {
  ink: '#211710',
  inkSoft: '#493727',
  paper: '#e3d4b4',
  paperLight: '#f4ead2',
  paperDark: '#c5af85',
  sepiaDeep: '#160f0a',
  rose: '#f8f2e4',
  flame: '#d14f2b',
  gold: '#cfa045',
  sea: '#546d67',
  seaDeep: '#2e413d',
  ghost: '#dce6e0',
  blood: '#8d2d24',
};

let paperCanvas: HTMLCanvasElement | null = null;

export function getPaperOverlay(w: number, h: number): HTMLCanvasElement {
  if (paperCanvas && paperCanvas.width === w && paperCanvas.height === h) {
    return paperCanvas;
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Soft watercolor tea-stain & foxing blotches
  const stains = [
    [w * 0.08, h * 0.1, 185],
    [w * 0.92, h * 0.88, 225],
    [w * 0.88, h * 0.12, 150],
    [w * 0.12, h * 0.9, 175],
    [w * 0.5, h * 0.04, 140],
  ];
  for (const [sx, sy, sr] of stains) {
    const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, sr);
    g.addColorStop(0, 'rgba(92, 62, 32, 0.12)');
    g.addColorStop(1, 'rgba(92, 62, 32, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }

  // Fine copperplate horizontal engraving lines along top & bottom vignette margins
  ctx.strokeStyle = 'rgba(33, 23, 16, 0.065)';
  ctx.lineWidth = 1;
  for (let y = 12; y < h - 12; y += 5) {
    const edgeFactor = Math.min(y / 85, (h - y) / 85, 1);
    if (edgeFactor < 1) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(w - 12, y);
      ctx.stroke();
    }
  }

  // Fine parchment fibers, foxing specks & stipple engraving grain
  for (let i = 0; i < 7200; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const alpha = Math.random() * 0.052;
    ctx.fillStyle =
      Math.random() > 0.45
        ? `rgba(38, 24, 12, ${alpha})`
        : `rgba(255, 248, 232, ${alpha})`;
    ctx.fillRect(x, y, Math.random() > 0.82 ? 3.5 : 1.5, 1.3);
  }

  // Aged sepia vignette
  const grad = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.34,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.68
  );
  grad.addColorStop(0, 'rgba(28, 18, 10, 0)');
  grad.addColorStop(0.74, 'rgba(24, 15, 8, 0.16)');
  grad.addColorStop(1, 'rgba(18, 11, 6, 0.5)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Cream-sepia vintage postcard outer margin + engraved double rule
  ctx.strokeStyle = 'rgba(244, 234, 210, 0.22)';
  ctx.lineWidth = 7;
  ctx.strokeRect(3.5, 3.5, w - 7, h - 7);

  ctx.strokeStyle = 'rgba(33, 23, 16, 0.62)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.strokeStyle = 'rgba(207, 160, 69, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Victorian engraved corner rosettes
  const corners = [
    [16, 16, 1, 1],
    [w - 16, 16, -1, 1],
    [16, h - 16, 1, -1],
    [w - 16, h - 16, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.strokeStyle = 'rgba(207, 160, 69, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 22);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 22, cy);
    ctx.stroke();

    // Tiny engraved corner diamond
    ctx.fillStyle = 'rgba(207, 160, 69, 0.6)';
    ctx.beginPath();
    ctx.moveTo(cx + dx * 5, cy + dy * 2);
    ctx.lineTo(cx + dx * 8, cy + dy * 5);
    ctx.lineTo(cx + dx * 5, cy + dy * 8);
    ctx.lineTo(cx + dx * 2, cy + dy * 5);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle authentic 1908 engraved Postmark & Postage Stamp in bottom-right corner
  drawVintagePostmark(ctx, w - 92, h - 56);

  paperCanvas = c;
  return c;
}

function drawVintagePostmark(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.translate(x, y);

  // Perforated vintage stamp rectangle
  ctx.strokeStyle = SEPIA.paperLight;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 2]);
  ctx.strokeRect(18, -22, 44, 52);
  ctx.setLineDash([]);
  ctx.strokeStyle = SEPIA.ink;
  ctx.strokeRect(21, -19, 38, 46);

  // Tiny engraved aeroplane inside stamp
  ctx.fillStyle = SEPIA.paperLight;
  ctx.beginPath();
  ctx.ellipse(40, 2, 11, 2.8, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(38, -5, 3, 14);
  ctx.font = 'bold 7px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('1908', 40, 22);

  // Circular rubber postmark cancellation + wavy lines
  ctx.strokeStyle = SEPIA.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-8, 4, 21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-8, 4, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = SEPIA.ink;
  ctx.font = 'bold 6.5px Georgia, serif';
  ctx.fillText('OVER THE SEA', -8, 2);
  ctx.fillText('FEB 1908', -8, 10);

  for (let wv = -12; wv <= 12; wv += 6) {
    ctx.beginPath();
    ctx.moveTo(14, wv + 4);
    ctx.quadraticCurveTo(26, wv, 38, wv + 4);
    ctx.quadraticCurveTo(50, wv + 8, 62, wv + 4);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPostcardFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number
): void {
  ctx.drawImage(getPaperOverlay(w, h), 0, 0);

  // Subtle vintage film dust & hairlines
  const seed = Math.floor(time * 7);
  ctx.fillStyle = 'rgba(36, 26, 18, 0.13)';
  for (let i = 0; i < 6; i++) {
    const rx = ((seed * 9301 + i * 49297) % 233280) / 233280;
    const ry = ((seed * 49297 + i * 9301) % 233280) / 233280;
    ctx.fillRect(rx * w, ry * h, 1.5, 1.5);
  }
}

export function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colorInner: string,
  colorOuter = 'rgba(0,0,0,0)'
): void {
  const g = ctx.createRadialGradient(x, y, 2, x, y, radius);
  g.addColorStop(0, colorInner);
  g.addColorStop(1, colorOuter);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawHatching(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  step = 6,
  alpha = 0.14
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = `rgba(33, 23, 16, ${alpha})`;
  ctx.lineWidth = 1;
  for (let i = -h; i < w + h; i += step) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i - h * 0.6, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWoodcutShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(26, 17, 10, 0.2)';
  ctx.fill();
  ctx.clip();
  // Engraved parallel woodcut shading lines inside the shadow!
  ctx.strokeStyle = 'rgba(33, 23, 16, 0.38)';
  ctx.lineWidth = 1;
  for (let lx = x - rx - ry; lx <= x + rx + ry; lx += 4) {
    ctx.beginPath();
    ctx.moveTo(lx, y - ry);
    ctx.lineTo(lx - ry * 0.9, y + ry);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEngravedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill = 'rgba(24, 17, 12, 0.95)',
  stroke = '#c9b48c'
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.stroke();

  // Inner antique broadsheet hairline rule
  ctx.strokeStyle = 'rgba(207, 160, 69, 0.38)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);

  // Four corner engraving diamond pips
  ctx.fillStyle = SEPIA.gold;
  const pts = [
    [x + 8, y + 8],
    [x + w - 8, y + 8],
    [x + 8, y + h - 8],
    [x + w - 8, y + h - 8],
  ];
  for (const [px, py] of pts) {
    ctx.beginPath();
    ctx.moveTo(px, py - 3);
    ctx.lineTo(px + 3, py);
    ctx.lineTo(px, py + 3);
    ctx.lineTo(px - 3, py);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
