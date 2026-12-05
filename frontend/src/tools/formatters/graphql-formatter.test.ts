import { describe, expect, it } from 'vitest';
import graphqlFormatterTool from './graphql-formatter';

describe('graphql-formatter', () => {
  it('formats a GraphQL query with brace indentation', async () => {
    const result = await graphqlFormatterTool.run(
      'query GetUser($id:ID!){user(id:$id){id name email}}',
      { mode: 'format', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      [
        'query GetUser($id: ID!) {',
        '  user(id: $id) {',
        '    id',
        '    name',
        '    email',
        '  }',
        '}',
      ].join('\n'),
    );
  });

  it('minifies GraphQL and strips comments', async () => {
    const result = await graphqlFormatterTool.run(
      '# comment\nquery {\n  user {\n    id\n    name\n  }\n}',
      { mode: 'minify', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('query{user{id name}}');
  });

  it('handles empty input', async () => {
    const result = await graphqlFormatterTool.run('', { mode: 'format', indent: '2' });
    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
