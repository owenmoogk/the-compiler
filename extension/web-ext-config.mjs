// Read by web-ext (yarn dev / check / package / sign) when run from this folder.
// `sign` needs AMO API keys in WEB_EXT_API_KEY and WEB_EXT_API_SECRET.
export default {
  sourceDir: './dist',
  artifactsDir: './web-ext-artifacts',
  build: { overwriteDest: true },
};
