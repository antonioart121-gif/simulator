import { ECONOMY_CONFIG } from './config';
import { getItemDef } from './data/items';
import type { InventorySlot, Npc, Player } from './types';

/**
 * Fórmula dinâmica de preço da especificação:
 * preço = preço base × raiz(stock desejado / stock atual), limitado entre 0,5× e 3×.
 */
export function computeDynamicPrice(
  basePrice: number,
  currentStock: number,
  desiredStock = ECONOMY_CONFIG.defaultDesiredStock
): number {
  const safeStock = Math.max(1, currentStock);
  const ratio = Math.sqrt(desiredStock / safeStock);
  const clamped = Math.max(
    ECONOMY_CONFIG.priceMinMultiplier,
    Math.min(ECONOMY_CONFIG.priceMaxMultiplier, ratio)
  );
  return Math.max(1, Math.round(basePrice * clamped));
}

export function getMerchantBuyPrice(
  merchant: Npc,
  itemId: string,
  player: Player
): number {
  const def = getItemDef(itemId);
  if (!def) return 0;
  const stock = merchant.merchantStock?.[itemId] ?? 0;
  let price = computeDynamicPrice(def.basePrice, stock) * ECONOMY_CONFIG.buyMarkup;

  // Desconto por Carisma, Comércio e traços
  const discount =
    (player.attributes.carisma - 3) * 0.02 +
    (player.skills.comercio / 100) * 0.14 +
    (player.positiveTraits.includes('persuasivo') ? 0.04 : 0) +
    (player.negativeTrait === 'desconfiado' ? 0.03 : 0);

  price *= Math.max(0.7, 1 - discount);
  return Math.max(1, Math.round(price));
}

export function getMerchantSellPrice(
  merchant: Npc,
  itemId: string,
  player: Player
): number {
  const def = getItemDef(itemId);
  if (!def) return 0;
  const stock = merchant.merchantStock?.[itemId] ?? 0;
  let price = computeDynamicPrice(def.basePrice, stock + 1) * ECONOMY_CONFIG.sellMarkdown;

  const bonus =
    (player.attributes.carisma - 3) * 0.018 +
    (player.skills.comercio / 100) * 0.15 +
    (player.negativeTrait === 'ganancioso' ? 0.05 : 0);

  price *= Math.min(1.35, 1 + bonus);
  return Math.max(1, Math.round(price));
}

export function addItemToInventory(
  inventory: InventorySlot[],
  itemId: string,
  qty: number
): void {
  if (qty <= 0) return;
  const existing = inventory.find((s) => s.itemId === itemId);
  if (existing) {
    existing.qty += qty;
  } else {
    inventory.push({ itemId, qty });
  }
}

export function removeItemFromInventory(
  inventory: InventorySlot[],
  itemId: string,
  qty: number
): boolean {
  if (qty <= 0) return true;
  const idx = inventory.findIndex((s) => s.itemId === itemId);
  if (idx === -1 || inventory[idx].qty < qty) return false;
  inventory[idx].qty -= qty;
  if (inventory[idx].qty <= 0) {
    inventory.splice(idx, 1);
  }
  return true;
}

export function getItemCount(inventory: InventorySlot[], itemId: string): number {
  const slot = inventory.find((s) => s.itemId === itemId);
  return slot ? slot.qty : 0;
}

export function getInventoryWeight(inventory: InventorySlot[]): number {
  let total = 0;
  for (const slot of inventory) {
    const def = getItemDef(slot.itemId);
    if (def) total += def.weight * slot.qty;
  }
  return Number(total.toFixed(1));
}
