import type { Config } from '@imgly/background-removal';
import type { AiRemovalProgress } from '../types/sticker';

export interface RemovalResult {
  cutoutSrc: string;
  isAiCutout: boolean;
  usedFallback: boolean;
  message?: string;
}

export type ProgressCallback = (progress: AiRemovalProgress) => void;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片读取失败'));
    img.src = src;
  });
}

function colorDistanceSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

/**
 * 纯本地零下载快速抠图兜底：
 * 从四边采样主背景色，使用广度优先泛洪去除连通背景，并对边缘做柔和羽化。
 */
export async function fastLocalCutout(imageSrc: string, maxDim = 640): Promise<string> {
  const img = await loadImageElement(imageSrc);
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return imageSrc;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // 采样四角背景像素均值
  const samples: Array<[number, number, number]> = [];
  const sampleStep = Math.max(2, Math.floor(Math.min(w, h) * 0.04));
  const corners = [
    [0, 0],
    [w - sampleStep, 0],
    [0, h - sampleStep],
    [w - sampleStep, h - sampleStep],
  ];
  for (const [cx, cy] of corners) {
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (let y = cy; y < Math.min(h, cy + sampleStep); y++) {
      for (let x = cx; x < Math.min(w, cx + sampleStep); x++) {
        const idx = (y * w + x) * 4;
        r += data[idx];
        g += data[idx + 1];
        b += data[idx + 2];
        count++;
      }
    }
    if (count > 0) samples.push([r / count, g / count, b / count]);
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const thresholdSq = 46 * 46;
  const softSq = 66 * 66;

  const tryEnqueue = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    let minDist = Infinity;
    for (const [sr, sg, sb] of samples) {
      const d = colorDistanceSq(r, g, b, sr, sg, sb);
      if (d < minDist) minDist = d;
    }
    if (minDist <= thresholdSq) {
      visited[pos] = 1;
      queue[tail++] = pos;
    } else if (minDist <= softSq) {
      const ratio = (minDist - thresholdSq) / (softSq - thresholdSq);
      data[idx + 3] = Math.min(data[idx + 3], Math.round(ratio * 255));
    }
  };

  for (let x = 0; x < w; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    data[pos * 4 + 3] = 0;
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x < w - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < h - 1) tryEnqueue(x, y + 1);
  }

  ctx.putImageData(imgData, 0, 0);
  return trimAndFitCanvas(canvas, 600);
}

/**
 * 自动裁切透明留白并居中缩放，让不同照片的毛孩子大小更统一。
 */
export function trimAndFitCanvas(sourceCanvas: HTMLCanvasElement, targetSize = 600): string {
  const ctx = sourceCanvas.getContext('2d');
  if (!ctx) return sourceCanvas.toDataURL('image/png');
  const { width: w, height: h } = sourceCanvas;
  const imgData = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let hasOpaque = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (imgData[(y * w + x) * 4 + 3] > 24) {
        hasOpaque = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!hasOpaque) return sourceCanvas.toDataURL('image/png');

  const bw = Math.max(1, maxX - minX + 1);
  const bh = Math.max(1, maxY - minY + 1);
  const out = document.createElement('canvas');
  out.width = targetSize;
  out.height = targetSize;
  const octx = out.getContext('2d');
  if (!octx) return sourceCanvas.toDataURL('image/png');

  const pad = targetSize * 0.06;
  const maxInner = targetSize - pad * 2;
  const scale = Math.min(maxInner / bw, maxInner / bh);
  const dw = bw * scale;
  const dh = bh * scale;
  octx.drawImage(
    sourceCanvas,
    minX,
    minY,
    bw,
    bh,
    (targetSize - dw) / 2,
    (targetSize - dh) / 2,
    dw,
    dh
  );
  return out.toDataURL('image/png');
}

async function blobToTrimmedDataUrl(blob: Blob): Promise<string> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImageElement(url);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 512;
    canvas.height = img.naturalHeight || 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return url;
    ctx.drawImage(img, 0, 0);
    return trimAndFitCanvas(canvas, 600);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * 默认浏览器本地真 AI 抠图（@imgly/background-removal）。
 * 如部署在自有服务器且配置了 VITE_AI_MODEL_PUBLIC_PATH，会优先从自有服务器拉取模型；
 * 当用户关闭 AI 抠图或遇到离线/模型加载失败时，自动回退到本地边缘泛洪抠图并提示可手动修边。
 */
export async function removePetBackground(
  source: File | Blob | string,
  options: {
    useAi: boolean;
    onProgress?: ProgressCallback;
  }
): Promise<RemovalResult> {
  const fallbackSrc = typeof source === 'string' ? source : URL.createObjectURL(source);

  if (!options.useAi) {
    options.onProgress?.({
      active: true,
      label: '本地快速抠图处理中',
      percent: 60,
      note: '已关闭 AI 模型，正在使用边缘色差快速去背景',
    });
    const cutoutSrc = await fastLocalCutout(fallbackSrc);
    if (typeof source !== 'string') URL.revokeObjectURL(fallbackSrc);
    return {
      cutoutSrc,
      isAiCutout: false,
      usedFallback: false,
    };
  }

  try {
    options.onProgress?.({
      active: true,
      label: '正在加载本地 AI 抠图引擎',
      percent: 8,
      note: '首次使用会缓存模型到浏览器，照片全程不上传',
    });

    const { removeBackground } = await import('@imgly/background-removal');
    const customModelPath = import.meta.env.VITE_AI_MODEL_PUBLIC_PATH?.trim();

    const config: Config = {
      model: 'isnet_quint8',
      output: {
        format: 'image/png',
        quality: 0.9,
      },
      ...(customModelPath
        ? {
            publicPath: customModelPath.endsWith('/') ? customModelPath : `${customModelPath}/`,
          }
        : {}),
      progress: (key: string, current: number, total: number) => {
        const ratio = total > 0 ? Math.min(1, current / total) : 0;
        const percent = Math.max(8, Math.min(96, Math.round(ratio * 100)));
        const isFetch = key.startsWith('fetch:');
        options.onProgress?.({
          active: true,
          label: isFetch ? `下载 AI 模型缓存 (${percent}%)` : `本地 AI 识别主体边缘 (${percent}%)`,
          percent,
          note: '全部在浏览器本地完成，照片不上传服务器',
        });
      },
    };

    const resultBlob = await removeBackground(source, config);
    options.onProgress?.({
      active: true,
      label: '正在裁剪对齐并生成透明贴纸',
      percent: 98,
      note: '马上就好',
    });
    const cutoutSrc = await blobToTrimmedDataUrl(resultBlob);
    if (typeof source !== 'string') URL.revokeObjectURL(fallbackSrc);
    return {
      cutoutSrc,
      isAiCutout: true,
      usedFallback: false,
    };
  } catch (err) {
    console.warn('[AI抠图] 自动回退到本地快速抠图:', err);
    options.onProgress?.({
      active: true,
      label: 'AI 模型暂时不可用，已切换本地快速抠图',
      percent: 75,
      note: '可在精修工坊用「修边画笔」两笔擦干净',
    });
    const cutoutSrc = await fastLocalCutout(fallbackSrc);
    if (typeof source !== 'string') URL.revokeObjectURL(fallbackSrc);
    return {
      cutoutSrc,
      isAiCutout: false,
      usedFallback: true,
      message: '当前网络无法拉取 AI 模型，已自动用本地快速抠图兜底，可在精修工坊打开修边画笔微调。',
    };
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsDataURL(file);
  });
}
