/**
 * The floating "fusion table": sushi and Thai ingredients drifting behind the page.
 *
 * One fixed canvas sits under the content. Three sections are transparent "stages"
 * (hero, team quote, reservation). Each stage has its own arrangement of the same
 * pieces; as the page scrolls, the pieces glide from one arrangement to the next and
 * move with the section they belong to.
 */
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Fog,
  Group,
  InstancedMesh,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { basil, chili, chopsticks, lime, maki, nigiri, uramaki } from './food';
import { rng } from './textures';

type Stage = 'hero' | 'story' | 'reserve';
const STAGES: Stage[] = ['hero', 'story', 'reserve'];

interface Piece {
  obj: Object3D;
  /** Position within the hero cluster, relative to its centre. */
  home: [number, number, number];
  rot: [number, number, number];
  scale: number;
  /** Radians per second around the piece's own axis (rolls only). */
  spin: number;
  phase: number;
  target: Vector3;
  pos: Vector3;
  push: Vector3;
  born: number;
}

const INK = 0x0e1210;
const CAMERA_Z = 10;
const FOV = 35;

export async function initScene(canvas: HTMLCanvasElement): Promise<void> {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stageEls = new Map<Stage, HTMLElement>();
  for (const s of STAGES) {
    const el = document.querySelector<HTMLElement>(`[data-stage="${s}"]`);
    if (el) stageEls.set(s, el);
  }

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  scene.fog = new Fog(INK, 11, 21);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 40);
  camera.position.set(0, 0, CAMERA_Z);

  const key = new DirectionalLight(0xfff0d8, 2.6);
  key.position.set(3, 5, 6);
  const rim = new DirectionalLight(0xffa24a, 2.2);
  rim.position.set(-6, 1.5, -4);
  const fill = new DirectionalLight(0x9fd6c0, 0.5);
  fill.position.set(-2, -4, 3);
  scene.add(key, rim, fill);

  const root = new Group();
  scene.add(root);

  // ── Pieces ────────────────────────────────────────────────────────────────
  const held = new Group();
  const heldRoll = maki('salmon', 11);
  heldRoll.rotation.x = Math.PI / 2 - 0.42; // cut face toward the camera, tipped back to show the nori
  const sticks = chopsticks(0.5);
  sticks.rotation.z = -0.62;
  sticks.rotation.x = -0.12;
  // The sticks pinch the roll's sides: offset them so the tips sit on its rim.
  held.add(heldRoll, sticks);

  const rand = rng(42);
  const defs: [Object3D, [number, number, number], [number, number, number], number, number][] = [
    //  object                     home position           base rotation        scale spin
    [held,                         [0.0, 0.15, 0.9],       [0.18, -0.28, 0.0],  1.25, 0],
    [nigiri('salmon', 3),          [-1.9, -1.0, 0.5],      [0.62, 0.55, 0.12],  1.0,  0],
    [nigiri('tuna', 5),            [1.95, -1.55, -0.5],    [0.7, -0.6, -0.14],  0.95, 0],
    [uramaki('tobiko', 21),        [-1.55, 1.5, -0.9],     [1.12, 0, 0.32],     0.95, 0.22],
    [maki('tuna', 31),             [0.2, -2.2, 0.2],       [1.0, 0, -0.38],     0.9,  -0.18],
    [maki('cucumber', 41),         [2.75, 0.55, -1.7],     [1.22, 0, 0.22],     0.9,  0.2],
    [uramaki('sesame', 51),        [-0.35, 2.55, -2.3],    [0.95, 0, -0.2],     0.9,  -0.16],
    [chili(1.9, 0.26),             [-2.5, 0.05, 0.2],      [0.25, 0.3, 0.95],   1.0,  0],
    [chili(1.6, -0.3),             [3.15, -0.55, 0.8],     [-0.3, 0.7, -2.15],  0.95, 0],
    [chili(1.5, 0.22, 0x5aa52e),   [-1.0, -2.6, -1.5],     [0.2, -0.4, 2.3],    0.9,  0],
    [lime(),                       [2.85, 2.15, -1.9],     [1.15, 0, 0.4],      0.95, 0.12],
    [lime(),                       [-3.1, -1.9, -1.1],     [1.3, 0, -0.5],      0.8,  -0.1],
    [basil(),                      [-2.55, 2.35, 0.1],     [-0.4, 0.5, 0.7],    0.95, 0],
    [basil(),                      [3.55, 1.25, -0.4],     [-0.5, -0.6, -0.9],  0.85, 0],
    [basil(),                      [1.05, -3.05, 0.6],     [-0.7, 0.3, 2.0],    0.8,  0],
    [basil(),                      [-0.9, 0.95, -2.6],     [-0.3, 0.9, -0.4],   0.9,  0],
  ];
  const pieces: Piece[] = defs.map(([obj, home, rot, scale, spin], i) => {
    root.add(obj);
    return {
      obj, home, rot, scale, spin,
      phase: rand() * Math.PI * 2,
      target: new Vector3(),
      pos: new Vector3(home[0] * 3, home[1] * 3 - 2, -14 - rand() * 6),
      push: new Vector3(),
      born: 0.15 + i * 0.07,
    };
  });

  // Sesame seeds drifting through the whole scene.
  const SEEDS = 90;
  const seeds = new InstancedMesh(
    new SphereGeometry(0.02, 8, 6),
    new MeshStandardMaterial({ color: 0xd9bf7c, roughness: 0.6 }),
    SEEDS,
  );
  const seedData = Array.from({ length: SEEDS }, () => ({
    x: (rand() - 0.5) * 16, y: (rand() - 0.5) * 9, z: -6 + rand() * 6,
    speed: 0.05 + rand() * 0.12, phase: rand() * Math.PI * 2, tilt: rand() * Math.PI,
  }));
  seeds.frustumCulled = false;
  scene.add(seeds);

  // ── Layout ────────────────────────────────────────────────────────────────
  let viewW = 1;
  let viewH = 1;
  let portrait = false;
  let unit = 1; // overall scale of the pieces for this viewport
  let heroCx = 0; // centre of the free space beside the hero copy, in world units
  let active: Stage = 'hero';
  const heroCopy = document.querySelector<HTMLElement>('.hero-copy');

  const hash = (i: number, k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  function arrange(stage: Stage): void {
    const n = pieces.length;
    pieces.forEach((p, i) => {
      if (stage === 'hero') {
        // Desktop: cluster on the right, beside the headline. Phones: above it, squashed a little.
        const cx = portrait ? 0 : heroCx;
        const cy = portrait ? viewH * 0.2 : 0;
        p.target.set(cx + p.home[0] * unit, cy + p.home[1] * unit * (portrait ? 0.62 : 1), p.home[2] * unit);
        return;
      }
      const z = -1.6 + hash(i, 3) * 2.4;
      if (portrait) {
        // Bands above and below the centred text.
        const top = i % 2 === 0 ? 1 : -1;
        const k = Math.floor(i / 2);
        const cols = Math.ceil(n / 2);
        const x = MathUtils.lerp(-viewW / 2 + 0.25, viewW / 2 - 0.25, (k + 0.5) / cols) + (hash(i, 1) - 0.5) * 0.3;
        p.target.set(x, top * (viewH / 2 - 0.55 - hash(i, 2) * 0.75), z);
      } else if (stage === 'story') {
        // Two loose columns framing the quote.
        const side = i % 2 === 0 ? 1 : -1;
        const k = Math.floor(i / 2);
        const rows = Math.ceil(n / 2);
        const y = MathUtils.lerp(viewH * 0.43, -viewH * 0.43, (k + 0.5) / rows) + (hash(i, 1) - 0.5) * 0.4;
        // Zigzag between an outer and an inner lane so neighbours do not stack.
        p.target.set(side * (viewW / 2 - 0.5 - (k % 2) * Math.min(1.05, viewW * 0.09)), y, z);
      } else {
        // A wide ring around the phone number.
        const a = (i / n) * Math.PI * 2 + 0.35;
        const wobble = 0.86 + hash(i, 2) * 0.22;
        p.target.set(Math.cos(a) * viewW * 0.44 * wobble, Math.sin(a) * viewH * 0.41 * wobble, z);
      }
    });
  }

  function resize(): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    viewH = 2 * CAMERA_Z * Math.tan(MathUtils.degToRad(FOV / 2));
    viewW = viewH * camera.aspect;
    portrait = camera.aspect < 0.85;
    // On landscape screens the cluster fills whatever room the headline leaves on the right.
    const copyRight = heroCopy ? heroCopy.getBoundingClientRect().right : w * 0.45;
    heroCx = ((copyRight + w) / 2 / w - 0.5) * viewW;
    const room = ((w - copyRight) / w) * viewW;
    unit = portrait ? MathUtils.clamp(viewW / 6.6, 0.4, 0.75) : MathUtils.clamp(room / 5.7, 0.45, 1);
    arrange(active);
  }

  /** The stage with the most pixels on screen, and how far its centre is from the viewport centre. */
  function measure(): { stage: Stage; offset: number } | null {
    const vh = canvas.clientHeight;
    let best: { stage: Stage; offset: number } | null = null;
    let bestVisible = 0;
    for (const [stage, el] of stageEls) {
      const r = el.getBoundingClientRect();
      const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      if (visible > bestVisible) {
        bestVisible = visible;
        best = { stage, offset: -((r.top + r.height / 2 - vh / 2) / vh) * viewH };
      }
    }
    return best;
  }

  // ── Pointer ───────────────────────────────────────────────────────────────
  const pointer = { x: 0, y: 0, active: false };
  const look = { x: 0, y: 0 };
  if (matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      pointer.active = true;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; });
  }

  // ── Frame ─────────────────────────────────────────────────────────────────
  const dummy = new Object3D();
  const ndc = new Vector3();
  const away = new Vector3();
  let time = 0;
  let last = performance.now();
  let running = false;
  let raf = 0;
  let startedAt = 0;

  function frame(now: number): void {
    const m = measure();
    if (!m) {
      running = false; // nothing on screen: stop until the next scroll
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += reduceMotion ? 0 : dt;
    const settle = reduceMotion ? 1 : 1 - Math.exp(-3.2 * dt);

    if (m.stage !== active) {
      active = m.stage;
      arrange(active);
    }

    // The whole arrangement travels with its section; nearer pieces travel a little further.
    const drift = active === 'hero' ? MathUtils.clamp(m.offset / viewH, 0, 1) : 0;
    look.x += ((pointer.active ? pointer.x : 0) - look.x) * settle;
    look.y += ((pointer.active ? pointer.y : 0) - look.y) * settle;
    root.rotation.y = look.x * 0.1;
    root.rotation.x = -look.y * 0.07;

    for (const p of pieces) {
      p.pos.lerp(p.target, settle);
      // The entrance runs on wall-clock time, so a slow device still finishes it promptly.
      const born = reduceMotion ? 1 : MathUtils.smoothstep((now - startedAt) / 1000, p.born, p.born + 0.9);

      // Pieces lean away from the cursor.
      away.set(0, 0, 0);
      if (pointer.active) {
        ndc.copy(p.pos).applyMatrix4(root.matrixWorld).project(camera);
        const dx = (ndc.x - pointer.x) * camera.aspect;
        const dy = ndc.y - pointer.y;
        const d = Math.hypot(dx, dy);
        const reach = 0.42;
        if (d < reach) {
          const f = ((1 - d / reach) ** 2 * 0.55) / (d + 0.001);
          away.set(dx * f, dy * f, 0);
        }
      }
      p.push.lerp(away, settle * 1.4);

      const bob = Math.sin(time * 0.7 + p.phase) * 0.09 * unit;
      const spread = 1 + drift * 0.35;
      p.obj.position.set(
        p.pos.x * spread + p.push.x,
        p.pos.y * spread + bob + p.push.y + m.offset * (1 + p.pos.z * 0.07),
        p.pos.z,
      );
      p.obj.rotation.set(
        p.rot[0] + Math.sin(time * 0.45 + p.phase) * 0.14 + p.push.y * 0.6,
        p.rot[1] + time * p.spin + Math.sin(time * 0.3 + p.phase * 2) * (p.spin ? 0 : 0.2) - p.push.x * 0.6,
        p.rot[2] + Math.cos(time * 0.38 + p.phase) * 0.1,
      );
      p.obj.scale.setScalar(p.scale * unit * (active === 'hero' ? 1 : 0.9) * born);
    }

    for (let i = 0; i < SEEDS; i++) {
      const s = seedData[i];
      const y = ((((s.y + time * s.speed + m.offset * 0.5) % 9) + 13.5) % 9) - 4.5;
      dummy.position.set(s.x + Math.sin(time * 0.3 + s.phase) * 0.3, y, s.z);
      dummy.rotation.set(s.tilt + time * 0.4, s.phase, time * 0.25 + s.phase);
      dummy.scale.set(1, 0.55, 1.9);
      dummy.updateMatrix();
      seeds.setMatrixAt(i, dummy.matrix);
    }
    seeds.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
    if (reduceMotion) running = false;
    else raf = requestAnimationFrame(frame);
  }

  function wake(): void {
    if (running) return;
    running = true;
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  new ResizeObserver(() => { resize(); wake(); }).observe(canvas);
  window.addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; cancelAnimationFrame(raf); });
  canvas.addEventListener('webglcontextrestored', wake);

  resize();
  renderer.setClearColor(new Color(INK), 0);
  // Compile shaders before the first visible frame so the intro does not stutter.
  await renderer.compileAsync(scene, camera);
  startedAt = performance.now();
  wake();
}
