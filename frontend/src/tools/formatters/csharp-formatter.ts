import type { TextToolDefinition, ToolOptionValues } from '../types';
import { formatBraces } from '../../utils/code-format';

const tool: TextToolDefinition = {
  id: 'csharp-formatter',
  name: 'C#, C++, Go & Rust Formatter',
  category: 'Code Formatters',
  description:
    'Fix indentation and brace placement in C#, C, C++, Go, Rust, Kotlin, Swift and Dart code: Allman (braces on own line, C# style) or K&R (same line). Strings and comments are kept exactly. It re-indents; it does not rewrap long lines.',
  keywords: ['C# / C / C++ / Go / Rust Re-indent (Brace Languages)', 'c# formatter', 'csharp beautifier', 'format c#', 'c++ formatter', 'go fmt', 'rust formatter', 'indent code', 'allman', 'k&r braces'],
  kind: 'text',
  inputPlaceholder: 'public class User{public int Id{get;set;}public string Greet(){if(Id>0){return "Hi";}return "";}}',
  options: [
    {
      id: 'braceStyle',
      label: 'Braces',
      type: 'select',
      defaultValue: 'allman',
      choices: [
        { value: 'allman', label: 'On their own line (C# / Allman)' },
        { value: 'kr', label: 'Same line (Java, Go, Rust / K&R)' },
      ],
    },
    { id: 'indentSize', label: 'Indent size', type: 'number', defaultValue: 4, min: 1, max: 8 },
    { id: 'useTabs', label: 'Indent with tabs', type: 'boolean', defaultValue: false },
    { id: 'maxBlank', label: 'Max blank lines in a row', type: 'number', defaultValue: 1, min: 0, max: 3 },
  ],
  examples: [
    {
      label: 'C# class',
      input: 'namespace App{public class User{public int Id{get;set;}\npublic string Name{get;init;}=""; // display name\npublic string Greet(){if(Id>0){return $"Hi {Name}";}else{return "Hi";}}}}',
    },
    { label: 'Go (K&R)', input: 'package main\nimport "fmt"\nfunc main(){for i:=0;i<3;i++{fmt.Println(i)}}', options: { braceStyle: 'kr', useTabs: true } },
  ],
  run(input: string, o: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    const size = Math.max(1, Math.floor(Number(o.indentSize) || 4));
    return {
      output: formatBraces(input, {
        indent: o.useTabs ? '\t' : ' '.repeat(size),
        braceStyle: o.braceStyle === 'kr' ? 'kr' : 'allman',
        maxBlank: Math.max(0, Math.floor(Number(o.maxBlank ?? 1))),
      }),
    };
  },
};

export default tool;
