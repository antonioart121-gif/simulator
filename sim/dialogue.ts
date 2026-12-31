import { NEEDS_CONFIG, SEASON_LABELS, SOCIAL_CONFIG } from './config';
import { getItemCount } from './economy';
import { getOpinionTotal, settlementDisplay } from './npc';
import type { DialogueOption, DialogueSession, Npc, Player, WorldState } from './types';

function addressForm(speaker: Npc, player: Player): string {
  if (speaker.socialClass === 'nobre') {
    return player.appearance.sex === 'feminino' ? 'senhora' : 'bom homem';
  }
  if (player.attributes.comando >= 6 || player.attributes.carisma >= 7) {
    return player.appearance.sex === 'feminino' ? 'minha senhora' : 'milorde';
  }
  return player.appearance.sex === 'feminino' ? 'senhora' : 'senhor';
}

function getTraitOption(player: Player): DialogueOption | null {
  if (player.positiveTraits.includes('persuasivo')) {
    return {
      id: 'opt_trait_persuasivo',
      label: '[Persuasivo] Falar com brandura sobre os bons ventos e a concórdia',
      action: 'trait_special',
      enabled: true,
      traitTag: 'persuasivo',
    };
  }
  if (player.positiveTraits.includes('corajoso')) {
    return {
      id: 'opt_trait_corajoso',
      label: '[Corajoso] Asseverar que não temeis as feras nem os salteadores do norte',
      action: 'trait_special',
      enabled: true,
      traitTag: 'corajoso',
    };
  }
  if (player.positiveTraits.includes('inteligente')) {
    return {
      id: 'opt_trait_inteligente',
      label: '[Inteligente] Trocar saberes sobre colheitas, marés e mapas antigos',
      action: 'trait_special',
      enabled: true,
      traitTag: 'inteligente',
    };
  }
  if (player.positiveTraits.includes('generoso')) {
    return {
      id: 'opt_trait_generoso',
      label: '[Generoso] Indagar se alguma família precisa de lenha ou auxílio',
      action: 'trait_special',
      enabled: true,
      traitTag: 'generoso',
    };
  }
  if (player.positiveTraits.includes('prudente')) {
    return {
      id: 'opt_trait_prudente',
      label: '[Prudente] Aconselhar reserva de grão para o rigoroso inverno',
      action: 'trait_special',
      enabled: true,
      traitTag: 'prudente',
    };
  }
  if (player.positiveTraits.includes('disciplinado')) {
    return {
      id: 'opt_trait_disciplinado',
      label: '[Disciplinado] Louvar a ordem e o rigor do trabalho diário',
      action: 'trait_special',
      enabled: true,
      traitTag: 'disciplinado',
    };
  }
  return null;
}

export function buildDialogueSession(world: WorldState, npc: Npc): DialogueSession {
  const op = getOpinionTotal(npc);
  const addr = addressForm(npc, world.player);
  const seasonLabel = SEASON_LABELS[world.time.season];

  let greeting = `Bom dia vos dê Deus, ${addr}.`;
  if (world.time.hour >= 19) greeting = `Boa noite, ${addr}. A brisa sopra fria do norte.`;
  else if (world.time.hour >= 13) greeting = `Boa tarde, ${addr}.`;

  let body = '';
  if (op >= 30) {
    body = `É grande contentamento ver-vos novamente em ${settlementDisplay(npc.settlementId)}. Nesta ${seasonLabel.toLowerCase()}, os amigos sinceros valem mais que prata lavrada.`;
  } else if (op >= 0) {
    body = `Que procurais junto de mim, ${addr}? Ando ocupado com o meu ofício, mas há sempre um instante para palavra honesta.`;
  } else {
    body = `Dizei depressa ao que vindes, ${addr}. A desconfiança cresce depressa nestas bandas da Floresta Setentrional.`;
  }

  if (npc.isInnkeeper) {
    body = `Entrai no calor da lareira, ${addr}. Por ${NEEDS_CONFIG.innSleepCost} moedas tendes leito seco e caldo quente até à aurora.`;
  } else if (npc.isMerchant) {
    body = `Se trazeis moedas de boa liga ou boas peles e peixe do lago, ${addr}, estamos ambos prontos para justo negócio.`;
  } else if (npc.isStablemaster) {
    body = `Os meus cavalos são mansos na estrada e firmes na geada, ${addr}. Uma boa montada poupa dias inteiros entre o lago e a baía.`;
  }

  const options: DialogueOption[] = [
    {
      id: 'opt_chat',
      label: 'Conversar sobre os afazeres e o tempo',
      action: 'chat',
      enabled: true,
    },
    {
      id: 'opt_rumors',
      label: 'Indagar novidades e rumores da região',
      action: 'rumors',
      enabled: true,
    },
    {
      id: 'opt_family',
      label: 'Perguntar pela família e pela casa',
      action: 'family',
      enabled: true,
    },
    {
      id: 'opt_compliment',
      label: 'Elogiar a honra e o ofício',
      action: 'compliment',
      enabled: npc.lastComplimentDay < world.time.totalDays,
      hint: npc.lastComplimentDay >= world.time.totalDays ? 'Já elogiado hoje' : undefined,
    },
    {
      id: 'opt_gift_food',
      label: 'Oferecer um pão ou truta como prenda',
      action: 'gift_food',
      enabled:
        npc.lastGiftDay < world.time.totalDays &&
        (getItemCount(world.player.inventory, 'pao') > 0 ||
          getItemCount(world.player.inventory, 'peixe') > 0 ||
          getItemCount(world.player.inventory, 'bagas') > 0),
      hint: npc.lastGiftDay >= world.time.totalDays ? 'Já presenteado hoje' : 'Requer pão, truta ou bagas',
    },
    {
      id: 'opt_gift_coins',
      label: `Dar esmola ou prenda (${SOCIAL_CONFIG.giftCoinsAmount} moedas)`,
      action: 'gift_coins',
      enabled:
        npc.lastGiftDay < world.time.totalDays &&
        world.player.coins >= SOCIAL_CONFIG.giftCoinsAmount,
    },
  ];

  const traitOpt = getTraitOption(world.player);
  if (traitOpt) options.push(traitOpt);

  if (npc.isMerchant) {
    options.push({
      id: 'opt_trade',
      label: 'Ver mercadorias e negociar',
      action: 'open_trade',
      enabled: true,
    });
  }

  if (npc.isInnkeeper) {
    options.push({
      id: 'opt_sleep',
      label: `Pernoitar na estalagem (${NEEDS_CONFIG.innSleepCost} moedas)`,
      action: 'sleep_inn',
      enabled: world.player.coins >= NEEDS_CONFIG.innSleepCost,
      hint: world.player.coins < NEEDS_CONFIG.innSleepCost ? 'Moedas insuficientes' : undefined,
    });
  }

  if (npc.isStablemaster) {
    const availHorse = world.horses.find((h) => !h.ownedByPlayer && h.settlementId === npc.settlementId);
    if (availHorse) {
      options.push({
        id: 'opt_buy_horse',
        label: `Comprar ${availHorse.name} (${availHorse.price} moedas)`,
        action: 'buy_horse',
        enabled: world.player.coins >= availHorse.price,
        hint: world.player.coins < availHorse.price ? 'Moedas insuficientes' : 'Montada mais célere',
      });
    }
  }

  options.push({
    id: 'opt_close',
    label: 'Despedir-vos com mesura',
    action: 'close',
    enabled: true,
  });

  return { npcId: npc.id, greeting, body, options };
}

export function getRumorsText(npc: Npc, season: string): string {
  const pool = [
    `Dizem os mercadores vindos do sul que no Deserto de Thael as dunas guardam velhas ruínas e raros oásis. Por aqui, contentamo-nos com a colheita e o peixe do lago.`,
    `Há pastores que juram ter ouvido um bramido sobre as serras geladas a norte — mas serão apenas histórias de taverna sobre dragões selvagens.`,
    `A Casa Harrowgate aperta a vigilância para lá da passagem de Highcairn. Lorde Wulfric não fecha os olhos de noite.`,
    `Quem quiser fortuna nesta ${season} deve pescar trutas no Lago de Ashmere e levá-las frescas à praça de Alderhaven.`,
    `Fala-se de terras sem senhor em Mossglen e Willowbend. Um homem valente com madeira e coragem poderia ali erguer morada.`,
    `O sacerdote Oswin pediu orações pela abundância do grão em Thornwick, pois os invernos do norte nunca perdoam os descuidados.`,
  ];
  const idx = (npc.id.charCodeAt(npc.id.length - 1) + npc.age + season.length) % pool.length;
  return pool[idx];
}

export function getFamilyText(world: WorldState, npc: Npc): string {
  const parts: string[] = [];
  const findName = (id?: string) => {
    if (!id) return null;
    const p = world.npcs.find((n) => n.id === id);
    return p ? `${p.firstName} ${p.lastName}` : null;
  };
  if (npc.kinship.spouseId) {
    parts.push(`Sou casado com ${findName(npc.kinship.spouseId)}, pela graça da Fé.`);
  } else if (npc.courtingNpcId) {
    parts.push(`O meu coração anda inclinado para ${findName(npc.courtingNpcId)}.`);
  } else {
    parts.push(`Ainda não tenho cônjuge sob o meu teto.`);
  }
  const kids = npc.kinship.childrenIds.map(findName).filter(Boolean);
  if (kids.length > 0) parts.push(`Tenho descendência: ${kids.join(', ')}.`);
  const sibs = npc.kinship.siblingIds.map(findName).filter(Boolean);
  if (sibs.length > 0) parts.push(`Os meus irmãos são ${sibs.join(', ')}.`);
  const house = world.houses.find((h) => h.id === npc.houseId);
  if (house) parts.push(`A minha casa serve sob o lema: "${house.motto}".`);
  return parts.join(' ');
}
