import type { Appearance, BuildingStyle, Direction, Season } from '../../../sim/types';

export interface SeasonPalette {
  grassBase: string;
  grassLight: string;
  grassDark: string;
  grassLush: string;
  tuft: string;
  flowerA: string;
  flowerB: string;
  roadBase: string;
  roadEdge: string;
  roadSpeck: string;
  waterShallow: string;
  waterDeep: string;
  waterFoam: string;
  oakTop: string;
  oakMid: string;
  oakDark: string;
  pineTop: string;
  pineMid: string;
  pineDark: string;
  blossomTop: string;
  blossomMid: string;
  blossomDark: string;
  birchTop: string;
  birchMid: string;
  birchDark: string;
  roofFrost: string | null;
}

export const SEASON_PALETTES: Record<Season, SeasonPalette> = {
  primavera: {
    grassBase: '#58a846',
    grassLight: '#6bc254',
    grassDark: '#3f8432',
    grassLush: '#469439',
    tuft: '#2d6a24',
    flowerA: '#f48fb1',
    flowerB: '#fff3a8',
    roadBase: '#d8ab5b',
    roadEdge: '#b8883e',
    roadSpeck: '#e8c47d',
    waterShallow: '#3d99d4',
    waterDeep: '#246da8',
    waterFoam: '#9be0ff',
    oakTop: '#56b54b',
    oakMid: '#378831',
    oakDark: '#1f5920',
    pineTop: '#2e7d47',
    pineMid: '#1e5c33',
    pineDark: '#123b20',
    blossomTop: '#f5a9d0',
    blossomMid: '#de78ad',
    blossomDark: '#ab4e7c',
    birchTop: '#8ad457',
    birchMid: '#63ab39',
    birchDark: '#3d7522',
    roofFrost: null,
  },
  verao: {
    grassBase: '#4da03a',
    grassLight: '#63b848',
    grassDark: '#357828',
    grassLush: '#3e8c2f',
    tuft: '#245e1c',
    flowerA: '#ffe066',
    flowerB: '#ff8a65',
    roadBase: '#deb260',
    roadEdge: '#be8f3f',
    roadSpeck: '#f0cc81',
    waterShallow: '#3498db',
    waterDeep: '#1d669e',
    waterFoam: '#a6e4ff',
    oakTop: '#4aa83e',
    oakMid: '#2e7c26',
    oakDark: '#194f15',
    pineTop: '#297040',
    pineMid: '#1b522d',
    pineDark: '#0f331c',
    blossomTop: '#6ec454',
    blossomMid: '#489634',
    blossomDark: '#2c661e',
    birchTop: '#7cc74a',
    birchMid: '#559c2e',
    birchDark: '#34691a',
    roofFrost: null,
  },
  outono: {
    grassBase: '#8ca142',
    grassLight: '#a6b550',
    grassDark: '#697a2d',
    grassLush: '#788c34',
    tuft: '#526120',
    flowerA: '#e67e22',
    flowerB: '#f1c40f',
    roadBase: '#c7974f',
    roadEdge: '#a17335',
    roadSpeck: '#dab170',
    waterShallow: '#3a86b5',
    waterDeep: '#245e85',
    waterFoam: '#94cee8',
    oakTop: '#d98a2b',
    oakMid: '#b55d1d',
    oakDark: '#7a3510',
    pineTop: '#316e42',
    pineMid: '#214f2e',
    pineDark: '#13301c',
    blossomTop: '#e06746',
    blossomMid: '#b84228',
    blossomDark: '#7d2817',
    birchTop: '#ebcb4d',
    birchMid: '#c49d27',
    birchDark: '#876714',
    roofFrost: null,
  },
  inverno: {
    grassBase: '#c7d9de',
    grassLight: '#ddebf0',
    grassDark: '#9fb8c2',
    grassLush: '#b4cbd4',
    tuft: '#7f9ba8',
    flowerA: '#e8f4f8',
    flowerB: '#b0d4e3',
    roadBase: '#b8a993',
    roadEdge: '#948671',
    roadSpeck: '#d9d0c1',
    waterShallow: '#5897ba',
    waterDeep: '#356a8c',
    waterFoam: '#d6f0ff',
    oakTop: '#a8b8b0',
    oakMid: '#7d8e8a',
    oakDark: '#4f5e5c',
    pineTop: '#c4dce0',
    pineMid: '#3f6e5c',
    pineDark: '#1f4236',
    blossomTop: '#dcebf0',
    blossomMid: '#9eb6bf',
    blossomDark: '#69808a',
    birchTop: '#d2dee0',
    birchMid: '#9babb0',
    birchDark: '#69787d',
    roofFrost: 'rgba(235, 245, 250, 0.72)',
  },
};

function hash(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/**
 * Desenha um sprite pixel-art animado de personagem em 4 direções num canvas 2D.
 * Partilhado entre o pré-visualizador da Criação de Personagem e o mundo Phaser!
 */
export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  appearance: Appearance,
  facing: Direction,
  walkPhase: number, // 0 parado, 1..3 passo
  scale = 1,
  ox = 0,
  oy = 0
): void {
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(ox + x * scale),
      Math.round(oy + y * scale),
      Math.round(w * scale),
      Math.round(h * scale)
    );
  };

  const widthBonus = appearance.build === 'robusta' ? 1 : appearance.build === 'esguia' ? -1 : 0;
  const heightShift = appearance.height === 'alta' ? -1 : appearance.height === 'baixa' ? 1 : 0;
  const bob = walkPhase % 2 === 1 ? -1 : 0;
  const legShift = walkPhase === 1 ? 1.5 : walkPhase === 3 ? -1.5 : 0;

  const baseY = heightShift + bob;

  // Sombra no chão
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(ox + 16 * scale, oy + 29 * scale, (7 + widthBonus) * scale, 3 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Botas / pernas
  const bootColor = '#3a2618';
  const trouserColor = '#4a4035';
  if (facing === 'left' || facing === 'right') {
    px(13 + legShift, 22 + baseY, 4, 4, trouserColor);
    px(13 + legShift, 26 + baseY, 5, 3, bootColor);
    px(15 - legShift, 22 + baseY, 4, 4, trouserColor);
    px(14 - legShift, 26 + baseY, 5, 3, bootColor);
  } else {
    px(11, 22 + baseY + (walkPhase === 1 ? -1 : 0), 4, 4, trouserColor);
    px(11, 26 + baseY + (walkPhase === 1 ? -1 : 0), 4, 3, bootColor);
    px(17, 22 + baseY + (walkPhase === 3 ? -1 : 0), 4, 4, trouserColor);
    px(17, 26 + baseY + (walkPhase === 3 ? -1 : 0), 4, 3, bootColor);
  }

  // Corpo / túnica medieval com contorno escuro
  const bodyW = 12 + widthBonus * 2;
  const bodyX = 16 - bodyW / 2;
  px(bodyX - 1, 13 + baseY, bodyW + 2, 11, '#1e1610'); // contorno
  px(bodyX, 14 + baseY, bodyW, 9, appearance.outfitColor);
  // Cinto de couro e fivela de latão
  px(bodyX, 19 + baseY, bodyW, 2, '#47301e');
  px(15, 19 + baseY, 2, 2, '#d4af37');
  // Destaque nos ombros
  px(bodyX + 1, 14 + baseY, bodyW - 2, 2, 'rgba(255,255,255,0.16)');

  // Manto/gola variando com outfitStyle
  if (appearance.outfitStyle === 1) {
    px(bodyX - 1, 14 + baseY, 2, 8, '#382a20');
    px(bodyX + bodyW - 1, 14 + baseY, 2, 8, '#382a20');
  } else if (appearance.outfitStyle === 2) {
    px(14, 14 + baseY, 4, 5, '#dfd3b6');
  } else if (appearance.outfitStyle === 3) {
    px(bodyX, 14 + baseY, bodyW, 2, '#c7a45e');
  }

  // Mãos
  const armSwing = walkPhase === 1 ? -1 : walkPhase === 3 ? 1 : 0;
  if (facing === 'down' || facing === 'up') {
    px(bodyX - 2, 15 + baseY + armSwing, 2, 5, appearance.outfitColor);
    px(bodyX - 2, 20 + baseY + armSwing, 2, 2, appearance.skinTone);
    px(bodyX + bodyW, 15 + baseY - armSwing, 2, 5, appearance.outfitColor);
    px(bodyX + bodyW, 20 + baseY - armSwing, 2, 2, appearance.skinTone);
  } else if (facing === 'left') {
    px(14 + armSwing, 16 + baseY, 3, 5, appearance.outfitColor);
    px(13 + armSwing, 20 + baseY, 3, 2, appearance.skinTone);
  } else {
    px(15 - armSwing, 16 + baseY, 3, 5, appearance.outfitColor);
    px(16 - armSwing, 20 + baseY, 3, 2, appearance.skinTone);
  }

  // Cabeça
  px(10, 4 + baseY, 12, 11, '#1e1610'); // contorno
  px(11, 5 + baseY, 10, 9, appearance.skinTone);

  // Olhos e expressão (exceto de costas)
  if (facing === 'down') {
    px(12, 9 + baseY, 2, 2, '#ffffff');
    px(13, 9 + baseY, 1, 2, appearance.eyeColor);
    px(18, 9 + baseY, 2, 2, '#ffffff');
    px(18, 9 + baseY, 1, 2, appearance.eyeColor);
    // Rubor ligeiro
    px(11, 11 + baseY, 2, 1, 'rgba(200,90,70,0.32)');
    px(19, 11 + baseY, 2, 1, 'rgba(200,90,70,0.32)');
    // Boca
    px(15, 12 + baseY, 2, 1, '#784839');
  } else if (facing === 'left') {
    px(12, 9 + baseY, 2, 2, '#ffffff');
    px(12, 9 + baseY, 1, 2, appearance.eyeColor);
    px(11, 12 + baseY, 2, 1, '#784839');
  } else if (facing === 'right') {
    px(18, 9 + baseY, 2, 2, '#ffffff');
    px(19, 9 + baseY, 1, 2, appearance.eyeColor);
    px(19, 12 + baseY, 2, 1, '#784839');
  }

  // Barba (homens)
  if (appearance.sex === 'masculino' && appearance.beardStyle > 0 && facing !== 'up') {
    if (appearance.beardStyle === 1) {
      px(12, 12 + baseY, 8, 2, appearance.hairColor);
    } else if (appearance.beardStyle === 2) {
      px(11, 11 + baseY, 10, 4, appearance.hairColor);
    } else {
      px(13, 12 + baseY, 6, 5, appearance.hairColor);
    }
  }

  // Cabelo
  if (appearance.hairStyle === 0) {
    // Curto medieval
    px(10, 3 + baseY, 12, 4, appearance.hairColor);
    if (facing === 'up') px(10, 5 + baseY, 12, 7, appearance.hairColor);
  } else if (appearance.hairStyle === 1) {
    // Franja cheia
    px(10, 3 + baseY, 12, 4, appearance.hairColor);
    px(10, 6 + baseY, 2, 4, appearance.hairColor);
    px(20, 6 + baseY, 2, 4, appearance.hairColor);
    if (facing === 'up') px(10, 5 + baseY, 12, 9, appearance.hairColor);
  } else if (appearance.hairStyle === 2) {
    // Comprido / trançado
    px(10, 3 + baseY, 12, 4, appearance.hairColor);
    px(9, 6 + baseY, 3, 9, appearance.hairColor);
    px(20, 6 + baseY, 3, 9, appearance.hairColor);
    if (facing === 'up') px(9, 5 + baseY, 14, 11, appearance.hairColor);
  } else if (appearance.hairStyle === 3) {
    // Gorro medieval
    px(10, 2 + baseY, 12, 5, '#59422c');
    px(9, 5 + baseY, 14, 2, '#3d2c1c');
    if (facing === 'up') px(10, 7 + baseY, 12, 5, appearance.hairColor);
  } else {
    // Ondulado nobre
    px(9, 3 + baseY, 14, 5, appearance.hairColor);
    px(9, 7 + baseY, 3, 6, appearance.hairColor);
    px(20, 7 + baseY, 3, 6, appearance.hairColor);
    if (facing === 'up') px(9, 5 + baseY, 14, 10, appearance.hairColor);
  }
}

/**
 * Gera um canvas 32x32 para um terreno específico na estação pedida.
 */
export function createTerrainTileCanvas(
  terrain: string,
  season: Season,
  variant = 0
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const p = SEASON_PALETTES[season];

  const fillSpeckles = (count: number, color: string, size = 2) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const rx = Math.floor(hash(i + variant * 17, 13) * 30);
      const ry = Math.floor(hash(i + variant * 29, 7) * 30);
      ctx.fillRect(rx, ry, size, size);
    }
  };

  switch (terrain) {
    case 'grass':
      ctx.fillStyle = p.grassBase;
      ctx.fillRect(0, 0, 32, 32);
      fillSpeckles(16, p.grassLight, 2);
      fillSpeckles(10, p.grassDark, 2);
      if (variant % 2 === 0) {
        ctx.fillStyle = p.tuft;
        ctx.fillRect(6, 12, 2, 4);
        ctx.fillRect(8, 13, 2, 3);
        ctx.fillRect(22, 22, 2, 4);
      }
      break;
    case 'grass_lush':
      ctx.fillStyle = p.grassLush;
      ctx.fillRect(0, 0, 32, 32);
      fillSpeckles(18, p.grassDark, 2);
      fillSpeckles(12, p.grassLight, 2);
      ctx.fillStyle = p.tuft;
      ctx.fillRect(5, 8, 2, 5);
      ctx.fillRect(19, 14, 2, 5);
      ctx.fillRect(12, 24, 2, 4);
      break;
    case 'grass_flower':
      ctx.fillStyle = p.grassBase;
      ctx.fillRect(0, 0, 32, 32);
      fillSpeckles(12, p.grassLight, 2);
      ctx.fillStyle = p.flowerA;
      ctx.fillRect(6, 7, 3, 3);
      ctx.fillRect(21, 18, 3, 3);
      ctx.fillStyle = p.flowerB;
      ctx.fillRect(14, 23, 3, 3);
      ctx.fillRect(24, 6, 2, 2);
      break;
    case 'dirt_road':
      ctx.fillStyle = p.roadBase;
      ctx.fillRect(0, 0, 32, 32);
      fillSpeckles(18, p.roadSpeck, 2);
      fillSpeckles(10, p.roadEdge, 2);
      break;
    case 'yard_dirt':
      ctx.fillStyle = '#c49b5c';
      ctx.fillRect(0, 0, 32, 32);
      fillSpeckles(14, '#ab8144', 2);
      fillSpeckles(8, '#dab578', 2);
      break;
    case 'cobble':
    case 'cobble_plaza': {
      ctx.fillStyle = terrain === 'cobble_plaza' ? '#9c9388' : '#8d857b';
      ctx.fillRect(0, 0, 32, 32);
      const mortar = '#635c54';
      const stoneA = terrain === 'cobble_plaza' ? '#b0a698' : '#9e958a';
      const stoneB = '#a3998b';
      ctx.fillStyle = mortar;
      for (let row = 0; row < 4; row++) {
        const y = row * 8;
        ctx.fillRect(0, y, 32, 1);
        const offset = (row % 2) * 5;
        for (let col = 0; col < 4; col++) {
          const x = (col * 10 + offset) % 32;
          ctx.fillStyle = (row + col) % 2 === 0 ? stoneA : stoneB;
          ctx.fillRect(x + 1, y + 1, 8, 6);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(x + 1, y + 1, 8, 1);
          ctx.fillStyle = mortar;
        }
      }
      if (season === 'inverno') {
        fillSpeckles(8, 'rgba(240,248,252,0.5)', 2);
      }
      break;
    }
    case 'sand':
      ctx.fillStyle = season === 'inverno' ? '#c8cfd1' : '#e6cc8a';
      ctx.fillRect(0, 0, 32, 32);
      fillSpeckles(14, season === 'inverno' ? '#b3bec2' : '#d1b26b', 2);
      fillSpeckles(8, season === 'inverno' ? '#e3ecef' : '#f2dfaa', 2);
      break;
    case 'water':
      ctx.fillStyle = p.waterShallow;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = p.waterFoam;
      ctx.fillRect(4 + (variant * 5) % 18, 9, 8, 2);
      ctx.fillRect(14 - (variant * 3) % 10, 22, 7, 2);
      break;
    case 'deep_water':
      ctx.fillStyle = p.waterDeep;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = p.waterShallow;
      ctx.fillRect(6 + (variant * 4) % 16, 12, 9, 2);
      ctx.fillRect(12 + (variant * 6) % 12, 24, 6, 2);
      break;
    case 'bridge':
    case 'pier':
      ctx.fillStyle = terrain === 'bridge' ? '#8c6138' : '#7a5430';
      ctx.fillRect(0, 0, 32, 32);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#9e7042' : '#855c34';
        ctx.fillRect(0, i * 8, 32, 7);
        ctx.fillStyle = '#472f19';
        ctx.fillRect(0, i * 8 + 7, 32, 1);
        ctx.fillRect(5, i * 8 + 2, 2, 2);
        ctx.fillRect(25, i * 8 + 2, 2, 2);
      }
      if (terrain === 'bridge') {
        ctx.fillStyle = '#5c3c1f';
        ctx.fillRect(0, 0, 32, 3);
        ctx.fillRect(0, 29, 32, 3);
      }
      break;
    case 'cliff':
      ctx.fillStyle = '#755331';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#593e23';
      ctx.fillRect(0, 12, 32, 20);
      ctx.fillStyle = p.grassBase;
      ctx.fillRect(0, 0, 32, 8);
      ctx.fillStyle = '#8f6942';
      ctx.fillRect(3, 14, 10, 6);
      ctx.fillRect(18, 18, 11, 7);
      if (season === 'inverno') {
        ctx.fillStyle = 'rgba(240,248,255,0.6)';
        ctx.fillRect(0, 0, 32, 4);
      }
      break;
    case 'cliff_stairs':
      ctx.fillStyle = '#755331';
      ctx.fillRect(0, 0, 32, 32);
      for (let y = 0; y < 32; y += 6) {
        ctx.fillStyle = '#b08652';
        ctx.fillRect(4, y, 24, 5);
        ctx.fillStyle = '#5e4324';
        ctx.fillRect(4, y + 5, 24, 1);
      }
      ctx.fillStyle = '#4f361c';
      ctx.fillRect(2, 0, 3, 32);
      ctx.fillRect(27, 0, 3, 32);
      break;
    case 'hill':
      ctx.fillStyle = p.grassDark;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = p.grassBase;
      ctx.fillRect(2, 2, 28, 22);
      fillSpeckles(12, p.grassLight, 2);
      break;
    case 'mountain':
      ctx.fillStyle = '#595552';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#78736e';
      ctx.beginPath();
      ctx.moveTo(2, 30);
      ctx.lineTo(16, 4);
      ctx.lineTo(30, 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = season === 'inverno' ? '#eef5f7' : '#d6d2cc';
      ctx.beginPath();
      ctx.moveTo(11, 13);
      ctx.lineTo(16, 4);
      ctx.lineTo(21, 13);
      ctx.closePath();
      ctx.fill();
      break;
    case 'farm_soil':
      ctx.fillStyle = '#6e4c2e';
      ctx.fillRect(0, 0, 32, 32);
      for (let y = 2; y < 32; y += 6) {
        ctx.fillStyle = '#543820';
        ctx.fillRect(2, y, 28, 2);
        ctx.fillStyle = '#825c39';
        ctx.fillRect(2, y + 2, 28, 2);
      }
      break;
    default:
      ctx.fillStyle = p.grassBase;
      ctx.fillRect(0, 0, 32, 32);
  }
  return c;
}

/**
 * Desenha um edifício medieval com telhado, porta, janelas ilumináveis e chaminé.
 */
export function drawMedievalBuilding(
  ctx: CanvasRenderingContext2D,
  style: BuildingStyle,
  wTiles: number,
  hTiles: number,
  roofColor: string,
  season: Season,
  nightGlow = 0
): void {
  const w = wTiles * 32;
  const h = hTiles * 32;
  const wallH = Math.round(h * 0.56);
  const roofH = h - wallH;

  // Sombra base
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(4, h - 4, w - 2, 10);

  // Paredes (variadas por estilo)
  let wallColor = '#e3d6be';
  if (style === 'smithy' || style === 'watchtower') wallColor = '#8d877f';
  else if (style === 'chapel') wallColor = '#cfc7b8';
  else if (style === 'stable' || style === 'warehouse') wallColor = '#9c7852';
  else if (style === 'cottage_timber' || style === 'inn') wallColor = '#dfd1b4';

  ctx.fillStyle = '#241a12';
  ctx.fillRect(2, roofH - 2, w - 4, wallH + 4);
  ctx.fillStyle = wallColor;
  ctx.fillRect(4, roofH, w - 8, wallH);

  // Base em pedra
  ctx.fillStyle = '#6e6963';
  ctx.fillRect(4, h - 10, w - 8, 10);

  // Entramado de madeira medieval (enxaimel)
  if (style !== 'smithy' && style !== 'watchtower') {
    ctx.fillStyle = '#4d3621';
    ctx.fillRect(4, roofH, 4, wallH);
    ctx.fillRect(w - 8, roofH, 4, wallH);
    ctx.fillRect(4, roofH + Math.floor(wallH * 0.45), w - 8, 3);
    if (wTiles >= 4) {
      ctx.fillRect(Math.floor(w / 2) - 1, roofH, 3, wallH);
    }
  }

  // Telhado com textura de telhas/palha
  ctx.fillStyle = '#1f160f';
  ctx.fillRect(0, 0, w, roofH + 4);
  ctx.fillStyle = roofColor;
  ctx.fillRect(2, 4, w - 4, roofH - 2);
  // Sombra da cumeeira
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(2, 4, w - 4, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(2, roofH - 6, w - 4, 8);
  // Linhas de telhas
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 10; y < roofH; y += 7) {
    ctx.fillRect(2, y, w - 4, 1);
  }
  // Neve nos telhados no inverno
  if (season === 'inverno') {
    ctx.fillStyle = 'rgba(235,245,252,0.82)';
    ctx.fillRect(2, 4, w - 4, Math.floor(roofH * 0.46));
    ctx.fillRect(4, roofH - 4, w - 8, 3);
  }

  // Chaminé de pedra
  if (style !== 'stable' && style !== 'warehouse' && style !== 'windmill') {
    ctx.fillStyle = '#5c5852';
    ctx.fillRect(w - 22, 0, 12, 16);
    ctx.fillStyle = '#3d3935';
    ctx.fillRect(w - 24, 0, 16, 4);
  }

  // Porta central de madeira
  const doorW = 16;
  const doorH = 22;
  const doorX = Math.floor(w / 2) - doorW / 2;
  const doorY = h - doorH;
  ctx.fillStyle = '#291b10';
  ctx.fillRect(doorX - 2, doorY - 2, doorW + 4, doorH + 2);
  ctx.fillStyle = '#6b4524';
  ctx.fillRect(doorX, doorY, doorW, doorH);
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(doorX + doorW - 4, doorY + 11, 2, 2);

  // Janelas (acendem ao anoitecer!)
  const winColor = nightGlow > 0.25 ? '#ffd166' : '#4a6b82';
  const drawWin = (wx: number, wy: number) => {
    ctx.fillStyle = '#382515';
    ctx.fillRect(wx - 1, wy - 1, 12, 12);
    ctx.fillStyle = winColor;
    ctx.fillRect(wx, wy, 10, 10);
    ctx.fillStyle = '#382515';
    ctx.fillRect(wx + 4, wy, 2, 10);
    ctx.fillRect(wx, wy + 4, 10, 2);
  };
  if (wTiles >= 3) {
    drawWin(12, roofH + 10);
    drawWin(w - 22, roofH + 10);
  }

  // Detalhes icónicos por tipo
  if (style === 'inn') {
    // Tabuleta da estalagem
    ctx.fillStyle = '#3b2615';
    ctx.fillRect(doorX + doorW + 6, roofH + 8, 12, 3);
    ctx.fillStyle = '#c9973e';
    ctx.fillRect(doorX + doorW + 8, roofH + 11, 10, 10);
  } else if (style === 'chapel') {
    // Emblema solar / cruz dourada discreta no topo
    ctx.fillStyle = '#e2c275';
    ctx.fillRect(Math.floor(w / 2) - 2, 2, 4, 14);
    ctx.fillRect(Math.floor(w / 2) - 6, 6, 12, 4);
  } else if (style === 'windmill') {
    // Pás de madeira do moinho
    ctx.save();
    ctx.translate(w / 2, roofH + 8);
    ctx.strokeStyle = '#472f19';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-28, -28);
    ctx.lineTo(28, 28);
    ctx.moveTo(28, -28);
    ctx.lineTo(-28, 28);
    ctx.stroke();
    ctx.fillStyle = '#f0e6cc';
    ctx.fillRect(-26, -24, 10, 18);
    ctx.fillRect(16, 6, 10, 18);
    ctx.restore();
  }
}

export function createPropCanvas(prop: string, season: Season): HTMLCanvasElement {
  const p = SEASON_PALETTES[season];
  const isTree = prop.startsWith('tree_');
  const c = document.createElement('canvas');
  c.width = isTree ? 48 : 32;
  c.height = isTree ? 64 : prop === 'well' || prop.startsWith('market_stall') || prop === 'lamp' ? 40 : 32;
  const ctx = c.getContext('2d')!;

  if (prop === 'tree_oak' || prop === 'tree_blossom' || prop === 'tree_birch') {
    const top = prop === 'tree_blossom' ? p.blossomTop : prop === 'tree_birch' ? p.birchTop : p.oakTop;
    const mid = prop === 'tree_blossom' ? p.blossomMid : prop === 'tree_birch' ? p.birchMid : p.oakMid;
    const dark = prop === 'tree_blossom' ? p.blossomDark : prop === 'tree_birch' ? p.birchDark : p.oakDark;
    const trunk = prop === 'tree_birch' ? '#d9d2c5' : '#5e3c22';

    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(24, 56, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tronco
    ctx.fillStyle = '#24170c';
    ctx.fillRect(19, 36, 10, 21);
    ctx.fillStyle = trunk;
    ctx.fillRect(20, 37, 8, 19);
    // Copa em camadas
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(24, 28, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.arc(17, 25, 13, 0, Math.PI * 2);
    ctx.arc(31, 26, 12, 0, Math.PI * 2);
    ctx.arc(24, 20, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = top;
    ctx.beginPath();
    ctx.arc(21, 16, 10, 0, Math.PI * 2);
    ctx.arc(30, 19, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'tree_pine') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(24, 56, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#472d18';
    ctx.fillRect(21, 44, 6, 13);
    const drawTier = (y: number, halfW: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(24 - halfW, y + h);
      ctx.lineTo(24 + halfW, y + h);
      ctx.closePath();
      ctx.fill();
    };
    drawTier(26, 18, 22, p.pineDark);
    drawTier(16, 15, 20, p.pineMid);
    drawTier(6, 12, 18, p.pineTop);
  } else if (prop === 'rock_small' || prop === 'rock_large' || prop === 'rock_iron') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(16, 26, prop === 'rock_small' ? 9 : 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4d4945';
    ctx.fillRect(prop === 'rock_small' ? 8 : 4, prop === 'rock_small' ? 14 : 9, prop === 'rock_small' ? 16 : 24, prop === 'rock_small' ? 12 : 17);
    ctx.fillStyle = '#87817a';
    ctx.fillRect(prop === 'rock_small' ? 10 : 6, prop === 'rock_small' ? 15 : 10, prop === 'rock_small' ? 12 : 18, 9);
    if (prop === 'rock_iron') {
      ctx.fillStyle = '#b56e35';
      ctx.fillRect(10, 14, 5, 4);
      ctx.fillRect(19, 17, 4, 4);
      ctx.fillStyle = '#d49a5a';
      ctx.fillRect(11, 15, 2, 2);
    }
  } else if (prop === 'bush' || prop === 'bush_berry') {
    ctx.fillStyle = p.oakDark;
    ctx.beginPath();
    ctx.arc(16, 20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.oakMid;
    ctx.beginPath();
    ctx.arc(12, 18, 7, 0, Math.PI * 2);
    ctx.arc(20, 18, 7, 0, Math.PI * 2);
    ctx.fill();
    if (prop === 'bush_berry') {
      ctx.fillStyle = '#d13438';
      ctx.fillRect(10, 15, 3, 3);
      ctx.fillRect(19, 14, 3, 3);
      ctx.fillRect(15, 20, 3, 3);
    }
  } else if (prop === 'stump') {
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(9, 18, 14, 10);
    ctx.fillStyle = '#c9a16b';
    ctx.fillRect(10, 17, 12, 5);
  } else if (prop === 'well') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(16, 35, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a756f';
    ctx.fillRect(5, 20, 22, 15);
    ctx.fillStyle = '#2a6f9e';
    ctx.fillRect(8, 22, 16, 6);
    ctx.fillStyle = '#593c20';
    ctx.fillRect(6, 6, 3, 18);
    ctx.fillRect(23, 6, 3, 18);
    ctx.fillStyle = '#8f4a33';
    ctx.fillRect(3, 2, 26, 8);
  } else if (prop.startsWith('market_stall')) {
    const awning = prop === 'market_stall_food' ? '#b33b2e' : prop === 'market_stall_cloth' ? '#2e5d8f' : '#8c6932';
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(2, 34, 28, 5);
    ctx.fillStyle = '#634122';
    ctx.fillRect(3, 18, 26, 17);
    ctx.fillStyle = '#a87b4a';
    ctx.fillRect(2, 21, 28, 5);
    // Mercadorias
    ctx.fillStyle = prop === 'market_stall_food' ? '#d98f2b' : prop === 'market_stall_cloth' ? '#d4c8b0' : '#78736e';
    ctx.fillRect(6, 17, 6, 5);
    ctx.fillRect(15, 17, 7, 5);
    // Toldo às riscas
    for (let x = 1; x < 31; x += 6) {
      ctx.fillStyle = (Math.floor(x / 6) % 2 === 0) ? awning : '#efe4c8';
      ctx.fillRect(x, 4, 6, 10);
    }
  } else if (prop === 'fence_h') {
    ctx.fillStyle = '#7a522e';
    ctx.fillRect(0, 12, 32, 4);
    ctx.fillRect(0, 20, 32, 4);
    ctx.fillStyle = '#57391e';
    ctx.fillRect(3, 8, 4, 20);
    ctx.fillRect(25, 8, 4, 20);
  } else if (prop === 'fence_v') {
    ctx.fillStyle = '#57391e';
    ctx.fillRect(14, 0, 4, 32);
    ctx.fillStyle = '#7a522e';
    ctx.fillRect(12, 4, 8, 4);
    ctx.fillRect(12, 20, 8, 4);
  } else if (prop === 'signpost') {
    ctx.fillStyle = '#5c3c20';
    ctx.fillRect(14, 12, 4, 18);
    ctx.fillStyle = '#a87f4d';
    ctx.fillRect(6, 8, 20, 8);
    ctx.fillStyle = '#3d2814';
    ctx.fillRect(9, 11, 14, 2);
  } else if (prop === 'lamp') {
    ctx.fillStyle = '#383430';
    ctx.fillRect(14, 14, 4, 24);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(12, 7, 8, 8);
    ctx.fillStyle = '#383430';
    ctx.fillRect(11, 5, 10, 3);
  } else if (prop === 'barrel') {
    ctx.fillStyle = '#6e4724';
    ctx.fillRect(8, 10, 16, 18);
    ctx.fillStyle = '#3a3530';
    ctx.fillRect(8, 13, 16, 2);
    ctx.fillRect(8, 22, 16, 2);
  } else if (prop === 'crate') {
    ctx.fillStyle = '#9c6e3b';
    ctx.fillRect(6, 10, 20, 18);
    ctx.strokeStyle = '#54381c';
    ctx.lineWidth = 2;
    ctx.strokeRect(7, 11, 18, 16);
  } else if (prop === 'crops') {
    const col = season === 'inverno' ? '#c8dae0' : season === 'outono' ? '#d9a43b' : '#58a83e';
    for (let x = 4; x < 30; x += 6) {
      ctx.fillStyle = col;
      ctx.fillRect(x, 8, 3, 18);
      ctx.fillRect(x - 1, 6, 5, 4);
    }
  } else if (prop === 'flowers_red' || prop === 'flowers_yellow') {
    ctx.fillStyle = prop === 'flowers_red' ? '#d9534f' : '#f2c94c';
    ctx.fillRect(10, 16, 4, 4);
    ctx.fillRect(19, 12, 3, 3);
    ctx.fillRect(16, 22, 3, 3);
  } else if (prop === 'campfire') {
    ctx.fillStyle = '#59534c';
    ctx.fillRect(6, 18, 20, 8);
    ctx.fillStyle = '#e67e22';
    ctx.fillRect(11, 11, 10, 10);
    ctx.fillStyle = '#f9e066';
    ctx.fillRect(13, 14, 6, 6);
  }
  return c;
}

export function drawHorseCanvas(color: 'castanho' | 'negro' | 'baio' | 'branco', facing: Direction): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 34;
  const ctx = c.getContext('2d')!;
  const coat =
    color === 'negro' ? '#2c2928' : color === 'branco' ? '#e6e0d5' : color === 'baio' ? '#9c6234' : '#6b4226';
  const mane = color === 'branco' ? '#b0a695' : '#1f1814';

  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(20, 29, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const flip = facing === 'left';
  ctx.save();
  if (flip) {
    ctx.translate(40, 0);
    ctx.scale(-1, 1);
  }
  // Pernas
  ctx.fillStyle = coat;
  ctx.fillRect(10, 21, 4, 9);
  ctx.fillRect(25, 21, 4, 9);
  // Corpo
  ctx.fillStyle = coat;
  ctx.fillRect(8, 12, 23, 11);
  // Sela
  ctx.fillStyle = '#472a17';
  ctx.fillRect(14, 11, 10, 5);
  // Pescoço e cabeça
  ctx.fillRect(26, 5, 6, 10);
  ctx.fillRect(29, 4, 8, 6);
  // Crina e cauda
  ctx.fillStyle = mane;
  ctx.fillRect(24, 5, 3, 9);
  ctx.fillRect(4, 13, 4, 9);
  ctx.restore();
  return c;
}

export function drawBoatCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 44;
  c.height = 28;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(22, 20, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Casco de madeira
  ctx.fillStyle = '#4f3119';
  ctx.beginPath();
  ctx.ellipse(22, 15, 19, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8f5e34';
  ctx.beginPath();
  ctx.ellipse(22, 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bancos
  ctx.fillStyle = '#5c3b1e';
  ctx.fillRect(12, 9, 3, 10);
  ctx.fillRect(26, 9, 3, 10);
  // Remos
  ctx.strokeStyle = '#c49b66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(14, 2);
  ctx.moveTo(19, 18);
  ctx.lineTo(14, 26);
  ctx.stroke();
  return c;
}

export function drawWildlifeCanvas(kind: 'veado' | 'coelho' | 'javali'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(16, 26, kind === 'coelho' ? 5 : 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'veado') {
    ctx.fillStyle = '#9c6e3b';
    ctx.fillRect(9, 14, 14, 8);
    ctx.fillRect(10, 21, 2, 6);
    ctx.fillRect(20, 21, 2, 6);
    ctx.fillRect(20, 8, 4, 8);
    ctx.fillRect(22, 7, 5, 4);
    // Hastes
    ctx.fillStyle = '#d9cbb4';
    ctx.fillRect(21, 3, 2, 5);
    ctx.fillRect(23, 2, 2, 3);
  } else if (kind === 'javali') {
    ctx.fillStyle = '#54453a';
    ctx.fillRect(7, 15, 17, 9);
    ctx.fillRect(9, 23, 3, 4);
    ctx.fillRect(19, 23, 3, 4);
    ctx.fillStyle = '#f0e7d0';
    ctx.fillRect(23, 19, 3, 2);
  } else {
    ctx.fillStyle = '#bfb3a3';
    ctx.fillRect(12, 18, 8, 6);
    ctx.fillRect(17, 13, 3, 6);
    ctx.fillRect(14, 13, 2, 6);
  }
  return c;
}
