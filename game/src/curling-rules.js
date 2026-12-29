import { MATCH_CONFIG, PHYSICS, SHEET } from './constants.js';
import { cloneStones, isInFreeGuardZone, isTouchingHouse } from './physics.js';

export function otherTeam(team) {
  return team === 'red' ? 'gold' : 'red';
}

export function createMatchState({
  totalEnds = MATCH_CONFIG.defaultEnds,
  stonesPerTeam = MATCH_CONFIG.stonesPerTeam,
  mode = MATCH_CONFIG.defaultMode,
  difficulty = MATCH_CONFIG.defaultDifficulty,
  startingHammer = 'gold',
} = {}) {
  return {
    totalEnds,
    stonesPerTeam,
    mode,
    difficulty,
    end: 1,
    hammer: startingHammer,
    turnTeam: otherTeam(startingHammer),
    stonesThrownThisEnd: 0,
    stonesLeft: { red: stonesPerTeam, gold: stonesPerTeam },
    scores: { red: 0, gold: 0 },
    endHistory: [],
    phase: 'title',
    shotSnapshot: null,
    lastEndResult: null,
    lastCallout: '',
    fgzActive: true,
    fgzViolated: false,
    matchWinner: null,
  };
}

export function isFgzActive(match) {
  return match.stonesThrownThisEnd < PHYSICS.fgzStoneLimit;
}

export function prepareNextShot(match, stones) {
  match.fgzActive = isFgzActive(match);
  match.shotSnapshot = cloneStones(stones);
}

export function enforceFreeGuardZone(match, currentStones, deliveredStoneId) {
  if (!match.fgzActive || !match.shotSnapshot) {
    return { violated: false, stones: currentStones };
  }
  const deliveryTeam = match.shotSnapshot.find((s) => s.id === deliveredStoneId)?.team
    ?? currentStones.find((s) => s.id === deliveredStoneId)?.team
    ?? match.turnTeam;

  let violated = false;
  for (const prev of match.shotSnapshot) {
    if (prev.team === deliveryTeam) continue;
    if (!isInFreeGuardZone(prev)) continue;
    const now = currentStones.find((s) => s.id === prev.id);
    if (!now || !now.inPlay) {
      violated = true;
      break;
    }
  }

  if (!violated) {
    return { violated: false, stones: currentStones };
  }

  // Restore every displaced stone to pre-shot positions and remove the offending shooter.
  const restored = cloneStones(match.shotSnapshot).filter((s) => s.id !== deliveredStoneId);
  match.fgzViolated = true;
  match.lastCallout = 'FGZ VIOLATION — GUARD RESTORED';
  return { violated: true, stones: restored };
}

export function measureEnd(stones) {
  const candidates = stones
    .filter((s) => s.inPlay && isTouchingHouse(s))
    .map((s) => {
      const distPx = Math.hypot(s.x - SHEET.teeX, s.y - SHEET.centerY);
      const edgePx = Math.max(0, distPx - s.radius);
      return {
        id: s.id,
        team: s.team,
        x: s.x,
        y: s.y,
        distPx,
        distFeet: distPx * SHEET.feetPerPixel,
        edgeFeet: edgePx * SHEET.feetPerPixel,
      };
    })
    .sort((a, b) => a.distPx - b.distPx);

  if (candidates.length === 0) {
    return {
      scoringTeam: null,
      points: 0,
      ranked: [],
      shotStone: null,
      label: 'BLANK END',
    };
  }

  const scoringTeam = candidates[0].team;
  let points = 0;
  for (const entry of candidates) {
    if (entry.team === scoringTeam) points += 1;
    else break;
  }

  return {
    scoringTeam,
    points,
    ranked: candidates,
    shotStone: candidates[0],
    label: `${scoringTeam === 'red' ? 'RED' : 'GOLD'} SCORES ${points}`,
  };
}

export function advanceAfterShot(match, stones) {
  const totalInEnd = match.stonesPerTeam * 2;
  match.stonesLeft[match.turnTeam] = Math.max(0, match.stonesLeft[match.turnTeam] - 1);
  match.stonesThrownThisEnd += 1;

  if (match.stonesThrownThisEnd >= totalInEnd) {
    const result = measureEnd(stones);
    match.lastEndResult = result;
    const prevHammer = match.hammer;
    if (result.scoringTeam) {
      match.scores[result.scoringTeam] += result.points;
      match.hammer = otherTeam(result.scoringTeam);
    } else {
      // Blank end keeps the hammer with the same team
      match.hammer = prevHammer;
    }
    match.endHistory.push({
      end: match.end,
      red: result.scoringTeam === 'red' ? result.points : 0,
      gold: result.scoringTeam === 'gold' ? result.points : 0,
      hammerBefore: prevHammer,
      hammerAfter: match.hammer,
    });
    if (match.end >= match.totalEnds) {
      match.phase = 'match_over';
      if (match.scores.red > match.scores.gold) match.matchWinner = 'red';
      else if (match.scores.gold > match.scores.red) match.matchWinner = 'gold';
      else match.matchWinner = 'tie';
    } else {
      match.phase = 'end_summary';
    }
    match.fgzActive = false;
    return { endComplete: true, result };
  }

  match.turnTeam = otherTeam(match.turnTeam);
  match.fgzActive = isFgzActive(match);
  match.phase = 'aim';
  return { endComplete: false, result: null };
}

export function startNextEnd(match) {
  match.end += 1;
  match.stonesThrownThisEnd = 0;
  match.stonesLeft = { red: match.stonesPerTeam, gold: match.stonesPerTeam };
  match.turnTeam = otherTeam(match.hammer);
  match.fgzActive = true;
  match.fgzViolated = false;
  match.shotSnapshot = null;
  match.lastEndResult = null;
  match.phase = 'aim';
}
