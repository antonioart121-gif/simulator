import { WORLD_CONFIG } from './config';
import { SETTLEMENTS, UNCLAIMED_LANDS } from './data/world';
import { createRng, fbm2D, hash2D, type SeededRng } from './rng';
import type {
  Building,
  BuildingStyle,
  PropType,
  ResourceNode,
  TerrainType,
  Tile,
  WildlifeEntity,
  WorldChunk,
  WorldEntityBoat,
  WorldEntityHorse,
} from './types';

export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function getTileFromChunks(
  chunks: Record<string, WorldChunk>,
  chunkSize: number,
  x: number,
  y: number
): Tile | null {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 0 || ty < 0) return null;
  const cx = Math.floor(tx / chunkSize);
  const cy = Math.floor(ty / chunkSize);
  const chunk = chunks[chunkKey(cx, cy)];
  if (!chunk) return null;
  const lx = tx - cx * chunkSize;
  const ly = ty - cy * chunkSize;
  if (lx < 0 || ly < 0 || lx >= chunkSize || ly >= chunkSize) return null;
  return chunk.tiles[ly * chunkSize + lx] ?? null;
}

function setTile(
  chunks: Record<string, WorldChunk>,
  chunkSize: number,
  x: number,
  y: number,
  patch: Partial<Tile>
): void {
  const tile = getTileFromChunks(chunks, chunkSize, x, y);
  if (!tile) return;
  Object.assign(tile, patch);
}

function isWalkableTerrain(terrain: TerrainType): boolean {
  return terrain !== 'deep_water' && terrain !== 'water' && terrain !== 'cliff' && terrain !== 'mountain';
}

function isSwimmableTerrain(terrain: TerrainType): boolean {
  return terrain === 'water' || terrain === 'deep_water';
}

/**
 * Traça uma estrada de terra orgânica com largura de 2–3 tiles entre dois pontos.
 */
function paintRoad(
  chunks: Record<string, WorldChunk>,
  chunkSize: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  seed: number,
  halfWidth = 1
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.ceil(dist * 1.4);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const wiggle = Math.sin(t * Math.PI * 3 + seed * 0.01) * 3.2 * Math.sin(t * Math.PI);
    const px = -dy / (dist || 1);
    const py = dx / (dist || 1);
    const cx = Math.round(x0 + dx * t + px * wiggle);
    const cy = Math.round(y0 + dy * t + py * wiggle);

    for (let oy = -halfWidth; oy <= halfWidth; oy++) {
      for (let ox = -halfWidth; ox <= halfWidth; ox++) {
        if (Math.abs(ox) + Math.abs(oy) > halfWidth + 1) continue;
        const tile = getTileFromChunks(chunks, chunkSize, cx + ox, cy + oy);
        if (!tile) continue;
        if (tile.terrain === 'water' || tile.terrain === 'deep_water') {
          tile.terrain = 'bridge';
          tile.walkable = true;
          tile.swimmable = false;
          tile.prop = 'none';
        } else if (tile.terrain === 'cliff' || tile.terrain === 'mountain') {
          tile.terrain = 'cliff_stairs';
          tile.walkable = true;
          tile.prop = 'none';
        } else if (tile.terrain !== 'cobble_plaza' && tile.terrain !== 'cobble' && tile.terrain !== 'bridge' && tile.terrain !== 'pier') {
          tile.terrain = 'dirt_road';
          tile.walkable = true;
          tile.prop = 'none';
        }
      }
    }
  }
}

function paintCircle(
  chunks: Record<string, WorldChunk>,
  chunkSize: number,
  cx: number,
  cy: number,
  r: number,
  terrain: TerrainType,
  prop: PropType = 'none'
): void {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r) {
        const tile = getTileFromChunks(chunks, chunkSize, cx + dx, cy + dy);
        if (!tile) continue;
        if (tile.terrain === 'water' || tile.terrain === 'deep_water') continue;
        tile.terrain = terrain;
        tile.walkable = isWalkableTerrain(terrain);
        tile.swimmable = isSwimmableTerrain(terrain);
        if (prop !== 'none' || tile.prop !== 'well') {
          tile.prop = prop;
        }
      }
    }
  }
}

function paintRect(
  chunks: Record<string, WorldChunk>,
  chunkSize: number,
  x: number,
  y: number,
  w: number,
  h: number,
  terrain: TerrainType,
  prop: PropType = 'none'
): void {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const tile = getTileFromChunks(chunks, chunkSize, x + dx, y + dy);
      if (!tile) continue;
      tile.terrain = terrain;
      tile.walkable = isWalkableTerrain(terrain);
      tile.swimmable = isSwimmableTerrain(terrain);
      tile.prop = prop;
    }
  }
}

function placeBuilding(
  chunks: Record<string, WorldChunk>,
  chunkSize: number,
  buildings: Building[],
  def: {
    id: string;
    name: string;
    style: BuildingStyle;
    settlementId: string;
    tileX: number;
    tileY: number;
    width: number;
    height: number;
    roofColor: string;
    hasBed?: boolean;
    isShop?: boolean;
    isStable?: boolean;
    fencedYard?: boolean;
  }
): Building {
  const doorX = def.tileX + Math.floor(def.width / 2);
  const doorY = def.tileY + def.height;

  // Limpa área ao redor da casa e coloca quintal de terra/relva
  for (let dy = -1; dy <= def.height + 2; dy++) {
    for (let dx = -1; dx <= def.width; dx++) {
      const t = getTileFromChunks(chunks, chunkSize, def.tileX + dx, def.tileY + dy);
      if (!t) continue;
      if (t.terrain === 'water' || t.terrain === 'deep_water') continue;
      t.prop = 'none';
      if (dy >= -1 && dy <= def.height + 1 && dx >= -1 && dx <= def.width) {
        if (t.terrain !== 'cobble_plaza' && t.terrain !== 'dirt_road' && t.terrain !== 'bridge') {
          t.terrain = 'grass';
          t.walkable = true;
        }
      }
    }
  }

  // Ocupação sólida do edifício
  for (let dy = 0; dy < def.height; dy++) {
    for (let dx = 0; dx < def.width; dx++) {
      const t = getTileFromChunks(chunks, chunkSize, def.tileX + dx, def.tileY + dy);
      if (!t) continue;
      t.walkable = false;
      t.prop = 'none';
      t.buildingId = def.id;
    }
  }

  // Acesso da porta
  const doorTile = getTileFromChunks(chunks, chunkSize, doorX, doorY);
  if (doorTile && doorTile.terrain !== 'cobble_plaza') {
    doorTile.terrain = 'yard_dirt';
    doorTile.walkable = true;
  }
  const frontTile = getTileFromChunks(chunks, chunkSize, doorX, doorY + 1);
  if (frontTile && frontTile.terrain === 'grass') {
    frontTile.terrain = 'dirt_road';
    frontTile.walkable = true;
  }

  // Vedação de madeira opcional ao lado/trás do quintal (deixando frente aberta)
  if (def.fencedYard) {
    const leftX = def.tileX - 1;
    const rightX = def.tileX + def.width;
    for (let dy = 1; dy < def.height + 1; dy++) {
      const lt = getTileFromChunks(chunks, chunkSize, leftX, def.tileY + dy);
      if (lt && lt.terrain === 'grass' && lt.prop === 'none' && !lt.buildingId) {
        lt.prop = 'fence_v';
        lt.walkable = false;
      }
      const rt = getTileFromChunks(chunks, chunkSize, rightX, def.tileY + dy);
      if (rt && rt.terrain === 'grass' && rt.prop === 'none' && !rt.buildingId) {
        rt.prop = 'fence_v';
        rt.walkable = false;
      }
    }
    const bl = getTileFromChunks(chunks, chunkSize, leftX, def.tileY + def.height + 1);
    if (bl && bl.terrain === 'grass' && bl.prop === 'none') {
      bl.prop = 'fence_h';
      bl.walkable = false;
    }
    const br = getTileFromChunks(chunks, chunkSize, rightX, def.tileY + def.height + 1);
    if (br && br.terrain === 'grass' && br.prop === 'none') {
      br.prop = 'fence_h';
      br.walkable = false;
    }
  }

  const building: Building = {
    id: def.id,
    name: def.name,
    style: def.style,
    settlementId: def.settlementId,
    tileX: def.tileX,
    tileY: def.tileY,
    width: def.width,
    height: def.height,
    doorX,
    doorY,
    roofColor: def.roofColor,
    hasBed: def.hasBed,
    isShop: def.isShop,
    isStable: def.isStable,
    occupants: [],
  };
  buildings.push(building);
  return building;
}

export interface GeneratedWorldData {
  chunks: Record<string, WorldChunk>;
  buildings: Building[];
  resourceNodes: ResourceNode[];
  horses: WorldEntityHorse[];
  boats: WorldEntityBoat[];
  wildlife: WildlifeEntity[];
}

export function generateRegionWorld(seed: number): GeneratedWorldData {
  const { width, height, chunkSize } = WORLD_CONFIG;
  const rng: SeededRng = createRng(seed);
  const chunks: Record<string, WorldChunk> = {};

  const chunksX = Math.ceil(width / chunkSize);
  const chunksY = Math.ceil(height / chunkSize);

  // 1. Inicializar chunks e terreno base (Lago Ashmere, Baía Central, Rios, Montanhas do Norte, Colinas)
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      const tiles: Tile[] = new Array(chunkSize * chunkSize);
      for (let ly = 0; ly < chunkSize; ly++) {
        for (let lx = 0; lx < chunkSize; lx++) {
          const wx = cx * chunkSize + lx;
          const wy = cy * chunkSize + ly;

          const elevNoise = fbm2D(wx * 0.032, wy * 0.032, seed + 11, 4);
          const detailNoise = fbm2D(wx * 0.09, wy * 0.09, seed + 47, 3);
          const flowerNoise = hash2D(wx, wy, seed + 99);

          let terrain: TerrainType = 'grass';
          let elevation = 1;

          // Variação de relva com manchas ricas e flores
          if (detailNoise > 0.62) {
            terrain = 'grass_lush';
          } else if (flowerNoise > 0.92 && detailNoise > 0.42) {
            terrain = 'grass_flower';
          }

          // Passagem de montanha no noroeste e serra a norte
          const northRidge = wy < 18 + Math.sin(wx * 0.07) * 5 + (elevNoise - 0.5) * 14;
          const nwMountain = Math.hypot((wx - 18) * 1.1, wy - 20) < 22 + elevNoise * 8;
          const westHills = wx < 10 + elevNoise * 8;
          const southHighland = wy > 188 + (elevNoise - 0.5) * 10;

          if (northRidge || nwMountain || westHills || southHighland) {
            // Abertura da passagem de montanha em x ~ 42..50, y ~ 0..24
            const inMountainPass = wx >= 40 && wx <= 51 && wy <= 34;
            if (!inMountainPass) {
              if (wy < 10 + elevNoise * 6 || (wx < 10 && wy < 36)) {
                terrain = 'mountain';
                elevation = 3;
              } else {
                terrain = elevNoise > 0.56 ? 'mountain' : 'cliff';
                elevation = terrain === 'mountain' ? 3 : 2;
              }
            }
          }

          // Colinas suaves a norte-leste
          if (terrain === 'grass' || terrain === 'grass_lush') {
            if (elevNoise > 0.72 && Math.hypot(wx - 128, wy - 44) < 20) {
              terrain = 'hill';
              elevation = 2;
            }
          }

          // Grande Lago de Ashmere (oeste / centro-oeste, a oeste da Baía Central)
          const lakeCenterX = 48;
          const lakeCenterY = 112;
          const lakeDistX = (wx - lakeCenterX) / 20;
          const lakeDistY = (wy - lakeCenterY) / 28;
          const lakeR = Math.hypot(lakeDistX, lakeDistY) + (elevNoise - 0.5) * 0.28;
          if (lakeR < 1.0) {
            terrain = lakeR < 0.72 ? 'deep_water' : 'water';
            elevation = 0;
          } else if (lakeR < 1.12 && terrain !== 'mountain') {
            terrain = 'sand';
            elevation = 1;
          }

          // Baía Central na costa leste (suave e contínua, sem barra de areia a cortar o porto!)
          const coveIndent = Math.exp(-Math.pow((wy - 106) / 22, 2)) * 10;
          const bayCurve = 176 - coveIndent + Math.sin(wy * 0.045) * 6 + Math.cos(wy * 0.025) * 4 + (elevNoise - 0.5) * 4;
          if (wx > bayCurve) {
            terrain = wx > bayCurve + 5 ? 'deep_water' : 'water';
            elevation = 0;
          } else if (wx > bayCurve - 2.6 && terrain !== 'mountain' && terrain !== 'cliff') {
            terrain = 'sand';
            elevation = 1;
          }

          // Rio sinuoso Ashbrook: desce do norte, passa perto de Briarford, entra em estuário perto de Alderhaven e desagua na Baía Central
          const riverY = 86 + Math.sin((wx - 60) * 0.045) * 16 + Math.cos(wx * 0.02) * 5;
          if (wx >= 62 && wx <= 185 && Math.abs(wy - riverY) < 2.9 + (wx > 155 ? (wx - 155) * 0.08 : 0)) {
            const dRiver = Math.abs(wy - riverY);
            terrain = dRiver < 1.2 ? 'deep_water' : 'water';
            elevation = 0;
          }

          // Afluente norte para o lago (de Highcairn / serra norte até ao Lago de Ashmere)
          const tribX = 52 + Math.sin(wy * 0.08) * 5;
          if (wy >= 16 && wy <= 92 && Math.abs(wx - tribX) < 1.9) {
            terrain = 'water';
            elevation = 0;
          }

          // Afluente sul a partir de Thornwick
          const southStreamX = 122 + Math.sin(wy * 0.06) * 8;
          if (wy >= 88 && wy <= 190 && Math.abs(wx - southStreamX) < 2.1) {
            terrain = 'water';
            elevation = 0;
          }

          tiles[ly * chunkSize + lx] = {
            terrain,
            prop: 'none',
            elevation,
            regionId: 'floresta_setentrional',
            walkable: isWalkableTerrain(terrain),
            swimmable: isSwimmableTerrain(terrain),
          };
        }
      }
      chunks[chunkKey(cx, cy)] = { cx, cy, size: chunkSize, tiles };
    }
  }

  // 2. Preparar clareiras das povoações e terras sem dono (antes de colocar árvores)
  for (const s of SETTLEMENTS) {
    paintCircle(chunks, chunkSize, s.centerX, s.centerY, s.radius, 'grass');
  }
  for (const u of UNCLAIMED_LANDS) {
    paintCircle(chunks, chunkSize, u.tileX, u.tileY, 7, 'grass_lush');
  }

  // Garantir terra seca para o centro de Alderhaven e Oakhurst
  paintRect(chunks, chunkSize, 138, 92, 28, 22, 'grass');
  paintRect(chunks, chunkSize, 58, 102, 16, 18, 'grass');
  // Garantir que a água do Lago de Ashmere abra uma enseada bonita junto ao cais de Oakhurst
  paintRect(chunks, chunkSize, 48, 108, 14, 10, 'water');
  paintRect(chunks, chunkSize, 44, 109, 6, 8, 'deep_water');
  // Costa natural junto ao porto de Alderhaven: garantir terra firme apenas até x=167 e mar aberto para lá do cais
  for (let y = 96; y <= 116; y++) {
    for (let x = 158; x <= 167; x++) {
      const t = getTileFromChunks(chunks, chunkSize, x, y);
      if (t && (t.terrain === 'water' || t.terrain === 'deep_water')) {
        t.terrain = 'grass';
        t.walkable = true;
        t.swimmable = false;
      }
    }
    for (let x = 170; x <= 198; x++) {
      setTile(chunks, chunkSize, x, y, {
        terrain: x > 175 ? 'deep_water' : 'water',
        walkable: false,
        swimmable: true,
        prop: 'none',
      });
    }
    setTile(chunks, chunkSize, 168, y, { terrain: 'sand', walkable: true, swimmable: false, prop: 'none' });
    setTile(chunks, chunkSize, 169, y, { terrain: 'sand', walkable: true, swimmable: false, prop: 'none' });
  }

  // 3. Estradas principais largas de terra com pontes automáticas sobre rios
  paintRoad(chunks, chunkSize, 152, 102, 106, 74, seed + 1, 1); // Alderhaven <-> Briarford
  paintRoad(chunks, chunkSize, 106, 74, 46, 42, seed + 2, 1);   // Briarford <-> Highcairn
  paintRoad(chunks, chunkSize, 46, 42, 46, 2, seed + 3, 1);     // Highcairn <-> Passagem Norte
  paintRoad(chunks, chunkSize, 106, 74, 66, 112, seed + 4, 1);  // Briarford <-> Oakhurst
  paintRoad(chunks, chunkSize, 66, 112, 98, 152, seed + 5, 1);  // Oakhurst <-> Thornwick
  paintRoad(chunks, chunkSize, 98, 152, 152, 102, seed + 6, 1); // Thornwick <-> Alderhaven
  paintRoad(chunks, chunkSize, 152, 102, 168, 106, seed + 7, 1); // Praça de Alderhaven <-> Porto
  paintRoad(chunks, chunkSize, 152, 102, 118, 126, seed + 8, 1); // Alderhaven <-> Clareira de Mossglen

  // 4. Praça central empedrada de Alderhaven (como na referência visual)
  paintRect(chunks, chunkSize, 145, 96, 14, 11, 'cobble_plaza');
  paintRect(chunks, chunkSize, 148, 107, 8, 3, 'cobble');
  paintRect(chunks, chunkSize, 159, 100, 9, 3, 'cobble');
  setTile(chunks, chunkSize, 152, 101, { terrain: 'cobble_plaza', prop: 'well', walkable: false });
  // Candeeiros e bancas de mercado na praça
  setTile(chunks, chunkSize, 146, 97, { prop: 'lamp', walkable: false });
  setTile(chunks, chunkSize, 157, 97, { prop: 'lamp', walkable: false });
  setTile(chunks, chunkSize, 146, 105, { prop: 'lamp', walkable: false });
  setTile(chunks, chunkSize, 157, 105, { prop: 'lamp', walkable: false });
  setTile(chunks, chunkSize, 146, 100, { prop: 'market_stall_food', walkable: false });
  setTile(chunks, chunkSize, 146, 102, { prop: 'market_stall_cloth', walkable: false });
  setTile(chunks, chunkSize, 156, 102, { prop: 'market_stall_tools', walkable: false });
  setTile(chunks, chunkSize, 151, 97, { prop: 'signpost', walkable: false });

  // Cais portuário de Alderhaven na Baía Central (limpo e direto para águas fundas!)
  for (let x = 168; x <= 179; x++) {
    setTile(chunks, chunkSize, x, 106, { terrain: 'pier', walkable: true, swimmable: false, prop: 'none' });
    setTile(chunks, chunkSize, x, 107, { terrain: 'pier', walkable: true, swimmable: false, prop: 'none' });
  }
  setTile(chunks, chunkSize, 173, 105, { terrain: 'water', prop: 'none', walkable: false, swimmable: true });
  setTile(chunks, chunkSize, 175, 105, { terrain: 'water', prop: 'none', walkable: false, swimmable: true });
  setTile(chunks, chunkSize, 169, 105, { terrain: 'pier', prop: 'crate', walkable: false, swimmable: false });
  setTile(chunks, chunkSize, 170, 105, { terrain: 'pier', prop: 'barrel', walkable: false, swimmable: false });

  // Cais piscatório de Oakhurst no Lago de Ashmere
  for (let x = 51; x <= 60; x++) {
    setTile(chunks, chunkSize, x, 112, { terrain: 'pier', walkable: true, swimmable: false, prop: 'none' });
    setTile(chunks, chunkSize, x, 113, { terrain: 'pier', walkable: true, swimmable: false, prop: 'none' });
  }
  // Pequena praça empedrada nas aldeias
  paintRect(chunks, chunkSize, 64, 110, 5, 5, 'cobble');
  setTile(chunks, chunkSize, 66, 112, { prop: 'signpost', walkable: false });
  paintRect(chunks, chunkSize, 104, 72, 5, 5, 'cobble');
  setTile(chunks, chunkSize, 106, 74, { prop: 'well', walkable: false });
  paintRect(chunks, chunkSize, 96, 150, 5, 5, 'cobble');
  setTile(chunks, chunkSize, 98, 152, { prop: 'well', walkable: false });
  paintRect(chunks, chunkSize, 44, 40, 5, 5, 'cobble');
  setTile(chunks, chunkSize, 46, 42, { prop: 'campfire', walkable: false });

  // 5. Colocar edifícios com telhados distintos e quintais vedados
  const buildings: Building[] = [];

  // ALDERHAVEN (Vila comercial portuária)
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_guildhall', name: 'Casa da Câmara', style: 'guildhall', settlementId: 'alderhaven',
    tileX: 150, tileY: 90, width: 5, height: 3, roofColor: '#2f5878', fencedYard: false,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_inn', name: 'Estalagem do Javali Cinzento', style: 'inn', settlementId: 'alderhaven',
    tileX: 158, tileY: 92, width: 4, height: 3, roofColor: '#9e4532', hasBed: true, isShop: true, fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_smithy', name: 'Forja de Stonebridge', style: 'smithy', settlementId: 'alderhaven',
    tileX: 139, tileY: 95, width: 4, height: 3, roofColor: '#4c4641', isShop: true, fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_chapel', name: 'Capela da Luz Serena', style: 'chapel', settlementId: 'alderhaven',
    tileX: 139, tileY: 103, width: 4, height: 4, roofColor: '#3f5166', fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_stable', name: 'Cavalariça do Porto', style: 'stable', settlementId: 'alderhaven',
    tileX: 161, tileY: 104, width: 4, height: 3, roofColor: '#7a5a32', isStable: true, fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_warehouse', name: 'Armazém do Cais', style: 'warehouse', settlementId: 'alderhaven',
    tileX: 162, tileY: 98, width: 4, height: 2, roofColor: '#5c4b3a',
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_house1', name: 'Casa dos Millward', style: 'cottage_blue', settlementId: 'alderhaven',
    tileX: 145, tileY: 111, width: 3, height: 2, roofColor: '#3b6485', fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_house2', name: 'Casa dos Fairbrook', style: 'cottage_red', settlementId: 'alderhaven',
    tileX: 151, tileY: 111, width: 3, height: 2, roofColor: '#9e4736', fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'ald_house3', name: 'Casa dos Cooper', style: 'cottage_timber', settlementId: 'alderhaven',
    tileX: 157, tileY: 111, width: 3, height: 2, roofColor: '#694a31', fencedYard: true,
  });

  // OAKHURST (Aldeia piscatória à beira do Lago de Ashmere)
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'oak_fisher', name: 'Cabana de Pesca de Oakhurst', style: 'fisher_hut', settlementId: 'oakhurst',
    tileX: 60, tileY: 106, width: 3, height: 2, roofColor: '#4e798c', isShop: true, fencedYard: false,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'oak_inn', name: 'Taberna da Truta Prateada', style: 'cottage_timber', settlementId: 'oakhurst',
    tileX: 69, tileY: 107, width: 4, height: 3, roofColor: '#8c5332', hasBed: true, fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'oak_house1', name: 'Casa dos Oakley', style: 'cottage_blue', settlementId: 'oakhurst',
    tileX: 62, tileY: 116, width: 3, height: 2, roofColor: '#3f6985', fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'oak_house2', name: 'Casa dos Fletcher', style: 'cottage_thatch', settlementId: 'oakhurst',
    tileX: 68, tileY: 116, width: 3, height: 2, roofColor: '#a6894d', fencedYard: true,
  });

  // BRIARFORD (Aldeia do vau e ponte no Rio Ashbrook)
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'bri_manor', name: 'Solar de Ashford', style: 'cottage_red', settlementId: 'briarford',
    tileX: 102, tileY: 66, width: 4, height: 3, roofColor: '#874434', hasBed: true, fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'bri_stable', name: 'Estábulo da Ponte', style: 'stable', settlementId: 'briarford',
    tileX: 110, tileY: 68, width: 4, height: 2, roofColor: '#7a5a32', isStable: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'bri_house1', name: 'Casa dos Tanner', style: 'cottage_thatch', settlementId: 'briarford',
    tileX: 98, tileY: 75, width: 3, height: 2, roofColor: '#a6894d', fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'bri_house2', name: 'Casa dos Bramble', style: 'cottage_timber', settlementId: 'briarford',
    tileX: 110, tileY: 76, width: 3, height: 2, roofColor: '#694a31', fencedYard: true,
  });

  // THORNWICK (Aldeia agrícola fértil a sul)
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'tho_manor', name: 'Quinta de Thornwell', style: 'cottage_timber', settlementId: 'thornwick',
    tileX: 92, tileY: 144, width: 4, height: 3, roofColor: '#3f6a3c', hasBed: true, fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'tho_mill', name: 'Moinho de Greenfield', style: 'windmill', settlementId: 'thornwick',
    tileX: 102, tileY: 145, width: 3, height: 3, roofColor: '#9c7f49',
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'tho_house1', name: 'Casa dos Shepherd', style: 'cottage_thatch', settlementId: 'thornwick',
    tileX: 90, tileY: 155, width: 3, height: 2, roofColor: '#a6894d', fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'tho_house2', name: 'Casa dos Hartwell', style: 'cottage_red', settlementId: 'thornwick',
    tileX: 102, tileY: 155, width: 3, height: 2, roofColor: '#964935', fencedYard: true,
  });
  // Campos agrícolas cultivados em Thornwick
  paintRect(chunks, chunkSize, 83, 146, 6, 5, 'farm_soil', 'crops');
  paintRect(chunks, chunkSize, 108, 148, 6, 5, 'farm_soil', 'crops');
  paintRect(chunks, chunkSize, 134, 109, 4, 4, 'farm_soil', 'crops');

  // HIGHCAIRN (Aldeia junto à passagem de montanha norte)
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'hig_tower', name: 'Torre de Vigia Blackwood', style: 'watchtower', settlementId: 'highcairn',
    tileX: 40, tileY: 36, width: 3, height: 3, roofColor: '#3a3f47',
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'hig_house1', name: 'Casa dos Dunmore', style: 'cottage_timber', settlementId: 'highcairn',
    tileX: 50, tileY: 36, width: 3, height: 2, roofColor: '#5c4b3a', fencedYard: true,
  });
  placeBuilding(chunks, chunkSize, buildings, {
    id: 'hig_house2', name: 'Casa dos Crowley', style: 'cottage_blue', settlementId: 'highcairn',
    tileX: 49, tileY: 44, width: 3, height: 2, roofColor: '#3c556e', hasBed: true, fencedYard: true,
  });

  // 6. Povoar florestas densas (verdes, pinheiros, bétulas, árvores floridas), rochedos e bagas
  const resourceNodes: ResourceNode[] = [];
  let nodeIdx = 1;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const tile = getTileFromChunks(chunks, chunkSize, x, y);
      if (!tile || !tile.walkable || tile.buildingId || tile.prop !== 'none') continue;
      if (
        tile.terrain !== 'grass' &&
        tile.terrain !== 'grass_lush' &&
        tile.terrain !== 'grass_flower' &&
        tile.terrain !== 'hill'
      ) {
        continue;
      }

      // Evitar obstruir o centro imediato das povoações
      const nearSettlementCore = SETTLEMENTS.some((s) => Math.hypot(x - s.centerX, y - s.centerY) < 8);
      if (nearSettlementCore) {
        if (rng.chance(0.06)) {
          tile.prop = rng.chance(0.5) ? 'flowers_red' : 'flowers_yellow';
        }
        continue;
      }

      const forestNoise = fbm2D(x * 0.08, y * 0.08, seed + 303, 3);
      const r = rng.next();

      // Nas colinas e perto de Highcairn, mais pedra e ferro
      if (tile.terrain === 'hill' || Math.hypot(x - 46, y - 42) < 22) {
        if (r < 0.075) {
          tile.prop = r < 0.022 ? 'rock_iron' : 'rock_large';
          tile.walkable = false;
          resourceNodes.push({
            id: `res_${nodeIdx++}`,
            kind: tile.prop === 'rock_iron' ? 'iron' : 'stone',
            tileX: x,
            tileY: y,
            remaining: 4,
            maxAmount: 4,
            respawnDay: 0,
          });
          continue;
        }
      }

      // Bosques de árvores enquadrando clareiras
      if (forestNoise > 0.44 && r < (tile.terrain === 'grass_lush' ? 0.24 : 0.16)) {
        const treePick = rng.next();
        if (y < 60 && treePick < 0.65) {
          tile.prop = 'tree_pine';
        } else if (treePick < 0.16) {
          tile.prop = 'tree_blossom';
        } else if (treePick < 0.34) {
          tile.prop = 'tree_birch';
        } else if (treePick < 0.65) {
          tile.prop = 'tree_oak';
        } else {
          tile.prop = 'tree_pine';
        }
        tile.walkable = false;
        resourceNodes.push({
          id: `res_${nodeIdx++}`,
          kind: 'wood',
          tileX: x,
          tileY: y,
          remaining: 4,
          maxAmount: 4,
          respawnDay: 0,
        });
      } else if (r < 0.018) {
        tile.prop = rng.chance(0.35) ? 'rock_large' : 'rock_small';
        tile.walkable = false;
        resourceNodes.push({
          id: `res_${nodeIdx++}`,
          kind: 'stone',
          tileX: x,
          tileY: y,
          remaining: 3,
          maxAmount: 3,
          respawnDay: 0,
        });
      } else if (r < 0.036) {
        tile.prop = rng.chance(0.45) ? 'bush_berry' : 'bush';
        if (tile.prop === 'bush_berry') {
          resourceNodes.push({
            id: `res_${nodeIdx++}`,
            kind: 'berries',
            tileX: x,
            tileY: y,
            remaining: 3,
            maxAmount: 3,
            respawnDay: 0,
          });
        }
      } else if (r < 0.065) {
        tile.prop = rng.chance(0.5) ? 'flowers_red' : 'flowers_yellow';
      }
    }
  }

  // Garantir árvores e rochas de fácil acesso perto da estrada fora de Alderhaven para recolha imediata
  const starterNodes: Array<{ x: number; y: number; prop: PropType; kind: ResourceNode['kind'] }> = [
    { x: 141, y: 112, prop: 'tree_oak', kind: 'wood' },
    { x: 143, y: 115, prop: 'tree_blossom', kind: 'wood' },
    { x: 137, y: 108, prop: 'tree_birch', kind: 'wood' },
    { x: 136, y: 101, prop: 'rock_large', kind: 'stone' },
    { x: 138, y: 100, prop: 'rock_small', kind: 'stone' },
    { x: 148, y: 118, prop: 'bush_berry', kind: 'berries' },
    { x: 162, y: 115, prop: 'tree_pine', kind: 'wood' },
    { x: 165, y: 113, prop: 'rock_large', kind: 'stone' },
  ];
  for (const sn of starterNodes) {
    const t = getTileFromChunks(chunks, chunkSize, sn.x, sn.y);
    if (t && t.terrain !== 'dirt_road' && t.terrain !== 'cobble_plaza' && !t.buildingId) {
      t.prop = sn.prop;
      t.walkable = sn.prop === 'bush_berry';
      resourceNodes.push({
        id: `res_starter_${nodeIdx++}`,
        kind: sn.kind,
        tileX: sn.x,
        tileY: sn.y,
        remaining: 4,
        maxAmount: 4,
        respawnDay: 0,
      });
    }
  }

  // 7. Cavalos disponíveis no estábulo de Alderhaven e Briarford
  const horses: WorldEntityHorse[] = [
    {
      id: 'horse_1',
      name: 'Corcel Baio',
      x: 160.5,
      y: 108.5,
      facing: 'left',
      color: 'baio',
      ownedByPlayer: false,
      price: 85,
      settlementId: 'alderhaven',
    },
    {
      id: 'horse_2',
      name: 'Égua Castanha',
      x: 163.2,
      y: 109.2,
      facing: 'down',
      color: 'castanho',
      ownedByPlayer: false,
      price: 95,
      settlementId: 'alderhaven',
    },
    {
      id: 'horse_3',
      name: 'Garanhão Negro',
      x: 111.5,
      y: 72.2,
      facing: 'right',
      color: 'negro',
      ownedByPlayer: false,
      price: 110,
      settlementId: 'briarford',
    },
  ];

  // 8. Barcos a remos no Lago de Ashmere (Oakhurst) e no Porto de Alderhaven (Baía Central)
  const boats: WorldEntityBoat[] = [
    {
      id: 'boat_lake_1',
      name: 'Barca de Freixo',
      x: 50.5,
      y: 112.5,
      facing: 'left',
      kind: 'barco_remos',
      waterBody: 'lago',
      mooredX: 50.5,
      mooredY: 112.5,
    },
    {
      id: 'boat_lake_2',
      name: 'Bote do Lago',
      x: 52.5,
      y: 115.2,
      facing: 'left',
      kind: 'barco_remos',
      waterBody: 'lago',
      mooredX: 52.5,
      mooredY: 115.2,
    },
    {
      id: 'boat_bay_1',
      name: 'Bote da Baía',
      x: 179.5,
      y: 106.5,
      facing: 'right',
      kind: 'barco_remos',
      waterBody: 'baia',
      mooredX: 179.5,
      mooredY: 106.5,
    },
  ];

  // 9. Fauna / caça nas clareiras e bosques da Floresta Setentrional
  const wildlife: WildlifeEntity[] = [];
  const wildlifeSpots: Array<{ x: number; y: number; kind: WildlifeEntity['kind'] }> = [
    { x: 132, y: 116, kind: 'veado' },
    { x: 126, y: 124, kind: 'veado' },
    { x: 118, y: 132, kind: 'coelho' },
    { x: 124, y: 104, kind: 'coelho' },
    { x: 84, y: 102, kind: 'veado' },
    { x: 80, y: 128, kind: 'javali' },
    { x: 74, y: 88, kind: 'veado' },
    { x: 114, y: 58, kind: 'veado' },
    { x: 136, y: 74, kind: 'coelho' },
    { x: 64, y: 60, kind: 'javali' },
    { x: 142, y: 136, kind: 'veado' },
    { x: 106, y: 122, kind: 'veado' },
    { x: 92, y: 132, kind: 'coelho' },
    { x: 58, y: 136, kind: 'veado' },
    { x: 74, y: 46, kind: 'javali' },
    { x: 158, y: 64, kind: 'veado' },
  ];
  wildlifeSpots.forEach((spot, i) => {
    const t = getTileFromChunks(chunks, chunkSize, spot.x, spot.y);
    if (!t || !t.walkable) return;
    const maxHp = spot.kind === 'javali' ? 3 : spot.kind === 'veado' ? 2 : 1;
    wildlife.push({
      id: `wild_${i + 1}`,
      kind: spot.kind,
      x: spot.x + 0.5,
      y: spot.y + 0.5,
      homeX: spot.x + 0.5,
      homeY: spot.y + 0.5,
      facing: rng.pick(['left', 'right', 'up', 'down']),
      hp: maxHp,
      maxHp,
      fleeing: false,
      stateTimer: rng.float(1, 4),
      alive: true,
      respawnDay: 0,
    });
  });

  return { chunks, buildings, resourceNodes, horses, boats, wildlife };
}
