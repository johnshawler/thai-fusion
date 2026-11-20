import { defineConfig, type Plugin } from 'vite';
import { renderHours, renderJsonLd, renderMenu, renderTaste, tokens } from './src/render.ts';

/** Prerenders menu, hours and SEO data from src/data into index.html. */
function prerender(): Plugin {
  return {
    name: 'thai-fusion-prerender',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace('<!--@menu-->', renderMenu())
          .replace('<!--@taste-->', renderTaste())
          .replace('<!--@hours-->', renderHours())
          .replace('<!--@jsonld-->', renderJsonLd())
          .replace(/\{\{(\w+)\}\}/g, (m, k: string) => tokens[k] ?? m);
      },
    },
  };
}

export default defineConfig({
  // Relative asset paths, so the build works at a domain root or in a subfolder.
  base: './',
  plugins: [prerender()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
});
