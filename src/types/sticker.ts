export type FrameStyle =
  | 'sticker'
  | 'round'
  | 'polaroid'
  | 'comic'
  | 'wanted'
  | 'breaking'
  | 'stamp';

export type MoodFilter =
  | 'normal'
  | 'dreamless'
  | 'rage'
  | 'comic-ink'
  | 'peach'
  | 'pixel'
  | 'crt'
  | 'sketch'
  | 'golden';

export type MotionType =
  | 'none'
  | 'shake'
  | 'bounce'
  | 'vibrate'
  | 'peek'
  | 'sleep'
  | 'spin'
  | 'sparkle'
  | 'heartbeat'
  | 'nod'
  | 'zoom-shock'
  | 'float'
  | 'party';

export type FontStyle =
  | 'bold-stroke'
  | 'comic-pop'
  | 'hand-soft'
  | 'label-bar'
  | 'speech-bubble'
  | 'wechat-bubble'
  | 'burst-tag';

export type AccessoryKind =
  | 'sunglasses'
  | 'question'
  | 'sweat'
  | 'drumstick'
  | 'blush'
  | 'zzz'
  | 'heart'
  | 'anger'
  | 'sparkle'
  | 'crown'
  | 'tear'
  | 'fire'
  | 'halo'
  | 'money'
  | 'thumb'
  | 'prop-sign'
  | 'dots'
  | 'party-hat';

export type PackThemeId = 'worker' | 'sarcastic' | 'begging' | 'daily';

export type GenerationMode = 'remix' | 'ai-redraw';

export type AiRedrawStyle = 'chibi' | 'clay3d' | 'manga' | 'watercolor';

export type AiProviderKind = 'gemini' | 'openai-compat' | 'custom-proxy';

export interface AiProviderConfig {
  provider: AiProviderKind;
  baseUrl: string;
  apiKey: string;
  model: string;
  style: AiRedrawStyle;
}

export interface PetSourceAsset {
  id: string;
  name: string;
  rawSrc: string;
  cutoutSrc: string;
  isAiCutout: boolean;
  isDemoPreset: boolean;
  sourceKey: 'curious' | 'happy' | 'sleep' | 'eat' | 'idle' | 'walk' | 'custom';
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface DoodleStroke {
  id: string;
  color: string;
  width: number;
  points: NormalizedPoint[];
}

export interface StickerAccessory {
  id: string;
  kind: AccessoryKind;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipX?: boolean;
}

export interface StickerItem {
  id: string;
  name: string;
  sourceKey: 'curious' | 'happy' | 'sleep' | 'eat' | 'idle' | 'walk' | 'custom';
  rawSrc: string;
  cutoutSrc: string;
  isAiCutout: boolean;
  isDemoPreset: boolean;
  frameStyle: FrameStyle;
  moodFilter: MoodFilter;
  outlineWidth: number;
  outlineColor?: string;
  bgColor?: string;
  motion: MotionType;
  motionSpeed?: number;
  motionIntensity?: number;
  text: string;
  topText?: string;
  verticalText?: boolean;
  textRotation?: number;
  fontStyle: FontStyle;
  textColor: string;
  strokeColor?: string;
  textPos: NormalizedPoint;
  textScale: number;
  petPos: NormalizedPoint;
  petScale: number;
  petRotation?: number;
  flipX?: boolean;
  accessories: StickerAccessory[];
  doodles?: DoodleStroke[];
}

export interface ThemeSlotPreset {
  text: string;
  motion: MotionType;
  fontStyle: FontStyle;
  textColor: string;
  moodFilter?: MoodFilter;
  accessories: Array<{
    kind: AccessoryKind;
    x: number;
    y: number;
    scale: number;
    rotation: number;
  }>;
}

export interface PackTheme {
  id: PackThemeId;
  label: string;
  shortLabel: string;
  posterTitle: string;
  slots: Record<'curious' | 'happy' | 'sleep' | 'eat' | 'idle' | 'walk', ThemeSlotPreset>;
  customTexts: string[];
  captionPool: string[];
}

export interface ChatScenario {
  id: string;
  title: string;
  contactName: string;
  contactRole: string;
  openingText: string;
  autoReplies: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'other' | 'me';
  kind: 'text' | 'sticker';
  text?: string;
  stickerId?: string;
  stickerSnapshot?: StickerItem;
  time: string;
}

export interface MotionTransform {
  tx: number;
  ty: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  sparklePhase: number;
  zzzPhase: number;
}

export interface GifExportResult {
  blob: Blob;
  width: number;
  height: number;
  frameCount: number;
  colors: number;
  bytes: number;
  fitsWeChat: boolean;
}

export interface AiRemovalProgress {
  active: boolean;
  label: string;
  percent: number;
  note: string;
}
