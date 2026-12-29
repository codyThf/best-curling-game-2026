import { AI_DIFFICULTIES, SHEET } from './constants.js';
import { enforceFreeGuardZone, isFgzActive, measureEnd, otherTeam } from './curling-rules.js';
import { isInFreeGuardZone, isTouchingHouse, predictStonePath } from './physics.js';
import { signedRange } from './random.js';

function evaluateHouse(stones, team, hasHammer, fgzViolated) {
  if (fgzViolated) return -1000;
  const measurement = measureEnd(stones);
  let score = 0;

  if (measurement.scoringTeam === team) {
    score += 45 + measurement.points * 32;
  } else if (measurement.scoringTeam === otherTeam(team)) {
    score -= 48 + measurement.points * 36;
  } else if (hasHammer) {
    score += 6;
  }

  for (const s of stones) {
    if (!s.inPlay) continue;
    const dist = Math.hypot(s.x - SHEET.teeX, s.y - SHEET.centerY);
    const sign = s.team === team ? 1 : -1;
    if (isTouchingHouse(s)) {
      const proximity = Math.max(0, 1 - dist / (SHEET.houseR12 + s.radius));
      score += sign * proximity * 26;
      if (s.x < SHEET.teeX - 18) score += sign * 4;
    } else if (isInFreeGuardZone(s)) {
      // Guards are useful when ahead/without hammer or protecting a shot stone
      const centerBonus = Math.max(0, 1 - Math.abs(s.y - SHEET.centerY) / 140);
      score += sign * (hasHammer ? -2 : 9) * (0.4 + centerBonus * 0.6);
    }
  }
  return score;
}

function generateCandidates(stones, team, hasHammer, fgzActive) {
  const candidates = [];
  const opp = otherTeam(team);

  // Core draws to pin, top-4, wings
  const drawTargets = [
    { targetY: SHEET.centerY - 46, weight: 44, spin: 1, tag: 'DRAW BUTTON' },
    { targetY: SHEET.centerY + 46, weight: 44, spin: -1, tag: 'DRAW BUTTON' },
    { targetY: SHEET.centerY - 78, weight: 43, spin: 1, tag: 'DRAW TOP 4' },
    { targetY: SHEET.centerY + 78, weight: 43, spin: -1, tag: 'DRAW TOP 4' },
    { targetY: SHEET.centerY - 110, weight: 44, spin: 1, tag: 'DRAW WING' },
    { targetY: SHEET.centerY + 110, weight: 44, spin: -1, tag: 'DRAW WING' },
  ];
  for (const d of drawTargets) {
    candidates.push({ releaseY: SHEET.centerY, ...d });
  }

  // Strategic guards early in the end
  if (fgzActive || !hasHammer) {
    candidates.push(
      { releaseY: SHEET.centerY, targetY: SHEET.centerY - 12, weight: 30, spin: 1, tag: 'CENTER GUARD' },
      { releaseY: SHEET.centerY, targetY: SHEET.centerY + 12, weight: 30, spin: -1, tag: 'CENTER GUARD' },
      { releaseY: SHEET.centerY - 24, targetY: SHEET.centerY - 68, weight: 31, spin: 1, tag: 'CORNER GUARD' },
      { releaseY: SHEET.centerY + 24, targetY: SHEET.centerY + 68, weight: 31, spin: -1, tag: 'CORNER GUARD' },
    );
  }

  // Takeouts aimed at opponent stones inside the house (or past FGZ)
  for (const s of stones) {
    if (!s.inPlay || s.team !== opp) continue;
    if (fgzActive && isInFreeGuardZone(s)) continue;
    if (!isTouchingHouse(s) && s.x < SHEET.teeX - SHEET.houseR12) continue;

    for (const spin of [1, -1]) {
      const leadOffset = -spin * 16;
      candidates.push({
        releaseY: SHEET.centerY,
        targetY: s.y + leadOffset,
        weight: 76,
        spin,
        tag: 'TAKEOUT',
      });
      candidates.push({
        releaseY: SHEET.centerY,
        targetY: s.y + leadOffset * 0.65,
        weight: 66,
        spin,
        tag: 'HIT & ROLL',
      });
    }
  }

  // Tap-up / raise own stones that sit just in front of the house
  for (const s of stones) {
    if (!s.inPlay || s.team !== team) continue;
    if (s.x > SHEET.hogX + 60 && s.x < SHEET.teeX - 30) {
      candidates.push({
        releaseY: SHEET.centerY,
        targetY: s.y - 14,
        weight: 58,
        spin: 1,
        tag: 'RAISE',
      });
    }
  }

  return candidates;
}

export function chooseAiShot(match, stones, rng) {
  const diff = AI_DIFFICULTIES[match.difficulty] ?? AI_DIFFICULTIES.provincial;
  const team = match.turnTeam;
  const hasHammer = match.hammer === team;
  const fgzActive = isFgzActive(match);
  const candidates = generateCandidates(stones, team, hasHammer, fgzActive);
  const sample = candidates.slice(0, diff.candidateCount);

  let best = sample[0];
  let bestScore = -Infinity;

  const tempMatch = {
    fgzActive,
    shotSnapshot: stones,
    turnTeam: team,
    fgzViolated: false,
    lastCallout: '',
  };

  for (const cand of sample) {
    const sim = predictStonePath({
      releaseY: cand.releaseY,
      targetY: cand.targetY,
      weight: cand.weight,
      spin: cand.spin,
      existingStones: stones,
      sweepIntensity: 0.25,
      maxSteps: 760,
    });
    const fgzCheck = enforceFreeGuardZone(tempMatch, sim.finalStones, '__preview__');
    const score = evaluateHouse(fgzCheck.stones, team, hasHammer, fgzCheck.violated) + signedRange(rng, 2.2);
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return {
    releaseY: best.releaseY + signedRange(rng, diff.aimErrorPx * 0.25),
    targetY: Math.max(
      SHEET.centerY - 170,
      Math.min(SHEET.centerY + 170, best.targetY + signedRange(rng, diff.aimErrorPx)),
    ),
    weight: Math.max(20, Math.min(98, best.weight + signedRange(rng, diff.weightError))),
    spin: best.spin,
    intent: best.tag,
  };
}

export function decideAiSweep(stone, targetX, targetY) {
  if (!stone || !stone.inPlay || !stone.crossedHog) return 0;
  const speed = Math.hypot(stone.vx, stone.vy);
  const remainingX = targetX - stone.x;
  if (remainingX <= 12) return 0;
  if (speed < 190 && remainingX > 90) {
    return 0.85;
  }
  const driftY = Math.abs(stone.y - targetY);
  if (driftY > 28 && remainingX > 120) {
    return 0.65;
  }
  return 0.1;
}
