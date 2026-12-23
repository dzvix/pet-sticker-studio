import { useEffect, useRef, useLayoutEffect } from 'react';
import type { StickerItem } from '../types/sticker';
import { renderStickerFrame, loopDuration, stickerSource } from '../engine/canvasRenderer';
import { ensureImageLoaded, getCachedImage } from '../hooks/useImageCache';

interface StickerCanvasProps {
  sticker: StickerItem;
  size: number;
  animated?: boolean;
  playing?: boolean;
  className?: string;
}

export function useStickerCanvas(sticker: StickerItem, size: number, playing: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef(sticker);
  const phase = useRef(0);
  const src = stickerSource(sticker);
  const running = playing && (sticker.motion !== 'none' || sticker.moodFilter === 'golden');
  const draw = () => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(size * dpr);
    if (el.width !== px || el.height !== px) el.width = el.height = px;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = current.current;
    renderStickerFrame(
      ctx,
      s,
      getCachedImage(stickerSource(s)) || getCachedImage(s.cutoutSrc) || getCachedImage(s.rawSrc),
      size,
      phase.current
    );
  };
  useLayoutEffect(() => {
    current.current = sticker;
    draw();
  }, [sticker, size]);
  useEffect(() => {
    let active = true;
    if (!getCachedImage(src))
      ensureImageLoaded(src)
        .then(() => {
          if (active) draw();
        })
        .catch(() => {
          /* keep fallback */
        });
    return () => {
      active = false;
    };
  }, [src, size]);
  useEffect(() => {
    if (!running) return;
    let previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(100, now - previous));
      previous = now;
      phase.current = (phase.current + dt / loopDuration(current.current)) % 1;
      draw();
      frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, size]);
  return canvas;
}

export function StickerCanvas({
  sticker,
  size,
  animated = true,
  playing = true,
  className,
}: StickerCanvasProps) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const canvas = useStickerCanvas(sticker, size, animated && playing && !reduced);
  return <canvas ref={canvas} className={className} />;
}
