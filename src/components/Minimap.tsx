import { useEffect, useRef } from 'react';
import { getTileAt } from '../../sim/engine';
import type { WorldState } from '../../sim/types';

interface MinimapProps {
  world: WorldState;
  playerX: number;
  playerY: number;
  onClickExpand: () => void;
}

export function renderTerrainMapToCanvas(
  canvas: HTMLCanvasElement,
  world: WorldState,
  playerX: number,
  playerY: number,
  showLabels = false
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cw = canvas.width;
  const ch = canvas.height;
  const sx = cw / world.width;
  const sy = ch / world.height;

  const img = ctx.createImageData(cw, ch);
  const data = img.data;

  for (let py = 0; py < ch; py++) {
    const wy = Math.min(world.height - 1, Math.floor(py / sy));
    for (let px = 0; px < cw; px++) {
      const wx = Math.min(world.width - 1, Math.floor(px / sx));
      const tile = getTileAt(world, wx, wy);
      let r = 82, g = 148, b = 68;
      if (tile) {
        switch (tile.terrain) {
          case 'deep_water': r = 28; g = 88; b = 138; break;
          case 'water': r = 56; g = 138; b = 194; break;
          case 'sand': r = 222; g = 198; b = 128; break;
          case 'dirt_road': r = 196; g = 152; b = 82; break;
          case 'cobble':
          case 'cobble_plaza': r = 158; g = 148; b = 134; break;
          case 'bridge':
          case 'pier': r = 140; g = 96; b = 52; break;
          case 'mountain': r = 112; g = 108; b = 104; break;
          case 'cliff': r = 108; g = 78; b = 46; break;
          case 'hill': r = 98; g = 140; b = 70; break;
          case 'farm_soil': r = 112; g = 78; b = 46; break;
          case 'grass_lush': r = 64; g = 128; b = 52; break;
          default:
            if (tile.prop.startsWith('tree_')) {
              r = 44; g = 98; b = 40;
            }
        }
        if (tile.buildingId) {
          r = 166; g = 78; b = 54;
        }
      }
      const idx = (py * cw + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Povoações
  for (const s of world.settlements) {
    const x = s.centerX * sx;
    const y = s.centerY * sy;
    ctx.fillStyle = s.kind === 'vila_portuaria' ? '#f5d273' : '#f2e8cf';
    ctx.strokeStyle = '#241a10';
    ctx.lineWidth = showLabels ? 2 : 1;
    ctx.beginPath();
    ctx.arc(x, y, s.kind === 'vila_portuaria' ? (showLabels ? 6 : 3.5) : (showLabels ? 4.5 : 2.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (showLabels) {
      ctx.font = 'bold 12px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,15,10,0.85)';
      ctx.fillText(s.name, x + 1, y - 9);
      ctx.fillStyle = s.kind === 'vila_portuaria' ? '#ffe08a' : '#f5ebd1';
      ctx.fillText(s.name, x, y - 10);
    }
  }

  // Terras sem dono no mapa grande
  if (showLabels) {
    for (const u of world.unclaimedLands) {
      const x = u.tileX * sx;
      const y = u.tileY * sy;
      ctx.strokeStyle = '#a3e69e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = 'italic 10px "Lora", Georgia, serif';
      ctx.fillStyle = 'rgba(20,15,10,0.8)';
      ctx.fillText(u.name, x + 1, y + 15);
      ctx.fillStyle = '#c9f5c6';
      ctx.fillText(u.name, x, y + 14);
    }
  }

  // Jogador
  const plX = playerX * sx;
  const plY = playerY * sy;
  ctx.fillStyle = '#ff4d40';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = showLabels ? 2 : 1;
  ctx.beginPath();
  ctx.arc(plX, plY, showLabels ? 5.5 : 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function Minimap({ world, playerX, playerY, onClickExpand }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    renderTerrainMapToCanvas(canvasRef.current, world, playerX, playerY, false);
  }, [world, Math.floor(playerX), Math.floor(playerY)]);

  return (
    <button
      type="button"
      onClick={onClickExpand}
      className="panel-wood rounded p-1 cursor-pointer hover:border-[#c9973e] transition-colors block"
      title="Abrir mapa da região (M)"
      aria-label="Abrir mapa da região"
    >
      <canvas ref={canvasRef} width={116} height={116} className="block rounded-sm" />
      <div className="text-[10px] font-mono-num text-[#d8c49e] text-center pt-1">
        {Math.round(playerX)}, {Math.round(playerY)} · Mapa [M]
      </div>
    </button>
  );
}
