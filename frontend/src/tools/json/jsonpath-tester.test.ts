import { describe, expect, it } from 'vitest';
import jsonpathTesterTool from './jsonpath-tester';

const sampleJson = JSON.stringify({
  store: {
    books: [
      { title: 'Book A', price: 10 },
      { title: 'Book B', price: 20 },
      { title: 'Book C', price: 30 },
    ],
    location: 'NYC',
  },
});

describe('jsonpath-tester', () => {
  it('evaluates wildcard, recursive descent, and slice expressions', async () => {
    const wildcard = await jsonpathTesterTool.run(sampleJson, {
      path: '$.store.books[*].title',
    });
    expect(wildcard.error).toBeUndefined();
    expect(JSON.parse(wildcard.output)).toEqual(['Book A', 'Book B', 'Book C']);

    const recursive = await jsonpathTesterTool.run(sampleJson, {
      path: '$..price',
    });
    expect(recursive.error).toBeUndefined();
    expect(JSON.parse(recursive.output)).toEqual([10, 20, 30]);

    const slice = await jsonpathTesterTool.run(sampleJson, {
      path: '$.store.books[0:2].title',
    });
    expect(slice.error).toBeUndefined();
    expect(JSON.parse(slice.output)).toEqual(['Book A', 'Book B']);
  });

  it('returns an error on invalid JSONPath or invalid JSON', async () => {
    const badPath = await jsonpathTesterTool.run(sampleJson, { path: 'items[0]' });
    expect(badPath.output).toBe('');
    expect(badPath.error).toMatch(/^Invalid JSONPath:/);

    const badJson = await jsonpathTesterTool.run('{bad', { path: '$' });
    expect(badJson.output).toBe('');
    expect(badJson.error).toMatch(/^Could not parse JSON:/);
  });
});
