import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'xml-workbench',
  name: 'XML Validator & XSLT Transformer',
  category: 'XML Tools',
  description: 'Validate XML against an XSD schema or transform XML with an XSLT stylesheet.',
  keywords: ['XML Validate & Transform (XSD, XSLT)', 'xml xsd & xslt workbench', 'xml', 'xsd', 'xslt', 'schema', 'validate', 'transform', 'stylesheet'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/XmlWorkbenchView'),
};

export default tool;
