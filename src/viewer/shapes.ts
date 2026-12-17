import {
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  Path,
  Shape,
  SplineCurve,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

type Point = [number, number];

export const roundedRect = (width: number, height: number, radius: number): Shape => {
  const x = width / 2;
  const y = height / 2;
  const shape = new Shape();
  shape.moveTo(radius - x, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, radius - y);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(radius - x, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, radius - y);
  shape.quadraticCurveTo(-x, -y, radius - x, -y);
  return shape;
};

export const roundedBox = (
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevel = 0.02,
): BufferGeometry =>
  toCreasedNormals(
    new ExtrudeGeometry(
      roundedRect(width - bevel * 2, height - bevel * 2, Math.max(radius - bevel, 0.001)),
      {
        depth: depth - bevel * 2,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: bevel < 0.01 ? 3 : 4,
        curveSegments: radius < 0.05 ? 5 : 16,
      },
    ).translate(0, 0, bevel - depth / 2),
    0.6,
  );

export const turned = (profile: Point[], radius = 0.02, segments = 96): BufferGeometry => {
  const points = profile.map(([x, y]) => new Vector2(x, y));
  const path = new Path([points[0]!]);
  points.slice(1, -1).forEach((corner, index) => {
    const before = points[index]!;
    const after = points[index + 2]!;
    const reach = Math.min(radius, corner.distanceTo(before) / 2, corner.distanceTo(after) / 2);
    const toward = (target: Vector2) => target.clone().sub(corner).setLength(reach).add(corner);
    const start = toward(before);
    const end = toward(after);
    path.lineTo(start.x, start.y);
    path.quadraticCurveTo(corner.x, corner.y, end.x, end.y);
  });
  const last = points.at(-1)!;
  path.lineTo(last.x, last.y);
  return new LatheGeometry(path.getPoints(8), segments);
};

export const softTurned = (profile: Point[], segments = 96): BufferGeometry =>
  new LatheGeometry(
    new SplineCurve(profile.map(([x, y]) => new Vector2(x, y))).getPoints(64),
    segments,
  );

const stitch = (rings: Vector3[][]): BufferGeometry => {
  const size = rings[0]!.length;
  const indices: number[] = [];
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let index = 0; index < size; index++) {
      const current = ring * size + index;
      const next = ring * size + ((index + 1) % size);
      indices.push(current, next, current + size, next, next + size, current + size);
    }
  }
  const geometry = new BufferGeometry();
  const positions = rings.flat().flatMap((point) => point.toArray());
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

interface Ribbon {
  path: (progress: number) => Vector3;
  side: Vector3;
  width: (progress: number) => number;
  thickness: (progress: number) => number;
  tip?: number;
}

const SEGMENTS = 144;
const TIP_STEPS = 8;

const SECTION = Array.from({ length: 40 }, (_, index): Point => {
  const angle = (index / 40) * Math.PI * 2;
  const round = (value: number) => Math.sign(value) * Math.sqrt(Math.abs(value)) * 0.5;
  return [round(Math.cos(angle)), round(Math.sin(angle))];
});

export const ribbon = ({ path, side, width, thickness, tip = 0.001 }: Ribbon): BufferGeometry => {
  const cap = Array.from({ length: TIP_STEPS }, (_, step) => {
    const angle = (step / TIP_STEPS) * (Math.PI / 2);
    return { progress: tip * (1 - Math.cos(angle)), shrink: Math.sin(angle) };
  });
  const steps = [
    ...cap,
    ...Array.from({ length: SEGMENTS + 1 }, (_, step) => ({
      progress: tip + (step / SEGMENTS) * (1 - tip * 2),
      shrink: 1,
    })),
    ...cap.map(({ progress, shrink }) => ({ progress: 1 - progress, shrink })).reverse(),
  ];

  return stitch(
    steps.map(({ progress, shrink }) => {
      const center = path(progress);
      const tangent = path(Math.min(progress + 0.001, 1)).sub(path(Math.max(progress - 0.001, 0)));
      const normal = tangent.cross(side).normalize();
      const height = thickness(progress);
      const breadth = Math.max(width(progress) - height * (1 - shrink), 0) * (shrink && 1);
      return SECTION.map(([across, along]) =>
        center
          .clone()
          .addScaledVector(side, across * breadth)
          .addScaledVector(normal, along * height * shrink),
      );
    }),
  );
};

export const keycap = (width: number, depth: number, height: number): BufferGeometry => {
  const corner = 0.016;
  const steps = 5;
  const outline = (w: number, d: number, y: number, dish: number): Vector3[] =>
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].flatMap(([sx, sz], quadrant) =>
      Array.from({ length: steps }, (_, step) => {
        const angle = ((quadrant + step / (steps - 1)) * Math.PI) / 2;
        const radius = Math.min(corner, w / 2, d / 2);
        const x = sx! * (w / 2 - radius) + Math.cos(angle) * radius;
        const z = sz! * (d / 2 - radius) + Math.sin(angle) * radius;
        return new Vector3(x, y - dish * (1 - (x / (width / 2)) ** 2), z);
      }),
    );
  const taper = 0.034;
  const bevel = 0.007;
  const top = (scale: number) =>
    outline((width - taper) * scale, (depth - taper) * scale, height, 0.011);
  const shoulder = [0.2, 0.5, 0.8, 1].map((turn) => {
    const angle = (turn * Math.PI) / 2;
    const inset = taper - bevel * 2 + bevel * 2 * (1 - Math.cos(angle));
    return outline(
      width - inset,
      depth - inset,
      height - bevel + Math.sin(angle) * bevel,
      turn * 0.011,
    );
  });
  return stitch(
    [
      outline(width, depth, 0, 0),
      outline(width - 0.001, depth - 0.001, 0.006, 0),
      ...shoulder,
      top(0.8),
      top(0.5),
      top(0.2),
      top(0.001),
    ].map((ring) => ring.reverse()),
  );
};

export const solid = (
  geometry: BufferGeometry,
  material: Material,
  position: [number, number, number] = [0, 0, 0],
): Mesh => {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...position);
  return mesh;
};

const projectGrain = (geometry: BufferGeometry, density: number): void => {
  const position = geometry.attributes.position!;
  const uv = new Float32Array(position.count * 2);
  const corners = [new Vector3(), new Vector3(), new Vector3()] as const;
  const normal = new Vector3();
  for (let face = 0; face < position.count; face += 3) {
    corners.forEach((corner, index) => corner.fromBufferAttribute(position, face + index));
    normal.copy(corners[1]).sub(corners[0]).cross(corners[2].clone().sub(corners[0]));
    const [x, y, z] = normal.toArray().map(Math.abs) as [number, number, number];
    corners.forEach((corner, index) => {
      const [u, v] =
        x > y && x > z ? [corner.z, corner.y] : y > z ? [corner.x, corner.z] : [corner.x, corner.y];
      uv.set([u * density, v * density], (face + index) * 2);
    });
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
};

export const compact = (model: Group): Group => {
  const parts = new Map<Material, BufferGeometry[]>();
  model.updateMatrixWorld(true);
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const source = part.geometry as BufferGeometry;
    const geometry = (source.index ? source.toNonIndexed() : source.clone()).applyMatrix4(
      part.matrixWorld,
    );
    source.dispose();
    if (!geometry.attributes.uv) {
      const count = geometry.attributes.position!.count;
      geometry.setAttribute('uv', new Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    const material = part.material as Material;
    parts.set(material, [...(parts.get(material) ?? []), geometry]);
  });

  const result = new Group();
  for (const [material, geometries] of parts) {
    const geometry = mergeGeometries(geometries);
    geometries.forEach((piece) => piece.dispose());
    const density = material.userData.density as number | undefined;
    if (density) projectGrain(geometry, density);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    result.add(mesh);
  }
  return result;
};
