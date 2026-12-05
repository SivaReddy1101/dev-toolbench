import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'keyboard-tester',
  name: 'Keyboard Tester',
  category: 'Device Tests',
  description: 'Press keys on an on-screen keyboard to see which ones work, how many keys can be held at once (ghosting / rollover), and the key codes.',
  keywords: ['Keyboard Tester (every key, rollover)', 'keyboard test', 'key tester', 'ghosting', 'n-key rollover', 'stuck key', 'broken key'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/KeyboardTesterView'),
};

export default tool;
