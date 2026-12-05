import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'mic-tester',
  name: 'Microphone Tester',
  category: 'Device Tests',
  description: 'Check that a microphone works: live input level, waveform, clipping warning, choose the device, and record 5 seconds to hear yourself back.',
  keywords: ['Microphone Tester (level meter, waveform, playback)', 'mic test', 'microphone test', 'test microphone', 'audio input', 'headset mic', 'input level'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/MicTesterView'),
};

export default tool;
