import { SKILL_CONFIG } from './config';
import type { Player, SkillId } from './types';

export const ALL_SKILLS: readonly SkillId[] = [
  'armas',
  'arco',
  'caca',
  'pesca',
  'agricultura',
  'oficios',
  'construcao',
  'comercio',
  'persuasao',
  'administracao',
  'estrategia',
  'intriga',
  'medicina',
];

export function createInitialSkills(): Record<SkillId, number> {
  const skills = {} as Record<SkillId, number>;
  for (const s of ALL_SKILLS) {
    skills[s] = 2;
  }
  return skills;
}

/**
 * Concede experiência a uma competência do jogador, escalada por Intelecto e traços.
 * Devolve o novo nível inteiro e se houve subida de nível.
 */
export function grantSkillXp(
  player: Player,
  skill: SkillId,
  baseXp: number
): { before: number; after: number; leveledUp: boolean; gained: number } {
  let mult = 1 + (player.attributes.intelecto - 3) * 0.06;

  if (player.positiveTraits.includes('inteligente')) {
    mult *= 1.15;
  }
  if (
    player.positiveTraits.includes('ambicioso') &&
    (skill === 'administracao' || skill === 'comercio')
  ) {
    mult *= 1.1;
  }

  const current = player.skills[skill] ?? 0;
  // Progressão ligeiramente mais exigente em níveis altos
  const difficultyFactor = Math.max(0.28, 1 - (current / 100) * 0.72);
  const gained = baseXp * mult * difficultyFactor;
  const next = Math.min(SKILL_CONFIG.maxLevel, current + gained);

  player.skills[skill] = Number(next.toFixed(2));
  const before = Math.floor(current);
  const after = Math.floor(next);

  return {
    before,
    after,
    leveledUp: after > before,
    gained: Number(gained.toFixed(2)),
  };
}

export function getSkillLevel(player: Player, skill: SkillId): number {
  return Math.floor(player.skills[skill] ?? 0);
}

export function getSkillProgress(player: Player, skill: SkillId): number {
  const v = player.skills[skill] ?? 0;
  return v - Math.floor(v);
}
