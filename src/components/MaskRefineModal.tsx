import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Eye, Paintbrush, Redo2, Sparkles, Undo2, X } from 'lucide-react';
import type { StickerItem } from '../types/sticker';
import { trimAndFitCanvas } from '../engine/backgroundRemoval';

interface MaskRefineModalProps {
  sticker: StickerItem;
  onClose: () => void;
  onApply: (newCutoutSrc: string, isAiCutout: boolean) => void;
  onRunAiRecut: () => void;
}

const CANVAS_SIZE = 520;

export function MaskRefineModal({
  sticker,
  onClose,
  onApply,
  onRunAiRecut,
}: MaskRefineModalProps) {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawImgRef = useRef<HTMLImageElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const [tool, setTool] = useState<'erase' | 'restore'>('erase');
  const [brushSize, setBrushSize] = useState(26);
  const [peekOriginal, setPeekOriginal] = useState(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [redoStack, setRedoStack] = useState<ImageData[]>([]);
  const [ready, setReady] = useState(false);

  const paintDisplay = (showRaw: boolean) => {
    const dCanvas = displayCanvasRef.current;
    const mCanvas = maskCanvasRef.current;
    if (!dCanvas || !mCanvas) return;
    const dctx = dCanvas.getContext('2d');
    if (!dctx) return;
    dctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    if (showRaw && rawImgRef.current) {
      drawContained(dctx, rawImgRef.current, CANVAS_SIZE);
    } else {
      dctx.drawImage(mCanvas, 0, 0);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    Promise.all([load(sticker.cutoutSrc), load(sticker.rawSrc).catch(() => null)])
      .then(([cutImg, rawImg]) => {
        if (cancelled) return;
        rawImgRef.current = rawImg;
        const mCanvas = document.createElement('canvas');
        mCanvas.width = CANVAS_SIZE;
        mCanvas.height = CANVAS_SIZE;
        const mctx = mCanvas.getContext('2d');
        if (!mctx) return;
        drawContained(mctx, cutImg, CANVAS_SIZE);
        maskCanvasRef.current = mCanvas;
        const snap = mctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        setHistory([snap]);
        setRedoStack([]);
        setReady(true);
        paintDisplay(false);
      })
      .catch(() => {
        setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [sticker.cutoutSrc, sticker.rawSrc]);

  useEffect(() => {
    paintDisplay(peekOriginal);
  }, [peekOriginal, ready]);

  const getPointerCoord = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  };

  const applyStroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const mCanvas = maskCanvasRef.current;
    if (!mCanvas) return;
    const mctx = mCanvas.getContext('2d');
    if (!mctx) return;

    mctx.save();
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';
    mctx.lineWidth = brushSize;

    if (tool === 'erase') {
      mctx.globalCompositeOperation = 'destination-out';
      mctx.strokeStyle = 'rgba(0,0,0,1)';
      mctx.beginPath();
      mctx.moveTo(from.x, from.y);
      mctx.lineTo(to.x, to.y);
      mctx.stroke();
    } else if (rawImgRef.current) {
      // 从原图中按画笔路径还原像素
      const temp = document.createElement('canvas');
      temp.width = CANVAS_SIZE;
      temp.height = CANVAS_SIZE;
      const tctx = temp.getContext('2d');
      if (tctx) {
        tctx.lineCap = 'round';
        tctx.lineJoin = 'round';
        tctx.lineWidth = brushSize;
        tctx.strokeStyle = '#000';
        tctx.beginPath();
        tctx.moveTo(from.x, from.y);
        tctx.lineTo(to.x, to.y);
        tctx.stroke();
        tctx.globalCompositeOperation = 'source-in';
        drawContained(tctx, rawImgRef.current, CANVAS_SIZE);
        mctx.globalCompositeOperation = 'source-over';
        mctx.drawImage(temp, 0, 0);
      }
    }

    mctx.restore();
    paintDisplay(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!ready || peekOriginal) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPointerCoord(e);
    lastPtRef.current = pt;
    applyStroke(pt, { x: pt.x + 0.1, y: pt.y + 0.1 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const pt = getPointerCoord(e);
    applyStroke(lastPtRef.current, pt);
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    const mCanvas = maskCanvasRef.current;
    const mctx = mCanvas?.getContext('2d');
    if (mCanvas && mctx) {
      const snap = mctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      setHistory((prev) => [...prev.slice(-14), snap]);
      setRedoStack([]);
    }
  };

  const handleUndo = () => {
    if (history.length <= 1 || !maskCanvasRef.current) return;
    const mctx = maskCanvasRef.current.getContext('2d');
    if (!mctx) return;
    const nextHist = history.slice(0, -1);
    const popped = history[history.length - 1];
    mctx.putImageData(nextHist[nextHist.length - 1], 0, 0);
    setHistory(nextHist);
    setRedoStack((r) => [...r, popped]);
    paintDisplay(false);
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || !maskCanvasRef.current) return;
    const mctx = maskCanvasRef.current.getContext('2d');
    if (!mctx) return;
    const restored = redoStack[redoStack.length - 1];
    mctx.putImageData(restored, 0, 0);
    setRedoStack((r) => r.slice(0, -1));
    setHistory((h) => [...h, restored]);
    paintDisplay(false);
  };

  const handleSave = () => {
    if (!maskCanvasRef.current) return;
    const trimmed = trimAndFitCanvas(maskCanvasRef.current, 600);
    onApply(trimmed, sticker.isAiCutout);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="手动修边画笔">
      <div className="modal-card">
        <div className="modal-header">
          <h3>修边画笔 · {sticker.name}</h3>
          <button type="button" className="icon-btn" aria-label="关闭弹窗" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="segmented-row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="segmented-row">
              <button
                type="button"
                className="seg-option"
                aria-pressed={tool === 'erase'}
                onClick={() => setTool('erase')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Eraser size={14} /> 擦除杂边
                </span>
              </button>
              <button
                type="button"
                className="seg-option"
                aria-pressed={tool === 'restore'}
                onClick={() => setTool('restore')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Paintbrush size={14} /> 补回毛发
                </span>
              </button>
            </div>

            <div className="segmented-row">
              <button type="button" className="btn-subtle" onClick={handleUndo} disabled={history.length <= 1}>
                <Undo2 size={15} /> 撤销
              </button>
              <button type="button" className="btn-subtle" onClick={handleRedo} disabled={redoStack.length === 0}>
                <Redo2 size={15} /> 重做
              </button>
              <button
                type="button"
                className="btn-subtle"
                onPointerDown={() => setPeekOriginal(true)}
                onPointerUp={() => setPeekOriginal(false)}
                onPointerLeave={() => setPeekOriginal(false)}
              >
                <Eye size={15} /> 按住看原图
              </button>
            </div>
          </div>

          <div className="range-row">
            <span className="control-label">画笔粗细</span>
            <input
              type="range"
              min={8}
              max={64}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
            />
            <span className="control-label tabular" style={{ minWidth: 40, textAlign: 'right' }}>
              {brushSize}px
            </span>
          </div>

          <div className="refine-canvas-wrap">
            <canvas
              ref={displayCanvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onRunAiRecut}>
            <Sparkles size={15} />
            用原图重跑本地 AI 抠图
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-subtle" onClick={onClose}>
              取消
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              保存修边结果
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function drawContained(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number
) {
  const iw = img.naturalWidth || size;
  const ih = img.naturalHeight || size;
  const pad = size * 0.04;
  const maxInner = size - pad * 2;
  const scale = Math.min(maxInner / iw, maxInner / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
}
