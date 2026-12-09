export type CardPhotoCrop = { x: number; y: number; zoom: number };
type Size = { width: number; height: number };

export const defaultCardPhotoCrop: CardPhotoCrop = { x: 0.5, y: 0.5, zoom: 1 };
export const maximumCardPhotoZoom = 2.5;

const percent = (value: number): `${number}%` => `${value * 100}%`;
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function cardPhotoPlacement({ x, y, zoom }: CardPhotoCrop) {
  return {
    size: percent(zoom),
    left: percent((1 - zoom) * x),
    top: percent((1 - zoom) * y),
    positionX: percent(x),
    positionY: percent(y),
  };
}

export function cardPhotoOverflow(frame: Size, image: Size, zoom: number) {
  const scale = Math.max(frame.width / image.width, frame.height / image.height) * zoom;
  return { width: Math.max(0, image.width * scale - frame.width), height: Math.max(0, image.height * scale - frame.height) };
}

export function moveCardPhoto(crop: CardPhotoCrop, overflow: Size, dx: number, dy: number): CardPhotoCrop {
  return {
    ...crop,
    x: overflow.width > 0.5 ? clamp(crop.x - dx / overflow.width) : crop.x,
    y: overflow.height > 0.5 ? clamp(crop.y - dy / overflow.height) : crop.y,
  };
}

export function restoreCardPhotoCrop(value: unknown): CardPhotoCrop {
  if (!value || typeof value !== 'object' || !('x' in value) || !('y' in value) || !('zoom' in value)) return defaultCardPhotoCrop;
  const { x, y, zoom } = value;
  if (typeof x !== 'number' || typeof y !== 'number' || typeof zoom !== 'number'
    || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(zoom)) return defaultCardPhotoCrop;
  return { x: clamp(x), y: clamp(y), zoom: clamp(zoom, 1, maximumCardPhotoZoom) };
}
