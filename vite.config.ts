import { defineConfig, Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

function singleFileStandalone(): Plugin {
  return {
    name: 'single-file-standalone',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      let htmlAsset: { fileName: string; source: string | Uint8Array } | null = null;
      let jsCode = '';
      let cssCode = '';

      for (const [fileName, item] of Object.entries(bundle)) {
        if (fileName.endsWith('.html') && item.type === 'asset') {
          htmlAsset = item;
        } else if (fileName.endsWith('.js') && item.type === 'chunk') {
          jsCode += item.code + '\n';
          delete bundle[fileName];
        } else if (fileName.endsWith('.css') && item.type === 'asset') {
          cssCode += String(item.source) + '\n';
          delete bundle[fileName];
        }
      }

      if (!htmlAsset) return;
      let html = String(htmlAsset.source);
      html = html.replace(/<link[^>]*rel="stylesheet"[^>]*>/g, '');
      html = html.replace(/<script[^>]*type="module"[^>]*><\/script>/g, '');
      html = html.replace('</head>', `<style>\n${cssCode}\n</style>\n</head>`);
      html = html.replace('</body>', `<script>\n${jsCode}\n</script>\n</body>`);
      htmlAsset.source = html;
    },
    closeBundle() {
      const distHtml = path.resolve(__dirname, 'dist/index.html');
      const rootPlay = path.resolve(__dirname, 'play.html');
      if (fs.existsSync(distHtml)) {
        fs.copyFileSync(distHtml, rootPlay);
      }
    },
  };
}

export default defineConfig({
  base: './',
  server: {
    port: 5173,
    open: false,
  },
  build: {
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
  plugins: [singleFileStandalone()],
});
