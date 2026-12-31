import { useEffect, useRef, useState } from 'react';
import type { WorldState } from '../../sim/types';
import { renderTerrainMapToCanvas } from './Minimap';

interface WorldMapModalProps {
  world: WorldState;
  onClose: () => void;
}

export function WorldMapModal({ world, onClose }: WorldMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [view, setView] = useState<'regiao' | 'continente'>('regiao');

  useEffect(() => {
    if (view !== 'regiao' || !canvasRef.current) return;
    renderTerrainMapToCanvas(canvasRef.current, world, world.player.x, world.player.y, true);
  }, [world, view]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#100c08]/88">
      <div className="panel-wood w-full max-w-5xl rounded-md overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-3.5 border-b border-[#57432b] flex items-center justify-between bg-[#1d1610]">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-lg text-[#f3dfb0]">Mapa de Nthoune</h2>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setView('regiao')}
                className={`px-3 py-1 rounded text-xs cursor-pointer ${
                  view === 'regiao' ? 'bg-[#9c722e] text-white' : 'btn-wood'
                }`}
              >
                Floresta Setentrional (200×200)
              </button>
              <button
                type="button"
                onClick={() => setView('continente')}
                className={`px-3 py-1 rounded text-xs cursor-pointer ${
                  view === 'continente' ? 'bg-[#9c722e] text-white' : 'btn-wood'
                }`}
              >
                Continente de Nthoune
              </button>
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn-wood px-3.5 py-1.5 rounded text-xs cursor-pointer">
            Fechar [Esc]
          </button>
        </div>

        <div className="flex-1 min-h-0 p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-hidden">
          <div className="lg:col-span-7 flex items-center justify-center bg-[#18120d] border border-[#4c3b28] rounded p-3 overflow-hidden">
            {view === 'regiao' ? (
              <canvas
                ref={canvasRef}
                width={520}
                height={520}
                className="w-full max-w-[500px] max-h-full h-auto rounded border border-[#6b5334] object-contain"
              />
            ) : (
              <img
                src="/assets/aistudio/file_000000009228820e854be51b0b976109_27eda532.png"
                alt="Mapa do continente de Nthoune"
                referrerPolicy="no-referrer"
                className="max-h-[520px] w-auto rounded border border-[#6b5334] object-contain"
              />
            )}
          </div>

          <div className="lg:col-span-5 space-y-4 text-xs overflow-y-auto medieval-scroll pr-1">
            <div>
              <h3 className="font-display text-sm text-[#e6be6c] mb-2">Povoações da Região</h3>
              <div className="space-y-2">
                {world.settlements.map((s) => (
                  <div key={s.id} className="p-2.5 rounded bg-[#1d1610] border border-[#4c3b28]">
                    <div className="flex justify-between font-display text-[#f3dfb0]">
                      <span>{s.name}</span>
                      <span className="font-mono-num text-[11px] text-[#bfa988]">
                        {s.centerX}, {s.centerY}
                      </span>
                    </div>
                    <div className="text-[#c7b698] mt-0.5">{s.subtitle}</div>
                    <div className="text-[11px] text-[#9eb893] mt-0.5">{s.pros}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm text-[#9ed194] mb-2">Terras sem Dono Conhecidas</h3>
              <div className="space-y-2">
                {world.unclaimedLands.map((u) => (
                  <div key={u.id} className="p-2.5 rounded bg-[#1d1610] border border-[#40523c]">
                    <div className="flex justify-between text-[#dcf0d8] font-medium">
                      <span>{u.name}</span>
                      <span className="font-mono-num text-[11px] text-[#a3bd9f]">
                        {u.tileX}, {u.tileY}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#b4c7b0] mt-0.5">
                      Prós: {u.pros.join(', ')}
                    </div>
                    <div className="text-[11px] text-[#cf9c93]">
                      Contras: {u.cons.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm text-[#d4a44a] mb-2">Casas Nobres</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {world.houses.map((h) => (
                  <div key={h.id} className="p-2 rounded bg-[#1d1610] border border-[#4c3b28]">
                    <div className="font-display text-[11px] text-[#f3dfb0]">{h.name}</div>
                    <div className="text-[10px] italic text-[#b5a184]">"{h.motto}"</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
