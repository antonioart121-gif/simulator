import type { Season } from './types';

export const GAME_SCHEMA_VERSION = 1;

export const WORLD_CONFIG = {
  width: 200,
  height: 200,
  chunkSize: 25, // 8x8 chunks de 25x25 tiles
  tileSize: 32,
  defaultSeed: 482713,
} as const;

export const TIME_CONFIG = {
  dayStartHour: 6,
  dayEndHour: 26, // 02:00 da madrugada
  daysPerMonth: 5,
  monthsPerSeason: 2,
  daysPerSeason: 10,
  daysPerYear: 40,
  // 1200 minutos de jogo / 840 segundos reais (~14 min) = ~1.43 min de jogo por segundo real
  gameMinutesPerRealSecond: 1.43,
} as const;

export const MONTH_NAMES: readonly string[] = [
  'Brotar',       // Primavera 1
  'Florescer',    // Primavera 2
  'Sol Alto',     // Verão 1
  'Seifa',        // Verão 2
  'Colheita',     // Outono 1
  'Bruma',        // Outono 2
  'Gelo',         // Inverno 1
  'Noite Longa',  // Inverno 2
];

export const SEASON_LABELS: Record<Season, string> = {
  primavera: 'Primavera',
  verao: 'Verão',
  outono: 'Outono',
  inverno: 'Inverno',
};

export const MOVEMENT_CONFIG = {
  walkTilesPerSecond: 4.1,
  runTilesPerSecond: 6.6,
  horseWalkMultiplier: 1.55,
  horseRoadBonus: 1.25,
  boatTilesPerSecond: 4.6,
  runEnergyPerSecond: 1.25,
  playerCollisionRadius: 0.3,
} as const;

export const NEEDS_CONFIG = {
  hungerDecayPerGameHour: 2.1,
  starvingHealthDecayPerGameHour: 2.2,
  gatherWoodEnergyCost: 6,
  gatherStoneEnergyCost: 8,
  gatherIronEnergyCost: 10,
  huntEnergyCost: 11,
  fishEnergyCost: 7,
  sleepHealthRestore: 35,
  sleepEnergyRestore: 100,
  innSleepCost: 6,
} as const;

export const ECONOMY_CONFIG = {
  priceMinMultiplier: 0.5,
  priceMaxMultiplier: 3.0,
  buyMarkup: 1.05,
  sellMarkdown: 0.85,
  defaultDesiredStock: 14,
  horseBasePrice: 85,
} as const;

export const SOCIAL_CONFIG = {
  opinionMin: -100,
  opinionMax: 100,
  memoryMaxEntries: 20,
  chatOpinionGain: 3,
  complimentBaseGain: 6,
  giftFoodGain: 9,
  giftCoinsAmount: 10,
  giftCoinsGain: 12,
  courtshipThreshold: 42,
  marriageThreshold: 76,
  dailyAffinityNearbyGain: 8,
} as const;

export const SKILL_CONFIG = {
  minLevel: 0,
  maxLevel: 100,
  attributeBase: 3,
  attributePointsToSpend: 16,
  attributeMaxCreation: 8,
  attributeMaxGame: 10,
} as const;

export const WEATHER_PROBS: Record<Season, { limpo: number; nublado: number; chuva: number; neve: number; nevoeiro: number }> = {
  primavera: { limpo: 0.45, nublado: 0.25, chuva: 0.22, neve: 0.0, nevoeiro: 0.08 },
  verao:     { limpo: 0.62, nublado: 0.20, chuva: 0.14, neve: 0.0, nevoeiro: 0.04 },
  outono:    { limpo: 0.30, nublado: 0.30, chuva: 0.25, neve: 0.02, nevoeiro: 0.13 },
  inverno:   { limpo: 0.20, nublado: 0.28, chuva: 0.05, neve: 0.40, nevoeiro: 0.07 },
};
