import { compareSync, hashSync } from 'bcryptjs';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const bcryptTool: TextToolDefinition = {
  id: 'bcrypt-tool',
  name: 'Bcrypt Hash Generator & Checker',
  category: 'Passwords, Tokens & Auth',
  description: 'Generate bcrypt password hashes and verify passwords against existing hashes.',
  keywords: ['Password Hash & Check (bcrypt)', 'bcrypt hash & verify', 'bcrypt', 'password', 'hash', 'verify', 'salt', 'rounds', 'cost'],
  kind: 'text',
  inputLabel: 'Password / Plaintext',
  outputLabel: 'Bcrypt Hash / Verification Result',
  inputPlaceholder: 'Enter password to hash or verify...',
  outputPlaceholder: 'Bcrypt hash or verification result will appear here...',
  allowSwap: false,
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'hash',
      choices: [
        { value: 'hash', label: 'Hash Password' },
        { value: 'verify', label: 'Verify Password' },
      ],
    },
    {
      id: 'rounds',
      label: 'Cost Factor (Rounds)',
      type: 'number',
      defaultValue: 10,
      min: 4,
      max: 14,
      step: 1,
    },
    {
      id: 'hashToVerify',
      label: 'Hash to Verify (Verify mode)',
      type: 'text',
      defaultValue: '',
      placeholder: 'Paste bcrypt hash ($2a$/$2b$/$2y$...) here',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const mode = options.mode === 'verify' ? 'verify' : 'hash';

    try {
      if (mode === 'hash') {
        const rawRounds = Number(options.rounds ?? 10);
        if (!Number.isFinite(rawRounds) || rawRounds < 4 || rawRounds > 14) {
          return {
            output: '',
            error: 'Cost factor (rounds) must be a number between 4 and 14.',
          };
        }
        const rounds = Math.round(rawRounds);
        const hashed = hashSync(input, rounds);
        return {
          output: hashed,
          info: `Generated bcrypt hash with cost factor ${rounds}`,
        };
      }

      const targetHash = String(options.hashToVerify ?? '').trim();
      if (!targetHash) {
        return {
          output: '',
          error: 'Please enter a bcrypt hash in "Hash to Verify".',
        };
      }

      if (!/^\$2[aby]\$\d{2}\$.{53}$/.test(targetHash)) {
        return {
          output: '',
          error: 'Invalid bcrypt hash format. Expected $2a$, $2b$, or $2y$ followed by cost and 53-character salt/hash.',
        };
      }

      const matches = compareSync(input, targetHash);
      return {
        output: matches
          ? 'MATCH: The password matches the bcrypt hash.'
          : 'NO MATCH: The password does not match the bcrypt hash.',
        info: matches ? 'Password verified' : 'Password mismatch',
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected bcrypt error.';
      return {
        output: '',
        error: `Bcrypt operation failed: ${detail}`,
      };
    }
  },
};

export default bcryptTool;
