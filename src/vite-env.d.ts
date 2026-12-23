/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AI_MODEL_PUBLIC_PATH?: string;
  readonly VITE_AI_GEN_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
