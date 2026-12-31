import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { WorldState } from '../../sim/types';
import { WorldScene, type HudSnapshot, type SceneCallbacks } from './WorldScene';

interface PhaserHostProps {
  world: WorldState;
  mode: 'title' | 'playing' | 'paused';
  onHudUpdate: (snap: HudSnapshot) => void;
  onTalkNpc: (npcId: string) => void;
  onToast: (message: string, sub?: string) => void;
  onRequestSleep: (innPaid: boolean) => void;
}

/**
 * Monta o canvas Phaser numa div isolada (sem re-render React a 60 FPS).
 */
export function PhaserHost({
  world,
  mode,
  onHudUpdate,
  onTalkNpc,
  onToast,
  onRequestSleep,
}: PhaserHostProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<WorldScene | null>(null);
  const callbacksRef = useRef<SceneCallbacks>({
    onHudUpdate,
    onTalkNpc,
    onToast,
    onRequestSleep,
  });

  useEffect(() => {
    callbacksRef.current = { onHudUpdate, onTalkNpc, onToast, onRequestSleep };
  }, [onHudUpdate, onTalkNpc, onToast, onRequestSleep]);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const scene = new WorldScene();
    scene.initData(world, mode, {
      onHudUpdate: (s) => callbacksRef.current.onHudUpdate(s),
      onTalkNpc: (id) => callbacksRef.current.onTalkNpc(id),
      onToast: (m, sub) => callbacksRef.current.onToast(m, sub),
      onRequestSleep: (paid) => callbacksRef.current.onRequestSleep(paid),
    });
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: containerRef.current,
      width: containerRef.current.clientWidth || window.innerWidth,
      height: containerRef.current.clientHeight || window.innerHeight,
      backgroundColor: '#1c3b52',
      pixelArt: true,
      roundPixels: true,
      antialias: false,
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setWorldState(world);
  }, [world]);

  useEffect(() => {
    sceneRef.current?.setMode(mode);
  }, [mode]);

  return (
    <div
      ref={containerRef}
      data-testid="game-canvas-container"
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#1c3b52]"
    />
  );
}
