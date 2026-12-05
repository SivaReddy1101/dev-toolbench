import type { TextToolDefinition, ToolOptionValues } from '../types';

/** Smallest safe data URI for SVG: URL-encode only what must be encoded. */
export function svgToDataUri(svg: string): string {
  const compact = svg.trim().replace(/\s+/g, ' ').replace(/> </g, '><').replace(/"/g, "'");
  return 'data:image/svg+xml,' + compact.replace(/[\r\n%#()<>?[\\\]^`{|}]/g, encodeURIComponent);
}

const tool: TextToolDefinition = {
  id: 'svg-data-uri',
  name: 'SVG to Data URI Converter',
  category: 'Images',
  description: 'Turn SVG markup into a compact data URI for CSS backgrounds, <img src> or JSX — URL-encoded (smaller than Base64) or Base64.',
  keywords: ['SVG → CSS / Data URI', 'svg → data uri / css', 'svg', 'data uri', 'css', 'background', 'inline', 'base64', 'icon', 'url encode'],
  kind: 'text',
  inputPlaceholder: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2 2 22h20z"/></svg>',
  options: [
    {
      id: 'encoding',
      label: 'Encoding',
      type: 'select',
      defaultValue: 'url',
      choices: [
        { value: 'url', label: 'URL-encoded (smaller)' },
        { value: 'base64', label: 'Base64' },
      ],
    },
    {
      id: 'format',
      label: 'Output',
      type: 'select',
      defaultValue: 'css',
      choices: [
        { value: 'uri', label: 'Data URI only' },
        { value: 'css', label: 'CSS background-image' },
        { value: 'mask', label: 'CSS mask (recolourable icon)' },
        { value: 'img', label: '<img> tag' },
      ],
    },
  ],
  run(input: string, o: ToolOptionValues) {
    const t = input.trim();
    if (!t) return { output: '' };
    if (!/<svg[\s>]/i.test(t)) return { output: '', error: 'Paste SVG markup starting with <svg ...>.' };
    let svg = t;
    if (!/xmlns=/.test(svg)) svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const uri =
      o.encoding === 'base64'
        ? `data:image/svg+xml;base64,${btoa(String.fromCharCode(...new TextEncoder().encode(svg)))}`
        : svgToDataUri(svg);
    let out = uri;
    if (o.format === 'css') out = `background-image: url("${uri}");`;
    else if (o.format === 'mask') out = `background-color: currentColor;\n-webkit-mask: url("${uri}") no-repeat center / contain;\nmask: url("${uri}") no-repeat center / contain;`;
    else if (o.format === 'img') out = `<img src="${uri}" alt="">`;
    return { output: out, info: `${uri.length} characters` };
  },
};

export default tool;
