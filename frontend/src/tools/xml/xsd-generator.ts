import { DOMParser } from '@xmldom/xmldom';
import type { TextToolDefinition, ToolOptionValues } from '../types';

type XsdSimpleType =
  | 'xs:string'
  | 'xs:integer'
  | 'xs:decimal'
  | 'xs:boolean'
  | 'xs:date'
  | 'xs:dateTime';

interface AttrModel {
  name: string;
  type: XsdSimpleType;
  required: boolean;
  seenCount: number;
}

interface ElementModel {
  name: string;
  seenCount: number;
  minOccurs: number;
  maxOccurs: number | 'unbounded';
  attributes: Map<string, AttrModel>;
  children: Map<string, ElementModel>;
  childOrder: string[];
  textType: XsdSimpleType | null;
  hasNonEmptyText: boolean;
  hasMixedContent: boolean;
}

type XmlNode = ReturnType<DOMParser['parseFromString']>['documentElement'];

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function inferSimpleType(raw: string, inferTypes: boolean): XsdSimpleType {
  if (!inferTypes) return 'xs:string';
  const v = raw.trim();
  if (!v) return 'xs:string';
  if (v === 'true' || v === 'false') return 'xs:boolean';
  if (/^-?\d+$/.test(v)) return 'xs:integer';
  if (/^-?\d+\.\d+$/.test(v)) return 'xs:decimal';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'xs:date';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/.test(v)) {
    return 'xs:dateTime';
  }
  return 'xs:string';
}

function mergeSimpleTypes(a: XsdSimpleType | null, b: XsdSimpleType): XsdSimpleType {
  if (!a) return b;
  if (a === b) return a;
  if (
    (a === 'xs:integer' && b === 'xs:decimal') ||
    (a === 'xs:decimal' && b === 'xs:integer')
  ) {
    return 'xs:decimal';
  }
  return 'xs:string';
}

function createElementModel(name: string): ElementModel {
  return {
    name,
    seenCount: 0,
    minOccurs: 1,
    maxOccurs: 1,
    attributes: new Map(),
    children: new Map(),
    childOrder: [],
    textType: null,
    hasNonEmptyText: false,
    hasMixedContent: false,
  };
}

function mergeElementIntoModel(
  el: NonNullable<XmlNode>,
  model: ElementModel,
  inferTypes: boolean,
): void {
  model.seenCount++;

  // Attributes
  const presentAttrs = new Set<string>();
  if (el.attributes) {
    for (let i = 0; i < el.attributes.length; i++) {
      const attr = el.attributes.item(i);
      if (!attr) continue;
      if (attr.name === 'xmlns' || attr.name.startsWith('xmlns:')) continue;
      if (attr.name.startsWith('xsi:')) continue;

      presentAttrs.add(attr.name);
      const inferred = inferSimpleType(attr.value, inferTypes);
      const existing = model.attributes.get(attr.name);
      if (existing) {
        existing.type = mergeSimpleTypes(existing.type, inferred);
        existing.seenCount++;
      } else {
        model.attributes.set(attr.name, {
          name: attr.name,
          type: inferred,
          required: model.seenCount === 1,
          seenCount: 1,
        });
      }
    }
  }
  for (const attrModel of model.attributes.values()) {
    if (!presentAttrs.has(attrModel.name)) {
      attrModel.required = false;
    }
  }

  // Child nodes
  const childCountsInThisEl = new Map<string, number>();
  let directText = '';
  let hasChildElements = false;

  for (let i = 0; i < el.childNodes.length; i++) {
    const child = el.childNodes.item(i);
    if (!child) continue;
    if (child.nodeType === 1) {
      hasChildElements = true;
      const childEl = child as NonNullable<XmlNode>;
      const childName = childEl.localName || childEl.nodeName;
      childCountsInThisEl.set(childName, (childCountsInThisEl.get(childName) ?? 0) + 1);

      let childModel = model.children.get(childName);
      if (!childModel) {
        childModel = createElementModel(childName);
        if (model.seenCount > 1) {
          childModel.minOccurs = 0;
        }
        model.children.set(childName, childModel);
        model.childOrder.push(childName);
      }
      mergeElementIntoModel(childEl, childModel, inferTypes);
    } else if (child.nodeType === 3 || child.nodeType === 4) {
      directText += child.nodeValue ?? '';
    }
  }

  const trimmedText = directText.trim();
  if (trimmedText.length > 0) {
    model.hasNonEmptyText = true;
    if (hasChildElements) {
      model.hasMixedContent = true;
    } else {
      model.textType = mergeSimpleTypes(model.textType, inferSimpleType(trimmedText, inferTypes));
    }
  } else if (hasChildElements && model.hasNonEmptyText) {
    model.hasMixedContent = true;
  }

  for (const [childName, childModel] of model.children.entries()) {
    const countHere = childCountsInThisEl.get(childName) ?? 0;
    if (countHere === 0) {
      childModel.minOccurs = 0;
    }
    if (countHere > 1) {
      childModel.maxOccurs = 'unbounded';
    }
  }
}

function renderAttributes(model: ElementModel, indent: string): string[] {
  const lines: string[] = [];
  for (const attr of model.attributes.values()) {
    const use = attr.required && attr.seenCount === model.seenCount ? 'required' : 'optional';
    lines.push(
      `${indent}<xs:attribute name="${escapeXmlAttr(attr.name)}" type="${attr.type}" use="${use}"/>`,
    );
  }
  return lines;
}

function renderElement(model: ElementModel, indentLevel: number, isRoot: boolean): string[] {
  const indent = '  '.repeat(indentLevel);
  const occursAttrs = isRoot
    ? ''
    : `${model.minOccurs !== 1 ? ` minOccurs="${model.minOccurs}"` : ''}${
        model.maxOccurs !== 1 ? ` maxOccurs="${model.maxOccurs}"` : ''
      }`;

  const hasChildren = model.childOrder.length > 0;
  const hasAttrs = model.attributes.size > 0;
  const simpleType: XsdSimpleType = model.textType ?? 'xs:string';

  if (!hasChildren && !hasAttrs) {
    return [
      `${indent}<xs:element name="${escapeXmlAttr(model.name)}" type="${simpleType}"${occursAttrs}/>`,
    ];
  }

  const lines: string[] = [
    `${indent}<xs:element name="${escapeXmlAttr(model.name)}"${occursAttrs}>`,
  ];
  const innerIndent = '  '.repeat(indentLevel + 1);
  const deeperIndent = '  '.repeat(indentLevel + 2);

  if (!hasChildren && hasAttrs) {
    lines.push(`${innerIndent}<xs:complexType>`);
    lines.push(`${deeperIndent}<xs:simpleContent>`);
    lines.push(`${'  '.repeat(indentLevel + 3)}<xs:extension base="${simpleType}">`);
    lines.push(...renderAttributes(model, '  '.repeat(indentLevel + 4)));
    lines.push(`${'  '.repeat(indentLevel + 3)}</xs:extension>`);
    lines.push(`${deeperIndent}</xs:simpleContent>`);
    lines.push(`${innerIndent}</xs:complexType>`);
    lines.push(`${indent}</xs:element>`);
    return lines;
  }

  const mixedAttr = model.hasMixedContent ? ' mixed="true"' : '';
  lines.push(`${innerIndent}<xs:complexType${mixedAttr}>`);
  lines.push(`${deeperIndent}<xs:sequence>`);
  for (const childName of model.childOrder) {
    const childModel = model.children.get(childName);
    if (childModel) {
      lines.push(...renderElement(childModel, indentLevel + 3, false));
    }
  }
  lines.push(`${deeperIndent}</xs:sequence>`);
  lines.push(...renderAttributes(model, deeperIndent));
  lines.push(`${innerIndent}</xs:complexType>`);
  lines.push(`${indent}</xs:element>`);
  return lines;
}

const xsdGeneratorTool: TextToolDefinition = {
  id: 'xsd-generator',
  name: 'XSD Schema Generator',
  category: 'XML Tools',
  description: 'Infer an XSD 1.0 schema from a sample XML document.',
  keywords: ['XML → XSD Schema', 'xsd 1.0 schema generator', 'xml', 'xsd', 'schema', 'generate', 'infer', 'validation'],
  kind: 'text',
  inputLabel: 'Sample XML',
  outputLabel: 'Generated XSD 1.0 Schema',
  inputPlaceholder:
    '<catalog>\n  <book id="bk101">\n    <title>XML Developer\'s Guide</title>\n    <price>44.95</price>\n  </book>\n</catalog>',
  outputPlaceholder: 'Inferred XSD schema will appear here...',
  options: [
    {
      id: 'targetNamespace',
      label: 'Target Namespace (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'https://example.com/ns',
    },
    {
      id: 'elementFormDefault',
      label: 'elementFormDefault',
      type: 'select',
      defaultValue: 'qualified',
      choices: [
        { value: 'qualified', label: 'qualified' },
        { value: 'unqualified', label: 'unqualified' },
      ],
    },
    {
      id: 'inferTypes',
      label: 'Infer primitive types (integer, decimal, boolean, date)',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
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
      const inferTypes = options.inferTypes !== false;
      const elementFormDefault =
        options.elementFormDefault === 'unqualified' ? 'unqualified' : 'qualified';
      const targetNamespace =
        typeof options.targetNamespace === 'string' ? options.targetNamespace.trim() : '';

      const rootEl = doc.documentElement;
      const rootName = rootEl.localName || rootEl.nodeName;
      const rootModel = createElementModel(rootName);
      mergeElementIntoModel(rootEl, rootModel, inferTypes);

      const nsAttrs = targetNamespace
        ? ` targetNamespace="${escapeXmlAttr(targetNamespace)}" xmlns="${escapeXmlAttr(targetNamespace)}"`
        : '';

      const lines: string[] = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        `<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema"${nsAttrs} elementFormDefault="${elementFormDefault}">`,
        ...renderElement(rootModel, 1, true),
        '</xs:schema>',
      ];

      return {
        output: lines.join('\n'),
        info: `Generated XSD 1.0 schema for <${rootName}>`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected error.';
      return { output: '', error: `XSD generation failed: ${detail}` };
    }
  },
};

export default xsdGeneratorTool;
