/**
 * A steel deck-arch bridge across the gorge, built from a few hundred beams.
 *
 * Every beam carries its own resting centre and a delay. As `U.build` runs from 0 to 1
 * the beams drop into place: piers at both ends first, then the two halves of the arch
 * climbing toward each other, then the deck, which closes the gap last, in the middle.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshBasicNodeMaterial, Quaternion, Vector3 } from 'three/webgpu';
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
  normalWorld,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  vec3,
} from 'three/tsl';
import { U } from './look';
import { DECK_Y, height } from './land';

const HALF = 10.6; // half the deck length
const RIB_Z = 0.42; // the two arch ribs and deck trusses sit at ±RIB_Z
const TRUSS = 0.5; // depth of the deck truss
const SPRING_Y = -3.0; // where the arch meets the gorge walls
const BAY = 0.75;

class Builder {
  positions: number[] = [];
  normals: number[] = [];
  centres: number[] = [];
  delays: number[] = [];
  index: number[] = [];
  private box = new BoxGeometry(1, 1, 1);
  private m = new Matrix4();
  private q = new Quaternion();
  private v = new Vector3();
  private n = new Vector3();
  private dir = new Vector3();
  private static X = new Vector3(1, 0, 0);

  /** A beam from a to b with a w × h cross-section. */
  beam(a: Vector3, b: Vector3, w: number, h: number, delay: number): void {
    this.dir.subVectors(b, a);
    const len = this.dir.length();
    if (len < 0.02) return;
    this.dir.divideScalar(len);
    this.q.setFromUnitVectors(Builder.X, this.dir);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    this.m.compose(mid, this.q, new Vector3(len + w * 0.6, h, w));
    this.add(mid, delay);
  }

  /** An axis-aligned block centred at c. */
  block(c: Vector3, size: Vector3, delay: number): void {
    this.m.compose(c, this.q.identity(), size);
    this.add(c, delay);
  }

  private add(centre: Vector3, delay: number): void {
    const base = this.positions.length / 3;
    const p = this.box.attributes.position;
    const nrm = this.box.attributes.normal;
    const normalMatrix = new Matrix4().extractRotation(this.m);
    for (let i = 0; i < p.count; i++) {
      this.v.fromBufferAttribute(p, i).applyMatrix4(this.m);
      this.n.fromBufferAttribute(nrm, i).applyMatrix4(normalMatrix).normalize();
      this.positions.push(this.v.x, this.v.y, this.v.z);
      this.normals.push(this.n.x, this.n.y, this.n.z);
      this.centres.push(centre.x, centre.y, centre.z);
      this.delays.push(delay);
    }
    for (const i of this.box.index!.array) this.index.push(base + i);
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    g.setAttribute('aCentre', new BufferAttribute(new Float32Array(this.centres), 3));
    g.setAttribute('aDelay', new BufferAttribute(new Float32Array(this.delays), 1));
    g.setIndex(this.index);
    g.computeBoundingSphere();
    return g;
  }
}

/** x where the gorge wall reaches the arch springing height. */
function springX(): number {
  let lo = 0;
  let hi = 7;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const y = (height(mid, RIB_Z) + height(mid, -RIB_Z)) / 2;
    if (y < SPRING_Y) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2 + 0.15; // bed the feet slightly into the rock
}

/** Delay for a deck member at x: the ends go down first, the middle closes the gap last. */
const deckDelay = (x: number) => 0.36 + (1 - Math.abs(x) / HALF) * 0.5;

export function buildBridge(): Group {
  const steel = new Builder();
  const lamps = new Builder();
  const xs = springX();
  const crown = DECK_Y - TRUSS - 0.05;
  const archY = (x: number) => SPRING_Y + (crown - SPRING_Y) * (1 - (x / xs) ** 2);
  const archDelay = (x: number) => 0.06 + (1 - Math.abs(x) / xs) * 0.46;
  const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

  // ── Arch: two ribs, laced together ─────────────────────────────────────────
  const N = 30;
  for (const z of [-RIB_Z, RIB_Z]) {
    for (let i = 0; i < N; i++) {
      const x0 = -xs + (i / N) * xs * 2;
      const x1 = -xs + ((i + 1) / N) * xs * 2;
      steel.beam(V(x0, archY(x0), z), V(x1, archY(x1), z), 0.16, 0.3, archDelay((x0 + x1) / 2));
    }
  }
  for (let i = 1; i < N; i++) {
    const x = -xs + (i / N) * xs * 2;
    const y = archY(x);
    const d = archDelay(x) + 0.03;
    steel.beam(V(x, y, -RIB_Z), V(x, y, RIB_Z), 0.07, 0.07, d);
    if (i < N - 1) {
      const xn = -xs + ((i + 1) / N) * xs * 2;
      const zs = i % 2 ? 1 : -1;
      steel.beam(V(x, y + 0.1, -RIB_Z * zs), V(xn, archY(xn) + 0.1, RIB_Z * zs), 0.04, 0.04, d + 0.02);
    }
  }
  // Concrete footings where the arch meets the rock, reaching down to the lowest ground under them.
  for (const s of [-1, 1]) {
    const x = s * (xs + 0.1);
    let ground = SPRING_Y;
    for (const dx of [-0.35, 0, 0.35]) for (const z of [-0.62, 0, 0.62]) ground = Math.min(ground, height(x + dx, z));
    const top = SPRING_Y + 0.12;
    const bottom = ground - 0.5;
    steel.block(V(x, (top + bottom) / 2, 0), V(0.7, top - bottom, 1.25), 0.02);
  }

  // ── Columns: piers on land, spandrel posts on the arch ────────────────────
  const bottom = DECK_Y - TRUSS;
  for (let x = -HALF + BAY; x < HALF - 0.01; x += BAY * 2) {
    const onArch = Math.abs(x) < xs - 0.2;
    for (const z of [-RIB_Z, RIB_Z]) {
      const foot = onArch ? archY(x) + 0.12 : height(x, z) - 0.4;
      if (bottom - foot < 0.12) continue;
      const d = onArch ? archDelay(x) + 0.1 : (1 - Math.abs(x) / HALF) * 0.3;
      steel.beam(V(x, foot, z), V(x, bottom, z), 0.11, 0.11, d);
    }
    // Cross-bracing between the pair of columns.
    const top = bottom - 0.15;
    const foot = onArch ? archY(x) + 0.2 : Math.max(height(x, RIB_Z), height(x, -RIB_Z));
    if (top - foot > 0.6) {
      const d = (onArch ? archDelay(x) + 0.12 : (1 - Math.abs(x) / HALF) * 0.3) + 0.02;
      steel.beam(V(x, foot, -RIB_Z), V(x, top, RIB_Z), 0.04, 0.04, d);
      steel.beam(V(x, foot, RIB_Z), V(x, top, -RIB_Z), 0.04, 0.04, d);
    }
  }

  // ── Deck: a Warren truss under the roadway, closed in the middle last ─────
  const bays = Math.round((HALF * 2) / BAY);
  for (let i = 0; i < bays; i++) {
    const x0 = -HALF + i * BAY;
    const x1 = x0 + BAY;
    const xm = (x0 + x1) / 2;
    const d = deckDelay(xm);
    for (const z of [-RIB_Z, RIB_Z]) {
      steel.beam(V(x0, DECK_Y - 0.05, z), V(x1, DECK_Y - 0.05, z), 0.1, 0.1, d);
      steel.beam(V(x0, bottom, z), V(x1, bottom, z), 0.1, 0.1, d);
      const up = i % 2 === 0;
      steel.beam(V(x0, up ? bottom : DECK_Y - 0.05, z), V(x1, up ? DECK_Y - 0.05 : bottom, z), 0.06, 0.06, d + 0.01);
      // Railing.
      steel.beam(V(x0, DECK_Y + 0.17, z * 1.06), V(x1, DECK_Y + 0.17, z * 1.06), 0.03, 0.03, d + 0.03);
      steel.beam(V(x0, DECK_Y, z * 1.06), V(x0, DECK_Y + 0.17, z * 1.06), 0.025, 0.025, d + 0.03);
      lamps.block(V(xm, DECK_Y + 0.22, z * 1.06), V(0.05, 0.05, 0.05), d + 0.05);
    }
    steel.beam(V(xm, bottom, -RIB_Z), V(xm, bottom, RIB_Z), 0.05, 0.05, d);
    // Roadway slab.
    steel.block(V(xm, DECK_Y + 0.02, 0), V(BAY + 0.01, 0.06, RIB_Z * 2 + 0.3), d + 0.02);
  }
  // Abutments where the road meets the land.
  for (const s of [-1, 1]) {
    const x = s * (HALF + 0.35);
    const ground = Math.min(height(x, -0.5), height(x, 0.5));
    steel.block(V(x, (DECK_Y + ground - 0.6) / 2, 0), V(0.9, DECK_Y - ground + 0.6, 1.4), 0);
  }

  const group = new Group();
  group.add(new Mesh(steel.geometry(), steelMaterial()), new Mesh(lamps.geometry(), lampMaterial()));
  return group;
}

/** Grows a beam from nothing at its centre and lowers it into place. */
function assemble() {
  const centre = attribute('aCentre', 'vec3');
  const delay = attribute('aDelay', 'float');
  const grow = smoothstep(delay, delay.add(0.13), U.build);
  return { grow, position: mix(centre, positionLocal, grow).add(vec3(0, grow.oneMinus().mul(0.9), 0)) };
}

function steelMaterial(): MeshBasicNodeMaterial {
  const { position } = assemble();
  const centre = attribute('aCentre', 'vec3');
  const n = normalWorld;
  const view = cameraPosition.sub(positionWorld).normalize();
  // Weathering steel: deep rust brown, lit warmly from the sun and coolly from the sky.
  const rust = color('#5a3426');
  const sky = n.y.mul(0.5).add(0.5);
  const ambient = mix(U.ridge.mul(1.4), U.ambient.mul(0.55), sky.pow(2));
  const lit = max(dot(n, U.sunDir), 0).mul(U.sunStrength);
  const rim = float(1).sub(abs(dot(n, view))).pow(3).mul(U.sunStrength).mul(0.55);
  let c = ambient.mul(1.6).add(U.sun.mul(lit).mul(0.9)).mul(rust).add(U.sun.mul(rim).mul(0.35));
  // A ray of light runs in from both ends and meets in the middle when the gap is closed.
  const front = mix(float(HALF), float(-0.6), U.pulse);
  const pulse = exp(abs(centre.x).sub(front).mul(1.8).pow(2).negate()).mul(sin(U.pulse.mul(Math.PI)));
  c = c.add(color('#ffcf8a').mul(pulse).mul(6));
  const dist = cameraPosition.sub(positionWorld).length();
  const mat = new MeshBasicNodeMaterial();
  mat.positionNode = position;
  mat.colorNode = mix(c, U.haze, float(1).sub(exp(dist.mul(-0.011))).mul(0.85));
  return mat;
}

function lampMaterial(): MeshBasicNodeMaterial {
  const { position, grow } = assemble();
  const flicker = sin(U.time.mul(2.3).add(attribute('aCentre', 'vec3').x.mul(3.1))).mul(0.08).add(0.92);
  const mat = new MeshBasicNodeMaterial();
  mat.positionNode = position;
  mat.colorNode = color('#ffc16e').mul(U.lights.mul(U.lights).mul(14).add(0.25)).mul(flicker).mul(grow);
  return mat;
}
