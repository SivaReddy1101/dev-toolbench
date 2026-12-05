import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'mouse-tester',
  name: 'Mouse Tester',
  category: 'Device Tests',
  description: 'Test every mouse button including back/forward, spot a switch that double-clicks by itself, the scroll wheel and tilt, and movement rate.',
  keywords: ['Mouse Tester (buttons, double-click, wheel)', 'mouse test', 'click test', 'double click test', 'scroll wheel test', 'mouse button test'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/MouseTesterView'),
};

export default tool;
