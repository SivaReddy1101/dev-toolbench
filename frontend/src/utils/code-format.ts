/**
 * Formatting for languages that need a real parser. Everything loads on first use (dynamic import),
 * so these libraries are not part of the app's start-up bundle.
 */
import type { Plugin } from 'prettier';

export type PrettierLang = 'typescript' | 'tsx' | 'scss' | 'less' | 'css' | 'markdown' | 'php' | 'java' | 'babel' | 'vue' | 'mdx';

export interface FormatSettings {
  printWidth: number;
  tabWidth: number;
  useTabs: boolean;
  semi: boolean;
  singleQuote: boolean;
  trailingComma: 'all' | 'es5' | 'none';
  /** Markdown: re-wrap paragraphs at printWidth ('always') or keep the author's line breaks ('preserve'). */
  proseWrap?: 'always' | 'preserve';
}

async function pluginsFor(lang: PrettierLang): Promise<Plugin[]> {
  switch (lang) {
    case 'typescript':
    case 'tsx':
      return [await import('prettier/plugins/typescript'), (await import('prettier/plugins/estree')) as Plugin];
    case 'babel':
      return [await import('prettier/plugins/babel'), (await import('prettier/plugins/estree')) as Plugin];
    case 'scss':
    case 'less':
    case 'css':
      return [await import('prettier/plugins/postcss')];
    case 'markdown':
    case 'mdx':
      return [await import('prettier/plugins/markdown')];
    case 'php': {
      const php = await import('@prettier/plugin-php/standalone');
      return [((php as { default?: Plugin }).default ?? php) as Plugin];
    }
    case 'java': {
      const java = await import('prettier-plugin-java');
      return [((java as { default?: Plugin }).default ?? java) as Plugin];
    }
    default:
      return [];
  }
}

const PARSER: Record<PrettierLang, string> = {
  typescript: 'typescript',
  tsx: 'typescript',
  babel: 'babel',
  scss: 'scss',
  less: 'less',
  css: 'css',
  markdown: 'markdown',
  mdx: 'mdx',
  php: 'php',
  java: 'java',
  vue: 'vue',
};

/** Format with Prettier in the browser. Throws a readable error with the line number on bad input. */
export async function prettierFormat(code: string, lang: PrettierLang, s: FormatSettings): Promise<string> {
  const prettier = await import('prettier/standalone');
  const plugins = await pluginsFor(lang);
  try {
    return await prettier.format(code, {
      parser: PARSER[lang],
      plugins,
      printWidth: s.printWidth,
      tabWidth: s.tabWidth,
      useTabs: s.useTabs,
      semi: s.semi,
      singleQuote: s.singleQuote,
      trailingComma: s.trailingComma,
      proseWrap: s.proseWrap ?? 'preserve',
      filepath: lang === 'tsx' ? 'file.tsx' : undefined,
      // the PHP plugin's default ('auto') looks for composer.json on disk, which a browser cannot do
      ...(lang === 'php' ? { phpVersion: '8.4' } : {}),
    } as Parameters<typeof prettier.format>[1]);
  } catch (err) {
    throw new Error(cleanError(err));
  }
}

/** Prettier errors include a code frame with ANSI colours; keep the first line and the location. */
export function cleanError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // eslint-disable-next-line no-control-regex
  const text = raw.replace(/\u001b\[[0-9;]*m/g, '');
  const first = text.split('\n')[0].trim();
  return first || 'The code could not be read.';
}

// ---------- Python (Ruff, compiled to WebAssembly) ----------

let ruffReady: Promise<typeof import('@astral-sh/ruff-wasm-web')> | null = null;

async function loadRuff() {
  if (!ruffReady) {
    ruffReady = (async () => {
      const mod = await import('@astral-sh/ruff-wasm-web');
      if (typeof window === 'undefined') {
        // tests (Node): read the .wasm file from disk
        const fs = await import(/* @vite-ignore */ 'node:fs/promises');
        const url = new URL('../../node_modules/@astral-sh/ruff-wasm-web/ruff_wasm_bg.wasm', import.meta.url);
        await mod.default({ module_or_path: await fs.readFile(url) });
      } else {
        const wasmUrl = (await import('@astral-sh/ruff-wasm-web/ruff_wasm_bg.wasm?url')).default;
        await mod.default({ module_or_path: wasmUrl });
      }
      return mod;
    })();
    ruffReady.catch(() => (ruffReady = null));
  }
  return ruffReady;
}

export async function formatPython(code: string, opts: { lineLength: number; indentWidth: number; quoteStyle: 'double' | 'single' }): Promise<string> {
  const ruff = await loadRuff();
  const ws = new ruff.Workspace(
    {
      'line-length': opts.lineLength,
      'indent-width': opts.indentWidth,
      format: { 'quote-style': opts.quoteStyle },
    },
    ruff.PositionEncoding.Utf16,
  );
  try {
    return ws.format(code);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(msg.split('\n')[0] || 'The Python code could not be read.');
  } finally {
    ws.free();
  }
}

// ---------- C# and other C-like languages: a careful brace/indent formatter ----------

/**
 * Re-indents brace languages (C#, C, C++, Go, Rust, Kotlin, Swift, Dart). It does not reorder or rewrap code;
 * it fixes indentation, puts braces on their own line or the same line, trims spaces and collapses blank lines.
 * Strings, chars, verbatim/raw strings and comments are left exactly as written.
 */
export function formatBraces(code: string, opts: { indent: string; braceStyle: 'allman' | 'kr'; maxBlank: number }): string {
  // 1. Tokenise just enough to know which braces/semicolons are code (not inside strings or comments).
  type Piece = { text: string; code: boolean };
  const pieces: Piece[] = [];
  let i = 0;
  let buf = '';
  const push = (text: string, isCode: boolean) => {
    if (isCode) buf += text;
    else {
      if (buf) pieces.push({ text: buf, code: true });
      buf = '';
      pieces.push({ text, code: false });
    }
  };
  while (i < code.length) {
    const rest = code.slice(i);
    let m: RegExpMatchArray | null;
    if ((m = rest.match(/^\/\/[^\n]*/))) push(m[0], false);
    else if ((m = rest.match(/^\/\*[\s\S]*?(\*\/|$)/))) push(m[0], false);
    else if ((m = rest.match(/^@"(?:[^"]|"")*"/))) push(m[0], false); // C# verbatim
    else if ((m = rest.match(/^"""[\s\S]*?"""/))) push(m[0], false); // C# 11 raw / Kotlin
    else if ((m = rest.match(/^\$?"(?:\\.|[^"\\\n])*"/))) push(m[0], false);
    else if ((m = rest.match(/^'(?:\\.|[^'\\\n])'/))) push(m[0], false);
    else if ((m = rest.match(/^`[^`]*`/))) push(m[0], false); // Go raw string
    else {
      push(code[i], true);
      i++;
      continue;
    }
    i += m[0].length;
  }
  if (buf) pieces.push({ text: buf, code: true });

  // 2. Insert newlines around braces in code parts; keep everything else.
  // C# auto-properties ({ get; set; }) and empty bodies ({}) stay on one line.
  const kept: string[] = [];
  const keep = (s: string) => `\u0000${kept.push(s) - 1}\u0000`;
  let text = '';
  for (const p of pieces) {
    if (!p.code) {
      text += p.text;
      continue;
    }
    text += p.text
      // remember the user's own blank lines; blank lines made by splitting braces are dropped later
      .replace(/\n[ \t]*\n(?:[ \t]*\n)*/g, '\n\u0001\n')
      .replace(/\s*\{\s*((?:(?:public|private|protected|internal)\s+)?(?:get|set|init)\s*;\s*)+\}([ \t]*=[^;\n]*;)?/g, (m) => ' ' + keep(m.trim().replace(/\s+/g, ' ').replace(/;\s*/g, '; ').replace(/\{\s*/, '{ ').replace(/\s*\}/, ' }').trim()) + '\n')
      .replace(/\s*\{\s*\}(?![ \t]*[;,)])/g, () => ' ' + keep('{ }') + '\n')
      .replace(/\s*\{\s*\}/g, () => ' ' + keep('{ }'))
      .replace(/\s*\{\s*/g, opts.braceStyle === 'allman' ? '\n{\n' : ' {\n')
      .replace(/\s*\}[ \t]*([;,)]*)\s*/g, '\n}$1\n')
      .replace(/;[ \t]*(?=\S)(?![^(]*\))/g, ';\n');
  }
  text = text.replace(/\u0000(\d+)\u0000/g, (_, n: string) => kept[Number(n)]);

  // 3. Re-indent line by line, tracking depth from code braces only.
  const lines = text.split('\n');
  const out: string[] = [];
  let depth = 0;
  let blank = 0;
  let inBlockComment = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === '\u0001') {
      if (++blank <= opts.maxBlank && out.length) out.push('');
      continue;
    }
    if (!line) continue;
    blank = 0;
    const stripped = inBlockComment ? '' : line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'|\/\/.*$|\/\*.*?\*\//g, '');
    if (line.startsWith('/*') && !line.includes('*/')) inBlockComment = true;
    if (inBlockComment && line.includes('*/')) inBlockComment = false;
    const opens = (stripped.match(/\{/g) ?? []).length;
    const closes = (stripped.match(/\}/g) ?? []).length;
    const leadingCloses = (stripped.match(/^\}+/)?.[0].length ?? 0);
    const level = Math.max(0, depth - leadingCloses);
    const isCase = /^(case\b.*:|default\s*:)$/.test(line);
    out.push(opts.indent.repeat(isCase ? Math.max(0, level - 0) : level) + (line.startsWith('*') && !line.startsWith('*/') ? ' ' + line : line));
    depth = Math.max(0, depth + opens - closes);
  }
  // join "}\nelse", "}\ncatch", "}\nfinally", "}\nwhile (…);" for K&R style
  let result = out.join('\n').replace(/\n{3,}/g, '\n\n');
  if (opts.braceStyle === 'kr') result = result.replace(/\}\n\s*(else|catch|finally|while\b[^\n]*;)/g, '} $1');
  return result.trim() + '\n';
}
