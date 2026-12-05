import type { TextToolDefinition, ToolOptionValues } from '../types';

function words(name: string): string[] {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').split(/[\s_-]+/).filter(Boolean);
}

export function tagName(field: string, style: string): string {
  const w = words(field).map((x) => x.toLowerCase());
  switch (style) {
    case 'camel':
      return w.map((x, i) => (i ? x[0].toUpperCase() + x.slice(1) : x)).join('');
    case 'pascal':
      return w.map((x) => x[0].toUpperCase() + x.slice(1)).join('');
    case 'kebab':
      return w.join('-');
    default:
      return w.join('_');
  }
}

const tool: TextToolDefinition = {
  id: 'go-struct-tags',
  name: 'Go Struct Tag Generator',
  category: 'Code Generation',
  description: 'Add or replace json, yaml, db, xml, form and validate tags on every field of a Go struct, in snake_case, camelCase or kebab-case.',
  keywords: ['Add Tags to Go Struct Fields (json, db…)', 'go struct tag generator', 'go', 'golang', 'struct', 'tags', 'json', 'yaml', 'db', 'gorm', 'omitempty'],
  kind: 'text',
  inputPlaceholder: 'type User struct {\n\tID        int64\n\tFirstName string\n\tEmail     string `json:"email"`\n\tCreatedAt time.Time\n}',
  options: [
    { id: 'tags', label: 'Tags (comma list)', type: 'text', defaultValue: 'json,db', placeholder: 'json,yaml,db,xml,form' },
    {
      id: 'style',
      label: 'Name style',
      type: 'select',
      defaultValue: 'snake',
      choices: [
        { value: 'snake', label: 'snake_case' },
        { value: 'camel', label: 'camelCase' },
        { value: 'pascal', label: 'PascalCase' },
        { value: 'kebab', label: 'kebab-case' },
      ],
    },
    { id: 'omitempty', label: 'Add omitempty (json/yaml)', type: 'boolean', defaultValue: false },
    { id: 'keepExisting', label: 'Keep tags already there', type: 'boolean', defaultValue: true },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    const tags = String(options.tags ?? 'json').split(',').map((t) => t.trim()).filter(Boolean);
    const style = String(options.style ?? 'snake');
    let count = 0;
    const output = input
      .split(/\r?\n/)
      .map((line) => {
        const m = line.match(/^(\s+)([A-Z]\w*)(\s+)([^\s`/]+(?:\s*[^\s`/]+)*?)\s*(`[^`]*`)?\s*(\/\/.*)?$/);
        if (!m || /^\s*(type|func|return|var|const)\b/.test(line)) return line;
        const [, indent, field, gap, type, existing, comment] = m;
        const current = new Map<string, string>();
        if (existing) for (const t of existing.slice(1, -1).matchAll(/(\w+):"([^"]*)"/g)) current.set(t[1], t[2]);
        for (const t of tags) {
          if (options.keepExisting !== false && current.has(t)) continue;
          let v = tagName(field, style);
          if (options.omitempty && (t === 'json' || t === 'yaml')) v += ',omitempty';
          current.set(t, v);
        }
        count++;
        const tagStr = [...current].map(([k, v]) => `${k}:"${v}"`).join(' ');
        return `${indent}${field}${gap}${type} \`${tagStr}\`${comment ? ' ' + comment : ''}`;
      })
      .join('\n');
    return { output, info: `${count} fields tagged` };
  },
};

export default tool;
