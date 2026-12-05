import { useState } from 'react';
import { Check, CheckCircle2, Copy, Download, Play, XCircle } from 'lucide-react';
import { callBackend } from '../../utils/backend';

type WorkbenchMode = 'xsd' | 'xslt';

interface XsdError {
  line?: number | null;
  column?: number;
  message: string;
}

interface XsdValidateResponse {
  valid: boolean;
  errors: XsdError[];
}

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

export default function XmlWorkbenchView() {
  const [mode, setMode] = useState<WorkbenchMode>('xsd');
  const [xml, setXml] = useState(SAMPLE_XML);
  const [xsd, setXsd] = useState(SAMPLE_XSD);
  const [xslt, setXslt] = useState(SAMPLE_XSLT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [xsdResult, setXsdResult] = useState<XsdValidateResponse | null>(null);
  const [xsltOutput, setXsltOutput] = useState('');
  const [copied, setCopied] = useState(false);

  const handleRun = async () => {
    setError(null);
    setLoading(true);
    try {
      if (mode === 'xsd') {
        const res = await callBackend<XsdValidateResponse>('/api/xml/validate-xsd', {
          xml,
          xsd,
        });
        setXsdResult(res);
      } else {
        const res = await callBackend<XsltTransformResponse>('/api/xml/transform-xslt', {
          xml,
          xslt,
        });
        setXsltOutput(res.output);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Backend request failed.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = () => {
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

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">XML Document</span>
          </div>
          <textarea
            className="code-textarea"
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
          </div>
          <textarea
            className="code-textarea"
            value={mode === 'xsd' ? xsd : xslt}
            onChange={(e) => (mode === 'xsd' ? setXsd(e.target.value) : setXslt(e.target.value))}
            placeholder={mode === 'xsd' ? 'Paste XSD schema...' : 'Paste XSLT stylesheet...'}
            spellCheck={false}
            aria-label={mode === 'xsd' ? 'XSD Schema' : 'XSLT Stylesheet'}
          />
        </section>
      </div>

      <section className="pane" style={{ minHeight: 180 }}>
        <div className="pane-header">
          <span className="pane-title">
            {mode === 'xsd' ? 'Validation Result' : 'Transformed Output'}
          </span>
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
          <div className="custom-scroll-pane">
            {!xsdResult ? (
              <span className="muted-hint">
                Click "Validate XML" to validate against the XSD schema using the local Python backend.
              </span>
            ) : xsdResult.valid ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#22c55e' }}>
                <CheckCircle2 size={18} />
                <strong>Valid XML — matches XSD schema.</strong>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444', marginBottom: 10 }}>
                  <XCircle size={18} />
                  <strong>Invalid XML ({xsdResult.errors.length} error{xsdResult.errors.length === 1 ? '' : 's'})</strong>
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
