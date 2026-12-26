import type { GovernorateId } from '@/lib/types';

export interface MapShape {
  id: GovernorateId;
  path: string;
  labelX: number;
  labelY: number;
  isInset?: boolean;
}

type Pt = [number, number];

const V = {
  // Northern border (Turkey)
  T0: [206, 108] as Pt,
  T1: [274, 96] as Pt,
  T2: [360, 100] as Pt,
  T3: [448, 92] as Pt,
  T4: [530, 84] as Pt,
  T5: [630, 72] as Pt,
  T6: [728, 56] as Pt,
  // Eastern border (Iraq)
  T7: [714, 102] as Pt,
  T8: [680, 188] as Pt,
  T9: [642, 246] as Pt,
  T10: [616, 304] as Pt,
  T11: [512, 386] as Pt,
  // Southern border (Jordan)
  T12: [398, 444] as Pt,
  T13: [300, 488] as Pt,
  T14: [236, 514] as Pt,
  T15: [188, 504] as Pt,
  T16: [136, 484] as Pt,
  // Western edge (Quneitra, Lebanon, Coast, Hatay)
  T17: [116, 470] as Pt,
  T18: [124, 424] as Pt,
  T19: [142, 388] as Pt,
  T20: [168, 344] as Pt,
  T21: [150, 306] as Pt,
  T22: [118, 294] as Pt,
  T23: [118, 256] as Pt,
  T24: [122, 224] as Pt,
  T25: [122, 188] as Pt,
  T26: [130, 162] as Pt,
  T27: [158, 162] as Pt,
  T28: [174, 152] as Pt,
  T29: [188, 128] as Pt,
  // Shared interior tripoints
  I_LI_H: [168, 222] as Pt,
  I_LT_H: [162, 240] as Pt,
  I_TH_Hm: [174, 292] as Pt,
  I_ID_AL_N: [212, 148] as Pt,
  I_ID_AL_E: [228, 186] as Pt,
  I_ID_AL_H: [236, 218] as Pt,
  I_AL_RQ_S: [344, 214] as Pt,
  I_RQ_H_Hm: [344, 266] as Pt,
  I_RQ_DZ_Hm: [444, 264] as Pt,
  I_RQ_HS_DZ: [516, 194] as Pt,
  I_DZ_Hm_mid: [520, 304] as Pt,
  I_Hm_RD_mid: [282, 356] as Pt,
  I_RD_SW_N: [224, 444] as Pt,
  I_RD_DR_QN: [152, 434] as Pt,
};

function toPath(points: Pt[]): string {
  return (
    points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`)
      .join(' ') + ' Z'
  );
}

// Ordered so Damascus renders last on top of Rural Damascus
export const SYRIA_MAP_SHAPES: MapShape[] = [
  {
    id: 'al_hasakah',
    path: toPath([V.T4, V.T5, V.T6, V.T7, V.T8, V.I_RQ_HS_DZ]),
    labelX: 615,
    labelY: 132,
  },
  {
    id: 'deir_ez_zor',
    path: toPath([V.I_RQ_HS_DZ, V.T8, V.T9, V.T10, V.I_DZ_Hm_mid, V.I_RQ_DZ_Hm]),
    labelX: 558,
    labelY: 252,
  },
  {
    id: 'raqqa',
    path: toPath([V.T2, V.T3, V.T4, V.I_RQ_HS_DZ, V.I_RQ_DZ_Hm, V.I_RQ_H_Hm, V.I_AL_RQ_S]),
    labelX: 432,
    labelY: 178,
  },
  {
    id: 'aleppo',
    path: toPath([V.T0, V.T1, V.T2, V.I_AL_RQ_S, V.I_ID_AL_H, V.I_ID_AL_E, V.I_ID_AL_N, V.T29]),
    labelX: 282,
    labelY: 158,
  },
  {
    id: 'idlib',
    path: toPath([V.T27, V.T28, V.T29, V.I_ID_AL_N, V.I_ID_AL_E, V.I_ID_AL_H, V.I_LI_H]),
    labelX: 196,
    labelY: 189,
  },
  {
    id: 'latakia',
    path: toPath([V.T26, V.T27, V.I_LI_H, V.I_LT_H, V.T24, V.T25]),
    labelX: 145,
    labelY: 198,
  },
  {
    id: 'tartus',
    path: toPath([V.T24, V.I_LT_H, V.I_TH_Hm, V.T21, V.T22, V.T23]),
    labelX: 145,
    labelY: 268,
  },
  {
    id: 'hama',
    path: toPath([V.I_LI_H, V.I_ID_AL_H, V.I_AL_RQ_S, V.I_RQ_H_Hm, V.I_TH_Hm, V.I_LT_H]),
    labelX: 256,
    labelY: 254,
  },
  {
    id: 'homs',
    path: toPath([V.T21, V.I_TH_Hm, V.I_RQ_H_Hm, V.I_RQ_DZ_Hm, V.I_DZ_Hm_mid, V.T10, V.T11, V.T12, V.I_Hm_RD_mid, V.T20]),
    labelX: 356,
    labelY: 326,
  },
  {
    id: 'rural_damascus',
    path: toPath([V.T20, V.I_Hm_RD_mid, V.T12, V.T13, V.I_RD_SW_N, V.I_RD_DR_QN, V.T18, V.T19]),
    labelX: 274,
    labelY: 410,
  },
  {
    id: 'as_suwayda',
    path: toPath([V.I_RD_SW_N, V.T13, V.T14, V.T15]),
    labelX: 240,
    labelY: 484,
  },
  {
    id: 'daraa',
    path: toPath([V.I_RD_DR_QN, V.I_RD_SW_N, V.T15, V.T16]),
    labelX: 178,
    labelY: 472,
  },
  {
    id: 'quneitra',
    path: toPath([V.T18, V.I_RD_DR_QN, V.T16, V.T17]),
    labelX: 132,
    labelY: 454,
  },
  {
    id: 'damascus',
    path: toPath([
      [172, 382],
      [194, 382],
      [202, 392],
      [195, 405],
      [173, 405],
      [165, 393],
    ]),
    labelX: 184,
    labelY: 396,
    isInset: true,
  },
];

// Stylized Euphrates River centerline path
export const EUPHRATES_PATH =
  'M 360 100 C 370 135, 362 162, 388 176 C 414 190, 456 184, 486 206 C 514 226, 540 242, 574 268 C 594 284, 608 294, 616 304';

// Outer Syria border silhouette for crisp outer HUD glow frame
export const SYRIA_OUTLINE_PATH = toPath([
  V.T0, V.T1, V.T2, V.T3, V.T4, V.T5, V.T6,
  V.T7, V.T8, V.T9, V.T10, V.T11,
  V.T12, V.T13, V.T14, V.T15, V.T16,
  V.T17, V.T18, V.T19, V.T20, V.T21,
  V.T22, V.T23, V.T24, V.T25, V.T26,
  V.T27, V.T28, V.T29,
]);

export interface LeaderLabel {
  id: GovernorateId;
  anchorX: number;
  anchorY: number;
  elbowX: number;
  elbowY: number;
  textX: number;
  textY: number;
  align: 'start' | 'end';
}

export const LEADER_LABELS: Record<'damascus' | 'quneitra', LeaderLabel> = {
  damascus: {
    id: 'damascus',
    anchorX: 170,
    anchorY: 393,
    elbowX: 122,
    elbowY: 393,
    textX: 112,
    textY: 393,
    align: 'end',
  },
  quneitra: {
    id: 'quneitra',
    anchorX: 126,
    anchorY: 454,
    elbowX: 96,
    elbowY: 454,
    textX: 88,
    textY: 454,
    align: 'end',
  },
};

export const GRATICULE_LINES = {
  vertical: [
    { x: 185, label: '36°E' },
    { x: 350, label: '38°E' },
    { x: 515, label: '40°E' },
    { x: 680, label: '42°E' },
  ],
  horizontal: [
    { y: 125, label: '36.5°N' },
    { y: 270, label: '35°N' },
    { y: 415, label: '33.5°N' },
  ],
};

// Subtle neighbor labels positioned outside Syria's borders
export const NEIGHBOR_LABELS = [
  { key: 'turkey' as const, x: 428, y: 54 },
  { key: 'iraq' as const, x: 706, y: 278 },
  { key: 'jordan' as const, x: 432, y: 500 },
  { key: 'lebanon' as const, x: 100, y: 342 },
];
