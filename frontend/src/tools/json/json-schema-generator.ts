import type { TextToolDefinition, ToolOptionValues } from '../types';

type JsonSchemaNode = Record<string, unknown>;

function inferSchema(value: unknown, requiredByDefault: boolean): JsonSchemaNode {
  if (value === null) {
    return { type: 'null' };
  }
  if (typeof value === 'boolean') {
    return { type: 'boolean' };
  }
  if (typeof value === 'number') {
    return { type: Number.isInteger(value) ? 'integer' : 'number' };
  }
  if (typeof value === 'string') {
    return { type: 'string' };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return { type: 'array', items: {} };
    }
    const itemSchemas = value.map((item) => inferSchema(item, requiredByDefault));
    const merged = mergeSchemas(itemSchemas);
    return { type: 'array', items: merged };
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj);
    const properties: Record<string, JsonSchemaNode> = {};
    for (const key of keys) {
      properties[key] = inferSchema(obj[key], requiredByDefault);
    }
    const schema: JsonSchemaNode = {
      type: 'object',
      properties,
    };
    if (requiredByDefault && keys.length > 0) {
      schema.required = keys;
    }
    return schema;
  }
  return {};
}

function mergeSchemas(schemas: JsonSchemaNode[]): JsonSchemaNode {
  if (schemas.length === 1) {
    return schemas[0];
  }

  const types = new Set<string>();
  for (const s of schemas) {
    if (typeof s.type === 'string') {
      types.add(s.type);
    }
  }

  if (types.size === 1) {
    const onlyType = Array.from(types)[0];
    if (onlyType === 'object') {
      const mergedProps: Record<string, JsonSchemaNode[]> = {};
      const keyCounts = new Map<string, number>();

      for (const s of schemas) {
        const props = (s.properties as Record<string, JsonSchemaNode> | undefined) ?? {};
        for (const [k, propSchema] of Object.entries(props)) {
          if (!mergedProps[k]) {
            mergedProps[k] = [];
          }
          mergedProps[k].push(propSchema);
          keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
        }
      }

      const properties: Record<string, JsonSchemaNode> = {};
      const required: string[] = [];
      for (const [k, propList] of Object.entries(mergedProps)) {
        properties[k] = mergeSchemas(propList);
        if (keyCounts.get(k) === schemas.length) {
          required.push(k);
        }
      }

      const result: JsonSchemaNode = { type: 'object', properties };
      if (required.length > 0) {
        result.required = required;
      }
      return result;
    }
    return schemas[0];
  }

  if (types.has('integer') && types.has('number') && types.size === 2) {
    return { type: 'number' };
  }

  return { type: Array.from(types) };
}

const jsonSchemaGeneratorTool: TextToolDefinition = {
  id: 'json-schema-generator',
  name: 'JSON Schema Generator',
  category: 'JSON Tools',
  description: 'Generate a Draft-07 JSON Schema from sample JSON data.',
  keywords: ['JSON → JSON Schema', 'json schema generator', 'json', 'schema', 'draft-07', 'generate', 'infer', 'types'],
  kind: 'text',
  inputPlaceholder: 'Paste sample JSON here, e.g. {"id":1,"name":"Alice","tags":["dev"]}',
  outputPlaceholder: 'Generated JSON Schema will appear here...',
  options: [
    {
      id: 'indent',
      label: 'Indent',
      type: 'select',
      defaultValue: '2',
      choices: [
        { value: '2', label: '2 spaces' },
        { value: '4', label: '4 spaces' },
      ],
    },
    {
      id: 'requiredByDefault',
      label: 'Mark object keys as required',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid JSON syntax.';
      return {
        output: '',
        error: `Could not parse JSON: ${detail}`,
      };
    }

    const requiredByDefault = options.requiredByDefault !== false;
    const indent = options.indent === '4' ? 4 : 2;
    const schema: JsonSchemaNode = {
      $schema: 'http://json-schema.org/draft-07/schema#',
      ...inferSchema(parsed, requiredByDefault),
    };

    const output = JSON.stringify(schema, null, indent);
    return {
      output,
      info: `Generated Draft-07 schema (${output.split('\n').length} lines)`,
    };
  },
};

export default jsonSchemaGeneratorTool;
