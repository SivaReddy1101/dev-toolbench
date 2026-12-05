import { describe, expect, it } from 'vitest';
import tool from './codegen/json-to-code';

const input = JSON.stringify({ id: 1, user_name: 'Al', score: 1.5, tags: ['a'], items: [{ sku: 'x', qty: 2 }, { sku: 'y' }] });
const run = async (target: string) => (await tool.run(input, { target, rootName: 'Order' })).output;

describe('json-to-code extra languages', () => {
  it('io-ts defines children first and splits optional fields', async () => {
    const out = await run('io-ts');
    expect(out.indexOf('export const Item')).toBeLessThan(out.indexOf('export const Order'));
    expect(out).toContain('t.partial({');
    expect(out).toContain('items: t.array(Item)');
  });
  it('objective-c, haskell, elm, crystal, pike', async () => {
    expect(await run('objc')).toContain('@property (nonatomic, copy) NSString *userName;');
    expect(await run('haskell')).toContain('orderUserName :: Text');
    const elm = await run('elm');
    expect(elm).toContain('|> required "user_name" Decode.string');
    expect(elm).toContain('|> optional "qty" (Decode.nullable Decode.int) Nothing');
    expect(await run('crystal')).toContain('property user_name : String');
    expect(await run('pike')).toContain('items = map(json["items"], Item);');
  });
});
