import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  LAYOUT,
  PALETTE,
  SHEET,
  STONE,
  TEAMS,
} from './constants.js';
import { createRng, range } from './random.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function paintArenaFloor(ctx, rng) {
  const bgGrad = ctx.createRadialGradient(
    CANVAS_WIDTH * 0.52,
    SHEET.centerY,
    180,
    CANVAS_WIDTH * 0.5,
    SHEET.centerY,
    820,
  );
  bgGrad.addColorStop(0, '#1e2c3a');
  bgGrad.addColorStop(0.55, '#131d27');
  bgGrad.addColorStop(1, '#0b1118');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle dark oak apron slats flanking the rink rails
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 232, 196, 0.03)';
  ctx.lineWidth = 1;
  for (let y = LAYOUT.arenaTop; y < LAYOUT.arenaBottom; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y + range(rng, -0.5, 0.5));
    ctx.lineTo(CANVAS_WIDTH, y + range(rng, -0.5, 0.5));
    ctx.stroke();
  }
  ctx.restore();
}

function paintWalnutBoards(ctx, rng) {
  const { rinkLeft, rinkTop, rinkRight, rinkBottom, railThickness } = LAYOUT;
  const w = rinkRight - rinkLeft;
  const h = rinkBottom - rinkTop;

  // Outer drop shadow on club floor
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, rinkLeft, rinkTop, w, h, 14);
  ctx.fillStyle = PALETTE.railOuter;
  ctx.fill();
  ctx.restore();

  // Walnut base wood gradient
  const woodGrad = ctx.createLinearGradient(0, rinkTop, 0, rinkBottom);
  woodGrad.addColorStop(0, '#5a3720');
  woodGrad.addColorStop(0.06, '#3f2515');
  woodGrad.addColorStop(0.5, '#341f12');
  woodGrad.addColorStop(0.94, '#472a18');
  woodGrad.addColorStop(1, '#28170d');
  drawRoundedRect(ctx, rinkLeft, rinkTop, w, h, 14);
  ctx.fillStyle = woodGrad;
  ctx.fill();

  // Wood grain striations clipped to the rail ring
  ctx.save();
  drawRoundedRect(ctx, rinkLeft, rinkTop, w, h, 14);
  ctx.clip();
  ctx.strokeStyle = 'rgba(20, 10, 4, 0.28)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 60; i += 1) {
    const gy = rinkTop + range(rng, 2, h - 2);
    ctx.beginPath();
    ctx.moveTo(rinkLeft, gy);
    ctx.bezierCurveTo(
      rinkLeft + w * 0.33,
      gy + range(rng, -4, 4),
      rinkLeft + w * 0.66,
      gy + range(rng, -4, 4),
      rinkRight,
      gy,
    );
    ctx.stroke();
  }
  ctx.restore();

  // Inner slate bumper cushion strip
  const pad = railThickness - 5;
  drawRoundedRect(ctx, rinkLeft + pad, rinkTop + pad, w - pad * 2, h - pad * 2, 7);
  ctx.fillStyle = '#1f2937';
  ctx.fill();

  // Subtle brass bevel border along top rail rim
  drawRoundedRect(ctx, rinkLeft + 1.5, rinkTop + 1.5, w - 3, h - 3, 13);
  ctx.strokeStyle = 'rgba(212, 171, 90, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brass corner brackets with rivets
  const corners = [
    [rinkLeft + 10, rinkTop + 10],
    [rinkRight - 10, rinkTop + 10],
    [rinkLeft + 10, rinkBottom - 10],
    [rinkRight - 10, rinkBottom - 10],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(cx + 0.8, cy + 0.8, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brass hog-line indicator pods mounted in top and bottom rails
  for (const py of [rinkTop + railThickness * 0.5, rinkBottom - railThickness * 0.5]) {
    drawRoundedRect(ctx, SHEET.hogX - 18, py - 4, 36, 8, 4);
    ctx.fillStyle = '#17202b';
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(SHEET.hogX - 8, py, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(SHEET.hogX + 8, py, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stenciled sheet number plaques on rails
  ctx.save();
  ctx.font = 'bold 10px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(232, 200, 130, 0.78)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHEET A  •  HIGHLAND ICE', 740, rinkTop + railThickness * 0.45);
  ctx.fillText('GRANITE & ICE CURLING CLUB  •  EST. 1894', 740, rinkBottom - railThickness * 0.45);
  ctx.restore();
}

function paintPebbledIce(ctx, rng) {
  const iceW = SHEET.right - SHEET.left;
  const iceH = SHEET.bottom - SHEET.top;

  ctx.save();
  drawRoundedRect(ctx, SHEET.left, SHEET.top, iceW, iceH, 5);
  ctx.clip();

  // Base cool glacial ice gradient
  const iceGrad = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.left, SHEET.bottom);
  iceGrad.addColorStop(0, '#c8ddee');
  iceGrad.addColorStop(0.14, '#e0eef8');
  iceGrad.addColorStop(0.5, '#f0f7fc');
  iceGrad.addColorStop(0.86, '#dcebf7');
  iceGrad.addColorStop(1, '#c3d9eb');
  ctx.fillStyle = iceGrad;
  ctx.fillRect(SHEET.left, SHEET.top, iceW, iceH);

  // Subtle horizontal longitudinal scraper sheen lanes
  for (let i = 0; i < 95; i += 1) {
    const sy = SHEET.top + range(rng, 0, iceH);
    const alpha = range(rng, 0.025, 0.085);
    ctx.fillStyle = rng() > 0.45 ? `rgba(255,255,255,${alpha})` : `rgba(145,180,212,${alpha})`;
    ctx.fillRect(SHEET.left, sy, iceW, range(rng, 1, 3.8));
  }

  // Soft overhead curling-hall pendant lamp reflections
  const lampXs = [260, 560, 880, 1110];
  for (const lx of lampXs) {
    const glow = ctx.createRadialGradient(lx, SHEET.centerY, 12, lx, SHEET.centerY, 220);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    glow.addColorStop(0.55, 'rgba(230, 245, 255, 0.09)');
    glow.addColorStop(1, 'rgba(230, 245, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 230, SHEET.top, 460, iceH);
  }

  // Faint Free Guard Zone tint between hog line and tee line
  ctx.fillStyle = 'rgba(28, 83, 148, 0.032)';
  ctx.fillRect(SHEET.hogX, SHEET.top, SHEET.teeX - SHEET.hogX, iceH);

  // Ice paint house rings (frozen beneath the pebble layer)
  drawHouseRings(ctx);

  // Ghosted club crest watermark behind hog line
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#1b4775';
  ctx.strokeStyle = '#1b4775';
  ctx.translate(318, SHEET.centerY);
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GRANITE', 0, -10);
  ctx.fillText('& ICE', 0, 8);
  ctx.font = 'bold 9px "Trebuchet MS", sans-serif';
  ctx.fillText('CLUB NO. 1', 0, 26);
  ctx.restore();

  // Official regulation lines
  drawSheetLines(ctx);

  // Pebbled micro-droplet ice texture on top of the paint
  for (let i = 0; i < 4200; i += 1) {
    const px = SHEET.left + range(rng, 0, iceW);
    const py = SHEET.top + range(rng, 0, iceH);
    const pr = range(rng, 0.55, 1.45);
    if (rng() > 0.42) {
      ctx.fillStyle = `rgba(255, 255, 255, ${range(rng, 0.18, 0.46)})`;
    } else {
      ctx.fillStyle = `rgba(118, 158, 194, ${range(rng, 0.08, 0.22)})`;
    }
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft edge frost & board shadow vignette inside ice perimeter
  const topShadow = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.top + 22);
  topShadow.addColorStop(0, 'rgba(18, 34, 54, 0.28)');
  topShadow.addColorStop(1, 'rgba(18, 34, 54, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(SHEET.left, SHEET.top, iceW, 22);

  const botShadow = ctx.createLinearGradient(0, SHEET.bottom, 0, SHEET.bottom - 20);
  botShadow.addColorStop(0, 'rgba(18, 34, 54, 0.22)');
  botShadow.addColorStop(1, 'rgba(18, 34, 54, 0)');
  ctx.fillStyle = botShadow;
  ctx.fillRect(SHEET.left, SHEET.bottom - 20, iceW, 20);

  ctx.restore();
}

function drawHouseRings(ctx) {
  const cx = SHEET.teeX;
  const cy = SHEET.centerY;

  // 12-ft outer ring (deep royal navy)
  ctx.beginPath();
  ctx.arc(cx, cy, SHEET.houseR12, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.houseBlue;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.houseBlueDark;
  ctx.stroke();

  // 8-ft ring (bright glacial ice white)
  ctx.beginPath();
  ctx.arc(cx, cy, SHEET.houseR8, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.houseWhite;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(28, 83, 148, 0.22)';
  ctx.stroke();

  // 4-ft ring (club crimson)
  ctx.beginPath();
  ctx.arc(cx, cy, SHEET.houseR4, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.houseRed;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = PALETTE.houseRedDark;
  ctx.stroke();

  // Button (crisp white pin ring)
  ctx.beginPath();
  ctx.arc(cx, cy, SHEET.houseButton, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fbff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(150, 30, 30, 0.45)';
  ctx.stroke();

  // Ring distance callouts painted subtly into ice paint
  ctx.save();
  ctx.font = 'bold 10px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillText('12 FT', cx, cy - SHEET.houseR12 + 16);
  ctx.fillStyle = 'rgba(20, 60, 108, 0.58)';
  ctx.fillText('8 FT', cx, cy - SHEET.houseR8 + 15);
  ctx.fillStyle = 'rgba(255, 240, 240, 0.72)';
  ctx.fillText('4 FT', cx, cy - SHEET.houseR4 + 14);
  ctx.restore();
}

function drawSheetLines(ctx) {
  const { left, right, top, bottom, centerY, hogX, teeX, backX, hackX } = SHEET;

  // Center line (runs length of sheet)
  ctx.strokeStyle = PALETTE.lineInk;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left + 12, centerY);
  ctx.lineTo(right - 10, centerY);
  ctx.stroke();

  // Hog line (bold crimson stripe)
  ctx.strokeStyle = PALETTE.hogInk;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(hogX, top);
  ctx.lineTo(hogX, bottom);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 232, 232, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(hogX, top);
  ctx.lineTo(hogX, bottom);
  ctx.stroke();

  // Tee line
  ctx.strokeStyle = PALETTE.lineInk;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(teeX, top);
  ctx.lineTo(teeX, bottom);
  ctx.stroke();

  // Back line
  ctx.strokeStyle = 'rgba(27, 57, 94, 0.72)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(backX, top);
  ctx.lineTo(backX, bottom);
  ctx.stroke();

  // Subtle dashed Free Guard Zone outer boundary ticks
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(28, 83, 148, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(hogX + 12, SHEET.courtesyTopY);
  ctx.lineTo(teeX - SHEET.houseR12 + 20, SHEET.courtesyTopY);
  ctx.moveTo(hogX + 12, SHEET.courtesyBottomY);
  ctx.lineTo(teeX - SHEET.houseR12 + 20, SHEET.courtesyBottomY);
  ctx.stroke();
  ctx.restore();

  // Center pin crosshair dot
  ctx.fillStyle = '#0f2744';
  ctx.beginPath();
  ctx.arc(teeX, centerY, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(teeX, centerY, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Twin delivery hacks mounted on left ice
  ctx.save();
  for (const offsetY of [-16, 16]) {
    const hy = centerY + offsetY;
    drawRoundedRect(ctx, hackX - 18, hy - 9, 26, 18, 4);
    ctx.fillStyle = '#1f2937';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Rubber toe grip ribs
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    for (let rx = hackX - 12; rx <= hackX + 2; rx += 5) {
      ctx.beginPath();
      ctx.moveTo(rx, hy - 6);
      ctx.lineTo(rx, hy + 6);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Line labels painted subtly at top margin
  ctx.save();
  ctx.font = 'bold 10px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(20, 48, 82, 0.62)';
  ctx.textAlign = 'center';
  ctx.fillText('HACK', hackX - 4, top + 16);
  ctx.fillStyle = 'rgba(155, 28, 28, 0.8)';
  ctx.fillText('HOG LINE', hogX, top + 16);
  ctx.fillStyle = 'rgba(20, 48, 82, 0.7)';
  ctx.fillText('FREE GUARD ZONE', (hogX + teeX - SHEET.houseR12) * 0.5 + 16, top + 16);
  ctx.fillText('TEE', teeX, top + 16);
  ctx.fillText('BACK', backX, top + 16);
  ctx.restore();
}

function paintStoneTrayRecesses(ctx) {
  // Decorative side rack trays behind the hack for waiting stones
  const trayX = SHEET.left + 8;
  const trayW = 58;
  const trayH = 118;
  for (const ty of [SHEET.top + 16, SHEET.bottom - trayH - 16]) {
    drawRoundedRect(ctx, trayX, ty, trayW, trayH, 8);
    ctx.fillStyle = 'rgba(28, 42, 58, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 57, 94, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function bakeRinkBackdrop(seed = 7) {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  const rng = createRng(seed * 991 + 17);

  paintArenaFloor(ctx, rng);
  paintWalnutBoards(ctx, rng);
  paintPebbledIce(ctx, rng);
  paintStoneTrayRecesses(ctx);

  return canvas;
}

export function bakeStoneSprite(teamKey, seed = 42) {
  const team = TEAMS[teamKey];
  const scale = 2;
  const r = STONE.radius;
  const pad = 6;
  const dim = (r + pad) * 2 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const cx = r + pad;
  const cy = r + pad;
  const rng = createRng((teamKey === 'red' ? 101 : 202) * seed);

  // Outer polished dark granite bevel
  const bodyGrad = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.3, 2, cx, cy, r);
  bodyGrad.addColorStop(0, '#9aa5b1');
  bodyGrad.addColorStop(0.55, '#596574');
  bodyGrad.addColorStop(0.88, '#364150');
  bodyGrad.addColorStop(1, '#1f2732');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Speckled granite mineral grains on outer skirt
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.8, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 160; i += 1) {
    const a = range(rng, 0, Math.PI * 2);
    const d = Math.sqrt(rng()) * (r - 1);
    const gx = cx + Math.cos(a) * d;
    const gy = cy + Math.sin(a) * d;
    ctx.fillStyle = rng() > 0.48
      ? `rgba(235, 242, 248, ${range(rng, 0.2, 0.5)})`
      : `rgba(20, 26, 36, ${range(rng, 0.25, 0.55)})`;
    ctx.fillRect(gx, gy, range(rng, 0.9, 1.9), range(rng, 0.9, 1.9));
  }
  ctx.restore();

  // Team enamel colored ring band
  const bandGrad = ctx.createRadialGradient(cx - r * 0.22, cy - r * 0.22, 1, cx, cy, r * 0.78);
  bandGrad.addColorStop(0, team.bandHighlight);
  bandGrad.addColorStop(0.45, team.bandPrimary);
  bandGrad.addColorStop(1, team.bandDark);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
  ctx.fillStyle = bandGrad;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.stroke();

  // Inner granite cup disc
  const innerGrad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r * 0.42);
  innerGrad.addColorStop(0, '#c2ccd6');
  innerGrad.addColorStop(0.7, '#758291');
  innerGrad.addColorStop(1, '#414d5c');
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = innerGrad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.stroke();

  // Crisp glossy specular arc from overhead arena lights
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.85, -Math.PI * 0.88, -Math.PI * 0.22);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Thin crisp outer stroke for figure-ground punch against blue-white ice
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  return canvas;
}
