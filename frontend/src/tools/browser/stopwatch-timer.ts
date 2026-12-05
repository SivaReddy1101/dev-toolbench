import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'stopwatch-timer',
  name: 'Stopwatch & Countdown Timer',
  category: 'Browser & Device',
  description: 'A stopwatch with laps and a countdown timer with an alarm sound, accurate to the millisecond.',
  keywords: ['chronometer', 'stopwatch', 'countdown', 'timer', 'lap', 'alarm', 'pomodoro'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/StopwatchView'),
};

export default tool;
