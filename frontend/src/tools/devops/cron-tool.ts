import type { CustomToolDefinition } from '../types';
import cronExplainer from '../../utils/cron-explain';

const tool: CustomToolDefinition = {
  id: 'cron-tool',
  name: 'Cron Expression Generator & Explainer',
  category: 'Shell, Git & Scheduling',
  description:
    'Build a cron schedule from simple choices or paste an existing one: see what it means field by field, the next run times in any time zone, and ready-to-paste crontab, Kubernetes and GitHub Actions lines.',
  keywords: ['Cron Maker & Explainer (build, read, next runs)', 'cron', 'crontab', 'cron expression', 'cron builder', 'cron generator', 'cron parser', 'explain cron', 'schedule', 'quartz', 'next run', 'every 5 minutes'],
  kind: 'custom',
  options: [],
  reference: cronExplainer.reference,
  component: () => import('../../components/custom/CronStudioView'),
};

export default tool;
