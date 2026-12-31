import { getItemDef } from '../../sim/data/items';
import { getItemCount, getMerchantBuyPrice, getMerchantSellPrice } from '../../sim/economy';
import type { Npc, Player } from '../../sim/types';

interface TradeModalProps {
  merchant: Npc;
  player: Player;
  onBuy: (itemId: string) => void;
  onSell: (itemId: string) => void;
  onClose: () => void;
}

export function TradeModal({ merchant, player, onBuy, onSell, onClose }: TradeModalProps) {
  const stockEntries = Object.entries(merchant.merchantStock ?? {}).filter(([, qty]) => qty > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0f0b07]/82">
      <div className="panel-wood w-full max-w-4xl rounded-md overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-[#57432b] flex items-center justify-between bg-[#1d1610]">
          <div>
            <h2 className="font-display text-lg text-[#f3dfb0]">
              Comércio com {merchant.firstName} {merchant.lastName}
            </h2>
            <p className="text-xs text-[#bfa988]">
              As tuas moedas: <span className="font-mono-num text-[#f0cb73]">{Math.floor(player.coins)}</span>
              {' · '}
              Bolsa do mercador: <span className="font-mono-num text-[#e6d5b3]">{Math.floor(merchant.merchantCoins ?? 0)}</span>
              {' · '}
              Os preços variam conforme a procura e o stock.
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-wood px-4 py-1.5 rounded text-xs cursor-pointer">
            Fechar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto medieval-scroll p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Comprar */}
          <div>
            <h3 className="font-display text-sm text-[#e6be6c] mb-3">Mercadorias à Venda (Comprar)</h3>
            <div className="space-y-2">
              {stockEntries.map(([itemId, qty]) => {
                const def = getItemDef(itemId);
                if (!def) return null;
                const price = getMerchantBuyPrice(merchant, itemId, player);
                const canAfford = player.coins >= price;
                return (
                  <div
                    key={itemId}
                    className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#1d1610] border border-[#4c3b28]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#f3ead6] truncate">{def.name}</div>
                      <div className="text-[10px] text-[#b39f7e]">
                        Stock: <span className="font-mono-num">{qty}</span> · Base: <span className="font-mono-num">{def.basePrice}m</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuy(itemId)}
                      className="btn-brass px-3 py-1.5 rounded text-xs font-mono-num cursor-pointer shrink-0"
                    >
                      Comprar · {price}m
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Vender */}
          <div>
            <h3 className="font-display text-sm text-[#9ed194] mb-3">O Vosso Alforge (Vender)</h3>
            <div className="space-y-2">
              {player.inventory.length === 0 ? (
                <p className="text-xs text-[#a89474] italic">O vosso alforge está vazio.</p>
              ) : (
                player.inventory.map((slot) => {
                  const def = getItemDef(slot.itemId);
                  if (!def) return null;
                  const price = getMerchantSellPrice(merchant, slot.itemId, player);
                  const canMerchantPay = (merchant.merchantCoins ?? 0) >= price;
                  const owned = getItemCount(player.inventory, slot.itemId);
                  return (
                    <div
                      key={slot.itemId}
                      className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#1d1610] border border-[#4c3b28]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#f3ead6] truncate">{def.name}</div>
                        <div className="text-[10px] text-[#b39f7e]">
                          Tendes: <span className="font-mono-num">{owned}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canMerchantPay}
                        onClick={() => onSell(slot.itemId)}
                        className="btn-wood px-3 py-1.5 rounded text-xs font-mono-num cursor-pointer shrink-0"
                      >
                        Vender · +{price}m
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
