import { PACK_THEMES } from '../data/presets';
import type {
  AiProviderConfig,
  AiProviderKind,
  AiRedrawStyle,
  AiRemovalProgress,
  PackThemeId,
  StickerItem,
} from '../types/sticker';
import { fastLocalCutout, removePetBackground, trimAndFitCanvas } from './backgroundRemoval';

export interface SliceRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const STYLE_PROMPT_DESC: Record<AiRedrawStyle, string> = {
  chibi: 'cute chibi hand-drawn cartoon sticker illustration with thick clean white outline and expressive eyes',
  clay3d: 'adorable 3D clay toy figurine style, soft matte texture, studio rim light, chunky cute proportions',
  manga: 'funny expressive Japanese manga doodle style, bold ink lines, dramatic reaction symbols',
  watercolor: 'warm cozy watercolor storybook illustration style, soft brush strokes, charming expression',
};

const EXPRESSION_LABELS = [
  'happy laughing',
  'crying dramatic tears',
  'angry steaming',
  'shocked jaw dropped',
  'smug cool sunglasses',
  'sleepy hugging pillow',
  'begging with puppy eyes',
  'facepalm speechless',
  'finger heart love',
];

const EXPRESSION_CAPTIONS: Record<number, { motion: StickerItem['motion']; fallback: string }> = {
  0: { motion: 'sparkle', fallback: '哈哈笑死' },
  1: { motion: 'vibrate', fallback: '委屈大哭' },
  2: { motion: 'shake', fallback: '红温破防' },
  3: { motion: 'bounce', fallback: '震惊我一整年' },
  4: { motion: 'spin', fallback: '酷到没朋友' },
  5: { motion: 'sleep', fallback: '已读已睡' },
  6: { motion: 'heartbeat', fallback: '求求你啦' },
  7: { motion: 'peek', fallback: '没眼看了' },
  8: { motion: 'heartbeat', fallback: '贴贴爱你' },
};

/**
 * 生成发给生图大模型的 3×3 九宫格白底贴纸表提示词（保留同一只毛孩子的花色与品种特征）。
 */
export function buildStickerGridPrompt(style: AiRedrawStyle): string {
  const styleDesc = STYLE_PROMPT_DESC[style] || STYLE_PROMPT_DESC.chibi;
  const cells = EXPRESSION_LABELS.map((expr, i) => `${i + 1}) ${expr}`).join(', ');
  return [
    `Create a clean 3x3 grid sticker sheet of the exact same pet from the reference photo (keep identical fur pattern, markings, ear shape, and personality).`,
    `Art style: ${styleDesc}.`,
    `Solid pure white background (#FFFFFF), zero grid lines, zero borders, zero text, zero captions, generous white margin around each sticker so each cell can be sliced cleanly.`,
    `9 distinct expressions and poses: ${cells}.`,
  ].join(' ');
}

/**
 * 计算规则网格（默认 3×3）带内缩边距的切片矩形，防止边缘像素互相串图。
 */
export function computeGridSliceRects(
  width: number,
  height: number,
  rows = 3,
  cols = 3,
  insetRatio = 0.03
): SliceRect[] {
  const cellW = width / cols;
  const cellH = height / rows;
  const insetX = cellW * insetRatio;
  const insetY = cellH * insetRatio;

  const rects: SliceRect[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = Math.max(0, Math.round(c * cellW + insetX));
      const y = Math.max(0, Math.round(r * cellH + insetY));
      const maxW = Math.max(1, width - x);
      const maxH = Math.max(1, height - y);
      const w = Math.min(maxW, Math.max(1, Math.round(cellW - insetX * 2)));
      const h = Math.min(maxH, Math.max(1, Math.round(cellH - insetY * 2)));
      rects.push({ x, y, w, h });
    }
  }
  return rects;
}

/**
 * 从 Gemini 原生 / OpenAI 兼容 / 自有代理接口响应中提取图片 Data URL 或 URL。
 */
export function extractImageFromProviderResponse(
  provider: AiProviderKind,
  payload: unknown
): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, any>;

  if (provider === 'gemini') {
    const parts = obj.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
      for (const p of parts) {
        const inline = p?.inlineData || p?.inline_data;
        if (inline?.data) {
          const mime = inline.mimeType || inline.mime_type || 'image/png';
          return `data:${mime};base64,${inline.data}`;
        }
      }
    }
    return null;
  }

  if (provider === 'openai-compat') {
    const first = obj.data?.[0];
    if (first?.b64_json) return `data:image/png;base64,${first.b64_json}`;
    if (typeof first?.url === 'string' && first.url) return first.url;
    return null;
  }

  // custom-proxy
  if (typeof obj.image === 'string' && obj.image) return obj.image;
  if (typeof obj.imageUrl === 'string' && obj.imageUrl) return obj.imageUrl;
  if (obj.data?.[0]?.b64_json) return `data:image/png;base64,${obj.data[0].b64_json}`;
  if (typeof obj.data?.[0]?.url === 'string') return obj.data[0].url;
  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('九宫格图片加载失败'));
    img.src = src;
  });
}

function splitDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (match) return { mimeType: match[1], base64: match[2] };
  return { mimeType: 'image/jpeg', base64: dataUrl };
}

/**
 * 调用用户配置的生图 API 或自有服务器中转接口生成 3×3 九宫格毛孩子表情大图。
 */
export async function generateAiRedrawGrid(
  rawPetDataUrl: string,
  config: AiProviderConfig,
  onProgress?: (progress: AiRemovalProgress) => void
): Promise<string> {
  const prompt = buildStickerGridPrompt(config.style);
  const { mimeType, base64 } = splitDataUrl(rawPetDataUrl);

  onProgress?.({
    active: true,
    label: '正在调用 AI 重画 9 种全新表情',
    percent: 25,
    note: '通常需要 10–25 秒，生成后会自动切片并加白边动效',
  });

  if (config.provider === 'custom-proxy') {
    const endpoint = config.baseUrl.trim() || import.meta.env.VITE_AI_GEN_ENDPOINT?.trim();
    if (!endpoint) {
      throw new Error('请先填写你的服务器生图接口地址（或构建时配置 VITE_AI_GEN_ENDPOINT）');
    }
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey.trim() ? { Authorization: `Bearer ${config.apiKey.trim()}` } : {}),
      },
      body: JSON.stringify({
        image: rawPetDataUrl,
        prompt,
        style: config.style,
        model: config.model || undefined,
      }),
    });
    if (!resp.ok) {
      throw new Error(`服务器生图接口报错（HTTP ${resp.status}）`);
    }
    const json = await resp.json();
    const out = extractImageFromProviderResponse('custom-proxy', json);
    if (!out) throw new Error('接口未返回有效的九宫格图片字段（需包含 image 或 imageUrl）');
    return out;
  }

  if (config.provider === 'gemini') {
    if (!config.apiKey.trim()) throw new Error('请先填写 Gemini API Key');
    const base = (config.baseUrl.trim() || 'https://generativelanguage.googleapis.com').replace(/\/$/, '');
    const model = config.model.trim() || 'gemini-2.5-flash-image';
    const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64 } },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ['IMAGE', 'TEXT'],
        },
      }),
    });
    if (!resp.ok) throw new Error(`Gemini 接口返回 HTTP ${resp.status}`);
    const json = await resp.json();
    const out = extractImageFromProviderResponse('gemini', json);
    if (!out) throw new Error('Gemini 响应中未找到生成的图片，请确认模型支持图像输出');
    return out;
  }

  // openai-compat
  if (!config.apiKey.trim()) throw new Error('请先填写 API Key');
  const base = (config.baseUrl.trim() || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = config.model.trim() || 'gpt-image-1';
  const form = new FormData();
  const rawBlob = await (await fetch(rawPetDataUrl)).blob();
  form.append('model', model);
  form.append('prompt', prompt);
  form.append('size', '1024x1024');
  form.append('image', rawBlob, 'pet.png');

  const resp = await fetch(`${base}/images/edits`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.apiKey.trim()}` },
    body: form,
  });
  if (!resp.ok) throw new Error(`OpenAI 兼容接口返回 HTTP ${resp.status}`);
  const json = await resp.json();
  const out = extractImageFromProviderResponse('openai-compat', json);
  if (!out) throw new Error('接口未返回图片 data[0].b64_json 或 url');
  return out;
}

/**
 * 将任意 3×3 九宫格白底贴纸大图自动切分成 9 张独立的透明微信表情贴纸。
 */
export async function sliceGridImageToStickers(
  gridSrc: string,
  options: {
    rows?: number;
    cols?: number;
    themeId: PackThemeId;
    useAiCutout: boolean;
    onProgress?: (progress: AiRemovalProgress) => void;
  }
): Promise<StickerItem[]> {
  const rows = options.rows ?? 3;
  const cols = options.cols ?? 3;
  const img = await loadImage(gridSrc);
  const w = img.naturalWidth || 900;
  const h = img.naturalHeight || 900;
  const rects = computeGridSliceRects(w, h, rows, cols, 0.025);
  const theme = PACK_THEMES.find((t) => t.id === options.themeId) || PACK_THEMES[0];

  const items: StickerItem[] = [];
  for (let i = 0; i < rects.length; i++) {
    const rect = rects[i];
    options.onProgress?.({
      active: true,
      label: `正在自动切片抠图 (${i + 1}/${rects.length})`,
      percent: Math.round(((i + 1) / rects.length) * 100),
      note: '白底九宫格会自动去底并居中对齐',
    });

    const cellCanvas = document.createElement('canvas');
    cellCanvas.width = rect.w;
    cellCanvas.height = rect.h;
    const cctx = cellCanvas.getContext('2d');
    if (!cctx) continue;
    cctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
    const cellDataUrl = cellCanvas.toDataURL('image/png');

    let cutoutSrc = cellDataUrl;
    let isAiCutout = false;
    if (options.useAiCutout) {
      const removed = await removePetBackground(cellDataUrl, { useAi: true });
      cutoutSrc = removed.cutoutSrc;
      isAiCutout = removed.isAiCutout;
    } else {
      const fast = await fastLocalCutout(cellDataUrl, 520);
      cutoutSrc = fast || trimAndFitCanvas(cellCanvas, 600);
    }

    const meta = EXPRESSION_CAPTIONS[i] || { motion: 'bounce', fallback: '真可爱' };
    const caption = theme.captionPool[i] || meta.fallback;

    items.push({
      id: `grid-${Date.now()}-${i}`,
      name: `AI表情 ${i + 1}`,
      sourceKey: 'custom',
      rawSrc: cellDataUrl,
      cutoutSrc,
      isAiCutout,
      isDemoPreset: false,
      frameStyle: 'sticker',
      moodFilter: 'normal',
      outlineWidth: 10,
      motion: meta.motion,
      text: caption,
      fontStyle: i % 2 === 0 ? 'bold-stroke' : 'comic-pop',
      textColor: i % 2 === 0 ? '#FFFFFF' : '#FFE259',
      textPos: { x: 0.5, y: 0.86 },
      textScale: 1,
      petPos: { x: 0.5, y: 0.45 },
      petScale: 1,
      accessories: [],
    });
  }

  return items;
}

const STORAGE_KEY = 'pet-sticker-ai-config-v1';

export const DEFAULT_AI_CONFIG: AiProviderConfig = {
  provider: 'gemini',
  baseUrl: '',
  apiKey: '',
  model: 'gemini-2.5-flash-image',
  style: 'chibi',
};

export function loadSavedAiConfig(): AiProviderConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AI_CONFIG };
    const parsed = JSON.parse(raw) as Partial<AiProviderConfig>;
    return { ...DEFAULT_AI_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_AI_CONFIG };
  }
}

export function saveAiConfig(config: AiProviderConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // 隐私模式可能禁写 localStorage，静默忽略
  }
}
