import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  BedDouble,
  BookOpen,
  Coins,
  Pause,
  Save,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MONTH_NAMES, SEASON_LABELS } from '../sim/config';
import { buildDialogueSession } from '../sim/dialogue';
import {
  advanceToNextDay,
  buyFromMerchant,
  createNewGame,
  eatInventoryItem,
  executeDialogueAction,
  formatClock,
  getNearestSettlementName,
  sellToMerchant,
} from '../sim/engine';
import {
  AUTOSAVE_SLOT_ID,
  deleteSaveSlot,
  exportWorldToJson,
  importWorldFromJson,
  listSaveSlots,
  loadWorldFromSlot,
  saveWorldToSlot,
} from '../sim/save';
import type {
  CharacterCreationInput,
  DialogueOption,
  SaveSlotMeta,
  WorldState,
} from '../sim/types';
import { CharacterCreator } from './components/CharacterCreator';
import { CharacterPanelModal } from './components/CharacterPanelModal';
import { DialogueModal } from './components/DialogueModal';
import { Minimap } from './components/Minimap';
import { SaveLoadModal } from './components/SaveLoadModal';
import { TitleScreen } from './components/TitleScreen';
import { TradeModal } from './components/TradeModal';
import { WorldMapModal } from './components/WorldMapModal';
import { soundEngine } from './game/audio';
import { PhaserHost } from './game/PhaserHost';
import type { HudSnapshot } from './game/WorldScene';

type ScreenState = 'title' | 'creator' | 'playing';
type ActiveModal =
  | null
  | 'map'
  | 'inventory'
  | 'people'
  | 'save'
  | 'pause'
  | 'sleep_confirm';

function makeDefaultCharacter(): CharacterCreationInput {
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
      forca: 5,
      agilidade: 5,
      resistencia: 5,
      intelecto: 5,
      carisma: 5,
      percecao: 5,
      sobrevivencia: 5,
      comando: 5,
    },
    positiveTraits: ['corajoso', 'prudente'],
    negativeTrait: 'desconfiado',
    withRelatives: true,
  };
}

const WEATHER_LABELS: Record<WorldState['time']['weather'], string> = {
  limpo: 'Céu limpo',
  nublado: 'Nublado',
  chuva: 'Chuva',
  neve: 'Neve',
  nevoeiro: 'Nevoeiro',
};

export default function App() {
  const initialWorld = useMemo(() => createNewGame(makeDefaultCharacter()), []);
  const worldRef = useRef<WorldState>(initialWorld);
  const [worldVersion, setWorldVersion] = useState(0);

  const [screen, setScreen] = useState<ScreenState>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return 'playing';
    }
    return 'title';
  });
  const [modal, setModal] = useState<ActiveModal>(null);
  const [dialogueNpcId, setDialogueNpcId] = useState<string | null>(null);
  const [dialogueOverride, setDialogueOverride] = useState<string | null>(null);
  const [tradeNpcId, setTradeNpcId] = useState<string | null>(null);
  const [sleepPaidInn, setSleepPaidInn] = useState(false);
  const [daySummary, setDaySummary] = useState<string[] | null>(null);

  const [saveSlots, setSaveSlots] = useState<SaveSlotMeta[]>([]);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<{ text: string; sub?: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    totalDays: initialWorld.time.totalDays,
    year: initialWorld.time.year,
    season: initialWorld.time.season,
    monthIndex: initialWorld.time.monthIndex,
    dayOfMonth: initialWorld.time.dayOfMonth,
    hour: initialWorld.time.hour,
    minute: initialWorld.time.minute,
    weather: initialWorld.time.weather,
    energy: Math.round(initialWorld.player.energy),
    maxEnergy: Math.round(initialWorld.player.maxEnergy),
    health: Math.round(initialWorld.player.health),
    maxHealth: Math.round(initialWorld.player.maxHealth),
    hunger: Math.round(initialWorld.player.hunger),
    coins: Math.floor(initialWorld.player.coins),
    x: Math.round(initialWorld.player.x),
    y: Math.round(initialWorld.player.y),
    ridingHorse: false,
    inBoat: false,
    contextHint: null,
  }));

  const refreshSlots = useCallback(async () => {
    const slots = await listSaveSlots();
    slots.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
    setSaveSlots(slots);
  }, []);

  useEffect(() => {
    refreshSlots();
  }, [refreshSlots]);

  const showToast = useCallback((text: string, sub?: string) => {
    if (!text) return;
    setToast({ text, sub });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const isWorldPaused =
    screen !== 'playing' ||
    modal !== null ||
    dialogueNpcId !== null ||
    tradeNpcId !== null ||
    daySummary !== null;

  useEffect(() => {
    document.body.dataset.state =
      screen === 'title' ? 'title' : isWorldPaused ? 'paused' : 'playing';
  }, [screen, isWorldPaused]);

  // Atalhos globais de teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        setScreen('creator');
        return;
      }

      if (screen !== 'playing') return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (tradeNpcId) {
          setTradeNpcId(null);
        } else if (dialogueNpcId) {
          setDialogueNpcId(null);
          setDialogueOverride(null);
        } else if (daySummary) {
          setDaySummary(null);
        } else if (modal) {
          setModal(null);
        } else {
          setModal('pause');
        }
        return;
      }

      if (dialogueNpcId || tradeNpcId || daySummary) return;

      if (e.code === 'KeyM') {
        setModal((m) => (m === 'map' ? null : 'map'));
      } else if (e.code === 'KeyI') {
        setModal((m) => (m === 'inventory' ? null : 'inventory'));
      } else if (e.code === 'KeyH') {
        setModal((m) => (m === 'people' ? null : 'people'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, modal, dialogueNpcId, tradeNpcId, daySummary]);

  const latestSave = saveSlots[0] ?? null;

  const handleConfirmCreator = (input: CharacterCreationInput) => {
    const w = createNewGame(input);
    worldRef.current = w;
    setWorldVersion((v) => v + 1);
    setModal(null);
    setDialogueNpcId(null);
    setTradeNpcId(null);
    setScreen('playing');
    soundEngine.playChime();
    showToast(`Bem-vindo a Alderhaven, ${input.firstName}.`, 'Explorai com WASD e falai com os habitantes.');
  };

  const handleContinue = async () => {
    if (!latestSave) return;
    const loaded = await loadWorldFromSlot(latestSave.slotId);
    if (!loaded) {
      showToast('Não foi possível carregar a gravação.');
      return;
    }
    worldRef.current = loaded;
    setWorldVersion((v) => v + 1);
    setModal(null);
    setScreen('playing');
    soundEngine.playChime();
    showToast(`Regressastes a ${getNearestSettlementName(loaded)}.`);
  };

  const handleSaveSlot = async (slotId: string) => {
    try {
      await saveWorldToSlot(slotId, worldRef.current);
      await refreshSlots();
      soundEngine.playChime();
      showToast('Jogo gravado com sucesso.');
    } catch {
      showToast('Falha ao gravar em IndexedDB.');
    }
  };

  const handleLoadSlot = async (slotId: string) => {
    try {
      const loaded = await loadWorldFromSlot(slotId);
      if (!loaded) return;
      worldRef.current = loaded;
      setWorldVersion((v) => v + 1);
      setModal(null);
      setDialogueNpcId(null);
      setTradeNpcId(null);
      setScreen('playing');
      soundEngine.playChime();
      showToast('Gravação carregada.');
    } catch {
      showToast('A gravação não pôde ser lida.');
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    await deleteSaveSlot(slotId);
    await refreshSlots();
    showToast('Espaço de gravação apagado.');
  };

  const handleExportJson = () => {
    const json = exportWorldToJson(worldRef.current);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dinastia-${worldRef.current.player.lastName.toLowerCase()}-dia${worldRef.current.time.totalDays}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Gravação exportada em JSON.');
  };

  const handleImportJson = (text: string) => {
    try {
      const state = importWorldFromJson(text);
      worldRef.current = state;
      setWorldVersion((v) => v + 1);
      setModal(null);
      setScreen('playing');
      showToast('Gravação importada com sucesso.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ficheiro JSON inválido.');
    }
  };

  const handlePerformSleep = async (paidInn: boolean) => {
    const notes = advanceToNextDay(worldRef.current, paidInn);
    setModal(null);
    setDialogueNpcId(null);
    setTradeNpcId(null);
    try {
      await saveWorldToSlot(AUTOSAVE_SLOT_ID, worldRef.current);
      await refreshSlots();
    } catch {
      // ignora erro se storage estiver restrito
    }
    setWorldVersion((v) => v + 1);
    soundEngine.playChime();
    setDaySummary(
      notes.length > 0
        ? notes
        : ['Dormistes em paz até à alvorada. Gravação automática concluída.']
    );
  };

  const handleDialogueOption = (opt: DialogueOption) => {
    if (!dialogueNpcId) return;
    if (opt.action === 'close') {
      setDialogueNpcId(null);
      setDialogueOverride(null);
      return;
    }
    const res = executeDialogueAction(worldRef.current, dialogueNpcId, opt);
    if (res.openTradeNpcId) {
      setTradeNpcId(res.openTradeNpcId);
      setDialogueNpcId(null);
      setDialogueOverride(null);
      return;
    }
    if (res.triggerSleep) {
      handlePerformSleep(true);
      return;
    }
    if (res.responseText) {
      setDialogueOverride(res.responseText);
    }
    if (res.message) {
      showToast(res.message, res.levelUp ?? res.skillGained);
    }
    setWorldVersion((v) => v + 1);
  };

  const handleBuy = (itemId: string) => {
    if (!tradeNpcId) return;
    const res = buyFromMerchant(worldRef.current, tradeNpcId, itemId, 1);
    if (res.ok) soundEngine.playCoin();
    showToast(res.message, res.levelUp ?? res.skillGained);
    setWorldVersion((v) => v + 1);
  };

  const handleSell = (itemId: string) => {
    if (!tradeNpcId) return;
    const res = sellToMerchant(worldRef.current, tradeNpcId, itemId, 1);
    if (res.ok) soundEngine.playCoin();
    showToast(res.message, res.levelUp ?? res.skillGained);
    setWorldVersion((v) => v + 1);
  };

  const handleEatItem = (itemId: string) => {
    const res = eatInventoryItem(worldRef.current, itemId);
    if (res.ok) soundEngine.playChime();
    showToast(res.message);
    setWorldVersion((v) => v + 1);
  };

  const handleToggleMute = () => {
    const nextMuted = soundEngine.playToggleMute();
    setMuted(nextMuted);
  };

  const activeWorld = worldRef.current;
  const activeNpc = dialogueNpcId ? activeWorld.npcs.find((n) => n.id === dialogueNpcId) ?? null : null;
  const activeMerchant = tradeNpcId ? activeWorld.npcs.find((n) => n.id === tradeNpcId) ?? null : null;
  const activeDialogueSession = activeNpc ? buildDialogueSession(activeWorld, activeNpc) : null;
  const locationLabel = getNearestSettlementName(activeWorld, hud.x, hud.y);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Mundo Phaser isolado em background permanente */}
      <PhaserHost
        world={activeWorld}
        mode={screen === 'title' ? 'title' : isWorldPaused ? 'paused' : 'playing'}
        onHudUpdate={setHud}
        onTalkNpc={(id) => {
          setDialogueOverride(null);
          setDialogueNpcId(id);
        }}
        onToast={showToast}
        onRequestSleep={(paidInn) => {
          setSleepPaidInn(paidInn);
          setModal('sleep_confirm');
        }}
      />

      {/* ECRÃ DE TÍTULO */}
      {screen === 'title' && (
        <TitleScreen
          hasSave={Boolean(latestSave)}
          continueLabel={
            latestSave
              ? `${latestSave.playerName} · Dia ${latestSave.totalDays} (${SEASON_LABELS[latestSave.season]})`
              : null
          }
          onNewGame={() => setScreen('creator')}
          onContinue={handleContinue}
          onOpenLoad={() => setModal('save')}
        />
      )}

      {/* CRIAÇÃO DE PERSONAGEM */}
      {screen === 'creator' && (
        <CharacterCreator
          onConfirm={handleConfirmCreator}
          onCancel={() => setScreen('title')}
        />
      )}

      {/* HUD LEVE EM JOGO (mantém >85% do mundo visível) */}
      {screen === 'playing' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3">
          <div className="flex items-start justify-between gap-3">
            {/* Canto Superior Esquerdo: Data, Relógio, Clima e Necessidades */}
            <div className="panel-wood rounded px-3.5 py-2.5 pointer-events-auto min-w-[218px]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-sm text-[#f3dfb0] tracking-wide">
                  {locationLabel}
                </span>
                <span className="font-mono-num text-sm font-semibold text-[#ffe08a]">
                  {formatClock(hud.hour, hud.minute)}
                </span>
              </div>
              <div className="text-[11px] text-[#c9b594] mt-0.5 flex items-center justify-between gap-2">
                <span>
                  Dia {hud.dayOfMonth} de {MONTH_NAMES[hud.monthIndex]} · {SEASON_LABELS[hud.season]} (Ano {hud.year})
                </span>
              </div>
              <div className="text-[10px] text-[#a9c2d1] mt-0.5 flex items-center justify-between">
                <span>{WEATHER_LABELS[hud.weather]}</span>
                <span className="font-mono-num text-[#f0cb73] flex items-center gap-1">
                  <Coins className="w-3 h-3" /> {hud.coins}
                </span>
              </div>

              {/* Barras compactas */}
              <div className="mt-2 space-y-1">
                <HudBar label="Saúde" value={hud.health} max={hud.maxHealth} color="#b5443a" />
                <HudBar label="Energia" value={hud.energy} max={hud.maxEnergy} color="#c9973e" />
                <HudBar label="Fome" value={hud.hunger} max={100} color="#58944f" />
              </div>

              {(hud.ridingHorse || hud.inBoat) && (
                <div className="mt-1.5 text-[10px] text-[#d6f0d1] font-medium">
                  {hud.inBoat
                    ? 'No barco · WASD remar · Clique na água pescar'
                    : 'A cavalo · Clique no cavalo ou E para desmontar'}
                </div>
              )}
            </div>

            {/* Canto Superior Direito: Minimapa + Botões Utilitários */}
            <div className="flex flex-col items-end gap-2 pointer-events-auto">
              <div className="flex items-center gap-1.5">
                <HudIconButton
                  title="Inventário e Competências (I)"
                  label="Inventário"
                  onClick={() => setModal('inventory')}
                  icon={<Backpack className="w-4 h-4" />}
                />
                <HudIconButton
                  title="Habitantes e Famílias (H)"
                  label="Habitantes"
                  onClick={() => setModal('people')}
                  icon={<Users className="w-4 h-4" />}
                />
                <HudIconButton
                  title="Descansar até amanhã"
                  label="Dormir"
                  onClick={() => {
                    setSleepPaidInn(false);
                    setModal('sleep_confirm');
                  }}
                  icon={<BedDouble className="w-4 h-4" />}
                />
                <HudIconButton
                  title="Gravar / Carregar"
                  label="Gravar"
                  onClick={() => setModal('save')}
                  icon={<Save className="w-4 h-4" />}
                />
                <HudIconButton
                  title={muted ? 'Ativar som' : 'Silenciar som'}
                  label="Som"
                  onClick={handleToggleMute}
                  icon={muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                />
                <HudIconButton
                  title="Pausa (Esc)"
                  label="Pausa"
                  onClick={() => setModal('pause')}
                  icon={<Pause className="w-4 h-4" />}
                />
              </div>

              <Minimap
                world={activeWorld}
                playerX={hud.x}
                playerY={hud.y}
                onClickExpand={() => setModal('map')}
              />
            </div>
          </div>

          {/* Rodapé: Notificação / Contexto de hover */}
          <div className="flex flex-col items-center gap-1.5 pb-1">
            {toast && (
              <div className="panel-wood px-4 py-2 rounded text-xs text-center shadow-lg">
                <div className="text-[#f5e6c4] font-medium">{toast.text}</div>
                {toast.sub && <div className="text-[11px] text-[#c9b491] mt-0.5">{toast.sub}</div>}
              </div>
            )}
            {hud.contextHint && !toast && (
              <div className="bg-[#1b140f]/86 border border-[#7a6038]/80 px-3 py-1 rounded text-xs text-[#f2e2be]">
                {hud.contextHint}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAIS */}
      {modal === 'map' && <WorldMapModal world={activeWorld} onClose={() => setModal(null)} />}

      {(modal === 'inventory' || modal === 'people') && (
        <CharacterPanelModal
          key={`${modal}_${worldVersion}`}
          world={activeWorld}
          initialTab={modal === 'people' ? 'habitantes' : 'inventario'}
          onEatItem={handleEatItem}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'save' && (
        <SaveLoadModal
          slots={saveSlots}
          canSave={screen === 'playing'}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onDeleteSlot={handleDeleteSlot}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'sleep_confirm' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0f0b07]/78">
          <div className="panel-wood rounded-md max-w-sm w-full p-5 space-y-4">
            <h2 className="font-display text-lg text-[#f3dfb0]">Repousar até à Aurora?</h2>
            <p className="text-xs text-[#d6c5a7] leading-relaxed">
              {sleepPaidInn
                ? 'Pernoitar na estalagem custa 6 moedas, recupera a vossa saúde e energia e grava automaticamente o vosso progresso.'
                : 'Montareis abrigo até ao novo dia. A energia será restaurada e o jogo será gravado automaticamente.'}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className="btn-wood px-4 py-2 rounded text-xs cursor-pointer">
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handlePerformSleep(sleepPaidInn)}
                className="btn-brass px-4 py-2 rounded text-xs cursor-pointer"
              >
                Dormir
              </button>
            </div>
          </div>
        </div>
      )}

      {daySummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0f0b07]/84">
          <div className="panel-wood rounded-md max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#e6be6c]" />
              <h2 className="font-display text-lg text-[#f3dfb0]">
                Alvorada do Dia {activeWorld.time.totalDays}
              </h2>
            </div>
            <p className="text-xs text-[#c7b698]">
              {MONTH_NAMES[activeWorld.time.monthIndex]} · {SEASON_LABELS[activeWorld.time.season]}, Ano {activeWorld.time.year} · {WEATHER_LABELS[activeWorld.time.weather]}
            </p>
            <ul className="space-y-1.5 text-xs text-[#eadec4] border-y border-[#4c3b28] py-3">
              {daySummary.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setDaySummary(null)}
              className="btn-brass w-full py-2.5 rounded text-xs font-display cursor-pointer"
            >
              Continuar Jornada
            </button>
          </div>
        </div>
      )}

      {modal === 'pause' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0f0b07]/78">
          <div className="panel-wood rounded-md max-w-xs w-full p-6 space-y-3 text-center">
            <h2 className="font-display text-xl text-[#f3dfb0]">Pausa</h2>
            <p className="text-xs text-[#bfa988] pb-2">
              Dia {hud.totalDays} · {SEASON_LABELS[hud.season]} · {formatClock(hud.hour, hud.minute)}
            </p>
            <button type="button" onClick={() => setModal(null)} className="btn-brass w-full py-2.5 rounded text-sm font-display cursor-pointer">
              Retomar
            </button>
            <button type="button" onClick={() => setModal('save')} className="btn-wood w-full py-2.5 rounded text-sm cursor-pointer">
              Gravar / Carregar
            </button>
            <button type="button" onClick={() => setModal('map')} className="btn-wood w-full py-2.5 rounded text-sm cursor-pointer">
              Mapa da Região
            </button>
            <button
              type="button"
              onClick={() => {
                setModal(null);
                setScreen('title');
              }}
              className="btn-wood w-full py-2.5 rounded text-sm cursor-pointer text-[#e3a396]"
            >
              Menu Principal
            </button>
          </div>
        </div>
      )}

      {activeNpc && activeDialogueSession && (
        <DialogueModal
          key={`${activeNpc.id}_${worldVersion}`}
          npc={activeNpc}
          session={activeDialogueSession}
          overrideText={dialogueOverride}
          onChoose={handleDialogueOption}
          onClose={() => {
            setDialogueNpcId(null);
            setDialogueOverride(null);
          }}
        />
      )}

      {activeMerchant && (
        <TradeModal
          key={`${activeMerchant.id}_${worldVersion}`}
          merchant={activeMerchant}
          player={activeWorld.player}
          onBuy={handleBuy}
          onSell={handleSell}
          onClose={() => setTradeNpcId(null)}
        />
      )}
    </div>
  );
}

function HudBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="flex items-center gap-2 text-[10px]">
      <span className="w-11 text-[#c7b698]">{label}</span>
      <div className="flex-1 h-2 bg-[#120d09] rounded overflow-hidden border border-[#453523]">
        <div className="h-full transition-all duration-150" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="w-7 text-right font-mono-num text-[#efe0be]">{value}</span>
    </div>
  );
}

function HudIconButton({
  title,
  label,
  onClick,
  icon,
}: {
  title: string;
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={label}
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick();
      }}
      className="panel-wood w-9 h-9 rounded flex items-center justify-center text-[#ebd7aa] hover:border-[#c9973e] hover:text-white cursor-pointer transition-colors"
    >
      {icon}
    </button>
  );
}
