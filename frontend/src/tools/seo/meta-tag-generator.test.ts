import { describe, it, expect } from 'vitest';
import metaTagGenerator from './meta-tag-generator';
import { getDefaultOptions } from '../types';

describe('meta-tag-generator', () => {
  it('generates HTML, Open Graph, and Twitter Card tags with default options', () => {
    const opts = getDefaultOptions(metaTagGenerator);
    const res = metaTagGenerator.run('', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<title>My Awesome Page</title>');
    expect(res.output).toContain('<meta property="og:title" content="My Awesome Page" />');
    expect(res.output).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(res.output).toContain('<link rel="canonical" href="https://example.com/" />');
  });

  it('escapes HTML special characters in attributes and title', () => {
    const opts = { ...getDefaultOptions(metaTagGenerator), title: 'Tom & "Jerry" <Show>', twitterHandle: 'devuser' };
    const res = metaTagGenerator.run('', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<title>Tom &amp; "Jerry" &lt;Show&gt;</title>');
    expect(res.output).toContain('content="Tom &amp; &quot;Jerry&quot; &lt;Show&gt;"');
    expect(res.output).toContain('<meta name="twitter:site" content="@devuser" />');
  });

  it('returns an error when title is empty', () => {
    const opts = { ...getDefaultOptions(metaTagGenerator), title: '' };
    expect(metaTagGenerator.run('', opts).error).toBeTruthy();
  });
});
