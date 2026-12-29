import { PHYSICS, SHEET, STONE } from './constants.js';

export function weightToSpeed(weightPct) {
  const clamped = Math.max(0, Math.min(100, weightPct));
  return PHYSICS.minLaunchSpeed + (clamped / 100) * (PHYSICS.maxLaunchSpeed - PHYSICS.minLaunchSpeed);
}

export function speedToWeight(speed) {
  const norm = (speed - PHYSICS.minLaunchSpeed) / (PHYSICS.maxLaunchSpeed - PHYSICS.minLaunchSpeed);
  return Math.max(0, Math.min(100, norm * 100));
}

export function createStone({ id, team, x, y, vx = 0, vy = 0, spin = 1, angle = 0, stoneNumber = 0 }) {
  return {
    id,
    team,
    x,
    y,
    vx,
    vy,
    spin,
    angle,
    omega: spin * 2.15,
    radius: STONE.radius,
    stoneNumber,
    active: true,
    inPlay: true,
    crossedHog: x >= SHEET.hogX,
    wasSwept: false,
    sweepHeat: 0,
    lastHitSpeed: 0,
    hitFlash: 0,
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

export function isInFreeGuardZone(stone) {
  if (!stone.inPlay || !stone.crossedHog) return false;
  if (stone.x >= SHEET.teeX) return false;
  const distToPin = Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.centerY);
  return distToPin > SHEET.houseR12 + stone.radius;
}

export function isTouchingHouse(stone) {
  if (!stone.inPlay) return false;
  return Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.centerY) <= SHEET.houseR12 + stone.radius;
}

export function computeLaunchVector(releaseY, targetY, speed) {
  const clampedReleaseY = Math.max(
    SHEET.centerY - PHYSICS.maxReleaseOffsetY,
    Math.min(SHEET.centerY + PHYSICS.maxReleaseOffsetY, releaseY),
  );
  const clampedTargetY = Math.max(
    SHEET.centerY - PHYSICS.maxAimOffsetY,
    Math.min(SHEET.centerY + PHYSICS.maxAimOffsetY, targetY),
  );
  const dx = SHEET.teeX - SHEET.deliveryX;
  const dy = clampedTargetY - clampedReleaseY;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x: SHEET.deliveryX,
    y: clampedReleaseY,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
  };
}

export function computeDragDecel(speed, sweepIntensity = 0) {
  const grab = PHYSICS.lowSpeedDrag / (1 + speed / PHYSICS.grabSpeed);
  const base = PHYSICS.baseDrag + grab;
  return base * (1 - PHYSICS.sweepDragReduction * sweepIntensity);
}

export function computeCurlAccel(speed, spin, sweepIntensity = 0) {
  if (speed <= 0.1 || spin === 0) return 0;
  const fade = 0.38 + 1.25 * Math.exp(-speed / PHYSICS.curlFadeSpeed);
  const taper = Math.min(1, speed / 34);
  const sweepStraighten = 1 - PHYSICS.sweepCurlReduction * sweepIntensity;
  return spin * PHYSICS.curlAccel * fade * taper * sweepStraighten;
}

function stepMotion(stone, dt, sweepIntensity) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < STONE.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.omega *= Math.max(0, 1 - dt * 5);
    if (Math.abs(stone.omega) < STONE.stopSpin) stone.omega = 0;
    return;
  }

  const invSpeed = 1 / speed;
  const dirX = stone.vx * invSpeed;
  const dirY = stone.vy * invSpeed;

  const drag = computeDragDecel(speed, sweepIntensity);
  const newSpeed = Math.max(0, speed - drag * dt);

  const perpX = -dirY;
  const perpY = dirX;
  const curl = computeCurlAccel(speed, stone.spin, sweepIntensity);

  let vx = dirX * newSpeed + perpX * curl * dt;
  let vy = dirY * newSpeed + perpY * curl * dt;

  const postSpeed = Math.hypot(vx, vy);
  if (postSpeed > 0.001 && postSpeed > newSpeed) {
    const scale = newSpeed / postSpeed;
    vx *= scale;
    vy *= scale;
  }

  stone.vx = vx;
  stone.vy = vy;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;

  const spinDrag = 1 - PHYSICS.angularDrag * dt;
  stone.omega *= Math.max(0.2, spinDrag);
  stone.angle += stone.omega * dt;

  if (!stone.crossedHog && stone.x >= SHEET.hogX) {
    stone.crossedHog = true;
  }
  if (sweepIntensity > 0.08) {
    stone.wasSwept = true;
    stone.sweepHeat = Math.min(1, stone.sweepHeat + sweepIntensity * dt * 3);
  } else {
    stone.sweepHeat = Math.max(0, stone.sweepHeat - dt * 1.1);
  }
}

function resolveCollisions(stones, events) {
  const n = stones.length;
  for (let i = 0; i < n; i += 1) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < n; j += 1) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq < 0.0001) continue;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;

      a.x -= nx * overlap * 0.502;
      a.y -= ny * overlap * 0.502;
      b.x += nx * overlap * 0.502;
      b.y += ny * overlap * 0.502;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;
      if (velAlongNormal > 0) continue;

      const jImpulse = (-(1 + STONE.restitution) * velAlongNormal) / 2;
      const ix = jImpulse * nx;
      const iy = jImpulse * ny;

      a.vx -= ix;
      a.vy -= iy;
      b.vx += ix;
      b.vy += iy;

      // Tangential gear-effect spin transfer on granite contact
      const tx = -ny;
      const ty = nx;
      const vt = rvx * tx + rvy * ty;
      const transfer = Math.max(-1.6, Math.min(1.6, vt * 0.006)) * PHYSICS.spinTransfer;
      a.omega -= transfer;
      b.omega += transfer;

      const impactSpeed = Math.abs(velAlongNormal);
      a.lastHitSpeed = Math.max(a.lastHitSpeed, impactSpeed);
      b.lastHitSpeed = Math.max(b.lastHitSpeed, impactSpeed);
      a.hitFlash = Math.min(1, impactSpeed / 220);
      b.hitFlash = Math.min(1, impactSpeed / 220);

      if (events) {
        events.push({
          type: 'stone_hit',
          x: (a.x + b.x) * 0.5,
          y: (a.y + b.y) * 0.5,
          nx,
          ny,
          speed: impactSpeed,
          aId: a.id,
          bId: b.id,
        });
      }
    }
  }
}

function checkBoundsAndLines(stones, deliveryId, events) {
  for (const stone of stones) {
    if (!stone.inPlay) continue;

    if (stone.y - stone.radius <= SHEET.top || stone.y + stone.radius >= SHEET.bottom) {
      stone.inPlay = false;
      stone.vx = 0;
      stone.vy = 0;
      if (events) {
        events.push({
          type: 'out_side',
          x: stone.x,
          y: stone.y,
          stoneId: stone.id,
        });
      }
      continue;
    }

    if (stone.x - stone.radius > SHEET.backX) {
      stone.inPlay = false;
      stone.vx = 0;
      stone.vy = 0;
      if (events) {
        events.push({
          type: 'out_back',
          x: stone.x,
          y: stone.y,
          stoneId: stone.id,
        });
      }
      continue;
    }

    if (stone.x + stone.radius >= SHEET.right) {
      stone.inPlay = false;
      stone.vx = 0;
      stone.vy = 0;
      if (events) {
        events.push({ type: 'out_back', x: stone.x, y: stone.y, stoneId: stone.id });
      }
      continue;
    }

    const speed = Math.hypot(stone.vx, stone.vy);
    if (stone.id === deliveryId && speed < STONE.stopSpeed && !stone.crossedHog) {
      stone.inPlay = false;
      if (events) {
        events.push({ type: 'hog_violation', x: stone.x, y: stone.y, stoneId: stone.id });
      }
    }
  }
}

export function stepPhysics(stones, dt, options = {}) {
  const { deliveryId = null, sweepIntensity = 0, events = null } = options;
  for (const stone of stones) {
    if (!stone.inPlay) continue;
    const isDeliveryStone = stone.id === deliveryId;
    const effectiveSweep = isDeliveryStone && stone.crossedHog ? sweepIntensity : 0;
    stepMotion(stone, dt, effectiveSweep);
    if (stone.hitFlash > 0) {
      stone.hitFlash = Math.max(0, stone.hitFlash - dt * 2.8);
    }
  }
  resolveCollisions(stones, events);
  checkBoundsAndLines(stones, deliveryId, events);
}

export function anyStoneMoving(stones) {
  for (const s of stones) {
    if (!s.inPlay) continue;
    if (Math.hypot(s.vx, s.vy) >= STONE.stopSpeed) return true;
  }
  return false;
}

export function predictStonePath({
  releaseY,
  targetY,
  weight,
  spin,
  existingStones = [],
  sweepIntensity = 0,
  maxSteps = 900,
}) {
  const speed = weightToSpeed(weight);
  const launch = computeLaunchVector(releaseY, targetY, speed);
  const ghost = createStone({
    id: '__preview__',
    team: 'red',
    x: launch.x,
    y: launch.y,
    vx: launch.vx,
    vy: launch.vy,
    spin,
  });
  const simStones = cloneStones(existingStones);
  simStones.push(ghost);

  const points = [{ x: ghost.x, y: ghost.y, speed, swept: false }];
  const dt = PHYSICS.fixedDt;
  let firstHit = null;
  const hitEvents = [];

  for (let step = 0; step < maxSteps; step += 1) {
    hitEvents.length = 0;
    stepPhysics(simStones, dt, {
      deliveryId: ghost.id,
      sweepIntensity,
      events: hitEvents,
    });
    if (hitEvents.length > 0 && !firstHit) {
      const hit = hitEvents.find((e) => e.type === 'stone_hit');
      if (hit) firstHit = { x: hit.x, y: hit.y, speed: hit.speed };
    }
    if (step % 3 === 0 || !ghost.inPlay) {
      points.push({
        x: ghost.x,
        y: ghost.y,
        speed: Math.hypot(ghost.vx, ghost.vy),
        swept: ghost.crossedHog && sweepIntensity > 0.08,
      });
    }
    if (!anyStoneMoving(simStones) || !ghost.inPlay) break;
  }

  return {
    points,
    endX: ghost.x,
    endY: ghost.y,
    inPlay: ghost.inPlay,
    firstHit,
    finalStones: simStones,
  };
}
