import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Path,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import { finish } from '../materials';
import { roundedBox, solid, turned } from '../shapes';

const RINGS = 10;
const HOLES_PER_RING = 44;
const TOP = 0.48;
const GRILLE_RADIUS = 0.955;
const HOLE_DEPTH = 0.045;

const HOLES = Array.from({ length: RINGS * HOLES_PER_RING }, (_, index) => {
  const ring = Math.floor(index / HOLES_PER_RING);
  const angle = ((index % HOLES_PER_RING) + ring * 0.5) * ((Math.PI * 2) / HOLES_PER_RING);
  const distance = 0.262 + ring * 0.07 - (RINGS - ring) ** 2 * 0.0002;
  return {
    x: Math.cos(angle) * distance,
    z: Math.sin(angle) * distance,
    radius: 0.0125 + ring * 0.0012,
  };
});

const circle = (x: number, y: number, radius: number, segments: number): Vector2[] =>
  Array.from({ length: segments }, (_, index) => {
    const angle = (index / segments) * Math.PI * 2;
    return new Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  });

const createGrille = (): ShapeGeometry => {
  const grille = new Shape(circle(0, 0, GRILLE_RADIUS, 192));
  grille.holes = HOLES.map(({ x, z, radius }) => new Path(circle(x, -z, radius, 16)));
  return new ShapeGeometry(grille);
};

export const createSpeaker = (color: string): Group => {
  const speaker = new Group();
  const shell = finish({
    color: new Color(color).multiplyScalar(0.66),
    roughness: 0.52,
    grain: 'fine',
    density: 5,
    bumpScale: 0.5,
  });
  const wall = finish({
    color: new Color(color).multiplyScalar(0.5),
    roughness: 0.8,
    side: DoubleSide,
  });
  const dark = finish({ color: '#0c0c0d', roughness: 0.95 });
  const rubber = finish({
    color: '#1d1d1f',
    roughness: 0.85,
    grain: 'fine',
    density: 4,
    bumpScale: 1.5,
  });

  const body = turned(
    [
      [0, -TOP],
      [0.975, -TOP],
      [1, TOP],
      [GRILLE_RADIUS, TOP],
      [GRILLE_RADIUS - 0.001, TOP],
    ],
    0.035,
    192,
  );
  const base = turned(
    [
      [0, -0.53],
      [0.85, -0.53],
      [0.88, -0.47],
    ],
    0.02,
  );
  const label = turned(
    [
      [0.5, -0.529],
      [0.5, -0.534],
      [0.485, -0.534],
      [0.485, -0.529],
    ],
    0.001,
  );
  const cap = turned(
    [
      [0.208, TOP - 0.01],
      [0.206, TOP + 0.008],
      [0, TOP + 0.011],
    ],
    0.012,
  );

  speaker.add(
    solid(body, shell),
    solid(createGrille().rotateX(-Math.PI / 2), shell, [0, TOP, 0]),
    solid(cap, shell),
    solid(base, rubber),
    solid(label, dark),
    solid(new CylinderGeometry(0.94, 0.94, 0.01, 64), dark, [0, TOP - HOLE_DEPTH - 0.005, 0]),
    solid(roundedBox(0.038, 0.11, 0.03, 0.018, 0.004), dark, [0, -0.33, 0.974]),
    solid(roundedBox(0.2, 0.085, 0.03, 0.04, 0.006), wall, [0, -0.33, -0.968]),
    solid(roundedBox(0.15, 0.05, 0.03, 0.024, 0.004), dark, [0, -0.33, -0.975]),
  );
  for (const { x, z, radius } of HOLES) {
    const tube = new CylinderGeometry(radius, radius, HOLE_DEPTH, 16, 1, true);
    speaker.add(solid(tube, wall, [x, TOP - HOLE_DEPTH / 2, z]));
  }
  return speaker;
};
