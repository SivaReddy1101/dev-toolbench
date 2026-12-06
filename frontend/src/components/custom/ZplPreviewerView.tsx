import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { strFromU8, strToU8, unzlibSync, zlibSync } from 'fflate';
import {
  AlignLeft,
  ArrowRightLeft,
  Download,
  FileDown,
  FileText,
  FolderOpen,
  ImagePlus,
  LayoutTemplate,
  Link2,
  Printer,
  RotateCw,
} from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { renderZplLabel, makeBitonal, rotateInto } from '../../utils/zpl-render';
import { formatZpl, imageToGfa, lintZpl, splitLabels, type LintMessage } from '../../utils/zpl';
import { buildImagePdf, canvasToGray } from '../../utils/pdf-lite';
import { detectLanguage, parseCsv, toZpl, type LabelLanguage } from '../../utils/label-convert';
import { commandAt, docsFor, INTROS, lintLabelCode } from '../../utils/label-docs';
import { convertLabel, DESIGNER_IMPORT_KEY, LABEL_HANDOFF_KEY, takeHandoff } from '../../utils/label-model';
import { LABEL_TEMPLATES, templatesFor } from '../../data/label-templates';
import { BACKEND_URL, callBackend } from '../../utils/backend';
import { findBinary, latin1Bytes } from '../../utils/label-bitmap';

const LANGS: { id: LabelLanguage; name: string; printers: string; ext: string }[] = [
  { id: 'zpl', name: 'ZPL', printers: 'Zebra and compatibles', ext: 'zpl' },
  { id: 'epl', name: 'EPL2', printers: 'Zebra/Eltron LP & TLP 2844, GK/GX in EPL mode', ext: 'epl' },
  { id: 'tspl', name: 'TSPL', printers: 'TSC and many low-cost thermal printers', ext: 'tspl' },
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
  lang?: LabelLanguage;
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
    zpl: LABEL_TEMPLATES[0].code,
    vars: LABEL_TEMPLATES[0].defaults,
    settings: { dpmm: 8, width: 4, height: 6, unit: 'in', quality: 'grayscale', rotation: 0 },
    lang: 'zpl',
  };
  // a label sent from the designer
  try {
    const handoff = takeHandoff(LABEL_HANDOFF_KEY);
    if (handoff) {
      const h = JSON.parse(handoff) as { code: string; lang: LabelLanguage; widthIn: number; heightIn: number; dpmm: number };
      return {
        state: { zpl: h.code, vars: {}, lang: h.lang, settings: { ...fallback.settings, dpmm: h.dpmm, width: h.widthIn, height: h.heightIn, unit: 'in' } },
        templateId: 'custom',
        remember: false,
      };
    }
  } catch {
    // ignore
  }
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
  return { state: fallback, templateId: LABEL_TEMPLATES[0].id, remember: false };
}

/** EPL GW / TSPL BITMAP images are raw bytes in the code: keep one byte per character when saving or printing. */
const hasBinary = (code: string, lang: string) => (lang === 'epl' || lang === 'tspl') && findBinary(code, lang).length > 0;
const codeFile = (code: string, lang: string): BlobPart => (hasBinary(code, lang) ? latin1Bytes(code) : code);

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

  const [lang, setLang] = useState<LabelLanguage>(initial.state.lang ?? detectLanguage(initial.state.zpl));
  const [monospaceBitmap, setMonospaceBitmap] = useState(true);
  const [convertTo, setConvertTo] = useState<LabelLanguage | null>(null);
  const [helpTab, setHelpTab] = useState<'command' | 'all' | 'intro'>('command');
  const [refQuery, setRefQuery] = useState('');
  const [csv, setCsv] = useState('');
  const [printers, setPrinters] = useState<string[] | null>(null);
  const [printer, setPrinter] = useState('');
  const csvFileRef = useRef<HTMLInputElement>(null);

  const widthDots = toDots(settings.width, settings.unit, settings.dpmm);
  const heightDots = toDots(settings.height, settings.unit, settings.dpmm);
  const variableNames = useMemo(() => extractVariables(zpl), [zpl]);
  const effLang: LabelLanguage = lang;
  const detected = useMemo(() => detectLanguage(zpl), [zpl]);
  const mismatch = zpl.trim() !== '' && detected !== lang;
  const langInfo = LANGS.find((l) => l.id === lang)!;
  const csvRows = useMemo(() => (csv.trim() ? parseCsv(csv) : []), [csv]);
  const batch = csvRows.length > 0;
  /** Variables filled in (once per CSV row when batching), in the label's own language. */
  const filledSource = useMemo(
    () => (batch ? csvRows.map((row) => applyVariables(zpl, { ...vars, ...row })) : [applyVariables(zpl, vars)]),
    [zpl, vars, csvRows, batch],
  );
  const { resolved, convertWarnings } = useMemo(() => {
    const parts = filledSource.map((src) => toZpl(src, effLang, settings.dpmm, { monospaceBitmap }));
    return { resolved: parts.map((p) => p.zpl).join('\n'), convertWarnings: [...new Set(parts.flatMap((p) => p.warnings))] };
  }, [filledSource, effLang, settings.dpmm, monospaceBitmap]);
  const labels = useMemo(() => splitLabels(resolved), [resolved]);
  const safeIndex = Math.min(labelIndex, Math.max(0, labels.length - 1));

  const lint = useMemo<LintMessage[]>(() => {
    // line numbers only match the editor for plain ZPL that is not batched
    if (effLang !== 'zpl' || batch) return [];
    const block = labels[safeIndex];
    if (!block) return [];
    // Values are filled in first, so only variables left empty are reported.
    return lintZpl(block.zpl, widthDots, heightDots, block.start, resolved);
  }, [labels, safeIndex, resolved, widthDots, heightDots, effLang, batch]);

  const helpToken = useMemo(() => commandAt(zpl, caret, effLang), [zpl, caret, effLang]);
  const helpDoc = helpToken?.doc;
  const structureWarnings = useMemo(() => lintLabelCode(zpl, effLang), [zpl, effLang]);
  const converted = useMemo(
    // convert the code itself, so {variables} stay variables in the other language
    () => (convertTo ? convertLabel(zpl, effLang, convertTo, settings.dpmm, widthDots, heightDots) : null),
    [convertTo, zpl, effLang, settings.dpmm, widthDots, heightDots],
  );
  const refDocs = useMemo(() => {
    const q = refQuery.trim().toLowerCase();
    return docsFor(effLang).filter((d) => !q || `${d.code} ${d.name} ${d.description}`.toLowerCase().includes(q));
  }, [effLang, refQuery]);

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
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ zpl, vars, settings, lang } satisfies SavedState));
      } catch {
        // storage full or blocked
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [remember, zpl, vars, settings, lang]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(''), 2500);
    return () => window.clearTimeout(id);
  }, [notice]);

  const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));

  const selectTemplate = (id: string) => {
    const t = LABEL_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setTemplateId(id);
    setZpl(t.code);
    setVars(t.defaults);
    setLang(t.lang);
    setLabelIndex(0);
    // metric TSPL templates are sized in whole millimetres
    const metric = t.lang === 'tspl' && !Number.isInteger(t.widthIn);
    update(metric ?{ width: Math.round(t.widthIn * 25.4), height: Math.round(t.heightIn * 25.4), unit: 'mm' } : { width: t.widthIn, height: t.heightIn, unit: 'in' });
  };

  /** Pick a language. An empty editor, or one still showing an untouched template, gets that language's first template. */
  const chooseLanguage = (next: LabelLanguage) => {
    if (next === lang) return;
    setLang(next);
    setConvertTo(null);
    if (!zpl.trim() || templateId !== 'custom') selectTemplate(templatesFor(next)[0].id);
  };

  /** Replace the editor with the converted code. */
  const useConverted = () => {
    if (!converted || !convertTo) return;
    setZpl(converted.code);
    setLang(convertTo);
    setTemplateId('custom');
    setCsv('');
    setConvertTo(null);
    setNotice(`Now editing the ${convertTo.toUpperCase()} version.`);
  };

  const openInDesigner = () => {
    const block = splitLabels(resolved)[safeIndex]?.zpl ?? resolved;
    localStorage.setItem(DESIGNER_IMPORT_KEY, JSON.stringify({ zpl: block, widthDots, heightDots, dpmm: settings.dpmm }));
    window.location.hash = 'tool=label-designer';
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
    setLang(detectLanguage(text));
    setTemplateId('custom');
    setLabelIndex(0);
    setNotice(`Opened ${file.name}`);
  };

  const copyPermalink = async () => {
    const encoded = encodeState({ zpl, vars, settings, lang });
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

  /** Print in the browser: one label per page at the label's real size. */
  const printInBrowser = () => {
    const swap = settings.rotation % 180 !== 0;
    const wMm = settings.width * UNIT_TO_MM[settings.unit];
    const hMm = settings.height * UNIT_TO_MM[settings.unit];
    const [pw, ph] = swap ? [hMm, wMm] : [wMm, hMm];
    const imgs = labels.map((_, i) => `<img src="${renderLabel(i).toDataURL('image/png')}">`).join('');
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    document.body.appendChild(frame);
    const doc = frame.contentDocument!;
    doc.open();
    doc.write(`<!doctype html><html><head><style>@page{size:${pw}mm ${ph}mm;margin:0}html,body{margin:0}img{display:block;width:${pw}mm;height:${ph}mm;page-break-after:always;image-rendering:pixelated}</style></head><body>${imgs}</body></html>`);
    doc.close();
    const go = () => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      window.setTimeout(() => frame.remove(), 1000);
    };
    if (doc.readyState === 'complete') window.setTimeout(go, 50);
    else frame.onload = go;
  };

  const loadPrinters = async () => {
    try {
      const r = await callBackend<{ printers: string[]; error?: string }>('/api/printers');
      setPrinters(r.printers);
      const zebraLike = r.printers.find((p) => /zebra|zdesigner|tsc|godex|tsc|label|zd\d|gk|gx|tlp/i.test(p));
      setPrinter((cur) => cur || zebraLike || r.printers[0] || '');
      if (!r.printers.length) setNotice(r.error ? `No printers: ${r.error}` : 'No printers are installed in Windows.');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Could not list printers.');
    }
  };

  /** Send the code unchanged to a label printer installed in Windows (via the local backend). */
  const printRaw = async () => {
    if (!printer) return;
    const code = filledSource.join('\n');
    if (!window.confirm(`Send ${labels.length} label${labels.length === 1 ? '' : 's'} (${effLang.toUpperCase()}) to “${printer}”?`)) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/print/raw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Dev-Toolbench': '1' },
        body: JSON.stringify({ printer, data: code, encoding: hasBinary(code, effLang) ? 'latin-1' : 'utf-8' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `Backend error (${res.status})`);
      setNotice(`Sent ${data.sent} bytes to ${printer}.`);
    } catch (e) {
      setNotice(e instanceof TypeError ? 'The local backend is not running, so raw printing is not available. Use Print instead.' : e instanceof Error ? e.message : 'Printing failed.');
    }
  };

  const warnings = [
    ...structureWarnings.map((m) => ({ line: 0, level: 'warning' as const, message: m })),
    ...lint.filter((l) => l.level === 'warning'),
    ...convertWarnings.map((m) => ({ line: 0, level: 'warning' as const, message: m })),
    ...renderWarnings.map((m) => ({ line: 0, level: 'warning' as const, message: m })),
  ];
  const infos = lint.filter((l) => l.level === 'info');

  return (
    <div className="tool-view zpl-view">
      <div className="zpl-grid">
        {/* ── Left: editor and settings ── */}
        <div className="zpl-col">
          <div className="zpl-langbar">
            <div className="seg" role="radiogroup" aria-label="Label language">
              {LANGS.map((l) => (
                <button key={l.id} type="button" role="radio" aria-checked={lang === l.id} className={lang === l.id ? 'seg-active' : ''} onClick={() => chooseLanguage(l.id)} title={l.printers}>
                  {l.name}
                </button>
              ))}
            </div>
            <span className="muted zpl-langbar-note">{langInfo.printers}</span>
          </div>
          {mismatch && (
            <div className="zpl-notice zpl-mismatch">
              This looks like {detected.toUpperCase()} code, but the editor is set to {lang.toUpperCase()}.
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLang(detected)}>
                Read it as {detected.toUpperCase()}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  const r = convertLabel(zpl, detected, lang, settings.dpmm, widthDots, heightDots);
                  setZpl(r.code);
                  setTemplateId('custom');
                  if (r.warnings.length) setNotice(r.warnings.join(' '));
                }}
              >
                Convert it to {lang.toUpperCase()}
              </button>
            </div>
          )}
          <section className="pane zpl-editor-pane">
            <div className="pane-header">
              <div className="pane-title-group">
                <span className="pane-title">{langInfo.name} code</span>
                <span className="pane-info">
                  {labels.length} label{labels.length === 1 ? '' : 's'} · {zpl.split('\n').length} lines
                </span>
              </div>
              <div className="pane-actions">
                <select className="option-input zpl-template" value={templateId} onChange={(e) => selectTemplate(e.target.value)} aria-label="Example labels">
                  {templateId === 'custom' && <option value="custom">Your label</option>}
                  {templatesFor(lang).map((t) => (
                    <option key={t.id} value={t.id}>
                      Example: {t.label}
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
              aria-label={`${langInfo.name} code`}
              placeholder={INTROS[lang].skeleton}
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
            {lang === 'zpl' && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setZpl(formatZpl(zpl))} title="One field per line">
                <AlignLeft size={14} /> Format
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ rotation: (settings.rotation + 90) % 360 })}>
              <RotateCw size={14} /> Rotate{settings.rotation ? ` (${settings.rotation}°)` : ''}
            </button>
            {lang === 'zpl' && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => imageRef.current?.click()}>
                <ImagePlus size={14} /> Add image
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={openInDesigner} title="Edit this label by dragging fields on a canvas">
              <LayoutTemplate size={14} /> Open in designer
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
              accept=".zpl,.prn,.epl,.tspl,.txt,text/plain"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onOpenFile(f);
                e.target.value = '';
              }}
            />
          </div>
          {notice && <div className="zpl-notice">{notice}</div>}
          {hasBinary(zpl, effLang) && (
            <div className="zpl-notice">
              This code has an image stored as raw bytes, so part of it looks like strange characters. Leave those
              characters as they are. Save and Print raw send the real bytes; text copied from here loses the image.
            </div>
          )}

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
            {(effLang === 'epl' || effLang === 'tspl') && (
              <label className="zpl-setting-row option-checkbox">
                <span className="option-label">Monospace bitmap font</span>
                <span className="zpl-inline">
                  <input
                    type="checkbox"
                    checked={monospaceBitmap}
                    onChange={(e) => setMonospaceBitmap(e.target.checked)}
                  />
                  <span className="muted">
                    {effLang === 'epl' ? 'EPL2 fonts 1–5' : 'TSPL bitmap fonts 1–8'}
                  </span>
                </span>
              </label>
            )}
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
            <div className="seg zpl-help-tabs" role="tablist" aria-label={`${langInfo.name} help`}>
              <button type="button" role="tab" aria-selected={helpTab === 'command'} className={helpTab === 'command' ? 'seg-active' : ''} onClick={() => setHelpTab('command')}>This command</button>
              <button type="button" role="tab" aria-selected={helpTab === 'all'} className={helpTab === 'all' ? 'seg-active' : ''} onClick={() => setHelpTab('all')}>{langInfo.name} reference</button>
              <button type="button" role="tab" aria-selected={helpTab === 'intro'} className={helpTab === 'intro' ? 'seg-active' : ''} onClick={() => setHelpTab('intro')}>Getting started</button>
            </div>
            {helpTab === 'intro' ? (
              <div className="zpl-intro">
                <h3 className="zpl-help-title">{INTROS[lang].title}</h3>
                <p>{INTROS[lang].summary}</p>
                {INTROS[lang].sections.map((s) => (
                  <p key={s.heading}>
                    <strong>{s.heading}.</strong> {s.text}
                  </p>
                ))}
                <p className="muted">A minimal label:</p>
                <pre className="zpl-ref-code">{INTROS[lang].skeleton}</pre>
                <div className="zpl-toolbar">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setZpl(INTROS[lang].skeleton); setTemplateId('custom'); setVars({}); }}>Load this into the editor</button>
                  <span className="muted" style={{ fontSize: 12 }}>More complete examples: the Example list above the editor.</span>
                </div>
              </div>
            ) : helpTab === 'all' ? (
              <div className="zpl-ref">
                <input className="option-input" value={refQuery} onChange={(e) => setRefQuery(e.target.value)} placeholder={`Search ${refDocs.length} ${langInfo.name} commands: barcode, box, font…`} aria-label="Search commands" />
                <div className="zpl-ref-list">
                  {refDocs.map((d) => (
                    <details key={d.code} className="zpl-ref-item">
                      <summary>
                        <code>{d.code}</code> {d.name}
                        {d.previewed === false && <span className="badge badge-warn">not drawn in preview</span>}
                      </summary>
                      <p>{d.description}</p>
                      {d.params && d.params.length > 0 && (
                        <ol className="zpl-help-params">
                          {d.params.map((p) => <li key={p}>{p}</li>)}
                        </ol>
                      )}
                      {d.example && (
                        <div className="zpl-ref-example">
                          <code>{d.example}</code>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => insertAtCaret(d.example!)}>Insert</button>
                        </div>
                      )}
                    </details>
                  ))}
                  {refDocs.length === 0 && <p className="muted">No command matches.</p>}
                </div>
              </div>
            ) : helpDoc ? (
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
              <p className="muted">Click on any command in the {langInfo.name} code to see what it does and what its parameters mean.</p>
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
              <details className="zpl-batch" open={batch}>
                <summary>
                  Batch: one label per CSV row {batch && <span className="badge">{csvRows.length} rows</span>}
                </summary>
                <p className="muted" style={{ fontSize: 12, margin: '6px 0' }}>
                  Paste rows (comma, tab or semicolon separated) whose first line names the fields: {variableNames.join(', ')}. You can copy straight from Excel.
                </p>
                <textarea className="code-textarea zpl-csv" value={csv} onChange={(e) => { setCsv(e.target.value); setLabelIndex(0); }} placeholder={`${variableNames.join(',')}\n…`} spellCheck={false} aria-label="CSV rows" />
                <div className="zpl-toolbar">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => csvFileRef.current?.click()}>
                    <FolderOpen size={14} /> Open CSV
                  </button>
                  {csv && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCsv('')}>
                      Clear
                    </button>
                  )}
                  {batch && csvRows[0] && variableNames.some((v) => !(v in csvRows[0])) && (
                    <span className="inline-error" style={{ fontSize: 12 }}>Missing columns: {variableNames.filter((v) => !(v in csvRows[0])).join(', ')}</span>
                  )}
                </div>
                <input ref={csvFileRef} type="file" accept=".csv,.tsv,.txt,text/csv" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCsv(await f.text()); e.target.value = ''; }} />
              </details>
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
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadBlob(codeFile(filledSource.join('\n'), effLang), 'text/plain', `label.${langInfo.ext}`)} title={`Save the ${langInfo.name} code with the values filled in`}>
              <FileText size={14} /> Save .{langInfo.ext}
            </button>
            {(variableNames.length > 0 || batch) && <CopyButton text={filledSource.join('\n')} label={batch ? 'Copy all labels' : 'Copy filled code'} />}
            <button type="button" className="btn btn-ghost btn-sm" onClick={printInBrowser}>
              <Printer size={14} /> Print
            </button>
          </div>
          <div className="zpl-toolbar">
            {printers === null ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadPrinters} title="Send the code itself to a Zebra / TSC printer installed in Windows">
                <Printer size={14} /> Send to a label printer…
              </button>
            ) : (
              <>
                <select className="option-input" style={{ maxWidth: 240 }} value={printer} onChange={(e) => setPrinter(e.target.value)} aria-label="Printer">
                  {printers.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <button type="button" className="btn btn-primary btn-sm" onClick={printRaw} disabled={!printer}>
                  <Printer size={14} /> Send {effLang.toUpperCase()}
                </button>
              </>
            )}
          </div>

          <section className="zpl-help zpl-convert">
            <h3 className="zpl-help-title">
              <ArrowRightLeft size={14} /> Convert to another language
            </h3>
            <p className="muted" style={{ fontSize: 12.5 }}>
              Your {langInfo.name} stays as it is; conversion only happens when you ask for it here.
            </p>
            <div className="zpl-toolbar">
              {LANGS.filter((l) => l.id !== lang).map((l) => (
                <button key={l.id} type="button" className={`btn btn-sm ${convertTo === l.id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setConvertTo(convertTo === l.id ? null : l.id)}>
                  {langInfo.name} → {l.name}
                </button>
              ))}
            </div>
            {converted && convertTo && (
              <>
                <textarea className="code-textarea zpl-csv" readOnly value={converted.code} aria-label={`Converted ${convertTo.toUpperCase()} code`} spellCheck={false} />
                {converted.warnings.length > 0 && (
                  <ul className="zpl-convert-warn">
                    {converted.warnings.map((w) => <li key={w}>{w}</li>)}
                  </ul>
                )}
                <div className="zpl-toolbar">
                  <CopyButton text={converted.code} />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadBlob(codeFile(converted.code, convertTo), 'text/plain', `label.${LANGS.find((l) => l.id === convertTo)!.ext}`)}>
                    <Download size={14} /> Save
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={useConverted}>
                    Edit the {convertTo.toUpperCase()} version
                  </button>
                </div>
              </>
            )}
          </section>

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
            Rendered offline in your browser: your label data never leaves this machine. ZPL, EPL and TSPL are all
            drawn by the same renderer, and your code is sent to the printer exactly as you wrote it. Fonts are close
            matches to the printer fonts, so text width can differ slightly from a real printer.
          </p>
        </div>
      </div>
    </div>
  );
}
