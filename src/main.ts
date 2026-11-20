import '@fontsource-variable/fraunces/soft.css';
import '@fontsource-variable/fraunces/soft-italic.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './styles.css';
import { initMenu } from './ui/menu';
import { initHours } from './ui/hours';
import { initChrome } from './ui/chrome';

initChrome();
initMenu();
initHours();

// The 3D scene is the heaviest part of the page, so it loads in its own chunk
// after the content is interactive. If WebGL is unavailable, the hero photo shows instead.
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const start = () =>
  import('./scene')
    .then(({ initScene }) => initScene(canvas))
    .then(() => document.documentElement.classList.add('scene-on'))
    .catch((err) => {
      console.warn('3D scene disabled:', err);
      document.documentElement.classList.add('no-webgl');
    });

if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 600 });
else setTimeout(start, 50);
