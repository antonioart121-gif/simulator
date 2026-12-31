import { GAME_SCHEMA_VERSION } from './config';
import type { SaveSlotMeta, WorldState } from './types';

const DB_NAME = 'nthoune_dynasty_saves';
const DB_VERSION = 1;
const STORE_NAME = 'slots';

export const MANUAL_SLOT_IDS = ['slot_1', 'slot_2', 'slot_3'] as const;
export const AUTOSAVE_SLOT_ID = 'autosave';

export interface SaveEnvelope {
  schemaVersion: number;
  slotId: string;
  meta: SaveSlotMeta;
  state: WorldState;
}

/**
 * Migra gravações antigas para a versão atual do esquema.
 * Mantém compatibilidade futura à medida que o mapa e os sistemas forem ampliados.
 */
export function migrateWorldState(raw: unknown): WorldState {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Ficheiro de gravação inválido.');
  }
  const obj = raw as Record<string, unknown>;
  const version = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 0;

  if (version === 0) {
    // Migração exemplo v0 -> v1
    obj.schemaVersion = 1;
    if (!Array.isArray(obj.events)) obj.events = [];
    if (!Array.isArray(obj.horses)) obj.horses = [];
    if (!Array.isArray(obj.boats)) obj.boats = [];
    if (!Array.isArray(obj.wildlife)) obj.wildlife = [];
  }

  const state = obj as unknown as WorldState;
  if (!state.player || !state.time || !state.chunks || !Array.isArray(state.npcs)) {
    throw new Error('A gravação está incompleta ou corrompida.');
  }
  if (!state.player.skills.pesca && state.player.skills.pesca !== 0) {
    state.player.skills.pesca = 2;
  }
  state.schemaVersion = GAME_SCHEMA_VERSION;
  return state;
}

export function buildSaveMeta(slotId: string, state: WorldState): SaveSlotMeta {
  const nearest = state.settlements.reduce(
    (best, s) => {
      const d = Math.hypot(state.player.x - s.centerX, state.player.y - s.centerY);
      return d < best.dist ? { name: s.name, dist: d } : best;
    },
    { name: 'Floresta Setentrional', dist: Infinity }
  );

  return {
    slotId,
    schemaVersion: GAME_SCHEMA_VERSION,
    playerName: `${state.player.firstName} ${state.player.lastName}`,
    origin: state.player.origin,
    totalDays: state.time.totalDays,
    season: state.time.season,
    year: state.time.year,
    coins: Math.floor(state.player.coins),
    savedAt: new Date().toISOString(),
    locationName: nearest.dist < 28 ? nearest.name : 'Ermo Setentrional',
  };
}

export function exportWorldToJson(state: WorldState): string {
  const envelope: SaveEnvelope = {
    schemaVersion: GAME_SCHEMA_VERSION,
    slotId: 'export',
    meta: buildSaveMeta('export', state),
    state: { ...state, savedAt: new Date().toISOString() },
  };
  return JSON.stringify(envelope, null, 2);
}

export function importWorldFromJson(jsonText: string): WorldState {
  const parsed = JSON.parse(jsonText) as Partial<SaveEnvelope> | WorldState;
  if (parsed && typeof parsed === 'object' && 'state' in parsed && parsed.state) {
    return migrateWorldState(parsed.state);
  }
  return migrateWorldState(parsed);
}

// --- Adaptador IndexedDB (apenas no navegador) ---
function openSaveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste ambiente.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Erro ao abrir IndexedDB.'));
  });
}

export async function saveWorldToSlot(slotId: string, state: WorldState): Promise<SaveSlotMeta> {
  const db = await openSaveDb();
  const savedAt = new Date().toISOString();
  const snapshot: WorldState = {
    ...state,
    schemaVersion: GAME_SCHEMA_VERSION,
    savedAt,
  };
  const meta = buildSaveMeta(slotId, snapshot);
  const envelope: SaveEnvelope = {
    schemaVersion: GAME_SCHEMA_VERSION,
    slotId,
    meta,
    state: snapshot,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(envelope);
    tx.oncomplete = () => {
      db.close();
      resolve(meta);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Erro ao gravar jogo.'));
    };
  });
}

export async function loadWorldFromSlot(slotId: string): Promise<WorldState | null> {
  const db = await openSaveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(slotId);
    req.onsuccess = () => {
      db.close();
      const env = req.result as SaveEnvelope | undefined;
      if (!env) {
        resolve(null);
        return;
      }
      try {
        resolve(migrateWorldState(env.state));
      } catch (err) {
        reject(err);
      }
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Erro ao carregar gravação.'));
    };
  });
}

export async function listSaveSlots(): Promise<SaveSlotMeta[]> {
  try {
    const db = await openSaveDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        const items = (req.result as SaveEnvelope[]).map((e) => e.meta);
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function deleteSaveSlot(slotId: string): Promise<void> {
  const db = await openSaveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(slotId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
