import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'keycode-info',
  name: 'Key Code Finder',
  category: 'Device Tests',
  description: 'Press any key to see its key, code, keyCode, which, location and modifier flags, for keyboard shortcut and game code.',
  keywords: ['Keyboard Key Code Viewer', 'keycode info', 'keycode', 'key code', 'event.key', 'event.code', 'keyboard event', 'javascript key'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/KeycodeView'),
};

export default tool;
