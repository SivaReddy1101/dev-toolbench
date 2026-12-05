import { describe, expect, it } from 'vitest';
import htmlEntitiesTool from './html-entities';

describe('html-entities', () => {
  it('encodes special HTML characters', async () => {
    const result = await htmlEntitiesTool.run(`<div class="a">'B' & C</div>`, {
      direction: 'encode',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      '&lt;div class=&quot;a&quot;&gt;&#39;B&#39; &amp; C&lt;/div&gt;',
    );
  });

  it('decodes named, decimal, and hex HTML entities', async () => {
    const result = await htmlEntitiesTool.run(
      '&lt;span&gt;&#65; &#x1F600; &amp; &#39;hi&#39;&lt;/span&gt;',
      { direction: 'decode' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe("<span>A 😀 & 'hi'</span>");
  });

  it('preserves out-of-range numeric entities safely', async () => {
    const result = await htmlEntitiesTool.run('&#99999999; &unknown;', {
      direction: 'decode',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('&#99999999; &unknown;');
  });
});
