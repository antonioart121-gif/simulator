import Phaser from 'phaser';
import { MOVEMENT_CONFIG, TIME_CONFIG, WORLD_CONFIG } from '../../sim/config';
import {
  advanceGameMinutes,
  gatherResourceNode,
  getTileAt,
  huntWildlife,
  isPlayerWalkable,
  fishAtWater,
  stepWildlife,
} from '../../sim/engine';
import type { Direction, Npc, ResourceNode, Season, WildlifeEntity, WorldState } from '../../sim/types';
import { soundEngine } from './audio';
import {
  createPropCanvas,
  createTerrainTileCanvas,
  drawBoatCanvas,
  drawCharacterSprite,
  drawHorseCanvas,
  drawMedievalBuilding,
  drawWildlifeCanvas,
} from './assets/proceduralTextures';

export interface HudSnapshot {
  totalDays: number;
  year: number;
  season: Season;
  monthIndex: number;
  dayOfMonth: number;
  hour: number;
  minute: number;
  weather: WorldState['time']['weather'];
  energy: number;
  maxEnergy: number;
  health: number;
  maxHealth: number;
  hunger: number;
  coins: number;
  x: number;
  y: number;
  ridingHorse: boolean;
  inBoat: boolean;
  contextHint: string | null;
}

export interface SceneCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onTalkNpc: (npcId: string) => void;
  onToast: (message: string, sub?: string) => void;
  onRequestSleep: (innPaid: boolean) => void;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export class WorldScene extends Phaser.Scene {
  private world!: WorldState;
  private mode: 'title' | 'playing' | 'paused' = 'title';
  private callbacks!: SceneCallbacks;

  private tileCache: Record<string, HTMLCanvasElement[]> = {};
  private propCache: Record<string, HTMLCanvasElement> = {};
  private horseCache: Record<string, HTMLCanvasElement> = {};
  private boatCanvas!: HTMLCanvasElement;
  private wildlifeCache: Record<string, HTMLCanvasElement> = {};
  private cachedSeason: Season | null = null;

  private overlayCanvas!: HTMLCanvasElement;
  private overlayCtx!: CanvasRenderingContext2D;
  private phaserImage!: Phaser.GameObjects.Image;
  private renderTextureKey = 'world_frame_canvas';

  // Câmara em coordenadas de tiles (centro)
  private camX = 152.5;
  private camY = 102.5;
  private tourAngle = 0;

  // Input
  private heldKeys = new Set<string>();
  private pointerScreenX = 0;
  private pointerScreenY = 0;
  private walkAnimTimer = 0;
  private walkFrame = 0;
  private hudEmitTimer = 0;
  private simMinuteAccum = 0;
  private waterAnimTimer = 0;
  private actionCooldown = 0;

  // Efeitos leves
  private floats: FloatingText[] = [];
  private particles: Particle[] = [];
  private weatherDrops: { x: number; y: number; s: number }[] = [];
  private contextHint: string | null = null;

  constructor() {
    super('WorldScene');
  }

  public initData(
    world: WorldState,
    mode: 'title' | 'playing' | 'paused',
    callbacks: SceneCallbacks
  ): void {
    this.world = world;
    this.mode = mode;
    this.callbacks = callbacks;
    this.camX = world.player.x;
    this.camY = world.player.y;
    this.cachedSeason = null;
  }

  public setWorldState(world: WorldState): void {
    this.world = world;
    this.camX = world.player.x;
    this.camY = world.player.y;
    this.cachedSeason = null;
  }

  public setMode(mode: 'title' | 'playing' | 'paused'): void {
    this.mode = mode;
    if (mode !== 'playing') {
      this.heldKeys.clear();
    } else {
      this.camX = this.world.player.x;
      this.camY = this.world.player.y;
    }
  }

  public create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.overlayCanvas = document.createElement('canvas');
    this.overlayCanvas.width = Math.max(1, w);
    this.overlayCanvas.height = Math.max(1, h);
    this.overlayCtx = this.overlayCanvas.getContext('2d')!;
    this.overlayCtx.imageSmoothingEnabled = false;

    if (this.textures.exists(this.renderTextureKey)) {
      this.textures.remove(this.renderTextureKey);
    }
    this.textures.addCanvas(this.renderTextureKey, this.overlayCanvas);
    this.phaserImage = this.add.image(0, 0, this.renderTextureKey).setOrigin(0, 0);

    // Gerar caches fixos de entidades
    for (const col of ['castanho', 'negro', 'baio', 'branco'] as const) {
      this.horseCache[`${col}_left`] = drawHorseCanvas(col, 'left');
      this.horseCache[`${col}_right`] = drawHorseCanvas(col, 'right');
    }
    this.boatCanvas = drawBoatCanvas();
    this.wildlifeCache.veado = drawWildlifeCanvas('veado');
    this.wildlifeCache.coelho = drawWildlifeCanvas('coelho');
    this.wildlifeCache.javali = drawWildlifeCanvas('javali');

    // Partículas de chuva/neve
    this.weatherDrops = [];
    for (let i = 0; i < 80; i++) {
      this.weatherDrops.push({
        x: Math.random() * 1600,
        y: Math.random() * 1000,
        s: 0.7 + Math.random() * 0.8,
      });
    }

    this.ensureSeasonCaches(this.world.time.season);

    // Resize listener
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      const nw = Math.max(1, Math.floor(gameSize.width));
      const nh = Math.max(1, Math.floor(gameSize.height));
      this.overlayCanvas.width = nw;
      this.overlayCanvas.height = nh;
      this.overlayCtx.imageSmoothingEnabled = false;
      const tex = this.textures.get(this.renderTextureKey) as Phaser.Textures.CanvasTexture;
      tex?.update();
    });

    // Teclado no window (evita captura presa quando botões React estão focados)
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);

    // Rato no canvas Phaser
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerScreenX = pointer.x;
      this.pointerScreenY = pointer.y;
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.mode !== 'playing' || !pointer.leftButtonDown()) return;
      this.pointerScreenX = pointer.x;
      this.pointerScreenY = pointer.y;
      const worldPos = this.screenToWorldTile(pointer.x, pointer.y);
      this.interactAtWorldTile(worldPos.x, worldPos.y);
    });

    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('blur', this.handleWindowBlur);
    });
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.heldKeys.add(code);

    if (this.mode === 'playing' && (code === 'KeyE' || code === 'Space')) {
      this.interactNearest();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private handleWindowBlur = (): void => {
    this.heldKeys.clear();
  };

  private ensureSeasonCaches(season: Season): void {
    if (this.cachedSeason === season) return;
    this.cachedSeason = season;
    this.tileCache = {};
    this.propCache = {};

    const terrains = [
      'grass', 'grass_lush', 'grass_flower', 'dirt_road', 'yard_dirt',
      'cobble', 'cobble_plaza', 'sand', 'water', 'deep_water',
      'bridge', 'pier', 'cliff', 'cliff_stairs', 'hill', 'mountain', 'farm_soil',
    ];
    for (const t of terrains) {
      this.tileCache[t] = [
        createTerrainTileCanvas(t, season, 0),
        createTerrainTileCanvas(t, season, 1),
        createTerrainTileCanvas(t, season, 2),
      ];
    }

    const props = [
      'tree_oak', 'tree_pine', 'tree_blossom', 'tree_birch',
      'rock_small', 'rock_large', 'rock_iron', 'bush', 'bush_berry',
      'stump', 'well', 'market_stall_food', 'market_stall_cloth',
      'market_stall_tools', 'fence_h', 'fence_v', 'signpost', 'lamp',
      'barrel', 'crate', 'crops', 'flowers_red', 'flowers_yellow', 'campfire',
    ];
    for (const p of props) {
      this.propCache[p] = createPropCanvas(p, season);
    }
  }

  private screenToWorldTile(sx: number, sy: number): { x: number; y: number } {
    const w = this.overlayCanvas.width;
    const h = this.overlayCanvas.height;
    const ts = WORLD_CONFIG.tileSize;
    return {
      x: this.camX + (sx - w / 2) / ts,
      y: this.camY + (sy - h / 2) / ts,
    };
  }

  private spawnBurst(tx: number, ty: number, color: string, count = 8): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 55;
      this.particles.push({
        x: tx * WORLD_CONFIG.tileSize,
        y: ty * WORLD_CONFIG.tileSize,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        color,
        size: 3 + Math.random() * 3,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
      });
    }
  }

  private spawnFloat(tx: number, ty: number, text: string, color = '#fff3c4'): void {
    this.floats.push({
      x: tx * WORLD_CONFIG.tileSize,
      y: (ty - 0.8) * WORLD_CONFIG.tileSize,
      text,
      color,
      life: 0,
      maxLife: 1.35,
    });
  }

  private interactNearest(): void {
    const px = this.world.player.x;
    const py = this.world.player.y;

    // 1. Se dentro do barco, tentar desembarcar ou pescar
    if (this.world.player.inBoatId) {
      // Verifica se há terra/cais perto para desembarcar
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1.4, 0], [-1.4, 0]];
      for (const [dx, dy] of dirs) {
        const t = getTileAt(this.world, px + dx, py + dy);
        if (t && t.walkable) {
          this.world.player.inBoatId = null;
          this.world.player.x = Math.floor(px + dx) + 0.5;
          this.world.player.y = Math.floor(py + dy) + 0.5;
          this.callbacks.onToast('Desembarcastes do barco.');
          return;
        }
      }
      this.doFish(true);
      return;
    }

    // 2. NPC próximo
    const nearNpc = this.world.npcs.find((n) => n.alive && Math.hypot(n.x - px, n.y - py) < 2.1);
    if (nearNpc) {
      this.callbacks.onTalkNpc(nearNpc.id);
      return;
    }

    // 3. Animal próximo
    const nearWild = this.world.wildlife.find((w) => w.alive && Math.hypot(w.x - px, w.y - py) < 2.5);
    if (nearWild) {
      this.doHunt(nearWild);
      return;
    }

    // 4. Barco próximo
    const nearBoat = this.world.boats.find((b) => Math.hypot(b.x - px, b.y - py) < 2.3);
    if (nearBoat) {
      this.world.player.ridingHorseId = null;
      this.world.player.inBoatId = nearBoat.id;
      this.world.player.x = nearBoat.x;
      this.world.player.y = nearBoat.y;
      soundEngine.playSplash();
      this.callbacks.onToast(`Embarcastes na ${nearBoat.name}.`, 'Clicai na água para pescar.');
      return;
    }

    // 5. Cavalo próximo
    if (this.world.player.ridingHorseId) {
      this.world.player.ridingHorseId = null;
      this.callbacks.onToast('Desmontastes do cavalo.');
      return;
    }
    const nearHorse = this.world.horses.find((h) => h.ownedByPlayer && Math.hypot(h.x - px, h.y - py) < 2.2);
    if (nearHorse) {
      this.world.player.ridingHorseId = nearHorse.id;
      this.world.player.x = nearHorse.x;
      this.world.player.y = nearHorse.y;
      this.callbacks.onToast(`Montastes o ${nearHorse.name}.`);
      return;
    }

    // 6. Porta de edifício com cama
    const nearInn = this.world.buildings.find((b) => b.hasBed && Math.hypot(b.doorX + 0.5 - px, b.doorY + 0.5 - py) < 2.0);
    if (nearInn) {
      this.callbacks.onRequestSleep(nearInn.isShop ?? false);
      return;
    }

    // 7. Recurso próximo
    const nearRes = this.world.resourceNodes.find(
      (r) => r.remaining > 0 && Math.hypot(r.tileX + 0.5 - px, r.tileY + 0.5 - py) < 2.2
    );
    if (nearRes) {
      this.doGather(nearRes);
      return;
    }

    // 8. Água próxima para pescar
    const facingTile = this.getFacingWaterTile();
    if (facingTile) {
      this.doFish(false);
    }
  }

  private getFacingWaterTile(): { x: number; y: number } | null {
    const px = this.world.player.x;
    const py = this.world.player.y;
    const offsets = [[1, 0], [-1, 0], [0, 1], [0, -1], [1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]];
    for (const [dx, dy] of offsets) {
      const t = getTileAt(this.world, px + dx, py + dy);
      if (t && t.swimmable) return { x: px + dx, y: py + dy };
    }
    return null;
  }

  private interactAtWorldTile(wx: number, wy: number): void {
    if (this.actionCooldown > 0) return;
    const px = this.world.player.x;
    const py = this.world.player.y;
    const dist = Math.hypot(wx - px, wy - py);

    // NPC
    const npc = this.world.npcs.find((n) => n.alive && Math.hypot(n.x - wx, n.y - wy) < 1.15);
    if (npc && Math.hypot(npc.x - px, npc.y - py) < 4.5) {
      this.callbacks.onTalkNpc(npc.id);
      return;
    }

    // Barco
    const boat = this.world.boats.find((b) => Math.hypot(b.x - wx, b.y - wy) < 1.25);
    if (boat && Math.hypot(boat.x - px, boat.y - py) < 3.6 && !this.world.player.inBoatId) {
      this.world.player.ridingHorseId = null;
      this.world.player.inBoatId = boat.id;
      this.world.player.x = boat.x;
      this.world.player.y = boat.y;
      soundEngine.playSplash();
      this.callbacks.onToast(`Embarcastes na ${boat.name}.`, 'WASD para remar · Clique na água para pescar.');
      return;
    }

    // Cavalo
    const horse = this.world.horses.find((h) => Math.hypot(h.x - wx, h.y - wy) < 1.2);
    if (horse && Math.hypot(horse.x - px, horse.y - py) < 3.5) {
      if (!horse.ownedByPlayer) {
        this.callbacks.onToast(`${horse.name} pertence ao estábulo (${horse.price} moedas).`, 'Falai com o cavalariço.');
        return;
      }
      if (this.world.player.ridingHorseId === horse.id) {
        this.world.player.ridingHorseId = null;
        this.callbacks.onToast('Desmontastes do cavalo.');
      } else {
        this.world.player.ridingHorseId = horse.id;
        this.world.player.x = horse.x;
        this.world.player.y = horse.y;
        this.callbacks.onToast(`Montastes o ${horse.name}.`);
      }
      return;
    }

    // Fauna (arco ou aproximação)
    const wild = this.world.wildlife.find((a) => a.alive && Math.hypot(a.x - wx, a.y - wy) < 1.3);
    if (wild && Math.hypot(wild.x - px, wild.y - py) < 6.0) {
      this.doHunt(wild);
      return;
    }

    // Porta de edifício com leito (estalagem / solar)
    const bldg = this.world.buildings.find(
      (b) => b.hasBed && wx >= b.tileX && wx <= b.tileX + b.width && wy >= b.tileY && wy <= b.tileY + b.height + 1.2
    );
    if (bldg && Math.hypot(bldg.doorX + 0.5 - px, bldg.doorY + 0.5 - py) < 3.8) {
      this.callbacks.onRequestSleep(bldg.isShop ?? false);
      return;
    }

    // Nó de recurso (árvore, rocha, ferro, bagas)
    const node = this.world.resourceNodes.find(
      (r) => r.remaining > 0 && Math.hypot(r.tileX + 0.5 - wx, r.tileY + 0.5 - wy) < 1.2
    );
    if (node && Math.hypot(node.tileX + 0.5 - px, node.tileY + 0.5 - py) < 3.5) {
      this.doGather(node);
      return;
    }

    // Água -> pescar (ou desembarcar se clicar em terra/cais!)
    const tile = getTileAt(this.world, wx, wy);
    if (tile && tile.swimmable && dist < 5.0) {
      this.doFish(Boolean(this.world.player.inBoatId));
      return;
    }
    if (this.world.player.inBoatId && tile && tile.walkable && dist < 2.8) {
      this.world.player.inBoatId = null;
      this.world.player.x = Math.floor(wx) + 0.5;
      this.world.player.y = Math.floor(wy) + 0.5;
      this.callbacks.onToast('Desembarcastes em terra firme.');
    }
  }

  private doGather(node: ResourceNode): void {
    this.actionCooldown = 0.25;
    const res = gatherResourceNode(this.world, node);
    if (res.ok) {
      if (node.kind === 'wood') {
        soundEngine.playChop();
        this.spawnBurst(node.tileX + 0.5, node.tileY + 0.5, '#a87642', 8);
      } else if (node.kind === 'stone' || node.kind === 'iron') {
        soundEngine.playMine();
        this.spawnBurst(node.tileX + 0.5, node.tileY + 0.5, node.kind === 'iron' ? '#c77c3a' : '#a8a39d', 8);
      } else {
        soundEngine.playChime();
        this.spawnBurst(node.tileX + 0.5, node.tileY + 0.5, '#d13438', 6);
      }
      this.spawnFloat(node.tileX + 0.5, node.tileY + 0.3, res.message, '#ffe89c');
      this.callbacks.onToast(res.message, res.levelUp ?? res.skillGained);
    } else {
      this.callbacks.onToast(res.message);
    }
  }

  private doFish(fromBoat: boolean): void {
    this.actionCooldown = 0.45;
    const res = fishAtWater(this.world, fromBoat);
    soundEngine.playSplash();
    this.spawnBurst(this.world.player.x, this.world.player.y, '#9be0ff', 10);
    if (res.ok) {
      this.spawnFloat(this.world.player.x, this.world.player.y, res.message, '#b8ebff');
      this.callbacks.onToast(res.message, res.levelUp ?? res.skillGained);
    } else {
      this.callbacks.onToast(res.message);
    }
  }

  private doHunt(wild: WildlifeEntity): void {
    this.actionCooldown = 0.35;
    const res = huntWildlife(this.world, wild);
    soundEngine.playChop();
    this.spawnBurst(wild.x, wild.y, '#d9534f', 9);
    if (res.ok) {
      this.spawnFloat(wild.x, wild.y, res.message, '#ffcf99');
      this.callbacks.onToast(res.message, res.levelUp ?? res.skillGained);
    } else {
      this.callbacks.onToast(res.message);
    }
  }

  private updateHoverContext(): void {
    if (this.mode !== 'playing') {
      this.contextHint = null;
      return;
    }
    const wp = this.screenToWorldTile(this.pointerScreenX, this.pointerScreenY);
    const px = this.world.player.x;
    const py = this.world.player.y;

    const npc = this.world.npcs.find((n) => n.alive && Math.hypot(n.x - wp.x, n.y - wp.y) < 1.1);
    if (npc) {
      this.contextHint = `${npc.firstName} ${npc.lastName} · ${npc.profession} (Clique para falar)`;
      return;
    }
    const wild = this.world.wildlife.find((a) => a.alive && Math.hypot(a.x - wp.x, a.y - wp.y) < 1.2);
    if (wild) {
      this.contextHint = `${wild.kind === 'veado' ? 'Veado' : wild.kind === 'javali' ? 'Javali' : 'Coelho'} (Clique para caçar)`;
      return;
    }
    const boat = this.world.boats.find((b) => Math.hypot(b.x - wp.x, b.y - wp.y) < 1.25);
    if (boat && !this.world.player.inBoatId) {
      this.contextHint = `${boat.name} (Clique para embarcar e pescar no lago)`;
      return;
    }
    const horse = this.world.horses.find((h) => Math.hypot(h.x - wp.x, h.y - wp.y) < 1.2);
    if (horse) {
      this.contextHint = horse.ownedByPlayer
        ? `${horse.name} (Clique para montar)`
        : `${horse.name} · ${horse.price} moedas (Estábulo)`;
      return;
    }
    const bldg = this.world.buildings.find(
      (b) => wp.x >= b.tileX && wp.x <= b.tileX + b.width && wp.y >= b.tileY && wp.y <= b.tileY + b.height
    );
    if (bldg) {
      this.contextHint = bldg.hasBed ? `${bldg.name} (Clique na porta para dormir)` : bldg.name;
      return;
    }
    const node = this.world.resourceNodes.find(
      (r) => r.remaining > 0 && Math.hypot(r.tileX + 0.5 - wp.x, r.tileY + 0.5 - wp.y) < 1.0
    );
    if (node) {
      const lbl = node.kind === 'wood' ? 'Árvore (Madeira)' : node.kind === 'iron' ? 'Veio de Ferro' : node.kind === 'stone' ? 'Rocha (Pedra)' : 'Bagas Silvestres';
      this.contextHint = `${lbl} · ${node.remaining}/${node.maxAmount}`;
      return;
    }
    const tile = getTileAt(this.world, wp.x, wp.y);
    if (tile && tile.swimmable && Math.hypot(wp.x - px, wp.y - py) < 5.0) {
      this.contextHint = this.world.player.inBoatId
        ? 'Pescar do barco (Clique)'
        : 'Pescar na margem (Clique)';
      return;
    }
    this.contextHint = null;
  }

  public update(_time: number, rawDelta: number): void {
    const dt = Math.min(rawDelta / 1000, 0.05);
    this.waterAnimTimer += dt;
    if (this.actionCooldown > 0) this.actionCooldown -= dt;

    this.ensureSeasonCaches(this.world.time.season);

    if (this.mode === 'title') {
      // Tour suave da câmara sobre Alderhaven (praça, rio, porto e ponte)
      this.tourAngle += dt * 0.14;
      this.camX = 152 + Math.sin(this.tourAngle) * 14;
      this.camY = 101 + Math.cos(this.tourAngle * 0.7) * 6;
      // NPCs continuam vivos suavemente no fundo
      this.simMinuteAccum += dt * 1.1;
      if (this.simMinuteAccum >= 1) {
        advanceGameMinutes(this.world, 0.8);
        this.simMinuteAccum = 0;
      }
    } else if (this.mode === 'playing') {
      this.updatePlayerMovement(dt);
      stepWildlife(this.world, dt);

      // Relógio e simulação de NPCs
      this.simMinuteAccum += dt * TIME_CONFIG.gameMinutesPerRealSecond;
      if (this.simMinuteAccum >= 1) {
        const mins = Math.floor(this.simMinuteAccum);
        this.simMinuteAccum -= mins;
        const { forcedSleep } = advanceGameMinutes(this.world, mins);
        if (forcedSleep) {
          this.callbacks.onRequestSleep(false);
        }
      }
      this.updateHoverContext();
    }

    // Atualizar textos flutuantes e partículas
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life += dt;
      f.y -= dt * 26;
      if (f.life >= f.maxLife) this.floats.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 110 * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }

    this.renderFrame();

    // Emitir snapshot ao React (~8 Hz para HUD leve, zero re-render a 60Hz)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.14) {
      this.hudEmitTimer = 0;
      this.callbacks.onHudUpdate({
        totalDays: this.world.time.totalDays,
        year: this.world.time.year,
        season: this.world.time.season,
        monthIndex: this.world.time.monthIndex,
        dayOfMonth: this.world.time.dayOfMonth,
        hour: this.world.time.hour,
        minute: this.world.time.minute,
        weather: this.world.time.weather,
        energy: Math.round(this.world.player.energy),
        maxEnergy: Math.round(this.world.player.maxEnergy),
        health: Math.round(this.world.player.health),
        maxHealth: Math.round(this.world.player.maxHealth),
        hunger: Math.round(this.world.player.hunger),
        coins: Math.floor(this.world.player.coins),
        x: Math.round(this.world.player.x),
        y: Math.round(this.world.player.y),
        ridingHorse: Boolean(this.world.player.ridingHorseId),
        inBoat: Boolean(this.world.player.inBoatId),
        contextHint: this.contextHint,
      });
    }
  }

  private updatePlayerMovement(dt: number): void {
    let dx = 0;
    let dy = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) dy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) dy += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) dx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) dx += 1;

    if (dx === 0 && dy === 0) {
      this.walkFrame = 0;
      this.walkAnimTimer = 0;
      return;
    }

    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.world.player.facing = dx > 0 ? 'right' : 'left';
    } else {
      this.world.player.facing = dy > 0 ? 'down' : 'up';
    }

    const isRunning = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');
    const curTile = getTileAt(this.world, this.world.player.x, this.world.player.y);
    let speed: number = MOVEMENT_CONFIG.walkTilesPerSecond;

    if (this.world.player.inBoatId) {
      speed = MOVEMENT_CONFIG.boatTilesPerSecond;
    } else if (this.world.player.ridingHorseId) {
      speed = MOVEMENT_CONFIG.walkTilesPerSecond * MOVEMENT_CONFIG.horseWalkMultiplier;
      if (curTile?.terrain === 'dirt_road' || curTile?.terrain === 'cobble' || curTile?.terrain === 'bridge') {
        speed *= MOVEMENT_CONFIG.horseRoadBonus;
      }
      if (isRunning) speed *= 1.2;
    } else if (isRunning && this.world.player.energy > 3) {
      speed = MOVEMENT_CONFIG.runTilesPerSecond;
      this.world.player.energy = Math.max(0, this.world.player.energy - MOVEMENT_CONFIG.runEnergyPerSecond * dt);
    }

    const r = MOVEMENT_CONFIG.playerCollisionRadius;
    const nextX = this.world.player.x + dx * speed * dt;
    const nextY = this.world.player.y + dy * speed * dt;

    // Deslizamento suave em colisões X / Y separados
    if (
      isPlayerWalkable(this.world, nextX - r, this.world.player.y - r) &&
      isPlayerWalkable(this.world, nextX + r, this.world.player.y - r) &&
      isPlayerWalkable(this.world, nextX - r, this.world.player.y + r) &&
      isPlayerWalkable(this.world, nextX + r, this.world.player.y + r)
    ) {
      this.world.player.x = nextX;
    }

    if (
      isPlayerWalkable(this.world, this.world.player.x - r, nextY - r) &&
      isPlayerWalkable(this.world, this.world.player.x + r, nextY - r) &&
      isPlayerWalkable(this.world, this.world.player.x - r, nextY + r) &&
      isPlayerWalkable(this.world, this.world.player.x + r, nextY + r)
    ) {
      this.world.player.y = nextY;
    }

    // Atualizar cavalo ou barco montado
    if (this.world.player.ridingHorseId) {
      const h = this.world.horses.find((x) => x.id === this.world.player.ridingHorseId);
      if (h) {
        h.x = this.world.player.x;
        h.y = this.world.player.y;
        h.facing = this.world.player.facing;
      }
    }
    if (this.world.player.inBoatId) {
      const b = this.world.boats.find((x) => x.id === this.world.player.inBoatId);
      if (b) {
        b.x = this.world.player.x;
        b.y = this.world.player.y;
        b.facing = this.world.player.facing;
      }
    }

    // Animação de passo sincronizada à distância
    this.walkAnimTimer += dt * (isRunning ? 11 : 7.5);
    if (this.walkAnimTimer >= 1) {
      this.walkAnimTimer = 0;
      this.walkFrame = (this.walkFrame + 1) % 4;
    }

    // Câmara segue o jogador suavemente
    this.camX += (this.world.player.x - this.camX) * Math.min(1, dt * 8);
    this.camY += (this.world.player.y - this.camY) * Math.min(1, dt * 8);
  }

  private renderFrame(): void {
    const ctx = this.overlayCtx;
    const w = this.overlayCanvas.width;
    const h = this.overlayCanvas.height;
    const ts = WORLD_CONFIG.tileSize;
    const camPxX = Math.round(this.camX * ts - w / 2);
    const camPxY = Math.round(this.camY * ts - h / 2);

    ctx.fillStyle = '#1c3b52';
    ctx.fillRect(0, 0, w, h);

    const startTx = Math.max(0, Math.floor(camPxX / ts) - 1);
    const endTx = Math.min(this.world.width - 1, Math.ceil((camPxX + w) / ts) + 1);
    const startTy = Math.max(0, Math.floor(camPxY / ts) - 1);
    const endTy = Math.min(this.world.height - 1, Math.ceil((camPxY + h) / ts) + 1);

    const waterPhase = Math.floor(this.waterAnimTimer * 2.2) % 3;

    // 1. Terreno base (apenas tiles visíveis)
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tile = getTileAt(this.world, tx, ty);
        if (!tile) continue;
        const variants = this.tileCache[tile.terrain] ?? this.tileCache.grass;
        const vIdx =
          tile.terrain === 'water' || tile.terrain === 'deep_water'
            ? (tx + ty + waterPhase) % 3
            : (tx * 7 + ty * 13) % 3;
        ctx.drawImage(variants[vIdx], tx * ts - camPxX, ty * ts - camPxY);
      }
    }

    // Medalhão circular empedrado no centro da praça de Alderhaven (em torno do poço)
    const mosaicX = 152.5 * ts - camPxX;
    const mosaicY = 101.5 * ts - camPxY;
    if (mosaicX > -120 && mosaicX < w + 120 && mosaicY > -120 && mosaicY < h + 120) {
      ctx.save();
      ctx.fillStyle = 'rgba(136, 78, 62, 0.42)';
      ctx.beginPath();
      ctx.arc(mosaicX, mosaicY, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(222, 204, 170, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(mosaicX, mosaicY, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(72, 58, 44, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mosaicX, mosaicY, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Desenhar lista ordenada por Y (profundidade 2.5D)
    const drawList: { y: number; draw: () => void }[] = [];

    // Barcos no lago e baía
    for (const boat of this.world.boats) {
      if (boat.x < startTx - 2 || boat.x > endTx + 2 || boat.y < startTy - 2 || boat.y > endTy + 2) continue;
      if (this.world.player.inBoatId === boat.id) continue; // desenhado com o jogador
      drawList.push({
        y: boat.y * ts,
        draw: () => {
          const bob = Math.sin(this.waterAnimTimer * 2.6 + boat.x) * 2;
          ctx.drawImage(this.boatCanvas, Math.round(boat.x * ts - camPxX - 22), Math.round(boat.y * ts - camPxY - 14 + bob));
        },
      });
    }

    // Props visíveis
    for (let ty = startTy - 2; ty <= endTy + 2; ty++) {
      for (let tx = startTx - 1; tx <= endTx + 1; tx++) {
        const tile = getTileAt(this.world, tx, ty);
        if (!tile || tile.prop === 'none') continue;
        const sprite = this.propCache[tile.prop];
        if (!sprite) continue;
        const sortY = (ty + 0.9) * ts;
        drawList.push({
          y: sortY,
          draw: () => {
            const dx = Math.round(tx * ts - camPxX + (ts - sprite.width) / 2);
            const dy = Math.round(ty * ts - camPxY + ts - sprite.height + (tile.prop.startsWith('tree_') ? 6 : 2));
            ctx.drawImage(sprite, dx, dy);
          },
        });
      }
    }

    // Intensidade noturna (para janelas acesas e luz ambiente)
    const nightGlow = this.getNightDarkness();

    // Edifícios visíveis
    for (const b of this.world.buildings) {
      if (
        b.tileX + b.width < startTx - 1 ||
        b.tileX > endTx + 1 ||
        b.tileY + b.height < startTy - 1 ||
        b.tileY > endTy + 1
      ) {
        continue;
      }
      drawList.push({
        y: (b.tileY + b.height) * ts,
        draw: () => {
          ctx.save();
          ctx.translate(Math.round(b.tileX * ts - camPxX), Math.round(b.tileY * ts - camPxY));
          drawMedievalBuilding(ctx, b.style, b.width, b.height, b.roofColor, this.world.time.season, nightGlow);
          ctx.restore();
        },
      });
    }

    // Cavalos
    for (const horse of this.world.horses) {
      if (horse.x < startTx - 1 || horse.x > endTx + 1 || horse.y < startTy - 1 || horse.y > endTy + 1) continue;
      if (this.world.player.ridingHorseId === horse.id) continue;
      drawList.push({
        y: horse.y * ts,
        draw: () => {
          const dir = horse.facing === 'left' ? 'left' : 'right';
          const sp = this.horseCache[`${horse.color}_${dir}`];
          ctx.drawImage(sp, Math.round(horse.x * ts - camPxX - 20), Math.round(horse.y * ts - camPxY - 26));
        },
      });
    }

    // Fauna
    for (const wEnt of this.world.wildlife) {
      if (!wEnt.alive) continue;
      if (wEnt.x < startTx - 1 || wEnt.x > endTx + 1 || wEnt.y < startTy - 1 || wEnt.y > endTy + 1) continue;
      drawList.push({
        y: wEnt.y * ts,
        draw: () => {
          const sp = this.wildlifeCache[wEnt.kind];
          const bounce = wEnt.fleeing ? Math.abs(Math.sin(this.waterAnimTimer * 12)) * 4 : 0;
          ctx.drawImage(sp, Math.round(wEnt.x * ts - camPxX - 16), Math.round(wEnt.y * ts - camPxY - 22 - bounce));
        },
      });
    }

    // NPCs
    for (const npc of this.world.npcs) {
      if (!npc.alive) continue;
      if (npc.x < startTx - 1 || npc.x > endTx + 1 || npc.y < startTy - 1 || npc.y > endTy + 1) continue;
      drawList.push({
        y: npc.y * ts,
        draw: () => {
          const moving = Math.hypot(npc.x - npc.targetX, npc.y - npc.targetY) > 0.2;
          const phase = moving ? Math.floor(this.waterAnimTimer * 6 + npc.age) % 4 : 0;
          drawCharacterSprite(
            ctx,
            npc.appearance,
            npc.facing,
            phase,
            1.1,
            Math.round(npc.x * ts - camPxX - 18),
            Math.round(npc.y * ts - camPxY - 30)
          );
          if (this.mode === 'playing' && Math.hypot(npc.x - this.world.player.x, npc.y - this.world.player.y) < 5.5) {
            this.drawNameTag(ctx, npc.firstName, Math.round(npc.x * ts - camPxX), Math.round(npc.y * ts - camPxY - 35), npc.tier === 'B' ? '#f7d87c' : '#e6e0d0');
          }
        },
      });
    }

    // Jogador (com cavalo ou barco se estiver montado/embarcado)
    if (this.mode !== 'title') {
      const p = this.world.player;
      drawList.push({
        y: p.y * ts + 0.1,
        draw: () => {
          const sx = Math.round(p.x * ts - camPxX);
          const sy = Math.round(p.y * ts - camPxY);
          if (p.inBoatId) {
            const bob = Math.sin(this.waterAnimTimer * 3) * 2;
            ctx.drawImage(this.boatCanvas, sx - 22, sy - 14 + bob);
            drawCharacterSprite(ctx, p.appearance, p.facing, 0, 1.05, sx - 17, sy - 30 + bob);
          } else if (p.ridingHorseId) {
            const hEnt = this.world.horses.find((x) => x.id === p.ridingHorseId);
            const hDir = p.facing === 'left' ? 'left' : 'right';
            const hSp = this.horseCache[`${hEnt?.color ?? 'baio'}_${hDir}`];
            const gallop = this.walkFrame % 2 === 1 ? -2 : 0;
            ctx.drawImage(hSp, sx - 20, sy - 24 + gallop);
            drawCharacterSprite(ctx, p.appearance, p.facing, 0, 1.05, sx - 17, sy - 42 + gallop);
          } else {
            drawCharacterSprite(ctx, p.appearance, p.facing, this.walkFrame, 1.15, sx - 18, sy - 31);
          }
        },
      });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // 3. Partículas e textos flutuantes
    for (const pt of this.particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x - camPxX), Math.round(pt.y - camPxY), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.font = 'bold 12px "Lora", Georgia, serif';
    ctx.textAlign = 'center';
    for (const ft of this.floats) {
      const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(ft.text, Math.round(ft.x - camPxX + 1), Math.round(ft.y - camPxY + 1));
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x - camPxX), Math.round(ft.y - camPxY));
    }
    ctx.globalAlpha = 1;

    // 4. Clima (chuva ou neve)
    if (this.world.time.weather === 'chuva' || this.world.time.weather === 'neve') {
      const isSnow = this.world.time.weather === 'neve';
      ctx.fillStyle = isSnow ? 'rgba(240,248,255,0.8)' : 'rgba(170,210,245,0.5)';
      for (const drop of this.weatherDrops) {
        drop.y = (drop.y + (isSnow ? 1.1 : 6.5) * drop.s) % h;
        drop.x = (drop.x + (isSnow ? Math.sin(this.waterAnimTimer + drop.y * 0.03) * 0.6 : -1.2) + w) % w;
        if (isSnow) {
          ctx.fillRect(Math.round(drop.x), Math.round(drop.y), 3, 3);
        } else {
          ctx.fillRect(Math.round(drop.x), Math.round(drop.y), 1, 9);
        }
      }
    }

    // 5. Luz do dia e crepúsculo
    const tint = this.getDaylightTint();
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);
    }

    // 6. Rótulo sutil da povoação atual (no topo ao longe ou hover)
    const tex = this.textures.get(this.renderTextureKey) as Phaser.Textures.CanvasTexture;
    tex?.update();
  }

  private drawNameTag(
    ctx: CanvasRenderingContext2D,
    name: string,
    sx: number,
    sy: number,
    color: string
  ): void {
    ctx.font = '600 11px "Lora", Georgia, serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(name).width + 8;
    ctx.fillStyle = 'rgba(22, 17, 12, 0.72)';
    ctx.fillRect(sx - w / 2, sy - 11, w, 14);
    ctx.fillStyle = color;
    ctx.fillText(name, sx, sy);
  }

  private getNightDarkness(): number {
    const hf = this.world.time.hour + this.world.time.minute / 60;
    if (hf >= 21.5) return Math.min(0.65, (hf - 21.5) * 0.28);
    if (hf >= 18.5) return ((hf - 18.5) / 3) * 0.35;
    if (hf < 7.0) return ((7.0 - hf) / 1.5) * 0.28;
    return 0;
  }

  private getDaylightTint(): string | null {
    const hf = this.world.time.hour + this.world.time.minute / 60;
    if (hf < 7.5) return `rgba(255, 198, 130, ${((7.5 - hf) / 1.5) * 0.14})`;
    if (hf >= 17.5 && hf < 20.0) {
      return `rgba(218, 122, 58, ${((hf - 17.5) / 2.5) * 0.18})`;
    }
    if (hf >= 20.0) {
      const n = Math.min(0.46, 0.16 + ((hf - 20.0) / 5.0) * 0.3);
      return `rgba(18, 28, 56, ${n.toFixed(3)})`;
    }
    if (this.world.time.weather === 'nublado' || this.world.time.weather === 'nevoeiro') {
      return 'rgba(180, 196, 206, 0.11)';
    }
    return null;
  }
}
