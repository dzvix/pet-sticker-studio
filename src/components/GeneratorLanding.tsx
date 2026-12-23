import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Grid3x3,
  ImagePlus,
  Lock,
  PawPrint,
  Settings2,
  Sparkles,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import type {
  AiProviderConfig,
  AiProviderKind,
  AiRedrawStyle,
  GenerationMode,
  PackTheme,
  PackThemeId,
} from '../types/sticker';
import { AI_STYLE_OPTIONS } from '../data/presets';
import { buildStickerGridPrompt } from '../engine/aiStickerRedraw';

export interface PendingUpload {
  id: string;
  file: File;
  previewUrl: string;
}

interface GeneratorLandingProps {
  themes: PackTheme[];
  activeThemeId: PackThemeId;
  onSelectTheme: (id: PackThemeId) => void;
  useAiCutout: boolean;
  onToggleAiCutout: (next: boolean) => void;
  packCount: 6 | 9;
  onChangePackCount: (count: 6 | 9) => void;
  pendingFiles: PendingUpload[];
  onAddFiles: (files: FileList) => void;
  onRemoveFile: (id: string) => void;
  aiConfig: AiProviderConfig;
  onChangeAiConfig: (next: AiProviderConfig) => void;
  busy: boolean;
  errorText: string;
  onGenerateRemix: () => void;
  onGenerateAiRedraw: () => void;
  onUploadGridSlice: (file: File) => void;
  onDemoOnePhotoRemix: () => void;
  onDemoSixPhotos: () => void;
}

export function GeneratorLanding({
  themes,
  activeThemeId,
  onSelectTheme,
  useAiCutout,
  onToggleAiCutout,
  packCount,
  onChangePackCount,
  pendingFiles,
  onAddFiles,
  onRemoveFile,
  aiConfig,
  onChangeAiConfig,
  busy,
  errorText,
  onGenerateRemix,
  onGenerateAiRedraw,
  onUploadGridSlice,
  onDemoOnePhotoRemix,
  onDemoSixPhotos,
}: GeneratorLandingProps) {
  const [mode, setMode] = useState<GenerationMode>('remix');
  const [dragging, setDragging] = useState(false);
  const [showApiPanel, setShowApiPanel] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const gridInputRef = useRef<HTMLInputElement | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  const handleCopyPrompt = async () => {
    const prompt = buildStickerGridPrompt(aiConfig.style);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      window.prompt('复制以下生图提示词：', prompt);
    }
  };

  return (
    <div className="landing-shell">
      <header className="landing-topbar">
        <div className="brand-mark">
          <span className="brand-icon" aria-hidden="true">
            <PawPrint size={20} strokeWidth={2.4} />
          </span>
          <span className="brand-title">毛孩子表情包铺</span>
        </div>
        <span className="landing-privacy">
          <Lock size={14} />
          浏览器本地处理 · 照片默认不上传
        </span>
      </header>

      <main className="landing-main">
        <h1 className="landing-title">丢进 1 张毛孩子照片，秒出整套微信动图</h1>
        <p className="landing-subtitle">
          自动抠图、粗白边、情绪滤镜、动效与热梗台词一次配齐，还能放进模拟微信框当场试发。
        </p>

        <section className="generator-card" aria-label="表情包生成器">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onAddFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />
          <input
            ref={gridInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadGridSlice(f);
              e.target.value = '';
            }}
          />

          {/* 模式切换 */}
          <div className="mode-switcher" role="tablist" aria-label="选择生成模式">
            <button
              type="button"
              className="mode-tab"
              aria-pressed={mode === 'remix'}
              onClick={() => setMode('remix')}
            >
              <Zap size={16} />
              <span>免费照片裂变</span>
            </button>
            <button
              type="button"
              className="mode-tab"
              aria-pressed={mode === 'ai-redraw'}
              onClick={() => setMode('ai-redraw')}
            >
              <Wand2 size={16} />
              <span>AI 重画全新动作</span>
            </button>
          </div>

          {/* 大号上传拖放区 */}
          <div
            className={`landing-dropzone${dragging ? ' is-dragging' : ''}${pendingFiles.length > 0 ? ' has-files' : ''}`}
            role="button"
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            {pendingFiles.length === 0 ? (
              <div className="dropzone-empty">
                <span className="dropzone-icon">
                  <ImagePlus size={30} strokeWidth={1.9} />
                </span>
                <strong>点击选择或拖入毛孩子照片</strong>
                <span>
                  {mode === 'remix'
                    ? '传 1 张也能自动裂变 6–9 套不同表情，多传几张更丰富'
                    : '传 1 张清晰正脸照，AI 保留花色重画 9 种全新姿势'}
                </span>
              </div>
            ) : (
              <div className="dropzone-preview-list" onClick={(e) => e.stopPropagation()}>
                {pendingFiles.map((item) => (
                  <div key={item.id} className="pending-thumb">
                    <img src={item.previewUrl} alt={item.file.name} />
                    <button
                      type="button"
                      className="pending-remove"
                      aria-label="移除这张照片"
                      onClick={() => onRemoveFile(item.id)}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
                {pendingFiles.length < 9 && (
                  <button
                    type="button"
                    className="pending-add-more"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus size={20} />
                    <span>继续加图</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 免费裂变模式参数 */}
          {mode === 'remix' && (
            <div className="landing-options">
              <div className="option-row">
                <span className="control-label">套组风格</span>
                <div className="segmented-row">
                  {themes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="seg-option"
                      aria-pressed={activeThemeId === t.id}
                      onClick={() => onSelectTheme(t.id)}
                    >
                      {t.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="option-row option-row-split">
                <div className="option-inline">
                  <span className="control-label">生成张数</span>
                  <div className="segmented-row">
                    <button
                      type="button"
                      className="seg-option tabular"
                      aria-pressed={packCount === 6}
                      onClick={() => onChangePackCount(6)}
                    >
                      6 张
                    </button>
                    <button
                      type="button"
                      className="seg-option tabular"
                      aria-pressed={packCount === 9}
                      onClick={() => onChangePackCount(9)}
                    >
                      9 张
                    </button>
                  </div>
                </div>

                <label className="ai-toggle">
                  <input
                    type="checkbox"
                    checked={useAiCutout}
                    onChange={(e) => onToggleAiCutout(e.target.checked)}
                  />
                  <span>默认本地 AI 抠图</span>
                </label>
              </div>

              {errorText && <p className="landing-error">{errorText}</p>}

              <button
                type="button"
                className="btn-generate-main"
                disabled={busy}
                onClick={() => {
                  if (pendingFiles.length === 0) {
                    fileInputRef.current?.click();
                    return;
                  }
                  onGenerateRemix();
                }}
              >
                <Sparkles size={18} />
                <span>
                  {busy
                    ? '正在生成整套表情包…'
                    : pendingFiles.length === 0
                      ? '先选毛孩子照片开始生成'
                      : `立即生成 ${packCount} 张表情包`}
                </span>
              </button>
            </div>
          )}

          {/* AI 重画全新动作模式 */}
          {mode === 'ai-redraw' && (
            <div className="landing-options">
              <div className="option-row">
                <span className="control-label">重描画风（保留同一只毛孩子特征）</span>
                <div className="style-grid">
                  {AI_STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="style-option"
                      aria-pressed={aiConfig.style === opt.id}
                      onClick={() =>
                        onChangeAiConfig({ ...aiConfig, style: opt.id as AiRedrawStyle })
                      }
                    >
                      <strong>{opt.label}</strong>
                      <span>{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="ai-config-bar">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowApiPanel((v) => !v)}
                >
                  <Settings2 size={15} />
                  {showApiPanel ? '收起接口设置' : '配置生图 API / 服务器中转'}
                </button>
                <button type="button" className="btn-secondary" onClick={handleCopyPrompt}>
                  {copiedPrompt ? <Check size={15} /> : <Copy size={15} />}
                  {copiedPrompt ? '已复制提示词' : '复制 3×3 生图提示词'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => gridInputRef.current?.click()}
                >
                  <Grid3x3 size={15} />
                  拖入现成九宫格一键切片
                </button>
              </div>

              {showApiPanel && (
                <div className="api-config-panel">
                  <div className="option-row">
                    <span className="control-label">接口类型</span>
                    <div className="segmented-row">
                      {[
                        { id: 'gemini', label: 'Gemini 原生' },
                        { id: 'openai-compat', label: 'OpenAI 兼容' },
                        { id: 'custom-proxy', label: '自有服务器中转' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className="seg-option"
                          aria-pressed={aiConfig.provider === p.id}
                          onClick={() =>
                            onChangeAiConfig({
                              ...aiConfig,
                              provider: p.id as AiProviderKind,
                              model:
                                p.id === 'gemini'
                                  ? 'gemini-2.5-flash-image'
                                  : p.id === 'openai-compat'
                                    ? 'gpt-image-1'
                                    : '',
                            })
                          }
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="api-input-grid">
                    <input
                      type="text"
                      className="text-input"
                      placeholder={
                        aiConfig.provider === 'custom-proxy'
                          ? '服务器接口 URL，如 https://你的域名/api/pet-grid'
                          : '接口地址（可留空用默认官方域名）'
                      }
                      value={aiConfig.baseUrl}
                      onChange={(e) =>
                        onChangeAiConfig({ ...aiConfig, baseUrl: e.target.value })
                      }
                    />
                    <input
                      type="password"
                      className="text-input"
                      placeholder="API Key（仅保存在当前浏览器）"
                      value={aiConfig.apiKey}
                      onChange={(e) =>
                        onChangeAiConfig({ ...aiConfig, apiKey: e.target.value })
                      }
                    />
                    <input
                      type="text"
                      className="text-input"
                      placeholder="模型名（可选）"
                      value={aiConfig.model}
                      onChange={(e) =>
                        onChangeAiConfig({ ...aiConfig, model: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}

              {errorText && <p className="landing-error">{errorText}</p>}

              <button
                type="button"
                className="btn-generate-main"
                disabled={busy}
                onClick={() => {
                  if (pendingFiles.length === 0) {
                    fileInputRef.current?.click();
                    return;
                  }
                  onGenerateAiRedraw();
                }}
              >
                <Wand2 size={18} />
                <span>
                  {busy
                    ? 'AI 正在重画九宫格…'
                    : pendingFiles.length === 0
                      ? '先传 1 张正脸照'
                      : 'AI 重画 9 种全新表情并自动切片'}
                </span>
              </button>
            </div>
          )}
        </section>

        <div className="landing-demo-bar">
          <span>手头没照片？先用边牧原图体验生成流程：</span>
          <button type="button" className="demo-link-btn" onClick={onDemoOnePhotoRemix}>
            拿 1 张原图裂变 {packCount} 套
          </button>
          <button type="button" className="demo-link-btn" onClick={onDemoSixPhotos}>
            用 6 张动作照快速生成
          </button>
        </div>
      </main>
    </div>
  );
}
