import { useMemo, useState } from 'react';
import { JsonTable } from '../JsonTable';
import { Check, Copy, Import, Send } from 'lucide-react';
import { BackendUnavailableError, callBackend, isWebBuild } from '../../utils/backend';
import { parseCurl } from '../../tools/network/curl-parser';

interface ApiProxyResponse {
  status: number;
  reason: string;
  headers: Record<string, string>;
  body: string;
  elapsed_ms: number;
  final_url: string;
}

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const;

type SendMode = 'auto' | 'browser' | 'helper';

/** Send straight from this page. Only works when the server allows other websites to call it (CORS). */
async function sendFromBrowser(method: string, url: string, headers: Record<string, string>, body: string | null): Promise<ApiProxyResponse> {
  const started = performance.now();
  let res: Response;
  try {
    res = await fetch(url, { method, headers, body, redirect: 'follow' });
  } catch {
    throw new Error(
      `The browser could not reach ${url}. Either the server is down, or it does not allow requests from other websites (CORS), which browsers enforce and command-line tools do not. Public test APIs such as httpbin.org or jsonplaceholder.typicode.com allow it; for others use the desktop app, which sends requests without this limit.`,
    );
  }
  const text = method === 'HEAD' ? '' : await res.text();
  const headersOut: Record<string, string> = {};
  res.headers.forEach((v, k) => {
    headersOut[k] = v;
  });
  return {
    status: res.status,
    reason: res.statusText,
    headers: headersOut,
    body: text,
    elapsed_ms: Math.round(performance.now() - started),
    final_url: res.url || url,
  };
}

function formatBodyPreview(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return raw;
  }
}

export default function ApiTesterView() {
  const [method, setMethod] = useState<string>('GET');
  const [url, setUrl] = useState<string>('https://httpbin.org/get');
  const [headersJson, setHeadersJson] = useState<string>('{\n  "Accept": "application/json"\n}');
  const [body, setBody] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [response, setResponse] = useState<ApiProxyResponse | null>(null);
  const [responseTab, setResponseTab] = useState<'body' | 'table' | 'headers'>('body');
  const [showCurlImport, setShowCurlImport] = useState<boolean>(false);
  const [curlInput, setCurlInput] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [mode, setMode] = useState<SendMode>('auto');
  const [via, setVia] = useState<'browser' | 'helper' | null>(null);
  /** Parsed JSON body, when the response is JSON (enables the Table view). */
  const responseJson = useMemo(() => {
    if (!response?.body) return undefined;
    try {
      const v = JSON.parse(response.body);
      return typeof v === 'object' && v !== null ? (v as unknown) : undefined;
    } catch {
      return undefined;
    }
  }, [response]);

  const handleSend = async () => {
    setError(undefined);
    let parsedHeaders: Record<string, string> = {};
    const trimmedHeaders = headersJson.trim();
    if (trimmedHeaders) {
      try {
        const obj = JSON.parse(trimmedHeaders);
        if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
          setError('Headers must be a JSON object of key/value pairs.');
          return;
        }
        for (const [k, v] of Object.entries(obj)) {
          parsedHeaders[k] = String(v);
        }
      } catch (err) {
        setError(
          `Invalid Headers JSON: ${err instanceof Error ? err.message : 'Syntax error'}`,
        );
        return;
      }
    }

    setLoading(true);
    try {
      const sendBody = method === 'GET' || method === 'HEAD' || !body ? null : body;
      let res: ApiProxyResponse | null = null;
      if (mode !== 'browser' && !isWebBuild()) {
        try {
          res = await callBackend<ApiProxyResponse>('/api/network/request', { method, url: url.trim(), headers: parsedHeaders, body: sendBody });
          setVia('helper');
        } catch (err) {
          if (!(err instanceof BackendUnavailableError) || mode === 'helper') throw err;
        }
      }
      if (!res) {
        res = await sendFromBrowser(method, url.trim(), parsedHeaders, sendBody);
        setVia('browser');
      }
      setResponse(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleImportCurl = () => {
    setError(undefined);
    try {
      const parsed = parseCurl(curlInput);
      setMethod(HTTP_METHODS.includes(parsed.method as (typeof HTTP_METHODS)[number]) ? parsed.method : 'GET');
      setUrl(parsed.url);
      setHeadersJson(JSON.stringify(parsed.headers, null, 2));
      setBody(parsed.body ?? '');
      setShowCurlImport(false);
      setCurlInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not parse cURL command.');
    }
  };

  const handleCopyBody = async () => {
    if (!response?.body) return;
    try {
      await navigator.clipboard.writeText(formatBodyPreview(response.body));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError('Could not copy response body to clipboard.');
    }
  };

  const statusColor =
    response === null
      ? undefined
      : response.status >= 500
        ? '#f87171'
        : response.status >= 400
          ? '#fbbf24'
          : response.status >= 300
            ? '#60a5fa'
            : '#4ade80';

  return (
    <div className="tool-view">
      <div className="options-bar" style={{ gap: '8px' }}>
        <div style={{ display: 'flex', flex: 1, gap: '8px', alignItems: 'center', minWidth: 'min(280px, 100%)' }}>
          <select
            className="option-input"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            aria-label="HTTP Method"
          >
            {HTTP_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="text"
            className="option-input"
            style={{ flex: 1, minWidth: '180px' }}
            value={url}
            aria-label="Request URL"
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://api.example.com/endpoint"
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSend();
            }}
          />
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
          {!isWebBuild() && (
            <select className="option-input" value={mode} onChange={(e) => setMode(e.target.value as SendMode)} aria-label="Send from" title="Where the request is sent from">
              <option value="auto">Send from: automatic</option>
              <option value="browser">Send from: this browser</option>
              <option value="helper">Send from: desktop helper</option>
            </select>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowCurlImport((prev) => !prev)}
          >
            <Import size={14} />
            Import cURL
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleSend()}
            disabled={loading || !url.trim()}
          >
            <Send size={14} />
            {loading ? 'Sending...' : 'Send'}
          </button>
        </div>
      </div>

      {showCurlImport && (
        <div className="pane" style={{ flexShrink: 0 }}>
          <div className="pane-header">
            <span className="pane-title">Paste cURL Command</span>
            <div className="pane-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={handleImportCurl}>
                Apply
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowCurlImport(false)}
              >
                Cancel
              </button>
            </div>
          </div>
          <textarea
            className="code-textarea"
            style={{ minHeight: '90px' }}
            value={curlInput}
            onChange={(e) => setCurlInput(e.target.value)}
            placeholder="curl -X POST https://api.example.com/items -H 'Content-Type: application/json' -d '{...}'"
          />
        </div>
      )}

      {error && <div className="inline-error">{error}</div>}

      <div className="panes">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minHeight: 0 }}>
          <div className="pane" style={{ flex: 1 }}>
            <div className="pane-header">
              <span className="pane-title">Request Headers (JSON)</span>
            </div>
            <textarea
              className="code-textarea"
              style={{ minHeight: '120px' }}
              value={headersJson}
              aria-label="Headers (JSON)"
              onChange={(e) => setHeadersJson(e.target.value)}
              spellCheck={false}
              placeholder='{"Authorization": "Bearer ..."}'
            />
          </div>

          <div className="pane" style={{ flex: 1 }}>
            <div className="pane-header">
              <span className="pane-title">Request Body</span>
              {(method === 'GET' || method === 'HEAD') && (
                <span className="pane-info">Ignored for {method}</span>
              )}
            </div>
            <textarea
              className="code-textarea"
              style={{ minHeight: '120px' }}
              value={body}
              aria-label="Request body"
              onChange={(e) => setBody(e.target.value)}
              disabled={method === 'GET' || method === 'HEAD'}
              spellCheck={false}
              placeholder='{"key": "value"}'
            />
          </div>
        </div>

        <div className="pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">Response</span>
              {response && (
                <>
                  <span style={{ fontWeight: 600, fontSize: '12px', color: statusColor }}>
                    {response.status} {response.reason}
                  </span>
                  <span className="pane-info">
                    {response.elapsed_ms} ms · {via === 'browser' ? 'sent from this browser' : 'sent by the desktop helper'}
                  </span>
                </>
              )}
            </div>
            <div className="pane-actions">
              <button
                type="button"
                className={`btn btn-sm ${responseTab === 'body' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setResponseTab('body')}
              >
                Body
              </button>
              {responseJson !== undefined && (
                <button
                  type="button"
                  className={`btn btn-sm ${responseTab === 'table' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setResponseTab('table')}
                  title="See the JSON response as a table"
                >
                  Table
                </button>
              )}
              <button
                type="button"
                className={`btn btn-sm ${responseTab === 'headers' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setResponseTab('headers')}
              >
                Headers{response ? ` (${Object.keys(response.headers).length})` : ''}
              </button>
              {response && responseTab === 'body' && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => void handleCopyBody()}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>
          </div>

          {!response ? (
            <div className="custom-scroll-pane">
              <p className="muted-hint">
                {isWebBuild()
                  ? 'Press Send to see the status, timing, headers and body. The request is sent from your browser, so it works for APIs that allow calls from other websites (CORS). The desktop app can reach any server.'
                  : 'Press Send to see the status, timing, headers and body. In the desktop app the request goes through its helper, so any server works. In a browser it is sent from the page, which works for APIs that allow calls from other websites (CORS); “automatic” picks the helper when it is running.'}
              </p>
            </div>
          ) : responseTab === 'table' && responseJson !== undefined ? (
            <JsonTable key={response.elapsed_ms + response.body.length} data={responseJson} />
          ) : responseTab === 'body' || responseTab === 'table' ? (
            <textarea
              className="code-textarea"
              readOnly
              value={formatBodyPreview(response.body)}
              spellCheck={false}
            />
          ) : (
            <div className="custom-scroll-pane">
              {via === 'browser' && (
                <p className="muted-hint" style={{ marginTop: 0 }}>
                  Browsers only show the headers a server chooses to share, so this list may be shorter than in the desktop app.
                </p>
              )}
              {response.final_url !== url.trim() && (
                <p className="muted-hint" style={{ marginTop: 0 }}>
                  Final URL: <code>{response.final_url}</code>
                </p>
              )}
              <div className="hash-table">
                {Object.entries(response.headers).map(([k, v]) => (
                  <div key={k}>
                    <strong>{k}:</strong> <code>{v}</code>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
