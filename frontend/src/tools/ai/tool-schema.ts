import type { TextToolDefinition, ToolOptionValues } from '../types';

type Schema = Record<string, unknown>;

export function schemaFor(value: unknown): Schema {
  if (value === null) return { type: 'null' };
  if (Array.isArray(value)) return { type: 'array', items: value.length ? schemaFor(value[0]) : {} };
  switch (typeof value) {
    case 'number':
      return { type: Number.isInteger(value) ? 'integer' : 'number' };
    case 'boolean':
      return { type: 'boolean' };
    case 'string':
      if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return { type: 'string', format: 'date-time' };
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return { type: 'string', format: 'date' };
      if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(value)) return { type: 'string', format: 'email' };
      return { type: 'string' };
    case 'object': {
      const props: Record<string, Schema> = {};
      for (const [k, v] of Object.entries(value as object)) props[k] = { ...schemaFor(v), description: `TODO: describe ${k}` };
      return { type: 'object', properties: props, required: Object.keys(props), additionalProperties: false };
    }
    default:
      return {};
  }
}

const tool: TextToolDefinition = {
  id: 'ai-tool-schema',
  name: 'AI Function Schema Generator',
  category: 'AI Helpers',
  description: 'Turn a sample JSON arguments object into a tool definition for the Anthropic Messages API, OpenAI function calling, or plain JSON Schema.',
  keywords: ['AI Tool / Function Definition from JSON', 'llm tool / function schema', 'function calling', 'tool use', 'json schema', 'openai', 'anthropic', 'claude', 'tools', 'llm', 'structured output'],
  kind: 'text',
  inputPlaceholder: '{"city": "Hyderabad", "days": 3, "units": "metric"}',
  options: [
    { id: 'name', label: 'Tool name', type: 'text', defaultValue: 'get_weather' },
    { id: 'description', label: 'Description', type: 'text', defaultValue: 'Get the weather forecast for a city.' },
    {
      id: 'format',
      label: 'Format',
      type: 'select',
      defaultValue: 'anthropic',
      choices: [
        { value: 'anthropic', label: 'Anthropic (input_schema)' },
        { value: 'openai', label: 'OpenAI (function.parameters)' },
        { value: 'openai-strict', label: 'OpenAI strict mode' },
        { value: 'schema', label: 'JSON Schema only' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    let sample: unknown;
    try {
      sample = JSON.parse(input);
    } catch (e) {
      return { output: '', error: `Invalid JSON: ${(e as Error).message}` };
    }
    if (!sample || typeof sample !== 'object' || Array.isArray(sample)) return { output: '', error: 'The sample must be a JSON object of arguments.' };
    const schema = schemaFor(sample);
    const name = String(options.name || 'my_tool').replace(/[^A-Za-z0-9_-]/g, '_');
    const description = String(options.description ?? '');
    let out: unknown;
    switch (options.format) {
      case 'openai':
        out = { type: 'function', function: { name, description, parameters: schema } };
        break;
      case 'openai-strict':
        out = { type: 'function', function: { name, description, strict: true, parameters: schema } };
        break;
      case 'schema':
        out = { $schema: 'https://json-schema.org/draft/2020-12/schema', ...schema };
        break;
      default:
        out = { name, description, input_schema: schema };
    }
    return { output: JSON.stringify(out, null, 2), info: 'Replace the TODO descriptions: models rely on them' };
  },
};

export default tool;
