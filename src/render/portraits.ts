import { PortraitId } from '../types';
import { SEPIA, drawGlow, drawHatching } from './palette';
import { drawEnemyPortrait, drawTwoHeadedBoy } from './sprites';

export function drawDialoguePortrait(
  ctx: CanvasRenderingContext2D,
  portrait: PortraitId,
  x: number,
  y: number,
  size: number,
  time: number
): void {
  ctx.save();

  // Ornate vintage brass-and-parchment portrait frame
  const bgGrad = ctx.createRadialGradient(
    x + size / 2,
    y + size / 2,
    8,
    x + size / 2,
    y + size / 2,
    size * 0.7
  );
  bgGrad.addColorStop(0, '#463424');
  bgGrad.addColorStop(1, '#1d140d');
  ctx.fillStyle = bgGrad;
  ctx.strokeStyle = SEPIA.gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 4);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, size - 6, size - 6, 3);
  ctx.clip();

  // Subtle engraving hatching in portrait background
  drawHatching(ctx, x, y, size, size, 7, 0.14);

  const cx = x + size / 2;
  const cy = y + size / 2;

  if (portrait === 'boy') {
    drawGlow(ctx, cx, cy, 38, 'rgba(207, 160, 69, 0.22)');
    drawTwoHeadedBoy(ctx, cx, cy + 18, time * 0.45, 'down', 1.85);
  } else if (
    portrait === 'rattlesnake' ||
    portrait === 'flying_machine' ||
    portrait === 'drum_woman' ||
    portrait === 'burning_piano' ||
    portrait === 'shadow_1945' ||
    portrait === 'communist_daughter'
  ) {
    drawGlow(ctx, cx, cy, 42, 'rgba(207, 160, 69, 0.16)');
    drawEnemyPortrait(ctx, portrait, cx, cy + 6, 0.58, time, false);
  } else if (portrait === 'anna') {
    // Respectful 1940s sepia heirloom portrait inspired by Anne Frank
    drawGlow(ctx, cx, cy - 4, 46, 'rgba(250, 242, 212, 0.36)');

    // Wavy dark shoulder-length hair (back silhouette)
    ctx.fillStyle = '#2b1d14';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, 29, 31, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1940s knitted cardigan shoulders
    ctx.fillStyle = '#8b7964';
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy + 42, 31, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White Peter Pan blouse collar
    ctx.fillStyle = '#faf3e2';
    ctx.beginPath();
    ctx.ellipse(cx - 8, cy + 16, 10, 5, 0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, cy + 16, 10, 5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face (oval, warm sepia parchment lighting)
    const fGrad = ctx.createRadialGradient(cx - 4, cy - 12, 3, cx, cy - 6, 24);
    fGrad.addColorStop(0, '#fbf3df');
    fGrad.addColorStop(1, '#dec9a4');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 7, 19, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iconic side-parted wavy dark bangs framing her forehead & cheeks
    ctx.fillStyle = '#2b1d14';
    ctx.beginPath();
    ctx.moveTo(cx - 21, cy - 8);
    ctx.quadraticCurveTo(cx - 22, cy - 29, cx - 2, cy - 30);
    ctx.quadraticCurveTo(cx + 22, cy - 29, cx + 22, cy - 6);
    ctx.quadraticCurveTo(cx + 18, cy - 17, cx + 6, cy - 22);
    ctx.quadraticCurveTo(cx - 8, cy - 23, cx - 18, cy - 11);
    ctx.closePath();
    ctx.fill();

    // Expressive dark eyes & delicate eyebrows
    ctx.strokeStyle = '#332217';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 14);
    ctx.quadraticCurveTo(cx - 7.5, cy - 16.5, cx - 3.5, cy - 14.5);
    ctx.moveTo(cx + 3.5, cy - 14.5);
    ctx.quadraticCurveTo(cx + 7.5, cy - 16.5, cx + 12, cy - 14);
    ctx.stroke();

    ctx.fillStyle = '#22150d';
    ctx.beginPath();
    ctx.ellipse(cx - 7.5, cy - 9, 3, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 7.5, cy - 9, 3, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tiny warm catchlights in her eyes
    ctx.fillStyle = '#faf3e2';
    ctx.beginPath();
    ctx.arc(cx - 8.3, cy - 9.8, 0.9, 0, Math.PI * 2);
    ctx.arc(cx + 6.7, cy - 9.8, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Gentle nose & iconic warm hopeful smile
    ctx.strokeStyle = 'rgba(58, 40, 26, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx - 1, cy - 2);
    ctx.stroke();

    ctx.strokeStyle = '#4f2f22';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy + 1.5, 6.5, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Small white rose pin in her hair
    ctx.fillStyle = SEPIA.rose;
    ctx.strokeStyle = SEPIA.inkSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx - 19, cy - 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Corner of her plaid cloth-bound diary held at bottom-right
    ctx.fillStyle = '#9d4335';
    ctx.fillRect(cx + 12, cy + 20, 18, 20);
    ctx.strokeStyle = '#efe5cf';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy + 27);
    ctx.lineTo(cx + 30, cy + 27);
    ctx.moveTo(cx + 21, cy + 20);
    ctx.lineTo(cx + 21, cy + 40);
    ctx.stroke();
    ctx.strokeStyle = SEPIA.ink;
    ctx.strokeRect(cx + 12, cy + 20, 18, 20);
  } else if (portrait === 'goldaline' || portrait === 'spanish_boy') {
    const isBoy = portrait === 'spanish_boy';
    drawGlow(
      ctx,
      cx,
      cy - 4,
      44,
      isBoy ? 'rgba(248, 240, 210, 0.35)' : 'rgba(196, 224, 214, 0.3)'
    );
    ctx.fillStyle = isBoy ? '#5c4632' : '#4a5450';
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isBoy ? 'rgba(248, 242, 226, 0.92)' : 'rgba(206, 224, 216, 0.88)';
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 40, 30, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f6ecd6';
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isBoy ? SEPIA.gold : SEPIA.ink;
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 9, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy - 9, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = SEPIA.inkSoft;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 5, 0.25, Math.PI - 0.25);
    ctx.stroke();
  } else if (portrait === 'brass') {
    ctx.fillStyle = '#3b2b1e';
    ctx.beginPath();
    ctx.arc(cx - 6, cy + 36, 28, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#efe2c6';
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx - 8, cy - 6, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Vintage cap
    ctx.fillStyle = '#2a1d13';
    ctx.fillRect(cx - 25, cy - 22, 34, 8);
    // Gleaming horn
    const hGrad = ctx.createLinearGradient(cx + 4, cy - 16, cx + 36, cy + 12);
    hGrad.addColorStop(0, '#f3d47d');
    hGrad.addColorStop(1, '#9d6f24');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - 2);
    ctx.lineTo(cx + 36, cy - 16);
    ctx.lineTo(cx + 36, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (portrait === 'radio') {
    drawGlow(ctx, cx, cy, 42, 'rgba(207, 160, 69, 0.28)');
    ctx.fillStyle = '#624730';
    ctx.strokeStyle = SEPIA.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 30, cy - 18, 60, 38, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0cc75';
    ctx.fillRect(cx - 22, cy - 10, 30, 14);
    ctx.strokeStyle = SEPIA.flame;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const nx = cx - 20 + ((Math.sin(time * 2.5) + 1) / 2) * 26;
    ctx.moveTo(nx, cy - 10);
    ctx.lineTo(nx, cy + 4);
    ctx.stroke();
  } else {
    drawGlow(ctx, cx, cy, 38, 'rgba(244, 234, 210, 0.2)');
    ctx.fillStyle = '#f2e8cf';
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 22, cy - 27, 44, 54);
    ctx.strokeRect(cx - 22, cy - 27, 44, 54);
    ctx.fillStyle = SEPIA.inkSoft;
    for (let i = -16; i <= 16; i += 7) {
      ctx.fillRect(cx - 14, cy + i, i % 2 === 0 ? 28 : 22, 1.8);
    }
  }

  ctx.restore();

  // Inner brass corner ticks
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 234, 210, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 4, y + 4, size - 8, size - 8);
  ctx.restore();
}
