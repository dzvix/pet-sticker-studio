import type {
  AccessoryKind,
  AiRedrawStyle,
  ChatScenario,
  FontStyle,
  FrameStyle,
  MoodFilter,
  MotionType,
  PackTheme,
  PackThemeId,
  PetSourceAsset,
  StickerItem,
} from '../types/sticker';

export const FRAME_OPTIONS: Array<{ id: FrameStyle; label: string }> = [
  { id: 'sticker', label: '贴纸白边' },
  { id: 'round', label: '大头圆贴' },
  { id: 'polaroid', label: '拍立得' },
  { id: 'comic', label: '漫画框' },
  { id: 'wanted', label: '犯罪档案' },
  { id: 'breaking', label: '突发新闻' },
  { id: 'stamp', label: '复古邮票' },
];

export const MOOD_FILTER_OPTIONS: Array<{ id: MoodFilter; label: string }> = [
  { id: 'normal', label: '原色高清' },
  { id: 'dreamless', label: '失去梦想' },
  { id: 'rage', label: '红温破防' },
  { id: 'comic-ink', label: '漫画反差' },
  { id: 'peach', label: '软萌蜜桃' },
  { id: 'pixel', label: '复古像素' },
  { id: 'crt', label: '鬼畜CRT' },
  { id: 'sketch', label: '手绘线稿' },
  { id: 'golden', label: '圣光普照' },
];

export const AI_STYLE_OPTIONS: Array<{ id: AiRedrawStyle; label: string; desc: string }> = [
  { id: 'chibi', label: 'Q版手绘贴纸', desc: '粗白边大头萌系' },
  { id: 'clay3d', label: '3D 黏土软萌', desc: '圆润立体公仔感' },
  { id: 'manga', label: '日漫搞笑涂鸦', desc: '夸张表情线搞怪' },
  { id: 'watercolor', label: '暖系水彩手账', desc: '柔和笔触治愈风' },
];

export const MOTION_OPTIONS: Array<{ id: MotionType; label: string }> = [
  { id: 'none', label: '静态' },
  { id: 'shake', label: '疯狂摇头' },
  { id: 'bounce', label: '果冻蹦跳' },
  { id: 'vibrate', label: '灵魂震动' },
  { id: 'peek', label: '暗中观察' },
  { id: 'sleep', label: '呼呼大睡' },
  { id: 'spin', label: '旋转下班' },
  { id: 'sparkle', label: '闪光夸夸' },
  { id: 'heartbeat', label: '心跳放大' },
  { id: 'nod', label: '疯狂点头' },
  { id: 'zoom-shock', label: '怼脸震惊' },
  { id: 'float', label: '失重升仙' },
  { id: 'party', label: '蹦迪彩闪' },
];

export const FONT_OPTIONS: Array<{ id: FontStyle; label: string }> = [
  { id: 'bold-stroke', label: '粗黑描边' },
  { id: 'comic-pop', label: '漫画爆炸' },
  { id: 'hand-soft', label: '软萌圆字' },
  { id: 'label-bar', label: '醒目贴条' },
  { id: 'speech-bubble', label: '漫画气泡' },
  { id: 'wechat-bubble', label: '微信绿泡' },
  { id: 'burst-tag', label: '爆炸标签' },
];

export const TEXT_COLOR_OPTIONS = [
  '#FFFFFF',
  '#FFE259',
  '#FF6B35',
  '#231F1C',
  '#5CE1E6',
  '#FF8FAB',
];

export const ACCESSORY_OPTIONS: Array<{
  kind: AccessoryKind;
  label: string;
  glyph: string;
}> = [
  { kind: 'sunglasses', label: '墨镜', glyph: '🕶' },
  { kind: 'question', label: '问号', glyph: '❓' },
  { kind: 'sweat', label: '汗滴', glyph: '💧' },
  { kind: 'drumstick', label: '鸡腿', glyph: '🍗' },
  { kind: 'blush', label: '红晕', glyph: '💗' },
  { kind: 'zzz', label: 'Zzz', glyph: '💤' },
  { kind: 'heart', label: '爱心', glyph: '❤' },
  { kind: 'anger', label: '青筋', glyph: '💢' },
  { kind: 'sparkle', label: '星光', glyph: '✨' },
  { kind: 'crown', label: '皇冠', glyph: '👑' },
  { kind: 'tear', label: '瀑布泪', glyph: '😭' },
  { kind: 'fire', label: '火苗', glyph: '🔥' },
  { kind: 'halo', label: '光环', glyph: '😇' },
  { kind: 'money', label: '金币', glyph: '🪙' },
  { kind: 'thumb', label: '大拇指', glyph: '👍' },
  { kind: 'prop-sign', label: '已老实举牌', glyph: '🪧' },
  { kind: 'dots', label: '省略号', glyph: '…' },
  { kind: 'party-hat', label: '派对帽', glyph: '🎉' },
];

export const PACK_THEMES: PackTheme[] = [
  {
    id: 'worker',
    label: '打工人保命套',
    shortLabel: '打工人保命',
    posterTitle: '打工人保命小狗套组',
    slots: {
      curious: {
        text: '你再说一遍？',
        motion: 'shake',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        moodFilter: 'normal',
        accessories: [{ kind: 'question', x: 0.78, y: 0.22, scale: 1.05, rotation: 0.14 }],
      },
      happy: {
        text: '收到！马上忘',
        motion: 'sparkle',
        fontStyle: 'comic-pop',
        textColor: '#FFE259',
        moodFilter: 'comic-ink',
        accessories: [{ kind: 'sparkle', x: 0.2, y: 0.24, scale: 1.0, rotation: 0 }],
      },
      sleep: {
        text: '已读，已睡',
        motion: 'sleep',
        fontStyle: 'hand-soft',
        textColor: '#FFFFFF',
        moodFilter: 'dreamless',
        accessories: [{ kind: 'zzz', x: 0.77, y: 0.25, scale: 1.05, rotation: 0 }],
      },
      eat: {
        text: '天大事吃完说',
        motion: 'bounce',
        fontStyle: 'label-bar',
        textColor: '#231F1C',
        moodFilter: 'normal',
        accessories: [{ kind: 'drumstick', x: 0.22, y: 0.56, scale: 1.0, rotation: -0.25 }],
      },
      idle: {
        text: '这班非上不可?',
        motion: 'vibrate',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        moodFilter: 'rage',
        accessories: [{ kind: 'sweat', x: 0.75, y: 0.25, scale: 1.0, rotation: 0 }],
      },
      walk: {
        text: '下班了别找我',
        motion: 'spin',
        fontStyle: 'comic-pop',
        textColor: '#FFE259',
        moodFilter: 'normal',
        accessories: [{ kind: 'sparkle', x: 0.22, y: 0.24, scale: 0.95, rotation: 0 }],
      },
    },
    customTexts: [
      '在吗？不在',
      '好的马上摸鱼',
      '已老实求放过',
      '别催了在跑',
      '懂了但没做',
      '先溜一步',
    ],
    captionPool: [
      '你再说一遍？',
      '收到！马上忘',
      '已读，已睡',
      '天大事吃完说',
      '这班非上不可?',
      '下班了别找我',
      '在吗？不在',
      '已老实求放过',
      '懂了但没做',
      '别催了在改了',
      '精神状态很好',
      '让我先缓一缓',
      '工资到位啥都行',
      '下周一再说吧',
      '好的这就摸鱼',
      '我选择装死',
    ],
  },
  {
    id: 'sarcastic',
    label: '阴阳怪气怼人套',
    shortLabel: '阴阳怼人',
    posterTitle: '优雅怼人边牧合集',
    slots: {
      curious: {
        text: '就这？',
        motion: 'peek',
        fontStyle: 'comic-pop',
        textColor: '#FFE259',
        moodFilter: 'comic-ink',
        accessories: [{ kind: 'question', x: 0.78, y: 0.2, scale: 1.1, rotation: 0.16 }],
      },
      happy: {
        text: '哇你真棒呢',
        motion: 'shake',
        fontStyle: 'label-bar',
        textColor: '#231F1C',
        moodFilter: 'peach',
        accessories: [{ kind: 'sparkle', x: 0.8, y: 0.24, scale: 1.0, rotation: 0.1 }],
      },
      sleep: {
        text: '我先睡了你继续',
        motion: 'sleep',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        moodFilter: 'dreamless',
        accessories: [{ kind: 'zzz', x: 0.76, y: 0.24, scale: 1.0, rotation: 0 }],
      },
      eat: {
        text: '笑死我先吃一口',
        motion: 'bounce',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        moodFilter: 'normal',
        accessories: [{ kind: 'sweat', x: 0.76, y: 0.25, scale: 0.95, rotation: 0 }],
      },
      idle: {
        text: '我看你怎么编',
        motion: 'vibrate',
        fontStyle: 'comic-pop',
        textColor: '#FF6B35',
        moodFilter: 'rage',
        accessories: [{ kind: 'anger', x: 0.76, y: 0.22, scale: 1.0, rotation: 0 }],
      },
      walk: {
        text: '告辞勿念',
        motion: 'spin',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        moodFilter: 'pixel',
        accessories: [{ kind: 'sparkle', x: 0.78, y: 0.22, scale: 0.95, rotation: 0 }],
      },
    },
    customTexts: [
      '嗯嗯你说的都对',
      '确实有点离谱',
      '我选择沉默',
      '这很难评',
      '急了急了',
      '下次一定',
    ],
    captionPool: [
      '就这？',
      '哇你真棒呢',
      '我先睡了你继续',
      '我看你怎么编',
      '告辞勿念',
      '嗯嗯你说的都对',
      '这很难评',
      '急了急了',
      '确实有点离谱',
      '我选择沉默',
      '你开心就好',
      '下次一定',
      '别沾边谢谢',
      '听君一席话',
      '笑不活了',
      '你再仔细想想',
    ],
  },
  {
    id: 'begging',
    label: '撒娇要饭套',
    shortLabel: '撒娇要饭',
    posterTitle: '小狗撒娇要饭日常',
    slots: {
      curious: {
        text: '有冻干吗？',
        motion: 'heartbeat',
        fontStyle: 'hand-soft',
        textColor: '#FFFFFF',
        moodFilter: 'peach',
        accessories: [{ kind: 'heart', x: 0.76, y: 0.22, scale: 1.0, rotation: 0.12 }],
      },
      happy: {
        text: '贴贴求摸头',
        motion: 'bounce',
        fontStyle: 'hand-soft',
        textColor: '#FF8FAB',
        moodFilter: 'peach',
        accessories: [{ kind: 'blush', x: 0.5, y: 0.44, scale: 1.05, rotation: 0 }],
      },
      sleep: {
        text: '饿得走不动了',
        motion: 'sleep',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        moodFilter: 'dreamless',
        accessories: [{ kind: 'sweat', x: 0.75, y: 0.26, scale: 0.95, rotation: 0 }],
      },
      eat: {
        text: '再加一勺嘛',
        motion: 'sparkle',
        fontStyle: 'comic-pop',
        textColor: '#FFE259',
        moodFilter: 'normal',
        accessories: [{ kind: 'drumstick', x: 0.22, y: 0.54, scale: 1.08, rotation: -0.2 }],
      },
      idle: {
        text: '我三天没吃饭了',
        motion: 'vibrate',
        fontStyle: 'label-bar',
        textColor: '#231F1C',
        moodFilter: 'comic-ink',
        accessories: [{ kind: 'question', x: 0.22, y: 0.22, scale: 0.95, rotation: -0.14 }],
      },
      walk: {
        text: '走！出门遛弯',
        motion: 'bounce',
        fontStyle: 'comic-pop',
        textColor: '#FFE259',
        moodFilter: 'normal',
        accessories: [{ kind: 'sparkle', x: 0.78, y: 0.24, scale: 1.0, rotation: 0 }],
      },
    },
    customTexts: ['分我一口嘛', '我是乖小狗', '求求你啦', '耳朵给你摸', '肚子空空', '带我出去玩'],
    captionPool: [
      '有冻干吗？',
      '贴贴求摸头',
      '饿得走不动了',
      '再加一勺嘛',
      '我三天没吃饭了',
      '走！出门遛弯',
      '分我一口嘛',
      '我是乖小狗',
      '求求你啦',
      '耳朵给你摸',
      '肚子空空如也',
      '今天加个罐头吧',
      '带我出去玩',
      '小嘴一抹全是香',
      '再看就把你吃掉',
      '本汪已经坐好了',
    ],
  },
  {
    id: 'daily',
    label: '铲屎官日常套',
    shortLabel: '铲屎日常',
    posterTitle: '铲屎官高能日常',
    slots: {
      curious: {
        text: '谁在拆家？',
        motion: 'peek',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        moodFilter: 'normal',
        accessories: [{ kind: 'question', x: 0.78, y: 0.22, scale: 1.05, rotation: 0.14 }],
      },
      happy: {
        text: '快夸我真乖',
        motion: 'heartbeat',
        fontStyle: 'comic-pop',
        textColor: '#FFE259',
        moodFilter: 'peach',
        accessories: [{ kind: 'heart', x: 0.22, y: 0.24, scale: 1.0, rotation: -0.1 }],
      },
      sleep: {
        text: '刚睡醒别吵',
        motion: 'sleep',
        fontStyle: 'hand-soft',
        textColor: '#FFFFFF',
        moodFilter: 'dreamless',
        accessories: [{ kind: 'zzz', x: 0.76, y: 0.24, scale: 1.05, rotation: 0 }],
      },
      eat: {
        text: '干饭第一名',
        motion: 'bounce',
        fontStyle: 'label-bar',
        textColor: '#231F1C',
        moodFilter: 'normal',
        accessories: [{ kind: 'drumstick', x: 0.78, y: 0.56, scale: 1.0, rotation: 0.22 }],
      },
      idle: {
        text: '不是我干的',
        motion: 'shake',
        fontStyle: 'bold-stroke',
        textColor: '#FFFFFF',
        moodFilter: 'comic-ink',
        accessories: [{ kind: 'sweat', x: 0.75, y: 0.24, scale: 1.0, rotation: 0 }],
      },
      walk: {
        text: '回家记得买肉',
        motion: 'spin',
        fontStyle: 'bold-stroke',
        textColor: '#5CE1E6',
        moodFilter: 'pixel',
        accessories: [{ kind: 'sparkle', x: 0.22, y: 0.24, scale: 0.95, rotation: 0 }],
      },
    },
    customTexts: ['今天也很可爱', '马上回家', '准备出发', '晚安啦', '开心到飞起', '暗中观察'],
    captionPool: [
      '谁在拆家？',
      '快夸我真乖',
      '刚睡醒别吵',
      '干饭第一名',
      '不是我干的',
      '回家记得买肉',
      '今天也很可爱',
      '马上到家',
      '暗中观察中',
      '开心到飞起',
      '晚安啦各位',
      '刚刚有点小失误',
      '又是想我的一天',
      '出门必须带我',
      '铲屎官速归',
      '我超好哄的',
    ],
  },
];

export const CHAT_SCENARIOS: ChatScenario[] = [
  {
    id: 'boss',
    title: '老板加班',
    contactName: '王总（工作）',
    contactRole: '项目群',
    openingText: '周末有空顺手把这个方案改一下？周一早会要用。',
    autoReplies: [
      '……你这狗子眼神有点不善啊',
      '行吧，下周再说，你别发狗了',
      '已撤回本次加班邀请',
      '这表情包哪里领的，发我一套',
    ],
  },
  {
    id: 'client',
    title: '甲方改稿',
    contactName: '甲方小张',
    contactRole: '对接群',
    openingText: '挺好的，就是能不能再大气一点、五彩斑斓一点？',
    autoReplies: [
      '哈哈哈哈别生气，先按第一版走吧',
      '收到收到，不改了行不',
      '感觉你家小狗已经在屏幕那头咬我了',
      '好家伙，斗图我认输',
    ],
  },
  {
    id: 'friend',
    title: '朋友约饭',
    contactName: '饭搭子阿乐',
    contactRole: '好友',
    openingText: '在吗？今晚火锅走不走，我请客！',
    autoReplies: [
      '秒回是吧！马上楼下见',
      '狗都比你诚实，已经出发了',
      '多带一根火腿肠给你家主子',
      '行，老地方排队去了',
    ],
  },
  {
    id: 'family',
    title: '家人查岗',
    contactName: '老妈',
    contactRole: '相亲相爱一家人',
    openingText: '晚上吃饭了吗？狗子今天喂了几顿了？',
    autoReplies: [
      '它刚刚还跟我说它一天没吃呢！',
      '别光顾着做表情包，早点休息',
      '发到家庭群，你爸最喜欢这张',
      '哎哟这小歪头太可爱了',
    ],
  },
];

export const DEMO_PET_SOURCES: PetSourceAsset[] = [
  {
    id: 'demo-src-curious',
    sourceKey: 'curious',
    name: '边牧·歪头',
    rawSrc: './demo-pet/curious-raw.jpg',
    cutoutSrc: './demo-pet/curious-cut.webp',
    isAiCutout: true,
    isDemoPreset: true,
  },
  {
    id: 'demo-src-happy',
    sourceKey: 'happy',
    name: '边牧·吐舌笑',
    rawSrc: './demo-pet/happy-raw.jpg',
    cutoutSrc: './demo-pet/happy-cut.webp',
    isAiCutout: true,
    isDemoPreset: true,
  },
  {
    id: 'demo-src-sleep',
    sourceKey: 'sleep',
    name: '边牧·呼呼睡',
    rawSrc: './demo-pet/sleep-raw.jpg',
    cutoutSrc: './demo-pet/sleep-cut.webp',
    isAiCutout: true,
    isDemoPreset: true,
  },
  {
    id: 'demo-src-eat',
    sourceKey: 'eat',
    name: '边牧·干饭',
    rawSrc: './demo-pet/eat-raw.jpg',
    cutoutSrc: './demo-pet/eat-cut.webp',
    isAiCutout: true,
    isDemoPreset: true,
  },
  {
    id: 'demo-src-idle',
    sourceKey: 'idle',
    name: '边牧·凝视',
    rawSrc: './demo-pet/idle-raw.jpg',
    cutoutSrc: './demo-pet/idle-cut.webp',
    isAiCutout: true,
    isDemoPreset: true,
  },
  {
    id: 'demo-src-walk',
    sourceKey: 'walk',
    name: '边牧·遛弯',
    rawSrc: './demo-pet/walk-raw.jpg',
    cutoutSrc: './demo-pet/walk-cut.png',
    isAiCutout: true,
    isDemoPreset: true,
  },
];

export function createDefaultDemoStickers(themeId: PackThemeId = 'worker'): StickerItem[] {
  const theme = PACK_THEMES.find((t) => t.id === themeId) || PACK_THEMES[0];
  return DEMO_PET_SOURCES.map((meta) => {
    const slotKey = meta.sourceKey === 'custom' ? 'curious' : meta.sourceKey;
    const slot = theme.slots[slotKey];
    return {
      id: `demo-${meta.sourceKey}`,
      name: meta.name,
      sourceKey: meta.sourceKey,
      rawSrc: meta.rawSrc,
      cutoutSrc: meta.cutoutSrc,
      isAiCutout: true,
      isDemoPreset: true,
      frameStyle: 'sticker',
      moodFilter: slot.moodFilter || 'normal',
      outlineWidth: 10,
      motion: slot.motion,
      text: slot.text,
      fontStyle: slot.fontStyle,
      textColor: slot.textColor,
      textPos: { x: 0.5, y: 0.85 },
      textScale: 1,
      petPos: { x: 0.5, y: 0.46 },
      petScale: 1,
      accessories: slot.accessories.map((acc, idx) => ({
        id: `demo-acc-${meta.sourceKey}-${idx}`,
        ...acc,
      })),
    };
  });
}

export function applyThemeToStickers(stickers: StickerItem[], themeId: PackThemeId): StickerItem[] {
  const theme = PACK_THEMES.find((t) => t.id === themeId) || PACK_THEMES[0];
  return stickers.map((item, idx) => {
    if (item.sourceKey !== 'custom') {
      const slot = theme.slots[item.sourceKey];
      return {
        ...item,
        text: theme.captionPool[idx % theme.captionPool.length] || slot.text,
        motion: slot.motion,
        fontStyle: slot.fontStyle,
        textColor: slot.textColor,
        moodFilter: item.moodFilter,
      };
    }
    return {
      ...item,
      text: theme.captionPool[idx % theme.captionPool.length] || item.text,
    };
  });
}

export const OUTLINE_COLOR_OPTIONS = [...TEXT_COLOR_OPTIONS];
export const BG_COLOR_OPTIONS = [
  'transparent',
  '#FFFFFF',
  '#FFF3C4',
  '#FFD8DC',
  '#C2E9FF',
  '#D2F6DB',
];
export const DOODLE_COLOR_OPTIONS = [
  '#E63946',
  '#FFE259',
  '#FFFFFF',
  '#231F1C',
  '#5CE1E6',
  '#FF8FAB',
];

export function applyStyleToAllStickers(stickers: StickerItem[], source: StickerItem) {
  const {
    frameStyle,
    moodFilter,
    outlineWidth,
    outlineColor,
    bgColor,
    fontStyle,
    textColor,
    strokeColor,
    motionSpeed,
    motionIntensity,
  } = source;
  return stickers.map((item) => ({
    ...item,
    frameStyle,
    moodFilter,
    outlineWidth,
    outlineColor,
    bgColor,
    fontStyle,
    textColor,
    strokeColor,
    motionSpeed,
    motionIntensity,
  }));
}

// 局域网 HTTP 预览时 randomUUID 可能不可用。
export function studioId() {
  return crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');
}

export function duplicateStickerItem(item: StickerItem) {
  const copy = structuredClone(item);
  copy.id = studioId();
  for (const child of [...copy.accessories, ...(copy.doodles ?? [])])
    child.id = studioId();
  return copy;
}

export const EXCUSE_CAPTIONS = [
  '家是我拆的，怎么了',
  '你有证据吗',
  '监控是可以造假的',
  '我才三岁，我懂什么',
  '建议先反思一下你自己',
  '沙发先动的手',
  '不是我，是猫干的',
  '你也没说不能吃啊',
  '我只是替你试试毒',
  '我以为那是我的',
  '我连爪印都没留下',
  '我睡着了，没听见',
];

export function pickNextExcuseCaption(current: string) {
  return EXCUSE_CAPTIONS[(EXCUSE_CAPTIONS.indexOf(current) + 1) % EXCUSE_CAPTIONS.length];
}

type Scene = Pick<StickerItem, 'frameStyle' | 'moodFilter' | 'motion' | 'text' | 'topText'> & {
  label: string;
  accessories: AccessoryKind[];
};

export const SCENE_PRESETS: Scene[] = [
  {
    label: '全网通缉',
    frameStyle: 'wanted',
    moodFilter: 'normal',
    motion: 'vibrate',
    topText: '通缉令·赏金一根火腿肠',
    text: '涉嫌偷吃三顿早饭',
    accessories: ['sunglasses'],
  },
  {
    label: '突发恶闻',
    frameStyle: 'breaking',
    moodFilter: 'normal',
    motion: 'zoom-shock',
    topText: '凌晨三点现场直击',
    text: '该犯再次全屋跑酷',
    accessories: [],
  },
  {
    label: '逆子登基',
    frameStyle: 'sticker',
    moodFilter: 'golden',
    motion: 'sparkle',
    topText: '即日起',
    text: '朕要顿顿吃罐头',
    accessories: ['crown', 'halo'],
  },
  {
    label: '已老实',
    frameStyle: 'sticker',
    moodFilter: 'dreamless',
    motion: 'sleep',
    topText: '',
    text: '已老实，求放过',
    accessories: ['tear', 'prop-sign'],
  },
];

export function applyScenePreset(item: StickerItem, scene: Scene): StickerItem {
  const { frameStyle, moodFilter, motion, topText, text } = scene;
  return {
    ...item,
    frameStyle,
    moodFilter,
    motion,
    topText,
    text,
    verticalText: false,
    textRotation: 0,
    textScale: 1,
    textPos: { x: 0.5, y: 0.86 },
    petRotation: 0,
    petPos: { x: 0.5, y: 0.46 },
    petScale: 1,
    accessories: scene.accessories.map(createAccessory),
  };
}
export function createAccessory(kind: AccessoryKind) {
  const defaults: Record<AccessoryKind, { x: number; y: number; scale: number; rotation: number }> =
    {
      sunglasses: { x: 0.5, y: 0.36, scale: 1.05, rotation: 0 },
      question: { x: 0.78, y: 0.22, scale: 1.0, rotation: 0.14 },
      sweat: { x: 0.74, y: 0.26, scale: 0.95, rotation: 0 },
      drumstick: { x: 0.24, y: 0.58, scale: 1.0, rotation: -0.3 },
      blush: { x: 0.5, y: 0.44, scale: 1.05, rotation: 0 },
      zzz: { x: 0.76, y: 0.24, scale: 1.0, rotation: 0 },
      heart: { x: 0.76, y: 0.24, scale: 0.95, rotation: 0.1 },
      anger: { x: 0.72, y: 0.22, scale: 0.95, rotation: 0 },
      sparkle: { x: 0.22, y: 0.24, scale: 1.0, rotation: 0 },

      crown: { x: 0.5, y: 0.21, scale: 1, rotation: -0.08 },
      halo: { x: 0.72, y: 0.16, scale: 0.8, rotation: 0.26 },
      tear: { x: 0.5, y: 0.47, scale: 1, rotation: 0 },
      fire: { x: 0.22, y: 0.24, scale: 1, rotation: 0 },
      money: { x: 0.78, y: 0.4, scale: 1, rotation: 0.15 },
      thumb: { x: 0.8, y: 0.6, scale: 1, rotation: 0.1 },
      'prop-sign': { x: 0.73, y: 0.65, scale: 1.2, rotation: 0.12 },
      dots: { x: 0.74, y: 0.2, scale: 1, rotation: 0 },
      'party-hat': { x: 0.45, y: 0.18, scale: 1, rotation: -0.18 },
    };
  return { id: studioId(), kind, ...defaults[kind] };
}
