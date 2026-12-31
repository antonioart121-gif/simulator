import type {
  AttributeId,
  NegativeTraitId,
  OriginId,
  PositiveTraitId,
  SkillId,
} from '../types';

export interface OriginDef {
  id: OriginId;
  name: string;
  description: string;
  bonusLabel: string;
  skillBonuses: Partial<Record<SkillId, number>>;
  attributeBonuses: Partial<Record<AttributeId, number>>;
  startingCoins: number;
  startingItems: { itemId: string; qty: number }[];
  startingRelation: { settlementId: string; bonus: number; reason: string };
}

export const ORIGINS: OriginDef[] = [
  {
    id: 'cacador',
    name: 'Caçador',
    description: 'Criado à sombra dos pinhais, conhece rastos, armadilhas e o silêncio da neve.',
    bonusLabel: 'Caça +15, Arco +12, Sobrevivência +1',
    skillBonuses: { caca: 15, arco: 12, pesca: 8 },
    attributeBonuses: { sobrevivencia: 1 },
    startingCoins: 28,
    startingItems: [
      { itemId: 'arco_caca', qty: 1 },
      { itemId: 'carne', qty: 2 },
      { itemId: 'pele', qty: 1 },
      { itemId: 'cana_pesca', qty: 1 },
    ],
    startingRelation: { settlementId: 'oakhurst', bonus: 10, reason: 'Conhecido dos caçadores de Oakhurst' },
  },
  {
    id: 'mercador',
    name: 'Mercador',
    description: 'Cresceu entre fardos, balanças e contas em tabernas portuárias.',
    bonusLabel: 'Comércio +16, Persuasão +10, Moedas extras',
    skillBonuses: { comercio: 16, persuasao: 10, administracao: 8 },
    attributeBonuses: { carisma: 1 },
    startingCoins: 75,
    startingItems: [
      { itemId: 'tecido', qty: 2 },
      { itemId: 'pao', qty: 3 },
      { itemId: 'anel_cobre', qty: 1 },
      { itemId: 'cana_pesca', qty: 1 },
    ],
    startingRelation: { settlementId: 'alderhaven', bonus: 12, reason: 'Bem visto na praça de Alderhaven' },
  },
  {
    id: 'soldado',
    name: 'Soldado',
    description: 'Serviu na escolta de caravanas e conhece o peso do aço e da disciplina.',
    bonusLabel: 'Armas +16, Estratégia +10, Força +1',
    skillBonuses: { armas: 16, estrategia: 10, caca: 6 },
    attributeBonuses: { forca: 1 },
    startingCoins: 38,
    startingItems: [
      { itemId: 'espada_curta', qty: 1 },
      { itemId: 'pao', qty: 3 },
      { itemId: 'manto_la', qty: 1 },
      { itemId: 'cana_pesca', qty: 1 },
    ],
    startingRelation: { settlementId: 'highcairn', bonus: 10, reason: 'Antigo camarada dos guardas de Highcairn' },
  },
  {
    id: 'artesao',
    name: 'Artesão',
    description: 'Mãos calejadas pela madeira, pela pedra e pela bigorna de oficina.',
    bonusLabel: 'Ofícios +16, Construção +14, Resistência +1',
    skillBonuses: { oficios: 16, construcao: 14, comercio: 6 },
    attributeBonuses: { resistencia: 1 },
    startingCoins: 42,
    startingItems: [
      { itemId: 'ferramentas', qty: 1 },
      { itemId: 'madeira', qty: 5 },
      { itemId: 'pedra', qty: 4 },
      { itemId: 'cana_pesca', qty: 1 },
    ],
    startingRelation: { settlementId: 'briarford', bonus: 12, reason: 'Ofício respeitado em Briarford' },
  },
  {
    id: 'campones',
    name: 'Camponês',
    description: 'Sabe ler as nuvens, cavar sulcos e cuidar de animais antes do amanhecer.',
    bonusLabel: 'Agricultura +18, Pesca +10, Medicina +6',
    skillBonuses: { agricultura: 18, pesca: 10, medicina: 6 },
    attributeBonuses: { resistencia: 1 },
    startingCoins: 24,
    startingItems: [
      { itemId: 'cereal', qty: 4 },
      { itemId: 'legumes', qty: 4 },
      { itemId: 'pao', qty: 2 },
      { itemId: 'cana_pesca', qty: 1 },
    ],
    startingRelation: { settlementId: 'thornwick', bonus: 14, reason: 'Filho da terra em Thornwick' },
  },
  {
    id: 'estudioso',
    name: 'Estudioso',
    description: 'Aprendeu letras, crónicas e ervas nos claustros das terras médias.',
    bonusLabel: 'Administração +14, Medicina +14, Intelecto +1',
    skillBonuses: { administracao: 14, medicina: 14, intriga: 8 },
    attributeBonuses: { intelecto: 1 },
    startingCoins: 45,
    startingItems: [
      { itemId: 'ervas', qty: 4 },
      { itemId: 'pergaminho', qty: 1 },
      { itemId: 'pao', qty: 2 },
      { itemId: 'cana_pesca', qty: 1 },
    ],
    startingRelation: { settlementId: 'alderhaven', bonus: 10, reason: 'Apreciado pelo clero de Alderhaven' },
  },
  {
    id: 'aventureiro',
    name: 'Aventureiro',
    description: 'Errante sem senhor que conhece atalhos, portos distantes e velhos boatos.',
    bonusLabel: 'Sobrevivência +1, Equilíbrio em caça, arco e persuasão',
    skillBonuses: { caca: 10, arco: 8, pesca: 8, persuasao: 8 },
    attributeBonuses: { agilidade: 1 },
    startingCoins: 36,
    startingItems: [
      { itemId: 'arco_caca', qty: 1 },
      { itemId: 'cana_pesca', qty: 1 },
      { itemId: 'ervas', qty: 2 },
      { itemId: 'pao', qty: 3 },
    ],
    startingRelation: { settlementId: 'briarford', bonus: 8, reason: 'Forasteiro bem recebido em Briarford' },
  },
];

export const ATTRIBUTE_DEFS: { id: AttributeId; name: string; short: string; desc: string }[] = [
  { id: 'forca', name: 'Força', short: 'FOR', desc: 'Corte de madeira, pedra e vigor físico.' },
  { id: 'agilidade', name: 'Agilidade', short: 'AGI', desc: 'Ligeireza no passo, pesca e caça furtiva.' },
  { id: 'resistencia', name: 'Resistência', short: 'RES', desc: 'Energia máxima e fôlego contra a fadiga.' },
  { id: 'intelecto', name: 'Intelecto', short: 'INT', desc: 'Aprendizagem mais rápida de competências.' },
  { id: 'carisma', name: 'Carisma', short: 'CAR', desc: 'Trato social, opiniões e preços favoráveis.' },
  { id: 'percecao', name: 'Perceção', short: 'PER', desc: 'Avistar caça, peixe e veios ricos.' },
  { id: 'sobrevivencia', name: 'Sobrevivência', short: 'SOB', desc: 'Rendimento da natureza e resistência à fome.' },
  { id: 'comando', name: 'Comando', short: 'COM', desc: 'Presença e respeito perante a plebe e a nobreza.' },
];

export const POSITIVE_TRAITS: { id: PositiveTraitId; name: string; desc: string; dialogueHint: string }[] = [
  { id: 'ambicioso', name: 'Ambicioso', desc: '+10% XP em administração e comércio.', dialogueHint: 'Falar de ambições e senhorios.' },
  { id: 'corajoso', name: 'Corajoso', desc: '+10% rendimento na caça e maior respeito de soldados.', dialogueHint: 'Desafiar receios e narrar feitos.' },
  { id: 'inteligente', name: 'Inteligente', desc: '+15% XP em todas as competências.', dialogueHint: 'Citar crónicas e saberes antigos.' },
  { id: 'persuasivo', name: 'Persuasivo', desc: '+3 opinião em elogios e melhores negócios.', dialogueHint: 'Rogar favores com palavras mansas.' },
  { id: 'generoso', name: 'Generoso', desc: '+4 opinião extra ao oferecer presentes.', dialogueHint: 'Partilhar do próprio alforge.' },
  { id: 'prudente', name: 'Prudente', desc: '-12% gasto de energia a recolher e pescar.', dialogueHint: 'Aconselhar cautela nas colheitas.' },
  { id: 'disciplinado', name: 'Disciplinado', desc: '+10 energia máxima e ritmo firme.', dialogueHint: 'Elogiar o rigor no ofício.' },
];

export const NEGATIVE_TRAITS: { id: NegativeTraitId; name: string; desc: string; dialogueHint: string }[] = [
  { id: 'arrogante', name: 'Arrogante', desc: 'Camponeses começam com -5 opinião; impõe respeito a alguns nobres.', dialogueHint: 'Exigir deferência pelo porte.' },
  { id: 'impulsivo', name: 'Impulsivo', desc: '+10% velocidade de recolha, mas -10% precisão inicial na pesca.', dialogueHint: 'Reagir de pronto sem medir palavras.' },
  { id: 'ganancioso', name: 'Ganancioso', desc: '+5% ganho ao vender, -4 opinião ao recusar dádivas.', dialogueHint: 'Regatear cada moeda de prata.' },
  { id: 'preguicoso', name: 'Preguiçoso', desc: '+10% custo de energia em tarefas árduas.', dialogueHint: 'Queixar-se do peso do labor.' },
  { id: 'desconfiado', name: 'Desconfiado', desc: 'Menos enganável no comércio, mas ganha opinião mais devagar.', dialogueHint: 'Indagar intenções ocultas.' },
  { id: 'temperamental', name: 'Temperamental', desc: 'Oscilação de humor maior nas conversas.', dialogueHint: 'Falar com ímpeto e franqueza áspera.' },
];

export const SKILL_DEFS: { id: SkillId; name: string; desc: string }[] = [
  { id: 'armas', name: 'Armas', desc: 'Manejo de espada, lança e machado de combate.' },
  { id: 'arco', name: 'Arco', desc: 'Pontaria com arco curto e longo.' },
  { id: 'caca', name: 'Caça', desc: 'Rastreio e aproveitamento de carne e peles.' },
  { id: 'pesca', name: 'Pesca', desc: 'Arte do anzol nas margens e de barco no lago.' },
  { id: 'agricultura', name: 'Agricultura', desc: 'Lavoura, sementeira e colheitas.' },
  { id: 'oficios', name: 'Ofícios', desc: 'Trabalho da madeira, pedra, couro e ferro.' },
  { id: 'construcao', name: 'Construção', desc: 'Erguer casas, pontes e paliçadas.' },
  { id: 'comercio', name: 'Comércio', desc: 'Negociar melhores preços com mercadores.' },
  { id: 'persuasao', name: 'Persuasão', desc: 'Ganhar corações e convencer notáveis.' },
  { id: 'administracao', name: 'Administração', desc: 'Gerir celeiros, livros e povoados.' },
  { id: 'estrategia', name: 'Estratégia', desc: 'Conduzir homens, rotas e defesas.' },
  { id: 'intriga', name: 'Intriga', desc: 'Ouvir segredos e perscrutar boatos.' },
  { id: 'medicina', name: 'Medicina', desc: 'Preparar emplastos e tratar maleitas.' },
];

export const SKIN_TONES = ['#f3d2b3', '#e6bc98', '#d2a177', '#b6835a', '#8c5d3c', '#633f28'] as const;
export const HAIR_COLORS = ['#231914', '#4d311f', '#78502e', '#b38b4d', '#8e3b24', '#6e6a63', '#cfc9be'] as const;
export const EYE_COLORS = ['#3d5c3a', '#35537a', '#593d28', '#6a6a6a', '#2b221e'] as const;
export const OUTFIT_COLORS = ['#4f6d4a', '#7c4338', '#3c5673', '#8c6b3a', '#594a63', '#4e4842'] as const;

export const MEDIEVAL_MALE_NAMES = [
  'Edric', 'Alden', 'Rowan', 'Godric', 'Hugh', 'Oswin', 'Cedric', 'Halbert',
  'Wulfric', 'Bram', 'Dunstan', 'Toby', 'Eamon', 'Gareth', 'Walter', 'Simon',
  'Martin', 'Leofric', 'Miles', 'Gilbert', 'Thomas', 'Roderic', 'Cuthbert', 'Nolan',
] as const;

export const MEDIEVAL_FEMALE_NAMES = [
  'Maud', 'Alys', 'Edith', 'Hilda', 'Rowena', 'Beatrice', 'Gwyneth', 'Mildred',
  'Joan', 'Margaret', 'Agnes', 'Linnet', 'Winifred', 'Clara', 'Sybil', 'Emma',
  'Rosamund', 'Eleanor', 'Tamsin', 'Isolde', 'Mabel', 'Wren', 'Freya', 'Bess',
] as const;

export const MEDIEVAL_SURNAMES = [
  'Thornwell', 'Fairbrook', 'Aldermoor', 'Blackwood', 'Ashford', 'Harrowgate',
  'Millward', 'Redmarsh', 'Stonebridge', 'Bramble', 'Whitcomb', 'Crowley',
  'Fletcher', 'Cooper', 'Tanner', 'Miller', 'Shepherd', 'Hawthorn',
  'Oakley', 'Greenfield', 'Barrow', 'Dunmore', 'Hartwell', 'Waverly',
] as const;

export function getOriginDef(id: OriginId): OriginDef {
  return ORIGINS.find((o) => o.id === id) ?? ORIGINS[0];
}
