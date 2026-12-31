import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceGameMinutes,
  advanceToNextDay,
  buyFromMerchant,
  createNewGame,
  eatInventoryItem,
  executeDialogueAction,
  fishAtWater,
  gatherResourceNode,
  getTileAt,
  huntWildlife,
  sellToMerchant,
} from './engine';
import { computeDynamicPrice, getItemCount } from './economy';
import { buildDialogueSession } from './dialogue';
import { areCloseRelatives, getOpinionTotal } from './npc';
import { exportWorldToJson, importWorldFromJson, migrateWorldState } from './save';
import type { CharacterCreationInput } from './types';

function makeSampleInput(): CharacterCreationInput {
  return {
    firstName: 'Alden',
    lastName: 'Thornwell',
    age: 24,
    origin: 'cacador',
    appearance: {
      sex: 'masculino',
      faceStyle: 0,
      skinTone: '#e6bc98',
      hairStyle: 1,
      hairColor: '#4d311f',
      eyeColor: '#35537a',
      beardStyle: 1,
      build: 'media',
      height: 'media',
      outfitStyle: 0,
      outfitColor: '#4f6d4a',
    },
    attributes: {
      forca: 6,
      agilidade: 5,
      resistencia: 5,
      intelecto: 5,
      carisma: 5,
      percecao: 5,
      sobrevivencia: 5,
      comando: 4,
    },
    positiveTraits: ['generoso', 'inteligente'],
    negativeTrait: 'impulsivo',
    withRelatives: true,
  };
}

test('world generation is deterministic and spawns player on open walkable plaza', () => {
  const w1 = createNewGame(makeSampleInput(), 12345);
  const w2 = createNewGame(makeSampleInput(), 12345);

  assert.equal(w1.width, 200);
  assert.equal(w1.height, 200);
  assert.equal(w1.settlements.length, 5); // 1 vila portuária + 4 aldeias
  assert.equal(w1.houses.length, 6);
  assert.equal(Object.keys(w1.chunks).length, 64); // 8x8 chunks de 25x25
  assert.equal(w1.buildings.length, w2.buildings.length);

  const spawnTile = getTileAt(w1, w1.player.x, w1.player.y);
  assert.ok(spawnTile);
  assert.equal(spawnTile.walkable, true);
  assert.equal(spawnTile.terrain, 'cobble_plaza');
  assert.ok(w1.boats.some((b) => b.waterBody === 'lago'));
  assert.ok(w1.boats.some((b) => b.waterBody === 'baia'));
  assert.ok(w1.horses.length >= 2);
});

test('dynamic price formula clamps strictly between 0.5x and 3x basePrice', () => {
  assert.equal(computeDynamicPrice(10, 1000, 14), 5); // 0.5x min
  assert.equal(computeDynamicPrice(10, 1, 14), 30);   // 3.0x max
  assert.equal(computeDynamicPrice(10, 14, 14), 10);  // 1.0x equilibrium
});

test('gathering wood and stone updates inventory, energy, and skills', () => {
  const w = createNewGame(makeSampleInput(), 42);
  const woodNode = w.resourceNodes.find((n) => n.kind === 'wood' && n.remaining > 0)!;
  const stoneNode = w.resourceNodes.find((n) => n.kind === 'stone' && n.remaining > 0)!;
  const initialWood = getItemCount(w.player.inventory, 'madeira');
  const initialStone = getItemCount(w.player.inventory, 'pedra');
  const initialSkill = w.player.skills.oficios;

  const r1 = gatherResourceNode(w, woodNode);
  assert.equal(r1.ok, true);
  assert.ok(getItemCount(w.player.inventory, 'madeira') > initialWood);

  const r2 = gatherResourceNode(w, stoneNode);
  assert.equal(r2.ok, true);
  assert.ok(getItemCount(w.player.inventory, 'pedra') > initialStone);
  assert.ok(w.player.skills.oficios > initialSkill);
  assert.ok(w.player.energy < w.player.maxEnergy);
});

test('merchant buy/sell, fishing, hunting, and eating work end-to-end', () => {
  const w = createNewGame(makeSampleInput(), 77);
  const merchant = w.npcs.find((n) => n.isMerchant && n.id === 'npc_rowan')!;
  const startCoins = w.player.coins;

  const buyRes = buyFromMerchant(w, merchant.id, 'pao', 1);
  assert.equal(buyRes.ok, true);
  assert.ok(w.player.coins < startCoins);

  const sellRes = sellToMerchant(w, merchant.id, 'pao', 1);
  assert.equal(sellRes.ok, true);
  assert.ok(w.player.skills.comercio > 2);

  // Pesca de barco no lago
  const fishSkillBefore = w.player.skills.pesca;
  const fishRes = fishAtWater(w, true);
  assert.equal(fishRes.ok, true);
  assert.ok(w.player.skills.pesca > fishSkillBefore);

  // Caça até abater
  const deer = w.wildlife.find((a) => a.kind === 'coelho')!;
  const meatBefore = getItemCount(w.player.inventory, 'carne');
  const huntRes = huntWildlife(w, deer);
  assert.equal(huntRes.ok, true);
  assert.equal(deer.alive, false);
  assert.ok(getItemCount(w.player.inventory, 'carne') > meatBefore);

  // Comer restaura fome e energia
  w.player.hunger = 40;
  w.player.energy = 30;
  const eatRes = eatInventoryItem(w, 'carne');
  assert.equal(eatRes.ok, true);
  assert.ok(w.player.hunger > 40);
  assert.ok(w.player.energy > 30);
});

test('dialogue opinions expose reasons and never allow close-relative marriage', () => {
  const w = createNewGame(makeSampleInput(), 99);
  const rowan = w.npcs.find((n) => n.id === 'npc_rowan')!;
  const opBefore = getOpinionTotal(rowan);
  const session = buildDialogueSession(w, rowan);
  const compliment = session.options.find((o) => o.action === 'compliment')!;
  const res = executeDialogueAction(w, rowan.id, compliment);
  assert.equal(res.ok, true);
  assert.ok(getOpinionTotal(rowan) > opBefore);
  assert.ok(rowan.opinionReasons.some((r) => r.label.includes('Elogiou')));

  // Parentes próximos não casam entre si
  const alys = w.npcs.find((n) => n.id === 'npc_alys')!;
  assert.equal(areCloseRelatives(rowan, alys), true);

  // Simular 30 dias para testar transições de estação e namoro/casamento
  for (let d = 0; d < 30; d++) {
    advanceGameMinutes(w, 120);
    advanceToNextDay(w);
  }
  assert.equal(w.time.season, 'inverno');
  for (const n of w.npcs) {
    if (n.kinship.spouseId) {
      const spouse = w.npcs.find((s) => s.id === n.kinship.spouseId)!;
      assert.equal(areCloseRelatives(n, spouse), false);
    }
  }
});

test('save export/import JSON round-trips state and migrates legacy v0 saves', () => {
  const w = createNewGame(makeSampleInput(), 555);
  w.player.coins = 199;
  const json = exportWorldToJson(w);
  const restored = importWorldFromJson(json);

  assert.equal(restored.player.coins, 199);
  assert.equal(restored.player.firstName, 'Alden');
  assert.equal(restored.settlements.length, 5);

  // Teste de migração v0 -> v1
  const legacy = JSON.parse(json).state;
  delete legacy.schemaVersion;
  delete legacy.horses;
  delete legacy.boats;
  delete legacy.wildlife;
  const migrated = migrateWorldState(legacy);
  assert.equal(migrated.schemaVersion, 1);
  assert.ok(Array.isArray(migrated.horses));
  assert.ok(Array.isArray(migrated.boats));
});
