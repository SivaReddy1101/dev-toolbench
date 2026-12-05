import type { TextToolDefinition, ToolOptionValues } from '../types';

interface GqlToken {
  type: 'string' | 'comment' | 'punct' | 'word';
  value: string;
}

const GQL_PUNCT = new Set(['{', '}', '(', ')', '[', ']', ':', '=', '@', '!', '&', '|']);

function tokenizeGraphql(source: string): GqlToken[] {
  const tokens: GqlToken[] = [];
  let i = 0;
  const len = source.length;

  while (i < len) {
    const ch = source[i];

    if (/\s|,/.test(ch)) {
      i++;
      continue;
    }

    if (ch === '#') {
      const nl = source.indexOf('\n', i + 1);
      const end = nl === -1 ? len : nl;
      tokens.push({ type: 'comment', value: source.slice(i, end) });
      i = end;
      continue;
    }

    if (source.startsWith('"""', i)) {
      let j = i + 3;
      while (j < len) {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source.startsWith('"""', j)) {
          j += 3;
          break;
        }
        j++;
      }
      tokens.push({ type: 'string', value: source.slice(i, j) });
      i = j;
      continue;
    }

    if (ch === '"') {
      let j = i + 1;
      while (j < len) {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source[j] === '"') {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ type: 'string', value: source.slice(i, j) });
      i = j;
      continue;
    }

    if (source.startsWith('...', i)) {
      tokens.push({ type: 'punct', value: '...' });
      i += 3;
      continue;
    }

    if (GQL_PUNCT.has(ch)) {
      tokens.push({ type: 'punct', value: ch });
      i++;
      continue;
    }

    let j = i + 1;
    while (
      j < len &&
      !/[\s,]/.test(source[j]) &&
      !GQL_PUNCT.has(source[j]) &&
      source[j] !== '"' &&
      source[j] !== '#'
    ) {
      j++;
    }
    tokens.push({ type: 'word', value: source.slice(i, j) });
    i = j;
  }

  return tokens;
}

function formatGraphql(source: string, indentUnit: string): string {
  const tokens = tokenizeGraphql(source);
  const lines: string[] = [];
  let line = '';
  let depth = 0;
  let parenDepth = 0;

  const flush = () => {
    const trimmed = line.trim();
    if (trimmed) {
      lines.push(`${indentUnit.repeat(depth)}${trimmed}`);
    }
    line = '';
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : null;
    const next = i + 1 < tokens.length ? tokens[i + 1] : null;

    if (token.type === 'comment') {
      flush();
      lines.push(`${indentUnit.repeat(depth)}${token.value}`);
      continue;
    }

    if (token.value === '{') {
      line = line ? `${line.trimEnd()} {` : '{';
      flush();
      depth++;
      continue;
    }

    if (token.value === '}') {
      flush();
      depth = Math.max(0, depth - 1);
      lines.push(`${indentUnit.repeat(depth)}}`);
      continue;
    }

    if (token.value === '(') {
      parenDepth++;
      line = `${line.trimEnd()}(`;
      continue;
    }

    if (token.value === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      line = `${line.trimEnd()})`;
      continue;
    }

    if (token.value === ':') {
      line = `${line.trimEnd()}: `;
      continue;
    }

    if (token.value === '=') {
      line = `${line.trimEnd()} = `;
      continue;
    }

    if (token.value === '@' || token.value === '...') {
      if (line && !line.endsWith(' ') && !line.endsWith('(')) {
        line += ' ';
      }
      line += token.value;
      continue;
    }

    if (token.value === '!' || token.value === ']') {
      line = `${line.trimEnd()}${token.value}`;
      continue;
    }

    if (token.value === '[') {
      line += '[';
      continue;
    }

    if (
      parenDepth === 0 &&
      line &&
      prev &&
      prev.value !== ':' &&
      prev.value !== '=' &&
      prev.value !== '@' &&
      prev.value !== '...' &&
      prev.value !== '(' &&
      prev.value !== '[' &&
      token.type === 'word' &&
      !['query', 'mutation', 'subscription', 'fragment', 'type', 'input', 'interface', 'union', 'enum', 'scalar', 'schema', 'directive', 'extend', 'implements', 'on'].includes(
        prev.value,
      ) &&
      token.value !== 'on' &&
      token.value !== 'implements' &&
      !prev.value.startsWith('$')
    ) {
      if (next && next.value === ':') {
        line += ' ';
      } else if (!line.endsWith(' ')) {
        flush();
      }
    } else if (
      parenDepth > 0 &&
      line &&
      prev &&
      prev.value !== '(' &&
      prev.value !== ':' &&
      prev.value !== '=' &&
      prev.value !== '[' &&
      prev.value !== '@'
    ) {
      line += ', ';
    } else if (
      line &&
      !line.endsWith(' ') &&
      !line.endsWith('(') &&
      !line.endsWith('[') &&
      !line.endsWith('@') &&
      !line.endsWith('...')
    ) {
      line += ' ';
    }

    line += token.value;
  }

  flush();
  return lines.join('\n');
}

function minifyGraphql(source: string): string {
  const tokens = tokenizeGraphql(source).filter((t) => t.type !== 'comment');
  let out = '';

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : null;
    if (
      prev &&
      token.type === 'word' &&
      (prev.type === 'word' || prev.value === '!' || prev.value === ']' || prev.value === ')')
    ) {
      out += ' ';
    } else if (
      prev &&
      token.value === '...' &&
      prev.type === 'word'
    ) {
      out += ' ';
    } else if (
      prev &&
      token.value === '@' &&
      (prev.type === 'word' || prev.value === ')' || prev.value === '!' || prev.value === ']')
    ) {
      out += ' ';
    }
    out += token.value;
  }

  return out;
}

const graphqlFormatterTool: TextToolDefinition = {
  id: 'graphql-formatter',
  name: 'GraphQL Formatter',
  category: 'Code Formatters',
  description: 'Format or minify GraphQL queries, mutations, and schema definitions.',
  keywords: ['GraphQL Pretty Print & Minify', 'graphql formatter', 'graphql', 'gql', 'pretty', 'beautify', 'format', 'minify', 'query', 'schema'],
  kind: 'text',
  inputPlaceholder: 'Paste GraphQL here, e.g. query GetUser($id:ID!){user(id:$id){id name}}',
  outputPlaceholder: 'Formatted GraphQL will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'format',
      choices: [
        { value: 'format', label: 'Format (pretty)' },
        { value: 'minify', label: 'Minify' },
      ],
    },
    {
      id: 'indent',
      label: 'Indent',
      type: 'select',
      defaultValue: '2',
      choices: [
        { value: '2', label: '2 spaces' },
        { value: '4', label: '4 spaces' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const mode = options.mode === 'minify' ? 'minify' : 'format';
      const indentUnit = options.indent === '4' ? '    ' : '  ';
      const output =
        mode === 'minify'
          ? minifyGraphql(trimmed)
          : formatGraphql(trimmed, indentUnit);

      return {
        output,
        info:
          mode === 'minify'
            ? `Minified GraphQL (${output.length} chars)`
            : `Formatted GraphQL (${output.split('\n').length} lines)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to process GraphQL.';
      return {
        output: '',
        error: `Could not format GraphQL: ${detail}`,
      };
    }
  },
};

export default graphqlFormatterTool;
