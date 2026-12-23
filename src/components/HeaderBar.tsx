import { ArrowLeft, Dices, Download, PawPrint, Upload } from 'lucide-react';
import type { PackTheme, PackThemeId } from '../types/sticker';

interface HeaderBarProps {
  themes: PackTheme[];
  activeThemeId: PackThemeId;
  onSelectTheme: (id: PackThemeId) => void;
  onBackToLanding: () => void;
  onShuffleRemix: () => void;
  onTriggerUpload: () => void;
  onOpenExport: () => void;
}

export function HeaderBar({
  themes,
  activeThemeId,
  onSelectTheme,
  onBackToLanding,
  onShuffleRemix,
  onTriggerUpload,
  onOpenExport,
}: HeaderBarProps) {
  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          className="btn-back"
          title="返回上传页重新生成"
          onClick={onBackToLanding}
        >
          <ArrowLeft size={16} />
          <span className="btn-back-text">重新生成</span>
        </button>
        <div className="brand-mark">
          <span className="brand-icon" aria-hidden="true">
            <PawPrint size={18} strokeWidth={2.4} />
          </span>
          <h1 className="brand-title">毛孩子表情包铺</h1>
        </div>
      </div>

      <nav className="theme-segmented" aria-label="主题套组切换">
        {themes.map((theme) => (
          <button
            key={theme.id}
            type="button"
            className="theme-seg-btn"
            aria-pressed={activeThemeId === theme.id}
            onClick={() => onSelectTheme(theme.id)}
          >
            {theme.shortLabel}
          </button>
        ))}
      </nav>

      <div className="header-actions">
        <button
          type="button"
          className="btn-secondary"
          title="随机换一批热梗台词、滤镜与动效"
          onClick={onShuffleRemix}
        >
          <Dices size={15} />
          <span className="btn-label">随机换梗</span>
        </button>

        <button type="button" className="btn-secondary" onClick={onTriggerUpload}>
          <Upload size={15} />
          <span className="btn-label">加图</span>
        </button>

        <button type="button" className="btn-primary" onClick={onOpenExport}>
          <Download size={15} />
          <span className="upload-cta-label">导出</span>
        </button>
      </div>
    </header>
  );
}
