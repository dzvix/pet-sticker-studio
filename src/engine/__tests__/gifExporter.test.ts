import { describe, it, expect } from 'vitest';
import {
  WECHAT_GIF_MAX_BYTES,
  encodeFramesToWeChatGif,
  findTransparentPaletteIndex,
  normalizeAlphaForGif,
} from '../gifExporter';

function makeCheckerFrame(width: number, height: number, offset: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const inCircle = (x - width / 2) ** 2 + (y - height / 2) ** 2 < (width * 0.35) ** 2;
      if (!inCircle) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 0;
      } else {
        data[idx] = (x * 7 + offset * 25) & 255;
        data[idx + 1] = (y * 9 + offset * 17) & 255;
        data[idx + 2] = (140 + offset * 13) & 255;
        data[idx + 3] = (x + y) % 5 === 0 ? 180 : 255;
      }
    }
  }
  return data;
}

function makeNoisyFrame(width: number, height: number, seed: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  let x = (seed + 1) * 1664525;
  for (let i = 0; i < data.length; i += 4) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    data[i] = x & 255;
    data[i + 1] = (x >>> 8) & 255;
    data[i + 2] = (x >>> 16) & 255;
    data[i + 3] = 255;
  }
  return data;
}

describe('gifExporter', () => {
  it('binarizes alpha cleanly to prevent semi-transparent gray halos', () => {
    const src = new Uint8ClampedArray([
      255, 0, 0, 10,
      0, 255, 0, 127,
      0, 0, 255, 128,
      255, 255, 255, 240,
    ]);
    const out = normalizeAlphaForGif(src);
    expect(out[3]).toBe(0);
    expect(out[7]).toBe(0);
    expect(out[11]).toBe(255);
    expect(out[15]).toBe(255);
  });

  it('locates transparent palette index dynamically instead of assuming index 0', () => {
    const palette = [
      [255, 255, 255, 255],
      [232, 106, 51, 255],
      [0, 0, 0, 0],
    ];
    expect(findTransparentPaletteIndex(palette)).toBe(2);
    expect(findTransparentPaletteIndex([[255, 0, 0, 255]])).toBe(-1);
  });

  it('encodes valid GIF89a bytes with transparency and dispose=2', () => {
    const w = 64;
    const h = 64;
    const frames = [makeCheckerFrame(w, h, 0), makeCheckerFrame(w, h, 1), makeCheckerFrame(w, h, 2)];
    const { bytes, frameCount } = encodeFramesToWeChatGif(frames, w, h, {
      maxColors: 64,
      delayMs: 90,
      transparent: true,
    });
    expect(frameCount).toBe(3);
    const header = new TextDecoder().decode(bytes.slice(0, 6));
    expect(header).toBe('GIF89a');
    expect(bytes.byteLength).toBeGreaterThan(200);
    expect(bytes.byteLength).toBeLessThanOrEqual(WECHAT_GIF_MAX_BYTES);

    // Graphic Control Extension (0x21 0xF9 0x04 packed) should set dispose=2 (bits 2-4 = 010 => packed & 0x1c === 0x08)
    let foundGce = false;
    for (let i = 0; i < bytes.length - 4; i++) {
      if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 0x04) {
        const packed = bytes[i + 3];
        expect(packed & 0x1c).toBe(0x08);
        foundGce = true;
        break;
      }
    }
    expect(foundGce).toBe(true);
  });

  it('keeps noisy test frames under WeChat 500KB limit when downscaling tiers apply', () => {
    const w = 48;
    const h = 48;
    const frames = Array.from({ length: 8 }, (_, idx) => makeNoisyFrame(w, h, idx));
    const { bytes } = encodeFramesToWeChatGif(frames, w, h, {
      maxColors: 64,
      delayMs: 100,
      transparent: false,
    });
    expect(bytes.byteLength).toBeLessThanOrEqual(WECHAT_GIF_MAX_BYTES);
  });
});
