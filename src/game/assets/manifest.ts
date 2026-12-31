/**
 * Manifesto central de texturas e sprites.
 * Todas as imagens são geradas por código em arranque, mas cada chave está
 * catalogada aqui para permitir substituição futura por ficheiros PNG próprios.
 */
export interface AssetManifestEntry {
  key: string;
  category: 'tile' | 'prop' | 'building' | 'entity' | 'ui';
  tileWidth: number;
  tileHeight: number;
  customUrl?: string; // Para substituição futura por arte própria
  description: string;
}

export const ASSET_MANIFEST: AssetManifestEntry[] = [
  // Terrenos (variam por estação)
  { key: 'tile_grass', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Relva base com variação sazonal.' },
  { key: 'tile_grass_lush', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Relva densa com tufos.' },
  { key: 'tile_grass_flower', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Relva florida.' },
  { key: 'tile_dirt_road', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Caminho largo de terra batida.' },
  { key: 'tile_cobble', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Calçada medieval de pedra.' },
  { key: 'tile_cobble_plaza', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Praça central empedrada.' },
  { key: 'tile_sand', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Areia da costa e margens do lago.' },
  { key: 'tile_water', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Água rasa de rio, lago e baía.' },
  { key: 'tile_deep_water', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Água funda navegável.' },
  { key: 'tile_bridge', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Ponte de tábuas de madeira.' },
  { key: 'tile_pier', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Cais portuário e piscatório.' },
  { key: 'tile_cliff', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Falésia em patamares.' },
  { key: 'tile_cliff_stairs', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Escadaria na falésia.' },
  { key: 'tile_hill', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Colina verdejante elevada.' },
  { key: 'tile_mountain', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Rocha escarpada de montanha.' },
  { key: 'tile_farm_soil', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Terra arada de campo agrícola.' },
  { key: 'tile_yard_dirt', category: 'tile', tileWidth: 32, tileHeight: 32, description: 'Terra de quintal.' },

  // Objetos e vegetação
  { key: 'prop_tree_oak', category: 'prop', tileWidth: 48, tileHeight: 64, description: 'Carvalho frondoso.' },
  { key: 'prop_tree_pine', category: 'prop', tileWidth: 44, tileHeight: 64, description: 'Pinheiro setentrional.' },
  { key: 'prop_tree_blossom', category: 'prop', tileWidth: 48, tileHeight: 64, description: 'Árvore florida.' },
  { key: 'prop_tree_birch', category: 'prop', tileWidth: 44, tileHeight: 60, description: 'Bétula clara.' },
  { key: 'prop_rock_large', category: 'prop', tileWidth: 32, tileHeight: 32, description: 'Rochedo de pedra.' },
  { key: 'prop_rock_iron', category: 'prop', tileWidth: 32, tileHeight: 32, description: 'Veio de minério de ferro.' },
  { key: 'prop_well', category: 'prop', tileWidth: 32, tileHeight: 38, description: 'Poço de pedra da praça.' },
  { key: 'prop_market_stall', category: 'prop', tileWidth: 36, tileHeight: 40, description: 'Banca medieval de mercado.' },

  // Entidades
  { key: 'entity_horse', category: 'entity', tileWidth: 40, tileHeight: 34, description: 'Cavalo em 4 direções.' },
  { key: 'entity_boat', category: 'entity', tileWidth: 44, tileHeight: 28, description: 'Barco a remos em madeira.' },
  { key: 'entity_wildlife', category: 'entity', tileWidth: 32, tileHeight: 32, description: 'Veado, coelho e javali.' },
];
