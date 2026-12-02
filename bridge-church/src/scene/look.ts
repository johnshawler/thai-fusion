/**
 * Time of day. The page scrolls from dawn (hero) through a bright morning and a golden
 * evening to a starry night (connect), and every material reads these shared uniforms.
 */
import { Color, MathUtils, Vector3 } from 'three/webgpu';
import { uniform } from 'three/tsl';

export interface Look {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  /** Air between the ridges; distant land fades into this. */
  haze: string;
  /** Nearest land, in shadow. */
  ridge: string;
  /** Light falling on upward-facing surfaces. */
  ambient: string;
  sun: string;
  /** Sun elevation and azimuth in radians (azimuth 0 = straight up the gorge). */
  sunElevation: number;
  sunAzimuth: number;
  sunStrength: number;
  stars: number;
  /** Lanterns and bridge lights. */
  lights: number;
  exposure: number;
}

export const LOOKS: Record<'dawn' | 'day' | 'golden' | 'night', Look> = {
  dawn: {
    skyTop: '#1d2459',
    skyMid: '#9a5c86',
    skyHorizon: '#ffb47e',
    haze: '#d0928a',
    ridge: '#1b1530',
    ambient: '#d8909a',
    sun: '#ffd2a0',
    sunElevation: 0.045,
    sunAzimuth: 0.04,
    sunStrength: 1,
    stars: 0.22,
    lights: 0.2,
    exposure: 1,
  },
  day: {
    skyTop: '#2f63ad',
    skyMid: '#77a5d8',
    skyHorizon: '#d9e6ee',
    haze: '#9db8d0',
    ridge: '#1f3142',
    ambient: '#c9dcea',
    sun: '#fff1da',
    sunElevation: 0.62,
    sunAzimuth: -0.5,
    sunStrength: 0.55,
    stars: 0,
    lights: 0.06,
    exposure: 1,
  },
  golden: {
    skyTop: '#2b2f72',
    skyMid: '#b05f7d',
    skyHorizon: '#ff9a52',
    haze: '#c8806c',
    ridge: '#21182d',
    ambient: '#e39a78',
    sun: '#ffbe73',
    sunElevation: 0.06,
    sunAzimuth: 0.1,
    sunStrength: 1.15,
    stars: 0.05,
    lights: 0.5,
    exposure: 1,
  },
  night: {
    skyTop: '#03061a',
    skyMid: '#0a1233',
    skyHorizon: '#1d2752',
    haze: '#18203f',
    ridge: '#05070f',
    ambient: '#2a3766',
    sun: '#9fb4ff',
    sunElevation: -0.2,
    sunAzimuth: 0.1,
    sunStrength: 0,
    stars: 1,
    lights: 1,
    exposure: 1.1,
  },
};

export type LookName = keyof typeof LOOKS;

const col = () => uniform(new Color());

/** Uniforms shared by every material in the scene. */
export const U = {
  time: uniform(0),
  skyTop: col(),
  skyMid: col(),
  skyHorizon: col(),
  haze: col(),
  ridge: col(),
  ambient: col(),
  sun: col(),
  sunDir: uniform(new Vector3(0, 0.05, -1)),
  sunStrength: uniform(1),
  stars: uniform(0),
  lights: uniform(0),
  /** 0 → 1 while the bridge assembles. */
  build: uniform(0),
  /** 0 → 1 as a ray of light runs along the finished deck. */
  pulse: uniform(0),
};

const tmpA = new Color();
const tmpB = new Color();

/** Blend two looks (t in [0, 1]) into the shared uniforms. Colours mix in linear space. */
export function applyLook(a: Look, b: Look, t: number): number {
  const c = (key: 'skyTop' | 'skyMid' | 'skyHorizon' | 'haze' | 'ridge' | 'ambient' | 'sun') =>
    U[key].value.copy(tmpA.set(a[key])).lerp(tmpB.set(b[key]), t);
  c('skyTop');
  c('skyMid');
  c('skyHorizon');
  c('haze');
  c('ridge');
  c('ambient');
  c('sun');
  const el = MathUtils.lerp(a.sunElevation, b.sunElevation, t);
  const az = MathUtils.lerp(a.sunAzimuth, b.sunAzimuth, t);
  U.sunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  U.sunStrength.value = MathUtils.lerp(a.sunStrength, b.sunStrength, t);
  U.stars.value = MathUtils.lerp(a.stars, b.stars, t);
  U.lights.value = MathUtils.lerp(a.lights, b.lights, t);
  return MathUtils.lerp(a.exposure, b.exposure, t);
}
