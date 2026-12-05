import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';
import { SPECIFICITY_REFERENCE } from '../../data/references';

interface Specificity {
  ids: number;
  classes: number;
  elements: number;
}

const LEGACY_PSEUDO_ELEMENTS = new Set([':before', ':after', ':first-line', ':first-letter']);

function hasBalancedDelimiters(str: string): boolean {
  let parens = 0;
  let brackets = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (inSingle || inDouble) continue;

    if (ch === '(') parens++;
    else if (ch === ')') parens--;
    else if (ch === '[') brackets++;
    else if (ch === ']') brackets--;

    if (parens < 0 || brackets < 0) return false;
  }

  return parens === 0 && brackets === 0 && !inSingle && !inDouble;
}

function splitTopLevelSelectors(input: string): string[] {
  const selectors: string[] = [];
  let current = '';
  let parens = 0;
  let brackets = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\\' && i + 1 < input.length) {
      current += ch + input[i + 1];
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '(') parens++;
      else if (ch === ')') parens--;
      else if (ch === '[') brackets++;
      else if (ch === ']') brackets--;
      else if ((ch === ',' || ch === '\n') && parens === 0 && brackets === 0) {
        if (current.trim()) selectors.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) selectors.push(current.trim());
  return selectors;
}

function calculateSelectorSpecificity(selector: string): Specificity {
  let ids = 0;
  let classes = 0;
  let elements = 0;

  let cleaned = selector.trim();

  // Strip quoted strings inside attributes
  cleaned = cleaned.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');

  // Handle functional pseudo-classes: :where(...) adds 0, :is()/:not()/:has() take max inner argument specificity
  cleaned = cleaned.replace(/:(where|is|not|has)\(([^()]*)\)/gi, (_match, fn: string, inner: string) => {
    const fnLower = fn.toLowerCase();
    if (fnLower === 'where') {
      return '';
    }
    const innerSelectors = splitTopLevelSelectors(inner);
    let best: Specificity = { ids: 0, classes: 0, elements: 0 };
    for (const s of innerSelectors) {
      const spec = calculateSelectorSpecificity(s);
      if (
        spec.ids > best.ids ||
        (spec.ids === best.ids && spec.classes > best.classes) ||
        (spec.ids === best.ids && spec.classes === best.classes && spec.elements > best.elements)
      ) {
        best = spec;
      }
    }
    ids += best.ids;
    classes += best.classes;
    elements += best.elements;
    return '';
  });

  // Attribute selectors [...]
  cleaned = cleaned.replace(/\[[^\]]*\]/g, () => {
    classes++;
    return '';
  });

  // Pseudo-elements ::name
  cleaned = cleaned.replace(/::[a-zA-Z_-][a-zA-Z0-9_-]*/g, () => {
    elements++;
    return '';
  });

  // Pseudo-classes :name(...) or :name
  cleaned = cleaned.replace(/:[a-zA-Z_-][a-zA-Z0-9_-]*(?:\([^)]*\))?/g, (match) => {
    if (LEGACY_PSEUDO_ELEMENTS.has(match.toLowerCase())) {
      elements++;
    } else {
      classes++;
    }
    return '';
  });

  // ID selectors #id
  cleaned = cleaned.replace(/#[a-zA-Z_-][a-zA-Z0-9_-]*/g, () => {
    ids++;
    return '';
  });

  // Class selectors .class
  cleaned = cleaned.replace(/\.[a-zA-Z_-][a-zA-Z0-9_-]*/g, () => {
    classes++;
    return '';
  });

  // Remove universal selector and combinators
  cleaned = cleaned.replace(/[*>+~]/g, ' ');

  // Remaining type/element selectors
  const typeTokens = cleaned.trim().split(/\s+/).filter(Boolean);
  for (const token of typeTokens) {
    if (/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(token)) {
      elements++;
    }
  }

  return { ids, classes, elements };
}

function compareSpecificity(a: Specificity, b: Specificity): number {
  if (a.ids !== b.ids) return b.ids - a.ids;
  if (a.classes !== b.classes) return b.classes - a.classes;
  return b.elements - a.elements;
}

const specificityCalculator: TextToolDefinition = {
  id: 'specificity-calculator',
  name: 'CSS Specificity Calculator',
  category: 'CSS & Colour',
  description: 'Calculate CSS selector specificity as (ID, Class/Attr/Pseudo-class, Element/Pseudo-element).',
  keywords: ['Which CSS Rule Wins? (Specificity)', 'css specificity calculator', 'css', 'specificity', 'selector', 'cascade', 'weight', 'id', 'class'],
  kind: 'text',
  resultView: { kind: 'cards' },
  reference: SPECIFICITY_REFERENCE,
  inputMode: 'compact',
  inputLabel: 'CSS Selectors (one per line or comma-separated)',
  inputPlaceholder: '#nav .item > a:hover\nul#menu li.active::before',
  outputLabel: 'Specificity Breakdown',
  options: [
    {
      id: 'sortBySpecificity',
      label: 'Sort Highest to Lowest',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return { output: '', error: 'Please enter one or more CSS selectors.' };
      }

      const selectors = splitTopLevelSelectors(trimmed);
      if (selectors.length === 0) {
        return { output: '', error: 'Please enter one or more CSS selectors.' };
      }

      const items: Array<{ selector: string; spec: Specificity }> = [];
      for (const sel of selectors) {
        if (!hasBalancedDelimiters(sel)) {
          return { output: '', error: `Unbalanced brackets, parentheses, or quotes in selector: "${sel}"` };
        }
        items.push({ selector: sel, spec: calculateSelectorSpecificity(sel) });
      }

      if (Boolean(options.sortBySpecificity)) {
        items.sort((a, b) => compareSpecificity(a.spec, b.spec));
      }

      const lines = items.map(
        ({ selector, spec }) =>
          `${selector}\n  Specificity: (${spec.ids}, ${spec.classes}, ${spec.elements}) — IDs: ${spec.ids}, Classes/Attrs/Pseudo-classes: ${spec.classes}, Elements/Pseudo-elements: ${spec.elements}`
      );

      return {
        output: lines.join('\n\n'),
        info: `Calculated specificity for ${items.length} selector${items.length === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to calculate CSS specificity.',
      };
    }
  },
};

export default specificityCalculator;
