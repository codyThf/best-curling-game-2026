export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const LAYOUT = {
  scoreboardHeight: 86,
  controlRailHeight: 86,
  arenaTop: 86,
  arenaBottom: 634,
  rinkLeft: 26,
  rinkRight: 1254,
  rinkTop: 98,
  rinkBottom: 622,
  railThickness: 18,
};

export const SHEET = {
  left: LAYOUT.rinkLeft + LAYOUT.railThickness,
  right: LAYOUT.rinkRight - LAYOUT.railThickness,
  top: LAYOUT.rinkTop + LAYOUT.railThickness,
  bottom: LAYOUT.rinkBottom - LAYOUT.railThickness,
  centerY: (LAYOUT.rinkTop + LAYOUT.rinkBottom) * 0.5,
  hackX: 112,
  deliveryX: 148,
  hogX: 486,
  teeX: 980,
  backX: 1176,
  courtesyTopY: 162,
  courtesyBottomY: 558,
  houseR12: 196,
  houseR8: 132,
  houseR4: 68,
  houseButton: 22,
  feetPerPixel: 6 / 196,
};

export const STONE = {
  radius: 20,
  mass: 1,
  restitution: 0.92,
  handleLength: 16,
  stopSpeed: 3.5,
  stopSpin: 0.08,
  maxPerTeam: 8,
};

export const PHYSICS = {
  fixedDt: 1 / 120,
  baseDrag: 112,
  lowSpeedDrag: 76,
  grabSpeed: 105,
  curlAccel: 34,
  curlFadeSpeed: 140,
  sweepDragReduction: 0.34,
  sweepCurlReduction: 0.54,
  sweepDecayPerSec: 1.65,
  scrubBoost: 0.24,
  spinTransfer: 0.32,
  angularDrag: 0.22,
  minLaunchSpeed: 220,
  maxLaunchSpeed: 790,
  maxAimOffsetY: 178,
  maxReleaseOffsetY: 88,
  maxSimSeconds: 11,
  fgzStoneLimit: 5,
};

export const TEAMS = {
  red: {
    id: 'red',
    name: 'THISTLE',
    short: 'RED',
    bandPrimary: '#c62828',
    bandDark: '#821414',
    bandHighlight: '#f0625d',
    handleColor: '#b71c1c',
    handleAccent: '#ff8a80',
    glow: 'rgba(230, 57, 70, 0.55)',
    badgeBg: '#991b1b',
    text: '#fef2f2',
  },
  gold: {
    id: 'gold',
    name: 'FJORD',
    short: 'GOLD',
    bandPrimary: '#d99512',
    bandDark: '#8e5c06',
    bandHighlight: '#f9cf58',
    handleColor: '#c47f0a',
    handleAccent: '#ffe082',
    glow: 'rgba(245, 176, 39, 0.55)',
    badgeBg: '#a16207',
    text: '#fffbeb',
  },
};

export const PALETTE = {
  arenaWood: '#201815',
  arenaBg: '#121b26',
  railOuter: '#3b2416',
  railInner: '#5d3921',
  railSlate: '#2a3748',
  brass: '#d4ab5a',
  brassDark: '#8b6826',
  iceBase: '#dbeaf6',
  iceDeep: '#c7dced',
  iceHighlight: '#f3f9ff',
  houseBlue: '#1c5394',
  houseBlueDark: '#143c6c',
  houseWhite: '#eff6fc',
  houseRed: '#bf2c2c',
  houseRedDark: '#961e1e',
  lineInk: 'rgba(27, 57, 94, 0.58)',
  hogInk: 'rgba(182, 42, 42, 0.72)',
  trailCold: 'rgba(116, 176, 224, 0.34)',
  trailWarm: 'rgba(122, 232, 255, 0.78)',
  broomFelt: '#eab308',
  broomHandle: '#8c5328',
};

export const WEIGHT_PRESETS = {
  guard: { label: 'GUARD', weight: 30 },
  draw: { label: 'DRAW', weight: 44 },
  hack: { label: 'HACK', weight: 52 },
  takeout: { label: 'TAKEOUT', weight: 76 },
  peel: { label: 'PEEL', weight: 94 },
};

export const AI_DIFFICULTIES = {
  club: { label: 'CLUB', aimErrorPx: 18, weightError: 4.5, candidateCount: 16 },
  provincial: { label: 'PROVINCIAL', aimErrorPx: 9, weightError: 2.2, candidateCount: 28 },
  master: { label: 'MASTER', aimErrorPx: 3.5, weightError: 0.9, candidateCount: 40 },
};

export const MATCH_CONFIG = {
  defaultEnds: 6,
  availableEnds: [4, 6, 8],
  stonesPerTeam: 8,
  defaultMode: 'ai',
  defaultDifficulty: 'provincial',
};
