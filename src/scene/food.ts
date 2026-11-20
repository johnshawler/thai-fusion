/** Procedural models: everything on screen is built from three.js primitives and bent vertices. */
import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector2,
  type Material,
  type Texture,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as tex from './textures';

/** Runs `fn` over every vertex position, then rebuilds the normals. */
function warp(geo: BufferGeometry, fn: (x: number, y: number, z: number) => [number, number, number]): void {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = fn(pos.getX(i), pos.getY(i), pos.getZ(i));
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

const rice = (map: Texture) => new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: 0.82 });

function roll(side: Material, cap: Material, radius: number, height: number): Mesh {
  // Cylinder groups: 0 = side, 1 = top cap, 2 = bottom cap.
  return new Mesh(new CylinderGeometry(radius, radius, height, 56, 1), [side, cap, cap]);
}

/** Classic maki: nori outside. */
export function maki(filling: tex.Filling, seed: number): Mesh {
  const noriMap = tex.nori(seed);
  noriMap.repeat.set(3, 1);
  const side = new MeshStandardMaterial({ map: noriMap, bumpMap: noriMap, bumpScale: 1.2, roughness: 0.62, metalness: 0.05 });
  return roll(side, rice(tex.makiCap(filling, seed)), 0.5, 0.56);
}

/** Inside-out roll: rice outside, dressed with roe or sesame. */
export function uramaki(topping: 'tobiko' | 'sesame', seed: number): Mesh {
  return roll(rice(tex.riceSide(seed, topping)), rice(tex.uramakiCap(seed, topping)), 0.58, 0.54);
}

/** Nigiri: a hand-pressed rice pillow with a slice of fish draped over it. */
export function nigiri(kind: 'salmon' | 'tuna', seed: number): Group {
  const group = new Group();

  const body = new CapsuleGeometry(0.3, 0.72, 8, 24);
  body.rotateZ(Math.PI / 2);
  const riceMap = tex.riceBody(seed);
  riceMap.repeat.set(2, 1.2);
  warp(body, (x, y, z) => {
    // Lumpy, slightly flattened, like rice pressed by hand.
    const n = Math.sin(x * 21 + seed) * Math.sin(y * 27) * Math.sin(z * 23) * 0.014;
    return [x * (1 + n), y * 0.74 + n, z * (0.98 + n)];
  });
  group.add(new Mesh(body, rice(riceMap)));

  const slab = new BoxGeometry(1.62, 0.13, 0.7, 32, 2, 12);
  warp(slab, (x, y, z) => {
    const nx = x / 0.81;
    const nz = z / 0.35;
    const taper = 1 - 0.2 * Math.abs(nx) ** 3;
    return [x, y + 0.27 - 0.25 * Math.abs(nx) ** 2.2 - 0.09 * nz * nz, z * taper];
  });
  const map = tex.fish(kind);
  const flesh = new MeshPhysicalMaterial({
    map,
    roughness: 0.34,
    clearcoat: 0.75,
    clearcoatRoughness: 0.22,
    sheen: 0.4,
    sheenRoughness: 0.5,
  });
  group.add(new Mesh(slab, flesh));
  return group;
}

/** Thai chili: a lathed, tapered pod bent along its length, with a green cap and stem. */
export function chili(length: number, bend: number, color = 0xc4141c): Group {
  const group = new Group();
  const profile: Vector2[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const shoulder = 0.62 + 0.38 * Math.min(1, t / 0.09);
    profile.push(new Vector2(Math.max(0.0001, 0.17 * (1 - t) ** 0.55 * shoulder), -t * length));
  }
  // Welding the lathe seam lets the recomputed normals run smoothly all the way round.
  const lathe = new LatheGeometry(profile, 24);
  lathe.deleteAttribute('uv');
  lathe.deleteAttribute('normal');
  const pod = mergeVertices(lathe, 1e-4);
  const curve = (y: number) => bend * (y / length) ** 2 * length;
  warp(pod, (x, y, z) => [x + curve(y), y, z]);
  const skin = new MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  group.add(new Mesh(pod, skin));

  const green = new MeshStandardMaterial({ color: 0x4f8f2f, roughness: 0.55 });
  const cap = new Mesh(new SphereGeometry(0.125, 16, 10), green);
  cap.scale.set(1, 0.55, 1);
  group.add(cap);
  const stemGeo = new CylinderGeometry(0.028, 0.045, 0.42, 8, 6);
  stemGeo.translate(0, 0.21, 0);
  warp(stemGeo, (x, y, z) => [x - 0.6 * y * y, y, z]);
  group.add(new Mesh(stemGeo, green));

  // Centre the pod on the group origin so it rotates about its middle.
  for (const child of group.children) child.position.set(-curve(-length) / 2, length / 2, 0);
  return group;
}

/** A cut wheel of lime. */
export function lime(): Mesh {
  const rind = new MeshStandardMaterial({ color: 0x3c7a26, roughness: 0.5 });
  const flesh = new MeshPhysicalMaterial({ map: tex.limeCap(), roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  return new Mesh(new CylinderGeometry(0.6, 0.6, 0.085, 56, 1), [rind, flesh, flesh]);
}

/** Thai basil leaf: a plane pinched to a leaf outline and cupped. */
export function basil(): Mesh {
  const geo = new PlaneGeometry(1, 1.6, 12, 24);
  warp(geo, (x, y) => {
    const v = Math.min(1, Math.max(0, (y + 0.8) / 1.6)); // 0 at the stem, 1 at the tip
    const width = Math.max(0, Math.sin(Math.PI * v ** 0.82)) ** 0.72;
    const px = x * width * 0.92;
    return [px, y, 0.55 * px * px + 0.16 * Math.sin(v * Math.PI) - 0.1];
  });
  const mat = new MeshStandardMaterial({ map: tex.leaf(), roughness: 0.55, side: DoubleSide });
  return new Mesh(geo, mat);
}

/** A pair of lacquered chopsticks whose tips meet either side of the origin. */
export function chopsticks(grip: number): Group {
  const group = new Group();
  const wood = new MeshPhysicalMaterial({ color: 0xc79a5b, roughness: 0.48, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const band = new MeshStandardMaterial({ color: 0x1a0f0b, roughness: 0.35 });
  const length = 6.4;
  // Sticks are thicker at the hand end and taper to the tips.
  for (const side of [-1, 1]) {
    const stick = new Group();
    const geo = new CylinderGeometry(0.075, 0.034, length, 12);
    geo.translate(0, length / 2, 0);
    stick.add(new Mesh(geo, wood));
    for (const y of [0.34, 0.46]) {
      const ring = new Mesh(new CylinderGeometry(0.04, 0.039, 0.05, 12), band);
      ring.position.y = y;
      stick.add(ring);
    }
    stick.position.x = side * grip;
    stick.rotation.z = side * 0.085; // converge toward the hand
    group.add(stick);
  }
  return group;
}
