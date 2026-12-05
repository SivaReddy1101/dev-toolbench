import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'mermaid-editor',
  name: 'Diagram Editor (Mermaid)',
  category: 'Images & Visuals',
  description: 'Live Mermaid diagram editor with templates, themes, and SVG export.',
  keywords: ['mermaid diagram editor', 'mermaid', 'diagram', 'flowchart', 'sequence', 'erd', 'chart', 'svg'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/MermaidEditorView'),
};

export default tool;
