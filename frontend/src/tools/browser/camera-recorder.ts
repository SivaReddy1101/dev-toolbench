import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'camera-recorder',
  name: 'Camera & Microphone Recorder',
  category: 'Browser & Device',
  description: 'Take photos and record video (with or without sound) from your webcam, then download them. Everything stays on this computer.',
  keywords: ['camera recorder', 'webcam', 'record video', 'photo', 'microphone', 'mediarecorder'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/CameraRecorderView'),
};

export default tool;
