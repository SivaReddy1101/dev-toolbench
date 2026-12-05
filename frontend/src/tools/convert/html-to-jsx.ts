import type { TextToolDefinition, ToolOptionValues } from '../types';

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const ATTR_MAP: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  readonly: 'readOnly',
  maxlength: 'maxLength',
  minlength: 'minLength',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  contenteditable: 'contentEditable',
  crossorigin: 'crossOrigin',
  novalidate: 'noValidate',
  autofocus: 'autoFocus',
  autocomplete: 'autoComplete',
  autoplay: 'autoPlay',
  enctype: 'encType',
  spellcheck: 'spellCheck',
  srcdoc: 'srcDoc',
  srcset: 'srcSet',
  usemap: 'useMap',
  accesskey: 'accessKey',
  acceptcharset: 'acceptCharset',
  'accept-charset': 'acceptCharset',
  'http-equiv': 'httpEquiv',
  onclick: 'onClick',
  onchange: 'onChange',
  onsubmit: 'onSubmit',
  oninput: 'onInput',
  onkeydown: 'onKeyDown',
  onkeyup: 'onKeyUp',
  onfocus: 'onFocus',
  onblur: 'onBlur',
};

function cssPropToCamelCase(prop: string): string {
  const trimmed = prop.trim();
  if (trimmed.startsWith('--')) return trimmed;
  return trimmed.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

function styleStringToJsxObject(styleStr: string): string {
  const entries: string[] = [];
  const declarations = styleStr.split(';');
  for (const decl of declarations) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const rawProp = decl.slice(0, colonIdx).trim();
    const rawVal = decl.slice(colonIdx + 1).trim();
    if (!rawProp || !rawVal) continue;
    const prop = cssPropToCamelCase(rawProp);
    const key = prop.startsWith('--') ? `'${prop}'` : prop;
    const escapedVal = rawVal.replace(/'/g, "\\'");
    entries.push(`${key}: '${escapedVal}'`);
  }
  return `{{ ${entries.join(', ')} }}`;
}

function transformAttributes(attrText: string): string {
  if (!attrText.trim()) return '';

  const attrRegex = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const parts: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = attrRegex.exec(attrText)) !== null) {
    const rawName = match[1];
    const value = match[2] ?? match[3] ?? match[4];
    const lowerName = rawName.toLowerCase();
    const jsxName = ATTR_MAP[lowerName] ?? rawName;

    if (value === undefined) {
      parts.push(jsxName);
    } else if (lowerName === 'style') {
      parts.push(`style=${styleStringToJsxObject(value)}`);
    } else {
      const escaped = value.replace(/"/g, '&quot;');
      parts.push(`${jsxName}="${escaped}"`);
    }
  }

  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}

function convertHtmlToJsx(html: string): string {
  let result = html.replace(/<!--([\s\S]*?)-->/g, (_, comment: string) => `{/*${comment}*/}`);

  result = result.replace(
    /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^<>]*?)?)(\/?)>/g,
    (_, closingSlash: string, tagName: string, attrs: string, selfClosingSlash: string) => {
      if (closingSlash === '/') {
        return `</${tagName}>`;
      }
      const lowerTag = tagName.toLowerCase();
      const transformedAttrs = transformAttributes(attrs);
      const isVoid = VOID_TAGS.has(lowerTag);
      const slash = selfClosingSlash === '/' || isVoid ? ' /' : '';
      return `<${tagName}${transformedAttrs}${slash}>`;
    }
  );

  return result;
}

const htmlToJsxTool: TextToolDefinition = {
  id: 'html-to-jsx',
  name: 'HTML to JSX Converter',
  category: 'HTML, Markdown & Tables',
  description:
    'Convert HTML to React JSX (className, htmlFor, self-closing void tags, inline style objects).',
  keywords: ['HTML → React JSX', 'html → jsx', 'html', 'jsx', 'react', 'classname', 'style', 'convert'],
  kind: 'text',
  allowSwap: false,
  options: [
    {
      id: 'wrapFragment',
      label: 'Wrap in Fragment (<>...</>)',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  inputLabel: 'HTML Input',
  outputLabel: 'JSX Output',
  inputPlaceholder: '<div class="card" style="color: red; font-size: 14px"><br><label for="email">Email</label></div>',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter HTML input to convert to JSX.' };
    }

    const wrapFragment = Boolean(options.wrapFragment ?? false);

    try {
      const jsx = convertHtmlToJsx(trimmed);
      if (wrapFragment) {
        return { output: `<>\n${jsx}\n</>` };
      }
      return { output: jsx };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert HTML to JSX.',
      };
    }
  },
};

export default htmlToJsxTool;
