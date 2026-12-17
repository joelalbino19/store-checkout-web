import {
  CylinderGeometry,
  Group,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { finish } from '../materials';
import { ribbon, roundedBox, roundedRect, solid, turned } from '../shapes';

export const SCREEN_IMAGE = '/images/products/pulse-screen.webp';

const STRAP_START = 0.62;
const RADIUS = { y: 0.86, z: 0.74 };

const strapPoint = (angle: number): Vector3 =>
  new Vector3(0, Math.sin(angle) * RADIUS.y, Math.cos(angle) * RADIUS.z - 0.7);

const onStrap = (object: Object3D, angle: number): Object3D => {
  object.position.copy(strapPoint(angle));
  object.rotation.x = -Math.atan2(Math.sin(angle) / RADIUS.y, Math.cos(angle) / RADIUS.z);
  return object;
};

const screenGeometry = (width: number, height: number): BufferGeometry => {
  const geometry = new ShapeGeometry(roundedRect(width, height, 0.25), 24);
  const position = geometry.attributes.position!;
  const uv = geometry.attributes.uv!;
  for (let index = 0; index < position.count; index++) {
    uv.setXY(index, position.getX(index) / width + 0.5, position.getY(index) / height + 0.5);
  }
  return geometry;
};

const createBuckle = (metal: Material): Group => {
  const buckle = new Group();
  for (const side of [-1, 1]) {
    buckle.add(
      solid(roundedBox(0.77, 0.045, 0.05, 0.02, 0.012), metal, [0, side * 0.11, 0.02]),
      solid(roundedBox(0.045, 0.265, 0.05, 0.02, 0.012), metal, [side * 0.362, 0, 0.02]),
    );
  }
  buckle.add(solid(roundedBox(0.045, 0.22, 0.03, 0.014, 0.008), metal, [0, 0, 0.04]));
  return buckle;
};

export const createWatch = (color: string, screen: Texture): Group => {
  const watch = new Group();
  screen.colorSpace = SRGBColorSpace;
  screen.anisotropy = 8;
  const strap = finish({
    color,
    roughness: 0.55,
    sheen: 0.25,
    sheenRoughness: 0.6,
    grain: 'fine',
    density: 5,
    bumpScale: 0.7,
  });
  const metal = finish({
    color: '#a9aaaf',
    roughness: 0.3,
    metalness: 1,
    grain: 'fine',
    density: 7,
    bumpScale: 0.25,
  });
  const polished = finish({ color: '#a2a3a8', roughness: 0.12, metalness: 1 });
  const steel = finish({ color: '#3a3a3e', roughness: 0.3, metalness: 1 });
  const dark = finish({ color: '#0b0b0d', roughness: 0.9 });
  const glass = finish({ color: '#050506', roughness: 0.05, clearcoat: 1 });
  const led = finish({ color: '#0c2c1c', emissive: '#1f9a5c' });
  const display = finish({
    color: '#000000',
    emissive: '#ffffff',
    emissiveMap: screen,
    roughness: 0.08,
    envMapIntensity: 0.35,
  });

  const sensor = turned(
    [
      [0.4, 0.12],
      [0.34, 0.2],
      [0, 0.2],
    ],
    0.03,
  ).rotateX(-Math.PI / 2);
  const crown = new CylinderGeometry(0.085, 0.085, 0.1, 48).rotateZ(Math.PI / 2);
  const ring = new TorusGeometry(0.07, 0.008, 12, 48).rotateY(Math.PI / 2);
  const band = ribbon({
    path: (progress) => strapPoint(STRAP_START + progress * (Math.PI - STRAP_START) * 2),
    side: new Vector3(1, 0, 0),
    width: (progress) => 0.64 + (progress * 2 - 1) ** 4 * 0.2,
    thickness: (progress) => 0.055 + (progress * 2 - 1) ** 8 * 0.04,
  });

  watch.add(
    solid(roundedBox(1.06, 1.28, 0.28, 0.28, 0.05), metal),
    solid(roundedBox(1.035, 1.255, 0.03, 0.272, 0.014), polished, [0, 0, 0.128]),
    solid(roundedBox(1, 1.22, 0.04, 0.26, 0.014), glass, [0, 0, 0.133]),
    solid(screenGeometry(0.98, 1.2), display, [0, 0, 0.1535]),
    solid(sensor, glass),
    solid(crown, metal, [0.57, 0.1, 0]),
    solid(ring, strap, [0.62, 0.1, 0]),
    solid(band, strap),
    onStrap(createBuckle(steel), 3.12),
  );
  const ridgeShape = roundedBox(0.07, 0.008, 0.01, 0.003, 0.002);
  for (let index = 0; index < 36; index++) {
    const angle = (index / 36) * Math.PI * 2;
    const ridge = solid(ridgeShape, polished);
    ridge.position.set(0.575, 0.1 + Math.sin(angle) * 0.086, Math.cos(angle) * 0.086);
    ridge.rotation.x = -angle;
    watch.add(ridge);
  }
  for (const y of [0.34, 0.22]) {
    watch.add(solid(new SphereGeometry(0.009, 12, 8), dark, [-0.53, y, 0]));
  }
  for (let index = 0; index < 4; index++) {
    const angle = (index * Math.PI) / 2;
    const position: [number, number, number] = [
      Math.cos(angle) * 0.09,
      Math.sin(angle) * 0.09,
      -0.2,
    ];
    watch.add(
      solid(new CylinderGeometry(0.032, 0.032, 0.01, 24).rotateX(Math.PI / 2), led, position),
    );
  }
  for (let index = 0; index < 7; index++) {
    const hole = solid(roundedBox(0.15, 0.05, 0.066, 0.024, 0.002), dark);
    watch.add(onStrap(hole, 3.5 + index * 0.17));
  }
  for (const angle of [2.42, 2.72]) {
    watch.add(onStrap(solid(roundedBox(0.72, 0.13, 0.13, 0.03, 0.02), strap), angle));
  }
  return watch;
};
