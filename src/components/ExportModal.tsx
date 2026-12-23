import { stickerSource } from '../engine/canvasRenderer';
import { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileArchive, Image as ImageIcon, LayoutGrid, X } from 'lucide-react';
import type { GifExportResult, StickerItem } from '../types/sticker';
import {
  WECHAT_GIF_MAX_BYTES,
  exportPackZip,
  exportStickerGif,
  exportStickerPng,
  formatBytes,
  triggerDownload,
} from '../engine/gifExporter';
import { renderPosterCanvas } from '../engine/canvasRenderer';
import { ensureImageLoaded } from '../hooks/useImageCache';

export type ExportTab = 'single' | 'zip' | 'poster';

interface ExportModalProps {
  initialTab: ExportTab;
  sticker: StickerItem;
  stickers: StickerItem[];
  posterTitle: string;
  onClose: () => void;
}

export function ExportModal({
  initialTab,
  sticker,
  stickers,
  posterTitle,
  onClose,
}: ExportModalProps) {
  const [tab, setTab] = useState<ExportTab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const [gifResult, setGifResult] = useState<GifExportResult | null>(null);
  const [gifUrl, setGifUrl] = useState<string>('');
  const [pngBlob, setPngBlob] = useState<Blob | null>(null);
  const [pngUrl, setPngUrl] = useState<string>('');
  const [posterBlob, setPosterBlob] = useState<Blob | null>(null);
  const [posterUrl, setPosterUrl] = useState<string>('');
  const solid = sticker.bgColor && sticker.bgColor !== 'transparent';
  const [zipProgress, setZipProgress] = useState('');

  useEffect(() => {
    return () => {
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      if (pngUrl) URL.revokeObjectURL(pngUrl);
      if (posterUrl) URL.revokeObjectURL(posterUrl);
    };
  }, [gifUrl, pngUrl, posterUrl]);

  useEffect(() => {
    let cancelled = false;
    if (tab === 'single') {
      setBusy(true);
      setStatusNote(sticker.motion === 'none' ? '正在生成高清 PNG…' : '正在渲染微信动图 GIF（自动控 ≤500KB）…');
      Promise.all([
        exportStickerPng(sticker, 400),
        sticker.motion === 'none' ? Promise.resolve(null) : exportStickerGif(sticker),
      ])
        .then(([pBlob, gRes]) => {
          if (cancelled) return;
          setPngBlob(pBlob);
          setPngUrl((old) => {
            if (old) URL.revokeObjectURL(old);
            return URL.createObjectURL(pBlob);
          });
          if (gRes) {
            setGifResult(gRes);
            setGifUrl((old) => {
              if (old) URL.revokeObjectURL(old);
              return URL.createObjectURL(gRes.blob);
            });
          } else {
            setGifResult(null);
            setGifUrl('');
          }
          setStatusNote('');
          setBusy(false);
        })
        .catch(() => {
          if (!cancelled) {
            setStatusNote('生成失败，请重试');
            setBusy(false);
          }
        });
    } else if (tab === 'poster') {
      setBusy(true);
      setStatusNote('正在拼装九宫格炫耀海报…');
      (async () => {
        const imgMap = new Map<string, HTMLImageElement | null>();
        await Promise.allSettled(
          stickers.map(async (item) => {
            const src = stickerSource(item);
            try {
              const img = await ensureImageLoaded(src);
              imgMap.set(item.id, img);
            } catch {
              imgMap.set(item.id, null);
            }
          })
        );
        const canvas = renderPosterCanvas(stickers, imgMap, posterTitle);
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('海报导出失败'))), 'image/png')
        );
        if (cancelled) return;
        setPosterBlob(blob);
        setPosterUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(blob);
        });
        setStatusNote('');
        setBusy(false);
      })().catch(() => {
        if (!cancelled) {
          setStatusNote('海报生成失败，请重试');
          setBusy(false);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [tab, sticker, stickers, posterTitle]);

  const handleDownloadZip = async () => {
    setBusy(true);
    setZipProgress('准备打包…');
    try {
      const zipBlob = await exportPackZip(stickers, posterTitle, (done, total, label) => {
        setZipProgress(`(${done}/${total}) ${label}`);
      });
      triggerDownload(zipBlob, `${posterTitle}-全套表情包.zip`);
      setZipProgress('打包完成，已开始下载');
    } catch {
      setZipProgress('打包失败，请重试');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="导出表情包">
      <div className="modal-card">
        <div className="modal-header">
          <h3>导出与带走</h3>
          <button type="button" className="icon-btn" aria-label="关闭导出弹窗" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="segmented-row">
            <button
              type="button"
              className="seg-option"
              aria-pressed={tab === 'single'}
              onClick={() => setTab('single')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ImageIcon size={14} /> 单张表情
              </span>
            </button>
            <button
              type="button"
              className="seg-option"
              aria-pressed={tab === 'zip'}
              onClick={() => setTab('zip')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <FileArchive size={14} /> 全套 ZIP
              </span>
            </button>
            <button
              type="button"
              className="seg-option"
              aria-pressed={tab === 'poster'}
              onClick={() => setTab('poster')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <LayoutGrid size={14} /> 九宫格海报
              </span>
            </button>
          </div>

          {tab === 'single' && (
            <>
              <div className="export-preview-box">
                {busy ? (
                  <p className="section-hint">{statusNote}</p>
                ) : gifUrl ? (
                  <img src={gifUrl} alt={sticker.text || sticker.name} className="export-preview-img" />
                ) : pngUrl ? (
                  <img src={pngUrl} alt={sticker.text || sticker.name} className="export-preview-img" />
                ) : (
                  <p className="section-hint">{statusNote || '暂无预览'}</p>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                {gifResult && (
                  <span className={`size-status tabular ${gifResult.fitsWeChat ? 'is-ok' : 'is-warn'}`}>
                    <CheckCircle2 size={15} />
                    GIF {formatBytes(gifResult.bytes)} · {gifResult.width}×{gifResult.height} ·{' '}
                    {gifResult.fitsWeChat
                      ? '微信直发 ✓'
                      : `超过 ${formatBytes(WECHAT_GIF_MAX_BYTES)}`}
                  </span>
                )}
                {pngBlob && (
                  <span className="size-status is-ok tabular">
                    PNG {formatBytes(pngBlob.size)} · {solid ? '高清实底' : '高清透明底'}
                  </span>
                )}
              </div>
              <p className="section-hint">
                手机端也可以直接长按上方预览图保存，然后打开微信 → 表情 → 「+」直接添加。
              </p>
            </>
          )}

          {tab === 'zip' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0 }}>
                一键把当前 <strong>{stickers.length} 张</strong> 表情打包成 ZIP，内含：
              </p>
              <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--ink-secondary)' }}>
                <li>全部高清静态 PNG（400×400）</li>
                <li>带动态效果的微信规格循环 GIF（自动压至 ≤500KB）</li>
                <li>1 张 1080×1350 九宫格朋友圈炫耀海报</li>
                <li>微信导入表情 3 步说明文本</li>
              </ul>
              {zipProgress && <p className="section-hint tabular">{zipProgress}</p>}
            </div>
          )}

          {tab === 'poster' && (
            <>
              <div className="export-preview-box">
                {busy ? (
                  <p className="section-hint">{statusNote}</p>
                ) : posterUrl ? (
                  <img src={posterUrl} alt={posterTitle} className="export-poster-img" />
                ) : (
                  <p className="section-hint">{statusNote || '暂无海报'}</p>
                )}
              </div>
              <p className="section-hint">1080×1350 高清暖纸手账海报，直接发朋友圈或评论区晒自家毛孩子。</p>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-subtle" onClick={onClose}>
            关闭
          </button>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {tab === 'single' && (
              <>
                {pngBlob && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => triggerDownload(pngBlob, `${sticker.text || sticker.name}.png`)}
                  >
                    <Download size={15} /> 下载 PNG
                  </button>
                )}
                {gifResult && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() =>
                      triggerDownload(gifResult.blob, `${sticker.text || sticker.name}.gif`)
                    }
                  >
                    <Download size={15} /> 下载{solid ? '实底' : '透明'} GIF
                  </button>
                )}
              </>
            )}

            {tab === 'zip' && (
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={handleDownloadZip}
              >
                <FileArchive size={15} />
                {busy ? '正在打包…' : '立即下载整套 ZIP'}
              </button>
            )}

            {tab === 'poster' && posterBlob && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => triggerDownload(posterBlob, `${posterTitle}-九宫格海报.png`)}
              >
                <Download size={15} /> 下载高清海报
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
