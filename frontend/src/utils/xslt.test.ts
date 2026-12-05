import { describe, expect, it } from 'vitest';
import { transformWithLibrary } from './xslt';

const XML = `<?xml version="1.0"?>
<catalog>
  <book id="bk101"><title>XML Developer's Guide</title><price>44.95</price></book>
  <book id="bk102"><title>Midnight Rain</title><price>5.95</price></book>
</catalog>`;

describe('XSLT without browser support', () => {
  it('runs templates, for-each, attributes and value-of', async () => {
    const xsl = `<?xml version="1.0"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:template match="/catalog">
    <books><xsl:for-each select="book"><item id="{@id}"><name><xsl:value-of select="title"/></name></item></xsl:for-each></books>
  </xsl:template>
</xsl:stylesheet>`;
    const out = await transformWithLibrary(XML, xsl);
    expect(out).toContain('<item id="bk101"><name>XML Developer\'s Guide</name></item>');
    expect(out).toContain('<item id="bk102"><name>Midnight Rain</name></item>');
  });

  it('handles if, sort and text output', async () => {
    const xsl = `<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="text"/>
  <xsl:template match="/">
    <xsl:for-each select="catalog/book"><xsl:sort select="price" data-type="number"/><xsl:if test="price &lt; 50"><xsl:value-of select="title"/>;</xsl:if></xsl:for-each>
  </xsl:template>
</xsl:stylesheet>`;
    expect((await transformWithLibrary(XML, xsl)).trim()).toBe("Midnight Rain;XML Developer's Guide;");
  });

  it('explains broken input', async () => {
    await expect(transformWithLibrary('<a><b></a>', '<xsl:stylesheet/>')).rejects.toThrow();
  });
});
