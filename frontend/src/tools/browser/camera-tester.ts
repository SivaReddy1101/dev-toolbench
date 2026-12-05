import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'camera-tester',
  name: 'Webcam Tester',
  category: 'Device Tests',
  description: 'Check a webcam: live preview, choose the camera, real resolution and measured frames per second, mirror, and save a snapshot.',
  keywords: ['Webcam Tester (resolution, frame rate, snapshot)', 'webcam test', 'camera test', 'test camera', 'fps', 'resolution'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/CameraTesterView'),
};

export default tool;
