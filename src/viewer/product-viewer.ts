import { Group, MathUtils, Mesh, TextureLoader, type Material, type Texture } from 'three';
import type { Product } from '../domain/types';
import { createHeadphones } from './models/headphones';
import { createKeyboard } from './models/keyboard';
import { createSpeaker } from './models/speaker';
import { createWatch, SCREEN_IMAGE } from './models/watch';
import { compact } from './shapes';
import { Studio } from './studio';

interface Presentation {
  create: (color: string) => Group | Promise<Group>;
  yaw: number;
  pitch: number;
  scale: number;
  center: [number, number, number];
  keyLight?: string;
  rimLight?: number;
}

const PRESENTATIONS: Record<string, Presentation> = {
  aura: {
    create: createHeadphones,
    yaw: 0.66,
    pitch: 0.14,
    scale: 0.98,
    center: [0, -0.02, 0],
    keyLight: '#ffd2ad',
    rimLight: 14,
  },
  pulse: {
    create: async (color) => createWatch(color, await new TextureLoader().loadAsync(SCREEN_IMAGE)),
    yaw: -0.62,
    pitch: 0.1,
    scale: 1.02,
    center: [0, 0, -0.6],
  },
  forma: { create: createKeyboard, yaw: 0.82, pitch: 0.95, scale: 1.05, center: [0, 0, 0] },
  eco: { create: createSpeaker, yaw: 0.12, pitch: 0.5, scale: 0.94, center: [0, 0, 0] },
};

const MAX_GLIDE = 0.05;

const release = (model: Group): void =>
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const material = part.material as Material & Record<string, Texture | null | undefined>;
    part.geometry.dispose();
    for (const name of ['map', 'bumpMap', 'emissiveMap']) material[name]?.dispose();
    material.dispose();
  });

export class ProductViewer {
  private readonly studio: Studio;
  private readonly turntable = new Group();
  private readonly speed = { yaw: 0, pitch: 0 };
  private shownModel = '';
  private object: Group | null = null;
  private frame = 0;
  private request = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.studio = new Studio(canvas);
    this.studio.scene.add(this.turntable);
    this.resize();
  }

  async show({ model, color }: Pick<Product, 'model' | 'color'>): Promise<void> {
    const presentation = PRESENTATIONS[model];
    if (!presentation) throw new Error(`Sin vista 3D: ${model}`);
    const request = ++this.request;
    const next = compact(await presentation.create(color.hex));
    if (request !== this.request) return release(next);

    if (this.object) {
      this.turntable.remove(this.object);
      release(this.object);
    }
    const { center, scale, yaw, pitch, keyLight = '#ffffff', rimLight = 0 } = presentation;
    next.position.set(...center).multiplyScalar(-scale);
    next.scale.setScalar(scale);
    this.turntable.add(next);
    this.object = next;
    if (this.shownModel !== model) {
      this.hold();
      this.turntable.rotation.set(pitch, yaw, 0);
      this.shownModel = model;
    }
    const { key, rim } = this.studio;
    key.color.set(keyLight);
    rim.color.set(color.hex).offsetHSL(-0.3, 0.2, -0.15);
    rim.intensity = rimLight;
    rim.visible = rimLight > 0;
    this.studio.render();
  }

  rotate(yaw: number, pitch: number): void {
    this.hold();
    Object.assign(this.speed, { yaw, pitch });
    this.turn();
  }

  glide(): void {
    this.frame = requestAnimationFrame(() => {
      this.speed.yaw = MathUtils.clamp(this.speed.yaw, -MAX_GLIDE, MAX_GLIDE) * 0.92;
      this.speed.pitch = MathUtils.clamp(this.speed.pitch, -MAX_GLIDE, MAX_GLIDE) * 0.8;
      if (Math.hypot(this.speed.yaw, this.speed.pitch) < 0.0005) return;
      this.turn();
      this.glide();
    });
  }

  hold(): void {
    cancelAnimationFrame(this.frame);
    Object.assign(this.speed, { yaw: 0, pitch: 0 });
  }

  resize(): void {
    this.studio.resize();
  }

  dispose(): void {
    this.request++;
    this.hold();
    if (this.object) release(this.object);
    this.studio.dispose();
  }

  private turn(): void {
    const { rotation } = this.turntable;
    rotation.y += this.speed.yaw;
    rotation.x = MathUtils.clamp(rotation.x + this.speed.pitch, -Math.PI / 2, Math.PI / 2);
    this.studio.render();
  }
}
