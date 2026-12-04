/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Game server address when the page is hosted elsewhere (see net/server.ts). */
  readonly VITE_GAME_SERVER_URL?: string;
}
