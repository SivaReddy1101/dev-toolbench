import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Download, FolderOpen, Play, Save, XCircle } from 'lucide-react';
import { describeFormat, encodeText, readTextFile, unstorable, type TextFileInfo } from '../../utils/text-file';
import { BackendUnavailableError, callBackend } from '../../utils/backend';
import { transformWithLibrary } from '../../utils/xslt';
import { asDecoded, transformXslt, validateXsd, XsltEngineUnavailable, type XsdResult } from '../../utils/xml-wasm';

type WorkbenchMode = 'xsd' | 'xslt';

interface XsdError {
  line?: number | null;
  column?: number | null;
  message: string;
}

interface XsdValidateResponse {
  valid: boolean;
  stage?: XsdResult['stage'];
  errors: XsdError[];
}

const STAGE_TEXT: Record<NonNullable<XsdResult['stage']>, string> = {
  schema: 'The XSD schema itself has a problem',
  xml: 'The XML document is not well-formed',
  rules: 'The XML document does not match the schema',
};

interface XsltTransformResponse {
  output: string;
}

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<catalog>
  <book id="bk101">
    <author>Gambardella, Matthew</author>
    <title>XML Developer's Guide</title>
    <price>44.95</price>
  </book>
  <book id="bk102">
    <author>Ralls, Kim</author>
    <title>Midnight Rain</title>
    <price>5.95</price>
  </book>
</catalog>`;

const SAMPLE_XSD = `<?xml version="1.0" encoding="UTF-8"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <xs:element name="catalog">
    <xs:complexType>
      <xs:sequence>
        <xs:element name="book" maxOccurs="unbounded">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="author" type="xs:string" />
              <xs:element name="title" type="xs:string" />
              <xs:element name="price" type="xs:decimal" />
            </xs:sequence>
            <xs:attribute name="id" type="xs:string" use="required" />
          </xs:complexType>
        </xs:element>
      </xs:sequence>
    </xs:complexType>
  </xs:element>
</xs:schema>`;

const SAMPLE_XSLT = `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="xml" indent="yes" />
  <xsl:template match="/catalog">
    <books>
      <xsl:for-each select="book">
        <item id="{@id}">
          <name><xsl:value-of select="title" /></name>
          <cost><xsl:value-of select="price" /></cost>
        </item>
      </xsl:for-each>
    </books>
  </xsl:template>
</xsl:stylesheet>`;

/** XSLT 1.0 runs in the browser itself, so no helper is needed. Returns null when the browser cannot do it. */
function transformInBrowser(xml: string, xslt: string): string | null {
  if (typeof XSLTProcessor === 'undefined') return null;
  const parser = new DOMParser();
  const check = (doc: Document, what: string) => {
    const err = doc.getElementsByTagName('parsererror')[0];
    if (err) throw new Error(`The ${what} is not well-formed XML: ${(err.textContent ?? '').split(/\r?\n/).filter(Boolean).slice(0, 2).join(' ')}`);
    return doc;
  };
  const xmlDoc = check(parser.parseFromString(xml, 'application/xml'), 'XML document');
  const xslDoc = check(parser.parseFromString(xslt, 'application/xml'), 'XSLT stylesheet');
  const proc = new XSLTProcessor();
  try {
    proc.importStylesheet(xslDoc);
  } catch {
    throw new Error('The browser could not use this stylesheet. Check it is XSLT 1.0 (browsers do not support XSLT 2.0/3.0).');
  }
  const out = proc.transformToDocument(xmlDoc);
  if (!out) throw new Error('The transform produced nothing. Check the stylesheet matches the document (namespaces, template match paths).');
  const root = out.documentElement;
  // text output comes back wrapped in a <transformiix:result> or <html><body><pre> element
  if (root && /result$/i.test(root.localName)) return root.textContent ?? '';
  return new XMLSerializer().serializeToString(out);
}

export default function XmlWorkbenchView() {
  const [mode, setMode] = useState<WorkbenchMode>('xsd');
  const [xml, setXml] = useState(SAMPLE_XML);
  const [xsd, setXsd] = useState(SAMPLE_XSD);
  const [xslt, setXslt] = useState(SAMPLE_XSLT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [xsdResult, setXsdResult] = useState<XsdValidateResponse | null>(null);
  const [xsltOutput, setXsltOutput] = useState('');
  const [engines, setEngines] = useState<Record<WorkbenchMode, string>>({ xsd: '', xslt: '' });
  const engine = engines[mode];
  const setEngine = (name: string) => setEngines((e) => ({ ...e, [mode]: name }));
  const [copied, setCopied] = useState(false);
  // files opened into the two boxes: kept so Save writes them back in the same encoding and line endings
  type Opened = TextFileInfo & { name: string };
  const [files, setFiles] = useState<{ xml: Opened | null; side: Opened | null }>({ xml: null, side: null });
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(''), 2500);
    return () => window.clearTimeout(t);
  }, [notice]);

  const openFile = async (which: 'xml' | 'side', file: File) => {
    try {
      const d = await readTextFile(file);
      if (which === 'xml') setXml(d.text);
      else if (mode === 'xsd') setXsd(d.text);
      else setXslt(d.text);
      setFiles((f) => ({ ...f, [which]: { ...d, name: file.name } }));
      setXsdResult(null);
      setError(null);
      setNotice(`Opened ${file.name} (${describeFormat(d)}).`);
    } catch {
      setError(`Could not read "${file.name}".`);
    }
  };
  const saveFile = (which: 'xml' | 'side') => {
    const text = which === 'xml' ? xml : mode === 'xsd' ? xsd : xslt;
    const info = files[which];
    if (info) {
      const lost = unstorable(text, info.encoding);
      if (lost.length && !window.confirm(`${info.name} is ${describeFormat(info)}, which cannot store ${lost.slice(0, 8).join(' ')}. Those characters will be saved as "?". Save anyway?`)) return;
    }
    const name = info?.name ?? (which === 'xml' ? 'document.xml' : mode === 'xsd' ? 'schema.xsd' : 'stylesheet.xslt');
    const blob = new Blob([info ? encodeText(text, info) : text], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const fileActions = (which: 'xml' | 'side') => {
    const info = files[which];
    return (
      <div className="pane-actions">
        {info && <span className="pane-info file-format" title={`Save keeps ${describeFormat(info)}`}>{info.name} · {describeFormat(info)}</span>}
        <label className="btn btn-ghost btn-sm" title="Open a file (or drop it on the box)">
          <FolderOpen size={14} />
          <span>Open file</span>
          <input
            type="file"
            hidden
            accept=".xml,.xsd,.xsl,.xslt,.txt,.config,.svg,application/xml,text/xml"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void openFile(which, f);
              e.target.value = '';
            }}
          />
        </label>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => saveFile(which)} title={info ? `Save in the same encoding (${describeFormat(info)})` : 'Save as a UTF-8 file'}>
          <Save size={14} />
          <span>Save</span>
        </button>
      </div>
    );
  };
  const dropInto = (which: 'xml' | 'side') => ({
    onDragOver: (e: React.DragEvent) => {
      if (e.dataTransfer.types.includes('Files')) e.preventDefault();
    },
    onDrop: (e: React.DragEvent) => {
      const f = e.dataTransfer.files[0];
      if (!f) return;
      e.preventDefault();
      void openFile(which, f);
    },
  });

  const handleRun = async () => {
    setError(null);
    setLoading(true);
    if (mode === 'xsd') setXsdResult(null);
    try {
      if (mode === 'xsd') {
        // libxml2 compiled to WebAssembly: the same engine the desktop helper uses, so no helper is needed
        let res: XsdValidateResponse;
        try {
          res = await validateXsd(xml, xsd);
          setEngine('libxml2 in your browser');
        } catch {
          res = await callBackend<XsdValidateResponse>('/api/xml/validate-xsd', { xml: asDecoded(xml), xsd: asDecoded(xsd) });
          setEngine('the desktop helper');
        }
        setXsdResult(res);
      } else {
        // 1) libxslt compiled to WebAssembly (full XSLT 1.0, works in every browser)  2) the browser's own XSLT
        // 3) the desktop helper  4) a small JavaScript XSLT engine as the last resort
        try {
          setXsltOutput(await transformXslt(xml, xslt));
          setEngine('libxslt in your browser');
        } catch (wasmErr) {
          if (!(wasmErr instanceof XsltEngineUnavailable)) throw wasmErr;
          const local = transformInBrowser(xml, xslt);
          if (local !== null) {
            setXsltOutput(local);
            setEngine('your browser');
          } else {
            try {
              const res = await callBackend<XsltTransformResponse>('/api/xml/transform-xslt', { xml: asDecoded(xml), xslt: asDecoded(xslt) });
              setXsltOutput(res.output);
              setEngine('the desktop helper');
            } catch (e) {
              if (!(e instanceof BackendUnavailableError)) throw e;
              setXsltOutput(await transformWithLibrary(xml, xslt));
              setEngine('the built-in JavaScript engine');
            }
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Backend request failed.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = () => {
    setFiles({ xml: null, side: null });
    setNotice(mode === 'xsd' ? 'Loaded the sample document and schema.' : 'Loaded the sample document and stylesheet.');
    setXml(SAMPLE_XML);
    if (mode === 'xsd') {
      setXsd(SAMPLE_XSD);
      setXsdResult(null);
    } else {
      setXslt(SAMPLE_XSLT);
      setXsltOutput('');
    }
    setError(null);
  };

  const handleCopyOutput = async () => {
    if (!xsltOutput) return;
    try {
      await navigator.clipboard.writeText(xsltOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError('Could not copy output to clipboard.');
    }
  };

  const handleDownloadOutput = () => {
    if (!xsltOutput) return;
    const blob = new Blob([xsltOutput], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transformed.xml';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="tool-view">
      <section className="options-bar" aria-label="XML Workbench controls">
        <div className="options-grid">
          <button
            type="button"
            className={`btn btn-sm ${mode === 'xsd' ? 'btn-primary' : ''}`}
            onClick={() => {
              setMode('xsd');
              setError(null);
            }}
          >
            XSD Validation
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'xslt' ? 'btn-primary' : ''}`}
            onClick={() => {
              setMode('xslt');
              setError(null);
            }}
          >
            XSLT Transform
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLoadSample}>
            Load Sample
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => void handleRun()}
          disabled={loading}
        >
          <Play size={14} />
          <span>{loading ? 'Running...' : mode === 'xsd' ? 'Validate XML' : 'Transform XML'}</span>
        </button>
      </section>

      {error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      {notice && <div className="zpl-notice" role="status">{notice}</div>}

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">XML Document</span>
            {fileActions('xml')}
          </div>
          <textarea
            className="code-textarea"
            {...dropInto('xml')}
            value={xml}
            onChange={(e) => setXml(e.target.value)}
            placeholder="Paste XML document..."
            spellCheck={false}
            aria-label="XML Document"
          />
        </section>

        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">
              {mode === 'xsd' ? 'XSD Schema' : 'XSLT Stylesheet'}
            </span>
            {fileActions('side')}
          </div>
          <textarea
            className="code-textarea"
            {...dropInto('side')}
            value={mode === 'xsd' ? xsd : xslt}
            onChange={(e) => (mode === 'xsd' ? setXsd(e.target.value) : setXslt(e.target.value))}
            placeholder={mode === 'xsd' ? 'Paste XSD schema...' : 'Paste XSLT stylesheet...'}
            spellCheck={false}
            aria-label={mode === 'xsd' ? 'XSD Schema' : 'XSLT Stylesheet'}
          />
        </section>
      </div>

      <section className="pane" style={mode === 'xsd' ? { flex: 'none' } : { minHeight: 180 }}>
        <div className="pane-header">
          <div className="pane-title-group">
            <span className="pane-title">{mode === 'xsd' ? 'Validation Result' : 'Transformed Output'}</span>
            {engine && (mode === 'xslt' ? xsltOutput : xsdResult) && (
              <span className="pane-subtitle xw-engine">{mode === 'xslt' ? 'made by' : 'checked by'} {engine}</span>
            )}
          </div>
          {mode === 'xslt' && (
            <div className="pane-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void handleCopyOutput()}
                disabled={!xsltOutput}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleDownloadOutput}
                disabled={!xsltOutput}
              >
                <Download size={14} />
                <span>Download</span>
              </button>
            </div>
          )}
        </div>

        {mode === 'xsd' ? (
          <div className="custom-scroll-pane" style={{ minHeight: 0 }}>
            {!xsdResult ? (
              error ? (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, color: 'var(--danger-text)' }}>
                  <XCircle size={18} style={{ flex: 'none', marginTop: 2 }} />
                  <span>{error}</span>
                </div>
              ) : (
                <span className="muted-hint">Click "Validate XML" to check the document against the XSD schema. It runs in your browser.</span>
              )
            ) : xsdResult.valid ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#22c55e' }}>
                <CheckCircle2 size={18} />
                <strong>Valid XML — matches XSD schema.</strong>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444', marginBottom: 10 }}>
                  <XCircle size={18} />
                  <strong>
                    {xsdResult.stage ? STAGE_TEXT[xsdResult.stage] : 'Invalid XML'} ({xsdResult.errors.length} problem{xsdResult.errors.length === 1 ? '' : 's'})
                  </strong>
                </div>
                <ul className="match-list">
                  {xsdResult.errors.map((e, idx) => (
                    <li key={idx}>
                      {e.line != null && <strong>Line {e.line}{e.column != null ? `:${e.column}` : ''}: </strong>}
                      {e.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <textarea
            className="code-textarea"
            value={xsltOutput}
            readOnly
            placeholder='Click "Transform XML" to run XSLT transformation...'
            spellCheck={false}
            aria-label="Transformed Output"
          />
        )}
      </section>
    </div>
  );
}
