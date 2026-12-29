import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, SHEET, STONE, TEAMS } from './constants.js';
import { bakeRinkBackdrop, bakeStoneSprite } from './textures.js';

export class IceRenderer {
  constructor(canvas, seed = 7) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.backdrop = bakeRinkBackdrop(seed);
    this.stoneSprites = {
      red: bakeStoneSprite('red', seed),
      gold: bakeStoneSprite('gold', seed),
    };
    this.dpr = 1;
    this.resize();
  }

  resize() {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = CANVAS_WIDTH * this.dpr;
    this.canvas.height = CANVAS_HEIGHT * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(state) {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle impact screen shake on takeout collisions
    if (state.shakeTime > 0) {
      const mag = state.shakeIntensity * (state.shakeTime / 0.25);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    ctx.drawImage(this.backdrop, 0, 0);

    this.drawWaitingStoneTrays(ctx, state.match);
    this.drawActiveBrushTrails(ctx, state.trails, state.ghostTrail);
    this.drawHouseShotHighlight(ctx, state.liveMeasurement);

    if (state.showAimPreview) {
      this.drawAimPreview(ctx, state.aimPreview, state.aimSweptPreview, state.aim);
    }

    // Stones below brooms/effects
    for (const stone of state.stones) {
      if (!stone.inPlay) continue;
      // Subtle speed motion-streaks on fast-moving knockout stones
      if (Math.hypot(stone.vx, stone.vy) > 95) {
        const sp = Math.hypot(stone.vx, stone.vy);
        const mx = stone.vx / sp;
        const my = stone.vy / sp;
        const len = Math.min(54, sp * 0.14);
        ctx.save();
        ctx.strokeStyle = stone.team === 'red' ? 'rgba(248, 113, 113, 0.55)' : 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        for (const off of [-10, 0, 10]) {
          ctx.beginPath();
          ctx.moveTo(stone.x - mx * 18 - my * off, stone.y - my * 18 + mx * off);
          ctx.lineTo(stone.x - mx * (18 + len) - my * off, stone.y - my * (18 + len) + mx * off);
          ctx.stroke();
        }
        ctx.restore();
      }
      this.drawStone(ctx, stone, state.liveMeasurement);
    }

    // Animated twin brooms when actively sweeping
    if (state.sweeping && state.deliveryStone && state.deliveryStone.inPlay) {
      this.drawSweepingBrooms(ctx, state.deliveryStone, state.sweepIntensity, state.time);
    }

    // Impact shockwaves & frost/granite particles
    this.drawShockwaves(ctx, state.shockwaves);
    this.drawParticles(ctx, state.particles);

    // End-of-end caliper measurement arcs & tags
    if (state.showCalipers && state.liveMeasurement && state.liveMeasurement.ranked.length > 0) {
      this.drawCalipers(ctx, state.liveMeasurement, state.match.phase === 'end_summary' || state.match.phase === 'match_over');
    }

    // Compact floating on-ice action callout
    if (state.callout && state.callout.alpha > 0.02) {
      this.drawOnIceCallout(ctx, state.callout);
    }

    ctx.restore();
  }

  drawWaitingStoneTrays(ctx, match) {
    const drawTeamRack = (teamKey, startY, count) => {
      const sprite = this.stoneSprites[teamKey];
      const shown = Math.min(8, Math.max(0, count));
      const miniR = 11.5;
      for (let i = 0; i < shown; i += 1) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = SHEET.left + 23 + col * 28;
        const cy = startY + row * 28;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 2;
        ctx.drawImage(sprite, cx - miniR - 3, cy - miniR - 3, (miniR + 3) * 2, (miniR + 3) * 2);
        ctx.restore();
        // Tiny handle bar dot
        ctx.fillStyle = TEAMS[teamKey].handleAccent;
        ctx.fillRect(cx - 4, cy - 1.5, 8, 3);
      }
    };

    const redTrayCount = Math.max(0, match.stonesLeft.red - (match.turnTeam === 'red' && match.phase === 'aim' ? 1 : 0));
    const goldTrayCount = Math.max(0, match.stonesLeft.gold - (match.turnTeam === 'gold' && match.phase === 'aim' ? 1 : 0));

    drawTeamRack('red', SHEET.top + 34, redTrayCount);
    drawTeamRack('gold', SHEET.bottom - 116, goldTrayCount);
  }

  drawActiveBrushTrails(ctx, trails, ghostTrail) {
    // Optional slate-navy un-swept reference curve to prove sweeping bends the line
    if (ghostTrail && ghostTrail.length > 2) {
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = 'rgba(15, 39, 68, 0.56)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ghostTrail[0].x, ghostTrail[0].y);
      for (let i = 1; i < ghostTrail.length; i += 1) {
        ctx.lineTo(ghostTrail[i].x, ghostTrail[i].y);
      }
      ctx.stroke();

      // Tiny pill neatly offset below the un-swept line, clear of the sliding stone
      const endPt = ghostTrail[ghostTrail.length - 1];
      const lblX = Math.max(SHEET.hogX + 60, Math.min(SHEET.teeX - 90, endPt.x - 42));
      const lblY = Math.max(SHEET.top + 38, Math.min(SHEET.bottom - 34, endPt.y + 38));
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(15, 39, 68, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(endPt.x - 10, endPt.y + 2);
      ctx.lineTo(lblX, lblY - 9);
      ctx.stroke();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.beginPath();
      ctx.roundRect(lblX - 44, lblY - 9, 88, 18, 9);
      ctx.fill();
      ctx.font = 'bold 8.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NO-SWEEP LINE', lblX, lblY);
      ctx.restore();
    }

    for (const trail of trails) {
      const pts = trail.points;
      if (pts.length < 2) continue;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft cold ice glide track
      ctx.strokeStyle = trail.isCurrent ? 'rgba(98, 174, 224, 0.36)' : 'rgba(130, 178, 214, 0.16)';
      ctx.lineWidth = trail.isCurrent ? 28 : 18;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      // Warmed polished cyan sweep glow ribbon & diagonal broom chevrons
      for (let i = 1; i < pts.length; i += 1) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const heat = Math.max(p0.heat || 0, p1.heat || 0);
        if (heat < 0.08) continue;

        const baseAlpha = trail.isCurrent ? heat : heat * 0.38;
        ctx.strokeStyle = `rgba(56, 189, 248, ${baseAlpha * 0.42})`;
        ctx.lineWidth = 22 + heat * 14;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(224, 249, 255, ${baseAlpha * 0.85})`;
        ctx.lineWidth = 5 + heat * 6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Diagonal frost brush hatch marks every other point
        if (trail.isCurrent && i % 2 === 0 && heat > 0.25) {
          const dx = p1.x - p0.x;
          const dy = p1.y - p0.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const half = 12 + heat * 6;
          ctx.strokeStyle = `rgba(255, 255, 255, ${heat * 0.65})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p1.x - nx * half - (dx / len) * 3, p1.y - ny * half - (dy / len) * 3);
          ctx.lineTo(p1.x + nx * half + (dx / len) * 3, p1.y + ny * half + (dy / len) * 3);
          ctx.stroke();
        }
      }

      ctx.restore();
    }
  }

  drawHouseShotHighlight(ctx, measurement) {
    if (!measurement || !measurement.shotStone) return;
    const s = measurement.shotStone;
    const team = TEAMS[s.team];
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = team.bandPrimary;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(SHEET.teeX, SHEET.centerY, s.distPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawAimPreview(ctx, basePath, sweptPath, aim) {
    if (!basePath || basePath.points.length < 2) return;

    // Swept max-reach ghost trajectory (subtle cyan)
    if (sweptPath && sweptPath.points.length > 2) {
      ctx.save();
      ctx.setLineDash([4, 7]);
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.52)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sweptPath.points[0].x, sweptPath.points[0].y);
      for (let i = 1; i < sweptPath.points.length; i += 1) {
        ctx.lineTo(sweptPath.points[i].x, sweptPath.points[i].y);
      }
      ctx.stroke();

      if (sweptPath.inPlay && !sweptPath.firstHit) {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.6)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sweptPath.endX, sweptPath.endY, STONE.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Primary un-swept predicted curl path
    ctx.save();
    ctx.setLineDash([9, 6]);
    ctx.strokeStyle = 'rgba(15, 39, 68, 0.78)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(basePath.points[0].x, basePath.points[0].y);
    for (let i = 1; i < basePath.points.length; i += 1) {
      ctx.lineTo(basePath.points[i].x, basePath.points[i].y);
    }
    ctx.stroke();

    // Inner bright guide line for high contrast on dark blue 12-ft ring
    ctx.setLineDash([9, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // Resting ghost stone OR takeout impact reticle
    if (basePath.firstHit) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(basePath.firstHit.x, basePath.firstHit.y, STONE.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.fill();
      ctx.restore();
    } else if (basePath.inPlay) {
      ctx.save();
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.strokeStyle = '#0f2744';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(basePath.endX, basePath.endY, STONE.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Skip's target broom marker on the target line
    const bx = SHEET.teeX;
    const by = aim.targetY;
    ctx.save();
    ctx.translate(bx, by);
    // Glow target dot
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    // Broom head tilted cleanly on target
    ctx.rotate(-0.35);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-10, -4.5, 20, 9, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.broomFelt;
    ctx.beginPath();
    ctx.roundRect(-8.5, -3.2, 17, 6.4, 2);
    ctx.fill();
    // Handle stub pointing away from shot
    ctx.strokeStyle = '#7c4720';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(26, -34);
    ctx.stroke();
    ctx.restore();

    // Small curl direction badge near delivery point
    ctx.save();
    const spinText = aim.spin > 0 ? 'IN-TURN ↻' : 'OUT-TURN ↺';
    ctx.font = 'bold 11px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(SHEET.deliveryX + 26, aim.releaseY - 38, 92, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spinText, SHEET.deliveryX + 72, aim.releaseY - 27);
    ctx.restore();
  }

  drawStone(ctx, stone, measurement) {
    const sprite = this.stoneSprites[stone.team];
    const team = TEAMS[stone.team];
    const drawSize = (STONE.radius + 6) * 2;
    const isShot = measurement && measurement.shotStone && measurement.shotStone.id === stone.id;

    // Soft cast shadow onto the pebbled ice
    ctx.save();
    ctx.fillStyle = 'rgba(12, 26, 44, 0.34)';
    ctx.beginPath();
    ctx.ellipse(stone.x + 2.5, stone.y + 4.5, STONE.radius + 0.5, STONE.radius - 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Shot-stone golden pulsing crown ring
    if (isShot) {
      ctx.save();
      ctx.strokeStyle = stone.team === 'red' ? '#ff6b6b' : '#facc15';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(stone.x, stone.y, STONE.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Main pre-baked speckled granite stone body
    ctx.drawImage(sprite, stone.x - drawSize * 0.5, stone.y - drawSize * 0.5, drawSize, drawSize);

    // Impact flash highlight on collisions
    if (stone.hitFlash > 0.05) {
      ctx.save();
      ctx.globalAlpha = stone.hitFlash * 0.7;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(stone.x, stone.y, STONE.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dynamic rotating T-handle
    ctx.save();
    ctx.translate(stone.x, stone.y);
    ctx.rotate(stone.angle);

    // Handle drop shadow on granite core
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.roundRect(-8.5, -2.5, 19, 7, 3);
    ctx.fill();

    // Handle metallic mount base plate
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Handle bar (beveled team color + bright highlight)
    ctx.fillStyle = team.handleColor;
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-8, -3.5, 17, 7, 3.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = team.handleAccent;
    ctx.beginPath();
    ctx.roundRect(-6, -2.3, 12, 2.2, 1.1);
    ctx.fill();

    // Brass center bolt cap
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Rank pip badge on #1 shot stone
    if (isShot) {
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(stone.x + 15, stone.y - 15, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 9px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('#1', stone.x + 15, stone.y - 14.5);
      ctx.restore();
    }
  }

  drawSweepingBrooms(ctx, stone, intensity, time) {
    const speed = Math.hypot(stone.vx, stone.vy) || 1;
    const dx = stone.vx / speed;
    const dy = stone.vy / speed;
    const nx = -dy;
    const ny = dx;
    const angle = Math.atan2(dy, dx);

    const drawSingleBroom = (lateralSide, phaseOffset) => {
      const scrubWave = Math.sin(time * 24 + phaseOffset);
      const ahead = STONE.radius + 20 + (lateralSide > 0 ? 5 : -1);
      const lateral = lateralSide * 20 + scrubWave * 14;
      const hx = stone.x + dx * ahead + nx * lateral;
      const hy = stone.y + dy * ahead + ny * lateral;

      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(angle);

      // Motion sweep streak behind felt pad
      ctx.fillStyle = `rgba(125, 232, 255, ${0.38 + intensity * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(-scrubWave * 5, 0, 14, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Broom brush pad shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.beginPath();
      ctx.roundRect(-8, -17, 17, 36, 4.5);
      ctx.fill();

      // Carbon/walnut brush handle angled out to side of lane
      ctx.strokeStyle = lateralSide < 0 ? '#8c4a20' : '#334155';
      ctx.lineWidth = 5.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(lateralSide < 0 ? -12 : -18, lateralSide * 82);
      ctx.stroke();

      // Brass/silver ferrule accent
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, lateralSide * 5);
      ctx.lineTo(lateralSide < 0 ? -2.5 : -4, lateralSide * 17);
      ctx.stroke();

      // Sweeping felt pad head (bright yellow/orange for instant visibility)
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-8, -17, 16, 34, 4);
      ctx.fill();
      ctx.fillStyle = lateralSide < 0 ? '#facc15' : '#fb923c';
      ctx.beginPath();
      ctx.roundRect(-6.2, -15, 12.4, 30, 3);
      ctx.fill();

      ctx.restore();
    };

    drawSingleBroom(-1, 0);
    drawSingleBroom(1, Math.PI * 0.85);

    // Compact glowing on-ice sweep meter tag
    ctx.save();
    const labelX = stone.x;
    const labelY = Math.max(SHEET.top + 38, stone.y - 48);
    ctx.fillStyle = 'rgba(10, 22, 38, 0.88)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(labelX - 68, labelY - 14, 136, 26, 13);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 11px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SWEEPING • HURRY!', labelX, labelY - 1);
    ctx.restore();
  }

  drawShockwaves(ctx, shockwaves) {
    for (const sw of shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 248, 220, ${alpha * 0.9})`;
      ctx.lineWidth = 2 + alpha * 5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.7})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawCalipers(ctx, measurement, showAllScored) {
    const scored = [];
    for (const entry of measurement.ranked) {
      if (entry.team === measurement.scoringTeam) scored.push(entry);
      else break;
    }
    const list = showAllScored ? measurement.ranked.slice(0, 4) : scored.slice(0, 2);

    // Pre-defined radial tag offsets cleanly placed outside the house stones (zero overlap!)
    const tagAnchors = [
      { tx: SHEET.teeX - 110, ty: SHEET.centerY - 122 },
      { tx: SHEET.teeX + 128, ty: SHEET.centerY - 116 },
      { tx: SHEET.teeX - 134, ty: SHEET.centerY + 126 },
      { tx: SHEET.teeX + 132, ty: SHEET.centerY + 114 },
    ];

    list.forEach((entry, idx) => {
      const isCounting = entry.team === measurement.scoringTeam && idx < scored.length;
      ctx.save();
      // Dashed measurement radius from pin to stone center
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isCounting ? '#facc15' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = isCounting ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(SHEET.teeX, SHEET.centerY);
      ctx.lineTo(entry.x, entry.y);
      ctx.stroke();

      // Subtle concentric arc matching this counting stone's radius from pin
      if (isCounting) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(SHEET.teeX, SHEET.centerY, entry.distPx, 0, Math.PI * 2);
        ctx.stroke();
      }

      const anchor = tagAnchors[idx] ?? { tx: entry.x, ty: entry.y - 34 };
      // Thin crisp leader line to offset distance pill
      ctx.setLineDash([]);
      ctx.strokeStyle = isCounting ? 'rgba(250, 204, 21, 0.85)' : 'rgba(203, 213, 225, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(entry.x, entry.y);
      ctx.lineTo(anchor.tx, anchor.ty);
      ctx.stroke();

      const text = `#${idx + 1} ${entry.distFeet.toFixed(1)}ft`;
      ctx.fillStyle = isCounting ? 'rgba(12, 22, 36, 0.94)' : 'rgba(30, 41, 59, 0.85)';
      ctx.strokeStyle = isCounting ? '#facc15' : '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(anchor.tx - 34, anchor.ty - 11, 68, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 10.5px "SF Mono", Menlo, monospace';
      ctx.fillStyle = isCounting ? '#fef9c3' : '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, anchor.tx, anchor.ty);
      ctx.restore();
    });
  }

  drawOnIceCallout(ctx, callout) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, callout.alpha);
    const w = Math.max(160, callout.text.length * 10 + 36);
    const x = callout.x ?? 690;
    const y = callout.y ?? 162;

    ctx.fillStyle = 'rgba(12, 22, 36, 0.9)';
    ctx.strokeStyle = callout.color ?? '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - w * 0.5, y - 18, w, 34, 17);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#fefce8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(callout.text, x, y - 1);
    ctx.restore();
  }
}
