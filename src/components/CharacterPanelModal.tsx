import { useState } from 'react';
import { SKILL_DEFS } from '../../sim/data/character';
import { getItemDef } from '../../sim/data/items';
import { getInventoryWeight } from '../../sim/economy';
import { getOpinionTotal, settlementDisplay } from '../../sim/npc';
import { getSkillLevel, getSkillProgress } from '../../sim/skills';
import type { WorldState } from '../../sim/types';

interface CharacterPanelModalProps {
  world: WorldState;
  initialTab?: 'inventario' | 'competencias' | 'habitantes' | 'cronica';
  onEatItem: (itemId: string) => void;
  onClose: () => void;
}

export function CharacterPanelModal({
  world,
  initialTab = 'inventario',
  onEatItem,
  onClose,
}: CharacterPanelModalProps) {
  const [tab, setTab] = useState(initialTab);
  const [settlementFilter, setSettlementFilter] = useState<string>('todas');

  const p = world.player;
  const totalWeight = getInventoryWeight(p.inventory);

  const filteredNpcs = world.npcs
    .filter((n) => n.alive && (settlementFilter === 'todas' || n.settlementId === settlementFilter))
    .sort((a, b) => (a.tier === 'B' ? -1 : 1) - (b.tier === 'B' ? -1 : 1) || getOpinionTotal(b) - getOpinionTotal(a));

  const findNpcName = (id?: string) => {
    if (!id) return null;
    const found = world.npcs.find((n) => n.id === id);
    return found ? `${found.firstName} ${found.lastName}` : null;
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#100c08]/86">
      <div className="panel-wood w-full max-w-4xl rounded-md overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-[#57432b] flex items-center justify-between bg-[#1d1610]">
          <div>
            <h2 className="font-display text-lg text-[#f3dfb0]">
              {p.firstName} {p.lastName}
            </h2>
            <p className="text-xs text-[#bfa988]">
              {p.age} anos · Moedas: <span className="font-mono-num text-[#f0cb73]">{Math.floor(p.coins)}</span> ·
              Peso no alforge: <span className="font-mono-num">{totalWeight}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-wood px-4 py-1.5 rounded text-xs cursor-pointer">
            Fechar [Esc]
          </button>
        </div>

        <div className="flex border-b border-[#4c3b28] px-4 pt-2.5 gap-1 bg-[#241c15]">
          {(
            [
              ['inventario', 'Inventário'],
              ['competencias', 'Competências'],
              ['habitantes', 'Habitantes e Famílias'],
              ['cronica', 'Crónica'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-4 py-2 text-xs font-display rounded-t cursor-pointer border-b-2 ${
                tab === k
                  ? 'bg-[#2e241b] text-[#f3d999] border-[#c9973e]'
                  : 'text-[#b5a184] border-transparent hover:text-[#efe0be]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto medieval-scroll p-5">
          {tab === 'inventario' && (
            <div className="space-y-4">
              {p.inventory.length === 0 ? (
                <p className="text-sm text-[#bfa988] italic">O vosso alforge está vazio.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {p.inventory.map((slot) => {
                    const def = getItemDef(slot.itemId);
                    if (!def) return null;
                    return (
                      <div
                        key={slot.itemId}
                        className="p-3 rounded bg-[#1d1610] border border-[#4c3b28] flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-[#f3ead6]">{def.name}</span>
                            <span className="font-mono-num text-xs text-[#f0cb73]">×{slot.qty}</span>
                          </div>
                          <p className="text-[11px] text-[#b5a184] mt-1">{def.description}</p>
                        </div>
                        {def.edible && (
                          <button
                            type="button"
                            onClick={() => onEatItem(slot.itemId)}
                            className="btn-wood w-full py-1.5 rounded text-xs cursor-pointer"
                          >
                            Consumir (+{def.hungerRestore ?? 0} fome)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {p.kinshipNames.length > 0 && (
                <div className="pt-4 border-t border-[#4c3b28]">
                  <h3 className="font-display text-sm text-[#e6be6c] mb-2">Os Vossos Parentes</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {p.kinshipNames.map((k, idx) => (
                      <div key={idx} className="p-2.5 rounded bg-[#1d1610] border border-[#4c3b28] text-xs">
                        <div className="text-[#f3dfb0] font-medium">{k.fullName}</div>
                        <div className="text-[11px] text-[#b5a184]">{k.relation} · {k.alive ? 'Vivo' : 'Falecido'}</div>
                        <div className="text-[10px] text-[#9c896d] mt-0.5">{k.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'competencias' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SKILL_DEFS.map((sk) => {
                const lvl = getSkillLevel(p, sk.id);
                const prog = getSkillProgress(p, sk.id);
                return (
                  <div key={sk.id} className="p-3 rounded bg-[#1d1610] border border-[#4c3b28]">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-display text-sm text-[#f3dfb0]">{sk.name}</span>
                      <span className="font-mono-num text-sm text-[#e6be6c]">{lvl} / 100</span>
                    </div>
                    <div className="w-full h-2 bg-[#120d09] rounded overflow-hidden border border-[#453523]">
                      <div
                        className="h-full bg-[#c9973e]"
                        style={{ width: `${Math.min(100, lvl + prog)}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-[#b39f7e] mt-1">{sk.desc}</div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'habitantes' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5 pb-2 border-b border-[#4c3b28]">
                {['todas', 'alderhaven', 'oakhurst', 'briarford', 'thornwick', 'highcairn'].map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setSettlementFilter(sid)}
                    className={`px-3 py-1 rounded text-xs cursor-pointer ${
                      settlementFilter === sid ? 'bg-[#9c722e] text-white' : 'btn-wood'
                    }`}
                  >
                    {sid === 'todas' ? 'Todas' : settlementDisplay(sid)}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredNpcs.map((n) => {
                  const op = getOpinionTotal(n);
                  const spouse = findNpcName(n.kinship.spouseId);
                  const courting = findNpcName(n.courtingNpcId);
                  return (
                    <div key={n.id} className="p-3 rounded bg-[#1d1610] border border-[#4c3b28] text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-display text-sm text-[#f3dfb0]">
                          {n.firstName} {n.lastName}
                          {n.tier === 'B' && (
                            <span className="ml-2 text-[10px] font-body text-[#e6be6c]">(Notável)</span>
                          )}
                        </span>
                        <span className={`font-mono-num ${op >= 20 ? 'text-[#8ad47f]' : op < 0 ? 'text-[#e38678]' : 'text-[#e6be6c]'}`}>
                          {op >= 0 ? `+${op}` : op}
                        </span>
                      </div>
                      <div className="text-[#c7b698]">
                        {n.profession} · {settlementDisplay(n.settlementId)} · {n.age} anos
                      </div>
                      <div className="text-[11px] text-[#9f8d72]">{n.currentActivity}</div>
                      {(spouse || courting) && (
                        <div className="text-[11px] text-[#e8b4bc]">
                          {spouse ? `Casado com ${spouse}` : `Corteja ${courting}`}
                        </div>
                      )}
                      {n.tier === 'B' && n.ambition && (
                        <div className="text-[10px] text-[#b3c79e] italic">Ambição: {n.ambition}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'cronica' && (
            <div className="space-y-2">
              {world.events.length === 0 ? (
                <p className="text-xs text-[#bfa988] italic">Ainda não há registos na crónica.</p>
              ) : (
                world.events.map((ev) => (
                  <div key={ev.id} className="p-2.5 rounded bg-[#1d1610] border border-[#4c3b28] text-xs flex gap-3">
                    <span className="font-mono-num text-[#b89f78] shrink-0">Dia {ev.day}</span>
                    <span className="text-[#eadec4]">{ev.text}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
