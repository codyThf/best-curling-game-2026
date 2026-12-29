import {
  AI_DIFFICULTIES,
  MATCH_CONFIG,
  PHYSICS,
  SHEET,
  WEIGHT_PRESETS,
} from './constants.js';
import { chooseAiShot, decideAiSweep } from './ai-skip.js';
import { CurlingAudio } from './audio.js';
import {
  advanceAfterShot,
  createMatchState,
  enforceFreeGuardZone,
  measureEnd,
  prepareNextShot,
  startNextEnd,
} from './curling-rules.js';
import { createHud } from './hud.js';
import { IceRenderer } from './ice-renderer.js';
import { InputController } from './input.js';
import {
  anyStoneMoving,
  computeLaunchVector,
  createStone,
  predictStonePath,
  stepPhysics,
  weightToSpeed,
} from './physics.js';
import { createRng, range } from './random.js';
import { loadShowcaseShot } from './shots.js';

export class CurlingGame {
  constructor(canvas, hudRoot, options = {}) {
    this.seed = Number(options.seed) || 7;
    this.rng = createRng(this.seed);
    this.canvas = canvas;
    this.audio = new CurlingAudio();
    this.renderer = new IceRenderer(canvas, this.seed);
    this.stones = [];
    this.trails = [];
    this.ghostTrail = null;
    this.particles = [];
    this.shockwaves = [];
    this.callout = null;
    this.deliveryStoneId = null;
    this.liveMeasurement = null;
    this.aimPreview = null;
    this.aimSweptPreview = null;

    this.aim = {
      releaseY: SHEET.centerY,
      targetY: SHEET.centerY,
      weight: WEIGHT_PRESETS.draw.weight,
      spin: 1,
    };

    this.match = createMatchState({
      totalEnds: MATCH_CONFIG.defaultEnds,
      mode: MATCH_CONFIG.defaultMode,
      difficulty: MATCH_CONFIG.defaultDifficulty,
    });
    this.pendingTotalEnds = MATCH_CONFIG.defaultEnds;
    this.pendingMode = MATCH_CONFIG.defaultMode;

    this.sweeping = false;
    this.sweepKeyHeld = false;
    this.sweepIntensity = 0;
    this.aiSweepTarget = { x: SHEET.teeX, y: SHEET.centerY };
    this.aiDelayTimer = 0;
    this.settleTimer = 0;
    this.paused = false;
    this.time = 0;
    this.accumulator = 0;
    this.lastFrameAt = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.nextStoneSerial = 1;
    this.hogChimePlayed = false;

    this.hud = createHud(hudRoot, {
      onSetSpin: (spin) => this.setSpin(spin),
      onSetWeight: (weight) => this.setWeight(weight),
      onPresetWeight: (name) => this.applyPresetWeight(name),
      onPrimaryAction: () => this.handlePrimaryAction(),
      onToggleMode: () => this.toggleMode(),
      onCycleDifficulty: () => this.cycleDifficulty(),
      onToggleMute: () => this.toggleMute(),
      onRestart: () => this.startNewMatch(),
      onNextEnd: () => this.proceedAfterEnd(),
      onStartMatch: () => this.startNewMatch(),
      onSelectTotalEnds: (ends) => {
        this.pendingTotalEnds = ends;
      },
      onSelectMode: (mode) => {
        this.pendingMode = mode;
      },
    });

    this.input = new InputController(canvas, {
      onUnlockAudio: () => this.audio.unlock(),
      onAimPointer: (x, y) => this.handleAimPointer(x, y),
      onAdjustWeight: (delta) => this.setWeight(this.aim.weight + delta),
      onToggleSpin: () => this.setSpin(this.aim.spin > 0 ? -1 : 1),
      onSweepKey: (down) => {
        this.sweepKeyHeld = down;
      },
      onScrubSweep: (amount) => this.triggerSweepScrub(amount),
      onSweepOrNudge: (dir) => this.handleSweepOrNudge(dir),
      onDeliver: () => this.handlePrimaryAction(),
      onPresetWeight: (name) => this.applyPresetWeight(name),
      onToggleMute: () => this.toggleMute(),
      onTogglePause: () => {
        this.paused = !this.paused;
      },
      onRestart: () => this.startNewMatch(),
    });

    this.setupShotOrTitle(options.shot ?? null);
    window.addEventListener('resize', () => this.renderer.resize());
    this.startLoop();
  }

  setupShotOrTitle(shotName) {
    if (shotName && loadShowcaseShot(this, shotName)) {
      this.recomputeLiveMeasurement();
      this.syncHud();
      this.renderFrame();
      return;
    }
    this.resetMatch({ totalEnds: this.pendingTotalEnds, mode: this.pendingMode, phase: 'title' });
    // Populate a subtle scenic ice board behind the welcome card
    this.stones.push(
      createStone({ id: 'demo_1', team: 'gold', x: SHEET.teeX - 18, y: SHEET.centerY + 8, angle: 0.6 }),
      createStone({ id: 'demo_2', team: 'red', x: SHEET.teeX + 38, y: SHEET.centerY - 42, angle: 1.8 }),
      createStone({ id: 'demo_3', team: 'gold', x: SHEET.teeX + 54, y: SHEET.centerY + 68, angle: -0.5 }),
      createStone({ id: 'demo_4', team: 'red', x: 740, y: SHEET.centerY - 24, angle: 1.1 }),
    );
    this.recomputeLiveMeasurement();
    this.refreshAimPreview();
    this.syncHud();
    this.renderFrame();
  }

  resetMatch({ totalEnds = this.pendingTotalEnds, mode = this.pendingMode, difficulty = this.match?.difficulty ?? MATCH_CONFIG.defaultDifficulty, phase = 'aim' } = {}) {
    this.match = createMatchState({ totalEnds, mode, difficulty });
    this.match.phase = phase;
    this.stones = [];
    this.trails = [];
    this.ghostTrail = null;
    this.particles = [];
    this.shockwaves = [];
    this.callout = null;
    this.deliveryStoneId = null;
    this.sweeping = false;
    this.sweepIntensity = 0;
    this.aiDelayTimer = 0;
    this.nextStoneSerial = 1;
    this.aim = {
      releaseY: SHEET.centerY,
      targetY: SHEET.centerY,
      weight: WEIGHT_PRESETS.draw.weight,
      spin: 1,
    };
    this.recomputeLiveMeasurement();
    this.refreshAimPreview();
    this.syncHud();
  }

  startNewMatch() {
    this.audio.unlock();
    this.resetMatch({ totalEnds: this.pendingTotalEnds, mode: this.pendingMode, phase: 'aim' });
    this.showCallout(`END 1 • ${this.match.turnTeam.toUpperCase()} OPENS`, '#facc15', 2.2);
  }

  proceedAfterEnd() {
    this.audio.unlock();
    if (this.match.phase === 'match_over') {
      this.startNewMatch();
      return;
    }
    if (this.match.phase !== 'end_summary') return;
    startNextEnd(this.match);
    this.stones = [];
    this.trails = [];
    this.ghostTrail = null;
    this.particles = [];
    this.shockwaves = [];
    this.deliveryStoneId = null;
    this.recomputeLiveMeasurement();
    this.refreshAimPreview();
    this.showCallout(`END ${this.match.end} • HAMMER: ${this.match.hammer.toUpperCase()}`, '#facc15', 2.4);
    this.syncHud();
  }

  isAiTurn() {
    return this.match.mode === 'ai' && this.match.turnTeam === 'gold';
  }

  setSpin(spin) {
    if (this.match.phase !== 'aim' || this.isAiTurn()) return;
    this.aim.spin = spin >= 0 ? 1 : -1;
    this.refreshAimPreview();
    this.syncHud();
  }

  setWeight(weight) {
    if (this.match.phase !== 'aim' || this.isAiTurn()) return;
    this.aim.weight = Math.max(18, Math.min(98, weight));
    this.refreshAimPreview();
    this.syncHud();
  }

  applyPresetWeight(name) {
    const preset = WEIGHT_PRESETS[name];
    if (!preset) return;
    this.setWeight(preset.weight);
  }

  handleAimPointer(x, y) {
    if (this.match.phase !== 'aim' || this.isAiTurn()) return;
    if (x < SHEET.hogX - 40) {
      this.aim.releaseY = Math.max(
        SHEET.centerY - PHYSICS.maxReleaseOffsetY,
        Math.min(SHEET.centerY + PHYSICS.maxReleaseOffsetY, y),
      );
    } else {
      this.aim.targetY = Math.max(
        SHEET.centerY - PHYSICS.maxAimOffsetY,
        Math.min(SHEET.centerY + PHYSICS.maxAimOffsetY, y),
      );
    }
    this.refreshAimPreview();
  }

  handleSweepOrNudge(dir) {
    if (this.match.phase === 'delivering' && !this.isAiTurn()) {
      this.triggerSweepScrub(PHYSICS.scrubBoost * 1.15);
      return;
    }
    if (this.match.phase === 'aim' && !this.isAiTurn()) {
      this.aim.targetY = Math.max(
        SHEET.centerY - PHYSICS.maxAimOffsetY,
        Math.min(SHEET.centerY + PHYSICS.maxAimOffsetY, this.aim.targetY + dir * 10),
      );
      this.refreshAimPreview();
    }
  }

  triggerSweepScrub(amount) {
    if (this.match.phase !== 'delivering' || this.isAiTurn()) return;
    const stone = this.getDeliveryStone();
    if (!stone || !stone.crossedHog) return;
    this.sweepIntensity = Math.min(1, this.sweepIntensity + amount);
    this.audio.playSweepSwish(this.sweepIntensity);
  }

  handlePrimaryAction() {
    this.audio.unlock();
    if (this.match.phase === 'title') {
      this.startNewMatch();
      return;
    }
    if (this.match.phase === 'end_summary' || this.match.phase === 'match_over') {
      this.proceedAfterEnd();
      return;
    }
    if (this.match.phase === 'delivering') {
      this.triggerSweepScrub(0.42);
      return;
    }
    if (this.match.phase === 'aim' && !this.isAiTurn()) {
      this.deliverCurrentShot();
    }
  }

  toggleMode() {
    const next = this.match.mode === 'ai' ? 'local' : 'ai';
    this.match.mode = next;
    this.pendingMode = next;
    this.syncHud();
  }

  cycleDifficulty() {
    const keys = Object.keys(AI_DIFFICULTIES);
    const idx = keys.indexOf(this.match.difficulty);
    this.match.difficulty = keys[(idx + 1) % keys.length];
    this.syncHud();
  }

  toggleMute() {
    this.audio.toggleMute();
    this.syncHud();
  }

  refreshAimPreview() {
    if (this.match.phase !== 'aim' && this.match.phase !== 'title') {
      this.aimPreview = null;
      this.aimSweptPreview = null;
      return;
    }
    const existing = this.stones.filter((s) => s.id !== 'aim_ready' && s.inPlay);
    this.aimPreview = predictStonePath({
      releaseY: this.aim.releaseY,
      targetY: this.aim.targetY,
      weight: this.aim.weight,
      spin: this.aim.spin,
      existingStones: existing,
      sweepIntensity: 0,
      maxSteps: 860,
    });
    this.aimSweptPreview = predictStonePath({
      releaseY: this.aim.releaseY,
      targetY: this.aim.targetY,
      weight: this.aim.weight,
      spin: this.aim.spin,
      existingStones: existing,
      sweepIntensity: 0.9,
      maxSteps: 920,
    });
  }

  getDeliveryStone() {
    return this.stones.find((s) => s.id === this.deliveryStoneId) ?? null;
  }

  deliverCurrentShot(overrideShot = null) {
    if (this.match.phase !== 'aim') return;
    const shot = overrideShot ?? this.aim;
    this.stones = this.stones.filter((s) => s.id !== 'aim_ready');
    prepareNextShot(this.match, this.stones);

    const speed = weightToSpeed(shot.weight);
    const launch = computeLaunchVector(shot.releaseY, shot.targetY, speed);
    const id = `stone_${this.match.end}_${this.nextStoneSerial++}`;
    const stone = createStone({
      id,
      team: this.match.turnTeam,
      x: launch.x,
      y: launch.y,
      vx: launch.vx,
      vy: launch.vy,
      spin: shot.spin,
      stoneNumber: this.match.stonesThrownThisEnd + 1,
    });
    this.stones.push(stone);
    this.deliveryStoneId = id;
    this.hogChimePlayed = false;
    this.sweepIntensity = 0;
    this.sweeping = false;
    this.settleTimer = 0;
    this.match.phase = 'delivering';

    // Dim previous trails slightly and start fresh current trail
    for (const tr of this.trails) tr.isCurrent = false;
    if (this.trails.length > 4) this.trails.shift();
    this.trails.push({ stoneId: id, isCurrent: true, points: [{ x: stone.x, y: stone.y, heat: 0 }] });
    this.ghostTrail = null;

    this.audio.playRelease(shot.weight);
    this.refreshAimPreview();
    this.syncHud();
  }

  recomputeLiveMeasurement() {
    this.liveMeasurement = measureEnd(this.stones);
  }

  showCallout(text, color = '#facc15', duration = 2.0, x = 690, y = 152) {
    this.callout = { text, color, life: duration, maxLife: duration, alpha: 1, x, y };
  }

  spawnSweepParticles(stone, count = 4) {
    const speed = Math.hypot(stone.vx, stone.vy) || 1;
    const dx = stone.vx / speed;
    const dy = stone.vy / speed;
    for (let i = 0; i < count; i += 1) {
      const px = stone.x + dx * range(this.rng, 18, 38) + range(this.rng, -24, 24);
      const py = stone.y + dy * range(this.rng, 18, 38) + range(this.rng, -24, 24);
      this.particles.push({
        x: px,
        y: py,
        vx: -dx * range(this.rng, 20, 75) + range(this.rng, -45, 45),
        vy: -dy * range(this.rng, 20, 75) + range(this.rng, -45, 45),
        size: range(this.rng, 1.4, 3.6),
        color: this.rng() > 0.35 ? '#e0f2fe' : '#7dd3fc',
        life: range(this.rng, 0.25, 0.68),
        maxLife: 0.68,
      });
    }
  }

  spawnCollisionSparks(x, y, count = 18) {
    for (let i = 0; i < count; i += 1) {
      const ang = range(this.rng, 0, Math.PI * 2);
      const spd = range(this.rng, 35, 195);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: range(this.rng, 1.6, 3.8),
        color: this.rng() > 0.4 ? '#fef08a' : '#f8fafc',
        life: range(this.rng, 0.25, 0.55),
        maxLife: 0.55,
      });
    }
  }

  stepSimulation(dt) {
    this.time += dt;

    // Decay particles, shockwaves, callout, camera shake
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = this.shockwaves[i];
      sw.radius += 165 * dt;
      sw.life -= dt;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.callout) {
      this.callout.life -= dt;
      this.callout.alpha = this.callout.life < 0.5 ? Math.max(0, this.callout.life / 0.5) : 1;
      if (this.callout.life <= 0) this.callout = null;
    }

    // Handle AI turn trigger during aiming phase
    if (this.match.phase === 'aim' && this.isAiTurn()) {
      this.aiDelayTimer += dt;
      if (this.aiDelayTimer >= 0.75) {
        this.aiDelayTimer = 0;
        const choice = chooseAiShot(this.match, this.stones, this.rng);
        this.aim = {
          releaseY: choice.releaseY,
          targetY: choice.targetY,
          weight: choice.weight,
          spin: choice.spin,
        };
        this.aiSweepTarget = { x: SHEET.teeX, y: choice.targetY };
        this.showCallout(`AI SKIP: ${choice.intent}`, '#facc15', 1.8);
        this.deliverCurrentShot(choice);
      }
      return;
    }

    if (this.match.phase !== 'delivering') {
      this.audio.updateSlideRumble(0);
      return;
    }

    const delivery = this.getDeliveryStone();
    if (delivery && delivery.inPlay && delivery.crossedHog) {
      if (!this.hogChimePlayed) {
        this.hogChimePlayed = true;
        this.audio.playHogChime();
      }
      if (this.isAiTurn()) {
        const aiWant = decideAiSweep(delivery, this.aiSweepTarget.x, this.aiSweepTarget.y);
        this.sweepIntensity = Math.max(0, this.sweepIntensity * 0.85 + aiWant * 0.15);
      } else if (this.sweepKeyHeld) {
        this.sweepIntensity = Math.min(1, this.sweepIntensity + dt * 3.8);
        this.audio.playSweepSwish(this.sweepIntensity);
      } else {
        this.sweepIntensity = Math.max(0, this.sweepIntensity - PHYSICS.sweepDecayPerSec * dt);
      }
      this.sweeping = this.sweepIntensity > 0.14;
      if (this.sweeping && Math.random() < 0.65) {
        this.spawnSweepParticles(delivery, 2);
      }
    } else {
      this.sweepIntensity = 0;
      this.sweeping = false;
    }

    const events = [];
    stepPhysics(this.stones, dt, {
      deliveryId: this.deliveryStoneId,
      sweepIntensity: this.sweepIntensity,
      events,
    });

    if (delivery && delivery.inPlay) {
      const currentTrail = this.trails.find((t) => t.stoneId === delivery.id);
      if (currentTrail) {
        const last = currentTrail.points[currentTrail.points.length - 1];
        if (!last || Math.hypot(delivery.x - last.x, delivery.y - last.y) > 8) {
          currentTrail.points.push({ x: delivery.x, y: delivery.y, heat: delivery.sweepHeat });
        }
      }
      this.audio.updateSlideRumble(Math.hypot(delivery.vx, delivery.vy));
    } else {
      this.audio.updateSlideRumble(0);
    }

    for (const ev of events) {
      if (ev.type === 'stone_hit') {
        this.audio.playGraniteClack(ev.speed);
        this.shockwaves.push({ x: ev.x, y: ev.y, radius: 14, life: 0.36, maxLife: 0.36 });
        this.spawnCollisionSparks(ev.x, ev.y, Math.min(28, 8 + Math.floor(ev.speed / 16)));
        this.shakeTime = Math.min(0.25, 0.12 + ev.speed / 1600);
        this.shakeIntensity = Math.min(10, ev.speed / 38);
        if (ev.speed > 180) this.showCallout('TAKEOUT!', '#fb923c', 1.4, ev.x, Math.max(150, ev.y - 44));
      } else if (ev.type === 'hog_violation') {
        this.showCallout('HOGGED — REMOVED', '#f87171', 2.0);
      } else if (ev.type === 'out_back' || ev.type === 'out_side') {
        this.showCallout('STONE OUT', '#94a3b8', 1.2, Math.min(1110, ev.x), Math.max(165, Math.min(540, ev.y)));
      }
    }

    this.recomputeLiveMeasurement();

    if (!anyStoneMoving(this.stones)) {
      this.settleTimer += dt;
      if (this.settleTimer >= 0.42) {
        this.finishShot();
      }
    } else {
      this.settleTimer = 0;
    }
  }

  finishShot() {
    this.sweeping = false;
    this.sweepIntensity = 0;
    this.audio.updateSlideRumble(0);

    const fgzResult = enforceFreeGuardZone(this.match, this.stones, this.deliveryStoneId);
    if (fgzResult.violated) {
      this.stones = fgzResult.stones;
      this.showCallout('FGZ VIOLATION — GUARD RESTORED', '#f87171', 2.8);
    }

    this.deliveryStoneId = null;
    const outcome = advanceAfterShot(this.match, this.stones);
    this.recomputeLiveMeasurement();

    if (outcome.endComplete) {
      this.audio.playEndChord(outcome.result.scoringTeam !== null);
      this.showCallout(outcome.result.label, '#facc15', 3.0);
    } else {
      this.refreshAimPreview();
      if (this.isAiTurn()) this.aiDelayTimer = 0;
    }
    this.syncHud();
  }

  syncHud() {
    this.hud.update({
      match: this.match,
      aim: this.aim,
      sweeping: this.sweeping,
      sweepIntensity: this.sweepIntensity,
      liveMeasurement: this.liveMeasurement,
      muted: this.audio.muted,
    });
  }

  renderFrame() {
    const delivery = this.getDeliveryStone();
    this.renderer.render({
      match: this.match,
      stones: this.stones,
      trails: this.trails,
      ghostTrail: this.ghostTrail,
      particles: this.particles,
      shockwaves: this.shockwaves,
      callout: this.callout,
      aim: this.aim,
      aimPreview: this.aimPreview,
      aimSweptPreview: this.aimSweptPreview,
      showAimPreview: this.match.phase === 'aim' && !this.isAiTurn(),
      showCalipers: this.match.phase === 'end_summary' || this.match.phase === 'match_over',
      sweeping: this.sweeping,
      sweepIntensity: this.sweepIntensity,
      deliveryStone: delivery,
      liveMeasurement: this.liveMeasurement,
      time: this.time,
      shakeTime: this.shakeTime,
      shakeIntensity: this.shakeIntensity,
    });
  }

  startLoop() {
    this.lastFrameAt = performance.now();
    const tick = (now) => {
      const elapsed = Math.min(0.05, Math.max(0, (now - this.lastFrameAt) / 1000));
      this.lastFrameAt = now;
      if (!this.paused) {
        this.accumulator += elapsed;
        while (this.accumulator >= PHYSICS.fixedDt) {
          this.stepSimulation(PHYSICS.fixedDt);
          this.accumulator -= PHYSICS.fixedDt;
        }
        if (this.match.phase === 'delivering') {
          this.syncHud();
        }
      }
      this.renderFrame();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
