import {
  GAME_SCHEMA_VERSION,
  MONTH_NAMES,
  NEEDS_CONFIG,
  SEASON_LABELS,
  SOCIAL_CONFIG,
  TIME_CONFIG,
  WEATHER_PROBS,
  WORLD_CONFIG,
} from './config';
import {
  getOriginDef,
  MEDIEVAL_FEMALE_NAMES,
  MEDIEVAL_MALE_NAMES,
} from './data/character';
import { getItemDef } from './data/items';
import { NOBLE_HOUSES, SETTLEMENTS, UNCLAIMED_LANDS } from './data/world';
import { getFamilyText, getRumorsText } from './dialogue';
import {
  addItemToInventory,
  getItemCount,
  getMerchantBuyPrice,
  getMerchantSellPrice,
  removeItemFromInventory,
} from './economy';
import {
  addNpcMemory,
  addOpinionReason,
  generateInitialNpcs,
  tickNpcDailyRelationships,
  updateNpcSchedulePosition,
} from './npc';
import { createRng } from './rng';
import { createInitialSkills, grantSkillXp } from './skills';
import type {
  CharacterCreationInput,
  DialogueOption,
  Npc,
  Player,
  ResourceNode,
  Season,
  Tile,
  WildlifeEntity,
  WorldEventLog,
  WorldState,
} from './types';
import { generateRegionWorld, getTileFromChunks } from './worldGen';

export interface ActionResult {
  ok: boolean;
  message: string;
  skillGained?: string;
  levelUp?: string;
  openTradeNpcId?: string;
  triggerSleep?: boolean;
  responseText?: string;
}

export function pushEvent(
  world: WorldState,
  category: WorldEventLog['category'],
  text: string
): void {
  world.events.unshift({
    id: `ev_${world.time.totalDays}_${world.time.hour}_${world.time.minute}_${world.events.length}`,
    day: world.time.totalDays,
    hour: world.time.hour,
    minute: world.time.minute,
    category,
    text,
  });
  if (world.events.length > 60) {
    world.events.length = 60;
  }
}

export function formatClock(hour: number, minute: number): string {
  const displayH = hour % 24;
  return `${String(displayH).padStart(2, '0')}:${String(Math.floor(minute)).padStart(2, '0')}`;
}

export function getSeasonFromDayOfYear(dayOfYear: number): Season {
  if (dayOfYear <= 10) return 'primavera';
  if (dayOfYear <= 20) return 'verao';
  if (dayOfYear <= 30) return 'outono';
  return 'inverno';
}

export function getDateLabel(world: WorldState): string {
  const monthName = MONTH_NAMES[world.time.monthIndex] ?? MONTH_NAMES[0];
  return `Dia ${world.time.dayOfMonth} de ${monthName}, Ano ${world.time.year}`;
}

export function getTileAt(world: WorldState, x: number, y: number): Tile | null {
  return getTileFromChunks(world.chunks, world.chunkSize, x, y);
}

export function getNearestSettlementName(world: WorldState, x = world.player.x, y = world.player.y): string {
  let bestName = 'Floresta Setentrional';
  let bestDist = Infinity;
  for (const s of world.settlements) {
    const d = Math.hypot(x - s.centerX, y - s.centerY);
    if (d < bestDist && d <= s.radius + 6) {
      bestDist = d;
      bestName = s.name;
    }
  }
  return bestName;
}

export function isPlayerWalkable(world: WorldState, x: number, y: number): boolean {
  const tile = getTileAt(world, x, y);
  if (!tile) return false;
  if (world.player.inBoatId) {
    return tile.swimmable;
  }
  return tile.walkable;
}

export function createNewGame(
  input: CharacterCreationInput,
  seed: number = WORLD_CONFIG.defaultSeed
): WorldState {
  const rng = createRng(seed);
  const generated = generateRegionWorld(seed);
  const origin = getOriginDef(input.origin);

  const attrs = { ...input.attributes };
  for (const [k, v] of Object.entries(origin.attributeBonuses)) {
    const key = k as keyof typeof attrs;
    attrs[key] = Math.min(10, (attrs[key] ?? 3) + (v ?? 0));
  }

  const skills = createInitialSkills();
  for (const [k, v] of Object.entries(origin.skillBonuses)) {
    const key = k as keyof typeof skills;
    skills[key] = Math.min(100, (skills[key] ?? 0) + (v ?? 0));
  }

  const maxEnergy =
    100 +
    (attrs.resistencia - 3) * 8 +
    (input.positiveTraits.includes('disciplinado') ? 10 : 0);

  const kinshipNames: Player['kinshipNames'] = [];
  if (input.withRelatives) {
    const pFirst = input.firstName.trim().toLowerCase();
    const malePool = MEDIEVAL_MALE_NAMES.filter((n) => n.toLowerCase() !== pFirst);
    const femalePool = MEDIEVAL_FEMALE_NAMES.filter((n) => n.toLowerCase() !== pFirst);
    const fatherName = `${rng.pick(malePool)} ${input.lastName}`;
    const motherName = `${rng.pick(femalePool)} ${input.lastName}`;
    const siblingName = `${rng.pick(rng.chance(0.5) ? malePool : femalePool)} ${input.lastName}`;
    kinshipNames.push(
      { relation: 'Pai', fullName: fatherName, alive: true, note: 'Vive além da Baía Central.' },
      { relation: 'Mãe', fullName: motherName, alive: true, note: 'Zela pela antiga casa.' },
      { relation: 'Irmão/Irmã', fullName: siblingName, alive: rng.chance(0.85), note: 'Talvez um dia se junte à vossa jornada.' }
    );
  }

  const player: Player = {
    firstName: input.firstName.trim() || 'Alden',
    lastName: input.lastName.trim() || 'Thornwell',
    age: Math.max(16, Math.min(45, Math.round(input.age))),
    origin: input.origin,
    appearance: { ...input.appearance },
    attributes: attrs,
    positiveTraits: [...input.positiveTraits],
    negativeTrait: input.negativeTrait,
    skills,
    // Spawn garantidamente aberto na praça empedrada de Alderhaven, virado a sul
    x: 152.5,
    y: 104.2,
    facing: 'down',
    ridingHorseId: null,
    inBoatId: null,
    energy: maxEnergy,
    maxEnergy,
    health: 100,
    maxHealth: 100,
    hunger: 92,
    coins: origin.startingCoins,
    inventory: origin.startingItems.map((it) => ({ itemId: it.itemId, qty: it.qty })),
    kinshipNames,
    daysSurvived: 1,
    woodGathered: 0,
    stoneGathered: 0,
    fishCaught: 0,
    gameHunted: 0,
    tradesCompleted: 0,
    horsesOwned: 0,
  };

  const npcs = generateInitialNpcs(
    rng,
    generated.buildings,
    origin.startingRelation.settlementId,
    origin.startingRelation.bonus,
    origin.startingRelation.reason,
    input.negativeTrait
  );

  const world: WorldState = {
    schemaVersion: GAME_SCHEMA_VERSION,
    seed,
    rngState: rng.state,
    chunkSize: WORLD_CONFIG.chunkSize,
    width: WORLD_CONFIG.width,
    height: WORLD_CONFIG.height,
    chunks: generated.chunks,
    settlements: SETTLEMENTS.map((s) => ({ ...s })),
    unclaimedLands: UNCLAIMED_LANDS.map((u) => ({ ...u, pros: [...u.pros], cons: [...u.cons] })),
    houses: NOBLE_HOUSES.map((h) => ({ ...h })),
    buildings: generated.buildings,
    resourceNodes: generated.resourceNodes,
    horses: generated.horses,
    boats: generated.boats,
    wildlife: generated.wildlife,
    npcs,
    player,
    time: {
      year: 1,
      season: 'primavera',
      monthIndex: 0,
      dayOfMonth: 1,
      dayOfYear: 1,
      totalDays: 1,
      hour: 7,
      minute: 30,
      weather: 'limpo',
    },
    events: [],
    createdAt: new Date().toISOString(),
    savedAt: new Date().toISOString(),
  };

  pushEvent(world, 'exploracao', `${player.firstName} ${player.lastName} chegou à praça de Alderhaven.`);
  return world;
}

/**
 * Avança a simulação em minutos de jogo (camada dos NPCs e necessidades).
 */
export function advanceGameMinutes(world: WorldState, deltaMinutes: number): { forcedSleep: boolean } {
  world.time.minute += deltaMinutes;
  let hoursPassed = 0;

  while (world.time.minute >= 60) {
    world.time.minute -= 60;
    world.time.hour += 1;
    hoursPassed += 1;
  }

  // Fome e saúde leves
  const survivalMitigation = Math.max(0.65, 1 - (world.player.attributes.sobrevivencia - 3) * 0.05);
  const hungerDrop = (deltaMinutes / 60) * NEEDS_CONFIG.hungerDecayPerGameHour * survivalMitigation;
  world.player.hunger = Math.max(0, world.player.hunger - hungerDrop);

  if (world.player.hunger <= 0) {
    const hpDrop = (deltaMinutes / 60) * NEEDS_CONFIG.starvingHealthDecayPerGameHour;
    world.player.health = Math.max(10, world.player.health - hpDrop);
  }

  // Atualizar destinos da rotina dos NPCs
  const hourFloat = world.time.hour + world.time.minute / 60;
  for (const npc of world.npcs) {
    if (!npc.alive) continue;
    if (hoursPassed > 0 || Math.hypot(npc.x - npc.targetX, npc.y - npc.targetY) < 0.2) {
      updateNpcSchedulePosition(npc, hourFloat);
    }
    const dx = npc.targetX - npc.x;
    const dy = npc.targetY - npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.12) {
      const step = Math.min(dist, deltaMinutes * 0.45);
      npc.x += (dx / dist) * step;
      npc.y += (dy / dist) * step;
      if (Math.abs(dx) > Math.abs(dy)) npc.facing = dx > 0 ? 'right' : 'left';
      else npc.facing = dy > 0 ? 'down' : 'up';
    }
  }

  // Passou das 02:00 -> adormece por cansaço
  const forcedSleep = world.time.hour >= TIME_CONFIG.dayEndHour;
  return { forcedSleep };
}

/**
 * Dormir inicia o novo dia, restaura energia/saúde, avança calendário/estação,
 * regenera nós de recurso/fauna e corre a camada diária de relações dos NPCs.
 */
export function advanceToNextDay(world: WorldState, paidInn = false): string[] {
  const rng = createRng(world.rngState);
  const dailyMessages: string[] = [];

  if (paidInn && world.player.coins >= NEEDS_CONFIG.innSleepCost) {
    world.player.coins -= NEEDS_CONFIG.innSleepCost;
  }

  world.time.totalDays += 1;
  world.time.dayOfYear += 1;
  world.player.daysSurvived += 1;

  if (world.time.dayOfYear > TIME_CONFIG.daysPerYear) {
    world.time.dayOfYear = 1;
    world.time.year += 1;
    // Todos envelhecem 1 ano
    world.player.age += 1;
    for (const npc of world.npcs) {
      if (npc.alive) npc.age += 1;
    }
    dailyMessages.push(`Começou o Ano ${world.time.year} na Floresta Setentrional.`);
  }

  world.time.monthIndex = Math.floor((world.time.dayOfYear - 1) / TIME_CONFIG.daysPerMonth);
  world.time.dayOfMonth = ((world.time.dayOfYear - 1) % TIME_CONFIG.daysPerMonth) + 1;
  const newSeason = getSeasonFromDayOfYear(world.time.dayOfYear);
  if (newSeason !== world.time.season) {
    world.time.season = newSeason;
    dailyMessages.push(`A estação mudou para ${SEASON_LABELS[newSeason]}.`);
  }

  world.time.hour = TIME_CONFIG.dayStartHour;
  world.time.minute = 0;

  // Clima diário segundo estação
  const wp = WEATHER_PROBS[world.time.season];
  const roll = rng.next();
  if (roll < wp.limpo) world.time.weather = 'limpo';
  else if (roll < wp.limpo + wp.nublado) world.time.weather = 'nublado';
  else if (roll < wp.limpo + wp.nublado + wp.chuva) world.time.weather = 'chuva';
  else if (roll < wp.limpo + wp.nublado + wp.chuva + wp.neve) world.time.weather = 'neve';
  else world.time.weather = 'nevoeiro';

  // Restaurar necessidades do jogador
  world.player.energy = Math.min(world.player.maxEnergy, world.player.energy + NEEDS_CONFIG.sleepEnergyRestore);
  if (world.player.hunger > 25) {
    world.player.health = Math.min(world.player.maxHealth, world.player.health + NEEDS_CONFIG.sleepHealthRestore);
  }
  world.player.hunger = Math.max(15, world.player.hunger - 12);

  // Reposicionar NPCs para a manhã
  for (const npc of world.npcs) {
    if (!npc.alive) continue;
    updateNpcSchedulePosition(npc, TIME_CONFIG.dayStartHour);
    npc.x = npc.targetX;
    npc.y = npc.targetY;
  }

  // Regenerar recursos esgotados
  for (const node of world.resourceNodes) {
    if (node.remaining <= 0 && node.respawnDay > 0 && world.time.totalDays >= node.respawnDay) {
      node.remaining = node.maxAmount;
      node.respawnDay = 0;
      const tile = getTileAt(world, node.tileX, node.tileY);
      if (tile) {
        if (node.kind === 'wood') {
          tile.prop = 'tree_oak';
          tile.walkable = false;
        } else if (node.kind === 'stone') {
          tile.prop = 'rock_small';
          tile.walkable = false;
        } else if (node.kind === 'iron') {
          tile.prop = 'rock_iron';
          tile.walkable = false;
        } else if (node.kind === 'berries') {
          tile.prop = 'bush_berry';
        }
      }
    }
  }

  // Regenerar fauna
  for (const w of world.wildlife) {
    if (!w.alive && world.time.totalDays >= w.respawnDay) {
      w.alive = true;
      w.hp = w.maxHp;
      w.x = w.homeX;
      w.y = w.homeY;
      w.fleeing = false;
    }
  }

  // Reabastecer mercadores parcialmente
  for (const npc of world.npcs) {
    if (npc.isMerchant && npc.merchantStock) {
      for (const k of Object.keys(npc.merchantStock)) {
        if (npc.merchantStock[k] < 6) {
          npc.merchantStock[k] += rng.int(1, 3);
        }
      }
      npc.merchantCoins = Math.min(350, (npc.merchantCoins ?? 120) + 18);
    }
  }

  // Relações e casamentos entre NPCs
  const socialEvents = tickNpcDailyRelationships(world.npcs, rng, world.time.totalDays);
  for (const ev of socialEvents) {
    pushEvent(world, 'social', ev);
    dailyMessages.push(ev);
  }

  world.rngState = rng.state;
  return dailyMessages;
}

function getEnergyCostMult(player: Player): number {
  let mult = 1;
  if (player.positiveTraits.includes('prudente')) mult *= 0.88;
  if (player.negativeTrait === 'preguicoso') mult *= 1.1;
  return mult;
}

export function gatherResourceNode(world: WorldState, node: ResourceNode): ActionResult {
  if (node.remaining <= 0) {
    return { ok: false, message: 'Este recurso já foi recolhido.' };
  }
  const baseCost =
    node.kind === 'wood'
      ? NEEDS_CONFIG.gatherWoodEnergyCost
      : node.kind === 'stone'
        ? NEEDS_CONFIG.gatherStoneEnergyCost
        : node.kind === 'iron'
          ? NEEDS_CONFIG.gatherIronEnergyCost
          : 3;
  const cost = Math.round(baseCost * getEnergyCostMult(world.player));
  if (world.player.energy < cost) {
    return { ok: false, message: 'Estais demasiado fatigado. Comei algo ou dormi.' };
  }

  world.player.energy = Math.max(0, world.player.energy - cost);
  node.remaining -= 1;

  const bonusQty = world.player.attributes.forca >= 6 && (node.kind === 'wood' || node.kind === 'stone') ? 1 : 0;
  const qty = (node.kind === 'berries' ? 2 : 1) + bonusQty;

  let itemId = 'madeira';
  let skillId: 'oficios' | 'sobrevivencia' | 'caca' = 'oficios';
  if (node.kind === 'wood') {
    itemId = 'madeira';
    world.player.woodGathered += qty;
  } else if (node.kind === 'stone') {
    itemId = 'pedra';
    world.player.stoneGathered += qty;
  } else if (node.kind === 'iron') {
    itemId = 'ferro';
  } else {
    itemId = 'bagas';
    skillId = 'caca';
  }

  addItemToInventory(world.player.inventory, itemId, qty);
  const xpRes = grantSkillXp(world.player, skillId, node.kind === 'iron' ? 5.5 : 3.5);

  if (node.remaining <= 0) {
    node.respawnDay = world.time.totalDays + 5;
    const tile = getTileAt(world, node.tileX, node.tileY);
    if (tile) {
      if (node.kind === 'wood') {
        tile.prop = 'stump';
        tile.walkable = true;
      } else if (node.kind === 'stone' || node.kind === 'iron') {
        tile.prop = 'none';
        tile.walkable = true;
      } else {
        tile.prop = 'bush';
      }
    }
  }

  const itemName = getItemDef(itemId)?.name ?? itemId;
  return {
    ok: true,
    message: `Recolhestes ${qty}× ${itemName}.`,
    skillGained: `${skillId === 'oficios' ? 'Ofícios' : 'Caça'} +${xpRes.gained.toFixed(1)}`,
    levelUp: xpRes.leveledUp ? `${skillId === 'oficios' ? 'Ofícios' : 'Caça'} subiu para ${xpRes.after}!` : undefined,
  };
}

export function fishAtWater(world: WorldState, fromBoat: boolean): ActionResult {
  const cost = Math.round(NEEDS_CONFIG.fishEnergyCost * getEnergyCostMult(world.player));
  if (world.player.energy < cost) {
    return { ok: false, message: 'Não tendes forças para lançar a linha. Descansai primeiro.' };
  }

  const hasRod = getItemCount(world.player.inventory, 'cana_pesca') > 0;
  world.player.energy = Math.max(0, world.player.energy - cost);

  const rng = createRng(world.rngState);
  let chance = hasRod ? 0.68 : 0.35;
  chance += world.player.skills.pesca * 0.004;
  chance += (world.player.attributes.percecao - 3) * 0.03;
  if (fromBoat) chance += 0.22; // Pesca de barco no lago rende bem mais!
  if (world.player.negativeTrait === 'impulsivo') chance -= 0.08;

  const success = rng.chance(Math.min(0.95, Math.max(0.2, chance)));
  const xpRes = grantSkillXp(world.player, 'pesca', success ? (fromBoat ? 6.0 : 4.5) : 2.0);
  world.rngState = rng.state;

  if (!success) {
    return {
      ok: true,
      message: 'A linha tremeu, mas a truta escapou à corrente.',
      skillGained: `Pesca +${xpRes.gained.toFixed(1)}`,
      levelUp: xpRes.leveledUp ? `Pesca subiu para ${xpRes.after}!` : undefined,
    };
  }

  const qty = fromBoat && rng.chance(0.45) ? 2 : 1;
  addItemToInventory(world.player.inventory, 'peixe', qty);
  world.player.fishCaught += qty;
  return {
    ok: true,
    message: fromBoat
      ? `Do barco apanhastes ${qty}× Truta do Lago!`
      : `Pescastes ${qty}× Truta do Lago.`,
    skillGained: `Pesca +${xpRes.gained.toFixed(1)}`,
    levelUp: xpRes.leveledUp ? `Pesca subiu para ${xpRes.after}!` : undefined,
  };
}

export function huntWildlife(world: WorldState, creature: WildlifeEntity): ActionResult {
  if (!creature.alive) return { ok: false, message: 'A presa já foi abatida.' };
  const cost = Math.round(NEEDS_CONFIG.huntEnergyCost * getEnergyCostMult(world.player));
  if (world.player.energy < cost) {
    return { ok: false, message: 'Sem fôlego para caçar. Comei ou repousai.' };
  }

  const hasBow = getItemCount(world.player.inventory, 'arco_caca') > 0;
  const hasSword = getItemCount(world.player.inventory, 'espada_curta') > 0;
  world.player.energy = Math.max(0, world.player.energy - cost);

  const rng = createRng(world.rngState);
  let damage = hasBow ? 2 : hasSword ? 2 : 1;
  if (world.player.positiveTraits.includes('corajoso') && rng.chance(0.25)) damage += 1;
  creature.hp -= damage;
  creature.fleeing = true;

  const xpCaca = grantSkillXp(world.player, 'caca', 5.0);
  const xpArco = hasBow ? grantSkillXp(world.player, 'arco', 4.0) : null;
  world.rngState = rng.state;

  if (creature.hp > 0) {
    return {
      ok: true,
      message: `Feristes o ${creature.kind}, mas ele foge entre as árvores!`,
      skillGained: `Caça +${xpCaca.gained.toFixed(1)}`,
    };
  }

  creature.alive = false;
  creature.respawnDay = world.time.totalDays + 6;
  const meatQty = creature.kind === 'javali' ? 3 : creature.kind === 'veado' ? 2 : 1;
  const hideQty = creature.kind === 'coelho' ? 1 : 2;
  addItemToInventory(world.player.inventory, 'carne', meatQty);
  addItemToInventory(world.player.inventory, 'pele', hideQty);
  world.player.gameHunted += 1;

  pushEvent(world, 'exploracao', `Abatestes um ${creature.kind} na floresta (${meatQty} carne, ${hideQty} pele).`);

  return {
    ok: true,
    message: `Abatestes o ${creature.kind}! Obtivestes ${meatQty}× Carne e ${hideQty}× Pele.`,
    skillGained: xpArco
      ? `Caça +${xpCaca.gained.toFixed(1)} · Arco +${xpArco.gained.toFixed(1)}`
      : `Caça +${xpCaca.gained.toFixed(1)}`,
    levelUp: xpCaca.leveledUp ? `Caça subiu para ${xpCaca.after}!` : undefined,
  };
}

export function eatInventoryItem(world: WorldState, itemId: string): ActionResult {
  const def = getItemDef(itemId);
  if (!def || !def.edible) return { ok: false, message: 'Não é possível consumir este item.' };
  if (!removeItemFromInventory(world.player.inventory, itemId, 1)) {
    return { ok: false, message: 'Não tendes este item.' };
  }
  world.player.hunger = Math.min(100, world.player.hunger + (def.hungerRestore ?? 10));
  world.player.energy = Math.min(world.player.maxEnergy, world.player.energy + (def.energyRestore ?? 5));
  if (def.healthRestore) {
    world.player.health = Math.min(world.player.maxHealth, world.player.health + def.healthRestore);
  }
  if (itemId === 'ervas') {
    grantSkillXp(world.player, 'medicina', 3.0);
  }
  return { ok: true, message: `Consumistes ${def.name}. Sentis forças renovadas.` };
}

export function buyFromMerchant(
  world: WorldState,
  merchantId: string,
  itemId: string,
  qty = 1
): ActionResult {
  const npc = world.npcs.find((n) => n.id === merchantId);
  if (!npc || !npc.isMerchant || !npc.merchantStock) {
    return { ok: false, message: 'Este habitante não negoceia.' };
  }
  const available = npc.merchantStock[itemId] ?? 0;
  if (available < qty) {
    return { ok: false, message: 'O mercador não dispõe dessa quantidade.' };
  }
  const unitPrice = getMerchantBuyPrice(npc, itemId, world.player);
  const totalCost = unitPrice * qty;
  if (world.player.coins < totalCost) {
    return { ok: false, message: `Precisais de ${totalCost} moedas.` };
  }

  world.player.coins -= totalCost;
  npc.merchantCoins = (npc.merchantCoins ?? 0) + totalCost;
  npc.merchantStock[itemId] = available - qty;
  addItemToInventory(world.player.inventory, itemId, qty);
  world.player.tradesCompleted += 1;

  const xp = grantSkillXp(world.player, 'comercio', 3.2);
  addOpinionReason(npc, 'trade_partner', 'Bom freguês no mercado', 2, world.time.totalDays);

  const name = getItemDef(itemId)?.name ?? itemId;
  return {
    ok: true,
    message: `Comprastes ${qty}× ${name} por ${totalCost} moedas.`,
    skillGained: `Comércio +${xp.gained.toFixed(1)}`,
    levelUp: xp.leveledUp ? `Comércio subiu para ${xp.after}!` : undefined,
  };
}

export function sellToMerchant(
  world: WorldState,
  merchantId: string,
  itemId: string,
  qty = 1
): ActionResult {
  const npc = world.npcs.find((n) => n.id === merchantId);
  if (!npc || !npc.isMerchant || !npc.merchantStock) {
    return { ok: false, message: 'Este habitante não negoceia.' };
  }
  if (getItemCount(world.player.inventory, itemId) < qty) {
    return { ok: false, message: 'Não tendes essa quantidade no alforge.' };
  }
  const unitPrice = getMerchantSellPrice(npc, itemId, world.player);
  const totalGain = unitPrice * qty;
  if ((npc.merchantCoins ?? 0) < totalGain) {
    return { ok: false, message: 'O mercador não tem moedas suficientes.' };
  }

  removeItemFromInventory(world.player.inventory, itemId, qty);
  world.player.coins += totalGain;
  npc.merchantCoins = (npc.merchantCoins ?? 0) - totalGain;
  npc.merchantStock[itemId] = (npc.merchantStock[itemId] ?? 0) + qty;
  world.player.tradesCompleted += 1;

  const xp = grantSkillXp(world.player, 'comercio', 3.0);
  addOpinionReason(npc, 'trade_partner', 'Bom freguês no mercado', 2, world.time.totalDays);

  const name = getItemDef(itemId)?.name ?? itemId;
  return {
    ok: true,
    message: `Vendestes ${qty}× ${name} por ${totalGain} moedas.`,
    skillGained: `Comércio +${xp.gained.toFixed(1)}`,
    levelUp: xp.leveledUp ? `Comércio subiu para ${xp.after}!` : undefined,
  };
}

export function buyHorse(world: WorldState, npc: Npc): ActionResult {
  const horse = world.horses.find((h) => !h.ownedByPlayer && h.settlementId === npc.settlementId);
  if (!horse) return { ok: false, message: 'Não há cavalos disponíveis neste estábulo.' };
  if (world.player.coins < horse.price) {
    return { ok: false, message: `Precisais de ${horse.price} moedas para adquirir ${horse.name}.` };
  }
  world.player.coins -= horse.price;
  horse.ownedByPlayer = true;
  world.player.horsesOwned += 1;
  addOpinionReason(npc, 'bought_horse', 'Comprou montada no estábulo', 8, world.time.totalDays);
  pushEvent(world, 'economia', `Adquiristes ${horse.name} em ${npc.settlementId}.`);
  return {
    ok: true,
    message: `Comprastes ${horse.name}! Aproximai-vos do cavalo e clicai para montar.`,
  };
}

export function executeDialogueAction(
  world: WorldState,
  npcId: string,
  option: DialogueOption
): ActionResult {
  const npc = world.npcs.find((n) => n.id === npcId);
  if (!npc) return { ok: false, message: 'Habitante não encontrado.' };

  switch (option.action) {
    case 'close':
      return { ok: true, message: '' };
    case 'open_trade':
      return { ok: true, message: '', openTradeNpcId: npc.id };
    case 'sleep_inn':
      return { ok: true, message: 'Passastes a noite na estalagem.', triggerSleep: true };
    case 'buy_horse':
      return buyHorse(world, npc);
    case 'chat': {
      let text = `${npc.currentActivity}. ${world.time.weather === 'chuva' ? 'Esta chuva abençoa as sementeiras, mas empapa as estradas.' : world.time.weather === 'neve' ? 'A geada já morde os ossos; recolhei boa lenha.' : 'Os céus estão propícios ao labor hoje.'}`;
      if (npc.lastTalkDay < world.time.totalDays) {
        npc.lastTalkDay = world.time.totalDays;
        const distrustMod = world.player.negativeTrait === 'desconfiado' ? -1 : 0;
        addOpinionReason(npc, 'pleasant_chat', 'Boas conversas diárias', SOCIAL_CONFIG.chatOpinionGain + distrustMod, world.time.totalDays);
        addNpcMemory(npc, world.time.totalDays, `Conversou com ${world.player.firstName}.`, 3);
        const xp = grantSkillXp(world.player, 'persuasao', 2.2);
        return { ok: true, message: 'Conversa agradável.', responseText: text, skillGained: `Persuasão +${xp.gained.toFixed(1)}` };
      }
      return { ok: true, message: '', responseText: text };
    }
    case 'rumors': {
      const text = getRumorsText(npc, SEASON_LABELS[world.time.season]);
      const xp = grantSkillXp(world.player, 'intriga', 1.8);
      return { ok: true, message: '', responseText: text, skillGained: `Intriga +${xp.gained.toFixed(1)}` };
    }
    case 'family': {
      return { ok: true, message: '', responseText: getFamilyText(world, npc) };
    }
    case 'compliment': {
      if (npc.lastComplimentDay >= world.time.totalDays) {
        return { ok: false, message: 'Já elogiastes esta pessoa hoje.' };
      }
      npc.lastComplimentDay = world.time.totalDays;
      const gain =
        SOCIAL_CONFIG.complimentBaseGain +
        (world.player.positiveTraits.includes('persuasivo') ? 3 : 0);
      addOpinionReason(npc, 'complimented', 'Elogiou o ofício e a honra', gain, world.time.totalDays);
      addNpcMemory(npc, world.time.totalDays, `Foi elogiado por ${world.player.firstName}.`, gain);
      const xp = grantSkillXp(world.player, 'persuasao', 3.5);
      return {
        ok: true,
        message: `${npc.firstName} sorriu (+${gain} opinião).`,
        responseText: `Palavras gentis como as vossas raramente se ouvem nestes tempos. Agradeço-vos de coração!`,
        skillGained: `Persuasão +${xp.gained.toFixed(1)}`,
      };
    }
    case 'gift_food': {
      if (npc.lastGiftDay >= world.time.totalDays) {
        return { ok: false, message: 'Já oferecestes prenda hoje.' };
      }
      const foodId =
        getItemCount(world.player.inventory, 'peixe') > 0
          ? 'peixe'
          : getItemCount(world.player.inventory, 'pao') > 0
            ? 'pao'
            : getItemCount(world.player.inventory, 'bagas') > 0
              ? 'bagas'
              : null;
      if (!foodId) return { ok: false, message: 'Não tendes comida adequada para oferecer.' };
      removeItemFromInventory(world.player.inventory, foodId, 1);
      npc.lastGiftDay = world.time.totalDays;
      const gain =
        SOCIAL_CONFIG.giftFoodGain + (world.player.positiveTraits.includes('generoso') ? 4 : 0);
      addOpinionReason(npc, 'gift_food', 'Partilhou mantimentos', gain, world.time.totalDays);
      addNpcMemory(npc, world.time.totalDays, `Recebeu ${getItemDef(foodId)?.name} de ${world.player.firstName}.`, gain);
      return {
        ok: true,
        message: `Oferecestes ${getItemDef(foodId)?.name} (+${gain} opinião).`,
        responseText: `Deus vos pague tal generosidade! Farei bom proveito desta dádiva à minha mesa.`,
      };
    }
    case 'gift_coins': {
      if (npc.lastGiftDay >= world.time.totalDays || world.player.coins < SOCIAL_CONFIG.giftCoinsAmount) {
        return { ok: false, message: 'Não é possível oferecer moedas agora.' };
      }
      world.player.coins -= SOCIAL_CONFIG.giftCoinsAmount;
      npc.lastGiftDay = world.time.totalDays;
      const gain =
        SOCIAL_CONFIG.giftCoinsGain + (world.player.positiveTraits.includes('generoso') ? 4 : 0);
      addOpinionReason(npc, 'gift_coins', 'Mostrou munificência com moedas', gain, world.time.totalDays);
      addNpcMemory(npc, world.time.totalDays, `Recebeu moedas de ${world.player.firstName}.`, gain);
      return {
        ok: true,
        message: `Oferecestes ${SOCIAL_CONFIG.giftCoinsAmount} moedas (+${gain} opinião).`,
        responseText: `Vossa munificência não será esquecida na minha casa!`,
      };
    }
    case 'trait_special': {
      const gain = npc.lastTalkDay < world.time.totalDays ? 5 : 2;
      addOpinionReason(npc, 'trait_bond', 'Apreciou a vossa sabedoria e trato', gain, world.time.totalDays);
      const xp = grantSkillXp(world.player, 'persuasao', 3.0);
      return {
        ok: true,
        message: `Impressão favorável (+${gain} opinião).`,
        responseText: `Bem falado! Poucos forasteiros trazem tamanha firmeza e juízo consigo.`,
        skillGained: `Persuasão +${xp.gained.toFixed(1)}`,
      };
    }
    default:
      return { ok: false, message: '' };
  }
}

export function stepWildlife(world: WorldState, dtSeconds: number): void {
  const rng = createRng((world.rngState ^ Math.floor(dtSeconds * 1000)) >>> 0);
  for (const w of world.wildlife) {
    if (!w.alive) continue;
    const distToPlayer = Math.hypot(world.player.x - w.x, world.player.y - w.y);
    if (distToPlayer < 4.5 && !world.player.inBoatId) {
      w.fleeing = true;
    } else if (distToPlayer > 9.5) {
      w.fleeing = false;
    }

    let vx = 0;
    let vy = 0;
    if (w.fleeing) {
      const dx = w.x - world.player.x;
      const dy = w.y - world.player.y;
      const len = Math.hypot(dx, dy) || 1;
      const speed = w.kind === 'coelho' ? 3.2 : 2.6;
      vx = (dx / len) * speed;
      vy = (dy / len) * speed;
    } else {
      w.stateTimer -= dtSeconds;
      if (w.stateTimer <= 0) {
        w.stateTimer = rng.float(2.2, 5.0);
        const dir = rng.pick(['up', 'down', 'left', 'right', 'idle'] as const);
        if (dir !== 'idle') w.facing = dir;
      }
      const wanderSpeed = 0.55;
      const dxHome = w.homeX - w.x;
      const dyHome = w.homeY - w.y;
      if (Math.hypot(dxHome, dyHome) > 7) {
        const len = Math.hypot(dxHome, dyHome);
        vx = (dxHome / len) * wanderSpeed;
        vy = (dyHome / len) * wanderSpeed;
      }
    }

    if (vx !== 0 || vy !== 0) {
      const nx = w.x + vx * dtSeconds;
      const ny = w.y + vy * dtSeconds;
      const tile = getTileAt(world, nx, ny);
      if (tile && tile.walkable && !tile.buildingId) {
        w.x = nx;
        w.y = ny;
        if (Math.abs(vx) > Math.abs(vy)) w.facing = vx > 0 ? 'right' : 'left';
        else w.facing = vy > 0 ? 'down' : 'up';
      }
    }
  }
}
