import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

export default function QrGeneratorView() {
  const [text, setText] = useState('https://example.com');
  const [size, setSize] = useState(256);
  const [errorCorrection, setErrorCorrection] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [dataUrl, setDataUrl] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!text) {
      setDataUrl('');
      setError(undefined);
      return;
    }
    QRCode.toDataURL(text, {
      width: size,
      margin: 2,
      errorCorrectionLevel: errorCorrection,
    })
      .then((url) => {
        setDataUrl(url);
        setError(undefined);
      })
      .catch((err) => {
        setDataUrl('');
        setError(err instanceof Error ? err.message : 'Could not generate QR code.');
      });
  }, [text, size, errorCorrection]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'qrcode.png';
    a.click();
  };

  return (
    <div className="tool-view">
      <div className="options-bar">
        <div className="options-grid">
          <label className="option-item">
            <span className="option-label">Size (px)</span>
            <input
              type="number"
              className="option-input option-number"
              min={128}
              max={1024}
              step={32}
              value={size}
              onChange={(e) => setSize(Number(e.target.value) || 256)}
            />
          </label>
          <label className="option-item">
            <span className="option-label">Error correction</span>
            <select
              className="option-input"
              value={errorCorrection}
              onChange={(e) => setErrorCorrection(e.target.value as 'L' | 'M' | 'Q' | 'H')}
            >
              <option value="L">Low (7%)</option>
              <option value="M">Medium (15%)</option>
              <option value="Q">Quartile (25%)</option>
              <option value="H">High (30%)</option>
            </select>
          </label>
        </div>
      </div>

      {error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Content</span>
          </div>
          <textarea
            className="code-textarea"
            value={text}
            aria-label="URL or text"
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter URL or text for QR code..."
          />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">QR Code</span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleDownload}
              disabled={!dataUrl}
            >
              <Download size={14} />
              <span>Download PNG</span>
            </button>
          </div>
          <div className="qr-preview-box">
            {dataUrl ? (
              <img src={dataUrl} alt="Generated QR code" className="qr-image" />
            ) : (
              <span className="muted-hint">Enter text to generate a QR code.</span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
