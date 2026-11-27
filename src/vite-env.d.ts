/// <reference types="vite/client" />

declare const process: {
  env: {
    GEMINI_API_KEY?: string;
    NODE_ENV?: string;
  };
};
