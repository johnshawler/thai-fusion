/**
 * The valley behind the page.
 *
 * One fixed canvas sits under the content. Sections marked `data-window="<look>"` are
 * transparent, so the valley shows through them. Each window has its own time of day and
 * camera, and scrolling between them moves the sun and the camera smoothly. The canvas
 * only renders while a window is on screen.
 *
 * Rendering uses three.js's WebGPURenderer, which falls back to WebGL 2 by itself where
 * WebGPU is not available.
 */
import { MathUtils, NeutralToneMapping, PerspectiveCamera, RenderPipeline, Scene, Vector3, WebGPURenderer } from 'three/webgpu';
import { pass } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { applyLook, LOOKS, U, type LookName } from './look';
import { buildLand } from './land';
import { buildBridge } from './bridge';
import { buildLanterns, buildSky } from './sky';

interface Pose {
  pos: [number, number, number];
  target: [number, number, number];
  /** On tall screens, how far to lower the aim so the scene rises above the text. */
  lift?: number;
}

/** Where the camera sits for each window, framed for a 16:9 screen. */
const POSES: Record<LookName, Pose> = {
  dawn: { pos: [0, 0.9, 18], target: [0, -1.3, 0], lift: 7.5 },
  day: { pos: [-7.5, 1.6, 22], target: [-7.5, -3.0, -4] },
  golden: { pos: [4.2, -1.6, 9.5], target: [-0.4, 0.4, 0] },
  night: { pos: [0.6, 0.5, 13.5], target: [0, 1.6, -2] },
};

const FOV = 35;

interface Anchor {
  el: HTMLElement;
  look: LookName;
  at: number; // scroll position where this window is centred
}

export interface SceneHandle {
  backend: 'webgpu' | 'webgl';
}

export interface SceneOptions {
  /** Skip WebGPU and use WebGL 2 straight away. */
  forceWebGL?: boolean;
  /** Called if the GPU device is lost (driver reset, GPU switched); the scene has stopped. */
  onLost?: () => void;
}

export async function initScene(canvas: HTMLCanvasElement, options: SceneOptions = {}): Promise<SceneHandle> {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    forceWebGL: options.forceWebGL ?? false,
  });
  renderer.onDeviceLost = () => {
    stop();
    options.onLost?.();
  };
  await renderer.init();
  renderer.toneMapping = NeutralToneMapping;
  const backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'webgpu' : 'webgl';

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 1200);
  const sky = buildSky();
  scene.add(sky, buildLand(), buildBridge(), buildLanterns());

  const pipeline = new RenderPipeline(renderer);
  const scenePass = pass(scene, camera);
  const sceneColor = scenePass.getTextureNode('output');
  const glow = bloom(sceneColor, 0.55, 0.45, 0.78);
  pipeline.outputNode = sceneColor.add(glow);

  // ── Windows and scroll ──────────────────────────────────────────────────
  const anchors: Anchor[] = [...document.querySelectorAll<HTMLElement>('[data-window]')].map((el) => ({
    el,
    look: el.dataset.window as LookName,
    at: 0,
  }));
  const visible = new Set<Element>();

  function measureAnchors(): void {
    const vh = window.innerHeight;
    for (const a of anchors) {
      const r = a.el.getBoundingClientRect();
      a.at = r.top + window.scrollY + r.height / 2 - vh / 2;
    }
  }

  /** The two windows the scroll position sits between, and how far along. */
  function blend(scroll: number): { a: Anchor; b: Anchor; t: number } {
    if (scroll <= anchors[0].at) return { a: anchors[0], b: anchors[0], t: 0 };
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (scroll <= b.at) return { a, b, t: MathUtils.smootherstep(scroll, a.at, b.at) };
    }
    const last = anchors[anchors.length - 1];
    return { a: last, b: last, t: 0 };
  }

  // ── Camera ───────────────────────────────────────────────────────────────
  let aspect = 1;
  let reach = 1; // how much further back the camera stands on narrow screens
  const posA = new Vector3();
  const posB = new Vector3();
  const tgtA = new Vector3();
  const tgtB = new Vector3();
  const pos = new Vector3();
  const target = new Vector3();
  const pointer = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };

  function pose(p: Pose, outPos: Vector3, outTarget: Vector3): void {
    outTarget.fromArray(p.target);
    outPos.fromArray(p.pos).sub(outTarget).multiplyScalar(reach).add(outTarget);
    // On tall screens, aim lower so the bridge sits above the headline.
    if (aspect < 1) outTarget.y -= (1 - aspect) * (p.lift ?? 2.2);
  }

  function resize(): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === 'low' ? 1 : 1.75));
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // On narrow screens step back until most of the arch fits across the screen.
    const halfW = Math.tan(MathUtils.degToRad(FOV / 2)) * 16 * aspect;
    reach = Math.max(1, 4.2 / halfW);
    measureAnchors();
  }

  if (matchMedia('(hover: hover)').matches && !reduceMotion) {
    window.addEventListener(
      'pointermove',
      (e) => {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      },
      { passive: true },
    );
  }

  // ── Quality: drop resolution and bloom if frames run long ────────────────
  let quality: 'high' | 'low' = 'high';
  let slowFrames = 0;
  function watchFrame(dt: number): void {
    if (quality === 'low') return;
    slowFrames = dt > 0.034 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 45) {
      quality = 'low';
      pipeline.outputNode = sceneColor;
      pipeline.needsUpdate = true;
      resize();
    }
  }

  // ── Frame ────────────────────────────────────────────────────────────────
  let last = performance.now();
  // Seconds of intro played. Frames advance it by at most 1/30 s, so a slow first frame
  // (shader compilation) cannot skip the bridge being built.
  let intro = 0;
  let running = false;

  function frame(now: number): void {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!reduceMotion) U.time.value += dt;

    intro += Math.min(dt, 1 / 30);
    U.build.value = reduceMotion ? 1 : MathUtils.clamp((intro - 0.35) / 3.6, 0, 1);
    U.pulse.value = reduceMotion ? 0 : MathUtils.clamp((intro - 3.6) / 1.6, 0, 1);

    const { a, b, t } = blend(window.scrollY);
    renderer.toneMappingExposure = applyLook(LOOKS[a.look], LOOKS[b.look], t);
    pose(POSES[a.look], posA, tgtA);
    pose(POSES[b.look], posB, tgtB);
    pos.lerpVectors(posA, posB, t);
    target.lerpVectors(tgtA, tgtB, t);

    const ease = reduceMotion ? 1 : 1 - Math.exp(-2.5 * dt);
    look.x += (pointer.x - look.x) * ease;
    look.y += (pointer.y - look.y) * ease;
    camera.position.set(pos.x + look.x * 0.5, pos.y + look.y * 0.25, pos.z);
    // A slow breath, so the view is never perfectly still.
    if (!reduceMotion) camera.position.y += Math.sin(U.time.value * 0.25) * 0.06;
    camera.lookAt(target);
    sky.position.copy(camera.position);

    pipeline.render();
    watchFrame(dt);

    // Keep animating while a window is on screen, or the bridge is still being built.
    const animating = !reduceMotion && (visible.size > 0 || intro < 5.4);
    if (!animating) stop();
  }

  function start(): void {
    if (running) return;
    running = true;
    last = performance.now();
    renderer.setAnimationLoop(frame);
  }
  function stop(): void {
    running = false;
    renderer.setAnimationLoop(null);
  }
  /** Render once (for reduced motion, or after a resize while paused). */
  function nudge(): void {
    if (running) return;
    start();
  }

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
    }
    if (visible.size) nudge();
  });
  anchors.forEach((a) => io.observe(a.el));

  new ResizeObserver(() => {
    resize();
    nudge();
  }).observe(canvas);
  // Fonts and late content shift the sections; re-measure when the page settles.
  new ResizeObserver(() => measureAnchors()).observe(document.body);
  if (reduceMotion) window.addEventListener('scroll', nudge, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (visible.size) nudge();
  });

  resize();
  // Compile every pipeline, and draw one hidden frame to build the post-processing passes,
  // before the canvas fades in, so the entrance does not stutter.
  U.build.value = reduceMotion ? 1 : 0;
  camera.position.fromArray(POSES.dawn.pos);
  camera.lookAt(new Vector3().fromArray(POSES.dawn.target));
  await renderer.compileAsync(scene, camera);
  pipeline.render();
  start();
  return { backend };
}
