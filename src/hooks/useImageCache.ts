import { useEffect, useState } from 'react';

const sharedImageMap = new Map<string, HTMLImageElement>();
const pendingMap = new Map<string, Promise<HTMLImageElement>>();

function fetchImage(src: string): Promise<HTMLImageElement> {
  const cached = sharedImageMap.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const existing = pendingMap.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      sharedImageMap.set(src, img);
      pendingMap.delete(src);
      resolve(img);
    };
    img.onerror = (err) => {
      pendingMap.delete(src);
      reject(err);
    };
    img.src = src;
  });

  pendingMap.set(src, promise);
  return promise;
}

export function getCachedImage(src: string): HTMLImageElement | null {
  const img = sharedImageMap.get(src);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export function ensureImageLoaded(src: string): Promise<HTMLImageElement> {
  return fetchImage(src);
}

/**
 * 批量预加载图片并缓存 HTMLImageElement，供 Canvas 动画与导出直接复用。
 */
export function useImageCache(urls: string[]): number {
  const [version, setVersion] = useState(0);
  const key = Array.from(new Set(urls.filter(Boolean))).sort().join('|');

  useEffect(() => {
    let active = true;
    const list = key ? key.split('|') : [];
    const missing = list.filter((url) => !getCachedImage(url));
    if (missing.length === 0) return;

    Promise.allSettled(missing.map((url) => fetchImage(url))).then(() => {
      if (active) setVersion((v) => v + 1);
    });

    return () => {
      active = false;
    };
  }, [key]);

  return version;
}
