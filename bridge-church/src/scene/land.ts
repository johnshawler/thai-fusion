/**
 * The valley: a forested gorge the bridge spans, a river under the mist, and layer after
 * layer of blue ridges fading into the distance, the way the hills look from Teays Valley.
 */
import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  type Node,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import {
  abs,
  attribute,
  cameraPosition,
  color,
  dot,
  exp,
  float,
  max,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalWorld,
  positionWorld,
  sin,
  smoothstep,
  vec3,
} from 'three/tsl';
import { U } from './look';
import { fbm, noise2, rng, smooth } from './noise';

export const DECK_Y = 0.35;
export const GORGE_HALF = 7;
export const GORGE_DEPTH = 7.5;

const M0 = Math.sin(0.4) * 2.2;
/** Where the river runs: x of the gorge centre for a given z. Zero at the bridge. */
export const meander = (z: number): number => Math.sin(z * 0.11 + 0.4) * 2.2 - M0 + Math.sin(z * 0.23) * 0.8;

/** Ground height at (x, z). */
export function height(x: number, z: number): number {
  const u = x - meander(z);
  const a = Math.min(Math.abs(u) / GORGE_HALF, 1);
  const wall = 1 - Math.pow(a, 2.2);
  const canyon = -GORGE_DEPTH * Math.pow(wall, 1.2);
  // Beyond the rim the land rolls gently upward, so the near hills frame the view.
  const out = Math.max(Math.abs(u) - GORGE_HALF, 0);
  const hills = out * 0.05 + Math.max(fbm(x * 0.07, z * 0.07 + 3.1), -0.15) * 1.8 * Math.min(out / 4, 1);
  // Level ground where the bridge lands.
  const landing = Math.exp(-(z * z) / 5) * (1 - smooth(3.5, 7, out));
  const rock = fbm(x * 0.4 + 7, z * 0.4, 3) * (0.12 + 0.35 * (1 - a) * (1 - landing));
  return canyon + (hills + 0.25 * fbm(x * 0.2, z * 0.2, 2)) * (1 - landing) + rock;
}

/** Colour uniforms are vec3s; this tells the type checker so they can be multiplied by colours. */
const asVec3 = (n: unknown) => n as Node<'vec3'>;

/** Distance haze shared by everything on land. */
const hazed = (c: Node<'vec3'>, density: number) => {
  const dist = cameraPosition.sub(positionWorld).length();
  return mix(c, U.haze, float(1).sub(exp(dist.mul(-density))));
};

function terrain(): Mesh {
  const geo = new PlaneGeometry(84, 66, 260, 200);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 14); // z from -19 to 47: the gorge runs toward and past the camera
  const pos = geo.attributes.position as BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();

  const n = normalWorld;
  const lit = max(dot(n, U.sunDir), 0).mul(U.sunStrength);
  const sky = n.y.mul(0.5).add(0.5);
  // Forest mottling, so slopes read as tree canopy rather than plastic.
  const mottle = mx_noise_float(positionWorld.mul(1.3)).mul(0.08).add(1);
  const base = mix(U.ridge, asVec3(U.ridge).mul(color('#5f7a62')).mul(2.2), 0.35).mul(mottle);
  const shaded = base.mul(sky.mul(0.6).add(0.55)).add(U.ambient.mul(sky.pow(3)).mul(0.06)).add(U.sun.mul(lit).mul(0.22));
  // Mist pools in the bottom of the gorge.
  const mist = smoothstep(-6.5, -2.2, positionWorld.y).oneMinus();
  const mat = new MeshBasicNodeMaterial();
  mat.colorNode = mix(hazed(shaded, 0.013), U.haze.mul(1.04), mist.mul(0.9));
  return new Mesh(geo, mat);
}

interface Layer {
  z: number;
  base: number;
  amp: number;
  freq: number;
  dip: number;
  dipWidth: number;
  /** 0 = as dark as the nearest land, 1 = nearly the colour of the horizon. */
  far: number;
}

const LAYERS: Layer[] = [
  { z: -21, base: 1.0, amp: 1.1, freq: 0.11, dip: 2.0, dipWidth: 7, far: 0.2 },
  { z: -30, base: 1.9, amp: 1.4, freq: 0.075, dip: 1.6, dipWidth: 10, far: 0.36 },
  { z: -42, base: 2.9, amp: 1.8, freq: 0.052, dip: 1.5, dipWidth: 13, far: 0.52 },
  { z: -58, base: 4.1, amp: 2.2, freq: 0.037, dip: 1.3, dipWidth: 17, far: 0.66 },
  { z: -80, base: 5.6, amp: 2.6, freq: 0.027, dip: 1.1, dipWidth: 22, far: 0.79 },
  { z: -112, base: 7.4, amp: 3.0, freq: 0.019, dip: 0.9, dipWidth: 28, far: 0.9 },
];

/** One ridge seen side-on: a strip whose top edge is the ridge line, falling into mist below. */
function ridge(l: Layer, seed: number): Mesh {
  const half = Math.abs(l.z) * 2.1 + 70;
  const segs = Math.round(half * 2 / (0.12 + l.far * 0.5));
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const tops = new Float32Array((segs + 1) * 2);
  const index: number[] = [];
  const centre = meander(l.z) * 0.6;
  for (let i = 0; i <= segs; i++) {
    const x = -half + (i / segs) * half * 2;
    const tree = (noise2(x * 2.6, seed) * 0.5 + noise2(x * 6.1, seed + 9) * 0.25) * 0.11 * (1 - l.far);
    const top =
      l.base +
      l.amp * fbm(x * l.freq + seed * 13.7, seed, 5) -
      l.dip * Math.exp(-(((x - centre) / l.dipWidth) ** 2)) +
      tree;
    positions.set([x, top, l.z, x, -30, l.z], i * 6);
    tops.set([top, top], i * 2);
    if (i < segs) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('aTop', new BufferAttribute(tops, 1));
  geo.setIndex(index);

  const depth = attribute('aTop', 'float').sub(positionWorld.y);
  const view = positionWorld.sub(cameraPosition).normalize();
  const towardSun = max(dot(view, U.sunDir), 0);
  const layer = mix(U.ridge, U.haze, l.far);
  // Valleys between ridges fill with haze; the sun side glows through it.
  const fill = smoothstep(0, 2.2 + l.far * 5, depth).pow(0.8).mul(0.78);
  const rim = exp(depth.mul(-16)).mul(0.22 * (1 - l.far * 0.6));
  const glow = towardSun.pow(10).mul(U.sunStrength).mul(0.5 * l.far + 0.12);
  const mat = new MeshBasicNodeMaterial({ side: DoubleSide });
  mat.colorNode = mix(layer, U.haze.mul(1.06), fill).add(U.sun.mul(rim.add(glow)).mul(U.sunStrength.add(0.15)));
  const mesh = new Mesh(geo, mat);
  mesh.renderOrder = -1;
  return mesh;
}

function trees(): InstancedMesh {
  const rand = rng(7);
  const geo = new ConeGeometry(0.24, 1, 5, 1);
  geo.translate(0, 0.5, 0);
  const n = normalWorld;
  const lit = max(dot(n, U.sunDir), 0).mul(U.sunStrength);
  const tint = attribute('aTint', 'float');
  const base = mix(U.ridge, asVec3(U.ridge).mul(color('#4d6a50')).mul(2.4), tint.mul(0.5).add(0.15));
  const shaded = base.mul(n.y.mul(0.3).add(0.75)).add(U.sun.mul(lit).mul(0.3)).add(U.ambient.mul(n.y.max(0).mul(0.05)));
  const mat = new MeshBasicNodeMaterial();
  const mist = smoothstep(-6.5, -2.6, positionWorld.y).oneMinus();
  mat.colorNode = mix(hazed(shaded, 0.013), U.haze, mist.mul(0.9));

  const spots: Matrix4[] = [];
  const tints: number[] = [];
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  const p = new Vector3();
  let tries = 0;
  while (spots.length < 6500 && tries++ < 40000) {
    const x = (rand() - 0.5) * 80;
    const z = -18.5 + rand() * 62;
    // Keep the road corridor and the view straight up the gorge clear.
    if (Math.abs(z) < 1.4 && Math.abs(x) < 22) continue;
    if (z > 8 && Math.abs(x - meander(z)) < 3 + (z - 8) * 0.25) continue;
    const y = height(x, z);
    if (y < -6.3) continue;
    // Trees grow in clumps.
    if (fbm(x * 0.25, z * 0.25 + 40, 2) < -0.12 + rand() * 0.1) continue;
    const h = 0.22 + rand() * rand() * 0.45;
    const w = 0.9 + rand() * 0.6;
    p.set(x, y - 0.06, z);
    s.set(w * h, h, w * h);
    q.identity();
    spots.push(m.compose(p, q, s).clone());
    tints.push(rand());
  }
  // Per-tree colour variation travels as an instanced attribute.
  geo.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(tints), 1));
  const mesh = new InstancedMesh(geo, mat, spots.length);
  spots.forEach((mat4, i) => mesh.setMatrixAt(i, mat4));
  mesh.computeBoundingSphere();
  return mesh;
}

function river(): Mesh {
  const segs = 160;
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const index: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const z = -19 + (i / segs) * 66;
    const cx = meander(z);
    const y = height(cx, z) + 0.12;
    positions.set([cx - 0.32, y, z, cx + 0.32, y, z], i * 6);
    if (i < segs) {
      const a = i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setIndex(index);
  const shimmer = sin(positionWorld.z.mul(3).add(U.time.mul(1.2))).mul(0.5).add(0.5).mul(0.25).add(0.85);
  const mat = new MeshBasicNodeMaterial();
  mat.colorNode = hazed(mix(U.haze, U.skyHorizon, 0.45).mul(shimmer).mul(0.85), 0.02);
  return new Mesh(geo, mat);
}

/** Slow-moving mist lying in the gorge. */
function mist(y: number, strength: number, seed: number): Mesh {
  const geo = new PlaneGeometry(40, 70, 1, 1);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 14);
  const p = positionWorld;
  const n = mx_fractal_noise_float(
    vec3(p.x.mul(0.16).add(U.time.mul(0.035)).add(seed), p.z.mul(0.09).sub(U.time.mul(0.02)), U.time.mul(0.015)),
    4,
    2.0,
    0.5,
    1.0,
  );
  const mat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  mat.colorNode = U.haze.mul(1.08).add(U.sun.mul(U.sunStrength).mul(0.05));
  // Fade out toward the far end so the sheet never shows an edge.
  const edge = smoothstep(-19, -10, p.z).mul(smoothstep(15, 20, abs(p.x)).oneMinus());
  mat.opacityNode = smoothstep(-0.35, 0.55, n).mul(strength).mul(edge);
  const mesh = new Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}

export function buildLand(): Group {
  const g = new Group();
  LAYERS.forEach((l, i) => g.add(ridge(l, i * 3 + 1)));
  g.add(terrain(), river(), trees(), mist(-4.6, 0.85, 0), mist(-3.1, 0.45, 11.3));
  return g;
}
