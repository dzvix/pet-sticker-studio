import { useState } from 'react';
import type { PackThemeId, StickerItem } from '../types/sticker';
import { createDefaultDemoStickers } from '../data/presets';

type Snapshot = { stickers: StickerItem[]; selectedId: string; activeThemeId: PackThemeId };
type History = { past: Snapshot[]; present: Snapshot; future: Snapshot[]; group?: symbol };

export function useStudioHistory() {
  const [history, set] = useState<History>(() => ({
    past: [],
    future: [],
    present: {
      stickers: createDefaultDemoStickers(),
      selectedId: 'demo-curious',
      activeThemeId: 'worker',
    },
  }));
  function select(patch: Partial<Snapshot>) {
    set((h) => ({ ...h, present: { ...h.present, ...patch }, group: undefined }));
  }
  function reset(stickers: StickerItem[]) {
    set((h) => ({
      past: [],
      future: [],
      present: { ...h.present, stickers, selectedId: stickers[0].id },
    }));
  }
  function edit(
    update: (items: StickerItem[]) => StickerItem[],
    patch: Partial<Omit<Snapshot, 'stickers'>> = {},
    group?: symbol
  ) {
    set((h) => {
      const stickers = update(h.present.stickers);
      if (stickers === h.present.stickers) return h;
      const present = { ...h.present, ...patch, stickers };
      if (!stickers.some((s) => s.id === present.selectedId)) present.selectedId = stickers[0].id;
      const past = group && group === h.group ? h.past : [...h.past, h.present].slice(-20);
      return { past, present, future: [], group };
    });
  }
  function step(back: boolean) {
    set((h) => {
      const from = back ? h.past : h.future;
      const present = from.at(-1);
      if (!present) return h;
      const to = [...(back ? h.future : h.past), h.present];
      return back
        ? { past: from.slice(0, -1), present, future: to }
        : { past: to, present, future: from.slice(0, -1) };
    });
  }
  return {
    ...history.present,
    edit,
    reset,
    select,
    undo: history.past.length ? () => step(true) : undefined,
    redo: history.future.length ? () => step(false) : undefined,
  };
}
