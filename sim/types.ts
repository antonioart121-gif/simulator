export type Season = 'primavera' | 'verao' | 'outono' | 'inverno';
export type Direction = 'down' | 'up' | 'left' | 'right';
export type Sex = 'masculino' | 'feminino';
export type SocialClass = 'campones' | 'artesao' | 'mercador' | 'clero' | 'soldado' | 'nobre';
export type NpcTier = 'A' | 'B';

export type OriginId =
  | 'cacador'
  | 'mercador'
  | 'soldado'
  | 'artesao'
  | 'campones'
  | 'estudioso'
  | 'aventureiro';

export type AttributeId =
  | 'forca'
  | 'agilidade'
  | 'resistencia'
  | 'intelecto'
  | 'carisma'
  | 'percecao'
  | 'sobrevivencia'
  | 'comando';

export type PositiveTraitId =
  | 'ambicioso'
  | 'corajoso'
  | 'inteligente'
  | 'persuasivo'
  | 'generoso'
  | 'prudente'
  | 'disciplinado';

export type NegativeTraitId =
  | 'arrogante'
  | 'impulsivo'
  | 'ganancioso'
  | 'preguicoso'
  | 'desconfiado'
  | 'temperamental';

export type TraitId = PositiveTraitId | NegativeTraitId;

export type SkillId =
  | 'armas'
  | 'arco'
  | 'caca'
  | 'pesca'
  | 'agricultura'
  | 'oficios'
  | 'construcao'
  | 'comercio'
  | 'persuasao'
  | 'administracao'
  | 'estrategia'
  | 'intriga'
  | 'medicina';

export type TerrainType =
  | 'deep_water'
  | 'water'
  | 'sand'
  | 'grass'
  | 'grass_lush'
  | 'grass_flower'
  | 'dirt_road'
  | 'cobble'
  | 'cobble_plaza'
  | 'bridge'
  | 'pier'
  | 'cliff'
  | 'cliff_stairs'
  | 'hill'
  | 'mountain'
  | 'farm_soil'
  | 'yard_dirt';

export type PropType =
  | 'none'
  | 'tree_oak'
  | 'tree_pine'
  | 'tree_blossom'
  | 'tree_birch'
  | 'bush'
  | 'bush_berry'
  | 'rock_small'
  | 'rock_large'
  | 'rock_iron'
  | 'fence_h'
  | 'fence_v'
  | 'fence_corner'
  | 'well'
  | 'signpost'
  | 'barrel'
  | 'crate'
  | 'market_stall_food'
  | 'market_stall_cloth'
  | 'market_stall_tools'
  | 'lamp'
  | 'crops'
  | 'flowers_red'
  | 'flowers_yellow'
  | 'stump'
  | 'campfire';

export type BuildingStyle =
  | 'cottage_blue'
  | 'cottage_red'
  | 'cottage_thatch'
  | 'cottage_timber'
  | 'inn'
  | 'guildhall'
  | 'smithy'
  | 'chapel'
  | 'warehouse'
  | 'stable'
  | 'fisher_hut'
  | 'windmill'
  | 'watchtower';

export interface Building {
  id: string;
  name: string;
  style: BuildingStyle;
  settlementId: string;
  tileX: number; // canto superior esquerdo
  tileY: number;
  width: number;
  height: number;
  doorX: number;
  doorY: number;
  roofColor: string;
  hasBed?: boolean;
  isShop?: boolean;
  isStable?: boolean;
  isPier?: boolean;
  occupants: string[];
}

export interface ResourceNode {
  id: string;
  kind: 'wood' | 'stone' | 'iron' | 'berries';
  tileX: number;
  tileY: number;
  remaining: number;
  maxAmount: number;
  respawnDay: number; // dia em que regenera após esgotar
}

export interface Tile {
  terrain: TerrainType;
  prop: PropType;
  elevation: number; // 0 água, 1 planície, 2 colina, 3 montanha
  regionId: string;
  walkable: boolean;
  swimmable: boolean; // barcos podem navegar
  buildingId?: string;
}

export interface WorldChunk {
  cx: number;
  cy: number;
  size: number;
  tiles: Tile[];
}

export interface Settlement {
  id: string;
  name: string;
  kind: 'vila_portuaria' | 'aldeia';
  subtitle: string;
  centerX: number;
  centerY: number;
  radius: number;
  houseId: string; // casa nobre local
  pros: string;
  populationTarget: number;
}

export interface UnclaimedLand {
  id: string;
  name: string;
  tileX: number;
  tileY: number;
  pros: string[];
  cons: string[];
  description: string;
}

export interface NobleHouse {
  id: string;
  name: string;
  motto: string;
  primaryColor: string;
  secondaryColor: string;
  powerName: string;
  headName: string;
  seat: string;
  disposition: number;
}

export interface WorldEntityHorse {
  id: string;
  name: string;
  x: number; // posição em tiles (float)
  y: number;
  facing: Direction;
  color: 'castanho' | 'negro' | 'baio' | 'branco';
  ownedByPlayer: boolean;
  price: number;
  settlementId: string;
}

export interface WorldEntityBoat {
  id: string;
  name: string;
  x: number; // posição em tiles (float)
  y: number;
  facing: Direction;
  kind: 'barco_remos';
  waterBody: 'lago' | 'baia';
  mooredX: number;
  mooredY: number;
}

export interface WildlifeEntity {
  id: string;
  kind: 'veado' | 'coelho' | 'javali';
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  facing: Direction;
  hp: number;
  maxHp: number;
  fleeing: boolean;
  stateTimer: number;
  alive: boolean;
  respawnDay: number;
}

export interface Appearance {
  sex: Sex;
  faceStyle: number; // 0..3
  skinTone: string;
  hairStyle: number; // 0..4
  hairColor: string;
  eyeColor: string;
  beardStyle: number; // 0..3 (0 = sem barba)
  build: 'esguia' | 'media' | 'robusta';
  height: 'baixa' | 'media' | 'alta';
  outfitStyle: number; // 0..3
  outfitColor: string;
}

export interface ItemDef {
  id: string;
  name: string;
  category: 'recurso' | 'comida' | 'ferramenta' | 'arma' | 'vestuario' | 'comercio' | 'especial';
  basePrice: number;
  weight: number;
  edible?: boolean;
  hungerRestore?: number;
  energyRestore?: number;
  healthRestore?: number;
  description: string;
}

export interface InventorySlot {
  itemId: string;
  qty: number;
}

export interface OpinionReason {
  id: string;
  label: string;
  value: number;
  dayAdded: number;
}

export interface MemoryEntry {
  day: number;
  summary: string;
  impact: number;
}

export interface Kinship {
  fatherId?: string;
  motherId?: string;
  spouseId?: string;
  childrenIds: string[];
  siblingIds: string[];
  uncleAuntIds: string[];
  cousinIds: string[];
}

export interface ScheduleSlot {
  startHour: number;
  endHour: number;
  x: number;
  y: number;
  activity: string;
}

export interface Npc {
  id: string;
  tier: NpcTier;
  firstName: string;
  lastName: string;
  age: number;
  sex: Sex;
  socialClass: SocialClass;
  profession: string;
  settlementId: string;
  homeBuildingId: string;
  houseId?: string;
  appearance: Appearance;
  // Estado físico e rotina
  x: number;
  y: number;
  facing: Direction;
  targetX: number;
  targetY: number;
  currentActivity: string;
  schedule: ScheduleSlot[];
  energy: number;
  hunger: number;
  alive: boolean;
  widowed?: boolean;
  // Nível B: personalidade, objetivos, memória
  traits: string[];
  ambition?: string;
  goal?: string;
  memory: MemoryEntry[];
  // Relações
  kinship: Kinship;
  opinionReasons: OpinionReason[]; // em relação ao jogador
  courtingNpcId?: string;
  npcAffinity: Record<string, number>; // afinidade com outros NPCs adultos solteiros
  // Comércio / funções
  isMerchant?: boolean;
  isInnkeeper?: boolean;
  isStablemaster?: boolean;
  isFisher?: boolean;
  merchantStock?: Record<string, number>;
  merchantCoins?: number;
  lastTalkDay: number;
  lastGiftDay: number;
  lastComplimentDay: number;
}

export interface Player {
  firstName: string;
  lastName: string;
  age: number;
  origin: OriginId;
  appearance: Appearance;
  attributes: Record<AttributeId, number>;
  positiveTraits: PositiveTraitId[];
  negativeTrait: NegativeTraitId;
  skills: Record<SkillId, number>; // 0..100 (float para progresso fino)
  // Posição e locomoção
  x: number; // tiles (float)
  y: number;
  facing: Direction;
  ridingHorseId: string | null;
  inBoatId: string | null;
  // Necessidades
  energy: number; // 0..100
  maxEnergy: number;
  health: number; // 0..100
  maxHealth: number;
  hunger: number; // 0..100 (100 = saciado)
  // Economia e inventário
  coins: number;
  inventory: InventorySlot[];
  // Família inicial opcional
  kinshipNames: { relation: string; fullName: string; alive: boolean; note: string }[];
  // Estatísticas da jornada
  daysSurvived: number;
  woodGathered: number;
  stoneGathered: number;
  fishCaught: number;
  gameHunted: number;
  tradesCompleted: number;
  horsesOwned: number;
}

export interface TimeState {
  year: number;
  season: Season;
  monthIndex: number; // 0..7 (8 meses de 5 dias)
  dayOfMonth: number; // 1..5
  dayOfYear: number; // 1..40
  totalDays: number; // começa em 1
  hour: number; // 6..25 (24 = 00:00, 25 = 01:00, 26 = 02:00)
  minute: number; // 0..59
  weather: 'limpo' | 'nublado' | 'chuva' | 'neve' | 'nevoeiro';
}

export interface WorldEventLog {
  id: string;
  day: number;
  hour: number;
  minute: number;
  category: 'social' | 'economia' | 'familia' | 'exploracao' | 'sistema';
  text: string;
}

export interface WorldState {
  schemaVersion: number;
  seed: number;
  rngState: number;
  chunkSize: number;
  width: number;
  height: number;
  chunks: Record<string, WorldChunk>;
  settlements: Settlement[];
  unclaimedLands: UnclaimedLand[];
  houses: NobleHouse[];
  buildings: Building[];
  resourceNodes: ResourceNode[];
  horses: WorldEntityHorse[];
  boats: WorldEntityBoat[];
  wildlife: WildlifeEntity[];
  npcs: Npc[];
  player: Player;
  time: TimeState;
  events: WorldEventLog[];
  createdAt: string;
  savedAt: string;
  slotLabel?: string;
}

export interface SaveSlotMeta {
  slotId: string; // 'autosave' | 'slot_1' | 'slot_2' | 'slot_3'
  schemaVersion: number;
  playerName: string;
  origin: OriginId;
  totalDays: number;
  season: Season;
  year: number;
  coins: number;
  savedAt: string;
  locationName: string;
}

export interface DialogueOption {
  id: string;
  label: string;
  action:
    | 'chat'
    | 'rumors'
    | 'family'
    | 'compliment'
    | 'gift_food'
    | 'gift_coins'
    | 'trait_special'
    | 'open_trade'
    | 'sleep_inn'
    | 'buy_horse'
    | 'close';
  enabled: boolean;
  hint?: string;
  traitTag?: TraitId;
}

export interface DialogueSession {
  npcId: string;
  greeting: string;
  body: string;
  options: DialogueOption[];
}

export interface CharacterCreationInput {
  firstName: string;
  lastName: string;
  age: number;
  origin: OriginId;
  appearance: Appearance;
  attributes: Record<AttributeId, number>;
  positiveTraits: PositiveTraitId[];
  negativeTrait: NegativeTraitId;
  withRelatives: boolean;
}
