import { PHYSICS, SHEET } from './constants.js';
import { computeLaunchVector, createStone, stepPhysics, weightToSpeed } from './physics.js';

function simulateTrailShot({ game, id, team, releaseY, targetY, weight, spin, sweep = 0, runSeconds = 10 }) {
  const speed = weightToSpeed(weight);
  const launch = computeLaunchVector(releaseY, targetY, speed);
  const stone = createStone({
    id,
    team,
    x: launch.x,
    y: launch.y,
    vx: launch.vx,
    vy: launch.vy,
    spin,
  });
  game.stones.push(stone);

  const trail = { stoneId: id, isCurrent: true, points: [{ x: stone.x, y: stone.y, heat: 0 }] };
  const ghostPoints = [{ x: stone.x, y: stone.y }];
  const ghostStone = { ...stone };
  const dt = PHYSICS.fixedDt;
  const maxSteps = Math.floor(runSeconds / dt);
  const events = [];
  let firstHitEvent = null;

  for (let i = 0; i < maxSteps; i += 1) {
    events.length = 0;
    const activeSweep = stone.crossedHog ? sweep : 0;
    stepPhysics(game.stones, dt, { deliveryId: id, sweepIntensity: activeSweep, events });
    if (sweep > 0.1) {
      stepPhysics([ghostStone], dt, { deliveryId: id, sweepIntensity: 0 });
    }

    if (events.length > 0 && !firstHitEvent) {
      const hit = events.find((e) => e.type === 'stone_hit');
      if (hit) firstHitEvent = hit;
    }

    if (i % 4 === 0) {
      trail.points.push({ x: stone.x, y: stone.y, heat: stone.sweepHeat });
      if (sweep > 0.1) ghostPoints.push({ x: ghostStone.x, y: ghostStone.y });
    }

    const moving = game.stones.some((s) => s.inPlay && Math.hypot(s.vx, s.vy) >= 3.5);
    if (!moving) break;
  }

  return { stone, trail, ghostPoints, firstHitEvent };
}

function buildEndBase(game) {
  game.resetMatch({ totalEnds: 6, mode: 'ai', difficulty: 'provincial' });
  game.match.end = 4;
  game.match.scores = { red: 3, gold: 2 };
  game.match.hammer = 'gold';
  game.match.endHistory = [
    { end: 1, red: 2, gold: 0, hammerBefore: 'gold', hammerAfter: 'gold' },
    { end: 2, red: 0, gold: 1, hammerBefore: 'gold', hammerAfter: 'red' },
    { end: 3, red: 1, gold: 0, hammerBefore: 'red', hammerAfter: 'gold' },
  ];
  game.match.turnTeam = 'red';
  game.match.stonesThrownThisEnd = 9;
  game.match.stonesLeft = { red: 4, gold: 3 };
  game.match.fgzActive = false;
  game.match.phase = 'aim';
  game.trails = [];
  game.ghostTrail = null;
  game.particles = [];
  game.shockwaves = [];
}

function placeHouseCluster(game, stonesSpec) {
  stonesSpec.forEach((s, idx) => {
    game.stones.push(
      createStone({
        id: `preset_${idx}`,
        team: s.team,
        x: s.x,
        y: s.y,
        angle: s.angle ?? idx * 0.9,
        stoneNumber: idx + 1,
      }),
    );
  });
}

export function loadShowcaseShot(game, shotName) {
  buildEndBase(game);

  if (shotName === 'active-sweeping') {
    placeHouseCluster(game, [
      { team: 'gold', x: SHEET.teeX - 18, y: SHEET.centerY + 14, angle: 0.4 },
      { team: 'red', x: SHEET.teeX + 42, y: SHEET.centerY - 46, angle: 1.9 },
      { team: 'gold', x: SHEET.teeX + 26, y: SHEET.centerY + 78, angle: -0.7 },
      { team: 'red', x: SHEET.teeX - 86, y: SHEET.centerY - 96, angle: 2.3 },
      { team: 'gold', x: SHEET.teeX - 122, y: SHEET.centerY + 46, angle: 0.8 },
      { team: 'red', x: 648, y: SHEET.centerY - 96, angle: 1.2 }, // corner guard clear of sweepers
    ]);
    // Simulate a clean unobstructed Red draw curling gracefully around the guard while actively swept
    const res = simulateTrailShot({
      game,
      id: 'live_sweep',
      team: 'red',
      releaseY: SHEET.centerY - 12,
      targetY: SHEET.centerY - 16,
      weight: 43,
      spin: 1,
      sweep: 0.94,
      runSeconds: 1.56,
    });
    game.deliveryStoneId = res.stone.id;
    game.aim = { releaseY: SHEET.centerY - 12, targetY: SHEET.centerY - 16, weight: 43, spin: 1 };
    game.match.phase = 'delivering';
    game.match.turnTeam = 'red';
    game.match.stonesThrownThisEnd = 9;
    game.match.stonesLeft = { red: 3, gold: 3 };
    game.sweeping = true;
    game.sweepIntensity = 0.94;
    game.trails = [res.trail];
    game.ghostTrail = res.ghostPoints;
    game.time = 0.62;
    game.spawnSweepParticles(res.stone, 54);
    game.recomputeLiveMeasurement();
    game.showCallout('SWEEPING • HOLDING LINE AROUND GUARD', '#38bdf8', 3.5, 650, 182);
    game.syncHud();
    return true;
  }

  if (shotName === 'aim-delivery') {
    placeHouseCluster(game, [
      { team: 'gold', x: SHEET.teeX - 12, y: SHEET.centerY + 8, angle: 0.7 },
      { team: 'red', x: SHEET.teeX - 48, y: SHEET.centerY + 52, angle: 1.5 },
      { team: 'gold', x: SHEET.teeX + 52, y: SHEET.centerY - 22, angle: 2.1 },
      { team: 'red', x: 690, y: SHEET.centerY - 58, angle: -0.4 },
      { team: 'gold', x: 750, y: SHEET.centerY + 86, angle: 0.2 },
    ]);
    // Set up a crisp in-turn takeout/draw aiming arc straight at the house
    game.match.phase = 'aim';
    game.match.turnTeam = 'red';
    game.match.hammer = 'gold';
    game.match.stonesThrownThisEnd = 6;
    game.match.stonesLeft = { red: 5, gold: 5 };
    game.match.fgzActive = false;
    game.aim = {
      releaseY: SHEET.centerY - 8,
      targetY: SHEET.centerY - 28,
      weight: 74,
      spin: 1,
    };
    // Place ready stone at the delivery hack
    game.stones.push(
      createStone({
        id: 'aim_ready',
        team: 'red',
        x: SHEET.deliveryX,
        y: game.aim.releaseY,
        spin: game.aim.spin,
        angle: 0.45,
      }),
    );
    game.recomputeLiveMeasurement();
    game.refreshAimPreview();
    game.showCallout('END 4 • RED TO PLAY TAKEOUT', '#facc15', 5, 650, 182);
    game.syncHud();
    return true;
  }

  if (shotName === 'takeout-collision') {
    placeHouseCluster(game, [
      { team: 'gold', x: SHEET.teeX - 14, y: SHEET.centerY - 6, angle: 0.9 },
      { team: 'gold', x: SHEET.teeX + 28, y: SHEET.centerY + 46, angle: 1.8 },
      { team: 'red', x: SHEET.teeX - 54, y: SHEET.centerY + 92, angle: -0.5 },
      { team: 'gold', x: SHEET.teeX + 86, y: SHEET.centerY - 82, angle: 0.1 },
      { team: 'red', x: 720, y: SHEET.centerY + 58, angle: 2.0 },
    ]);
    const res = simulateTrailShot({
      game,
      id: 'takeout_shooter',
      team: 'red',
      releaseY: SHEET.centerY - 6,
      targetY: SHEET.centerY - 20,
      weight: 76,
      spin: 1,
      sweep: 0.12,
      runSeconds: 1.48,
    });
    // Advance slightly past first contact so impact scatter, shockwave, and granite sparks pop!
    const events = [];
    for (let i = 0; i < 24; i += 1) {
      stepPhysics(game.stones, PHYSICS.fixedDt, { deliveryId: res.stone.id, events });
    }
    const impact = res.firstHitEvent ?? events[0] ?? { x: SHEET.teeX - 24, y: SHEET.centerY - 6, speed: 340 };
    game.deliveryStoneId = res.stone.id;
    game.aim = { releaseY: SHEET.centerY - 6, targetY: SHEET.centerY - 20, weight: 76, spin: 1 };
    game.match.phase = 'delivering';
    game.match.stonesLeft = { red: 2, gold: 2 };
    game.match.stonesThrownThisEnd = 12;
    game.trails = [res.trail];
    game.ghostTrail = null;
    game.shockwaves.push({ x: impact.x, y: impact.y, radius: 42, life: 0.36, maxLife: 0.45 });
    game.shockwaves.push({ x: impact.x, y: impact.y, radius: 80, life: 0.24, maxLife: 0.45 });
    game.spawnCollisionSparks(impact.x, impact.y, 48);
    game.shakeTime = 0;
    game.recomputeLiveMeasurement();
    game.showCallout('TAKEOUT • IMPACT SCATTER', '#fb923c', 5, 650, 182);
    game.syncHud();
    return true;
  }

  if (shotName === 'end-scoring') {
    placeHouseCluster(game, [
      { team: 'gold', x: SHEET.teeX - 10, y: SHEET.centerY - 14, angle: 0.5 },
      { team: 'gold', x: SHEET.teeX + 46, y: SHEET.centerY - 40, angle: 1.6 },
      { team: 'gold', x: SHEET.teeX - 64, y: SHEET.centerY + 56, angle: 2.2 },
      { team: 'red', x: SHEET.teeX + 102, y: SHEET.centerY + 52, angle: 0.2 },
      { team: 'red', x: SHEET.teeX - 122, y: SHEET.centerY - 68, angle: -0.9 },
      { team: 'gold', x: SHEET.teeX + 14, y: SHEET.centerY + 132, angle: 1.1 },
      { team: 'red', x: 742, y: SHEET.centerY + 26, angle: 0.6 },
    ]);
    game.match.end = 4;
    game.match.scores = { red: 3, gold: 5 };
    game.match.hammer = 'red';
    game.match.stonesLeft = { red: 0, gold: 0 };
    game.match.stonesThrownThisEnd = 16;
    game.match.endHistory = [
      { end: 1, red: 2, gold: 0, hammerBefore: 'gold', hammerAfter: 'gold' },
      { end: 2, red: 0, gold: 1, hammerBefore: 'gold', hammerAfter: 'red' },
      { end: 3, red: 1, gold: 0, hammerBefore: 'red', hammerAfter: 'gold' },
      { end: 4, red: 0, gold: 3, hammerBefore: 'gold', hammerAfter: 'red' },
    ];
    game.match.lastEndResult = {
      scoringTeam: 'gold',
      points: 3,
      ranked: [],
      shotStone: null,
      label: 'GOLD SCORES 3',
    };
    game.match.phase = 'end_summary';
    game.recomputeLiveMeasurement();
    game.match.lastEndResult = game.liveMeasurement;
    game.trails = [];
    game.ghostTrail = null;
    game.syncHud();
    return true;
  }

  return false;
}
