import React, { useState } from 'react';
import { Dices, Plus, Send, Trash2 } from 'lucide-react';
import type { StickerItem } from '../types/sticker';
import { StickerCanvas } from './StickerCanvas';

interface StickerGridProps {
  stickers: StickerItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  onSendToWeChat: (sticker: StickerItem) => void;
  onDelete: (id: string) => void;
  onUploadFiles: (files: FileList) => void;
  onShuffleRemix: () => void;
}

export function StickerGrid({
  stickers,
  selectedId,
  onSelect,
  onSendToWeChat,
  onDelete,
  onUploadFiles,
  onShuffleRemix,
}: StickerGridProps) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <section className="studio-rail" aria-label="生成套组">
      <div className="rail-header">
        <h2 className="section-heading">套组（{stickers.length}）</h2>
        <button
          type="button"
          className="btn-subtle"
          title="保留照片，随机重洗滤镜与梗词"
          onClick={onShuffleRemix}
        >
          <Dices size={14} />
          换一批
        </button>
      </div>

      <div className="sticker-grid-compact">
        {stickers.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <div
              key={item.id}
              className={`sticker-card-mini${isSelected ? ' is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              onClick={() => onSelect(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(item.id);
                }
              }}
            >
              <div className="sticker-thumb-wrap">
                <StickerCanvas sticker={item} size={150} animated />
              </div>
              <div className="mini-card-footer">
                <span className="mini-card-title" title={item.text || item.name}>
                  {item.text || item.name}
                </span>
                <div className="mini-card-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="icon-btn is-send"
                    title="试发到微信"
                    aria-label="试发到微信"
                    onClick={() => onSendToWeChat(item)}
                  >
                    <Send size={13} />
                  </button>
                  {stickers.length > 1 && (
                    <button
                      type="button"
                      className="icon-btn is-danger"
                      title="删除"
                      aria-label="删除"
                      onClick={() => onDelete(item.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {stickers.length < 9 && (
        <div
          className={`rail-add-box${dragging ? ' is-dragging' : ''}`}
          role="button"
          tabIndex={0}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.multiple = true;
            input.onchange = () => {
              if (input.files && input.files.length > 0) {
                onUploadFiles(input.files);
              }
            };
            input.click();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.currentTarget.click();
            }
          }}
        >
          <Plus size={16} />
          <span>继续加图（最多 9 张）</span>
        </div>
      )}
    </section>
  );
}
