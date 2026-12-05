import type { TextToolDefinition } from '../types';

/**
 * Small, safe maths evaluator (no eval): numbers, + - * / % ^ **, parentheses, functions,
 * constants and variables assigned on earlier lines (x = 5).
 */

type Token = { t: 'num'; v: number } | { t: 'id'; v: string } | { t: 'op'; v: string };

const FUNCS: Record<string, (...a: number[]) => number> = {
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, round: (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d, floor: Math.floor, ceil: Math.ceil, trunc: Math.trunc,
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2,
  min: Math.min, max: Math.max, pow: Math.pow, hypot: Math.hypot, sign: Math.sign,
  deg: (r) => (r * 180) / Math.PI, rad: (d) => (d * Math.PI) / 180,
  fact: (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; },
};
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: Math.PI * 2, phi: (1 + Math.sqrt(5)) / 2 };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = src.slice(i).match(/^(0x[0-9a-f]+|0b[01]+|\d[\d_]*(\.\d+)?(e[+-]?\d+)?|\.\d+)/i);
    if (num) {
      const raw = num[0].replace(/_/g, '');
      out.push({ t: 'num', v: /^0b/i.test(raw) ? parseInt(raw.slice(2), 2) : Number(raw) });
      i += num[0].length;
      continue;
    }
    const id = src.slice(i).match(/^[a-z_][a-z0-9_]*/i);
    if (id) { out.push({ t: 'id', v: id[0] }); i += id[0].length; continue; }
    if (src.startsWith('**', i)) { out.push({ t: 'op', v: '^' }); i += 2; continue; }
    if ('+-*/%^(),!'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new Error(`Unexpected character "${c}"`);
  }
  return out;
}

export function evaluate(src: string, vars: Record<string, number> = {}): number {
  const tokens = tokenize(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];
  const expectOp = (v: string) => {
    const t = take();
    if (!t || t.t !== 'op' || t.v !== v) throw new Error(`Expected "${v}"`);
  };
  function expr(): number {
    let v = term();
    while (peek()?.t === 'op' && (peek()!.v === '+' || peek()!.v === '-')) {
      const op = take().v;
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function term(): number {
    let v = unary();
    for (;;) {
      const p = peek();
      if (p?.t === 'op' && (p.v === '*' || p.v === '/' || p.v === '%')) {
        take();
        const r = unary();
        v = p.v === '*' ? v * r : p.v === '/' ? v / r : v % r;
      } else if (p && (p.t === 'num' || p.t === 'id' || (p.t === 'op' && p.v === '('))) {
        v *= unary(); // implicit multiplication: 2pi, 3(4+1)
      } else break;
    }
    return v;
  }
  function unary(): number {
    const p = peek();
    if (p?.t === 'op' && (p.v === '-' || p.v === '+')) {
      take();
      const v = unary();
      return p.v === '-' ? -v : v;
    }
    return power();
  }
  function power(): number {
    const base = postfix();
    if (peek()?.t === 'op' && peek()!.v === '^') {
      take();
      return base ** unary();
    }
    return base;
  }
  function postfix(): number {
    let v = primary();
    while (peek()?.t === 'op' && peek()!.v === '!') {
      take();
      v = FUNCS.fact(v);
    }
    return v;
  }
  function primary(): number {
    const t = take();
    if (!t) throw new Error('Unexpected end of expression');
    if (t.t === 'num') return t.v;
    if (t.t === 'op' && t.v === '(') {
      const v = expr();
      expectOp(')');
      return v;
    }
    if (t.t === 'id') {
      const name = t.v.toLowerCase();
      if (peek()?.t === 'op' && peek()!.v === '(') {
        const fn = FUNCS[name];
        if (!fn) throw new Error(`Unknown function "${t.v}"`);
        take();
        const args: number[] = [];
        if (!(peek()?.t === 'op' && peek()!.v === ')')) {
          args.push(expr());
          while (peek()?.t === 'op' && peek()!.v === ',') {
            take();
            args.push(expr());
          }
        }
        expectOp(')');
        return fn(...args);
      }
      if (t.v in vars) return vars[t.v];
      if (name in CONSTS) return CONSTS[name];
      throw new Error(`Unknown name "${t.v}"`);
    }
    throw new Error(`Unexpected "${t.v}"`);
  }
  const result = expr();
  if (pos < tokens.length) throw new Error(`Unexpected "${tokens[pos].v}"`);
  return result;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (Number.isInteger(n) && Math.abs(n) < 1e21) return n.toLocaleString('en-US');
  return Number(n.toPrecision(12)).toString();
}

const tool: TextToolDefinition = {
  id: 'math-evaluator',
  name: 'Calculator',
  category: 'Numbers & Maths',
  description:
    'Work out maths expressions line by line: + - * / % ^, brackets, sqrt, sin, log, round, min/max, pi, e, factorial and variables (x = 5 on one line, x * 2 on the next).',
  keywords: ['Calculator (Maths Expressions)', 'math evaluator', 'calculator', 'expression', 'calc', 'sqrt', 'sin', 'log', 'formula', 'arithmetic'],
  kind: 'text',
  inputPlaceholder: 'price = 1299\ntax = 18%\nprice * (1 + 0.18)\nsqrt(2) * pi',
  examples: [
    { label: 'Basics', input: '2 + 3 * 4\n(2 + 3) * 4\n2 ^ 10\n17 % 5' },
    { label: 'Variables', input: 'width = 1920\nheight = 1080\nratio = width / height\nwidth * height' },
    { label: 'Functions', input: 'sqrt(144)\nround(pi, 2)\nsin(rad(30))\nlog(1000)\n5!' },
  ],
  reference: [
    {
      title: 'What you can type',
      columns: ['Item', 'Examples'],
      rows: [
        ['Operators', '+  -  *  /  % (remainder)  ^ or ** (power)  ! (factorial)'],
        ['Numbers', '42  3.14  1e6  1_000_000  0xFF  0b1010'],
        ['Functions', 'sqrt cbrt abs round floor ceil trunc sin cos tan asin acos atan atan2 exp ln log log2 min max pow hypot deg rad fact'],
        ['Constants', 'pi  e  tau  phi'],
        ['Variables', 'name = expression on one line, then use name on later lines; "ans" is the previous result'],
        ['Comments', 'Lines starting with # or // are ignored'],
      ],
    },
  ],
  options: [],
  run(input) {
    if (!input.trim()) return { output: '' };
    const vars: Record<string, number> = {};
    const out: string[] = [];
    let last: number | undefined;
    for (const raw of input.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) {
        out.push('');
        continue;
      }
      try {
        if (last !== undefined) vars.ans = last;
        const assign = line.match(/^([a-z_][a-z0-9_]*)\s*=\s*(.+)$/i);
        const body = (assign ? assign[2] : line).replace(/(\d+(?:\.\d+)?)%(?!\s*[\d(a-z.])/gi, '($1/100)');
        const v = evaluate(body, vars);
        if (assign) vars[assign[1]] = v;
        last = v;
        out.push(assign ? `${assign[1]} = ${fmt(v)}` : fmt(v));
      } catch (e) {
        out.push(`⚠ ${(e as Error).message}`);
      }
    }
    return { output: out.join('\n'), info: last !== undefined ? `Last result: ${fmt(last)}` : undefined };
  },
};

export default tool;
