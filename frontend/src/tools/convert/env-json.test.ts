import { describe, it, expect } from 'vitest';
import tool from './env-json';
import { getDefaultOptions } from '../types';

describe('env-json', () => {
  it('converts .env content to JSON', () => {
    const input = [
      '# Database settings',
      'PORT=8080',
      'export APP_NAME="My App"',
      "SECRET='s3cr3t#1'",
      'HOST=localhost # inline comment',
    ].join('\n');

    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual({
      PORT: '8080',
      APP_NAME: 'My App',
      SECRET: 's3cr3t#1',
      HOST: 'localhost',
    });
  });

  it('converts JSON object to .env', () => {
    const input = JSON.stringify({ PORT: 3000, GREETING: 'hello world' });
    const res = tool.run(input, {
      ...getDefaultOptions(tool),
      mode: 'json-to-env',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('PORT=3000\nGREETING="hello world"');
  });

  it('returns an error for invalid JSON or non-object JSON', () => {
    const badJson = tool.run('{bad', {
      ...getDefaultOptions(tool),
      mode: 'json-to-env',
    });
    expect(badJson.error).toBeDefined();

    const arrayJson = tool.run('["a"]', {
      ...getDefaultOptions(tool),
      mode: 'json-to-env',
    });
    expect(arrayJson.error).toBeDefined();
  });
});
