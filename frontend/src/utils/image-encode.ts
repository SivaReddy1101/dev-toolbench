/** Image file writers the browser lacks: BMP and ICO (Windows icon, PNG-compressed entries). */

/** 32-bit BMP (BGRA, with alpha) from RGBA pixels. */
export function encodeBmp(rgba: Uint8ClampedArray | Uint8Array, width: number, height: number): Uint8Array {
  const rowBytes = width * 4;
  const pixelBytes = rowBytes * height;
  const headerSize = 14 + 108; // file header + BITMAPV4HEADER (keeps alpha)
  const out = new Uint8Array(headerSize + pixelBytes);
  const v = new DataView(out.buffer);
  out[0] = 0x42; // B
  out[1] = 0x4d; // M
  v.setUint32(2, out.length, true);
  v.setUint32(10, headerSize, true);
  v.setUint32(14, 108, true);
  v.setInt32(18, width, true);
  v.setInt32(22, -height, true); // top-down rows
  v.setUint16(26, 1, true);
  v.setUint16(28, 32, true);
  v.setUint32(30, 3, true); // BI_BITFIELDS
  v.setUint32(34, pixelBytes, true);
  v.setInt32(38, 2835, true); // 72 dpi
  v.setInt32(42, 2835, true);
  v.setUint32(54, 0x00ff0000, true); // red mask
  v.setUint32(58, 0x0000ff00, true); // green
  v.setUint32(62, 0x000000ff, true); // blue
  v.setUint32(66, 0xff000000, true); // alpha
  v.setUint32(70, 0x57696e20, true); // 'Win ' colour space
  for (let i = 0, o = headerSize; i < width * height; i++, o += 4) {
    out[o] = rgba[i * 4 + 2];
    out[o + 1] = rgba[i * 4 + 1];
    out[o + 2] = rgba[i * 4];
    out[o + 3] = rgba[i * 4 + 3];
  }
  return out;
}

/** ICO file holding one PNG per size (supported by Windows Vista+ and all browsers). */
export function encodeIco(images: { size: number; png: Uint8Array }[]): Uint8Array {
  const count = images.length;
  const total = 6 + 16 * count + images.reduce((n, i) => n + i.png.length, 0);
  const out = new Uint8Array(total);
  const v = new DataView(out.buffer);
  v.setUint16(0, 0, true);
  v.setUint16(2, 1, true); // 1 = icon
  v.setUint16(4, count, true);
  let offset = 6 + 16 * count;
  images.forEach((img, i) => {
    const e = 6 + 16 * i;
    out[e] = img.size >= 256 ? 0 : img.size; // 0 means 256
    out[e + 1] = img.size >= 256 ? 0 : img.size;
    out[e + 2] = 0; // palette
    out[e + 3] = 0;
    v.setUint16(e + 4, 1, true); // planes
    v.setUint16(e + 6, 32, true); // bits per pixel
    v.setUint32(e + 8, img.png.length, true);
    v.setUint32(e + 12, offset, true);
    out.set(img.png, offset);
    offset += img.png.length;
  });
  return out;
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(async (b) => (b ? resolve(new Uint8Array(await b.arrayBuffer())) : reject(new Error('Could not make PNG'))), 'image/png'),
  );
}

/** Draw an image (or canvas) into a square canvas of `size`, keeping the aspect ratio (centred, padded). */
export function squareCanvas(src: CanvasImageSource & { width: number; height: number }, size: number, background = '', padPct = 0): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);
  }
  ctx.imageSmoothingQuality = 'high';
  const inner = size * (1 - (padPct / 100) * 2);
  const scale = Math.min(inner / src.width, inner / src.height);
  const w = src.width * scale;
  const h = src.height * scale;
  ctx.drawImage(src, (size - w) / 2, (size - h) / 2, w, h);
  return c;
}

/** Canvas → Blob in any supported format, including BMP and ICO. */
export async function canvasToBlobAny(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  if (type === 'image/bmp') {
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    return new Blob([encodeBmp(data, canvas.width, canvas.height) as BlobPart], { type });
  }
  if (type === 'image/x-icon') {
    const src = canvas.width > 256 || canvas.height > 256 || canvas.width !== canvas.height ? squareCanvas(canvas, Math.min(256, Math.max(canvas.width, canvas.height))) : canvas;
    return new Blob([encodeIco([{ size: src.width, png: await canvasToPng(src) }]) as BlobPart], { type });
  }
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), type, quality));
}
