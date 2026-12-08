/**
 * Every setting a tool shows must change something. A setting that does nothing (like the old gradient's
 * "Radial shape" while the type was Linear) confuses people, so this test tries each option against
 * realistic inputs, in every setting of the other choices where the option is shown, and fails when an
 * option never changes the output, error or preview.
 */
import { describe, expect, it } from 'vitest';
import { FULL_TOOLS as ALL_TOOLS } from './all-tools';
import { getDefaultOptions, optionVisible, type TextToolDefinition, type ToolOption, type ToolOptionValues } from './types';

const INPUTS = [
  '[{"b":2,"a":"x y","c":[1,2],"d":null},{"b":1,"a":"","c":[3,1],"d":true}]',
  ' banana\n  Apple\napple\n\n\nbanana, b\ncherry\t3\nApple',
  '<root><item id="1">a</item><item id="2">b</item></root>',
  'name,age\nAlice,30\nBob,\n',
  '1700000000',
  'a: 1\nlist:\n  - x\n  - y\nb:\n  c: 2',
  '',
  '2025-01-01\n2025-01-31',
  '100 km',
  '<svg xmlns="http://www.w3.org/2000/svg" width="100.123456" height="50" viewBox="0 0 100 50"><g><rect x="1.123456" y="2" width="10" height="10"/></g></svg>',
  '# Title\n\n- one\n    - nested item\n\nA very long line of text that goes on and on and on and on and on well past eighty characters in total length.',
  'The quick brown fox jumps over the lazy dog. The dog sleeps. A fox runs. One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone twentytwo twentythree',
];

/** Inputs and settings some tools need before their options can show an effect (a key, rules, a secret…). */
const EXTRA: Record<string, { input: string; options?: ToolOptionValues }[]> = {
  'env-json': [{ input: '{"PORT":3000,"NAME":"my app"}', options: { mode: 'json-to-env' } }],
  'properties-json': [{ input: '{"server":{"port":8080}}', options: { mode: 'json-to-properties' } }],
  'query-string-parser': [{ input: '{"a":1,"b":"x"}', options: { mode: 'json-to-qs' } }],
  'yaml-toml': [{ input: 'title = "x"\n[server]\nport = 8080', options: { mode: 'toml-to-yaml' } }],
  'totp-generator': [{ input: 'JBSWY3DPEHPK3PXP', options: { timestamp: '1700000000' } }],
  'aes-cipher': [{ input: 'hello', options: { passphrase: 'secret' } }],
  'legacy-ciphers': [{ input: 'hello', options: { key: 'secret' } }],
  'des-rabbit-cipher': [
    { input: 'hello', options: { key: 'secret' } },
    { input: 'hello', options: { key: '0011223344556677', keyMode: 'hex', algo: 'DES' } },
  ],
  'chmod-calculator': [{ input: '755' }],
  'text-extractor': [
    { input: 'a [x] b [y] c [x]', options: { what: 'between', start: '[', end: ']' } },
    { input: 'id=7 id=3 id=7', options: { what: 'custom', start: 'id=(\\d)' } },
  ],
  'find-replace': [
    { input: 'Cat cat catalog\\n', options: { rules: 'cat => dog' } },
    { input: 'a1 b2', options: { rules: '\\d => #' } },
    { input: 'a b', options: { rules: 'b => \\t' } },
  ],
  'http-headers-parser': [{ input: 'Content-Type: text/html\nX-Request-Id: 1' }],
  'word-frequency': [{ input: Array.from({ length: 80 }, (_, i) => `zz${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))} `.repeat((i % 3) + 1)).join(' ') }],
  'html-entities': [{ input: '<p>café & "x" ü</p>' }],
  'html-markdown': [{ input: '<h1>T</h1><h2>S</h2><ul><li>a</li><li>b</li></ul>' }],
  'json-array-sorter': [{ input: '[{"n":"b","a":1},{"n":"a","a":2},{"n":"c","a":0}]', options: { sortKey: 'n' } }],
  'llm-json-extractor': [{ input: 'x ```json\n{"a":1}\n``` y ```json\n{"b":2}\n```' }],
  'json-schema-generator': [{ input: '{"id":1,"name":"x"}' }],
  'line-filter': [{ input: 'Error one\nerror two\nok', options: { pattern: 'Error' } }],
  'sort-lines': [{ input: 'b;2\na;3\nc;1', options: { column: 2 } }],
  'markdown-formatter': [
    { input: 'A very long line of text that goes on and on and on and on and on well past forty characters in total length.', options: { proseWrap: true } },
    { input: '- one\n  - two\n    - three\n\n1. first\n   ```js\n   if (a) {\n     b()\n   }\n   ```' },
  ],
  'pem-jwk': [{ input: '{"kty":"EC","crv":"P-256","x":"f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU","y":"x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0"}' }],
  'sql-in-clause': [{ input: 'a\n\nNULL\nb' }],
  'svg-optimiser': [{ input: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50" viewBox="0 0 100 50"><rect x="1" y="2" width="10" height="10"/></svg>' }],
  'text-chunker': [{ input: 'one two three\n\nfour five six\n\nseven eight nine', options: { chunkSize: 15, overlap: 0 } }],
  'unicode-converter': [{ input: '\\26 b' }],
  'uuid-parser': [{ input: '018f423e-f36b-7b20-8a1c-4f2d1c9e8b7a' }],
  'yaml-merge-minify': [{ input: 'list: [1, 2]\n---\nlist: [3]' }],
  'docker-run-to-compose': [{ input: 'docker run -d -p 80:80 ./local-image' }],
};

/**
 * Options whose effect needs something this test cannot provide. Each has a reason; keep the list short.
 */
const NEEDS_REAL_DATA: Record<string, string> = {
  'x509-decoder :: format': 'needs a real certificate',
  'docker-run-to-compose :: defaultServiceName': 'used only when no name can be taken from the image',
  'svg-optimiser :: multipass': 'only matters for SVGs that shrink further on a second pass',
};

function variants(o: ToolOption): unknown[] {
  const d = o.defaultValue;
  if (o.type === 'boolean') return [!d];
  if (o.type === 'select') return o.choices.map((c) => c.value).filter((v) => v !== d);
  if (o.type === 'number') {
    const n = Number(d);
    const out = [n + (o.step ?? 1), n - (o.step ?? 1), n * 2 || 3, o.min, o.max].filter(
      (v) => v !== undefined && v !== n && (o.min === undefined || (v as number) >= o.min) && (o.max === undefined || (v as number) <= o.max),
    );
    return [...new Set(out)];
  }
  return [d ? '' : 'abc', 'x1', '#ff0000', 'id', '$.a', 'banana', 'r,r'];
}

async function signature(t: TextToolDefinition, input: string, o: ToolOptionValues): Promise<string> {
  try {
    const r = await t.run(input, o);
    return JSON.stringify([r.output, r.error ?? '', r.preview ?? null]);
  } catch (e) {
    return 'THROW ' + String(e);
  }
}

async function hasEffect(t: TextToolDefinition, o: ToolOption): Promise<boolean> {
  const base = getDefaultOptions(t);
  const cases = [
    ...(EXTRA[t.id] ?? []),
    ...[t.examples?.[0]?.input, t.inputPlaceholder, ...INPUTS].filter((x): x is string => typeof x === 'string').map((input) => ({ input, options: undefined })),
  ];
  const switches = t.options.filter((x) => x.type === 'select' || x.type === 'boolean' || x.type === 'number');
  for (const c of cases) {
    const start = { ...base, ...(c.options ?? {}) } as ToolOptionValues;
    const contexts: ToolOptionValues[] = [start];
    for (const s of switches) if (s.id !== o.id) for (const v of variants(s)) contexts.push({ ...start, [s.id]: v } as ToolOptionValues);
    for (const ctx of contexts) {
      if (!optionVisible(o, ctx)) continue; // a hidden option may do nothing
      const a = await signature(t, c.input, ctx);
      for (const v of variants(o)) {
        if ((await signature(t, c.input, { ...ctx, [o.id]: v } as ToolOptionValues)) !== a) return true;
      }
    }
  }
  return false;
}

describe('every visible option changes something', () => {
  const tools = ALL_TOOLS.filter((t): t is TextToolDefinition => t.kind === 'text' && t.options.length > 0 && !t.random);
  it.each(tools.map((t) => [t.id, t] as const))('%s', async (_id, t) => {
    const dead: string[] = [];
    for (const o of t.options) {
      if (NEEDS_REAL_DATA[`${t.id} :: ${o.id}`]) continue;
      if (!(await hasEffect(t, o))) dead.push(`${o.id} ("${o.label}")`);
    }
    expect(dead, `options with no effect in ${t.id}`).toEqual([]);
  }, 60000);
});
