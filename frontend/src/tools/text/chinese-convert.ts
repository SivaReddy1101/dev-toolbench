import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'chinese-convert',
  name: 'Chinese Pinyin & Traditional Converter',
  category: 'Characters & Symbols',
  description:
    'Convert Chinese characters to pinyin (with tone marks, tone numbers or no tones, initials only, or pinyin above each character), and convert Simplified ↔ Traditional Chinese (Taiwan, Hong Kong or standard) using OpenCC phrase dictionaries.',
  keywords: ['Chinese → Pinyin & Simplified ↔ Traditional', 'pinyin', 'chinese to pinyin', 'simplified to traditional', 'traditional to simplified', '简体', '繁體', 'opencc', 'hanzi', 'tone marks', 'chinese converter'],
  kind: 'text',
  inputPlaceholder: '汉字转拼音，简体转繁体。',
  options: [
    {
      id: 'action',
      label: 'Convert to',
      type: 'select',
      defaultValue: 'pinyin-marks',
      choices: [
        { value: 'pinyin-marks', label: 'Pinyin with tone marks (hàn zì)' },
        { value: 'pinyin-num', label: 'Pinyin with tone numbers (han4 zi4)' },
        { value: 'pinyin-none', label: 'Pinyin without tones (han zi)' },
        { value: 'pinyin-first', label: 'First letters only (hz)' },
        { value: 'pinyin-pair', label: 'Character + pinyin (汉(hàn)字(zì))' },
        { value: 'pinyin-ruby', label: 'HTML <ruby> (pinyin above characters)' },
        { value: 's2t', label: 'Simplified → Traditional (standard)' },
        { value: 's2tw', label: 'Simplified → Traditional (Taiwan phrases)' },
        { value: 's2hk', label: 'Simplified → Traditional (Hong Kong)' },
        { value: 't2s', label: 'Traditional → Simplified' },
      ],
    },
    { id: 'joinSyllables', label: 'Join pinyin syllables without spaces', type: 'boolean', defaultValue: false },
  ],
  examples: [
    { label: 'Pinyin', input: '我们一起学习中文。重庆银行' },
    { label: 'To Traditional (Taiwan)', input: '软件和硬件的发展推动了网络服务。', options: { action: 's2tw' } },
    { label: 'To Simplified', input: '軟體與硬體的發展推動了網路服務。', options: { action: 't2s' } },
  ],
  async run(input: string, o: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    if (!/\p{Script=Han}/u.test(input)) return { output: input, info: 'No Chinese characters found; text unchanged.' };
    const action = String(o.action ?? 'pinyin-marks');

    if (action.startsWith('pinyin')) {
      const { pinyin } = await import('pinyin-pro');
      const sep = o.joinSyllables ? '' : ' ';
      switch (action) {
        case 'pinyin-marks':
          return { output: pinyin(input, { toneType: 'symbol', separator: sep, nonZh: 'consecutive' }) };
        case 'pinyin-num':
          return { output: pinyin(input, { toneType: 'num', separator: sep, nonZh: 'consecutive' }) };
        case 'pinyin-none':
          return { output: pinyin(input, { toneType: 'none', separator: sep, nonZh: 'consecutive' }) };
        case 'pinyin-first':
          return { output: pinyin(input, { pattern: 'first', toneType: 'none', separator: sep, nonZh: 'consecutive' }) };
        default: {
          const parts = pinyin(input, { type: 'all', toneType: 'symbol', nonZh: 'consecutive' }) as unknown as { origin: string; pinyin: string; isZh: boolean }[];
          if (action === 'pinyin-pair') return { output: parts.map((p) => (p.isZh ? `${p.origin}(${p.pinyin})` : p.origin)).join('') };
          return {
            output: `<ruby>${parts.map((p) => (p.isZh ? `${p.origin}<rt>${p.pinyin}</rt>` : `</ruby>${p.origin.replace(/</g, '&lt;')}<ruby>`)).join('')}</ruby>`.replace(/<ruby><\/ruby>/g, ''),
          };
        }
      }
    }

    const OpenCC = await import('opencc-js');
    const pairs: Record<string, { from: string; to: string }> = {
      s2t: { from: 'cn', to: 't' },
      s2tw: { from: 'cn', to: 'twp' },
      s2hk: { from: 'cn', to: 'hk' },
      t2s: { from: 't', to: 'cn' },
    };
    const pair = pairs[action];
    if (!pair) return { output: '', error: 'Unknown conversion.' };
    if (action === 't2s') {
      // accept Taiwan / Hong Kong forms as input too
      const fromTw = OpenCC.Converter({ from: 'twp', to: 'cn' });
      const fromHk = OpenCC.Converter({ from: 'hk', to: 'cn' });
      return { output: fromHk(fromTw(input)) };
    }
    return { output: OpenCC.Converter(pair)(input) };
  },
};

export default tool;
