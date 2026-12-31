interface TitleScreenProps {
  hasSave: boolean;
  continueLabel: string | null;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
}

export function TitleScreen({
  hasSave,
  continueLabel,
  onNewGame,
  onContinue,
  onOpenLoad,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Scrim suave apenas no lado esquerdo para garantir contraste sobre o mundo animado */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(16,12,8,0.84) 0%, rgba(16,12,8,0.62) 38%, rgba(16,12,8,0.12) 72%, rgba(16,12,8,0.22) 100%)',
        }}
      />

      <div className="relative flex-1 flex items-center px-10 md:px-20">
        <div className="max-w-lg pointer-events-auto">
          {/* Emblema heráldico SVG original */}
          <svg
            viewBox="0 0 470 112"
            className="w-full max-w-[460px] mb-5 drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
            aria-label="Simulador de Dinastia Medieval"
          >
            {/* Escudo heráldico */}
            <g transform="translate(8, 12)">
              <path
                d="M36 4 L66 16 L62 56 Q56 76 36 88 Q16 76 10 56 L6 16 Z"
                fill="#2c2015"
                stroke="#d4a44a"
                strokeWidth="3"
              />
              <path
                d="M36 10 L60 20 L57 54 Q52 70 36 81 Q20 70 15 54 L12 20 Z"
                fill="#2f5878"
              />
              <path d="M36 10 L60 20 L57 54 Q52 70 36 81 Z" fill="#3f6a3c" />
              {/* Espada e coroa estilizada */}
              <rect x="34" y="22" width="4" height="44" fill="#f2d58a" />
              <rect x="24" y="34" width="24" height="4" fill="#f2d58a" />
              <circle cx="36" cy="20" r="4" fill="#f2d58a" />
            </g>
            {/* Tipografia */}
            <text
              x="92"
              y="46"
              fill="#f5e6c4"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="26"
              fontWeight="700"
              letterSpacing="1.5"
            >
              SIMULADOR DE
            </text>
            <text
              x="92"
              y="80"
              fill="#e6be6c"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="29"
              fontWeight="700"
              letterSpacing="1"
            >
              DINASTIA MEDIEVAL
            </text>
            <line x1="92" y1="92" x2="452" y2="92" stroke="#c9973e" strokeWidth="1.5" strokeOpacity="0.65" />
          </svg>

          <p className="text-[#e3d5b8] text-base leading-relaxed mb-8 max-w-md drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]">
            Floresta Setentrional de Nthoune. Chegai como desconhecido a Alderhaven,
            convivei com os habitantes, pescai no lago, caçai nos pinhais e forjai o vosso nome.
          </p>

          <div className="flex flex-col gap-3 w-64">
            <button
              type="button"
              data-start="true"
              onClick={onNewGame}
              className="btn-brass py-3 px-6 rounded font-display text-base tracking-wide cursor-pointer text-left flex items-center justify-between"
            >
              <span>Novo Jogo</span>
              <span aria-hidden="true" className="text-lg">›</span>
            </button>

            <button
              type="button"
              disabled={!hasSave}
              onClick={onContinue}
              className="btn-wood py-3 px-6 rounded font-display text-sm tracking-wide cursor-pointer text-left flex flex-col disabled:opacity-65"
            >
              <span>Continuar</span>
              {continueLabel && (
                <span className="text-[11px] font-body text-[#c9b796] mt-0.5 truncate">
                  {continueLabel}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenLoad}
              className="btn-wood py-2.5 px-6 rounded font-display text-sm tracking-wide cursor-pointer text-left"
            >
              Carregar
            </button>
          </div>
        </div>
      </div>

      {/* Única linha discreta de controlos */}
      <div className="relative px-10 md:px-20 pb-6 text-xs text-[#d6c8ad]/90 tracking-wide font-mono-num drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
        WASD Mover · Shift Correr · Clique / E Interagir · M Mapa · I Inventário · Esc Pausa
      </div>
    </div>
  );
}
