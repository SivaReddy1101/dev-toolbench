import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'emoji-picker',
  name: 'Emoji Picker',
  category: 'Characters & Symbols',
  description: 'Search and copy every emoji by name, with skin tones. Shows each emoji’s code points and how to write it in HTML, JavaScript, Python, CSS and URLs.',
  keywords: ['Emoji Picker & Codes (😀 → U+1F600)', 'emoji', 'emoji picker', 'copy emoji', 'emoji search', 'emoji code', 'unicode emoji', 'skin tone', 'emoji html code'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/EmojiPickerView'),
};

export default tool;
