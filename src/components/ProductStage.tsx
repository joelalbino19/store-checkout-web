import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Product } from '../domain/types';
import type { ProductViewer } from '../viewer/product-viewer';
import { ProductImage } from './ProductImage';

const RADIANS_PER_PIXEL = 0.009;
const KEY_STEP = 0.16;
const PAUSE_IN_MS = 60;

const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};

export const ProductStage = ({ product }: { product: Product }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const loading = useRef<Promise<void>>(null);
  const viewer = useRef<ProductViewer>(null);
  const shown = useRef(product);
  const pointer = useRef<{ x: number; y: number; time: number }>(null);
  const [view, setView] = useState<'photo' | '3d' | 'unavailable'>('photo');
  const is3d = view === '3d';

  const load = () => {
    loading.current ??= import('../viewer/product-viewer')
      .then(({ ProductViewer }) => {
        if (!canvas.current) return;
        viewer.current = new ProductViewer(canvas.current);
        return viewer.current.show(shown.current);
      })
      .catch(() => setView('unavailable'));
    return loading.current;
  };

  const open = () =>
    load().then(() => setView((current) => (current === 'photo' ? '3d' : current)));

  const rotate = (yaw: number, pitch: number) => {
    if (!is3d) void open();
    viewer.current?.rotate(yaw, pitch);
  };

  useEffect(() => {
    const resize = () => viewer.current?.resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      viewer.current?.dispose();
      viewer.current = null;
      loading.current = null;
    };
  }, []);

  useEffect(() => {
    shown.current = product;
    viewer.current?.show(product).catch(() => setView('unavailable'));
  }, [product]);

  const hold = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    viewer.current?.hold();
  };

  const drag = ({ clientX: x, clientY: y, timeStamp: time }: PointerEvent) => {
    if (!pointer.current) return;
    const { x: lastX, y: lastY } = pointer.current;
    pointer.current = { x, y, time };
    rotate((x - lastX) * RADIANS_PER_PIXEL, (y - lastY) * RADIANS_PER_PIXEL);
  };

  const drop = ({ timeStamp }: PointerEvent) => {
    const isMoving = timeStamp - (pointer.current?.time ?? 0) < PAUSE_IN_MS;
    pointer.current = null;
    if (isMoving) viewer.current?.glide();
  };

  const turnWithKeys = (event: KeyboardEvent) => {
    const step = KEYS[event.key];
    if (!step) return;
    event.preventDefault();
    rotate(...step);
  };

  const name = `${product.name}, color ${product.color.name.toLowerCase()}`;

  return (
    <div className="relative w-full max-w-[min(100%,36dvh)] lg:max-w-[min(100%,74dvh)]">
      <div
        role="application"
        tabIndex={0}
        aria-label={`Vista de ${name}. Usa las flechas para girarlo.`}
        onPointerEnter={() => void load()}
        onPointerDown={hold}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
        onKeyDown={turnWithKeys}
        className="aspect-square cursor-grab touch-pan-y rounded-3xl select-none active:cursor-grabbing"
      >
        <ProductImage
          key={product.imageUrl}
          url={product.imageUrl}
          alt={name}
          sizes="(min-width: 64rem) min(50vw, 74dvh), 36dvh"
          isPriority
          className={`size-full ${is3d ? 'opacity-0' : 'animate-float'}`}
        />
        <canvas
          ref={canvas}
          aria-hidden
          className={`pointer-events-none absolute -inset-[12%] size-[124%] transition-opacity duration-200 ${is3d ? '' : 'opacity-0'}`}
        />
      </div>
      {view !== 'unavailable' && (
        <button
          type="button"
          onClick={() => (is3d ? setView('photo') : void open())}
          aria-label={is3d ? 'Ver la foto' : 'Girar el producto'}
          className="absolute -right-14 bottom-0 grid size-11 place-items-center rounded-full border border-line bg-white text-xs font-semibold lg:right-0"
        >
          {is3d ? 'Foto' : '360°'}
        </button>
      )}
    </div>
  );
};
