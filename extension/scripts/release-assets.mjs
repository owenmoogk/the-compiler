/**
 * Prepares the Firefox release assets after `web-ext sign` (CI, on `v*` tags):
 *  - `the-compiler.xpi`: the signed .xpi, renamed from AMO's hash-prefixed
 *    filename, so `releases/latest/download/the-compiler.xpi` always works
 *  - `updates.json`: the update manifest that installed copies poll
 *    (`gecko.update_url` in vite.config.ts)
 *
 * Run from extension/. Adapted from owenmoogk/linkedin-to-jsonresume.
 * @see https://extensionworkshop.com/documentation/manage/updating-your-extension/
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ARTIFACTS_DIR = 'web-ext-artifacts';
const STABLE_XPI_NAME = 'the-compiler.xpi';

// The extension's version is the app's (root package.json).
const { version } = JSON.parse(readFileSync('../package.json', 'utf8'));
const manifest = JSON.parse(readFileSync('dist/manifest.json', 'utf8'));
const addonId = manifest.browser_specific_settings.gecko.id;
const tag = process.env.GITHUB_REF_NAME ?? `v${version}`;
const repo = process.env.GITHUB_REPOSITORY ?? 'owenmoogk/the-compiler';

if (tag !== `v${version}`) {
  throw new Error(
    `Tag ${tag} does not match package.json version ${version}. Release with \`yarn ver:patch\`.`
  );
}
if (manifest.version !== version) {
  throw new Error(
    `dist/manifest.json is version ${manifest.version}, expected ${version}. Rebuild first.`
  );
}

const signedXpi = readdirSync(ARTIFACTS_DIR).find(
  (f) => f.endsWith(`-${version}.xpi`) && f !== STABLE_XPI_NAME
);
if (!signedXpi) {
  throw new Error(
    `No signed .xpi for version ${version} found in ${ARTIFACTS_DIR}/`
  );
}

const xpiPath = join(ARTIFACTS_DIR, signedXpi);
const hash = createHash('sha256').update(readFileSync(xpiPath)).digest('hex');

renameSync(xpiPath, join(ARTIFACTS_DIR, STABLE_XPI_NAME));

const updates = {
  addons: {
    [addonId]: {
      updates: [
        {
          version,
          // Per-version URL (not `latest`), so the link and hash always match
          update_link: `https://github.com/${repo}/releases/download/${tag}/${STABLE_XPI_NAME}`,
          update_hash: `sha256:${hash}`,
        },
      ],
    },
  },
};
writeFileSync(
  join(ARTIFACTS_DIR, 'updates.json'),
  `${JSON.stringify(updates, null, 2)}\n`
);

console.warn(
  `Prepared ${STABLE_XPI_NAME} and updates.json for ${addonId} ${version}`
);
