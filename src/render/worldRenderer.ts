import { GameState, PortalDef, ZoneDef } from '../types';
import { t, UI_TEXT } from '../i18n';
import { SEPIA, drawGlow, drawPostcardFrame } from './palette';
import { drawTwoHeadedBoy, drawWorldObject } from './sprites';
import { getEffectiveStats } from '../data/equipment';
import { SONGS } from '../data/songs';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface FootPuff {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
}

const particles: Particle[] = [];
const footPuffs: FootPuff[] = [];
let lastFootX = 0;
let lastFootY = 0;

function ensureParticles(w: number, h: number): void {
  if (particles.length > 0) return;
  for (let i = 0; i < 64; i++) {
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 20,
      vy: -8 - Math.random() * 16,
      size: 1.5 + Math.random() * 2.8,
      alpha: 0.25 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: GameState,
  zone: ZoneDef,
  nearestTarget: { x: number; y: number; label?: { ru: string; en: string } } | null,
  time: number,
  dt: number,
  moveTarget?: { x: number; y: number } | null
): void {
  ensureParticles(w, h);

  // Rich radial backdrop outside the illustrated postcard room
  const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 160, w / 2, h / 2, w * 0.65);
  bgGrad.addColorStop(0, zone.palette.bg);
  bgGrad.addColorStop(1, '#0f0a06');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const b = zone.bounds;

  // Painted watercolor ground inside playable room
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 4);
  ctx.clip();

  drawZoneBackdrop(ctx, b, zone, time);
  ctx.restore();

  // Ornate hand-inked double frame around room
  ctx.strokeStyle = zone.palette.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 4);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(207, 160, 69, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10, 6);
  ctx.stroke();

  // Spawn soft footstep dust / sea ripples behind player
  if (Math.hypot(state.player.x - lastFootX, state.player.y - lastFootY) > 22) {
    lastFootX = state.player.x;
    lastFootY = state.player.y;
    footPuffs.push({
      x: state.player.x,
      y: state.player.y + 19,
      r: 3,
      life: 0.45,
      maxLife: 0.45,
    });
    if (footPuffs.length > 18) footPuffs.shift();
  }

  // Render footstep puffs
  ctx.save();
  for (let i = footPuffs.length - 1; i >= 0; i--) {
    const f = footPuffs[i];
    f.life -= dt;
    f.r += dt * (zone.id === 'postcard_sea' ? 18 : 10);
    if (f.life <= 0) {
      footPuffs.splice(i, 1);
      continue;
    }
    const a = (f.life / f.maxLife) * 0.32;
    if (zone.id === 'postcard_sea') {
      ctx.strokeStyle = `rgba(244, 238, 224, ${a * 1.4})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.r, f.r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = zone.id === 'thunder_clouds' ? `rgba(248, 244, 232, ${a})` : `rgba(88, 66, 44, ${a})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Subtle click/tap destination ring on ground
  if (moveTarget) {
    ctx.save();
    ctx.strokeStyle = 'rgba(207, 160, 69, 0.72)';
    ctx.lineWidth = 1.6;
    const rr = 8 + Math.sin(time * 7) * 2.5;
    ctx.beginPath();
    ctx.ellipse(moveTarget.x, moveTarget.y, rr, rr * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Portals (hidden walk-out-of-bounds exits have no explicit sign!)
  for (const portal of zone.portals) {
    if (portal.hidden) continue;
    if (portal.showIfFlag && !state.flags[portal.showIfFlag]) continue;
    drawPortal(ctx, portal, state, time);
  }

  // Expanding field-song wave ring
  if (state.fieldWave) {
    const fw = state.fieldWave;
    const alpha = Math.max(0, 1 - fw.r / fw.maxR);
    ctx.save();
    ctx.strokeStyle = fw.color;
    ctx.globalAlpha = alpha * 0.9;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fw.x, fw.y, fw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(fw.x, fw.y, fw.r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Depth-sorted props & player
  const renderList: Array<{ y: number; draw: () => void }> = [];
  for (const obj of zone.objects) {
    if (obj.hiddenIfFlag && state.flags[obj.hiddenIfFlag]) continue;
    if (obj.showIfFlag && !state.flags[obj.showIfFlag]) continue;
    const isResolved = Boolean(
      (obj.sprite === 'rattlesnake' && state.resolvedEnemies['rattlesnake']) ||
        (obj.sprite === 'flying_machine' && state.resolvedEnemies['flying_machine']) ||
        (obj.sprite === 'drum_woman' && state.resolvedEnemies['drum_woman']) ||
        (obj.sprite === 'burning_piano' && state.resolvedEnemies['burning_piano']) ||
        (obj.sprite === 'shadow_1945' && state.resolvedEnemies['shadow_1945']) ||
        (obj.sprite === 'communist_daughter' && state.resolvedEnemies['communist_daughter'])
    );
    renderList.push({
      y: obj.y + obj.h,
      draw: () => drawWorldObject(ctx, obj, time, isResolved),
    });
  }

  renderList.push({
    y: state.player.y + 20,
    draw: () =>
      drawTwoHeadedBoy(
        ctx,
        state.player.x,
        state.player.y,
        state.player.walkTime,
        state.player.facing,
        1.05
      ),
  });

  renderList.sort((a, c) => a.y - c.y);
  for (const item of renderList) {
    item.draw();
  }

  // Foreground atmospheric overlays (sunbeams, festoon lights, lightning)
  drawZoneForegroundAtmosphere(ctx, b, zone, time);

  // Ambient particles (petals, embers, ash, sea spray, cloud motes)
  ctx.save();
  for (const p of particles) {
    p.x += (p.vx + Math.sin(time + p.phase) * 8) * dt;
    p.y += p.vy * dt;
    if (p.y < 0) {
      p.y = h;
      p.x = Math.random() * w;
    }
    if (p.x < 0) p.x = w;
    if (p.x > w) p.x = 0;

    if (zone.palette.ambient === 'ash') {
      const isEmber = p.phase > 4.6;
      ctx.fillStyle = isEmber
        ? `rgba(225, 112, 52, ${p.alpha * 0.9})`
        : `rgba(38, 28, 20, ${p.alpha * 0.65})`;
    } else if (zone.palette.ambient === 'clouds' || zone.palette.ambient === 'warm') {
      ctx.fillStyle = `rgba(250, 244, 224, ${p.alpha * 0.85})`;
    } else if (zone.palette.ambient === 'sea') {
      ctx.fillStyle = `rgba(232, 240, 232, ${p.alpha * 0.55})`;
    } else {
      ctx.fillStyle = `rgba(246, 230, 178, ${p.alpha * 0.65})`;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Nearest interaction prompt (clamped inside canvas so it never clips off-screen!)
  if (nearestTarget) {
    const labelStr = nearestTarget.label
      ? `${t(nearestTarget.label, state.lang)} ${t(UI_TEXT.interactPrompt, state.lang)}`
      : t(UI_TEXT.interactPrompt, state.lang);

    ctx.save();
    ctx.font = 'bold 13px Georgia, serif';
    const tw = Math.min(w - 32, ctx.measureText(labelStr).width + 20);
    const px = Math.max(16 + tw / 2, Math.min(w - 16 - tw / 2, nearestTarget.x));
    const py = Math.max(82, nearestTarget.y - 38 + Math.sin(time * 5) * 3);
    ctx.fillStyle = 'rgba(24, 16, 11, 0.92)';
    ctx.strokeStyle = SEPIA.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(px - tw / 2, py - 14, tw, 24, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f6ecd4';
    ctx.textAlign = 'center';
    ctx.fillText(labelStr, px, py + 2, tw - 12);
    ctx.restore();
  }

  drawWorldHud(ctx, w, state, zone);

  if (state.toast) {
    const alpha = Math.min(1, state.toast.timer * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    const txt = t(state.toast.text, state.lang);
    ctx.font = 'bold 14.5px Georgia, serif';
    const tw = Math.min(w - 40, ctx.measureText(txt).width + 38);
    ctx.fillStyle = 'rgba(24, 16, 11, 0.94)';
    ctx.strokeStyle = SEPIA.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(w / 2 - tw / 2, 70, tw, 36, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = SEPIA.paperLight;
    ctx.textAlign = 'center';
    ctx.fillText(txt, w / 2, 93, tw - 20);
    ctx.restore();
  }

  if (state.transitionAlpha > 0) {
    ctx.fillStyle = `rgba(22, 15, 10, ${state.transitionAlpha})`;
    ctx.fillRect(0, 0, w, h);
  }

  drawPostcardFrame(ctx, w, h, time);
}

function drawZoneBackdrop(
  ctx: CanvasRenderingContext2D,
  b: { x: number; y: number; w: number; h: number },
  zone: ZoneDef,
  time: number
): void {
  if (zone.id === 'carrot_garden') {
    // Left half: warm sunlit bedroom floorboards; Right half: wild sepia carrot-flower meadow!
    const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
    grad.addColorStop(0, '#d8c29a');
    grad.addColorStop(0.45, '#e2d2b0');
    grad.addColorStop(1, '#c9be94');
    ctx.fillStyle = grad;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Wooden planks on left side (the childhood room)
    ctx.strokeStyle = 'rgba(66, 44, 24, 0.18)';
    ctx.lineWidth = 1.2;
    for (let y = b.y + 32; y < b.y + b.h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(b.x, y);
      ctx.lineTo(b.x + 315, y);
      ctx.stroke();
    }
    // Warm woven rug under radio & jar
    ctx.fillStyle = 'rgba(138, 72, 48, 0.18)';
    ctx.strokeStyle = 'rgba(92, 48, 30, 0.35)';
    ctx.beginPath();
    ctx.roundRect(b.x + 34, b.y + 150, 210, 195, 6);
    ctx.fill();
    ctx.stroke();

    // Winding illustrated garden footpath leading toward the sea
    ctx.strokeStyle = 'rgba(128, 98, 62, 0.28)';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x + 260, b.y + 235);
    ctx.bezierCurveTo(b.x + 420, b.y + 295, b.x + 610, b.y + 190, b.x + b.w - 20, b.y + 235);
    ctx.stroke();

    // Overhanging swaying sepia foliage canopy along top-right edge
    ctx.fillStyle = 'rgba(54, 66, 44, 0.22)';
    for (let tIdx = 0; tIdx < 5; tIdx++) {
      const tx = b.x + 370 + tIdx * 105 + Math.sin(time * 1.1 + tIdx) * 4;
      ctx.beginPath();
      ctx.arc(tx, b.y + 4, 48 + (tIdx % 2) * 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Antique botanical engraving plate label in bottom-left
    ctx.save();
    ctx.fillStyle = 'rgba(42, 30, 18, 0.22)';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('Fig. I — Daucus Carota · Garden Plate', b.x + 18, b.y + b.h - 14);
    ctx.restore();

    // Illustrated wild grass tufts & carrot flowers on the garden side
    for (let i = 0; i < 28; i++) {
      const gx = b.x + 335 + ((i * 73) % (b.w - 365));
      const gy = b.y + 28 + ((i * 97) % (b.h - 56));
      const sway = Math.sin(time * 2 + i) * 2.5;
      ctx.strokeStyle = 'rgba(72, 86, 56, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx - 4 + sway, gy - 10, gx - 7 + sway, gy - 14);
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 4 + sway, gy - 11, gx + 6 + sway, gy - 15);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = 'rgba(248, 242, 226, 0.8)';
        ctx.beginPath();
        ctx.arc(gx + sway, gy - 15, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (zone.id === 'postcard_sea') {
    // 1908 European Beach Postcard! Painted ocean fading into warm sandy shore
    const seaGrad = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    seaGrad.addColorStop(0, '#4d6862');
    seaGrad.addColorStop(0.26, '#7a948b');
    seaGrad.addColorStop(0.32, '#e2d5b7');
    seaGrad.addColorStop(1, '#cbb68e');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Animated foaming surf waves
    for (let wv = 0; wv < 4; wv++) {
      const wyBase = b.y + 32 + wv * 30;
      ctx.strokeStyle = wv === 3 ? 'rgba(248, 242, 226, 0.65)' : 'rgba(232, 240, 232, 0.35)';
      ctx.lineWidth = wv === 3 ? 3 : 1.6;
      ctx.beginPath();
      for (let x = b.x; x <= b.x + b.w; x += 18) {
        const wy = wyBase + Math.sin(x * 0.025 + time * 1.8 + wv * 1.3) * 5;
        if (x === b.x) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Seaweed ribbons & sand pebbles
    for (let i = 0; i < 20; i++) {
      const px = b.x + 30 + ((i * 91) % (b.w - 60));
      const py = b.y + 165 + ((i * 67) % (b.h - 190));
      ctx.fillStyle = i % 3 === 0 ? 'rgba(62, 86, 68, 0.3)' : 'rgba(92, 72, 48, 0.2)';
      ctx.beginPath();
      ctx.ellipse(px, py, 6 + (i % 5), 2.5, 0.2 * i, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden 1908 resort pier jutting into the water on the left
    ctx.fillStyle = '#73573b';
    ctx.strokeStyle = 'rgba(33, 23, 16, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(b.x + 36, b.y, 68, 122);
    ctx.strokeRect(b.x + 36, b.y, 68, 122);
    for (let py = b.y + 12; py < b.y + 120; py += 12) {
      ctx.beginPath();
      ctx.moveTo(b.x + 36, py);
      ctx.lineTo(b.x + 104, py);
      ctx.stroke();
    }

    // Distant tiny aeroplane silhouette crossing the ocean horizon!
    const hpX = b.x + ((time * 28) % (b.w + 80)) - 40;
    const hpY = b.y + 22 + Math.sin(time * 1.6) * 4;
    ctx.fillStyle = 'rgba(33, 23, 16, 0.45)';
    ctx.beginPath();
    ctx.ellipse(hpX, hpY, 10, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(hpX - 2, hpY - 6, 4, 12);

    // Vintage 1908 European postcard divider & typography watermark
    ctx.save();
    ctx.strokeStyle = 'rgba(42, 32, 22, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(b.x + b.w - 275, b.y + b.h - 52);
    ctx.lineTo(b.x + b.w - 24, b.y + b.h - 52);
    ctx.stroke();
    ctx.fillStyle = 'rgba(42, 32, 22, 0.2)';
    ctx.font = 'italic bold 22px Georgia, serif';
    ctx.fillText('CARTE POSTALE · 1908', b.x + b.w - 270, b.y + b.h - 24);
    ctx.restore();
  } else if (zone.id === 'circus_1945') {
    // Weathered carnival fairground with faded tent awning along top
    const cGrad = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    cGrad.addColorStop(0, '#bfa480');
    cGrad.addColorStop(1, '#d9c5a2');
    ctx.fillStyle = cGrad;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Subtle diamond carnival tiles
    ctx.fillStyle = 'rgba(42, 26, 18, 0.055)';
    for (let x = b.x; x < b.x + b.w; x += 52) {
      for (let y = b.y; y < b.y + b.h; y += 52) {
        if ((Math.floor(x / 52) + Math.floor(y / 52)) % 2 === 0) {
          ctx.fillRect(x, y, 52, 52);
        }
      }
    }

    // Faded red-and-cream striped circus awning scalloped top
    for (let x = b.x; x < b.x + b.w; x += 44) {
      ctx.fillStyle = Math.floor((x - b.x) / 44) % 2 === 0 ? 'rgba(148, 52, 36, 0.45)' : 'rgba(244, 234, 210, 0.45)';
      ctx.beginPath();
      ctx.moveTo(x, b.y);
      ctx.lineTo(x + 44, b.y);
      ctx.lineTo(x + 44, b.y + 20);
      ctx.arc(x + 22, b.y + 20, 22, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }
  } else if (zone.id === 'thunder_clouds') {
    // Dramatic painterly storm sky with drifting parallax cloud banks
    const tGrad = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    tGrad.addColorStop(0, '#96979e');
    tGrad.addColorStop(0.5, '#cfc9ba');
    tGrad.addColorStop(1, '#e6dfc9');
    ctx.fillStyle = tGrad;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Layered volumetric watercolor clouds
    for (let layer = 0; layer < 2; layer++) {
      const speed = layer === 0 ? 10 : 20;
      ctx.fillStyle = layer === 0 ? 'rgba(248, 242, 228, 0.32)' : 'rgba(248, 242, 228, 0.48)';
      for (let i = 0; i < 7; i++) {
        const cx = b.x + ((i * 170 + time * speed) % (b.w + 200)) - 100;
        const cy = b.y + 55 + ((i * 83 + layer * 40) % (b.h - 90));
        ctx.beginPath();
        ctx.ellipse(cx, cy, 86, 30, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 35, cy + 8, 54, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 38, cy + 6, 58, 24, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 19th-century cloud-atlas engraving compass & latitude lines
    ctx.save();
    ctx.strokeStyle = 'rgba(42, 36, 30, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 185, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 235, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(42, 36, 30, 0.22)';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillText('Tabula IV — Cumulonimbus · 1929', b.x + 18, b.y + b.h - 14);
    ctx.restore();
  } else if (zone.id === 'secret_attic') {
    // Candlelit secret attic floorboards & warm shadows
    const aGrad = ctx.createRadialGradient(b.x + b.w / 2, b.y + b.h * 0.45, 30, b.x + b.w / 2, b.y + b.h / 2, 420);
    aGrad.addColorStop(0, '#e3cb9d');
    aGrad.addColorStop(1, '#856540');
    ctx.fillStyle = aGrad;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = 'rgba(42, 26, 14, 0.22)';
    for (let y = b.y + 34; y < b.y + b.h; y += 34) {
      ctx.beginPath();
      ctx.moveTo(b.x, y);
      ctx.lineTo(b.x + b.w, y);
      ctx.stroke();
    }
  } else if (zone.id === 'secret_bridge') {
    // Surrealist emerald underwater sea-weed & twisted stone bridge!
    const uGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    uGrad.addColorStop(0, '#36544c');
    uGrad.addColorStop(0.5, '#597a70');
    uGrad.addColorStop(1, '#2c4740');
    ctx.fillStyle = uGrad;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    // Twisted stone bridge path down center
    ctx.strokeStyle = 'rgba(218, 206, 178, 0.42)';
    ctx.lineWidth = 76;
    ctx.beginPath();
    ctx.moveTo(b.x + b.w / 2, b.y + b.h);
    ctx.bezierCurveTo(b.x + b.w * 0.35, b.y + b.h * 0.65, b.x + b.w * 0.65, b.y + b.h * 0.35, b.x + b.w / 2, b.y);
    ctx.stroke();
    // Swaying underwater seaweed ribbons
    ctx.strokeStyle = 'rgba(30, 56, 46, 0.45)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const sx = b.x + 35 + ((i * 67) % (b.w - 70));
      ctx.beginPath();
      ctx.moveTo(sx, b.y + b.h);
      ctx.quadraticCurveTo(sx + Math.sin(time * 1.5 + i) * 18, b.y + b.h - 90, sx + Math.cos(time + i) * 14, b.y + b.h - 170);
      ctx.stroke();
    }
  } else if (zone.id === 'secret_spain_star') {
    // Deep celestial starry indigo-sepia sky with glowing golden rings around the sun!
    const sGrad = ctx.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, 20, b.x + b.w / 2, b.y + b.h / 2, 460);
    sGrad.addColorStop(0, '#463754');
    sGrad.addColorStop(1, '#16111f');
    ctx.fillStyle = sGrad;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    // Orbiting golden rings around the sun
    ctx.strokeStyle = 'rgba(240, 204, 117, 0.35)';
    ctx.lineWidth = 2;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, r * 115, r * 52, Math.sin(time * 0.25) * 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Twinkling stars
    for (let st = 0; st < 48; st++) {
      const sx = b.x + ((st * 137) % b.w);
      const sy = b.y + ((st * 89) % b.h);
      const tw = 0.4 + Math.sin(time * 3 + st) * 0.4;
      ctx.fillStyle = `rgba(248, 238, 200, ${tw})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5 + (st % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (zone.id === 'secret_hotel') {
    // 1908 Neutral Milk Hotel grand checkered lobby + red carpet + warm chandelier glow
    ctx.fillStyle = '#dfd0b0';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = 'rgba(58, 42, 28, 0.1)';
    for (let x = b.x; x < b.x + b.w; x += 42) {
      for (let y = b.y; y < b.y + b.h; y += 42) {
        if ((Math.floor(x / 42) + Math.floor(y / 42)) % 2 === 0) {
          ctx.fillRect(x, y, 42, 42);
        }
      }
    }
    // Burgundy velvet runner carpet leading up to the reception desk
    ctx.fillStyle = 'rgba(128, 44, 34, 0.42)';
    ctx.fillRect(b.x + b.w / 2 - 48, b.y + 115, 96, b.h - 115);
    ctx.strokeStyle = 'rgba(207, 160, 69, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x + b.w / 2 - 44, b.y + 115, 88, b.h - 115);
    // Reception desk wooden counter
    ctx.fillStyle = '#5c3f26';
    ctx.strokeStyle = SEPIA.ink;
    ctx.fillRect(b.x + b.w / 2 - 90, b.y + 125, 180, 26);
    ctx.strokeRect(b.x + b.w / 2 - 90, b.y + 125, 180, 26);
    // Engraved lobby crest
    ctx.fillStyle = 'rgba(42, 28, 16, 0.26)';
    ctx.font = 'italic bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ NEUTRAL MILK HOTEL · EST. 1908 ✦', b.x + b.w / 2, b.y + 42);
    ctx.textAlign = 'left';
    drawGlow(ctx, b.x + b.w / 2, b.y + b.h / 2, 220, 'rgba(245, 204, 118, 0.18)');
  } else {
    // Zone 5: Sunlit ethereal attic/cloud room
    const fGrad = ctx.createRadialGradient(b.x + b.w * 0.55, b.y + b.h * 0.45, 40, b.x + b.w / 2, b.y + b.h / 2, 480);
    fGrad.addColorStop(0, '#f8f0da');
    fGrad.addColorStop(1, '#d4be96');
    ctx.fillStyle = fGrad;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    ctx.strokeStyle = 'rgba(130, 98, 58, 0.16)';
    ctx.lineWidth = 1.2;
    for (let y = b.y + 38; y < b.y + b.h; y += 38) {
      ctx.beginPath();
      ctx.moveTo(b.x, y);
      ctx.lineTo(b.x + b.w, y);
      ctx.stroke();
    }
  }
}

function drawZoneForegroundAtmosphere(
  ctx: CanvasRenderingContext2D,
  b: { x: number; y: number; w: number; h: number },
  zone: ZoneDef,
  time: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();

  if (zone.id === 'carrot_garden' || zone.id === 'farewell_room') {
    // Diagonal golden sunlit window beams!
    for (let i = 0; i < 3; i++) {
      const bx = b.x + 80 + i * 240;
      const g = ctx.createLinearGradient(bx, b.y, bx + 160, b.y + b.h);
      g.addColorStop(0, 'rgba(255, 242, 198, 0.18)');
      g.addColorStop(1, 'rgba(255, 242, 198, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(bx, b.y);
      ctx.lineTo(bx + 100, b.y);
      ctx.lineTo(bx + 240, b.y + b.h);
      ctx.lineTo(bx + 120, b.y + b.h);
      ctx.closePath();
      ctx.fill();
    }
  } else if (zone.id === 'circus_1945') {
    // Swaying warm festoon string lights across top of fairground!
    ctx.strokeStyle = 'rgba(33, 23, 16, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + 36);
    ctx.quadraticCurveTo(b.x + b.w / 2, b.y + 68 + Math.sin(time * 1.4) * 4, b.x + b.w, b.y + 36);
    ctx.stroke();

    for (let i = 1; i < 10; i++) {
      const tPos = i / 10;
      const lx = b.x + b.w * tPos;
      const ly = b.y + 36 + Math.sin(tPos * Math.PI) * (32 + Math.sin(time * 1.4) * 4);
      const flicker = 0.8 + Math.sin(time * 5 + i * 2) * 0.2;
      drawGlow(ctx, lx, ly + 4, 24 * flicker, 'rgba(245, 196, 98, 0.42)');
      ctx.fillStyle = '#fff0be';
      ctx.beginPath();
      ctx.arc(lx, ly + 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (zone.id === 'thunder_clouds') {
    // Occasional gentle distant storm lightning glow
    const flash = Math.sin(time * 0.85) > 0.985 ? 0.2 : 0;
    if (flash > 0) {
      ctx.fillStyle = `rgba(248, 245, 232, ${flash})`;
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
  }
  ctx.restore();
}

function drawPortal(
  ctx: CanvasRenderingContext2D,
  portal: PortalDef,
  state: GameState,
  time: number
): void {
  const locked = Boolean(portal.requireFlag && !state.flags[portal.requireFlag]);
  const cx = portal.x + portal.w / 2;
  const cy = portal.y + portal.h / 2;

  ctx.save();
  if (!locked) {
    drawGlow(ctx, cx, cy, 48, `rgba(207, 160, 69, ${0.26 + Math.sin(time * 3) * 0.1})`);
  }
  ctx.fillStyle = locked
    ? 'rgba(56, 42, 32, 0.35)'
    : `rgba(207, 160, 69, ${0.24 + Math.sin(time * 3) * 0.1})`;
  ctx.strokeStyle = locked ? '#6b5743' : SEPIA.gold;
  ctx.lineWidth = 2;
  ctx.setLineDash(locked ? [5, 5] : []);
  ctx.beginPath();
  ctx.roundRect(portal.x, portal.y, portal.w, portal.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = locked ? '#4d3c2d' : SEPIA.ink;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  const label = t(portal.label, state.lang);
  ctx.fillText(locked ? `🔒 ${label}` : `➜ ${label}`, cx, cy + 4);
  ctx.restore();
}

function drawWorldHud(
  ctx: CanvasRenderingContext2D,
  _w: number,
  state: GameState,
  zone: ZoneDef
): void {
  const stats = getEffectiveStats(state);
  ctx.save();

  ctx.fillStyle = 'rgba(24, 16, 11, 0.9)';
  ctx.strokeStyle = '#9a805e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(14, 10, 315, 54, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = SEPIA.paperLight;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(t(zone.title, state.lang), 24, 30);

  ctx.fillStyle = '#c2ae8e';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText(`♪ ${zone.trackRef}`, 24, 50);

  ctx.fillStyle = 'rgba(24, 16, 11, 0.9)';
  ctx.strokeStyle = '#9a805e';
  ctx.beginPath();
  ctx.roundRect(338, 10, 295, 54, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = SEPIA.gold;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText(
    state.lang === 'ru'
      ? `УР.${state.player.level}  ·  ПЕТЛИ: ${state.player.tapeLoops}  ·  ДНЕВНИК: ${state.journal.length}/8`
      : `LV.${state.player.level}  ·  TAPES: ${state.player.tapeLoops}  ·  JOURNAL: ${state.journal.length}/8`,
    350,
    27
  );

  const hpRatio = Math.max(0, Math.min(1, state.player.hp / stats.maxHp));
  ctx.fillStyle = '#3b2b20';
  ctx.fillRect(350, 35, 128, 10);
  ctx.fillStyle = '#b84b39';
  ctx.fillRect(350, 35, 128 * hpRatio, 10);
  ctx.strokeStyle = '#c9b48c';
  ctx.lineWidth = 1;
  ctx.strokeRect(350, 35, 128, 10);
  ctx.fillStyle = '#f2e8d2';
  ctx.font = '10px Georgia, serif';
  ctx.fillText(`♥ ${state.player.hp}/${stats.maxHp}`, 350, 58);

  const brRatio = Math.max(0, Math.min(1, state.player.breath / stats.maxBreath));
  ctx.fillStyle = '#243030';
  ctx.fillRect(492, 35, 128, 10);
  ctx.fillStyle = '#6da19b';
  ctx.fillRect(492, 35, 128 * brRatio, 10);
  ctx.strokeStyle = '#c9b48c';
  ctx.strokeRect(492, 35, 128, 10);
  ctx.fillStyle = '#d9ebe8';
  ctx.fillText(`≈ ${state.player.breath}/${stats.maxBreath}`, 492, 58);

  // Clickable / tappable Field Song buttons at bottom-left!
  for (let i = 0; i < state.songs.length; i++) {
    const song = SONGS[state.songs[i]];
    const bx = 14 + i * 54;
    const by = 556;
    ctx.fillStyle = 'rgba(24, 16, 11, 0.88)';
    ctx.strokeStyle = song.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, 48, 32, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = song.color;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`♪ ${i + 1}`, bx + 24, by + 21);
  }
  ctx.textAlign = 'left';

  ctx.restore();
}
