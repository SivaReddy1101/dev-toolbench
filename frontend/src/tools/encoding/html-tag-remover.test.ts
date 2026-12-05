import { describe, expect, it } from 'vitest';
import htmlTagRemoverTool from './html-tag-remover';

describe('html-tag-remover', () => {
  it('strips HTML tags and decodes entities', async () => {
    const result = await htmlTagRemoverTool.run(
      '<h1>Title</h1><p>Hello &amp; <strong>welcome</strong>!</p>',
      {},
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Title\nHello & welcome!');
  });

  it('removes script/style blocks and handles empty input', async () => {
    const empty = await htmlTagRemoverTool.run('', {});
    expect(empty.output).toBe('');

    const withScript = await htmlTagRemoverTool.run(
      '<style>body{}</style><p>Safe</p><script>alert(1)</script>',
      {},
    );
    expect(withScript.output).toBe('Safe');
  });
});
