import React, { useRef, useState } from 'react';
import { Brush, Download, Send, Sparkles, Undo2, Redo2, Copy, Layers, Move } from 'lucide-react';
import type { StickerItem, StickerAccessory, PackThemeId, NormalizedPoint } from '../types/sticker';
import {
  studioId,
  ACCESSORY_OPTIONS,
  BG_COLOR_OPTIONS,
  DOODLE_COLOR_OPTIONS,
  FONT_OPTIONS,
  FRAME_OPTIONS,
  MOOD_FILTER_OPTIONS,
  MOTION_OPTIONS,
  OUTLINE_COLOR_OPTIONS,
  SCENE_PRESETS,
  TEXT_COLOR_OPTIONS,
  applyScenePreset,
  createAccessory,
  pickNextExcuseCaption,
} from '../data/presets';
import { pickNextCaption } from '../engine/packGenerator';
import { hitCaption } from '../engine/canvasRenderer';
import { useStickerCanvas } from './StickerCanvas';

interface Props {
  sticker: StickerItem;
  activeThemeId: PackThemeId;
  onChange: (fn: (s: StickerItem) => StickerItem, group?: symbol) => void;
  onOpenRefine: () => void;
  onRunAiRecut: () => void;
  onSendToWeChat: () => void;
  onExportCurrent: () => void;
  undo?: () => void;
  redo?: () => void;
  clone?: () => void;
  sync: () => void;
}
type Drag = {
  pointer: number;
  start: NormalizedPoint;
  origin: NormalizedPoint;
  kind: 'pet' | 'text' | 'acc' | 'draw';
  id?: string;
};
type StageEvent = React.PointerEvent<HTMLCanvasElement>;
const tabs = ['文字', '画面', '动效', '装饰'];
const deg = Math.PI / 180;
function point(e: StageEvent) {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
}

function choices<T extends string>(
  label: string,
  options: { id: T; label: string }[],
  value: T,
  set: (id: T) => void
) {
  return (
    <div className="control-group">
      <span className="control-label">{label}</span>
      <div className="motion-grid">
        {options.map((o) => (
          <button
            key={o.id}
            className="seg-option"
            aria-pressed={value === o.id}
            onClick={() => set(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
function colors(label: string, options: string[], value: string, set: (color: string) => void) {
  return (
    <div className="control-label-row">
      <span className="control-label">{label}</span>
      <div className="color-swatches">
        {options.map((c) => (
          <button
            className="color-dot"
            aria-label={label + (c === 'transparent' ? '透明' : c)}
            key={c}
            aria-pressed={value === c}
            style={{ backgroundColor: c }}
            onClick={() => set(c)}
          >
            {c === 'transparent' ? '∕' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}

export function StickerEditor({
  sticker: s,
  activeThemeId,
  onChange,
  onOpenRefine,
  onRunAiRecut,
  onSendToWeChat,
  onExportCurrent,
  undo,
  redo,
  clone,
  sync,
}: Props) {
  const [tab, setTab] = useState('文字');
  const [brush, setBrush] = useState(false);
  const [ink, setInk] = useState(DOODLE_COLOR_OPTIONS[0]);
  const [width, setWidth] = useState(5);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const [selected, setSelected] = useState('');
  const acc = s.accessories.find((a) => a.id === selected);
  const canvas = useStickerCanvas(s, 300, playing && !brush);
  const drag = useRef<Drag | null>(null);
  const group = useRef<symbol>();
  const change = (fn: (prev: StickerItem) => StickerItem) => onChange(fn, group.current);
  const patch = (values: Partial<StickerItem>) => change((prev) => ({ ...prev, ...values }));
  const strokes = s.doodles ?? [];
  const mode = (enabled: boolean) => {
    setBrush(enabled);
    if (enabled) setTab('装饰');
  };
  function down(e: StageEvent) {
    if (!e.isPrimary) return;
    const start = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    group.current = Symbol();
    const base = { pointer: e.pointerId, start, origin: start };
    if (brush) {
      const id = studioId();
      drag.current = { ...base, kind: 'draw', id };
      patch({ doodles: [...strokes, { id, color: ink, width, points: [start] }] });
      return;
    }
    const ctx = e.currentTarget.getContext('2d');
    if (ctx && hitCaption(ctx, s, 300, start.x, start.y)) {
      setSelected('');
      drag.current = { ...base, kind: 'text', origin: s.textPos };
      return;
    }
    const target = [...s.accessories]
      .reverse()
      .find((a) => Math.hypot(start.x - a.x, start.y - a.y) < 0.115 * a.scale);
    setSelected(target?.id ?? '');
    if (target) setTab('装饰');
    drag.current = target
      ? { ...base, kind: 'acc', id: target.id, origin: target }
      : { ...base, kind: 'pet', origin: s.petPos };
  }
  function move(e: StageEvent) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const p = point(e);
    const clamp = (n: number) => Math.min(0.94, Math.max(0.06, n));
    const pos = { x: clamp(d.origin.x + p.x - d.start.x), y: clamp(d.origin.y + p.y - d.start.y) };
    if (d.kind === 'draw')
      change((prev) => ({
        ...prev,
        doodles: prev.doodles?.map((line) =>
          line.id === d.id ? { ...line, points: [...line.points, p] } : line
        ),
      }));
    else if (d.kind === 'acc')
      change((prev) => ({
        ...prev,
        accessories: prev.accessories.map((a) => (a.id === d.id ? { ...a, ...pos } : a)),
      }));
    else patch(d.kind === 'pet' ? { petPos: pos } : { textPos: pos });
  }
  const end = () => {
    group.current = undefined;
    drag.current = null;
  };
  function range(
    label: string,
    value: number,
    min: number,
    max: number,
    step: number,
    set: (v: number) => void,
    unit = ''
  ) {
    return (
      <label className="range-row control-label">
        {label}
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onPointerDown={(e) => {
            group.current = Symbol();
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onLostPointerCapture={end}
          onChange={(e) => set(e.target.valueAsNumber)}
        />
        <output>
          {Number(value.toFixed(2))}
          {unit}
        </output>
      </label>
    );
  }
  function add(a: StickerAccessory) {
    setBrush(false);
    setSelected(a.id);
    patch({ accessories: [...s.accessories, a] });
  }
  const adjust = (values: Partial<StickerAccessory>) =>
    patch({ accessories: s.accessories.map((a) => (a === acc ? { ...a, ...values } : a)) });
  const others = s.accessories.filter((a) => a !== acc);
  const mirror = (
    <button
      className="seg-option"
      aria-pressed={!!s.flipX}
      onClick={() => patch({ flipX: !s.flipX })}
    >
      左右镜像
    </button>
  );
  return (
    <section className="editor-panel" aria-label="表情精修工坊">
      <div className="section-bar">
        <h2 className="section-heading">精修工坊</h2>
        <div className="studio-actions">
          <button className="btn-subtle" disabled={!undo} onClick={undo}>
            <Undo2 size={15} />
            撤销
          </button>
          <button className="btn-subtle" disabled={!redo} onClick={redo}>
            <Redo2 size={15} />
            重做
          </button>
          <button
            className="btn-subtle"
            disabled={!clone}
            title={clone ? '复制整张表情' : '最多 9 张'}
            onClick={clone}
          >
            <Copy size={15} />
            克隆此张
          </button>
          <button className="btn-subtle" onClick={sync}>
            <Layers size={15} />
            样式同步全套
          </button>
        </div>
      </div>
      <div className="editor-layout">
        <div className="editor-stage-col">
          <div className="stage-preview">
            <div
              className="editor-canvas-frame"
              style={{ cursor: brush ? 'crosshair' : undefined }}
            >
              <canvas
                ref={canvas}
                aria-label="拖动排版或涂鸦"
                onPointerDown={down}
                onPointerMove={move}
                onLostPointerCapture={end}
              />
            </div>
            <div className="studio-pair">
              <button className="seg-option" aria-pressed={!brush} onClick={() => mode(false)}>
                <Move size={14} /> 移动排版
              </button>
              <button className="seg-option" aria-pressed={brush} onClick={() => mode(true)}>
                <Brush size={14} /> 涂鸦画笔
              </button>
            </div>
          </div>
          <div className="editor-stage-tools">
            <button className="btn-secondary" onClick={onOpenRefine}>
              <Brush size={14} />
              修边画笔
            </button>
            <button className="btn-secondary" onClick={onRunAiRecut}>
              <Sparkles size={14} />
              AI 重抠
            </button>
            <button className="btn-subtle" onClick={onSendToWeChat}>
              <Send size={14} />
              试发微信
            </button>
            <button className="btn-subtle" onClick={onExportCurrent}>
              <Download size={14} />
              导出单张
            </button>
          </div>
          {range('大小', s.petScale, 0.65, 1.4, 0.01, (petScale) => patch({ petScale }), '×')}
          <div className="studio-pair">
            {mirror}
            <button
              className="seg-option"
              onClick={() =>
                patch({
                  petScale: 1,
                  petPos: { x: 0.5, y: 0.46 },
                  petRotation: 0,
                  flipX: false,
                  textPos: { x: 0.5, y: 0.85 },
                  textRotation: 0,
                  textScale: 1,
                  verticalText: false,
                })
              }
            >
              重置排版
            </button>
          </div>
        </div>
        <div className="editor-controls-col">
          <nav className="studio-tabs" aria-label="工坊工具">
            {tabs.map((t) => (
              <button
                key={t}
                className="seg-option"
                aria-pressed={t === tab}
                onClick={() => {
                  setTab(t);
                  if (t !== '装饰') setBrush(false);
                }}
              >
                {t}
              </button>
            ))}
          </nav>
          <div key={tab} className="studio-scroll">
            {tab === '文字' && (
              <>
                <div className="control-group">
                  <div className="control-label-row">
                    <label className="control-label" htmlFor="caption">
                      主台词
                    </label>
                    <button
                      className="btn-subtle"
                      onClick={() => patch({ text: pickNextCaption(activeThemeId, s.text) })}
                    >
                      换一句
                    </button>
                    <button
                      className="seg-option special"
                      onClick={() => patch({ text: pickNextExcuseCaption(s.text) })}
                    >
                      替它嘴硬
                    </button>
                  </div>
                  <input
                    id="caption"
                    className="text-input"
                    maxLength={18}
                    value={s.text}
                    onChange={(e) => patch({ text: e.target.value })}
                  />
                  <label className="control-label" htmlFor="top-caption">
                    顶部副文案
                  </label>
                  <input
                    id="top-caption"
                    className="text-input"
                    maxLength={18}
                    value={s.topText ?? ''}
                    placeholder="加一句画外音"
                    onChange={(e) => patch({ topText: e.target.value })}
                  />
                </div>
                {choices('气泡字体', FONT_OPTIONS, s.fontStyle, (fontStyle) =>
                  patch({ fontStyle })
                )}
                <label className="control-label">
                  <input
                    type="checkbox"
                    checked={!!s.verticalText}
                    onChange={(e) =>
                      patch({
                        verticalText: e.target.checked,
                        textPos: e.target.checked ? { x: 0.84, y: 0.5 } : { x: 0.5, y: 0.85 },
                      })
                    }
                  />{' '}
                  竖排文字
                </label>
                {range(
                  '字号',
                  s.textScale,
                  0.5,
                  1.6,
                  0.05,
                  (textScale) => patch({ textScale }),
                  '×'
                )}
                {range(
                  '倾斜',
                  (s.textRotation ?? 0) / deg,
                  -45,
                  45,
                  1,
                  (v) => patch({ textRotation: v * deg }),
                  '°'
                )}
                {colors('文字色', TEXT_COLOR_OPTIONS, s.textColor, (textColor) =>
                  patch({ textColor })
                )}
                {colors(
                  '描边色',
                  TEXT_COLOR_OPTIONS,
                  s.strokeColor ?? (s.textColor === '#231F1C' ? '#FFFFFF' : '#231F1C'),
                  (strokeColor) => patch({ strokeColor })
                )}
              </>
            )}
            {tab === '画面' && (
              <>
                <div className="control-group">
                  <span className="control-label">一键犯案现场</span>
                  <div className="studio-pair">
                    {SCENE_PRESETS.map((scene) => (
                      <button
                        className="seg-option special"
                        key={scene.label}
                        onClick={() => patch(applyScenePreset(s, scene))}
                      >
                        {scene.label}
                      </button>
                    ))}
                  </div>
                </div>
                {choices('情绪滤镜', MOOD_FILTER_OPTIONS, s.moodFilter, (moodFilter) =>
                  patch({ moodFilter })
                )}
                {choices('贴纸框型', FRAME_OPTIONS, s.frameStyle, (frameStyle) =>
                  patch({ frameStyle })
                )}
                {(s.frameStyle === 'sticker' || s.frameStyle === 'wanted') && (
                  <>
                    {range(
                      '描边粗细',
                      s.outlineWidth,
                      0,
                      18,
                      1,
                      (outlineWidth) => patch({ outlineWidth }),
                      'px'
                    )}
                    {colors(
                      '贴纸描边',
                      OUTLINE_COLOR_OPTIONS,
                      s.outlineColor ?? '#FFFFFF',
                      (outlineColor) => patch({ outlineColor })
                    )}
                  </>
                )}
                {colors('画布底色', BG_COLOR_OPTIONS, s.bgColor ?? 'transparent', (bgColor) =>
                  patch({ bgColor })
                )}
                {range(
                  '主体旋转',
                  (s.petRotation ?? 0) / deg,
                  -180,
                  180,
                  1,
                  (v) => patch({ petRotation: v * deg }),
                  '°'
                )}
                {mirror}
              </>
            )}
            {tab === '动效' && (
              <>
                {choices('循环动效', MOTION_OPTIONS, s.motion, (motion) => patch({ motion }))}
                {range(
                  '速度',
                  s.motionSpeed ?? 1,
                  0.5,
                  2,
                  0.05,
                  (motionSpeed) => patch({ motionSpeed }),
                  '×'
                )}
                {range('幅度', s.motionIntensity ?? 1, 0.5, 1.8, 0.05, (motionIntensity) =>
                  patch({ motionIntensity })
                )}
                <button className="btn-secondary" onClick={() => setPlaying(!playing)}>
                  {playing ? '暂停预览' : '播放预览'}
                </button>
              </>
            )}
            {tab === '装饰' && (
              <>
                <div className="control-label-row">
                  <span className="control-label">小配件 · 拖动调整位置</span>
                  <button className="btn-subtle" onClick={() => patch({ accessories: [] })}>
                    清空配件
                  </button>
                </div>
                <div className="accessory-grid">
                  {ACCESSORY_OPTIONS.map((o) => (
                    <button
                      key={o.kind}
                      className="accessory-btn"
                      title={o.label}
                      onClick={() => add(createAccessory(o.kind))}
                    >
                      <span aria-hidden>{o.glyph}</span>
                      <span>{o.kind === 'prop-sign' ? '已老实' : o.label}</span>
                    </button>
                  ))}
                </div>
                {acc && (
                  <div className="selected-acc-bar">
                    <span className="control-label">
                      调整{ACCESSORY_OPTIONS.find((o) => o.kind === acc.kind)?.label}
                    </span>
                    {range('缩放', acc.scale, 0.45, 2.1, 0.05, (scale) => adjust({ scale }), '×')}
                    {range(
                      '旋转',
                      acc.rotation / deg,
                      -180,
                      180,
                      1,
                      (v) => adjust({ rotation: v * deg }),
                      '°'
                    )}
                    <div className="studio-actions">
                      <button
                        className="btn-subtle"
                        aria-pressed={!!acc.flipX}
                        onClick={() => adjust({ flipX: !acc.flipX })}
                      >
                        水平翻转
                      </button>
                      <button
                        className="btn-subtle"
                        onClick={() =>
                          add({
                            ...acc,
                            id: studioId(),
                            x: acc.x > 0.8 ? acc.x - 0.1 : acc.x + 0.1,
                          })
                        }
                      >
                        复制
                      </button>
                      <button
                        className="btn-subtle"
                        onClick={() => patch({ accessories: [...others, acc] })}
                      >
                        置顶
                      </button>
                      <button className="btn-subtle" onClick={() => patch({ accessories: others })}>
                        移除
                      </button>
                    </div>
                  </div>
                )}
                <div className="control-label-row">
                  <span className="control-label">自由涂鸦</span>
                  <button className="seg-option" aria-pressed={brush} onClick={() => mode(!brush)}>
                    {brush ? '结束画笔' : '开启画笔'}
                  </button>
                </div>
                {colors('画笔颜色', DOODLE_COLOR_OPTIONS, ink, setInk)}
                {range('粗细', width, 1, 24, 1, setWidth, 'px')}
                <div className="studio-pair">
                  <button
                    className="seg-option"
                    disabled={!strokes.length}
                    onClick={() => patch({ doodles: strokes.slice(0, -1) })}
                  >
                    撤销一笔
                  </button>
                  <button
                    className="seg-option"
                    disabled={!strokes.length}
                    onClick={() => patch({ doodles: [] })}
                  >
                    清空涂鸦
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
