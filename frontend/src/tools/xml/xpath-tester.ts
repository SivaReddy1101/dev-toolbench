import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import { select, useNamespaces } from 'xpath';
import type { TextToolDefinition, ToolOptionValues } from '../types';
import { XPATH_REFERENCE } from '../../data/references';

function extractNamespaces(doc: ReturnType<DOMParser['parseFromString']>): Record<string, string> {
  const ns: Record<string, string> = {};
  const root = doc.documentElement;
  if (!root || !root.attributes) return ns;

  for (let i = 0; i < root.attributes.length; i++) {
    const attr = root.attributes.item(i);
    if (!attr) continue;
    if (attr.name.startsWith('xmlns:')) {
      const prefix = attr.name.slice('xmlns:'.length);
      if (prefix && attr.value) {
        ns[prefix] = attr.value;
      }
    }
  }
  return ns;
}

function formatMatchedNode(node: globalThis.Node, serializer: XMLSerializer): string {
  // Node.ATTRIBUTE_NODE === 2, TEXT_NODE === 3, CDATA_SECTION_NODE === 4, COMMENT_NODE === 8
  if (node.nodeType === 2) {
    const attr = node as Attr;
    return `${attr.name}="${attr.value}"`;
  }
  if (node.nodeType === 3 || node.nodeType === 4) {
    return node.nodeValue ?? '';
  }
  if (node.nodeType === 8) {
    return `<!--${node.nodeValue ?? ''}-->`;
  }
  return serializer.serializeToString(node as unknown as Parameters<XMLSerializer['serializeToString']>[0]);
}

const xpathTesterTool: TextToolDefinition = {
  id: 'xpath-tester',
  name: 'XPath Query Tester',
  category: 'XML Tools',
  description: 'Evaluate XPath 1.0 expressions against XML documents.',
  keywords: ['XPath Tester (Query XML)', 'xpath 1.0 tester', 'xml', 'xpath', 'query', 'selector', 'dom', 'xmldom'],
  kind: 'text',
  reference: XPATH_REFERENCE,
  inputLabel: 'XML Input',
  outputLabel: 'XPath Matches',
  inputPlaceholder: '<library>\n  <book id="1"><title>Dune</title></book>\n  <book id="2"><title>Foundation</title></book>\n</library>',
  outputPlaceholder: 'Matching nodes or scalar result will appear here...',
  options: [
    {
      id: 'xpath',
      label: 'XPath Expression',
      type: 'text',
      defaultValue: '//*',
      placeholder: '//book/title/text()',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const expr = typeof options.xpath === 'string' ? options.xpath.trim() : '';
    if (!expr) {
      return { output: '', error: 'Please enter an XPath expression.' };
    }

    const parseErrors: string[] = [];
    let doc: ReturnType<DOMParser['parseFromString']>;
    try {
      const parser = new DOMParser({
        onError: (level, msg) => {
          if (level === 'error' || level === 'fatalError') {
            parseErrors.push(msg);
          }
        },
      });
      doc = parser.parseFromString(trimmed, 'application/xml');
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Malformed XML.';
      return { output: '', error: `Invalid XML: ${detail}` };
    }

    if (parseErrors.length > 0 || !doc.documentElement) {
      return {
        output: '',
        error: `Invalid XML: ${parseErrors[0] ?? 'No root element found.'}`,
      };
    }

    try {
      const ns = extractNamespaces(doc);
      const evaluator = Object.keys(ns).length > 0 ? useNamespaces(ns) : select;
      const result = evaluator(expr, doc as unknown as globalThis.Node);

      if (!Array.isArray(result)) {
        const scalarStr = String(result);
        return {
          output: scalarStr,
          info: `Scalar result (${typeof result})`,
        };
      }

      if (result.length === 0) {
        return {
          output: '',
          info: '0 matches found',
        };
      }

      const serializer = new XMLSerializer();
      const formatted = result.map((node) => formatMatchedNode(node, serializer));
      return {
        output: formatted.join('\n'),
        info: `${result.length} match${result.length === 1 ? '' : 'es'} found`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid XPath expression.';
      return { output: '', error: `XPath evaluation failed: ${detail}` };
    }
  },
};

export default xpathTesterTool;
