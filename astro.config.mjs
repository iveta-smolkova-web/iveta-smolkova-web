import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Stránky se generují staticky do dist/. API a cron běží ve Workeru (worker/),
// který statické soubory servíruje přes vazbu ASSETS – viz wrangler.jsonc.
export default defineConfig({
  site: 'https://ivetasmolkova.cz',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  vite: { plugins: [tailwindcss()] },
});
