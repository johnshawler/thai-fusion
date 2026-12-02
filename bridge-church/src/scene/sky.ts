/** The sky dome with its sun, the stars that come out at night, and lanterns rising from the valley. */
import {
  AdditiveBlending,
  BackSide,
  Group,
  InstancedBufferAttribute,
  Mesh,
  MeshBasicNodeMaterial,
  SphereGeometry,
  Sprite,
  SpriteNodeMaterial,
} from 'three/webgpu';
import {
  color,
  dot,
  exp,
  float,
  fract,
  instancedBufferAttribute,
  max,
  mix,
  positionLocal,
  sin,
  smoothstep,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { U } from './look';
import { rng } from './noise';

/** Sky and stars travel with the camera, so they always read as infinitely far away. */
export function buildSky(): Group {
  const g = new Group();

  const dir = positionLocal.normalize();
  const h = dir.y;
  let c = mix(U.skyHorizon, U.skyMid, smoothstep(-0.02, 0.2, h));
  c = mix(c, U.skyTop, smoothstep(0.14, 0.72, h));
  const toward = max(dot(dir, U.sunDir), 0);
  // A wide warm band along the horizon on the sun side, a soft halo, and the disc itself.
  const sideways = max(dot(vec2(dir.x, dir.z).normalize(), vec2(U.sunDir.x, U.sunDir.z).normalize()), 0);
  const band = exp(max(h, 0).mul(-9)).mul(sideways.pow(3)).mul(0.35);
  const halo = toward.pow(9).mul(0.4).add(toward.pow(90).mul(0.9));
  const disc = smoothstep(0.99955, 0.99975, toward).mul(9);
  c = c.add(U.sun.mul(band.add(halo).add(disc)).mul(U.sunStrength));
  const skyMat = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false });
  skyMat.colorNode = c;
  const dome = new Mesh(new SphereGeometry(500, 48, 32), skyMat);
  dome.renderOrder = -2;
  g.add(dome);

  // Stars: one instanced sprite, a constant size on screen.
  const rand = rng(99);
  const COUNT = 900;
  const pos = new Float32Array(COUNT * 3);
  const info = new Float32Array(COUNT * 3); // size, phase, speed
  for (let i = 0; i < COUNT; i++) {
    const y = 0.03 + Math.pow(rand(), 0.8) * 0.97;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * r * 450, y * 450, Math.sin(a) * r * 450], i * 3);
    const big = rand() < 0.06;
    info.set([(big ? 2.6 : 1) * (0.0016 + rand() * 0.0022), rand() * 6.28, 0.6 + rand() * 2.4], i * 3);
  }
  const starPos = instancedBufferAttribute<'vec3'>(new InstancedBufferAttribute(pos, 3));
  const starInfo = instancedBufferAttribute<'vec3'>(new InstancedBufferAttribute(info, 3));
  const starMat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  starMat.sizeAttenuation = false;
  starMat.positionNode = starPos;
  starMat.scaleNode = starInfo.x;
  const twinkle = sin(U.time.mul(starInfo.z).add(starInfo.y)).mul(0.35).add(0.65);
  const fadeLow = smoothstep(10, 120, starPos.y);
  const dot2 = float(1).sub(uv().sub(0.5).length().mul(2)).max(0).pow(1.6);
  starMat.colorNode = color('#dfe6ff').mul(1.6);
  starMat.opacityNode = dot2.mul(twinkle).mul(fadeLow).mul(U.stars);
  const stars = new Sprite(starMat);
  stars.count = COUNT;
  stars.frustumCulled = false;
  stars.renderOrder = -1;
  g.add(stars);
  return g;
}

/** Warm lights drifting up out of the gorge: dust in the morning sun, lanterns by night. */
export function buildLanterns(): Sprite {
  const rand = rng(5);
  const COUNT = 320;
  const base = new Float32Array(COUNT * 3);
  const info = new Float32Array(COUNT * 4); // size, phase, rise speed, warmth
  for (let i = 0; i < COUNT; i++) {
    base.set([(rand() - 0.5) * 24, rand() * 11, -10 + rand() * 22], i * 3);
    info.set([0.05 + rand() ** 3 * 0.14, rand() * 6.28, 0.08 + rand() * 0.2, rand()], i * 4);
  }
  const b = instancedBufferAttribute<'vec3'>(new InstancedBufferAttribute(base, 3));
  const k = instancedBufferAttribute<'vec4'>(new InstancedBufferAttribute(info, 4));
  const t = U.time;
  // Rise and wrap around inside an 11-unit tall column, swaying as they go.
  const rise = fract(b.y.add(t.mul(k.z)).div(11));
  const y = rise.mul(11).sub(6.2);
  const sway = vec3(sin(t.mul(0.4).add(k.y)).mul(0.5), 0, sin(t.mul(0.33).add(k.y.mul(1.7))).mul(0.35));
  const mat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  mat.positionNode = vec3(b.x, y, b.z).add(sway);
  mat.scaleNode = k.x;
  const glow = float(1).sub(uv().sub(0.5).length().mul(2)).max(0).pow(2.2);
  const flicker = sin(t.mul(3.1).add(k.y.mul(5))).mul(0.15).add(0.85);
  // Fade in at the bottom and out at the top of the column.
  const life = smoothstep(0, 0.12, rise).mul(smoothstep(0.75, 1, rise).oneMinus());
  mat.colorNode = mix(color('#ffb661'), color('#ffe2a8'), k.w).mul(U.lights.mul(5).add(0.6));
  mat.opacityNode = glow.mul(flicker).mul(life).mul(U.lights.mul(0.9).add(0.1));
  const sprite = new Sprite(mat);
  sprite.count = COUNT;
  sprite.frustumCulled = false;
  sprite.renderOrder = 3;
  return sprite;
}
