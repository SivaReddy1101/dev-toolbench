/**
 * Minimal PDF writer: one greyscale image per page, Flate-compressed. Enough for label
 * previews (crisp black-and-white output, exact page size) without a PDF library.
 */
import { zlibSync } from 'fflate';

export interface PdfImagePage {
  /** 8-bit greyscale pixels, row by row. */
  gray: Uint8Array;
  pixelWidth: number;
  pixelHeight: number;
  /** Page size in points (1/72 inch). */
  pageWidthPt: number;
  pageHeightPt: number;
}

export function canvasToGray(canvas: HTMLCanvasElement): Uint8Array {
  const ctx = canvas.getContext('2d');
  const out = new Uint8Array(canvas.width * canvas.height);
  if (!ctx) return out;
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    out[j] = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
  }
  return out;
}

export function buildImagePdf(pages: PdfImagePage[]): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (data: Uint8Array | string) => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const startObj = (id: number) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
  };

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  // 1 = catalog, 2 = pages, then per page: page, content, image
  const pageIds = pages.map((_, i) => 3 + i * 3);
  startObj(1);
  push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2);
  push(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`);

  pages.forEach((page, i) => {
    const pageId = pageIds[i];
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const w = page.pageWidthPt.toFixed(2);
    const h = page.pageHeightPt.toFixed(2);
    startObj(pageId);
    push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im${i} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
    const content = `q ${w} 0 0 ${h} 0 0 cm /Im${i} Do Q`;
    startObj(contentId);
    push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
    const data = zlibSync(page.gray, { level: 9 });
    startObj(imageId);
    push(
      `<< /Type /XObject /Subtype /Image /Width ${page.pixelWidth} /Height ${page.pixelHeight} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ${data.length} >>\nstream\n`,
    );
    push(data);
    push('\nendstream\nendobj\n');
  });

  const objectCount = 2 + pages.length * 3;
  const xrefAt = length;
  let xref = `xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= objectCount; id++) xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}
