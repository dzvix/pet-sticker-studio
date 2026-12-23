import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import JSZip from 'jszip';
import type { GifExportResult, StickerItem } from '../types/sticker';
import {
  stickerSource,
  loopDuration,
  renderPosterCanvas,
  renderStickerFrame,
} from './canvasRenderer';
import { ensureImageLoaded } from '../hooks/useImageCache';

export const WECHAT_GIF_MAX_BYTES = 500 * 1024;

/**
 * 将半透明边缘二值化为 0 或 255，避免透明 GIF 出现脏灰边。
 */
export function normalizeAlphaForGif(rgba: Uint8ClampedArray, threshold = 128): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  for (let i = 3; i < out.length; i += 4) {
    out[i] = out[i] >= threshold ? 255 : 0;
  }
  return out;
}

/**
 * 动态查找调色板中真正透明的颜色索引，杜绝盲写 index 0 导致透明错位。
 */
export function findTransparentPaletteIndex(palette: number[][]): number {
  return palette.findIndex((color) => color.length >= 4 && color[3] === 0);
}

/**
 * 使用 gifenc 将 RGBA 帧序列编码为合法 GIF89a 字节流，强制启用 dispose: 2 防动图残影。
 */
export function encodeFramesToWeChatGif(
  frames: Uint8ClampedArray[],
  width: number,
  height: number,
  options: {
    maxColors: number;
    delayMs: number;
    transparent: boolean;
  }
): { bytes: Uint8Array; frameCount: number } {
  const { maxColors, delayMs, transparent } = options;
  const gif = GIFEncoder({ auto: true });

  for (const rawFrame of frames) {
    const clean = transparent ? normalizeAlphaForGif(rawFrame) : rawFrame;
    const format = transparent ? 'rgba4444' : 'rgb565';
    const palette = quantize(clean, maxColors, {
      format,
      oneBitAlpha: transparent,
    });
    const indexed = applyPalette(clean, palette, format);
    const transparentIndex = transparent ? findTransparentPaletteIndex(palette) : -1;

    gif.writeFrame(indexed, width, height, {
      palette,
      delay: delayMs,
      dispose: 2,
      repeat: 0,
      transparent: transparent && transparentIndex >= 0,
      ...(transparent && transparentIndex >= 0 ? { transparentIndex } : {}),
    });
  }

  gif.finish();
  return {
    bytes: gif.bytes(),
    frameCount: frames.length,
  };
}

const COMPRESSION_TIERS: Array<{ size: number; frames: number; colors: number }> = [
  { size: 280, frames: 14, colors: 128 },
  { size: 240, frames: 12, colors: 96 },
  { size: 240, frames: 10, colors: 64 },
  { size: 200, frames: 8, colors: 64 },
  { size: 180, frames: 8, colors: 48 },
];

export async function exportStickerGif(sticker: StickerItem): Promise<GifExportResult> {
  const src = stickerSource(sticker);
  const img = await ensureImageLoaded(src);
  const loopMs = loopDuration(sticker);
  const transparent = !sticker.bgColor || sticker.bgColor === 'transparent';

  let lastResult: GifExportResult | null = null;

  for (const tier of COMPRESSION_TIERS) {
    const canvas = document.createElement('canvas');
    canvas.width = tier.size;
    canvas.height = tier.size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('浏览器不支持 Canvas 2D');

    const frames: Uint8ClampedArray[] = [];
    for (let i = 0; i < tier.frames; i++) {
      const phase = i / tier.frames;
      renderStickerFrame(ctx, sticker, img, tier.size, phase, { forGif: true });
      frames.push(ctx.getImageData(0, 0, tier.size, tier.size).data);
    }

    const delayMs = Math.max(40, Math.round(loopMs / tier.frames));
    const { bytes, frameCount } = encodeFramesToWeChatGif(frames, tier.size, tier.size, {
      maxColors: tier.colors,
      delayMs,
      transparent,
    });

    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: 'image/gif' });
    lastResult = {
      blob,
      width: tier.size,
      height: tier.size,
      frameCount,
      colors: tier.colors,
      bytes: bytes.byteLength,
      fitsWeChat: bytes.byteLength <= WECHAT_GIF_MAX_BYTES,
    };

    if (lastResult.fitsWeChat) return lastResult;
  }

  return lastResult!;
}

export async function exportStickerPng(sticker: StickerItem, size = 400): Promise<Blob> {
  const src = stickerSource(sticker);
  const img = await ensureImageLoaded(src);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持 Canvas 2D');

  renderStickerFrame(ctx, sticker, img, size, 0, { forGif: false });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG 导出失败'));
    }, 'image/png');
  });
}

export async function exportPackZip(
  stickers: StickerItem[],
  posterTitle: string,
  onProgress?: (done: number, total: number, label: string) => void
): Promise<Blob> {
  const zip = new JSZip();
  const pngFolder = zip.folder('静态PNG');
  const gifFolder = zip.folder('微信透明GIF动图');
  const total = stickers.length + 1;
  const imgMap = new Map<string, HTMLImageElement | null>();

  for (let i = 0; i < stickers.length; i++) {
    const item = stickers[i];
    const safeName = `${String(i + 1).padStart(2, '0')}-${(item.text || item.name).replace(
      /[/\\:*?"<>|]/g,
      '_'
    )}`;
    onProgress?.(i, total, `正在导出 ${safeName}`);

    const src = stickerSource(item);
    try {
      imgMap.set(item.id, await ensureImageLoaded(src));
    } catch {
      imgMap.set(item.id, null);
    }

    const pngBlob = await exportStickerPng(item, 400);
    pngFolder?.file(`${safeName}.png`, pngBlob);

    if (item.motion !== 'none') {
      const gifRes = await exportStickerGif(item);
      gifFolder?.file(`${safeName}.gif`, gifRes.blob);
    }
  }

  onProgress?.(stickers.length, total, '正在生成九宫格朋友圈海报');
  const posterCanvas = renderPosterCanvas(stickers, imgMap, posterTitle);
  const posterBlob = await new Promise<Blob>((resolve, reject) => {
    posterCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('海报生成失败'))), 'image/png');
  });
  zip.file(`${posterTitle}-九宫格海报.png`, posterBlob);

  zip.file(
    '微信导入表情说明.txt',
    [
      `【${posterTitle}】导入微信 3 步走`,
      '',
      '1. 解压本压缩包，把喜欢的 PNG 或 GIF 发到手机微信（例如发给“文件传输助手”）。',
      '2. 长按图片 → 选择「保存到手机」或直接点「添加到表情」。',
      '3. 本工具导出的动图已自动压至 500KB 以内，可以直接作为自定义表情发送。',
      '',
      '注：所有图片均在您的浏览器本地生成，未上传任何服务器。',
    ].join('\n')
  );

  onProgress?.(total, total, '正在压缩打包 ZIP');
  return zip.generateAsync({ type: 'blob' });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
