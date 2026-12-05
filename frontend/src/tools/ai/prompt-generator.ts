import type { TextToolDefinition, ToolOptionValues } from '../types';

const OUTPUT_FORMAT_DESCRIPTIONS: Record<string, string> = {
  markdown: 'Respond in clean Markdown with clear headings and code blocks where appropriate.',
  json: 'Respond strictly with valid JSON matching the requested fields. Do not include markdown fences or extra prose.',
  'bullet-list': 'Respond using a concise, prioritized bulleted list.',
  plain: 'Respond in plain text without markdown formatting.',
};

const promptGeneratorTool: TextToolDefinition = {
  id: 'prompt-generator',
  name: 'AI Prompt Builder',
  category: 'AI Helpers',
  description: 'Build structured Role / Task / Constraints / Output-Format prompts for LLMs.',
  keywords: ['prompt generator', 'prompt', 'generator', 'llm', 'system', 'role', 'task', 'constraints', 'template'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  outputPlaceholder: 'Generated structured prompt will appear here...',
  options: [
    {
      id: 'role',
      label: 'Role',
      type: 'text',
      defaultValue: 'Senior Software Engineer',
      placeholder: 'e.g. Senior Security Auditor',
    },
    {
      id: 'task',
      label: 'Task',
      type: 'text',
      defaultValue: 'Review the provided input for correctness, edge cases, and maintainability.',
      placeholder: 'Describe what the model should do...',
    },
    {
      id: 'constraints',
      label: 'Constraints',
      type: 'text',
      defaultValue: 'Be concise. State assumptions explicitly. Do not invent facts.',
      placeholder: 'Rules, limits, or guardrails...',
    },
    {
      id: 'outputFormat',
      label: 'Output format',
      type: 'select',
      defaultValue: 'markdown',
      choices: [
        { value: 'markdown', label: 'Markdown' },
        { value: 'json', label: 'Strict JSON' },
        { value: 'bullet-list', label: 'Bullet List' },
        { value: 'plain', label: 'Plain Text' },
      ],
    },
    {
      id: 'style',
      label: 'Structure style',
      type: 'select',
      defaultValue: 'xml',
      choices: [
        { value: 'xml', label: 'XML Tags (<role>)' },
        { value: 'markdown', label: 'Markdown Headings (## Role)' },
        { value: 'plain', label: 'Labeled Sections (Role:)' },
      ],
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    try {
      const role = typeof options.role === 'string' ? options.role.trim() : '';
      const task = typeof options.task === 'string' ? options.task.trim() : '';
      const constraints =
        typeof options.constraints === 'string' ? options.constraints.trim() : '';
      const formatKey =
        typeof options.outputFormat === 'string' ? options.outputFormat : 'markdown';
      const style = typeof options.style === 'string' ? options.style : 'xml';

      if (!role && !task) {
        return {
          output: '',
          error: 'Please provide at least a Role or a Task to generate a prompt.',
        };
      }

      const formatInstruction =
        OUTPUT_FORMAT_DESCRIPTIONS[formatKey] ?? OUTPUT_FORMAT_DESCRIPTIONS.markdown;

      const sections: Array<{ key: string; title: string; body: string }> = [];
      if (role) {
        sections.push({ key: 'role', title: 'Role', body: `You are a ${role}.` });
      }
      if (task) {
        sections.push({ key: 'task', title: 'Task', body: task });
      }
      if (constraints) {
        sections.push({ key: 'constraints', title: 'Constraints', body: constraints });
      }
      sections.push({
        key: 'output_format',
        title: 'Output Format',
        body: formatInstruction,
      });

      let output: string;
      if (style === 'xml') {
        output = sections
          .map((s) => `<${s.key}>\n${s.body}\n</${s.key}>`)
          .join('\n\n');
      } else if (style === 'markdown') {
        output = sections.map((s) => `## ${s.title}\n${s.body}`).join('\n\n');
      } else {
        output = sections.map((s) => `${s.title}:\n${s.body}`).join('\n\n');
      }

      return {
        output,
        info: `Generated ${style.toUpperCase()} prompt (${sections.length} sections)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to generate prompt.';
      return {
        output: '',
        error: `Could not generate prompt: ${detail}`,
      };
    }
  },
};

export default promptGeneratorTool;
