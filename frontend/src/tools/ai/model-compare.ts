import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'model-compare',
  name: 'AI Model Comparison',
  category: 'AI Helpers',
  description: 'Compare AI models side by side: context window, max output, input and output price, and the cost of your own workload. Every cell is editable and your changes are saved in this browser.',
  keywords: ['AI Model Comparison Table (price, context, output)', 'llm comparison', 'model pricing', 'gpt vs claude', 'gemini price', 'context window', 'token cost', 'compare models'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ModelCompareView'),
};

export default tool;
