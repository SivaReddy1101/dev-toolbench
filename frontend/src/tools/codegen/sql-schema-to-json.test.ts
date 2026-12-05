import { describe, expect, it } from 'vitest';
import sqlSchemaToJsonTool from './sql-schema-to-json';

describe('sql-schema-to-json', () => {
  it('parses CREATE TABLE DDL into JSON Schema', async () => {
    const sql = `
      CREATE TABLE users (
        id BIGINT PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        age INT,
        is_active BOOLEAN NOT NULL DEFAULT true,
        metadata JSONB,
        CONSTRAINT uq_email UNIQUE (email)
      );
    `;

    const result = await sqlSchemaToJsonTool.run(sql, { outputFormat: 'json-schema' });
    expect(result.error).toBeUndefined();

    const parsed = JSON.parse(result.output);
    expect(parsed.title).toBe('users');
    expect(parsed.required).toEqual(['id', 'email', 'is_active']);
    expect(parsed.properties.id).toEqual({ type: 'integer' });
    expect(parsed.properties.age).toEqual({ type: ['integer', 'null'] });
    expect(parsed.properties.metadata).toEqual({ type: ['object', 'null'] });
  });

  it('generates sample JSON object from CREATE TABLE DDL', async () => {
    const sql = `
      CREATE TABLE orders (
        order_id UUID NOT NULL,
        total DECIMAL(10, 2) NOT NULL
      );
    `;
    const result = await sqlSchemaToJsonTool.run(sql, { outputFormat: 'sample-json' });
    expect(result.error).toBeUndefined();

    const parsed = JSON.parse(result.output);
    expect(parsed.order_id).toBe('00000000-0000-0000-0000-000000000000');
    expect(parsed.total).toBe(0);
  });

  it('returns an error when no CREATE TABLE statement is present', async () => {
    const result = await sqlSchemaToJsonTool.run('SELECT * FROM users;', {
      outputFormat: 'json-schema',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/CREATE TABLE/i);
  });
});
