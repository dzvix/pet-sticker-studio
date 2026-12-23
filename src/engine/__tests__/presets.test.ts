import { describe, it, expect } from 'vitest';
import {
  ACCESSORY_OPTIONS,
  CHAT_SCENARIOS,
  FONT_OPTIONS,
  FRAME_OPTIONS,
  MOOD_FILTER_OPTIONS,
  MOTION_OPTIONS,
  PACK_THEMES,
  applyThemeToStickers,
  createDefaultDemoStickers,
} from '../../data/presets';
import { computeMotionTransform } from '../canvasRenderer';
import type { MotionType } from '../../types/sticker';

describe('presets & motion math', () => {
  it('provides 6 default Episode 30 border collie stickers with raw and cutout paths', () => {
    const items = createDefaultDemoStickers('worker');
    expect(items).toHaveLength(6);
    const keys = items.map((i) => i.sourceKey);
    expect(keys).toEqual(['curious', 'happy', 'sleep', 'eat', 'idle', 'walk']);
    for (const item of items) {
      expect(item.rawSrc).toMatch(/^\.\/demo-pet\/.+-raw\.jpg$/);
      expect(item.cutoutSrc).toMatch(/^\.\/demo-pet\/.+-cut\.(webp|png)$/);
      expect(item.isDemoPreset).toBe(true);
      expect(item.text.length).toBeGreaterThan(0);
    }
  });

  it('defines 4 pack themes and updates captions/motions when switched', () => {
    expect(PACK_THEMES).toHaveLength(4);
    const initial = createDefaultDemoStickers('worker');
    const sarcastic = applyThemeToStickers(initial, 'sarcastic');
    expect(sarcastic).toHaveLength(6);
    expect(sarcastic.some((item, idx) => item.text !== initial[idx].text)).toBe(true);

    const begging = applyThemeToStickers(sarcastic, 'begging');
    expect(begging.every((item) => item.text.trim().length > 0)).toBe(true);
  });

  it('defines expanded studio options: 7 frames, 9 filters, 13 motions, 7 fonts, 18 accessories', () => {
    expect(FRAME_OPTIONS).toHaveLength(7);
    expect(MOOD_FILTER_OPTIONS).toHaveLength(9);
    expect(MOTION_OPTIONS).toHaveLength(13);
    expect(FONT_OPTIONS).toHaveLength(7);
    expect(ACCESSORY_OPTIONS).toHaveLength(18);
    expect(CHAT_SCENARIOS).toHaveLength(4);
  });

  it('computes finite, seamless looping transforms for all 13 motion types with intensity scaling', () => {
    const motions: MotionType[] = [
      'none',
      'shake',
      'bounce',
      'vibrate',
      'peek',
      'sleep',
      'spin',
      'sparkle',
      'heartbeat',
      'nod',
      'zoom-shock',
      'float',
      'party',
    ];

    for (const motion of motions) {
      const start = computeMotionTransform(motion, 0, 1);
      const mid = computeMotionTransform(motion, 0.25, 1);
      const intense = computeMotionTransform(motion, 0.25, 1.6);
      const end = computeMotionTransform(motion, 1, 1);

      for (const snap of [start, mid, intense, end]) {
        expect(Number.isFinite(snap.tx)).toBe(true);
        expect(Number.isFinite(snap.ty)).toBe(true);
        expect(Number.isFinite(snap.scaleX)).toBe(true);
        expect(Number.isFinite(snap.scaleY)).toBe(true);
        expect(Number.isFinite(snap.rotation)).toBe(true);
      }

      if (motion === 'spin') {
        expect(end.rotation - start.rotation).toBeCloseTo(Math.PI * 2, 4);
      } else {
        expect(end.tx).toBeCloseTo(start.tx, 4);
        expect(end.ty).toBeCloseTo(start.ty, 4);
        expect(end.scaleX).toBeCloseTo(start.scaleX, 4);
        expect(end.scaleY).toBeCloseTo(start.scaleY, 4);
        expect(end.rotation).toBeCloseTo(start.rotation, 4);
      }
    }

    const shakeNormal = computeMotionTransform('shake', 0.25, 1);
    const shakeStrong = computeMotionTransform('shake', 0.25, 1.6);
    expect(Math.abs(shakeStrong.rotation)).toBeGreaterThan(Math.abs(shakeNormal.rotation));
  });
});
