import { useState } from 'react';
import { Copy, Check, Upload } from 'lucide-react';

export default function ImageBase64View() {
  const [dataUrl, setDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCopy = async () => {
    if (!dataUrl) return;
    try {
      await navigator.clipboard.writeText(dataUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const previewSrc = dataUrl.trim().startsWith('data:image/')
    ? dataUrl.trim()
    : dataUrl.trim()
      ? `data:image/png;base64,${dataUrl.trim()}`
      : '';

  return (
    <div className="tool-view">
      <div className="options-bar">
        <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
          <Upload size={15} />
          <span>Load image</span>
          <input type="file" accept="image/*" className="sr-only" onChange={handleFile} />
        </label>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleCopy}
          disabled={!dataUrl}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Copied' : 'Copy Data URL'}</span>
        </button>
      </div>

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Base64 / Data URL</span>
          </div>
          <textarea
            aria-label="Base64 or data URL"
            className="code-textarea"
            value={dataUrl}
            onChange={(e) => setDataUrl(e.target.value)}
            placeholder="Load an image or paste a Base64 / data:image/... string..."
            spellCheck={false}
          />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Image Preview</span>
          </div>
          <div className="qr-preview-box">
            {previewSrc ? (
              <img src={previewSrc} alt="Base64 preview" className="qr-image" />
            ) : (
              <span className="muted-hint">Image preview will appear here.</span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
