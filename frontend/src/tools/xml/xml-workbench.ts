import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'xml-workbench',
  name: 'XML Validator & XSLT Transformer',
  category: 'XML Tools',
  description: 'Validate XML against an XSD schema or transform it with an XSLT 1.0 stylesheet, using the real libxml2 and libxslt engines in your browser (Chrome and Edge included, no helper needed).',
  keywords: ['XML Validate & Transform (XSD, XSLT)', 'xml xsd & xslt workbench', 'xml', 'xsd', 'xslt', 'schema', 'validate', 'transform', 'stylesheet'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/XmlWorkbenchView'),
};

export default tool;
