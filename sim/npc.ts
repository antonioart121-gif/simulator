import { SOCIAL_CONFIG } from './config';
import {
  EYE_COLORS,
  HAIR_COLORS,
  MEDIEVAL_FEMALE_NAMES,
  MEDIEVAL_MALE_NAMES,
  MEDIEVAL_SURNAMES,
  OUTFIT_COLORS,
  SKIN_TONES,
} from './data/character';
import type { SeededRng } from './rng';
import type {
  Appearance,
  Building,
  Npc,
  NpcTier,
  OpinionReason,
  ScheduleSlot,
  Sex,
  SocialClass,
} from './types';

export function getOpinionTotal(npc: Npc): number {
  const sum = npc.opinionReasons.reduce((acc, r) => acc + r.value, 0);
  return Math.max(SOCIAL_CONFIG.opinionMin, Math.min(SOCIAL_CONFIG.opinionMax, Math.round(sum)));
}

export function addOpinionReason(
  npc: Npc,
  id: string,
  label: string,
  value: number,
  dayAdded: number,
  stack = false
): void {
  if (!stack) {
    const existing = npc.opinionReasons.find((r) => r.id === id);
    if (existing) {
      existing.value = Math.max(-45, Math.min(45, existing.value + value));
      existing.label = label;
      existing.dayAdded = dayAdded;
      return;
    }
  }
  npc.opinionReasons.push({ id: stack ? `${id}_${dayAdded}` : id, label, value, dayAdded });
}

export function addNpcMemory(npc: Npc, day: number, summary: string, impact: number): void {
  npc.memory.unshift({ day, summary, impact });
  if (npc.memory.length > SOCIAL_CONFIG.memoryMaxEntries) {
    npc.memory.length = SOCIAL_CONFIG.memoryMaxEntries;
  }
}

export function areCloseRelatives(a: Npc, b: Npc): boolean {
  if (a.id === b.id) return true;
  if (a.kinship.fatherId === b.id || a.kinship.motherId === b.id) return true;
  if (b.kinship.fatherId === a.id || b.kinship.motherId === a.id) return true;
  if (a.kinship.siblingIds.includes(b.id) || b.kinship.siblingIds.includes(a.id)) return true;
  if (a.kinship.childrenIds.includes(b.id) || b.kinship.childrenIds.includes(a.id)) return true;
  if (a.kinship.uncleAuntIds.includes(b.id) || b.kinship.uncleAuntIds.includes(a.id)) return true;
  if (a.kinship.cousinIds.includes(b.id) || b.kinship.cousinIds.includes(a.id)) return true;
  return false;
}

function makeAppearance(rng: SeededRng, sex: Sex, outfitColor?: string): Appearance {
  return {
    sex,
    faceStyle: rng.int(0, 3),
    skinTone: rng.pick(SKIN_TONES),
    hairStyle: rng.int(0, 4),
    hairColor: rng.pick(HAIR_COLORS),
    eyeColor: rng.pick(EYE_COLORS),
    beardStyle: sex === 'masculino' ? rng.int(0, 3) : 0,
    build: rng.pick(['esguia', 'media', 'robusta']),
    height: rng.pick(['baixa', 'media', 'alta']),
    outfitStyle: rng.int(0, 3),
    outfitColor: outfitColor ?? rng.pick(OUTFIT_COLORS),
  };
}

function makeSchedule(homeX: number, homeY: number, workX: number, workY: number, plazaX: number, plazaY: number, workLabel: string): ScheduleSlot[] {
  return [
    { startHour: 6, endHour: 8, x: homeX, y: homeY, activity: 'A preparar o dia junto de casa' },
    { startHour: 8, endHour: 13, x: workX, y: workY, activity: workLabel },
    { startHour: 13, endHour: 15, x: plazaX, y: plazaY, activity: 'A descansar e conversar na praça' },
    { startHour: 15, endHour: 18, x: workX, y: workY, activity: workLabel },
    { startHour: 18, endHour: 22, x: plazaX, y: plazaY, activity: 'Ao serão junto dos vizinhos' },
    { startHour: 22, endHour: 26, x: homeX, y: homeY, activity: 'Recolhido para dormir' },
  ];
}

export function generateInitialNpcs(
  rng: SeededRng,
  buildings: Building[],
  originSettlementId: string,
  originBonus: number,
  originReason: string,
  playerNegativeTrait: string
): Npc[] {
  const findBuilding = (id: string) => buildings.find((b) => b.id === id)!;
  const npcs: Npc[] = [];

  const createNpc = (cfg: {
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
    outfitColor: string;
    workX: number;
    workY: number;
    plazaX: number;
    plazaY: number;
    workLabel: string;
    traits: string[];
    ambition?: string;
    goal?: string;
    isMerchant?: boolean;
    isInnkeeper?: boolean;
    isStablemaster?: boolean;
    isFisher?: boolean;
    merchantStock?: Record<string, number>;
    merchantCoins?: number;
  }): Npc => {
    const home = findBuilding(cfg.homeBuildingId);
    const hx = home ? home.doorX + 0.5 : cfg.plazaX;
    const hy = home ? home.doorY + 1.5 : cfg.plazaY;
    const reasons: OpinionReason[] = [
      { id: 'base_stranger', label: 'Forasteiro de boas maneiras', value: 4, dayAdded: 1 },
    ];
    if (cfg.settlementId === originSettlementId) {
      reasons.push({ id: 'origin_rep', label: originReason, value: originBonus, dayAdded: 1 });
    }
    if (playerNegativeTrait === 'arrogante' && cfg.socialClass === 'campones') {
      reasons.push({ id: 'trait_arrogant', label: 'Porte altivo e arrogante', value: -5, dayAdded: 1 });
    } else if (playerNegativeTrait === 'arrogante' && cfg.socialClass === 'nobre') {
      reasons.push({ id: 'trait_arrogant_noble', label: 'Altivez digna de linhagem', value: 4, dayAdded: 1 });
    }

    const npc: Npc = {
      id: cfg.id,
      tier: cfg.tier,
      firstName: cfg.firstName,
      lastName: cfg.lastName,
      age: cfg.age,
      sex: cfg.sex,
      socialClass: cfg.socialClass,
      profession: cfg.profession,
      settlementId: cfg.settlementId,
      homeBuildingId: cfg.homeBuildingId,
      houseId: cfg.houseId,
      appearance: makeAppearance(rng, cfg.sex, cfg.outfitColor),
      x: cfg.workX,
      y: cfg.workY,
      facing: 'down',
      targetX: cfg.workX,
      targetY: cfg.workY,
      currentActivity: cfg.workLabel,
      schedule: makeSchedule(hx, hy, cfg.workX, cfg.workY, cfg.plazaX, cfg.plazaY, cfg.workLabel),
      energy: 92,
      hunger: 88,
      alive: true,
      traits: cfg.traits,
      ambition: cfg.ambition,
      goal: cfg.goal,
      memory: [
        { day: 1, summary: `Início da primavera em ${cfg.settlementId === 'alderhaven' ? 'Alderhaven' : cfg.settlementId}.`, impact: 0 },
      ],
      kinship: {
        childrenIds: [],
        siblingIds: [],
        uncleAuntIds: [],
        cousinIds: [],
      },
      opinionReasons: reasons,
      npcAffinity: {},
      isMerchant: cfg.isMerchant,
      isInnkeeper: cfg.isInnkeeper,
      isStablemaster: cfg.isStablemaster,
      isFisher: cfg.isFisher,
      merchantStock: cfg.merchantStock,
      merchantCoins: cfg.merchantCoins,
      lastTalkDay: 0,
      lastGiftDay: 0,
      lastComplimentDay: 0,
    };

    if (home) home.occupants.push(npc.id);
    npcs.push(npc);
    return npc;
  };

  // --- ALDERHAVEN (Vila comercial portuária) ---
  const godric = createNpc({
    id: 'npc_godric', tier: 'B', firstName: 'Godric', lastName: 'Aldermoor', age: 44, sex: 'masculino',
    socialClass: 'nobre', profession: 'Intendente do Porto', settlementId: 'alderhaven',
    homeBuildingId: 'ald_guildhall', houseId: 'aldermoor', outfitColor: '#2f5878',
    workX: 152.5, workY: 95.5, plazaX: 152.5, plazaY: 99.5, workLabel: 'A zelar pelos tributos do porto',
    traits: ['prudente', 'ambicioso'], ambition: 'Expandir o cais de Alderhaven antes do inverno.',
    goal: 'Manter a paz com as casas do norte.',
  });

  const edith = createNpc({
    id: 'npc_edith', tier: 'B', firstName: 'Edith', lastName: 'Aldermoor', age: 39, sex: 'feminino',
    socialClass: 'nobre', profession: 'Senhora da Casa', settlementId: 'alderhaven',
    homeBuildingId: 'ald_guildhall', houseId: 'aldermoor', outfitColor: '#48607a',
    workX: 154.5, workY: 96.5, plazaX: 154.5, plazaY: 100.5, workLabel: 'A governar a casa e ouvir súplicas',
    traits: ['generoso', 'inteligente'], ambition: 'Encontrar bom casamento para os filhos.',
    goal: 'Proteger a capela e os pobres da vila.',
  });

  const rowan = createNpc({
    id: 'npc_rowan', tier: 'B', firstName: 'Rowan', lastName: 'Millward', age: 34, sex: 'masculino',
    socialClass: 'mercador', profession: 'Mercador de Víveres', settlementId: 'alderhaven',
    homeBuildingId: 'ald_house1', outfitColor: '#8c6b3a',
    workX: 147.8, workY: 101.2, plazaX: 150.5, plazaY: 102.5, workLabel: 'A mercadejar na praça',
    traits: ['persuasivo', 'prudente'], ambition: 'Abrir uma rota fixa até às Terras Verdes.',
    goal: 'Comprar peles e trutas para o inverno.',
    isMerchant: true,
    merchantCoins: 240,
    merchantStock: {
      pao: 18, cereal: 16, legumes: 14, carne: 10, peixe: 12,
      madeira: 20, pedra: 18, ferro: 6, tecido: 12, pele: 8,
      ferramentas: 4, cana_pesca: 6, arco_caca: 3, espada_curta: 2,
      ervas: 10, anel_cobre: 5, manto_la: 4,
    },
  });

  const mabel = createNpc({
    id: 'npc_mabel', tier: 'B', firstName: 'Mabel', lastName: 'Fairbrook', age: 41, sex: 'feminino',
    socialClass: 'mercador', profession: 'Estalajadeira', settlementId: 'alderhaven',
    homeBuildingId: 'ald_inn', houseId: 'fairbrook', outfitColor: '#7c4338',
    workX: 160.5, workY: 96.8, plazaX: 156.5, plazaY: 98.5, workLabel: 'A servir caldo e pão na estalagem',
    traits: ['generoso', 'persuasivo'], ambition: 'Acolher viajantes e ouvir novidades de Nthoune.',
    goal: 'Encher a dispensa antes do primeiro gelo.',
    isInnkeeper: true, isMerchant: true,
    merchantCoins: 160,
    merchantStock: { pao: 16, carne: 8, peixe: 8, legumes: 10, bagas: 12, ervas: 6 },
  });

  const bram = createNpc({
    id: 'npc_bram', tier: 'B', firstName: 'Bram', lastName: 'Stonebridge', age: 38, sex: 'masculino',
    socialClass: 'artesao', profession: 'Ferreiro', settlementId: 'alderhaven',
    homeBuildingId: 'ald_smithy', outfitColor: '#4e4842',
    workX: 141.5, workY: 99.5, plazaX: 148.5, plazaY: 101.5, workLabel: 'A malhar ferro na bigorna',
    traits: ['disciplinado', 'corajoso'], ambition: 'Forjar a melhor espada da Floresta Setentrional.',
    goal: 'Obter ferro de Highcairn.',
    isMerchant: true,
    merchantCoins: 180,
    merchantStock: { ferramentas: 6, espada_curta: 4, arco_caca: 4, ferro: 8, pedra: 12, madeira: 15 },
  });

  const clara = createNpc({
    id: 'npc_clara', tier: 'A', firstName: 'Clara', lastName: 'Aldermoor', age: 21, sex: 'feminino',
    socialClass: 'nobre', profession: 'Herdeira Menor', settlementId: 'alderhaven',
    homeBuildingId: 'ald_guildhall', houseId: 'aldermoor', outfitColor: '#594a63',
    workX: 155.5, workY: 99.0, plazaX: 152.5, plazaY: 103.5, workLabel: 'A passear pela praça empedrada',
    traits: ['inteligente', 'curiosa'],
  });

  const oswin = createNpc({
    id: 'npc_oswin', tier: 'A', firstName: 'Oswin', lastName: 'Whitcomb', age: 49, sex: 'masculino',
    socialClass: 'clero', profession: 'Sacerdote', settlementId: 'alderhaven',
    homeBuildingId: 'ald_chapel', outfitColor: '#5c554c',
    workX: 141.5, workY: 108.2, plazaX: 150.2, plazaY: 100.2, workLabel: 'A orar pela colheita na capela',
    traits: ['prudente', 'generoso'],
  });

  const hugh = createNpc({
    id: 'npc_hugh', tier: 'A', firstName: 'Hugh', lastName: 'Cooper', age: 27, sex: 'masculino',
    socialClass: 'artesao', profession: 'Cavalariço', settlementId: 'alderhaven',
    homeBuildingId: 'ald_stable', outfitColor: '#694a31',
    workX: 162.0, workY: 108.8, plazaX: 158.0, plazaY: 105.2, workLabel: 'A cuidar das montadas no estábulo',
    traits: ['disciplinado'], isStablemaster: true,
  });

  const alys = createNpc({
    id: 'npc_alys', tier: 'A', firstName: 'Alys', lastName: 'Millward', age: 24, sex: 'feminino',
    socialClass: 'mercador', profession: 'Tecedeira', settlementId: 'alderhaven',
    homeBuildingId: 'ald_house1', outfitColor: '#7c4338',
    workX: 148.2, workY: 103.2, plazaX: 151.0, plazaY: 104.2, workLabel: 'A fiar lã na banca da praça',
    traits: ['persuasivo'],
  });

  const simon = createNpc({
    id: 'npc_simon', tier: 'A', firstName: 'Simon', lastName: 'Cooper', age: 23, sex: 'masculino',
    socialClass: 'artesao', profession: 'Carpinteiro Naval', settlementId: 'alderhaven',
    homeBuildingId: 'ald_house3', outfitColor: '#3c5673',
    workX: 171.5, workY: 105.8, plazaX: 155.5, plazaY: 103.5, workLabel: 'A calafetar barcos no cais',
    traits: ['prudente'], isFisher: true,
  });

  const bess = createNpc({
    id: 'npc_bess', tier: 'A', firstName: 'Bess', lastName: 'Fairbrook', age: 20, sex: 'feminino',
    socialClass: 'campones', profession: 'Criada da Estalagem', settlementId: 'alderhaven',
    homeBuildingId: 'ald_house2', houseId: 'fairbrook', outfitColor: '#4f6d4a',
    workX: 158.8, workY: 96.5, plazaX: 154.0, plazaY: 104.5, workLabel: 'A ajudar na estalagem',
    traits: ['generoso'],
  });

  const gareth = createNpc({
    id: 'npc_gareth', tier: 'A', firstName: 'Gareth', lastName: 'Tanner', age: 26, sex: 'masculino',
    socialClass: 'soldado', profession: 'Guarda do Porto', settlementId: 'alderhaven',
    homeBuildingId: 'ald_house3', outfitColor: '#33404f',
    workX: 153.5, workY: 106.5, plazaX: 151.0, plazaY: 106.0, workLabel: 'A guardar a praça e a ponte',
    traits: ['corajoso', 'disciplinado'],
  });

  // Relações familiares em Alderhaven
  godric.kinship.spouseId = edith.id;
  edith.kinship.spouseId = godric.id;
  godric.kinship.childrenIds.push(clara.id);
  edith.kinship.childrenIds.push(clara.id);
  clara.kinship.fatherId = godric.id;
  clara.kinship.motherId = edith.id;

  rowan.kinship.siblingIds.push(alys.id);
  alys.kinship.siblingIds.push(rowan.id);

  hugh.kinship.siblingIds.push(simon.id);
  simon.kinship.siblingIds.push(hugh.id);

  mabel.kinship.childrenIds.push(bess.id);
  bess.kinship.motherId = mabel.id;

  // --- OAKHURST (Beira do Lago de Ashmere) ---
  const maud = createNpc({
    id: 'npc_maud', tier: 'B', firstName: 'Maud', lastName: 'Fairbrook', age: 36, sex: 'feminino',
    socialClass: 'nobre', profession: 'Custódia de Oakhurst', settlementId: 'oakhurst',
    homeBuildingId: 'oak_inn', houseId: 'fairbrook', outfitColor: '#4e798c',
    workX: 66.5, workY: 111.5, plazaX: 65.5, plazaY: 113.5, workLabel: 'A vigiar a margem do lago',
    traits: ['prudente', 'generoso'], ambition: 'Aumentar a pesca salgada no lago.',
    goal: 'Manter boas relações com Alderhaven.',
  });

  const toby = createNpc({
    id: 'npc_toby', tier: 'B', firstName: 'Toby', lastName: 'Oakley', age: 29, sex: 'masculino',
    socialClass: 'campones', profession: 'Mestre Pescador', settlementId: 'oakhurst',
    homeBuildingId: 'oak_fisher', outfitColor: '#3c5673',
    workX: 59.0, workY: 112.5, plazaX: 64.5, plazaY: 112.5, workLabel: 'A remendar redes junto ao cais',
    traits: ['prudente'], ambition: 'Apanhar a maior truta de Ashmere.',
    goal: 'Ensinar aos jovens os vaus do lago.',
    isFisher: true, isMerchant: true,
    merchantCoins: 110,
    merchantStock: { peixe: 16, cana_pesca: 5, carne: 4, pele: 5, madeira: 10 },
  });

  const linnet = createNpc({
    id: 'npc_linnet', tier: 'A', firstName: 'Linnet', lastName: 'Fletcher', age: 22, sex: 'feminino',
    socialClass: 'campones', profession: 'Caçadora de Arco', settlementId: 'oakhurst',
    homeBuildingId: 'oak_house2', outfitColor: '#4f6d4a',
    workX: 70.5, workY: 112.5, plazaX: 66.5, plazaY: 113.0, workLabel: 'A preparar flechas e laços',
    traits: ['corajoso'],
  });

  const martin = createNpc({
    id: 'npc_martin', tier: 'A', firstName: 'Martin', lastName: 'Oakley', age: 25, sex: 'masculino',
    socialClass: 'campones', profession: 'Pescador', settlementId: 'oakhurst',
    homeBuildingId: 'oak_house1', outfitColor: '#426075',
    workX: 62.5, workY: 113.5, plazaX: 65.0, plazaY: 112.0, workLabel: 'A salgar peixe em barris',
    traits: ['disciplinado'], isFisher: true,
  });

  toby.kinship.siblingIds.push(martin.id);
  martin.kinship.siblingIds.push(toby.id);
  maud.kinship.cousinIds.push(mabel.id);
  mabel.kinship.cousinIds.push(maud.id);

  // --- BRIARFORD (Ponte e Vau) ---
  const halbert = createNpc({
    id: 'npc_halbert', tier: 'B', firstName: 'Halbert', lastName: 'Ashford', age: 35, sex: 'masculino',
    socialClass: 'nobre', profession: 'Cavaleiro da Ponte', settlementId: 'briarford',
    homeBuildingId: 'bri_manor', houseId: 'ashford', outfitColor: '#7a4f32',
    workX: 105.5, workY: 72.5, plazaX: 106.5, plazaY: 75.0, workLabel: 'A patrulhar a estrada do rio',
    traits: ['corajoso', 'disciplinado'], ambition: 'Assegurar os caminhos contra bandoleiros.',
    goal: 'Ergue uma torre de pedra junto ao vau.',
    isStablemaster: true,
  });

  const wren = createNpc({
    id: 'npc_wren', tier: 'A', firstName: 'Wren', lastName: 'Bramble', age: 24, sex: 'feminino',
    socialClass: 'campones', profession: 'Lenhadora', settlementId: 'briarford',
    homeBuildingId: 'bri_house2', outfitColor: '#4f6d4a',
    workX: 111.5, workY: 78.5, plazaX: 107.5, plazaY: 74.5, workLabel: 'A cortar toros no bosque próximo',
    traits: ['prudente'],
  });

  const dunstan = createNpc({
    id: 'npc_dunstan', tier: 'A', firstName: 'Dunstan', lastName: 'Tanner', age: 28, sex: 'masculino',
    socialClass: 'artesao', profession: 'Curtidor', settlementId: 'briarford',
    homeBuildingId: 'bri_house1', outfitColor: '#694a31',
    workX: 99.5, workY: 78.0, plazaX: 105.5, plazaY: 75.5, workLabel: 'A curtir peles de veado',
    traits: ['disciplinado'],
  });

  // --- THORNWICK (Terras Férteis) ---
  const edric = createNpc({
    id: 'npc_edric', tier: 'B', firstName: 'Edric', lastName: 'Thornwell', age: 40, sex: 'masculino',
    socialClass: 'nobre', profession: 'Senhor de Thornwick', settlementId: 'thornwick',
    homeBuildingId: 'tho_manor', houseId: 'thornwell', outfitColor: '#3f6a3c',
    workX: 96.5, workY: 149.5, plazaX: 98.5, plazaY: 151.5, workLabel: 'A vigiar as sementeiras da aldeia',
    traits: ['generoso', 'prudente'], ambition: 'Colher o maior excedente de cereal em dez anos.',
    goal: 'Construir mais um moinho na ribeira sul.',
  });

  const hilda = createNpc({
    id: 'npc_hilda', tier: 'A', firstName: 'Hilda', lastName: 'Shepherd', age: 30, sex: 'feminino',
    socialClass: 'campones', profession: 'Pastora e Lavradora', settlementId: 'thornwick',
    homeBuildingId: 'tho_house1', outfitColor: '#6e5e3d',
    workX: 91.5, workY: 151.5, plazaX: 97.5, plazaY: 153.5, workLabel: 'A cuidar dos sulcos de trigo',
    traits: ['generoso'],
  });

  const miles = createNpc({
    id: 'npc_miles', tier: 'A', firstName: 'Miles', lastName: 'Hartwell', age: 25, sex: 'masculino',
    socialClass: 'campones', profession: 'Moleiro', settlementId: 'thornwick',
    homeBuildingId: 'tho_house2', outfitColor: '#8c7a5b',
    workX: 103.5, workY: 149.5, plazaX: 99.5, plazaY: 152.5, workLabel: 'A moer farinha de centeio',
    traits: ['disciplinado'],
  });

  // --- HIGHCAIRN (Passagem de Montanha Norte) ---
  const wulfric = createNpc({
    id: 'npc_wulfric', tier: 'B', firstName: 'Wulfric', lastName: 'Blackwood', age: 42, sex: 'masculino',
    socialClass: 'nobre', profession: 'Guardião da Passagem', settlementId: 'highcairn',
    homeBuildingId: 'hig_tower', houseId: 'blackwood', outfitColor: '#33363b',
    workX: 43.5, workY: 41.5, plazaX: 46.5, plazaY: 42.5, workLabel: 'A vigiar a passagem das montanhas',
    traits: ['corajoso', 'desconfiado'], ambition: 'Proteger a marca dos ventos do norte.',
    goal: 'Vigiar os passos da Casa Harrowgate.',
  });

  const tamsin = createNpc({
    id: 'npc_tamsin', tier: 'A', firstName: 'Tamsin', lastName: 'Dunmore', age: 23, sex: 'feminino',
    socialClass: 'artesao', profession: 'Mineira', settlementId: 'highcairn',
    homeBuildingId: 'hig_house1', outfitColor: '#5c4b3a',
    workX: 51.5, workY: 40.5, plazaX: 47.5, plazaY: 43.0, workLabel: 'A escolher minério de ferro',
    traits: ['corajoso'],
  });

  const cedric = createNpc({
    id: 'npc_cedric', tier: 'A', firstName: 'Cedric', lastName: 'Crowley', age: 27, sex: 'masculino',
    socialClass: 'soldado', profession: 'Vigia do Norte', settlementId: 'highcairn',
    homeBuildingId: 'hig_house2', outfitColor: '#3c4854',
    workX: 46.5, workY: 38.5, plazaX: 45.5, plazaY: 42.5, workLabel: 'A guardar a estrada de montanha',
    traits: ['prudente'],
  });

  // Gerar alguns habitantes extras nas povoações sem repetir nomes próprios
  const usedNames = new Set(npcs.map((n) => n.firstName));
  for (let i = 0; i < 6; i++) {
    const sex: Sex = i % 2 === 0 ? 'feminino' : 'masculino';
    const namePool = (sex === 'masculino' ? MEDIEVAL_MALE_NAMES : MEDIEVAL_FEMALE_NAMES).filter(
      (n) => !usedNames.has(n)
    );
    const first = namePool.length > 0 ? rng.pick(namePool) : rng.pick(sex === 'masculino' ? MEDIEVAL_MALE_NAMES : MEDIEVAL_FEMALE_NAMES);
    usedNames.add(first);
    const last = rng.pick(MEDIEVAL_SURNAMES);
    const settlement = i < 3 ? 'alderhaven' : i === 3 ? 'oakhurst' : i === 4 ? 'briarford' : 'thornwick';
    const px = settlement === 'alderhaven' ? 152 : settlement === 'oakhurst' ? 66 : settlement === 'briarford' ? 106 : 98;
    const py = settlement === 'alderhaven' ? 102 : settlement === 'oakhurst' ? 112 : settlement === 'briarford' ? 74 : 152;
    const homeId = settlement === 'alderhaven' ? 'ald_house2' : settlement === 'oakhurst' ? 'oak_house2' : settlement === 'briarford' ? 'bri_house2' : 'tho_house1';

    createNpc({
      id: `npc_extra_${i + 1}`,
      tier: 'A',
      firstName: first,
      lastName: last,
      age: rng.int(19, 32),
      sex,
      socialClass: 'campones',
      profession: sex === 'masculino' ? 'Trabalhador' : 'Herbalista',
      settlementId: settlement,
      homeBuildingId: homeId,
      outfitColor: rng.pick(OUTFIT_COLORS),
      workX: px + rng.float(-4, 4),
      workY: py + rng.float(-3, 3),
      plazaX: px + rng.float(-2.5, 2.5),
      plazaY: py + rng.float(-2.5, 2.5),
      workLabel: sex === 'masculino' ? 'A acarretar fardos' : 'A apanhar ervas e flores',
      traits: [rng.pick(['generoso', 'prudente', 'corajoso'])],
    });
  }

  return npcs;
}

/**
 * Atualização diária de relações entre NPCs (namoro e casamento simples entre solteiros não parentes).
 */
export function tickNpcDailyRelationships(
  npcs: Npc[],
  rng: SeededRng,
  day: number
): string[] {
  const events: string[] = [];
  const singles = npcs.filter(
    (n) => n.alive && n.age >= 18 && n.age <= 48 && !n.kinship.spouseId
  );

  for (let i = 0; i < singles.length; i++) {
    const a = singles[i];
    for (let j = i + 1; j < singles.length; j++) {
      const b = singles[j];
      if (a.sex === b.sex) continue;
      if (a.settlementId !== b.settlementId) continue;
      if (areCloseRelatives(a, b)) continue;
      if (Math.abs(a.age - b.age) > 14) continue;

      const cur = a.npcAffinity[b.id] ?? 10;
      const gain = rng.int(3, SOCIAL_CONFIG.dailyAffinityNearbyGain);
      const next = Math.min(100, cur + gain);
      a.npcAffinity[b.id] = next;
      b.npcAffinity[a.id] = next;

      // Iniciar namoro
      if (
        next >= SOCIAL_CONFIG.courtshipThreshold &&
        !a.courtingNpcId &&
        !b.courtingNpcId
      ) {
        a.courtingNpcId = b.id;
        b.courtingNpcId = a.id;
        const msg = `${a.firstName} ${a.lastName} e ${b.firstName} ${b.lastName} começaram a cortejar-se em ${settlementDisplay(a.settlementId)}.`;
        events.push(msg);
        addNpcMemory(a, day, `Começou a cortejar ${b.firstName} ${b.lastName}.`, 10);
        addNpcMemory(b, day, `Começou a cortejar ${a.firstName} ${a.lastName}.`, 10);
      }

      // Casamento entre noivos
      if (
        next >= SOCIAL_CONFIG.marriageThreshold &&
        a.courtingNpcId === b.id &&
        b.courtingNpcId === a.id &&
        !a.kinship.spouseId &&
        !b.kinship.spouseId
      ) {
        a.kinship.spouseId = b.id;
        b.kinship.spouseId = a.id;
        a.courtingNpcId = undefined;
        b.courtingNpcId = undefined;
        b.homeBuildingId = a.homeBuildingId;
        const msg = `Boda em ${settlementDisplay(a.settlementId)}: ${a.firstName} ${a.lastName} casou com ${b.firstName} ${b.lastName}.`;
        events.push(msg);
        addNpcMemory(a, day, `Casou com ${b.firstName} ${b.lastName}.`, 25);
        addNpcMemory(b, day, `Casou com ${a.firstName} ${a.lastName}.`, 25);
      }
    }
  }

  return events;
}

export function settlementDisplay(id: string): string {
  switch (id) {
    case 'alderhaven': return 'Alderhaven';
    case 'oakhurst': return 'Oakhurst';
    case 'briarford': return 'Briarford';
    case 'thornwick': return 'Thornwick';
    case 'highcairn': return 'Highcairn';
    default: return id;
  }
}

export function updateNpcSchedulePosition(npc: Npc, hourFloat: number): void {
  const slot = npc.schedule.find((s) => hourFloat >= s.startHour && hourFloat < s.endHour)
    ?? npc.schedule[npc.schedule.length - 1];
  if (!slot) return;
  npc.targetX = slot.x;
  npc.targetY = slot.y;
  npc.currentActivity = slot.activity;
}
