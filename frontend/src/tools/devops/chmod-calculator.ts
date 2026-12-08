import type { TextToolDefinition, ToolOptionValues } from '../types';
import { CHMOD_REFERENCE } from '../../data/references';

function octalDigitToRwx(digit: number): string {
  return (digit & 4 ? 'r' : '-') + (digit & 2 ? 'w' : '-') + (digit & 1 ? 'x' : '-');
}

/** Third letter of a triplet: x / - normally; s / S (setuid, setgid) or t / T (sticky) when a special bit is set. */
const SPECIAL_LETTER = ['s', 's', 't'];

function rwxTripletToDigit(triplet: string, position: number): { digit: number; special: boolean } | null {
  const sp = SPECIAL_LETTER[position];
  if (!new RegExp(`^[r-][w-][x\\-${sp}${sp.toUpperCase()}]$`).test(triplet)) return null;
  let digit = 0;
  if (triplet[0] === 'r') digit += 4;
  if (triplet[1] === 'w') digit += 2;
  if (triplet[2] === 'x' || triplet[2] === sp) digit += 1;
  return { digit, special: triplet[2] === sp || triplet[2] === sp.toUpperCase() };
}

/** rwx letters for one digit; `special` puts s/S (or t/T for others) in the execute slot. */
function tripletLetters(digit: number, special: boolean, position: number): string {
  const base = octalDigitToRwx(digit);
  if (!special) return base;
  const sp = SPECIAL_LETTER[position];
  return base.slice(0, 2) + (digit & 1 ? sp : sp.toUpperCase());
}

function describeTriplet(digit: number): string {
  const parts: string[] = [];
  if (digit & 4) parts.push('read');
  if (digit & 2) parts.push('write');
  if (digit & 1) parts.push('execute');
  return parts.length > 0 ? parts.join(', ') : 'none';
}

const tool: TextToolDefinition = {
  id: 'chmod-calculator',
  name: 'chmod Permission Calculator',
  category: 'Shell, Git & Scheduling',
  description: 'Convert between octal (e.g. 755), symbolic (e.g. rwxr-xr-x), and chmod commands.',
  keywords: ['Linux File Permissions (chmod 755…)', 'chmod permissions calculator', 'chmod', 'permissions', 'octal', 'symbolic', 'unix', 'linux', 'rwx'],
  kind: 'text',
  reference: CHMOD_REFERENCE,
  inputMode: 'line',
  options: [
    {
      id: 'targetPath',
      label: 'Target Path',
      type: 'text',
      defaultValue: 'script.sh',
    },
    {
      id: 'recursive',
      label: 'Recursive (-R)',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  inputLabel: 'Octal (e.g. 755) or Symbolic (e.g. rwxr-xr-x or -rwxr-xr-x)',
  outputLabel: 'Permissions Breakdown & Command',
  inputPlaceholder: '755 or rwxr-xr-x',
  run(input: string, options: ToolOptionValues) {
    const raw = input.trim();
    if (!raw) {
      return { output: '', error: 'Please enter an octal mode (e.g. 755) or symbolic mode (e.g. rwxr-xr-x).' };
    }

    let owner: number;
    let group: number;
    let others: number;
    let specialDigit = 0;

    if (/^[0-7]{3,4}$/.test(raw)) {
      const digits = raw.length === 4 ? raw.slice(1) : raw;
      if (raw.length === 4) specialDigit = Number(raw[0]);
      owner = Number(digits[0]);
      group = Number(digits[1]);
      others = Number(digits[2]);
    } else {
      const normalized = raw.length === 10 && /^[-dlcbps]/.test(raw) ? raw.slice(1) : raw;
      if (normalized.length !== 9) {
        return {
          output: '',
          error: 'Invalid mode. Enter 3-4 octal digits (e.g. 755) or 9-10 symbolic characters (e.g. rwxr-xr-x).',
        };
      }
      const o = rwxTripletToDigit(normalized.slice(0, 3), 0);
      const g = rwxTripletToDigit(normalized.slice(3, 6), 1);
      const t = rwxTripletToDigit(normalized.slice(6, 9), 2);
      if (o === null || g === null || t === null) {
        return {
          output: '',
          error: 'Invalid symbolic permission string. Use r, w, x or - (s/S for setuid/setgid, t/T for sticky), e.g. rwxr-xr-x.',
        };
      }
      owner = o.digit;
      group = g.digit;
      others = t.digit;
      specialDigit = (o.special ? 4 : 0) + (g.special ? 2 : 0) + (t.special ? 1 : 0);
    }

    const octal = `${specialDigit ? specialDigit : ''}${owner}${group}${others}`;
    const symbolic =
      tripletLetters(owner, !!(specialDigit & 4), 0) +
      tripletLetters(group, !!(specialDigit & 2), 1) +
      tripletLetters(others, !!(specialDigit & 1), 2);
    const specialNames = [
      specialDigit & 4 ? 'setuid (runs as the file owner)' : '',
      specialDigit & 2 ? 'setgid (runs as the group / new files inherit the group)' : '',
      specialDigit & 1 ? 'sticky (only owners can delete files in the folder)' : '',
    ].filter(Boolean);
    const target = String(options.targetPath || 'file').trim() || 'file';
    const flag = options.recursive ? '-R ' : '';

    const output = [
      `Octal:    ${octal}`,
      `Symbolic: ${symbolic} (ls -l: -${symbolic})`,
      `Command:  chmod ${flag}${octal} ${target}`,
      '',
      'Breakdown:',
      ...(specialDigit ? [`  Special(${specialDigit}): ${specialNames.join(', ')}`] : []),
      `  Owner  (${owner}): ${describeTriplet(owner)}`,
      `  Group  (${group}): ${describeTriplet(group)}`,
      `  Others (${others}): ${describeTriplet(others)}`,
    ].join('\n');

    return { output };
  },
};

export default tool;
