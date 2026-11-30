/// <reference types="vite/client" />

// Adds to frontend/vite-env.d.ts (VITE_API_URL), which the shared code reads.
interface ImportMetaEnv {
  /** The site, linked from the popup. Set in vite.config.ts. */
  readonly VITE_SITE_URL: string;
}
