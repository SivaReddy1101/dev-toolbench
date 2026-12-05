import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'exchange-rate',
  name: 'Currency Converter',
  category: 'Numbers & Maths',
  description: 'Convert between currencies with European Central Bank reference rates (fetched only when you ask, then kept for offline use) or with a rate you type.',
  keywords: ['Currency Exchange-Rate Calculator', 'currency converter', 'exchange rate', 'usd to inr', 'eur to usd', 'forex', 'fx'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ExchangeRateView'),
};

export default tool;
