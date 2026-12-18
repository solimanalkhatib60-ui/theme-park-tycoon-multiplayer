import { CATALOG } from './catalog.js';
import { CHARACTER_ROSTER, REQUIRED_ANIMATIONS } from './characters.js';

export const ASSET_PATHS = {
  modelsBase: '/assets/models',
  charactersBase: '/assets/models/characters',
  animationsBase: '/assets/animations',
  texturesBase: '/assets/textures',
  audioBase: '/assets/audio'
};

export const CHARACTER_PACK = {
  id: 'npc_pack_20',
  file: '20_npc_characters_pack_-_lowpoly.glb',
  path: `${ASSET_PATHS.charactersBase}/20_npc_characters_pack_-_lowpoly.glb`,
  expectedCount: 20
};

export const BASE_HUMANS = {
  male: {
    id: 'male',
    file: 'male.glb',
    path: `${ASSET_PATHS.charactersBase}/male.glb`,
    source: 'https://sketchfab.com/3d-models/basic-human-male-598d1d1866df48f999fabadb017429d1',
    author: 'DNC44 (@DNC44)',
    license: 'CC BY (Attribution Required)'
  },
  female: {
    id: 'female',
    file: 'female.glb',
    path: `${ASSET_PATHS.charactersBase}/female.glb`,
    source: 'https://sketchfab.com/3d-models/basic-human-female-aa64062267dc4324a04dfdd15f2d2c42',
    author: 'DNC44 (@DNC44)',
    license: 'CC BY (Attribution Required)'
  }
};

export const RIDE_CATEGORIES = new Set(['thrill', 'family', 'kids', 'water']);
export const FOOD_CATEGORIES = new Set(['restaurants', 'cafes']);
export const SHOP_CATEGORIES_SET = new Set(['retail']);

export const CHARACTER_REGISTRY = Object.fromEntries(
  CHARACTER_ROSTER.map((entry) => [
    entry.id,
    {
      ...entry,
      path: `${ASSET_PATHS.charactersBase}/${entry.file}`,
      fallbackPath: `${ASSET_PATHS.charactersBase}/${entry.fallback}`
    }
  ])
);

export const MODEL_REGISTRY = Object.fromEntries(
  CATALOG.filter((item) => Boolean(item.glb)).map((item) => [
    item.id,
    {
      id: item.id,
      file: item.glb,
      path: `${ASSET_PATHS.modelsBase}/${item.glb}`,
      category: item.category
    }
  ])
);

export const PBR_TEXTURE_SETS = {
  grass: { prefix: 'grass', basePath: ASSET_PATHS.texturesBase, suffixes: ['diff', 'nor', 'rough'] },
  cobblestone: { prefix: 'cobblestone', basePath: ASSET_PATHS.texturesBase, suffixes: ['diff', 'nor', 'rough'] },
  asphalt: { prefix: 'asphalt', basePath: ASSET_PATHS.texturesBase, suffixes: ['diff', 'nor', 'rough'] }
};

export { REQUIRED_ANIMATIONS };

export function isRideCategory(category) {
  return RIDE_CATEGORIES.has(category);
}

export function resolveCharacterEntry(idOrRole, gender = 'male') {
  if (idOrRole && CHARACTER_REGISTRY[idOrRole]) {
    return CHARACTER_REGISTRY[idOrRole];
  }
  const normalized = String(idOrRole || '').toLowerCase().replace(/\.glb$/, '');
  if (CHARACTER_REGISTRY[normalized]) {
    return CHARACTER_REGISTRY[normalized];
  }
  const byFallback = normalized === 'female' || gender === 'female' ? BASE_HUMANS.female : BASE_HUMANS.male;
  return {
    id: byFallback.id,
    file: byFallback.file,
    path: byFallback.path,
    fallback: byFallback.file,
    fallbackPath: byFallback.path,
    heightScale: byFallback.id === 'female' ? 0.95 : 1.0,
    role: 'visitor'
  };
}

export function resolveModelPath(filenameOrId) {
  if (!filenameOrId) return null;
  if (MODEL_REGISTRY[filenameOrId]) return MODEL_REGISTRY[filenameOrId].path;
  if (CHARACTER_REGISTRY[filenameOrId]) return CHARACTER_REGISTRY[filenameOrId].path;
  const clean = String(filenameOrId).trim();
  if (clean.startsWith('/assets/')) return clean;
  if (clean.startsWith('characters/')) return `${ASSET_PATHS.modelsBase}/${clean}`;
  if (clean === 'male.glb' || clean === 'female.glb') return `${ASSET_PATHS.charactersBase}/${clean}`;
  if (clean.startsWith('visitor_') || clean.startsWith('staff_')) {
    return `${ASSET_PATHS.charactersBase}/${clean}`;
  }
  return `${ASSET_PATHS.modelsBase}/${clean}`;
}
