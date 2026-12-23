import type {
  AccessoryKind,
  MoodFilter,
  MotionTransform,
  MotionType,
  StickerAccessory,
  StickerItem,
} from '../types/sticker';

export interface RenderStickerOptions {
  forGif?: boolean;
}

/**
 * 纯函数：计算 13 种循环动效在 phase ∈ [0, 1] 上的几何变换。
 * spin 完成完整 2π 旋转，其余动效保证 phase=0 与 phase=1 完全首尾衔接。
 */
export function computeMotionTransform(
  motion: MotionType,
  phase: number,
  intensity = 1
): MotionTransform {
  const m = baseMotion(motion, phase);
  return {
    ...m,
    tx: m.tx * intensity,
    ty: m.ty * intensity,
    scaleX: 1 + (m.scaleX - 1) * intensity,
    scaleY: 1 + (m.scaleY - 1) * intensity,
    rotation: motion === 'spin' ? m.rotation : m.rotation * intensity,
  };
}

export function loopDuration(s: StickerItem) {
  return (s.motion === 'sleep' ? 2200 : 1120) / Math.max(0.5, Math.min(2, s.motionSpeed ?? 1));
}

export function stickerSource(s: StickerItem) {
  return ['sticker', 'wanted', 'comic'].includes(s.frameStyle) ? s.cutoutSrc : s.rawSrc;
}

function baseMotion(motion: MotionType, phase: number): MotionTransform {
  const p = Number.isFinite(phase) ? ((phase % 1) + 1) % 1 : 0;
  // 若传入精确 1.0 则保留 1.0 以供单测检验首尾闭合
  const t = phase === 1 ? 1 : p;
  const tau = Math.PI * 2;
  const s = Math.sin(t * tau);
  const c = Math.cos(t * tau);

  switch (motion) {
    case 'shake':
      return {
        tx: s * 0.03,
        ty: Math.abs(s) * -0.015,
        scaleX: 1,
        scaleY: 1,
        rotation: s * 0.19,
        sparklePhase: t,
        zzzPhase: t,
      };
    case 'bounce': {
      const bounce = Math.abs(Math.sin(t * Math.PI));
      const squash = 1 - Math.abs(s) * 0.08;
      return {
        tx: 0,
        ty: -bounce * 0.095,
        scaleX: 2 - squash,
        scaleY: squash,
        rotation: 0,
        sparklePhase: t,
        zzzPhase: t,
      };
    }
    case 'vibrate': {
      const env = Math.sin(t * tau);
      const jitterX = Math.sin(t * tau * 6) * 0.028 * (0.45 + 0.55 * Math.abs(env));
      const jitterY = Math.cos(t * tau * 5) * 0.018;
      return {
        tx: jitterX,
        ty: jitterY,
        scaleX: 1.02,
        scaleY: 0.98,
        rotation: Math.sin(t * tau * 4) * 0.045,
        sparklePhase: t,
        zzzPhase: t,
      };
    }
    case 'peek': {
      const slide = (1 - c) * 0.5; // 0 -> 1 -> 0
      return {
        tx: 0,
        ty: (1 - slide) * 0.12 - 0.02,
        scaleX: 0.96 + slide * 0.06,
        scaleY: 0.96 + slide * 0.06,
        rotation: Math.sin(t * tau) * 0.05,
        sparklePhase: t,
        zzzPhase: t,
      };
    }
    case 'sleep':
      return {
        tx: 0,
        ty: s * 0.014,
        scaleX: 1 + s * 0.032,
        scaleY: 1 - s * 0.028,
        rotation: s * 0.035,
        sparklePhase: t,
        zzzPhase: t,
      };
    case 'spin':
      return {
        tx: 0,
        ty: -Math.abs(Math.sin(t * Math.PI)) * 0.05,
        scaleX: 0.92 + Math.abs(Math.cos(t * Math.PI)) * 0.08,
        scaleY: 0.92 + Math.abs(Math.cos(t * Math.PI)) * 0.08,
        rotation: t * tau,
        sparklePhase: t,
        zzzPhase: t,
      };
    case 'sparkle':
      return {
        tx: 0,
        ty: Math.sin(t * tau * 2) * -0.022,
        scaleX: 1 + Math.abs(Math.sin(t * tau)) * 0.04,
        scaleY: 1 + Math.abs(Math.sin(t * tau)) * 0.04,
        rotation: Math.sin(t * tau) * 0.05,
        sparklePhase: t,
        zzzPhase: t,
      };
    case 'heartbeat': {
      const beat =
        Math.max(0, Math.sin(t * tau)) ** 2 * 0.11 +
        Math.max(0, Math.sin((t + 0.18) * tau)) ** 4 * 0.07;
      return {
        tx: 0,
        ty: -beat * 0.15,
        scaleX: 1 + beat,
        scaleY: 1 + beat,
        rotation: 0,
        sparklePhase: t,
        zzzPhase: t,
      };
    }
    case 'nod': {
      const dip = (1 - Math.cos(t * tau * 3)) * 0.5;
      return {
        tx: 0,
        ty: 0.055 * dip,
        scaleX: 1 + 0.035 * dip,
        scaleY: 1 - 0.14 * dip,
        rotation: 0.055 * dip,
        sparklePhase: t,
        zzzPhase: t,
      };
    }
    case 'zoom-shock': {
      const zoom = ((1 - c) / 2) ** 3;
      return {
        tx: 0,
        ty: 0.04 * zoom,
        scaleX: 1 + 0.48 * zoom,
        scaleY: 1 + 0.48 * zoom,
        rotation: -0.06 * zoom,
        sparklePhase: t,
        zzzPhase: t,
      };
    }
    case 'float':
      return {
        tx: 0.035 * s,
        ty: 0.085 * c,
        scaleX: 1,
        scaleY: 1,
        rotation: s * 0.08,
        sparklePhase: t,
        zzzPhase: t,
      };
    case 'party':
      return {
        tx: s * 0.05,
        ty: -0.07 * Math.abs(s),
        scaleX: 1 + 0.06 * s,
        scaleY: 1 - 0.06 * s,
        rotation: 0.16 * s,
        sparklePhase: t,
        zzzPhase: t,
      };
    case 'none':
    default:
      return {
        tx: 0,
        ty: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        sparklePhase: t,
        zzzPhase: t,
      };
  }
}

const spriteCache = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();

/**
 * 对主体图施加纯 Canvas 2D 像素级情绪滤镜（兼容 Safari/Firefox 且完整保留透明通道）。
 */
function applyMoodFilterToImage(
  img: HTMLImageElement | HTMLCanvasElement,
  targetW: number,
  targetH: number,
  filter: MoodFilter
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetW));
  canvas.height = Math.max(1, Math.round(targetH));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (filter === 'pixel') {
    const px = Math.max(22, Math.round(Math.min(canvas.width, canvas.height) / 7));
    const py = Math.max(22, Math.round((canvas.height / Math.max(1, canvas.width)) * px));
    const small = document.createElement('canvas');
    small.width = px;
    small.height = py;
    const sctx = small.getContext('2d');
    if (sctx) {
      sctx.drawImage(img, 0, 0, px, py);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, px, py, 0, 0, canvas.width, canvas.height);
      return canvas;
    }
  }

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  if (filter === 'normal') return canvas;

  try {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imageData.data;
    const original = filter === 'crt' || filter === 'sketch' ? d.slice() : d;
    const lum = (i: number) => original[i] * 0.3 + original[i + 1] * 0.59 + original[i + 2] * 0.11;
    const w = canvas.width;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) continue;
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      if (filter === 'crt') {
        const x = (i / 4) % w;
        const scan = Math.floor(i / 4 / w) % 3 === 0 ? 0.68 : 1;
        r = original[x >= 2 ? i - 8 : i] * scan;
        g *= scan;
        b = original[x + 2 < w ? i + 10 : i + 2] * scan;
      } else if (filter === 'sketch') {
        const l = lum(i);
        const dx = (i / 4) % w === 0 ? 0 : l - lum(i - 4);
        const dy = i < 4 * w ? 0 : l - lum(i - 4 * w);
        r = g = b = 215 + l * 0.16 - Math.hypot(dx, dy) * 3.6;
      } else if (filter === 'golden') {
        r = r * 1.15 + 35;
        g = g * 1.04 + 15;
        b *= 0.72;
      } else if (filter === 'dreamless') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const boosted = (lum - 128) * 1.18 + 118;
        r = boosted * 0.94;
        g = boosted * 0.97;
        b = boosted * 1.05;
      } else if (filter === 'rage') {
        r = r * 1.38 + 38;
        g = g * 0.8 + 4;
        b = b * 0.68;
      } else if (filter === 'comic-ink') {
        r = (r - 128) * 1.48 + 128;
        g = (g - 128) * 1.48 + 128;
        b = (b - 128) * 1.48 + 128;
      } else if (filter === 'peach') {
        r = r * 1.08 + 26;
        g = g * 0.98 + 14;
        b = b * 1.02 + 20;
      }

      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = Math.max(0, Math.min(255, b));
    }
    ctx.putImageData(imageData, 0, 0);
  } catch {
    // 跨域图片无法读像素时保持原图不崩溃
  }
  return canvas;
}

/**
 * 在离屏 Canvas 上通过 16 方向径向白色剪影叠加生成平滑粗白边贴纸图（支持情绪滤镜缓存）。
 */
function buildOutlinedSprite(
  img: HTMLImageElement,
  size: number,
  outlineWidth: number,
  moodFilter: MoodFilter,
  outlineColor = '#FFFFFF'
): HTMLCanvasElement {
  let byKey = spriteCache.get(img);
  if (!byKey) {
    byKey = new Map();
    spriteCache.set(img, byKey);
  }
  const cacheKey = `${size}:${outlineWidth}:${moodFilter}:${outlineColor}`;
  const cached = byKey.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const iw = img.naturalWidth || size;
  const ih = img.naturalHeight || size;
  const pad = Math.max(12, outlineWidth * 1.65 + size * 0.06);
  const maxInner = size - pad * 2;
  const scale = Math.min(maxInner / iw, maxInner / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (size - dw) / 2;
  const dy = (size - dh) / 2;

  const filtered = applyMoodFilterToImage(img, dw, dh, moodFilter);

  if (outlineWidth > 0) {
    const mask = document.createElement('canvas');
    mask.width = size;
    mask.height = size;
    const mctx = mask.getContext('2d');
    if (mctx) {
      mctx.drawImage(filtered, dx, dy, dw, dh);
      mctx.globalCompositeOperation = 'source-in';
      mctx.fillStyle = outlineColor;
      mctx.fillRect(0, 0, size, size);

      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        ctx.drawImage(mask, Math.cos(ang) * outlineWidth, Math.sin(ang) * outlineWidth);
      }
      if (outlineWidth >= 6) {
        const innerR = outlineWidth * 0.55;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          ctx.drawImage(mask, Math.cos(ang) * innerR, Math.sin(ang) * innerR);
        }
      }
    }
  }

  ctx.drawImage(filtered, dx, dy, dw, dh);

  if (byKey.size > 24) byKey.clear();
  byKey.set(cacheKey, canvas);
  return canvas;
}

function drawCoverFiltered(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  moodFilter: MoodFilter
) {
  const iw = img.naturalWidth || w;
  const ih = img.naturalHeight || h;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;

  if (moodFilter === 'normal') {
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    return;
  }

  // 只在尺寸或滤镜变化时重新读像素，避免每帧分配离屏画布。
  const key = `cover:${w}:${h}:${moodFilter}`;
  const cache = spriteCache.get(img) ?? new Map<string, HTMLCanvasElement>();
  const cached = cache.get(key);
  if (cached) {
    ctx.drawImage(cached, x, y, w, h);
    return;
  }
  const crop = document.createElement('canvas');
  crop.width = Math.max(1, Math.round(w));
  crop.height = Math.max(1, Math.round(h));
  const cctx = crop.getContext('2d');
  if (!cctx) {
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    return;
  }
  cctx.drawImage(img, sx, sy, sw, sh, 0, 0, crop.width, crop.height);
  const filtered = applyMoodFilterToImage(crop, w, h, moodFilter);
  if (cache.size >= 24) cache.clear();
  cache.set(key, filtered);
  spriteCache.set(img, cache);
  ctx.drawImage(filtered, x, y, w, h);
}

/**
 * 绘制单帧表情包到给定 ctx（同时用于预览 Canvas、GIF 逐帧编码、PNG 导出与九宫格海报）。
 */
export function renderStickerFrame(
  ctx: CanvasRenderingContext2D,
  sticker: StickerItem,
  img: HTMLImageElement | null,
  size: number,
  phase: number,
  options: RenderStickerOptions = {}
) {
  const { forGif = false } = options;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  if (sticker.bgColor && sticker.bgColor !== 'transparent') {
    ctx.fillStyle = sticker.bgColor;
    ctx.fillRect(0, 0, size, size);
  }
  if (
    sticker.frameStyle === 'wanted' ||
    sticker.frameStyle === 'stamp' ||
    sticker.frameStyle === 'breaking'
  )
    drawPaper(ctx, size, sticker.frameStyle);
  if (sticker.moodFilter === 'golden' || sticker.motion === 'party')
    drawLights(ctx, size, phase, sticker.motion === 'party', forGif);

  const mood: MoodFilter = sticker.moodFilter || 'normal';
  const xf = computeMotionTransform(sticker.motion, phase, sticker.motionIntensity);
  const baseOutline = Math.round((sticker.outlineWidth / 320) * size);
  const cx = sticker.petPos.x * size + xf.tx * size;
  const cy = sticker.petPos.y * size + xf.ty * size;

  ctx.save();
  if (
    sticker.frameStyle === 'stamp' ||
    sticker.frameStyle === 'breaking' ||
    sticker.frameStyle === 'wanted'
  ) {
    ctx.beginPath();
    ctx.rect(size * 0.075, size * 0.09, size * 0.85, size * 0.82);
    ctx.clip();
  }
  ctx.translate(cx, cy);
  ctx.rotate(xf.rotation + (sticker.petRotation ?? 0));
  ctx.scale((sticker.flipX ? -1 : 1) * xf.scaleX * sticker.petScale, xf.scaleY * sticker.petScale);

  if (sticker.frameStyle === 'stamp' || sticker.frameStyle === 'breaking') {
    const w = size * (sticker.frameStyle === 'stamp' ? 0.73 : 0.86);
    if (img) drawCoverFiltered(ctx, img, -w / 2, -size * 0.31, w, size * 0.62, mood);
  } else if (sticker.frameStyle === 'round') {
    const r = size * 0.36;
    if (!forGif) {
      ctx.save();
      ctx.shadowColor = 'rgba(40, 28, 16, 0.22)';
      ctx.shadowBlur = size * 0.045;
      ctx.shadowOffsetY = size * 0.015;
      ctx.beginPath();
      ctx.arc(0, 0, r + size * 0.025, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r + size * 0.025, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
      drawCoverFiltered(ctx, img, -r, -r, r * 2, r * 2, mood);
    } else {
      ctx.fillStyle = '#EFE6D8';
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(2, size * 0.012);
    ctx.strokeStyle = mood === 'rage' ? '#E63946' : mood === 'dreamless' ? '#64748B' : '#E86A33';
    ctx.stroke();
  } else if (sticker.frameStyle === 'polaroid') {
    const pw = size * 0.72;
    const ph = size * 0.82;
    const left = -pw / 2;
    const top = -ph / 2;
    ctx.save();
    if (!forGif) {
      ctx.shadowColor = 'rgba(35, 25, 16, 0.24)';
      ctx.shadowBlur = size * 0.05;
      ctx.shadowOffsetY = size * 0.02;
    }
    ctx.fillStyle = '#FFFDF9';
    roundRect(ctx, left, top, pw, ph, size * 0.03);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(35, 31, 28, 0.14)';
    ctx.lineWidth = Math.max(1.5, size * 0.008);
    roundRect(ctx, left, top, pw, ph, size * 0.03);
    ctx.stroke();

    const inset = size * 0.045;
    const imgH = ph * 0.72;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left + inset, top + inset, pw - inset * 2, imgH);
    ctx.clip();
    if (img) {
      drawCoverFiltered(ctx, img, left + inset, top + inset, pw - inset * 2, imgH, mood);
    } else {
      ctx.fillStyle = '#EFE6D8';
      ctx.fillRect(left + inset, top + inset, pw - inset * 2, imgH);
    }
    ctx.restore();
  } else if (sticker.frameStyle === 'comic') {
    const bw = size * 0.76;
    const bh = size * 0.74;
    const left = -bw / 2;
    const top = -bh / 2;

    ctx.save();
    roundRect(ctx, left, top, bw, bh, size * 0.04);
    ctx.fillStyle = mood === 'rage' ? '#FF5A5F' : mood === 'dreamless' ? '#94A3B8' : '#FFE259';
    ctx.fill();
    ctx.clip();

    // 放射漫画速度线
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    const rays = 14;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2 + (phase * Math.PI * 2) / rays;
      const a1 = a0 + (Math.PI / rays) * 0.7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * bw, Math.sin(a0) * bw);
      ctx.lineTo(Math.cos(a1) * bw, Math.sin(a1) * bw);
      ctx.closePath();
      ctx.fill();
    }

    if (img) {
      const imgSize = bw * 0.86;
      const iw = img.naturalWidth || imgSize;
      const ih = img.naturalHeight || imgSize;
      const sc = Math.min(imgSize / iw, imgSize / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      drawCoverFiltered(ctx, img, -dw / 2, -dh / 2 + size * 0.02, dw, dh, mood);
    }
    ctx.restore();

    ctx.lineWidth = Math.max(4, size * 0.022);
    ctx.strokeStyle = '#231F1C';
    roundRect(ctx, left, top, bw, bh, size * 0.04);
    ctx.stroke();
  } else {
    // 默认贴纸抠图粗白边
    if (img) {
      const spriteSize = Math.round(size * 0.86);
      const sprite = buildOutlinedSprite(
        img,
        spriteSize,
        Math.max(0, baseOutline),
        mood,
        sticker.outlineColor
      );
      ctx.save();
      if (!forGif) {
        ctx.shadowColor = 'rgba(42, 30, 18, 0.22)';
        ctx.shadowBlur = size * 0.036;
        ctx.shadowOffsetY = size * 0.015;
      }
      ctx.drawImage(sprite, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
      ctx.restore();
    } else {
      ctx.fillStyle = '#EFE6D8';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // 情绪滤镜动态氛围叠层
  if (mood === 'dreamless') {
    drawSadRain(ctx, size, phase);
  } else if (mood === 'rage') {
    drawRageLines(ctx, size, phase);
  }

  // 叠加 18 种矢量配件（墨镜/红晕紧跟毛孩子一起旋转缩放，其余氛围配件独立微浮）
  for (const acc of sticker.accessories) {
    if (acc.kind === 'sunglasses' || acc.kind === 'blush') {
      drawAttachedAccessory(ctx, acc, sticker, size, xf);
    } else {
      drawAccessory(ctx, acc, size, xf);
    }
  }

  // sparkle 动效额外闪光粒子
  if (sticker.motion === 'sparkle') {
    drawSparkleBurst(ctx, size, xf.sparklePhase);
  }

  // sleep 动效额外漂浮 Zzz
  if (sticker.motion === 'sleep' && !sticker.accessories.some((a) => a.kind === 'zzz')) {
    drawFloatingZzz(ctx, size * 0.78, size * 0.28, size * 0.09, xf.zzzPhase);
  }

  drawSeal(ctx, size, sticker.frameStyle);
  if (sticker.topText?.trim()) {
    drawStickerText(
      ctx,
      {
        ...sticker,
        text: sticker.topText,
        textPos: { x: 0.5, y: 0.085 },
        fontStyle: 'bold-stroke',
        verticalText: false,
        textScale: 0.58,
        textRotation: 0,
      },
      size,
      forGif
    );
  }
  // 底部/任意位置文案渲染
  if (sticker.text.trim()) {
    drawStickerText(ctx, sticker, size, forGif);
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const { points, color, width } of sticker.doodles ?? []) {
    if (!points.length) continue;
    ctx.strokeStyle = color;
    ctx.lineWidth = (width * size) / 300;
    ctx.beginPath();
    ctx.moveTo(points[0].x * size, points[0].y * size);
    for (const point of points) ctx.lineTo(point.x * size, point.y * size);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAttachedAccessory(
  ctx: CanvasRenderingContext2D,
  acc: StickerAccessory,
  sticker: StickerItem,
  size: number,
  xf: MotionTransform
) {
  const cx = sticker.petPos.x * size + xf.tx * size;
  const cy = sticker.petPos.y * size + xf.ty * size;
  const relX = (acc.x - sticker.petPos.x) * size;
  const relY = (acc.y - sticker.petPos.y) * size;
  const u = size * 0.088 * acc.scale;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(xf.rotation + (sticker.petRotation ?? 0));
  ctx.scale(xf.scaleX * sticker.petScale, xf.scaleY * sticker.petScale);
  ctx.translate(relX, relY);
  ctx.rotate(acc.rotation);
  if (acc.flipX) ctx.scale(-1, 1);
  drawAccessoryGlyph(ctx, acc.kind, u, xf);
  ctx.restore();
}

function drawAccessory(
  ctx: CanvasRenderingContext2D,
  acc: StickerAccessory,
  size: number,
  xf: MotionTransform
) {
  const x = acc.x * size + xf.tx * size * 0.6;
  const y = acc.y * size + xf.ty * size * 0.6;
  const u = size * 0.09 * acc.scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(acc.rotation);
  if (acc.flipX) ctx.scale(-1, 1);
  drawAccessoryGlyph(ctx, acc.kind, u, xf);
  ctx.restore();
}

function drawAccessoryGlyph(
  ctx: CanvasRenderingContext2D,
  kind: AccessoryKind,
  u: number,
  xf: MotionTransform
) {
  switch (kind) {
    case 'crown':
    case 'tear':
    case 'fire':
    case 'halo':
    case 'money':
    case 'thumb':
    case 'prop-sign':
    case 'dots':
    case 'party-hat': {
      ctx.scale(u / 30, u / 30);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#462C22';
      const shape = (path: string, color: string) => {
        const p = new Path2D(path);
        ctx.fillStyle = color;
        ctx.fill(p);
        ctx.stroke(p);
      };
      const circle = (x: number, y: number, r: number, color: string) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.stroke();
      };
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const gold = '#FFD444';
      if (kind === 'crown') {
        shape('M-23 15L-30 -15L-12 -4L0 -25L12 -4L30 -15L23 15Z', gold);
        shape('M-23 10H23V17H-23Z', '#FF933A');
        circle(0, 0, 5, '#FF4F68');
      } else if (kind === 'tear') {
        ctx.strokeStyle = '#FFFFFF';
        for (const x of [-24, 24]) {
          ctx.save();
          ctx.translate(x, 0);
          shape('M-7 -22Q0 -26 7 -22L10 23Q0 32 -10 23Z', '#48BFFF');
          ctx.fillStyle = 'white';
          ctx.fillRect(-4, -16, 3, 34);
          ctx.restore();
        }
      } else if (kind === 'fire') {
        shape(
          'M0 28Q-31 22 -17 -14L-10 -3Q2 -17 -3 -31Q12 -26 12 -4L19 -13Q30 19 0 28Z',
          '#FF542B'
        );
        shape('M0 26Q-14 21 1 0Q17 24 0 26Z', gold);
      } else if (kind === 'halo') {
        for (const [color, width] of [
          ['#B97809', 10],
          ['#FFF35C', 6],
        ] as const) {
          ctx.beginPath();
          ctx.ellipse(0, 0, 32, 10, 0, 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.stroke();
        }
      } else if (kind === 'money') {
        circle(0, 0, 26, '#F79520');
        circle(0, 0, 21, gold);
        ctx.fillStyle = '#995000';
        ctx.font = '900 30px sans-serif';
        ctx.fillText('¥', 0, 1);
      } else if (kind === 'thumb') {
        shape('M-15 19V-7Q-3 -13 0 -28Q12 -30 8 -8H20Q27 -8 24 3L19 18Q17 23 9 23Z', gold);
        shape('M-26 -9H-14V22H-26Z', '#579AFF');
      } else if (kind === 'prop-sign') {
        shape('M-4 0H4V31H-4Z', '#D5914D');
        shape('M-36 -20H36V15H-36Z', '#FFF4BC');
        ctx.fillStyle = '#462C22';
        ctx.font = '900 19px sans-serif';
        ctx.fillText('已老实', 0, -2);
      } else if (kind === 'dots') {
        ctx.strokeStyle = 'white';
        for (const x of [-18, 0, 18]) circle(x, 0, 6, '#231F1C');
      } else {
        shape('M0 -27L-22 23H22Z', '#FF719E');
        shape('M-15 7L9 -6L14 5L-21 21Z', gold);
        circle(0, -27, 7, '#5CE1E6');
      }
      break;
    }

    case 'sunglasses': {
      const w = u * 1.65;
      const h = u * 0.6;
      ctx.fillStyle = '#1C1B1A';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.5, u * 0.08);
      // 左镜片
      roundRect(ctx, -w * 0.98, -h * 0.5, w * 0.86, h, h * 0.28);
      ctx.fill();
      ctx.stroke();
      // 右镜片
      roundRect(ctx, w * 0.12, -h * 0.5, w * 0.86, h, h * 0.28);
      ctx.fill();
      ctx.stroke();
      // 中梁
      ctx.fillRect(-w * 0.16, -h * 0.26, w * 0.32, h * 0.18);
      // 镜面反光
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-w * 0.8, -h * 0.3, w * 0.22, h * 0.12);
      ctx.fillRect(w * 0.3, -h * 0.3, w * 0.22, h * 0.12);
      break;
    }
    case 'question': {
      ctx.font = `900 ${Math.round(u * 2.1)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, u * 0.32);
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText('?', 0, 0);
      ctx.fillStyle = '#E84A2F';
      ctx.fillText('?', 0, 0);
      break;
    }
    case 'sweat': {
      ctx.fillStyle = '#4FC3F7';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2, u * 0.14);
      ctx.beginPath();
      ctx.moveTo(0, -u * 1.0);
      ctx.bezierCurveTo(u * 0.72, -u * 0.1, u * 0.72, u * 0.85, 0, u * 0.85);
      ctx.bezierCurveTo(-u * 0.72, u * 0.85, -u * 0.72, -u * 0.1, 0, -u * 1.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.ellipse(-u * 0.18, u * 0.22, u * 0.12, u * 0.25, -0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'drumstick': {
      // 骨头
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = '#231F1C';
      ctx.lineWidth = Math.max(2, u * 0.12);
      roundRect(ctx, u * 0.1, -u * 0.18, u * 0.95, u * 0.36, u * 0.12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(u * 1.05, -u * 0.18, u * 0.2, 0, Math.PI * 2);
      ctx.arc(u * 1.05, u * 0.18, u * 0.2, 0, Math.PI * 2);
      ctx.fill();
      // 鸡腿肉
      ctx.fillStyle = '#D9722E';
      ctx.beginPath();
      ctx.ellipse(-u * 0.35, 0, u * 0.82, u * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,160,0.45)';
      ctx.beginPath();
      ctx.ellipse(-u * 0.5, -u * 0.2, u * 0.35, u * 0.14, -0.25, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'blush': {
      ctx.fillStyle = 'rgba(255, 118, 148, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-u * 1.05, 0, u * 0.52, u * 0.28, 0, 0, Math.PI * 2);
      ctx.ellipse(u * 1.05, 0, u * 0.52, u * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'zzz': {
      drawFloatingZzz(ctx, 0, 0, u, xf.zzzPhase);
      break;
    }
    case 'heart': {
      ctx.fillStyle = '#FF4D6D';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2, u * 0.14);
      ctx.beginPath();
      ctx.moveTo(0, u * 0.72);
      ctx.bezierCurveTo(-u * 1.1, u * 0.05, -u * 0.95, -u * 0.9, 0, -u * 0.28);
      ctx.bezierCurveTo(u * 0.95, -u * 0.9, u * 1.1, u * 0.05, 0, u * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'anger': {
      ctx.strokeStyle = '#E63946';
      ctx.lineWidth = Math.max(3, u * 0.2);
      ctx.lineCap = 'round';
      const r = u * 0.65;
      const gap = u * 0.18;
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(sx * r, sy * gap);
        ctx.quadraticCurveTo(sx * gap, sy * gap, sx * gap, sy * r);
        ctx.stroke();
      }
      break;
    }
    case 'sparkle': {
      drawStar(ctx, 0, 0, u * 0.95, '#FFD93D', '#FFFFFF');
      drawStar(ctx, u * 0.75, -u * 0.6, u * 0.48, '#FFF5B8', '#E86A33');
      break;
    }
  }
}

function drawFloatingZzz(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  u: number,
  phase: number
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const offset = Math.sin(phase * Math.PI * 2) * u * 0.18;
  const items = [
    { label: 'z', dx: -u * 0.45, dy: u * 0.35 + offset * 0.4, f: u * 0.9 },
    { label: 'Z', dx: u * 0.08, dy: -u * 0.15 - offset * 0.5, f: u * 1.15 },
    { label: 'Z', dx: u * 0.68, dy: -u * 0.7 + offset * 0.7, f: u * 1.38 },
  ];
  for (const it of items) {
    ctx.font = `900 ${Math.round(it.f)}px "PingFang SC", sans-serif`;
    ctx.lineWidth = Math.max(2.5, it.f * 0.2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(it.label, x + it.dx, y + it.dy);
    ctx.fillStyle = '#4B6EF5';
    ctx.fillText(it.label, x + it.dx, y + it.dy);
  }
  ctx.restore();
}

function drawSadRain(ctx: CanvasRenderingContext2D, size: number, phase: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
  ctx.lineWidth = Math.max(2, size * 0.008);
  ctx.lineCap = 'round';
  const drops = [0.14, 0.28, 0.72, 0.86, 0.42, 0.6];
  drops.forEach((bx, idx) => {
    const startY = ((phase + idx * 0.27) % 1) * 0.72 + 0.04;
    const x = bx * size;
    const y = startY * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - size * 0.025, y + size * 0.09);
    ctx.stroke();
  });
  ctx.restore();
}

function drawRageLines(ctx: CanvasRenderingContext2D, size: number, phase: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 57, 70, 0.78)';
  ctx.lineWidth = Math.max(2.5, size * 0.012);
  ctx.lineCap = 'round';
  const jitter = Math.sin(phase * Math.PI * 8) * size * 0.012;
  const cx = size * 0.5;
  const cy = size * 0.44;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.25;
    const r0 = size * 0.34 + jitter;
    const r1 = size * 0.46 + jitter;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSparkleBurst(ctx: CanvasRenderingContext2D, size: number, phase: number) {
  const pulse = 0.65 + 0.45 * Math.sin(phase * Math.PI * 2);
  const pulse2 = 0.65 + 0.45 * Math.cos(phase * Math.PI * 2);
  drawStar(ctx, size * 0.18, size * 0.26, size * 0.055 * pulse, '#FFE259', '#FFFFFF');
  drawStar(ctx, size * 0.84, size * 0.32, size * 0.05 * pulse2, '#FFF3A8', '#E86A33');
  drawStar(ctx, size * 0.8, size * 0.64, size * 0.04 * pulse, '#FFE259', '#FFFFFF');
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.34;
    const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, r * 0.12);
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function captionLayout(ctx: CanvasRenderingContext2D, s: StickerItem, size: number) {
  const text = s.text.trim(),
    chars = Array.from(text);
  const family =
    s.fontStyle === 'hand-soft'
      ? '"Yuanti SC", "PingFang SC",sans-serif'
      : '"PingFang SC",sans-serif';
  const max = size * 0.81;
  let font = size * 0.118 * s.textScale;
  ctx.font = '900 ' + font + 'px ' + family;
  const length = s.verticalText ? font * chars.length : ctx.measureText(text).width;
  font *= Math.min(1, max / Math.max(length, 1));
  ctx.font = '900 ' + font + 'px ' + family;
  const w = s.verticalText ? font : ctx.measureText(text).width;
  const h = s.verticalText ? font * chars.length : font;
  const angle = (s.textRotation ?? 0) + (s.fontStyle === 'comic-pop' ? -0.045 : 0);
  return { text, chars, w, h, font, angle };
}

export function hitCaption(
  ctx: CanvasRenderingContext2D,
  s: StickerItem,
  size: number,
  x: number,
  y: number
) {
  if (!s.text.trim()) return false;
  ctx.save();
  const { w, h, font, angle } = captionLayout(ctx, s, size);
  ctx.restore();
  const dx = (x - s.textPos.x) * size,
    dy = (y - s.textPos.y) * size;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  return (
    Math.abs(dx * cos + dy * sin) <= w / 2 + font * 0.25 &&
    Math.abs(dy * cos - dx * sin) <= h / 2 + font * 0.25
  );
}

function drawStickerText(
  ctx: CanvasRenderingContext2D,
  s: StickerItem,
  size: number,
  forGif: boolean
) {
  ctx.save();
  const { text, chars, w, h, font, angle } = captionLayout(ctx, s, size);
  ctx.translate(s.textPos.x * size, s.textPos.y * size);
  ctx.rotate(angle);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const style = s.fontStyle;
  const a = w / 2 + font * 0.34,
    b = h / 2 + font * 0.21;
  ctx.lineWidth = size * 0.008;
  ctx.strokeStyle = '#231F1C';
  if (style === 'burst-tag') {
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const t = (i * Math.PI) / 20;
      const radius = i % 2 ? 0.87 : 1.1;
      const coord = (v: number) => Math.sign(v) * Math.abs(v) ** 0.48 * radius;
      ctx.lineTo(a * coord(Math.cos(t)), b * coord(Math.sin(t)));
    }
    ctx.closePath();
    ctx.fillStyle = '#FF733F';
    ctx.fill();
    ctx.stroke();
  } else if (style === 'label-bar' || style === 'wechat-bubble' || style === 'speech-bubble') {
    ctx.fillStyle =
      style === 'label-bar' ? '#FFE259' : style === 'wechat-bubble' ? '#95EC69' : '#FFFFFF';
    roundRect(ctx, -a, -b, a * 2, b * 2, font * (style === 'speech-bubble' ? 0.65 : 0.22));
    ctx.fill();
    ctx.stroke();
    if (style !== 'label-bar') {
      ctx.beginPath();
      if (style === 'wechat-bubble') {
        ctx.moveTo(a - 1, -font * 0.2);
        ctx.lineTo(a + font * 0.25, 0);
        ctx.lineTo(a - 1, font * 0.2);
      } else {
        ctx.moveTo(-a * 0.55, -b + 1);
        ctx.lineTo(-a * 0.58, -b - font * 0.35);
        ctx.lineTo(-a * 0.23, -b + 1);
      }
      ctx.fill();
      ctx.stroke();
    }
  } else if (!forGif && style === 'bold-stroke') {
    ctx.shadowColor = 'rgba(20,15,10,.3)';
    ctx.shadowBlur = size * 0.025;
    ctx.shadowOffsetY = size * 0.01;
  }
  ctx.lineWidth = font * (style === 'comic-pop' ? 0.29 : style === 'hand-soft' ? 0.18 : 0.22);
  ctx.strokeStyle = s.strokeColor ?? (s.textColor === '#231F1C' ? '#FFFFFF' : '#231F1C');
  ctx.fillStyle = s.textColor;
  const paint = (str: string, y: number) => {
    ctx.strokeText(str, 0, y);
    ctx.fillText(str, 0, y);
  };
  if (s.verticalText) chars.forEach((ch, i) => paint(ch, (i + 0.5) * font - h / 2));
  else paint(text, 0);
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * 拼装 1080×1350 暖奶油手账风格的九宫格/六宫格炫耀海报。
 */
export function renderPosterCanvas(
  stickers: StickerItem[],
  imgMap: Map<string, HTMLImageElement | null>,
  posterTitle: string
): HTMLCanvasElement {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 奶油手账底纹
  ctx.fillStyle = '#FBF6EE';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(154, 134, 114, 0.16)';
  for (let y = 24; y < H; y += 34) {
    for (let x = 24; x < W; x += 34) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 顶部装饰和纸胶带 + 标题
  ctx.save();
  ctx.translate(W / 2, 118);
  ctx.rotate(-0.018);
  ctx.fillStyle = '#F2B84B';
  roundRect(ctx, -310, -48, 620, 96, 18);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#231F1C';
  ctx.stroke();

  ctx.font = '900 48px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#231F1C';
  ctx.fillText(posterTitle, 0, 2);
  ctx.restore();

  ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6E645B';
  ctx.fillText(`共 ${stickers.length} 张 · 毛孩子表情包铺`, W / 2, 206);

  // 网格布局（<=6张用 2×3，7-9张用 3×3）
  const cols = stickers.length <= 6 ? 2 : 3;
  const rows = Math.ceil(stickers.length / cols);
  const marginX = 64;
  const startY = 232;
  const gridW = W - marginX * 2;
  const gridH = H - startY - 96;
  const gap = cols === 2 ? 26 : 22;
  const cellW = (gridW - gap * (cols - 1)) / cols;
  const cellH = (gridH - gap * (rows - 1)) / rows;
  const cardSize = Math.min(cellW, cellH);
  const totalGridW = cardSize * cols + gap * (cols - 1);
  const offsetX = (W - totalGridW) / 2;

  const offscreen = document.createElement('canvas');
  const spritePx = Math.round(cardSize * 0.94);
  offscreen.width = spritePx;
  offscreen.height = spritePx;
  const octx = offscreen.getContext('2d');

  stickers.slice(0, 9).forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = offsetX + col * (cardSize + gap);
    const y = startY + row * (cardSize + gap);

    ctx.save();
    ctx.shadowColor = 'rgba(48, 35, 22, 0.1)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FFFDF9';
    roundRect(ctx, x, y, cardSize, cardSize, 26);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(58, 46, 36, 0.1)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, cardSize, cardSize, 26);
    ctx.stroke();

    if (octx) {
      const img = imgMap.get(item.id) || null;
      renderStickerFrame(octx, item, img, spritePx, 0.12, { forGif: false });
      ctx.drawImage(offscreen, x + (cardSize - spritePx) / 2, y + (cardSize - spritePx) / 2);
    }
  });

  // 底部轻注脚
  ctx.font = '600 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6E645B';
  ctx.fillText('浏览器本地生成 · 可直接导入微信表情', W / 2, H - 56);

  return canvas;
}

// 框饰使用 300 单位的固定坐标，不随主体镜像或旋转。
function drawPaper(c: CanvasRenderingContext2D, size: number, style: StickerItem['frameStyle']) {
  c.save();
  c.scale(size / 300, size / 300);
  c.fillStyle = style === 'wanted' ? '#F6E4BC' : style === 'breaking' ? '#263955' : 'white';
  c.fillRect(15, 12, 270, 276);
  if (style === 'wanted') {
    c.strokeStyle = '#957552';
    c.lineWidth = 2;
    for (let y = 48; y <= 240; y += 24) {
      c.beginPath();
      c.moveTo(23, y);
      c.lineTo(277, y);
      c.stroke();
      c.fillRect(23, y - 4, 6, 8);
    }
  } else if (style === 'stamp') {
    for (let i = 0; i < 4; i++) {
      c.translate(150, 150);
      c.rotate(Math.PI / 2);
      c.translate(-150, -150);
      for (let x = 15; x < 285; x += 15) {
        c.beginPath();
        c.moveTo(x, 17);
        c.lineTo(x + 7.5, 4);
        c.lineTo(x + 15, 17);
        c.fill();
      }
    }
    c.strokeStyle = '#B79366';
    c.setLineDash([4, 3]);
    c.strokeRect(23, 22, 254, 256);
  }
  c.restore();
}

function drawSeal(c: CanvasRenderingContext2D, size: number, style: StickerItem['frameStyle']) {
  c.save();
  c.scale(size / 300, size / 300);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 24px sans-serif';
  if (style === 'wanted') {
    c.translate(235, 201);
    c.rotate(-0.32);
    c.fillStyle = c.strokeStyle = '#BF2026';
    c.lineWidth = 4;
    c.strokeRect(-35, -19, 70, 38);
    c.fillText('惯犯', 0, 0);
  } else if (style === 'breaking') {
    c.fillStyle = '#CE1525';
    c.fillRect(12, 199, 276, 34);
    c.fillStyle = '#FFEC56';
    c.fillText('突发', 49, 216);
    for (let i = 0; i < 3; i++) c.fillRect(89 + i * 8, 205, 4, 22);
    c.fillRect(123, 215, 154, 2);
  } else if (style === 'stamp') {
    c.translate(233, 75);
    c.rotate(-0.28);
    c.lineWidth = 2;
    c.fillStyle = c.strokeStyle = '#343747';
    c.font = '900 13px sans-serif';
    for (const r of [30, 36]) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillText('萌宠邮局', 0, 0);
    for (const y of [-12, 12]) c.fillRect(-25, y, 50, 2);
  }
  c.restore();
}

function drawLights(
  c: CanvasRenderingContext2D,
  size: number,
  phase: number,
  party: boolean,
  gif: boolean
) {
  c.save();
  c.translate(size / 2, size / 2);
  c.rotate((phase * Math.PI) / 3);
  for (let i = 0; i < 18; i++) {
    c.rotate(Math.PI / 9);
    c.fillStyle = party ? 'hsl(' + ((i % 3) * 120 + phase * 360) + ',95%,75%)' : '#FFCE48';
    c.globalAlpha = gif ? 1 : party ? 0.32 : 0.64;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(size * 0.44, -size * 0.037);
    c.lineTo(size * 0.44, size * 0.037);
    c.fill();
  }
  c.restore();
}
