import type { TextToolDefinition, ToolOptionValues } from '../types';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function placeholderSvg(w: number, h: number, bg: string, fg: string, text: string): string {
  const size = Math.max(10, Math.round(Math.min(w / Math.max(text.length * 0.6, 1), h / 3)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" fill="${fg}" font-family="system-ui,sans-serif" font-size="${size}" text-anchor="middle" dominant-baseline="central">${esc(text)}</text></svg>`;
}

const tool: TextToolDefinition = {
  id: 'placeholder-image',
  name: 'Placeholder Image Generator',
  category: 'Images',
  description: 'Make an offline placeholder image (e.g. 1200×630) as SVG, a data URI, an <img> tag or CSS background — no external placeholder service needed.',
  keywords: ['Placeholder Image Maker', 'placeholder image generator', 'placeholder', 'image', 'dummy', 'svg', 'mock', 'data uri', 'wireframe'],
  kind: 'text',
  generatorMode: true,
  outputLabel: 'Placeholder',
  options: [
    { id: 'width', label: 'Width', type: 'number', defaultValue: 1200, min: 1, max: 10000 },
    { id: 'height', label: 'Height', type: 'number', defaultValue: 630, min: 1, max: 10000 },
    { id: 'bg', label: 'Background', type: 'text', defaultValue: '#e2e8f0' },
    { id: 'fg', label: 'Text colour', type: 'text', defaultValue: '#64748b' },
    { id: 'text', label: 'Text (blank = size)', type: 'text', defaultValue: '' },
    {
      id: 'format',
      label: 'Output',
      type: 'select',
      defaultValue: 'img',
      choices: [
        { value: 'img', label: '<img> tag' },
        { value: 'svg', label: 'SVG file content' },
        { value: 'datauri', label: 'Data URI' },
        { value: 'css', label: 'CSS background' },
        { value: 'markdown', label: 'Markdown image' },
      ],
    },
  ],
  run(_input: string, o: ToolOptionValues) {
    const w = Math.max(1, Math.trunc(Number(o.width) || 1));
    const h = Math.max(1, Math.trunc(Number(o.height) || 1));
    const text = String(o.text || `${w} × ${h}`);
    const svg = placeholderSvg(w, h, String(o.bg || '#ddd'), String(o.fg || '#666'), text);
    const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    switch (o.format) {
      case 'svg':
        return { output: svg };
      case 'datauri':
        return { output: uri };
      case 'css':
        return { output: `background-image: url("${uri}");\nbackground-size: cover;` };
      case 'markdown':
        return { output: `![${text}](${uri})` };
      default:
        return { output: `<img src="${uri}" width="${w}" height="${h}" alt="${esc(text)}">` };
    }
  },
};

export default tool;
