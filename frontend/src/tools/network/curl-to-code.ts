import type { TextToolDefinition } from '../types';
import { parseCurl, type ParsedCurlRequest } from './curl-parser';

function toPython(req: ParsedCurlRequest): string {
  const lines: string[] = ['import requests', ''];
  const headerEntries = Object.entries(req.headers);
  const contentType =
    headerEntries.find(([k]) => k.toLowerCase() === 'content-type')?.[1].toLowerCase() ?? '';

  if (headerEntries.length > 0) {
    lines.push('headers = {');
    for (const [k, v] of headerEntries) {
      lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
    }
    lines.push('}');
  }

  let bodyArg = '';
  if (req.body !== null) {
    let isJson = false;
    if (contentType.includes('application/json')) {
      try {
        const parsed = JSON.parse(req.body);
        lines.push(`json_data = ${JSON.stringify(parsed, null, 4)}`);
        bodyArg = ', json=json_data';
        isJson = true;
      } catch {
        isJson = false;
      }
    }
    if (!isJson) {
      lines.push(`data = ${JSON.stringify(req.body)}`);
      bodyArg = ', data=data';
    }
  }

  const headersArg = headerEntries.length > 0 ? ', headers=headers' : '';
  lines.push('');
  lines.push(
    `response = requests.request(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}${headersArg}${bodyArg})`,
  );
  lines.push('print(response.status_code)');
  lines.push('print(response.text)');
  return lines.join('\n');
}

function toGo(req: ParsedCurlRequest): string {
  const hasBody = req.body !== null;
  const imports = ['"fmt"', '"io"', '"net/http"'];
  if (hasBody) imports.push('"strings"');

  const lines: string[] = [
    'package main',
    '',
    'import (',
    ...imports.map((imp) => `\t${imp}`),
    ')',
    '',
    'func main() {',
  ];

  if (hasBody && req.body !== null) {
    lines.push(`\tbody := strings.NewReader(${JSON.stringify(req.body)})`);
    lines.push(`\treq, err := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, body)`);
  } else {
    lines.push(`\treq, err := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, nil)`);
  }

  lines.push('\tif err != nil {');
  lines.push('\t\tpanic(err)');
  lines.push('\t}');

  for (const [k, v] of Object.entries(req.headers)) {
    lines.push(`\treq.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`);
  }

  lines.push('');
  lines.push('\tresp, err := http.DefaultClient.Do(req)');
  lines.push('\tif err != nil {');
  lines.push('\t\tpanic(err)');
  lines.push('\t}');
  lines.push('\tdefer resp.Body.Close()');
  lines.push('');
  lines.push('\tresBody, _ := io.ReadAll(resp.Body)');
  lines.push('\tfmt.Println(resp.Status)');
  lines.push('\tfmt.Println(string(resBody))');
  lines.push('}');
  return lines.join('\n');
}

function toCSharp(req: ParsedCurlRequest): string {
  const lines: string[] = [
    'using System;',
    'using System.Net.Http;',
    'using System.Text;',
    '',
    'using var client = new HttpClient();',
    `using var request = new HttpRequestMessage(new HttpMethod(${JSON.stringify(req.method)}), ${JSON.stringify(req.url)});`,
  ];

  let contentType = 'text/plain';
  for (const [k, v] of Object.entries(req.headers)) {
    if (k.toLowerCase() === 'content-type') {
      contentType = v.split(';')[0].trim() || 'text/plain';
    } else {
      lines.push(`request.Headers.TryAddWithoutValidation(${JSON.stringify(k)}, ${JSON.stringify(v)});`);
    }
  }

  if (req.body !== null) {
    lines.push(
      `request.Content = new StringContent(${JSON.stringify(req.body)}, Encoding.UTF8, ${JSON.stringify(contentType)});`,
    );
  }

  lines.push('');
  lines.push('using var response = await client.SendAsync(request);');
  lines.push('var responseBody = await response.Content.ReadAsStringAsync();');
  lines.push('Console.WriteLine((int)response.StatusCode);');
  lines.push('Console.WriteLine(responseBody);');
  return lines.join('\n');
}

function toNodeAxios(req: ParsedCurlRequest): string {
  const lines: string[] = ["import axios from 'axios';", '', 'const response = await axios({'];
  lines.push(`  method: ${JSON.stringify(req.method.toLowerCase())},`);
  lines.push(`  url: ${JSON.stringify(req.url)},`);

  const headerEntries = Object.entries(req.headers);
  if (headerEntries.length > 0) {
    lines.push('  headers: {');
    for (const [k, v] of headerEntries) {
      lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
    }
    lines.push('  },');
  }

  if (req.body !== null) {
    let dataExpr = JSON.stringify(req.body);
    try {
      const parsed = JSON.parse(req.body);
      if (parsed !== null && typeof parsed === 'object') {
        dataExpr = JSON.stringify(parsed, null, 2).replace(/\n/g, '\n  ');
      }
    } catch {
      // Keep raw string
    }
    lines.push(`  data: ${dataExpr},`);
  }

  lines.push('});');
  lines.push('');
  lines.push('console.log(response.status, response.data);');
  return lines.join('\n');
}

const tool: TextToolDefinition = {
  id: 'curl-to-code',
  name: 'cURL to Code Converter',
  category: 'HTTP & APIs',
  description: 'Convert cURL commands to Python requests, Go net/http, C# HttpClient, or Node axios.',
  keywords: ['cURL → Code (Python, Go, C#…)', 'curl to code generator', 'curl', 'python', 'requests', 'go', 'golang', 'csharp', 'c#', 'axios', 'node', 'codegen'],
  kind: 'text',
  allowSwap: false,
  inputLabel: 'cURL Command',
  outputLabel: 'Generated Code',
  inputPlaceholder: "curl -X POST https://api.example.com/v1/data -H 'Authorization: Bearer token' -d '{\"ok\":true}'",
  outputPlaceholder: 'Generated code will appear here...',
  options: [
    {
      id: 'target',
      label: 'Language',
      type: 'select',
      defaultValue: 'python',
      choices: [
        { value: 'python', label: 'Python (requests)' },
        { value: 'go', label: 'Go (net/http)' },
        { value: 'csharp', label: 'C# (HttpClient)' },
        { value: 'node-axios', label: 'Node.js (axios)' },
      ],
    },
  ],
  run: (input, options) => {
    if (!input.trim()) return { output: '' };
    const target = String(options.target ?? 'python');

    try {
      const req = parseCurl(input);
      switch (target) {
        case 'python':
          return { output: toPython(req) };
        case 'go':
          return { output: toGo(req) };
        case 'csharp':
          return { output: toCSharp(req) };
        case 'node-axios':
          return { output: toNodeAxios(req) };
        default:
          return { output: '', error: `Unsupported target language: ${target}` };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Could not parse cURL command.',
      };
    }
  },
};

export default tool;
