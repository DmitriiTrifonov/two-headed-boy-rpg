import { EnemyId, WorldObject } from '../types';
import { SEPIA, drawGlow, drawHatching, drawWoodcutShadow } from './palette';

function drawRose(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  // Leaves
  ctx.fillStyle = '#4f644a';
  ctx.beginPath();
  ctx.ellipse(-r * 0.85, r * 0.3, r * 0.65, r * 0.3, -0.5, 0, Math.PI * 2);
  ctx.ellipse(r * 0.85, r * 0.3, r * 0.65, r * 0.3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Outer petals
  ctx.fillStyle = SEPIA.rose;
  ctx.strokeStyle = SEPIA.inkSoft;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Spiral center
  ctx.fillStyle = '#e7d7b8';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = SEPIA.inkSoft;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0.4, Math.PI * 1.8);
  ctx.stroke();
  ctx.restore();
}

export function drawTwoHeadedBoy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  walkTime: number,
  facing: 'down' | 'up' | 'left' | 'right',
  scale = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = Math.sin(walkTime * 9) * 1.8;
  const legSwing = Math.sin(walkTime * 9) * 4.5;
  const blink = Math.sin(walkTime * 0.9 + 1.2) > 0.96;

  // Soft warm ambient halo from the needle in his heart
  drawGlow(ctx, 0, -2 + bob, 26, 'rgba(207, 160, 69, 0.22)');

  // Woodcut cross-hatched ground shadow
  drawWoodcutShadow(ctx, 0, 21, 16, 6.5);

  // Fluttering vintage scarf behind coat
  ctx.fillStyle = '#8b4332';
  ctx.strokeStyle = SEPIA.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const scarfDir = facing === 'right' ? -1 : 1;
  ctx.moveTo(scarfDir * 4, -8 + bob);
  ctx.quadraticCurveTo(
    scarfDir * (14 + Math.sin(walkTime * 7) * 3),
    -4 + bob,
    scarfDir * (18 + Math.cos(walkTime * 7) * 2),
    5 + bob
  );
  ctx.lineTo(scarfDir * 11, 7 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Legs + Sunday shoes
  ctx.strokeStyle = SEPIA.ink;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 9);
  ctx.lineTo(-6 - legSwing * 0.5, 19);
  ctx.moveTo(5, 9);
  ctx.lineTo(6 + legSwing * 0.5, 19);
  ctx.stroke();

  ctx.fillStyle = SEPIA.ink;
  ctx.beginPath();
  ctx.ellipse(-7 - legSwing * 0.5, 19.5, 4.8, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(7 + legSwing * 0.5, 19.5, 4.8, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vintage wool coat with watercolor gradient & buttons
  const coatGrad = ctx.createLinearGradient(-12, -10, 12, 12);
  coatGrad.addColorStop(0, '#624934');
  coatGrad.addColorStop(1, '#3b2b1e');
  ctx.fillStyle = coatGrad;
  ctx.strokeStyle = SEPIA.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -10 + bob);
  ctx.lineTo(10, -10 + bob);
  ctx.lineTo(13, 11 + bob);
  ctx.lineTo(-13, 11 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Coat lapel & brass buttons
  ctx.strokeStyle = 'rgba(244, 234, 210, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -10 + bob);
  ctx.lineTo(0, 10 + bob);
  ctx.stroke();

  // Singing needle glowing in his chest
  ctx.fillStyle = SEPIA.gold;
  ctx.beginPath();
  ctx.arc(0, -1 + bob, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9e6';
  ctx.beginPath();
  ctx.arc(-0.8, -1.8 + bob, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Brass radio satchel & antenna wire
  ctx.fillStyle = '#8b683b';
  ctx.strokeStyle = SEPIA.ink;
  ctx.lineWidth = 1.4;
  ctx.fillRect(8, 0 + bob, 8, 8);
  ctx.strokeRect(8, 0 + bob, 8, 8);
  ctx.strokeStyle = SEPIA.inkSoft;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(12, 0 + bob);
  ctx.lineTo(17, -14 + bob);
  ctx.stroke();
  ctx.fillStyle = SEPIA.gold;
  ctx.beginPath();
  ctx.arc(17, -14 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Two expressive heads with ink shading & soft blush
  const headOffset = facing === 'left' ? -2.2 : facing === 'right' ? 2.2 : 0;
  [-6.5, 6.5].forEach((hx, idx) => {
    const hy = -18 + bob + (idx === 0 ? -1.2 : 1);
    const faceGrad = ctx.createRadialGradient(hx - 2, hy - 2, 1, hx, hy, 10);
    faceGrad.addColorStop(0, '#f7eed9');
    faceGrad.addColorStop(1, '#d8c39d');
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(hx + headOffset * 0.4, hy, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Swept vintage hair
    ctx.fillStyle = '#2d2016';
    ctx.beginPath();
    ctx.arc(hx + headOffset * 0.4, hy - 3.2, 7.6, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(hx + (idx === 0 ? -4 : 4), hy - 6, hx + headOffset * 0.4 - 7, hy - 2);
    ctx.fill();

    if (facing !== 'up') {
      // Soft sepia cheek blush
      ctx.fillStyle = 'rgba(186, 98, 74, 0.25)';
      ctx.beginPath();
      ctx.arc(hx - 4 + headOffset, hy + 2.2, 2.2, 0, Math.PI * 2);
      ctx.arc(hx + 4 + headOffset, hy + 2.2, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = SEPIA.ink;
      if (blink) {
        ctx.fillRect(hx - 3.5 + headOffset, hy - 0.5, 2.8, 1);
        ctx.fillRect(hx + 1 + headOffset, hy - 0.5, 2.8, 1);
      } else {
        ctx.beginPath();
        ctx.arc(hx - 2.4 + headOffset, hy - 0.5, 1.4, 0, Math.PI * 2);
        ctx.arc(hx + 2.4 + headOffset, hy - 0.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle mouth (left head wistful, right head gentle smile)
      ctx.strokeStyle = SEPIA.inkSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (idx === 0) {
        ctx.moveTo(hx - 1.5 + headOffset, hy + 3.5);
        ctx.lineTo(hx + 1.5 + headOffset, hy + 3.5);
      } else {
        ctx.arc(hx + headOffset, hy + 2.5, 2, 0.2, Math.PI - 0.2);
      }
      ctx.stroke();
    }
  });

  ctx.restore();
}

export function drawWorldObject(
  ctx: CanvasRenderingContext2D,
  obj: WorldObject,
  time: number,
  resolved: boolean
): void {
  const cx = obj.x + obj.w / 2;
  const cy = obj.y + obj.h / 2;
  const floatY = obj.floating ? Math.sin(time * 2.4 + obj.x * 0.05) * 4.5 : 0;

  ctx.save();
  ctx.translate(cx, cy + floatY);

  // Woodcut cross-hatched ground shadow for grounded props
  if (!obj.floating) {
    drawWoodcutShadow(ctx, 0, obj.h * 0.44, obj.w * 0.48, 7.5);
  }

  switch (obj.sprite) {
    case 'glass_jar': {
      drawGlow(ctx, 0, -4, 34, 'rgba(220, 232, 224, 0.25)');
      const glassGrad = ctx.createLinearGradient(-16, -24, 16, 20);
      glassGrad.addColorStop(0, 'rgba(244, 248, 242, 0.55)');
      glassGrad.addColorStop(0.5, 'rgba(180, 204, 198, 0.26)');
      glassGrad.addColorStop(1, 'rgba(92, 118, 112, 0.4)');
      ctx.fillStyle = glassGrad;
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-17, -24, 34, 44, 7);
      ctx.fill();
      ctx.stroke();

      // Cork & brass lid
      ctx.fillStyle = '#8b6844';
      ctx.fillRect(-13, -31, 26, 8);
      ctx.strokeRect(-13, -31, 26, 8);
      drawHatching(ctx, -13, -31, 26, 8, 4, 0.22);

      // Specular highlight & crack
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -17);
      ctx.lineTo(-10, 12);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(33, 23, 16, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(4, -10);
      ctx.lineTo(10, -2);
      ctx.lineTo(6, 5);
      ctx.stroke();
      break;
    }

    case 'carrot_tower': {
      // Illustrated crooked wooden tower tumbling through vines & carrot flowers
      const woodGrad = ctx.createLinearGradient(-20, -38, 20, 32);
      woodGrad.addColorStop(0, '#856442');
      woodGrad.addColorStop(1, '#523b24');
      ctx.fillStyle = woodGrad;
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-16, -38);
      ctx.lineTo(18, -34);
      ctx.lineTo(22, 34);
      ctx.lineTo(-20, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawHatching(ctx, -18, -34, 38, 66, 7, 0.16);

      // Arched attic window
      ctx.fillStyle = '#251a12';
      ctx.beginPath();
      ctx.arc(0, -14, 7, Math.PI, Math.PI * 2);
      ctx.lineTo(7, -2);
      ctx.lineTo(-7, -2);
      ctx.closePath();
      ctx.fill();
      drawGlow(ctx, 0, -10, 14, 'rgba(235, 195, 110, 0.35)');

      // Delicate Queen Anne's Lace / Carrot Flowers blooming around tower
      const blooms = [
        [-20, -36, 7],
        [4, -42, 8],
        [20, -26, 6.5],
        [-22, 4, 6],
        [21, 14, 7],
      ];
      for (const [fx, fy, fr] of blooms) {
        drawRose(ctx, fx, fy, fr);
      }
      break;
    }

    case 'radio_bench': {
      drawGlow(ctx, 0, -4, 42, 'rgba(207, 160, 69, 0.28)');
      const wood = ctx.createLinearGradient(-26, -14, 26, 14);
      wood.addColorStop(0, '#785739');
      wood.addColorStop(1, '#432e1d');
      ctx.fillStyle = wood;
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-25, -14, 50, 28, 4);
      ctx.fill();
      ctx.stroke();

      // Warm backlit glass frequency dial
      const dialGrad = ctx.createLinearGradient(-18, -8, 6, 4);
      dialGrad.addColorStop(0, '#f3d17c');
      dialGrad.addColorStop(1, '#c48d36');
      ctx.fillStyle = dialGrad;
      ctx.fillRect(-18, -8, 26, 12);
      ctx.strokeRect(-18, -8, 26, 12);

      // Tuning knobs
      ctx.fillStyle = '#2b1e14';
      ctx.beginPath();
      ctx.arc(15, -3, 4.2, 0, Math.PI * 2);
      ctx.arc(15, 7, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Pulley & weight antenna
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(16, -14);
      ctx.lineTo(20, -36);
      ctx.stroke();

      // Pulsing radio waves
      for (let i = 0; i < 2; i++) {
        const r = 6 + ((time * 16 + i * 10) % 20);
        ctx.strokeStyle = `rgba(207, 160, 69, ${Math.max(0, 1 - r / 26)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(20, -36, r, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.stroke();
      }
      break;
    }

    case 'drum_woman': {
      drawEnemyPortrait(ctx, 'drum_woman', 0, -4, 0.44, time, resolved);
      break;
    }

    case 'aeroplane_wreck': {
      // Illustrated vintage biplane with stitched canvas wings & propeller
      ctx.fillStyle = '#b49b72';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 11, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tail fin
      ctx.fillStyle = '#997f57';
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(-44, -16);
      ctx.lineTo(-26, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Stitched canvas wings
      const wingGrad = ctx.createLinearGradient(-12, -28, 12, 28);
      wingGrad.addColorStop(0, '#e9dab9');
      wingGrad.addColorStop(1, '#bfa67a');
      ctx.fillStyle = wingGrad;
      ctx.beginPath();
      ctx.roundRect(-11, -28, 20, 56, 4);
      ctx.fill();
      ctx.stroke();
      drawHatching(ctx, -11, -28, 20, 56, 8, 0.12);

      // Cockpit
      ctx.fillStyle = '#2c2017';
      ctx.beginPath();
      ctx.ellipse(-6, -2, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden propeller
      ctx.strokeStyle = '#3a2718';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(38, -16);
      ctx.lineTo(38, 16);
      ctx.stroke();
      break;
    }

    case 'falling_car': {
      const carGrad = ctx.createLinearGradient(-24, -18, 24, 14);
      carGrad.addColorStop(0, '#6e5744');
      carGrad.addColorStop(1, '#3b2d22');
      ctx.fillStyle = carGrad;
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-24, -8, 48, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-14, -19, 26, 13, 4);
      ctx.fill();
      ctx.stroke();
      // Window reflection
      ctx.fillStyle = 'rgba(216, 226, 220, 0.5)';
      ctx.fillRect(-10, -16, 10, 7);
      ctx.fillRect(2, -16, 7, 7);
      // Wheels
      ctx.fillStyle = SEPIA.ink;
      ctx.beginPath();
      ctx.arc(-14, 10, 6.5, 0, Math.PI * 2);
      ctx.arc(14, 10, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = SEPIA.paperDark;
      ctx.beginPath();
      ctx.arc(-14, 10, 2.5, 0, Math.PI * 2);
      ctx.arc(14, 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'circus_wheel': {
      drawGlow(ctx, 0, -10, 56, 'rgba(207, 160, 69, 0.2)');
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -10, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(207, 160, 69, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -10, 33, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + time * 0.32;
        const gx = Math.cos(ang) * 38;
        const gy = -10 + Math.sin(ang) * 38;
        ctx.strokeStyle = SEPIA.inkSoft;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        // Hanging gondola lantern
        ctx.fillStyle = i % 2 === 0 ? SEPIA.gold : SEPIA.flame;
        ctx.strokeStyle = SEPIA.ink;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(gx - 5, gy - 4, 10, 10, 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, 34);
      ctx.lineTo(0, -10);
      ctx.lineTo(24, 34);
      ctx.stroke();
      break;
    }

    case 'empty_bed': {
      // Antique iron bedframe + wrinkled linen sheets
      ctx.fillStyle = '#efe5cf';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-26, -15, 52, 30, 3);
      ctx.fill();
      ctx.stroke();
      // Folded quilt
      ctx.fillStyle = '#c8b490';
      ctx.fillRect(-4, -14, 29, 28);
      drawHatching(ctx, -4, -14, 29, 28, 5, 0.14);
      // Indentions in the sheets
      ctx.strokeStyle = 'rgba(33, 23, 16, 0.35)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(8, -2, 12, 5.5, 0.1, 0, Math.PI * 2);
      ctx.stroke();
      // Pillow & white rose
      ctx.fillStyle = '#f8f2e4';
      ctx.fillRect(-23, -11, 14, 22);
      ctx.strokeRect(-23, -11, 14, 22);
      drawRose(ctx, -16, 0, 5);
      break;
    }

    case 'burning_piano': {
      if (!resolved) {
        drawGlow(ctx, 0, -16, 54, 'rgba(209, 79, 43, 0.36)');
      }
      drawEnemyPortrait(ctx, 'burning_piano', 0, -2, 0.44, time, resolved);
      break;
    }

    case 'song_box': {
      const pulse = 0.75 + Math.sin(time * 4) * 0.25;
      drawGlow(ctx, 0, 0, 30 * pulse, 'rgba(207, 160, 69, 0.5)');
      const boxGrad = ctx.createLinearGradient(-14, -12, 14, 12);
      boxGrad.addColorStop(0, '#e8c46a');
      boxGrad.addColorStop(1, '#9d742c');
      ctx.fillStyle = boxGrad;
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -11, 28, 22, 3);
      ctx.fill();
      ctx.stroke();
      // Ribbon tie
      ctx.strokeStyle = SEPIA.rose;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.fillStyle = SEPIA.ink;
      ctx.font = 'bold 14px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText('♪', 0, 5);
      break;
    }

    case 'winter_coat_rack': {
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.lineTo(0, -22);
      ctx.moveTo(-10, 22);
      ctx.lineTo(10, 22);
      ctx.stroke();

      const coatG = ctx.createLinearGradient(-15, -14, 15, 16);
      coatG.addColorStop(0, '#624d3b');
      coatG.addColorStop(1, '#392c21');
      ctx.fillStyle = coatG;
      ctx.beginPath();
      ctx.moveTo(-12, -13);
      ctx.lineTo(12, -13);
      ctx.lineTo(16, 15);
      ctx.lineTo(-16, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawHatching(ctx, -14, -12, 28, 26, 6, 0.16);
      break;
    }

    case 'newspaper': {
      ctx.rotate(Math.sin(time * 2.2) * 0.12);
      ctx.fillStyle = '#f3ead4';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-15, -11, 30, 22);
      ctx.strokeRect(-15, -11, 30, 22);
      ctx.fillStyle = SEPIA.ink;
      ctx.font = 'bold 6px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText('1929', 0, -4);
      ctx.fillStyle = SEPIA.inkSoft;
      ctx.fillRect(-11, 0, 22, 1.8);
      ctx.fillRect(-11, 4, 16, 1.8);
      ctx.fillRect(-11, 8, 19, 1.8);
      break;
    }

    case 'goldaline': {
      drawGlow(ctx, 0, -4, 36, 'rgba(208, 226, 218, 0.35)');
      ctx.fillStyle = 'rgba(214, 228, 222, 0.82)';
      ctx.strokeStyle = SEPIA.inkSoft;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(18, 6, 14, 24);
      ctx.quadraticCurveTo(0, 20, -14, 24);
      ctx.quadraticCurveTo(-18, 6, 0, -16);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -21, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'anna_ghost': {
      // Respectful 1940s heirloom-sepia portrait sprite inspired by Anne Frank
      drawGlow(ctx, 0, -6, 52, 'rgba(250, 242, 214, 0.5)');

      // Soft ethereal 1940s cardigan / dress silhouette
      ctx.fillStyle = 'rgba(232, 220, 198, 0.9)';
      ctx.strokeStyle = SEPIA.inkSoft;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, -10);
      ctx.quadraticCurveTo(17, 8, 13, 24);
      ctx.quadraticCurveTo(0, 21, -13, 24);
      ctx.quadraticCurveTo(-17, 8, -10, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White 1940s Peter Pan collar
      ctx.fillStyle = '#faf4e6';
      ctx.beginPath();
      ctx.ellipse(-4, -9, 5, 2.8, 0.3, 0, Math.PI * 2);
      ctx.ellipse(4, -9, 5, 2.8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny cloth-bound red-and-cream plaid diary clasped gently in front
      ctx.fillStyle = '#9d4335';
      ctx.fillRect(-6, -2, 12, 13);
      ctx.strokeStyle = '#efe5cf';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.lineTo(6, 4);
      ctx.moveTo(0, -2);
      ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-6, -2, 12, 13);

      // Iconic dark wavy shoulder-length hair (back layer)
      ctx.fillStyle = '#2c1e15';
      ctx.beginPath();
      ctx.ellipse(0, -19, 12.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Face
      ctx.fillStyle = '#f6ecd6';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, -20, 8.2, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Side-parted dark wavy hair sweeping over forehead
      ctx.fillStyle = '#2c1e15';
      ctx.beginPath();
      ctx.arc(0, -23.5, 8.8, Math.PI * 1.05, Math.PI * 1.98);
      ctx.quadraticCurveTo(7, -21, 9, -14);
      ctx.lineTo(11.5, -14);
      ctx.quadraticCurveTo(11, -27, 0, -30);
      ctx.quadraticCurveTo(-11, -27, -11.5, -14);
      ctx.lineTo(-8.5, -14);
      ctx.quadraticCurveTo(-7, -22, -2, -25.5);
      ctx.closePath();
      ctx.fill();

      // Warm dark eyes & gentle hopeful smile
      ctx.fillStyle = SEPIA.ink;
      ctx.beginPath();
      ctx.arc(-3, -20, 1.4, 0, Math.PI * 2);
      ctx.arc(3, -20, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = SEPIA.inkSoft;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, -17.2, 2.8, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Small white rose tucked behind her hair
      drawRose(ctx, -9.5, -23, 3.6);
      break;
    }

    case 'brass_player': {
      ctx.fillStyle = '#403022';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-10, -6, 20, 25, 3);
      ctx.fill();
      ctx.stroke();
      // Cap & face
      ctx.fillStyle = '#efe2c6';
      ctx.beginPath();
      ctx.arc(0, -15, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2d2016';
      ctx.fillRect(-9, -22, 18, 4.5);
      // Gleaming brass flugelhorn
      const hornGrad = ctx.createLinearGradient(6, -18, 26, -6);
      hornGrad.addColorStop(0, '#f3d47d');
      hornGrad.addColorStop(1, '#a97b2c');
      ctx.fillStyle = hornGrad;
      ctx.beginPath();
      ctx.moveTo(6, -12);
      ctx.lineTo(26, -20);
      ctx.lineTo(26, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'acoustic_guitar': {
      drawGlow(ctx, 0, 0, 32, 'rgba(207, 160, 69, 0.25)');
      const gGrad = ctx.createRadialGradient(-3, 6, 2, 0, 6, 15);
      gGrad.addColorStop(0, '#c68a4d');
      gGrad.addColorStop(1, '#784822');
      ctx.fillStyle = gGrad;
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 9, 13, 0, Math.PI * 2);
      ctx.arc(0, -4, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#332013';
      ctx.fillRect(-2.6, -30, 5.2, 24);
      ctx.beginPath();
      ctx.arc(0, 4, 4.2, 0, Math.PI * 2);
      ctx.fill();
      // Strings
      ctx.strokeStyle = 'rgba(248, 242, 226, 0.6)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-1, -28);
      ctx.lineTo(-1, 14);
      ctx.moveTo(1, -28);
      ctx.lineTo(1, 14);
      ctx.stroke();
      break;
    }

    case 'rose_bush': {
      ctx.fillStyle = '#3f523c';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-6, 2, 11, 0, Math.PI * 2);
      ctx.arc(6, 2, 11, 0, Math.PI * 2);
      ctx.arc(0, -5, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawRose(ctx, -6, -4, 5.5);
      drawRose(ctx, 6, -2, 5.5);
      drawRose(ctx, 0, 6, 5);
      break;
    }

    case 'rattlesnake':
    case 'flying_machine':
    case 'shadow_1945':
    case 'communist_daughter': {
      drawEnemyPortrait(ctx, obj.sprite, 0, 0, 0.44, time, resolved);
      break;
    }

    case 'mirror_self': {
      drawGlow(ctx, 0, 0, 42, 'rgba(207, 160, 69, 0.25)');
      // Antique oval gilded mirror
      ctx.fillStyle = '#3b2b1d';
      ctx.strokeStyle = SEPIA.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const mGrad = ctx.createLinearGradient(-16, -24, 16, 24);
      mGrad.addColorStop(0, '#c8d4ce');
      mGrad.addColorStop(0.5, '#7e918a');
      mGrad.addColorStop(1, '#3b4a45');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle reflection of two heads
      ctx.fillStyle = 'rgba(248, 242, 226, 0.65)';
      ctx.beginPath();
      ctx.arc(-5, -5, 5, 0, Math.PI * 2);
      ctx.arc(5, -4, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'spanish_boy': {
      drawGlow(ctx, 0, 0, 44, 'rgba(240, 204, 117, 0.4)');
      // Boy sitting at a tiny golden flame-piano
      ctx.fillStyle = '#2a1d14';
      ctx.strokeStyle = SEPIA.gold;
      ctx.lineWidth = 1.8;
      ctx.fillRect(-16, 4, 32, 16);
      ctx.strokeRect(-16, 4, 32, 16);
      ctx.fillStyle = SEPIA.rose;
      ctx.fillRect(-13, 8, 26, 5);
      // Boy silhouette
      ctx.fillStyle = '#f2e6cd';
      ctx.strokeStyle = SEPIA.ink;
      ctx.beginPath();
      ctx.arc(0, -10, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gentle golden star halo
      ctx.strokeStyle = SEPIA.gold;
      ctx.beginPath();
      ctx.arc(0, -10, 15 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'dark_brother': {
      drawGlow(ctx, 0, 0, 46, 'rgba(248, 242, 226, 0.42)');
      // Wrapped in white riding a comet's flame
      ctx.fillStyle = 'rgba(244, 198, 98, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-26, 16);
      ctx.quadraticCurveTo(0, 8, 30, 18);
      ctx.lineTo(0, 24);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f5eedc';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(14, 14);
      ctx.lineTo(-14, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -20, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'pier_boat': {
      drawGlow(ctx, 16, -8, 28, 'rgba(245, 200, 102, 0.42)');
      // Wooden rowboat gently bobbing at pier edge
      ctx.fillStyle = '#6c4d31';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, -2);
      ctx.quadraticCurveTo(0, 16, 26, -2);
      ctx.quadraticCurveTo(0, -10, -24, -2);
      ctx.fill();
      ctx.stroke();
      // Warm hanging bow lantern
      ctx.fillStyle = '#ffe79a';
      ctx.beginPath();
      ctx.arc(16, -8, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'hotel_clerk': {
      // Vintage 1908 bellhop/clerk with brass key & bowler hat
      ctx.fillStyle = '#5c2c24';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-12, -4, 24, 26, 3);
      ctx.fill();
      ctx.stroke();
      // Brass buttons
      ctx.fillStyle = SEPIA.gold;
      ctx.fillRect(-2, 0, 4, 3);
      ctx.fillRect(-2, 8, 4, 3);
      // Cloud-mist face
      ctx.fillStyle = '#f5eedc';
      ctx.beginPath();
      ctx.arc(0, -14, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bellhop cap
      ctx.fillStyle = '#2d1a16';
      ctx.fillRect(-9, -25, 18, 6);
      ctx.strokeRect(-9, -25, 18, 6);
      break;
    }

    case 'gramophone': {
      drawGlow(ctx, 4, -14, 30, 'rgba(207, 160, 69, 0.25)');
      // Wooden base box
      ctx.fillStyle = '#5e3f26';
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.fillRect(-16, 2, 32, 16);
      ctx.strokeRect(-16, 2, 32, 16);
      // Spinning vinyl record
      ctx.fillStyle = '#1d1510';
      ctx.beginPath();
      ctx.ellipse(0, 2, 13, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Brass gramophone horn
      const hGrad = ctx.createLinearGradient(-4, -22, 18, 0);
      hGrad.addColorStop(0, '#f3d47d');
      hGrad.addColorStop(1, '#9d6f24');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(-4, -18, 16, -24);
      ctx.lineTo(18, -6);
      ctx.quadraticCurveTo(2, -8, -2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    default: {
      ctx.fillStyle = SEPIA.gold;
      ctx.fillRect(-10, -10, 20, 20);
    }
  }

  ctx.restore();
}

export function drawEnemyPortrait(
  ctx: CanvasRenderingContext2D,
  id: EnemyId,
  x: number,
  y: number,
  scale: number,
  time: number,
  calmed = false
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = Math.sin(time * 2.5) * 4.5;
  ctx.translate(0, bob);

  if (id === 'rattlesnake') {
    // Detailed illustrated coiled rattlesnake with patterned scales & flower halo
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, 38);
    ctx.bezierCurveTo(-58, -22, 58, -26, 44, 24);
    ctx.bezierCurveTo(32, 54, -34, 48, -8, -14);
    ctx.stroke();

    ctx.strokeStyle = calmed ? '#9bb590' : '#a88450';
    ctx.lineWidth = 11;
    ctx.stroke();

    // Diamond scale pattern
    ctx.strokeStyle = calmed ? '#e8f0de' : '#4a351e';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 7]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shaking rattle tail
    const rattleX = -48 + Math.sin(time * 28) * (calmed ? 0.5 : 3);
    ctx.fillStyle = '#d5bc89';
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.arc(rattleX - r * 5, 38 + r * 3, 4.5 - r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    const hGrad = ctx.createRadialGradient(-10, -28, 2, -6, -24, 20);
    hGrad.addColorStop(0, calmed ? '#d7e6c9' : '#b28b52');
    hGrad.addColorStop(1, calmed ? '#7c9672' : '#5e4424');
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-6, -24, 19, 13, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = calmed ? SEPIA.rose : SEPIA.flame;
    ctx.beginPath();
    ctx.arc(-13, -26, 3.6, 0, Math.PI * 2);
    ctx.arc(0, -25, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Halo of white carrot flowers
    ctx.strokeStyle = SEPIA.gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-6, -46, 26, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawRose(ctx, -26, -46, 6);
    drawRose(ctx, 14, -46, 6);
  } else if (id === 'flying_machine') {
    const flap = Math.sin(time * 5.2) * 15;
    // Canvas ornithopter wings with ribs
    const wGrad = ctx.createLinearGradient(-80, -35, 80, 15);
    wGrad.addColorStop(0, '#e3d2af');
    wGrad.addColorStop(1, '#9b835d');
    ctx.fillStyle = wGrad;
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 3;

    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 12, -6);
      ctx.lineTo(side * 82, -38 + flap);
      ctx.quadraticCurveTo(side * 74, -8 + flap * 0.6, side * 62, 12 + flap * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Wing spars
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(side * 16, -4);
      ctx.lineTo(side * 72, -14 + flap * 0.7);
      ctx.stroke();
      ctx.lineWidth = 3;
    });

    // Brass hull with rivets
    const hullGrad = ctx.createRadialGradient(-10, -6, 4, 0, 4, 38);
    hullGrad.addColorStop(0, '#e8ca7e');
    hullGrad.addColorStop(1, '#85642f');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4, 36, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gramophone horn speaker
    ctx.fillStyle = '#22170f';
    ctx.beginPath();
    ctx.arc(0, 4, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = calmed ? SEPIA.rose : SEPIA.gold;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 4, 19 + Math.sin(time * 6) * 4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === 'drum_woman') {
    // Iconic 1908 postcard chromolithograph portrait
    const suitGrad = ctx.createLinearGradient(-32, 6, 32, 64);
    suitGrad.addColorStop(0, '#4d605a');
    suitGrad.addColorStop(1, '#26332f');
    ctx.fillStyle = suitGrad;
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-29, 8);
    ctx.lineTo(29, 8);
    ctx.lineTo(40, 64);
    ctx.lineTo(-40, 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vintage 1908 bathing suit white trim stripes
    ctx.strokeStyle = 'rgba(244, 234, 210, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-36, 52);
    ctx.lineTo(36, 52);
    ctx.moveTo(-28, 16);
    ctx.lineTo(28, 16);
    ctx.stroke();

    // Arms (iconic raised waving arm!)
    ctx.strokeStyle = '#d9c29e';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28, 16);
    ctx.lineTo(-56, -24);
    ctx.moveTo(28, 16);
    ctx.lineTo(46, 40);
    ctx.stroke();
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-56, -26, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#d9c29e';
    ctx.fill();
    ctx.stroke();

    // Aged parchment Tambourine / Drum Head!
    const drumGrad = ctx.createRadialGradient(-8, -30, 5, 0, -24, 36);
    drumGrad.addColorStop(0, '#f5e8c8');
    drumGrad.addColorStop(0.75, '#d6bf90');
    drumGrad.addColorStop(1, '#9d8154');
    ctx.fillStyle = drumGrad;
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -24, 35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wooden inner hoop & brass jingles
    ctx.strokeStyle = '#7c5d36';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -24, 26, 0, Math.PI * 2);
    ctx.stroke();

    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2 + (calmed ? time * 0.4 : 0);
      ctx.fillStyle = SEPIA.gold;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 32, -24 + Math.sin(a) * 32, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = calmed ? 'rgba(248, 242, 226, 0.8)' : 'rgba(207, 160, 69, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -24, 44 + Math.sin(time * 3.8) * 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === 'burning_piano') {
    // Rich upright piano with woodgrain, music rack, keys, and layered flames/roses
    const pGrad = ctx.createLinearGradient(-54, -26, 54, 46);
    pGrad.addColorStop(0, '#422e21');
    pGrad.addColorStop(1, '#1f150f');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-54, -26, 108, 74, 4);
    ctx.fill();
    ctx.stroke();

    // Panel molding
    ctx.strokeStyle = 'rgba(207, 160, 69, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-44, -16, 88, 22);

    // Ivory & ebony keys
    ctx.fillStyle = '#f6eedb';
    ctx.fillRect(-46, 14, 92, 22);
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 1.2;
    for (let k = -46; k <= 46; k += 8) {
      ctx.beginPath();
      ctx.moveTo(k, 14);
      ctx.lineTo(k, 36);
      ctx.stroke();
    }
    ctx.fillStyle = SEPIA.ink;
    for (let k = -41; k <= 34; k += 12) {
      ctx.fillRect(k, 14, 5.5, 13);
    }

    // Multi-layered flickering fire OR blooming white roses
    for (let i = -38; i <= 38; i += 19) {
      if (calmed) {
        drawRose(ctx, i, -34, 11);
      } else {
        const h = 32 + Math.sin(time * 9 + i) * 12;
        ctx.fillStyle = 'rgba(209, 79, 43, 0.9)';
        ctx.beginPath();
        ctx.moveTo(i - 12, -24);
        ctx.quadraticCurveTo(i - 6, -24 - h * 0.6, i, -24 - h);
        ctx.quadraticCurveTo(i + 6, -24 - h * 0.6, i + 12, -24);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(244, 206, 108, 0.9)';
        ctx.beginPath();
        ctx.moveTo(i - 6, -24);
        ctx.lineTo(i, -24 - h * 0.62);
        ctx.lineTo(i + 6, -24);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (id === 'shadow_1945') {
    // Towering surrealist clockwork wraith with orbiting rings around the sun
    drawGlow(
      ctx,
      0,
      -8,
      86,
      calmed ? 'rgba(248, 240, 218, 0.65)' : 'rgba(24, 16, 11, 0.85)'
    );

    // Orbiting rings around the sun
    ctx.strokeStyle = calmed ? SEPIA.gold : 'rgba(201, 180, 140, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -14, 68, 22, 0.25 + Math.sin(time * 0.5) * 0.1, 0, Math.PI * 2);
    ctx.stroke();

    // Tattered ink cloak
    const cGrad = ctx.createLinearGradient(0, -58, 0, 62);
    cGrad.addColorStop(0, calmed ? '#e8dec9' : '#2b2018');
    cGrad.addColorStop(1, calmed ? '#b3a384' : '#120c08');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = calmed ? SEPIA.gold : '#6b5743';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.quadraticCurveTo(50, -10, 40, 60);
    ctx.lineTo(20, 50);
    ctx.lineTo(0, 62);
    ctx.lineTo(-20, 50);
    ctx.lineTo(-40, 60);
    ctx.quadraticCurveTo(-50, -10, 0, -60);
    ctx.fill();
    ctx.stroke();

    // Antique clockface
    ctx.fillStyle = calmed ? '#f7efda' : '#251c15';
    ctx.strokeStyle = calmed ? SEPIA.gold : '#c9b48c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -18, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Clock tick marks
    for (let m = 0; m < 12; m++) {
      const a = (m / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 19, -18 + Math.sin(a) * 19);
      ctx.lineTo(Math.cos(a) * 23, -18 + Math.sin(a) * 23);
      ctx.stroke();
    }

    // Rewinding clock hands
    const handA = -time * (calmed ? 0.35 : 2.6);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(Math.cos(handA) * 16, -18 + Math.sin(handA) * 16);
    ctx.moveTo(0, -18);
    ctx.lineTo(Math.cos(handA * 0.2) * 11, -18 + Math.sin(handA * 0.2) * 11);
    ctx.stroke();

    if (calmed) {
      drawRose(ctx, -12, -20, 6);
      drawRose(ctx, 12, -20, 6);
    }
  } else if (id === 'communist_daughter') {
    // Surrealist emerald-sepia figure standing on a twisted underwater bridge
    drawGlow(ctx, 0, -6, 78, calmed ? 'rgba(240, 246, 236, 0.55)' : 'rgba(92, 138, 124, 0.5)');
    // Twisted bridge arch behind her
    ctx.strokeStyle = '#3b524a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-66, 48);
    ctx.bezierCurveTo(-30, -10, 30, 65, 66, 20);
    ctx.stroke();

    // Flowing emerald-sepia cloak
    const g = ctx.createLinearGradient(0, -45, 0, 52);
    g.addColorStop(0, calmed ? '#e8f0e4' : '#58786d');
    g.addColorStop(1, calmed ? '#9eb5a8' : '#263832');
    ctx.fillStyle = g;
    ctx.strokeStyle = SEPIA.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.quadraticCurveTo(34, 0, 26, 48);
    ctx.lineTo(-26, 48);
    ctx.quadraticCurveTo(-34, 0, 0, -44);
    ctx.fill();
    ctx.stroke();

    // Pale face & sea-weed crown
    ctx.fillStyle = '#f2ead6';
    ctx.beginPath();
    ctx.arc(0, -34, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = SEPIA.ink;
    ctx.beginPath();
    ctx.arc(-6, -35, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -35, 2.5, 0, Math.PI * 2);
    ctx.fill();

    if (calmed) {
      drawRose(ctx, 0, -56, 8);
    }
  }

  ctx.restore();
}
