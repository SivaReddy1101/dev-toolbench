import type { TextToolDefinition, ToolOptionValues } from '../types';

const LANGS = ['english', 'spanish', 'french', 'italian', 'portuguese', 'czech', 'japanese', 'korean', 'simplified-chinese', 'traditional-chinese'] as const;
type Lang = (typeof LANGS)[number];

async function wordlist(lang: Lang): Promise<string[]> {
  const loaders: Record<Lang, () => Promise<{ wordlist: string[] }>> = {
    english: () => import('@scure/bip39/wordlists/english.js'),
    spanish: () => import('@scure/bip39/wordlists/spanish.js'),
    french: () => import('@scure/bip39/wordlists/french.js'),
    italian: () => import('@scure/bip39/wordlists/italian.js'),
    portuguese: () => import('@scure/bip39/wordlists/portuguese.js'),
    czech: () => import('@scure/bip39/wordlists/czech.js'),
    japanese: () => import('@scure/bip39/wordlists/japanese.js'),
    korean: () => import('@scure/bip39/wordlists/korean.js'),
    'simplified-chinese': () => import('@scure/bip39/wordlists/simplified-chinese.js'),
    'traditional-chinese': () => import('@scure/bip39/wordlists/traditional-chinese.js'),
  };
  return (await loaders[lang]()).wordlist;
}

const toHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

const tool: TextToolDefinition = {
  id: 'bip39',
  name: 'BIP39 Recovery Phrase Generator',
  category: 'Encryption & Keys',
  description:
    'Make a random 12–24 word BIP39 recovery phrase, check whether a phrase is valid (checksum), convert phrase ↔ entropy, and show the seed. Ten word lists. For learning and testing: never type a real wallet phrase into any website or tool.',
  keywords: ['BIP39 Recovery Phrase (Mnemonic) Generator & Checker', 'bip39', 'mnemonic', 'seed phrase', 'recovery phrase', 'wallet words', '12 words', '24 words', 'entropy', 'bip-39 checker'],
  kind: 'text',
  random: true,
  inputMode: 'compact',
  inputPlaceholder: 'Paste a phrase (12–24 words) or entropy hex — or choose “Generate” and leave this empty',
  options: [
    {
      id: 'action',
      label: 'Action',
      type: 'select',
      defaultValue: 'generate',
      choices: [
        { value: 'generate', label: 'Generate a new phrase' },
        { value: 'check', label: 'Check a phrase → entropy & seed' },
        { value: 'fromEntropy', label: 'Entropy (hex) → phrase' },
      ],
    },
    {
      id: 'words', showWhen: { option: 'action', is: ['generate'] },
      label: 'Number of words',
      type: 'select',
      defaultValue: '12',
      choices: ['12', '15', '18', '21', '24'].map((w) => ({ value: w, label: `${w} words (${(Number(w) / 3) * 32} bits)` })),
    },
    { id: 'lang', label: 'Word list', type: 'select', defaultValue: 'english', choices: LANGS.map((l) => ({ value: l, label: l.replace('-', ' ') })) },
    { id: 'passphrase', label: 'Optional passphrase (“25th word”) for the seed', type: 'text', defaultValue: '' },
  ],
  examples: [
    { label: 'Generate 24 words', input: '', options: { action: 'generate', words: '24' } },
    { label: 'Check test phrase', input: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about', options: { action: 'check' } },
    { label: 'Entropy → phrase', input: '7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f', options: { action: 'fromEntropy' } },
  ],
  reference: [
    {
      title: 'How a recovery phrase works',
      rows: [
        ['Random entropy (128–256 bits) + a short checksum is split into 11-bit pieces; each piece picks one of 2,048 words.'],
        ['The last word contains the checksum, so a typo is usually detected.'],
        ['The seed = PBKDF2-HMAC-SHA512(phrase, "mnemonic" + passphrase, 2048 rounds). A different passphrase gives a completely different wallet.'],
      ],
    },
  ],
  async run(input: string, o: ToolOptionValues) {
    const bip39 = await import('@scure/bip39');
    const lang = (String(o.lang ?? 'english') as Lang) || 'english';
    const list = await wordlist(lang);
    const action = String(o.action ?? 'generate');
    const pass = String(o.passphrase ?? '');

    if (action === 'generate') {
      const words = Number(o.words ?? 12);
      const phrase = bip39.generateMnemonic(list, (words / 3) * 32);
      const numbered = phrase
        .split(/\s+/)
        .map((w, i) => `${String(i + 1).padStart(2)}. ${w}`)
        .join('\n');
      return { output: `${phrase}\n\n${numbered}`, info: `${words} random words · generated on this computer` };
    }

    const text = input.trim().normalize('NFKD');
    if (!text) return { output: '' };

    if (action === 'fromEntropy') {
      const hex = text.replace(/^0x/i, '').replace(/\s+/g, '');
      if (!/^[0-9a-fA-F]+$/.test(hex) || ![32, 40, 48, 56, 64].includes(hex.length)) {
        return { output: '', error: 'Entropy must be 32, 40, 48, 56 or 64 hex characters (128–256 bits).' };
      }
      const bytes = new Uint8Array(hex.match(/../g)!.map((b) => parseInt(b, 16)));
      return { output: bip39.entropyToMnemonic(bytes, list) };
    }

    const words = text.split(/[\s　]+/);
    const unknown = words.filter((w) => !list.includes(w));
    if (![12, 15, 18, 21, 24].includes(words.length)) return { output: '', error: `A BIP39 phrase has 12, 15, 18, 21 or 24 words; this has ${words.length}.` };
    if (unknown.length) return { output: '', error: `Not in the ${lang} word list: ${unknown.slice(0, 5).join(', ')}` };
    if (!bip39.validateMnemonic(words.join(' '), list)) {
      return { output: '✗ Not valid: every word is in the list, but the checksum (last word) does not match. A word is wrong or the order changed.' };
    }
    const entropy = bip39.mnemonicToEntropy(words.join(' '), list);
    const seed = await bip39.mnemonicToSeed(words.join(lang === 'japanese' ? '　' : ' '), pass);
    return {
      output: [
        '✓ Valid phrase (checksum matches)',
        '',
        `Entropy (${entropy.length * 8} bits)  ${toHex(entropy)}`,
        `Seed (512 bits)${pass ? ' with passphrase' : ''}`,
        toHex(seed),
      ].join('\n'),
    };
  },
};

export default tool;
