import { describe, expect, it } from 'vitest';
import xsdGeneratorTool from './xsd-generator';

describe('xsd-generator', () => {
  it('infers an XSD 1.0 schema with types, attributes, and repeating elements', async () => {
    const xml = `
      <catalog>
        <book id="1" available="true">
          <title>Dune</title>
          <price>14.99</price>
          <published>1965-08-01</published>
        </book>
        <book id="2">
          <title>Foundation</title>
          <price>12</price>
        </book>
      </catalog>
    `;

    const result = await xsdGeneratorTool.run(xml, {
      targetNamespace: '',
      elementFormDefault: 'qualified',
      inferTypes: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('xmlns:xs="http://www.w3.org/2001/XMLSchema"');
    expect(result.output).toContain('<xs:element name="catalog">');
    expect(result.output).toContain('<xs:element name="book" maxOccurs="unbounded">');
    expect(result.output).toContain('<xs:element name="price" type="xs:decimal"/>');
    expect(result.output).toContain('<xs:element name="published" type="xs:date" minOccurs="0"/>');
    expect(result.output).toContain('<xs:attribute name="id" type="xs:integer" use="required"/>');
    expect(result.output).toContain('<xs:attribute name="available" type="xs:boolean" use="optional"/>');
  });

  it('returns an error on malformed XML', async () => {
    const result = await xsdGeneratorTool.run('<catalog><book></catalog>', {
      targetNamespace: '',
      elementFormDefault: 'qualified',
      inferTypes: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Invalid XML:/);
  });
});
