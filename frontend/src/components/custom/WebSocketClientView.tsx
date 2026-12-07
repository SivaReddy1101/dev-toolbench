import { useEffect, useRef, useState } from 'react';
import { Plug, Send, Trash2, Unplug } from 'lucide-react';

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface LogEntry {
  id: number;
  direction: 'SENT' | 'RECV' | 'SYS';
  timestamp: string;
  message: string;
}

function nowTimeString(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0');
}

export default function WebSocketClientView() {
  const [url, setUrl] = useState('ws://localhost:8080');
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [outgoing, setOutgoing] = useState('{"type": "ping"}');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [error, setError] = useState<string | undefined>(undefined);
  const wsRef = useRef<WebSocket | null>(null);
  const nextIdRef = useRef(1);

  const appendLog = (direction: LogEntry['direction'], message: string) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setLogs((prev) => [...prev, { id, direction, timestamp: nowTimeString(), message }]);
  };

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const handleConnect = () => {
    setError(undefined);
    const target = url.trim();
    if (!target.startsWith('ws://') && !target.startsWith('wss://')) {
      setError('Enter a valid ws:// or wss:// WebSocket URL.');
      return;
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    try {
      setStatus('connecting');
      const ws = new WebSocket(target);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus('connected');
        appendLog('SYS', `Connected to ${target}`);
      };

      ws.onmessage = (event) => {
        const text = typeof event.data === 'string' ? event.data : '[Binary message]';
        appendLog('RECV', text);
      };

      ws.onerror = () => {
        setStatus('error');
        setError('WebSocket connection error.');
        appendLog('SYS', 'WebSocket error occurred.');
      };

      ws.onclose = (event) => {
        setStatus('disconnected');
        wsRef.current = null;
        appendLog('SYS', `Disconnected (code ${event.code}${event.reason ? `: ${event.reason}` : ''})`);
      };
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Failed to open WebSocket.');
    }
  };

  const handleDisconnect = () => {
    if (wsRef.current) {
      wsRef.current.close(1000, 'Client disconnected');
    }
  };

  const handleSend = () => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setError('Connect to a WebSocket server before sending messages.');
      return;
    }
    ws.send(outgoing);
    appendLog('SENT', outgoing);
  };

  const statusColor =
    status === 'connected'
      ? '#4ade80'
      : status === 'connecting'
        ? '#fbbf24'
        : status === 'error'
          ? '#f87171'
          : 'var(--text-muted)';

  return (
    <div className="tool-view">
      <div className="options-bar">
        <div style={{ display: 'flex', flex: 1, gap: '8px', alignItems: 'center', minWidth: '240px' }}>
          <input
            type="text"
            className="option-input"
            style={{ flex: 1 }}
            value={url}
            aria-label="Server URL"
            onChange={(e) => setUrl(e.target.value)}
            placeholder="ws://localhost:8080 or wss://..."
            disabled={status === 'connected' || status === 'connecting'}
          />
          <span style={{ fontSize: '12px', fontWeight: 600, color: statusColor, textTransform: 'uppercase' }}>
            {status}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {status === 'connected' || status === 'connecting' ? (
            <button type="button" className="btn" onClick={handleDisconnect}>
              <Unplug size={14} />
              Disconnect
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleConnect}
              disabled={!url.trim()}
            >
              <Plug size={14} />
              Connect
            </button>
          )}
        </div>
      </div>

      {error && <div className="inline-error">{error}</div>}

      <div className="panes">
        <div className="pane">
          <div className="pane-header">
            <span className="pane-title">Send Message</span>
            <div className="pane-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSend}
                disabled={status !== 'connected'}
              >
                <Send size={14} />
                Send
              </button>
            </div>
          </div>
          <textarea
            className="code-textarea"
            value={outgoing}
            aria-label="Message to send"
            onChange={(e) => setOutgoing(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && status === 'connected') {
                e.preventDefault();
                handleSend();
              }
            }}
            spellCheck={false}
            placeholder="Type message to send (Ctrl+Enter)..."
          />
        </div>

        <div className="pane">
          <div className="pane-header">
            <span className="pane-title">Message Log ({logs.length})</span>
            <div className="pane-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setLogs([])}
                disabled={logs.length === 0}
              >
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>
          <div className="custom-scroll-pane">
            {logs.length === 0 ? (
              <p className="muted-hint">Connection events and messages will appear here.</p>
            ) : (
              <div className="hash-table">
                {logs.map((entry) => {
                  const dirColor =
                    entry.direction === 'SENT'
                      ? '#60a5fa'
                      : entry.direction === 'RECV'
                        ? '#4ade80'
                        : 'var(--text-muted)';
                  return (
                    <div key={entry.id}>
                      <span className="muted-hint">[{entry.timestamp}]</span>{' '}
                      <strong style={{ color: dirColor }}>{entry.direction}</strong>{' '}
                      <code>{entry.message}</code>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
