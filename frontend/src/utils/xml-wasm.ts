// XSD validation and XSLT with the real libxml2 / libxslt engines compiled to WebAssembly, so the website gives
// the same results as the desktop helper (lxml uses the same two libraries). Loaded only when used.

export interface XmlProblem {
  line: number | null;
  column: number | null;
  message: string;
}

export interface XsdResult {
  valid: boolean;
  /** where the problem is: in the schema itself, the document's XML, or the document breaking schema rules */
  stage?: 'schema' | 'xml' | 'rules';
  errors: XmlProblem[];
}

interface Detail {
  message: string;
  line: number;
  col: number;
}

const tidy = (m: string) => m.replace(/\s+/g, ' ').trim();
const problems = (e: unknown): XmlProblem[] => {
  const details = (e as { details?: Detail[] })?.details;
  if (details?.length) return details.map((d) => ({ line: d.line || null, column: d.col || null, message: tidy(d.message) }));
  return [{ line: null, column: null, message: tidy(e instanceof Error ? e.message : String(e)) }];
};

/**
 * The text has already been decoded (a file opened as UTF-16 or Windows-1252 is a normal string by now), but its
 * <?xml … encoding="UTF-16"?> still names the old encoding, and the engines would believe it. Say UTF-8 instead.
 */
export const asDecoded = (text: string) => text.replace(/^(\uFEFF?\s*<\?xml\b[^>]*?\bencoding\s*=\s*)(["'])[^"']*\2/, '$1$2UTF-8$2');

/** Check `xml` against the XSD `xsd`. Never throws for bad input: problems come back in `errors`. */
export async function validateXsd(xml: string, xsd: string): Promise<XsdResult> {
  xml = asDecoded(xml);
  xsd = asDecoded(xsd);
  const { XmlDocument, XsdValidator } = await import('libxml2-wasm');
  let schemaDoc: InstanceType<typeof XmlDocument> | undefined;
  let validator: InstanceType<typeof XsdValidator> | undefined;
  let doc: InstanceType<typeof XmlDocument> | undefined;
  try {
    try {
      schemaDoc = XmlDocument.fromString(xsd);
      validator = XsdValidator.fromDoc(schemaDoc);
    } catch (e) {
      return { valid: false, stage: 'schema', errors: problems(e) };
    }
    try {
      doc = XmlDocument.fromString(xml);
    } catch (e) {
      return { valid: false, stage: 'xml', errors: problems(e) };
    }
    try {
      validator.validate(doc);
      return { valid: true, errors: [] };
    } catch (e) {
      return { valid: false, stage: 'rules', errors: problems(e) };
    }
  } finally {
    doc?.dispose();
    validator?.dispose();
    schemaDoc?.dispose();
  }
}

/** Is the text well-formed XML? Returns the problems (with line numbers) or an empty list. */
async function wellFormed(text: string): Promise<XmlProblem[]> {
  let XmlDocument: typeof import('libxml2-wasm').XmlDocument;
  try {
    ({ XmlDocument } = await import('libxml2-wasm'));
  } catch (e) {
    throw new XsltEngineUnavailable(e instanceof Error ? e.message : String(e));
  }
  try {
    XmlDocument.fromString(text).dispose();
    return [];
  } catch (e) {
    return problems(e);
  }
}

const where = (p: XmlProblem) => (p.line ? `line ${p.line}${p.column ? `, column ${p.column}` : ''}: ` : '');

/**
 * Transform `xml` with the XSLT 1.0 stylesheet `xslt` using libxslt (the engine Chrome and Edge used before they
 * removed XSLT). Throws a readable error. Throws `XsltEngineUnavailable` if WebAssembly XSLT cannot run here.
 */
export async function transformXslt(xml: string, xslt: string): Promise<string> {
  xml = asDecoded(xml);
  xslt = asDecoded(xslt);
  for (const [text, what] of [
    [xml, 'XML document'],
    [xslt, 'XSLT stylesheet'],
  ] as const) {
    const bad = await wellFormed(text);
    if (bad.length) throw new Error(`The ${what} is not well-formed XML (${where(bad[0])}${bad[0].message})`);
  }
  let lib: typeof import('libxslt-wasm');
  try {
    lib = await loadXslt();
  } catch (e) {
    throw new XsltEngineUnavailable(e instanceof Error ? e.message : String(e));
  }
  // libxslt reports details (template errors, unknown functions) through console.error; collect them for the message
  const said: string[] = [];
  sink = said;
  let doc, sheet, result;
  try {
    doc = await lib.XmlDocument.fromString(xml);
    try {
      sheet = await lib.XsltStylesheet.fromString(xslt);
    } catch {
      throw new Error(`The stylesheet is not valid XSLT 1.0${said.length ? `: ${tidy(said.join(' '))}` : '.'}`);
    }
    try {
      result = await sheet.apply(doc);
    } catch {
      throw new Error(`The transform failed${said.length ? `: ${tidy(said.join(' '))}` : '.'}`);
    }
    // libxslt keeps going after some errors (it prints them); treat those as failures, like xsltproc does
    if (said.some((s) => /error/i.test(s))) throw new Error(`The stylesheet has errors: ${tidy(said.join(' '))}`);
    // writes the result the way <xsl:output> asks (xml / html / text, indent, declaration)
    return sheet.applyToString(result);
  } finally {
    sink = null;
    result?.delete();
    sheet?.delete();
    doc?.delete();
  }
}

export class XsltEngineUnavailable extends Error {}

// The engine keeps its own copy of console.error from the moment it loads, so swapping console.error later does not
// reach it. Put a forwarder in place before loading: while a transform runs it collects the messages, otherwise it
// passes them on to the real console.
let sink: string[] | null = null;
let loading: Promise<typeof import('libxslt-wasm')> | null = null;
function loadXslt() {
  // in a browser the engine needs shared memory, i.e. a cross-origin isolated page (see vite.config.ts)
  if (typeof window !== 'undefined' && !window.crossOriginIsolated) {
    return Promise.reject(new Error('This page is not cross-origin isolated, so the WebAssembly XSLT engine cannot start.'));
  }
  if (!loading) {
    const real = console.error;
    console.error = (...a: unknown[]) => {
      if (sink) sink.push(a.map(String).join(' '));
      else real.apply(console, a);
    };
    loading = import('libxslt-wasm');
    loading.catch(() => (loading = null));
  }
  return loading;
}
