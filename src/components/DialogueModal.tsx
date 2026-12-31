import { useEffect, useRef } from 'react';
import { getOpinionTotal, settlementDisplay } from '../../sim/npc';
import type { DialogueOption, DialogueSession, Npc } from '../../sim/types';
import { drawCharacterSprite } from '../game/assets/proceduralTextures';

interface DialogueModalProps {
  npc: Npc;
  session: DialogueSession;
  overrideText: string | null;
  onChoose: (option: DialogueOption) => void;
  onClose: () => void;
}

const CLASS_LABEL: Record<Npc['socialClass'], string> = {
  campones: 'Camponês',
  artesao: 'Artesão',
  mercador: 'Mercador',
  clero: 'Clero',
  soldado: 'Soldado',
  nobre: 'Nobre',
};

export function DialogueModal({
  npc,
  session,
  overrideText,
  onChoose,
  onClose,
}: DialogueModalProps) {
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const opinion = getOpinionTotal(npc);

  useEffect(() => {
    const c = portraitRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#2d231a';
    ctx.fillRect(0, 0, c.width, c.height);
    drawCharacterSprite(ctx, npc.appearance, 'down', 0, 3.2, 6, 8);
  }, [npc]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0f0b07]/75">
      <div className="panel-wood w-full max-w-2xl rounded-md overflow-hidden">
        <div className="p-5 flex gap-4 border-b border-[#4f3d28] bg-[#1e1711]">
          <canvas
            ref={portraitRef}
            width={114}
            height={114}
            className="rounded border border-[#8a6c40] shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg text-[#f3dfb0]">
                  {npc.firstName} {npc.lastName}
                </h2>
                <div className="text-xs text-[#c7b393]">
                  {npc.profession} · {CLASS_LABEL[npc.socialClass]} · {settlementDisplay(npc.settlementId)} · {npc.age} anos
                </div>
              </div>
              <button type="button" onClick={onClose} className="btn-wood px-2.5 py-1 rounded text-xs cursor-pointer">
                ×
              </button>
            </div>

            {/* Opinião visível com motivos explícitos */}
            <div className="mt-3 p-2.5 rounded bg-[#16110c] border border-[#453523]">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-[#bfa988]">Opinião sobre vós</span>
                <span
                  className={`font-mono-num font-semibold ${
                    opinion >= 20 ? 'text-[#8ad47f]' : opinion < 0 ? 'text-[#e38678]' : 'text-[#e6be6c]'
                  }`}
                >
                  {opinion >= 0 ? `+${opinion}` : opinion} / 100
                </span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#cab796]">
                {npc.opinionReasons.map((r) => (
                  <span key={r.id}>
                    {r.label}{' '}
                    <span className={`font-mono-num ${r.value >= 0 ? 'text-[#8ad47f]' : 'text-[#e38678]'}`}>
                      {r.value >= 0 ? `+${r.value}` : r.value}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="panel-parchment rounded p-4 text-sm leading-relaxed">
            <div className="font-display text-xs text-[#6e5028] mb-1">{session.greeting}</div>
            <p>{overrideText ?? session.body}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {session.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!opt.enabled}
                onClick={() => onChoose(opt)}
                className="btn-wood text-left px-3.5 py-2.5 rounded text-xs cursor-pointer flex flex-col justify-center"
              >
                <span className={opt.traitTag ? 'text-[#f2d07e]' : 'text-[#f3ead6]'}>
                  {opt.label}
                </span>
                {opt.hint && (
                  <span className="text-[10px] text-[#b39c7a] mt-0.5">{opt.hint}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
