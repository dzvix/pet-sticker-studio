import { useStudioHistory } from './hooks/useStudioHistory';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, MessageCircle, SlidersHorizontal } from 'lucide-react';
import type {
  AiProviderConfig,
  AiRemovalProgress,
  ChatMessage,
  PackThemeId,
  PetSourceAsset,
  StickerItem,
} from './types/sticker';
import {
  CHAT_SCENARIOS,
  DEMO_PET_SOURCES,
  PACK_THEMES,
  applyThemeToStickers,
  applyStyleToAllStickers,
  duplicateStickerItem,
} from './data/presets';
import { readFileAsDataUrl, removePetBackground } from './engine/backgroundRemoval';
import { generateRemixPack, remixExistingStickers } from './engine/packGenerator';
import {
  generateAiRedrawGrid,
  loadSavedAiConfig,
  saveAiConfig,
  sliceGridImageToStickers,
} from './engine/aiStickerRedraw';
import { useImageCache } from './hooks/useImageCache';
import { GeneratorLanding, type PendingUpload } from './components/GeneratorLanding';
import { HeaderBar } from './components/HeaderBar';
import { StickerGrid } from './components/StickerGrid';
import { StickerEditor } from './components/StickerEditor';
import { WeChatSandbox } from './components/WeChatSandbox';
import { MaskRefineModal } from './components/MaskRefineModal';
import { ExportModal, type ExportTab } from './components/ExportModal';
import { AiProgressToast } from './components/AiProgressToast';

function makeInitialMessages(scenarioId: string): ChatMessage[] {
  const scenario = CHAT_SCENARIOS.find((s) => s.id === scenarioId) || CHAT_SCENARIOS[0];
  return [
    {
      id: `msg-init-${scenario.id}`,
      sender: 'other',
      kind: 'text',
      text: scenario.openingText,
      time: '刚刚',
    },
  ];
}

export function App() {
  const [viewMode, setViewMode] = useState<'landing' | 'studio'>('landing');
  const { stickers, selectedId, activeThemeId, edit, select, reset, undo, redo } =
    useStudioHistory();
  const [toast, setToast] = useState<{ message: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const [packCount, setPackCount] = useState<6 | 9>(6);
  const [useAiCutout, setUseAiCutout] = useState<boolean>(true);
  const [pendingFiles, setPendingFiles] = useState<PendingUpload[]>([]);
  const [aiConfig, setAiConfig] = useState<AiProviderConfig>(() => loadSavedAiConfig());
  const [landingBusy, setLandingBusy] = useState(false);
  const [landingError, setLandingError] = useState('');

  const [mobileTab, setMobileTab] = useState<'grid' | 'editor' | 'chat'>('grid');

  const [activeScenarioId, setActiveScenarioId] = useState<string>(CHAT_SCENARIOS[0].id);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    makeInitialMessages(CHAT_SCENARIOS[0].id)
  );

  const [refineOpen, setRefineOpen] = useState(false);
  const [exportState, setExportState] = useState<{ open: boolean; tab: ExportTab }>({
    open: false,
    tab: 'single',
  });

  const [aiProgress, setAiProgress] = useState<AiRemovalProgress>({
    active: false,
    label: '',
    percent: 0,
    note: '',
  });
  const replyTimerRef = useRef<number | null>(null);
  const studioFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveAiConfig(aiConfig);
  }, [aiConfig]);

  const allUrls = useMemo(() => stickers.flatMap((s) => [s.cutoutSrc, s.rawSrc]), [stickers]);
  useImageCache(allUrls);

  const selectedSticker = stickers.find((s) => s.id === selectedId) || stickers[0];
  const activeTheme = PACK_THEMES.find((t) => t.id === activeThemeId) || PACK_THEMES[0];

  const handleAddPendingFiles = (files: FileList) => {
    setLandingError('');
    const picked = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (picked.length === 0) return;
    setPendingFiles((prev) => {
      const space = Math.max(0, 9 - prev.length);
      const next = picked.slice(0, space).map((file, idx) => ({
        id: `up-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      return [...prev, ...next];
    });
  };

  const handleRemovePendingFile = (id: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const enterStudioWith = (nextStickers: StickerItem[]) => {
    reset(nextStickers);
    setViewMode('studio');
    setMobileTab('grid');
    setMessages(makeInitialMessages(activeScenarioId));
  };

  const handleGenerateRemix = async () => {
    if (pendingFiles.length === 0) return;
    setLandingBusy(true);
    setLandingError('');
    try {
      const sources: PetSourceAsset[] = [];
      for (let i = 0; i < pendingFiles.length; i++) {
        const up = pendingFiles[i];
        const rawSrc = await readFileAsDataUrl(up.file);
        const res = await removePetBackground(up.file, {
          useAi: useAiCutout,
          onProgress: (p) =>
            setAiProgress({
              ...p,
              label:
                pendingFiles.length > 1 ? `[${i + 1}/${pendingFiles.length}] ${p.label}` : p.label,
            }),
        });
        sources.push({
          id: up.id,
          name: up.file.name.replace(/\.[^.]+$/, '') || `毛孩子 ${i + 1}`,
          sourceKey: 'custom',
          rawSrc,
          cutoutSrc: res.cutoutSrc,
          isAiCutout: res.isAiCutout,
          isDemoPreset: false,
        });
      }

      const generated = generateRemixPack(sources, {
        count: packCount,
        themeId: activeThemeId,
        seed: Date.now(),
      });
      setAiProgress({
        active: true,
        label: `已生成 ${generated.length} 张专属表情包`,
        percent: 100,
        note: '点左边切换、点纸飞机直接试发到微信',
      });
      window.setTimeout(() => setAiProgress((p) => ({ ...p, active: false })), 1400);
      enterStudioWith(generated);
    } catch (err) {
      setLandingError(err instanceof Error ? err.message : '生成失败，请换一张照片试试');
    } finally {
      setLandingBusy(false);
    }
  };

  const handleGenerateAiRedraw = async () => {
    if (pendingFiles.length === 0) return;
    setLandingBusy(true);
    setLandingError('');
    try {
      const rawSrc = await readFileAsDataUrl(pendingFiles[0].file);
      const gridUrl = await generateAiRedrawGrid(rawSrc, aiConfig, setAiProgress);
      const sliced = await sliceGridImageToStickers(gridUrl, {
        rows: 3,
        cols: 3,
        themeId: activeThemeId,
        useAiCutout: false,
        onProgress: setAiProgress,
      });
      setAiProgress({
        active: true,
        label: `AI 重画并切出 ${sliced.length} 张贴纸`,
        percent: 100,
        note: '已在浏览器本地去白底并加上微信动效',
      });
      window.setTimeout(() => setAiProgress((p) => ({ ...p, active: false })), 1500);
      enterStudioWith(sliced);
    } catch (err) {
      setAiProgress((p) => ({ ...p, active: false }));
      setLandingError(
        err instanceof Error
          ? err.message
          : 'AI 重画失败，也可以点上方「复制 3×3 生图提示词」生成后直接切片'
      );
    } finally {
      setLandingBusy(false);
    }
  };

  const handleUploadGridSlice = async (file: File) => {
    setLandingBusy(true);
    setLandingError('');
    try {
      const gridDataUrl = await readFileAsDataUrl(file);
      const sliced = await sliceGridImageToStickers(gridDataUrl, {
        rows: 3,
        cols: 3,
        themeId: activeThemeId,
        useAiCutout: false,
        onProgress: setAiProgress,
      });
      setAiProgress({
        active: true,
        label: `已切出 ${sliced.length} 张九宫格贴纸`,
        percent: 100,
        note: '白底已自动去除，可继续精修和导出微信 GIF',
      });
      window.setTimeout(() => setAiProgress((p) => ({ ...p, active: false })), 1400);
      enterStudioWith(sliced);
    } catch (err) {
      setLandingError(err instanceof Error ? err.message : '九宫格切片失败');
    } finally {
      setLandingBusy(false);
    }
  };

  const handleDemoOnePhotoRemix = () => {
    const oneDemo = [DEMO_PET_SOURCES[0]];
    const pack = generateRemixPack(oneDemo, {
      count: packCount,
      themeId: activeThemeId,
      seed: 20261221,
    });
    enterStudioWith(pack);
  };

  const handleDemoSixPhotos = () => {
    const pack = generateRemixPack(DEMO_PET_SOURCES, {
      count: packCount,
      themeId: activeThemeId,
      seed: 20261222,
    });
    enterStudioWith(pack);
  };

  const handleSelectTheme = (nextThemeId: PackThemeId) => {
    edit((prev) => applyThemeToStickers(prev, nextThemeId), { activeThemeId: nextThemeId });
  };

  const handleShuffleRemix = () => {
    const seed = Date.now();
    edit((prev) => remixExistingStickers(prev, activeThemeId, seed));
  };

  const updateSticker = (
    id: string,
    updater: (prev: StickerItem) => StickerItem,
    group?: symbol
  ) => {
    edit(
      (prev) =>
        prev.some((item) => item.id === id)
          ? prev.map((item) => (item.id === id ? updater(item) : item))
          : prev,
      {},
      group
    );
  };

  const handleStudioAddFiles = async (files: FileList) => {
    const picked = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (picked.length === 0) return;

    const slotsLeft = Math.max(0, 9 - stickers.length);
    const batch = picked.slice(0, slotsLeft || 1);
    const created: StickerItem[] = [];

    for (let i = 0; i < batch.length; i++) {
      const file = batch[i];
      const rawSrc = await readFileAsDataUrl(file);
      const res = await removePetBackground(file, {
        useAi: useAiCutout,
        onProgress: (p) =>
          setAiProgress({
            ...p,
            label: batch.length > 1 ? `[${i + 1}/${batch.length}] ${p.label}` : p.label,
          }),
      });
      created.push({
        id: `pet-${Date.now()}-${i}`,
        name: file.name.replace(/\.[^.]+$/, '') || `毛孩子 ${i + 1}`,
        sourceKey: 'custom',
        rawSrc,
        cutoutSrc: res.cutoutSrc,
        isAiCutout: res.isAiCutout,
        isDemoPreset: false,
        frameStyle: 'sticker',
        moodFilter: 'normal',
        outlineWidth: 10,
        motion: i % 2 === 0 ? 'bounce' : 'shake',
        text: activeTheme.captionPool[i % activeTheme.captionPool.length] || '你再说一遍',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        textPos: { x: 0.5, y: 0.86 },
        textScale: 1,
        petPos: { x: 0.5, y: 0.46 },
        petScale: 1,
        accessories: [],
      });
    }

    setAiProgress((p) => ({
      ...p,
      label: `已新增 ${created.length} 张照片`,
      percent: 100,
    }));
    window.setTimeout(() => setAiProgress((p) => ({ ...p, active: false })), 1200);

    if (created[0]) {
      edit((prev) => [...prev, ...created].slice(0, 9), { selectedId: created[0].id });
      setMobileTab('editor');
    }
  };

  const handleRunAiRecut = async (target: StickerItem) => {
    const res = await removePetBackground(target.rawSrc, {
      useAi: true,
      onProgress: setAiProgress,
    });
    updateSticker(target.id, (prev) => ({
      ...prev,
      cutoutSrc: res.cutoutSrc,
      isAiCutout: res.isAiCutout,
      frameStyle: 'sticker',
    }));
    setAiProgress({
      active: true,
      label: res.usedFallback ? '已回退本地快速抠图' : '本地 AI 抠图已完成',
      percent: 100,
      note: res.message || '可在修边画笔里继续微调边缘',
    });
    window.setTimeout(
      () => setAiProgress((p) => ({ ...p, active: false })),
      res.usedFallback ? 3000 : 1400
    );
  };

  const handleSendToWeChat = (sticker: StickerItem) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `me-${Date.now()}`,
        sender: 'me',
        kind: 'sticker',
        stickerId: sticker.id,
        stickerSnapshot: sticker,
        time: '刚刚',
      },
    ]);
    if (window.innerWidth <= 1180) {
      setMobileTab('chat');
    }

    if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    const scenario = CHAT_SCENARIOS.find((s) => s.id === activeScenarioId) || CHAT_SCENARIOS[0];
    const reply = scenario.autoReplies[Math.floor(Math.random() * scenario.autoReplies.length)];
    replyTimerRef.current = window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `other-${Date.now()}`,
          sender: 'other',
          kind: 'text',
          text: reply,
          time: '刚刚',
        },
      ]);
    }, 680);
  };

  const handleDeleteSticker = (id: string) => {
    edit((prev) => (prev.length <= 1 ? prev : prev.filter((item) => item.id !== id)));
  };

  if (viewMode === 'landing') {
    return (
      <>
        <GeneratorLanding
          themes={PACK_THEMES}
          activeThemeId={activeThemeId}
          onSelectTheme={(activeThemeId) => select({ activeThemeId })}
          useAiCutout={useAiCutout}
          onToggleAiCutout={setUseAiCutout}
          packCount={packCount}
          onChangePackCount={setPackCount}
          pendingFiles={pendingFiles}
          onAddFiles={handleAddPendingFiles}
          onRemoveFile={handleRemovePendingFile}
          aiConfig={aiConfig}
          onChangeAiConfig={setAiConfig}
          busy={landingBusy}
          errorText={landingError}
          onGenerateRemix={handleGenerateRemix}
          onGenerateAiRedraw={handleGenerateAiRedraw}
          onUploadGridSlice={handleUploadGridSlice}
          onDemoOnePhotoRemix={handleDemoOnePhotoRemix}
          onDemoSixPhotos={handleDemoSixPhotos}
        />
        <AiProgressToast progress={aiProgress} />
      </>
    );
  }

  return (
    <>
      <input
        ref={studioFileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleStudioAddFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <HeaderBar
        themes={PACK_THEMES}
        activeThemeId={activeThemeId}
        onSelectTheme={handleSelectTheme}
        onBackToLanding={() => setViewMode('landing')}
        onShuffleRemix={handleShuffleRemix}
        onTriggerUpload={() => studioFileInputRef.current?.click()}
        onOpenExport={() => setExportState({ open: true, tab: 'zip' })}
      />

      <div className="mobile-theme-bar" role="tablist" aria-label="手机端主题套组">
        {PACK_THEMES.map((theme) => (
          <button
            key={theme.id}
            type="button"
            className="seg-option"
            aria-pressed={activeThemeId === theme.id}
            onClick={() => handleSelectTheme(theme.id)}
          >
            {theme.shortLabel}
          </button>
        ))}
      </div>

      {toast && (
        <div role="status" className="studio-toast">
          {toast.message}
        </div>
      )}
      <main className="studio-3col">
        <div className={`studio-col-left${mobileTab !== 'grid' ? ' mobile-hidden' : ''}`}>
          <StickerGrid
            stickers={stickers}
            selectedId={selectedSticker.id}
            onSelect={(id) => {
              select({ selectedId: id });
              if (window.innerWidth <= 1180) setMobileTab('editor');
            }}
            onSendToWeChat={handleSendToWeChat}
            onDelete={handleDeleteSticker}
            onUploadFiles={handleStudioAddFiles}
            onShuffleRemix={handleShuffleRemix}
          />
        </div>

        <div className={`studio-col-center${mobileTab !== 'editor' ? ' mobile-hidden' : ''}`}>
          <StickerEditor
            sticker={selectedSticker}
            activeThemeId={activeThemeId}
            onChange={(updater, group) => updateSticker(selectedSticker.id, updater, group)}
            undo={undo}
            redo={redo}
            clone={
              stickers.length >= 9
                ? undefined
                : () => {
                    const copy = duplicateStickerItem(selectedSticker);
                    edit((items) => [...items, copy], { selectedId: copy.id });
                    setToast({ message: '已克隆，正在编辑副本' });
                  }
            }
            sync={() => {
              edit((items) => applyStyleToAllStickers(items, selectedSticker));
              setToast({ message: '已同步全套样式，照片和台词不变' });
            }}
            onOpenRefine={() => setRefineOpen(true)}
            onRunAiRecut={() => handleRunAiRecut(selectedSticker)}
            onSendToWeChat={() => handleSendToWeChat(selectedSticker)}
            onExportCurrent={() => setExportState({ open: true, tab: 'single' })}
          />
        </div>

        <div className={`studio-col-right${mobileTab !== 'chat' ? ' mobile-hidden' : ''}`}>
          <WeChatSandbox
            scenarios={CHAT_SCENARIOS}
            activeScenarioId={activeScenarioId}
            onSelectScenario={(id) => {
              setActiveScenarioId(id);
              setMessages(makeInitialMessages(id));
            }}
            messages={messages}
            stickers={stickers}
            onSendSticker={handleSendToWeChat}
            onSendOtherText={(text) =>
              setMessages((prev) => [
                ...prev,
                {
                  id: `other-custom-${Date.now()}`,
                  sender: 'other',
                  kind: 'text',
                  text,
                  time: '刚刚',
                },
              ])
            }
            onResetChat={() => setMessages(makeInitialMessages(activeScenarioId))}
          />
        </div>
      </main>

      <nav className="mobile-tab-bar" aria-label="移动端视图切换">
        <button
          type="button"
          className="mobile-tab-btn"
          aria-pressed={mobileTab === 'grid'}
          onClick={() => setMobileTab('grid')}
        >
          <LayoutGrid size={18} />
          <span>套组</span>
        </button>
        <button
          type="button"
          className="mobile-tab-btn"
          aria-pressed={mobileTab === 'editor'}
          onClick={() => setMobileTab('editor')}
        >
          <SlidersHorizontal size={18} />
          <span>精修</span>
        </button>
        <button
          type="button"
          className="mobile-tab-btn"
          aria-pressed={mobileTab === 'chat'}
          onClick={() => setMobileTab('chat')}
        >
          <MessageCircle size={18} />
          <span>微信试发</span>
        </button>
      </nav>

      {refineOpen && (
        <MaskRefineModal
          sticker={selectedSticker}
          onClose={() => setRefineOpen(false)}
          onApply={(cutoutSrc, isAiCutout) => {
            updateSticker(selectedSticker.id, (prev) => ({
              ...prev,
              cutoutSrc,
              isAiCutout,
              frameStyle: 'sticker',
            }));
            setRefineOpen(false);
          }}
          onRunAiRecut={() => {
            setRefineOpen(false);
            handleRunAiRecut(selectedSticker);
          }}
        />
      )}

      {exportState.open && (
        <ExportModal
          initialTab={exportState.tab}
          sticker={selectedSticker}
          stickers={stickers}
          posterTitle={activeTheme.posterTitle}
          onClose={() => setExportState((prev) => ({ ...prev, open: false }))}
        />
      )}

      <AiProgressToast progress={aiProgress} />
    </>
  );
}

export default App;
