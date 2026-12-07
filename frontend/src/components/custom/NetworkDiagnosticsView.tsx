import { useState } from 'react';
import { Globe, Lock, Monitor, Network, ShieldCheck } from 'lucide-react';
import { BackendUnavailableError, callBackend, DESKTOP_ONLY_REASON, isWebBuild } from '../../utils/backend';
import { dohLookup } from '../../utils/doh';

type DiagnosticTab = 'dns' | 'port' | 'tls' | 'headers';

interface DnsResponse {
  host: string;
  record_type: string;
  records: string[];
  error?: string;
  /** Set when the lookup went over DNS-over-HTTPS from the browser (e.g. "Cloudflare"). */
  provider?: string;
}

/** Shown in place of a tab's form on the website. */
function DesktopOnly({ what }: { what: string }) {
  return (
    <div className="pane">
      <div className="custom-scroll-pane">
        <p className="muted-hint">
          <Monitor size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          <strong>{what} needs the desktop app.</strong> {DESKTOP_ONLY_REASON}
        </p>
      </div>
    </div>
  );
}

interface PortResponse {
  host: string;
  port: number;
  open: boolean;
  latency_ms: number;
  reason?: string;
}

interface TlsResponse {
  host: string;
  port: number;
  protocol: string | null;
  cipher: [string, string, number] | null;
  subject: unknown[];
  issuer: unknown[];
  notBefore: string | null;
  notAfter: string | null;
  serialNumber: string | null;
  subjectAltName: Array<[string, string]>;
}

interface SecurityHeadersResponse {
  url: string;
  status: number;
  headers: Record<string, string>;
  security_headers: Record<string, string | null>;
}

export default function NetworkDiagnosticsView() {
  const web = isWebBuild();
  const [activeTab, setActiveTab] = useState<DiagnosticTab>('dns');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  // DNS state
  const [dnsHost, setDnsHost] = useState('example.com');
  const [dnsType, setDnsType] = useState('A');
  const [dnsResult, setDnsResult] = useState<DnsResponse | null>(null);

  // Port check state
  const [portHost, setPortHost] = useState('example.com');
  const [portNumber, setPortNumber] = useState(443);
  const [portResult, setPortResult] = useState<PortResponse | null>(null);

  // TLS state
  const [tlsHost, setTlsHost] = useState('example.com');
  const [tlsPort, setTlsPort] = useState(443);
  const [tlsResult, setTlsResult] = useState<TlsResponse | null>(null);

  // Security headers state
  const [headersUrl, setHeadersUrl] = useState('https://example.com');
  const [headersResult, setHeadersResult] = useState<SecurityHeadersResponse | null>(null);

  const runDns = async () => {
    setError(undefined);
    setLoading(true);
    try {
      let res: DnsResponse | null = null;
      if (!web) {
        try {
          res = await callBackend<DnsResponse>('/api/network/dns', { host: dnsHost.trim(), record_type: dnsType });
        } catch (err) {
          if (!(err instanceof BackendUnavailableError)) throw err;
        }
      }
      setDnsResult(res ?? (await dohLookup(dnsHost, dnsType)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'DNS lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const runPort = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const res = await callBackend<PortResponse>('/api/network/port', {
        host: portHost.trim(),
        port: Number(portNumber),
        timeout_sec: 3.0,
      });
      setPortResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TCP port check failed.');
    } finally {
      setLoading(false);
    }
  };

  const runTls = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const res = await callBackend<TlsResponse>('/api/network/tls', {
        host: tlsHost.trim(),
        port: Number(tlsPort),
      });
      setTlsResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TLS inspection failed.');
    } finally {
      setLoading(false);
    }
  };

  const runHeaders = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const res = await callBackend<SecurityHeadersResponse>('/api/network/headers', {
        url: headersUrl.trim(),
      });
      setHeadersResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Security header check failed.');
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (tab: DiagnosticTab) => {
    setActiveTab(tab);
    setError(undefined);
  };

  return (
    <div className="tool-view">
      <div className="options-bar">
        <div className="options-grid">
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'dns' ? 'btn-primary' : ''}`}
            onClick={() => switchTab('dns')}
          >
            <Globe size={14} />
            DNS Lookup
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'port' ? 'btn-primary' : ''}`}
            onClick={() => switchTab('port')}
          >
            <Network size={14} />
            TCP Port Check
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'tls' ? 'btn-primary' : ''}`}
            onClick={() => switchTab('tls')}
          >
            <Lock size={14} />
            TLS Certificate
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'headers' ? 'btn-primary' : ''}`}
            onClick={() => switchTab('headers')}
          >
            <ShieldCheck size={14} />
            Security Headers
          </button>
        </div>
      </div>

      {error && <div className="inline-error">{error}</div>}

      {activeTab === 'dns' && (
        <>
          <div className="options-bar">
            <div className="options-grid" style={{ flex: 1 }}>
              <label className="option-item" style={{ flex: 1 }}>
                <span className="option-label">Host</span>
                <input
                  type="text"
                  className="option-input"
                  style={{ flex: 1, minWidth: '200px' }}
                  value={dnsHost}
                  onChange={(e) => setDnsHost(e.target.value)}
                  placeholder="example.com"
                />
              </label>
              <label className="option-item">
                <span className="option-label">Record</span>
                <select
                  className="option-input"
                  value={dnsType}
                  onChange={(e) => setDnsType(e.target.value)}
                >
                  {['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void runDns()}
              disabled={loading || !dnsHost.trim()}
            >
              {loading ? 'Looking up...' : 'Lookup'}
            </button>
          </div>

          <div className="pane">
            <div className="pane-header">
              <span className="pane-title">DNS Records</span>
              {dnsResult && (
                <span className="pane-info">
                  {dnsResult.host} ({dnsResult.record_type}){dnsResult.provider ? ` · via ${dnsResult.provider} DNS-over-HTTPS` : ''}
                </span>
              )}
            </div>
            <div className="custom-scroll-pane">
              {!dnsResult ? (
                <p className="muted-hint">
                  Enter a hostname and click Lookup.{' '}
                  {web ? 'The lookup goes from your browser to Cloudflare’s public DNS over HTTPS (Google’s if that fails).' : ''}
                </p>
              ) : dnsResult.error ? (
                <div className="inline-error">{dnsResult.error}</div>
              ) : dnsResult.records.length === 0 ? (
                <p className="muted-hint">No records found.</p>
              ) : (
                <ul className="match-list">
                  {dnsResult.records.map((rec, idx) => (
                    <li key={`${rec}-${idx}`}>
                      <code>{rec}</code>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'port' && web && <DesktopOnly what="A TCP port check" />}

      {activeTab === 'port' && !web && (
        <>
          <div className="options-bar">
            <div className="options-grid" style={{ flex: 1 }}>
              <label className="option-item" style={{ flex: 1 }}>
                <span className="option-label">Host</span>
                <input
                  type="text"
                  className="option-input"
                  style={{ flex: 1, minWidth: '200px' }}
                  value={portHost}
                  onChange={(e) => setPortHost(e.target.value)}
                  placeholder="example.com"
                />
              </label>
              <label className="option-item">
                <span className="option-label">Port</span>
                <input
                  type="number"
                  className="option-input option-number"
                  min={1}
                  max={65535}
                  value={portNumber}
                  onChange={(e) => setPortNumber(Number(e.target.value))}
                />
              </label>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void runPort()}
              disabled={loading || !portHost.trim()}
            >
              {loading ? 'Checking...' : 'Check Port'}
            </button>
          </div>

          <div className="pane">
            <div className="pane-header">
              <span className="pane-title">TCP Port Result</span>
            </div>
            <div className="custom-scroll-pane">
              {!portResult ? (
                <p className="muted-hint">Enter a host and port to test TCP connectivity.</p>
              ) : (
                <div className="hash-table">
                  <div>
                    <strong>Target:</strong> <code>{portResult.host}:{portResult.port}</code>
                  </div>
                  <div>
                    <strong>Status:</strong>{' '}
                    <span style={{ color: portResult.open ? '#4ade80' : '#f87171', fontWeight: 600 }}>
                      {portResult.open ? 'OPEN' : 'CLOSED / UNREACHABLE'}
                    </span>
                  </div>
                  <div>
                    <strong>Latency:</strong> <code>{portResult.latency_ms} ms</code>
                  </div>
                  {portResult.reason && (
                    <div>
                      <strong>Reason:</strong> <code>{portResult.reason}</code>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'tls' && web && <DesktopOnly what="Reading a TLS certificate" />}

      {activeTab === 'tls' && !web && (
        <>
          <div className="options-bar">
            <div className="options-grid" style={{ flex: 1 }}>
              <label className="option-item" style={{ flex: 1 }}>
                <span className="option-label">Host or URL</span>
                <input
                  type="text"
                  className="option-input"
                  style={{ flex: 1, minWidth: '200px' }}
                  value={tlsHost}
                  onChange={(e) => setTlsHost(e.target.value)}
                  placeholder="example.com"
                />
              </label>
              <label className="option-item">
                <span className="option-label">Port</span>
                <input
                  type="number"
                  className="option-input option-number"
                  min={1}
                  max={65535}
                  value={tlsPort}
                  onChange={(e) => setTlsPort(Number(e.target.value))}
                />
              </label>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void runTls()}
              disabled={loading || !tlsHost.trim()}
            >
              {loading ? 'Inspecting...' : 'Inspect TLS'}
            </button>
          </div>

          <div className="pane">
            <div className="pane-header">
              <span className="pane-title">TLS Certificate Details</span>
            </div>
            <div className="custom-scroll-pane">
              {!tlsResult ? (
                <p className="muted-hint">Inspect a server’s TLS/SSL certificate (sent by the desktop helper).</p>
              ) : (
                <div className="hash-table">
                  <div>
                    <strong>Host:</strong> <code>{tlsResult.host}:{tlsResult.port}</code>
                  </div>
                  <div>
                    <strong>Protocol:</strong> <code>{tlsResult.protocol ?? 'Unknown'}</code>
                  </div>
                  <div>
                    <strong>Cipher:</strong>{' '}
                    <code>{tlsResult.cipher ? tlsResult.cipher.join(' / ') : 'Unknown'}</code>
                  </div>
                  <div>
                    <strong>Valid From:</strong> <code>{tlsResult.notBefore ?? 'Unknown'}</code>
                  </div>
                  <div>
                    <strong>Valid Until:</strong> <code>{tlsResult.notAfter ?? 'Unknown'}</code>
                  </div>
                  <div>
                    <strong>Serial Number:</strong> <code>{tlsResult.serialNumber ?? 'Unknown'}</code>
                  </div>
                  <div>
                    <strong>Subject:</strong> <code>{JSON.stringify(tlsResult.subject)}</code>
                  </div>
                  <div>
                    <strong>Issuer:</strong> <code>{JSON.stringify(tlsResult.issuer)}</code>
                  </div>
                  <div>
                    <strong>Subject Alt Names:</strong>{' '}
                    <code>{tlsResult.subjectAltName.map(([, v]) => v).join(', ') || 'None'}</code>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'headers' && web && <DesktopOnly what="Checking another site’s headers" />}

      {activeTab === 'headers' && !web && (
        <>
          <div className="options-bar">
            <label className="option-item" style={{ flex: 1 }}>
              <span className="option-label">URL</span>
              <input
                type="text"
                className="option-input"
                style={{ flex: 1, minWidth: '220px' }}
                value={headersUrl}
                onChange={(e) => setHeadersUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </label>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void runHeaders()}
              disabled={loading || !headersUrl.trim()}
            >
              {loading ? 'Checking...' : 'Check Headers'}
            </button>
          </div>

          <div className="panes">
            <div className="pane">
              <div className="pane-header">
                <span className="pane-title">Security Headers Audit</span>
                {headersResult && <span className="pane-info">HTTP {headersResult.status}</span>}
              </div>
              <div className="custom-scroll-pane">
                {!headersResult ? (
                  <p className="muted-hint">Enter an http/https URL and click Check Headers.</p>
                ) : (
                  <div className="hash-table">
                    {Object.entries(headersResult.security_headers).map(([name, val]) => (
                      <div key={name}>
                        <strong>{name}:</strong>{' '}
                        {val ? (
                          <code style={{ color: '#4ade80' }}>{val}</code>
                        ) : (
                          <span style={{ color: '#f87171' }}>Missing</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pane">
              <div className="pane-header">
                <span className="pane-title">All Response Headers</span>
              </div>
              <div className="custom-scroll-pane">
                {!headersResult ? (
                  <p className="muted-hint">Full response headers will appear here.</p>
                ) : (
                  <div className="hash-table">
                    {Object.entries(headersResult.headers).map(([k, v]) => (
                      <div key={k}>
                        <strong>{k}:</strong> <code>{v}</code>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
