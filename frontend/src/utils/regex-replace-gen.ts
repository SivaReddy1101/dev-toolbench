export interface ExamplePair {
  input: string;
  output: string;
}

export interface RegexReplaceCandidate {
  id: string;
  label: string;
  description: string;
  find: string;
  replace: string;
  flags: string;
  /** Number of input->output pairs that match exactly. */
  matchedCount: number;
  totalCount: number;
  /** Per-pair verification result. */
  results: Array<{
    input: string;
    expected: string;
    actual: string;
    passed: boolean;
  }>;
}

export interface ReplaceDialectSnippets {
  notepadPlusPlus: { find: string; replace: string };
  vsCode: { find: string; replace: string };
  javascript: string;
  python: string;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeReplaceLiteral(s: string): string {
  return s.replace(/\$/g, '$$');
}

interface Token {
  kind: 'digits' | 'word' | 'space' | 'punct';
  value: string;
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  const re = /(\d+|[A-Za-z]+|\s+|[^\dA-Za-z\s]+)/g;
  for (const m of text.matchAll(re)) {
    const val = m[0];
    if (/^\d+$/.test(val)) tokens.push({ kind: 'digits', value: val });
    else if (/^[A-Za-z]+$/.test(val)) tokens.push({ kind: 'word', value: val });
    else if (/^\s+$/.test(val)) tokens.push({ kind: 'space', value: val });
    else tokens.push({ kind: 'punct', value: val });
  }
  return tokens;
}

function tokenPattern(tokens: Token[], strictLength: boolean): string {
  return tokens
    .map((t) => {
      if (t.kind === 'digits') {
        return strictLength ? `\\d{${t.value.length}}` : '\\d+';
      }
      if (t.kind === 'word') {
        return strictLength ? `[A-Za-z]{${t.value.length}}` : '[A-Za-z]+';
      }
      if (t.kind === 'space') {
        return '\\s+';
      }
      return escapeRegex(t.value);
    })
    .join('');
}

function verifyCandidate(
  pairs: ExamplePair[],
  find: string,
  replace: string,
  flags: string,
): { matchedCount: number; results: RegexReplaceCandidate['results'] } {
  const results: RegexReplaceCandidate['results'] = [];
  let matchedCount = 0;

  let re: RegExp;
  try {
    re = new RegExp(find, flags);
  } catch {
    return {
      matchedCount: 0,
      results: pairs.map((p) => ({
        input: p.input,
        expected: p.output,
        actual: '',
        passed: false,
      })),
    };
  }

  for (const p of pairs) {
    const actual = p.input.replace(re, replace);
    const passed = actual === p.output;
    if (passed) matchedCount++;
    results.push({ input: p.input, expected: p.output, actual, passed });
  }

  return { matchedCount, results };
}

function synthesizeFromDelimiterSplit(
  pairs: ExamplePair[],
  delim: string,
  label: string,
): RegexReplaceCandidate[] {
  if (pairs.length === 0) return [];
  const firstParts = pairs[0].input.split(delim);
  if (firstParts.length < 2) return [];
  const count = firstParts.length;
  if (!pairs.every((p) => p.input.split(delim).length === count)) return [];

  // Try to express pairs[0].output as a template referencing parts[0..count-1]
  const out0 = pairs[0].output;
  // Find non-overlapping occurrences of parts in out0 (longest parts first)
  const indexed = firstParts
    .map((val, idx) => ({ val, idx }))
    .filter((x) => x.val.length > 0)
    .sort((a, b) => b.val.length - a.val.length);

  type Span = { start: number; end: number; group: number };
  const spans: Span[] = [];
  const used = new Array<boolean>(out0.length).fill(false);

  for (const item of indexed) {
    let pos = 0;
    while (pos < out0.length) {
      const found = out0.indexOf(item.val, pos);
      if (found === -1) break;
      let overlaps = false;
      for (let k = found; k < found + item.val.length; k++) {
        if (used[k]) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        for (let k = found; k < found + item.val.length; k++) used[k] = true;
        spans.push({ start: found, end: found + item.val.length, group: item.idx + 1 });
        break;
      }
      pos = found + 1;
    }
  }

  if (spans.length === 0) return [];
  spans.sort((a, b) => a.start - b.start);

  let replace = '';
  let cursor = 0;
  for (const sp of spans) {
    if (sp.start > cursor) {
      replace += escapeReplaceLiteral(out0.slice(cursor, sp.start));
    }
    replace += `$${sp.group}`;
    cursor = sp.end;
  }
  if (cursor < out0.length) {
    replace += escapeReplaceLiteral(out0.slice(cursor));
  }

  const escapedDelim =
    delim === ' ' ? '\\s+' : delim === '\t' ? '\\t' : escapeRegex(delim);
  const negatedChar =
    delim === ' ' ? '\\S+' : delim === '\t' ? '[^\\t]+' : `[^${escapeRegex(delim)}]+`;

  const candidates: RegexReplaceCandidate[] = [];

  // 1. Delimiter-based negated class
  const findNeg = `^${Array.from({ length: count }, () => `(${negatedChar})`).join(escapedDelim)}$`;
  const vNeg = verifyCandidate(pairs, findNeg, replace, '');
  if (vNeg.matchedCount > 0) {
    candidates.push({
      id: `delim-${label}-neg`,
      label: `Split by ${label}`,
      description: `Splits each line on "${delim}" into ${count} capture groups and reassembles them.`,
      find: findNeg,
      replace,
      flags: '',
      matchedCount: vNeg.matchedCount,
      totalCount: pairs.length,
      results: vNeg.results,
    });
  }

  // 2. Typed token pattern per part if all parts share a type
  const partPatterns = firstParts.map((part) => {
    const tokens = tokenize(part);
    const sameLen = pairs.every((p, idx) => {
      const parts = p.input.split(delim);
      return idx === 0 || parts[firstParts.indexOf(part)]?.length === part.length;
    });
    return `(${tokenPattern(tokens, sameLen && /^\d+$/.test(part))})`;
  });
  const findTyped = `^${partPatterns.join(escapedDelim)}$`;
  if (findTyped !== findNeg) {
    const vTyped = verifyCandidate(pairs, findTyped, replace, '');
    if (vTyped.matchedCount > 0) {
      candidates.push({
        id: `delim-${label}-typed`,
        label: `Typed ${label} pattern`,
        description: `Matches exact token types (digits/letters) separated by "${delim}".`,
        find: findTyped,
        replace,
        flags: '',
        matchedCount: vTyped.matchedCount,
        totalCount: pairs.length,
        results: vTyped.results,
      });
    }
  }

  return candidates;
}

function synthesizeFromExtraction(pairs: ExamplePair[]): RegexReplaceCandidate[] {
  const candidates: RegexReplaceCandidate[] = [];
  if (pairs.length === 0) return candidates;

  // Check if every output is a non-empty substring of its input
  const indices = pairs.map((p) => {
    const idx = p.output ? p.input.indexOf(p.output) : -1;
    return {
      idx,
      before: idx >= 0 ? p.input.slice(0, idx) : '',
      after: idx >= 0 ? p.input.slice(idx + p.output.length) : '',
      output: p.output,
    };
  });

  if (indices.some((x) => x.idx === -1)) return candidates;

  // Shared immediate left/right delimiter character
  const leftChars = new Set(indices.map((x) => x.before.slice(-1)));
  const rightChars = new Set(indices.map((x) => x.after.slice(0, 1)));

  const outTokens = tokenize(indices[0].output);
  const innerPattern =
    leftChars.size === 1 && rightChars.size === 1 && [...rightChars][0] !== ''
      ? `[^${escapeRegex([...rightChars][0])}]+`
      : tokenPattern(outTokens, false) || '.+?';

  const leftAnchor =
    leftChars.size === 1 && [...leftChars][0] !== ''
      ? escapeRegex([...leftChars][0])
      : '';
  const rightAnchor =
    rightChars.size === 1 && [...rightChars][0] !== ''
      ? escapeRegex([...rightChars][0])
      : '';

  if (leftAnchor || rightAnchor) {
    const findAnchored = `^.*?${leftAnchor}(${innerPattern})${rightAnchor}.*$`;
    const v = verifyCandidate(pairs, findAnchored, '$1', '');
    if (v.matchedCount > 0) {
      candidates.push({
        id: 'extract-anchored',
        label: 'Extract between delimiters',
        description: `Captures text${leftAnchor ? ` after "${[...leftChars][0]}"` : ''}${rightAnchor ? ` before "${[...rightChars][0]}"` : ''}.`,
        find: findAnchored,
        replace: '$1',
        flags: '',
        matchedCount: v.matchedCount,
        totalCount: pairs.length,
        results: v.results,
      });
    }
  }

  // Also offer a direct match pattern (useful for Find-only in Notepad++ / VS Code)
  const directFind = tokenPattern(outTokens, false);
  if (directFind) {
    const findWrap = `^.*?(${directFind}).*$`;
    const v2 = verifyCandidate(pairs, findWrap, '$1', '');
    if (v2.matchedCount > 0) {
      candidates.push({
        id: 'extract-token-shape',
        label: 'Extract by token shape',
        description: 'Captures the matching token shape anywhere on the line.',
        find: findWrap,
        replace: '$1',
        flags: '',
        matchedCount: v2.matchedCount,
        totalCount: pairs.length,
        results: v2.results,
      });
    }
  }

  return candidates;
}

function synthesizeCleanupRules(pairs: ExamplePair[]): RegexReplaceCandidate[] {
  const candidates: RegexReplaceCandidate[] = [];
  if (pairs.length === 0) return candidates;

  const rules: Array<{
    id: string;
    label: string;
    description: string;
    find: string;
    replace: string;
    flags: string;
  }> = [
    {
      id: 'cleanup-collapse-spaces',
      label: 'Collapse multiple spaces',
      description: 'Replaces runs of whitespace with a single space.',
      find: '\\s+',
      replace: ' ',
      flags: 'g',
    },
    {
      id: 'cleanup-trim-and-collapse',
      label: 'Trim & collapse spaces',
      description: 'Removes leading/trailing whitespace.',
      find: '^\\s+|\\s+$',
      replace: '',
      flags: 'g',
    },
    {
      id: 'cleanup-digits-only',
      label: 'Keep digits only',
      description: 'Strips every non-digit character.',
      find: '[^0-9]+',
      replace: '',
      flags: 'g',
    },
    {
      id: 'cleanup-strip-non-alnum',
      label: 'Keep letters & digits only',
      description: 'Removes all punctuation and spaces.',
      find: '[^A-Za-z0-9]+',
      replace: '',
      flags: 'g',
    },
  ];

  for (const r of rules) {
    const v = verifyCandidate(pairs, r.find, r.replace, r.flags);
    if (v.matchedCount === pairs.length) {
      candidates.push({
        ...r,
        matchedCount: v.matchedCount,
        totalCount: pairs.length,
        results: v.results,
      });
    }
  }

  return candidates;
}

function synthesizeFromTokenAlignment(pairs: ExamplePair[]): RegexReplaceCandidate[] {
  if (pairs.length === 0) return [];
  const p0 = pairs[0];
  const inTokens = tokenize(p0.input);
  if (inTokens.length === 0) return [];

  // Map non-space, non-punct tokens (or any token) found in output
  const out = p0.output;
  const usedOut = new Array<boolean>(out.length).fill(false);
  const tokenToGroup = new Map<number, number>();
  const outSpans: Array<{ start: number; end: number; group: number }> = [];
  let nextGroup = 1;

  // Prefer longer tokens first
  const order = inTokens
    .map((t, idx) => ({ t, idx }))
    .filter((x) => x.t.kind !== 'space')
    .sort((a, b) => b.t.value.length - a.t.value.length);

  for (const { t, idx } of order) {
    const found = out.indexOf(t.value);
    if (found === -1) continue;
    let overlaps = false;
    for (let k = found; k < found + t.value.length; k++) {
      if (usedOut[k]) {
        overlaps = true;
        break;
      }
    }
    if (!overlaps) {
      for (let k = found; k < found + t.value.length; k++) usedOut[k] = true;
      const g = nextGroup++;
      tokenToGroup.set(idx, g);
      outSpans.push({ start: found, end: found + t.value.length, group: g });
    }
  }

  if (outSpans.length === 0) return [];

  // Renumber groups in left-to-right input order
  const orderedGroups = Array.from(tokenToGroup.entries()).sort((a, b) => a[0] - b[0]);
  const remap = new Map<number, number>();
  orderedGroups.forEach(([tokIdx, oldGroup], i) => {
    remap.set(oldGroup, i + 1);
    tokenToGroup.set(tokIdx, i + 1);
  });

  outSpans.sort((a, b) => a.start - b.start);
  let replace = '';
  let cursor = 0;
  for (const sp of outSpans) {
    if (sp.start > cursor) {
      replace += escapeReplaceLiteral(out.slice(cursor, sp.start));
    }
    replace += `$${remap.get(sp.group) ?? sp.group}`;
    cursor = sp.end;
  }
  if (cursor < out.length) {
    replace += escapeReplaceLiteral(out.slice(cursor));
  }

  const findParts = inTokens.map((t, idx) => {
    const pat = tokenPattern([t], false);
    return tokenToGroup.has(idx) ? `(${pat})` : pat;
  });
  const find = `^${findParts.join('')}$`;
  const v = verifyCandidate(pairs, find, replace, '');
  if (v.matchedCount === 0) return [];

  return [
    {
      id: 'token-alignment',
      label: 'Token-by-token capture',
      description: 'Captures matching word/number tokens and rebuilds the output format.',
      find,
      replace,
      flags: '',
      matchedCount: v.matchedCount,
      totalCount: pairs.length,
      results: v.results,
    },
  ];
}

export function synthesizeRegexReplace(pairs: ExamplePair[]): RegexReplaceCandidate[] {
  const validPairs = pairs.filter((p) => p.input.length > 0);
  if (validPairs.length === 0) return [];

  const all: RegexReplaceCandidate[] = [];
  all.push(...synthesizeCleanupRules(validPairs));

  for (const [delim, label] of [
    ['-', 'hyphen (-)'],
    ['/', 'slash (/)'],
    ['_', 'underscore (_)'],
    [',', 'comma (,)'],
    [':', 'colon (:)'],
    ['.', 'dot (.)'],
    [' ', 'space'],
    ['\t', 'tab (\\t)'],
    ['|', 'pipe (|)'],
  ] as const) {
    all.push(...synthesizeFromDelimiterSplit(validPairs, delim, label));
  }

  all.push(...synthesizeFromTokenAlignment(validPairs));
  all.push(...synthesizeFromExtraction(validPairs));

  // Deduplicate by find + replace
  const deduped = new Map<string, RegexReplaceCandidate>();
  for (const c of all) {
    const key = `${c.find}\u0000${c.replace}\u0000${c.flags}`;
    if (!deduped.has(key)) {
      deduped.set(key, c);
    }
  }

  return Array.from(deduped.values()).sort((a, b) => {
    if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
    return a.find.length - b.find.length;
  });
}

export function synthesizeFromTextBlocks(
  inputText: string,
  outputText: string,
): RegexReplaceCandidate[] {
  if (!inputText) return [];

  const all: RegexReplaceCandidate[] = [];
  const normIn = inputText.replace(/\r\n/g, '\n');
  const normOut = outputText.replace(/\r\n/g, '\n');

  // 1. Whole-block multi-line rules (line joining, splitting, blank-line removal)
  const blockRules: Array<{
    id: string;
    label: string;
    description: string;
    find: string;
    replace: string;
    flags: string;
  }> = [
    {
      id: 'block-remove-blank-lines',
      label: 'Remove blank lines',
      description: 'Deletes empty or whitespace-only lines across the whole text.',
      find: '^\\s*\\r?\\n',
      replace: '',
      flags: 'gm',
    },
    {
      id: 'block-join-comma-space',
      label: 'Join lines with ", "',
      description: 'Replaces line breaks with ", ".',
      find: '\\r?\\n',
      replace: ', ',
      flags: 'g',
    },
    {
      id: 'block-join-space',
      label: 'Join lines with space',
      description: 'Replaces line breaks with a single space.',
      find: '\\r?\\n',
      replace: ' ',
      flags: 'g',
    },
    {
      id: 'block-join-semicolon',
      label: 'Join lines with "; "',
      description: 'Replaces line breaks with "; ".',
      find: '\\r?\\n',
      replace: '; ',
      flags: 'g',
    },
    {
      id: 'block-split-comma',
      label: 'Split commas into lines',
      description: 'Replaces commas (and optional spaces) with line breaks.',
      find: ',\\s*',
      replace: '\\n',
      flags: 'g',
    },
    {
      id: 'block-join-tab',
      label: 'Join lines with tab (\\t)',
      description: 'Replaces line breaks with a tab character.',
      find: '\\r?\\n',
      replace: '\\t',
      flags: 'g',
    },
    {
      id: 'block-split-tab',
      label: 'Split tabs (\\t) into lines',
      description: 'Replaces tab characters with line breaks.',
      find: '\\t',
      replace: '\\n',
      flags: 'g',
    },
    {
      id: 'block-tab-to-comma',
      label: 'Tabs (\\t) → comma-space',
      description: 'Replaces tab characters with ", ".',
      find: '\\t',
      replace: ', ',
      flags: 'g',
    },
    {
      id: 'block-tab-to-spaces',
      label: 'Tabs (\\t) → 4 spaces',
      description: 'Replaces each tab with 4 spaces.',
      find: '\\t',
      replace: '    ',
      flags: 'g',
    },
    {
      id: 'block-comma-to-tab',
      label: 'Comma → Tab (\\t)',
      description: 'Replaces comma (and optional space) with a tab.',
      find: ',\\s*',
      replace: '\\t',
      flags: 'g',
    },
  ];

  for (const r of blockRules) {
    try {
      const re = new RegExp(r.find, r.flags);
      const rep = r.replace.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
      const actual = normIn.replace(re, rep);
      if (actual === normOut) {
        all.push({
          ...r,
          matchedCount: 1,
          totalCount: 1,
          results: [{ input: '(full text)', expected: normOut, actual, passed: true }],
        });
      }
    } catch {
      // ignore
    }
  }

  // 2. Line-by-line pairing when both blocks have the same number of lines
  const inLines = normIn.split('\n');
  const outLines = normOut.split('\n');
  if (inLines.length === outLines.length) {
    const pairs: ExamplePair[] = inLines
      .map((inp, idx) => ({ input: inp, output: outLines[idx] }))
      .filter((p) => p.input.length > 0);
    if (pairs.length > 0) {
      all.push(...synthesizeRegexReplace(pairs));
    }
  }

  const deduped = new Map<string, RegexReplaceCandidate>();
  for (const c of all) {
    const key = `${c.find}\u0000${c.replace}\u0000${c.flags}`;
    if (!deduped.has(key)) deduped.set(key, c);
  }

  return Array.from(deduped.values()).sort((a, b) => {
    if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
    return a.find.length - b.find.length;
  });
}

export function buildReplaceSnippets(candidate: RegexReplaceCandidate): ReplaceDialectSnippets {
  // JavaScript: a regex literal needs unescaped "/" escaped; the replacement is a normal
  // string, so backslashes are doubled except \n \t \r, which stay real line breaks/tabs.
  const jsFind = candidate.find.replace(/\\.|\//g, (m) => (m === '/' ? '\\/' : m));
  const jsRep = candidate.replace.replace(/\\(?![ntr])/g, '\\\\').replace(/'/g, "\\'");
  // Python: raw strings, so backslashes stay as they are; \g<1> avoids \1 followed by a digit.
  const pyFind = candidate.find.replace(/'/g, "\\'");
  const pyReplace = candidate.replace.replace(/\$(\d+)/g, '\\g<$1>').replace(/'/g, "\\'");
  // No flags means the default used everywhere else here: every match, line by line ('gm').
  const flags = candidate.flags || 'gm';
  const pyFlags = [
    flags.includes('m') ? 're.MULTILINE' : '',
    flags.includes('i') ? 're.IGNORECASE' : '',
    flags.includes('s') ? 're.DOTALL' : '',
  ].filter(Boolean);
  const pyCount = flags.includes('g') ? '' : ', count=1';
  return {
    notepadPlusPlus: {
      find: candidate.find,
      replace: candidate.replace,
    },
    vsCode: {
      find: candidate.find,
      replace: candidate.replace,
    },
    javascript: `text.replace(/${jsFind}/${flags}, '${jsRep}')`,
    python: `re.sub(r'${pyFind}', r'${pyReplace}', text${pyCount}${pyFlags.length ? `, flags=${pyFlags.join(' | ')}` : ''})`,
  };
}
