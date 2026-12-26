import { Box3, Euler, Vector3 } from 'three';
import type { Chapter } from '../core/state';

const { sin, cos, PI, pow, abs, sign } = Math;
const TAU = 2 * PI;
type Shape = {
  curve: (t: number) => number[];
  profile: (t: number) => number[];
  angle: [number, number, number];
};

// Each form is a closed sweep. A common vertex order keeps the surface continuous
// while moving from one chapter to another.
const shapes: Record<Chapter, Shape> = {
  overview: {
    curve: (t) => [2.08 * cos(2 * t) + 1.1 * cos(t), 2.08 * sin(2 * t) - 1.1 * sin(t), 1.1 * sin(3 * t)],
    profile: (t) => [0.78, 0.66, 2 * t + 0.47, 0.72],
    angle: [-0.085, 0.18, 0.89],
  },
  clerkbox: {
    curve: (t) => [1.61 * cos(t) - 0.26 * cos(3 * t), 1.61 * sin(t) + 0.26 * sin(3 * t), 0.37 * sin(4 * t)],
    profile: (t) => [0.56, 0.56, 2 * t, 0.36],
    angle: [-0.53, -0.48, -0.14],
  },
  joule: {
    curve: (t) => [1.43 * cos(t), 1.43 * sin(t), 0.66 * cos(3 * t)],
    profile: (t) => [0.88 + 0.14 * cos(3 * t), 0.22, 3 * t + 0.27, 0.58],
    angle: [0.46, 0.36, 0.8],
  },
  podforge: {
    curve: (t) => [1.82 * sin(t), 1.05 * sin(2 * t), 0.76 * cos(t)],
    profile: (t) => [0.45, 0.38, 2 * t + 0.4, 0.95],
    angle: [0.38, -0.16, 0.54],
  },
  search: {
    curve: (t) => [1.56 * cos(t), 1.56 * sin(t), 0.48 * sin(2 * t)],
    profile: (t) => [0.72, 0.27, t + 0.4, 0.5],
    angle: [0.22, -0.32, 0.72],
  },
  learn: {
    curve: (t) => [
      1.62 * cos(t) + 0.61 * cos(2 * t),
      1.62 * sin(t) - 0.61 * sin(2 * t),
      0.5 * sin(3 * t + 0.3),
    ],
    profile: (t) => [0.62, 0.35, 3 * t + 0.78, 0.45],
    angle: [-0.1, 0.44, 0.94],
  },
};

const rows = 288,
  sides = 64;
const spow = (x: number, power: number) => sign(x) * pow(abs(x), power);
export function form(id: Chapter) {
  const shape = shapes[id];
  const rotation = new Euler(...shape.angle);
  const curve = (t: number) => new Vector3(...shape.curve(t)).applyEuler(rotation);
  const centers = Array.from({ length: rows }, (_, i) => curve((TAU * i) / rows));
  const points: Vector3[] = [],
    bounds = new Box3();
  for (let i = 0; i < rows; i++) {
    const t = (TAU * i) / rows;
    const tangent = curve(t + 0.001)
      .sub(curve(t - 0.001))
      .normalize();
    const [w, h, twist, power] = shape.profile(t);
    const across = new Vector3(0, 0, 1)
      .applyEuler(rotation)
      .cross(tangent)
      .normalize()
      .applyAxisAngle(tangent, twist);
    const binormal = new Vector3().crossVectors(tangent, across);
    for (let j = 0; j < sides; j++) {
      const u = (TAU * j) / sides;
      const pt = centers[i]
        .clone()
        .addScaledVector(across, w * spow(cos(u), power))
        .addScaledVector(binormal, h * spow(sin(u), power));
      points.push(pt);
      bounds.expandByPoint(pt);
    }
  }
  const center = bounds.getCenter(new Vector3());
  const span = bounds.getSize(new Vector3());
  const scale = 1.69 / Math.max(span.x, span.y);
  const positions = new Float32Array(points.length * 3);
  const normals = new Float32Array(points.length * 3);
  const section = new Vector3(),
    length = new Vector3(),
    normal = new Vector3();
  for (let k = 0; k < points.length; k++) {
    const j = k % sides;
    const right = k - j + ((j + 1) % sides),
      left = k - j + ((j + sides - 1) % sides);
    section.subVectors(points[right], points[left]);
    length.subVectors(
      points[(k + sides) % points.length],
      points[(k + points.length - sides) % points.length],
    );
    normal
      .crossVectors(section, length)
      .normalize()
      .toArray(normals, k * 3);
    points[k]
      .clone()
      .sub(center)
      .multiplyScalar(scale)
      .toArray(positions, k * 3);
  }
  return { positions, normals };
}

export function surface() {
  const indices = new Uint16Array(rows * sides * 6);
  const cross = new Float32Array(rows * sides * 2);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides);
      const c = (a + sides) % (rows * sides),
        d = (b + sides) % (rows * sides);
      indices.set([a, b, c, c, b, d], a * 6);
      cross.set([cos((TAU * j) / sides), sin((TAU * j) / sides)], a * 2);
    }
  }
  return { indices, cross };
}
