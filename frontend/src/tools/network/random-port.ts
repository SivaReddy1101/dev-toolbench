import type { TextToolDefinition, ToolOptionValues } from '../types';

/** Well-known service ports to avoid when picking a port for a new app. */
const AVOID = new Set([1080, 1433, 1521, 2049, 2375, 2376, 3000, 3306, 3389, 4200, 5000, 5173, 5432, 5672, 5900, 6379, 8000, 8008, 8080, 8081, 8443, 8888, 9000, 9090, 9200, 9300, 11211, 15672, 27017]);

const tool: TextToolDefinition = {
  id: 'random-port-generator',
  name: 'Random Port Generator',
  category: 'IP & Network',
  description: 'Pick random port numbers for a new service, skipping well-known ports (0–1023) and ports popular apps already use (3000, 5432, 8080…).',
  keywords: ['Random Port Number Generator', 'random port generator', 'port', 'free port', 'dev server', 'ephemeral'],
  kind: 'text',
  resultView: { kind: 'list' },
  random: true,
  generatorMode: true,
  allowSwap: false,
  options: [
    { id: 'count', label: 'How many', type: 'number', defaultValue: 5, min: 1, max: 100 },
    { id: 'min', label: 'From', type: 'number', defaultValue: 1024, min: 1, max: 65535 },
    { id: 'max', label: 'To', type: 'number', defaultValue: 49151, min: 1, max: 65535 },
    { id: 'avoid', label: 'Skip ports common apps use', type: 'boolean', defaultValue: true },
  ],
  run(_input: string, options: ToolOptionValues) {
    const count = Math.max(1, Math.min(100, Number(options.count) || 5));
    let min = Math.max(1, Number(options.min) || 1024);
    let max = Math.min(65535, Number(options.max) || 49151);
    if (min > max) [min, max] = [max, min];
    const picked = new Set<number>();
    const buf = new Uint32Array(1);
    let guard = 0;
    while (picked.size < Math.min(count, max - min + 1) && guard++ < 100000) {
      crypto.getRandomValues(buf);
      const p = min + (buf[0] % (max - min + 1));
      if (options.avoid !== false && AVOID.has(p)) continue;
      picked.add(p);
    }
    return { output: [...picked].join('\n'), info: `Range ${min}–${max}. Check it is free: netstat -ano | findstr :PORT (Windows) or ss -ltn (Linux).` };
  },
};

export default tool;
