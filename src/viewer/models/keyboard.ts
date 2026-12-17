import {
  CanvasTexture,
  Color,
  Group,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type BufferGeometry,
} from 'three';
import { finish } from '../materials';
import { keycap, roundedBox, solid } from '../shapes';

type Key = [legend: string, size: number];

const letters = (legends: string): Key[] => [...legends].map((legend) => [legend, 1]);

const ROWS: Key[][] = [
  [['Esc', 1], ...letters('1234567890-='), ['Borrar', 2]],
  [['Tab', 1.5], ...letters('QWERTYUIOP[]'), ['\\', 1.5]],
  [['Mayús', 1.75], ...letters("ASDFGHJKL;'"), ['Intro', 2.25]],
  [['Shift', 2.25], ...letters('ZXCVBNM,./'), ['Shift', 2.75]],
  [
    ['Ctrl', 1.25],
    ['Fn', 1.25],
    ['Alt', 1.25],
    ['', 6.25],
    ['Alt', 1.25],
    ['Fn', 1.25],
    ['Menú', 1.25],
    ['Ctrl', 1.25],
  ],
];

const UNIT = 0.128;
const COLUMNS = 15;
const PIXELS = 128;
const KEY_BASE = 0.03;
const KEY_HEIGHT = 0.092;
const WIDTH = COLUMNS * UNIT;
const DEPTH = ROWS.length * UNIT;

const drawLegends = (): CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * PIXELS;
  canvas.height = ROWS.length * PIXELS;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.textBaseline = 'top';
  ROWS.forEach((row, index) => {
    let column = 0;
    for (const [legend, size] of row) {
      context.font = `600 ${legend.length > 1 ? 24 : 36}px sans-serif`;
      context.fillText(legend, (column + 0.24) * PIXELS, (index + 0.2) * PIXELS);
      column += size;
    }
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

const keyFace = (row: number, column: number, size: number): BufferGeometry => {
  const width = size * UNIT - 0.04;
  const face = new PlaneGeometry(width, UNIT - 0.04, 8, 1).rotateX(-Math.PI / 2);
  const position = face.attributes.position!;
  const uv = face.attributes.uv!;
  for (let index = 0; index < uv.count; index++) {
    const x = position.getX(index);
    const z = position.getZ(index);
    position.setY(index, 0.0006 - 0.011 * (1 - (x / ((size - 0.04) * UNIT * 0.5)) ** 2));
    uv.setXY(
      index,
      (column + size / 2 + x / UNIT) / COLUMNS,
      1 - (row + 0.5 + z / UNIT) / ROWS.length,
    );
  }
  face.computeVertexNormals();
  return face;
};

const slab = (width: number, depth: number, height: number, radius: number): BufferGeometry =>
  roundedBox(width, depth, height, radius, 0.01).rotateX(-Math.PI / 2);

export const createKeyboard = (color: string): Group => {
  const keyboard = new Group();
  const tone = (factor: number) => new Color(color).multiplyScalar(factor);
  const body = finish({
    color: tone(1.25),
    roughness: 0.4,
    metalness: 0.45,
    grain: 'fine',
    density: 7,
    bumpScale: 0.5,
  });
  const plate = finish({ color: '#0d0d10', roughness: 0.7 });
  const plastic = { roughness: 0.5, grain: 'fine', density: 8, bumpScale: 0.5 } as const;
  const keys = finish({ color, ...plastic });
  const accent = finish({ color: tone(0.5), ...plastic });
  const rubber = finish({ color: '#111113', roughness: 0.95 });
  const legends = new MeshStandardMaterial({
    map: drawLegends(),
    transparent: true,
    roughness: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  keyboard.add(
    solid(slab(WIDTH + 0.09, DEPTH + 0.09, 0.12, 0.03), body, [0, -0.06, 0]),
    solid(slab(WIDTH + 0.012, DEPTH + 0.012, 0.02, 0.012), plate, [0, 0.002, 0]),
    solid(roundedBox(0.1, 0.035, 0.02, 0.016, 0.003), plate, [-0.7, -0.05, -0.365]),
  );
  for (const side of [-1, 1]) {
    keyboard.add(
      solid(slab(WIDTH + 0.09, 0.036, 0.09, 0.012), body, [0, 0.025, side * (DEPTH / 2 + 0.027)]),
      solid(slab(0.036, DEPTH + 0.07, 0.09, 0.012), body, [side * (WIDTH / 2 + 0.027), 0.025, 0]),
      solid(slab(0.2, 0.05, 0.03, 0.02), rubber, [side * 0.8, -0.13, -0.25]),
      solid(slab(0.2, 0.05, 0.03, 0.02), rubber, [side * 0.8, -0.13, 0.25]),
    );
  }

  ROWS.forEach((row, index) => {
    let column = 0;
    const z = (index + 0.5) * UNIT - DEPTH / 2;
    for (const [legend, size] of row) {
      const x = (column + size / 2) * UNIT - WIDTH / 2;
      const material = size > 1 && legend ? accent : keys;
      keyboard.add(
        solid(keycap((size - 0.04) * UNIT, UNIT * 0.96, KEY_HEIGHT), material, [x, KEY_BASE, z]),
      );
      if (legend) {
        keyboard.add(solid(keyFace(index, column, size), legends, [x, KEY_BASE + KEY_HEIGHT, z]));
      }
      column += size;
    }
  });
  return keyboard;
};
