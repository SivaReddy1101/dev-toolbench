import { parse as parseYaml } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

type TargetLanguage =
  | 'typescript'
  | 'zod'
  | 'python-dataclass'
  | 'pydantic'
  | 'go'
  | 'csharp'
  | 'java'
  | 'kotlin'
  | 'rust'
  | 'dart'
  | 'swift'
  | 'prisma'
  | 'openai-function'
  | 'ruby'
  | 'cpp'
  | 'scala'
  | 'sql-create-table'
  | 'bigquery-schema';

type InferredType =
  | { kind: 'string' }
  | { kind: 'integer' }
  | { kind: 'float' }
  | { kind: 'boolean' }
  | { kind: 'null' }
  | { kind: 'any' }
  | { kind: 'array'; element: InferredType }
  | { kind: 'object'; name: string; fields: FieldDef[] };

interface FieldDef {
  originalName: string;
  type: InferredType;
  optional: boolean;
}

interface ObjectModel {
  name: string;
  fields: FieldDef[];
}

function splitWords(name: string): string[] {
  const cleaned = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim();
  if (!cleaned) return ['field'];
  return cleaned.split(/\s+/);
}

function toPascalCase(name: string): string {
  const words = splitWords(name);
  const res = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
  return /^[0-9]/.test(res) ? `N${res}` : res || 'Field';
}

function toCamelCase(name: string): string {
  const pascal = toPascalCase(name);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

function toSnakeCase(name: string): string {
  const words = splitWords(name);
  const res = words.map((w) => w.toLowerCase()).join('_');
  return /^[0-9]/.test(res) ? `f_${res}` : res || 'field';
}

function singularize(name: string): string {
  if (name.length > 3 && name.endsWith('ies')) {
    return name.slice(0, -3) + 'y';
  }
  if (name.length > 2 && name.endsWith('s') && !name.endsWith('ss')) {
    return name.slice(0, -1);
  }
  return name;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function mergeTypes(a: InferredType, b: InferredType): InferredType {
  if (a.kind === 'null') return b;
  if (b.kind === 'null') return a;
  if (a.kind === b.kind) {
    if (a.kind === 'array' && b.kind === 'array') {
      return { kind: 'array', element: mergeTypes(a.element, b.element) };
    }
    if (a.kind === 'object' && b.kind === 'object') {
      return {
        kind: 'object',
        name: a.name,
        fields: mergeObjectFields(a.fields, b.fields),
      };
    }
    return a;
  }
  if (
    (a.kind === 'integer' && b.kind === 'float') ||
    (a.kind === 'float' && b.kind === 'integer')
  ) {
    return { kind: 'float' };
  }
  return { kind: 'any' };
}

function mergeObjectFields(aFields: FieldDef[], bFields: FieldDef[]): FieldDef[] {
  const map = new Map<string, FieldDef>();
  const aNames = new Set(aFields.map((f) => f.originalName));
  const bNames = new Set(bFields.map((f) => f.originalName));

  for (const f of aFields) {
    map.set(f.originalName, {
      originalName: f.originalName,
      type: f.type,
      optional: f.optional || !bNames.has(f.originalName),
    });
  }
  for (const f of bFields) {
    const existing = map.get(f.originalName);
    if (existing) {
      existing.type = mergeTypes(existing.type, f.type);
      existing.optional = existing.optional || f.optional || !aNames.has(f.originalName);
    } else {
      map.set(f.originalName, {
        originalName: f.originalName,
        type: f.type,
        optional: true,
      });
    }
  }
  return Array.from(map.values());
}

class TypeInferer {
  private usedNames = new Set<string>();
  public models: ObjectModel[] = [];

  private reserveName(raw: string): string {
    const base = toPascalCase(raw);
    let candidate = base;
    let i = 2;
    while (this.usedNames.has(candidate)) {
      candidate = `${base}${i++}`;
    }
    this.usedNames.add(candidate);
    return candidate;
  }

  infer(value: unknown, hintName: string): InferredType {
    if (value === null || value === undefined) {
      return { kind: 'null' };
    }
    if (typeof value === 'string') {
      return { kind: 'string' };
    }
    if (typeof value === 'boolean') {
      return { kind: 'boolean' };
    }
    if (typeof value === 'number') {
      return Number.isInteger(value) ? { kind: 'integer' } : { kind: 'float' };
    }
    if (Array.isArray(value)) {
      if (value.length === 0) {
        return { kind: 'array', element: { kind: 'any' } };
      }
      const itemHint = singularize(hintName);
      let merged = this.infer(value[0], itemHint);
      for (let i = 1; i < value.length; i++) {
        merged = mergeTypes(merged, this.infer(value[i], itemHint));
      }
      if (merged.kind === 'null') {
        merged = { kind: 'any' };
      }
      return { kind: 'array', element: merged };
    }
    if (isPlainObject(value)) {
      const name = this.reserveName(hintName);
      const fields: FieldDef[] = Object.entries(value).map(([k, v]) => ({
        originalName: k,
        type: this.infer(v, k),
        optional: v === null || v === undefined,
      }));
      return { kind: 'object', name, fields };
    }
    return { kind: 'any' };
  }

  collectModels(rootType: InferredType): ObjectModel[] {
    const collected: ObjectModel[] = [];
    const visited = new Set<string>();

    const walk = (t: InferredType) => {
      if (t.kind === 'array') {
        walk(t.element);
      } else if (t.kind === 'object') {
        for (const f of t.fields) {
          walk(f.type);
        }
        if (!visited.has(t.name)) {
          visited.add(t.name);
          collected.push({ name: t.name, fields: t.fields });
        }
      }
    };

    walk(rootType);
    return collected;
  }
}

function parseInputData(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return parseYaml(raw);
  }
}

function safeId(name: string): string {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name) ? name : JSON.stringify(name);
}

function generateTypeScript(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType): string => {
    switch (t.kind) {
      case 'string':
        return 'string';
      case 'integer':
      case 'float':
        return 'number';
      case 'boolean':
        return 'boolean';
      case 'null':
        return 'null';
      case 'any':
        return 'unknown';
      case 'array': {
        const el = mapType(t.element);
        return el.includes(' ') ? `Array<${el}>` : `${el}[]`;
      }
      case 'object':
        return t.name;
    }
  };

  if (rootType.kind !== 'object') {
    const blocks = models.map((m) => renderTsInterface(m, mapType));
    blocks.push(`export type ${toPascalCase(rootName)} = ${mapType(rootType)};`);
    return blocks.join('\n\n');
  }

  return models.map((m) => renderTsInterface(m, mapType)).join('\n\n');
}

function renderTsInterface(m: ObjectModel, mapType: (t: InferredType) => string): string {
  if (m.fields.length === 0) {
    return `export interface ${m.name} {\n  [key: string]: unknown;\n}`;
  }
  const lines = m.fields.map((f) => {
    const opt = f.optional ? '?' : '';
    return `  ${safeId(f.originalName)}${opt}: ${mapType(f.type)};`;
  });
  return `export interface ${m.name} {\n${lines.join('\n')}\n}`;
}

function generateZod(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType): string => {
    switch (t.kind) {
      case 'string':
        return 'z.string()';
      case 'integer':
        return 'z.number().int()';
      case 'float':
        return 'z.number()';
      case 'boolean':
        return 'z.boolean()';
      case 'null':
        return 'z.null()';
      case 'any':
        return 'z.unknown()';
      case 'array':
        return `z.array(${mapType(t.element)})`;
      case 'object':
        return `${t.name}Schema`;
    }
  };

  const blocks: string[] = ["import { z } from 'zod';"];
  for (const m of models) {
    const props = m.fields.map((f) => {
      const base = mapType(f.type);
      const expr = f.optional && f.type.kind !== 'null' ? `${base}.optional()` : base;
      return `  ${safeId(f.originalName)}: ${expr},`;
    });
    blocks.push(
      `export const ${m.name}Schema = z.object({\n${props.join('\n')}\n});\nexport type ${m.name} = z.infer<typeof ${m.name}Schema>;`,
    );
  }
  if (rootType.kind !== 'object') {
    const name = toPascalCase(rootName);
    blocks.push(
      `export const ${name}Schema = ${mapType(rootType)};\nexport type ${name} = z.infer<typeof ${name}Schema>;`,
    );
  }
  return blocks.join('\n\n');
}

function generatePython(
  models: ObjectModel[],
  rootType: InferredType,
  rootName: string,
  pydantic: boolean,
): string {
  const mapType = (t: InferredType): string => {
    switch (t.kind) {
      case 'string':
        return 'str';
      case 'integer':
        return 'int';
      case 'float':
        return 'float';
      case 'boolean':
        return 'bool';
      case 'null':
      case 'any':
        return 'Any';
      case 'array':
        return `List[${mapType(t.element)}]`;
      case 'object':
        return t.name;
    }
  };

  const header = pydantic
    ? 'from typing import Any, List, Optional\nfrom pydantic import BaseModel'
    : 'from dataclasses import dataclass\nfrom typing import Any, List, Optional';

  const blocks: string[] = [header];
  for (const m of models) {
    const prefix = pydantic ? `class ${m.name}(BaseModel):` : `@dataclass\nclass ${m.name}:`;
    if (m.fields.length === 0) {
      blocks.push(`${prefix}\n    pass`);
      continue;
    }
    const required = m.fields.filter((f) => !f.optional);
    const optional = m.fields.filter((f) => f.optional);
    const ordered = pydantic ? m.fields : [...required, ...optional];
    const lines = ordered.map((f) => {
      const pyName = toSnakeCase(f.originalName);
      const baseType = mapType(f.type);
      if (f.optional) {
        const optType = baseType === 'Any' ? 'Optional[Any]' : `Optional[${baseType}]`;
        return `    ${pyName}: ${optType} = None`;
      }
      return `    ${pyName}: ${baseType}`;
    });
    blocks.push(`${prefix}\n${lines.join('\n')}`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`${toPascalCase(rootName)} = ${mapType(rootType)}`);
  }
  return blocks.join('\n\n');
}

function generateGo(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, optional = false): string => {
    let base: string;
    switch (t.kind) {
      case 'string':
        base = 'string';
        break;
      case 'integer':
        base = 'int64';
        break;
      case 'float':
        base = 'float64';
        break;
      case 'boolean':
        base = 'bool';
        break;
      case 'null':
      case 'any':
        return 'any';
      case 'array':
        return `[]${mapType(t.element)}`;
      case 'object':
        base = t.name;
        break;
    }
    return optional ? `*${base}` : base;
  };

  const blocks: string[] = [];
  for (const m of models) {
    const lines = m.fields.map((f) => {
      const goName = toPascalCase(f.originalName);
      const goType = mapType(f.type, f.optional);
      const omitempty = f.optional ? ',omitempty' : '';
      return `\t${goName} ${goType} \`json:"${f.originalName}${omitempty}"\``;
    });
    blocks.push(`type ${m.name} struct {\n${lines.join('\n')}\n}`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`type ${toPascalCase(rootName)} = ${mapType(rootType)}`);
  }
  return blocks.join('\n\n');
}

function generateCSharp(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, optional = false): string => {
    let base: string;
    switch (t.kind) {
      case 'string':
        base = 'string';
        break;
      case 'integer':
        base = 'long';
        break;
      case 'float':
        base = 'double';
        break;
      case 'boolean':
        base = 'bool';
        break;
      case 'null':
      case 'any':
        return 'object?';
      case 'array':
        base = `List<${mapType(t.element)}>`;
        break;
      case 'object':
        base = t.name;
        break;
    }
    return optional ? `${base}?` : base;
  };

  const blocks: string[] = ['using System.Collections.Generic;\nusing System.Text.Json.Serialization;'];
  for (const m of models) {
    const lines = m.fields.map((f) => {
      const propName = toPascalCase(f.originalName);
      const csType = mapType(f.type, f.optional);
      return `    [JsonPropertyName("${f.originalName}")]\n    public ${csType} ${propName} { get; set; }`;
    });
    blocks.push(`public class ${m.name}\n{\n${lines.join('\n\n')}\n}`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`// Root type: ${toPascalCase(rootName)} = ${mapType(rootType)}`);
  }
  return blocks.join('\n\n');
}

function generateJava(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, boxed = false): string => {
    switch (t.kind) {
      case 'string':
        return 'String';
      case 'integer':
        return boxed ? 'Long' : 'long';
      case 'float':
        return boxed ? 'Double' : 'double';
      case 'boolean':
        return boxed ? 'Boolean' : 'boolean';
      case 'null':
      case 'any':
        return 'Object';
      case 'array':
        return `List<${mapType(t.element, true)}>`;
      case 'object':
        return t.name;
    }
  };

  const blocks: string[] = ['import java.util.List;'];
  for (const m of models) {
    const lines = m.fields.map((f) => {
      const fieldName = toCamelCase(f.originalName);
      return `    private ${mapType(f.type, f.optional)} ${fieldName};`;
    });
    blocks.push(`public class ${m.name} {\n${lines.join('\n')}\n}`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`// Root type: ${toPascalCase(rootName)} = ${mapType(rootType)}`);
  }
  return blocks.join('\n\n');
}

function generateKotlin(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, optional = false): string => {
    let base: string;
    switch (t.kind) {
      case 'string':
        base = 'String';
        break;
      case 'integer':
        base = 'Long';
        break;
      case 'float':
        base = 'Double';
        break;
      case 'boolean':
        base = 'Boolean';
        break;
      case 'null':
      case 'any':
        return 'Any?';
      case 'array':
        base = `List<${mapType(t.element)}>`;
        break;
      case 'object':
        base = t.name;
        break;
    }
    return optional ? `${base}?` : base;
  };

  const blocks: string[] = [];
  for (const m of models) {
    if (m.fields.length === 0) {
      blocks.push(`class ${m.name}`);
      continue;
    }
    const params = m.fields.map((f) => {
      const kName = toCamelCase(f.originalName);
      const kType = mapType(f.type, f.optional);
      const def = f.optional ? ' = null' : '';
      return `    val ${kName}: ${kType}${def}`;
    });
    blocks.push(`data class ${m.name}(\n${params.join(',\n')}\n)`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`typealias ${toPascalCase(rootName)} = ${mapType(rootType)}`);
  }
  return blocks.join('\n\n');
}

function generateRust(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, optional = false): string => {
    let base: string;
    switch (t.kind) {
      case 'string':
        base = 'String';
        break;
      case 'integer':
        base = 'i64';
        break;
      case 'float':
        base = 'f64';
        break;
      case 'boolean':
        base = 'bool';
        break;
      case 'null':
      case 'any':
        base = 'serde_json::Value';
        break;
      case 'array':
        base = `Vec<${mapType(t.element)}>`;
        break;
      case 'object':
        base = t.name;
        break;
    }
    return optional && t.kind !== 'null' ? `Option<${base}>` : base;
  };

  const blocks: string[] = ['use serde::{Deserialize, Serialize};'];
  for (const m of models) {
    const lines = m.fields.map((f) => {
      const rName = toSnakeCase(f.originalName);
      const rename = rName !== f.originalName ? `    #[serde(rename = "${f.originalName}")]\n` : '';
      return `${rename}    pub ${rName}: ${mapType(f.type, f.optional)},`;
    });
    blocks.push(`#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct ${m.name} {\n${lines.join('\n')}\n}`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`pub type ${toPascalCase(rootName)} = ${mapType(rootType)};`);
  }
  return blocks.join('\n\n');
}

function generateDart(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, optional = false): string => {
    let base: string;
    switch (t.kind) {
      case 'string':
        base = 'String';
        break;
      case 'integer':
        base = 'int';
        break;
      case 'float':
        base = 'double';
        break;
      case 'boolean':
        base = 'bool';
        break;
      case 'null':
      case 'any':
        return 'dynamic';
      case 'array':
        base = `List<${mapType(t.element)}>`;
        break;
      case 'object':
        base = t.name;
        break;
    }
    return optional ? `${base}?` : base;
  };

  const blocks: string[] = [];
  for (const m of models) {
    const fields = m.fields.map((f) => `  final ${mapType(f.type, f.optional)} ${toCamelCase(f.originalName)};`);
    const ctorParams = m.fields.map((f) => {
      const req = f.optional ? '' : 'required ';
      return `    ${req}this.${toCamelCase(f.originalName)},`;
    });
    const ctor =
      m.fields.length > 0
        ? `  ${m.name}({\n${ctorParams.join('\n')}\n  });`
        : `  ${m.name}();`;
    blocks.push(`class ${m.name} {\n${fields.join('\n')}\n\n${ctor}\n}`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`typedef ${toPascalCase(rootName)} = ${mapType(rootType)};`);
  }
  return blocks.join('\n\n');
}

function generateSwift(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, optional = false): string => {
    let base: string;
    switch (t.kind) {
      case 'string':
        base = 'String';
        break;
      case 'integer':
        base = 'Int';
        break;
      case 'float':
        base = 'Double';
        break;
      case 'boolean':
        base = 'Bool';
        break;
      case 'null':
      case 'any':
        return 'AnyCodable?';
      case 'array':
        base = `[${mapType(t.element)}]`;
        break;
      case 'object':
        base = t.name;
        break;
    }
    return optional ? `${base}?` : base;
  };

  const blocks: string[] = [];
  for (const m of models) {
    const props = m.fields.map((f) => `    let ${toCamelCase(f.originalName)}: ${mapType(f.type, f.optional)}`);
    const codingKeys = m.fields
      .filter((f) => toCamelCase(f.originalName) !== f.originalName)
      .map((f) => `        case ${toCamelCase(f.originalName)} = "${f.originalName}"`);
    const keysBlock =
      codingKeys.length > 0
        ? `\n\n    enum CodingKeys: String, CodingKey {\n${m.fields
            .map((f) => {
              const cName = toCamelCase(f.originalName);
              return cName !== f.originalName
                ? `        case ${cName} = "${f.originalName}"`
                : `        case ${cName}`;
            })
            .join('\n')}\n    }`
        : '';
    blocks.push(`struct ${m.name}: Codable {\n${props.join('\n')}${keysBlock}\n}`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`typealias ${toPascalCase(rootName)} = ${mapType(rootType)}`);
  }
  return blocks.join('\n\n');
}

function generatePrisma(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType): string => {
    switch (t.kind) {
      case 'string':
        return 'String';
      case 'integer':
        return 'Int';
      case 'float':
        return 'Float';
      case 'boolean':
        return 'Boolean';
      case 'null':
      case 'any':
        return 'Json';
      case 'array':
        return `${mapType(t.element)}[]`;
      case 'object':
        return t.name;
    }
  };

  const blocks: string[] = [];
  for (const m of models) {
    const hasId = m.fields.some((f) => f.originalName.toLowerCase() === 'id');
    const lines: string[] = [];
    if (!hasId) {
      lines.push('  id Int @id @default(autoincrement())');
    }
    for (const f of m.fields) {
      const pName = toCamelCase(f.originalName);
      const pType = mapType(f.type);
      const opt = f.optional && f.type.kind !== 'array' ? '?' : '';
      const idAttr = f.originalName.toLowerCase() === 'id' ? ' @id' : '';
      const mapAttr = pName !== f.originalName ? ` @map("${f.originalName}")` : '';
      lines.push(`  ${pName} ${pType}${opt}${idAttr}${mapAttr}`);
    }
    blocks.push(`model ${m.name} {\n${lines.join('\n')}\n}`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`// Top-level value is not an object (${toPascalCase(rootName)})`);
  }
  return blocks.join('\n\n');
}

function generateOpenAiFunction(rootType: InferredType, rootName: string): string {
  const toJsonSchema = (t: InferredType): Record<string, unknown> => {
    switch (t.kind) {
      case 'string':
        return { type: 'string' };
      case 'integer':
        return { type: 'integer' };
      case 'float':
        return { type: 'number' };
      case 'boolean':
        return { type: 'boolean' };
      case 'null':
        return { type: 'null' };
      case 'any':
        return {};
      case 'array':
        return { type: 'array', items: toJsonSchema(t.element) };
      case 'object': {
        const properties: Record<string, unknown> = {};
        const required: string[] = [];
        for (const f of t.fields) {
          properties[f.originalName] = toJsonSchema(f.type);
          if (!f.optional) required.push(f.originalName);
        }
        return {
          type: 'object',
          properties,
          required,
          additionalProperties: false,
        };
      }
    }
  };

  const parameters =
    rootType.kind === 'object'
      ? toJsonSchema(rootType)
      : {
          type: 'object',
          properties: { value: toJsonSchema(rootType) },
          required: ['value'],
          additionalProperties: false,
        };

  const fnDef = {
    type: 'function',
    function: {
      name: toSnakeCase(rootName),
      description: `Generated schema for ${rootName}`,
      parameters,
    },
  };
  return JSON.stringify(fnDef, null, 2);
}

function generateRuby(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const blocks: string[] = [];
  for (const m of models) {
    const attrs = m.fields.map((f) => `:${toSnakeCase(f.originalName)}`);
    const params = m.fields.map((f) => {
      const s = toSnakeCase(f.originalName);
      return f.optional ? `${s}: nil` : `${s}:`;
    });
    const assigns = m.fields.map((f) => {
      const s = toSnakeCase(f.originalName);
      return `    @${s} = ${s}`;
    });
    const attrLine = attrs.length > 0 ? `  attr_accessor ${attrs.join(', ')}\n\n` : '';
    const initBlock =
      params.length > 0
        ? `  def initialize(${params.join(', ')})\n${assigns.join('\n')}\n  end`
        : '  def initialize; end';
    blocks.push(`class ${m.name}\n${attrLine}${initBlock}\nend`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`# Root type: ${toPascalCase(rootName)}`);
  }
  return blocks.join('\n\n');
}

function generateCpp(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, optional = false): string => {
    let base: string;
    switch (t.kind) {
      case 'string':
        base = 'std::string';
        break;
      case 'integer':
        base = 'int64_t';
        break;
      case 'float':
        base = 'double';
        break;
      case 'boolean':
        base = 'bool';
        break;
      case 'null':
      case 'any':
        return 'std::any';
      case 'array':
        base = `std::vector<${mapType(t.element)}>`;
        break;
      case 'object':
        base = t.name;
        break;
    }
    return optional ? `std::optional<${base}>` : base;
  };

  const blocks: string[] = [
    '#include <any>\n#include <cstdint>\n#include <optional>\n#include <string>\n#include <vector>',
  ];
  for (const m of models) {
    const lines = m.fields.map((f) => `    ${mapType(f.type, f.optional)} ${toSnakeCase(f.originalName)};`);
    blocks.push(`struct ${m.name} {\n${lines.join('\n')}\n};`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`using ${toPascalCase(rootName)} = ${mapType(rootType)};`);
  }
  return blocks.join('\n\n');
}

function generateScala(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType, optional = false): string => {
    let base: string;
    switch (t.kind) {
      case 'string':
        base = 'String';
        break;
      case 'integer':
        base = 'Long';
        break;
      case 'float':
        base = 'Double';
        break;
      case 'boolean':
        base = 'Boolean';
        break;
      case 'null':
      case 'any':
        return 'Option[Any]';
      case 'array':
        base = `Seq[${mapType(t.element)}]`;
        break;
      case 'object':
        base = t.name;
        break;
    }
    return optional ? `Option[${base}]` : base;
  };

  const blocks: string[] = [];
  for (const m of models) {
    const params = m.fields.map((f) => {
      const sName = toCamelCase(f.originalName);
      const def = f.optional ? ' = None' : '';
      return `  ${sName}: ${mapType(f.type, f.optional)}${def}`;
    });
    blocks.push(`case class ${m.name}(\n${params.join(',\n')}\n)`);
  }
  if (rootType.kind !== 'object') {
    blocks.push(`type ${toPascalCase(rootName)} = ${mapType(rootType)}`);
  }
  return blocks.join('\n\n');
}

function generateSqlCreateTable(models: ObjectModel[], rootType: InferredType, rootName: string): string {
  const mapType = (t: InferredType): string => {
    switch (t.kind) {
      case 'string':
        return 'TEXT';
      case 'integer':
        return 'BIGINT';
      case 'float':
        return 'DOUBLE PRECISION';
      case 'boolean':
        return 'BOOLEAN';
      case 'null':
      case 'any':
      case 'array':
      case 'object':
        return 'JSONB';
    }
  };

  if (models.length === 0) {
    return `CREATE TABLE ${toSnakeCase(rootName)} (\n  value ${mapType(rootType)}\n);`;
  }

  return models
    .map((m) => {
      const cols = m.fields.map((f) => {
        const colName = toSnakeCase(f.originalName);
        const nn = f.optional ? '' : ' NOT NULL';
        return `  ${colName} ${mapType(f.type)}${nn}`;
      });
      return `CREATE TABLE ${toSnakeCase(m.name)} (\n${cols.join(',\n')}\n);`;
    })
    .join('\n\n');
}

function generateBigQuerySchema(rootType: InferredType): string {
  interface BqField {
    name: string;
    type: string;
    mode: 'REQUIRED' | 'NULLABLE' | 'REPEATED';
    fields?: BqField[];
  }

  const mapBqType = (t: InferredType): string => {
    switch (t.kind) {
      case 'string':
        return 'STRING';
      case 'integer':
        return 'INTEGER';
      case 'float':
        return 'FLOAT';
      case 'boolean':
        return 'BOOLEAN';
      case 'object':
        return 'RECORD';
      case 'null':
      case 'any':
      case 'array':
        return 'STRING';
    }
  };

  const toBqFields = (fields: FieldDef[]): BqField[] =>
    fields.map((f) => {
      if (f.type.kind === 'array') {
        const el = f.type.element;
        const entry: BqField = {
          name: f.originalName,
          type: mapBqType(el),
          mode: 'REPEATED',
        };
        if (el.kind === 'object') {
          entry.fields = toBqFields(el.fields);
        }
        return entry;
      }
      const entry: BqField = {
        name: f.originalName,
        type: mapBqType(f.type),
        mode: f.optional ? 'NULLABLE' : 'REQUIRED',
      };
      if (f.type.kind === 'object') {
        entry.fields = toBqFields(f.type.fields);
      }
      return entry;
    });

  if (rootType.kind === 'object') {
    return JSON.stringify(toBqFields(rootType.fields), null, 2);
  }
  return JSON.stringify([{ name: 'value', type: mapBqType(rootType), mode: 'NULLABLE' }], null, 2);
}

const jsonToCodeTool: TextToolDefinition = {
  id: 'json-to-code',
  name: 'JSON / YAML → Code Types (TypeScript, C#, Java…)',
  category: 'Code Generation',
  description:
    'Generate strongly-typed models, schemas, or DDL from JSON or YAML in 18 target languages.',
  keywords: ['json / yaml to code', 
    'json',
    'yaml',
    'codegen',
    'typescript',
    'zod',
    'python',
    'pydantic',
    'go',
    'rust',
    'java',
    'kotlin',
    'swift',
    'dart',
    'csharp',
    'prisma',
    'sql',
    'bigquery',
    'openai',
  ],
  kind: 'text',
  inputLabel: 'JSON or YAML Input',
  outputLabel: 'Generated Code',
  inputPlaceholder: 'Paste JSON or YAML here, e.g. {"id": 1, "name": "Alice", "tags": ["admin"]}',
  outputPlaceholder: 'Generated models will appear here...',
  options: [
    {
      id: 'target',
      label: 'Target Language',
      type: 'select',
      defaultValue: 'typescript',
      choices: [
        { value: 'typescript', label: 'TypeScript Interfaces' },
        { value: 'zod', label: 'Zod Schema' },
        { value: 'python-dataclass', label: 'Python Dataclass' },
        { value: 'pydantic', label: 'Python Pydantic' },
        { value: 'go', label: 'Go Struct' },
        { value: 'csharp', label: 'C# Class' },
        { value: 'java', label: 'Java Class' },
        { value: 'kotlin', label: 'Kotlin Data Class' },
        { value: 'rust', label: 'Rust Struct (Serde)' },
        { value: 'dart', label: 'Dart Class' },
        { value: 'swift', label: 'Swift Codable Struct' },
        { value: 'prisma', label: 'Prisma Model' },
        { value: 'openai-function', label: 'OpenAI Function Schema' },
        { value: 'ruby', label: 'Ruby Class' },
        { value: 'cpp', label: 'C++ Struct' },
        { value: 'scala', label: 'Scala Case Class' },
        { value: 'sql-create-table', label: 'SQL CREATE TABLE' },
        { value: 'bigquery-schema', label: 'BigQuery JSON Schema' },
      ],
    },
    {
      id: 'rootName',
      label: 'Root Type Name',
      type: 'text',
      defaultValue: 'Root',
      placeholder: 'Root',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    let parsed: unknown;
    try {
      parsed = parseInputData(trimmed);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid syntax.';
      return {
        output: '',
        error: `Could not parse input as JSON or YAML: ${detail}`,
      };
    }

    const rawRoot = typeof options.rootName === 'string' && options.rootName.trim()
      ? options.rootName.trim()
      : 'Root';
    const target = (typeof options.target === 'string' ? options.target : 'typescript') as TargetLanguage;

    try {
      const inferer = new TypeInferer();
      const rootType = inferer.infer(parsed, rawRoot);
      const models = inferer.collectModels(rootType);

      let output = '';
      switch (target) {
        case 'typescript':
          output = generateTypeScript(models, rootType, rawRoot);
          break;
        case 'zod':
          output = generateZod(models, rootType, rawRoot);
          break;
        case 'python-dataclass':
          output = generatePython(models, rootType, rawRoot, false);
          break;
        case 'pydantic':
          output = generatePython(models, rootType, rawRoot, true);
          break;
        case 'go':
          output = generateGo(models, rootType, rawRoot);
          break;
        case 'csharp':
          output = generateCSharp(models, rootType, rawRoot);
          break;
        case 'java':
          output = generateJava(models, rootType, rawRoot);
          break;
        case 'kotlin':
          output = generateKotlin(models, rootType, rawRoot);
          break;
        case 'rust':
          output = generateRust(models, rootType, rawRoot);
          break;
        case 'dart':
          output = generateDart(models, rootType, rawRoot);
          break;
        case 'swift':
          output = generateSwift(models, rootType, rawRoot);
          break;
        case 'prisma':
          output = generatePrisma(models, rootType, rawRoot);
          break;
        case 'openai-function':
          output = generateOpenAiFunction(rootType, rawRoot);
          break;
        case 'ruby':
          output = generateRuby(models, rootType, rawRoot);
          break;
        case 'cpp':
          output = generateCpp(models, rootType, rawRoot);
          break;
        case 'scala':
          output = generateScala(models, rootType, rawRoot);
          break;
        case 'sql-create-table':
          output = generateSqlCreateTable(models, rootType, rawRoot);
          break;
        case 'bigquery-schema':
          output = generateBigQuerySchema(rootType);
          break;
        default:
          return { output: '', error: `Unsupported target language: ${String(target)}` };
      }

      return {
        output,
        info: `Generated ${target} (${models.length || 1} type${models.length === 1 ? '' : 's'})`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected error.';
      return { output: '', error: `Code generation failed: ${detail}` };
    }
  },
};

export default jsonToCodeTool;
