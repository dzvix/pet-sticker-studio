import { PACK_THEMES } from '../data/presets';
import type {
  AccessoryKind,
  FontStyle,
  FrameStyle,
  MoodFilter,
  MotionType,
  PackThemeId,
  PetSourceAsset,
  StickerItem,
} from '../types/sticker';

interface RemixRecipe {
  label: string;
  frameStyle: FrameStyle;
  moodFilter: MoodFilter;
  motion: MotionType;
  fontStyle: FontStyle;
  textColor: string;
  petScale: number;
  petPos: { x: number; y: number };
  outlineWidth: number;
  accessories: Array<{
    kind: AccessoryKind;
    x: number;
    y: number;
    scale: number;
    rotation: number;
  }>;
}

const REMIX_RECIPES: RemixRecipe[] = [
  {
    label: '经典白边',
    frameStyle: 'sticker',
    moodFilter: 'normal',
    motion: 'shake',
    fontStyle: 'bold-stroke',
    textColor: '#FFFFFF',
    petScale: 1.0,
    petPos: { x: 0.5, y: 0.46 },
    outlineWidth: 10,
    accessories: [{ kind: 'question', x: 0.78, y: 0.22, scale: 1.05, rotation: 0.14 }],
  },
  {
    label: '大头特写',
    frameStyle: 'comic',
    moodFilter: 'comic-ink',
    motion: 'bounce',
    fontStyle: 'comic-pop',
    textColor: '#FFE259',
    petScale: 1.24,
    petPos: { x: 0.5, y: 0.53 },
    outlineWidth: 8,
    accessories: [{ kind: 'sparkle', x: 0.2, y: 0.22, scale: 0.95, rotation: 0 }],
  },
  {
    label: '失去梦想',
    frameStyle: 'sticker',
    moodFilter: 'dreamless',
    motion: 'sleep',
    fontStyle: 'hand-soft',
    textColor: '#FFFFFF',
    petScale: 0.96,
    petPos: { x: 0.5, y: 0.48 },
    outlineWidth: 9,
    accessories: [{ kind: 'sweat', x: 0.76, y: 0.24, scale: 1.0, rotation: 0 }],
  },
  {
    label: '红温破防',
    frameStyle: 'sticker',
    moodFilter: 'rage',
    motion: 'vibrate',
    fontStyle: 'comic-pop',
    textColor: '#FFE259',
    petScale: 1.12,
    petPos: { x: 0.5, y: 0.49 },
    outlineWidth: 12,
    accessories: [{ kind: 'anger', x: 0.76, y: 0.21, scale: 1.05, rotation: 0 }],
  },
  {
    label: '复古拍立得',
    frameStyle: 'polaroid',
    moodFilter: 'normal',
    motion: 'peek',
    fontStyle: 'label-bar',
    textColor: '#231F1C',
    petScale: 0.96,
    petPos: { x: 0.5, y: 0.47 },
    outlineWidth: 6,
    accessories: [{ kind: 'drumstick', x: 0.22, y: 0.54, scale: 0.92, rotation: -0.25 }],
  },
  {
    label: '复古像素',
    frameStyle: 'round',
    moodFilter: 'pixel',
    motion: 'spin',
    fontStyle: 'bold-stroke',
    textColor: '#5CE1E6',
    petScale: 1.02,
    petPos: { x: 0.5, y: 0.45 },
    outlineWidth: 8,
    accessories: [{ kind: 'sparkle', x: 0.8, y: 0.23, scale: 0.95, rotation: 0 }],
  },
  {
    label: '软萌蜜桃',
    frameStyle: 'round',
    moodFilter: 'peach',
    motion: 'heartbeat',
    fontStyle: 'hand-soft',
    textColor: '#FF8FAB',
    petScale: 1.06,
    petPos: { x: 0.5, y: 0.46 },
    outlineWidth: 8,
    accessories: [{ kind: 'heart', x: 0.77, y: 0.22, scale: 1.0, rotation: 0.12 }],
  },
  {
    label: '暗中观察',
    frameStyle: 'sticker',
    moodFilter: 'comic-ink',
    motion: 'peek',
    fontStyle: 'label-bar',
    textColor: '#231F1C',
    petScale: 1.18,
    petPos: { x: 0.5, y: 0.56 },
    outlineWidth: 10,
    accessories: [{ kind: 'zzz', x: 0.76, y: 0.23, scale: 0.95, rotation: 0 }],
  },
  {
    label: '社畜日常',
    frameStyle: 'polaroid',
    moodFilter: 'dreamless',
    motion: 'sparkle',
    fontStyle: 'bold-stroke',
    textColor: '#FFE259',
    petScale: 1.0,
    petPos: { x: 0.5, y: 0.47 },
    outlineWidth: 8,
    accessories: [{ kind: 'question', x: 0.22, y: 0.22, scale: 0.95, rotation: -0.14 }],
  },
];

function seededShuffle<T>(list: T[], seed: number): T[] {
  const arr = [...list];
  let s = (Math.abs(Math.floor(seed)) || 1) * 1664525 + 1013904223;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 核心裂变引擎：哪怕只有 1 张毛孩子照片，也能自动裂变出 6 或 9 张
 * 构图、框型、情绪滤镜、动效、配件与热梗台词均不同的表情包套组。
 */
export function generateRemixPack(
  sources: PetSourceAsset[],
  options: {
    count: 6 | 9;
    themeId: PackThemeId;
    seed?: number;
  }
): StickerItem[] {
  if (sources.length === 0) return [];
  const theme = PACK_THEMES.find((t) => t.id === options.themeId) || PACK_THEMES[0];
  const seed = options.seed ?? Date.now();
  const captions = seededShuffle(theme.captionPool, seed);
  const recipes =
    options.seed !== undefined
      ? [REMIX_RECIPES[0], ...seededShuffle(REMIX_RECIPES.slice(1), seed + 17)]
      : REMIX_RECIPES;

  return Array.from({ length: options.count }, (_, idx) => {
    const asset = sources[idx % sources.length];
    const recipe = recipes[idx % recipes.length];
    const text = captions[idx % captions.length] || theme.customTexts[0] || '你再说一遍';

    return {
      id: `gen-${seed}-${idx}-${asset.id}`,
      name: `${asset.name} · ${recipe.label}`,
      sourceKey: asset.sourceKey,
      rawSrc: asset.rawSrc,
      cutoutSrc: asset.cutoutSrc,
      isAiCutout: asset.isAiCutout,
      isDemoPreset: asset.isDemoPreset,
      frameStyle: recipe.frameStyle,
      moodFilter: recipe.moodFilter,
      outlineWidth: recipe.outlineWidth,
      motion: recipe.motion,
      text,
      fontStyle: recipe.fontStyle,
      textColor: recipe.textColor,
      textPos: { x: 0.5, y: 0.86 },
      textScale: 1,
      petPos: { ...recipe.petPos },
      petScale: recipe.petScale,
      accessories: recipe.accessories.map((acc, aIdx) => ({
        id: `acc-${seed}-${idx}-${aIdx}`,
        ...acc,
      })),
    };
  });
}

/**
 * 保留现有每张照片与手动修边结果，随机重洗整套的梗词、情绪滤镜、动效与配件。
 */
export function remixExistingStickers(
  stickers: StickerItem[],
  themeId: PackThemeId,
  seed: number = Date.now()
): StickerItem[] {
  const theme = PACK_THEMES.find((t) => t.id === themeId) || PACK_THEMES[0];
  const captions = seededShuffle(theme.captionPool, seed + 5);
  const recipes = seededShuffle(REMIX_RECIPES, seed + 29);

  return stickers.map((item, idx) => {
    const recipe = recipes[idx % recipes.length];
    return {
      ...item,
      frameStyle: recipe.frameStyle,
      moodFilter: recipe.moodFilter,
      motion: recipe.motion,
      fontStyle: recipe.fontStyle,
      textColor: recipe.textColor,
      text: captions[idx % captions.length] || item.text,
      petPos: { ...recipe.petPos },
      petScale: recipe.petScale,
      accessories: recipe.accessories.map((acc, aIdx) => ({
        id: `rmx-${seed}-${idx}-${aIdx}`,
        ...acc,
      })),
    };
  });
}

export function pickNextCaption(themeId: PackThemeId, current: string): string {
  const theme = PACK_THEMES.find((t) => t.id === themeId) || PACK_THEMES[0];
  const pool = theme.captionPool;
  const idx = pool.indexOf(current);
  if (idx >= 0) return pool[(idx + 1) % pool.length];
  return pool[Math.floor(Math.random() * pool.length)] || current;
}
