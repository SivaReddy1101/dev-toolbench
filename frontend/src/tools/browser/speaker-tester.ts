import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'speaker-tester',
  name: 'Speaker & Headphone Tester',
  category: 'Device Tests',
  description: 'Play sound on the left, right or both channels to check stereo, a 20 Hz–20 kHz sweep, a tone of any pitch and white noise.',
  keywords: ['Speaker & Headphone Tester (left / right)', 'speaker test', 'left right audio test', 'stereo test', 'headphone test', 'sound test', 'frequency sweep'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/SpeakerTesterView'),
};

export default tool;
