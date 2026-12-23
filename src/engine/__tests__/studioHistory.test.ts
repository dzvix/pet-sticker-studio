import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { it, expect } from 'vitest';
import { useStudioHistory } from '../../hooks/useStudioHistory';

it('groups continuous edits, limits undo to 20 and discards redo after a new edit', () => {
  let studio!: ReturnType<typeof useStudioHistory>;
  function Probe() {
    studio = useStudioHistory();
    return null;
  }
  const root = createRoot(document.createElement('div'));
  flushSync(() => root.render(createElement(Probe)));
  try {
    const initial = studio.stickers[0].petScale;
    const setScale = (petScale: number, group?: symbol) =>
      flushSync(() => studio.edit((items) => items.map((s) => ({ ...s, petScale })), {}, group));
    const drag = Symbol();
    setScale(1.1, drag);
    setScale(1.2, drag);
    setScale(1.3, drag);
    flushSync(() => studio.undo!());
    expect(studio.stickers[0].petScale).toBe(initial);
    expect(studio.undo).toBeUndefined();
    flushSync(() => studio.redo!());
    expect(studio.stickers[0].petScale).toBe(1.3);
    for (let i = 1; i <= 21; i++) setScale(i / 100 + 0.7);
    for (let i = 0; i < 20; i++) flushSync(() => studio.undo!());
    expect(studio.stickers[0].petScale).toBeCloseTo(0.71);
    expect(studio.undo).toBeUndefined();
    setScale(1);
    expect(studio.redo).toBeUndefined();
  } finally {
    root.unmount();
  }
});
