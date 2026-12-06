import type { CustomToolDefinition } from '../types';

const excelFormulaGeneratorTool: CustomToolDefinition = {
  id: 'excel-formula-generator',
  name: 'Excel Formula Generator',
  category: 'Code Generation',
  description:
    'Generate Excel & Google Sheets formulas from Input → Expected Output examples, with both Classic and Excel 365 variants.',
  keywords: [
    'excel',
    'formula',
    'sheets',
    'spreadsheet',
    'textbefore',
    'textafter',
    'substitute',
    'left',
    'mid',
    'if',
    'examples',
  ],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ExcelFormulaGenView'),
};

export default excelFormulaGeneratorTool;
