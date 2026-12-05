import fs from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { transformXslt, validateXsd } from './xml-wasm';

const XML = `<?xml version="1.0"?>
<catalog>
  <book id="bk101"><title>XML Developer's Guide</title><price>44.95</price></book>
  <book id="bk102"><title>Midnight Rain</title><price>5.95</price></book>
</catalog>`;

const XSD = `<?xml version="1.0"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <xs:element name="catalog"><xs:complexType><xs:sequence>
    <xs:element name="book" maxOccurs="unbounded"><xs:complexType><xs:sequence>
      <xs:element name="title" type="xs:string"/>
      <xs:element name="price" type="xs:decimal"/>
    </xs:sequence><xs:attribute name="id" type="xs:string" use="required"/></xs:complexType></xs:element>
  </xs:sequence></xs:complexType></xs:element>
</xs:schema>`;

describe('XSD with libxml2 (WebAssembly)', () => {
  it('accepts a valid document', async () => {
    expect(await validateXsd(XML, XSD)).toEqual({ valid: true, errors: [] });
  });

  it('reports rule errors with line numbers', async () => {
    const bad = XML.replace('<price>5.95</price>', '<price>cheap</price>').replace(' id="bk101"', '');
    const r = await validateXsd(bad, XSD);
    expect(r.valid).toBe(false);
    expect(r.stage).toBe('rules');
    expect(r.errors.length).toBe(2);
    expect(r.errors.some((e) => /cheap/.test(e.message) && e.line === 4)).toBe(true);
    expect(r.errors.some((e) => /id/.test(e.message) && e.line === 3)).toBe(true);
  });

  it('tells a broken document apart from a broken schema', async () => {
    expect((await validateXsd('<catalog><book></catalog>', XSD)).stage).toBe('xml');
    expect((await validateXsd(XML, '<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema"><xs:element name="a" type="xs:nope"/></xs:schema>')).stage).toBe('schema');
  });
});

describe('XSLT with libxslt (WebAssembly)', () => {
  it('follows xsl:output (indented XML)', async () => {
    const xsl = `<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="xml" indent="yes"/>
  <xsl:template match="/catalog"><books><xsl:for-each select="book"><item id="{@id}"><xsl:value-of select="title"/></item></xsl:for-each></books></xsl:template>
</xsl:stylesheet>`;
    const out = await transformXslt(XML, xsl);
    expect(out).toContain('<?xml version="1.0"?>');
    expect(out).toContain('  <item id="bk101">XML Developer\'s Guide</item>');
  });

  it('supports what the JavaScript engine lacks: keys, namespaces, number formatting, text output', async () => {
    const xml = `<r xmlns:p="urn:p"><p:v k="a">1234.5</p:v><p:v k="b">2</p:v></r>`;
    const xsl = `<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:q="urn:p">
  <xsl:output method="text"/>
  <xsl:key name="byK" match="q:v" use="@k"/>
  <xsl:template match="/"><xsl:value-of select="format-number(key('byK','a'), '#,##0.00')"/>|<xsl:value-of select="sum(//q:v)"/></xsl:template>
</xsl:stylesheet>`;
    expect(await transformXslt(xml, xsl)).toBe('1,234.50|1236.5');
  });

  it('explains broken input', async () => {
    // under Node the engine writes its messages straight to stderr; in the browser they go through console.error
    const write = fs.writeSync.bind(fs);
    vi.spyOn(fs, 'writeSync').mockImplementation(((fd: number, ...rest: unknown[]) => {
      if (fd === 2) return void console.error(String(rest[0]).trim()), 0;
      return (write as (...a: unknown[]) => number)(fd, ...rest);
    }) as typeof fs.writeSync);
    await expect(transformXslt('<a><b></a>', '<x/>')).rejects.toThrow(/XML document is not well-formed.*line 1/);
    await expect(transformXslt('<a/>', '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform"><xsl:template match="/"><xsl:bogus/></xsl:template></xsl:stylesheet>')).rejects.toThrow(/bogus/);
    vi.restoreAllMocks();
  });
});
