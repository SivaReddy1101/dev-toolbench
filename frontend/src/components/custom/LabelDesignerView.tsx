import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowDown,
  ArrowUp,
  Barcode,
  Circle,
  Copy,
  Download,
  FileInput,
  Image as ImageIcon,
  Minus,
  QrCode,
  Redo2,
  ScanBarcode,
  Send,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { renderZplLabel } from '../../utils/zpl-render';
import { imageToGfa } from '../../utils/zpl';
import { detectLanguage, toZpl, type LabelLanguage } from '../../utils/label-convert';
import {
  DESIGNER_IMPORT_KEY,
  LABEL_HANDOFF_KEY,
  elementToZpl,
  modelTo,
  modelToZpl,
  takeHandoff,
  hasBinaryImage,
  newId,
  zplToModel,
  type LabelElement,
  type LabelModel,
  type Rotation,
  type Symbology,
} from '../../utils/label-model';
import { navigate, toolPath } from '../../utils/route';
import { LABEL_TEMPLATES } from '../../data/label-templates';
import { displayCode, latin1Bytes } from '../../utils/label-bitmap';

const STORE = 'dev-toolbench:label-designer-v1';
const DPI: Record<number, number> = { 6: 152, 8: 203, 12: 300, 24: 600 };
type Unit = 'in' | 'mm';
interface Bbox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const SYMBOLOGIES: [Symbology, string][] = [
  ['code128', 'Code 128'],
  ['code39', 'Code 39'],
  ['code93', 'Code 93'],
  ['ean13', 'EAN-13'],
  ['ean8', 'EAN-8'],
  ['upca', 'UPC-A'],
  ['i2of5', 'Interleaved 2 of 5'],
];
const TYPE_NAMES: Record<LabelElement['type'], string> = {
  text: 'Text',
  barcode: 'Barcode',
  qr: 'QR code',
  datamatrix: 'Data Matrix',
  box: 'Box / line',
  ellipse: 'Circle / ellipse',
  image: 'Image',
  raw: 'Other ZPL (kept as is)',
};

function blankModel(): LabelModel {
  return { widthDots: 812, heightDots: 1218, header: ['^CI28'], footer: [], elements: [] };
}

function loadInitial(): { model: LabelModel; dpmm: number; imported: boolean } {
  try {
    const imp = takeHandoff(DESIGNER_IMPORT_KEY);
    if (imp) {
      const d = JSON.parse(imp) as { zpl: string; widthDots: number; heightDots: number; dpmm: number };
      return { model: zplToModel(d.zpl, d.widthDots, d.heightDots), dpmm: d.dpmm || 8, imported: true };
    }
    const saved = localStorage.getItem(STORE);
    if (saved) {
      const s = JSON.parse(saved) as { model: LabelModel; dpmm: number };
      if (s.model && Array.isArray(s.model.elements)) return { model: s.model, dpmm: s.dpmm || 8, imported: false };
    }
  } catch {
    // ignore broken storage
  }
  const t = LABEL_TEMPLATES.find((x) => x.id === 'zpl-shipping-4x6')!;
  return { model: zplToModel(t.code), dpmm: 8, imported: false };
}

/** Where an element really draws, found by rendering it alone. Cached by everything except its position. */
const bboxCache = new Map<string, Bbox | null>();
function measure(el: LabelElement, w: number, h: number): Bbox {
  const { id: _id, x, y, ...shape } = el;
  const key = `${w}x${h}|${JSON.stringify(shape)}|${el.type === 'raw' ? `${x},${y}` : ''}`;
  let rel = bboxCache.get(key);
  if (rel === undefined) {
    // draw it away from the edges so nothing is clipped, then measure the ink
    const ox = el.type === 'raw' ? 0 : 40;
    const oy = el.type === 'raw' ? 0 : 40;
    const placed = el.type === 'raw' ? el : { ...el, x: ox, y: oy };
    const c = document.createElement('canvas');
    renderZplLabel(c, `^XA\n${elementToZpl(placed as LabelElement)}\n^XZ`, Math.max(w, 400) + 80, Math.max(h, 400) + 80);
    const data = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -1;
    let maxY = -1;
    for (let py = 0; py < c.height; py++) {
      const row = py * c.width * 4;
      for (let px = 0; px < c.width; px++) {
        if (data[row + px * 4] < 200) {
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
      }
    }
    rel = maxX < 0 ? null : { x: minX - ox, y: minY - oy, w: maxX - minX + 1, h: maxY - minY + 1 };
    if (bboxCache.size > 400) bboxCache.clear();
    bboxCache.set(key, rel);
  }
  if (!rel) return { x: el.x, y: el.y, w: 60, h: 30 };
  return el.type === 'raw' ? rel : { x: el.x + rel.x, y: el.y + rel.y, w: rel.w, h: rel.h };
}

function makeElement(type: string, x: number, y: number): LabelElement {
  const base = { id: newId(), x, y };
  switch (type) {
    case 'barcode':
      return { ...base, type: 'barcode', symbology: 'code128', data: '12345678', height: 100, module: 2, ratio: 3, human: true, rotation: 0 };
    case 'qr':
      return { ...base, type: 'qr', data: 'https://example.com', mag: 5, ecc: 'Q' };
    case 'datamatrix':
      return { ...base, type: 'datamatrix', data: 'ABC-123', module: 6, rotation: 0 };
    case 'box':
      return { ...base, type: 'box', w: 300, h: 150, thickness: 4, rounding: 0, white: false, reverse: false };
    case 'line':
      return { ...base, type: 'box', w: 400, h: 4, thickness: 4, rounding: 0, white: false, reverse: false };
    case 'ellipse':
      return { ...base, type: 'ellipse', w: 150, h: 150, thickness: 4 };
    default:
      return { ...base, type: 'text', text: 'Text', height: 40, width: 40, rotation: 0, font: '0', blockWidth: 0, blockLines: 1, align: 'L', reverse: false };
  }
}

export default function LabelDesignerView() {
  const initial = useMemo(loadInitial, []);
  const [model, setModel] = useState<LabelModel>(initial.model);
  const [dpmm, setDpmm] = useState(initial.dpmm);
  const [unit, setUnit] = useState<Unit>('in');
  // several fields can be selected (Shift/Ctrl+click, drag a box on the label, Ctrl+A); the last one is edited
  const [selection, setSelection] = useState<string[]>([]);
  const selected = selection[selection.length - 1] ?? null;
  const setSelected = (id: string | null) => setSelection(id ? [id] : []);
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const [outLang, setOutLang] = useState<LabelLanguage>('zpl');
  const [snap, setSnap] = useState(true);
  const [notice, setNotice] = useState(initial.imported ? 'Opened the label from the previewer.' : '');
  const [importText, setImportText] = useState('');
  const [stageWidth, setStageWidth] = useState(600);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const history = useRef<{ past: LabelModel[]; future: LabelModel[]; last: number }>({ past: [], future: [], last: 0 });
  const drag = useRef<{ id: string; mode: 'move' | 'resize'; sx: number; sy: number; start: LabelElement; box: Bbox; starts: Map<string, LabelElement> } | null>(null);

  const scale = Math.min(1, (stageWidth - 24) / model.widthDots);
  const sel = model.elements.find((e) => e.id === selected) ?? null;

  /** Change the model; edits within half a second of each other share one undo step. */
  const commit = useCallback((next: LabelModel | ((m: LabelModel) => LabelModel), merge = false) => {
    setModel((prev) => {
      const value = typeof next === 'function' ? next(prev) : next;
      const h = history.current;
      const now = Date.now();
      if (!merge || now - h.last > 500) {
        h.past.push(prev);
        if (h.past.length > 100) h.past.shift();
      }
      h.last = now;
      h.future = [];
      return value;
    });
  }, []);
  const updateEl = (id: string, patch: Partial<LabelElement>, merge = true) =>
    commit((m) => ({ ...m, elements: m.elements.map((e) => (e.id === id ? ({ ...e, ...patch } as LabelElement) : e)) }), merge);

  const undo = () => {
    const h = history.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(model);
    setModel(prev);
  };
  const redo = () => {
    const h = history.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(model);
    setModel(next);
  };

  // draw the whole label
  useEffect(() => {
    const c = canvasRef.current;
    if (c) renderZplLabel(c, modelToZpl(model), model.widthDots, model.heightDots);
  }, [model]);

  // remember the design
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORE, JSON.stringify({ model, dpmm }));
      } catch {
        // storage full
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [model, dpmm]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(''), 3000);
    return () => window.clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const boxes = useMemo(() => model.elements.map((e) => ({ id: e.id, box: measure(e, model.widthDots, model.heightDots), raw: e.type === 'raw' })), [model]);

  // keyboard: arrows nudge, Delete removes, Ctrl+Z / Ctrl+Y
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelection(model.elements.filter((x) => x.type !== 'raw').map((x) => x.id));
        return;
      }
      if (!selection.length) return;
      const step = e.shiftKey ? 10 : 1;
      const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) {
        e.preventDefault();
        const [dx, dy] = moves[e.key];
        commit(
          (m) => ({
            ...m,
            elements: m.elements.map((x) => (selection.includes(x.id) && x.type !== 'raw' ? ({ ...x, x: Math.max(0, x.x + dx), y: Math.max(0, x.y + dy) } as LabelElement) : x)),
          }),
          true,
        );
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        commit((m) => ({ ...m, elements: m.elements.filter((x) => !selection.includes(x.id)) }));
        setSelection([]);
      } else if (e.key === 'Escape') setSelection([]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const toDots = (e: React.PointerEvent) => ({ x: e.clientX / scale, y: e.clientY / scale });
  const grid = (v: number) => (snap ? Math.round(v / 4) * 4 : Math.round(v));

  const onPointerDown = (e: React.PointerEvent, id: string, mode: 'move' | 'resize') => {
    e.stopPropagation();
    e.preventDefault();
    if (mode === 'move' && (e.shiftKey || e.ctrlKey || e.metaKey)) {
      // add to or take out of the selection
      setSelection((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
      return;
    }
    // dragging one of several selected fields moves them all
    const group = mode === 'move' && selection.includes(id) ? selection : [id];
    setSelection(group.includes(id) && group.length > 1 ? [...group.filter((x) => x !== id), id] : [id]);
    const el = model.elements.find((x) => x.id === id);
    if (!el || el.type === 'raw') return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = toDots(e);
    const starts = new Map(model.elements.filter((x) => group.includes(x.id) && x.type !== 'raw').map((x) => [x.id, x]));
    drag.current = { id, mode, sx: p.x, sy: p.y, start: el, box: boxes.find((b) => b.id === id)!.box, starts };
    commit((m) => m); // one undo step for the whole drag
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toDots(e);
    const dx = p.x - d.sx;
    const dy = p.y - d.sy;
    const s = d.start;
    if (d.mode === 'move') {
      // the field being dragged snaps; the others keep their distance from it
      const mx = Math.max(0, grid(s.x + dx)) - s.x;
      const my = Math.max(0, grid(s.y + dy)) - s.y;
      setModel((m) => ({
        ...m,
        elements: m.elements.map((x) => {
          const st = d.starts.get(x.id);
          return st ? ({ ...x, x: Math.max(0, st.x + mx), y: Math.max(0, st.y + my) } as LabelElement) : x;
        }),
      }));
      return;
    }
    // resize from the bottom-right corner
    const nw = Math.max(4, d.box.w + dx);
    const nh = Math.max(4, d.box.h + dy);
    const k = nh / Math.max(1, d.box.h);
    let patch: Partial<LabelElement> = {};
    if (s.type === 'box' || s.type === 'ellipse') {
      const t = s.type === 'box' && s.thickness >= Math.min(s.w, s.h);
      patch = { w: grid(nw), h: grid(nh), ...(t ? { thickness: Math.min(grid(nw), grid(nh)) } : {}) };
    } else if (s.type === 'text') patch = { height: Math.max(8, Math.round(s.height * k)), width: Math.max(8, Math.round(s.width * (nw / Math.max(1, d.box.w)))) };
    else if (s.type === 'barcode') patch = { height: Math.max(10, Math.round(s.height + dy)), module: Math.min(10, Math.max(1, Math.round(s.module * (nw / Math.max(1, d.box.w))))) };
    else if (s.type === 'qr') patch = { mag: Math.min(10, Math.max(1, Math.round(s.mag * k))) };
    else if (s.type === 'datamatrix') patch = { module: Math.min(20, Math.max(1, Math.round(s.module * k))) };
    setModel((m) => ({ ...m, elements: m.elements.map((x) => (x.id === d.id ? ({ ...x, ...patch } as LabelElement) : x)) }));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const add = (type: string) => {
    const n = model.elements.length;
    const el = makeElement(type, 40 + (n % 6) * 20, 40 + (n % 6) * 20);
    commit((m) => ({ ...m, elements: [...m.elements, el] }));
    setSelected(el.id);
  };
  const duplicate = () => {
    const copies = model.elements.filter((x) => selection.includes(x.id)).map((x) => ({ ...x, id: newId(), x: x.x + 20, y: x.y + 20 }) as LabelElement);
    if (!copies.length) return;
    commit((m) => ({ ...m, elements: [...m.elements, ...copies] }));
    setSelection(copies.map((c) => c.id));
  };
  const remove = () => {
    if (!selection.length) return;
    commit((m) => ({ ...m, elements: m.elements.filter((x) => !selection.includes(x.id)) }));
    setSelection([]);
  };

  /** Line up the selected fields (or one field on the label) by their drawn edges or centres. */
  const align = (how: 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom' | 'hspace' | 'vspace') => {
    const items = boxes.filter((b) => selection.includes(b.id) && !b.raw);
    if (!items.length) return;
    const ref =
      items.length === 1
        ? { x: 0, y: 0, w: model.widthDots, h: model.heightDots }
        : (() => {
            const x = Math.min(...items.map((b) => b.box.x));
            const y = Math.min(...items.map((b) => b.box.y));
            return { x, y, w: Math.max(...items.map((b) => b.box.x + b.box.w)) - x, h: Math.max(...items.map((b) => b.box.y + b.box.h)) - y };
          })();
    const shift = new Map<string, [number, number]>();
    if (how === 'hspace' || how === 'vspace') {
      const horiz = how === 'hspace';
      const sorted = [...items].sort((a, b) => (horiz ? a.box.x - b.box.x : a.box.y - b.box.y));
      const size = (b: Bbox) => (horiz ? b.w : b.h);
      const gap = ((horiz ? ref.w : ref.h) - sorted.reduce((t, b) => t + size(b.box), 0)) / Math.max(1, sorted.length - 1);
      let at = horiz ? ref.x : ref.y;
      for (const b of sorted) {
        const delta = Math.round(at - (horiz ? b.box.x : b.box.y));
        shift.set(b.id, horiz ? [delta, 0] : [0, delta]);
        at += size(b.box) + gap;
      }
    } else {
      for (const { id, box } of items) {
        const dx = how === 'left' ? ref.x - box.x : how === 'right' ? ref.x + ref.w - box.x - box.w : how === 'hcenter' ? ref.x + (ref.w - box.w) / 2 - box.x : 0;
        const dy = how === 'top' ? ref.y - box.y : how === 'bottom' ? ref.y + ref.h - box.y - box.h : how === 'vcenter' ? ref.y + (ref.h - box.h) / 2 - box.y : 0;
        shift.set(id, [Math.round(dx), Math.round(dy)]);
      }
    }
    commit((m) => ({
      ...m,
      elements: m.elements.map((x) => {
        const d = shift.get(x.id);
        return d ? ({ ...x, x: Math.max(0, x.x + d[0]), y: Math.max(0, x.y + d[1]) } as LabelElement) : x;
      }),
    }));
  };

  const alignBar = () => {
    const many = selection.length > 1;
    const b = (how: Parameters<typeof align>[0], icon: React.ReactNode, title: string, disabled = false) => (
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => align(how)} title={title} aria-label={title} disabled={disabled}>
        {icon}
      </button>
    );
    const on = many ? 'the selection' : 'the label';
    return (
      <div className="ld-align" role="toolbar" aria-label="Align">
        <span className="option-label">{many ? 'Align' : 'Place on label'}</span>
        {b('left', <AlignStartVertical size={15} />, `Align left edges (${on})`)}
        {b('hcenter', <AlignCenterVertical size={15} />, `Centre horizontally (${on})`)}
        {b('right', <AlignEndVertical size={15} />, `Align right edges (${on})`)}
        {b('top', <AlignStartHorizontal size={15} />, `Align top edges (${on})`)}
        {b('vcenter', <AlignCenterHorizontal size={15} />, `Centre vertically (${on})`)}
        {b('bottom', <AlignEndHorizontal size={15} />, `Align bottom edges (${on})`)}
        {many && b('hspace', <AlignHorizontalDistributeCenter size={15} />, 'Spread evenly left to right (3 or more fields)', selection.length < 3)}
        {many && b('vspace', <AlignVerticalDistributeCenter size={15} />, 'Spread evenly top to bottom (3 or more fields)', selection.length < 3)}
      </div>
    );
  };

  // drag on an empty part of the label to select the fields inside the box
  const paperPoint = (e: React.PointerEvent) => {
    const r = paperRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  const onStageDown = (e: React.PointerEvent) => {
    if (!paperRef.current) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = paperPoint(e);
    setMarquee({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
    if (!(e.shiftKey || e.ctrlKey || e.metaKey)) setSelection([]);
  };
  const onStageMove = (e: React.PointerEvent) => {
    if (!marquee) return;
    const p = paperPoint(e);
    setMarquee({ ...marquee, x1: p.x, y1: p.y });
  };
  const onStageUp = (e: React.PointerEvent) => {
    if (!marquee) return;
    const x = Math.min(marquee.x0, marquee.x1);
    const y = Math.min(marquee.y0, marquee.y1);
    const w = Math.abs(marquee.x1 - marquee.x0);
    const h = Math.abs(marquee.y1 - marquee.y0);
    setMarquee(null);
    if (w < 4 && h < 4) return;
    const hit = boxes.filter((b) => !b.raw && b.box.x < x + w && b.box.x + b.box.w > x && b.box.y < y + h && b.box.y + b.box.h > y).map((b) => b.id);
    setSelection((s) => (e.shiftKey || e.ctrlKey || e.metaKey ? [...new Set([...s, ...hit])] : hit));
  };
  const reorder = (dir: -1 | 1) => {
    if (!sel) return;
    commit((m) => {
      const els = [...m.elements];
      const i = els.findIndex((x) => x.id === sel.id);
      const j = i + dir;
      if (j < 0 || j >= els.length) return m;
      [els[i], els[j]] = [els[j], els[i]];
      return { ...m, elements: els };
    });
  };

  const addImage = (file: File) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 300 / img.width);
      const w = Math.max(1, Math.round(img.width * s));
      const h = Math.max(1, Math.round(img.height * s));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h);
      g.drawImage(img, 0, 0, w, h);
      const gf = imageToGfa(g.getImageData(0, 0, w, h).data, w, h, 128);
      const el: LabelElement = { id: newId(), type: 'image', x: 40, y: 40, gf, w: Math.ceil(w / 8) * 8, h };
      commit((m) => ({ ...m, elements: [...m.elements, el] }));
      setSelected(el.id);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => setNotice('That file could not be read as an image.');
    img.src = url;
  };

  const importCode = (code: string) => {
    if (!code.trim()) return;
    const lang = detectLanguage(code);
    const zpl = toZpl(code, lang, dpmm).zpl;
    const m = zplToModel(zpl, model.widthDots, model.heightDots);
    commit(m);
    setSelected(null);
    setImportText('');
    const raw = m.elements.filter((e) => e.type === 'raw').length;
    setNotice(`Opened ${lang.toUpperCase()} code: ${m.elements.length} fields${raw ? `, ${raw} kept as code (not movable)` : ''}.`);
  };

  const loadTemplate = (id: string) => {
    if (id === 'blank') {
      commit(blankModel());
      setSelected(null);
      return;
    }
    const t = LABEL_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    const zpl = toZpl(t.code, t.lang, dpmm).zpl;
    commit(zplToModel(zpl, Math.round(t.widthIn * (DPI[dpmm] ?? dpmm * 25.4)), Math.round(t.heightIn * (DPI[dpmm] ?? dpmm * 25.4))));
    setSelected(null);
  };

  const output = useMemo(() => modelTo(model, outLang, dpmm), [model, outLang, dpmm]);
  // printers quote 203/300/600 dpi for 8/12/24 dots per mm, so 812 dots is exactly 4"
  const dpi = DPI[dpmm] ?? dpmm * 25.4;
  const sizeIn = (dots: number) => (unit === 'in' ? Math.round((dots / dpi) * 100) / 100 : Math.round((dots / dpmm) * 10) / 10);
  const fromSize = (v: number) => Math.max(8, Math.round(unit === 'in' ? v * dpi : v * dpmm));

  const openInPreviewer = () => {
    localStorage.setItem(
      LABEL_HANDOFF_KEY,
      JSON.stringify({ code: output.code, lang: outLang, widthIn: Math.round((model.widthDots / dpi) * 100) / 100, heightIn: Math.round((model.heightDots / dpi) * 100) / 100, dpmm }),
    );
    navigate(toolPath('zpl-previewer'));
  };
  // EPL / TSPL images are raw bytes inside the code: save one byte per character and show a note instead
  const binary = hasBinaryImage(model, outLang);
  const shownCode = binary ? displayCode(output.code, outLang) : output.code;
  const save = () => {
    const url = URL.createObjectURL(new Blob([binary ? latin1Bytes(output.code) : output.code], { type: binary ? 'application/octet-stream' : 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `label.${outLang}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const num = (label: string, value: number, onChange: (v: number) => void, min = 0, max = 32000) => (
    <label className="option-item option-stacked ld-field">
      <span className="option-label">{label}</span>
      <input className="option-input" type="number" min={min} max={max} value={value} onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || 0)))} />
    </label>
  );
  const rotationSelect = (value: Rotation, onChange: (r: Rotation) => void) => (
    <label className="option-item option-stacked ld-field">
      <span className="option-label">Rotation</span>
      <select className="option-input" value={value} onChange={(e) => onChange(Number(e.target.value) as Rotation)}>
        <option value={0}>0°</option>
        <option value={90}>90°</option>
        <option value={180}>180°</option>
        <option value={270}>270°</option>
      </select>
    </label>
  );

  const props = () => {
    if (!sel)
      return (
        <p className="muted">
          Click a field on the label to edit it, drag it to move it, and drag its corner to resize it. Arrow keys nudge (Shift = 10 dots). To select several fields,
          Shift+click them or drag a box around them on the label (Ctrl+A selects all).
        </p>
      );
    if (selection.length > 1)
      return (
        <>
          <div className="ld-props-head">
            <strong>{selection.length} fields selected</strong>
            <span className="ld-props-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={duplicate} title="Duplicate"><Copy size={14} /></button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={remove} title="Delete (Del)"><Trash2 size={14} /></button>
            </span>
          </div>
          {alignBar()}
          <p className="muted">Drag any of them to move them together; arrow keys nudge them all. Shift+click a field to add or remove it.</p>
        </>
      );
    const u = (patch: Partial<LabelElement>) => updateEl(sel.id, patch);
    return (
      <>
        <div className="ld-props-head">
          <strong>{TYPE_NAMES[sel.type]}</strong>
          <span className="ld-props-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => reorder(1)} title="Bring forward"><ArrowUp size={14} /></button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => reorder(-1)} title="Send backward"><ArrowDown size={14} /></button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={duplicate} title="Duplicate"><Copy size={14} /></button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={remove} title="Delete (Del)"><Trash2 size={14} /></button>
          </span>
        </div>
        {sel.type !== 'raw' && alignBar()}
        {sel.type !== 'raw' && (
          <div className="ld-grid">
            {num('X (dots)', sel.x, (v) => u({ x: v }))}
            {num('Y (dots)', sel.y, (v) => u({ y: v }))}
          </div>
        )}
        {sel.type === 'text' && (
          <>
            <label className="option-item option-stacked">
              <span className="option-label">Text (use {'{name}'} for a value filled in later)</span>
              <textarea className="code-textarea ld-text" value={sel.text} onChange={(e) => u({ text: e.target.value })} rows={2} />
            </label>
            <div className="ld-grid">
              {num('Height', sel.height, (v) => u({ height: v }), 4, 2000)}
              {num('Width', sel.width, (v) => u({ width: v }), 4, 2000)}
              {rotationSelect(sel.rotation, (r) => u({ rotation: r }))}
              {num('Wrap width (0 = off)', sel.blockWidth, (v) => u({ blockWidth: v }), 0, 32000)}
              {sel.blockWidth > 0 && num('Max lines', sel.blockLines, (v) => u({ blockLines: v }), 1, 99)}
              {sel.blockWidth > 0 && (
                <label className="option-item option-stacked ld-field">
                  <span className="option-label">Align</span>
                  <select className="option-input" value={sel.align} onChange={(e) => u({ align: e.target.value as 'L' })}>
                    <option value="L">Left</option>
                    <option value="C">Centre</option>
                    <option value="R">Right</option>
                    <option value="J">Justify</option>
                  </select>
                </label>
              )}
            </div>
            <label className="option-checkbox"><input type="checkbox" checked={sel.reverse} onChange={(e) => u({ reverse: e.target.checked })} /> White on black</label>
          </>
        )}
        {sel.type === 'barcode' && (
          <>
            <label className="option-item option-stacked">
              <span className="option-label">Data</span>
              <input className="option-input" value={sel.data} onChange={(e) => u({ data: e.target.value })} />
            </label>
            <div className="ld-grid">
              <label className="option-item option-stacked ld-field">
                <span className="option-label">Type</span>
                <select className="option-input" value={sel.symbology} onChange={(e) => u({ symbology: e.target.value as Symbology })}>
                  {SYMBOLOGIES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                </select>
              </label>
              {num('Height', sel.height, (v) => u({ height: v }), 10, 2000)}
              {num('Bar width', sel.module, (v) => u({ module: v }), 1, 10)}
              {rotationSelect(sel.rotation, (r) => u({ rotation: r }))}
            </div>
            <label className="option-checkbox"><input type="checkbox" checked={sel.human} onChange={(e) => u({ human: e.target.checked })} /> Print the text under it</label>
          </>
        )}
        {sel.type === 'qr' && (
          <>
            <label className="option-item option-stacked">
              <span className="option-label">Data</span>
              <input className="option-input" value={sel.data} onChange={(e) => u({ data: e.target.value })} />
            </label>
            <div className="ld-grid">
              {num('Size (dots per module)', sel.mag, (v) => u({ mag: v }), 1, 10)}
              <label className="option-item option-stacked ld-field">
                <span className="option-label">Error correction</span>
                <select className="option-input" value={sel.ecc} onChange={(e) => u({ ecc: e.target.value as 'M' })}>
                  <option value="L">L (7%)</option>
                  <option value="M">M (15%)</option>
                  <option value="Q">Q (25%)</option>
                  <option value="H">H (30%)</option>
                </select>
              </label>
            </div>
          </>
        )}
        {sel.type === 'datamatrix' && (
          <>
            <label className="option-item option-stacked">
              <span className="option-label">Data</span>
              <input className="option-input" value={sel.data} onChange={(e) => u({ data: e.target.value })} />
            </label>
            <div className="ld-grid">
              {num('Module size', sel.module, (v) => u({ module: v }), 1, 20)}
              {rotationSelect(sel.rotation, (r) => u({ rotation: r }))}
            </div>
          </>
        )}
        {sel.type === 'box' && (
          <>
            <div className="ld-grid">
              {num('Width', sel.w, (v) => u({ w: v }), 1)}
              {num('Height', sel.h, (v) => u({ h: v }), 1)}
              {num('Border', sel.thickness, (v) => u({ thickness: v }), 1)}
              {num('Corner rounding 0–8', sel.rounding, (v) => u({ rounding: v }), 0, 8)}
            </div>
            <label className="option-checkbox"><input type="checkbox" checked={sel.thickness >= Math.min(sel.w, sel.h)} onChange={(e) => u({ thickness: e.target.checked ? Math.min(sel.w, sel.h) : 4 })} /> Filled</label>
            <label className="option-checkbox"><input type="checkbox" checked={sel.white} onChange={(e) => u({ white: e.target.checked })} /> White (erases)</label>
            <label className="option-checkbox"><input type="checkbox" checked={sel.reverse} onChange={(e) => u({ reverse: e.target.checked })} /> Reverse what is under it</label>
          </>
        )}
        {sel.type === 'ellipse' && (
          <div className="ld-grid">
            {num('Width', sel.w, (v) => u({ w: v }), 3)}
            {num('Height', sel.h, (v) => u({ h: v }), 3)}
            {num('Border', sel.thickness, (v) => u({ thickness: v }), 1)}
          </div>
        )}
        {sel.type === 'image' && <p className="muted">{sel.w}×{sel.h} dots, black and white. Drag to move it.</p>}
        {sel.type === 'raw' && (
          <label className="option-item option-stacked">
            <span className="option-label">ZPL this designer does not draw as a field; it is kept and exported as it is.</span>
            <textarea className="code-textarea ld-text" value={sel.zpl} onChange={(e) => u({ zpl: e.target.value })} rows={3} />
          </label>
        )}
      </>
    );
  };

  return (
    <div className="tool-view ld-view">
      <section className="options-panel ld-toolbar">
        <div className="zpl-toolbar">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => add('text')}><Type size={14} /> Text</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => add('barcode')}><Barcode size={14} /> Barcode</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => add('qr')}><QrCode size={14} /> QR</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => add('datamatrix')}><ScanBarcode size={14} /> Data Matrix</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => add('box')}><Square size={14} /> Box</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => add('line')}><Minus size={14} /> Line</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => add('ellipse')}><Circle size={14} /> Circle</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => imageInput.current?.click()}><ImageIcon size={14} /> Image</button>
          <span className="ld-sep" />
          <button type="button" className="btn btn-ghost btn-sm" onClick={undo} disabled={!history.current.past.length} title="Undo (Ctrl+Z)"><Undo2 size={14} /></button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={redo} disabled={!history.current.future.length} title="Redo (Ctrl+Y)"><Redo2 size={14} /></button>
          <input ref={imageInput} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) addImage(f); e.target.value = ''; }} />
        </div>
        <div className="zpl-toolbar ld-settings">
          <select className="option-input" value="" onChange={(e) => loadTemplate(e.target.value)} aria-label="Start from">
            <option value="" disabled>Start from…</option>
            <option value="blank">Blank label</option>
            {LABEL_TEMPLATES.filter((t) => t.lang === 'zpl' && t.id !== 'zpl-two-labels').map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <label className="zpl-inline">
            Size
            <input className="option-input" type="number" step={unit === 'in' ? 0.1 : 1} value={sizeIn(model.widthDots)} onChange={(e) => commit((m) => ({ ...m, widthDots: fromSize(Number(e.target.value)) }), true)} aria-label="Label width" />
            ×
            <input className="option-input" type="number" step={unit === 'in' ? 0.1 : 1} value={sizeIn(model.heightDots)} onChange={(e) => commit((m) => ({ ...m, heightDots: fromSize(Number(e.target.value)) }), true)} aria-label="Label height" />
          </label>
          <select className="option-input" value={unit} onChange={(e) => setUnit(e.target.value as Unit)} aria-label="Unit">
            <option value="in">inches</option>
            <option value="mm">mm</option>
          </select>
          <select className="option-input" value={dpmm} onChange={(e) => setDpmm(Number(e.target.value))} aria-label="Printer resolution">
            <option value={6}>152 dpi</option>
            <option value={8}>203 dpi</option>
            <option value={12}>300 dpi</option>
            <option value={24}>600 dpi</option>
          </select>
          <label className="zpl-inline"><input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /> Snap to 4 dots</label>
        </div>
      </section>
      {notice && <div className="zpl-notice">{notice}</div>}

      <div className="ld-main">
        <div className="ld-stage" ref={stageRef} onPointerDown={onStageDown} onPointerMove={onStageMove} onPointerUp={onStageUp}>
          <div className="ld-paper" ref={paperRef} style={{ width: model.widthDots * scale, height: model.heightDots * scale }}>
            <canvas ref={canvasRef} className="ld-canvas" style={{ width: model.widthDots * scale, height: model.heightDots * scale }} />
            {boxes.map(({ id, box, raw }) => (
              <div
                key={id}
                className={`ld-hit${selection.includes(id) ? ' is-selected' : ''}${raw ? ' is-raw' : ''}`}
                style={{ left: box.x * scale - 2, top: box.y * scale - 2, width: box.w * scale + 4, height: box.h * scale + 4 }}
                onPointerDown={(e) => onPointerDown(e, id, 'move')}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                title={raw ? 'Kept as ZPL code: edit it in the panel' : 'Drag to move'}
              >
                {id === selected && selection.length === 1 && !raw && <span className="ld-handle" onPointerDown={(e) => onPointerDown(e, id, 'resize')} onPointerMove={onPointerMove} onPointerUp={onPointerUp} />}
              </div>
            ))}
            {marquee && (
              <div
                className="ld-marquee"
                style={{
                  left: Math.min(marquee.x0, marquee.x1) * scale,
                  top: Math.min(marquee.y0, marquee.y1) * scale,
                  width: Math.abs(marquee.x1 - marquee.x0) * scale,
                  height: Math.abs(marquee.y1 - marquee.y0) * scale,
                }}
              />
            )}
          </div>
        </div>

        <div className="ld-side">
          <section className="options-panel ld-props">{props()}</section>
          <section className="options-panel ld-layers">
            <div className="options-group-title">Fields ({model.elements.length})</div>
            <ul>
              {[...model.elements].reverse().map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    className={selection.includes(e.id) ? 'is-active' : ''}
                    onClick={(ev) => (ev.shiftKey || ev.ctrlKey || ev.metaKey ? setSelection((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id])) : setSelected(e.id))}
                  >
                    <span className="ld-layer-type">{TYPE_NAMES[e.type]}</span>
                    <span className="ld-layer-text">{e.type === 'text' ? e.text : 'data' in e ? e.data : e.type === 'raw' ? e.zpl : `${e.x},${e.y}`}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <section className="pane ld-code">
        <div className="pane-header">
          <div className="pane-title-group">
            <div className="seg" role="radiogroup" aria-label="Code language">
              {(['zpl', 'epl', 'tspl'] as LabelLanguage[]).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={outLang === l} className={outLang === l ? 'seg-active' : ''} onClick={() => setOutLang(l)}>
                  {l === 'epl' ? 'EPL2' : l.toUpperCase()}
                </button>
              ))}
            </div>
            <span className="pane-info">{shownCode.split('\n').length} lines</span>
          </div>
          <div className="pane-actions">
            <CopyButton text={binary ? shownCode : output.code} label={binary ? 'Copy (without image)' : 'Copy'} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={save}><Download size={14} /> Save</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={openInPreviewer} title="Fill {variables}, batch from CSV, print"><Send size={14} /> Open in previewer</button>
          </div>
        </div>
        <textarea className="code-textarea ld-output" readOnly value={shownCode} spellCheck={false} aria-label="Label code" />
        {binary && (
          <p className="zpl-notice ld-binary-note">
            The image is sent as raw bytes, shown here as «… bytes of image data». Use <strong>Save</strong> (or Open in previewer → Print raw) to get a working file; copied text has no image.
          </p>
        )}
        {output.warnings.length > 0 && (
          <ul className="zpl-convert-warn">
            {output.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        )}
      </section>

      <details className="options-panel ld-import">
        <summary><FileInput size={14} /> Open existing ZPL, EPL or TSPL code</summary>
        <p className="muted" style={{ fontSize: 12.5 }}>
          Text, barcodes, QR and Data Matrix codes, boxes, lines, circles and images become movable fields. Anything else is kept as code and exported unchanged in ZPL.
        </p>
        <textarea className="code-textarea zpl-csv" value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="^XA … ^XZ" spellCheck={false} aria-label="Code to open" />
        <div className="zpl-toolbar">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => importCode(importText)} disabled={!importText.trim()}>Open in the designer</button>
          <label className="btn btn-ghost btn-sm">
            Open file…
            <input type="file" accept=".zpl,.prn,.epl,.tspl,.txt" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) importCode(await f.text()); e.target.value = ''; }} />
          </label>
        </div>
      </details>
    </div>
  );
}
