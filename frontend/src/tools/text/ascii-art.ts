import type { TextToolDefinition, ToolOptionValues } from '../types';

/** Fonts are loaded only when picked (each is a separate small file). */
const FONTS: Record<string, () => Promise<{ default: string }>> = {
  Standard: () => import('figlet/importable-fonts/Standard.js'),
  Big: () => import('figlet/importable-fonts/Big.js'),
  Slant: () => import('figlet/importable-fonts/Slant.js'),
  Small: () => import('figlet/importable-fonts/Small.js'),
  'Small Slant': () => import('figlet/importable-fonts/Small Slant.js'),
  Mini: () => import('figlet/importable-fonts/Mini.js'),
  'ANSI Shadow': () => import('figlet/importable-fonts/ANSI Shadow.js'),
  'ANSI Regular': () => import('figlet/importable-fonts/ANSI Regular.js'),
  Banner: () => import('figlet/importable-fonts/Banner.js'),
  Block: () => import('figlet/importable-fonts/Block.js'),
  Bubble: () => import('figlet/importable-fonts/Bubble.js'),
  Digital: () => import('figlet/importable-fonts/Digital.js'),
  Doom: () => import('figlet/importable-fonts/Doom.js'),
  Shadow: () => import('figlet/importable-fonts/Shadow.js'),
  Script: () => import('figlet/importable-fonts/Script.js'),
  Lean: () => import('figlet/importable-fonts/Lean.js'),
  '3-D': () => import('figlet/importable-fonts/3-D.js'),
  Ghost: () => import('figlet/importable-fonts/Ghost.js'),
  Graffiti: () => import('figlet/importable-fonts/Graffiti.js'),
  Isometric1: () => import('figlet/importable-fonts/Isometric1.js'),
  'Larry 3D': () => import('figlet/importable-fonts/Larry 3D.js'),
  Speed: () => import('figlet/importable-fonts/Speed.js'),
  'Star Wars': () => import('figlet/importable-fonts/Star Wars.js'),
  Thick: () => import('figlet/importable-fonts/Thick.js'),
  Colossal: () => import('figlet/importable-fonts/Colossal.js'),
  Epic: () => import('figlet/importable-fonts/Epic.js'),
  Ogre: () => import('figlet/importable-fonts/Ogre.js'),
  Rectangles: () => import('figlet/importable-fonts/Rectangles.js'),
  Cyberlarge: () => import('figlet/importable-fonts/Cyberlarge.js'),
  'Calvin S': () => import('figlet/importable-fonts/Calvin S.js'),
  'Big Money-ne': () => import('figlet/importable-fonts/Big Money-ne.js'),
  'DOS Rebel': () => import('figlet/importable-fonts/DOS Rebel.js'),
  Bloody: () => import('figlet/importable-fonts/Bloody.js'),
  Electronic: () => import('figlet/importable-fonts/Electronic.js'),
  Alpha: () => import('figlet/importable-fonts/Alpha.js'),
};

const PREVIEW = ['Standard', 'Slant', 'ANSI Shadow', 'Big', 'Small', 'Doom', 'Banner', 'Calvin S'];

type Figlet = typeof import('figlet').default;
let figletP: Promise<Figlet> | null = null;
const loaded = new Set<string>();

async function render(text: string, font: string, width: number, layout: string): Promise<string> {
  figletP ??= import('figlet').then((m) => (m as { default: Figlet }).default ?? (m as unknown as Figlet));
  const figlet = await figletP;
  if (!loaded.has(font)) {
    figlet.parseFont(font as never, (await FONTS[font]()).default);
    loaded.add(font);
  }
  return figlet
    .textSync(text, { font: font as never, width, whitespaceBreak: true, horizontalLayout: layout as never })
    .replace(/[ \t]+$/gm, '');
}

const tool: TextToolDefinition = {
  id: 'ascii-art',
  name: 'ASCII Art Text Generator',
  category: 'Characters & Symbols',
  description: 'Turn text into big ASCII-art letters for code comments, README files, terminal banners and logs. 35 FIGlet fonts; preview several at once.',
  keywords: ['ASCII Art Text Banner (FIGlet)', 'ascii art', 'figlet', 'text banner', 'ascii text', 'big letters', 'terminal banner', 'readme banner', 'text to ascii', 'toilet'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: 'Hello',
  options: [
    { id: 'font', label: 'Font', type: 'select', defaultValue: 'preview', choices: [{ value: 'preview', label: `Preview ${PREVIEW.length} popular fonts` }, ...Object.keys(FONTS).map((f) => ({ value: f, label: f }))] },
    { id: 'width', label: 'Wrap at (characters)', type: 'number', defaultValue: 100, min: 20, max: 400 },
    {
      id: 'layout',
      label: 'Letter spacing',
      type: 'select',
      defaultValue: 'default',
      choices: [
        { value: 'default', label: 'Font default' },
        { value: 'full', label: 'Wide (no overlap)' },
        { value: 'fitted', label: 'Touching' },
        { value: 'controlled smushing', label: 'Tight (letters merge)' },
      ],
    },
    {
      id: 'comment',
      label: 'Wrap as a code comment',
      type: 'select',
      defaultValue: 'none',
      choices: [
        { value: 'none', label: 'No' },
        { value: '//', label: '// (JS, C#, Java…)' },
        { value: '#', label: '# (Python, shell, YAML)' },
        { value: '--', label: '-- (SQL)' },
        { value: '/*', label: '/* … */ block' },
      ],
    },
  ],
  examples: [
    { label: 'Preview', input: 'Hello' },
    { label: 'ANSI Shadow', input: 'DEV', options: { font: 'ANSI Shadow' } },
  ],
  async run(input: string, o: ToolOptionValues) {
    const text = input.replace(/\r/g, '');
    if (!text.trim()) return { output: '' };
    if (text.length > 200) return { output: '', error: 'Keep it under 200 characters: ASCII art gets very large.' };
    const width = Math.max(20, Number(o.width) || 100);
    const layout = String(o.layout ?? 'default');
    const font = String(o.font ?? 'preview');
    const wrap = (art: string) => {
      const c = String(o.comment ?? 'none');
      if (c === 'none') return art;
      if (c === '/*') return `/*\n${art.split('\n').map((l) => ` * ${l}`.trimEnd()).join('\n')}\n */`;
      return art.split('\n').map((l) => `${c} ${l}`.trimEnd()).join('\n');
    };
    try {
      if (font === 'preview') {
        const parts = await Promise.all(PREVIEW.map(async (f) => `── ${f} ──\n${wrap(await render(text, f, width, layout))}`));
        return { output: parts.join('\n\n'), info: 'Pick a font in the options to get just that one' };
      }
      if (!FONTS[font]) return { output: '', error: `Unknown font “${font}”.` };
      return { output: wrap(await render(text, font, width, layout)) };
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'Could not draw this text.' };
    }
  },
};

export default tool;
