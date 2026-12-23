# 毛孩子表情包铺（纯前端在线版）

把自家猫狗的日常抓拍或丑照拖进来，**10 秒生成一套可直接发微信的动静表情包**。全程浏览器本地处理，零登录、无水印、照片不上传服务器。

## 核心能力

- **首屏即生成器，双模式合一**：
  - **免费照片裂变模式（零 API 成本）**：上传 1 张或多张照片 → 本地 AI 抠图 → 自动裂变成 6 张或 9 张构图、框型、情绪滤镜、动效与热梗台词均不相同的微信表情包；工坊内随时点「随机换梗」无限重洗。
  - **AI 重画全新动作模式（可选升级）**：支持 Gemini 原生 / OpenAI 兼容 / 自有服务器中转接口（`VITE_AI_GEN_ENDPOINT`）把 1 张照片重画成 3×3 九宫格全新表情动作；也提供「一键复制 3×3 生图提示词」和「拖入现成九宫格一键自动切片去白底」。
- **6 种纯 Canvas 情绪滤镜**：原色高清、失去梦想（黑白雨丝）、红温破防（暖红速度线）、漫画反差、软萌蜜桃、复古像素风。
- **默认开启浏览器本地真 AI 抠图**：基于 `@imgly/background-removal`（ONNX / WASM 本地推理），并自带边缘色差快速抠图兜底与**手动擦除 / 补画修边画笔**。
- **贴纸粗白边 + 4 种框型**：一键生成微信贴纸同款粗白边与柔和投影，也可切换「大头圆贴」「复古拍立得」「漫画速度线」。
- **8 种魔性透明循环动效**：摇头拒绝、果冻蹦跳、灵魂震动、暗中观察、呼呼大睡、旋转下班、闪光夸夸、心跳放大。导出自动把体积压到 **≤ 500KB**，直通微信添加表情。
- **三栏免滚动工坊 + 微信聊天实战沙盒**：左栏缩略套组、中栏实时精修画布、右栏模拟微信框点击即发，支持自定义对方台词。
- **三种一键导出**：单张 PNG / 透明动图 GIF（含体积校验与手机长按保存预览）、全套 ZIP 打包、`1080×1350` 九宫格朋友圈炫耀海报。
- **自带轻量试玩入口**：首页底部提供「拿 1 张边牧原图试玩裂变」与「用 6 张边牧动作照快速生成」，没准备照片也能先体验完整生成流程。

## 独立 Git 仓库

当前文件夹（`pet-sticker-studio/`）只包含纯前端工程源码、静态示例素材与文档，不含任何视频工程或临时产物，可以直接作为独立仓库初始化并推送：

```bash
cd pet-sticker-studio
git init
git add .
git commit -m "init: 毛孩子表情包铺"
```

## 本地开发与测试

```bash
npm install
npm run dev       # 启动本地开发服务
npm test          # 运行核心逻辑单元测试
npm run typecheck # TypeScript 严格类型检查
npm run build     # 打包纯静态产物到 dist/
```

## 部署到自有服务器（纯静态，无需后端）

本项目在 `vite.config.ts` 中已配置 `base: './'`，生成的 `dist/` 目录可直接上传到服务器根目录或任意子路径（如 `https://你的域名/pet-sticker/`）。

### Nginx 参考配置

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 推荐开启 gzip，可以把本地 AI 引擎 WASM 从约 23.9MB 压缩到约 5.6MB
    gzip on;
    gzip_types application/javascript application/wasm text/css application/json image/svg+xml;

    location /pet-sticker/ {
        alias /var/www/pet-sticker/dist/;
        index index.html;
        try_files $uri $uri/ /pet-sticker/index.html;

        # 可选：开启 SharedArrayBuffer 以加快浏览器本地 AI 抠图速度
        add_header Cross-Origin-Opener-Policy "same-origin" always;
        add_header Cross-Origin-Embedder-Policy "credentialless" always;
    }

    location ~* \.(js|css|png|jpg|webp|svg|wasm)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

## 国内服务器进阶：自托管 AI 抠图模型（脱离第三方 CDN）

默认情况下，`@imgly/background-removal` 会在用户首次执行 AI 抠图时从官方 CDN 下载 `isnet_quint8` 模型（约 40MB，下载后由浏览器自动缓存）。

如果你的服务器面向国内用户，建议把模型静态资源托管到自己的服务器或对象存储，构建前设置环境变量即可：

```bash
# 例如把 @imgly/background-removal-data 的 dist 内容上传到 https://你的域名/ai-models/
VITE_AI_MODEL_PUBLIC_PATH=https://你的域名/ai-models/ npm run build
```

也可以留空 `VITE_AI_MODEL_PUBLIC_PATH` 直接使用默认地址。用户首次无网或模型下载超时时，程序会自动平滑回退到浏览器本地边缘快速抠图，不会卡死。

## 进阶：配置自有服务器 AI 重画中转接口（`VITE_AI_GEN_ENDPOINT`）

在「AI 重画全新动作」模式下，用户既可以在网页里填入自己的 Gemini / OpenAI 兼容 API Key（仅存浏览器 `localStorage`），也可以部署一个轻量后端中转来隐藏真实 Key。前端会向 `VITE_AI_GEN_ENDPOINT` 发送：

```json
POST /api/pet-grid
{
  "image": "data:image/jpeg;base64,...",
  "prompt": "Create a clean 3x3 grid sticker sheet...",
  "style": "chibi",
  "model": "optional-model-name"
}
```

接口返回以下任意一种格式即可自动进入九宫格切片：

```json
{ "image": "data:image/png;base64,..." }
```

或 `{ "imageUrl": "https://..." }`。
