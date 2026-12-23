import { describe, it, expect } from 'vitest';
import { generateRemixPack, remixExistingStickers } from '../packGenerator';
import type { PetSourceAsset } from '../../types/sticker';

const onePet: PetSourceAsset[] = [
  {
    id: 'src-1',
    name: '边牧歪头',
    rawSrc: './demo-pet/curious-raw.jpg',
    cutoutSrc: './demo-pet/curious-cut.webp',
    isAiCutout: true,
    isDemoPreset: true,
    sourceKey: 'curious',
  },
];

const threePets: PetSourceAsset[] = [
  onePet[0],
  {
    id: 'src-2',
    name: '边牧笑',
    rawSrc: './demo-pet/happy-raw.jpg',
    cutoutSrc: './demo-pet/happy-cut.webp',
    isAiCutout: true,
    isDemoPreset: true,
    sourceKey: 'happy',
  },
  {
    id: 'src-3',
    name: '边牧睡',
    rawSrc: './demo-pet/sleep-raw.jpg',
    cutoutSrc: './demo-pet/sleep-cut.webp',
    isAiCutout: true,
    isDemoPreset: true,
    sourceKey: 'sleep',
  },
];

describe('packGenerator', () => {
  it('remixes 1 photo into 6 visually diverse stickers with unique captions', () => {
    const pack = generateRemixPack(onePet, { count: 6, themeId: 'worker', seed: 7 });
    expect(pack).toHaveLength(6);

    const uniqueTexts = new Set(pack.map((item) => item.text));
    expect(uniqueTexts.size).toBe(6);

    const uniqueCombos = new Set(pack.map((item) => `${item.moodFilter}:${item.frameStyle}`));
    expect(uniqueCombos.size).toBeGreaterThanOrEqual(4);
  });

  it('remixes 1 photo into 9 visually diverse stickers with unique captions', () => {
    const pack = generateRemixPack(onePet, { count: 9, themeId: 'sarcastic', seed: 13 });
    expect(pack).toHaveLength(9);

    const uniqueTexts = new Set(pack.map((item) => item.text));
    expect(uniqueTexts.size).toBe(9);

    const uniqueMoods = new Set(pack.map((item) => item.moodFilter));
    expect(uniqueMoods.size).toBeGreaterThanOrEqual(4);
  });

  it('distributes multiple uploaded photos evenly across the generated pack', () => {
    const pack = generateRemixPack(threePets, { count: 6, themeId: 'begging', seed: 3 });
    expect(pack).toHaveLength(6);
    expect(pack.filter((s) => s.rawSrc === threePets[0].rawSrc)).toHaveLength(2);
    expect(pack.filter((s) => s.rawSrc === threePets[1].rawSrc)).toHaveLength(2);
    expect(pack.filter((s) => s.rawSrc === threePets[2].rawSrc)).toHaveLength(2);
  });

  it('refreshes captions and mood filters while preserving rawSrc and cutoutSrc', () => {
    const initial = generateRemixPack(threePets, { count: 6, themeId: 'worker', seed: 1 });
    const remixed = remixExistingStickers(initial, 'daily', 42);
    expect(remixed).toHaveLength(6);
    for (let i = 0; i < initial.length; i++) {
      expect(remixed[i].rawSrc).toBe(initial[i].rawSrc);
      expect(remixed[i].cutoutSrc).toBe(initial[i].cutoutSrc);
    }
    expect(remixed.some((s, idx) => s.text !== initial[idx].text)).toBe(true);
    expect(remixed.some((s, idx) => s.moodFilter !== initial[idx].moodFilter)).toBe(true);
  });
});
