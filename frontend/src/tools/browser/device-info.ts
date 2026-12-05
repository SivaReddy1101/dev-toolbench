import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'device-info',
  name: 'Device & Browser Information',
  category: 'Browser & Device',
  description: 'Screen size, pixel ratio, browser, OS, language, time zone, CPU cores, memory, network, touch and colour-scheme details of this device.',
  keywords: ['device information', 'screen resolution', 'viewport', 'user agent', 'pixel ratio', 'browser info', 'what is my browser'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/DeviceInfoView'),
};

export default tool;
