import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  RepeatWrapping,
  type MeshPhysicalMaterialParameters,
} from 'three';

const SIZE = 256;

const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
};

const toTexture = (height: (x: number, y: number) => number): DataTexture => {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let index = 0; index < SIZE * SIZE; index++) {
    const level = height(index % SIZE, Math.floor(index / SIZE)) * 255;
    data.set([level, level, level, 255], index * 4);
  }
  const texture = new DataTexture(data, SIZE, SIZE);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
};

const createFine = (): DataTexture => {
  const next = random(7);
  const noise = Float32Array.from({ length: SIZE * SIZE }, next);
  const at = (x: number, y: number) => noise[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)]!;
  return toTexture(
    (x, y) => at(x, y) * 0.4 + (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) * 0.15,
  );
};

const createLeather = (): DataTexture => {
  const cells = 22;
  const next = random(11);
  const points = Array.from({ length: cells * cells }, () => [next(), next()] as const);
  return toTexture((x, y) => {
    const column = (x / SIZE) * cells;
    const row = (y / SIZE) * cells;
    let nearest = 9;
    let second = 9;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cellX = Math.floor(column) + dx;
        const cellY = Math.floor(row) + dy;
        const [px, py] = points[((cellY + cells) % cells) * cells + ((cellX + cells) % cells)]!;
        const distance = Math.hypot(cellX + px - column, cellY + py - row);
        if (distance < nearest) [nearest, second] = [distance, nearest];
        else if (distance < second) second = distance;
      }
    }
    return Math.min(1, (second - nearest) * 2.4) ** 0.6;
  });
};

const GRAINS = { fine: createFine, leather: createLeather };
const cache = new Map<keyof typeof GRAINS, DataTexture>();

interface Finish extends MeshPhysicalMaterialParameters {
  grain?: keyof typeof GRAINS;
  density?: number;
}

export const finish = ({ grain, density = 1, ...parameters }: Finish): MeshPhysicalMaterial => {
  const material = new MeshPhysicalMaterial(parameters);
  if (!grain) return material;
  const texture = cache.get(grain) ?? GRAINS[grain]();
  cache.set(grain, texture);
  material.bumpMap = texture;
  material.userData = { density };
  return material;
};
