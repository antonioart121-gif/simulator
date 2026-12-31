import { useRef } from 'react';
import { SEASON_LABELS } from '../../sim/config';
import { AUTOSAVE_SLOT_ID, MANUAL_SLOT_IDS } from '../../sim/save';
import type { SaveSlotMeta } from '../../sim/types';

interface SaveLoadModalProps {
  slots: SaveSlotMeta[];
  canSave: boolean;
  onSaveSlot: (slotId: string) => void;
  onLoadSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onClose: () => void;
}

export function SaveLoadModal({
  slots,
  canSave,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onExportJson,
  onImportJson,
  onClose,
}: SaveLoadModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const orderedIds = [AUTOSAVE_SLOT_ID, ...MANUAL_SLOT_IDS];

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0f0b07]/85">
      <div className="panel-wood w-full max-w-2xl rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#57432b] flex items-center justify-between bg-[#1d1610]">
          <h2 className="font-display text-lg text-[#f3dfb0]">Gravações e Ficheiros</h2>
          <button type="button" onClick={onClose} className="btn-wood px-4 py-1.5 rounded text-xs cursor-pointer">
            Fechar
          </button>
        </div>

        <div className="p-5 space-y-3">
          {orderedIds.map((slotId, idx) => {
            const meta = slots.find((s) => s.slotId === slotId);
            const label = slotId === AUTOSAVE_SLOT_ID ? 'Gravação Automática (ao dormir)' : `Espaço Manual ${idx}`;
            return (
              <div
                key={slotId}
                className="p-3.5 rounded bg-[#1d1610] border border-[#4c3b28] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-display text-sm text-[#f3dfb0]">{label}</div>
                  {meta ? (
                    <div className="text-xs text-[#c7b698] mt-0.5">
                      {meta.playerName} · {meta.locationName} · Ano {meta.year}, {SEASON_LABELS[meta.season]} · Dia{' '}
                      <span className="font-mono-num">{meta.totalDays}</span> ·{' '}
                      <span className="font-mono-num">{meta.coins}m</span>
                    </div>
                  ) : (
                    <div className="text-xs text-[#8a7a62] italic mt-0.5">Espaço vazio</div>
                  )}
                </div>
                <div className="flex gap-2">
                  {canSave && slotId !== AUTOSAVE_SLOT_ID && (
                    <button
                      type="button"
                      onClick={() => onSaveSlot(slotId)}
                      className="btn-brass px-3 py-1.5 rounded text-xs cursor-pointer"
                    >
                      Gravar
                    </button>
                  )}
                  {meta && (
                    <>
                      <button
                        type="button"
                        onClick={() => onLoadSlot(slotId)}
                        className="btn-wood px-3 py-1.5 rounded text-xs cursor-pointer"
                      >
                        Carregar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSlot(slotId)}
                        className="btn-wood px-2.5 py-1.5 rounded text-xs text-[#e38678] cursor-pointer"
                        aria-label={`Apagar ${label}`}
                      >
                        Apagar
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          <div className="pt-3 border-t border-[#4c3b28] flex flex-wrap gap-2 justify-end">
            <input ref={fileRef} type="file" accept="application/json" onChange={handleFile} className="hidden" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-wood px-4 py-2 rounded text-xs cursor-pointer"
            >
              Importar JSON
            </button>
            {canSave && (
              <button
                type="button"
                onClick={onExportJson}
                className="btn-wood px-4 py-2 rounded text-xs cursor-pointer"
              >
                Exportar JSON
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
