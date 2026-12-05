import { describe, expect, it } from 'vitest';
import xmlEscapeStripTool from './xml-escape-strip';

describe('xml-escape-strip', () => {
  it('escapes XML entities including quotes', async () => {
    const result = await xmlEscapeStripTool.run('<tag attr="a&b">5 < 10 & \'ok\'</tag>', {
      mode: 'escape',
      escapeQuotes: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      '&lt;tag attr=&quot;a&amp;b&quot;&gt;5 &lt; 10 &amp; &apos;ok&apos;&lt;/tag&gt;',
    );
  });

  it('unescapes named and numeric XML entities', async () => {
    const result = await xmlEscapeStripTool.run(
      '&lt;msg&gt;Tom &amp; Jerry &#65; &#x42;&lt;/msg&gt;',
      {
        mode: 'unescape',
        escapeQuotes: true,
      },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('<msg>Tom & Jerry A B</msg>');
  });

  it('strips single-line and multi-line XML comments', async () => {
    const xml = `<root>\n  <!-- header comment -->\n  <item>1</item>\n  <!--\n    multi-line\n  -->\n</root>`;
    const result = await xmlEscapeStripTool.run(xml, {
      mode: 'strip-comments',
      escapeQuotes: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).not.toContain('<!--');
    expect(result.output).toContain('<item>1</item>');
    expect(result.info).toBe('Removed 2 comments');
  });

  it('handles empty input gracefully', async () => {
    const result = await xmlEscapeStripTool.run('', {
      mode: 'escape',
      escapeQuotes: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
