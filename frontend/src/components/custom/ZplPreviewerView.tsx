import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { strFromU8, strToU8, unzlibSync, zlibSync } from 'fflate';
import {
  AlignLeft,
  Download,
  FileDown,
  FileText,
  FolderOpen,
  ImagePlus,
  Link2,
  RotateCw,
} from 'lucide-react';
import { renderZplLabel, makeBitonal, rotateInto } from '../../utils/zpl-render';
import {
  docForToken,
  formatZpl,
  imageToGfa,
  lintZpl,
  splitLabels,
  tokenAt,
  type LintMessage,
} from '../../utils/zpl';
import { buildImagePdf, canvasToGray } from '../../utils/pdf-lite';

// ── Templates ─────────────────────────────────────────────────────────

interface ZplTemplate {
  id: string;
  label: string;
  widthIn: number;
  heightIn: number;
  zpl: string;
  defaults: Record<string, string>;
}

const TEMPLATES: ZplTemplate[] = [
  {
    id: 'shipping-4x6',
    label: 'Shipping 4×6"',
    widthIn: 4,
    heightIn: 6,
    zpl: `^XA
^CI28
^FO24,24^GB764,1170,4^FS
^FO24,24^GB764,110,110^FS
^FO44,52^FR^A0N,56,56^FDPRIORITY SHIPPING^FS
^FO44,160^A0N,26,26^FDFROM: DEV TOOLBENCH LOGISTICS^FS
^FO44,195^A0N,24,24^FD100 LOCALHOST AVE, SUITE 8001^FS
^FO24,245^GB764,3,3^FS
^FO44,270^A0N,28,28^FDSHIP TO:^FS
^FO44,310^A0N,44,44^FD{recipient}^FS
^FO44,365^A0N,32,32^FB480,3,6,L,0^FD{address}\\&{city_state_zip}^FS
^FO24,520^GB764,3,3^FS
^FO44,548^A0N,28,28^FDORDER: {order_id}^FS
^FO44,590^A0N,24,24^FDSERVICE: GROUND · 2 DAY^FS
^FO560,530^BQN,2,6^FDQA,https://track.local/{tracking}^FS
^FO24,790^GB764,3,3^FS
^FO80,830^BY3,2,200^BCN,200,Y,N,N^FD{tracking}^FS
^FO24,1100^GB764,3,3^FS
^FO44,1130^A0N,28,28^FDWEIGHT: {weight}^FS
^FO560,1130^A0N,28,28^FDBOX 1 OF 1^FS
^XZ`,
    defaults: {
      recipient: 'Jane Developer',
      address: '742 Evergreen Terrace',
      city_state_zip: 'Springfield, OR 97477',
      order_id: 'ORD-2026-9482',
      tracking: '1Z999AA10123456784',
      weight: '2.4 LB',
    },
  },
  {
    id: 'product-2x1',
    label: 'Product 2×1"',
    widthIn: 2,
    heightIn: 1,
    zpl: `^XA
^FO12,10^GB382,183,2^FS
^FO24,22^A0N,26,26^FB240,1,0,L,0^FD{product_name}^FS
^FO262,22^A0N,30,30^FB120,1,0,R,0^FD{price}^FS
^FO40,62^BY2,2,80^BCN,80,Y,N,N^FD{sku}^FS
^XZ`,
    defaults: { product_name: 'USB-C Dock Pro', price: '$49.99', sku: 'SKU-884210' },
  },
  {
    id: 'retail-ean',
    label: 'Retail EAN-13 2×1.25"',
    widthIn: 2,
    heightIn: 1.25,
    zpl: `^XA
^FO20,16^A0N,28,28^FD{product_name}^FS
^FO20,50^A0N,22,22^FD{variant}^FS
^FO270,16^A0N,34,34^FB110,1,0,R,0^FD{price}^FS
^FO50,90^BY2^BEN,120,Y,N^FD{ean}^FS
^XZ`,
    defaults: { product_name: 'Trail Socks', variant: 'Size M · Navy', price: '£9.50', ean: '590123412345' },
  },
  {
    id: 'asset-tag',
    label: 'Asset tag 2×1" (Data Matrix)',
    widthIn: 2,
    heightIn: 1,
    zpl: `^XA
^FO8,8^GB390,187,3,B,2^FS
^FO20,20^BXN,6,200^FD{asset_id}^FS
^FO150,26^A0N,24,24^FDPROPERTY OF^FS
^FO150,54^A0N,30,30^FD{company}^FS
^FO150,100^A0N,40,40^FD{asset_id}^FS
^FO150,150^A0N,20,20^FDIf found call {phone}^FS
^XZ`,
    defaults: { asset_id: 'IT-004211', company: 'ACME LTD', phone: '555-0100' },
  },
  {
    id: 'address-3.5x1.1',
    label: 'Address 3.5×1.1"',
    widthIn: 3.5,
    heightIn: 1.1,
    zpl: `^XA
^FO24,24^A0N,34,34^FD{name}^FS
^FO24,68^A0N,28,28^FD{company}^FS
^FO24,106^A0N,26,26^FD{street}^FS
^FO24,142^A0N,26,26^FD{city_zip}^FS
^XZ`,
    defaults: {
      name: 'Alex Rivera',
      company: 'Acme Engineering Ltd.',
      street: '420 Market Street, Fl 4',
      city_zip: 'San Francisco, CA 94105',
    },
  },
  {
    id: 'two-labels',
    label: 'Two labels (multi-label demo)',
    widthIn: 3,
    heightIn: 2,
    zpl: `^XA
^CF0,40
^FO30,30^FDBIN A-01^FS
^FO30,90^BY3^BCN,120,Y,N,N^FDA-01-001^FS
^XZ
^XA
^CF0,40
^FO30,30^FDBIN A-02^FS
^FO30,90^BY3^BCN,120,Y,N,N^FDA-02-001^FS
^XZ`,
    defaults: {},
  },
];

// ── Helpers ───────────────────────────────────────────────────────────

type Unit = 'in' | 'cm' | 'mm';
type Quality = 'grayscale' | 'bitonal';

const UNIT_TO_MM: Record<Unit, number> = { in: 25.4, cm: 10, mm: 1 };
const STORAGE_KEY = 'dev-toolbench:zpl-last';

interface Settings {
  dpmm: number;
  width: number;
  height: number;
  unit: Unit;
  quality: Quality;
  rotation: number;
}

interface SavedState {
  zpl: string;
  vars: Record<string, string>;
  settings: Settings;
}

function extractVariables(template: string): string[] {
  return [...new Set([...template.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]))];
}

function applyVariables(template: string, values: Record<string, string>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (whole, key: string) => (values[key] ? values[key] : whole));
}

function toDots(value: number, unit: Unit, dpmm: number): number {
  return Math.max(1, Math.round(value * UNIT_TO_MM[unit] * dpmm));
}

function encodeState(state: SavedState): string {
  const bytes = zlibSync(strToU8(JSON.stringify(state)), { level: 9 });
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeState(encoded: string): SavedState | null {
  try {
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(strFromU8(unzlibSync(bytes))) as SavedState;
    return typeof parsed.zpl === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function readInitialState(): { state: SavedState; templateId: string; remember: boolean } {
  const fallback: SavedState = {
    zpl: TEMPLATES[0].zpl,
    vars: TEMPLATES[0].defaults,
    settings: { dpmm: 8, width: 4, height: 6, unit: 'in', quality: 'grayscale', rotation: 0 },
  };
  const hashMatch = window.location.hash.match(/[&#]zpl=([^&]+)/);
  if (hashMatch) {
    const fromLink = decodeState(hashMatch[1]);
    if (fromLink) return { state: { ...fallback, ...fromLink, settings: { ...fallback.settings, ...fromLink.settings } }, templateId: 'custom', remember: false };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as SavedState;
      if (typeof saved.zpl === 'string') {
        return { state: { ...fallback, ...saved, settings: { ...fallback.settings, ...saved.settings } }, templateId: 'custom', remember: true };
      }
    }
  } catch {
    // ignore broken storage
  }
  return { state: fallback, templateId: TEMPLATES[0].id, remember: false };
}

function downloadBlob(data: BlobPart, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ── Component ─────────────────────────────────────────────────────────

export default function ZplPreviewerView() {
  const initial = useMemo(readInitialState, []);
  const [templateId, setTemplateId] = useState(initial.templateId);
  const [zpl, setZpl] = useState(initial.state.zpl);
  const [vars, setVars] = useState<Record<string, string>>(initial.state.vars);
  const [settings, setSettings] = useState<Settings>(initial.state.settings);
  const [remember, setRemember] = useState(initial.remember);
  const [labelIndex, setLabelIndex] = useState(0);
  const [caret, setCaret] = useState(0);
  const [renderWarnings, setRenderWarnings] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [imageThreshold, setImageThreshold] = useState(128);
  const [imageMaxWidth, setImageMaxWidth] = useState(300);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const displayRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);

  const widthDots = toDots(settings.width, settings.unit, settings.dpmm);
  const heightDots = toDots(settings.height, settings.unit, settings.dpmm);
  const variableNames = useMemo(() => extractVariables(zpl), [zpl]);
  const resolved = useMemo(() => applyVariables(zpl, vars), [zpl, vars]);
  const labels = useMemo(() => splitLabels(resolved), [resolved]);
  const safeIndex = Math.min(labelIndex, Math.max(0, labels.length - 1));

  const lint = useMemo<LintMessage[]>(() => {
    const block = labels[safeIndex];
    if (!block) return [];
    // Values are filled in first, so only variables left empty are reported.
    return lintZpl(block.zpl, widthDots, heightDots, block.start, resolved);
  }, [labels, safeIndex, resolved, widthDots, heightDots]);

  const helpToken = useMemo(() => tokenAt(zpl, caret), [zpl, caret]);
  const helpDoc = helpToken ? docForToken(helpToken) : undefined;

  const renderLabel = useCallback(
    (index: number): HTMLCanvasElement => {
      const canvas = document.createElement('canvas');
      const res = renderZplLabel(canvas, labels[index]?.zpl ?? '', widthDots, heightDots);
      if (settings.quality === 'bitonal') makeBitonal(canvas);
      if (index === safeIndex) setRenderWarnings(res.warnings);
      if (settings.rotation) {
        const rotated = document.createElement('canvas');
        rotateInto(canvas, rotated, settings.rotation);
        return rotated;
      }
      return canvas;
    },
    [labels, widthDots, heightDots, settings.quality, settings.rotation, safeIndex],
  );

  useEffect(() => {
    const display = displayRef.current;
    if (!display) return;
    const rendered = renderLabel(safeIndex);
    display.width = rendered.width;
    display.height = rendered.height;
    display.getContext('2d')?.drawImage(rendered, 0, 0);
  }, [renderLabel, safeIndex]);

  useEffect(() => {
    if (!remember) return;
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ zpl, vars, settings } satisfies SavedState));
      } catch {
        // storage full or blocked
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [remember, zpl, vars, settings]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(''), 2500);
    return () => window.clearTimeout(id);
  }, [notice]);

  const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));

  const selectTemplate = (id: string) => {
    const t = TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setTemplateId(id);
    setZpl(t.zpl);
    setVars(t.defaults);
    setLabelIndex(0);
    update({ width: t.widthIn, height: t.heightIn, unit: 'in' });
  };

  const insertAtCaret = (text: string) => {
    const ta = textareaRef.current;
    const pos = ta ? ta.selectionStart : zpl.length;
    // put it before ^XZ of the current label if the caret is not inside a label
    const before = zpl.slice(0, pos);
    const after = zpl.slice(pos);
    const next = `${before}${before.endsWith('\n') || !before ? '' : '\n'}${text}\n${after}`;
    setZpl(next);
    setTemplateId('custom');
  };

  const onAddImage = (file: File) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, imageMaxWidth / img.width);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const cctx = c.getContext('2d');
      if (!cctx) return;
      cctx.drawImage(img, 0, 0, w, h);
      const gfa = imageToGfa(cctx.getImageData(0, 0, w, h).data, w, h, imageThreshold);
      insertAtCaret(`^FO50,50${gfa}^FS`);
      setNotice(`Image added as a ${w}×${h} dot ^GF field at 50,50 — change the ^FO to move it.`);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => setNotice('That file could not be read as an image.');
    img.src = url;
  };

  const onOpenFile = async (file: File) => {
    const text = await file.text();
    setZpl(text);
    setTemplateId('custom');
    setLabelIndex(0);
    setNotice(`Opened ${file.name}`);
  };

  const copyPermalink = async () => {
    const encoded = encodeState({ zpl, vars, settings });
    const url = `${window.location.origin}${window.location.pathname}#tool=zpl-previewer&zpl=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice('Link copied. It holds the whole label, so anyone with it sees the same preview.');
    } catch {
      setNotice('Could not copy the link.');
    }
  };

  const downloadPng = () => {
    renderLabel(safeIndex).toBlob((blob) => blob && downloadBlob(blob, 'image/png', `label-${safeIndex + 1}.png`), 'image/png');
  };

  const pdfPage = (index: number) => {
    const canvas = renderLabel(index);
    const swap = settings.rotation % 180 !== 0;
    const wPt = (settings.width * UNIT_TO_MM[settings.unit] * 72) / 25.4;
    const hPt = (settings.height * UNIT_TO_MM[settings.unit] * 72) / 25.4;
    return {
      gray: canvasToGray(canvas),
      pixelWidth: canvas.width,
      pixelHeight: canvas.height,
      pageWidthPt: swap ? hPt : wPt,
      pageHeightPt: swap ? wPt : hPt,
    };
  };

  const downloadPdf = (all: boolean) => {
    const indexes = all ? labels.map((_, i) => i) : [safeIndex];
    const pdf = buildImagePdf(indexes.map(pdfPage));
    downloadBlob(pdf, 'application/pdf', all ? 'labels.pdf' : `label-${safeIndex + 1}.pdf`);
  };

  const warnings = [...lint.filter((l) => l.level === 'warning'), ...renderWarnings.map((m) => ({ line: 0, level: 'warning' as const, message: m }))];
  const infos = lint.filter((l) => l.level === 'info');

  return (
    <div className="tool-view zpl-view">
      <div className="zpl-grid">
        {/* ── Left: editor and settings ── */}
        <div className="zpl-col">
          <section className="pane zpl-editor-pane">
            <div className="pane-header">
              <div className="pane-title-group">
                <span className="pane-title">ZPL</span>
                <span className="pane-info">
                  {labels.length} label{labels.length === 1 ? '' : 's'} · {zpl.split('\n').length} lines
                </span>
              </div>
              <div className="pane-actions">
                <select className="option-input zpl-template" value={templateId} onChange={(e) => selectTemplate(e.target.value)} aria-label="Template">
                  {templateId === 'custom' && <option value="custom">Your label</option>}
                  {TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <textarea
              ref={textareaRef}
              className="code-textarea zpl-textarea"
              value={zpl}
              spellCheck={false}
              aria-label="ZPL code"
              placeholder="^XA ... ^XZ"
              onChange={(e) => {
                setZpl(e.target.value);
                setTemplateId('custom');
                setCaret(e.target.selectionStart);
              }}
              onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
              onClick={(e) => setCaret(e.currentTarget.selectionStart)}
              onKeyUp={(e) => setCaret(e.currentTarget.selectionStart)}
            />
          </section>

          <div className="zpl-toolbar">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setZpl(formatZpl(zpl))} title="One field per line">
              <AlignLeft size={14} /> Format
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ rotation: (settings.rotation + 90) % 360 })}>
              <RotateCw size={14} /> Rotate{settings.rotation ? ` (${settings.rotation}°)` : ''}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => imageRef.current?.click()}>
              <ImagePlus size={14} /> Add image
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
              <FolderOpen size={14} /> Open
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={copyPermalink}>
              <Link2 size={14} /> Copy link
            </button>
            <input
              ref={imageRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onAddImage(f);
                e.target.value = '';
              }}
            />
            <input
              ref={fileRef}
              type="file"
              accept=".zpl,.prn,.txt,text/plain"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onOpenFile(f);
                e.target.value = '';
              }}
            />
          </div>
          {notice && <div className="zpl-notice">{notice}</div>}

          <section className="options-panel zpl-settings" aria-label="Label settings">
            <div className="zpl-setting-row">
              <span className="option-label">Print density</span>
              <select className="option-input" value={settings.dpmm} onChange={(e) => update({ dpmm: Number(e.target.value) })}>
                <option value={6}>6 dpmm (152 dpi)</option>
                <option value={8}>8 dpmm (203 dpi)</option>
                <option value={12}>12 dpmm (300 dpi)</option>
                <option value={24}>24 dpmm (600 dpi)</option>
              </select>
            </div>
            <div className="zpl-setting-row">
              <span className="option-label">Print quality</span>
              <select className="option-input" value={settings.quality} onChange={(e) => update({ quality: e.target.value as Quality })}>
                <option value="grayscale">Grayscale (smooth)</option>
                <option value="bitonal">Black & white (like the printer)</option>
              </select>
            </div>
            <div className="zpl-setting-row">
              <span className="option-label">Label size</span>
              <div className="zpl-size">
                <input
                  className="option-input"
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={settings.width}
                  onChange={(e) => update({ width: Math.max(0.1, Number(e.target.value) || 0.1) })}
                  aria-label="Label width"
                />
                <span className="muted">×</span>
                <input
                  className="option-input"
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={settings.height}
                  onChange={(e) => update({ height: Math.max(0.1, Number(e.target.value) || 0.1) })}
                  aria-label="Label height"
                />
                <select
                  className="option-input"
                  value={settings.unit}
                  onChange={(e) => {
                    const unit = e.target.value as Unit;
                    const factor = UNIT_TO_MM[settings.unit] / UNIT_TO_MM[unit];
                    const round = (v: number) => Math.round(v * factor * 100) / 100;
                    update({ unit, width: round(settings.width), height: round(settings.height) });
                  }}
                  aria-label="Unit"
                >
                  <option value="in">inches</option>
                  <option value="cm">cm</option>
                  <option value="mm">mm</option>
                </select>
              </div>
            </div>
            <div className="zpl-setting-row">
              <span className="option-label">Show label</span>
              <div className="zpl-size">
                <input
                  className="option-input"
                  type="number"
                  min={1}
                  max={Math.max(1, labels.length)}
                  value={safeIndex + 1}
                  onChange={(e) => setLabelIndex(Math.max(0, Math.min(labels.length - 1, Number(e.target.value) - 1)))}
                  aria-label="Label number"
                />
                <span className="muted">of {Math.max(1, labels.length)}</span>
              </div>
            </div>
            <div className="zpl-setting-row">
              <span className="option-label">Add image</span>
              <div className="zpl-size">
                <label className="zpl-inline">
                  max width
                  <input className="option-input" type="number" min={8} max={4000} value={imageMaxWidth} onChange={(e) => setImageMaxWidth(Math.max(8, Number(e.target.value) || 300))} />
                  dots
                </label>
                <label className="zpl-inline">
                  darkness cut-off
                  <input className="option-input" type="number" min={1} max={254} value={imageThreshold} onChange={(e) => setImageThreshold(Math.max(1, Math.min(254, Number(e.target.value) || 128)))} />
                </label>
              </div>
            </div>
            <label className="zpl-setting-row option-checkbox">
              <span className="option-label">Remember my last label</span>
              <span className="zpl-inline">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => {
                    setRemember(e.target.checked);
                    if (!e.target.checked) localStorage.removeItem(STORAGE_KEY);
                  }}
                />
                <span className="muted">stored only in this browser</span>
              </span>
            </label>
          </section>

          <section className="zpl-help" aria-live="polite">
            {helpDoc ? (
              <>
                <h3 className="zpl-help-title">
                  <code>{helpDoc.code}</code> {helpDoc.name}
                  {helpDoc.previewed === false && <span className="badge badge-warn">not drawn in preview</span>}
                </h3>
                <p>{helpDoc.description}</p>
                {helpDoc.params && helpDoc.params.length > 0 && (
                  <ol className="zpl-help-params">
                    {helpDoc.params.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ol>
                )}
                {helpDoc.example && (
                  <p className="muted">
                    Example: <code>{helpDoc.example}</code>
                  </p>
                )}
              </>
            ) : helpToken ? (
              <p className="muted">
                <code>{helpToken.code}</code> is not a command this tool knows.
              </p>
            ) : (
              <p className="muted">Click on any command in the ZPL to see what it does and what its parameters mean.</p>
            )}
          </section>
        </div>

        {/* ── Right: preview ── */}
        <div className="zpl-col">
          {variableNames.length > 0 && (
            <section className="options-panel" aria-label="Template variables">
              <div className="options-group-title">Template values</div>
              <div className="options-grid">
                {variableNames.map((name) => (
                  <label key={name} className="option-item option-stacked">
                    <span className="option-label">{`{${name}}`}</span>
                    <input
                      className="option-input"
                      value={vars[name] ?? ''}
                      onChange={(e) => setVars((prev) => ({ ...prev, [name]: e.target.value }))}
                    />
                  </label>
                ))}
              </div>
            </section>
          )}

          <section className="pane zpl-preview-pane">
            <div className="pane-header">
              <div className="pane-title-group">
                <span className="pane-title">Preview</span>
                <span className="pane-info">
                  {widthDots}×{heightDots} dots · {settings.width}×{settings.height} {settings.unit} @ {settings.dpmm} dpmm
                </span>
              </div>
            </div>
            <div className="zpl-stage">
              <canvas ref={displayRef} className="zpl-canvas" />
            </div>
          </section>

          <div className="zpl-toolbar">
            <button type="button" className="btn btn-primary btn-sm" onClick={downloadPng}>
              <Download size={14} /> PNG
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadPdf(false)}>
              <FileDown size={14} /> PDF
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadPdf(true)} disabled={labels.length < 2}>
              <FileDown size={14} /> Multi-label PDF
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadBlob(resolved, 'text/plain', 'label.zpl')}>
              <FileText size={14} /> ZPL
            </button>
          </div>

          <section className={`zpl-lint ${warnings.length ? 'zpl-lint-warn' : ''}`}>
            <h3 className="zpl-help-title">Linter warnings ({warnings.length})</h3>
            {warnings.length === 0 && infos.length === 0 && <p className="muted">None</p>}
            <ul>
              {warnings.map((w, i) => (
                <li key={`w${i}`}>
                  {w.line > 0 && <span className="zpl-lint-line">line {w.line}</span>}
                  {w.message}
                </li>
              ))}
              {infos.map((w, i) => (
                <li key={`i${i}`} className="muted">
                  <span className="zpl-lint-line">line {w.line}</span>
                  {w.message}
                </li>
              ))}
            </ul>
          </section>
          <p className="muted zpl-footnote">
            Rendered offline in your browser: your label data never leaves this machine. Fonts are close matches to the
            Zebra fonts, so text width can differ slightly from a real printer.
          </p>
        </div>
      </div>
    </div>
  );
}
