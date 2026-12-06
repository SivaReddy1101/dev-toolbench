export interface ExcelExamplePair {
  input: string;
  output: string;
}

export interface ExcelFormulaCandidate {
  id: string;
  label: string;
  /** Primary display formula (universal or classic). */
  formula: string;
  /** Compatible with older Excel (2007–2019) & Google Sheets. */
  classicFormula: string;
  /** Newer Excel (2021 / Microsoft 365) equivalent. */
  modernFormula: string;
  compatibility: 'All Excel & Sheets' | 'Both (Newer & Older)';
  explanation: string;
  matchedCount: number;
  totalCount: number;
  results: Array<{
    input: string;
    expected: string;
    actual: string;
    passed: boolean;
  }>;
}

function colRef(startCell: string, offset: number): string {
  const m = /^([A-Za-z]+)(\d+)$/.exec(startCell.trim());
  if (!m) return `A${2 + offset}`;
  const col = m[1].toUpperCase();
  const row = m[2];
  if (offset === 0) return `${col}${row}`;
  const code = col.charCodeAt(col.length - 1) + offset;
  if (code <= 90) {
    return `${col.slice(0, -1)}${String.fromCharCode(code)}${row}`;
  }
  return `B${row}`;
}

function q(s: string): string {
  return `"${s.replace(/"/g, '""')}"`;
}

function toProperCase(s: string): string {
  return s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

function evaluatePairs(
  pairs: ExcelExamplePair[],
  fn: (input: string) => string,
): { matchedCount: number; results: ExcelFormulaCandidate['results'] } {
  let matchedCount = 0;
  const results = pairs.map((p) => {
    let actual = '';
    try {
      actual = fn(p.input);
    } catch {
      actual = '#ERROR!';
    }
    const passed = actual === p.output;
    if (passed) matchedCount++;
    return { input: p.input, expected: p.output, actual, passed };
  });
  return { matchedCount, results };
}

function makeCandidate(
  id: string,
  label: string,
  classicFormula: string,
  modernFormula: string,
  explanation: string,
  pairs: ExcelExamplePair[],
  fn: (input: string) => string,
): ExcelFormulaCandidate | null {
  const ev = evaluatePairs(pairs, fn);
  if (ev.matchedCount === 0) return null;
  const same = classicFormula === modernFormula;
  return {
    id,
    label,
    formula: classicFormula,
    classicFormula,
    modernFormula,
    compatibility: same ? 'All Excel & Sheets' : 'Both (Newer & Older)',
    explanation,
    matchedCount: ev.matchedCount,
    totalCount: pairs.length,
    results: ev.results,
  };
}

function tryTextTransforms(pairs: ExcelExamplePair[], cell: string): ExcelFormulaCandidate[] {
  const out: ExcelFormulaCandidate[] = [];
  const push = (c: ExcelFormulaCandidate | null) => {
    if (c) out.push(c);
  };

  push(makeCandidate('upper', 'Uppercase', `=UPPER(${cell})`, `=UPPER(${cell})`, 'Converts text to uppercase.', pairs, (s) => s.toUpperCase()));
  push(makeCandidate('lower', 'Lowercase', `=LOWER(${cell})`, `=LOWER(${cell})`, 'Converts text to lowercase.', pairs, (s) => s.toLowerCase()));
  push(makeCandidate('proper', 'Title / Proper Case', `=PROPER(${cell})`, `=PROPER(${cell})`, 'Capitalizes the first letter of each word.', pairs, toProperCase));
  push(makeCandidate('trim', 'Trim Extra Spaces', `=TRIM(${cell})`, `=TRIM(${cell})`, 'Removes leading, trailing, and duplicate spaces.', pairs, (s) => s.trim().replace(/ {2,}/g, ' ')));
  push(makeCandidate('clean-trim', 'Clean & Trim', `=CLEAN(TRIM(${cell}))`, `=CLEAN(TRIM(${cell}))`, 'Removes non-printable characters and extra spaces.', pairs, (s) => s.replace(/[\x00-\x1F]/g, '').trim().replace(/ {2,}/g, ' ')));
  push(makeCandidate('trim-upper', 'Trim + Uppercase', `=UPPER(TRIM(${cell}))`, `=UPPER(TRIM(${cell}))`, 'Cleans extra spaces and converts to uppercase.', pairs, (s) => s.trim().replace(/ {2,}/g, ' ').toUpperCase()));
  push(makeCandidate('trim-proper', 'Trim + Proper Case', `=PROPER(TRIM(${cell}))`, `=PROPER(TRIM(${cell}))`, 'Cleans extra spaces and capitalizes each word.', pairs, (s) => toProperCase(s.trim().replace(/ {2,}/g, ' '))));
  push(makeCandidate('len', 'Character Count (LEN)', `=LEN(${cell})`, `=LEN(${cell})`, `Returns the character length of ${cell}.`, pairs, (s) => String(s.length)));

  // Prefix / Suffix
  const p0 = pairs[0];
  const idx = p0.input.length > 0 ? p0.output.indexOf(p0.input) : -1;
  if (idx !== -1) {
    const prefix = p0.output.slice(0, idx);
    const suffix = p0.output.slice(idx + p0.input.length);
    if (prefix || suffix) {
      const parts: string[] = [];
      if (prefix) parts.push(q(prefix));
      parts.push(cell);
      if (suffix) parts.push(q(suffix));
      const amp = `=${parts.join(' & ')}`;
      const concat = `=CONCATENATE(${parts.join(', ')})`;
      push(
        makeCandidate(
          'wrap-prefix-suffix',
          'Add Prefix / Suffix',
          amp,
          concat,
          `Prepends ${prefix ? `"${prefix}"` : 'nothing'} and appends ${suffix ? `"${suffix}"` : 'nothing'} to ${cell}.`,
          pairs,
          (s) => `${prefix}${s}${suffix}`,
        ),
      );
    }
  }

  // Fixed-length LEFT / RIGHT
  if (p0.output.length > 0 && pairs.every((p) => p.output.length === p0.output.length)) {
    const n = p0.output.length;
    push(makeCandidate('left-fixed', `First ${n} characters`, `=LEFT(${cell}, ${n})`, `=LEFT(${cell}, ${n})`, `Extracts the leftmost ${n} characters.`, pairs, (s) => s.slice(0, n)));
    push(makeCandidate('right-fixed', `Last ${n} characters`, `=RIGHT(${cell}, ${n})`, `=RIGHT(${cell}, ${n})`, `Extracts the rightmost ${n} characters.`, pairs, (s) => s.slice(-n)));
  }

  // Zero-padding numeric string
  if (/^\d+$/.test(p0.input) && /^0+\d+$/.test(p0.output)) {
    const width = p0.output.length;
    const fmt = '0'.repeat(width);
    push(makeCandidate('zero-pad', `Pad with leading zeros (${width} digits)`, `=TEXT(${cell}, ${q(fmt)})`, `=TEXT(${cell}, ${q(fmt)})`, `Formats numbers with leading zeros to ${width} digits.`, pairs, (s) => s.trim().padStart(width, '0')));
  }

  return out;
}

function tryDelimiterExtracts(pairs: ExcelExamplePair[], cell: string): ExcelFormulaCandidate[] {
  const out: ExcelFormulaCandidate[] = [];
  const delims = [' ', '-', '_', '/', ',', ':', '.', '@', '|', ';'];

  for (const d of delims) {
    if (!pairs.every((p) => p.input.includes(d))) continue;

    // Before delimiter (paired Classic + Modern)
    const before = makeCandidate(
      `before-${d}`,
      `Text before "${d}"`,
      `=LEFT(${cell}, FIND(${q(d)}, ${cell}) - 1)`,
      `=TEXTBEFORE(${cell}, ${q(d)})`,
      `Returns everything before the first "${d}".`,
      pairs,
      (s) => s.slice(0, s.indexOf(d)),
    );
    if (before) out.push(before);

    // After delimiter (paired Classic + Modern)
    const after = makeCandidate(
      `after-${d}`,
      `Text after "${d}"`,
      `=MID(${cell}, FIND(${q(d)}, ${cell}) + ${d.length}, LEN(${cell}))`,
      `=TEXTAFTER(${cell}, ${q(d)})`,
      `Returns everything after the first "${d}".`,
      pairs,
      (s) => s.slice(s.indexOf(d) + d.length),
    );
    if (after) out.push(after);

    // Swap two parts around delimiter (paired Classic + Modern)
    const p0 = pairs[0];
    const parts0 = p0.input.split(d);
    if (parts0.length === 2) {
      const [a0, b0] = parts0;
      const bIdx = p0.output.indexOf(b0);
      const aIdx = p0.output.indexOf(a0, bIdx >= 0 ? bIdx + b0.length : 0);
      if (bIdx !== -1 && aIdx !== -1) {
        const pre = p0.output.slice(0, bIdx);
        const mid = p0.output.slice(bIdx + b0.length, aIdx);
        const post = p0.output.slice(aIdx + a0.length);

        const joinParts = (afterExpr: string, beforeExpr: string) => {
          const exprs: string[] = [];
          if (pre) exprs.push(q(pre));
          exprs.push(afterExpr);
          if (mid) exprs.push(q(mid));
          exprs.push(beforeExpr);
          if (post) exprs.push(q(post));
          return `=${exprs.join(' & ')}`;
        };

        const swapFn = (s: string) => {
          const i = s.indexOf(d);
          return `${pre}${s.slice(i + d.length)}${mid}${s.slice(0, i)}${post}`;
        };

        const swapped = makeCandidate(
          `swap-${d}`,
          `Swap parts around "${d}"`,
          joinParts(
            `MID(${cell}, FIND(${q(d)}, ${cell}) + ${d.length}, LEN(${cell}))`,
            `LEFT(${cell}, FIND(${q(d)}, ${cell}) - 1)`,
          ),
          joinParts(`TEXTAFTER(${cell}, ${q(d)})`, `TEXTBEFORE(${cell}, ${q(d)})`),
          `Splits on "${d}" and reorders the two parts.`,
          pairs,
          swapFn,
        );
        if (swapped) out.push(swapped);
      }
    }
  }

  // Between two distinct characters (e.g. <email> or [tag])
  for (const [open, close] of [
    ['<', '>'],
    ['[', ']'],
    ['(', ')'],
    ['"', '"'],
  ] as const) {
    if (!pairs.every((p) => p.input.includes(open) && p.input.includes(close))) continue;
    const fn = (s: string) => {
      const i1 = s.indexOf(open);
      const i2 = s.indexOf(close, i1 + open.length);
      return i1 !== -1 && i2 !== -1 ? s.slice(i1 + open.length, i2) : '';
    };
    const between = makeCandidate(
      `between-${open}${close}`,
      `Extract between ${open} and ${close}`,
      `=MID(${cell}, FIND(${q(open)}, ${cell}) + 1, FIND(${q(close)}, ${cell}, FIND(${q(open)}, ${cell}) + 1) - FIND(${q(open)}, ${cell}) - 1)`,
      `=TEXTBEFORE(TEXTAFTER(${cell}, ${q(open)}), ${q(close)})`,
      `Extracts text between "${open}" and "${close}".`,
      pairs,
      fn,
    );
    if (between) out.push(between);
  }

  return out;
}

function trySubstitute(pairs: ExcelExamplePair[], cell: string): ExcelFormulaCandidate[] {
  const out: ExcelFormulaCandidate[] = [];
  const p0 = pairs[0];
  if (p0.input === p0.output) return out;

  for (const oldCh of ['-', '_', ' ', '.', ',', '/', ':']) {
    if (!p0.input.includes(oldCh)) continue;
    for (const newCh of ['/', '-', '_', ' ', '', ',', '.']) {
      if (oldCh === newCh) continue;
      if (p0.input.split(oldCh).join(newCh) === p0.output) {
        const f = `=SUBSTITUTE(${cell}, ${q(oldCh)}, ${q(newCh)})`;
        const c = makeCandidate(
          `sub-${oldCh}-${newCh}`,
          `Replace "${oldCh}" with "${newCh || '(empty)'}"`,
          f,
          f,
          `Replaces all occurrences of "${oldCh}" with "${newCh}".`,
          pairs,
          (s) => s.split(oldCh).join(newCh),
        );
        if (c) out.push(c);
      }
    }
  }
  return out;
}

function tryDateFormulas(pairs: ExcelExamplePair[], cell: string): ExcelFormulaCandidate[] {
  const out: ExcelFormulaCandidate[] = [];
  const parsed = pairs.map((p) => {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(p.input.trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return { y, mo, d };
  });

  if (parsed.some((x) => x === null)) return out;

  const push = (c: ExcelFormulaCandidate | null) => {
    if (c) out.push(c);
  };

  push(makeCandidate('date-year', 'Extract Year', `=YEAR(${cell})`, `=YEAR(${cell})`, 'Extracts the 4-digit year from a date.', pairs, (s) => String(Number(s.trim().split('-')[0]))));
  push(makeCandidate('date-month', 'Extract Month Number', `=MONTH(${cell})`, `=MONTH(${cell})`, 'Extracts the month (1–12) from a date.', pairs, (s) => String(Number(s.trim().split('-')[1]))));
  push(makeCandidate('date-day', 'Extract Day Number', `=DAY(${cell})`, `=DAY(${cell})`, 'Extracts the day of month (1–31) from a date.', pairs, (s) => String(Number(s.trim().split('-')[2]))));
  push(makeCandidate('date-dmy', 'Format Date (dd/mm/yyyy)', `=TEXT(${cell}, "dd/mm/yyyy")`, `=TEXT(${cell}, "dd/mm/yyyy")`, 'Formats a date cell as dd/mm/yyyy.', pairs, (s) => {
    const [y, mo, d] = s.trim().split('-');
    return `${d.padStart(2, '0')}/${mo.padStart(2, '0')}/${y}`;
  }));
  push(makeCandidate('date-mdy', 'Format Date (mm/dd/yyyy)', `=TEXT(${cell}, "mm/dd/yyyy")`, `=TEXT(${cell}, "mm/dd/yyyy")`, 'Formats a date cell as mm/dd/yyyy.', pairs, (s) => {
    const [y, mo, d] = s.trim().split('-');
    return `${mo.padStart(2, '0')}/${d.padStart(2, '0')}/${y}`;
  }));

  return out;
}

function tryNumericAndIf(pairs: ExcelExamplePair[], cell: string): ExcelFormulaCandidate[] {
  const out: ExcelFormulaCandidate[] = [];
  const nums = pairs.map((p) => ({
    x: Number(p.input.trim()),
    y: Number(p.output.trim()),
  }));

  if (nums.every((n) => !Number.isNaN(n.x) && !Number.isNaN(n.y))) {
    const push = (c: ExcelFormulaCandidate | null) => {
      if (c) out.push(c);
    };

    for (const dec of [0, 1, 2, 3]) {
      push(makeCandidate(`round-${dec}`, `Round to ${dec} decimal(s)`, `=ROUND(${cell}, ${dec})`, `=ROUND(${cell}, ${dec})`, `Rounds ${cell} to ${dec} decimal place(s).`, pairs, (s) => String(Number(Number(s).toFixed(dec)))));
    }

    push(makeCandidate('abs', 'Absolute Value (ABS)', `=ABS(${cell})`, `=ABS(${cell})`, `Returns the positive magnitude of ${cell}.`, pairs, (s) => String(Math.abs(Number(s)))));
    push(makeCandidate('int', 'Round Down to Integer (INT)', `=INT(${cell})`, `=INT(${cell})`, `Rounds ${cell} down to the nearest integer.`, pairs, (s) => String(Math.floor(Number(s)))));
    push(makeCandidate('roundup-0', 'Round Up (ROUNDUP)', `=ROUNDUP(${cell}, 0)`, `=ROUNDUP(${cell}, 0)`, `Rounds ${cell} up away from zero.`, pairs, (s) => String(Math.ceil(Math.abs(Number(s))) * Math.sign(Number(s) || 1))));
    push(makeCandidate('sqrt', 'Square Root (SQRT)', `=SQRT(${cell})`, `=SQRT(${cell})`, `Computes the square root of ${cell}.`, pairs, (s) => String(Number(Math.sqrt(Number(s)).toPrecision(10)))));

    // Multiplication / scaling
    const firstNonZero = nums.find((n) => n.x !== 0);
    if (firstNonZero) {
      const k = Number((firstNonZero.y / firstNonZero.x).toPrecision(10));
      if (k !== 1 && Number.isFinite(k)) {
        push(makeCandidate('scale', `Multiply by ${k}`, `=${cell} * ${k}`, `=${cell} * ${k}`, `Multiplies ${cell} by ${k}.`, pairs, (s) => String(Number((Number(s) * k).toPrecision(10)))));
      }
    }

    // Offset
    const b = Number((nums[0].y - nums[0].x).toPrecision(10));
    if (b !== 0 && Number.isFinite(b)) {
      const op = b > 0 ? `+ ${b}` : `- ${Math.abs(b)}`;
      push(makeCandidate('offset', `Add/Subtract ${b}`, `=${cell} ${op}`, `=${cell} ${op}`, `Adjusts ${cell} by ${b}.`, pairs, (s) => String(Number((Number(s) + b).toPrecision(10)))));
    }
  }

  // Binary IF classification
  const distinctOutputs = Array.from(new Set(pairs.map((p) => p.output)));
  if (distinctOutputs.length === 2 && nums.every((n) => !Number.isNaN(n.x))) {
    const [o1, o2] = distinctOutputs;
    const g1 = nums.filter((_, idx) => pairs[idx].output === o1).map((n) => n.x);
    const g2 = nums.filter((_, idx) => pairs[idx].output === o2).map((n) => n.x);
    const min1 = Math.min(...g1);
    const max2 = Math.max(...g2);
    if (min1 > max2) {
      const thresh = min1;
      const f = `=IF(${cell}>=${thresh}, ${q(o1)}, ${q(o2)})`;
      const c = makeCandidate('if-gte', `Conditional IF (>= ${thresh})`, f, f, `Returns "${o1}" when ${cell} is at least ${thresh}, otherwise "${o2}".`, pairs, (s) => (Number(s) >= thresh ? o1 : o2));
      if (c) out.push(c);
    } else {
      const min2 = Math.min(...g2);
      const max1 = Math.max(...g1);
      if (min2 > max1) {
        const thresh = min2;
        const f = `=IF(${cell}>=${thresh}, ${q(o2)}, ${q(o1)})`;
        const c = makeCandidate('if-gte-rev', `Conditional IF (>= ${thresh})`, f, f, `Returns "${o2}" when ${cell} is at least ${thresh}, otherwise "${o1}".`, pairs, (s) => (Number(s) >= thresh ? o2 : o1));
        if (c) out.push(c);
      }
    }
  }

  return out;
}

function tryMultiColumn(
  pairs: ExcelExamplePair[],
  startCell: string,
  colDelim: string,
): ExcelFormulaCandidate[] {
  const out: ExcelFormulaCandidate[] = [];
  if (!pairs.every((p) => p.input.includes(colDelim))) return out;
  const cols0 = pairs[0].input.split(colDelim).map((s) => s.trim());
  if (cols0.length < 2) return out;
  if (!pairs.every((p) => p.input.split(colDelim).length === cols0.length)) return out;

  const refs = cols0.map((_, i) => colRef(startCell, i));
  const range = `${refs[0]}:${refs[refs.length - 1]}`;
  const push = (c: ExcelFormulaCandidate | null) => {
    if (c) out.push(c);
  };

  // Join columns (paired Classic & / CONCATENATE vs Modern TEXTJOIN / CONCAT)
  for (const sep of [' ', ', ', '-', '_', '']) {
    const classic = `=${refs.join(sep ? ` & ${q(sep)} & ` : ' & ')}`;
    const modern = sep
      ? `=TEXTJOIN(${q(sep)}, TRUE, ${range})`
      : `=CONCAT(${range})`;
    push(
      makeCandidate(
        `join-${sep}`,
        `Join columns with "${sep || '(none)'}"`,
        classic,
        modern,
        `Combines ${range} with "${sep}".`,
        pairs,
        (s) => s.split(colDelim).map((x) => x.trim()).join(sep),
      ),
    );
  }

  // Range aggregate functions (SUM, AVERAGE, MIN, MAX, COUNT, COUNTA)
  const parseCols = (s: string) => s.split(colDelim).map((x) => x.trim());
  const allNumeric = pairs.every((p) =>
    parseCols(p.input).every((v) => v !== '' && !Number.isNaN(Number(v))),
  );

  push(
    makeCandidate(
      'range-counta',
      'Count Non-Empty Cells (COUNTA)',
      `=COUNTA(${range})`,
      `=COUNTA(${range})`,
      `Counts non-empty cells across ${range}.`,
      pairs,
      (s) => String(parseCols(s).filter((v) => v !== '').length),
    ),
  );

  if (allNumeric) {
    const toNums = (s: string) => parseCols(s).map((v) => Number(v));

    push(
      makeCandidate(
        'range-sum',
        'Sum Range (SUM)',
        `=SUM(${range})`,
        `=SUM(${range})`,
        `Adds all numbers in ${range}.`,
        pairs,
        (s) => String(Number(toNums(s).reduce((a, b) => a + b, 0).toPrecision(12))),
      ),
    );

    push(
      makeCandidate(
        'range-avg',
        'Average (AVERAGE)',
        `=AVERAGE(${range})`,
        `=AVERAGE(${range})`,
        `Calculates the arithmetic mean of ${range}.`,
        pairs,
        (s) => {
          const ns = toNums(s);
          return String(Number((ns.reduce((a, b) => a + b, 0) / ns.length).toPrecision(12)));
        },
      ),
    );

    push(
      makeCandidate(
        'range-min',
        'Minimum (MIN)',
        `=MIN(${range})`,
        `=MIN(${range})`,
        `Finds the smallest number in ${range}.`,
        pairs,
        (s) => String(Math.min(...toNums(s))),
      ),
    );

    push(
      makeCandidate(
        'range-max',
        'Maximum (MAX)',
        `=MAX(${range})`,
        `=MAX(${range})`,
        `Finds the largest number in ${range}.`,
        pairs,
        (s) => String(Math.max(...toNums(s))),
      ),
    );

    push(
      makeCandidate(
        'range-count',
        'Count Numbers (COUNT)',
        `=COUNT(${range})`,
        `=COUNT(${range})`,
        `Counts numeric cells in ${range}.`,
        pairs,
        (s) => String(toNums(s).length),
      ),
    );

    if (cols0.length === 2) {
      const [c1, c2] = refs;
      push(makeCandidate('col-diff', 'Subtract Columns', `=${c1} - ${c2}`, `=${c1} - ${c2}`, `Subtracts ${c2} from ${c1}.`, pairs, (s) => {
        const [a, b] = toNums(s);
        return String(Number((a - b).toPrecision(12)));
      }));
      push(makeCandidate('col-prod', 'Multiply Columns', `=${c1} * ${c2}`, `=${c1} * ${c2}`, `Multiplies ${c1} by ${c2}.`, pairs, (s) => {
        const [a, b] = toNums(s);
        return String(Number((a * b).toPrecision(12)));
      }));
      push(makeCandidate('col-div', 'Divide Columns', `=${c1} / ${c2}`, `=${c1} / ${c2}`, `Divides ${c1} by ${c2}.`, pairs, (s) => {
        const [a, b] = toNums(s);
        return b === 0 ? '#DIV/0!' : String(Number((a / b).toPrecision(12)));
      }));
    }
  }

  return out;
}

export function synthesizeExcelFormulas(
  pairs: ExcelExamplePair[],
  startCell = 'A2',
  colDelim = '|',
): ExcelFormulaCandidate[] {
  const validPairs = pairs.filter((p) => p.input.length > 0);
  if (validPairs.length === 0) return [];

  const cell = colRef(startCell, 0);
  const all: ExcelFormulaCandidate[] = [
    ...tryTextTransforms(validPairs, cell),
    ...tryDelimiterExtracts(validPairs, cell),
    ...trySubstitute(validPairs, cell),
    ...tryDateFormulas(validPairs, cell),
    ...tryNumericAndIf(validPairs, cell),
    ...tryMultiColumn(validPairs, startCell, colDelim),
  ];

  const deduped = new Map<string, ExcelFormulaCandidate>();
  for (const c of all) {
    const key = `${c.classicFormula}\u0000${c.modernFormula}`;
    if (!deduped.has(key)) {
      deduped.set(key, c);
    }
  }

  return Array.from(deduped.values()).sort((a, b) => {
    if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
    return a.classicFormula.length - b.classicFormula.length;
  });
}
