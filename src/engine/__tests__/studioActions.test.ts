import { loopDuration } from '../canvasRenderer';
import { describe, it, expect } from 'vitest';
import {
  SCENE_PRESETS,
  applyScenePreset,
  EXCUSE_CAPTIONS,
  pickNextExcuseCaption,
  applyStyleToAllStickers,
  createDefaultDemoStickers,
  duplicateStickerItem,
} from '../../data/presets';

describe('studioActions', () => {
  it('syncs visual style across all stickers without overwriting each sticker image or caption', () => {
    const base = createDefaultDemoStickers('worker');
    const source = {
      ...base[0],
      frameStyle: 'wanted' as const,
      moodFilter: 'golden' as const,
      outlineWidth: 14,
      outlineColor: '#FFE259',
      bgColor: '#FFF3C4',
      fontStyle: 'wechat-bubble' as const,
      textColor: '#231F1C',
      strokeColor: '#FFFFFF',
      motionSpeed: 1.5,
      motionIntensity: 1.3,
      flipX: true,
    };

    const synced = applyStyleToAllStickers(base, source);
    expect(synced).toHaveLength(base.length);
    synced.forEach((item, idx) => {
      // Visual style synced
      expect(item.frameStyle).toBe('wanted');
      expect(item.moodFilter).toBe('golden');
      expect(item.outlineWidth).toBe(14);
      expect(item.outlineColor).toBe('#FFE259');
      expect(item.bgColor).toBe('#FFF3C4');
      expect(item.fontStyle).toBe('wechat-bubble');
      expect(item.textColor).toBe('#231F1C');
      expect(item.strokeColor).toBe('#FFFFFF');
      expect(item.motionSpeed).toBe(1.5);
      expect(item.motionIntensity).toBe(1.3);
      // Individual image & caption preserved
      expect(item.rawSrc).toBe(base[idx].rawSrc);
      expect(item.cutoutSrc).toBe(base[idx].cutoutSrc);
      expect(item.text).toBe(base[idx].text);
      expect(item.petPos).toEqual(base[idx].petPos);
      expect(item.textPos).toEqual(base[idx].textPos);
      expect(item.motion).toBe(base[idx].motion);
    });
  });

  it('deep-clones a sticker with fresh IDs for item, accessories, and doodles', () => {
    const base = createDefaultDemoStickers('worker')[0];
    const withDoodle = {
      ...base,
      topText: '破防了',
      doodles: [
        {
          id: 'd-1',
          color: '#E63946',
          width: 4,
          points: [
            { x: 0.2, y: 0.3 },
            { x: 0.5, y: 0.4 },
          ],
        },
      ],
    };

    const copy = duplicateStickerItem(withDoodle);
    expect(copy.id).not.toBe(withDoodle.id);
    expect(copy.text).toBe(withDoodle.text);
    expect(copy.topText).toBe('破防了');
    expect(copy.accessories).toHaveLength(withDoodle.accessories.length);
    expect(copy.accessories[0].id).not.toBe(withDoodle.accessories[0].id);
    expect(copy.doodles).toHaveLength(1);
    expect(copy.doodles![0].id).not.toBe('d-1');
    copy.doodles![0].points.push({ x: 0.8, y: 0.9 });
    expect(withDoodle.doodles![0].points).toHaveLength(2);
  });
});

it('applies four scenes without changing source images', () => {
  const base = createDefaultDemoStickers()[0];
  expect(
    SCENE_PRESETS.map((scene) => {
      const s = applyScenePreset(base, scene);
      expect([s.rawSrc, s.cutoutSrc]).toEqual([base.rawSrc, base.cutoutSrc]);
      return [
        scene.label,
        s.frameStyle,
        s.moodFilter,
        s.motion,
        s.topText,
        s.text,
        s.accessories.map((a) => a.kind),
      ];
    })
  ).toEqual([
    [
      '全网通缉',
      'wanted',
      'normal',
      'vibrate',
      '通缉令·赏金一根火腿肠',
      '涉嫌偷吃三顿早饭',
      ['sunglasses'],
    ],
    ['突发恶闻', 'breaking', 'normal', 'zoom-shock', '凌晨三点现场直击', '该犯再次全屋跑酷', []],
    ['逆子登基', 'sticker', 'golden', 'sparkle', '即日起', '朕要顿顿吃罐头', ['crown', 'halo']],
    ['已老实', 'sticker', 'dreamless', 'sleep', '', '已老实，求放过', ['tear', 'prop-sign']],
  ]);
});

it('cycles through distinct excuses including from a custom caption', () => {
  expect(new Set(EXCUSE_CAPTIONS).size).toBeGreaterThanOrEqual(10);
  for (const current of ['', ...EXCUSE_CAPTIONS]) {
    const next = pickNextExcuseCaption(current);
    expect(EXCUSE_CAPTIONS).toContain(next);
    expect(next).not.toBe(current);
  }
});

it('clamps speed while keeping the longer sleep cycle', () => {
  const s = createDefaultDemoStickers()[0];
  expect(loopDuration({ ...s, motion: 'party', motionSpeed: 3 })).toBe(560);
  expect(loopDuration({ ...s, motion: 'sleep', motionSpeed: 0.1 })).toBe(4400);
});
