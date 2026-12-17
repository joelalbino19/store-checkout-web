import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Object3D, Scene, Vector2 } from 'three';
import { ProductStage } from '../src/components/ProductStage';
import type { Product } from '../src/domain/types';
import { ProductViewer } from '../src/viewer/product-viewer';
import { products } from './fake-api';

const mockRenderer = {
  shadowMap: {},
  setRenderTarget: jest.fn(),
  getDrawingBufferSize: (size: Vector2) => size.set(400, 400),
  setPixelRatio: jest.fn(),
  setSize: jest.fn(),
  render: jest.fn<void, [Scene]>(),
  dispose: jest.fn(),
};
const mockCreateRenderer = jest.fn(() => mockRenderer);

jest.mock('three', () => ({
  ...jest.requireActual<typeof import('three')>('three'),
  WebGLRenderer: function () {
    return mockCreateRenderer();
  },
  PMREMGenerator: class {
    fromScene = () => ({ texture: { dispose: jest.fn() } });
    dispose = jest.fn();
  },
  TextureLoader: class {
    loadAsync = async () => new (jest.requireActual<typeof import('three')>('three').Texture)();
  },
}));

const productOf = (model: string, hex = '#e0602f'): Product => ({
  ...products[0]!,
  model,
  color: { name: 'Naranja', hex },
});

const turntable = (): Object3D =>
  mockRenderer.render.mock.calls
    .flatMap(([scene]) => scene.children)
    .filter(({ type }) => type === 'Group')
    .at(-1)!;

const frames = new Map<number, FrameRequestCallback>();
let lastFrame = 0;

const playFrames = (limit = 500): number => {
  let played = 0;
  while (frames.size && played < limit) {
    const [id, frame] = frames.entries().next().value!;
    frames.delete(id);
    frame(0);
    played++;
  }
  return played;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockCreateRenderer.mockReturnValue(mockRenderer);
  frames.clear();
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => {
    frames.set(++lastFrame, frame);
    return lastFrame;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillText: jest.fn(),
  } as unknown as null);
  HTMLElement.prototype.setPointerCapture = jest.fn();
});

afterEach(() => jest.restoreAllMocks());

describe('ProductViewer', () => {
  it.each(['aura', 'pulse', 'forma', 'eco'])('builds a closed model of %s', async (model) => {
    const viewer = new ProductViewer(document.createElement('canvas'));
    await viewer.show(productOf(model));

    const { Box3, Vector3 } = jest.requireActual<typeof import('three')>('three');
    const size = new Box3().setFromObject(turntable().children[0]!).getSize(new Vector3());
    for (const length of size.toArray()) {
      expect(length).toBeGreaterThan(0.1);
      expect(length).toBeLessThan(2.6);
    }
    viewer.dispose();
    expect(mockRenderer.dispose).toHaveBeenCalled();
  });

  it('turns without limit sideways and stops at the top and bottom', async () => {
    const viewer = new ProductViewer(document.createElement('canvas'));
    await viewer.show(productOf('eco'));
    const start = turntable().rotation.y;

    viewer.rotate(20, 5);
    expect(turntable().rotation.y).toBeCloseTo(start + 20);
    expect(turntable().rotation.x).toBeCloseTo(Math.PI / 2);
    viewer.rotate(0, -9);
    expect(turntable().rotation.x).toBeCloseTo(-Math.PI / 2);
  });

  it('slows down until it stops', async () => {
    const viewer = new ProductViewer(document.createElement('canvas'));
    await viewer.show(productOf('eco'));
    viewer.rotate(1, 0);
    const released = turntable().rotation.y;
    viewer.glide();

    expect(playFrames()).toBeLessThan(300);
    expect(turntable().rotation.y).toBeGreaterThan(released);
    expect(turntable().rotation.y).toBeLessThan(released + 0.7);
  });

  it('refines the still image and then rests', async () => {
    const viewer = new ProductViewer(document.createElement('canvas'));
    await viewer.show(productOf('eco'));
    mockRenderer.render.mockClear();

    expect(playFrames()).toBeLessThan(60);
    expect(mockRenderer.render.mock.calls.length).toBeGreaterThan(40);
    expect(frames.size).toBe(0);
  });

  it('keeps the angle between colors and only shows the last one requested', async () => {
    const viewer = new ProductViewer(document.createElement('canvas'));
    await viewer.show(productOf('pulse'));
    viewer.rotate(1, 0);
    const angle = turntable().rotation.y;
    await Promise.all([
      viewer.show(productOf('pulse', '#111111')),
      viewer.show(productOf('pulse', '#26282c')),
    ]);

    expect(turntable().children).toHaveLength(1);
    expect(turntable().rotation.y).toBe(angle);
    await viewer.show(productOf('eco'));
    expect(turntable().rotation.y).not.toBe(angle);
  });
});

describe('ProductStage', () => {
  const stage = () => screen.getByRole('application');
  const pointer = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', x: number, time: number) => {
    const event = createEvent[type](stage());
    Object.defineProperties(event, {
      pointerId: { value: 1 },
      clientX: { value: x },
      clientY: { value: 0 },
      timeStamp: { value: time },
    });
    fireEvent(stage(), event);
  };

  it('starts with the photo in light formats and falls back when needed', () => {
    render(<ProductStage product={productOf('eco')} />);
    const photo = screen.getByRole('img');

    expect(photo).toHaveAttribute('srcset', expect.stringContaining('-480.avif 480w'));
    expect(mockCreateRenderer).not.toHaveBeenCalled();
    fireEvent.error(photo);
    expect(photo).not.toHaveAttribute('srcset');
    expect(photo).toHaveAttribute('src', products[0]!.imageUrl);
  });

  it('turns the product while dragging and returns to the photo', async () => {
    const { unmount } = render(<ProductStage product={productOf('eco')} />);
    fireEvent.pointerEnter(stage());
    await waitFor(() => expect(turntable()?.children).toHaveLength(1));
    const start = turntable().rotation.y;

    pointer('pointerMove', 50, 1);
    expect(turntable().rotation.y).toBe(start);
    pointer('pointerDown', 0, 10);
    pointer('pointerMove', 100, 20);
    expect(turntable().rotation.y).toBeCloseTo(start + 0.9);
    pointer('pointerUp', 100, 500);
    const stopped = turntable().rotation.y;
    playFrames();
    expect(turntable().rotation.y).toBe(stopped);

    pointer('pointerDown', 0, 600);
    pointer('pointerMove', 100, 610);
    pointer('pointerUp', 100, 620);
    const released = turntable().rotation.y;
    playFrames();
    expect(turntable().rotation.y).toBeGreaterThan(released);

    fireEvent(window, new Event('resize'));
    expect(mockRenderer.setSize).toHaveBeenCalledTimes(2);
    fireEvent.click(await screen.findByRole('button', { name: 'Ver la foto' }));
    expect(screen.getByRole('button', { name: 'Girar el producto' })).toBeVisible();
    unmount();
    expect(mockRenderer.dispose).toHaveBeenCalled();
  });

  it('works with the keyboard and follows the selected color', async () => {
    const { rerender } = render(<ProductStage product={productOf('eco')} />);
    fireEvent.keyDown(stage(), { key: 'a' });
    expect(mockCreateRenderer).not.toHaveBeenCalled();
    fireEvent.keyDown(stage(), { key: 'ArrowRight' });
    await screen.findByRole('button', { name: 'Ver la foto' });

    const before = turntable().rotation.y;
    fireEvent.keyDown(stage(), { key: 'ArrowRight' });
    expect(turntable().rotation.y).toBeGreaterThan(before);

    const shown = turntable().children[0];
    rerender(<ProductStage product={productOf('eco', '#e4e4e2')} />);
    await waitFor(() => expect(turntable().children[0]).not.toBe(shown));
  });

  it.each([
    ['the browser has no WebGL', 'eco'],
    ['the product has no model', 'otro'],
  ])('keeps the photo when %s', async (_reason, model) => {
    if (model === 'eco') {
      mockCreateRenderer.mockImplementation(() => {
        throw new Error('WebGL');
      });
    }
    render(<ProductStage product={productOf(model)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Girar el producto' }));

    await waitFor(() => expect(screen.queryByRole('button')).not.toBeInTheDocument());
    expect(screen.getByRole('img')).toBeVisible();
  });
});
