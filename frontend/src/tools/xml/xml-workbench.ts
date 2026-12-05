import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'xml-workbench',
  name: 'XML Validate & Transform (XSD, XSLT)',
  category: 'XML Workbench',
  description: 'Validate XML against an XSD schema or transform XML with an XSLT stylesheet.',
  keywords: ['xml xsd & xslt workbench', 'xml', 'xsd', 'xslt', 'schema', 'validate', 'transform', 'stylesheet'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/XmlWorkbenchView'),
};

export default tool;
