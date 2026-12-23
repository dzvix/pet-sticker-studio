import { describe, it, expect } from 'vitest';
import {
  buildStickerGridPrompt,
  computeGridSliceRects,
  extractImageFromProviderResponse,
} from '../aiStickerRedraw';
import type { AiRedrawStyle } from '../../types/sticker';

describe('aiStickerRedraw', () => {
  it('builds 3x3 white-background sticker sheet prompts for all 4 styles', () => {
    const styles: AiRedrawStyle[] = ['chibi', 'clay3d', 'manga', 'watercolor'];
    for (const style of styles) {
      const prompt = buildStickerGridPrompt(style);
      expect(prompt).toMatch(/3x3/i);
      expect(prompt).toMatch(/white background/i);
      expect(prompt).toMatch(/crying/i);
      expect(prompt).toMatch(/angry/i);
    }
  });

  it('computes 9 non-overlapping inset slice rects inside image bounds', () => {
    const rects = computeGridSliceRects(900, 900, 3, 3, 0.03);
    expect(rects).toHaveLength(9);
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.w).toBeGreaterThan(250);
      expect(r.h).toBeGreaterThan(250);
      expect(r.x + r.w).toBeLessThanOrEqual(900);
      expect(r.y + r.h).toBeLessThanOrEqual(900);
    }
    expect(rects[0].x).toBeLessThan(rects[1].x);
    expect(rects[0].y).toBeLessThan(rects[3].y);
  });

  it('extracts image URLs/data URLs from Gemini, OpenAI-compat, and custom proxy payloads', () => {
    const geminiPayload = {
      candidates: [
        {
          content: {
            parts: [
              { text: 'ok' },
              { inlineData: { mimeType: 'image/png', data: 'QUJDRA==' } },
            ],
          },
        },
      ],
    };
    expect(extractImageFromProviderResponse('gemini', geminiPayload)).toBe(
      'data:image/png;base64,QUJDRA=='
    );

    const openaiB64 = { data: [{ b64_json: 'WFlZ' }] };
    expect(extractImageFromProviderResponse('openai-compat', openaiB64)).toBe(
      'data:image/png;base64,WFlZ'
    );

    const openaiUrl = { data: [{ url: 'https://example.com/grid.png' }] };
    expect(extractImageFromProviderResponse('openai-compat', openaiUrl)).toBe(
      'https://example.com/grid.png'
    );

    const proxyPayload = { image: 'data:image/webp;base64,MTIz' };
    expect(extractImageFromProviderResponse('custom-proxy', proxyPayload)).toBe(
      'data:image/webp;base64,MTIz'
    );
  });
});
