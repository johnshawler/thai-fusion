import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/instrument-sans/wght.css';
import './styles.css';
import { initChrome } from './ui/chrome';
import { initEvents } from './ui/events';
import { initNextGathering } from './ui/next';
import { initTabs } from './ui/tabs';

initChrome();
initEvents();
initNextGathering();
initTabs();

// The 3D valley is the heaviest part of the page, so it loads in its own chunk once the
// content is interactive. Without WebGPU or WebGL 2 the painted poster and gradients stay.
const root = document.documentElement;

function start(forceWebGL = false): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#valley')!;
  import('./scene')
    .then(({ initScene }) =>
      initScene(canvas, {
        forceWebGL,
        // If the GPU device is lost, show the painted fallback and rebuild once on WebGL 2.
        // A canvas keeps its first context type, so the rebuild needs a fresh canvas.
        onLost: () => {
          root.classList.remove('scene-on');
          if (forceWebGL) return;
          const fresh = canvas.cloneNode() as HTMLCanvasElement;
          canvas.replaceWith(fresh);
          start(true);
        },
      }),
    )
    .then(({ backend }) => {
      root.classList.add('scene-on');
      root.dataset.renderer = backend;
    })
    .catch((err) => {
      console.warn('3D valley disabled:', err);
      root.classList.add('no-scene');
    });
}

if ('requestIdleCallback' in window) requestIdleCallback(() => start(), { timeout: 800 });
else setTimeout(() => start(), 60);
