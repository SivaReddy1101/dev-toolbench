import type { TextToolDefinition, ToolOptionValues } from '../types';

function shellQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

export function buildRequest(prompt: string, o: ToolOptionValues): { url: string; headers: Record<string, string>; body: unknown } {
  const model = String(o.model || '');
  const system = String(o.system || '');
  const maxTokens = Number(o.maxTokens) || 1024;
  const temperature = Number(o.temperature);
  switch (o.provider) {
    case 'openai':
      return {
        url: 'https://api.openai.com/v1/chat/completions',
        headers: { Authorization: 'Bearer $OPENAI_API_KEY', 'Content-Type': 'application/json' },
        body: {
          model: model || 'gpt-4.1',
          max_tokens: maxTokens,
          temperature,
          messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: prompt }],
        },
      };
    case 'gemini':
      return {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${model || 'gemini-2.5-pro'}:generateContent`,
        headers: { 'x-goog-api-key': '$GEMINI_API_KEY', 'Content-Type': 'application/json' },
        body: {
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: maxTokens, temperature },
        },
      };
    case 'ollama':
      return {
        url: 'http://localhost:11434/api/chat',
        headers: { 'Content-Type': 'application/json' },
        body: {
          model: model || 'llama3.1',
          stream: false,
          options: { temperature, num_predict: maxTokens },
          messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: prompt }],
        },
      };
    default:
      return {
        url: 'https://api.anthropic.com/v1/messages',
        headers: { 'x-api-key': '$ANTHROPIC_API_KEY', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: {
          model: model || 'claude-sonnet-5-5',
          max_tokens: maxTokens,
          temperature,
          ...(system ? { system } : {}),
          messages: [{ role: 'user', content: prompt }],
        },
      };
  }
}

const tool: TextToolDefinition = {
  id: 'ai-request-builder',
  name: 'AI API Request Builder',
  category: 'AI Helpers',
  description: 'Write a ready-to-run cURL, Python or JavaScript request for Anthropic, OpenAI, Gemini or a local Ollama model from a prompt. Keys stay as environment variables.',
  keywords: ['AI API Request Builder (cURL / Python / JS)', 'ai api request builder', 'ai', 'llm', 'api', 'request', 'curl', 'anthropic', 'claude', 'openai', 'gemini', 'ollama', 'messages', 'chat'],
  kind: 'text',
  inputLabel: 'Prompt',
  inputPlaceholder: 'Summarise this text in three bullet points: ...',
  options: [
    {
      id: 'provider',
      label: 'Provider',
      type: 'select',
      defaultValue: 'anthropic',
      choices: [
        { value: 'anthropic', label: 'Anthropic (Claude)' },
        { value: 'openai', label: 'OpenAI' },
        { value: 'gemini', label: 'Google Gemini' },
        { value: 'ollama', label: 'Ollama (local)' },
      ],
    },
    { id: 'model', label: 'Model (blank = default)', type: 'text', defaultValue: '', placeholder: 'claude-sonnet-5-5' },
    { id: 'system', label: 'System prompt', type: 'text', defaultValue: '', placeholder: 'You are a helpful assistant.' },
    { id: 'maxTokens', label: 'Max tokens', type: 'number', defaultValue: 1024, min: 1, max: 200000 },
    { id: 'temperature', label: 'Temperature', type: 'number', defaultValue: 0.7, min: 0, max: 2, step: 0.1 },
    {
      id: 'lang',
      label: 'Output as',
      type: 'select',
      defaultValue: 'curl',
      choices: [
        { value: 'curl', label: 'cURL (bash)' },
        { value: 'python', label: 'Python (requests)' },
        { value: 'js', label: 'JavaScript (fetch)' },
        { value: 'json', label: 'JSON body only' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    const { url, headers, body } = buildRequest(input, options);
    const json = JSON.stringify(body, null, 2);
    switch (options.lang) {
      case 'json':
        return { output: json };
      case 'python': {
        const h = Object.entries(headers)
          .map(([k, v]) => `    "${k}": ${v.includes('$') ? `f"${v.replace(/\$(\w+)/, '{os.environ[\'$1\']}')}"` : `"${v}"`},`)
          .join('\n');
        return { output: `import os, requests\n\nresp = requests.post(\n  "${url}",\n  headers={\n${h}\n  },\n  json=${json.replace(/\n/g, '\n  ').replace(/: true/g, ': True').replace(/: false/g, ': False')},\n  timeout=120,\n)\nresp.raise_for_status()\nprint(resp.json())` };
      }
      case 'js': {
        const h = Object.entries(headers)
          .map(([k, v]) => `    '${k}': ${v.includes('$') ? '`' + v.replace(/\$(\w+)/, '${process.env.$1}') + '`' : `'${v}'`},`)
          .join('\n');
        return { output: `const resp = await fetch('${url}', {\n  method: 'POST',\n  headers: {\n${h}\n  },\n  body: JSON.stringify(${json.replace(/\n/g, '\n  ')}),\n});\nconsole.log(await resp.json());` };
      }
      default: {
        const h = Object.entries(headers).map(([k, v]) => `  -H "${k}: ${v}"`).join(' \\\n');
        return { output: `curl ${url} \\\n${h} \\\n  -d ${shellQuote(JSON.stringify(body))}` };
      }
    }
  },
};

export default tool;
