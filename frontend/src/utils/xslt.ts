// XSLT in pure JavaScript, for browsers that removed built-in XSLT (Chrome and Edge 156+).
// Loaded only when needed, so other pages do not pay for it.

/** Transform `xml` with the stylesheet `xslt`. Throws a readable error for bad input. */
export async function transformWithLibrary(xml: string, xslt: string): Promise<string> {
  const [{ Xslt, XmlParser }, { XMLValidator }] = await Promise.all([import('xslt-processor'), import('fast-xml-parser')]);
  const parser = new XmlParser();
  const read = (text: string, what: string) => {
    // the XSLT library accepts broken XML silently, so check it first and say where the problem is
    const ok = XMLValidator.validate(text);
    if (ok !== true) throw new Error(`The ${what} is not well-formed XML (line ${ok.err.line}, column ${ok.err.col}): ${ok.err.msg}`);
    try {
      return parser.xmlParse(text);
    } catch (e) {
      throw new Error(`The ${what} is not well-formed XML: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  const doc = read(xml, 'XML document');
  const style = read(xslt, 'XSLT stylesheet');
  try {
    return await new Xslt().xsltProcess(doc, style);
  } catch (e) {
    throw new Error(`The transform failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}
