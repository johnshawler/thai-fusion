import { defineConfig, type Plugin } from 'vite';
import {
  renderAnnouncement,
  renderEvents,
  renderJsonLd,
  renderMinistries,
  renderPeople,
  renderPoster,
  tokens,
} from './src/render.ts';

/** Prerenders events, people and search-engine data from src/data into index.html. */
function prerender(): Plugin {
  return {
    name: 'bridge-church-prerender',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const now = new Date();
        return html
          .replace('<!--@events-->', renderEvents(now))
          .replace('<!--@announcement-->', renderAnnouncement(now))
          .replace('<!--@elders-->', renderPeople('elder'))
          .replace('<!--@staff-->', renderPeople('staff'))
          .replace('<!--@ministries-->', renderMinistries())
          .replace('<!--@poster-->', renderPoster())
          .replace('<!--@jsonld-->', renderJsonLd(now))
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
    // three.js's WebGPU build is large; it loads in its own chunk after the page is usable.
    chunkSizeWarningLimit: 1400,
  },
});
