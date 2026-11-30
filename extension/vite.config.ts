import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';

const frontend = path.resolve(import.meta.dirname, '../frontend/src');

/** The extension's version follows the app's (root package.json). */
const { version } = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, '../package.json'), 'utf8')
) as { version: string };

const REPO_URL = 'https://github.com/owenmoogk/the-compiler';

/** `vite build` talks to the live site; `--mode development` to `yarn dev`. */
const TARGETS = {
  production: {
    api: 'https://compiler.owenmoogk.com',
    site: 'https://owenmoogk.com/the-compiler/',
  },
  development: {
    api: 'http://localhost:8788',
    site: 'http://localhost:3000/the-compiler/',
  },
};

/** Match patterns can't name a port, so this covers every port on the host. */
function hostPattern(url: string) {
  const { protocol, hostname } = new URL(url);
  return `${protocol}//${hostname}/*`;
}

function manifest(apiUrl: string): Plugin {
  return {
    name: 'compiler-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.json',
        source: JSON.stringify(
          {
            manifest_version: 3,
            name: 'The Compiler',
            version,
            description: 'Save the page you are on to The Compiler.',
            homepage_url: REPO_URL,
            icons: { 48: 'icon.svg', 96: 'icon.svg' },
            action: {
              default_title: 'Save to The Compiler',
              default_popup: 'popup.html',
              default_icon: 'icon.svg',
            },
            // activeTab: the current tab's URL, only when the button is clicked.
            permissions: ['activeTab'],
            // Lets the popup call the API with the session cookie, without CORS.
            host_permissions: [hostPattern(apiUrl)],
            // Firefox's MV3 default adds upgrade-insecure-requests, which would
            // turn the dev build's http://localhost API calls into https.
            content_security_policy: {
              extension_pages: "script-src 'self'; object-src 'self'",
            },
            browser_specific_settings: {
              gecko: {
                id: 'the-compiler@owenmoogk.com',
                strict_min_version: '140.0',
                // Self-distributed: Firefox checks here for new versions. CI
                // attaches updates.json to each release (scripts/release-assets.mjs).
                update_url: `${REPO_URL}/releases/latest/download/updates.json`,
                // The page's URL is sent to the backend to fetch its title.
                data_collection_permissions: { required: ['browsingActivity'] },
              },
            },
          },
          null,
          2
        ),
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const target =
    mode === 'development' ? TARGETS.development : TARGETS.production;
  // Read by frontend/src/global/config.ts and src/config.ts. Vite loads
  // VITE_* variables after this file runs, so these become import.meta.env.
  process.env.VITE_API_URL ??= target.api;
  process.env.VITE_SITE_URL ??= target.site;

  return {
    plugins: [
      react({ jsxRuntime: 'automatic' }),
      manifest(process.env.VITE_API_URL),
    ],
    // Extension pages load files relative to popup.html.
    base: './',
    resolve: {
      alias: {
        '@components': path.join(frontend, 'components'),
        '@api': path.join(frontend, 'api'),
        '@global': path.join(frontend, 'global'),
        '@frontend': frontend,
      },
    },
    build: {
      target: 'firefox140',
      // Mozilla's reviewers ask for readable code; it's small either way.
      minify: false,
      sourcemap: mode === 'development' ? 'inline' : false,
      rollupOptions: { input: 'popup.html' },
    },
  };
});
