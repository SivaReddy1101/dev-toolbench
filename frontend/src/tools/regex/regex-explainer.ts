import type { TextToolDefinition, ToolOptionValues } from '../types';
import { REGEX_REFERENCE } from '../../data/references';

const FLAG_DESCRIPTIONS: Record<string, string> = {
  g: 'Global: find all matches rather than stopping after the first',
  i: 'Case-insensitive: ignore uppercase/lowercase differences',
  m: 'Multiline: ^ and $ match the start/end of each line',
  s: 'DotAll: dot (.) also matches newline characters',
  u: 'Unicode: treat pattern as a sequence of Unicode code points',
  v: 'Unicode sets: extended Unicode character class mode',
  y: 'Sticky: match only from the index indicated by lastIndex',
  d: 'Indices: generate start/end indices for captured substrings',
};

const SHORTHAND_ESCAPES: Record<string, string> = {
  d: 'Any digit (0–9)',
  D: 'Any non-digit character',
  w: 'Any word character (letter, digit, or underscore)',
  W: 'Any non-word character',
  s: 'Any whitespace character (space, tab, newline)',
  S: 'Any non-whitespace character',
  b: 'Word boundary',
  B: 'Non-word boundary',
  n: 'Newline character (LF)',
  r: 'Carriage return character (CR)',
  t: 'Tab character',
  f: 'Form feed character',
  v: 'Vertical tab character',
  '0': 'Null character (NUL)',
};

function parseRegexInput(raw: string, fallbackFlags: string): { pattern: string; flags: string } {
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) {
    const lastSlash = trimmed.lastIndexOf('/');
    if (lastSlash > 0) {
      const potentialFlags = trimmed.slice(lastSlash + 1);
      if (/^[a-z]*$/i.test(potentialFlags)) {
        return {
          pattern: trimmed.slice(1, lastSlash),
          flags: potentialFlags || fallbackFlags,
        };
      }
    }
  }
  return { pattern: trimmed, flags: fallbackFlags };
}

function readCharClass(pattern: string, start: number): { token: string; nextIndex: number } {
  let i = start + 1;
  if (i < pattern.length && pattern[i] === '^') i += 1;
  if (i < pattern.length && pattern[i] === ']') i += 1;
  while (i < pattern.length) {
    if (pattern[i] === '\\' && i + 1 < pattern.length) {
      i += 2;
      continue;
    }
    if (pattern[i] === ']') {
      return { token: pattern.slice(start, i + 1), nextIndex: i + 1 };
    }
    i += 1;
  }
  return { token: pattern.slice(start), nextIndex: pattern.length };
}

function explainCharClass(token: string): string {
  const inner = token.slice(1, token.endsWith(']') ? -1 : undefined);
  const negated = inner.startsWith('^');
  const body = negated ? inner.slice(1) : inner;
  return negated
    ? `Any single character NOT in [${body}]`
    : `Any single character in [${body}]`;
}

function readQuantifier(pattern: string, index: number): { quant: string; desc: string; nextIndex: number } | null {
  if (index >= pattern.length) return null;
  const ch = pattern[index];
  let quant = '';
  let desc = '';
  let next = index;

  if (ch === '*') {
    quant = '*';
    desc = '0 or more times';
    next = index + 1;
  } else if (ch === '+') {
    quant = '+';
    desc = '1 or more times';
    next = index + 1;
  } else if (ch === '?') {
    quant = '?';
    desc = '0 or 1 time (optional)';
    next = index + 1;
  } else if (ch === '{') {
    const m = /^\{(\d+)(?:,(\d*))?\}/.exec(pattern.slice(index));
    if (m) {
      quant = m[0];
      next = index + m[0].length;
      if (m[2] === undefined) {
        desc = `exactly ${m[1]} time${m[1] === '1' ? '' : 's'}`;
      } else if (m[2] === '') {
        desc = `${m[1]} or more times`;
      } else {
        desc = `between ${m[1]} and ${m[2]} times`;
      }
    }
  }

  if (!quant) return null;

  if (next < pattern.length && pattern[next] === '?') {
    quant += '?';
    desc += ' (lazy / non-greedy)';
    next += 1;
  }

  return { quant, desc, nextIndex: next };
}

function explainPatternTokens(pattern: string): string[] {
  const lines: string[] = [];
  let depth = 0;
  let groupCounter = 0;
  let i = 0;

  const push = (token: string, explanation: string, d: number = depth) => {
    const indent = '  '.repeat(d);
    lines.push(`${indent}${token.padEnd(Math.max(10, 16 - indent.length))} — ${explanation}`);
  };

  while (i < pattern.length) {
    const ch = pattern[i];
    let token = ch;
    let explanation = '';
    let nextIndex = i + 1;
    let attachQuantifier = true;

    if (ch === '\\' && i + 1 < pattern.length) {
      const next = pattern[i + 1];
      if (next === 'x' && /^[0-9a-fA-F]{2}/.test(pattern.slice(i + 2, i + 4))) {
        token = pattern.slice(i, i + 4);
        nextIndex = i + 4;
        explanation = `Hexadecimal character ${token}`;
      } else if (next === 'u' && pattern[i + 2] === '{') {
        const endBrace = pattern.indexOf('}', i + 3);
        if (endBrace !== -1) {
          token = pattern.slice(i, endBrace + 1);
          nextIndex = endBrace + 1;
          explanation = `Unicode code point ${token}`;
        } else {
          token = `\\${next}`;
          nextIndex = i + 2;
          explanation = `Escaped '${next}'`;
        }
      } else if (next === 'u' && /^[0-9a-fA-F]{4}/.test(pattern.slice(i + 2, i + 6))) {
        token = pattern.slice(i, i + 6);
        nextIndex = i + 6;
        explanation = `Unicode character ${token}`;
      } else if (next === 'k' && pattern[i + 2] === '<') {
        const endAngle = pattern.indexOf('>', i + 3);
        if (endAngle !== -1) {
          token = pattern.slice(i, endAngle + 1);
          nextIndex = endAngle + 1;
          explanation = `Backreference to named group '${pattern.slice(i + 3, endAngle)}'`;
        } else {
          token = `\\${next}`;
          nextIndex = i + 2;
          explanation = `Escaped '${next}'`;
        }
      } else if (next in SHORTHAND_ESCAPES) {
        token = `\\${next}`;
        nextIndex = i + 2;
        explanation = SHORTHAND_ESCAPES[next];
        if (next === 'b' || next === 'B') attachQuantifier = false;
      } else if (/[1-9]/.test(next)) {
        token = `\\${next}`;
        nextIndex = i + 2;
        explanation = `Backreference to capturing group #${next}`;
      } else {
        token = `\\${next}`;
        nextIndex = i + 2;
        explanation = `Literal '${next}'`;
      }
    } else if (ch === '^') {
      explanation = 'Anchor: start of string (or line in multiline mode)';
      attachQuantifier = false;
    } else if (ch === '$') {
      explanation = 'Anchor: end of string (or line in multiline mode)';
      attachQuantifier = false;
    } else if (ch === '.') {
      explanation = 'Any single character (except newline unless /s flag is set)';
    } else if (ch === '|') {
      explanation = 'Alternation (OR): match either the expression before or after';
      attachQuantifier = false;
    } else if (ch === '[') {
      const cls = readCharClass(pattern, i);
      token = cls.token;
      nextIndex = cls.nextIndex;
      explanation = explainCharClass(token);
    } else if (ch === '(') {
      attachQuantifier = false;
      if (pattern.startsWith('(?:', i)) {
        token = '(?:';
        nextIndex = i + 3;
        explanation = 'Start non-capturing group';
      } else if (pattern.startsWith('(?=', i)) {
        token = '(?=';
        nextIndex = i + 3;
        explanation = 'Start positive lookahead (must be followed by)';
      } else if (pattern.startsWith('(?!', i)) {
        token = '(?!';
        nextIndex = i + 3;
        explanation = 'Start negative lookahead (must NOT be followed by)';
      } else if (pattern.startsWith('(?<=', i)) {
        token = '(?<=';
        nextIndex = i + 4;
        explanation = 'Start positive lookbehind (must be preceded by)';
      } else if (pattern.startsWith('(?<!', i)) {
        token = '(?<!';
        nextIndex = i + 4;
        explanation = 'Start negative lookbehind (must NOT be preceded by)';
      } else if (pattern.startsWith('(?<', i)) {
        const endAngle = pattern.indexOf('>', i + 3);
        if (endAngle !== -1) {
          groupCounter += 1;
          const name = pattern.slice(i + 3, endAngle);
          token = pattern.slice(i, endAngle + 1);
          nextIndex = endAngle + 1;
          explanation = `Start named capturing group #${groupCounter} ('${name}')`;
        } else {
          groupCounter += 1;
          explanation = `Start capturing group #${groupCounter}`;
        }
      } else {
        groupCounter += 1;
        explanation = `Start capturing group #${groupCounter}`;
      }
      push(token, explanation, depth);
      depth += 1;
      i = nextIndex;
      continue;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      token = ')';
      explanation = 'End group';
      const q = readQuantifier(pattern, nextIndex);
      if (q) {
        push(token + q.quant, `${explanation}, repeated ${q.desc}`, depth);
        i = q.nextIndex;
      } else {
        push(token, explanation, depth);
        i = nextIndex;
      }
      continue;
    } else {
      explanation = `Literal '${ch}'`;
    }

    if (attachQuantifier) {
      const q = readQuantifier(pattern, nextIndex);
      if (q) {
        push(token + q.quant, `${explanation}, repeated ${q.desc}`, depth);
        i = q.nextIndex;
        continue;
      }
    }

    push(token, explanation, depth);
    i = nextIndex;
  }

  return lines;
}

const regexExplainerTool: TextToolDefinition = {
  id: 'regex-explainer',
  name: 'Regex Explainer',
  category: 'Regex',
  description: 'Explain a regular expression token by token in plain English, including anchors, classes, quantifiers, groups, lookarounds, and flags.',
  keywords: ['Explain a Regex in Words', 'regex explainer', 'regex', 'regexp', 'explain', 'pattern', 'tokens', 'lookahead', 'quantifier', 'flags'],
  kind: 'text',
  reference: REGEX_REFERENCE,
  allowSwap: false,
  inputLabel: 'Regular Expression',
  outputLabel: 'Token-by-Token Explanation',
  inputPlaceholder: 'Enter a regex (e.g. /^[a-z0-9_-]{3,16}$/i or \\d{4}-\\d{2}-\\d{2})...',
  outputPlaceholder: 'Plain-English explanation will appear here...',
  options: [
    {
      id: 'flags',
      label: 'Default flags (if not in /pattern/flags)',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. gi',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      if (!input.trim()) {
        return { output: '' };
      }

      const fallbackFlags = String(options.flags ?? '').trim();
      const { pattern, flags } = parseRegexInput(input, fallbackFlags);

      try {
        new RegExp(pattern, flags);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Syntax error';
        return {
          output: '',
          error: `Invalid regular expression: ${msg}`,
        };
      }

      const tokenLines = explainPatternTokens(pattern);
      const outputLines: string[] = [
        `Pattern: /${pattern}/${flags}`,
        '',
        'Tokens:',
        ...(tokenLines.length > 0 ? tokenLines : ['  (empty pattern — matches empty string)']),
      ];

      if (flags) {
        outputLines.push('', 'Flags:');
        for (const f of flags) {
          outputLines.push(`  ${f} — ${FLAG_DESCRIPTIONS[f] ?? 'Unknown flag'}`);
        }
      }

      return {
        output: outputLines.join('\n'),
        info: `${tokenLines.length} token${tokenLines.length === 1 ? '' : 's'}${flags ? ` • flags: ${flags}` : ''}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to explain regular expression.',
      };
    }
  },
};

export default regexExplainerTool;
