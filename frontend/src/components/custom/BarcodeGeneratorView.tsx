import { useEffect, useMemo, useRef, useState } from 'react';
import bwipjs from 'bwip-js/browser';
import { Download, FileCode2, Link2, RotateCcw, Search } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { isModifiedClick, navigate, toolPath } from '../../utils/route';
import { BARCODE_GROUPS, BARCODE_TYPES, is2D, type BarcodeType } from '../../data/barcode-types';

type TextPos = 'below' | 'above' | 'none';
type Rotation = 'N' | 'R' | 'I' | 'L';

interface Settings {
  scale: number;
  heightMm: number;
  quietX: number;
  quietY: number;
  rotation: Rotation;
  fg: string;
  bg: string;
  transparent: boolean;
  textPos: TextPos;
  font: string;
  fontSize: number;
  eclevel: string;
  check: boolean;
}

const DEFAULTS: Settings = {
  scale: 3,
  heightMm: 15,
  quietX: 10,
  quietY: 10,
  rotation: 'N',
  fg: '#000000',
  bg: '#ffffff',
  transparent: false,
  textPos: 'below',
  font: 'OCR-B',
  fontSize: 10,
  eclevel: 'M',
  check: false,
};

const CHECK_DIGIT_TYPES = new Set(['code39', 'code39ext', 'code93', 'interleaved2of5', 'industrial2of5', 'matrix2of5', 'iata2of5', 'code11', 'msi', 'rationalizedCodabar']);
const EC_TYPES = new Set(['qrcode', 'microqrcode', 'gs1qrcode']);

function readHash(): { type?: string; data?: string } {
  const h = window.location.hash;
  const type = h.match(/[&#]type=([^&]+)/)?.[1];
  const data = h.match(/[&#]data=([^&]+)/)?.[1];
  return { type: type ? decodeURIComponent(type) : undefined, data: data ? decodeURIComponent(data) : undefined };
}

function buildOptions(type: BarcodeType, text: string, s: Settings): Record<string, unknown> {
  const linear = !is2D(type) && type.kind !== 'Stacked';
  const opts: Record<string, unknown> = {
    bcid: type.id,
    text,
    scale: s.scale,
    rotate: s.rotation,
    paddingwidth: s.quietX,
    paddingheight: s.quietY,
    barcolor: s.fg.replace('#', ''),
    textcolor: s.fg.replace('#', ''),
  };
  if (!s.transparent) opts.backgroundcolor = s.bg.replace('#', '');
  if (linear || type.kind === 'Postal') opts.height = s.heightMm;
  if (linear && s.textPos !== 'none') {
    opts.includetext = true;
    opts.textxalign = 'center';
    if (s.textPos === 'above') opts.textyalign = 'above';
    opts.textfont = s.font;
    opts.textsize = s.fontSize;
  }
  if (EC_TYPES.has(type.id)) opts.eclevel = s.eclevel;
  if (s.check && CHECK_DIGIT_TYPES.has(type.id)) {
    opts.includecheck = true;
    opts.includecheckintext = true;
  }
  if (type.id === 'gs1-128' || type.id.startsWith('gs1') || type.id === 'sscc18' || type.id === 'ean13composite') {
    // bwip-js reads (AI) brackets for GS1 data
    opts.parsefnc = false;
  }
  return opts;
}

function download(data: BlobPart, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function BarcodeGeneratorView() {
  const fromHash = useMemo(readHash, []);
  const initialType = BARCODE_TYPES.find((t) => t.id === fromHash.type) ?? BARCODE_TYPES[0];
  const [typeId, setTypeId] = useState(initialType.id);
  const [text, setText] = useState(fromHash.data ?? initialType.sample);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const type = BARCODE_TYPES.find((t) => t.id === typeId) ?? BARCODE_TYPES[0];
  const linear = !is2D(type) && type.kind !== 'Stacked';
  const set = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!text.trim()) {
      canvas.width = canvas.height = 0;
      setError(null);
      return;
    }
    try {
      bwipjs.toCanvas(canvas, buildOptions(type, text, settings) as never);
      setError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg.replace(/^bwipp\.\w+(#\d+)?:\s*/, '').replace(/^bwip-js:\s*/, ''));
    }
  }, [type, text, settings]);

  const pickType = (t: BarcodeType) => {
    setTypeId(t.id);
    setText(t.sample);
  };

  const visibleTypes = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? BARCODE_TYPES.filter((t) => `${t.name} ${t.usedFor} ${t.id}`.toLowerCase().includes(q)) : BARCODE_TYPES;
  }, [filter]);

  const link = `${window.location.origin}${toolPath('barcode-generator')}#type=${encodeURIComponent(type.id)}&data=${encodeURIComponent(text)}`;
  const zpl = type.zpl
    ? `^XA\n^FO50,50^BY${Math.min(10, settings.scale)}\n${type.zpl(text, Math.round(settings.heightMm * 8), settings.textPos !== 'none')}\n^XZ`
    : '';

  const downloadPng = () => canvasRef.current?.toBlob((b) => b && download(b, 'image/png', `${type.id}.png`), 'image/png');
  const downloadSvg = () => {
    try {
      download(bwipjs.toSVG(buildOptions(type, text, settings) as never), 'image/svg+xml', `${type.id}.svg`);
    } catch {
      // the preview already shows the error
    }
  };

  const facts: [string, string | undefined][] = [
    ['Created in', type.createdIn],
    ['Created by', type.createdBy],
    ['Created at', type.createdAt],
    ['Barcode type', type.kind],
    ['Data allowed', type.dataAllowed],
    ['GS1 data', type.gs1 ? 'Yes' : 'No'],
    ['Error correction', type.errorCorrection],
    ['Specified by', type.specifiedBy],
    ['Popularity', type.popularity],
    ['Used for', type.usedFor],
  ];

  return (
    <div className="tool-view">
      <div className="bc-grid">
        {/* Type list */}
        <nav className="bc-types" aria-label="Barcode types">
          <label className="cmd-search bc-filter">
            <Search size={14} aria-hidden="true" />
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={`Filter ${BARCODE_TYPES.length} types…`} aria-label="Filter barcode types" />
          </label>
          {BARCODE_GROUPS.map((g) => {
            const items = visibleTypes.filter((t) => t.group === g);
            if (!items.length) return null;
            return (
              <div key={g} className="bc-type-group">
                <div className="bc-type-group-title">{g}</div>
                {items.map((t) => (
                  <button key={t.id} type="button" className={`bc-type ${t.id === type.id ? 'bc-type-active' : ''}`} onClick={() => pickType(t)}>
                    {t.name}
                  </button>
                ))}
              </div>
            );
          })}
        </nav>

        {/* Data and options */}
        <div className="bc-col">
          <section className="pane bc-data">
            <div className="pane-header">
              <div className="pane-title-group">
                <span className="pane-title">Data</span>
                <span className="pane-info">{type.dataAllowed}</span>
              </div>
            </div>
            <textarea className="code-textarea bc-textarea" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Barcode data" />
          </section>
          <div className="zpl-toolbar">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(type.sample)}>
              Sample data
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSettings(DEFAULTS)}>
              <RotateCcw size={14} /> Reset all
            </button>
          </div>

          <section className="options-panel zpl-settings" aria-label="Barcode options">
            <div className="zpl-setting-row">
              <span className="option-label">{linear ? 'Module width' : 'Module size'}</span>
              <div className="zpl-size">
                <input className="option-input" type="number" min={1} max={20} aria-label="Module size" value={settings.scale} onChange={(e) => set({ scale: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} />
                <span className="muted">× (pixels per bar/module)</span>
              </div>
            </div>
            {(linear || type.kind === 'Postal') && (
              <div className="zpl-setting-row">
                <span className="option-label">Bar height</span>
                <div className="zpl-size">
                  <input className="option-input" type="number" min={2} max={200} aria-label="Bar height (mm)" value={settings.heightMm} onChange={(e) => set({ heightMm: Math.max(2, Number(e.target.value) || 2) })} />
                  <span className="muted">mm (at 72 dpi)</span>
                </div>
              </div>
            )}
            <div className="zpl-setting-row">
              <span className="option-label">Quiet zone</span>
              <div className="zpl-size">
                <label className="zpl-inline">
                  horizontal
                  <input className="option-input" type="number" min={0} max={200} value={settings.quietX} onChange={(e) => set({ quietX: Math.max(0, Number(e.target.value) || 0) })} />
                </label>
                <label className="zpl-inline">
                  vertical
                  <input className="option-input" type="number" min={0} max={200} value={settings.quietY} onChange={(e) => set({ quietY: Math.max(0, Number(e.target.value) || 0) })} />
                </label>
              </div>
            </div>
            <div className="zpl-setting-row">
              <span className="option-label">Rotation</span>
              <select className="option-input" aria-label="Rotation" value={settings.rotation} onChange={(e) => set({ rotation: e.target.value as Rotation })}>
                <option value="N">0°</option>
                <option value="R">90°</option>
                <option value="I">180°</option>
                <option value="L">270°</option>
              </select>
            </div>
            <div className="zpl-setting-row">
              <span className="option-label">Colours</span>
              <div className="zpl-size">
                <label className="zpl-inline">
                  bars <input type="color" className="bc-colour" value={settings.fg} onChange={(e) => set({ fg: e.target.value })} />
                </label>
                <label className="zpl-inline">
                  background <input type="color" className="bc-colour" value={settings.bg} disabled={settings.transparent} onChange={(e) => set({ bg: e.target.value })} />
                </label>
                <label className="zpl-inline">
                  <input type="checkbox" checked={settings.transparent} onChange={(e) => set({ transparent: e.target.checked })} /> transparent
                </label>
              </div>
            </div>
            {linear && (
              <>
                <div className="zpl-setting-row">
                  <span className="option-label">Human-readable text</span>
                  <select className="option-input" aria-label="Human-readable text position" value={settings.textPos} onChange={(e) => set({ textPos: e.target.value as TextPos })}>
                    <option value="below">Below the bars</option>
                    <option value="above">Above the bars</option>
                    <option value="none">None</option>
                  </select>
                </div>
                {settings.textPos !== 'none' && (
                  <div className="zpl-setting-row">
                    <span className="option-label">Font</span>
                    <div className="zpl-size">
                      <select className="option-input" aria-label="Font" value={settings.font} onChange={(e) => set({ font: e.target.value })}>
                        <option value="OCR-B">OCR-B</option>
                        <option value="OCR-A">OCR-A</option>
                      </select>
                      <label className="zpl-inline">
                        size
                        <input className="option-input" type="number" min={4} max={40} value={settings.fontSize} onChange={(e) => set({ fontSize: Math.max(4, Number(e.target.value) || 10) })} />
                        pt
                      </label>
                    </div>
                  </div>
                )}
              </>
            )}
            {EC_TYPES.has(type.id) && (
              <div className="zpl-setting-row">
                <span className="option-label">Error correction</span>
                <select className="option-input" value={settings.eclevel} onChange={(e) => set({ eclevel: e.target.value })}>
                  <option value="L">L – recovers 7% damage</option>
                  <option value="M">M – 15%</option>
                  <option value="Q">Q – 25%</option>
                  <option value="H">H – 30%</option>
                </select>
              </div>
            )}
            {CHECK_DIGIT_TYPES.has(type.id) && (
              <label className="zpl-setting-row option-checkbox">
                <span className="option-label">Check digit</span>
                <span className="zpl-inline">
                  <input type="checkbox" checked={settings.check} onChange={(e) => set({ check: e.target.checked })} /> add the optional check digit
                </span>
              </label>
            )}
          </section>
        </div>

        {/* Preview, links and facts */}
        <div className="bc-col">
          <section className="pane">
            <div className="pane-header">
              <div className="pane-title-group">
                <span className="pane-title">{type.name}</span>
                {!error && text.trim() && <span className="pane-info">{canvasRef.current ? `${canvasRef.current.width}×${canvasRef.current.height} px` : ''}</span>}
              </div>
            </div>
            <div className="zpl-stage bc-stage">
              {error ? <div className="inline-error">{error}</div> : null}
              <canvas ref={canvasRef} className="bc-canvas" style={{ display: error ? 'none' : undefined }} />
            </div>
          </section>
          <div className="zpl-toolbar">
            <button type="button" className="btn btn-primary btn-sm" onClick={downloadPng} disabled={!!error}>
              <Download size={14} /> PNG
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={downloadSvg} disabled={!!error}>
              <FileCode2 size={14} /> SVG
            </button>
            <CopyButton text={link} label="Copy link" />
          </div>
          <p className="muted bc-link">
            <Link2 size={12} /> The link opens this barcode in Dev Toolbench (data is in the link itself, nothing is uploaded).
          </p>

          <section className="zpl-help">
            <h2 className="zpl-help-title">{type.name} fact sheet</h2>
            <dl className="bc-facts">
              {facts
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          {zpl && (
            <section className="zpl-help">
              <h2 className="zpl-help-title">Print it on a Zebra printer (ZPL)</h2>
              <pre className="size-math">{zpl}</pre>
              <div className="zpl-toolbar" style={{ marginTop: 8 }}>
                <CopyButton text={zpl} label="Copy ZPL" />
                <a className="btn btn-ghost btn-sm" href={toolPath('zpl-previewer')}
                  onClick={(e) => {
                    navigator.clipboard?.writeText(zpl).catch(() => undefined);
                    if (!isModifiedClick(e)) {
                      e.preventDefault();
                      navigate(toolPath('zpl-previewer'));
                    }
                  }}
                >
                  Open the ZPL previewer
                </a>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
