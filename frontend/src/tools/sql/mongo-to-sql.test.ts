import { describe, expect, it } from 'vitest';
import mongoToSqlTool from './mongo-to-sql';

describe('mongo-to-sql', () => {
  it('converts MongoDB operators ($gte, $in, $or, $regex) into SQL WHERE', async () => {
    const filter = JSON.stringify({
      status: 'active',
      age: { $gte: 18, $lt: 65 },
      role: { $in: ['admin', 'editor'] },
      $or: [{ email: { $regex: '@example\\.com$' } }, { verified: { $eq: true } }],
    });

    const result = await mongoToSqlTool.run(filter, {
      includeWhere: true,
      dialect: 'postgresql',
      quoteIdentifiers: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      "WHERE status = 'active' AND age >= 18 AND age < 65 AND role IN ('admin', 'editor') AND (email ~ '@example\\.com$' OR verified = TRUE)",
    );
  });

  it('returns an error on unsupported operators or invalid JSON', async () => {
    const unsupported = await mongoToSqlTool.run('{"tags":{"$elemMatch":{"a":1}}}', {
      includeWhere: true,
      dialect: 'postgresql',
      quoteIdentifiers: false,
    });
    expect(unsupported.output).toBe('');
    expect(unsupported.error).toContain('$elemMatch');

    const badJson = await mongoToSqlTool.run('{bad', {
      includeWhere: true,
      dialect: 'postgresql',
      quoteIdentifiers: false,
    });
    expect(badJson.output).toBe('');
    expect(badJson.error).toMatch(/^Could not parse JSON:/);
  });
});
