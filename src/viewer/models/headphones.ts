import { CylinderGeometry, Group, TorusGeometry, Vector3 } from 'three';
import { finish } from '../materials';
import { ribbon, roundedBox, softTurned, solid, turned } from '../shapes';

const HALF_WIDTH = 0.78;

const arc = (radius: number, reach: number) => (progress: number) => {
  const angle = Math.PI * (1 + reach - progress * (1 + reach * 2));
  const drop = Math.max(0, -Math.sin(angle)) * 0.25;
  return new Vector3(
    Math.cos(angle) * HALF_WIDTH * radius,
    0.13 + Math.sin(angle) * 0.83 * radius - drop,
    0,
  );
};

export const createHeadphones = (color: string): Group => {
  const headphones = new Group();
  const body = finish({
    color: '#2b2429',
    roughness: 0.44,
    clearcoat: 0.15,
    clearcoatRoughness: 0.5,
    grain: 'fine',
    density: 6,
    bumpScale: 0.6,
  });
  const padding = finish({
    color: '#2a2328',
    roughness: 0.62,
    grain: 'leather',
    density: 3,
    bumpScale: 0.6,
  });
  const metal = finish({ color: '#5d565c', roughness: 0.3, metalness: 1 });
  const dark = finish({ color: '#0b0a0b', roughness: 0.9 });
  const cushion = finish({
    color,
    roughness: 0.56,
    sheen: 0.4,
    sheenRoughness: 0.5,
    sheenColor: color,
    grain: 'leather',
    density: 2.6,
    bumpScale: 0.3,
  });

  const side = new Vector3(0, 0, 1);
  headphones.add(
    solid(
      ribbon({
        path: arc(1, 0.07),
        side,
        width: (progress) => 0.27 + Math.abs(progress * 2 - 1) ** 6 * 0.03,
        thickness: (progress) => 0.058 + Math.abs(progress * 2 - 1) ** 8 * 0.045,
        tip: 0.016,
      }),
      body,
    ),
    solid(
      ribbon({
        path: arc(0.952, -0.14),
        side,
        width: () => 0.215,
        thickness: (progress) => 0.02 + Math.sin(progress * Math.PI) ** 0.5 * 0.035,
        tip: 0.03,
      }),
      padding,
    ),
  );

  for (const direction of [-1, 1]) {
    const cup = new Group();
    const shell = turned(
      [
        [0, -0.07],
        [0.35, -0.07],
        [0.362, 0.0],
        [0.345, 0.055],
        [0.285, 0.085],
        [0.245, 0.185],
        [0.215, 0.2],
        [0, 0.2],
      ],
      0.016,
      128,
    );
    const pad = softTurned([
      [0.0, -0.105],
      [0.075, -0.113],
      [0.135, -0.14],
      [0.19, -0.195],
      [0.25, -0.225],
      [0.315, -0.215],
      [0.355, -0.16],
      [0.352, -0.1],
      [0.315, -0.066],
    ]);
    cup.add(
      solid(shell, body),
      solid(pad, cushion),
      solid(new TorusGeometry(0.343, 0.007, 10, 128).rotateX(Math.PI / 2), dark, [0, -0.078, 0]),
      solid(new TorusGeometry(0.2, 0.0035, 8, 96).rotateX(Math.PI / 2), metal, [0, 0.2, 0]),
      solid(new CylinderGeometry(0.008, 0.008, 0.01, 16), dark, [0.1, 0.197, 0.11]),
    );
    cup.rotation.z = -direction * (Math.PI / 2 + 0.07);
    cup.position.set(direction * HALF_WIDTH, -0.63, 0);

    const x = direction * (HALF_WIDTH - 0.012);
    const outer = x + direction * 0.02;
    headphones.add(
      cup,
      solid(roundedBox(0.036, 0.5, 0.15, 0.016, 0.007), metal, [x, -0.2, 0]),
      solid(roundedBox(0.062, 0.16, 0.185, 0.026, 0.012), body, [x, -0.31, 0]),
      solid(roundedBox(0.012, 0.1, 0.03, 0.005, 0.002), dark, [outer, -0.16, 0]),
    );
    for (const mark of [0, 1, 2]) {
      const notch = roundedBox(0.008, 0.005, 0.05, 0.002, 0.0015);
      headphones.add(solid(notch, dark, [x - direction * 0.018, -0.15 - mark * 0.03, 0]));
    }
  }
  return headphones;
};
