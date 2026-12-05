import { describe, expect, it } from 'vitest';
import xpathTesterTool from './xpath-tester';

describe('xpath-tester', () => {
  const sampleXml = `
    <library>
      <book id="1" category="sci-fi">
        <title>Dune</title>
        <price>14.99</price>
      </book>
      <book id="2" category="fantasy">
        <title>The Hobbit</title>
        <price>12.50</price>
      </book>
    </library>
  `;

  it('evaluates XPath node-set expressions', async () => {
    const result = await xpathTesterTool.run(sampleXml, {
      xpath: '//book[@category="sci-fi"]/title/text()',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Dune');
    expect(result.info).toBe('1 match found');
  });

  it('evaluates XPath scalar expressions like count()', async () => {
    const result = await xpathTesterTool.run(sampleXml, {
      xpath: 'count(//book)',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('2');
    expect(result.info).toBe('Scalar result (number)');
  });

  it('returns an error on invalid XPath expression', async () => {
    const result = await xpathTesterTool.run(sampleXml, {
      xpath: '//book[unclosed',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^XPath evaluation failed:/);
  });

  it('returns an error on malformed XML', async () => {
    const result = await xpathTesterTool.run('<root><unclosed></root>', {
      xpath: '//root',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Invalid XML:/);
  });
});
